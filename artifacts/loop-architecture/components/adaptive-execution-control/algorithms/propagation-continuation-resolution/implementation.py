"""Resolve a safe, qualified continuation after work-change propagation."""

from __future__ import annotations

import hashlib
import json
import re


SHA256 = re.compile(r"^sha256:[0-9a-f]{64}$")
ALIGNMENT_PASS = {"aligned", "aligned_with_qualifications"}
ALIGNMENT_HOLD = {"clarification_required"}
ALIGNMENT_STOP = {"conflict", "rejected", "round_limit_reached"}
PROPAGATION_STATUSES = {
    "awaiting_application",
    "awaiting_verification",
    "awaiting_accepted_outcome_join",
    "complete",
}
OPERATION_KINDS = {"apply_change", "verify_change", "join_accepted_outcome", "none"}
RECEIPT_KINDS = {"application", "verification", "accepted_outcome_join", "none"}
CANDIDATE_ROLES = {"primary", "fallback", "refresh", "reconciliation"}
COMPATIBILITY = {"qualified", "unqualified", "unknown"}
ATTEMPT_STATUSES = {
    "not_started",
    "failed",
    "timed_out",
    "rejected",
    "succeeded",
    "effect_unknown",
}
FAILURE_CLASSES = {
    "none",
    "transient",
    "throttled",
    "timeout",
    "dependency_unavailable",
    "stale_revision",
    "semantic_conflict",
    "contract_invalid",
    "authorization_denied",
    "capability_unavailable",
    "effect_unknown",
    "non_idempotent_partial_effect",
    "application_rejected",
    "verification_failed",
    "unknown",
}
REPLAY_SAFETY = {
    "pure",
    "idempotent",
    "deduplicated",
    "compensatable",
    "non_repeatable",
    "unknown",
}
RETRY_SAFE = {"pure", "idempotent", "deduplicated"}
DEFAULT_FAIL_FAST = {
    "semantic_conflict",
    "contract_invalid",
    "authorization_denied",
    "application_rejected",
    "verification_failed",
}
RUBRIC_REF = (
    "artifacts/loop-architecture/components/adaptive-execution-control/algorithms/"
    "propagation-continuation-resolution/evaluation/rubric.json"
)
PROPAGATION_ALGORITHM_REF = (
    "artifacts/loop-architecture/components/adaptive-execution-control/algorithms/"
    "work-change-propagation-resolution/algorithm.json"
)
PROPAGATION_INPUT_REF = (
    "artifacts/loop-architecture/components/adaptive-execution-control/algorithms/"
    "work-change-propagation-resolution/schemas/input.schema.json"
)


def _digest(value):
    encoded = json.dumps(
        value, ensure_ascii=False, sort_keys=True, separators=(",", ":")
    ).encode("utf-8")
    return "sha256:" + hashlib.sha256(encoded).hexdigest()


def _closed(value, fields, name):
    if not isinstance(value, dict):
        raise ValueError(f"{name} must be an object")
    expected = set(fields)
    actual = set(value)
    if expected != actual:
        missing = sorted(expected - actual)
        unexpected = sorted(actual - expected)
        details = []
        if missing:
            details.append("missing " + ", ".join(missing))
        if unexpected:
            details.append("unexpected " + ", ".join(unexpected))
        raise ValueError(f"{name} has invalid fields: {'; '.join(details)}")
    return value


def _ref(value, name, *, nullable=False):
    if nullable and value is None:
        return None
    if not isinstance(value, str) or not value or any(character.isspace() for character in value):
        suffix = " or null" if nullable else ""
        raise ValueError(f"{name} must be a non-empty opaque ref{suffix}")
    return value


def _sha256(value, name, *, nullable=False):
    if nullable and value is None:
        return None
    if not isinstance(value, str) or not SHA256.fullmatch(value):
        suffix = " or null" if nullable else ""
        raise ValueError(f"{name} must be a sha256 digest{suffix}")
    return value


def _refs(value, name, *, non_empty=False):
    if not isinstance(value, list) or any(
        not isinstance(item, str)
        or not item
        or any(character.isspace() for character in item)
        for item in value
    ):
        raise ValueError(f"{name} must be an array of opaque refs")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must contain unique refs")
    if non_empty and not value:
        raise ValueError(f"{name} must not be empty")
    return sorted(value)


