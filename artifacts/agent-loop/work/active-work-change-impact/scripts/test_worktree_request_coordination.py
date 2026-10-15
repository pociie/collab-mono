#!/usr/bin/env python3
"""Contract tests for worktree request coordination."""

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


SCRIPT = Path(__file__).with_name("worktree_request_coordination.py")
SCHEMA = SCRIPT.parent.parent / "schemas" / "worktree-request-coordination.schema.json"
if str(SCRIPT.parent) not in sys.path:
    sys.path.insert(0, str(SCRIPT.parent))
SPEC = importlib.util.spec_from_file_location("worktree_request_coordination", SCRIPT)
if SPEC is None or SPEC.loader is None:
    raise RuntimeError(f"cannot load {SCRIPT}")
CHECKER = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = CHECKER
SPEC.loader.exec_module(CHECKER)

HEAD = "a" * 40
REQUEST_DIGEST = "1" * 64
DIRTY_DIGEST = "2" * 64
CONTRACT_DIGEST = "3" * 64
OBJECTIVE_DIGEST = "4" * 64
PLAN_DIGEST = "5" * 64
BASE_DIGEST = "6" * 64
DELTA_DIGEST = "7" * 64


def make_packet(
    *,
    proposed_access: str = "writer",
    with_writer: bool = False,
    impact: str = "supports_current",
    plan_bound: bool = True,
    dedicated: bool = True,
    parallel_mode: str = "serialized_only",
    enforcement_level: str = "report_only",
    dirty_paths: list[str] | None = None,
    candidate_mode: str = "private_overlay",
    proposed_read_paths: list[str] | None = None,
    proposed_read_domains: list[str] | None = None,
) -> dict[str, Any]:
    if dirty_paths is None:
        dirty_paths = []
    if proposed_read_paths is None:
        proposed_read_paths = []
    if proposed_read_domains is None:
        proposed_read_domains = []
    sessions: list[dict[str, Any]] = [
        {
            "id": "observer-1",
            "tracking": "tracked",
            "access": "read_only",
            "state": "waiting",
            "ownerRef": "owner:observer",
            "readPaths": [],
            "writePaths": [],
            "readDomains": [],
            "conflictDomains": [],
            "mutableResources": [],
        }
    ]
    if with_writer:
        sessions.append(
            {
                "id": "writer-1",
                "tracking": "tracked",
                "access": "writer",
                "state": "working",
                "ownerRef": "owner:writer-1",
                "readPaths": ["config/example"],
                "writePaths": ["artifacts/example"],
                "readDomains": ["config:example"],
                "conflictDomains": ["loop:example"],
                "mutableResources": ["generated:example-index"],
            }
        )
    workflow: dict[str, Any] = {"dedicatedLoop": dedicated}
    if dedicated:
        workflow.update(
            {
                "loopRef": "loop:example",
                "objectiveRef": "objective:example",
                "objectiveRevision": "rev:1",
                "objectiveDigest": OBJECTIVE_DIGEST,
                "planRef": "plan:example",
                "planRevision": "rev:1",
                "planDigest": PLAN_DIGEST,
            }
        )
    proposed_paths = [] if proposed_access == "read_only" else ["apps/example"]
    plan: dict[str, Any] = {"bound": plan_bound}
    if plan_bound:
        plan.update(
            {
                "planRef": "plan:incoming",
                "planRevision": "rev:1",
                "planDigest": PLAN_DIGEST,
            }
        )
    packet: dict[str, Any] = {
        "kind": CHECKER.KIND,
        "schemaVersion": 1,
        "request": {
            "id": "request-1",
            "digest": REQUEST_DIGEST,
            "originSessionRef": "session:incoming",
            "receivedAt": "2026-08-14T12:00:00+09:00",
        },
        "controlPlane": {
            "currentNodeRef": "coordinator:root",
            "originatorRef": "session:incoming",
            "intentRef": "intent:request-1",
            "intentSequence": 2,
            "priorSelectedSequence": 1,
            "propagationPath": ["coordinator:edge"],
            "withdrawal": False,
            "replayCursorRef": "cursor:42",
            "candidateMode": candidate_mode,
            "candidateBaseDigest": BASE_DIGEST,
            "candidateDeltaDigest": DELTA_DIGEST,
        },
        "baseline": {
            "repositoryId": "repo:collab-mono",
            "worktreeId": "worktree:main",
            "integrationTargetRef": "refs/heads/integration",
            "expectedTargetHead": HEAD,
            "observedTargetHead": HEAD,
            "dirtyStateDigest": DIRTY_DIGEST,
            "dirtyPaths": dirty_paths,
            "governingContractDigest": CONTRACT_DIGEST,
            "sessionSetDigest": "0" * 64,
            "observedAt": "2026-08-14T12:00:00+09:00",
        },
        "workflow": workflow,
        "sessions": sessions,
        "proposedWork": {
            "access": proposed_access,
            "readPaths": proposed_read_paths,
            "writePaths": proposed_paths,
            "readDomains": proposed_read_domains,
            "conflictDomains": [],
            "mutableResources": [],
            "objectiveImpact": impact,
            "classification": {
                "method": "deterministic",
                "evidenceRefs": ["evidence:request-1"],
            },
            "planBinding": plan,
        },
        "parallelWritePolicy": {
            "mode": parallel_mode,
            "coordinatorRef": "owner:coordinator",
            "candidateCapacity": 2
            if parallel_mode in {"shared_candidate_writers", "shared_disjoint_writers"}
            else 1,
            "integrationOwnerRef": "owner:integration",
            "integrationMode": "transactional_promotion",
            "enforcement": {
                "level": enforcement_level,
                "evidenceRefs": ["evidence:claim-enforcement"]
                if enforcement_level == "enforced"
                else [],
            },
            "dirtyAttribution": {
                "complete": True,
                "observedDirtyDigest": DIRTY_DIGEST,
                "attributedPaths": dirty_paths,
            },
            "serializedCommandClasses": sorted(CHECKER.SERIALIZED_COMMAND_CLASSES),
        },
        "safety": {"blockingReasonCodes": []},
        "coordinationPacketDigest": "0" * 64,
        "humanDecision": {"required": False},
    }
    if enforcement_level == "enforced":
        packet["parallelWritePolicy"]["enforcement"]["capabilityRef"] = (
            "capability:claim-enforcer"
        )
    if parallel_mode == "shared_candidate_writers" and with_writer:
        writer = packet["sessions"][1]
        writer["candidateReceipt"] = {
            "candidateRef": "candidate:writer-1",
            "footprintDigest": CHECKER.footprint_digest(writer),
            "baseDigest": BASE_DIGEST,
            "deltaDigest": "8" * 64,
            "state": "preparing",
            "capabilityRef": "capability:claim-enforcer",
        }
    if (
        parallel_mode == "shared_candidate_writers"
        and with_writer
        and proposed_access == "writer"
    ):
        proposed = packet["proposedWork"]
        proposed["candidateReservation"] = {
            "candidateRef": "candidate:incoming",
            "footprintDigest": CHECKER.footprint_digest(proposed),
            "baseDigest": BASE_DIGEST,
            "deltaDigest": DELTA_DIGEST,
            "state": "reserved",
            "capabilityRef": "capability:claim-enforcer",
        }
    return seal(packet)


