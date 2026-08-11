#!/usr/bin/env python3
"""Contract tests for the report-only active-work impact checker."""

from __future__ import annotations

import copy
import importlib.util
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from typing import Any


SCRIPT = Path(__file__).with_name("active_work_change_impact.py")
SCHEMA = SCRIPT.parent.parent / "schemas" / "active-work-change-impact.schema.json"
SPEC = importlib.util.spec_from_file_location("active_work_change_impact", SCRIPT)
if SPEC is None or SPEC.loader is None:
    raise RuntimeError(f"cannot load {SCRIPT}")
CHECKER = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = CHECKER
SPEC.loader.exec_module(CHECKER)


REQUEST_DIGEST = "1" * 64
DIRTY_DIGEST = "2" * 64
CONTRACT_DIGEST = "4" * 64
HEAD = "a" * 40


def make_packet(*, material: bool = False, with_report: bool = True) -> dict[str, Any]:
    review: dict[str, Any] = {
        "changeRequest": {
            "id": "change-1",
            "digest": REQUEST_DIGEST,
            "summary": "Review a new requirement against active work",
        },
        "baseline": {
            "repositoryId": "collab-mono",
            "integrationTargetRef": "refs/heads/integration",
            "expectedTargetHead": HEAD,
            "observedTargetHead": HEAD,
            "dirtyStateDigest": DIRTY_DIGEST,
            "assignmentSetDigest": "0" * 64,
            "governingContractDigest": CONTRACT_DIGEST,
        },
        "planDelta": {
            "affectedAssignmentIds": ["lane-1"],
            "scopeChanged": material,
            "ownerChanged": False,
            "dependencyChanged": False,
            "acceptanceChanged": False,
            "contractChanged": False,
            "contributionValidityChanged": False,
        },
        "activeAssignments": [
            {
                "id": "lane-1",
                "tracking": "tracked",
                "access": "writer",
                "state": "working",
                "ownerRef": "orca:term-1",
                "worktreeId": "worktree-1",
                "writePaths": ["artifacts/example"],
                "conflictDomains": ["agent-loop:example"],
            }
        ],
        "impactReports": [],
        "safety": {"blockingReasonCodes": []},
    }
    if with_report:
        review["impactReports"].append(
            {
                "assignmentId": "lane-1",
                "requestDigest": REQUEST_DIGEST,
                "assignmentSetDigest": "0" * 64,
                "acknowledgementRef": "orca:message-1",
                "overlapKinds": ["contract"] if material else [],
                "recommendedDisposition": "checkpoint_then_pause" if material else "append_successor",
                "invalidatedEvidenceRefs": [],
            }
        )
    assignment_digest = CHECKER.assignment_set_digest(review["activeAssignments"])
    review["baseline"]["assignmentSetDigest"] = assignment_digest
    for report in review["impactReports"]:
        report["assignmentSetDigest"] = assignment_digest
    packet = {
        "schemaVersion": 1,
        "review": review,
        "impactPacketDigest": "0" * 64,
        "humanDecision": {"required": False},
    }
    return seal(packet)


def seal(packet: dict[str, Any]) -> dict[str, Any]:
    packet["impactPacketDigest"] = CHECKER.canonical_digest(packet["review"])
    return packet


def bind_assignment_set(packet: dict[str, Any]) -> dict[str, Any]:
    assignment_digest = CHECKER.assignment_set_digest(packet["review"]["activeAssignments"])
    packet["review"]["baseline"]["assignmentSetDigest"] = assignment_digest
    for report in packet["review"]["impactReports"]:
        report["assignmentSetDigest"] = assignment_digest
    return seal(packet)


def decide(packet: dict[str, Any], decision: str) -> dict[str, Any]:
    baseline = packet["review"]["baseline"]
    packet["humanDecision"] = {
        "required": True,
        "decision": decision,
        "decisionRef": "hitl:decision-1",
        "reviewedImpactPacketDigest": packet["impactPacketDigest"],
        "reviewedRequestDigest": packet["review"]["changeRequest"]["digest"],
        "reviewedTargetHead": baseline["observedTargetHead"],
        "reviewedAssignmentSetDigest": baseline["assignmentSetDigest"],
        "reviewedGoverningContractDigest": baseline["governingContractDigest"],
    }
    return packet