def _candidate(value, index):
    name = f"candidateAlgorithms[{index}]"
    item = _closed(
        value,
        {
            "algorithmRef",
            "role",
            "compatibility",
            "inputContractRef",
            "supportedOperationKinds",
            "requiredInputRefs",
            "availableInputRefs",
            "validationEvidenceRefs",
        },
        name,
    )
    _ref(item["algorithmRef"], f"{name}.algorithmRef")
    _ref(item["inputContractRef"], f"{name}.inputContractRef")
    if item["role"] not in CANDIDATE_ROLES:
        raise ValueError(f"{name}.role is unsupported")
    if item["compatibility"] not in COMPATIBILITY:
        raise ValueError(f"{name}.compatibility is unsupported")
    operations = _refs(
        item["supportedOperationKinds"], f"{name}.supportedOperationKinds", non_empty=True
    )
    if not set(operations).issubset(OPERATION_KINDS - {"none"}):
        raise ValueError(f"{name}.supportedOperationKinds contains an unsupported operation")
    return {
        **item,
        "supportedOperationKinds": operations,
        "requiredInputRefs": _refs(item["requiredInputRefs"], f"{name}.requiredInputRefs"),
        "availableInputRefs": _refs(item["availableInputRefs"], f"{name}.availableInputRefs"),
        "validationEvidenceRefs": _refs(
            item["validationEvidenceRefs"], f"{name}.validationEvidenceRefs"
        ),
    }


