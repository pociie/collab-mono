import importlib.util
import pathlib
import unittest


PATH = pathlib.Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("workflow_frontier", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
SHA_A = "a" * 64
SHA_B = "b" * 64
SHA_C = "c" * 64
SHA_D = "d" * 64


def no_topology(node_id):
    return {
        "nodeId": node_id,
        "status": "not_required",
        "topologyRequirement": "none",
        "targetScope": "effective_primary",
        "routeDecisionSha256": SHA_A,
        "topologyRequirementDecisionSha256": SHA_B,
        "topologySelectionDecisionSha256": None,
        "coordinationPlanDecisionSha256": None,
        "operationState": "not_required",
        "operationQualificationEvidenceRefs": [],
    }


def ready_topology(node_id):
    return {
        "nodeId": node_id,
        "status": "ready",
        "topologyRequirement": "architecture_only",
        "targetScope": "effective_primary",
        "routeDecisionSha256": SHA_A,
        "topologyRequirementDecisionSha256": SHA_B,
        "topologySelectionDecisionSha256": SHA_C,
        "coordinationPlanDecisionSha256": SHA_D,
        "operationState": "qualified",
        "operationQualificationEvidenceRefs": ["memory:qualification:a"],
    }


def base():
    return {
        "workflowRef": "workflow:a",
        "workflowRevision": "1",
        "nodes": [
            {"id": "a", "predecessorIds": [], "required": True},
            {"id": "b", "predecessorIds": ["a"], "required": True},
        ],
        "entryNodeIds": ["a"],
        "terminalNodeIds": ["b"],
        "joins": [],
        "observations": [
            {"nodeId": "a", "state": "completed", "outputReady": True, "settled": True},
            {"nodeId": "b", "state": "not_started", "outputReady": False, "settled": False},
        ],
        "topologyBindings": [
            no_topology("a"),
            ready_topology("b"),
        ],
    }


class WorkflowFrontierTests(unittest.TestCase):
    def test_successor_is_ready(self):
        self.assertEqual(MODULE.resolve(base())["readyNodeIds"], ["b"])

    def test_topology_hold_fails_closed(self):
        value = base()
        value["topologyBindings"][1]["status"] = "hold"
        value["topologyBindings"][1]["operationState"] = "held"
        self.assertEqual(MODULE.resolve(value)["status"], "hold")

    def test_cycle_is_rejected(self):
        value = base()
        value["nodes"][0]["predecessorIds"] = ["b"]
        with self.assertRaisesRegex(ValueError, "Workflow graph must be acyclic"):
            MODULE.resolve(value)

    def test_ready_without_selection_receipt_is_rejected(self):
        value = base()
        value["topologyBindings"][1]["topologySelectionDecisionSha256"] = None
        with self.assertRaisesRegex(ValueError, "selected and qualified operation receipts"):
            MODULE.resolve(value)

    def test_delegated_none_receipt_can_be_ready_without_topology(self):
        value = base()
        value["topologyBindings"][1] = no_topology("b")
        self.assertEqual(MODULE.resolve(value)["readyNodeIds"], ["b"])


if __name__ == "__main__":
    unittest.main()
