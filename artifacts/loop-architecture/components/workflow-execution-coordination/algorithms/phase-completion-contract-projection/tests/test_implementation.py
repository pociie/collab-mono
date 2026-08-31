import copy
import importlib.util
import pathlib
import unittest


PATH = pathlib.Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("phase_completion_projection", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def base():
    return {
        "contractRef": ".collab/runtime/run-a/phase-completion-contract.json",
        "workflowRef": "workflow:workset-item",
        "workflowRevision": "task-revision-a",
        "terminalNodeId": "terminal_reward",
        "terminalEvidenceKinds": [
            "provider_execution_result",
            "deterministic_verifier_result",
            "reward_vector",
            "item_settlement",
        ],
        "checkpointBoundary": "item_settlement",
        "sourceBindings": [
            {"ref": "runtime:task", "sha256": "sha256:" + "a" * 64},
            {"ref": "runtime:reward", "sha256": "sha256:" + "b" * 64},
        ],
        "authorityEffect": "none",
    }


class PhaseCompletionProjectionTests(unittest.TestCase):
    def test_projects_route_contract(self):
        result = MODULE.resolve(base())
        self.assertEqual(result["status"], "ready")
        self.assertEqual(len(result["contractDigest"]), 71)
        self.assertTrue(result["stopConditionRef"].endswith("#stop-condition"))

    def test_order_is_normalized_without_mutating_input(self):
        value = base()
        value["sourceBindings"].reverse()
        value["terminalEvidenceKinds"].reverse()
        original = copy.deepcopy(value)
        self.assertEqual(MODULE.resolve(value), MODULE.resolve(base()))
        self.assertEqual(value, original)

    def test_settlement_evidence_is_required(self):
        value = base()
        value["terminalEvidenceKinds"].remove("item_settlement")
        with self.assertRaisesRegex(ValueError, "include item_settlement"):
            MODULE.resolve(value)

    def test_authority_effect_is_rejected(self):
        value = base()
        value["authorityEffect"] = "execute"
        with self.assertRaisesRegex(ValueError, "authority-neutral"):
            MODULE.resolve(value)

    def test_duplicate_source_ref_is_rejected(self):
        value = base()
        value["sourceBindings"].append(dict(value["sourceBindings"][0]))
        with self.assertRaisesRegex(ValueError, "duplicate refs"):
            MODULE.resolve(value)


if __name__ == "__main__":
    unittest.main()
