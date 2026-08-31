#!/usr/bin/env python3
"""Tests for post-completion runtime operation convergence reporting."""

from __future__ import annotations

import unittest

from check_runtime_operation_convergence import check_snapshot


def completed_snapshot() -> dict[str, object]:
    return {
        "kind": "runtime-operation-convergence/v1",
        "observedAt": "2026-08-10T12:00:00Z",
        "worktree": {"ref": "worktree:test", "workspaceStatus": "completed"},
        "session": {
            "ref": "session:test",
            "state": "completed",
            "canonicalEventOffset": 9,
            "projectionEventOffset": 9,
            "activeAssignmentRefs": [],
            "activeClaimRefs": [],
            "closeCheckpointRef": "checkpoint:close",
            "finalReportRef": "report:final",
        },
        "run": {
            "ref": "run:test",
            "state": "completed",
            "executionSurface": "local_coordinator_only",
            "tasks": [],
        },
        "workers": [],
        "gates": [],
        "decisions": [],
        "decisionProjectionParity": [],
        "activation": {
            "approvalState": "approved",
            "configurationState": "configured",
            "effectiveState": "inactive",
            "observationState": "unobserved",
        },
    }


def codes(snapshot: dict[str, object]) -> set[str]:
    return {finding.message.split("]", 1)[0].removeprefix("[") for finding in check_snapshot(snapshot)}


def v2_worker() -> dict[str, object]:
    return {
        "ref": "worker:1",
        "state": "stopped",
        "assignmentRef": "assignment:1",
        "taskRef": "task:1",
        "dispatchRef": "dispatch:1",
        "startupStage": "settled",
        "startupAgeSeconds": 10,
        "firstAcknowledgedAt": "2026-08-10T12:00:01Z",
        "instruction": {
            "expectedDigest": "sha256:instruction",
            "acknowledgedDigest": "sha256:instruction",
            "transportReceiptRef": "receipt:transport",
            "acknowledgementReceiptRef": "receipt:task-ack",
        },
        "completion": {
            "outputDelivered": True,
            "workerDoneState": "accepted",
            "workerDoneReceiptRef": "receipt:worker-done",
        },
        "dispatch": {"state": "succeeded", "terminalReceiptRef": "receipt:dispatch"},
        "terminal": {"presence": "absent", "disposition": "closed"},
        "resource": {
            "releaseAttempted": True,
            "releaseOutcome": "accepted",
            "releaseReceiptRef": "receipt:release",
            "releaseRejectionCode": None,
            "finalDisposition": "released",
            "ownerRef": "owner:runtime",
            "wakeConditionRef": None,
            "reconciliationRef": None,
        },
    }


