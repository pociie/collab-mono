#!/usr/bin/env python3

from __future__ import annotations

import importlib.util
import json
import unittest
from copy import deepcopy
from pathlib import Path


PACKAGE = Path(__file__).resolve().parent.parent
SPEC = importlib.util.spec_from_file_location(
    "algorithm_mechanism_assessment",
    PACKAGE / "scripts" / "check_algorithm_mechanism_assessment.py",
)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC.loader
SPEC.loader.exec_module(MODULE)


def example():
    return json.loads((PACKAGE / "examples" / "algorithm-mechanism-assessments.example.json").read_text())


class AlgorithmMechanismAssessmentTest(unittest.TestCase):
    def test_example_applies_distinct_dispositions(self):
        report = MODULE.evaluate(example())
        self.assertTrue(report["valid"])
        results = {item["assessmentId"]: item for item in report["results"]}
        self.assertEqual(results["assessment:reusable-artifact-discovery"]["selectionMechanism"], "deterministic_heuristic")
        self.assertEqual(results["assessment:reusable-artifact-discovery"]["disposition"], "eligible_report_only")
        self.assertEqual(results["assessment:workflow-pattern-execution"]["controlMechanism"], "deterministic_state_machine")
        self.assertEqual(results["assessment:runtime-memory-lifecycle"]["disposition"], "contract_first")
        self.assertEqual(results["assessment:external-tool-effect"]["disposition"], "human_owned_evidence")

    def test_mandatory_gate_cannot_be_compensated(self):
        value = example()
        item = value["assessments"][0]
        item["gates"]["privacyBoundaryDefined"] = False
        for key in item["dimensions"]:
            item["dimensions"][key] = "critical"
        report = MODULE.evaluate(value)
        result = report["results"][0]
        self.assertEqual(result["disposition"], "contract_first")
        self.assertIn("privacy_boundary_missing", result["blockerCodes"])

    def test_heuristic_requires_shadow_plan(self):
        value = example()
        value["assessments"][0]["evaluationPlan"]["shadowRequired"] = False
        result = MODULE.evaluate(value)["results"][0]
        self.assertEqual(result["disposition"], "evaluation_first")
        self.assertIn("shadow_evaluation_required", result["limitations"])

    def test_semantic_uncertainty_requires_abstention(self):
        value = example()
        item = value["assessments"][0]
        item["dimensions"]["semanticUncertainty"] = "critical"
        item["algorithmFacts"]["modelAssistedAllowed"] = True
        item["gates"]["safeAbstentionDefined"] = False
        result = MODULE.evaluate(value)["results"][0]
        self.assertEqual(result["selectionMechanism"], "model_assisted")
        self.assertEqual(result["disposition"], "contract_first")
        self.assertIn("safe_abstention_missing", result["blockerCodes"])

    def test_closed_shape_fails_closed(self):
        value = deepcopy(example())
        value["unexpected"] = True
        report = MODULE.evaluate(value)
        self.assertFalse(report["valid"])
        self.assertEqual(report["findingCodes"], ["invalid_assessment_set"])

    def test_digest_and_result_are_order_stable(self):
        value = example()
        reordered = dict(reversed(list(value.items())))
        self.assertEqual(MODULE.evaluate(value)["reportDigest"], MODULE.evaluate(reordered)["reportDigest"])


if __name__ == "__main__":
    unittest.main()
