#!/usr/bin/env python3
"""Regression tests for the reusable workflow-composition/v1 specification."""

from __future__ import annotations

import copy
import importlib.util
import json
import sys
import unittest
from pathlib import Path


SCRIPT_DIR = Path(__file__).resolve().parent
SPEC = importlib.util.spec_from_file_location("workflow_composition_checker", SCRIPT_DIR / "check_workflow_composition.py")
assert SPEC and SPEC.loader
CHECKER = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = CHECKER
SPEC.loader.exec_module(CHECKER)
EXAMPLE = SCRIPT_DIR.parent / "examples" / "two-loop-with-external-capability.example.json"


class WorkflowCompositionTests(unittest.TestCase):
    def setUp(self) -> None:
        self.record = json.loads(EXAMPLE.read_text(encoding="utf-8"))

    def findings(self, record: dict) -> set[str]:
        return set(CHECKER.check(record))

    def test_example_is_valid(self) -> None:
        self.assertEqual(set(), self.findings(self.record))

    def test_cycle_is_rejected(self) -> None:
        record = copy.deepcopy(self.record)
        record["edges"].append({
            "id": "evaluation-to-context",
            "from": "evaluate-candidate",
            "to": "discover-context",
            "condition": "invalid unbounded cycle",
            "handoffContractRef": "contract:invalid-cycle",
            "gateBindingRefs": [],
            "failurePolicy": "stop",
        })
        self.assertIn("workflow_cycle", self.findings(record))

    def test_duplicate_requirement_owner_is_rejected(self) -> None:
        record = copy.deepcopy(self.record)
        record["loopNodes"][1]["ownedRequirementRefs"].append("requirement:discover-context")
        self.assertIn("requirement_primary_owner:requirement:discover-context", self.findings(record))

    def test_gate_binding_must_match_edge(self) -> None:
        record = copy.deepcopy(self.record)
        record["gateBindings"][0]["edgeId"] = "missing-edge"
        findings = self.findings(record)
        self.assertIn("gate_edge_missing:binding:context-sufficiency", findings)
        self.assertIn("edge_gate_binding_mismatch:context-to-evaluation:binding:context-sufficiency", findings)

    def test_capability_requires_application_port(self) -> None:
        record = copy.deepcopy(self.record)
        record["capabilityBindings"][0]["applicationPortRef"] = ""
        self.assertIn("capability_applicationPortRef:capability:context-selection-skill", self.findings(record))

    def test_realization_requires_an_agent_profile_or_dynamic_contract(self) -> None:
        record = copy.deepcopy(self.record)
        binding = record["realizationBindings"][0]
        binding["agentProfileRefs"] = []
        binding["dynamicAgentContractRefs"] = []
        self.assertIn(
            "realization_agent_responsibility:requirement:discover-context",
            self.findings(record),
        )

    def test_realization_gate_must_cover_the_same_requirement(self) -> None:
        record = copy.deepcopy(self.record)
        record["realizationBindings"][0]["gateBindingRefs"] = ["binding:evaluation-admission"]
        self.assertIn(
            "realization_gate_binding:requirement:discover-context:binding:evaluation-admission",
            self.findings(record),
        )

    def test_inline_command_is_rejected(self) -> None:
        record = copy.deepcopy(self.record)
        record["capabilityBindings"][0]["command"] = "unsafe"
        findings = self.findings(record)
        self.assertTrue(any(item.startswith("forbidden_runtime_or_instruction_field:") for item in findings))


if __name__ == "__main__":
    unittest.main()