def _normalize(payload):
    request = _closed(
        payload,
        {
            "kind",
            "propagation",
            "semanticAlignment",
            "candidateAlgorithms",
            "attempt",
            "failure",
            "recoveryPolicy",
        },
        "request",
    )
    if request["kind"] != "propagation-continuation-request/v1":
        raise ValueError("request.kind is unsupported")

    propagation = _closed(
        request["propagation"],
        {
            "propagationId",
            "successorRevision",
            "status",
            "nextOperationRef",
            "nextOperationKind",
            "requiredReceiptKind",
            "impactAssessmentDigest",
        },
        "propagation",
    )
    _sha256(propagation["propagationId"], "propagation.propagationId")
    _ref(propagation["successorRevision"], "propagation.successorRevision")
    if propagation["status"] not in PROPAGATION_STATUSES:
        raise ValueError("propagation.status is unsupported")
    _ref(propagation["nextOperationRef"], "propagation.nextOperationRef", nullable=True)
    if propagation["nextOperationKind"] not in OPERATION_KINDS:
        raise ValueError("propagation.nextOperationKind is unsupported")
    if propagation["requiredReceiptKind"] not in RECEIPT_KINDS:
        raise ValueError("propagation.requiredReceiptKind is unsupported")
    _sha256(propagation["impactAssessmentDigest"], "propagation.impactAssessmentDigest")
    if propagation["status"] == "complete":
        if propagation["nextOperationKind"] != "none" or propagation["nextOperationRef"] is not None:
            raise ValueError("complete propagation cannot expose a next operation")
    elif propagation["nextOperationKind"] == "none" or propagation["nextOperationRef"] is None:
        raise ValueError("incomplete propagation requires an exact next operation")

    alignment = _closed(
        request["semanticAlignment"],
        {"decisionRef", "decisionDigest", "status"},
        "semanticAlignment",
    )
    _ref(alignment["decisionRef"], "semanticAlignment.decisionRef")
    _sha256(alignment["decisionDigest"], "semanticAlignment.decisionDigest")
    if alignment["status"] not in ALIGNMENT_PASS | ALIGNMENT_HOLD | ALIGNMENT_STOP:
        raise ValueError("semanticAlignment.status is unsupported")

    if not isinstance(request["candidateAlgorithms"], list):
        raise ValueError("candidateAlgorithms must be an array")
    candidates = [
        _candidate(value, index)
        for index, value in enumerate(request["candidateAlgorithms"])
    ]
    identities = [(item["algorithmRef"], item["role"]) for item in candidates]
    if len(identities) != len(set(identities)):
        raise ValueError("candidateAlgorithms must contain unique algorithmRef and role pairs")
    candidates.sort(key=lambda item: (item["role"], item["algorithmRef"]))

    attempt = _closed(
        request["attempt"],
        {
            "index",
            "maximumAttempts",
            "lastStatus",
            "previousFailureFingerprint",
            "sameFingerprintCount",
        },
        "attempt",
    )
    for field in ("index", "maximumAttempts", "sameFingerprintCount"):
        if (
            not isinstance(attempt[field], int)
            or isinstance(attempt[field], bool)
            or attempt[field] < 0
        ):
            raise ValueError(f"attempt.{field} must be a non-negative integer")
    if attempt["maximumAttempts"] < 1:
        raise ValueError("attempt.maximumAttempts must be at least 1")
    if attempt["index"] >= attempt["maximumAttempts"]:
        raise ValueError("attempt.index must be below maximumAttempts")
    if attempt["lastStatus"] not in ATTEMPT_STATUSES:
        raise ValueError("attempt.lastStatus is unsupported")
    _sha256(
        attempt["previousFailureFingerprint"],
        "attempt.previousFailureFingerprint",
        nullable=True,
    )

    failure = _closed(
        request["failure"], {"class", "evidenceRefs", "retryAfterRef"}, "failure"
    )
    if failure["class"] not in FAILURE_CLASSES:
        raise ValueError("failure.class is unsupported")
    evidence_refs = _refs(failure["evidenceRefs"], "failure.evidenceRefs")
    _ref(failure["retryAfterRef"], "failure.retryAfterRef", nullable=True)
    failure_status = attempt["lastStatus"] in {"failed", "timed_out", "rejected", "effect_unknown"}
    if failure_status and failure["class"] == "none":
        raise ValueError("a failed attempt requires a failure class")
    if not failure_status and failure["class"] != "none":
        raise ValueError("failure class requires a failed attempt status")

    policy = _closed(
        request["recoveryPolicy"],
        {
            "retryableFailureClasses",
            "failFastFailureClasses",
            "replaySafety",
            "retryBudgetRemaining",
            "maximumSameFingerprintRetries",
            "backoffPolicyRef",
            "refreshPolicyRef",
            "compensationRef",
            "retryLayerOwnerRef",
        },
        "recoveryPolicy",
    )
    retryable = _refs(
        policy["retryableFailureClasses"], "recoveryPolicy.retryableFailureClasses"
    )
    fail_fast = _refs(
        policy["failFastFailureClasses"], "recoveryPolicy.failFastFailureClasses"
    )
    if not set(retryable).issubset(FAILURE_CLASSES - {"none"}):
        raise ValueError("recoveryPolicy.retryableFailureClasses contains an unsupported class")
    if not set(fail_fast).issubset(FAILURE_CLASSES - {"none"}):
        raise ValueError("recoveryPolicy.failFastFailureClasses contains an unsupported class")
    if set(retryable) & set(fail_fast):
        raise ValueError("retryable and fail-fast failure classes must be disjoint")
    if policy["replaySafety"] not in REPLAY_SAFETY:
        raise ValueError("recoveryPolicy.replaySafety is unsupported")
    for field in ("retryBudgetRemaining", "maximumSameFingerprintRetries"):
        if (
            not isinstance(policy[field], int)
            or isinstance(policy[field], bool)
            or policy[field] < 0
        ):
            raise ValueError(f"recoveryPolicy.{field} must be a non-negative integer")
    for field in ("backoffPolicyRef", "refreshPolicyRef", "compensationRef"):
        _ref(policy[field], f"recoveryPolicy.{field}", nullable=True)
    _ref(policy["retryLayerOwnerRef"], "recoveryPolicy.retryLayerOwnerRef")

    return {
        "propagation": dict(propagation),
        "semanticAlignment": dict(alignment),
        "candidateAlgorithms": candidates,
        "attempt": dict(attempt),
        "failure": {**failure, "evidenceRefs": evidence_refs},
        "recoveryPolicy": {
            **policy,
            "retryableFailureClasses": retryable,
            "failFastFailureClasses": fail_fast,
        },
    }


