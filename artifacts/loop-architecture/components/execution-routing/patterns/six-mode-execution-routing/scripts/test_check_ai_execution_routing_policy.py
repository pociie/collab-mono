#!/usr/bin/env python3
"""Mutation tests for AI execution routing policy vocabulary checks."""

from __future__ import annotations

import copy
import importlib.util
import json
import unittest
from pathlib import Path


HERE = Path(__file__).resolve().parent
SPEC = importlib.util.spec_from_file_location(
    "check_ai_execution_routing_policy",
    HERE / "check_ai_execution_routing_policy.py",
)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC and SPEC.loader
SPEC.loader.exec_module(MODULE)


def policy():
    return json.loads(MODULE.DEFAULT_POLICY.read_text(encoding="utf-8"))


class RoutingPolicyVocabularyTests(unittest.TestCase):
    def test_current_policy_uses_only_declared_values(self):
        self.assertEqual(MODULE.findings(policy()), [])

    def test_undeclared_output_value_is_rejected(self):
        value = copy.deepcopy(policy())
        orchestration = next(
            item for item in value["modeRoutingProfiles"] if item["id"] == "orchestration"
        )
        orchestration["requiredDimensionPredicates"][1] = (
            "output_shape=composable_result"
        )
        self.assertTrue(
            any("composable_result" in item for item in MODULE.findings(value))
        )

    def test_undeclared_dimension_is_rejected(self):
        value = copy.deepcopy(policy())
        value["modeRoutingProfiles"][0]["requiredDimensionPredicates"].append(
            "worker_count=many"
        )
        self.assertTrue(
            any("undeclared routing dimension worker_count" in item for item in MODULE.findings(value))
        )


if __name__ == "__main__":
    unittest.main()

