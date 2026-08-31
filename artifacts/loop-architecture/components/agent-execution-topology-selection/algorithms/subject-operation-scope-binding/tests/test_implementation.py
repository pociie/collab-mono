#!/usr/bin/env python3
"""Focused unit tests for Subject-operation scope binding."""

from __future__ import annotations

import copy
import importlib.util
import unittest
from pathlib import Path


IMPLEMENTATION = Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("subject_operation_scope_binding", IMPLEMENTATION)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC and SPEC.loader
SPEC.loader.exec_module(MODULE)


D = "sha256:" + "a" * 64


def scope(kind, state="present", suffix=None):
    if state != "present":
        return {"scopeKind": kind, "scopeId": None, "state": state, "ref": None, "digest": None}
    suffix = suffix or kind
    return {
        "scopeKind": kind,
        "scopeId": f"scope:{suffix}",
        "state": state,
        "ref": f"evidence:{suffix}",
        "digest": D,
    }


def payload(requirement="architecture_only", primary="single_task", segment="single_task", target="effective_primary"):
    selected_mode = primary if target == "effective_primary" else segment
    route = {
        "kind": "six-mode-route-decision/v1",
        "requestRevision": "r1",
        "status": "selected",
        "selectedMode": primary,
        "continuityDecision": {"effectivePrimaryMode": primary, "segmentMode": segment},
        "blockers": [],
        "missingFacts": [],
        "conflictingFacts": [],
        "authorityEffect": "none",
    }
    required_capabilities = []
    if requirement in {"architecture_only", "architecture_and_swarm"}:
        required_capabilities.append("agent_architecture_operation")
    if requirement == "architecture_and_swarm":
        required_capabilities.append("agent_swarm_operation")
    requirement_decision = {
        "kind": "execution-topology-requirement-decision/v1",
        "requestRevision": "r1",
        "selectedMode": selected_mode,
        "targetScope": target,
        "status": "selected",
        "topologyRequirement": requirement,
        "routeDecisionSha256": "b" * 64,
        "requiredCapabilityClasses": required_capabilities,
        "reasonCodes": ["test"],
        "blockers": [],
        "authorityEffect": "none",
    }
    selection = None
    subject = None
    if requirement != "none":
        swarm_ref = "artifacts/agent-swarms/example/swarm.json" if requirement == "architecture_and_swarm" else None
        swarm_digest = D if swarm_ref else None
        selection = {
            "kind": "agent-execution-topology-selection-decision/v1",
            "requestRevision": "r1",
            "selectedMode": selected_mode,
            "targetScope": target,
            "topologyRequirement": requirement,
            "routeDecisionSha256": "b" * 64,
            "topologyRequirementDecisionSha256": "c" * 64,
            "workflowPatternId": "pipeline",
            "coordinationPolicyRef": "artifacts/loop-architecture/components/agent-architecture-coordination/patterns/ordered-handoff/coordination-policy.json",
            "status": "selected",
            "selectedAgentArchitectureRef": "artifacts/agents/example/architecture.json",
            "selectedAgentSwarmRef": swarm_ref,
            "selectedAgreementPolicySha256": "d" * 64 if swarm_ref else None,
            "requiredResponsibilityClasses": ["builder"],
            "rejectedPairs": [],
            "authorityEffect": "none",
        }
        subject = {
            "scopeId": "scope:subject",
            "bindingRef": "evidence:subject-binding",
            "bindingDigest": D,
            "workflowPatternId": "pipeline",
            "workflowPatternRef": "artifacts/loop-architecture/components/agentic-architecture/patterns/pipeline/workflow-pattern.json",
            "workflowPatternDigest": D,
            "agentArchitectureRef": "artifacts/agents/example/architecture.json",
            "agentArchitectureDigest": D,
            "agentSwarmRef": swarm_ref,
            "agentSwarmDigest": swarm_digest,
            "coordinationPolicyRef": selection["coordinationPolicyRef"],
            "coordinationPolicyDigest": D,
        }
    return {
        "requestRevision": "r1",
        "targetScope": target,
        "routeDecision": route,
        "topologyRequirementDecision": requirement_decision,
        "topologySelectionDecision": selection,
        "selectedSubjectTopology": subject,
        "nonSubjectScopes": [scope("coverage"), scope("ambient"), scope("controller")],
        "coverageEvidenceRequired": False,
        "ambientTopologyRequired": False,
    }


