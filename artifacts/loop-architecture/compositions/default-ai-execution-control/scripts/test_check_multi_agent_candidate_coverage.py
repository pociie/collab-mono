#!/usr/bin/env python3
"""Mutation tests for default multi-agent candidate coverage."""

from __future__ import annotations

import copy
import importlib.util
import unittest
from pathlib import Path


HERE = Path(__file__).resolve().parent
SPEC = importlib.util.spec_from_file_location(
    "check_multi_agent_candidate_coverage",
    HERE / "check_multi_agent_candidate_coverage.py",
)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC and SPEC.loader
SPEC.loader.exec_module(MODULE)


class CandidateCoverageTests(unittest.TestCase):
    def setUp(self):
        self.policy = MODULE._load(MODULE.REPOSITORY, MODULE.POLICY_REF)
        self.composition = MODULE._load(
            MODULE.REPOSITORY, self.policy["compositionRef"]
        )

    def test_current_candidate_snapshot_is_closed(self):
        self.assertEqual(MODULE.findings(self.policy, self.composition), [])

    def test_swarm_without_injected_architecture_is_rejected(self):
        value = copy.deepcopy(self.composition)
        injection = next(
            item
            for item in value["injections"]
            if item.get("componentId") == "topology-selection"
            and item.get("artifactPortId") == "agent-architecture-candidates"
        )
        injection["source"]["artifactRefs"].remove(
            "artifacts/agents/evidence-governance/architectures/persistent-engineering-workset-lanes.hierarchical-delegation.json"
        )
        self.assertTrue(
            any("referenced Agent Architecture is not injected" in item for item in MODULE.findings(self.policy, value))
        )

    def test_unacknowledged_swarm_coverage_gap_is_rejected(self):
        policy = copy.deepcopy(self.policy)
        policy["expectedExplicitSwarmHoldPatternIds"] = []
        self.assertTrue(
            any("explicit Swarm holds mismatch" in item for item in MODULE.findings(policy, self.composition))
        )

    def test_hold_cannot_fallback_after_human_non_answer(self):
        policy = copy.deepcopy(self.policy)
        policy["holdResolutionPolicy"]["noAnswerDisposition"] = "fallback"
        self.assertTrue(
            any("non-answer must remain held" in item for item in MODULE.findings(policy, self.composition))
        )

    def test_swarm_rsi_requires_settlement_and_outcome_join(self):
        policy = copy.deepcopy(self.policy)
        policy["postSettlementRsiPolicy"]["requiresSettlement"] = False
        policy["postSettlementRsiPolicy"]["requiresAcceptedOutcomeJoin"] = False
        findings = MODULE.findings(policy, self.composition)
        self.assertTrue(any("requires settlement" in item for item in findings))
        self.assertTrue(any("accepted-outcome join" in item for item in findings))

    def test_swarm_rsi_observation_cannot_promote_by_itself(self):
        policy = copy.deepcopy(self.policy)
        policy["postSettlementRsiPolicy"]["automaticPromotion"] = True
        self.assertTrue(
            any("observation cannot itself enable promotion" in item for item in MODULE.findings(policy, self.composition))
        )

    def test_swarm_rsi_automation_algorithm_ref_is_exact(self):
        policy = copy.deepcopy(self.policy)
        policy["postSettlementRsiPolicy"]["automationAdmissionAlgorithmRef"] = (
            "artifacts/loop-architecture/components/adaptive-execution-control/"
            "algorithms/hold-resolution-routing/algorithm.json"
        )
        self.assertTrue(
            any("automation-admission algorithm ref is not exact" in item for item in MODULE.findings(policy, self.composition))
        )

    def test_swarm_source_promotion_requires_standing_authority(self):
        policy = copy.deepcopy(self.policy)
        policy["postSettlementRsiPolicy"]["sourcePromotionRequiresStandingAuthorization"] = False
        self.assertTrue(
            any("requires standing authorization" in item for item in MODULE.findings(policy, self.composition))
        )

    def test_unknown_source_effect_requires_reconciliation(self):
        policy = copy.deepcopy(self.policy)
        policy["postSettlementRsiPolicy"]["unknownEffectDisposition"] = "retry"
        self.assertTrue(
            any("reconciliation before replay" in item for item in MODULE.findings(policy, self.composition))
        )


if __name__ == "__main__":
    unittest.main()

