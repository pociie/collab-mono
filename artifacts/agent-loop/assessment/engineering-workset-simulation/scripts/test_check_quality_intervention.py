import importlib.util
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


CHECKER = load("quality_checker", ROOT / "scripts/check_quality_intervention.py")
ALGORITHM = load("quality_algorithm", ROOT / "algorithms/observable-quality-intervention/implementation.py")
DIGEST = "sha256:" + "b" * 64


def request():
    return {
        "kind": "engineering-workset-quality-intervention-request/v1",
        "schemaVersion": 1,
        "requestRevision": "test-1",
        "checkpoint": "pre_execution",
        "trialFingerprint": DIGEST,
        "priorRejectedFingerprints": [],
        "route": {"status": "selected", "selectedMode": "single_task", "missingFacts": [], "conflictingFacts": []},
        "reasoning": {"requestedEffort": "low", "allowedEfforts": ["low"], "requiredObligations": [], "satisfiedObligations": []},
        "topology": {"requirement": "none", "workflowPatternRef": None, "agentArchitectureRef": None, "agentSwarmRef": None, "operationClaim": "none", "operationCapability": "not_required", "fallbackEligible": True, "operationEvidenceDigests": [], "operationReceiptDigest": None, "operationReceiptValidation": "not_required"},
        "criteria": [],
        "budget": {"revisionsUsed": 0, "maxRevisions": 1},
    }


class Tests(unittest.TestCase):
    def test_exact_decision_passes(self):
        value = request()
        self.assertEqual(CHECKER.check(value, ALGORITHM.resolve(value)), [])

    def test_changed_decision_fails(self):
        value = request()
        decision = ALGORITHM.resolve(value)
        decision["status"] = "hold"
        self.assertTrue(CHECKER.check(value, decision))


if __name__ == "__main__":
    unittest.main()