def _summaries(candidates, operation_kind):
    summaries = []
    for item in candidates:
        missing = sorted(set(item["requiredInputRefs"]) - set(item["availableInputRefs"]))
        supports = operation_kind in item["supportedOperationKinds"]
        evidence_ready = bool(item["validationEvidenceRefs"])
        complete = not missing and supports and evidence_ready
        reasons = []
        if item["compatibility"] != "qualified":
            reasons.append(f"compatibility_{item['compatibility']}")
        if not supports:
            reasons.append("operation_not_supported")
        if missing:
            reasons.extend(f"input_missing:{ref}" for ref in missing)
        if not evidence_ready:
            reasons.append("validation_evidence_missing")
        if not reasons:
            reasons.append("qualified_input_closure_complete")
        summaries.append(
            {
                "algorithmRef": item["algorithmRef"],
                "role": item["role"],
                "compatibility": item["compatibility"],
                "inputClosureComplete": complete,
                "missingInputRefs": missing,
                "reasonCodes": sorted(reasons),
            }
        )
    return summaries


def _select(candidates, summaries, role, operation_kind):
    summary_by_key = {(item["algorithmRef"], item["role"]): item for item in summaries}
    eligible = [
        item
        for item in candidates
        if item["role"] == role
        and item["compatibility"] == "qualified"
        and operation_kind in item["supportedOperationKinds"]
        and summary_by_key[(item["algorithmRef"], item["role"])]["inputClosureComplete"]
    ]
    return sorted(eligible, key=lambda item: item["algorithmRef"])[0] if eligible else None


