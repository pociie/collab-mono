import copy
import importlib.util
import unittest
from pathlib import Path


PATH = Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("swarm_operation_evidence", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


PLAN = "sha256:" + "1" * 64
PHASE = "sha256:" + "2" * 64


def request():
    return {
        "requestRevision": "request-1",
        "selectedMode": "orchestration",
        "planAdmissionDecision": {
            "kind": "execution-plan-admission-decision/v1",
            "requestRevision": "request-1",
            "selectedMode": "orchestration",
            "status": "ready",
            "planRef": "docs/plan/example/00-roadmap.md",
            "planDigest": PLAN,
            "phaseRef": "docs/plan/example/phases/10-phase.md",
            "phaseDigest": PHASE,
            "authorityEffect": "none",
        },
        "phaseDomainExpertiseDecision": {
            "kind": "phase-domain-expertise-decision/v1",
            "requestRevision": "request-1",
            "selectedMode": "orchestration",
            "status": "ready",
            "planDigest": PLAN,
            "phaseDigest": PHASE,
            "contributionBindings": [
                {
                    "contributionId": "contribution:a",
                    "ownerRoleId": "role:a",
                    "validatorRoleId": "role:validator",
                    "expectedArtifactKinds": ["finding/v1"],
                    "independentValidationRequired": True,
                },
                {
                    "contributionId": "contribution:b",
                    "ownerRoleId": "role:b",
                    "validatorRoleId": "role:validator",
                    "expectedArtifactKinds": ["decision/v1"],
                    "independentValidationRequired": True,
                },
            ],
            "expertRoleBindings": [
                {"roleId": "role:a"},
                {"roleId": "role:b"},
                {"roleId": "role:validator"},
            ],
            "aggregatorRoleId": "role:b",
            "authorityEffect": "none",
        },
        "topologySelectionDecision": {
            "kind": "agent-execution-topology-selection-decision/v1",
            "requestRevision": "request-1",
            "selectedMode": "orchestration",
            "topologyRequirement": "architecture_and_swarm",
            "workflowPatternId": "fan_out_fan_in",
            "status": "selected",
            "selectedAgentArchitectureRef": "artifacts/agents/example-architecture.json",
            "selectedAgentSwarmRef": "artifacts/agent-swarms/example-swarm.json",
            "authorityEffect": "none",
        },
        "coordinationPlanDecision": {
            "kind": "agent-coordination-plan-decision/v1",
            "requestRevision": "request-1",
            "status": "ready",
            "authorityEffect": "none",
        },
        "participants": [
            {
                "memberId": "member:a",
                "roleId": "role:a",
                "subjectRef": "subject:a",
                "activationAcknowledged": True,
                "activationReceiptRef": "receipt:activation:a",
                "settlementState": "settled",
                "settlementEvidenceRef": "receipt:settlement:a",
            },
            {
                "memberId": "member:b",
                "roleId": "role:b",
                "subjectRef": "subject:b",
                "activationAcknowledged": True,
                "activationReceiptRef": "receipt:activation:b",
                "settlementState": "settled",
                "settlementEvidenceRef": "receipt:settlement:b",
            },
            {
                "memberId": "member:validator",
                "roleId": "role:validator",
                "subjectRef": "subject:validator",
                "activationAcknowledged": True,
                "activationReceiptRef": "receipt:activation:validator",
                "settlementState": "settled",
                "settlementEvidenceRef": "receipt:settlement:validator",
            },
        ],
        "contributionPackets": [
            {
                "contributionId": "contribution:a",
                "memberId": "member:a",
                "roleId": "role:a",
                "planDigest": PLAN,
                "phaseDigest": PHASE,
                "artifactRef": "artifact:finding:a",
                "artifactDigest": "sha256:" + "3" * 64,
                "artifactKind": "finding/v1",
                "evidenceRefs": ["evidence:a"],
                "deliveryReceiptRef": "receipt:delivery:a",
                "status": "delivered",
            },
            {
                "contributionId": "contribution:b",
                "memberId": "member:b",
                "roleId": "role:b",
                "planDigest": PLAN,
                "phaseDigest": PHASE,
                "artifactRef": "artifact:decision:b",
                "artifactDigest": "sha256:" + "4" * 64,
                "artifactKind": "decision/v1",
                "evidenceRefs": ["evidence:b"],
                "deliveryReceiptRef": "receipt:delivery:b",
                "status": "delivered",
            },
        ],
        "validationRecords": [
            {
                "contributionId": "contribution:a",
                "validatorMemberId": "member:validator",
                "status": "accepted",
                "evidenceRefs": ["validation:a"],
                "dissentStatus": "none",
            },
            {
                "contributionId": "contribution:b",
                "validatorMemberId": "member:validator",
                "status": "accepted",
                "evidenceRefs": ["validation:b"],
                "dissentStatus": "resolved",
            },
        ],
        "communicationReceipts": [
            {
                "receiptRef": "receipt:communication:a-to-b",
                "senderMemberId": "member:a",
                "receiverMemberId": "member:b",
                "triggerRef": "trigger:contribution-delivered",
                "payloadArtifactRef": "artifact:finding:a",
                "acknowledgementRef": "ack:b:a",
                "status": "acknowledged",
            }
        ],
        "aggregation": {
            "aggregatorMemberId": "member:b",
            "status": "complete",
            "artifactRef": "artifact:aggregate",
            "artifactDigest": "sha256:" + "5" * 64,
            "evidenceRefs": ["evidence:fan-in"],
        },
    }


class Tests(unittest.TestCase):
    def test_complete_operation_emits_receipt(self):
        result = MODULE.resolve(request())
        self.assertEqual(result["status"], "ready")
        self.assertEqual(result["operationReceipt"]["actualMemberCount"], 3)
        self.assertEqual(
            result["operationReceipt"]["completedContributionIds"],
            ["contribution:a", "contribution:b"],
        )

    def test_selection_without_operation_does_not_complete(self):
        value = request()
        value["contributionPackets"] = []
        value["validationRecords"] = []
        value["communicationReceipts"] = []
        value["aggregation"]["status"] = "incomplete"
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "hold")
        self.assertIsNone(result["operationReceipt"])
        self.assertIn("contribution_packet_missing:contribution:a", result["blockers"])

    def test_message_without_required_artifact_packet_holds(self):
        value = request()
        value["contributionPackets"] = [value["contributionPackets"][1]]
        result = MODULE.resolve(value)
        self.assertIn("contribution_packet_missing:contribution:a", result["blockers"])

    def test_stale_plan_packet_holds(self):
        value = request()
        value["contributionPackets"][0]["phaseDigest"] = "sha256:" + "9" * 64
        result = MODULE.resolve(value)
        self.assertIn("contribution_packet_plan_or_phase_stale:contribution:a", result["blockers"])

    def test_unresolved_dissent_holds(self):
        value = request()
        value["validationRecords"][0]["dissentStatus"] = "unresolved"
        result = MODULE.resolve(value)
        self.assertIn("contribution_dissent_unresolved:contribution:a", result["blockers"])

    def test_unsettled_member_holds(self):
        value = request()
        value["participants"][0]["settlementState"] = "unsettled"
        result = MODULE.resolve(value)
        self.assertIn("required_member_unsettled:member:a", result["blockers"])

    def test_missing_swarm_selection_holds(self):
        value = request()
        value["topologySelectionDecision"]["selectedAgentSwarmRef"] = None
        result = MODULE.resolve(value)
        self.assertIn("agent_swarm_selection_missing", result["blockers"])

    def test_input_is_not_mutated(self):
        value = request()
        before = copy.deepcopy(value)
        MODULE.resolve(value)
        self.assertEqual(value, before)

    def test_collection_order_does_not_change_decision(self):
        value = request()
        reordered = copy.deepcopy(value)
        reordered["participants"].reverse()
        reordered["contributionPackets"].reverse()
        reordered["validationRecords"].reverse()
        reordered["communicationReceipts"].reverse()
        self.assertEqual(MODULE.resolve(value), MODULE.resolve(reordered))


if __name__ == "__main__":
    unittest.main()
