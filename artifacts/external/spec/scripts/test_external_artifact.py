#!/usr/bin/env python3
"""Regression tests for external-artifact/v1."""

from __future__ import annotations

import copy
import importlib.util
import json
import sys
import unittest
from pathlib import Path


SCRIPT_DIR = Path(__file__).resolve().parent
REPO = SCRIPT_DIR.parents[3]
SPEC = importlib.util.spec_from_file_location("external_artifact_checker", SCRIPT_DIR / "check_external_artifact.py")
assert SPEC and SPEC.loader
CHECKER = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = CHECKER
SPEC.loader.exec_module(CHECKER)
MANIFEST = REPO / "artifacts/external/model-provider/openai-gpt-5-6/external-artifact.json"


class ExternalArtifactTests(unittest.TestCase):
    def setUp(self) -> None:
        self.record = json.loads(MANIFEST.read_text(encoding="utf-8"))

    def findings(self, record: dict) -> set[str]:
        return set(CHECKER.check(record, REPO))

    def test_manifest_is_valid(self) -> None:
        self.assertEqual(set(), self.findings(self.record))

    def test_fact_must_stay_under_external_root(self) -> None:
        record = copy.deepcopy(self.record)
        record["factRefs"] = ["artifacts/agent-loop/execution-preparation/tool-capability-resolution/policy/model-execution.policy.json"]
        self.assertTrue(any(item.startswith("fact_ref_boundary:") for item in self.findings(record)))

    def test_refresh_trigger_is_required(self) -> None:
        record = copy.deepcopy(self.record)
        record["currentness"]["refreshTriggers"] = []
        self.assertIn("refresh_triggers", self.findings(record))

    def test_duplicate_capability_is_rejected(self) -> None:
        record = copy.deepcopy(self.record)
        record["capabilities"].append(copy.deepcopy(record["capabilities"][0]))
        self.assertIn("capability_ids", self.findings(record))

    def test_credentials_are_rejected(self) -> None:
        record = copy.deepcopy(self.record)
        record["credentials"] = "forbidden"
        self.assertTrue(any(item.startswith("forbidden_private_or_instruction_field:") for item in self.findings(record)))

    def test_runtime_boundary_must_remain_false(self) -> None:
        record = copy.deepcopy(self.record)
        record["runtimeBoundary"]["runtimeHandlesStored"] = True
        self.assertIn("runtime_boundary", self.findings(record))


if __name__ == "__main__":
    unittest.main()
