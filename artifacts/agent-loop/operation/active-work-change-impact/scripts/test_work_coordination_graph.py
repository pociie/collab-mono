#!/usr/bin/env python3
"""Tests for the report-only work coordination graph POC."""

from __future__ import annotations

import copy
import importlib.util
import itertools
import json
import subprocess
import sys
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("work_coordination_graph.py")
CLI = Path(__file__).with_name("work_coordination_graph_cli.py")
if str(SCRIPT.parent) not in sys.path:
    sys.path.insert(0, str(SCRIPT.parent))
SPEC = importlib.util.spec_from_file_location("work_coordination_graph_tested", SCRIPT)
assert SPEC and SPEC.loader
GRAPH = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = GRAPH
SPEC.loader.exec_module(GRAPH)

HEAD = "a" * 40
DIGEST = "b" * 64
STATE = "c" * 64


def snapshot() -> dict[str, object]:
    return {
        "kind": GRAPH.KIND,
        "sourcePacketDigest": DIGEST,
        "expectedTargetHead": HEAD,
        "observedTargetHead": HEAD,
        "expectedContractDigest": DIGEST,
        "observedContractDigest": DIGEST,
        "eventCursor": 7,
        "nodes": [
            {"id": "work:base", "kind": "work", "state": "completed"},
            {"id": "work:incoming", "kind": "work", "state": "planned"},
            {"id": "work:peer", "kind": "work", "state": "planned"},
            {"id": "objective:current", "kind": "objective", "state": "active"},
            {"id": "coordinator:root", "kind": "coordinator", "state": "active"},
            {"id": "session:writer", "kind": "session", "state": "active"},
        ],
        "precedenceEdges": [
            {"id": "precedence:base-incoming", "sourceNodeId": "work:base", "targetNodeId": "work:incoming"},
            {"id": "precedence:incoming-objective", "sourceNodeId": "work:incoming", "targetNodeId": "objective:current"},
        ],
        "conflictGroups": [],
        "propagationEdges": [
            {"id": "propagation:root-writer", "kind": "advertise", "sourceNodeId": "coordinator:root", "targetNodeId": "session:writer"}
        ],
        "focusNodeIds": ["work:incoming"],
        "objectiveNodeIds": ["objective:current"],
        "candidateNodeIds": ["work:incoming", "work:peer"],
        "candidateCapacity": 2,
        "pairwiseProjectionLimit": 16,
        "convergence": {
            "currentWorkItemIds": [],
            "terminalWorkItemIds": [],
            "requiredAcknowledgementIds": ["ack:incoming"],
            "acknowledgedIds": ["ack:incoming"],
            "obsoleteAssignmentIds": [],
            "withdrawnAssignmentIds": [],
            "requiredEffectIds": [],
            "settledEffectIds": [],
            "intendedStateDigest": STATE,
            "observedStateDigest": STATE,
        },
    }


