#!/usr/bin/env python3
"""Regression tests for harness PreHook/PostHook contract validation."""

from __future__ import annotations

import copy
import importlib.util
import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[4]
SCRIPT = Path(__file__).with_name("check_harness_hook_set.py")
EXAMPLE = ROOT / "agent-loop/operation/github-issue-planning/hooks/github-work-item-hook-set.json"
SPEC = importlib.util.spec_from_file_location("check_harness_hook_set", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
SPEC.loader.exec_module(MODULE)


class HarnessHookSetTest(unittest.TestCase):
    def setUp(self) -> None:
        self.document = json.loads(EXAMPLE.read_text(encoding="utf-8"))
        self.project_root = ROOT.parent

    def findings(self, document: dict) -> set[str]:
        result = MODULE.report(document, self.project_root)
        return {finding["id"] for finding in result["findings"]}

    def test_accepts_project_example(self) -> None:
        self.assertEqual(self.findings(self.document), set())

    def test_requires_pre_and_post(self) -> None:
        candidate = copy.deepcopy(self.document)
        candidate["bindings"] = [b for b in candidate["bindings"] if b["timing"] == "pre"]
        self.assertIn("missing_timing_role", self.findings(candidate))

    def test_rejects_report_only_side_effect(self) -> None:
        candidate = copy.deepcopy(self.document)
        candidate["bindings"][0]["sideEffectPolicy"] = "bounded_declared"
        self.assertIn("report_only_side_effect", self.findings(candidate))

    def test_rejects_unknown_execution_mode(self) -> None:
        candidate = copy.deepcopy(self.document)
        candidate["bindings"][0]["executionMode"] = "eventually"
        self.assertIn("invalid_execution_mode", self.findings(candidate))

    def test_requires_standard_receipt(self) -> None:
        candidate = copy.deepcopy(self.document)
        candidate["bindings"][0]["receiptType"] = "custom-receipt"
        self.assertIn("invalid_receipt_type", self.findings(candidate))

    def test_rejects_post_prevention_claim(self) -> None:
        candidate = copy.deepcopy(self.document)
        post = next(binding for binding in candidate["bindings"] if binding["timing"] == "post")
        post["outputContract"] = "prevent-provider-effect"
        self.assertIn("posthook_prevention_claim", self.findings(candidate))

    def test_rejects_dangling_pair(self) -> None:
        candidate = copy.deepcopy(self.document)
        candidate["bindings"][0]["pairRef"] = "missing-hook"
        self.assertIn("missing_pair", self.findings(candidate))

    def test_enforcement_requires_evidence(self) -> None:
        candidate = copy.deepcopy(self.document)
        candidate["status"] = "enforced"
        self.assertIn("missing_enforcement_evidence", self.findings(candidate))


if __name__ == "__main__":
    unittest.main()
