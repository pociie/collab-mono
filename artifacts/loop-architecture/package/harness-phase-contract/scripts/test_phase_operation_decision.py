#!/usr/bin/env python3
"""Regression tests for the report-only phase operation decision."""

from __future__ import annotations

import copy
import unittest

from phase_operation_decision import evaluate


def attempt(attempt_id: str, status: str, fingerprint: str, retry_of: str | None = None) -> dict:
    return {
        "attemptId": attempt_id,
        "taskId": f"task-{attempt_id}",
        "phaseId": "phase-1",
        "phaseRevision": 1,
        "status": status,
        "fingerprint": fingerprint,
        **({"retryOf": retry_of} if retry_of else {}),
    }


def snapshot(state: str = "executing") -> dict:
    candidate_state = state in {"candidate", "validating", "accepted", "integrated", "completed"}
    return {
        "schemaVersion": "phase-operation-snapshot/v2",
        "snapshotDigest": "sha256:snapshot0001",
        "snapshot": {
            "capturedAt": "2026-08-10T12:00:00+09:00",
            "plan": {
                "planRef": "docs/plan/example-roadmap.md",
                "planDigest": "sha256:plan0000001",
                "activePhaseId": "phase-1",
                "phaseDocumentRef": "docs/plan/phases/phase-1.md",
                "phaseDocumentDigest": "sha256:phase000001",
                "phaseRevision": 1,
                "successorPhaseId": "phase-2",
                "limits": {
                    "activeAttemptLimit": 1,
                    "sameFingerprintRetryLimit": 2,
                    "phaseRejectionLimit": 3,
                },
            },
            "phase": {
                "state": state,
                "ownerRef": "run:owner",
                "activeAttemptIds": [],
                "integrationRequired": True,
                "validationState": "pending",
                "integrationState": "pending",
                **({
                    "candidateCommit": "git:commit000001",
                    "candidateTree": "git:tree00000001",
                } if candidate_state else {}),
            },
            "attempts": [],
            "runtime": {
                "workerProjection": {
                    "sourceRef": "evidence:worker-projection-1",
                    "sourceDigest": "sha256:workerprojection0001",
                    "observedWorkerCount": 0,
                    "classes": {
                        "currentActiveOwned": 0,
                        "currentSettledReleasable": 0,
                        "currentExplicitlyRetained": 0,
                        "currentExternalTerminal": 0,
                        "currentStaleRetentionMetadata": 0,
                        "currentReleasePending": 0,
                        "currentReleaseUnknown": 0,
                        "currentTerminalPresenceUnknown": 0,
                        "otherPhase": 0,
                        "unboundStaleRetentionMetadata": 0,
                        "unboundLiveOrUnknown": 0,
                    },
                },
                "dirtyIntegrationPathCount": 0,
                "unresolvedLifecycleEvents": 0,
                "canonicalConsumerCount": 1,
                "readOnlyMutationObserved": False,
                "planProjectionMatches": True,
            },
            "predecessorDecisions": [
                {"decisionRef": "decision:phase-0", "state": "accepted", "digest": "sha256:decision0001"}
            ],
        },
    }


