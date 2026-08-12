#!/usr/bin/env python3
"""Smoke tests for runtime operation convergence reporting."""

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


if __name__ == "__main__":
    unittest.main()
