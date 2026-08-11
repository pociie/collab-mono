#!/usr/bin/env python3
"""Classify a phase operation snapshot without mutating runtime state."""

from __future__ import annotations

import argparse
import json
import sys
from collections import Counter
from pathlib import Path
from typing import Any


STATES = {
    "planned", "ready", "executing", "candidate", "validating", "accepted",
    "integrated", "blocked_external", "replan_required", "completed", "superseded",
}
ATTEMPT_STATES = {"active", "completed", "rejected", "failed", "superseded"}
WORKER_CLASSES = (
    "currentActiveOwned", "currentSettledReleasable", "currentExplicitlyRetained",
    "currentExternalTerminal", "currentStaleRetentionMetadata", "currentReleasePending",
    "currentReleaseUnknown", "currentTerminalPresenceUnknown", "otherPhase",
    "unboundStaleRetentionMetadata", "unboundLiveOrUnknown",
)


def load_document(source: str) -> dict[str, Any]:
    if source == "-":
        value = json.load(sys.stdin)
    else:
        with Path(source).open(encoding="utf-8") as handle:
            value = json.load(handle)
    if not isinstance(value, dict):
        raise ValueError("snapshot input must be a JSON object")
    return value


def _object(value: Any) -> dict[str, Any]:
    return value if isinstance(value, dict) else {}


def _list(value: Any) -> list[Any]:
    return value if isinstance(value, list) else []


