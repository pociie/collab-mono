import importlib.util
import pathlib
import unittest


PATH = pathlib.Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("swarm_agreement", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def base(mechanism="quorum_with_veto"):
    value = {
        "requestRevision": "r1",
        "binding": {
            "agentSwarmRef": "swarm:a",
            "workflowPatternId": "fan_out_fan_in",
            "coordinationPolicyRef": "policy:fan-in",
            "patternAgreementMechanism": mechanism,
        },
        "agreementPolicy": {
            "mechanism": mechanism,
            "participantRoleIds": ["coordinator", "author", "validator"],
            "requiredRoleIds": ["coordinator", "validator"],
            "decisionOwnerRoleId": "coordinator",
            "minimumApprovals": 2 if mechanism == "quorum_with_veto" else 0,
            "vetoRoleIds": ["validator"],
            "abstentionPolicy": "hold_required",
            "evidenceRequired": True,
            "dissentDisposition": "preserve",
            "timeoutDisposition": "hold",
        },
        "activeRoleIds": ["coordinator", "author", "validator"],
        "participants": [
            {"roleId": "coordinator", "decision": "approve", "evidenceRefs": ["e:1"], "timedOut": False, "dissent": None},
            {"roleId": "author", "decision": "approve", "evidenceRefs": ["e:2"], "timedOut": False, "dissent": None},
            {"roleId": "validator", "decision": "approve", "evidenceRefs": ["e:3"], "timedOut": False, "dissent": None},
        ],
        "round": {"ordinal": 1, "maximumRounds": 2, "repeatedFingerprint": False},
    }
    value["binding"]["agreementPolicySha256"] = MODULE._agreement_policy_sha256(
        value["agreementPolicy"]
    )
    return value


def resolve(value):
    value["binding"]["agreementPolicySha256"] = MODULE._agreement_policy_sha256(
        value["agreementPolicy"]
    )
    return MODULE.resolve(value)


class SwarmAgreementTests(unittest.TestCase):
    def test_quorum_agrees(self):
        result = resolve(base())
        self.assertEqual(result["status"], "agreed")
        self.assertEqual(result["nextAction"], "aggregate")

    def test_authorized_veto_is_preserved(self):
        value = base()
        value["participants"][2]["decision"] = "veto"
        value["participants"][2]["dissent"] = "unsafe evidence"
        result = resolve(value)
        self.assertEqual(result["status"], "hold")
        self.assertEqual(result["vetoRoleIds"], ["validator"])
        self.assertEqual(result["dissent"][0]["roleId"], "validator")

    def test_unauthorized_veto_fails_closed(self):
        value = base()
        value["participants"][1]["decision"] = "veto"
        self.assertIn("unauthorized_veto", resolve(value)["reasonCodes"])

    def test_evidence_adjudication_requires_owner_evidence(self):
        value = base("evidence_adjudication")
        value["participants"][0]["evidenceRefs"] = []
        result = resolve(value)
        self.assertEqual(result["status"], "hold")
        self.assertIn("decision_evidence_missing", result["reasonCodes"])

    def test_timeout_routes_only_to_declared_disposition(self):
        value = base()
        value["agreementPolicy"]["timeoutDisposition"] = "route_to_hitl"
        value["participants"][2]["timedOut"] = True
        result = resolve(value)
        self.assertEqual(result["status"], "escalate")
        self.assertEqual(result["nextAction"], "route_to_hitl")
        self.assertFalse(result["agreementSatisfied"])

    def test_consent_does_not_turn_rejection_into_agreement(self):
        value = base("consent_no_material_objection")
        value["participants"][2]["decision"] = "reject"
        result = resolve(value)
        self.assertEqual(result["status"], "rejected")
        self.assertIn("participant_rejection", result["reasonCodes"])

    def test_duplicate_participant_is_typed(self):
        value = base()
        value["participants"].append(value["participants"][0].copy())
        with self.assertRaisesRegex(ValueError, "participant role ids must be unique"):
            MODULE.resolve(value)

    def test_stale_policy_projection_holds(self):
        value = base()
        value["agreementPolicy"]["minimumApprovals"] = 1
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "hold")
        self.assertIn("agreement_policy_digest_mismatch", result["reasonCodes"])

    def test_declared_dissent_review_blocks_aggregation(self):
        value = base("owner_decides_after_advice")
        value["agreementPolicy"]["dissentDisposition"] = "route_to_independent_review"
        value["participants"][1]["dissent"] = "independent view required"
        result = resolve(value)
        self.assertEqual(result["status"], "hold")
        self.assertEqual(result["nextAction"], "independent_review")


if __name__ == "__main__":
    unittest.main()
