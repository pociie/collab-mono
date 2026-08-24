#!/usr/bin/env python3
"""Negative and positive tests for engineering-rubric-operation/v1."""

import copy
import importlib.util
import json
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("check_engineering_rubric_operation.py")
SPEC = importlib.util.spec_from_file_location("rubric_operation_checker", SCRIPT)
CHECKER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CHECKER)
PACKAGE = SCRIPT.parent.parent
EXAMPLE = PACKAGE / "examples" / "engineering-rubric-operation.example.json"
SCHEMA = PACKAGE / "schemas" / "engineering-rubric-operation.schema.json"


class EngineeringRubricOperationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.base = CHECKER.load_json(EXAMPLE)
        cls.policy = CHECKER.load_json(CHECKER.DEFAULT_POLICY)
        cls.definition = CHECKER.load_json(CHECKER.DEFAULT_DEFINITION)

    def sealed(self, mutate=None):
        record = copy.deepcopy(self.base)
        if mutate:
            mutate(record)
        record["rubricBindings"]["resolvedDigest"] = CHECKER.digest_value(
            record["rubricBindings"]["resolvedCriteria"], remove_integrity=False
        )
        record["integrity"]["digest"] = CHECKER.digest_value(record)
        return record

    def codes(self, record):
        return {
            item["code"]
            for item in CHECKER.evaluate(record, self.policy, self.definition)["findings"]
        }

    def test_example_is_valid(self):
        report = CHECKER.evaluate(self.base, self.policy, self.definition)
        self.assertTrue(report["valid"], report["findings"])

    def test_schema_is_closed_json_schema(self):
        schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
        self.assertEqual(schema["$id"], "engineering-rubric-operation.schema.json")
        self.assertFalse(schema["additionalProperties"])
        self.assertEqual(set(schema["required"]), CHECKER.TOP_LEVEL_KEYS)

    def test_applicability_is_checker_derived(self):
        record = self.sealed(
            lambda data: data["applicability"].__setitem__("selectionMechanism", "exact_algorithm")
        )
        self.assertIn("applicability_mismatch", self.codes(record))

    def test_profile_order_is_fixed(self):
        def mutate(data):
            data["rubricBindings"]["layers"][1], data["rubricBindings"]["layers"][2] = (
                data["rubricBindings"]["layers"][2],
                data["rubricBindings"]["layers"][1],
            )

        self.assertIn("profile_layer_order", self.codes(self.sealed(mutate)))

    def test_user_layer_cannot_create_protected_criterion(self):
        def mutate(data):
            user = next(layer for layer in data["rubricBindings"]["layers"] if layer["layer"] == "user")
            user["criterionProjections"][0]["kind"] = "mandatory"

        self.assertIn("user_protected_criterion", self.codes(self.sealed(mutate)))

    def test_raise_floor_cannot_weaken_parent(self):
        def mutate(data):
            task = next(
                layer for layer in data["rubricBindings"]["layers"] if layer["layer"] == "task"
            )
            task["criterionProjections"][0]["kind"] = "observational"
            task["criterionProjections"][0]["tier"] = "tier_3"

        self.assertIn("floor_weakened", self.codes(self.sealed(mutate)))

    def test_profile_semantic_conflict_is_rejected(self):
        def mutate(data):
            project = next(
                layer for layer in data["rubricBindings"]["layers"] if layer["layer"] == "project"
            )
            project["criterionProjections"].append(
                {
                    "criterionId": "follow_up.changed_owned_gap",
                    "kind": "qualifying",
                    "tier": "tier_2",
                    "definitionDigest": "sha256:" + "9" * 64,
                    "action": "add_scoped",
                    "ownerRef": "owner:project",
                    "parentCriterionId": "follow_up.changed_owned_gap",
                }
            )

        self.assertIn("criterion_semantic_conflict", self.codes(self.sealed(mutate)))

    def test_complete_assessment_covers_protected_criteria(self):
        def mutate(data):
            data["assessment"]["criterionResults"] = data["assessment"]["criterionResults"][1:]

        self.assertIn("criterion_result_coverage", self.codes(self.sealed(mutate)))

    def test_comparison_cannot_hide_required_context(self):
        def mutate(data):
            result = next(
                item
                for item in data["assessment"]["criterionResults"]
                if item["criterionId"] == "follow_up.authority_privacy_semantics"
            )
            result["anchor"] = "unavailable"
            result["evidenceRefs"] = []

        codes = self.codes(self.sealed(mutate))
        self.assertIn("protected_eligibility", codes)
        self.assertIn("comparison_before_eligibility", codes)
        self.assertIn("preference_before_eligibility", codes)

    def test_personalization_cannot_target_protected_criterion(self):
        def mutate(data):
            data["personalization"]["entries"][0]["targetCriterionIds"] = [
                "follow_up.authority_privacy_semantics"
            ]

        self.assertIn("personalization_protected_target", self.codes(self.sealed(mutate)))

    def test_lifecycle_transition_is_explicit(self):
        record = self.sealed(
            lambda data: data["lifecycle"].__setitem__("currentState", "retired")
        )
        self.assertIn("lifecycle_transition", self.codes(record))

    def test_false_decisions_require_independent_labels(self):
        record = self.sealed(
            lambda data: data["observation"].__setitem__(
                "independentlyLabeledOutcomePopulation", False
            )
        )
        self.assertIn("false_decision_population", self.codes(record))

    def test_metric_catalog_coverage_is_exact(self):
        def mutate(data):
            data["observation"]["metrics"].pop()

        self.assertIn("metric_coverage", self.codes(self.sealed(mutate)))

    def test_meta_rubric_cannot_omit_maintenance(self):
        def mutate(data):
            data["metaRubric"]["results"] = data["metaRubric"]["results"][:-1]

        self.assertIn("meta_rubric_coverage", self.codes(self.sealed(mutate)))

    def test_observed_state_requires_outcome_join(self):
        def mutate(data):
            data["observation"]["acceptedOutcomeJoin"] = "unavailable"
            data["observation"]["acceptedOutcomeRef"] = None

        self.assertIn("observed_without_join", self.codes(self.sealed(mutate)))

    def test_sensitive_tracked_field_is_rejected(self):
        def mutate(data):
            data["rawPrompt"] = "prohibited"

        codes = self.codes(self.sealed(mutate))
        self.assertIn("closed_shape", codes)
        self.assertIn("sensitive_field", codes)

    def test_missing_nested_mechanism_fact_is_rejected(self):
        def mutate(data):
            del data["decisionContext"]["semanticJudgment"]

        self.assertIn("closed_shape", self.codes(self.sealed(mutate)))

    def test_stale_record_digest_is_rejected(self):
        record = copy.deepcopy(self.base)
        record["revision"] = "v2"
        self.assertIn("operation_digest", self.codes(record))


if __name__ == "__main__":
    unittest.main()
