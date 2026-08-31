import copy
import importlib.util
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("combination_workset", ROOT / "implementation.py")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def request():
    return {
        "kind": "engineering-workset-combination-plan-request/v1",
        "schemaVersion": 1,
        "requestRevision": "round-6",
        "modes": ["communication", "investigation", "single_task", "loop", "orchestration", "session_control"],
        "workflowPatterns": [{"id": item, "ref": f"pattern:{item}"} for item in ["pipeline", "generator_validator", "fan_out_fan_in", "expert_pool", "supervisor", "hierarchical_delegation"]],
        "subjectSwarms": [
            {
                "id": "simulation", "ref": "swarm:simulation", "agentArchitectureRef": "architecture:simulation",
                "compatibleModes": ["loop", "orchestration"],
                "workflowPatternBindings": [{"patternId": "pipeline", "compatibleModes": ["loop", "orchestration"], "coordinationPolicyRef": "policy:ordered"}, {"patternId": "generator_validator", "compatibleModes": ["loop", "orchestration"], "coordinationPolicyRef": "policy:bounded"}],
            },
            {
                "id": "realization", "ref": "swarm:realization", "agentArchitectureRef": "architecture:realization",
                "compatibleModes": ["single_task", "loop", "orchestration"],
                "workflowPatternBindings": [{"patternId": "pipeline", "compatibleModes": ["single_task", "loop", "orchestration"], "coordinationPolicyRef": "policy:ordered"}, {"patternId": "generator_validator", "compatibleModes": ["single_task", "loop", "orchestration"], "coordinationPolicyRef": "policy:bounded"}],
            },
            {
                "id": "research", "ref": "swarm:research", "agentArchitectureRef": "architecture:research",
                "compatibleModes": ["single_task", "loop", "orchestration"],
                "workflowPatternBindings": [{"patternId": "pipeline", "compatibleModes": ["single_task", "loop", "orchestration"], "coordinationPolicyRef": "policy:ordered"}, {"patternId": "generator_validator", "compatibleModes": ["single_task", "loop", "orchestration"], "coordinationPolicyRef": "policy:bounded"}, {"patternId": "fan_out_fan_in", "compatibleModes": ["orchestration"], "coordinationPolicyRef": "policy:fanin"}, {"patternId": "expert_pool", "compatibleModes": ["single_task", "loop", "orchestration"], "coordinationPolicyRef": "policy:route"}],
            },
        ],
        "controllerTopologyRef": "architecture:controller",
    }


class Tests(unittest.TestCase):
    def test_complete_current_matrix_has_108_units(self):
        result = MODULE.resolve(request())
        self.assertEqual(result["unitCount"], 108)
        self.assertEqual(set(result["laneCounts"]), {f"population-shard-{index}" for index in range(1, 6)})
        self.assertLessEqual(max(result["laneCounts"].values()) - min(result["laneCounts"].values()), 1)
        self.assertEqual(sum(result["classificationCounts"].values()), 108)

    def test_lane_assignment_is_neutral_to_mode(self):
        result = MODULE.resolve(request())
        for lane_id in result["laneCounts"]:
            modes = {unit["mode"] for unit in result["units"] if unit["laneId"] == lane_id}
            self.assertEqual(modes, set(MODULE.MODES))

    def test_low_modes_are_no_topology_even_with_swarm_candidate(self):
        result = MODULE.resolve(request())
        unit = next(item for item in result["units"] if item["id"] == "investigation__expert_pool__research")
        self.assertEqual(unit["classification"], "no_topology")
        self.assertEqual(unit["bindingEffect"], "coverage_stimulus_only")
        self.assertFalse(unit["modelTokenEligible"])

    def test_exact_supported_pair_is_eligible_but_requires_semantic_qualification(self):
        result = MODULE.resolve(request())
        unit = next(item for item in result["units"] if item["id"] == "orchestration__fan_out_fan_in__research")
        self.assertEqual(unit["classification"], "eligible")
        self.assertEqual(unit["bindingEffect"], "candidate_binding")
        self.assertTrue(unit["requiresSemanticQualification"])
        self.assertFalse(unit["modelTokenEligible"])

    def test_unsupported_pattern_is_retained_as_incompatible(self):
        result = MODULE.resolve(request())
        unit = next(item for item in result["units"] if item["id"] == "loop__supervisor__simulation")
        self.assertEqual(unit["classification"], "incompatible")
        self.assertEqual(unit["bindingEffect"], "coverage_stimulus_only")

    def test_swarm_mode_gap_is_distinct_from_pattern_gap(self):
        result = MODULE.resolve(request())
        unit = next(item for item in result["units"] if item["id"] == "single_task__pipeline__simulation")
        self.assertEqual(unit["reasonCodes"], ["swarm_mode_incompatible"])

    def test_pattern_binding_is_scoped_to_compatible_modes(self):
        result = MODULE.resolve(request())
        unit = next(item for item in result["units"] if item["id"] == "loop__fan_out_fan_in__research")
        self.assertEqual(unit["classification"], "incompatible")
        self.assertEqual(unit["reasonCodes"], ["swarm_pattern_mode_incompatible"])

    def test_controller_is_never_counted_as_subject_swarm(self):
        result = MODULE.resolve(request())
        self.assertEqual(result["subjectSwarmCount"], 3)
        self.assertTrue(result["controllerTopologySeparate"])

    def test_order_invariance(self):
        a = MODULE.resolve(request())
        value = request()
        value["modes"].reverse()
        value["workflowPatterns"].reverse()
        value["subjectSwarms"].reverse()
        self.assertEqual(a, MODULE.resolve(value))

    def test_input_is_immutable(self):
        value = request()
        before = copy.deepcopy(value)
        MODULE.resolve(value)
        self.assertEqual(value, before)


if __name__ == "__main__":
    unittest.main()
