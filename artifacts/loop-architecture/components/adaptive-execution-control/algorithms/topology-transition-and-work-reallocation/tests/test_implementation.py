import importlib.util
import pathlib
import unittest


PATH = pathlib.Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("transition", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def topology(prefix):
    return {"agentArchitectureRef": f"architecture:{prefix}", "agentSwarmRef": f"swarm:{prefix}", "workflowPatternId": "pipeline", "coordinationPolicyRef": "policy:pipeline"}


def qualification(revision="r2"):
    return {
        "qualificationRevision": revision,
        "architectureDescriptorDigest": "sha256:" + "a" * 64,
        "architectureQualificationReceiptDigest": "sha256:" + "b" * 64,
        "swarmDescriptorDigest": "sha256:" + "c" * 64,
        "swarmQualificationReceiptDigest": "sha256:" + "d" * 64,
        "operationCapabilityEvidenceDigests": ["sha256:" + "e" * 64],
    }


def base():
    proposed = topology("new")
    proposed.update({"swarmAgentArchitectureRef": "architecture:new", "compatiblePatternIds": ["pipeline"], "coordinationPolicyRefs": ["policy:pipeline"]})
    return {
        "requestRevision": "r2", "triggerFingerprint": "new", "priorTriggerFingerprint": "old", "materialChanges": ["capability"],
        "currentTopology": topology("old"), "proposedTopology": proposed,
        "qualificationEvidence": qualification(),
        "transitionPreconditions": {"priorTopologyDisposition": "settled", "effectOwnerKnown": True, "workflowRevisionStable": True},
        "workItems": [{"id": "w", "state": "pending", "releasable": True, "currentRoleId": None, "requiredCapabilities": ["research"], "forbiddenRoleIds": [], "exclusiveResourceRef": None}],
        "roles": [{"roleId": "researcher", "agentArchitectureRef": "architecture:new", "agentSwarmRef": "swarm:new", "capabilities": ["research"], "available": True, "qualified": True, "capacity": 1}],
    }


class TransitionTests(unittest.TestCase):
    def test_matching_is_ready(self):
        self.assertEqual(MODULE.resolve(base())["status"], "ready")

    def test_unchanged_fingerprint_is_suppressed(self):
        value = base()
        value["priorTriggerFingerprint"] = "new"
        self.assertEqual(MODULE.resolve(value)["status"], "no_change")

    def test_negative_capacity_is_rejected(self):
        value = base()
        value["roles"][0]["capacity"] = -1
        with self.assertRaisesRegex(ValueError, "capacity must be a non-negative integer"):
            MODULE.resolve(value)

    def test_quality_obligations_follow_reassigned_work(self):
        value = base()
        value["workItems"][0]["obligationRefs"] = [
            "memory:quality-amendment:r2",
            "evidence:rubric:validation-depth",
        ]
        decision = MODULE.resolve(value)
        self.assertEqual(
            sorted(value["workItems"][0]["obligationRefs"]),
            decision["reassignments"][0]["obligationRefs"],
        )

    def test_revision_mismatched_qualification_evidence_holds(self):
        value = base()
        value["qualificationEvidence"]["qualificationRevision"] = "r1"
        decision = MODULE.resolve(value)
        self.assertEqual(decision["status"], "hold")
        self.assertIn("qualification_revision_mismatch", decision["reasonCodes"])

    def test_invalid_qualification_digest_is_rejected(self):
        value = base()
        value["qualificationEvidence"]["swarmDescriptorDigest"] = "sha256:short"
        with self.assertRaisesRegex(ValueError, "swarmDescriptorDigest must be a sha256 digest"):
            MODULE.resolve(value)


if __name__ == "__main__":
    unittest.main()