def seal(packet: dict[str, Any]) -> dict[str, Any]:
    packet["baseline"]["sessionSetDigest"] = CHECKER.session_set_digest(packet["sessions"])
    packet["coordinationPacketDigest"] = CHECKER.coordination_packet_digest(packet)
    return packet


def approve(packet: dict[str, Any], decision: str = "approve_goal_replan") -> dict[str, Any]:
    packet["humanDecision"] = {
        "required": True,
        "decision": decision,
        "decisionRef": "decision:goal-1",
        "reviewedPacketDigest": packet["coordinationPacketDigest"],
        "reviewedRequestDigest": packet["request"]["digest"],
        "reviewedObjectiveDigest": packet["workflow"]["objectiveDigest"],
        "reviewedTargetHead": packet["baseline"]["observedTargetHead"],
        "reviewedSessionSetDigest": packet["baseline"]["sessionSetDigest"],
    }
    return packet


def ajv_acceptance(cases: list[dict[str, Any]]) -> list[bool]:
    program = """
const fs = require('fs');
const [schemaPath] = process.argv.slice(1);
const Ajv2020 = require('ajv/dist/2020').default;
const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
const inputs = JSON.parse(fs.readFileSync(0, 'utf8'));
const validate = new Ajv2020({strict: true, allErrors: true, validateFormats: false}).compile(schema);
process.stdout.write(JSON.stringify(inputs.map((input) => Boolean(validate(input)))));
"""
    completed = subprocess.run(
        ["node", "-e", program, str(SCHEMA)],
        input=json.dumps(cases),
        capture_output=True,
        text=True,
        check=False,
        cwd=next(parent for parent in SCRIPT.parents if (parent / "package-lock.json").exists()),
    )
    if completed.returncode != 0:
        raise AssertionError(completed.stderr)
    return json.loads(completed.stdout)


