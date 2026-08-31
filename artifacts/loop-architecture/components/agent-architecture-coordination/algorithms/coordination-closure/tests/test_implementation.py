"""Executable requirements for the agent coordination closure engine."""

import copy
import importlib.util
import pathlib
import unittest


UNIT = pathlib.Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("coordination_closure", UNIT / "implementation.py")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def policy(**overrides):
    value = {
        "requiredParticipantIds": ["a", "b"],
        "terminalPacketStates": ["completed", "held"],
        "settledStates": ["settled", "retained"],
        "timeoutAction": "hold",
        "agreement": {
            "mechanism": "all_required",
            "minimumApprovals": 2,
            "ownerDecisionRecorded": False,
            "mediationDecisionRecorded": False,
            "revisionDisposition": "none",
        },
    }
    value.update(overrides)
    return value


def participant(participant_id, **overrides):
    value = {
        "participantId": participant_id,
        "deliveryAcknowledged": True,
        "packetState": "completed",
        "settlementState": "settled",
        "agreementDecision": "approve",
        "timedOut": False,
        "dissent": None,
    }
    value.update(overrides)
    return value


def topology_binding(**overrides):
    value = {
        "workflowPatternId": "pipeline",
        "coordinationPolicyRef": "coordination:pipeline",
        "selectedAgentArchitectureRef": "architecture:a",
        "selectedAgentSwarmRef": "swarm:a",
        "swarmAgentArchitectureRef": "architecture:a",
        "swarmWorkflowPatternBindings": [
            {"patternId": "pipeline", "compatibleModes": ["loop"], "coordinationPolicyRef": "coordination:pipeline"}
        ],
        "targetScope": "effective_primary",
        "routeDecisionSha256": "b" * 64,
        "topologySelectionDecisionSha256": "a" * 64,
    }
    value.update(overrides)
    return value


def plan_decision(revision="c1", **overrides):
    value = {
        "kind": "agent-coordination-plan-decision/v1",
        "requestRevision": revision,
        "status": "ready",
        "targetScope": "effective_primary",
        "routeDecisionSha256": "b" * 64,
        "topologySelectionDecisionSha256": "a" * 64,
        "coordinationPlan": {
            "selectedMode": "loop",
            "workflowPatternId": "pipeline",
            "coordinationPolicyRef": "coordination:pipeline",
            "agentArchitectureRef": "architecture:a",
            "agentSwarmRef": "swarm:a",
            "targetScope": "effective_primary",
            "routeDecisionSha256": "b" * 64,
            "topologySelectionDecisionSha256": "a" * 64,
        },
        "reasonCodes": [],
        "authorityEffect": "none",
    }
    value.update(overrides)
    return value