class PhaseOperationDecisionTest(unittest.TestCase):
    def test_executing_phase_allows_only_one_attempt(self) -> None:
        data = snapshot()
        first = evaluate(data)
        self.assertEqual(first["allowedTaskKinds"], ["implementation"])
        data["snapshot"]["attempts"] = [attempt("attempt-1", "active", "implementation-1")]
        data["snapshot"]["phase"]["activeAttemptIds"] = ["attempt-1"]
        projection = data["snapshot"]["runtime"]["workerProjection"]
        projection["observedWorkerCount"] = 1
        projection["classes"]["currentActiveOwned"] = 1
        second = evaluate(data)
        self.assertEqual(second["allowedTaskKinds"], [])
        self.assertFalse(second["newTaskAllowed"])

    def test_completed_attempt_advances_without_equivalent_redispatch(self) -> None:
        data = snapshot()
        data["snapshot"]["attempts"] = [
            attempt("attempt-1", "completed", "implementation-1")
        ]
        result = evaluate(data)
        self.assertEqual(result["phaseDecision"], "advance")
        self.assertEqual(result["allowedTaskKinds"], ["transition_only"])
        self.assertFalse(result["newTaskAllowed"])
        self.assertEqual(
            result["recommendedTransition"],
            {"fromState": "executing", "toState": "candidate"},
        )

    def test_read_only_mutation_stops_safety(self) -> None:
        data = snapshot()
        data["snapshot"]["runtime"]["readOnlyMutationObserved"] = True
        self.assertEqual(evaluate(data)["operationalDecision"], "stop_safety")

    def test_settled_unreleased_worker_requires_checkpoint(self) -> None:
        data = snapshot()
        projection = data["snapshot"]["runtime"]["workerProjection"]
        projection["observedWorkerCount"] = 1
        projection["classes"]["currentSettledReleasable"] = 1
        result = evaluate(data)
        self.assertEqual(result["operationalDecision"], "checkpoint")
        self.assertEqual(result["allowedTaskKinds"], [])

    def test_candidate_with_active_attempt_cannot_spawn_validator(self) -> None:
        data = snapshot("candidate")
        data["snapshot"]["attempts"] = [attempt("attempt-1", "active", "candidate-1")]
        data["snapshot"]["phase"]["activeAttemptIds"] = ["attempt-1"]
        projection = data["snapshot"]["runtime"]["workerProjection"]
        projection["observedWorkerCount"] = 1
        projection["classes"]["currentActiveOwned"] = 1
        result = evaluate(data)
        self.assertEqual(result["operationalDecision"], "checkpoint")
        self.assertEqual(result["allowedTaskKinds"], [])

    def test_same_fingerprint_twice_requires_replan(self) -> None:
        data = snapshot("validating")
        data["snapshot"]["phase"]["validationState"] = "rejected"
        data["snapshot"]["attempts"] = [
            attempt("attempt-1", "rejected", "same-defect"),
            attempt("attempt-2", "rejected", "same-defect", "attempt-1"),
        ]
        result = evaluate(data)
        self.assertEqual(result["phaseDecision"], "replan")
        self.assertEqual(result["operationalDecision"], "require_hitl")
        self.assertFalse(result["newTaskAllowed"])

    def test_phase_may_choose_lower_retry_limit(self) -> None:
        data = snapshot("validating")
        data["snapshot"]["plan"]["limits"]["sameFingerprintRetryLimit"] = 1
        data["snapshot"]["phase"]["validationState"] = "rejected"
        data["snapshot"]["attempts"] = [attempt("attempt-1", "rejected", "closed-immediately")]
        self.assertEqual(evaluate(data)["phaseDecision"], "replan")

    def test_total_rejection_budget_requires_replan(self) -> None:
        data = snapshot("validating")
        data["snapshot"]["phase"]["validationState"] = "rejected"
        data["snapshot"]["attempts"] = [
            attempt(f"attempt-{index}", "failed", f"defect-{index}")
            for index in range(3)
        ]
        self.assertEqual(evaluate(data)["phaseDecision"], "replan")

    def test_unchanged_blocker_closes_task_creation(self) -> None:
        data = snapshot("blocked_external")
        data["snapshot"]["phase"]["externalBlocker"] = {
            "ownerRef": "run:external",
            "reasonCode": "decision_pending",
            "blockedOnDigest": "sha256:blocker0001",
            "observedRecheckDigest": "sha256:blocker0001",
            "wakeConditionRef": "decision:external",
        }
        result = evaluate(data)
        self.assertEqual(result["phaseDecision"], "block_external")
        self.assertEqual(result["allowedTaskKinds"], [])

    def test_changed_blocker_allows_only_reassessment(self) -> None:
        data = snapshot("blocked_external")
        data["snapshot"]["phase"]["externalBlocker"] = {
            "ownerRef": "run:external",
            "reasonCode": "decision_pending",
            "blockedOnDigest": "sha256:blocker0001",
            "observedRecheckDigest": "sha256:blocker0002",
            "wakeConditionRef": "decision:external",
        }
        self.assertEqual(evaluate(data)["allowedTaskKinds"], ["blocker_reassessment"])

    def test_accepted_validation_advances_without_new_task(self) -> None:
        data = snapshot("validating")
        data["snapshot"]["phase"]["validationState"] = "accepted"
        data["snapshot"]["phase"]["validationDecisionRef"] = "decision:validation-1"
        result = evaluate(data)
        self.assertEqual(result["recommendedTransition"], {"fromState": "validating", "toState": "accepted"})
        self.assertFalse(result["newTaskAllowed"])

    def test_pending_integration_holds_without_revalidation(self) -> None:
        data = snapshot("accepted")
        data["snapshot"]["phase"]["validationState"] = "accepted"
        data["snapshot"]["phase"]["validationDecisionRef"] = "decision:validation-1"
        result = evaluate(data)
        self.assertEqual(result["operationalDecision"], "hold_integration")
        self.assertEqual(result["allowedTaskKinds"], [])

    def test_completed_phase_requires_worker_settlement(self) -> None:
        data = snapshot("completed")
        data["snapshot"]["phase"]["validationState"] = "accepted"
        data["snapshot"]["phase"]["validationDecisionRef"] = "decision:validation-1"
        data["snapshot"]["phase"]["integrationState"] = "accepted"
        data["snapshot"]["phase"]["integrationRecordRef"] = "decision:integration-1"
        projection = data["snapshot"]["runtime"]["workerProjection"]
        projection["observedWorkerCount"] = 1
        projection["classes"]["currentActiveOwned"] = 1
        self.assertEqual(evaluate(data)["operationalDecision"], "checkpoint")

    def test_completed_predecessor_cannot_remain_selected(self) -> None:
        data = snapshot("completed")
        data["snapshot"]["phase"]["validationState"] = "accepted"
        data["snapshot"]["phase"]["validationDecisionRef"] = "decision:validation-1"
        data["snapshot"]["phase"]["integrationState"] = "accepted"
        data["snapshot"]["phase"]["integrationRecordRef"] = "decision:integration-1"
        result = evaluate(data)
        self.assertEqual(result["operationalDecision"], "checkpoint")
        self.assertIn("completed_phase_still_selected", result["reasons"])

    def test_invalid_active_attempt_projection_stops(self) -> None:
        data = copy.deepcopy(snapshot())
        data["snapshot"]["phase"]["activeAttemptIds"] = ["ghost"]
        self.assertEqual(evaluate(data)["operationalDecision"], "stop_safety")

    def test_stale_retained_metadata_does_not_block_current_phase(self) -> None:
        data = snapshot()
        projection = data["snapshot"]["runtime"]["workerProjection"]
        projection["observedWorkerCount"] = 7
        projection["classes"]["unboundStaleRetentionMetadata"] = 7
        result = evaluate(data)
        self.assertEqual(result["operationalDecision"], "allow")
        self.assertEqual(result["allowedTaskKinds"], ["implementation"])

    def test_explicit_retention_and_external_terminals_are_settled_dispositions(self) -> None:
        data = snapshot("accepted")
        data["snapshot"]["phase"]["validationState"] = "accepted"
        data["snapshot"]["phase"]["validationDecisionRef"] = "decision:validation-1"
        projection = data["snapshot"]["runtime"]["workerProjection"]
        projection["observedWorkerCount"] = 3
        projection["classes"]["currentExplicitlyRetained"] = 1
        projection["classes"]["currentExternalTerminal"] = 2
        self.assertEqual(evaluate(data)["operationalDecision"], "hold_integration")

    def test_release_unknown_blocks_even_when_raw_worker_is_not_active(self) -> None:
        data = snapshot()
        projection = data["snapshot"]["runtime"]["workerProjection"]
        projection["observedWorkerCount"] = 1
        projection["classes"]["currentReleaseUnknown"] = 1
        result = evaluate(data)
        self.assertEqual(result["operationalDecision"], "checkpoint")
        self.assertIn("current_phase_worker_release_unknown", result["reasons"])

    def test_attempt_from_another_phase_is_invalid_snapshot(self) -> None:
        data = snapshot()
        wrong = attempt("attempt-1", "completed", "old-work")
        wrong["phaseId"] = "phase-0"
        data["snapshot"]["attempts"] = [wrong]
        self.assertEqual(evaluate(data)["operationalDecision"], "stop_safety")


if __name__ == "__main__":
    unittest.main()