class ActiveWorkChangeImpactTests(unittest.TestCase):
    def assert_decision(self, packet: dict[str, Any], expected: str) -> Any:
        result = CHECKER.evaluate(packet)
        self.assertEqual(expected, result.decision)
        self.assertEqual(packet["impactPacketDigest"], result.impact_packet_digest)
        return result

    def test_non_material_change_is_an_independent_successor(self) -> None:
        self.assert_decision(make_packet(), "allow_successor")

    def test_assignment_set_digest_is_order_independent(self) -> None:
        assignments = copy.deepcopy(make_packet()["review"]["activeAssignments"])
        second = copy.deepcopy(assignments[0])
        second.update(
            {
                "id": "lane-2",
                "ownerRef": "orca:term-2",
                "writePaths": ["artifacts/zeta", "artifacts/alpha"],
                "conflictDomains": ["agent-loop:zeta", "agent-loop:alpha"],
            }
        )
        assignments.append(second)
        reordered = list(reversed(copy.deepcopy(assignments)))
        reordered[0]["writePaths"].reverse()
        reordered[0]["conflictDomains"].reverse()
        self.assertEqual(
            CHECKER.assignment_set_digest(assignments),
            CHECKER.assignment_set_digest(reordered),
        )

    def test_assignment_claim_path_and_domain_mutations_require_revalidation(self) -> None:
        mutations = {
            "claim": lambda assignment: assignment.update(ownerRef="orca:term-2"),
            "path": lambda assignment: assignment["writePaths"].append("artifacts/other"),
            "domain": lambda assignment: assignment["conflictDomains"].append("agent-loop:other"),
        }
        for mutation_name, mutate in mutations.items():
            with self.subTest(mutation=mutation_name):
                packet = make_packet()
                mutate(packet["review"]["activeAssignments"][0])
                seal(packet)
                result = self.assert_decision(packet, "require_revalidation")
                self.assertEqual(("assignment_set_digest_mismatch",), result.reasons)

    def test_missing_affected_owner_report_stops_dispatch(self) -> None:
        result = self.assert_decision(
            make_packet(material=True, with_report=False),
            "require_impact_acknowledgement",
        )
        self.assertEqual(("lane-1",), result.missing_acknowledgements)

    def test_untracked_writer_requires_ownership_resolution(self) -> None:
        packet = make_packet(material=True)
        assignment = packet["review"]["activeAssignments"][0]
        assignment["tracking"] = "untracked"
        assignment.pop("ownerRef")
        bind_assignment_set(packet)
        result = self.assert_decision(packet, "require_ownership_resolution")
        self.assertEqual(("lane-1",), result.unresolved_owner_ids)

    def test_material_delta_requires_hitl(self) -> None:
        self.assert_decision(make_packet(material=True), "require_hitl_replan")

    def test_stale_approval_packet_requires_new_hitl_decision(self) -> None:
        packet = decide(make_packet(material=True), "approve_pause_and_replan")
        packet["humanDecision"]["reviewedImpactPacketDigest"] = "f" * 64
        self.assert_decision(packet, "require_hitl_replan")

    def test_target_head_drift_requires_revalidation(self) -> None:
        packet = make_packet(material=True)
        packet["review"]["baseline"]["observedTargetHead"] = "b" * 40
        seal(packet)
        self.assert_decision(packet, "require_revalidation")

    def test_current_approval_allows_replan(self) -> None:
        packet = decide(make_packet(material=True), "approve_pause_and_replan")
        self.assert_decision(packet, "allow_approved_replan")

    def test_successor_approval_cannot_authorize_material_active_slice_delta(self) -> None:
        packet = decide(make_packet(material=True), "approve_as_successor")
        result = self.assert_decision(packet, "require_hitl_replan")
        self.assertEqual(
            ("human_decision_scope_exceeded_approve_as_successor",),
            result.reasons,
        )

    def test_owner_transfer_approval_remains_explicitly_authorized(self) -> None:
        packet = make_packet(material=True)
        packet["review"]["planDelta"]["scopeChanged"] = False
        packet["review"]["planDelta"]["ownerChanged"] = True
        seal(packet)
        decide(packet, "approve_owner_transfer")
        self.assert_decision(packet, "allow_approved_replan")

    def test_defer_preserves_current_plan(self) -> None:
        packet = decide(make_packet(material=True), "defer")
        self.assert_decision(packet, "hold_current_plan")

    def test_safety_blocker_wins_over_approval(self) -> None:
        packet = make_packet(material=True)
        packet["review"]["safety"]["blockingReasonCodes"] = ["secret_exposure"]
        seal(packet)
        decide(packet, "approve_pause_and_replan")
        self.assert_decision(packet, "block_safety")

    def test_stale_owner_report_requires_revalidation(self) -> None:
        packet = make_packet(material=True)
        packet["review"]["impactReports"][0]["requestDigest"] = "e" * 64
        seal(packet)
        self.assert_decision(packet, "require_revalidation")

    def test_corrupt_packet_digest_requires_revalidation(self) -> None:
        packet = make_packet()
        packet["impactPacketDigest"] = "f" * 64
        self.assert_decision(packet, "require_revalidation")

    def test_read_only_assignment_cannot_claim_write_scope(self) -> None:
        packet = copy.deepcopy(make_packet())
        packet["review"]["activeAssignments"][0]["access"] = "read_only"
        with self.assertRaisesRegex(ValueError, "read-only assignments"):
            CHECKER.evaluate(packet)

    def test_writer_path_must_be_repository_relative(self) -> None:
        packet = make_packet()
        packet["review"]["activeAssignments"][0]["writePaths"] = ["../outside"]
        seal(packet)
        with self.assertRaisesRegex(ValueError, "repository-relative path"):
            CHECKER.evaluate(packet)

    def test_boolean_schema_version_is_rejected_by_python_validation(self) -> None:
        packet = make_packet()
        packet["schemaVersion"] = True
        with self.assertRaisesRegex(ValueError, "schemaVersion must be an integer"):
            CHECKER.evaluate(packet)

    def test_required_human_decision_must_be_complete_at_validation(self) -> None:
        packet = make_packet(material=True)
        packet["humanDecision"] = {"required": True}
        with self.assertRaisesRegex(ValueError, "missing required fields when required is true"):
            CHECKER.evaluate(packet)

    def test_schema_declares_the_same_validation_constraints(self) -> None:
        schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
        self.assertEqual(
            {"type": "integer", "const": 1},
            schema["properties"]["schemaVersion"],
        )
        conditional = schema["$defs"]["humanDecision"]["allOf"][0]
        self.assertEqual({"const": True}, conditional["if"]["properties"]["required"])
        self.assertEqual(CHECKER.REQUIRED_DECISION_FIELDS, set(conditional["then"]["required"]))

    def test_cli_returns_decision_specific_exit_status(self) -> None:
        cases = ((make_packet(), 0, "allow_successor"), (make_packet(with_report=False), 1, "require_impact_acknowledgement"))
        for packet, expected_status, expected_decision in cases:
            with self.subTest(expected_decision=expected_decision), tempfile.TemporaryDirectory() as directory:
                path = Path(directory) / "packet.json"
                path.write_text(json.dumps(packet), encoding="utf-8")
                completed = subprocess.run(
                    [sys.executable, str(SCRIPT), "--input", str(path), "--format", "json"],
                    check=False,
                    capture_output=True,
                    text=True,
                )
                self.assertEqual(expected_status, completed.returncode, completed.stderr)
                self.assertEqual(expected_decision, json.loads(completed.stdout)["decision"])


if __name__ == "__main__":
    unittest.main()
