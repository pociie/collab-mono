#!/usr/bin/env python3

from __future__ import annotations

import copy
import importlib.util
import json
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("check_loop_architecture_checker_registry.py")
SPEC = importlib.util.spec_from_file_location("checker_registry", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC.loader
SPEC.loader.exec_module(MODULE)
REPO_ROOT = SCRIPT.parents[6]
REGISTRY = SCRIPT.parents[1] / "vocabularies" / "loop-architecture-checker-registry.json"


class CheckerRegistryTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.registry = json.loads(REGISTRY.read_text(encoding="utf-8"))

    def findings(self, candidate: dict) -> set[str]:
        report = MODULE.validate(candidate, REPO_ROOT)
        return {finding["id"] for finding in report["findings"]}

    def test_repository_registry_is_valid(self) -> None:
        report = MODULE.validate(self.registry, REPO_ROOT)
        self.assertTrue(report["acceptedAsEvidence"], report["findings"])
        self.assertGreater(report["centralRequiredCount"], 0)
        required_ids = {
            item["checkerId"]
            for item in self.registry["entries"]
            if item["centralRequired"]
        }
        self.assertIn("checker:phase-realization:example", required_ids)
        self.assertIn("checker:portable-docs:check", required_ids)

    def test_duplicate_checker_id_is_rejected(self) -> None:
        candidate = copy.deepcopy(self.registry)
        candidate["entries"].append(copy.deepcopy(candidate["entries"][0]))
        self.assertIn("duplicate_checker_id", self.findings(candidate))

    def test_absolute_executable_path_is_rejected(self) -> None:
        candidate = copy.deepcopy(self.registry)
        candidate["entries"][0]["command"][0] = "/Users/example/bin/python3"
        self.assertIn("absolute_command_path", self.findings(candidate))

    def test_no_write_entry_cannot_declare_write_paths(self) -> None:
        candidate = copy.deepcopy(self.registry)
        candidate["entries"][0]["writePaths"] = ["artifacts/output.json"]
        self.assertIn("no_write_declares_paths", self.findings(candidate))

    def test_generation_requires_explicit_check_mode(self) -> None:
        candidate = copy.deepcopy(self.registry)
        entry = next(item for item in candidate["entries"] if item["operationKind"] == "generation_check")
        entry["command"] = [value for value in entry["command"] if value not in {"--check", "--check-generation"}]
        self.assertIn("generation_without_check_mode", self.findings(candidate))

    def test_unknown_runtime_profile_is_rejected(self) -> None:
        candidate = copy.deepcopy(self.registry)
        candidate["entries"][0]["runtimeProfileRef"] = "runtime:missing"
        self.assertIn("unknown_runtime_profile", self.findings(candidate))

    def test_nonrequired_checker_needs_typed_deferment(self) -> None:
        candidate = copy.deepcopy(self.registry)
        entry = next(item for item in candidate["entries"] if item["centralRequired"] is False)
        del entry["deferment"]
        self.assertIn("undeclared_central_deferment", self.findings(candidate))


if __name__ == "__main__":
    unittest.main()
