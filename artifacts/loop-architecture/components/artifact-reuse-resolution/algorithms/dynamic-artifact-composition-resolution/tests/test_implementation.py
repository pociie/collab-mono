import copy
import importlib.util
import pathlib
import unittest


PATH = pathlib.Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("dynamic_composition", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def candidate(*, topology=False, cost=1):
    return {
        "artifactRef": ".collab/artifacts/work/run-1/dynamic/quality-contract.json",
        "digest": "sha256:" + "d" * 64,
        "artifactKind": "dynamic-contract/v1" if not topology else "dynamic-loop-blueprint/v1",
        "coveredGapIds": ["gap:quality-context"],
        "capabilityIds": ["context-quality-support"],
        "compatibleModes": ["loop", "orchestration"],
        "validated": True,
        "runPrivate": True,
        "topologyBearing": topology,
        "componentRefs": ["artifacts/loop-architecture/components/artifact-reuse-resolution/component.json"],
        "validationEvidenceRefs": ["memory:evidence:dynamic-contract-check"],
        "operationEvidenceContractRef": "memory:contract:dynamic-operation-evidence",
        "validityWindowRef": "memory:window:current-claim",
        "expiryConditionRefs": ["memory:condition:claim-settled"],
        "invalidationConditionRefs": ["memory:condition:objective-changed"],
        "fallbackRef": "memory:fallback:original-workflow",
        "structuralCost": cost,
    }


def payload():
    return {
        "requestRevision": "dynamic-r1",
        "resolutionStage": "candidate_admission",
        "selectedMode": "loop",
        "nativeTopologyReceiptAvailable": False,
        "nativeTopologyReceiptRef": None,
        "nativeTopologyReceiptDigest": None,
        "residualGaps": [
            {
                "id": "gap:quality-context",
                "requiredCapabilityIds": ["context-quality-support"],
                "allowedDynamicKinds": ["dynamic-contract/v1", "dynamic-loop-blueprint/v1"],
            }
        ],
        "reusableArtifacts": [
            {
                "artifactRef": "artifacts/knowledge/sources/context-quality.md",
                "digest": "sha256:" + "a" * 64,
                "coveredGapIds": [],
                "qualified": True,
            }
        ],
        "dynamicCandidates": [candidate()],
    }


class DynamicArtifactCompositionTests(unittest.TestCase):
    def test_non_topology_dynamic_artifact_can_support_work_without_native_receipt(self):
        result = MODULE.resolve(payload())
        self.assertEqual(result["status"], "selected")
        self.assertTrue(result["dynamicCompositionEvaluationEligible"])
        self.assertEqual(result["nativeTopologyEvidenceDisposition"], "not_required_not_claimed")
        self.assertEqual(
            result["selectedDynamicArtifacts"][0]["digest"],
            "sha256:" + "d" * 64,
        )

    def test_candidate_admission_rejects_a_future_native_receipt(self):
        value = payload()
        value["nativeTopologyReceiptAvailable"] = True
        value["nativeTopologyReceiptRef"] = "memory:receipt:unrelated-topology"
        value["nativeTopologyReceiptDigest"] = "sha256:" + "e" * 64
        with self.assertRaisesRegex(
            ValueError,
            "candidate admission must not receive a native topology receipt",
        ):
            MODULE.resolve(value)

    def test_topology_bearing_dynamic_candidate_is_admitted_before_native_receipt(self):
        value = payload()
        value["dynamicCandidates"] = [candidate(topology=True)]
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "selected")
        self.assertEqual(result["candidateDisposition"], "eligible_for_subject_operation")
        self.assertEqual(result["promotionDisposition"], "awaiting_native_topology_receipt")
        self.assertFalse(result["dynamicCompositionEvaluationEligible"])
        self.assertEqual(result["rejectedDynamicCandidates"], [])
        self.assertEqual(
            result["nativeTopologyEvidenceDisposition"],
            "awaiting_post_operation_receipt",
        )

    def test_post_operation_topology_evaluation_holds_without_native_receipt(self):
        value = payload()
        value["resolutionStage"] = "post_operation_evaluation"
        value["dynamicCandidates"] = [candidate(topology=True)]
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "require_context")
        self.assertEqual(result["selectedDynamicArtifacts"][0]["artifactRef"], candidate(topology=True)["artifactRef"])
        self.assertEqual(result["candidateDisposition"], "eligible_for_subject_operation")
        self.assertEqual(result["promotionDisposition"], "awaiting_native_topology_receipt")

    def test_topology_bearing_candidate_binds_exact_native_receipt(self):
        value = payload()
        value["resolutionStage"] = "post_operation_evaluation"
        value["nativeTopologyReceiptAvailable"] = True
        value["nativeTopologyReceiptRef"] = "memory:receipt:subject-topology-operation"
        value["nativeTopologyReceiptDigest"] = "sha256:" + "e" * 64
        value["dynamicCandidates"] = [candidate(topology=True)]
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "selected")
        self.assertEqual(
            result["nativeTopologyEvidenceDisposition"],
            "separately_bound_not_inferred",
        )
        self.assertEqual(
            result["nativeTopologyReceiptBinding"]["digest"],
            "sha256:" + "e" * 64,
        )
        self.assertTrue(result["dynamicCompositionEvaluationEligible"])
        self.assertEqual(result["promotionDisposition"], "eligible_for_owner_evaluation")

    def test_reusable_coverage_prevents_unnecessary_dynamic_selection(self):
        value = payload()
        value["reusableArtifacts"][0]["coveredGapIds"] = ["gap:quality-context"]
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "no_dynamic_required")
        self.assertEqual(result["selectedDynamicArtifacts"], [])

    def test_is_deterministic_and_does_not_mutate_input(self):
        value = payload()
        before = copy.deepcopy(value)
        self.assertEqual(MODULE.resolve(value), MODULE.resolve(value))
        self.assertEqual(value, before)

    def test_duplicate_dynamic_candidate_is_invalid(self):
        value = payload()
        value["dynamicCandidates"].append(copy.deepcopy(value["dynamicCandidates"][0]))
        with self.assertRaisesRegex(ValueError, "dynamic candidate refs must be unique"):
            MODULE.resolve(value)


if __name__ == "__main__":
    unittest.main()
