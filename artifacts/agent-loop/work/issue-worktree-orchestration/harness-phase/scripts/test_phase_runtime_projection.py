#!/usr/bin/env python3
"""Regression tests for phase-bound task and worker resource projection."""

from __future__ import annotations

import json
import unittest
from pathlib import Path

from phase_runtime_projection import project


PACKAGE_ROOT = Path(__file__).resolve().parent.parent


def task(task_id: str, phase_id: str, revision: int, status: str = "completed") -> dict:
    return {
        "taskId": task_id,
        "attemptId": f"attempt-{task_id}",
        "phaseId": phase_id,
        "phaseRevision": revision,
        "fingerprint": f"fingerprint-{task_id}",
        "status": status,
    }


def worker(
    resource_id: str,
    task_id: str,
    dispatch_state: str = "settled",
    terminal_presence: str = "absent",
    ownership_state: str = "owned",
    release_state: str = "not_requested",
    retained_reason: str | None = None,
) -> dict:
    return {
        "resourceId": resource_id,
        "taskId": task_id,
        "dispatchState": dispatch_state,
        "ownershipState": ownership_state,
        "terminalPresence": terminal_presence,
        "releaseState": release_state,
        **({"retainedReason": retained_reason} if retained_reason else {}),
    }


def observation() -> dict:
    return {
        "schemaVersion": "phase-runtime-observation/v1",
        "capturedAt": "2026-08-10T12:00:00+09:00",
        "sourceRef": "orca:run-sanitized",
        "sourceDigest": "sha256:runtimeobservation0001",
        "phase": {"phaseId": "phase-2", "phaseRevision": 1},
        "tasks": [],
        "workers": [],
    }


def v2_worker(resource_id: str, task_id: str) -> dict:
    value = worker(resource_id, task_id)
    value.update(
        {
            "releaseAttempted": True,
            "releaseOutcome": "rejected",
            "releaseRejectionCode": "dispatch_inactive",
            "dispatchTerminalReason": "coordinator_containment",
            "terminalPresenceEvidenceRef": "evidence:terminal-absent",
            "resourceOwnerRef": "owner:runtime",
            "reconciliationDisposition": "unresolved",
            "wakeConditionRef": "wake:provider-reconciliation",
        }
    )
    return value


