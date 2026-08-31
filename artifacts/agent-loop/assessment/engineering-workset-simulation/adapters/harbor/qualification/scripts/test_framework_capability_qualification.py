#!/usr/bin/env python3
"""Adversarial tests for framework capability qualification."""

from __future__ import annotations

import copy
import importlib.util
import json
import unittest
from pathlib import Path


REPO = Path(__file__).resolve().parents[8]
CHECKER_PATH = Path(__file__).with_name("check_framework_capability_qualification.py")
EXAMPLE = (
    REPO
    / "artifacts/agent-loop/assessment/engineering-workset-simulation/adapters/harbor/qualification"
    / "examples/harbor-rewardkit-luna.phase-10.example.json"
)
spec = importlib.util.spec_from_file_location("framework_qualification_checker", CHECKER_PATH)
assert spec and spec.loader
checker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(checker)


class FrameworkCapabilityQualificationTests(unittest.TestCase):
    def setUp(self) -> None:
        self.record = json.loads(EXAMPLE.read_text(encoding="utf-8"))

    def findings(self, value: dict) -> list[str]:
        return checker.check(value, REPO)

    def test_example_is_valid_require_context(self) -> None:
        self.assertEqual(self.findings(self.record), [])
        self.assertEqual(self.record["disposition"]["value"], "require_context")
        self.assertFalse(self.record["disposition"]["phaseHandoffEligible"])

    def test_executor_cannot_self_promote_pending_review(self) -> None:
        value = copy.deepcopy(self.record)
        value["disposition"] = {
            "value": "qualified_report_only",
            "blockerCodes": [],
            "phaseHandoffEligible": True,
        }
        findings = self.findings(value)
        self.assertIn("derived_disposition", findings)
        self.assertIn("derived_blocker_codes", findings)
        self.assertIn("phase_handoff_eligibility", findings)

    def test_weighted_diagnostic_cannot_compensate_primary(self) -> None:
        value = copy.deepcopy(self.record)
        value["trials"][1]["rewards"]["correctness"] = 0.0
        value["trials"][1]["rewards"]["diagnostic"] = 1.0
        self.assertIn("trial:1:non_compensatory_reward", self.findings(value))

    def test_oracle_attempts_must_be_normalized_equal(self) -> None:
        value = copy.deepcopy(self.record)
        value["trials"][0]["attemptEvidenceDigests"][1] = "sha256:" + "0" * 64
        self.assertIn("oracle_not_repeatable", self.findings(value))

    def test_network_gap_fails_closed_when_activated(self) -> None:
        value = copy.deepcopy(self.record)
        value["environment"]["networkIsolation"]["requiredForCurrentQualification"] = True
        value["criteria"][-1]["activated"] = True
        findings = self.findings(value)
        self.assertIn("required_network_isolation_unavailable", findings)
        self.assertIn("derived_blocker_codes", findings)

    def test_cleanup_pending_changes_derived_disposition(self) -> None:
        value = copy.deepcopy(self.record)
        value["cleanup"]["rawResults"] = "pending"
        self.assertIn("derived_blocker_codes", self.findings(value))

    def test_private_or_run_locator_is_rejected(self) -> None:
        value = copy.deepcopy(self.record)
        value["criteria"][0]["limitations"].append(
            "raw output retained under /tmp/private-evaluation-run"
        )
        self.assertTrue(
            any(
                finding.startswith("private_or_nonportable_string:")
                for finding in self.findings(value)
            )
        )

    def test_pinned_installation_digest_is_required(self) -> None:
        value = copy.deepcopy(self.record)
        value["tools"][0]["installationRecordDigest"] = None
        self.assertIn("tool_digest_missing:harbor", self.findings(value))

    def test_exact_luna_effort_binding_is_required(self) -> None:
        value = copy.deepcopy(self.record)
        value["trials"][1]["modelId"] = "gpt-5.6-terra"
        self.assertIn("luna_low_binding", self.findings(value))

    def test_framework_need_decisions_are_exact(self) -> None:
        value = copy.deepcopy(self.record)
        value["frameworkDecisions"].pop()
        self.assertIn("framework_decision_set", self.findings(value))


if __name__ == "__main__":
    unittest.main()
