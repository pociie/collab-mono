"""Admit queue work only against one exact framework source revision."""

import re


DIGEST = re.compile(r"^[0-9a-f]{64}$")
CLAIM_STATES = {"unclaimed", "active", "settled"}
EXECUTION_STATES = {"not_started", "running", "terminal_settled"}


def _require(condition, message):
    if not condition:
        raise ValueError(message)


def _closed(value, fields, path):
    _require(
        isinstance(value, dict) and set(value) == fields,
        f"{path} fields must be closed",
    )
    return value


def _ref(value, path):
    _require(
        isinstance(value, str)
        and value
        and not value.startswith(("/", "~", "file:"))
        and "\\" not in value
        and ".." not in value.split("/"),
        f"{path} must be portable",
    )
    return value


def _digest(value, path):
    _require(isinstance(value, str) and DIGEST.fullmatch(value), f"{path} is invalid")
    return value


def resolve(payload):
    request = _closed(
        payload,
        {
            "kind",
            "schemaVersion",
            "queueId",
            "queueRevision",
            "eventCursor",
            "eventHeadSha256",
            "laneId",
            "itemId",
            "claimState",
            "externalExecutionState",
            "claimFrameworkRevision",
            "currentFrameworkRevision",
            "expectedSourceSetSha256",
            "observedSourceSetSha256",
        },
        "request",
    )
    _require(
        request["kind"] == "framework-source-revision-admission-request/v1",
        "request kind is invalid",
    )
    _require(request["schemaVersion"] == 1, "schemaVersion is invalid")
    for field in ("queueId", "queueRevision", "laneId", "itemId", "currentFrameworkRevision"):
        _ref(request[field], field)
    _require(
        isinstance(request["eventCursor"], int)
        and not isinstance(request["eventCursor"], bool)
        and request["eventCursor"] >= 0,
        "eventCursor is invalid",
    )
    _digest(request["eventHeadSha256"], "eventHeadSha256")
    _digest(request["expectedSourceSetSha256"], "expectedSourceSetSha256")
    _digest(request["observedSourceSetSha256"], "observedSourceSetSha256")
    claim_state = request["claimState"]
    execution_state = request["externalExecutionState"]
    _require(claim_state in CLAIM_STATES, "claimState is unsupported")
    _require(execution_state in EXECUTION_STATES, "externalExecutionState is unsupported")

    claim_revision = request["claimFrameworkRevision"]
    if claim_state == "active":
        _ref(claim_revision, "claimFrameworkRevision")
    else:
        _require(
            claim_revision is None or isinstance(claim_revision, str),
            "claimFrameworkRevision must be null or portable",
        )
        if claim_revision is not None:
            _ref(claim_revision, "claimFrameworkRevision")
    _require(
        execution_state != "running" or claim_state == "active",
        "running external execution requires an active claim",
    )

    source_set_matched = (
        request["expectedSourceSetSha256"] == request["observedSourceSetSha256"]
    )
    framework_revision_matched = (
        claim_state != "active"
        or claim_revision == request["currentFrameworkRevision"]
    )
    matched = source_set_matched and framework_revision_matched

    if matched:
        if claim_state == "active":
            status = "ready"
            dispatch_allowed = False
            evidence_disposition = "admissible"
            next_action = "continue_current"
            reasons = ["active_claim_revision_bound"]
        else:
            status = "ready"
            dispatch_allowed = True
            evidence_disposition = "not_applicable"
            next_action = "dispatch"
            reasons = ["current_source_revision_verified"]
    elif claim_state != "active":
        status = "refresh_required"
        dispatch_allowed = False
        evidence_disposition = "not_applicable"
        next_action = "refresh_before_next"
        reasons = ["framework_source_revision_changed"]
    elif execution_state == "running":
        status = "settle_then_retry"
        dispatch_allowed = False
        evidence_disposition = "inadmissible"
        next_action = "observe_external_settlement"
        reasons = [
            "active_external_execution_requires_settlement",
            "framework_source_revision_changed",
        ]
    else:
        status = "retry_required"
        dispatch_allowed = False
        evidence_disposition = "inadmissible"
        next_action = "retry_under_changed_revision"
        reasons = ["framework_source_revision_changed", "frozen_claim_evidence_invalidated"]

    if not source_set_matched:
        reasons.append("source_set_digest_mismatch")
    if not framework_revision_matched:
        reasons.append("claim_framework_revision_mismatch")

    return {
        "kind": "framework-source-revision-admission-decision/v1",
        "queueId": request["queueId"],
        "queueRevision": request["queueRevision"],
        "eventCursor": request["eventCursor"],
        "eventHeadSha256": request["eventHeadSha256"],
        "laneId": request["laneId"],
        "itemId": request["itemId"],
        "claimState": claim_state,
        "externalExecutionState": execution_state,
        "claimFrameworkRevision": claim_revision,
        "currentFrameworkRevision": request["currentFrameworkRevision"],
        "sourceSetMatched": source_set_matched,
        "frameworkRevisionMatched": framework_revision_matched,
        "sourceRevisionMatched": matched,
        "status": status,
        "dispatchAllowed": dispatch_allowed,
        "currentClaimEvidenceDisposition": evidence_disposition,
        "nextAction": next_action,
        "reasonCodes": sorted(set(reasons)),
        "authorityEffect": "none",
    }
