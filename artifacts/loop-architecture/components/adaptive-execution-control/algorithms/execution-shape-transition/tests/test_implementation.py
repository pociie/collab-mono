#!/usr/bin/env python3
"""Focused tests for mode and execution-shape transitions."""

import copy
import importlib.util
import unittest
from pathlib import Path


PATH = Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("execution_shape_transition", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC and SPEC.loader
SPEC.loader.exec_module(MODULE)


def shape(mode, requirement="none", suffix="a"):
    populated = requirement != "none"
    swarm = requirement == "architecture_and_swarm"
    return {
        "selectedMode": mode,
        "topologyRequirement": requirement,
        "workflowPatternRef": f"workflow:{suffix}" if populated else None,
        "agentArchitectureRef": f"architecture:{suffix}" if populated else None,
        "agentSwarmRef": f"swarm:{suffix}" if swarm else None,
        "coordinationPolicyRef": f"coordination:{suffix}" if populated else None,
    }


def qualification(revision="shape-r2", swarm=True):
    return {
        "qualificationRevision": revision,
        "architectureDescriptorDigest": "sha256:" + "a" * 64,
        "architectureQualificationReceiptDigest": "sha256:" + "b" * 64,
        "swarmDescriptorDigest": "sha256:" + "c" * 64 if swarm else None,
        "swarmQualificationReceiptDigest": "sha256:" + "d" * 64 if swarm else None,
        "operationCapabilityEvidenceDigests": ["sha256:" + "e" * 64],
    }


def payload():
    return {
        "requestRevision": "shape-r2",
        "triggerFingerprint": "fp-r2",
        "priorTriggerFingerprint": "fp-r1",
        "materialChanges": ["multiple_independent_contributions"],
        "allowedModeTransitionTargets": ["orchestration", "session_control"],
        "currentShape": shape("loop", "architecture_only", "loop"),
        "proposedShape": shape("orchestration", "architecture_and_swarm", "orchestration"),
        "qualificationEvidence": qualification(),
        "transitionPreconditions": {
            "priorShapeDisposition": "settled",
            "effectOwnerKnown": True,
            "workflowRevisionStable": True,
            "architectureCandidateQualified": True,
            "swarmCandidateQualified": True,
            "allResourcesClassified": True,
        },
    }


class ExecutionShapeTransitionTests(unittest.TestCase):
    def test_promotes_loop_to_orchestration_and_routes_reallocation(self):
        result = MODULE.resolve(payload())
        self.assertEqual(result["status"], "ready")
        self.assertIn("selectedMode", result["changedDimensions"])
        self.assertTrue(result["nextAlgorithmRef"].endswith("topology-transition-and-work-reallocation/algorithm.json"))

    def test_architecture_only_transition_does_not_require_swarm(self):
        candidate = payload()
        candidate["currentShape"] = shape("single_task", "none")
        candidate["proposedShape"] = shape("single_task", "architecture_only", "validator")
        candidate["allowedModeTransitionTargets"] = ["single_task", "loop"]
        candidate["qualificationEvidence"] = qualification(swarm=False)
        result = MODULE.resolve(candidate)
        self.assertEqual(result["status"], "ready")
        self.assertIsNone(result["nextAlgorithmRef"])

    def test_holds_investigation_swarm_without_mode_promotion(self):
        candidate = payload()
        candidate["currentShape"] = shape("investigation", "none")
        candidate["proposedShape"] = shape("investigation", "architecture_and_swarm", "research")
        candidate["allowedModeTransitionTargets"] = ["single_task", "loop", "orchestration"]
        result = MODULE.resolve(candidate)
        self.assertEqual(result["status"], "hold")
        self.assertIn("proposed_investigation_swarm_requires_orchestration_transition", result["reasonCodes"])

    def test_is_repeatable_and_does_not_mutate_input(self):
        candidate = payload()
        before = copy.deepcopy(candidate)
        self.assertEqual(MODULE.resolve(candidate), MODULE.resolve(candidate))
        self.assertEqual(candidate, before)

    def test_holds_revision_mismatched_qualification_evidence(self):
        candidate = payload()
        candidate["qualificationEvidence"]["qualificationRevision"] = "shape-r1"
        result = MODULE.resolve(candidate)
        self.assertEqual(result["status"], "hold")
        self.assertIn("qualification_revision_mismatch", result["reasonCodes"])

    def test_holds_missing_swarm_qualification_evidence(self):
        candidate = payload()
        candidate["qualificationEvidence"]["swarmDescriptorDigest"] = None
        candidate["qualificationEvidence"]["swarmQualificationReceiptDigest"] = None
        result = MODULE.resolve(candidate)
        self.assertEqual(result["status"], "hold")
        self.assertIn("swarm_qualification_evidence_incomplete", result["reasonCodes"])

    def test_rejects_unknown_shape_key(self):
        candidate = payload()
        candidate["proposedShape"]["workerId"] = "runtime-state"
        with self.assertRaisesRegex(ValueError, "proposedShape has unknown keys: workerId"):
            MODULE.resolve(candidate)


if __name__ == "__main__":
    unittest.main()
