#!/usr/bin/env python3
"""Focused tests for reusable Agent Swarm extraction."""

from __future__ import annotations

import copy
import importlib.util
import unittest
from pathlib import Path


IMPLEMENTATION = Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("reusable_agent_swarm_extraction", IMPLEMENTATION)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC and SPEC.loader
SPEC.loader.exec_module(MODULE)


def artifact(ref="swarm-a", availability="available", qualification="qualified"):
    architecture_ref = f"architecture:{ref}"
    return {
        "artifactRef": ref,
        "availability": availability,
        "qualification": qualification,
        "qualificationEvidenceRefs": [f"evidence:{ref}"],
        "swarm": {
            "kind": "agent-swarm/v1",
            "id": f"agent-swarm:{ref}",
            "status": "report_only",
            "agentArchitectureRef": architecture_ref,
            "coordinator": {"roleId": "coordinator"},
            "memberPolicy": {"eligibleRoleIds": ["builder", "validator"]},
            "topologyCompatibility": {
                "compatibleModes": ["loop", "orchestration"],
                "workflowPatternBindings": [
                    {
                        "patternId": "pipeline",
                        "compatibleModes": ["loop", "orchestration"],
                        "coordinationPolicyRef": "coordination:pipeline",
                        "agreementPolicy": {
                            "mechanism": "not_required",
                            "participantRoleIds": ["coordinator", "builder", "validator"],
                            "requiredRoleIds": ["coordinator", "validator"],
                            "decisionOwnerRoleId": "coordinator",
                            "minimumApprovals": 0,
                            "vetoRoleIds": [],
                            "abstentionPolicy": "exclude",
                            "evidenceRequired": False,
                            "dissentDisposition": "preserve",
                            "timeoutDisposition": "hold",
                        },
                    }
                ],
                "responsibilityClasses": ["orchestrator", "builder", "validator"],
                "requiredSignals": ["ordered_dependency"],
                "disqualifiers": ["shared_writer"],
                "structuralCost": 2,
            },
        },
        "architecture": {
            "artifactRef": architecture_ref,
            "primaryPattern": "pipeline",
            "nestedPatterns": [],
            "roleBindings": [
                {"id": "coordinator", "responsibilityClass": "orchestrator"},
                {"id": "builder", "responsibilityClass": "builder"},
                {"id": "validator", "responsibilityClass": "validator"},
            ],
            "selection": {
                "requiredSignals": ["ordered_dependency"],
                "disqualifiers": ["shared_writer"],
            },
        },
    }


def payload():
    return {
        "requestRevision": "r1",
        "selectedMode": "orchestration",
        "workflowPatternId": "pipeline",
        "requiredResponsibilityClasses": ["orchestrator", "builder", "validator"],
        "observedSignals": ["ordered_dependency"],
        "constraints": [],
        "artifacts": [artifact()],
    }


class ReusableAgentSwarmExtractionTests(unittest.TestCase):
    def test_projects_qualified_native_swarm(self):
        result = MODULE.resolve(payload())
        self.assertEqual(result["status"], "ready")
        self.assertEqual(result["swarmCandidates"][0]["artifactRef"], "swarm-a")
        self.assertEqual(
            result["swarmCandidates"][0]["workflowPatternBindings"],
            [{
                "patternId": "pipeline",
                "compatibleModes": ["loop", "orchestration"],
                "coordinationPolicyRef": "coordination:pipeline",
                "agreementPolicySha256": "505dca68452ac717ad290b3723ef186f00c385af0c0dc8e8c38c586eae2d3ef7",
            }],
        )
        self.assertEqual(
            result["swarmCandidates"][0]["qualificationEvidenceRefs"],
            ["evidence:swarm-a"],
        )

    def test_rejects_unknown_qualification(self):
        candidate = payload()
        candidate["artifacts"] = [artifact(qualification="unknown")]
        result = MODULE.resolve(candidate)
        self.assertEqual(result["status"], "hold")
        self.assertIn("qualification_not_proven", result["rejectedArtifacts"][0]["reasons"])

    def test_rejects_pattern_without_coordination_binding(self):
        candidate = payload()
        candidate["workflowPatternId"] = "supervisor"
        result = MODULE.resolve(candidate)
        self.assertIn("workflow_pattern_incompatible", result["rejectedArtifacts"][0]["reasons"])

    def test_rejects_pattern_binding_incompatible_with_selected_mode(self):
        candidate = payload()
        candidate["artifacts"][0]["swarm"]["topologyCompatibility"]["workflowPatternBindings"][0]["compatibleModes"] = ["loop"]
        result = MODULE.resolve(candidate)
        self.assertEqual(result["status"], "hold")
        self.assertIn("workflow_pattern_mode_incompatible", result["rejectedArtifacts"][0]["reasons"])

    def test_order_is_irrelevant_and_input_is_immutable(self):
        candidate = payload()
        candidate["artifacts"] = [artifact("swarm-b"), artifact("swarm-a")]
        before = copy.deepcopy(candidate)
        reordered = {**candidate, "artifacts": list(reversed(candidate["artifacts"]))}
        self.assertEqual(MODULE.resolve(candidate), MODULE.resolve(reordered))
        self.assertEqual(candidate, before)

    def test_duplicate_artifact_ref_is_rejected(self):
        candidate = payload()
        candidate["artifacts"] = [artifact(), artifact()]
        with self.assertRaisesRegex(ValueError, "Agent Swarm artifact refs must be unique"):
            MODULE.resolve(candidate)

    def test_missing_agreement_policy_is_rejected(self):
        candidate = payload()
        del candidate["artifacts"][0]["swarm"]["topologyCompatibility"][
            "workflowPatternBindings"
        ][0]["agreementPolicy"]
        with self.assertRaisesRegex(ValueError, "agreementPolicy must be an object"):
            MODULE.resolve(candidate)


if __name__ == "__main__":
    unittest.main()
