"""Resolve ownership and advancement for one externally executed Workflow node."""

SHA256_PREFIX = "sha256:"

LAUNCHER_STATES = {"not_started", "running", "exited_zero", "exited_nonzero"}
CHILD_STATES = {
    "not_observed",
    "submitted",
    "running",
    "terminal_success",
    "terminal_failure",
}
ADOPTION_STATES = {"not_required", "pending", "acknowledged", "rejected"}
SETTLEMENT_STATES = {"not_observed", "pending", "settled"}
DEADLINE_STATES = {"within_budget", "exhausted"}
FAILURE_CLASSES = {
    None,
    "provider_capability_missing",
    "launch_transport_failed",
    "execution_timeout",
    "execution_failed",
    "result_invalid",
}


def _require(condition, message):
    if not condition:
        raise ValueError(message)


def _digest(value, name, nullable=False):
    if nullable and value is None:
        return None
    _require(
        isinstance(value, str)
        and value.startswith(SHA256_PREFIX)
        and len(value) == 71
        and all(character in "0123456789abcdef" for character in value[7:]),
        f"{name} must be a SHA-256 digest",
    )
    return value


def resolve(payload):
    fields = {
        "kind",
        "schemaVersion",
        "executionRef",
        "executionRevision",
        "attemptDigest",
        "launcherState",
        "commandStarted",
        "providerChildState",
        "providerChildIdentityDigest",
        "providerResultDigest",
        "adoptionState",
        "adoptionEvidenceDigest",
        "settlementState",
        "settlementEvidenceDigest",
        "deadlineState",
        "failureClass",
        "authorityEffect",
    }
    _require(isinstance(payload, dict) and set(payload) == fields, "request fields must be closed")
    _require(
        payload["kind"] == "external-execution-lifecycle-request/v1"
        and payload["schemaVersion"] == 1,
        "request kind is unsupported",
    )
    _require(isinstance(payload["executionRef"], str) and payload["executionRef"], "executionRef is required")
    _require(
        isinstance(payload["executionRevision"], str) and payload["executionRevision"],
        "executionRevision is required",
    )
    attempt_digest = _digest(payload["attemptDigest"], "attemptDigest")
    launcher = payload["launcherState"]
    child = payload["providerChildState"]
    adoption = payload["adoptionState"]
    settlement = payload["settlementState"]
    deadline = payload["deadlineState"]
    failure = payload["failureClass"]
    _require(launcher in LAUNCHER_STATES, "launcherState is unsupported")
    _require(isinstance(payload["commandStarted"], bool), "commandStarted must be boolean")
    _require(child in CHILD_STATES, "providerChildState is unsupported")
    child_digest = _digest(payload["providerChildIdentityDigest"], "providerChildIdentityDigest", nullable=True)
    result_digest = _digest(payload["providerResultDigest"], "providerResultDigest", nullable=True)
    _require(adoption in ADOPTION_STATES, "adoptionState is unsupported")
    adoption_digest = _digest(payload["adoptionEvidenceDigest"], "adoptionEvidenceDigest", nullable=True)
    _require(settlement in SETTLEMENT_STATES, "settlementState is unsupported")
    settlement_digest = _digest(payload["settlementEvidenceDigest"], "settlementEvidenceDigest", nullable=True)
    _require(deadline in DEADLINE_STATES, "deadlineState is unsupported")
    _require(failure in FAILURE_CLASSES, "failureClass is unsupported")
    _require(payload["authorityEffect"] == "none", "authorityEffect must be none")

    child_observed = child != "not_observed"
    child_terminal = child in {"terminal_success", "terminal_failure"}
    _require(child_observed == (child_digest is not None), "provider child identity presence is inconsistent")
    _require(child_terminal == (result_digest is not None), "provider result presence is inconsistent")
    _require(
        (adoption == "acknowledged") == (adoption_digest is not None),
        "adoption evidence presence is inconsistent",
    )
    _require(
        (settlement == "settled") == (settlement_digest is not None),
        "settlement evidence presence is inconsistent",
    )
    _require(not payload["commandStarted"] or launcher != "not_started", "started command cannot have a not_started launcher")
    _require(not child_observed or payload["commandStarted"], "provider child requires a started command")
    _require(not child_observed or adoption != "not_required", "observed provider child requires adoption disposition")
    _require(child_terminal or settlement != "settled", "only a terminal provider child can be settled")
    _require(child != "terminal_success" or failure is None, "successful child cannot carry a failure class")
    _require(child != "terminal_failure" or failure in {"execution_timeout", "execution_failed", "result_invalid"}, "failed child requires a terminal execution failure class")

    if child in {"submitted", "running"}:
        if adoption == "rejected":
            status = "hold"
            ownership = "provider_child"
            next_action = "reconcile_child_adoption"
            reasons = ["provider_child_adoption_rejected"]
        elif adoption == "pending":
            status = "awaiting_adoption"
            ownership = "provider_child"
            next_action = "attest_child_adoption"
            reasons = [f"provider_child_{child}", "child_adoption_pending"]
        else:
            status = "monitoring"
            ownership = "provider_child"
            next_action = "observe_provider_child"
            reasons = [f"provider_child_{child}", "child_adoption_acknowledged"]
        advance_allowed = False
        retry_allowed = False
    elif child_terminal:
        if adoption != "acknowledged":
            status = "hold"
            ownership = "provider_child"
            next_action = "reconcile_child_adoption"
            reasons = ["terminal_child_not_adopted"]
            advance_allowed = False
            retry_allowed = False
        elif settlement != "settled":
            status = "terminal_ready"
            ownership = "provider_child"
            next_action = "settle_terminal_execution"
            reasons = [f"provider_child_{child}", "terminal_settlement_pending"]
            advance_allowed = False
            retry_allowed = False
        else:
            status = "settled"
            ownership = "settled"
            next_action = "advance_workflow"
            reasons = [f"provider_child_{child}", "terminal_settlement_observed"]
            advance_allowed = True
            retry_allowed = child == "terminal_failure" and failure in {"execution_timeout", "result_invalid"}
    elif failure == "provider_capability_missing":
        status = "hold"
        ownership = "none"
        next_action = "await_changed_capability"
        reasons = ["provider_capability_missing", "no_provider_child_observed"]
        advance_allowed = True
        retry_allowed = False
    elif launcher == "not_started":
        status = "ready_to_launch"
        ownership = "none"
        next_action = "start_external_execution"
        reasons = ["launcher_not_started"]
        advance_allowed = False
        retry_allowed = False
    elif launcher == "running":
        status = "launching"
        ownership = "launcher"
        next_action = "observe_launch_or_child"
        reasons = ["launcher_running", f"deadline_{deadline}"]
        advance_allowed = False
        retry_allowed = False
    elif failure in {"launch_transport_failed", "execution_timeout", "result_invalid"} or deadline == "exhausted":
        status = "retryable_failure"
        ownership = "none"
        next_action = "retry_after_changed_attempt"
        reasons = [failure or "deadline_exhausted", "no_provider_child_observed"]
        advance_allowed = True
        retry_allowed = True
    else:
        status = "hold"
        ownership = "none"
        next_action = "inspect_external_execution_failure"
        reasons = [failure or "launcher_exited_without_terminal_evidence", "no_provider_child_observed"]
        advance_allowed = True
        retry_allowed = False

    return {
        "kind": "external-execution-lifecycle-decision/v1",
        "schemaVersion": 1,
        "executionRef": payload["executionRef"],
        "executionRevision": payload["executionRevision"],
        "attemptDigest": attempt_digest,
        "status": status,
        "executionOwnership": ownership,
        "advanceAllowed": advance_allowed,
        "retryAllowed": retry_allowed,
        "nextAction": next_action,
        "reasonCodes": sorted(reasons),
        "providerChildIdentityDigest": child_digest,
        "providerResultDigest": result_digest,
        "adoptionEvidenceDigest": adoption_digest,
        "settlementEvidenceDigest": settlement_digest,
        "authorityEffect": "none",
    }
