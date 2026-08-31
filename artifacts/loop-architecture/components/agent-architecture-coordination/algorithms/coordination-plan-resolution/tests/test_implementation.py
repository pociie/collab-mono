import importlib.util
import pathlib
import unittest


PATH = pathlib.Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("coordination_plan", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def base(pattern="pipeline"):
    return {
        "requestRevision": "r1",
        "workflowPatternId": pattern,
        "workflowQualificationDecision": {
            "kind": "agentic-architecture-decision/v1",
            "routeRevision": "r1",
            "status": "selected",
            "selectedPatternId": pattern,
            "selectedCoordinationPolicyRef": f"policy:{pattern}",
            "selectedEvidenceBasis": "observed_signals",
            "selectedQualificationBindingDigest": None,
            "authorityEffect": "none",
        },
        "coordinationPolicy": {
            "artifactRef": f"policy:{pattern}",
            "patternId": pattern,
            "closureConditions": ["all terminal"],
            "settlementRequirements": ["all settled"],
        },
        "topologyBinding": {
            "agentArchitectureRef": "architecture:a",
            "agentSwarmRef": "swarm:a",
            "swarmAgentArchitectureRef": "architecture:a",
            "aggregationOwnerRoleId": "owner",
        },
        "topologySelectionDecision": {
            "kind": "agent-execution-topology-selection-decision/v1",
            "requestRevision": "r1",
            "selectedMode": "loop",
            "targetScope": "effective_primary",
            "topologyRequirement": "architecture_and_swarm",
            "routeDecisionSha256": "b" * 64,
            "topologyRequirementDecisionSha256": "a" * 64,
            "workflowPatternId": pattern,
            "coordinationPolicyRef": f"policy:{pattern}",
            "status": "selected",
            "selectedAgentArchitectureRef": "architecture:a",
            "selectedAgentSwarmRef": "swarm:a",
            "requiredResponsibilityClasses": ["builder"],
            "rejectedPairs": [],
            "authorityEffect": "none",
        },
        "participants": [
            {"roleId": "owner", "selected": True, "qualified": True, "available": True, "parentRoleId": None, "responsibilityClasses": ["orchestrator"]},
            {"roleId": "worker", "selected": True, "qualified": True, "available": True, "parentRoleId": "owner", "responsibilityClasses": ["builder"]},
        ],
        "workShape": {"orderedStageCount": 2},
        "limits": {"maxConcurrency": 2, "maxRounds": 1, "maxDepth": 2},
        "signals": ["ordered_dependency"],
    }


class CoordinationPlanTests(unittest.TestCase):
    def test_pipeline_is_ready(self):
        result = MODULE.resolve(base())
        self.assertEqual(result["status"], "ready")
        self.assertEqual(result["coordinationPlan"]["selectedMode"], "loop")

    def test_policy_mismatch_holds(self):
        value = base()
        value["coordinationPolicy"]["patternId"] = "fan_out_fan_in"
        self.assertIn("coordination_policy_pattern_mismatch", MODULE.resolve(value)["reasonCodes"])

    def test_invalid_pattern_is_typed(self):
        value = base()
        value["workflowPatternId"] = "unknown"
        with self.assertRaisesRegex(ValueError, "workflowPatternId is unsupported"):
            MODULE.resolve(value)

    def test_architecture_only_topology_is_ready_without_swarm_identity(self):
        value = base()
        value["topologyBinding"]["agentSwarmRef"] = None
        value["topologyBinding"]["swarmAgentArchitectureRef"] = None
        value["topologySelectionDecision"]["topologyRequirement"] = "architecture_only"
        value["topologySelectionDecision"]["selectedAgentSwarmRef"] = None
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "ready")
        self.assertIsNone(result["coordinationPlan"]["agentSwarmRef"])

    def test_partial_swarm_binding_is_rejected(self):
        value = base()
        value["topologyBinding"]["agentSwarmRef"] = None
        with self.assertRaisesRegex(ValueError, "must both be null"):
            MODULE.resolve(value)

    def test_stale_topology_selection_holds(self):
        value = base()
        value["topologySelectionDecision"]["requestRevision"] = "stale"
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "hold")
        self.assertIn("topology_selection_revision_mismatch", result["reasonCodes"])

    def test_qualified_candidate_workflow_binding_replaces_only_pattern_signal(self):
        value = base()
        value["signals"] = []
        value["workflowQualificationDecision"].update(
            {
                "selectedEvidenceBasis": "qualified_candidate_binding",
                "selectedQualificationBindingDigest": "sha256:" + "a" * 64,
            }
        )
        self.assertEqual(MODULE.resolve(value)["status"], "ready")

    def test_qualified_candidate_binding_cannot_override_policy_mismatch(self):
        value = base()
        value["signals"] = []
        value["workflowQualificationDecision"].update(
            {
                "selectedEvidenceBasis": "qualified_candidate_binding",
                "selectedQualificationBindingDigest": "sha256:" + "a" * 64,
            }
        )
        value["coordinationPolicy"]["patternId"] = "fan_out_fan_in"
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "hold")
        self.assertIn("coordination_policy_pattern_mismatch", result["reasonCodes"])


if __name__ == "__main__":
    unittest.main()
