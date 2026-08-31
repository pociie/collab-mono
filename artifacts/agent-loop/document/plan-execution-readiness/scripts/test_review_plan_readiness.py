#!/usr/bin/env python3
"""Tests for the plan-execution-readiness Loop analyzer."""

from __future__ import annotations

import importlib.util
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("review_plan_readiness.py")
SPEC = importlib.util.spec_from_file_location("review_plan_readiness", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = MODULE
SPEC.loader.exec_module(MODULE)


class PlanReadinessReviewTest(unittest.TestCase):
    def write_plan(self, text: str) -> Path:
        directory = Path(tempfile.mkdtemp(prefix="loop-plan-readiness-"))
        path = directory / "plan.md"
        path.write_text(text, encoding="utf-8")
        self.addCleanup(lambda: directory.rmdir())
        self.addCleanup(lambda: path.unlink(missing_ok=True))
        return path

    def test_detects_complete_contract_vocabulary(self) -> None:
        plan = self.write_plan(
            """# Plan
## Active Slice
Owner and non-scope.
## Dependencies
## Preflight Baseline
## Context Budget And Capsule
## Validation Ladder
## Retry Policy
## Canonical Evidence Ledger
## Tool Readiness Smoke
## Stop Condition And Rollback
## Completion Criteria
"""
        )
        report = MODULE.inspect_plan(plan, 1200, 8, 20)
        self.assertTrue(all(report["concept_coverage"].values()))
        self.assertEqual([], [item for item in report["findings"] if item["code"].startswith("missing_")])

    def test_reports_large_plan_and_missing_contracts_without_blocking(self) -> None:
        plan = self.write_plan("# Roadmap\n" + "content\n" * 30)
        report = MODULE.inspect_plan(plan, 10, 1, 2)
        codes = {item["code"] for item in report["findings"]}
        self.assertIn("large_plan_context", codes)
        self.assertIn("missing_active_slice", codes)
        self.assertEqual("coordinator_required", report["decision"])


if __name__ == "__main__":
    unittest.main()
