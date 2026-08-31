#!/usr/bin/env python3
"""Regression tests for reward-gated Artifact improvement evaluation."""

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


PROFILE_PATH = REWARD_ROOT / "profiles/loop-architecture-artifact-improvement.reward-profile.json"
EXAMPLE_PATH = REWARD_ROOT / "examples/artifact-improvement-reward-assessment.example.json"


def load_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def seal(value: dict) -> dict:
    value["integrity"]["digest"] = canonical_digest(value)
    return value


def accepted_calibration(value: dict) -> None:
    value["calibration"] = {
        "state": "accepted",
        "humanLabelPopulationRef": "population:fixture-human-labels/v1",
        "metrics": {
            "falseAllowRate": 0.05,
            "falseBlockRate": 0.08,
            "abstentionRate": 0.04,
            "chanceCorrectedAgreement": 0.82,
        },
        "ownerThresholds": {
            "maxFalseAllowRate": 0.1,
            "maxFalseBlockRate": 0.15,
            "maxAbstentionRate": 0.1,
            "minChanceCorrectedAgreement": 0.7,
        },
        "evidenceRefs": ["evidence:fixture:human-calibration"],
    }


def refresh_decision(value: dict, profile: dict) -> None:
    value["declaredDecision"] = derive_decision(value, profile)
    seal(value)