class SubjectOperationScopeBindingTests(unittest.TestCase):
    def test_binds_architecture_only_subject(self):
        result = MODULE.resolve(payload())
        self.assertEqual(result["status"], "ready")
        self.assertEqual(result["subjectOperation"]["disposition"], "eligible_report_only")
        self.assertIsNone(result["subjectOperation"]["agentSwarmRef"])
        self.assertEqual(result["excludedScopeKinds"], ["ambient", "controller", "coverage"])
        self.assertTrue(result["scopeBindings"][-1]["countedAsSubjectOperation"])

    def test_binds_architecture_and_swarm(self):
        result = MODULE.resolve(payload("architecture_and_swarm", primary="loop"))
        self.assertEqual(result["status"], "ready")
        self.assertEqual(result["subjectOperation"]["agentSwarmRef"], "artifacts/agent-swarms/example/swarm.json")

    def test_preserves_segment_scope_inside_loop(self):
        result = MODULE.resolve(payload(primary="loop", segment="single_task", target="segment"))
        self.assertEqual(result["effectivePrimaryMode"], "loop")
        self.assertEqual(result["scopedMode"], "single_task")
        self.assertEqual(result["targetScope"], "segment")

    def test_no_topology_is_not_required(self):
        result = MODULE.resolve(payload("none", primary="communication", segment="communication"))
        self.assertEqual(result["status"], "not_required")
        self.assertEqual(result["subjectOperation"]["disposition"], "not_required")

    def test_upstream_no_topology_hold_is_preserved(self):
        candidate = payload("none", primary="investigation", segment="investigation")
        candidate["topologyRequirementDecision"]["status"] = "hold"
        candidate["topologyRequirementDecision"]["blockers"] = [
            "no_topology_mode_has_multi_contribution_obligation"
        ]
        result = MODULE.resolve(candidate)
        self.assertEqual(result["status"], "hold")
        self.assertEqual(result["subjectOperation"]["disposition"], "hold")
        self.assertEqual(result["scopeBindings"][-1]["state"], "held")
        self.assertIn("topology_requirement_held", result["blockers"])

    def test_missing_required_coverage_requires_context(self):
        candidate = payload()
        candidate["coverageEvidenceRequired"] = True
        candidate["nonSubjectScopes"][0] = scope("coverage", "not_present")
        result = MODULE.resolve(candidate)
        self.assertEqual(result["status"], "require_context")
        self.assertIn("required_coverage_scope_unavailable", result["blockers"])

    def test_unknown_ambient_requires_context_for_subject_operation(self):
        candidate = payload()
        candidate["nonSubjectScopes"][1] = scope("ambient", "unknown")
        result = MODULE.resolve(candidate)
        self.assertEqual(result["status"], "require_context")
        self.assertIn("ambient_scope_identity_unknown", result["blockers"])

    def test_missing_controller_requires_context(self):
        candidate = payload()
        candidate["nonSubjectScopes"][2] = scope("controller", "not_present")
        result = MODULE.resolve(candidate)
        self.assertEqual(result["status"], "require_context")
        self.assertIn("controller_scope_identity_unavailable", result["blockers"])

    def test_upstream_selection_hold_is_preserved(self):
        candidate = payload()
        candidate["topologySelectionDecision"]["status"] = "hold"
        candidate["selectedSubjectTopology"] = None
        result = MODULE.resolve(candidate)
        self.assertEqual(result["status"], "hold")
        self.assertEqual(result["subjectOperation"]["disposition"], "hold")

    def test_non_subject_scope_order_is_irrelevant(self):
        candidate = payload()
        expected = MODULE.resolve(candidate)
        candidate["nonSubjectScopes"].reverse()
        self.assertEqual(MODULE.resolve(candidate), expected)

    def test_subject_and_controller_identity_cannot_collapse(self):
        candidate = payload()
        candidate["selectedSubjectTopology"]["scopeId"] = "scope:controller"
        with self.assertRaisesRegex(ValueError, "Subject scope identity"):
            MODULE.resolve(candidate)

    def test_route_scope_mismatch_is_rejected(self):
        candidate = payload(primary="loop", segment="single_task", target="segment")
        candidate["topologyRequirementDecision"]["selectedMode"] = "loop"
        with self.assertRaisesRegex(ValueError, "routed scope"):
            MODULE.resolve(candidate)

    def test_input_is_not_mutated(self):
        candidate = payload()
        before = copy.deepcopy(candidate)
        MODULE.resolve(candidate)
        self.assertEqual(candidate, before)


if __name__ == "__main__":
    unittest.main()
