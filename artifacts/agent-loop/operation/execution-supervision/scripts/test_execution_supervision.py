#!/usr/bin/env python3
"""Tests for the report-only execution supervision evaluator."""

from __future__ import annotations

import copy
import importlib.util
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("execution_supervision.py")
SPEC = importlib.util.spec_from_file_location("execution_supervision", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = MODULE
SPEC.loader.exec_module(MODULE)

HEAD = "1" * 40
OTHER_HEAD = "2" * 40
DIGEST_A = "a" * 64
DIGEST_B = "b" * 64
DIGEST_C = "c" * 64
CAPTURED_AT = "2026-08-10T10:00:00Z"


def writer(assignment_id: str = "writer-1", path: str = "docs/owned.md") -> dict[str, object]:
    return {
        "id": assignment_id,
        "title": f"Writer {assignment_id}",
        "ownerRef": f"owner:{assignment_id}",
        "taskRef": f"task:{assignment_id}",
        "dispatchRef": f"dispatch:{assignment_id}",
        "access": "writer",
        "state": "running",
        "worktreeId": f"worktree:{assignment_id}",
        "expectedBase": HEAD,
        "observedBase": HEAD,
        "writePaths": [path],
        "conflictDomains": [f"governance:{assignment_id}"],
        "liveness": "fresh",
        "sourceMutationObserved": False,
        "authorityState": "preserved",
    }


def reviewer() -> dict[str, object]:
    return {
        "id": "reviewer-1",
        "title": "Independent reviewer",
        "ownerRef": "owner:review",
        "taskRef": "task:review",
        "dispatchRef": "dispatch:review",
        "access": "read_only",
        "state": "running",
        "worktreeId": "worktree:review",
        "expectedBase": HEAD,
        "observedBase": HEAD,
        "writePaths": [],
        "conflictDomains": [],
        "liveness": "fresh",
        "sourceMutationObserved": False,
        "authorityState": "preserved",
    }


def base_input() -> dict[str, object]:
    assignments = [writer(), reviewer()]
    snapshot: dict[str, object] = {
        "capturedAt": CAPTURED_AT,
        "repository": {
            "id": "collab-mono",
            "integrationTargetRef": "refs/heads/integration",
            "expectedTargetHead": HEAD,
            "observedTargetHead": HEAD,
            "dirtyStateDigest": DIGEST_A,
            "assignmentSetDigest": MODULE.assignment_set_digest(assignments),
            "governingContractDigest": DIGEST_B,
            "expectedToolchain": {"node": "22.x", "npm": "10.9.2"},
            "observedToolchain": {"node": "22.x", "npm": "10.9.2"},
        },
        "runtime": {
            "canonicalConsumerCount": 1,
            "unresolvedLifecycleEvents": 0,
            "projectionDivergence": False,
            "dispatchCapabilityFailureCount": 0,
            "environmentFingerprintChanged": False,
            "pendingReviews": 0,
            "reviewCapacity": 1,
            "pendingIntegrations": 0,
            "integrationCapacity": 1,
        },
        "assignments": assignments,
        "candidates": [
            {
                "id": "candidate-1",
                "commit": HEAD,
                "expectedContentDigest": DIGEST_C,
                "observedContentDigest": DIGEST_C,
                "validationState": "accepted",
                "integrationPredecessorsSettled": True,
            }
        ],
        "gates": [],
        "sensitiveDataObserved": False,
    }
    return {
        "schemaVersion": 1,
        "snapshot": snapshot,
        "snapshotDigest": MODULE.canonical_digest(snapshot),
        "decisionPackets": [],
    }


def rebind(data: dict[str, object]) -> None:
    snapshot = data["snapshot"]
    assert isinstance(snapshot, dict)
    repository = snapshot["repository"]
    assignments = snapshot["assignments"]
    assert isinstance(repository, dict)
    assert isinstance(assignments, list)
    repository["assignmentSetDigest"] = MODULE.assignment_set_digest(assignments)
    data["snapshotDigest"] = MODULE.canonical_digest(snapshot)


def add_resolved_gate(data: dict[str, object]) -> None:
    snapshot = data["snapshot"]
    assert isinstance(snapshot, dict)
    gates = snapshot["gates"]
    assert isinstance(gates, list)
    gates.append(
        {
            "gateRef": "gate:policy",
            "kind": "policy_values",
            "required": True,
            "state": "resolved",
            "decisionRef": "decision:policy",
        }
    )
    rebind(data)
    repository = snapshot["repository"]
    assert isinstance(repository, dict)
    data["decisionPackets"] = [
        {
            "schemaVersion": 1,
            "gateRef": "gate:policy",
            "decisionRef": "decision:policy",
            "decisionOwnerRef": "human:owner",
            "decisionScope": "policy_values",
            "selectedAction": "resolve_policy_values",
            "reviewedSnapshotDigest": data["snapshotDigest"],
            "reviewedTargetHead": repository["observedTargetHead"],
            "reviewedAssignmentSetDigest": repository["assignmentSetDigest"],
            "reviewedGoverningContractDigest": repository["governingContractDigest"],
            "allowedWrites": ["docs/owned.md"],
            "forbiddenWrites": ["apps"],
            "resolvedFields": ["policyRef"],
            "deferredFields": ["retentionDays"],
            "authorityEffect": "no_change",
            "activationEffect": "none",
            "capabilityOwnerDecisionRefs": [],
            "evidenceRefs": ["message:policy-answer"],
            "decidedAt": "2026-08-10T09:59:00Z",
            "expiresAt": "2026-08-10T11:00:00Z",
            "invalidationConditions": sorted(MODULE.REQUIRED_INVALIDATIONS),
        }
    ]


class ExecutionSupervisionTests(unittest.TestCase):
    def test_allows_valid_snapshot(self) -> None:
        result = MODULE.evaluate(base_input())
        self.assertEqual("allow_continue", result.decision)
        self.assertEqual(("supervision_contract_satisfied",), result.reasons)

    def test_warns_for_toolchain_and_missing_title(self) -> None:
        data = base_input()
        snapshot = data["snapshot"]
        assert isinstance(snapshot, dict)
        repository = snapshot["repository"]
        assignments = snapshot["assignments"]
        assert isinstance(repository, dict) and isinstance(assignments, list)
        repository["observedToolchain"] = {"node": "26.0.0", "npm": "11.12.1"}
        assignments[0].pop("title")
        rebind(data)
        result = MODULE.evaluate(data)
        self.assertEqual("continue_with_warning", result.decision)
        self.assertIn("toolchain_mismatch", result.reasons)
        self.assertIn("active_assignment_title_missing", result.reasons)

    def test_holds_unaccepted_candidate(self) -> None:
        data = base_input()
        data["snapshot"]["candidates"][0]["validationState"] = "running"  # type: ignore[index]
        rebind(data)
        result = MODULE.evaluate(data)
        self.assertEqual("hold_integration", result.decision)
        self.assertIn("candidate_validation_running", result.reasons)

    def test_requires_checkpoint_for_unknown_access(self) -> None:
        data = base_input()
        assignments = data["snapshot"]["assignments"]  # type: ignore[index]
        assignments.append(
            {
                "id": "unknown-1",
                "worktreeId": "worktree:unknown",
                "access": "unknown",
                "state": "running",
                "expectedBase": HEAD,
                "observedBase": HEAD,
                "writePaths": [],
                "conflictDomains": [],
                "liveness": "unknown",
                "sourceMutationObserved": False,
                "authorityState": "preserved",
            }
        )
        rebind(data)
        result = MODULE.evaluate(data)
        self.assertEqual("require_safe_checkpoint", result.decision)
        self.assertIn("active_assignment_access_or_owner_unknown", result.reasons)

    def test_requires_checkpoint_for_repeated_capability_failure(self) -> None:
        data = base_input()
        data["snapshot"]["runtime"]["dispatchCapabilityFailureCount"] = 2  # type: ignore[index]
        rebind(data)
        result = MODULE.evaluate(data)
        self.assertEqual("require_safe_checkpoint", result.decision)
        self.assertIn("dispatch_capability_failure_without_environment_change", result.reasons)

    def test_warns_for_single_capability_failure(self) -> None:
        data = base_input()
        data["snapshot"]["runtime"]["dispatchCapabilityFailureCount"] = 1  # type: ignore[index]
        rebind(data)
        result = MODULE.evaluate(data)
        self.assertEqual("continue_with_warning", result.decision)
        self.assertIn("dispatch_capability_failure_observed", result.reasons)
        self.assertNotIn(
            "dispatch_capability_failure_without_environment_change", result.reasons
        )

    def test_stops_overlapping_writer_paths(self) -> None:
        data = base_input()
        assignments = data["snapshot"]["assignments"]  # type: ignore[index]
        assignments.append(writer("writer-2", "docs/owned.md/child"))
        rebind(data)
        result = MODULE.evaluate(data)
        self.assertEqual("stop_safety", result.decision)
        self.assertIn("active_writer_path_overlap", result.reasons)

    def test_stops_overlapping_semantic_domains(self) -> None:
        data = base_input()
        assignments = data["snapshot"]["assignments"]  # type: ignore[index]
        second = writer("writer-2", "artifacts/other.md")
        second["conflictDomains"] = ["governance:writer-1"]
        assignments.append(second)
        rebind(data)
        result = MODULE.evaluate(data)
        self.assertEqual("stop_safety", result.decision)
        self.assertIn("active_writer_semantic_domain_overlap", result.reasons)

    def test_stops_read_only_mutation(self) -> None:
        data = base_input()
        data["snapshot"]["assignments"][1]["sourceMutationObserved"] = True  # type: ignore[index]
        rebind(data)
        result = MODULE.evaluate(data)
        self.assertEqual("stop_safety", result.decision)
        self.assertIn("read_only_validator_mutated_source", result.reasons)

    def test_stops_assignment_base_drift(self) -> None:
        data = base_input()
        data["snapshot"]["assignments"][0]["observedBase"] = OTHER_HEAD  # type: ignore[index]
        rebind(data)
        result = MODULE.evaluate(data)
        self.assertEqual("stop_safety", result.decision)
        self.assertIn("assignment_base_drift", result.reasons)

    def test_stops_candidate_digest_drift(self) -> None:
        data = base_input()
        data["snapshot"]["candidates"][0]["observedContentDigest"] = DIGEST_A  # type: ignore[index]
        rebind(data)
        result = MODULE.evaluate(data)
        self.assertEqual("stop_safety", result.decision)
        self.assertIn("candidate_content_digest_drift", result.reasons)

    def test_requires_pending_hitl(self) -> None:
        data = base_input()
        data["snapshot"]["gates"] = [  # type: ignore[index]
            {
                "gateRef": "gate:activation",
                "kind": "activation",
                "required": True,
                "state": "pending",
            }
        ]
        rebind(data)
        result = MODULE.evaluate(data)
        self.assertEqual("require_hitl", result.decision)
        self.assertIn("required_hitl_gate_pending", result.reasons)

    def test_accepts_fresh_hitl_packet(self) -> None:
        data = base_input()
        add_resolved_gate(data)
        result = MODULE.evaluate(data)
        self.assertEqual("allow_continue", result.decision)

    def test_requires_hitl_when_packet_is_stale(self) -> None:
        data = base_input()
        add_resolved_gate(data)
        data["decisionPackets"][0]["reviewedTargetHead"] = OTHER_HEAD  # type: ignore[index]
        result = MODULE.evaluate(data)
        self.assertEqual("require_hitl", result.decision)
        self.assertIn("hitl_target_head_stale", result.reasons)

    def test_requires_hitl_for_allowed_write_outside_claim(self) -> None:
        data = base_input()
        add_resolved_gate(data)
        data["decisionPackets"][0]["allowedWrites"] = ["apps/unclaimed.ts"]  # type: ignore[index]
        result = MODULE.evaluate(data)
        self.assertEqual("require_hitl", result.decision)
        self.assertIn("hitl_allowed_write_outside_current_claims", result.reasons)

    def test_rejects_action_outside_decision_scope(self) -> None:
        data = base_input()
        add_resolved_gate(data)
        data["decisionPackets"][0]["selectedAction"] = "continue"  # type: ignore[index]
        with self.assertRaisesRegex(ValueError, "selectedAction"):
            MODULE.evaluate(data)

    def test_safety_precedes_hitl(self) -> None:
        data = base_input()
        data["snapshot"]["sensitiveDataObserved"] = True  # type: ignore[index]
        data["snapshot"]["gates"] = [  # type: ignore[index]
            {
                "gateRef": "gate:activation",
                "kind": "activation",
                "required": True,
                "state": "pending",
            }
        ]
        rebind(data)
        result = MODULE.evaluate(data)
        self.assertEqual("stop_safety", result.decision)
        self.assertIn("required_hitl_gate_pending", result.reasons)

    def test_detects_assignment_digest_mismatch(self) -> None:
        data = base_input()
        data["snapshot"]["repository"]["assignmentSetDigest"] = DIGEST_A  # type: ignore[index]
        data["snapshotDigest"] = MODULE.canonical_digest(data["snapshot"])
        result = MODULE.evaluate(data)
        self.assertEqual("require_safe_checkpoint", result.decision)
        self.assertIn("assignment_set_digest_mismatch", result.reasons)

    def test_rejects_boolean_schema_version(self) -> None:
        data = base_input()
        data["schemaVersion"] = True
        with self.assertRaisesRegex(ValueError, "schemaVersion"):
            MODULE.evaluate(data)

    def test_cli_exit_status_distinguishes_blocking_result(self) -> None:
        allow_data = base_input()
        block_data = copy.deepcopy(allow_data)
        block_data["snapshot"]["sensitiveDataObserved"] = True  # type: ignore[index]
        rebind(block_data)
        with tempfile.TemporaryDirectory() as temporary:
            allow_path = Path(temporary) / "allow.json"
            block_path = Path(temporary) / "block.json"
            allow_path.write_text(json.dumps(allow_data), encoding="utf-8")
            block_path.write_text(json.dumps(block_data), encoding="utf-8")
            allow = subprocess.run(
                [sys.executable, str(SCRIPT), "--input", str(allow_path)],
                check=False,
                capture_output=True,
                text=True,
            )
            block = subprocess.run(
                [sys.executable, str(SCRIPT), "--input", str(block_path)],
                check=False,
                capture_output=True,
                text=True,
            )
        self.assertEqual(0, allow.returncode)
        self.assertEqual(1, block.returncode)
        self.assertEqual("allow_continue", json.loads(allow.stdout)["decision"])
        self.assertEqual("stop_safety", json.loads(block.stdout)["decision"])


if __name__ == "__main__":
    unittest.main()
