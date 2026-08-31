#!/usr/bin/env python3
"""Tests for deterministic work-coordination recovery drills."""

from __future__ import annotations

import ast
import json
import subprocess
import sys
import unittest
from pathlib import Path


SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

import work_coordination_recovery_drill as DRILL  # noqa: E402


SOURCE_FIXTURE = SCRIPT_DIR.parent / "fixtures" / "work-coordination-promotion" / "complete-source-bundle.json"
TOOL_FIXTURE = SCRIPT_DIR.parent / "fixtures" / "work-coordination-graph" / "valid-tool-observation.json"
CLI = SCRIPT_DIR / "work_coordination_recovery_drill_cli.py"


def source_bundle() -> dict[str, object]:
    return json.loads(SOURCE_FIXTURE.read_text(encoding="utf-8"))


def tool_envelope() -> dict[str, object]:
    return json.loads(TOOL_FIXTURE.read_text(encoding="utf-8"))


class WorkCoordinationRecoveryDrillTests(unittest.TestCase):
    def test_all_required_scenarios_contain_the_injected_condition(self) -> None:
        result = DRILL.run_drills(source_bundle(), tool_envelope())
        self.assertTrue(result["valid"])
        self.assertEqual("drill_passed", result["decision"])
        self.assertEqual(sorted(DRILL.SCENARIO_IDS), result["passedScenarioIds"])
        self.assertEqual([], result["failedScenarioIds"])
        self.assertEqual(7, len(result["receipts"]))

    def test_source_failure_and_overflow_emit_no_snapshot(self) -> None:
        result = DRILL.run_drills(source_bundle(), tool_envelope())
        receipts = {item["scenarioId"]: item for item in result["receipts"]}
        self.assertIn("snapshot_suppressed", receipts["source_collection_failure"]["containmentFacts"])
        self.assertIn("candidate_wave_suppressed", receipts["projection_overflow"]["containmentFacts"])

    def test_contradiction_stops_before_graph_analysis(self) -> None:
        result = DRILL.run_drills(source_bundle(), tool_envelope())
        receipt = next(item for item in result["receipts"] if item["scenarioId"] == "contradictory_observation")
        self.assertEqual("tool_evidence_unavailable", receipt["observedDecision"])
        self.assertIn("graph_analysis_suppressed", receipt["containmentFacts"])

    def test_convergence_scenarios_block_completion(self) -> None:
        result = DRILL.run_drills(source_bundle(), tool_envelope())
        receipts = {item["scenarioId"]: item for item in result["receipts"]}
        for scenario_id in ("stale_assignment", "external_outcome_unknown", "state_divergence"):
            self.assertEqual("completion_blocked", receipts[scenario_id]["observedDecision"])
            self.assertIn("completion_suppressed", receipts[scenario_id]["containmentFacts"])

    def test_report_denies_production_recovery_claim_and_effect_authority(self) -> None:
        result = DRILL.run_drills(source_bundle(), tool_envelope())
        self.assertFalse(result["productionIncidentRecoveryProven"])
        self.assertEqual("none", result["authorityEffect"])
        self.assertFalse(result["acceptedAsEvidence"])
        self.assertTrue(all(item["authorityEffect"] == "none" for item in result["receipts"]))

    def test_invalid_baseline_fails_closed(self) -> None:
        value = source_bundle()
        value["conflictCollection"]["status"] = "unknown"
        result = DRILL.run_drills(value, tool_envelope())
        self.assertEqual("invalid_drill_input", result["decision"])
        self.assertEqual(sorted(DRILL.SCENARIO_IDS), result["failedScenarioIds"])

    def test_input_permutation_preserves_report(self) -> None:
        baseline = DRILL.run_drills(source_bundle(), tool_envelope())
        source = source_bundle()
        source["nodeCollection"]["items"].reverse()
        source["candidateNodeIds"].reverse()
        tool = tool_envelope()
        tool["observations"].reverse()
        self.assertEqual(baseline, DRILL.run_drills(source, tool))

    def test_pure_drill_has_no_external_io_import(self) -> None:
        allowed = {
            "__future__",
            "copy",
            "typing",
            "work_coordination_graph",
            "work_coordination_snapshot_adapter",
            "work_coordination_tool_boundary",
        }
        tree = ast.parse((SCRIPT_DIR / "work_coordination_recovery_drill.py").read_text(encoding="utf-8"))
        imports = set()
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                imports.update(alias.name.split(".")[0] for alias in node.names)
            elif isinstance(node, ast.ImportFrom) and node.module:
                imports.add(node.module.split(".")[0])
        self.assertEqual(set(), imports - allowed)

    def test_cli_emits_deterministic_drill_receipt(self) -> None:
        completed = subprocess.run(
            [
                sys.executable,
                str(CLI),
                "--source-bundle",
                str(SOURCE_FIXTURE),
                "--tool-envelope",
                str(TOOL_FIXTURE),
            ],
            check=False,
            capture_output=True,
            text=True,
        )
        self.assertEqual(0, completed.returncode, completed.stderr or completed.stdout)
        self.assertEqual("drill_passed", json.loads(completed.stdout)["decision"])


if __name__ == "__main__":
    unittest.main()