class PhaseRuntimeProjectionTest(unittest.TestCase):
    def test_release_rejected_after_stop_fixture_stays_blocking(self) -> None:
        fixture = json.loads(
            (
                PACKAGE_ROOT
                / "examples/phase-runtime-release-rejected-after-stop-observation.json"
            ).read_text(encoding="utf-8")
        )
        result = project(fixture)
        self.assertEqual(result["status"], "report_only")
        self.assertEqual(
            result["workerProjection"]["classes"]["currentReleaseRejectedSettled"], 1
        )

    def test_disconnected_retained_rows_are_stale_metadata_not_unreleased_workers(self) -> None:
        data = observation()
        data["workers"] = [worker(f"resource-{index}", f"old-task-{index}") for index in range(7)]
        result = project(data)
        self.assertEqual(result["status"], "report_only")
        self.assertEqual(
            result["workerProjection"]["classes"]["unboundStaleRetentionMetadata"], 7
        )
        self.assertEqual(result["workerProjection"]["classes"]["currentSettledReleasable"], 0)

    def test_unbound_settled_absent_worker_preserves_pending_release(self) -> None:
        data = observation()
        data["workers"] = [
            worker(
                "resource-pending",
                "missing-task",
                dispatch_state="settled",
                terminal_presence="absent",
                release_state="pending",
            )
        ]
        classes = project(data)["workerProjection"]["classes"]
        self.assertEqual(classes["currentReleasePending"], 1)
        self.assertEqual(classes["unboundStaleRetentionMetadata"], 0)

    def test_unbound_inactive_absent_worker_preserves_unknown_release(self) -> None:
        data = observation()
        data["workers"] = [
            worker(
                "resource-unknown",
                "missing-task",
                dispatch_state="inactive",
                terminal_presence="absent",
                release_state="unknown",
            )
        ]
        classes = project(data)["workerProjection"]["classes"]
        self.assertEqual(classes["currentReleaseUnknown"], 1)
        self.assertEqual(classes["unboundStaleRetentionMetadata"], 0)

    def test_only_exact_phase_revision_tasks_become_attempts(self) -> None:
        data = observation()
        data["tasks"] = [
            task("current", "phase-2", 1, "active"),
            task("old-phase", "phase-1", 1),
            task("old-revision", "phase-2", 2),
        ]
        data["workers"] = [
            worker("resource-current", "current", "active", "present"),
            worker("resource-old", "old-phase"),
        ]
        result = project(data)
        self.assertEqual([item["taskId"] for item in result["attempts"]], ["current"])
        self.assertEqual(result["workerProjection"]["classes"]["currentActiveOwned"], 1)
        self.assertEqual(result["workerProjection"]["classes"]["otherPhase"], 1)

    def test_explicit_retention_and_external_terminal_are_non_releasable_classes(self) -> None:
        data = observation()
        data["tasks"] = [task("retained", "phase-2", 1), task("external", "phase-2", 1)]
        data["workers"] = [
            worker(
                "resource-retained",
                "retained",
                terminal_presence="present",
                release_state="retained",
                retained_reason="operator_debug",
            ),
            worker(
                "resource-external",
                "external",
                terminal_presence="present",
                ownership_state="external",
            ),
        ]
        classes = project(data)["workerProjection"]["classes"]
        self.assertEqual(classes["currentExplicitlyRetained"], 1)
        self.assertEqual(classes["currentExternalTerminal"], 1)
        self.assertEqual(classes["currentSettledReleasable"], 0)

    def test_active_dispatch_cannot_be_hidden_by_retention_metadata(self) -> None:
        data = observation()
        data["tasks"] = [task("active-retained", "phase-2", 1, "active")]
        data["workers"] = [
            worker(
                "resource-active-retained",
                "active-retained",
                dispatch_state="active",
                terminal_presence="present",
                release_state="retained",
                retained_reason="operator_debug",
            )
        ]
        classes = project(data)["workerProjection"]["classes"]
        self.assertEqual(classes["currentActiveOwned"], 1)
        self.assertEqual(classes["currentExplicitlyRetained"], 0)

    def test_active_dispatch_with_unknown_ownership_keeps_uncertainty_visible(self) -> None:
        data = observation()
        data["tasks"] = [task("unknown-owner", "phase-2", 1, "active")]
        data["workers"] = [
            worker(
                "resource-unknown-owner",
                "unknown-owner",
                dispatch_state="active",
                terminal_presence="present",
                ownership_state="unknown",
            )
        ]
        classes = project(data)["workerProjection"]["classes"]
        self.assertEqual(classes["currentTerminalPresenceUnknown"], 1)
        self.assertEqual(classes["currentActiveOwned"], 0)

    def test_active_dispatch_with_pending_release_keeps_release_state_visible(self) -> None:
        data = observation()
        data["tasks"] = [task("release-pending", "phase-2", 1, "active")]
        data["workers"] = [
            worker(
                "resource-release-pending",
                "release-pending",
                dispatch_state="active",
                terminal_presence="present",
                release_state="pending",
            )
        ]
        classes = project(data)["workerProjection"]["classes"]
        self.assertEqual(classes["currentReleasePending"], 1)
        self.assertEqual(classes["currentActiveOwned"], 0)

    def test_stop_unknown_maps_to_release_unknown(self) -> None:
        data = observation()
        data["tasks"] = [task("unknown", "phase-2", 1, "active")]
        data["workers"] = [
            worker(
                "resource-unknown",
                "unknown",
                dispatch_state="unknown",
                terminal_presence="present",
                release_state="unknown",
            )
        ]
        self.assertEqual(
            project(data)["workerProjection"]["classes"]["currentReleaseUnknown"], 1
        )

    def test_live_unbound_worker_is_not_silently_ignored(self) -> None:
        data = observation()
        data["workers"] = [worker("resource-live", "missing", "active", "present")]
        self.assertEqual(
            project(data)["workerProjection"]["classes"]["unboundLiveOrUnknown"], 1
        )

    def test_completed_release_with_present_terminal_is_unknown(self) -> None:
        data = observation()
        data["tasks"] = [task("inconsistent", "phase-2", 1)]
        data["workers"] = [
            worker(
                "resource-inconsistent",
                "inconsistent",
                terminal_presence="present",
                release_state="completed",
            )
        ]
        self.assertEqual(
            project(data)["workerProjection"]["classes"]["currentReleaseUnknown"], 1
        )

    def test_v2_release_rejection_after_stop_is_not_stale_metadata(self) -> None:
        data = observation()
        data["schemaVersion"] = "phase-runtime-observation/v2"
        data["tasks"] = [task("probe", "phase-2", 1, "failed")]
        data["workers"] = [v2_worker("resource-probe", "probe")]

        result = project(data)
        self.assertEqual(result["schemaVersion"], "phase-runtime-projection/v2")
        self.assertEqual(
            result["workerProjection"]["classes"]["currentReleaseRejectedSettled"], 1
        )
        self.assertEqual(
            result["workerProjection"]["classes"]["currentStaleRetentionMetadata"], 0
        )

    def test_v2_owner_bound_reconciliation_can_classify_stale_metadata(self) -> None:
        data = observation()
        data["schemaVersion"] = "phase-runtime-observation/v2"
        data["tasks"] = [task("probe", "phase-2", 1, "failed")]
        resource = v2_worker("resource-probe", "probe")
        resource.update(
            {
                "reconciliationDisposition": "classified_stale_metadata",
                "reconciliationRef": "decision:stale-metadata",
            }
        )
        data["workers"] = [resource]

        classes = project(data)["workerProjection"]["classes"]
        self.assertEqual(classes["currentStaleRetentionMetadata"], 1)
        self.assertEqual(classes["currentReleaseRejectedSettled"], 0)

    def test_v2_rejected_release_requires_rejection_code(self) -> None:
        data = observation()
        data["schemaVersion"] = "phase-runtime-observation/v2"
        data["tasks"] = [task("probe", "phase-2", 1, "failed")]
        resource = v2_worker("resource-probe", "probe")
        resource.pop("releaseRejectionCode")
        data["workers"] = [resource]

        result = project(data)
        self.assertEqual(result["status"], "invalid")
        self.assertIn(
            "workers[0].releaseRejectionCode is required for rejected release",
            result["errors"],
        )

    def test_v2_release_attempt_and_outcome_must_agree(self) -> None:
        data = observation()
        data["schemaVersion"] = "phase-runtime-observation/v2"
        data["tasks"] = [task("probe", "phase-2", 1, "failed")]
        resource = v2_worker("resource-probe", "probe")
        resource["releaseAttempted"] = False
        data["workers"] = [resource]

        result = project(data)
        self.assertEqual(result["status"], "invalid")
        self.assertIn(
            "workers[0].releaseAttempted does not match releaseOutcome", result["errors"]
        )


if __name__ == "__main__":
    unittest.main()
