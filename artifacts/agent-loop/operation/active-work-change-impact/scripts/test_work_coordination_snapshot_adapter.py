#!/usr/bin/env python3
"""Tests for canonical work-coordination snapshot assembly."""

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

import work_coordination_graph as GRAPH  # noqa: E402
import work_coordination_snapshot_adapter as ADAPTER  # noqa: E402


FIXTURE = SCRIPT_DIR.parent / "fixtures" / "work-coordination-promotion" / "complete-source-bundle.json"
SCHEMA = SCRIPT_DIR.parent / "schemas" / "work-coordination-canonical-source-bundle.schema.json"
CLI = SCRIPT_DIR / "work_coordination_snapshot_adapter_cli.py"


def source_bundle() -> dict[str, object]:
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


class WorkCoordinationSnapshotAdapterTests(unittest.TestCase):
    def test_complete_bundle_materializes_a_valid_graph_snapshot(self) -> None:
        result = ADAPTER.adapt(source_bundle())
        self.assertTrue(result["valid"])
        self.assertEqual("snapshot_ready", result["decision"])
        self.assertEqual([], result["findingCodes"])
        self.assertTrue(result["completeness"]["complete"])
        self.assertEqual([], result["overflow"]["exceededDimensions"])
        analysis = GRAPH.evaluate(result["snapshot"])
        self.assertTrue(analysis["valid"])
        self.assertEqual("none", result["authorityEffect"])
        self.assertFalse(result["acceptedAsEvidence"])

    def test_unknown_collection_never_becomes_an_empty_edge_claim(self) -> None:
        value = source_bundle()
        value["conflictCollection"]["status"] = "unknown"
        result = ADAPTER.adapt(value)
        self.assertEqual("collection_incomplete", result["decision"])
        self.assertIn("collection_status_not_complete", result["findingCodes"])
        self.assertIn("conflictCollection", result["completeness"]["incompleteCollectionKinds"])
        self.assertIsNone(result["snapshot"])
        self.assertIsNone(result["snapshotDigest"])

    def test_missing_coverage_fails_closed_even_when_status_says_complete(self) -> None:
        value = source_bundle()
        value["precedenceCollection"]["coveredNodeIds"].remove("work:peer")
        value["precedenceCollection"]["missingNodeIds"] = ["work:peer"]
        result = ADAPTER.adapt(value)
        self.assertEqual("collection_incomplete", result["decision"])
        self.assertEqual(
            ["collection_coverage_incomplete", "collection_declares_missing_nodes"],
            result["findingCodes"],
        )
        self.assertIsNone(result["snapshot"])

    def test_every_overflow_dimension_fences_snapshot_materialization(self) -> None:
        mutations = (
            ("nodes", "maxNodes", 5, False),
            ("precedenceEdges", "maxPrecedenceEdges", 1, False),
            ("conflictGroups", "maxConflictGroups", 0, False),
            ("maxConflictGroupMembers", "maxConflictGroupMembers", 2, True),
            ("pairwiseProjectionCount", "maxPairwiseProjectionCount", 2, True),
            ("propagationEdges", "maxPropagationEdges", 0, False),
        )
        for expected_dimension, limit_name, limit, expand_group in mutations:
            with self.subTest(expected_dimension=expected_dimension):
                value = source_bundle()
                if expand_group:
                    node = {"id": "work:third", "kind": "work", "state": "planned"}
                    value["nodeCollection"]["items"].append(node)
                    value["candidateNodeIds"].append("work:third")
                    value["conflictCollection"]["items"][0]["memberNodeIds"].append("work:third")
                    for name in ADAPTER.COLLECTION_NAMES:
                        value[name]["coveredNodeIds"].append("work:third")
                value["overflowPolicy"][limit_name] = limit
                result = ADAPTER.adapt(value)
                self.assertEqual("overflow", result["decision"])
                self.assertIn(expected_dimension, result["overflow"]["exceededDimensions"])
                self.assertIsNone(result["snapshot"])

    def test_permutation_is_semantic_and_digest_invariant(self) -> None:
        baseline = ADAPTER.adapt(source_bundle())
        permuted = source_bundle()
        for name in ADAPTER.COLLECTION_NAMES:
            permuted[name]["sourceRefs"].reverse()
            permuted[name]["coveredNodeIds"].reverse()
            permuted[name]["missingNodeIds"].reverse()
        for name in ("nodeCollection", "precedenceCollection", "conflictCollection", "propagationCollection"):
            permuted[name]["items"].reverse()
        for name in ("focusNodeIds", "objectiveNodeIds", "candidateNodeIds"):
            permuted[name].reverse()
        actual = ADAPTER.adapt(permuted)
        self.assertEqual(baseline, actual)

    def test_structural_failure_is_sanitized(self) -> None:
        value = source_bundle()
        value["rawProviderOutput"] = "private-provider-transcript"
        result = ADAPTER.adapt(value)
        self.assertEqual("invalid_source_bundle", result["decision"])
        self.assertNotIn("private-provider-transcript", json.dumps(result))

    def test_strict_schema_accepts_fixture_and_rejects_unknown_field(self) -> None:
        valid = source_bundle()
        invalid = copy.deepcopy(valid)
        invalid["nodeCollection"]["rawOutput"] = "not-portable"
        self.assertEqual([True, False], ajv_acceptance([valid, invalid]))

    def test_pure_adapter_has_no_external_io_import(self) -> None:
        allowed = {"__future__", "typing", "work_coordination_graph"}
        tree = ast.parse((SCRIPT_DIR / "work_coordination_snapshot_adapter.py").read_text(encoding="utf-8"))
        imports = set()
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                imports.update(alias.name.split(".")[0] for alias in node.names)
            elif isinstance(node, ast.ImportFrom) and node.module:
                imports.add(node.module.split(".")[0])
        self.assertEqual(set(), imports - allowed)

    def test_cli_reads_only_the_declared_file_and_emits_report(self) -> None:
        completed = subprocess.run(
            [sys.executable, str(CLI), "--input", str(FIXTURE)],
            check=False,
            capture_output=True,
            text=True,
        )
        self.assertEqual(0, completed.returncode, completed.stderr or completed.stdout)
        self.assertEqual("snapshot_ready", json.loads(completed.stdout)["decision"])


if __name__ == "__main__":
    unittest.main()
