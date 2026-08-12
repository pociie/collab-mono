#!/usr/bin/env python3
"""Tests for event-driven supervision checkpoint routing."""

from __future__ import annotations

import copy
import importlib.util
import json
import sys
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("supervision_checkpoint.py")
SPEC = importlib.util.spec_from_file_location("supervision_checkpoint", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = MODULE
SPEC.loader.exec_module(MODULE)


def assignment() -> dict[str, object]:
    return {
        "id": "assignment:writer",
        "taskRef": "task:writer",
        "dispatchRef": "dispatch:writer",
        "lifecycleState": "dispatched",
        "supervisionState": "blocked",
        "lastMeaningfulProgressAt": "2026-08-12T04:00:00Z",
        "lastLivenessAt": "2026-08-12T04:02:00Z",
        "progressFingerprint": "worker.no_accepted_output",
        "consecutiveNoProgressCheckpoints": 2,
        "boundedActivity": {"state": "none", "ref": None, "expectedToProduceProgress": False},
        "declaredWait": None,
        "workerIdentityResolved": True,
        "lifecycleDivergence": False,
        "inspector": {"state": "none", "dispatchRef": None, "inspectedFingerprint": None},
    }


def checkpoint() -> dict[str, object]:
    return {
        "schemaVersion": "orchestration-supervision-checkpoint/v1",
        "observedAt": "2026-08-12T04:03:00Z",
        "runRef": "run:test",
        "coordinatorRef": "coordinator:test",
        "snapshotRef": ".collab/memory/supervision/test.json",
        "snapshotDigest": "a" * 64,
        "evidenceRefs": ["task:writer", "dispatch:writer"],
        "delivery": {"state": "timeout", "deliveryRef": None, "messageTypes": [], "acknowledged": False},
        "policy": {
            "completionSignal": "orchestration_events",
            "eventTypes": ["worker_done", "escalation", "question"],
            "acknowledgeDeliveries": True,
            "timeoutDisposition": "checkpoint",
            "terminalStateRole": "liveness_only",
            "inspectorActivationCheckpoint": 2,
            "noProgressCheckpointLimit": 3,
            "maxActiveInspectors": 1,
            "timeoutAloneActivatesInspector": False,
        },
        "assignments": [assignment()],
    }


class SupervisionCheckpointTests(unittest.TestCase):
    def test_routes_unacknowledged_delivery_before_inspection(self) -> None:
        data = checkpoint()
        data["delivery"] = {
            "state": "received",
            "deliveryRef": "delivery:1",
            "messageTypes": ["question"],
            "acknowledged": False,
        }
        self.assertEqual("route_delivery", MODULE.evaluate(data).decision)

    def test_dispatches_one_inspector_for_repeated_fingerprint(self) -> None:
        result = MODULE.evaluate(checkpoint())
        self.assertEqual("dispatch_inspector", result.decision)
        self.assertEqual("independent_validation", result.inspectionRequest["authorityMode"])
        self.assertIn("worker_stop", result.inspectionRequest["forbiddenActions"])

    def test_timeout_alone_does_not_activate_inspector(self) -> None:
        data = checkpoint()
        item = data["assignments"][0]
        item["supervisionState"] = "productive"
        item["progressFingerprint"] = None
        item["consecutiveNoProgressCheckpoints"] = 0
        self.assertEqual("continue_event_wait", MODULE.evaluate(data).decision)

    def test_declared_wait_and_bounded_activity_suppress_inspection(self) -> None:
        declared = checkpoint()
        declared["assignments"][0]["supervisionState"] = "declared_wait"
        declared["assignments"][0]["declaredWait"] = {
            "ownerRef": "owner:reviewer",
            "wakeCondition": "event:review-completed",
            "nextCheckRef": "checkpoint:review-timeout",
        }
        self.assertEqual("continue_event_wait", MODULE.evaluate(declared).decision)

        bounded = checkpoint()
        bounded["assignments"][0]["supervisionState"] = "productive"
        bounded["assignments"][0]["boundedActivity"] = {
            "state": "active",
            "ref": "command:package-test",
            "expectedToProduceProgress": True,
        }
        self.assertEqual("continue_event_wait", MODULE.evaluate(bounded).decision)

    def test_active_inspector_prevents_duplicate(self) -> None:
        data = checkpoint()
        data["assignments"][0]["inspector"] = {
            "state": "active",
            "dispatchRef": "dispatch:inspector",
            "inspectedFingerprint": "worker.no_accepted_output",
        }
        self.assertEqual("await_inspector", MODULE.evaluate(data).decision)

    def test_limit_routes_to_replan_or_hitl(self) -> None:
        data = checkpoint()
        data["assignments"][0]["consecutiveNoProgressCheckpoints"] = 3
        self.assertEqual("require_replan_or_hitl", MODULE.evaluate(data).decision)

    def test_lifecycle_divergence_precedes_inspection(self) -> None:
        data = checkpoint()
        data["assignments"][0]["lifecycleDivergence"] = True
        self.assertEqual("reconcile_lifecycle", MODULE.evaluate(data).decision)

    def test_rejects_polling_or_multiple_inspectors(self) -> None:
        polling = checkpoint()
        polling["policy"]["completionSignal"] = "terminal_polling"
        with self.assertRaisesRegex(ValueError, "orchestration_events"):
            MODULE.evaluate(polling)

        multiple = checkpoint()
        multiple["policy"]["maxActiveInspectors"] = 2
        with self.assertRaisesRegex(ValueError, "must equal 1"):
            MODULE.evaluate(multiple)

    def test_recorded_startup_stall_closes_equivalent_retry(self) -> None:
        fixture = Path(__file__).parents[1] / "examples" / "startup-mcp-stall.example.json"
        data = json.loads(fixture.read_text(encoding="utf-8"))
        result = MODULE.evaluate(data)
        self.assertEqual("require_replan_or_hitl", result.decision)
        self.assertIn("inspector_failed_without_environment_change", result.reasonCodes)

    def test_input_is_not_mutated(self) -> None:
        data = checkpoint()
        before = copy.deepcopy(data)
        MODULE.evaluate(data)
        self.assertEqual(before, data)


if __name__ == "__main__":
    unittest.main()
