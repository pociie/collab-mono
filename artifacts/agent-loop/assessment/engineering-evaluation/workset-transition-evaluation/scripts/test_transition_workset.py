#!/usr/bin/env python3
"""Tests for the transition-perspective Workset evaluator."""

import importlib.util
import unittest
from pathlib import Path


PATH = Path(__file__).resolve().parent / "check_transition_workset.py"
SPEC = importlib.util.spec_from_file_location("transition_workset", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC and SPEC.loader
SPEC.loader.exec_module(MODULE)


class TransitionWorksetTests(unittest.TestCase):
    def test_native_scenario_population_is_valid(self):
        report = MODULE.evaluate()
        self.assertEqual(report["status"], "valid", report["findings"])
        self.assertEqual(report["findings"], [])

    def test_all_modes_and_topology_levels_are_covered(self):
        report = MODULE.evaluate()
        self.assertEqual(len(report["modeCoverage"]), 6)
        self.assertEqual(report["topologyLevels"], ["architecture_and_swarm", "architecture_only", "none"])

    def test_scenario_digest_detects_mutation(self):
        path = sorted(MODULE.SCENARIOS.glob("*/scenario.json"))[0]
        import json
        record = json.loads(path.read_text(encoding="utf-8"))
        record["domain"] = "mutated"
        findings = MODULE.check_scenario(record, "synthetic/scenario.json")
        self.assertTrue(any("scenarioDigest" in finding for finding in findings))

    def test_every_workset_reward_criterion_binds_to_native_reward(self):
        report = MODULE.evaluate()
        self.assertGreaterEqual(len(report["worksetRewardCriteria"]), 20)
        self.assertIn("reward.routing", report["nativeRewardCriteria"])
        self.assertIn("reward.context_adaptation", report["nativeRewardCriteria"])
        self.assertIn("reward.agent_architecture", report["nativeRewardCriteria"])
        self.assertIn("reward.agent_swarm", report["nativeRewardCriteria"])
        self.assertIn("gate.lifecycle.terminal_settlement", report["nativeRewardCriteria"])

    def test_inflight_context_amendment_is_exercised(self):
        report = MODULE.evaluate()
        self.assertGreaterEqual(report["contextCaseCount"], 1)
        self.assertIn("context_adaptation", report["worksetRewardCriteria"])


if __name__ == "__main__":
    unittest.main()
