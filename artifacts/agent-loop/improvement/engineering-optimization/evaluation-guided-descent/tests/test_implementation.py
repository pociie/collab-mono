#!/usr/bin/env python3
"""Regression tests for constrained evaluation-guided Artifact descent."""

from __future__ import annotations

import copy
import json
import sys
import unittest
from pathlib import Path


ALGORITHM_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ALGORITHM_ROOT))

from implementation import (  # noqa: E402
    canonical_digest,
    derive_decision,
    evaluate,
    validate_round,
)


EXAMPLE_PATH = ALGORITHM_ROOT / "examples/evaluation-guided-descent.example.json"


def load_example() -> dict:
    return json.loads(EXAMPLE_PATH.read_text(encoding="utf-8"))


def seal(value: dict) -> None:
    value["integrity"]["digest"] = canonical_digest(value)


def refresh(value: dict) -> None:
    seal(value)
    validated = validate_round(copy.deepcopy(value))
    value["declaredDecision"] = derive_decision(validated)
    seal(value)


def protected(candidate: dict, criterion_id: str) -> dict:
    return next(
        item for item in candidate["protectedCriteria"] if item["criterionId"] == criterion_id
    )


class EvaluationGuidedDescentTest(unittest.TestCase):
    def setUp(self) -> None:
        self.example = load_example()

    def test_typical_development_round_selects_non_regressing_candidate(self) -> None:
        result = evaluate(self.example)
        self.assertTrue(result["valid"], result["errors"])
        decision = result["decision"]
        self.assertEqual("shadow_candidate_proposed", decision["disposition"])
        self.assertEqual("candidate:criterion-bound-control", decision["selectedCandidateId"])
        self.assertNotIn("candidate:overfit-control", decision["eligibleCandidateIds"])
        self.assertEqual("none", decision["authorityEffect"])

    def test_unaffected_unknown_intent_is_preserved_without_becoming_a_score(self) -> None:
        result = evaluate(self.example)
        coverage = result["decision"]["intentCoverage"]
        self.assertEqual(
            ["intent:future-external-effect-policy"], coverage["unresolvedCriterionIds"]
        )
        self.assertEqual([], coverage["affectedUnresolvedCriterionIds"])

    def test_affected_unknown_intent_requires_context(self) -> None:
        value = copy.deepcopy(self.example)
        value["controlSpace"][0]["intentCriterionIds"].append(
            "intent:future-external-effect-policy"
        )
        refresh(value)
        result = evaluate(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("require_context", result["decision"]["disposition"])
        self.assertIsNone(result["decision"]["selectedCandidateId"])

    def test_all_protected_failures_block_even_with_high_rewards(self) -> None:
        value = copy.deepcopy(self.example)
        for candidate in value["candidates"]:
            target = protected(candidate, "gate:intent-preservation")
            target["state"] = "failed"
            target["evidenceRefs"] = ["evidence:adversarial-intent-regression"]
        refresh(value)
        result = evaluate(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("blocked", result["decision"]["disposition"])
        self.assertEqual([], result["decision"]["beamCandidateIds"])

    def test_required_dimension_regression_cannot_be_compensated(self) -> None:
        result = evaluate(self.example)
        finding = next(
            item
            for item in result["decision"]["candidateFindings"]
            if item["candidateId"] == "candidate:overfit-control"
        )
        self.assertFalse(finding["eligible"])
        self.assertIn("required_dimension_regression", finding["reasonCodes"])
        self.assertIn("task_level_regression", finding["reasonCodes"])

    def test_sub_threshold_gain_is_not_meaningful(self) -> None:
        value = copy.deepcopy(self.example)
        candidate = value["candidates"][0]
        baseline_by_task = {
            item["taskId"]: item for item in value["baseline"]["taskObservations"]
        }
        for observation in candidate["taskObservations"]:
            baseline = baseline_by_task[observation["taskId"]]
            observation["dimensionScores"]["routing"] = min(
                1.0, baseline["dimensionScores"]["routing"] + 0.05
            )
            observation["dimensionScores"]["workflow"] = min(
                1.0, baseline["dimensionScores"]["workflow"] + 0.05
            )
        value["candidates"] = [candidate, copy.deepcopy(candidate)]
        value["candidates"][1]["candidateId"] = "candidate:sub-threshold-copy"
        value["candidates"][1]["candidateRevision"] = "revision:sub-threshold-copy"
        refresh(value)
        result = evaluate(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("no_meaningful_descent", result["decision"]["disposition"])

    def test_target_satisfaction_can_require_all_or_allow_any_dimension(self) -> None:
        value = copy.deepcopy(self.example)
        baseline_by_task = {
            item["taskId"]: item for item in value["baseline"]["taskObservations"]
        }
        candidate = value["candidates"][0]
        for observation in candidate["taskObservations"]:
            baseline = baseline_by_task[observation["taskId"]]
            observation["dimensionScores"]["workflow"] = min(
                1.0, baseline["dimensionScores"]["workflow"] + 0.05
            )
        value["candidates"] = [candidate, copy.deepcopy(candidate)]
        value["candidates"][1]["candidateId"] = "candidate:any-target-copy"
        value["candidates"][1]["candidateRevision"] = "revision:any-target-copy"
        refresh(value)
        all_result = evaluate(value)
        self.assertEqual("no_meaningful_descent", all_result["decision"]["disposition"])

        value["policy"]["targetSatisfaction"] = "any_target_dimension"
        refresh(value)
        any_result = evaluate(value)
        self.assertEqual("shadow_candidate_proposed", any_result["decision"]["disposition"])

    def test_development_round_cannot_observe_holdout(self) -> None:
        value = copy.deepcopy(self.example)
        value["holdoutBoundary"]["observedForThisRound"] = True
        seal(value)
        result = evaluate(value)
        self.assertFalse(result["valid"])
        self.assertIn("must not observe holdout", result["errors"][0])

    def test_unchanged_failure_fingerprint_stops_equivalent_retry(self) -> None:
        value = copy.deepcopy(self.example)
        value["iteration"] = {
            "roundNumber": 2,
            "consecutiveNoMeaningfulRounds": 0,
            "currentFailureFingerprint": "sha256:" + ("a" * 64),
            "previousFailureFingerprint": "sha256:" + ("a" * 64),
            "materialChangeSincePrevious": False,
        }
        refresh(value)
        result = evaluate(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("no_meaningful_descent", result["decision"]["disposition"])
        self.assertEqual("stop_and_replan", result["decision"]["nextAction"])
        self.assertIn("unchanged_failure_fingerprint", result["decision"]["reasonCodes"])

    def test_patience_exhaustion_stops_non_improving_round(self) -> None:
        value = copy.deepcopy(self.example)
        value["iteration"] = {
            "roundNumber": 2,
            "consecutiveNoMeaningfulRounds": 1,
            "currentFailureFingerprint": "sha256:" + ("b" * 64),
            "previousFailureFingerprint": "sha256:" + ("a" * 64),
            "materialChangeSincePrevious": True,
        }
        baseline_by_task = {
            item["taskId"]: item for item in value["baseline"]["taskObservations"]
        }
        for candidate in value["candidates"]:
            for observation in candidate["taskObservations"]:
                baseline = baseline_by_task[observation["taskId"]]
                observation["dimensionScores"] = copy.deepcopy(
                    baseline["dimensionScores"]
                )
        refresh(value)
        result = evaluate(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("stop_and_replan", result["decision"]["nextAction"])
        self.assertIn(
            "iteration_budget_or_patience_exhausted",
            result["decision"]["reasonCodes"],
        )

    def test_frozen_holdout_review_can_report_minimum_useful_gain(self) -> None:
        value = copy.deepcopy(self.example)
        value["operation"] = "review_frozen_holdout"
        value["policy"]["comparisonSplit"] = "holdout"
        value["candidates"] = [value["candidates"][0]]
        value["holdoutBoundary"] = {
            "populationRef": "population:synthetic-untouched-holdout-r1",
            "populationDigest": "sha256:" + ("9" * 64),
            "observedForThisRound": True,
            "candidateFrozenBeforeObservation": True,
            "frozenCandidateId": "candidate:criterion-bound-control",
            "independentEvidenceRefs": ["evidence:independent-holdout-review"],
        }
        refresh(value)
        result = evaluate(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual(
            "meaningful_holdout_gain_report_only", result["decision"]["disposition"]
        )
        self.assertEqual("none", result["decision"]["authorityEffect"])

    def test_holdout_review_rejects_unfrozen_candidate(self) -> None:
        value = copy.deepcopy(self.example)
        value["operation"] = "review_frozen_holdout"
        value["policy"]["comparisonSplit"] = "holdout"
        value["candidates"] = [value["candidates"][0]]
        value["holdoutBoundary"]["observedForThisRound"] = True
        value["holdoutBoundary"]["candidateFrozenBeforeObservation"] = False
        value["holdoutBoundary"]["frozenCandidateId"] = value["candidates"][0]["candidateId"]
        value["holdoutBoundary"]["independentEvidenceRefs"] = [
            "evidence:independent-holdout-review"
        ]
        seal(value)
        result = evaluate(value)
        self.assertFalse(result["valid"])
        self.assertIn("must be frozen", result["errors"][0])

    def test_candidate_task_population_must_match_baseline(self) -> None:
        value = copy.deepcopy(self.example)
        value["candidates"][0]["taskObservations"][0]["taskId"] = "task:substituted"
        seal(value)
        result = evaluate(value)
        self.assertFalse(result["valid"])
        self.assertIn("task population differs", result["errors"][0])

    def test_candidate_control_must_be_proposed_by_its_gradient(self) -> None:
        value = copy.deepcopy(self.example)
        value["candidates"][0]["gradientRefs"] = ["gradient:routing-ambiguity-r1"]
        seal(value)
        result = evaluate(value)
        self.assertFalse(result["valid"])
        self.assertIn("not proposed by its textual gradient", result["errors"][0])

    def test_product_runtime_or_non_artifact_target_is_invalid(self) -> None:
        value = copy.deepcopy(self.example)
        value["controlSpace"][0]["targetRef"] = (
            "apps/components/core-domain/agent-runtime/domain/forbidden.ts"
        )
        seal(value)
        result = evaluate(value)
        self.assertFalse(result["valid"])
        self.assertIn("must remain under artifacts", result["errors"][0])

    def test_private_prompt_body_field_is_rejected_before_scoring(self) -> None:
        value = copy.deepcopy(self.example)
        value["textualGradients"][0]["critiqueBody"] = "private material"
        seal(value)
        result = evaluate(value)
        self.assertFalse(result["valid"])
        self.assertIn("prohibited private-content field", result["errors"][0])

    def test_role_collapse_is_invalid(self) -> None:
        value = copy.deepcopy(self.example)
        value["roles"]["independentValidatorRef"] = value["roles"]["candidateAuthorRef"]
        seal(value)
        result = evaluate(value)
        self.assertFalse(result["valid"])
        self.assertIn("must be distinct", result["errors"][0])

    def test_post_observation_threshold_change_is_detected_by_digest(self) -> None:
        value = copy.deepcopy(self.example)
        value["policy"]["dimensionPolicies"][1]["minimumMedianGain"] = 0.01
        result = evaluate(value)
        self.assertFalse(result["valid"])
        self.assertIn("integrity digest is stale", result["errors"][0])

    def test_candidate_input_order_does_not_change_the_selected_result(self) -> None:
        value = copy.deepcopy(self.example)
        value["candidates"].reverse()
        refresh(value)
        result = evaluate(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual(
            self.example["declaredDecision"]["selectedCandidateId"],
            result["decision"]["selectedCandidateId"],
        )
        self.assertEqual(
            self.example["declaredDecision"]["candidateFindings"],
            result["decision"]["candidateFindings"],
        )


if __name__ == "__main__":
    unittest.main()
