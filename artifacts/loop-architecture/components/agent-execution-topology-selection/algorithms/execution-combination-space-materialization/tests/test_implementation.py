import copy
import importlib.util
import pathlib
import unittest


PATH = pathlib.Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("combination_space", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
SHA = "a" * 64
MODES = ["communication", "investigation", "single_task", "loop", "orchestration", "session_control"]
PATTERNS = ["pipeline", "generator_validator", "fan_out_fan_in", "expert_pool", "supervisor", "hierarchical_delegation"]


def request(with_swarm=True):
    architectures = [
        {"architectureRef": f"artifacts/agents/test/{pattern}.json", "architectureSha256": SHA, "patternId": pattern, "compatibleModes": MODES, "qualification": "eligible", "reasonCodes": []}
        for pattern in PATTERNS
    ]
    policies = [
        {"policyRef": f"artifacts/loop-architecture/policies/{pattern}.json", "policySha256": SHA, "patternId": pattern, "agreementMechanism": f"agreement:{pattern}", "compatibleModes": MODES, "qualification": "eligible", "reasonCodes": []}
        for pattern in PATTERNS
    ]
    swarm_ref = "artifacts/agent-swarms/test/pipeline/swarm.json"
    swarms = [{
        "swarmRef": swarm_ref, "swarmSha256": SHA,
        "compatibleArchitectureRefs": [architectures[0]["architectureRef"]],
        "compatiblePolicyRefs": [policies[0]["policyRef"]],
        "compatibleModes": MODES, "qualification": "eligible", "reasonCodes": [],
    }] if with_swarm else []
    return {
        "worksetRef": "workset:harbor:test", "worksetRevision": "workset-r1", "worksetSha256": SHA,
        "modes": [{"modeId": mode, "qualification": "eligible", "reasonCodes": []} for mode in MODES],
        "architectures": architectures, "agreementPolicies": policies,
        "expectedSwarmRefs": [swarm_ref] if with_swarm else [], "swarmCandidates": swarms,
        "selectedCombination": None,
    }


class CombinationSpaceTests(unittest.TestCase):
    def test_materializes_complete_space_with_every_swarm_variant(self):
        decision = MODULE.resolve(request())
        self.assertEqual(decision["combinationCount"], 432)
        self.assertEqual(len(decision["combinations"]), 432)
        self.assertTrue(decision["coverageComplete"])
        self.assertEqual(decision["statusCounts"]["eligible"], 42)

    def test_architecture_only_space_has_216_combinations(self):
        decision = MODULE.resolve(request(False))
        self.assertEqual(decision["combinationCount"], 216)
        self.assertEqual(decision["statusCounts"]["eligible"], 36)

    def test_selected_combination_is_unique(self):
        value = request(False)
        value["selectedCombination"] = {
            "modeId": "single_task",
            "architectureRef": value["architectures"][1]["architectureRef"],
            "policyRef": value["agreementPolicies"][1]["policyRef"],
            "swarmRef": None,
        }
        decision = MODULE.resolve(value)
        self.assertEqual(decision["statusCounts"]["selected"], 1)
        self.assertEqual(decision["statusCounts"]["eligible"], 35)

    def test_require_context_is_preserved(self):
        value = request(False)
        value["modes"][0]["qualification"] = "require_context"
        value["modes"][0]["reasonCodes"] = ["missing_user_fact"]
        decision = MODULE.resolve(value)
        communication = [item for item in decision["combinations"] if item["modeId"] == "communication"]
        self.assertEqual(sum(item["status"] == "require_context" for item in communication), 6)

    def test_incompatible_pairs_are_rejected_before_context(self):
        value = request(False)
        value["modes"][0]["qualification"] = "require_context"
        value["modes"][0]["reasonCodes"] = ["missing_user_fact"]
        decision = MODULE.resolve(value)
        mismatches = [item for item in decision["combinations"] if item["modeId"] == "communication" and item["agentArchitectureRef"].endswith("pipeline.json") and not item["coordinationPolicyRef"].endswith("pipeline.json")]
        self.assertTrue(all(item["status"] == "rejected" for item in mismatches))

    def test_order_is_invariant(self):
        left = request()
        right = copy.deepcopy(left)
        right["modes"].reverse(); right["architectures"].reverse(); right["agreementPolicies"].reverse()
        self.assertEqual(MODULE.resolve(left), MODULE.resolve(right))

    def test_missing_mode_is_rejected(self):
        value = request(False)
        value["modes"].pop()
        with self.assertRaisesRegex(ValueError, "exact six-mode"):
            MODULE.resolve(value)

    def test_ineligible_selection_is_rejected(self):
        value = request(False)
        value["selectedCombination"] = {
            "modeId": "single_task",
            "architectureRef": value["architectures"][0]["architectureRef"],
            "policyRef": value["agreementPolicies"][1]["policyRef"],
            "swarmRef": None,
        }
        with self.assertRaisesRegex(ValueError, "must be eligible"):
            MODULE.resolve(value)

    def test_input_is_immutable(self):
        value = request()
        before = copy.deepcopy(value)
        MODULE.resolve(value)
        self.assertEqual(value, before)


if __name__ == "__main__":
    unittest.main()
