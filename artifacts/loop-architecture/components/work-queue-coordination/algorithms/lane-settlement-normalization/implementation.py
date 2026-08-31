"""Bind one opaque lane-terminal receipt to an exact persistent queue claim."""

import re


DIGEST = re.compile(r"^[0-9a-f]{64}$")
RESULT_STATES = {"completed", "failed", "held", "require_context", "cancelled"}
ATTEMPT_STATES = {
    "not_started", "admitted_not_started", "running", "finished", "aborted"
}


def _require(condition, message):
    if not condition:
        raise ValueError(message)


def _closed(value, fields, path):
    _require(isinstance(value, dict) and set(value) == fields, f"{path} fields must be closed")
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


def _refs(value, path):
    _require(isinstance(value, list), f"{path} must be an array")
    result = [_ref(item, f"{path}[{index}]") for index, item in enumerate(value)]
    _require(len(result) == len(set(result)), f"{path} must be unique")
    return sorted(result)


def resolve(payload):
    root = _closed(
        payload,
        {
            "queueId", "queueRevision", "eventCursor", "eventHeadSha256",
            "frameworkRevision", "lane", "claim", "observation",
        },
        "request",
    )
    for field in ("queueId", "queueRevision", "frameworkRevision"):
        _ref(root[field], field)
    _require(
        isinstance(root["eventCursor"], int)
        and not isinstance(root["eventCursor"], bool)
        and root["eventCursor"] >= 0,
        "eventCursor is invalid",
    )
    _digest(root["eventHeadSha256"], "eventHeadSha256")

    lane = _closed(
        root["lane"],
        {"laneId", "laneWorkerRef", "loadedFrameworkRevision", "currentItemId"},
        "lane",
    )
    claim = _closed(
        root["claim"],
        {"itemId", "laneId", "claimWorkerRef", "claimFrameworkRevision"},
        "claim",
    )
    for field in lane:
        _ref(lane[field], f"lane.{field}")
    for field in claim:
        _ref(claim[field], f"claim.{field}")
    _require(lane["laneId"] == claim["laneId"], "lane and claim identities must match")
    _require(lane["laneWorkerRef"] == claim["claimWorkerRef"], "lane and claim identities must match")
    _require(lane["currentItemId"] == claim["itemId"], "lane and claim identities must match")
    _require(
        lane["loadedFrameworkRevision"] == claim["claimFrameworkRevision"],
        "lane and claim frozen revisions must match",
    )

    observation = _closed(
        root["observation"],
        {
            "resultState", "terminalReceiptRef", "terminalReceiptSha256",
            "resourceSettlement", "settlementEvidenceRefs", "operationAttempt",
        },
        "observation",
    )
    _require(observation["resultState"] in RESULT_STATES, "observation.resultState is unsupported")
    terminal_ref = _ref(observation["terminalReceiptRef"], "observation.terminalReceiptRef")
    terminal_digest = _digest(
        observation["terminalReceiptSha256"], "observation.terminalReceiptSha256"
    )
    settlement = observation["resourceSettlement"]
    _require(settlement in {"complete", "held"}, "observation.resourceSettlement is unsupported")
    settlement_refs = _refs(
        observation["settlementEvidenceRefs"], "observation.settlementEvidenceRefs"
    )
    attempt = _closed(
        observation["operationAttempt"],
        {
            "attempted", "state", "operationRef", "operationSha256",
            "wakeConditionRef", "wakeConditionSha256",
        },
        "observation.operationAttempt",
    )
    _require(isinstance(attempt["attempted"], bool), "operationAttempt.attempted must be boolean")
    _require(attempt["state"] in ATTEMPT_STATES, "operationAttempt.state is unsupported")
    operation_ref = attempt["operationRef"]
    operation_digest = attempt["operationSha256"]
    wake_ref = attempt["wakeConditionRef"]
    wake_digest = attempt["wakeConditionSha256"]
    _require(
        (operation_ref is None) == (operation_digest is None),
        "operationAttempt operation reference and digest must be paired",
    )
    _require(
        (wake_ref is None) == (wake_digest is None),
        "operationAttempt wake-condition reference and digest must be paired",
    )
    if operation_ref is not None:
        _ref(operation_ref, "observation.operationAttempt.operationRef")
        _digest(operation_digest, "observation.operationAttempt.operationSha256")
    if wake_ref is not None:
        _ref(wake_ref, "observation.operationAttempt.wakeConditionRef")
        _digest(wake_digest, "observation.operationAttempt.wakeConditionSha256")
    expected_attempted = attempt["state"] in {"running", "finished", "aborted"}
    _require(
        attempt["attempted"] == expected_attempted,
        "operationAttempt.attempted contradicts operationAttempt.state",
    )
    if attempt["state"] == "not_started":
        _require(operation_ref is None, "not-started operation cannot carry operation evidence")
    else:
        _require(operation_ref is not None, "admitted or attempted operation requires evidence")
    _require(attempt["state"] != "running", "running operation cannot be terminally settled")

    result_state = observation["resultState"]
    if result_state == "completed":
        _require(
            attempt["attempted"] and attempt["state"] == "finished",
            "completed result requires a finished operation attempt",
        )
    elif result_state in {"failed", "cancelled"}:
        _require(
            attempt["attempted"] and attempt["state"] in {"finished", "aborted"},
            f"{result_state} result requires a terminal operation attempt",
        )
    else:
        _require(wake_ref is not None, "held or require-context result requires a wake condition")

    execution_completed = attempt["attempted"] and attempt["state"] in {"finished", "aborted"}
    attempt_diagnostics = []
    if not attempt["attempted"]:
        attempt_diagnostics.append("operation_not_attempted")
    elif attempt["state"] == "aborted":
        attempt_diagnostics.append("operation_aborted")

    refresh = lane["loadedFrameworkRevision"] != root["frameworkRevision"]
    if settlement != "complete" or not settlement_refs:
        return {
            "kind": "lane-settlement-decision/v2",
            "queueId": root["queueId"],
            "queueRevision": root["queueRevision"],
            "eventCursor": root["eventCursor"],
            "eventHeadSha256": root["eventHeadSha256"],
            "frameworkRevision": root["frameworkRevision"],
            "laneId": lane["laneId"],
            "itemId": claim["itemId"],
            "status": "hold",
            "itemTerminalStatus": "unknown",
            "laneNextState": "settling",
            "nextAction": "settle_resources",
            "successorEligible": False,
            "frameworkRefreshRequired": refresh,
            "operationAttempted": attempt["attempted"],
            "attemptState": attempt["state"],
            "executionCompleted": execution_completed,
            "dispositionComplete": False,
            "operationRef": operation_ref,
            "operationSha256": operation_digest,
            "wakeConditionRef": wake_ref,
            "wakeConditionSha256": wake_digest,
            "terminalReceiptRef": terminal_ref,
            "terminalReceiptSha256": terminal_digest,
            "settlementEvidenceRefs": settlement_refs,
            "diagnosticCodes": sorted(set(["resource_settlement_incomplete", *attempt_diagnostics])),
            "authorityEffect": "none",
        }

    terminal = "held" if observation["resultState"] == "require_context" else observation["resultState"]
    return {
        "kind": "lane-settlement-decision/v2",
        "queueId": root["queueId"],
        "queueRevision": root["queueRevision"],
        "eventCursor": root["eventCursor"],
        "eventHeadSha256": root["eventHeadSha256"],
        "frameworkRevision": root["frameworkRevision"],
        "laneId": lane["laneId"],
        "itemId": claim["itemId"],
        "status": "normalized",
        "itemTerminalStatus": terminal,
        "laneNextState": "idle",
        "nextAction": "refresh_before_next" if refresh else "claim_next",
        "successorEligible": not refresh,
        "frameworkRefreshRequired": refresh,
        "operationAttempted": attempt["attempted"],
        "attemptState": attempt["state"],
        "executionCompleted": execution_completed,
        "dispositionComplete": True,
        "operationRef": operation_ref,
        "operationSha256": operation_digest,
        "wakeConditionRef": wake_ref,
        "wakeConditionSha256": wake_digest,
        "terminalReceiptRef": terminal_ref,
        "terminalReceiptSha256": terminal_digest,
        "settlementEvidenceRefs": settlement_refs,
        "diagnosticCodes": attempt_diagnostics,
        "authorityEffect": "none",
    }