def resolve(payload):
    request = _normalize(payload)
    propagation = request["propagation"]
    alignment = request["semanticAlignment"]
    candidates = request["candidateAlgorithms"]
    attempt = request["attempt"]
    failure = request["failure"]
    policy = request["recoveryPolicy"]
    operation_kind = propagation["nextOperationKind"]
    summaries = _summaries(candidates, operation_kind) if operation_kind != "none" else []

    primary = _select(candidates, summaries, "primary", operation_kind)
    fallback = _select(candidates, summaries, "fallback", operation_kind)
    refresh = _select(candidates, summaries, "refresh", operation_kind)
    reconciliation = _select(candidates, summaries, "reconciliation", operation_kind)

    failure_fingerprint = None
    unchanged_failure_count = 0
    if failure["class"] != "none":
        failure_fingerprint = _digest(
            {
                "propagationId": propagation["propagationId"],
                "operationKind": operation_kind,
                "failureClass": failure["class"],
                "evidenceRefs": failure["evidenceRefs"],
            }
        )
        unchanged_failure_count = (
            attempt["sameFingerprintCount"] + 1
            if failure_fingerprint == attempt["previousFailureFingerprint"]
            else 0
        )

    status = None
    action = None
    selected = None
    operation_request = None
    reasons = []

    if alignment["status"] in ALIGNMENT_HOLD:
        status, action = "hold", "request_context"
        reasons.append("receiver_understanding_alignment_pending")
    elif alignment["status"] in ALIGNMENT_STOP:
        status, action = "fail_fast", "stop_propagation"
        reasons.append(f"receiver_understanding_{alignment['status']}")
    elif propagation["status"] == "complete":
        status, action = "complete", "none"
        reasons.append("propagation_receipt_chain_complete")
    elif attempt["lastStatus"] == "succeeded":
        status, action = "receipt_reentry_ready", "reenter_work_change_propagation"
        reasons.append("operation_succeeded_reenter_for_receipt_resolution")
        operation_request = {
            "kind": "runtime-operation-request/v1",
            "operationRef": f"operation:reenter:{propagation['successorRevision']}",
            "operationKind": "reenter_work_change_propagation",
            "algorithmRef": PROPAGATION_ALGORITHM_REF,
            "inputContractRef": PROPAGATION_INPUT_REF,
            "propagationId": propagation["propagationId"],
            "authorityEffect": "none",
        }
    elif attempt["lastStatus"] == "effect_unknown" or failure["class"] in {
        "effect_unknown",
        "non_idempotent_partial_effect",
    } or (
        failure["class"] != "none" and policy["replaySafety"] in {"non_repeatable", "unknown"}
    ):
        status = "effect_reconciliation_required"
        reasons.append("effect_state_must_be_reconciled_before_any_retry")
        if reconciliation is None:
            action = "request_context"
            reasons.append("qualified_reconciliation_algorithm_unavailable")
        else:
            action, selected = "invoke_algorithm", reconciliation
    elif failure["class"] == "stale_revision":
        status = "refresh_required"
        reasons.append("stale_revision_requires_refresh_and_requalification")
        if refresh is None:
            action = "request_context"
            reasons.append("qualified_refresh_algorithm_unavailable")
        else:
            action, selected = "refresh_and_requalify", refresh
    elif failure["class"] in set(policy["failFastFailureClasses"]) | DEFAULT_FAIL_FAST:
        status, action = "fail_fast", "stop_propagation"
        reasons.append(f"non_retryable_failure:{failure['class']}")
    elif failure["class"] != "none":
        retry_eligible = (
            failure["class"] in policy["retryableFailureClasses"]
            and policy["replaySafety"] in RETRY_SAFE
            and policy["retryBudgetRemaining"] > 0
            and attempt["index"] + 1 < attempt["maximumAttempts"]
            and unchanged_failure_count <= policy["maximumSameFingerprintRetries"]
            and policy["backoffPolicyRef"] is not None
            and primary is not None
        )
        if retry_eligible:
            status, action, selected = "retry_eligible", "retry_after_backoff", primary
            reasons.append("bounded_replay_safe_retry_eligible")
        elif fallback is not None:
            status, action, selected = "fallback_ready", "invoke_fallback_algorithm", fallback
            reasons.append("retry_not_eligible_qualified_fallback_selected")
        else:
            status, action = "fail_fast", "stop_propagation"
            reasons.append("retry_not_eligible_and_no_qualified_fallback")
            if policy["replaySafety"] not in RETRY_SAFE:
                reasons.append("replay_safety_not_established")
            if unchanged_failure_count > policy["maximumSameFingerprintRetries"]:
                reasons.append("unchanged_failure_fingerprint_budget_exhausted")
            if policy["retryBudgetRemaining"] == 0:
                reasons.append("retry_budget_exhausted")
            if attempt["index"] + 1 >= attempt["maximumAttempts"]:
                reasons.append("attempt_budget_exhausted")
    elif primary is not None:
        status, action, selected = "ready_to_continue", "invoke_algorithm", primary
        reasons.append("qualified_algorithm_and_input_closure_ready")
    else:
        unknown_or_incomplete = any(
            item["compatibility"] == "unknown" or not item["inputClosureComplete"]
            for item in summaries
        )
        if unknown_or_incomplete:
            status, action = "hold", "request_context"
            reasons.append("algorithm_qualification_or_input_closure_incomplete")
        else:
            status, action = "fail_fast", "stop_propagation"
            reasons.append("no_compatible_continuation_algorithm")

    if selected is not None:
        operation_request = {
            "kind": "runtime-operation-request/v1",
            "operationRef": propagation["nextOperationRef"],
            "operationKind": operation_kind,
            "algorithmRef": selected["algorithmRef"],
            "inputContractRef": selected["inputContractRef"],
            "propagationId": propagation["propagationId"],
            "authorityEffect": "none",
        }

    result = {
        "kind": "propagation-continuation-decision/v1",
        "schemaVersion": 1,
        "propagationId": propagation["propagationId"],
        "successorRevision": propagation["successorRevision"],
        "semanticAlignmentDigest": alignment["decisionDigest"],
        "status": status,
        "action": action,
        "selectedAlgorithmRef": selected["algorithmRef"] if selected else None,
        "candidateSummary": summaries,
        "retryDecision": {
            "failureClass": failure["class"],
            "replaySafety": policy["replaySafety"],
            "attemptIndex": attempt["index"],
            "nextAttemptIndex": (
                attempt["index"] + 1 if status == "retry_eligible" else None
            ),
            "retryBudgetRemaining": policy["retryBudgetRemaining"],
            "nextRetryBudgetRemaining": (
                policy["retryBudgetRemaining"] - 1
                if status == "retry_eligible"
                else None
            ),
            "failureFingerprint": failure_fingerprint,
            "unchangedFailureCount": unchanged_failure_count,
            "backoffPolicyRef": (
                policy["backoffPolicyRef"] if status == "retry_eligible" else None
            ),
            "retryLayerOwnerRef": policy["retryLayerOwnerRef"],
        },
        "operationRequest": operation_request,
        "rubricRef": RUBRIC_REF,
        "rubricStage": "propagation_continuation",
        "reasonCodes": sorted(set(reasons)),
        "runtimeEffect": "none",
        "authorityEffect": "none",
    }
    result["decisionDigest"] = _digest(result)
    return result


if __name__ == "__main__":
    raise SystemExit("Import resolve(payload); no standalone runtime effect is provided.")