class CoordinationClosureTests(unittest.TestCase):
    def test_closes_only_after_ack_agreement_terminal_packet_and_settlement(self):
        payload = {"coordinationRevision": "c1", "topologyBinding": topology_binding(), "coordinationPlanDecision": plan_decision(), "policy": policy(), "participants": [participant("b"), participant("a")]}
        self.assertEqual(MODULE.resolve(payload)["status"], "closed")

    def test_preserves_dissent_and_holds_incomplete_agreement(self):
        payload = {"coordinationRevision": "c2", "topologyBinding": topology_binding(), "coordinationPlanDecision": plan_decision("c2"), "policy": policy(), "participants": [participant("a"), participant("b", agreementDecision="object", dissent="criteria mismatch")]}
        result = MODULE.resolve(payload)
        self.assertEqual(result["status"], "hold")
        self.assertEqual(result["dissent"], [{"participantId": "b", "statement": "criteria mismatch"}])

    def test_participant_order_is_irrelevant_and_input_is_immutable(self):
        participants = [participant("a"), participant("b")]
        payload = {"coordinationRevision": "c3", "topologyBinding": topology_binding(), "coordinationPlanDecision": plan_decision("c3"), "policy": policy(), "participants": participants}
        before = copy.deepcopy(payload)
        reordered = {**payload, "participants": list(reversed(participants))}
        self.assertEqual(MODULE.resolve(payload), MODULE.resolve(reordered))
        self.assertEqual(payload, before)

    def test_duplicate_participant_is_rejected(self):
        payload = {"coordinationRevision": "c4", "topologyBinding": topology_binding(), "coordinationPlanDecision": plan_decision("c4"), "policy": policy(), "participants": [participant("a"), participant("a")]}
        with self.assertRaisesRegex(ValueError, "participantId values must be unique"):
            MODULE.resolve(payload)

    def test_holds_when_swarm_does_not_support_selected_coordination_policy(self):
        payload = {
            "coordinationRevision": "c5",
            "topologyBinding": topology_binding(
                swarmWorkflowPatternBindings=[
                    {"patternId": "pipeline", "compatibleModes": ["loop"], "coordinationPolicyRef": "coordination:other"}
                ]
            ),
            "coordinationPlanDecision": plan_decision("c5"),
            "policy": policy(),
            "participants": [participant("a"), participant("b")],
        }
        result = MODULE.resolve(payload)
        self.assertEqual(result["status"], "hold")
        self.assertFalse(result["topologyBindingValidated"])
        self.assertIn(
            "swarm_workflow_policy_binding_mismatch", result["topologyBindingReasonCodes"]
        )

    def test_holds_when_selected_mode_is_not_bound_to_pattern(self):
        payload = {
            "coordinationRevision": "c6",
            "topologyBinding": topology_binding(
                swarmWorkflowPatternBindings=[
                    {"patternId": "pipeline", "compatibleModes": ["orchestration"], "coordinationPolicyRef": "coordination:pipeline"}
                ]
            ),
            "coordinationPlanDecision": plan_decision("c6"),
            "policy": policy(),
            "participants": [participant("a"), participant("b")],
        }
        result = MODULE.resolve(payload)
        self.assertEqual(result["status"], "hold")
        self.assertIn("swarm_workflow_mode_binding_mismatch", result["topologyBindingReasonCodes"])

    def test_architecture_only_closes_without_swarm_compatibility_fields(self):
        payload = {
            "coordinationRevision": "c6",
            "topologyBinding": topology_binding(
                selectedAgentSwarmRef=None,
                swarmAgentArchitectureRef=None,
                swarmWorkflowPatternBindings=[],
            ),
            "coordinationPlanDecision": plan_decision(
                "c6",
                coordinationPlan={
                    "selectedMode": "loop",
                    "workflowPatternId": "pipeline",
                    "coordinationPolicyRef": "coordination:pipeline",
                    "agentArchitectureRef": "architecture:a",
                    "agentSwarmRef": None,
                    "targetScope": "effective_primary",
                    "routeDecisionSha256": "b" * 64,
                    "topologySelectionDecisionSha256": "a" * 64,
                },
            ),
            "policy": policy(),
            "participants": [participant("a"), participant("b")],
        }
        result = MODULE.resolve(payload)
        self.assertEqual(result["status"], "closed")
        self.assertTrue(result["topologyBindingValidated"])
        self.assertIsNone(result["agentSwarmRef"])

    def test_timed_out_terminal_participant_cannot_close(self):
        payload = {
            "coordinationRevision": "c7",
            "topologyBinding": topology_binding(),
            "coordinationPlanDecision": plan_decision("c7"),
            "policy": policy(),
            "participants": [participant("a", timedOut=True), participant("b")],
        }
        result = MODULE.resolve(payload)
        self.assertEqual(result["status"], "hold")
        self.assertIn("participant_timed_out", result["reasonCodes"])

    def test_stale_coordination_plan_cannot_close(self):
        payload = {
            "coordinationRevision": "c8",
            "topologyBinding": topology_binding(),
            "coordinationPlanDecision": plan_decision("stale"),
            "policy": policy(),
            "participants": [participant("a"), participant("b")],
        }
        result = MODULE.resolve(payload)
        self.assertEqual(result["status"], "hold")
        self.assertIn("coordination_plan_binding_invalid", result["reasonCodes"])


if __name__ == "__main__":
    unittest.main()
