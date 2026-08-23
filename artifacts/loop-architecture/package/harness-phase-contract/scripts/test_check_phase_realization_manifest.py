#!/usr/bin/env python3

from __future__ import annotations

import copy
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("check_phase_realization_manifest.py")
SPEC = importlib.util.spec_from_file_location("phase_realization", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC.loader
SPEC.loader.exec_module(MODULE)
REPO_ROOT = SCRIPT.parents[5]
EXAMPLE = SCRIPT.parents[1] / "examples" / "phase-realization-manifest.example.json"


class PhaseRealizationManifestTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.example = json.loads(EXAMPLE.read_text(encoding="utf-8"))

    def findings(self, candidate: dict) -> set[str]:
        report = MODULE.validate(candidate, REPO_ROOT)
        return {finding["id"] for finding in report["findings"]}

    def test_repository_example_is_valid(self) -> None:
        report = MODULE.validate(self.example, REPO_ROOT)
        self.assertTrue(report["acceptedAsEvidence"], report["findings"])
        self.assertEqual(report["requiredOutputCoverage"], 1.0)
        self.assertEqual(report["checkerReachabilityCoverage"], 1.0)

    def test_required_output_needs_a_validator(self) -> None:
        candidate = copy.deepcopy(self.example)
        candidate["outputs"][0]["validatorIds"] = []
        self.assertIn("required_output_without_validator", self.findings(candidate))

    def test_unknown_output_validator_is_rejected(self) -> None:
        candidate = copy.deepcopy(self.example)
        candidate["outputs"][0]["validatorIds"] = ["checker:unknown"]
        self.assertIn("unknown_output_validator", self.findings(candidate))

    def test_unregistered_checker_is_rejected(self) -> None:
        candidate = copy.deepcopy(self.example)
        candidate["checks"][0]["checkerId"] = "checker:not-registered"
        self.assertIn("unregistered_checker", self.findings(candidate))

    def test_missing_completion_axis_is_rejected(self) -> None:
        candidate = copy.deepcopy(self.example)
        candidate["completionAxes"].pop()
        self.assertIn("incomplete_completion_axes", self.findings(candidate))

    def test_personal_absolute_path_is_rejected(self) -> None:
        candidate = copy.deepcopy(self.example)
        candidate["outputs"][0]["ref"] = "/Users/example/private/output.json"
        self.assertIn("nonportable_ref", self.findings(candidate))

    def test_input_digest_drift_requires_failure(self) -> None:
        candidate = copy.deepcopy(self.example)
        candidate["inputs"][0]["digest"] = "sha256:" + "0" * 64
        self.assertIn("input_digest_mismatch", self.findings(candidate))

    def test_required_runtime_output_needs_runtime_root(self) -> None:
        candidate = copy.deepcopy(self.example)
        candidate["outputs"][0]["locationClass"] = "runtime_local"
        self.assertIn("runtime_root_unavailable", self.findings(candidate))

    def test_runtime_output_can_be_bound_to_explicit_root(self) -> None:
        candidate = copy.deepcopy(self.example)
        candidate["outputs"][0]["locationClass"] = "runtime_local"
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            target = root / candidate["outputs"][0]["ref"]
            target.parent.mkdir(parents=True)
            target.write_text("evidence\n", encoding="utf-8")
            report = MODULE.validate(candidate, REPO_ROOT, root)
        self.assertNotIn("runtime_root_unavailable", {item["id"] for item in report["findings"]})


if __name__ == "__main__":
    unittest.main()
