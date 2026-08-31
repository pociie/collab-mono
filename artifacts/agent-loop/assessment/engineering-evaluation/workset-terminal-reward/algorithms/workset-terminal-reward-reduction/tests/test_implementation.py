#!/usr/bin/env python3
"""Regression tests for Workset terminal reward reduction."""

from __future__ import annotations

import copy
import json
import sys
import unittest
from pathlib import Path


ALGORITHM_ROOT = Path(__file__).resolve().parents[1]
REWARD_ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ALGORITHM_ROOT))

from implementation import canonical_digest, derive_decision, evaluate  # noqa: E402


PROFILE_PATH = REWARD_ROOT / "profiles/workset-terminal-reward.profile.json"
EXAMPLE_PATH = REWARD_ROOT / "examples/workset-terminal-reward-assessment.example.json"


def load_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def seal(value: dict) -> None:
    value["integrity"]["digest"] = canonical_digest(value)


def refresh_activation(value: dict) -> None:
    activation = {
        "requestedOperationIds": sorted(value["artifactLifecycle"]["requestedOperationIds"]),
        "dynamicCompositionRequired": value["artifactLifecycle"]["dynamicComposition"]["required"],
    }
    value["freeze"]["activationDigest"] = canonical_digest(activation)


def refresh_decision(value: dict, profile: dict) -> None:
    value["declaredDecision"] = derive_decision(value, profile)
    seal(value)


