"""Executable requirements for the adaptive execution-control decision engine."""

import copy
import importlib.util
import pathlib
import unittest


UNIT = pathlib.Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("material_change_reassessment", UNIT / "implementation.py")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


OWNERS = [
    {"path": "routing.effect", "componentId": "execution-routing"},
    {"path": "reasoning.obligations", "componentId": "mode-reasoning-control"},
    {"path": "reuse.selected", "componentId": "artifact-reuse-resolution"},
    {"path": "topology.requirement", "componentId": "execution-topology-requirement"},
    {"path": "workflow.dependencies", "componentId": "agentic-architecture"},
    {"path": "topology.pair", "componentId": "agent-execution-topology-selection"},
    {"path": "coordination.swarm", "componentId": "agent-architecture-coordination"},
    {"path": "workflow.frontier", "componentId": "workflow-execution-coordination"},
]


def payload(previous, current, previous_blocker=None, current_blocker=None):
    return {
        "previousRevision": "revision-1",
        "currentRevision": "revision-2",
        "previousFacts": previous,
        "currentFacts": current,
        "materialPathOwners": OWNERS,
        "previousBlockerFingerprint": previous_blocker,
        "currentBlockerFingerprint": current_blocker,
    }


class MaterialChangeTests(unittest.TestCase):
    def test_reasoning_and_topology_requirement_have_native_earliest_owners(self):
        previous = {
            "reasoning": {"obligations": ["verify"]},
            "topology": {"requirement": "none", "pair": None},
        }
        current = {
            "reasoning": {"obligations": ["research", "verify"]},
            "topology": {"requirement": "architecture_only", "pair": "a"},
        }
        result = MODULE.resolve(payload(previous, current))
        self.assertEqual(result["resumeComponentId"], "mode-reasoning-control")

    def test_resumes_from_artifact_reuse_before_workflow_and_topology(self):
        previous = {
            "reuse": {"selected": ["loop:a"]},
            "workflow": {"dependencies": "ordered"},
            "topology": {"pair": "a"},
        }
        current = {
            "reuse": {"selected": ["loop:b"]},
            "workflow": {"dependencies": "parallel"},
            "topology": {"pair": "b"},
        }
        result = MODULE.resolve(payload(previous, current))
        self.assertEqual(result["resumeComponentId"], "artifact-reuse-resolution")

    def test_resumes_from_earliest_changed_component(self):
        previous = {"routing": {"effect": "none"}, "workflow": {"dependencies": "ordered"}, "coordination": {"swarm": "s1"}}
        current = {"routing": {"effect": "local_mutation"}, "workflow": {"dependencies": "independent"}, "coordination": {"swarm": "s1"}}
        result = MODULE.resolve(payload(previous, current))
        self.assertEqual(result["status"], "reassess")
        self.assertEqual(result["resumeComponentId"], "execution-routing")

    def test_unchanged_blocker_holds_without_retry(self):
        facts = {"routing": {"effect": "none"}, "workflow": {"dependencies": "ordered"}, "coordination": {"swarm": "s1"}}
        result = MODULE.resolve(payload(facts, copy.deepcopy(facts), "blocker-a", "blocker-a"))
        self.assertEqual(result["status"], "hold")
        self.assertEqual(result["reasonCodes"], ["repeated_unchanged_blocker"])

    def test_workflow_frontier_change_resumes_at_workflow_owner(self):
        previous = {"workflow": {"frontier": ["node-a"]}}
        current = {"workflow": {"frontier": ["node-b"]}}
        result = MODULE.resolve(payload(previous, current))
        self.assertEqual(result["resumeComponentId"], "workflow-execution-coordination")

    def test_inflight_requirement_and_phase_contract_change_return_to_routing(self):
        previous = {
            "requirements": {"scopeDecisionDigest": "scope-a"},
            "plan": {"activePhaseContractDigest": "phase-a"},
            "reasoning": {"envelopeDigest": "envelope-a"},
        }
        current = {
            "requirements": {"scopeDecisionDigest": "scope-b"},
            "plan": {"activePhaseContractDigest": "phase-b"},
            "reasoning": {"envelopeDigest": "envelope-a"},
        }
        result = MODULE.resolve(payload(previous, current))
        self.assertEqual(result["resumeComponentId"], "execution-routing")
        self.assertEqual(
            result["changedMaterialPaths"],
            ["plan.activePhaseContractDigest", "requirements.scopeDecisionDigest"],
        )

    def test_native_material_path_owner_cannot_be_reassigned(self):
        value = payload({}, {})
        value["materialPathOwners"] = OWNERS + [{
            "path": "plan.activePhaseContractDigest",
            "componentId": "adaptive-execution-control",
        }]
        with self.assertRaisesRegex(ValueError, "native material path owner cannot be overridden"):
            MODULE.resolve(value)

    def test_context_projection_change_returns_to_mode_reasoning_owner(self):
        previous = {"context": {"projectionDigest": "projection-a"}}
        current = {"context": {"projectionDigest": "projection-b"}}
        result = MODULE.resolve(payload(previous, current))
        self.assertEqual(result["resumeComponentId"], "mode-reasoning-control")

    def test_path_order_is_irrelevant_and_input_is_immutable(self):
        previous = {"routing": {"effect": "none"}, "workflow": {"dependencies": "ordered"}, "coordination": {"swarm": "s1"}}
        current = {"routing": {"effect": "none"}, "workflow": {"dependencies": "independent"}, "coordination": {"swarm": "s2"}}
        value = payload(previous, current)
        before = copy.deepcopy(value)
        reordered = {**value, "materialPathOwners": list(reversed(OWNERS))}
        self.assertEqual(MODULE.resolve(value), MODULE.resolve(reordered))
        self.assertEqual(value, before)

    def test_same_revision_is_rejected(self):
        value = payload({}, {})
        value["currentRevision"] = value["previousRevision"]
        with self.assertRaisesRegex(ValueError, "currentRevision must differ from previousRevision"):
            MODULE.resolve(value)


if __name__ == "__main__":
    unittest.main()
