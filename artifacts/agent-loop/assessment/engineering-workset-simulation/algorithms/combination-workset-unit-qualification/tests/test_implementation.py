import copy
import importlib.util
import unittest
from pathlib import Path


PATH = Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("unit_qualification", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
DIGEST_A = "sha256:" + "a" * 64
DIGEST_B = "sha256:" + "b" * 64
DIGEST_C = "sha256:" + "c" * 64
DIGEST_D = "sha256:" + "d" * 64


def request(**overrides):
    value = {
        "kind": "engineering-workset-unit-qualification-request/v1",
        "schemaVersion": 1,
        "requestRevision": "unit-r1",
        "matrixUnit": {
            "id": "single_task__generator_validator__realization",
            "mode": "single_task",
            "workflowPatternId": "generator_validator",
            "workflowPatternRef": "artifacts/patterns/generator-validator.json",
            "candidateAgentArchitectureRef": "artifacts/agents/requirement-realization/architecture.json",
            "candidateAgentSwarmRef": "artifacts/agent-swarms/requirement-realization/swarm.json",
            "coordinationPolicyRef": "artifacts/policies/bounded-revision.json",
            "bindingEffect": "candidate_binding",
        },
        "routeContext": {
            "status": "selected",
            "targetScope": "effective_primary",
            "effectivePrimaryMode": "single_task",
            "segmentMode": None,
            "continuityDisposition": "standalone",
            "decisionDigest": DIGEST_A,
        },
        "topologyRequirement": {
            "status": "selected",
            "topologyRequirement": "architecture_only",
            "targetScope": "effective_primary",
            "decisionDigest": DIGEST_B,
            "blockers": [],
        },
        "subjectBinding": {
            "selectionDisposition": "selected",
            "workflowPatternId": "generator_validator",
            "agentArchitectureRef": "artifacts/agents/requirement-realization/architecture.json",
            "agentSwarmRef": None,
            "coordinationPolicyRef": "artifacts/policies/bounded-revision.json",
            "operationCapability": "qualified",
            "selectionDecisionDigest": DIGEST_C,
            "operationEvidenceDigests": [DIGEST_D],
        },
        "semanticQualification": {"status": "qualified", "reasonCodes": ["work_shape_qualified"]},
    }
    for key, item in overrides.items():
        value[key].update(item)
    return value


class Tests(unittest.TestCase):
    def test_architecture_only_does_not_select_candidate_swarm(self):
        result = MODULE.resolve(request())
        self.assertEqual("eligible", result["classification"])
        self.assertIsNone(result["selectedAgentSwarmRef"])
        self.assertTrue(result["modelTokenEligible"])

    def test_none_is_no_topology(self):
        result = MODULE.resolve(request(
            matrixUnit={"mode": "communication", "bindingEffect": "coverage_stimulus_only"},
            routeContext={"effectivePrimaryMode": "communication"},
            topologyRequirement={"topologyRequirement": "none"},
            subjectBinding={
                "selectionDisposition": "not_required", "workflowPatternId": None,
                "agentArchitectureRef": None, "agentSwarmRef": None,
                "coordinationPolicyRef": None, "operationCapability": "not_required",
                "selectionDecisionDigest": None, "operationEvidenceDigests": [],
            },
        ))
        self.assertEqual("no_topology", result["classification"])
        self.assertFalse(result["modelTokenEligible"])

    def test_nested_investigation_is_transition_coverage(self):
        result = MODULE.resolve(request(
            matrixUnit={"mode": "investigation", "bindingEffect": "coverage_stimulus_only"},
            routeContext={
                "targetScope": "segment", "effectivePrimaryMode": "orchestration",
                "segmentMode": "investigation", "continuityDisposition": "nested_segment",
            },
            topologyRequirement={"topologyRequirement": "none", "targetScope": "segment"},
            subjectBinding={
                "selectionDisposition": "not_required", "workflowPatternId": None,
                "agentArchitectureRef": None, "agentSwarmRef": None,
                "coordinationPolicyRef": None, "operationCapability": "not_required",
                "selectionDecisionDigest": None, "operationEvidenceDigests": [],
            },
        ))
        self.assertEqual("nested_segment", result["classification"])

    def test_unavailable_operation_is_expected_hold(self):
        result = MODULE.resolve(request(subjectBinding={"operationCapability": "unavailable"}))
        self.assertEqual("expected_hold", result["classification"])

    def test_none_rejects_refs_misrepresented_as_candidate_binding(self):
        result = MODULE.resolve(request(
            matrixUnit={"mode": "communication", "bindingEffect": "candidate_binding"},
            routeContext={"effectivePrimaryMode": "communication"},
            topologyRequirement={"topologyRequirement": "none"},
            subjectBinding={
                "selectionDisposition": "not_required", "workflowPatternId": None,
                "agentArchitectureRef": None, "agentSwarmRef": None,
                "coordinationPolicyRef": None, "operationCapability": "not_required",
                "selectionDecisionDigest": None, "operationEvidenceDigests": [],
            },
        ))
        self.assertEqual("incompatible", result["classification"])
        self.assertIn("no_topology_unit_must_not_expose_candidate_binding", result["reasonCodes"])

    def test_exact_architecture_and_swarm_is_eligible(self):
        result = MODULE.resolve(request(
            matrixUnit={"mode": "orchestration"},
            routeContext={"effectivePrimaryMode": "orchestration"},
            topologyRequirement={"topologyRequirement": "architecture_and_swarm"},
            subjectBinding={
                "agentArchitectureRef": "artifacts/agents/requirement-realization/architecture.json",
                "agentSwarmRef": "artifacts/agent-swarms/requirement-realization/swarm.json",
            },
        ))
        self.assertEqual("eligible", result["classification"])

    def test_architecture_only_rejects_different_architecture(self):
        result = MODULE.resolve(request(subjectBinding={
            "agentArchitectureRef": "artifacts/agents/engineering/bounded-source-change.json",
        }))
        self.assertEqual("incompatible", result["classification"])
        self.assertFalse(result["modelTokenEligible"])

    def test_topology_arm_requires_operation_capability_evidence(self):
        result = MODULE.resolve(request(subjectBinding={"operationEvidenceDigests": []}))
        self.assertEqual("incompatible", result["classification"])
        self.assertFalse(result["modelTokenEligible"])

    def test_swarm_binding_mismatch_is_incompatible(self):
        result = MODULE.resolve(request(
            matrixUnit={"mode": "orchestration"},
            routeContext={"effectivePrimaryMode": "orchestration"},
            topologyRequirement={"topologyRequirement": "architecture_and_swarm"},
            subjectBinding={"agentSwarmRef": "artifacts/agent-swarms/research/swarm.json"},
        ))
        self.assertEqual("incompatible", result["classification"])

    def test_route_context_hold_precedes_topology(self):
        result = MODULE.resolve(request(
            routeContext={"status": "require_context"},
            semanticQualification={"status": "require_context"},
        ))
        self.assertEqual("expected_hold", result["classification"])

    def test_input_is_immutable(self):
        value = request()
        before = copy.deepcopy(value)
        MODULE.resolve(value)
        self.assertEqual(before, value)


if __name__ == "__main__":
    unittest.main()
