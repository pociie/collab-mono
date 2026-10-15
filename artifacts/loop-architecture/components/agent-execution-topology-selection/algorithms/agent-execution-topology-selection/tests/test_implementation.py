#!/usr/bin/env python3
"""Focused unit tests for Agent execution topology selection."""

from __future__ import annotations

import importlib.util
import unittest
from pathlib import Path


IMPLEMENTATION = Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("agent_execution_topology_selection", IMPLEMENTATION)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC and SPEC.loader
SPEC.loader.exec_module(MODULE)


def architecture(
    ref="architecture",
    roles=None,
    cost=2,
    *,
    primary_pattern="pipeline",
    nested_patterns=None,
    author_roles=None,
    validator_roles=None,
    coverage_basis=None,
):
    value = {
        "artifactRef": ref,
        "architectureId": f"id:{ref}",
        "primaryPattern": primary_pattern,
        "nestedPatterns": nested_patterns or ["generator_validator"],
        "responsibilityClasses": roles or ["builder", "validator"],
        "requiredSignals": ["ordered_dependency"],
        "disqualifiers": ["unbounded_revision"],
        "compatibleModes": ["loop", "orchestration"],
        "availability": "available",
        "structuralCost": cost,
    }
    if author_roles is not None:
        value["authorResponsibilityClasses"] = author_roles
    if validator_roles is not None:
        value["validatorResponsibilityClasses"] = validator_roles
    if coverage_basis is not None:
        value["responsibilityCoverageBasis"] = coverage_basis
    return value


def swarm(ref="swarm", architecture_ref="architecture", roles=None, cost=1):
    return {
        "artifactRef": ref,
        "swarmId": f"id:{ref}",
        "agentArchitectureRef": architecture_ref,
        "eligibleResponsibilityClasses": roles or ["builder", "validator"],
        "workflowPatternBindings": [
            {"patternId": "pipeline", "compatibleModes": ["loop", "orchestration"], "coordinationPolicyRef": "coordination:pipeline", "agreementPolicySha256": "a" * 64},
            {
                "patternId": "generator_validator",
                "compatibleModes": ["loop", "orchestration"],
                "coordinationPolicyRef": "coordination:generator-validator",
                "agreementPolicySha256": "b" * 64,
            },
        ],
        "compatibleModes": ["loop", "orchestration"],
        "availability": "available",
        "qualificationEvidenceRefs": [f"evidence:{ref}"],
        "structuralCost": cost,
    }


def agentic_decision(value):
    return {
        "kind": "agentic-architecture-decision/v1",
        "routeRevision": value["requestRevision"],
        "workPatternContextDecisionSha256": "d" * 64,
        "status": "selected",
        "selectedPatternId": value["workflowPatternId"],
        "selectedCoordinationPolicyRef": value["coordinationPolicyRef"],
        "selectedEvidenceBasis": "observed_signals",
        "selectedQualificationBindingDigest": None,
        "eligiblePatternIds": [value["workflowPatternId"]],
        "rejectedPatterns": [],
        "decisionReasonCodes": ["unique_minimum_structural_cost"],
        "tieBreak": "structural_cost_then_require_context",
        "authorityEffect": "none",
    }


def payload():
    value = {
        "requestRevision": "r1",
        "selectedMode": "loop",
        "targetScope": "effective_primary",
        "topologyRequirement": "architecture_and_swarm",
        "topologyRequirementDecision": {
            "kind": "execution-topology-requirement-decision/v1",
            "requestRevision": "r1",
            "selectedMode": "loop",
            "targetScope": "effective_primary",
            "status": "selected",
            "topologyRequirement": "architecture_and_swarm",
            "routeDecisionSha256": "b" * 64,
            "requiredCapabilityClasses": [
                "agent_architecture_operation",
                "agent_swarm_operation",
            ],
            "reasonCodes": ["dynamic_role_population"],
            "blockers": [],
            "authorityEffect": "none",
        },
        "workflowPatternId": "pipeline",
        "coordinationPolicyRef": "coordination:pipeline",
        "requiredResponsibilityClasses": ["builder", "validator"],
        "observedSignals": ["ordered_dependency"],
        "constraints": [],
        "architectureCandidates": [architecture()],
        "swarmCandidates": [swarm()],
    }
    value["agenticArchitectureDecision"] = agentic_decision(value)
    value["operationQualification"] = qualification(value)
    return value