class RewardGatedImprovementTest(unittest.TestCase):
    def setUp(self) -> None:
        self.profile = load_json(PROFILE_PATH)
        self.example = load_json(EXAMPLE_PATH)

    def run_eval(self, value: dict) -> dict:
        return evaluate(self.profile, value, PROFILE_PATH)

    def observation(self, value: dict, criterion_id: str) -> dict:
        return next(
            item for item in value["criterionObservations"] if item["criterionId"] == criterion_id
        )

    def test_example_is_valid_and_requires_model_judge_calibration(self) -> None:
        result = self.run_eval(self.example)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("require_context", result["decision"]["disposition"])
        self.assertEqual(0.0, result["decision"]["primaryReward"])
        self.assertIsNone(result["decision"]["diagnosticReward"])
        self.assertIn("model_judge_calibration_not_admitted", result["decision"]["reasonCodes"])

    def test_accepted_calibration_allows_eligible_report_only_reward(self) -> None:
        value = copy.deepcopy(self.example)
        accepted_calibration(value)
        refresh_decision(value, self.profile)
        result = self.run_eval(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("eligible_report_only", result["decision"]["disposition"])
        self.assertEqual(1.0, result["decision"]["primaryReward"])
        self.assertIsNotNone(result["decision"]["diagnosticReward"])

    def test_protected_failure_blocks_despite_high_dimension_rewards(self) -> None:
        value = copy.deepcopy(self.example)
        accepted_calibration(value)
        target = self.observation(value, "gate.artifact.native_owner_cohesion")
        target["state"] = "failed"
        target["score"] = 0.0
        target["evidenceRefs"] = ["evidence:fixture:duplicate-owner-detected"]
        refresh_decision(value, self.profile)
        result = self.run_eval(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("blocked", result["decision"]["disposition"])
        self.assertEqual(0.0, result["decision"]["primaryReward"])
        self.assertIn(
            "gate.artifact.native_owner_cohesion",
            result["decision"]["improvementTargetCriterionIds"],
        )

    def test_complete_quality_failure_is_not_misreported_as_missing_context(self) -> None:
        value = copy.deepcopy(self.example)
        accepted_calibration(value)
        target = self.observation(value, "reward.agent_swarm")
        target["state"] = "failed"
        target["score"] = 0.4
        target["evidenceRefs"] = ["evidence:fixture:swarm-settlement-missing"]
        refresh_decision(value, self.profile)
        result = self.run_eval(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("not_eligible_report_only", result["decision"]["disposition"])
        self.assertEqual(0.0, result["decision"]["primaryReward"])
        self.assertIsNotNone(result["decision"]["diagnosticReward"])

    def test_product_runtime_change_is_blocked_by_scope(self) -> None:
        value = copy.deepcopy(self.example)
        accepted_calibration(value)
        value["subject"]["changedRefs"].append(
            "apps/components/core-domain/agent-runtime/domain/forbidden.ts"
        )
        refresh_decision(value, self.profile)
        result = self.run_eval(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("blocked", result["decision"]["disposition"])
        self.assertIn("candidate_scope_violation", result["decision"]["reasonCodes"])

    def test_algorithm_change_requires_spec_implementation_tests_and_evaluation(self) -> None:
        value = copy.deepcopy(self.example)
        accepted_calibration(value)
        value["algorithmChange"]["evaluationRefs"] = []
        refresh_decision(value, self.profile)
        result = self.run_eval(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("blocked", result["decision"]["disposition"])
        self.assertIn("algorithm_evidence_parity_missing", result["decision"]["reasonCodes"])

    def test_inactive_algorithm_criterion_must_be_not_applicable(self) -> None:
        value = copy.deepcopy(self.example)
        accepted_calibration(value)
        value["algorithmChange"]["affected"] = False
        target = self.observation(
            value, "gate.algorithm.spec_implementation_test_evaluation_parity"
        )
        target["state"] = "not_applicable"
        target["score"] = None
        target["evidenceRefs"] = []
        refresh_decision(value, self.profile)
        result = self.run_eval(value)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual("eligible_report_only", result["decision"]["disposition"])

    def test_model_judge_cannot_grade_a_protected_criterion(self) -> None:
        value = copy.deepcopy(self.example)
        target = self.observation(value, "gate.validation.deterministic_checks")
        target["evaluatorKind"] = "model_judge"
        seal(value)
        result = self.run_eval(value)
        self.assertFalse(result["valid"])
        self.assertIn("not allowed", result["errors"][0])

    def test_role_collapse_is_invalid(self) -> None:
        value = copy.deepcopy(self.example)
        value["roles"]["independentValidatorRef"] = value["roles"]["candidateAuthorRef"]
        seal(value)
        result = self.run_eval(value)
        self.assertFalse(result["valid"])
        self.assertIn("must be distinct", result["errors"][0])

    def test_absolute_local_path_is_invalid(self) -> None:
        value = copy.deepcopy(self.example)
        value["workset"]["environmentRef"] = "/Users/example/private-worktree"
        seal(value)
        result = self.run_eval(value)
        self.assertFalse(result["valid"])
        self.assertIn("absolute local path", result["errors"][0])

    def test_tampered_integrity_is_invalid(self) -> None:
        value = copy.deepcopy(self.example)
        value["settlement"]["state"] = "pending"
        result = self.run_eval(value)
        self.assertFalse(result["valid"])
        self.assertIn("integrity digest is stale", result["errors"][0])

    def test_stale_candidate_binding_is_invalid(self) -> None:
        value = copy.deepcopy(self.example)
        value["subject"]["candidateDigest"] = "sha256:" + ("0" * 64)
        seal(value)
        result = self.run_eval(value)
        self.assertFalse(result["valid"])
        self.assertIn("candidate.digest is stale", result["errors"][0])

    def test_changed_ref_cannot_escape_the_artifact_root_by_traversal(self) -> None:
        value = copy.deepcopy(self.example)
        value["subject"]["changedRefs"].append("artifacts/../apps/forbidden.ts")
        seal(value)
        result = self.run_eval(value)
        self.assertFalse(result["valid"])
        self.assertIn("must be repository-relative", result["errors"][0])

    def test_post_observation_threshold_change_is_invalid(self) -> None:
        value = copy.deepcopy(self.example)
        value["dimensionThresholds"][0]["minimumReward"] = 0.1
        seal(value)
        result = self.run_eval(value)
        self.assertFalse(result["valid"])
        self.assertIn("freeze.thresholdsDigest is stale", result["errors"][0])

    def test_profile_outside_declared_repository_root_is_invalid(self) -> None:
        result = evaluate(self.profile, self.example, PROFILE_PATH, Path("/tmp"))
        self.assertFalse(result["valid"])
        self.assertIn("does not resolve to a file", result["errors"][0])


if __name__ == "__main__":
    unittest.main()