class WorkCoordinationGraphTests(unittest.TestCase):
    def test_tarjan_matches_mutual_reachability_oracle_for_all_four_node_graphs(self) -> None:
        nodes = ["a", "b", "c", "d"]
        possible = [(left, right) for left in nodes for right in nodes if left != right]
        for mask in range(1 << len(possible)):
            edges = [edge for index, edge in enumerate(possible) if mask & (1 << index)]
            adjacency = {node: set() for node in nodes}
            for left, right in edges:
                adjacency[left].add(right)

            def reachable(start: str) -> set[str]:
                seen: set[str] = set()
                stack = [start]
                while stack:
                    current = stack.pop()
                    if current in seen:
                        continue
                    seen.add(current)
                    stack.extend(adjacency[current] - seen)
                return seen

            closures = {node: reachable(node) for node in nodes}
            remaining = set(nodes)
            expected: list[list[str]] = []
            while remaining:
                start = min(remaining)
                component = sorted(
                    node for node in remaining if node in closures[start] and start in closures[node]
                )
                expected.append(component)
                remaining -= set(component)
            expected.sort(key=tuple)
            self.assertEqual(expected, GRAPH.strongly_connected_components(nodes, edges))

    def test_all_four_node_conflict_graphs_produce_bounded_independent_waves(self) -> None:
        nodes = ["a", "b", "c", "d"]
        possible = list(itertools.combinations(nodes, 2))
        for mask in range(1 << len(possible)):
            selected = [edge for index, edge in enumerate(possible) if mask & (1 << index)]
            edges = [
                {"leftNodeId": left, "rightNodeId": right, "kinds": ["write_path"], "causes": {}}
                for left, right in selected
            ]
            edge_sets = {frozenset(edge) for edge in selected}
            for capacity in range(1, 5):
                projection = GRAPH.analyze_conflict_projection(nodes, edges, capacity)
                scheduled = []
                for wave in projection["candidateWaves"]:
                    self.assertLessEqual(len(wave["nodeIds"]), capacity)
                    scheduled.extend(wave["nodeIds"])
                    for pair in itertools.combinations(wave["nodeIds"], 2):
                        self.assertNotIn(frozenset(pair), edge_sets)
                self.assertEqual(nodes, sorted(scheduled))

    def test_ready_impact_wave_and_convergence(self) -> None:
        result = GRAPH.analyze(snapshot())
        self.assertTrue(result["valid"])
        self.assertEqual(["work:incoming", "work:peer"], result["precedenceAnalysis"]["readyFrontier"])
        self.assertEqual(["objective:current"], result["precedenceAnalysis"]["affectedObjectiveNodeIds"])
        self.assertEqual(
            [["work:incoming", "work:peer"]],
            [item["nodeIds"] for item in result["conflictAnalysis"]["candidateWaves"]],
        )
        self.assertTrue(result["convergenceAnalysis"]["complete"])
        self.assertEqual("none", result["authorityEffect"])
        self.assertFalse(result["acceptedAsEvidence"])

    def test_transitive_conflict_component_and_conflict_free_waves(self) -> None:
        value = snapshot()
        value["nodes"].append({"id": "work:third", "kind": "work", "state": "planned"})
        value["candidateNodeIds"].append("work:third")
        value["conflictGroups"] = [
            {"id": "path:one", "kind": "write_path", "memberNodeIds": ["work:incoming", "work:peer"]},
            {"id": "path:two", "kind": "read_write_path", "memberNodeIds": ["work:peer", "work:third"]},
        ]
        result = GRAPH.analyze(value)
        self.assertTrue(result["valid"])
        self.assertEqual(
            ["work:incoming", "work:peer", "work:third"],
            result["conflictAnalysis"]["conflictComponents"][0]["nodeIds"],
        )
        edges = {
            frozenset((item["leftNodeId"], item["rightNodeId"]))
            for item in result["conflictAnalysis"]["edges"]
        }
        for wave in result["conflictAnalysis"]["candidateWaves"]:
            self.assertLessEqual(len(wave["nodeIds"]), 2)
            for pair in itertools.combinations(wave["nodeIds"], 2):
                self.assertNotIn(frozenset(pair), edges)

    def test_precedence_and_propagation_cycles_fail_closed(self) -> None:
        value = snapshot()
        value["precedenceEdges"].append(
            {"id": "precedence:objective-incoming", "sourceNodeId": "objective:current", "targetNodeId": "work:incoming"}
        )
        value["propagationEdges"].append(
            {"id": "propagation:writer-root", "kind": "replace", "sourceNodeId": "session:writer", "targetNodeId": "coordinator:root"}
        )
        result = GRAPH.analyze(value)
        self.assertFalse(result["valid"])
        self.assertEqual(["precedence_cycle", "propagation_loop"], result["findingCodes"])
        self.assertEqual([], result["precedenceAnalysis"]["readyFrontier"])
        self.assertEqual([], result["conflictAnalysis"]["candidateWaves"])

    def test_projection_overflow_and_target_drift_fail_closed(self) -> None:
        value = snapshot()
        value["observedTargetHead"] = "d" * 40
        value["conflictGroups"] = [
            {"id": "resource:broad", "kind": "mutable_resource", "memberNodeIds": ["work:incoming", "work:peer", "objective:current"]}
        ]
        value["pairwiseProjectionLimit"] = 2
        result = GRAPH.analyze(value)
        self.assertEqual(["pairwise_projection_overflow", "target_head_drift"], result["findingCodes"])
        self.assertEqual([], result["conflictAnalysis"]["edges"])
        self.assertEqual([], result["conflictAnalysis"]["candidateWaves"])
        self.assertTrue(result["lossy"])

    def test_structural_error_returns_closed_sanitized_report(self) -> None:
        value = snapshot()
        value["nodes"][0]["kind"] = "unknown"
        result = GRAPH.evaluate(value)
        self.assertFalse(result["valid"])
        self.assertEqual(["invalid_snapshot"], result["findingCodes"])
        self.assertTrue(result["lossy"])
        self.assertEqual("none", result["authorityEffect"])
        self.assertNotIn("unknown", json.dumps(result))
        markdown = GRAPH.render_markdown(result)
        self.assertIn("invalid_snapshot", markdown)
        self.assertIn("authority_effect: `none`", markdown)

    def test_convergence_does_not_infer_completion(self) -> None:
        value = snapshot()
        convergence = value["convergence"]
        convergence["currentWorkItemIds"] = ["work:incoming"]
        convergence["terminalWorkItemIds"] = []
        convergence["acknowledgedIds"] = []
        convergence["obsoleteAssignmentIds"] = ["assignment:old"]
        convergence["requiredEffectIds"] = ["effect:promotion"]
        convergence["observedStateDigest"] = "e" * 64
        result = GRAPH.analyze(value)
        blockers = result["convergenceAnalysis"]["blockers"]
        self.assertFalse(result["convergenceAnalysis"]["complete"])
        self.assertEqual(["work:incoming"], blockers["unfinishedWorkItemIds"])
        self.assertEqual(["ack:incoming"], blockers["missingAcknowledgementIds"])
        self.assertEqual(["assignment:old"], blockers["unwithdrawnObsoleteAssignmentIds"])
        self.assertEqual(["effect:promotion"], blockers["unsettledEffectIds"])
        self.assertTrue(blockers["stateDiverged"])

    def test_permutation_is_digest_and_semantic_invariant(self) -> None:
        value = snapshot()
        expected = GRAPH.analyze(value)
        permuted = copy.deepcopy(value)
        for field in ("nodes", "precedenceEdges", "propagationEdges", "candidateNodeIds"):
            permuted[field].reverse()
        actual = GRAPH.analyze(permuted)
        self.assertEqual(expected["sourceSnapshotDigest"], actual["sourceSnapshotDigest"])
        self.assertEqual(expected["graphDigest"], actual["graphDigest"])
        self.assertEqual(expected, actual)

    def test_cli_emits_invalid_report_without_authority(self) -> None:
        fixture = SCRIPT.parent.parent / "fixtures" / "work-coordination-graph" / "invalid-cycle.json"
        completed = subprocess.run(
            [sys.executable, str(CLI), "--input", str(fixture), "--format", "json"],
            check=False,
            capture_output=True,
            text=True,
        )
        self.assertEqual(2, completed.returncode)
        result = json.loads(completed.stdout)
        self.assertFalse(result["valid"])
        self.assertEqual("none", result["authorityEffect"])

    def test_shadow_replay_matches_all_sanitized_cases(self) -> None:
        replay = SCRIPT.with_name("work_coordination_shadow_replay.py")
        suite = SCRIPT.parent.parent / "fixtures" / "work-coordination-graph" / "shadow-suite.json"
        completed = subprocess.run(
            [sys.executable, str(replay), "--input", str(suite), "--format", "json"],
            check=False,
            capture_output=True,
            text=True,
        )
        self.assertEqual(0, completed.returncode, completed.stderr or completed.stdout)
        result = json.loads(completed.stdout)
        self.assertEqual(4, result["caseCount"])
        self.assertEqual(4, result["passedCount"])
        self.assertEqual(0, result["failedCount"])
        self.assertEqual("none", result["authorityEffect"])
        self.assertFalse(result["acceptedAsEvidence"])


if __name__ == "__main__":
    unittest.main()