def qualification(value):
    bindings = []
    for architecture_candidate in value["architectureCandidates"]:
        if value["topologyRequirement"] == "architecture_only":
            swarm_candidates = [None]
        else:
            swarm_candidates = value["swarmCandidates"]
        for swarm_candidate in swarm_candidates:
            bindings.append(
                {
                    "agentArchitectureRef": architecture_candidate["artifactRef"],
                    "agentSwarmRef": (
                        swarm_candidate["artifactRef"] if swarm_candidate is not None else None
                    ),
                    "workflowPatternId": value["workflowPatternId"],
                    "coordinationPolicyRef": value["coordinationPolicyRef"],
                    "compatibleModes": ["single_task", "loop", "orchestration"],
                    "evidenceRefs": ["evidence:native-subject-operation-adapter"],
                }
            )
    return {
        "kind": "subject-topology-operation-capability-qualification/v1",
        "requestRevision": value["requestRevision"],
        "adapterRef": "adapter:native-subject-operation",
        "adapterSha256": "c" * 64,
        "qualifiedTopologyBindings": bindings,
        "authorityEffect": "none",
    }


class TopologySelectionTests(unittest.TestCase):
    def test_selects_compatible_pair(self):
        result = MODULE.resolve(payload())
        self.assertEqual(result["status"], "selected")
        self.assertEqual(result["selectedAgentArchitectureRef"], "architecture")
        self.assertEqual(result["selectedAgentSwarmRef"], "swarm")
        self.assertEqual(result["selectedAgentArchitecturePatternMatch"], "primary")
        self.assertEqual(result["selectedAgentSwarmBindingPatternId"], "pipeline")
        self.assertEqual(result["selectedAgreementPolicySha256"], "a" * 64)
        self.assertEqual(result["targetScope"], "effective_primary")
        self.assertRegex(result["topologyRequirementDecisionSha256"], r"^[a-f0-9]{64}$")

    def test_rejects_architecture_swarm_mismatch(self):
        candidate = payload()
        candidate["swarmCandidates"][0]["agentArchitectureRef"] = "another"
        result = MODULE.resolve(candidate)
        self.assertEqual(result["status"], "hold")
        self.assertIn("architecture_swarm_mismatch", result["rejectedPairs"][0]["reasons"])

    def test_uses_structural_cost_after_compatibility(self):
        candidate = payload()
        candidate["architectureCandidates"].append(architecture("cheaper", cost=0))
        candidate["swarmCandidates"].append(swarm("cheap-swarm", "cheaper", cost=0))
        candidate["operationQualification"] = qualification(candidate)
        result = MODULE.resolve(candidate)
        self.assertEqual(result["selectedAgentArchitectureRef"], "cheaper")
        self.assertEqual(result["selectedAgentSwarmRef"], "cheap-swarm")

    def test_equal_cost_pairs_hold_instead_of_selecting_by_artifact_ref(self):
        candidate = payload()
        candidate["architectureCandidates"].append(architecture("architecture-b"))
        candidate["swarmCandidates"].append(swarm("swarm-b", "architecture-b"))
        candidate["operationQualification"] = qualification(candidate)
        result = MODULE.resolve(candidate)
        self.assertEqual(result["status"], "hold")
        self.assertIsNone(result["selectedAgentArchitectureRef"])
        self.assertEqual(result["minimumCostEligiblePairCount"], 2)
        self.assertEqual(
            result["selectionReasonCodes"], ["ambiguous_minimum_structural_cost"]
        )

    def test_nested_pattern_match_and_swarm_binding_are_explicit(self):
        candidate = payload()
        candidate["workflowPatternId"] = "generator_validator"
        candidate["coordinationPolicyRef"] = "coordination:generator-validator"
        candidate["agenticArchitectureDecision"] = agentic_decision(candidate)
        candidate["operationQualification"] = qualification(candidate)
        result = MODULE.resolve(candidate)
        self.assertEqual(result["status"], "selected")
        self.assertEqual(result["selectedAgentArchitecturePatternMatch"], "nested")
        self.assertEqual(
            result["selectedAgentSwarmBindingPatternId"], "generator_validator"
        )

    def test_holds_when_responsibility_is_uncovered(self):
        candidate = payload()
        candidate["requiredResponsibilityClasses"].append("security_reviewer")
        result = MODULE.resolve(candidate)
        self.assertEqual(result["status"], "hold")
        self.assertEqual(result["selectedAgentArchitectureRef"], None)

    def test_structural_validator_does_not_satisfy_material_responsibility(self):
        candidate = payload()
        candidate["architectureCandidates"] = [
            architecture(
                roles=["builder", "validator"],
                author_roles=["builder"],
                validator_roles=["validator"],
                coverage_basis="author_roles",
            )
        ]
        candidate["operationQualification"] = qualification(candidate)
        result = MODULE.resolve(candidate)
        self.assertEqual(result["status"], "hold")
        self.assertIn("architecture_role_gap", result["rejectedPairs"][0]["reasons"])

        candidate["requiredResponsibilityClasses"] = ["builder"]
        result = MODULE.resolve(candidate)
        self.assertEqual(result["status"], "selected")

    def test_explicit_independent_validation_is_covered_by_validator_role(self):
        candidate = payload()
        candidate["topologyRequirement"] = "architecture_only"
        candidate["topologyRequirementDecision"]["topologyRequirement"] = (
            "architecture_only"
        )
        candidate["topologyRequirementDecision"]["requiredCapabilityClasses"] = [
            "agent_architecture_operation"
        ]
        candidate["requiredResponsibilityClasses"] = [
            "builder",
            "independent_validation",
        ]
        candidate["architectureCandidates"] = [
            architecture(
                roles=["builder", "independent_validation"],
                author_roles=["builder"],
                validator_roles=["independent_validation"],
                coverage_basis="author_roles",
            )
        ]
        candidate["swarmCandidates"] = []
        candidate["operationQualification"] = qualification(candidate)

        result = MODULE.resolve(candidate)

        self.assertEqual(result["status"], "selected")
        self.assertEqual(result["selectedAgentArchitectureRef"], "architecture")
        self.assertIsNone(result["selectedAgentSwarmRef"])

    def test_rejects_swarm_without_selected_coordination_policy(self):
        candidate = payload()
        candidate["swarmCandidates"][0]["workflowPatternBindings"] = [
            {"patternId": "pipeline", "compatibleModes": ["loop", "orchestration"], "coordinationPolicyRef": "coordination:other", "agreementPolicySha256": "a" * 64}
        ]
        result = MODULE.resolve(candidate)
        self.assertEqual(result["status"], "hold")
        self.assertIn(
            "incompatible_workflow_pattern_coordination_policy_binding",
            result["rejectedPairs"][0]["reasons"],
        )

    def test_does_not_cross_product_pattern_and_policy_bindings(self):
        candidate = payload()
        candidate["swarmCandidates"][0]["workflowPatternBindings"] = [
            {"patternId": "pipeline", "compatibleModes": ["loop", "orchestration"], "coordinationPolicyRef": "coordination:other", "agreementPolicySha256": "a" * 64},
            {
                "patternId": "generator_validator",
                "compatibleModes": ["loop", "orchestration"],
                "coordinationPolicyRef": "coordination:pipeline",
                "agreementPolicySha256": "b" * 64,
            },
        ]
        result = MODULE.resolve(candidate)
        self.assertEqual(result["status"], "hold")

    def test_rejects_binding_when_mode_is_only_globally_compatible(self):
        candidate = payload()
        candidate["swarmCandidates"][0]["workflowPatternBindings"][0]["compatibleModes"] = [
            "orchestration"
        ]
        result = MODULE.resolve(candidate)
        self.assertEqual(result["status"], "hold")
        self.assertIn(
            "incompatible_workflow_pattern_coordination_policy_mode_binding",
            result["rejectedPairs"][0]["reasons"],
        )

    def test_rejects_requirement_decision_mismatch(self):
        candidate = payload()
        candidate["topologyRequirementDecision"]["requestRevision"] = "stale"
        with self.assertRaisesRegex(ValueError, "does not match"):
            MODULE.resolve(candidate)

    def test_rejects_agentic_architecture_decision_mismatch(self):
        candidate = payload()
        candidate["agenticArchitectureDecision"]["selectedPatternId"] = "expert_pool"
        with self.assertRaisesRegex(ValueError, "does not match Pattern and policy"):
            MODULE.resolve(candidate)

    def test_selects_architecture_without_requiring_a_swarm(self):
        candidate = payload()
        candidate["topologyRequirement"] = "architecture_only"
        candidate["topologyRequirementDecision"]["topologyRequirement"] = "architecture_only"
        candidate["topologyRequirementDecision"]["requiredCapabilityClasses"] = [
            "agent_architecture_operation"
        ]
        candidate["swarmCandidates"] = []
        candidate["operationQualification"] = qualification(candidate)
        result = MODULE.resolve(candidate)
        self.assertEqual(result["status"], "selected")
        self.assertEqual(result["selectedAgentArchitectureRef"], "architecture")
        self.assertIsNone(result["selectedAgentSwarmRef"])
        self.assertEqual(result["selectedAgentArchitecturePatternMatch"], "primary")
        self.assertIsNone(result["selectedAgentSwarmBindingPatternId"])
        self.assertIsNone(result["selectedAgreementPolicySha256"])

    def test_rejects_static_topology_when_runtime_adapter_is_not_qualified(self):
        candidate = payload()
        candidate["operationQualification"]["qualifiedTopologyBindings"] = []
        result = MODULE.resolve(candidate)
        self.assertEqual(result["status"], "hold")
        self.assertIn(
            "subject_operation_topology_unqualified",
            result["rejectedPairs"][0]["reasons"],
        )
        self.assertEqual(result["selectedOperationQualificationEvidenceRefs"], [])

    def test_selected_topology_preserves_adapter_qualification_evidence(self):
        result = MODULE.resolve(payload())
        self.assertEqual(result["operationAdapterRef"], "adapter:native-subject-operation")
        self.assertEqual(result["operationAdapterSha256"], "c" * 64)
        self.assertEqual(
            result["selectedOperationQualificationEvidenceRefs"],
            ["evidence:native-subject-operation-adapter"],
        )

    def test_architecture_only_still_enforces_architecture_compatibility(self):
        candidate = payload()
        candidate["topologyRequirement"] = "architecture_only"
        candidate["topologyRequirementDecision"]["topologyRequirement"] = "architecture_only"
        candidate["topologyRequirementDecision"]["requiredCapabilityClasses"] = [
            "agent_architecture_operation"
        ]
        candidate["swarmCandidates"] = []
        candidate["operationQualification"] = qualification(candidate)
        candidate["architectureCandidates"][0]["availability"] = "unavailable"
        result = MODULE.resolve(candidate)
        self.assertEqual(result["status"], "hold")
        self.assertEqual(result["rejectedPairs"][0]["agentSwarmRef"], None)
        self.assertIn("architecture_unavailable", result["rejectedPairs"][0]["reasons"])

    def test_orchestration_cannot_select_architecture_only(self):
        candidate = payload()
        candidate["selectedMode"] = "orchestration"
        candidate["topologyRequirement"] = "architecture_only"
        candidate["topologyRequirementDecision"]["selectedMode"] = "orchestration"
        candidate["topologyRequirementDecision"]["topologyRequirement"] = "architecture_only"
        candidate["topologyRequirementDecision"]["requiredCapabilityClasses"] = [
            "agent_architecture_operation"
        ]
        with self.assertRaisesRegex(ValueError, "requires architecture_and_swarm"):
            MODULE.resolve(candidate)


if __name__ == "__main__":
    unittest.main()