class WorktreeRequestCoordinationTests(unittest.TestCase):
    def assert_decision(self, packet: dict[str, Any], expected: str) -> Any:
        result = CHECKER.evaluate(packet)
        self.assertEqual(expected, result.decision)
        self.assertFalse(result.to_dict()["acceptedAsEvidence"])
        self.assertEqual("none", result.to_dict()["authorityEffect"])
        return result

    def test_read_only_request_can_run_beside_writer(self) -> None:
        packet = make_packet(proposed_access="read_only", with_writer=True)
        self.assert_decision(packet, "allow_read_only")

    def test_single_writer_with_plan_is_serialized(self) -> None:
        self.assert_decision(make_packet(), "allow_serialized_execution")

    def test_writer_without_plan_binding_stops(self) -> None:
        self.assert_decision(make_packet(plan_bound=False), "require_plan_binding")

    def test_path_ancestor_overlap_requires_replan_and_redistribution(self) -> None:
        packet = make_packet(with_writer=True)
        packet["proposedWork"]["writePaths"] = ["artifacts/example/file.md"]
        seal(packet)
        result = self.assert_decision(packet, "require_replan_and_redistribution")
        self.assertEqual("writer-1", result.conflicts[0]["sessionId"])
        self.assertIn("write_path", result.conflicts[0]["overlaps"])

    def test_semantic_overlap_requires_replan_even_with_disjoint_paths(self) -> None:
        packet = make_packet(with_writer=True)
        packet["proposedWork"]["conflictDomains"] = ["loop:example"]
        seal(packet)
        result = self.assert_decision(packet, "require_replan_and_redistribution")
        self.assertIn("write_semantic_domain", result.conflicts[0]["overlaps"])

    def test_mutable_resource_overlap_requires_replan(self) -> None:
        packet = make_packet(with_writer=True)
        packet["proposedWork"]["mutableResources"] = ["generated:example-index"]
        seal(packet)
        result = self.assert_decision(packet, "require_replan_and_redistribution")
        self.assertIn("mutable_resource", result.conflicts[0]["overlaps"])

    def test_incoming_write_invalidates_active_read_and_requires_rebase(self) -> None:
        packet = make_packet(with_writer=True)
        packet["proposedWork"]["writePaths"] = ["config/example/value.json"]
        seal(packet)
        result = self.assert_decision(packet, "require_rebase_or_replan")
        self.assertIn("read_write_path", result.conflicts[0]["overlaps"])

    def test_incoming_read_of_active_write_requires_rebase(self) -> None:
        packet = make_packet(
            with_writer=True,
            proposed_read_paths=["artifacts/example/index.md"],
        )
        seal(packet)
        result = self.assert_decision(packet, "require_rebase_or_replan")
        self.assertIn("read_write_path", result.conflicts[0]["overlaps"])

    def test_semantic_read_write_dependency_requires_rebase(self) -> None:
        packet = make_packet(
            with_writer=True,
            proposed_read_domains=["loop:example"],
        )
        seal(packet)
        result = self.assert_decision(packet, "require_rebase_or_replan")
        self.assertIn("read_write_domain", result.conflicts[0]["overlaps"])

    def test_disjoint_second_writer_routes_to_isolated_child(self) -> None:
        packet = make_packet(with_writer=True)
        self.assert_decision(packet, "require_candidate_isolation")

    def test_enforced_disjoint_second_writer_shares_checkout(self) -> None:
        packet = make_packet(
            with_writer=True,
            parallel_mode="shared_disjoint_writers",
            enforcement_level="enforced",
            candidate_mode="direct_shared_checkout",
        )
        result = self.assert_decision(packet, "allow_shared_scoped_execution")
        self.assertEqual("shared_disjoint_writers", result.to_dict()["coordinationMode"])
        self.assertEqual("admit_scoped_shared_checkout_writer", result.to_dict()["incomingDisposition"])

    def test_private_disjoint_second_writer_prepares_candidate(self) -> None:
        packet = make_packet(
            with_writer=True,
            parallel_mode="shared_candidate_writers",
            enforcement_level="enforced",
        )
        result = self.assert_decision(packet, "allow_shared_candidate_preparation")
        self.assertEqual("shared_candidate_writers", result.to_dict()["coordinationMode"])
        self.assertEqual(1, result.to_dict()["activeWriterCount"])
        graph = result.to_dict()["graphAnalysis"]
        self.assertEqual(CHECKER.GRAPH_ANALYSIS_REVISION, graph["revision"])
        self.assertEqual(2, graph["nodeCount"])
        self.assertEqual(0, graph["edgeCount"])
        self.assertEqual(64, len(graph["nodeSetDigest"]))
        self.assertEqual(64, len(graph["edgeSetDigest"]))
        self.assertEqual(64, len(graph["graphDigest"]))
        self.assertEqual(
            [["incoming:request-1", "writer-1"]],
            [wave["nodeIds"] for wave in graph["candidateWaves"]],
        )
        self.assertEqual("none", graph["authorityEffect"])

    def test_graph_analysis_preserves_typed_conflict_edge(self) -> None:
        packet = make_packet(with_writer=True)
        packet["proposedWork"]["writePaths"] = ["artifacts/example/file.md"]
        seal(packet)
        result = self.assert_decision(packet, "require_replan_and_redistribution")
        graph = result.to_dict()["graphAnalysis"]
        self.assertEqual(1, graph["edgeCount"])
        self.assertEqual(
            ["write_path"],
            graph["edges"][0]["kinds"],
        )
        self.assertEqual(
            ["incoming:request-1", "writer-1"],
            graph["conflictComponents"][0]["nodeIds"],
        )

    def test_transitive_conflict_component_bounds_replan_group(self) -> None:
        packet = make_packet(with_writer=True)
        second = copy.deepcopy(packet["sessions"][1])
        second.update(
            {
                "id": "writer-2",
                "ownerRef": "owner:writer-2",
                "readPaths": ["artifacts/example"],
                "writePaths": ["apps/example"],
                "readDomains": [],
                "conflictDomains": [],
                "mutableResources": [],
            }
        )
        packet["sessions"].append(second)
        packet["parallelWritePolicy"]["candidateCapacity"] = 2
        seal(packet)
        result = self.assert_decision(packet, "require_rebase_or_replan")
        graph = result.to_dict()["graphAnalysis"]
        self.assertEqual(3, graph["nodeCount"])
        self.assertEqual(2, graph["edgeCount"])
        self.assertEqual(
            ["incoming:request-1", "writer-1", "writer-2"],
            graph["conflictComponents"][0]["nodeIds"],
        )
        for wave in graph["candidateWaves"]:
            self.assertLessEqual(len(wave["nodeIds"]), 2)
            members = set(wave["nodeIds"])
            for edge in graph["edges"]:
                self.assertFalse(
                    {edge["leftNodeId"], edge["rightNodeId"]} <= members
                )

    def test_graph_analysis_is_session_order_independent(self) -> None:
        packet = make_packet(with_writer=True)
        packet["proposedWork"]["writePaths"] = ["artifacts/example/file.md"]
        seal(packet)
        expected = self.assert_decision(
            packet, "require_replan_and_redistribution"
        ).to_dict()["graphAnalysis"]
        packet["sessions"].reverse()
        seal(packet)
        actual = self.assert_decision(
            packet, "require_replan_and_redistribution"
        ).to_dict()["graphAnalysis"]
        semantic_fields = (
            "nodeSetDigest",
            "edgeSetDigest",
            "nodeCount",
            "edgeCount",
            "edges",
            "conflictComponents",
            "candidateWaves",
        )
        self.assertEqual(
            {field: expected[field] for field in semantic_fields},
            {field: actual[field] for field in semantic_fields},
        )

    def test_direct_shared_checkout_parallel_writer_is_denied(self) -> None:
        packet = make_packet(
            with_writer=True,
            parallel_mode="shared_candidate_writers",
            enforcement_level="enforced",
            candidate_mode="direct_shared_checkout",
        )
        self.assert_decision(packet, "require_candidate_isolation")

    def test_propagation_loop_is_rejected_before_dispatch(self) -> None:
        packet = make_packet()
        packet["controlPlane"]["propagationPath"].append("coordinator:root")
        seal(packet)
        self.assert_decision(packet, "block_propagation_loop")

    def test_stale_intent_sequence_is_rejected(self) -> None:
        packet = make_packet()
        packet["controlPlane"]["intentSequence"] = 1
        seal(packet)
        self.assert_decision(packet, "reject_stale_intent")

    def test_current_intent_withdrawal_is_recorded_without_source_effect(self) -> None:
        packet = make_packet(proposed_access="read_only")
        packet["controlPlane"]["withdrawal"] = True
        seal(packet)
        self.assert_decision(packet, "record_intent_withdrawal")

    def test_report_only_boundary_cannot_authorize_candidate_writer(self) -> None:
        packet = make_packet(
            with_writer=True,
            parallel_mode="shared_candidate_writers",
            enforcement_level="report_only",
        )
        self.assert_decision(packet, "require_candidate_capability")

    def test_missing_global_command_fence_cannot_authorize_parallel_writer(self) -> None:
        packet = make_packet(
            with_writer=True,
            parallel_mode="shared_candidate_writers",
            enforcement_level="enforced",
        )
        packet["parallelWritePolicy"]["serializedCommandClasses"].remove("git_refs")
        seal(packet)
        self.assert_decision(packet, "require_candidate_capability")

    def test_independent_contributions_require_isolated_worktrees(self) -> None:
        packet = make_packet(
            with_writer=True,
            parallel_mode="shared_candidate_writers",
            enforcement_level="enforced",
        )
        packet["parallelWritePolicy"]["integrationMode"] = "isolated_contributions"
        seal(packet)
        self.assert_decision(packet, "require_candidate_isolation")

    def test_unattributed_running_dirty_path_freezes_promotion(self) -> None:
        packet = make_packet(
            with_writer=True,
            parallel_mode="shared_candidate_writers",
            enforcement_level="enforced",
            dirty_paths=["unowned/file.md"],
        )
        self.assert_decision(packet, "block_unattributed_mutation")

    def test_even_attributed_running_dirty_path_blocks_candidate_admission(self) -> None:
        packet = make_packet(
            with_writer=True,
            parallel_mode="shared_candidate_writers",
            enforcement_level="enforced",
            dirty_paths=["artifacts/example/file.md"],
        )
        self.assert_decision(packet, "block_unattributed_mutation")

    def test_stale_candidate_requires_refresh(self) -> None:
        packet = make_packet(
            with_writer=True,
            parallel_mode="shared_candidate_writers",
            enforcement_level="enforced",
        )
        packet["sessions"][1]["candidateReceipt"]["state"] = "stale"
        seal(packet)
        self.assert_decision(packet, "require_candidate_refresh")

    def test_third_writer_is_rejected_by_backpressure(self) -> None:
        packet = make_packet(
            with_writer=True,
            parallel_mode="shared_candidate_writers",
            enforcement_level="enforced",
        )
        second = copy.deepcopy(packet["sessions"][1])
        second.update(
            {
                "id": "writer-2",
                "ownerRef": "owner:writer-2",
                "writePaths": ["apps/other"],
                "conflictDomains": ["loop:other"],
                "mutableResources": [],
            }
        )
        second["candidateReceipt"].update(
            {
                "candidateRef": "candidate:writer-2",
                "footprintDigest": CHECKER.footprint_digest(second),
            }
        )
        packet["sessions"].append(second)
        seal(packet)
        self.assert_decision(packet, "require_backpressure")

    def test_existing_multiple_writers_require_redistribution_even_for_reader(self) -> None:
        packet = make_packet(proposed_access="read_only", with_writer=True)
        second = copy.deepcopy(packet["sessions"][1])
        second.update(
            {
                "id": "writer-2",
                "ownerRef": "owner:writer-2",
                "writePaths": ["apps/other"],
                "conflictDomains": ["loop:other"],
                "mutableResources": [],
            }
        )
        packet["sessions"].append(second)
        seal(packet)
        self.assert_decision(packet, "require_replan_and_redistribution")

    def test_untracked_writer_requires_owner_resolution(self) -> None:
        packet = make_packet(with_writer=True)
        writer = packet["sessions"][1]
        writer["tracking"] = "untracked"
        writer.pop("ownerRef")
        seal(packet)
        result = self.assert_decision(packet, "require_owner_resolution")
        self.assertEqual(("writer-1",), result.unresolved_owner_ids)

    def test_unknown_dedicated_loop_impact_requires_goal_classification(self) -> None:
        self.assert_decision(make_packet(impact="unknown"), "require_goal_decision")

    def test_material_goal_change_requires_fresh_human_decision(self) -> None:
        packet = make_packet(impact="scope_change")
        self.assert_decision(packet, "require_goal_decision")
        approve(packet)
        self.assert_decision(packet, "allow_serialized_execution")

    def test_fresh_defer_holds_current_plan(self) -> None:
        packet = approve(make_packet(impact="acceptance_change"), "defer_request")
        self.assert_decision(packet, "hold_current_plan")

    def test_stale_goal_decision_requires_revalidation(self) -> None:
        packet = approve(make_packet(impact="objective_replacement"))
        packet["humanDecision"]["reviewedTargetHead"] = "b" * 40
        self.assert_decision(packet, "require_revalidation")

    def test_target_drift_requires_revalidation(self) -> None:
        packet = make_packet()
        packet["baseline"]["observedTargetHead"] = "b" * 40
        seal(packet)
        self.assert_decision(packet, "require_revalidation")

    def test_corrupt_session_set_digest_requires_revalidation(self) -> None:
        packet = make_packet()
        packet["baseline"]["sessionSetDigest"] = "f" * 64
        packet["coordinationPacketDigest"] = CHECKER.coordination_packet_digest(packet)
        self.assert_decision(packet, "require_revalidation")

    def test_safety_blocker_has_highest_precedence(self) -> None:
        packet = make_packet(impact="unknown", with_writer=True)
        packet["safety"]["blockingReasonCodes"] = ["safety:secret-exposure"]
        seal(packet)
        self.assert_decision(packet, "block_safety")

    def test_successor_is_queued_without_second_writer(self) -> None:
        packet = make_packet(with_writer=True, impact="successor_only", plan_bound=False)
        self.assert_decision(packet, "append_successor_plan")

    def test_model_assisted_classification_requires_prompt_contract_ref(self) -> None:
        packet = make_packet()
        packet["proposedWork"]["classification"] = {
            "method": "model_assisted",
            "evidenceRefs": ["evidence:model-eval-1"],
        }
        seal(packet)
        with self.assertRaisesRegex(ValueError, "requires promptContractRef and promptContractDigest"):
            CHECKER.evaluate(packet)

    def test_packet_has_no_raw_prompt_or_transcript_field(self) -> None:
        packet = make_packet()
        packet["request"]["prompt"] = "raw prompt"
        with self.assertRaisesRegex(ValueError, "unsupported fields"):
            CHECKER.evaluate(packet)

    def test_session_set_digest_is_order_independent(self) -> None:
        sessions = make_packet(with_writer=True)["sessions"]
        reordered = list(reversed(copy.deepcopy(sessions)))
        reordered[0]["writePaths"].reverse()
        reordered[0]["readPaths"].reverse()
        self.assertEqual(CHECKER.session_set_digest(sessions), CHECKER.session_set_digest(reordered))

    def test_schema_declares_closed_packet_and_dedicated_loop_condition(self) -> None:
        schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
        self.assertFalse(schema["additionalProperties"])
        self.assertEqual({"type": "integer", "const": 1}, schema["properties"]["schemaVersion"])
        workflow_condition = schema["$defs"]["workflow"]["allOf"][0]
        self.assertEqual({"const": True}, workflow_condition["if"]["properties"]["dedicatedLoop"])

    def test_strict_schema_accepts_valid_packet_and_rejects_raw_prompt(self) -> None:
        valid = make_packet()
        invalid = copy.deepcopy(valid)
        invalid["request"]["prompt"] = "raw prompt"
        self.assertEqual([True, False], ajv_acceptance([valid, invalid]))

    def test_cli_exit_status_distinguishes_allow_and_required_action(self) -> None:
        cases = (
            (make_packet(), 0, "allow_serialized_execution"),
            (make_packet(with_writer=True), 1, "require_candidate_isolation"),
        )
        for packet, status, decision in cases:
            with self.subTest(decision=decision), tempfile.TemporaryDirectory() as directory:
                path = Path(directory) / "packet.json"
                path.write_text(json.dumps(packet), encoding="utf-8")
                completed = subprocess.run(
                    [sys.executable, str(SCRIPT), "--input", str(path)],
                    check=False,
                    capture_output=True,
                    text=True,
                )
                self.assertEqual(status, completed.returncode, completed.stderr)
                self.assertEqual(decision, json.loads(completed.stdout)["decision"])


if __name__ == "__main__":
    unittest.main()
