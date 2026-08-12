#!/usr/bin/env python3
"""Regression tests for the report-only post-completion router."""

from __future__ import annotations

import copy
import importlib.util
import json
import sys
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("post_completion_router.py")
PACKAGE = SCRIPT.parent.parent
SPEC = importlib.util.spec_from_file_location("post_completion_router", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = MODULE
SPEC.loader.exec_module(MODULE)


def terminal_snapshot() -> dict[str, object]:
    return {
        "schemaVersion": "post-completion-snapshot/v1",
        "snapshotRef": "snapshot:test:terminal",
        "observedAt": "2026-08-12T00:00:00Z",
        "objectiveRef": "objective:test:post-completion",
        "planRevision": 1,
        "trigger": "close_requested",
        "axes": {
            "dispatch": {"state": "settled", "resourceDisposition": "released"},
            "candidate": {
                "state": "accepted",
                "commitRef": "git:commit:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
                "validationRef": "validation:test:accepted",
            },
            "delivery": {
                "state": "merged",
                "prRef": "github:pr:test:1",
                "checksState": "passed",
                "reviewState": "approved",
                "targetReachability": "reachable",
            },
            "postMerge": {
                "required": True,
                "state": "passed",
                "evidenceRef": "verification:test:smoke",
            },
            "knowledge": {
                "required": True,
                "state": "published",
                "changeSetRef": "knowledge-change:test:1",
            },
            "workItem": {
                "state": "reconciled",
                "closureDisposition": "kept_open",
                "unresolvedRequiredChildren": 0,
            },
            "resources": {
                "state": "settled",
                "activeWorkers": 0,
                "unsettledClaims": 0,
                "unsettledEffects": 0,
            },
            "lifecycle": {
                "canonicalState": "completed",
                "projectionState": "fresh",
                "closeCheckpointRef": "checkpoint:test:close",
                "finalReportRef": "report:test:final",
            },
        },
        "pendingHumanGates": [],
    }


class PostCompletionRouterTests(unittest.TestCase):
    def evaluate(self, mutate=None):  # type: ignore[no-untyped-def]
        snapshot = terminal_snapshot()
        if mutate:
            mutate(snapshot)
        return MODULE.evaluate(snapshot)

    def test_examples_route_to_expected_lanes(self) -> None:
        worker = json.loads((PACKAGE / "examples" / "worker-done-unaccepted.example.json").read_text())
        merged = json.loads((PACKAGE / "examples" / "merged-followups-pending.example.json").read_text())
        self.assertEqual("validate_candidate", MODULE.evaluate(worker)["decision"])
        result = MODULE.evaluate(merged)
        self.assertEqual("run_follow_up_lanes", result["decision"])
        self.assertEqual(
            ["knowledge_publication", "work_item_reconciliation", "resource_settlement"],
            result["activeLanes"],
        )

    def test_terminal_snapshot_is_completed(self) -> None:
        result = self.evaluate()
        self.assertEqual("completed", result["decision"])
        self.assertTrue(result["canCloseSession"])
        self.assertTrue(result["terminal"])
        self.assertEqual("none", result["authorityEffect"])

    def test_dispatch_settlement_precedes_candidate_validation(self) -> None:
        result = self.evaluate(lambda data: data["axes"]["dispatch"].update(state="pending", resourceDisposition="pending"))
        self.assertEqual("settle_execution", result["decision"])

    def test_lifecycle_divergence_has_highest_precedence(self) -> None:
        def mutate(data):  # type: ignore[no-untyped-def]
            data["axes"]["dispatch"]["state"] = "pending"
            data["axes"]["lifecycle"]["projectionState"] = "diverged"

        result = self.evaluate(mutate)
        self.assertEqual("reconcile_lifecycle", result["decision"])
        self.assertIn("canonical_recovery", result["requiredHumanGates"])

    def test_rejected_candidate_routes_bounded_correction(self) -> None:
        result = self.evaluate(lambda data: data["axes"]["candidate"].update(state="rejected"))
        self.assertEqual("correct_candidate", result["decision"])

    def test_accepted_candidate_without_delivery_routes_single_pr(self) -> None:
        def mutate(data):  # type: ignore[no-untyped-def]
            data["axes"]["delivery"].update(
                state="not_started", prRef=None, checksState="unknown", reviewState="unknown", targetReachability="unknown"
            )

        result = self.evaluate(mutate)
        self.assertEqual("route_delivery", result["decision"])

    def test_review_wait_is_event_driven(self) -> None:
        def mutate(data):  # type: ignore[no-untyped-def]
            data["axes"]["delivery"].update(
                state="in_review", checksState="pending", reviewState="pending", targetReachability="unknown"
            )

        result = self.evaluate(mutate)
        self.assertEqual("await_review_events", result["decision"])
        self.assertEqual("wait_for_review_check_or_question_event", result["nextActionCode"])

    def test_provider_lag_routes_delivery_reconciliation(self) -> None:
        def mutate(data):  # type: ignore[no-untyped-def]
            data["axes"]["delivery"].update(
                state="in_review", checksState="passed", reviewState="approved", targetReachability="unknown"
            )

        self.assertEqual("reconcile_delivery_state", self.evaluate(mutate)["decision"])

    def test_merge_ready_always_requires_human_gate(self) -> None:
        result = self.evaluate(lambda data: data["axes"]["delivery"].update(state="merge_ready", targetReachability="unknown"))
        self.assertEqual("require_hitl", result["decision"])
        self.assertIn("merge", result["requiredHumanGates"])

    def test_unverified_merge_ready_state_reconciles_before_hitl(self) -> None:
        def mutate(data):  # type: ignore[no-untyped-def]
            data["axes"]["delivery"].update(
                state="merge_ready",
                checksState="pending",
                reviewState="pending",
                targetReachability="unknown",
            )

        self.assertEqual("reconcile_delivery_state", self.evaluate(mutate)["decision"])

    def test_merged_state_conflicting_with_failed_check_reconciles(self) -> None:
        result = self.evaluate(
            lambda data: data["axes"]["delivery"].update(checksState="failed")
        )
        self.assertEqual("reconcile_delivery_state", result["decision"])

    def test_merge_does_not_skip_target_verification(self) -> None:
        result = self.evaluate(lambda data: data["axes"]["delivery"].update(targetReachability="unknown"))
        self.assertEqual("verify_post_merge", result["decision"])

    def test_failed_post_merge_requires_recovery(self) -> None:
        result = self.evaluate(lambda data: data["axes"]["postMerge"].update(state="failed", evidenceRef="verification:test:failed"))
        self.assertEqual("recover_post_merge", result["decision"])
        self.assertIn("session_close", result["blockedLanes"])

    def test_blocked_follow_up_never_closes_session(self) -> None:
        result = self.evaluate(lambda data: data["axes"]["knowledge"].update(state="blocked"))
        self.assertEqual("run_follow_up_lanes", result["decision"])
        self.assertIn("knowledge_publication", result["blockedLanes"])
        self.assertFalse(result["canCloseSession"])

    def test_settled_followups_route_close_before_completion(self) -> None:
        def mutate(data):  # type: ignore[no-untyped-def]
            data["axes"]["lifecycle"].update(
                canonicalState="active", closeCheckpointRef=None, finalReportRef=None
            )

        result = self.evaluate(mutate)
        self.assertEqual("close_session", result["decision"])
        self.assertTrue(result["canCloseSession"])
        self.assertFalse(result["terminal"])

    def test_accepted_candidate_requires_exact_refs(self) -> None:
        snapshot = terminal_snapshot()
        snapshot["axes"]["candidate"]["validationRef"] = None
        with self.assertRaisesRegex(ValueError, "accepted candidate requires"):
            MODULE.evaluate(snapshot)

    def test_absolute_local_ref_is_rejected(self) -> None:
        snapshot = terminal_snapshot()
        snapshot["snapshotRef"] = "/Users/example/private"
        with self.assertRaisesRegex(ValueError, "opaque portable ref"):
            MODULE.evaluate(snapshot)

    def test_required_axis_cannot_claim_not_required(self) -> None:
        snapshot = terminal_snapshot()
        snapshot["axes"]["knowledge"]["state"] = "not_required"
        with self.assertRaisesRegex(ValueError, "required knowledge"):
            MODULE.evaluate(snapshot)

    def test_duplicate_human_gate_is_rejected(self) -> None:
        snapshot = terminal_snapshot()
        gate = {"kind": "merge", "gateRef": "gate:test:merge"}
        snapshot["pendingHumanGates"] = [copy.deepcopy(gate), copy.deepcopy(gate)]
        with self.assertRaisesRegex(ValueError, "must be unique"):
            MODULE.evaluate(snapshot)

    def test_nested_extra_field_is_rejected(self) -> None:
        snapshot = terminal_snapshot()
        snapshot["axes"]["dispatch"]["terminalText"] = "private"
        with self.assertRaisesRegex(ValueError, "fields must be exactly"):
            MODULE.evaluate(snapshot)

    def test_pending_human_gate_prevents_completion(self) -> None:
        snapshot = terminal_snapshot()
        snapshot["pendingHumanGates"] = [
            {"kind": "public_contract", "gateRef": "gate:test:public-contract"}
        ]
        result = MODULE.evaluate(snapshot)
        self.assertEqual("require_hitl", result["decision"])
        self.assertFalse(result["canCloseSession"])

    def test_canonical_completion_without_close_refs_reconciles(self) -> None:
        snapshot = terminal_snapshot()
        snapshot["axes"]["lifecycle"].update(closeCheckpointRef=None, finalReportRef=None)
        result = MODULE.evaluate(snapshot)
        self.assertEqual("reconcile_lifecycle", result["decision"])
        self.assertIn("canonical_recovery", result["requiredHumanGates"])

    def test_reconciled_work_item_requires_disposition(self) -> None:
        snapshot = terminal_snapshot()
        snapshot["axes"]["workItem"]["closureDisposition"] = "unknown"
        with self.assertRaisesRegex(ValueError, "terminal closureDisposition"):
            MODULE.evaluate(snapshot)

    def test_output_shape_matches_closed_contract(self) -> None:
        result = self.evaluate()
        schema = json.loads((PACKAGE / "schemas" / "post-completion-decision.schema.json").read_text())
        self.assertEqual(set(schema["required"]), set(result))
        self.assertIn(result["decision"], schema["properties"]["decision"]["enum"])


if __name__ == "__main__":
    unittest.main()
