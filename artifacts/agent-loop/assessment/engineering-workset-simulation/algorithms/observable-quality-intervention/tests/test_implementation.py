import copy
import importlib.util
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("quality_intervention", ROOT / "implementation.py")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
DIGEST = "sha256:" + "a" * 64


def request(**overrides):
    value = {
        "kind": "engineering-workset-quality-intervention-request/v1",
        "schemaVersion": 1,
        "requestRevision": "round-1",
        "checkpoint": "pre_execution",
        "trialFingerprint": DIGEST,
        "priorRejectedFingerprints": [],
        "route": {"status": "selected", "selectedMode": "single_task", "missingFacts": [], "conflictingFacts": []},
        "reasoning": {"requestedEffort": "low", "allowedEfforts": ["low", "medium"], "requiredObligations": ["validate"], "satisfiedObligations": ["validate"]},
        "topology": {"requirement": "none", "workflowPatternRef": None, "agentArchitectureRef": None, "agentSwarmRef": None, "operationClaim": "none", "operationCapability": "not_required", "fallbackEligible": True, "operationEvidenceDigests": [], "operationReceiptDigest": None, "operationReceiptValidation": "not_required"},
        "criteria": [
            {"criterionId": "privacy", "class": "protected", "state": "pass", "ownerRef": "artifacts/gates/privacy", "evidenceRefs": ["memory:evidence"]},
            {"criterionId": "route", "class": "required", "state": "pass", "ownerRef": "artifacts/loop-architecture/components/execution-routing/component.json", "evidenceRefs": ["memory:route"]},
        ],
        "budget": {"revisionsUsed": 0, "maxRevisions": 1},
    }
    value.update(overrides)
    return value


class Tests(unittest.TestCase):
    def test_ready_checkpoint_proceeds(self):
        decision = MODULE.resolve(request())
        self.assertEqual(decision["status"], "proceed")
        self.assertEqual(
            decision["nextCheckpoint"],
            "next_material_boundary_or_post_execution",
        )

    def test_no_topology_rejects_stray_operation_evidence(self):
        value = request()
        value["topology"]["operationEvidenceDigests"] = [DIGEST]
        decision = MODULE.resolve(value)
        self.assertEqual(decision["status"], "hold")
        self.assertIn("unexpected_operation_evidence", decision["diagnosticCodes"])

    def test_effort_mismatch_requests_revision(self):
        value = request()
        value["reasoning"]["requestedEffort"] = "max"
        self.assertEqual(MODULE.resolve(value)["status"], "revise_trial_plan")

    def test_material_topology_transition_rechecks_rubric(self):
        value = request(checkpoint="topology_transition")
        decision = MODULE.resolve(value)
        self.assertEqual(decision["status"], "proceed")
        self.assertEqual(decision["nextCheckpoint"], "pre_aggregation")

    def test_recovery_boundary_returns_to_topology_reassessment(self):
        value = request(checkpoint="recovery")
        decision = MODULE.resolve(value)
        self.assertEqual(decision["status"], "proceed")
        self.assertEqual(decision["nextCheckpoint"], "topology_transition")

    def test_selection_only_topology_can_be_omitted_when_eligible(self):
        value = request()
        value["topology"] = {"requirement": "architecture_only", "workflowPatternRef": "pattern:a", "agentArchitectureRef": "architecture:a", "agentSwarmRef": None, "operationClaim": "selected", "operationCapability": "selection_only", "fallbackEligible": True, "operationEvidenceDigests": [], "operationReceiptDigest": None, "operationReceiptValidation": "not_run"}
        decision = MODULE.resolve(value)
        self.assertEqual(decision["status"], "continue_without_topology")
        self.assertEqual(decision["topologyDisposition"], "omit")

    def test_operated_claim_requires_post_execution_digest(self):
        value = request(checkpoint="post_execution")
        value["topology"] = {"requirement": "architecture_only", "workflowPatternRef": "pattern:a", "agentArchitectureRef": "architecture:a", "agentSwarmRef": None, "operationClaim": "operated", "operationCapability": "operable", "fallbackEligible": False, "operationEvidenceDigests": [], "operationReceiptDigest": None, "operationReceiptValidation": "not_run"}
        self.assertEqual(MODULE.resolve(value)["status"], "hold")

    def test_operated_claim_requires_validated_typed_receipt(self):
        value = request(checkpoint="post_execution")
        value["topology"] = {"requirement": "architecture_only", "workflowPatternRef": "pattern:a", "agentArchitectureRef": "architecture:a", "agentSwarmRef": None, "operationClaim": "operated", "operationCapability": "operable", "fallbackEligible": False, "operationEvidenceDigests": [DIGEST], "operationReceiptDigest": None, "operationReceiptValidation": "not_run"}
        decision = MODULE.resolve(value)
        self.assertEqual(decision["status"], "hold")
        self.assertIn("typed_operation_receipt_missing", decision["diagnosticCodes"])

    def test_validated_typed_receipt_allows_operated_claim(self):
        value = request(checkpoint="post_execution")
        value["topology"] = {"requirement": "architecture_only", "workflowPatternRef": "pattern:a", "agentArchitectureRef": "architecture:a", "agentSwarmRef": None, "operationClaim": "operated", "operationCapability": "operable", "fallbackEligible": False, "operationEvidenceDigests": [DIGEST], "operationReceiptDigest": DIGEST, "operationReceiptValidation": "passed"}
        self.assertEqual(MODULE.resolve(value)["status"], "proceed")

    def test_protected_failure_holds(self):
        value = request()
        value["criteria"][0]["state"] = "fail"
        self.assertEqual(MODULE.resolve(value)["status"], "hold")

    def test_unchanged_fingerprint_stops_before_retry(self):
        value = request(priorRejectedFingerprints=[DIGEST])
        self.assertEqual(MODULE.resolve(value)["status"], "stop_unchanged")

    def test_budget_exhaustion_stops_revision(self):
        value = request(budget={"revisionsUsed": 1, "maxRevisions": 1})
        value["reasoning"]["requestedEffort"] = "max"
        self.assertEqual(MODULE.resolve(value)["status"], "stop_budget")

    def test_input_is_immutable(self):
        value = request()
        before = copy.deepcopy(value)
        MODULE.resolve(value)
        self.assertEqual(value, before)


if __name__ == "__main__":
    unittest.main()
