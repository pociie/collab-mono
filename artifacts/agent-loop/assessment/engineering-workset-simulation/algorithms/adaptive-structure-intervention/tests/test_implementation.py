import copy
import importlib.util
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("adaptive_structure_intervention", ROOT / "implementation.py")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
SHA_A = "sha256:" + "a" * 64
SHA_B = "sha256:" + "b" * 64
SHA_C = "sha256:" + "c" * 64
SHA_D = "sha256:" + "d" * 64


def request():
    return {
        "kind": "engineering-workset-structure-intervention-request/v1",
        "schemaVersion": 1,
        "requestRevision": "round-6",
        "subject": {
            "matrixUnitId": "loop-generator-validator-research",
            "mode": "loop",
            "workflowPatternId": "generator_validator",
            "agentArchitectureRef": "artifacts/agents/research/architectures/component-algorithm-research.pipeline.json",
            "agentSwarmRef": "artifacts/agent-swarms/research/component-algorithm-research/swarm.json",
            "topologyRequirement": "architecture_and_swarm",
            "identityDigest": SHA_A,
        },
        "controller": {
            "agentArchitectureRef": "artifacts/agents/evidence-governance/architectures/engineering-workset-simulation.pipeline.json",
            "identityDigest": SHA_B,
            "privateReasoningAccess": False,
        },
        "gap": {
            "observed": True,
            "classes": ["communication_gap"],
            "nativeOwnerRefs": ["artifacts/loop-architecture/components/agent-architecture-coordination/component.json"],
            "evidenceRefs": ["memory:round-6:observation"],
            "dissentRefs": [],
        },
        "candidate": {
            "status": "absent", "interventionKind": "none", "targetGapClasses": [],
            "ref": None, "digest": None, "sourceScope": "none", "managedFileRefs": [],
            "changedRepresentationKinds": [], "validatorState": "not_run", "validatorEvidenceRefs": [],
        },
        "resume": {
            "baselineFingerprint": SHA_C, "candidateFingerprint": None,
            "priorRejectedFingerprints": [], "interventionsUsed": 0, "maxInterventions": 2,
        },
    }


def candidate(value, validator="passed", fingerprint=SHA_D):
    value["candidate"] = {
        "status": "proposed", "interventionKind": "communication_contract",
        "targetGapClasses": ["communication_gap"], "ref": "memory:round-6:candidate",
        "digest": SHA_D, "sourceScope": "run_private",
        "managedFileRefs": ["memory:round-6:handoff"],
        "changedRepresentationKinds": ["typed_handoff"], "validatorState": validator,
        "validatorEvidenceRefs": ["memory:round-6:validation"] if validator == "passed" else [],
    }
    value["resume"]["candidateFingerprint"] = fingerprint
    return value


class Tests(unittest.TestCase):
    def test_gap_requests_run_private_candidate(self):
        self.assertEqual(MODULE.resolve(request())["status"], "propose_run_private")

    def test_validated_changed_candidate_resumes_subject(self):
        decision = MODULE.resolve(candidate(request()))
        self.assertEqual(decision["status"], "resume_changed")
        self.assertTrue(decision["subjectAutonomyPreserved"])

    def test_candidate_waits_for_independent_validation(self):
        self.assertEqual(MODULE.resolve(candidate(request(), "not_run"))["status"], "validate_candidate")

    def test_unchanged_fingerprint_stops(self):
        self.assertEqual(MODULE.resolve(candidate(request(), fingerprint=SHA_C))["status"], "stop_unchanged")

    def test_budget_exhaustion_stops_before_candidate(self):
        value = request()
        value["resume"]["interventionsUsed"] = 2
        self.assertEqual(MODULE.resolve(value)["status"], "stop_budget")

    def test_incompatible_control_kind_is_rejected(self):
        value = candidate(request())
        value["candidate"]["interventionKind"] = "environment_adapter"
        with self.assertRaisesRegex(ValueError, "incompatible"):
            MODULE.resolve(value)

    def test_controller_subject_identity_must_differ(self):
        value = request()
        value["controller"]["identityDigest"] = SHA_A
        with self.assertRaisesRegex(ValueError, "must differ"):
            MODULE.resolve(value)

    def test_no_gap_continues_autonomous_subject(self):
        value = request()
        value["gap"] = {"observed": False, "classes": [], "nativeOwnerRefs": [], "evidenceRefs": [], "dissentRefs": []}
        self.assertEqual(MODULE.resolve(value)["status"], "continue_subject")

    def test_input_is_immutable(self):
        value = request()
        before = copy.deepcopy(value)
        MODULE.resolve(value)
        self.assertEqual(value, before)


if __name__ == "__main__":
    unittest.main()
