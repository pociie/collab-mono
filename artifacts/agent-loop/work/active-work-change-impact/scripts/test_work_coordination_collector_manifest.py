#!/usr/bin/env python3
"""Tests for collector-manifest completeness and operational policies."""

from __future__ import annotations

import ast
import copy
import json
import subprocess
import sys
import unittest
from pathlib import Path


SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

import work_coordination_collector_manifest as MANIFEST  # noqa: E402


FIXTURE = SCRIPT_DIR.parent / "fixtures" / "work-coordination-promotion" / "candidate-collector-manifest-set.json"
SCHEMA = SCRIPT_DIR.parent / "schemas" / "work-coordination-collector-manifest-set.schema.json"
CLI = SCRIPT_DIR / "work_coordination_collector_manifest_cli.py"


def packet() -> dict[str, object]:
    return json.loads(FIXTURE.read_text(encoding="utf-8"))


def ajv_acceptance(cases: list[dict[str, object]]) -> list[bool]:
    program = r"""
const fs = require('fs');
const Ajv2020 = require('ajv/dist/2020').default;
const schema = JSON.parse(fs.readFileSync(process.argv[1], 'utf8'));
const validate = new Ajv2020({strict: true, allErrors: true, validateFormats: false}).compile(schema);
const cases = JSON.parse(fs.readFileSync(0, 'utf8'));
process.stdout.write(JSON.stringify(cases.map((item) => Boolean(validate(item)))));
"""
    completed = subprocess.run(
        ["node", "-e", program, str(SCHEMA)],
        input=json.dumps(cases),
        check=False,
        capture_output=True,
        text=True,
    )
    if completed.returncode != 0:
        raise AssertionError(completed.stderr or completed.stdout)
    return json.loads(completed.stdout)


class WorkCoordinationCollectorManifestTests(unittest.TestCase):
    def test_complete_manifest_set_is_ready_but_non_authoritative(self) -> None:
        result = MANIFEST.evaluate(packet())
        self.assertTrue(result["valid"])
        self.assertEqual("collector_manifest_ready", result["decision"])
        self.assertEqual([], result["findingCodes"])
        self.assertEqual("none", result["authorityEffect"])
        self.assertFalse(result["acceptedAsEvidence"])

    def test_missing_owner_requires_revision(self) -> None:
        value = packet()
        value["manifests"].pop()
        result = MANIFEST.evaluate(value)
        self.assertEqual("revise_collector_manifest", result["decision"])
        self.assertEqual(["convergenceCollection"], result["missingCollectionKinds"])

    def test_duplicate_owner_is_ambiguous(self) -> None:
        value = packet()
        duplicate = copy.deepcopy(value["manifests"][0])
        duplicate["id"] = "collector:duplicate-node-owner"
        duplicate["revision"] = "collector:duplicate-node-owner:v1"
        value["manifests"].append(duplicate)
        result = MANIFEST.evaluate(value)
        self.assertIn("collector_owner_ambiguous", result["findingCodes"])
        self.assertEqual(["nodeCollection"], result["ambiguousCollectionKinds"])

    def test_unsafe_completeness_policy_fails_closed(self) -> None:
        value = packet()
        value["manifests"][0]["completenessClaim"] = "optimistic"
        result = MANIFEST.evaluate(value)
        self.assertIn("collector_completeness_policy_unsafe", result["findingCodes"])

    def test_manifest_permutation_is_invariant(self) -> None:
        baseline = MANIFEST.evaluate(packet())
        value = packet()
        value["manifests"].reverse()
        value["requiredCollectionKinds"].reverse()
        for manifest in value["manifests"]:
            manifest["failureStatuses"].reverse()
        self.assertEqual(baseline, MANIFEST.evaluate(value))

    def test_structural_failure_is_sanitized(self) -> None:
        value = packet()
        value["rawProviderOutput"] = "private-transcript"
        result = MANIFEST.evaluate(value)
        self.assertEqual("invalid_collector_manifest", result["decision"])
        self.assertNotIn("private-transcript", json.dumps(result))

    def test_strict_schema_accepts_fixture_and_rejects_unknown_field(self) -> None:
        valid = packet()
        invalid = copy.deepcopy(valid)
        invalid["manifests"][0]["rawOutput"] = "not-portable"
        self.assertEqual([True, False], ajv_acceptance([valid, invalid]))

    def test_pure_checker_has_no_external_io_import(self) -> None:
        allowed = {"__future__", "typing", "work_coordination_graph"}
        tree = ast.parse((SCRIPT_DIR / "work_coordination_collector_manifest.py").read_text(encoding="utf-8"))
        imports = set()
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                imports.update(alias.name.split(".")[0] for alias in node.names)
            elif isinstance(node, ast.ImportFrom) and node.module:
                imports.add(node.module.split(".")[0])
        self.assertEqual(set(), imports - allowed)

    def test_cli_emits_ready_report(self) -> None:
        completed = subprocess.run(
            [sys.executable, str(CLI), "--input", str(FIXTURE)],
            check=False,
            capture_output=True,
            text=True,
        )
        self.assertEqual(0, completed.returncode, completed.stderr or completed.stdout)
        self.assertEqual("collector_manifest_ready", json.loads(completed.stdout)["decision"])


if __name__ == "__main__":
    unittest.main()
