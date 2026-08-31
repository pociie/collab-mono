#!/usr/bin/env python3
"""Regression tests for phase Workflow composition."""

from __future__ import annotations

import importlib.util
import json
import sys
import unittest
from pathlib import Path


SCRIPT = Path(__file__).resolve()
REPO = SCRIPT.parents[5]
CHECKER_PATH = SCRIPT.with_name("check_phase_workflow_composition.py")
SPEC = importlib.util.spec_from_file_location("phase_workflow_composition_checker", CHECKER_PATH)
assert SPEC and SPEC.loader
CHECKER = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = CHECKER
SPEC.loader.exec_module(CHECKER)
EXAMPLE = REPO / CHECKER.EXAMPLE


class PhaseWorkflowCompositionTests(unittest.TestCase):
    def manifest(self) -> dict:
        return json.loads(EXAMPLE.read_text(encoding="utf-8"))

    def test_tracked_example_is_valid(self) -> None:
        self.assertEqual([], CHECKER.validate(self.manifest(), REPO))

    def test_agent_profile_or_dynamic_contract_is_required(self) -> None:
        candidate = self.manifest()
        candidate["agentBinding"]["profileRefs"] = []
        self.assertIn("agent_profile_or_dynamic_required", CHECKER.validate(candidate, REPO))

    def test_missing_gate_binding_rejects(self) -> None:
        candidate = self.manifest()
        candidate["gateBindingRefs"] = []
        self.assertIn("reference_list:gateBindingRefs", CHECKER.validate(candidate, REPO))

    def test_missing_owner_ref_rejects(self) -> None:
        candidate = self.manifest()
        candidate["primaryLoopRef"] = "artifacts/agent-loop/operation/missing/loop.yaml"
        self.assertIn("missing_ref:primaryLoopRef", CHECKER.validate(candidate, REPO))

    def test_inline_command_or_prompt_rejects(self) -> None:
        candidate = self.manifest()
        candidate["command"] = "run something"
        candidate["prompt"] = "hidden body"
        findings = CHECKER.validate(candidate, REPO)
        self.assertIn("forbidden_key:$.command", findings)
        self.assertIn("forbidden_key:$.prompt", findings)

    def test_capability_without_qualification_rejects(self) -> None:
        candidate = self.manifest()
        candidate["capabilityBindings"][0]["qualificationRef"] = "missing"
        self.assertIn("missing_ref:capabilityBindings[0].qualificationRef", CHECKER.validate(candidate, REPO))


if __name__ == "__main__":
    unittest.main()
