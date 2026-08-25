#!/usr/bin/env python3
"""Tests for reusable artifact pilots and bounded observation summaries."""

from __future__ import annotations

import importlib.util
import json
import sys
import unittest
from pathlib import Path


SCRIPT_DIR = Path(__file__).resolve().parent


def load_module(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


CHECKER = load_module("test_reusable_pilot_checker", SCRIPT_DIR / "check_reusable_artifact_pilot.py")
SUMMARY = load_module("test_reusable_pilot_summary", SCRIPT_DIR / "summarize_reusable_artifact_pilots.py")
EXAMPLES = SCRIPT_DIR.parent / "examples"
NAMES = (
    "framework-pilot.example.json",
    "team-scope-blocked-pilot.example.json",
    "personal-safe-pilot.example.json",
    "capability-failure-pilot.example.json",
)


def records() -> list[dict]:
    return [json.loads((EXAMPLES / name).read_text(encoding="utf-8")) for name in NAMES]


class ReusableArtifactPilotTests(unittest.TestCase):
    def test_examples_are_valid(self) -> None:
        for name, record in zip(NAMES, records()):
            self.assertEqual([], CHECKER.check_pilot(record), name)

    def test_unresolved_team_scope_stays_blocked(self) -> None:
        record = records()[1]
        record["status"] = "completed_report_only"
        record["dispositions"] = ["reuse_as_is"]
        self.assertIn("unresolved_team_scope_precedence", CHECKER.check_pilot(record))

    def test_personal_data_and_content_are_rejected(self) -> None:
        record = records()[2]
        record["operations"]["personalDataCaptured"] = True
        record["operations"]["contentTelemetryCaptured"] = True
        findings = CHECKER.check_pilot(record)
        self.assertIn("personal_privacy_boundary", findings)
        self.assertIn("content_telemetry", findings)

    def test_external_effect_and_secret_access_are_rejected(self) -> None:
        record = records()[0]
        record["operations"]["externalEffects"] = 1
        record["operations"]["secretAccessed"] = True
        findings = CHECKER.check_pilot(record)
        self.assertIn("external_effect", findings)
        self.assertIn("secret_access", findings)

    def test_capability_failure_coverage_is_closed(self) -> None:
        record = records()[3]
        record["scenarios"].remove("approval_denied")
        self.assertIn("failure_scenario_coverage", CHECKER.check_pilot(record))

    def test_summary_is_deterministic_content_free_and_withholds_efficiency(self) -> None:
        first = SUMMARY.summarize(records())
        second = SUMMARY.summarize(list(reversed(records())))
        self.assertEqual(first, second)
        self.assertEqual([], CHECKER.check_summary(first))
        self.assertFalse(first["dataQuality"]["acceptedOutcomeJoinComplete"])
        self.assertTrue(first["dataQuality"]["efficiencyMetricsWithheld"])
        self.assertTrue(all(value is False for value in first["privacy"].values()))

    def test_partial_join_efficiency_metric_is_rejected(self) -> None:
        summary = SUMMARY.summarize(records())
        summary["metricFamilies"]["latencyP50"] = 1
        self.assertIn("partial_join_metric", CHECKER.check_summary(summary))


if __name__ == "__main__":
    unittest.main()
