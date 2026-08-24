#!/usr/bin/env python3
"""Regression tests for component interoperability and rubric-RSI validation."""

from __future__ import annotations

import copy
import importlib.util
import json
import unittest
from pathlib import Path


PACKAGE = Path(__file__).resolve().parents[1]
CHECKER_PATH = PACKAGE / "scripts/check_component_interoperability_rubric.py"
BUILDER_PATH = PACKAGE / "scripts/build_current_examples.py"
ASSESSMENT_PATH = PACKAGE / "examples/current-loop-architecture-assessment.example.json"
REVIEW_PATH = PACKAGE / "examples/current-rubric-rsi-review.example.json"
CATALOG_PATH = PACKAGE / "vocabularies/component-interoperability-rubric-catalog.json"


def load_module(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"unable to load {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


CHECKER = load_module("component_interoperability_checker_tests", CHECKER_PATH)
BUILDER = load_module("component_interoperability_builder_tests", BUILDER_PATH)


def load_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def seal(value):
    value["integrity"]["digest"] = CHECKER.digest_value(value)
    return value


def finding_codes(report):
    return {item["code"] for item in report["findings"]}


class ComponentInteroperabilityRubricTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalog = load_json(CATALOG_PATH)
        cls.assessment = load_json(ASSESSMENT_PATH)
        cls.review = load_json(REVIEW_PATH)

    def test_builder_is_deterministic(self):
        self.assertEqual(BUILDER.build_assessment(self.catalog), self.assessment)
        self.assertEqual(BUILDER.build_rsi_review(self.catalog), self.review)

    def test_current_assessment_is_valid_but_requires_context(self):
        report = CHECKER.validate(copy.deepcopy(self.assessment), self.catalog)
        self.assertTrue(report["valid"], report)
        self.assertEqual(report["disposition"], "require_context")

    def test_current_assessment_covers_every_catalog_component_and_relation_profile(self):
        self.assertEqual(
            {item["profileId"] for item in self.assessment["componentAssessments"]},
            {item["profileId"] for item in self.catalog["componentProfiles"]},
        )
        self.assertEqual(
            {item["profileId"] for item in self.assessment["relationAssessments"]},
            {item["profileId"] for item in self.catalog["relationProfiles"]},
        )

    def test_six_mode_activations_reference_closed_profiles(self):
        component_profiles = {item["profileId"] for item in self.catalog["componentProfiles"]}
        relation_profiles = {item["profileId"] for item in self.catalog["relationProfiles"]}
        activations = self.catalog["modeActivations"]
        self.assertEqual(
            {item["mode"] for item in activations},
            {"communication", "investigation", "single_task", "loop", "orchestration", "session_control"},
        )
        for activation in activations:
            self.assertTrue(activation["componentProfileIds"])
            self.assertTrue(activation["relationProfileIds"])
            self.assertTrue(activation["stopConditions"])
            self.assertLessEqual(set(activation["componentProfileIds"]), component_profiles)
            self.assertLessEqual(set(activation["relationProfileIds"]), relation_profiles)

    def test_current_rsi_review_is_valid_but_requires_context(self):
        report = CHECKER.validate(copy.deepcopy(self.review), self.catalog)
        self.assertTrue(report["valid"], report)
        self.assertEqual(report["disposition"], "require_context")

    def test_schemas_are_closed_draft_2020_12_contracts(self):
        for path in (
            PACKAGE / "schemas/component-interoperability-assessment.schema.json",
            PACKAGE / "schemas/rubric-rsi-review.schema.json",
        ):
            schema = load_json(path)
            self.assertEqual(schema["$schema"], "https://json-schema.org/draft/2020-12/schema")
            self.assertFalse(schema["additionalProperties"])
            self.assertEqual(set(schema["required"]), set(schema["properties"]))

    def test_missing_component_criterion_is_rejected(self):
        value = copy.deepcopy(self.assessment)
        value["componentAssessments"][0]["criterionResults"].pop()
        report = CHECKER.validate(seal(value), self.catalog)
        self.assertIn("criterion_coverage", finding_codes(report))

    def test_favorable_component_anchor_without_evidence_is_rejected(self):
        value = copy.deepcopy(self.assessment)
        result = value["componentAssessments"][0]["criterionResults"][0]
        result["evidenceRefs"] = []
        report = CHECKER.validate(seal(value), self.catalog)
        self.assertIn("missing_evidence", finding_codes(report))

    def test_contextual_component_anchor_without_limitation_is_rejected(self):
        value = copy.deepcopy(self.assessment)
        result = value["componentAssessments"][1]["criterionResults"][2]
        self.assertEqual(result["anchor"], "partially_supported")
        result["limitations"] = []
        report = CHECKER.validate(seal(value), self.catalog)
        self.assertIn("missing_limitation", finding_codes(report))

    def test_component_disposition_cannot_be_spoofed(self):
        value = copy.deepcopy(self.assessment)
        value["componentAssessments"][1]["disposition"] = "eligible_report_only"
        report = CHECKER.validate(seal(value), self.catalog)
        self.assertIn("component_disposition", finding_codes(report))

    def test_relation_endpoint_class_mismatch_is_rejected(self):
        value = copy.deepcopy(self.assessment)
        edge = value["relationAssessments"][0]
        edge["producerComponentId"] = "component:tool-adapter"
        report = CHECKER.validate(seal(value), self.catalog)
        self.assertIn("producer_class", finding_codes(report))

    def test_relation_scenario_class_cannot_be_omitted(self):
        value = copy.deepcopy(self.assessment)
        value["relationAssessments"][0]["scenarioRefs"].pop()
        value["composition"]["requiredScenariosCovered"] = False
        report = CHECKER.validate(seal(value), self.catalog)
        self.assertIn("scenario_coverage", finding_codes(report))

    def test_exact_relation_failure_is_noncompensatory(self):
        value = copy.deepcopy(self.assessment)
        edge = value["relationAssessments"][5]
        invariant = edge["exactInvariantResults"][0]
        invariant["state"] = "fail"
        invariant["evidenceRefs"] = []
        invariant["limitations"] = ["limitation:test:forced-exact-failure"]
        edge["disposition"] = "eligible_report_only"
        report = CHECKER.validate(seal(value), self.catalog)
        self.assertIn("relation_disposition", finding_codes(report))

    def test_perspective_status_is_derived_from_references(self):
        value = copy.deepcopy(self.assessment)
        value["perspectiveAssessments"][0]["status"] = "supported"
        value["perspectiveAssessments"][0]["evidenceRefs"] = ["evidence:test:spoof"]
        value["perspectiveAssessments"][0]["limitations"] = []
        report = CHECKER.validate(seal(value), self.catalog)
        self.assertIn("perspective_status", finding_codes(report))

    def test_scalar_average_cannot_hide_protected_failure(self):
        value = copy.deepcopy(self.assessment)
        value["composition"]["average"] = 0.99
        report = CHECKER.validate(seal(value), self.catalog)
        codes = finding_codes(report)
        self.assertIn("closed_shape", codes)
        self.assertIn("scalar_decision", codes)

    def test_integrity_tampering_is_rejected(self):
        value = copy.deepcopy(self.assessment)
        value["limitations"].append("limitation:test:unsealed-change")
        report = CHECKER.validate(value, self.catalog)
        self.assertIn("integrity_digest", finding_codes(report))

    def test_rsi_roles_must_be_distinct(self):
        value = copy.deepcopy(self.review)
        value["candidate"]["independentValidatorRef"] = value["candidate"]["candidateAuthorRef"]
        report = CHECKER.validate(seal(value), self.catalog)
        self.assertIn("role_separation", finding_codes(report))

    def test_rsi_change_requires_rollback(self):
        value = copy.deepcopy(self.review)
        value["candidate"]["rollbackRef"] = None
        report = CHECKER.validate(seal(value), self.catalog)
        self.assertIn("rollback", finding_codes(report))

    def test_rsi_cannot_self_promote_without_outcome_and_holdouts(self):
        value = copy.deepcopy(self.review)
        value["disposition"]["decision"] = "eligible_report_only"
        report = CHECKER.validate(seal(value), self.catalog)
        self.assertIn("review_disposition", finding_codes(report))

    def test_rsi_replay_status_is_derived(self):
        value = copy.deepcopy(self.review)
        value["replay"]["status"] = "complete"
        report = CHECKER.validate(seal(value), self.catalog)
        self.assertIn("replay_status", finding_codes(report))

    def test_rsi_meta_criterion_cannot_be_omitted(self):
        value = copy.deepcopy(self.review)
        value["metaAssessment"].pop()
        report = CHECKER.validate(seal(value), self.catalog)
        self.assertIn("meta_coverage", finding_codes(report))


if __name__ == "__main__":
    unittest.main(verbosity=2)