class RuntimeOperationConvergenceTest(unittest.TestCase):
    def test_accepts_converged_completion(self) -> None:
        self.assertEqual(check_snapshot(completed_snapshot()), [])

    def test_reports_completion_drift(self) -> None:
        snapshot = completed_snapshot()
        session = snapshot["session"]
        assert isinstance(session, dict)
        session.update(
            {
                "state": "active",
                "projectionEventOffset": 8,
                "closeCheckpointRef": None,
                "finalReportRef": None,
            }
        )
        run = snapshot["run"]
        assert isinstance(run, dict)
        run.update(
            {
                "state": "active",
                "tasks": [{"ref": "task:publish", "kind": "publication", "status": "dispatched"}],
            }
        )
        snapshot["workers"] = [{"ref": "worker:1", "state": "running"}]

        found = codes(snapshot)
        self.assertTrue(
            {
                "completion.session_state",
                "completion.run_state",
                "completion.open_tasks",
                "completion.active_workers",
                "completion.close_checkpoint",
                "completion.final_report",
                "projection.event_offset_mismatch",
            }.issubset(found)
        )

    def test_separates_transport_failure_from_execution_and_acceptance(self) -> None:
        snapshot = completed_snapshot()
        snapshot["worktree"] = {"ref": "worktree:test", "workspaceStatus": "in-review"}
        session = snapshot["session"]
        assert isinstance(session, dict)
        session["state"] = "active"
        run = snapshot["run"]
        assert isinstance(run, dict)
        run.update(
            {
                "state": "active",
                "tasks": [
                    {
                        "ref": "task:validator",
                        "kind": "validation",
                        "status": "blocked",
                        "executionOutcome": "succeeded",
                        "deliveryOutcome": "transport_failed",
                        "validationVerdict": "accepted",
                        "acceptanceDecisionRef": None,
                    }
                ],
            }
        )

        found = codes(snapshot)
        self.assertIn("task.transport_failure_misclassified", found)
        self.assertIn("task.acceptance_decision_missing", found)

    def test_completed_task_with_transport_failure_prevents_convergence(self) -> None:
        snapshot = completed_snapshot()
        run = snapshot["run"]
        assert isinstance(run, dict)
        run["tasks"] = [
            {
                "ref": "task:completed-transport-failure",
                "kind": "other",
                "status": "completed",
                "executionOutcome": "succeeded",
                "deliveryOutcome": "transport_failed",
            }
        ]

        self.assertIn("task.transport_failure_misclassified", codes(snapshot))

    def test_completed_task_with_lifecycle_rejection_prevents_convergence(self) -> None:
        snapshot = completed_snapshot()
        run = snapshot["run"]
        assert isinstance(run, dict)
        run["tasks"] = [
            {
                "ref": "task:completed-lifecycle-rejection",
                "kind": "other",
                "status": "completed",
                "executionOutcome": "succeeded",
                "deliveryOutcome": "lifecycle_rejected",
            }
        ]

        self.assertIn("task.transport_failure_misclassified", codes(snapshot))

    def test_requires_revision_bound_gate_evidence(self) -> None:
        snapshot = completed_snapshot()
        snapshot["gates"] = [
            {
                "ref": "gate:phase2",
                "status": "resolved",
                "successorRef": "phase:3",
                "acceptanceDecisionRef": "decision:phase2",
                "candidateRevision": "abc",
                "candidateDigest": "tree-abc",
                "resolvedBy": "coordinator:test",
                "resolvedAt": "2026-08-10T12:00:00Z",
            }
        ]
        snapshot["decisions"] = [
            {
                "ref": "decision:phase2",
                "kind": "phase_acceptance/v1",
                "verdict": "accepted",
                "candidateRevision": "abc",
                "candidateDigest": "wrong-tree",
                "successorRef": "phase:3",
            }
        ]

        self.assertIn("gate.decision_mismatch", codes(snapshot))

    def test_requires_blocked_delivery_continuation_and_worker_disposition(self) -> None:
        snapshot = completed_snapshot()
        run = snapshot["run"]
        assert isinstance(run, dict)
        run["tasks"] = [
            {"ref": "task:publish", "kind": "publication", "status": "blocked"}
        ]
        snapshot["workers"] = [{"ref": "worker:1", "state": "stopped"}]

        found = codes(snapshot)
        self.assertIn("task.blocked_delivery_continuation_missing", found)
        self.assertIn("completion.worker_disposition", found)

    def test_reports_stale_startup_projection_and_activation_order(self) -> None:
        snapshot = completed_snapshot()
        snapshot["worktree"] = {"ref": "worktree:test", "workspaceStatus": "in-progress"}
        session = snapshot["session"]
        assert isinstance(session, dict)
        session["state"] = "active"
        snapshot["workers"] = [
            {
                "ref": "worker:1",
                "state": "ready",
                "startupStage": "input_accepted",
                "startupAgeSeconds": 61,
                "firstAcknowledgedAt": None,
            }
        ]
        snapshot["decisionProjectionParity"] = [
            {"decisionRef": "decision:1", "canonicalDigest": "a", "projectionDigest": "b"}
        ]
        snapshot["activation"] = {
            "approvalState": "not_approved",
            "configurationState": "configured",
            "effectiveState": "active",
            "observationState": "evaluated",
        }

        found = codes(snapshot)
        self.assertIn("worker.first_ack_timeout", found)
        self.assertIn("decision.projection_mismatch", found)
        self.assertIn("activation.authority_order", found)

    def test_v2_accepts_complete_worker_lifecycle(self) -> None:
        snapshot = completed_snapshot()
        snapshot["kind"] = "runtime-operation-convergence/v2"
        snapshot["workers"] = [v2_worker()]

        self.assertEqual(check_snapshot(snapshot), [])

    def test_v2_rejects_transport_acceptance_without_task_ack(self) -> None:
        snapshot = completed_snapshot()
        snapshot["kind"] = "runtime-operation-convergence/v2"
        snapshot["worktree"] = {"ref": "worktree:test", "workspaceStatus": "in-progress"}
        session = snapshot["session"]
        assert isinstance(session, dict)
        session["state"] = "active"
        worker = v2_worker()
        worker["state"] = "ready"
        worker["startupStage"] = "input_accepted"
        instruction = worker["instruction"]
        assert isinstance(instruction, dict)
        instruction["acknowledgementReceiptRef"] = None
        worker["completion"] = {
            "outputDelivered": False,
            "workerDoneState": "none",
            "workerDoneReceiptRef": None,
        }
        worker["dispatch"] = {"state": "active", "terminalReceiptRef": None}
        worker["terminal"] = {"presence": "present", "disposition": "active"}
        worker["resource"] = {
            "releaseAttempted": False,
            "releaseOutcome": "not_attempted",
            "releaseReceiptRef": None,
            "releaseRejectionCode": None,
            "finalDisposition": "unresolved",
            "ownerRef": "owner:runtime",
            "wakeConditionRef": None,
            "reconciliationRef": None,
        }
        snapshot["workers"] = [worker]

        found = codes(snapshot)
        self.assertIn("worker.input_transport_without_task_ack", found)
        self.assertIn("operation.lifecycle_not_converged", found)

    def test_v2_keeps_release_rejection_distinct_from_terminal_close(self) -> None:
        snapshot = completed_snapshot()
        snapshot["kind"] = "runtime-operation-convergence/v2"
        worker = v2_worker()
        worker["completion"] = {
            "outputDelivered": False,
            "workerDoneState": "none",
            "workerDoneReceiptRef": None,
        }
        worker["dispatch"] = {"state": "stopped", "terminalReceiptRef": "receipt:stop"}
        worker["resource"] = {
            "releaseAttempted": True,
            "releaseOutcome": "rejected",
            "releaseReceiptRef": "receipt:release-rejected",
            "releaseRejectionCode": "dispatch_inactive",
            "finalDisposition": "unresolved",
            "ownerRef": "owner:runtime",
            "wakeConditionRef": "wake:runtime-reconciliation",
            "reconciliationRef": None,
        }
        snapshot["workers"] = [worker]

        found = codes(snapshot)
        self.assertTrue(
            {
                "dispatch.terminal_without_worker_completion",
                "resource.release_rejected_after_stop",
                "resource.terminal_absent_but_row_retained",
                "operation.lifecycle_not_converged",
            }.issubset(found)
        )

    def test_v2_accepts_owner_bound_stale_metadata_reconciliation(self) -> None:
        snapshot = completed_snapshot()
        snapshot["kind"] = "runtime-operation-convergence/v2"
        worker = v2_worker()
        resource = worker["resource"]
        assert isinstance(resource, dict)
        resource.update(
            {
                "releaseOutcome": "rejected",
                "releaseReceiptRef": "receipt:release-rejected",
                "releaseRejectionCode": "dispatch_inactive",
                "finalDisposition": "stale_metadata",
                "wakeConditionRef": "wake:provider-fix",
                "reconciliationRef": "decision:stale-metadata",
            }
        )
        snapshot["workers"] = [worker]

        self.assertNotIn("resource.release_rejected_after_stop", codes(snapshot))


if __name__ == "__main__":
    unittest.main()