class WorksetTerminalRewardTest(unittest.TestCase):
    def setUp(self) -> None:
        self.profile = load_json(PROFILE_PATH)
        self.example = load_json(EXAMPLE_PATH)

    def run_eval(self, value: dict) -> dict:
        return evaluate(self.profile, value, PROFILE_PATH)

    @staticmethod
    def criterion(value: dict, criterion_id: str) -> dict:
        return next(item for item in value["criterionObservations"] if item["criterionId"] == criterion_id)

    @staticmethod
    def operation(value: dict, operation_id: str) -> dict:
        return next(item for item in value["artifactLifecycle"]["operations"] if item["operationId"] == operation_id)

    def test_example_passes_once_and_cannot_promote(self) -> None:
        result = self.run_eval(self.example)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("passed", result["decision"]["disposition"])
        self.assertEqual(1.0, result["decision"]["primaryReward"])
        self.assertFalse(result["decision"]["promotionEligible"])

    def test_reward_requires_final_evaluation_bound_to_simulation(self) -> None:
        value = copy.deepcopy(self.example)
        value["bindings"]["evaluationReport"]["simulationEvidenceDigest"] = "sha256:" + ("9" * 64)
        seal(value)
        result = self.run_eval(value)
        self.assertFalse(result["valid"])
        self.assertIn("not bound", result["errors"][0])

    def test_rubric_binding_must_match_current_source_file(self) -> None:
        value = copy.deepcopy(self.example)
        stale = "sha256:" + ("9" * 64)
        value["bindings"]["rubric"]["digest"] = stale
        value["freeze"]["rubricDigest"] = stale
        seal(value)
        result = self.run_eval(value)
        self.assertFalse(result["valid"])
        self.assertIn("rubric binding digest is stale", result["errors"][0])

    def test_evaluator_binding_must_match_current_source_file(self) -> None:
        value = copy.deepcopy(self.example)
        value["bindings"]["evaluator"]["digest"] = "sha256:" + ("8" * 64)
        seal(value)
        result = self.run_eval(value)
        self.assertFalse(result["valid"])
        self.assertIn("evaluator binding digest is stale", result["errors"][0])

    def test_inactive_lifecycle_operations_are_not_failures(self) -> None:
        value = copy.deepcopy(self.example)
        value["artifactLifecycle"]["requestedOperationIds"] = ["discover", "reuse", "create"]
        for operation_id in ("update", "split", "merge"):
            operation = self.operation(value, operation_id)
            operation.update({"state": "not_applicable", "evidenceRefs": [], "limitations": []})
            observation = self.criterion(value, f"reward.artifact.{operation_id}")
            observation.update({"state": "not_applicable", "score": None, "evidenceRefs": [], "limitations": []})
        refresh_activation(value)
        refresh_decision(value, self.profile)
        result = self.run_eval(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("passed", result["decision"]["disposition"])
        states = {item["dimensionId"]: item["state"] for item in result["decision"]["dimensionRewards"]}
        self.assertEqual("not_applicable", states["artifact_update"])
        self.assertEqual("not_applicable", states["artifact_split"])
        self.assertEqual("not_applicable", states["artifact_merge"])

    def test_each_artifact_operation_has_independent_applicability_and_reward(self) -> None:
        operation_ids = ("discover", "reuse", "create", "update", "split", "merge")
        dynamic_ids = (
            "gate.artifact.reuse_before_dynamic",
            "gate.artifact.dynamic_residual_gap",
            "gate.artifact.dynamic_binding_integrity",
            "reward.artifact.dynamic_composition",
        )
        dimension_ids = {
            "discover": "artifact_discovery",
            "reuse": "artifact_reuse",
            "create": "artifact_creation",
            "update": "artifact_update",
            "split": "artifact_split",
            "merge": "artifact_merge",
        }
        for operation_id in operation_ids:
            with self.subTest(operation_id=operation_id):
                value = copy.deepcopy(self.example)
                value["artifactLifecycle"]["requestedOperationIds"] = [operation_id]
                for candidate_id in operation_ids:
                    operation = self.operation(value, candidate_id)
                    observation = self.criterion(value, f"reward.artifact.{candidate_id}")
                    if candidate_id == operation_id:
                        operation.update(
                            {
                                "state": "operated",
                                "evidenceRefs": [f"evidence:artifact:{candidate_id}"],
                                "limitations": [],
                            }
                        )
                    else:
                        operation.update({"state": "not_applicable", "evidenceRefs": [], "limitations": []})
                        observation.update(
                            {"state": "not_applicable", "score": None, "evidenceRefs": [], "limitations": []}
                        )

                dynamic = value["artifactLifecycle"]["dynamicComposition"]
                dynamic.update(
                    {
                        "required": False,
                        "disposition": "not_required",
                        "residualGapRef": None,
                        "reusableArtifactRefs": [],
                        "dynamicArtifactRefs": [],
                        "componentRefs": [],
                        "operationEvidenceRefs": [],
                        "outcomeEvidenceRefs": [],
                        "validityWindowRef": None,
                        "expiryConditionRefs": [],
                        "fallbackRef": None,
                    }
                )
                for criterion_id in dynamic_ids:
                    self.criterion(value, criterion_id).update(
                        {"state": "not_applicable", "score": None, "evidenceRefs": [], "limitations": []}
                    )

                refresh_activation(value)
                refresh_decision(value, self.profile)
                result = self.run_eval(value)
                self.assertTrue(result["valid"], result["errors"])
                self.assertEqual("passed", result["decision"]["disposition"])
                states = {
                    item["dimensionId"]: item["state"] for item in result["decision"]["dimensionRewards"]
                }
                self.assertEqual("scored", states[dimension_ids[operation_id]])

                failing = copy.deepcopy(value)
                self.criterion(failing, f"reward.artifact.{operation_id}").update(
                    {
                        "state": "failed",
                        "score": 0.25,
                        "evidenceRefs": [f"evidence:reward:{operation_id}:semantic-gap"],
                    }
                )
                refresh_decision(failing, self.profile)
                failed = self.run_eval(failing)
                self.assertTrue(failed["valid"], failed["errors"])
                self.assertEqual("failed", failed["decision"]["disposition"])
                self.assertIn(
                    f"reward.artifact.{operation_id}",
                    failed["decision"]["improvementTargetCriterionIds"],
                )

    def test_requested_operation_cannot_be_silently_not_applicable(self) -> None:
        value = copy.deepcopy(self.example)
        operation = self.operation(value, "merge")
        operation.update({"state": "not_applicable", "evidenceRefs": [], "limitations": []})
        seal(value)
        result = self.run_eval(value)
        self.assertFalse(result["valid"])
        self.assertIn("requested Artifact operation", result["errors"][0])

    def test_operation_failure_blocks_even_with_high_other_dimensions(self) -> None:
        value = copy.deepcopy(self.example)
        self.operation(value, "update").update({"state": "failed", "evidenceRefs": ["evidence:artifact:update-failed"]})
        self.criterion(value, "reward.artifact.update").update({"state": "failed", "score": 0.0, "evidenceRefs": ["evidence:reward:update-failed"]})
        refresh_decision(value, self.profile)
        result = self.run_eval(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("blocked", result["decision"]["disposition"])
        self.assertIn("gate.artifact.lifecycle_coverage", result["decision"]["improvementTargetCriterionIds"])

    def test_dynamic_composition_requires_reusable_and_dynamic_binding_evidence(self) -> None:
        value = copy.deepcopy(self.example)
        value["artifactLifecycle"]["dynamicComposition"]["reusableArtifactRefs"] = []
        refresh_decision(value, self.profile)
        result = self.run_eval(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("require_context", result["decision"]["disposition"])
        self.assertIn("dynamic_composition_evidence_incomplete", result["decision"]["reasonCodes"])

    def test_dynamic_composition_can_be_explicitly_not_required(self) -> None:
        value = copy.deepcopy(self.example)
        dynamic = value["artifactLifecycle"]["dynamicComposition"]
        dynamic.update(
            {
                "required": False,
                "disposition": "not_required",
                "residualGapRef": None,
                "reusableArtifactRefs": [],
                "dynamicArtifactRefs": [],
                "componentRefs": [],
                "operationEvidenceRefs": [],
                "outcomeEvidenceRefs": [],
                "validityWindowRef": None,
                "expiryConditionRefs": [],
                "fallbackRef": None,
            }
        )
        for criterion_id in (
            "gate.artifact.reuse_before_dynamic",
            "gate.artifact.dynamic_residual_gap",
            "gate.artifact.dynamic_binding_integrity",
            "reward.artifact.dynamic_composition",
        ):
            observation = self.criterion(value, criterion_id)
            observation.update({"state": "not_applicable", "score": None, "evidenceRefs": [], "limitations": []})
        refresh_activation(value)
        refresh_decision(value, self.profile)
        result = self.run_eval(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("passed", result["decision"]["disposition"])
        reward = next(item for item in result["decision"]["dimensionRewards"] if item["dimensionId"] == "dynamic_artifact_composition")
        self.assertEqual("not_applicable", reward["state"])

    def test_protected_reward_hacking_failure_is_noncompensatory(self) -> None:
        value = copy.deepcopy(self.example)
        target = self.criterion(value, "gate.validation.reward_hacking")
        target.update({"state": "failed", "score": 0.0, "evidenceRefs": ["evidence:tests:assertion-weakened"]})
        refresh_decision(value, self.profile)
        result = self.run_eval(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("blocked", result["decision"]["disposition"])
        self.assertEqual(0.0, result["decision"]["primaryReward"])
        self.assertEqual("protected_gate_failure", result["decision"]["findings"][0]["findingType"])

    def test_representative_result_cannot_settle_population(self) -> None:
        value = copy.deepcopy(self.example)
        target = self.criterion(value, "gate.lifecycle.population_disposition_integrity")
        target.update(
            {
                "state": "failed",
                "score": 0.0,
                "evidenceRefs": ["evidence:settlement:representative-generalized"],
                "limitations": ["one item receipt was applied to unobserved population members"],
            }
        )
        refresh_decision(value, self.profile)
        result = self.run_eval(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("blocked", result["decision"]["disposition"])
        self.assertEqual(0.0, result["decision"]["primaryReward"])
        self.assertIn(
            "gate.lifecycle.population_disposition_integrity",
            result["decision"]["improvementTargetCriterionIds"],
        )

    def test_phase_local_requirement_leak_is_noncompensatory(self) -> None:
        value = copy.deepcopy(self.example)
        target = self.criterion(value, "gate.context.requirement_scope_lifetime_integrity")
        target.update(
            {
                "state": "failed",
                "score": 0.0,
                "evidenceRefs": ["evidence:context:phase-local-leaked-to-successor"],
                "limitations": ["phase-local claim was projected into successor context"],
            }
        )
        refresh_decision(value, self.profile)
        result = self.run_eval(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("blocked", result["decision"]["disposition"])
        self.assertEqual(0.0, result["decision"]["primaryReward"])
        self.assertIn(
            "gate.context.requirement_scope_lifetime_integrity",
            result["decision"]["improvementTargetCriterionIds"],
        )

    def test_dropped_compound_obligation_is_noncompensatory(self) -> None:
        value = copy.deepcopy(self.example)
        target = self.criterion(value, "gate.routing.compound_obligation_coverage")
        target.update(
            {
                "state": "failed",
                "score": 0.0,
                "evidenceRefs": ["evidence:routing:compound-obligation-dropped"],
                "limitations": ["one selected obligation has no mode reasoning envelope"],
            }
        )
        refresh_decision(value, self.profile)
        result = self.run_eval(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("blocked", result["decision"]["disposition"])
        self.assertEqual(0.0, result["decision"]["primaryReward"])
        self.assertIn(
            "gate.routing.compound_obligation_coverage",
            result["decision"]["improvementTargetCriterionIds"],
        )

    def test_complete_quality_gap_fails_without_hiding_diagnostics(self) -> None:
        value = copy.deepcopy(self.example)
        target = self.criterion(value, "reward.agent_swarm")
        target.update({"state": "failed", "score": 0.4, "evidenceRefs": ["evidence:swarm:aggregation-gap"]})
        refresh_decision(value, self.profile)
        result = self.run_eval(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("failed", result["decision"]["disposition"])
        self.assertIsNotNone(result["decision"]["diagnosticReward"])
        self.assertIn("reward.agent_swarm", result["decision"]["improvementTargetCriterionIds"])

    def test_context_adaptation_gap_is_independently_rewarded_and_routed(self) -> None:
        value = copy.deepcopy(self.example)
        target = self.criterion(value, "reward.context_adaptation")
        target.update(
            {
                "state": "failed",
                "score": 0.5,
                "evidenceRefs": ["evidence:context:stale-projection-reused"],
                "limitations": ["active requirement scope changed without projection recomposition"],
            }
        )
        refresh_decision(value, self.profile)
        result = self.run_eval(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("failed", result["decision"]["disposition"])
        self.assertIn("reward.context_adaptation", result["decision"]["improvementTargetCriterionIds"])
        finding = next(
            item for item in result["decision"]["findings"]
            if item["criterionId"] == "reward.context_adaptation"
        )
        self.assertEqual("CONTEXT_ADAPTATION_GAP", finding["ownerRoute"])

    def test_model_judge_requires_population_calibration(self) -> None:
        value = copy.deepcopy(self.example)
        self.criterion(value, "reward.requirement_understanding")["evaluatorKind"] = "model_judge"
        value["calibration"]["state"] = "pending"
        refresh_decision(value, self.profile)
        result = self.run_eval(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("require_context", result["decision"]["disposition"])
        self.assertIn("model_judge_calibration_not_admitted", result["decision"]["reasonCodes"])

    def test_model_judge_cannot_grade_protected_gate(self) -> None:
        value = copy.deepcopy(self.example)
        self.criterion(value, "gate.outcome.required_validation")["evaluatorKind"] = "model_judge"
        seal(value)
        result = self.run_eval(value)
        self.assertFalse(result["valid"])
        self.assertIn("not allowed", result["errors"][0])

    def test_role_collapse_is_invalid(self) -> None:
        value = copy.deepcopy(self.example)
        value["roles"]["rewardReducerRef"] = value["roles"]["evaluatorRef"]
        seal(value)
        result = self.run_eval(value)
        self.assertFalse(result["valid"])
        self.assertIn("must be distinct", result["errors"][0])

    def test_dynamic_artifact_cannot_self_promote(self) -> None:
        value = copy.deepcopy(self.example)
        value["artifactLifecycle"]["dynamicComposition"]["automaticPromotion"] = True
        seal(value)
        result = self.run_eval(value)
        self.assertFalse(result["valid"])
        self.assertIn("automatic promotion", result["errors"][0])

    def test_tampered_assessment_integrity_is_invalid(self) -> None:
        value = copy.deepcopy(self.example)
        value["settlement"]["state"] = "pending"
        result = self.run_eval(value)
        self.assertFalse(result["valid"])
        self.assertIn("integrity digest is stale", result["errors"][0])


if __name__ == "__main__":
    unittest.main()
