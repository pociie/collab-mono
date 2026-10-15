import copy
import importlib.util
import unittest
from pathlib import Path


PATH = Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("execution_topology_requirement", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def request(**overrides):
    value = {
        "requestRevision": "request-1",
        "selectedMode": "single_task",
        "targetScope": "effective_primary",
        "contributionShape": "one_owner",
        "executionSurface": "local_coordinator_only",
        "requiredResponsibilityClasses": ["implementer"],
        "separableRoleCount": 1,
        "independentValidationRequired": False,
        "dynamicMembershipRequired": False,
        "operationCapabilities": {"agentArchitecture": False, "agentSwarm": False},
        "constraints": [],
    }
    value.update(overrides)
    mode = value["selectedMode"]
    value.setdefault(
        "routeDecision",
        {
            "kind": "six-mode-route-decision/v1",
            "requestRevision": value["requestRevision"],
            "status": "selected",
            "selectedMode": mode,
            "continuityDecision": {
                "effectivePrimaryMode": mode,
                "segmentMode": None,
                "disposition": "standalone",
            },
            "architectureSelection": {
                "targetScope": "effective_primary",
                "effectivePrimaryMode": mode,
                "segmentMode": None,
            },
            "blockers": [],
            "missingFacts": [],
            "conflictingFacts": [],
            "authorityEffect": "none",
        },
    )
    return value


class Tests(unittest.TestCase):
    def test_one_owner_does_not_force_architecture(self):
        result = MODULE.resolve(request())
        self.assertEqual(result["status"], "selected")
        self.assertEqual(result["topologyRequirement"], "none")

    def test_delegated_single_writer_does_not_force_architecture(self):
        result = MODULE.resolve(request(executionSurface="delegated_single_writer"))
        self.assertEqual(result["topologyRequirement"], "none")

    def test_multiple_domain_projections_do_not_manufacture_agent_topology(self):
        result = MODULE.resolve(request(
            topologyEvidence={
                "domainProjectionRefs": [
                    "domain:information-retrieval",
                    "domain:explainable-ai",
                    "domain:artifact-governance",
                ],
                "materialContributionRefs": ["contribution:architecture-change"],
                "roleSeparationEvidenceRefs": [],
                "domainProjectionCountIsTopologySignal": False,
            },
        ))
        self.assertEqual(result["topologyRequirement"], "none")
        self.assertEqual(result["status"], "selected")
        self.assertIn("domain_projections_are_context_not_topology", result["reasonCodes"])
        self.assertRegex(result["topologyEvidenceSha256"], r"^[0-9a-f]{64}$")

    def test_static_roles_require_architecture(self):
        result = MODULE.resolve(request(
            requiredResponsibilityClasses=["implementer", "validator"],
            separableRoleCount=2,
            independentValidationRequired=True,
            operationCapabilities={"agentArchitecture": True, "agentSwarm": False},
        ))
        self.assertEqual(result["topologyRequirement"], "architecture_only")
        self.assertEqual(result["status"], "selected")

    def test_declared_separable_roles_require_evidence_when_projection_is_supplied(self):
        result = MODULE.resolve(request(
            contributionShape="multiple_dependent",
            requiredResponsibilityClasses=["implementer", "validator"],
            separableRoleCount=2,
            independentValidationRequired=True,
            operationCapabilities={"agentArchitecture": True, "agentSwarm": False},
            topologyEvidence={
                "domainProjectionRefs": ["domain:artifact-governance"],
                "materialContributionRefs": ["contribution:implementation"],
                "roleSeparationEvidenceRefs": [],
                "domainProjectionCountIsTopologySignal": False,
            },
        ))
        self.assertEqual(result["status"], "hold")
        self.assertIn("role_separation_evidence_missing", result["blockers"])

    def test_dynamic_membership_requires_swarm(self):
        result = MODULE.resolve(request(
            selectedMode="loop",
            contributionShape="dynamic",
            dynamicMembershipRequired=True,
            operationCapabilities={"agentArchitecture": True, "agentSwarm": True},
        ))
        self.assertEqual(result["topologyRequirement"], "architecture_and_swarm")

    def test_unavailable_required_capability_holds(self):
        result = MODULE.resolve(request(
            independentValidationRequired=True,
            separableRoleCount=2,
        ))
        self.assertEqual(result["status"], "hold")
        self.assertIn("agent_architecture_operation_unavailable", result["blockers"])

    def test_orchestration_requires_both_capabilities(self):
        result = MODULE.resolve(request(
            selectedMode="orchestration",
            contributionShape="multiple_independent",
            executionSurface="multiple_workers",
            operationCapabilities={"agentArchitecture": True, "agentSwarm": False},
        ))
        self.assertEqual(result["topologyRequirement"], "architecture_and_swarm")
        self.assertEqual(result["status"], "hold")

    def test_no_topology_mode_holds_multi_contribution_obligation(self):
        result = MODULE.resolve(request(
            selectedMode="investigation",
            contributionShape="multiple_independent",
            executionSurface="multiple_workers",
        ))
        self.assertEqual(result["topologyRequirement"], "none")
        self.assertEqual(result["status"], "hold")
        self.assertIn(
            "no_topology_mode_has_multi_contribution_obligation",
            result["blockers"],
        )

    def test_no_topology_mode_holds_separable_roles(self):
        result = MODULE.resolve(request(
            selectedMode="investigation",
            requiredResponsibilityClasses=["researcher", "validator"],
            separableRoleCount=2,
            independentValidationRequired=True,
        ))
        self.assertEqual(result["topologyRequirement"], "none")
        self.assertEqual(result["status"], "hold")
        self.assertIn(
            "no_topology_mode_has_separable_role_obligation",
            result["blockers"],
        )

    def test_investigation_responsibility_vocabulary_does_not_force_topology(self):
        result = MODULE.resolve(request(
            selectedMode="investigation",
            requiredResponsibilityClasses=["retrieve", "evaluate", "present"],
            separableRoleCount=3,
            independentValidationRequired=False,
        ))
        self.assertEqual(result["topologyRequirement"], "none")
        self.assertEqual(result["status"], "selected")

    def test_input_is_not_mutated(self):
        value = request()
        before = copy.deepcopy(value)
        MODULE.resolve(value)
        self.assertEqual(value, before)

    def test_nested_segment_scope_is_explicit(self):
        route = request()["routeDecision"]
        route["selectedMode"] = "loop"
        route["continuityDecision"] = {
            "effectivePrimaryMode": "loop",
            "segmentMode": "single_task",
            "disposition": "nested_segment",
        }
        route["architectureSelection"] = {
            "targetScope": "effective_primary",
            "effectivePrimaryMode": "loop",
            "segmentMode": "single_task",
        }
        result = MODULE.resolve(request(targetScope="segment", routeDecision=route))
        self.assertEqual(result["targetScope"], "segment")
        self.assertEqual(result["selectedMode"], "single_task")

    def test_route_scope_mismatch_is_rejected(self):
        route = request()["routeDecision"]
        with self.assertRaisesRegex(ValueError, "requested route scope"):
            MODULE.resolve(request(selectedMode="loop", routeDecision=route))


if __name__ == "__main__":
    unittest.main()