def validate(document: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    if document.get("schemaVersion") != "phase-operation-snapshot/v2":
        errors.append("schemaVersion must be phase-operation-snapshot/v2")
    if not isinstance(document.get("snapshotDigest"), str) or not document.get("snapshotDigest"):
        errors.append("snapshotDigest is required")

    snapshot = _object(document.get("snapshot"))
    for key in ("capturedAt", "plan", "phase", "attempts", "runtime", "predecessorDecisions"):
        if key not in snapshot:
            errors.append(f"snapshot.{key} is required")

    plan = _object(snapshot.get("plan"))
    for key in (
        "planRef", "planDigest", "activePhaseId", "phaseDocumentRef",
        "phaseDocumentDigest", "phaseRevision",
    ):
        if plan.get(key) in (None, ""):
            errors.append(f"snapshot.plan.{key} is required")
    if not isinstance(plan.get("phaseRevision"), int) or plan.get("phaseRevision", 0) < 1:
        errors.append("snapshot.plan.phaseRevision must be a positive integer")
    limits = _object(plan.get("limits"))
    for key, maximum in (
        ("activeAttemptLimit", 1),
        ("sameFingerprintRetryLimit", 2),
        ("phaseRejectionLimit", 3),
    ):
        value = limits.get(key)
        if not isinstance(value, int) or value < 1 or value > maximum:
            errors.append(f"snapshot.plan.limits.{key} must be an integer from 1 to {maximum}")

    phase = _object(snapshot.get("phase"))
    if phase.get("state") not in STATES:
        errors.append("snapshot.phase.state is unknown")
    for key in ("ownerRef", "activeAttemptIds", "integrationRequired", "validationState", "integrationState"):
        if key not in phase or phase.get(key) in (None, ""):
            errors.append(f"snapshot.phase.{key} is required")

    attempts = [item for item in _list(snapshot.get("attempts")) if isinstance(item, dict)]
    attempt_ids: list[str] = []
    active_ids: list[str] = []
    for index, attempt in enumerate(attempts):
        attempt_id = attempt.get("attemptId")
        if not isinstance(attempt_id, str) or not attempt_id:
            errors.append(f"snapshot.attempts[{index}].attemptId is required")
        else:
            attempt_ids.append(attempt_id)
        if attempt.get("status") not in ATTEMPT_STATES:
            errors.append(f"snapshot.attempts[{index}].status is unknown")
        for key in ("taskId", "phaseId", "fingerprint"):
            if not isinstance(attempt.get(key), str) or not attempt.get(key):
                errors.append(f"snapshot.attempts[{index}].{key} is required")
        if attempt.get("phaseId") != plan.get("activePhaseId"):
            errors.append(f"snapshot.attempts[{index}].phaseId must match activePhaseId")
        if attempt.get("phaseRevision") != plan.get("phaseRevision"):
            errors.append(f"snapshot.attempts[{index}].phaseRevision must match phaseRevision")
        if attempt.get("status") == "active" and isinstance(attempt_id, str):
            active_ids.append(attempt_id)
    if len(attempt_ids) != len(set(attempt_ids)):
        errors.append("attemptId values must be unique")
    declared_active = phase.get("activeAttemptIds", [])
    if not isinstance(declared_active, list) or any(not isinstance(item, str) for item in declared_active):
        errors.append("snapshot.phase.activeAttemptIds must be a string array")
    elif sorted(declared_active) != sorted(active_ids):
        errors.append("activeAttemptIds must exactly match attempts with active status")

    runtime = _object(snapshot.get("runtime"))
    for key in (
        "dirtyIntegrationPathCount", "unresolvedLifecycleEvents", "canonicalConsumerCount",
    ):
        if not isinstance(runtime.get(key), int) or runtime.get(key, -1) < 0:
            errors.append(f"snapshot.runtime.{key} must be a non-negative integer")
    for key in ("readOnlyMutationObserved", "planProjectionMatches"):
        if not isinstance(runtime.get(key), bool):
            errors.append(f"snapshot.runtime.{key} must be boolean")
    worker_projection = _object(runtime.get("workerProjection"))
    for key in ("sourceRef", "sourceDigest"):
        if not isinstance(worker_projection.get(key), str) or not worker_projection.get(key):
            errors.append(f"snapshot.runtime.workerProjection.{key} is required")
    if not isinstance(worker_projection.get("observedWorkerCount"), int) or worker_projection.get(
        "observedWorkerCount", -1
    ) < 0:
        errors.append("snapshot.runtime.workerProjection.observedWorkerCount must be non-negative")
    worker_classes = _object(worker_projection.get("classes"))
    for key in WORKER_CLASSES:
        if not isinstance(worker_classes.get(key), int) or worker_classes.get(key, -1) < 0:
            errors.append(
                f"snapshot.runtime.workerProjection.classes.{key} must be a non-negative integer"
            )
    if all(isinstance(worker_classes.get(key), int) for key in WORKER_CLASSES):
        if sum(worker_classes[key] for key in WORKER_CLASSES) != worker_projection.get(
            "observedWorkerCount"
        ):
            errors.append("worker class counts must sum to observedWorkerCount")

    if phase.get("state") == "blocked_external" and not isinstance(phase.get("externalBlocker"), dict):
        errors.append("blocked_external state requires externalBlocker")
    if phase.get("validationState") == "accepted" and not phase.get("validationDecisionRef"):
        errors.append("accepted validation requires validationDecisionRef")
    if phase.get("integrationState") == "accepted" and not phase.get("integrationRecordRef"):
        errors.append("accepted integration requires integrationRecordRef")
    if phase.get("state") in {"candidate", "validating", "accepted", "integrated", "completed"}:
        if not phase.get("candidateCommit") or not phase.get("candidateTree"):
            errors.append(f"{phase.get('state')} state requires candidateCommit and candidateTree")
    return errors


def _result(
    document: dict[str, Any], operational: str, phase_decision: str,
    task_kinds: list[str], reasons: list[str], next_action: str,
    transition: dict[str, str] | None = None,
) -> dict[str, Any]:
    snapshot = _object(document.get("snapshot"))
    plan = _object(snapshot.get("plan"))
    worker_projection = _object(_object(snapshot.get("runtime")).get("workerProjection"))
    return {
        "schemaVersion": "phase-operation-decision/v1",
        "status": "report_only",
        "planRef": plan.get("planRef"),
        "planDigest": plan.get("planDigest"),
        "phaseId": plan.get("activePhaseId"),
        "phaseRevision": plan.get("phaseRevision"),
        "inputSnapshotDigest": document.get("snapshotDigest"),
        "workerProjectionRef": worker_projection.get("sourceRef"),
        "workerProjectionDigest": worker_projection.get("sourceDigest"),
        "operationalDecision": operational,
        "phaseDecision": phase_decision,
        "newTaskAllowed": any(kind != "transition_only" for kind in task_kinds),
        "allowedTaskKinds": task_kinds,
        "recommendedTransition": transition,
        "recommendedSuccessorPhaseId": plan.get("successorPhaseId"),
        "reasons": reasons,
        "nextAction": next_action,
    }


def evaluate(document: dict[str, Any]) -> dict[str, Any]:
    errors = validate(document)
    if errors:
        return _result(
            document, "stop_safety", "stay", [],
            [f"invalid_snapshot: {error}" for error in errors],
            "Repair and independently review the snapshot; do not create or advance work.",
        )

    snapshot = _object(document["snapshot"])
    phase = _object(snapshot["phase"])
    runtime = _object(snapshot["runtime"])
    worker_classes = _object(_object(runtime["workerProjection"])["classes"])
    attempts = [item for item in snapshot["attempts"] if isinstance(item, dict)]
    state = str(phase["state"])

    if runtime["readOnlyMutationObserved"]:
        return _result(document, "stop_safety", "stay", [], ["read_only_mutation"],
                       "Stop the mutating lane, preserve evidence, and require HITL reconciliation.")

    settlement_reasons: list[str] = []
    limits = _object(_object(snapshot["plan"]).get("limits"))
    if len(phase["activeAttemptIds"]) > limits["activeAttemptLimit"]:
        settlement_reasons.append("multiple_active_attempts")
    if phase["activeAttemptIds"] and state not in {"executing", "validating"}:
        settlement_reasons.append("active_attempt_in_nonworking_phase_state")
    if worker_classes["currentActiveOwned"] != len(phase["activeAttemptIds"]):
        settlement_reasons.append("worker_attempt_projection_mismatch")
    if runtime["canonicalConsumerCount"] != 1:
        settlement_reasons.append("canonical_consumer_count_not_one")
    if runtime["unresolvedLifecycleEvents"] > 0:
        settlement_reasons.append("unresolved_lifecycle_events")
    if not runtime["planProjectionMatches"]:
        settlement_reasons.append("plan_projection_mismatch")
    if worker_classes["currentSettledReleasable"] > 0:
        settlement_reasons.append("current_phase_settled_workers_releasable")
    if worker_classes["currentReleasePending"] > 0:
        settlement_reasons.append("current_phase_worker_release_pending")
    if worker_classes["currentReleaseUnknown"] > 0:
        settlement_reasons.append("current_phase_worker_release_unknown")
    if worker_classes["currentTerminalPresenceUnknown"] > 0:
        settlement_reasons.append("current_phase_terminal_presence_unknown")
    if worker_classes["unboundLiveOrUnknown"] > 0:
        settlement_reasons.append("unbound_live_or_unknown_worker")
    if state == "completed" and worker_classes["currentActiveOwned"] > 0:
        settlement_reasons.append("completed_phase_has_working_workers")
    if settlement_reasons:
        return _result(document, "checkpoint", "stay", [], settlement_reasons,
                       "Checkpoint owners, settle lifecycle state, and refresh the snapshot before dispatch or transition.")

    if phase["integrationRequired"] and runtime["dirtyIntegrationPathCount"] > 0 and state in {
        "accepted", "integrated", "completed"
    }:
        return _result(document, "hold_integration", "stay", [], ["dirty_integration_paths"],
                       "Settle integration ownership and refresh the exact candidate binding.")

    predecessor_states = {
        item.get("state") for item in snapshot["predecessorDecisions"] if isinstance(item, dict)
    }
    if predecessor_states & {"pending", "blocked"}:
        return _result(document, "checkpoint", "stay", [], ["predecessor_decision_not_accepted"],
                       "Wait for or resolve the predecessor decision; do not create an equivalent phase Task.")

    rejected = [item for item in attempts if item.get("status") in {"rejected", "failed"}]
    fingerprints = Counter(
        str(item["fingerprint"]) for item in rejected if isinstance(item.get("fingerprint"), str)
    )
    if any(count >= limits["sameFingerprintRetryLimit"] for count in fingerprints.values()):
        return _result(document, "require_hitl", "replan", [], ["same_fingerprint_retry_limit_reached"],
                       "Close the repeated fingerprint and approve a revised phase contract before new work.",
                       {"fromState": state, "toState": "replan_required"})
    if len(rejected) >= limits["phaseRejectionLimit"]:
        return _result(document, "require_hitl", "replan", [], ["phase_rejection_limit_reached"],
                       "Record phase rejection exhaustion and approve a new phase revision.",
                       {"fromState": state, "toState": "replan_required"})

    blocker = _object(phase.get("externalBlocker"))
    if state == "blocked_external":
        changed = blocker.get("blockedOnDigest") != blocker.get("observedRecheckDigest")
        if not changed:
            return _result(document, "warn", "block_external", [], ["external_blocker_unchanged"],
                           "Remain blocked until the declared wake condition changes; create no new Task.")
        return _result(document, "checkpoint", "stay", ["blocker_reassessment"],
                       ["external_blocker_digest_changed"],
                       "Run one bounded blocker reassessment; implementation remains closed.")

    if state == "planned":
        return _result(document, "warn", "stay", [], ["phase_not_activated"],
                       "Activate the phase through an accepted predecessor transition record.")
    if state == "ready":
        return _result(document, "allow", "stay", ["implementation"], ["entry_gate_ready"],
                       "Create at most one bounded implementation attempt.")
    if state == "executing":
        if phase["activeAttemptIds"]:
            return _result(document, "allow", "stay", [], ["implementation_attempt_active"],
                           "Observe the active attempt.")
        if any(item.get("status") == "completed" for item in attempts):
            return _result(document, "allow", "advance", ["transition_only"],
                           ["implementation_attempt_completed"],
                           "Publish the candidate transition for the completed attempt; do not dispatch equivalent work.",
                           {"fromState": "executing", "toState": "candidate"})
        return _result(document, "allow", "stay", ["implementation"],
                       ["implementation_attempt_needed"],
                       "Create one bounded implementation attempt.")
    if state == "candidate":
        return _result(document, "allow", "advance", ["independent_validation"], ["candidate_ready_for_validation"],
                       "Bind an independent validator to the exact candidate commit and tree.",
                       {"fromState": "candidate", "toState": "validating"})
    if state == "validating":
        validation = phase["validationState"]
        if validation == "accepted":
            return _result(document, "allow", "advance", ["transition_only"], ["validation_accepted"],
                           "Publish a digest-bound transition record; do not revalidate the same candidate.",
                           {"fromState": "validating", "toState": "accepted"})
        if validation == "rejected":
            return _result(document, "warn", "stay", ["bounded_correction"], ["validation_rejected_with_budget"],
                           "Create one bounded correction with a linked retryOf and fingerprint.",
                           {"fromState": "validating", "toState": "executing"})
        return _result(document, "allow", "stay", [], ["validation_in_progress"],
                       "Wait for the bound validation decision; do not create another validator Task.")
    if state == "accepted":
        if not phase["integrationRequired"]:
            return _result(document, "allow", "complete", ["transition_only"], ["integration_not_required"],
                           "Publish the completion transition and settle the phase.",
                           {"fromState": "accepted", "toState": "completed"})
        if phase["integrationState"] == "accepted":
            return _result(document, "allow", "advance", ["transition_only"], ["integration_accepted"],
                           "Publish the integration transition for the exact accepted candidate.",
                           {"fromState": "accepted", "toState": "integrated"})
        if phase["integrationState"] == "rejected":
            return _result(document, "require_hitl", "replan", [], ["integration_rejected"],
                           "Reconcile contract drift or integration rejection before reopening work.",
                           {"fromState": "accepted", "toState": "replan_required"})
        return _result(document, "hold_integration", "stay", [], ["integration_decision_pending"],
                       "Wait for the scoped integration decision; do not repeat validation.")
    if state == "integrated":
        return _result(document, "allow", "complete", ["transition_only"], ["integration_settled"],
                       "Publish the completion record after final worker and worktree settlement.",
                       {"fromState": "integrated", "toState": "completed"})
    if state == "completed":
        if _object(snapshot["plan"]).get("successorPhaseId"):
            return _result(document, "checkpoint", "stay", [], ["completed_phase_still_selected"],
                           "Reconcile the predecessor completion record and successor activation projection.")
        return _result(document, "allow", "complete", [], ["plan_complete"],
                       "Keep the completed phase settled; no new Task is allowed.")
    if state == "replan_required":
        return _result(document, "require_hitl", "replan", [], ["phase_revision_required"],
                       "Select and review a new phase revision before activation.")
    return _result(document, "warn", "stay", [], ["phase_revision_superseded"],
                   "Preserve the superseded evidence and select the current phase revision.")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", help="Snapshot JSON path, or - for stdin.")
    parser.add_argument("--pretty", action="store_true")
    args = parser.parse_args()
    try:
        result = evaluate(load_document(args.snapshot))
    except (OSError, ValueError, json.JSONDecodeError) as error:
        print(json.dumps({"status": "error", "error": str(error)}), file=sys.stderr)
        return 2
    print(json.dumps(result, ensure_ascii=False, indent=2 if args.pretty else None, sort_keys=True))
    return 1 if result["operationalDecision"] == "stop_safety" else 0


if __name__ == "__main__":
    raise SystemExit(main())
