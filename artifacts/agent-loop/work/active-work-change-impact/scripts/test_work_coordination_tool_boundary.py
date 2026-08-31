#!/usr/bin/env python3
"""Tests for the tool-neutral work-coordination observation boundary."""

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

import work_coordination_tool_boundary as BOUNDARY  # noqa: E402


FIXTURE = SCRIPT_DIR.parent / "fixtures" / "work-coordination-graph" / "valid-tool-observation.json"
CLI = SCRIPT_DIR / "work_coordination_tool_boundary_cli.py"
TOOL_SCHEMA = SCRIPT_DIR.parent / "schemas" / "work-coordination-tool-observation.schema.json"
GRAPH_SCHEMA = SCRIPT_DIR.parent / "schemas" / "work-coordination-graph-poc.schema.json"


def envelope() -> dict[str, object]:
    return json.loads(FIXTURE.read_text(encoding="utf-8"))


def ajv_acceptance(cases: list[dict[str, object]]) -> list[bool]:
    program = r"""
const fs = require('fs');
const Ajv2020 = require('ajv/dist/2020').default;
const [toolPath, graphPath] = process.argv.slice(1);
const toolSchema = JSON.parse(fs.readFileSync(toolPath, 'utf8'));
const graphSchema = JSON.parse(fs.readFileSync(graphPath, 'utf8'));
const ajv = new Ajv2020({strict: true, allErrors: true, validateFormats: false});
ajv.addSchema(graphSchema);
const validate = ajv.compile(toolSchema);
const cases = JSON.parse(fs.readFileSync(0, 'utf8'));
process.stdout.write(JSON.stringify(cases.map((item) => Boolean(validate(item)))));
"""
    completed = subprocess.run(
        ["node", "-e", program, str(TOOL_SCHEMA), str(GRAPH_SCHEMA)],
        input=json.dumps(cases),
        check=False,
        capture_output=True,
        text=True,
    )
    if completed.returncode != 0:
        raise AssertionError(completed.stderr or completed.stdout)
    return json.loads(completed.stdout)


class WorkCoordinationToolBoundaryTests(unittest.TestCase):
    def test_complete_current_evidence_admits_graph_analysis(self) -> None:
        result = BOUNDARY.evaluate_envelope(envelope())
        self.assertTrue(result["valid"])
        self.assertTrue(result["toolEvidenceValid"])
        self.assertEqual("analyzed", result["decision"])
        self.assertEqual([], result["findingCodes"])
        self.assertIsNotNone(result["analysis"])
        self.assertEqual("none", result["authorityEffect"])
        self.assertFalse(result["acceptedAsEvidence"])

    def test_provider_substitution_cannot_change_semantic_graph_result(self) -> None:
        baseline = BOUNDARY.evaluate_envelope(envelope())
        alternate = envelope()
        for index, observation in enumerate(alternate["observations"]):
            observation["providerRef"] = f"provider:alternate:{index}"
            observation["adapterRevision"] = "adapter:alternate:v9"
            observation["capabilityRef"] = f"capability:alternate:{index}"
            observation["evidenceRef"] = f"evidence:alternate:{index}"
        actual = BOUNDARY.evaluate_envelope(alternate)
        self.assertEqual(baseline["semanticSnapshotDigest"], actual["semanticSnapshotDigest"])
        self.assertEqual(baseline["semanticGraphDigest"], actual["semanticGraphDigest"])
        self.assertEqual(baseline["analysis"], actual["analysis"])
        self.assertNotEqual(baseline["toolEvidenceDigest"], actual["toolEvidenceDigest"])

    def test_observation_order_is_evidence_and_semantic_invariant(self) -> None:
        baseline = BOUNDARY.evaluate_envelope(envelope())
        permuted = envelope()
        permuted["requiredFactKinds"].reverse()
        permuted["observations"].reverse()
        actual = BOUNDARY.evaluate_envelope(permuted)
        self.assertEqual(baseline, actual)

    def test_unavailable_required_fact_blocks_before_graph_analysis(self) -> None:
        value = envelope()
        observation = value["observations"][0]
        observation["status"] = "unavailable"
        observation["failureCode"] = "provider_unavailable"
        result = BOUNDARY.evaluate_envelope(value)
        self.assertFalse(result["valid"])
        self.assertFalse(result["toolEvidenceValid"])
        self.assertEqual("tool_evidence_unavailable", result["decision"])
        self.assertEqual(["required_fact_not_current"], result["findingCodes"])
        self.assertIsNone(result["analysis"])
        self.assertIsNone(result["semanticGraphDigest"])

    def test_semantic_digest_mismatch_blocks_without_provider_fallback(self) -> None:
        value = envelope()
        value["observations"][0]["semanticSnapshotDigest"] = "d" * 64
        result = BOUNDARY.evaluate_envelope(value)
        self.assertEqual("tool_evidence_unavailable", result["decision"])
        self.assertEqual(["observation_semantic_digest_mismatch"], result["findingCodes"])
        self.assertIsNone(result["analysis"])

    def test_contradictory_current_target_revisions_fail_closed(self) -> None:
        value = envelope()
        duplicate = copy.deepcopy(value["observations"][0])
        duplicate["id"] = "observation:repository:contradiction"
        duplicate["providerRef"] = "provider:repository-alternate"
        duplicate["targetRevision"] = "dddddddddddddddddddddddddddddddddddddddd"
        duplicate["evidenceRef"] = "evidence:repository:contradiction"
        value["observations"].append(duplicate)
        result = BOUNDARY.evaluate_envelope(value)
        self.assertEqual("tool_evidence_unavailable", result["decision"])
        self.assertEqual(["contradictory_current_observations"], result["findingCodes"])
        self.assertIsNone(result["analysis"])

    def test_valid_tool_evidence_cannot_override_graph_rejection(self) -> None:
        value = envelope()
        value["semanticSnapshot"]["observedTargetHead"] = "d" * 40
        new_digest = BOUNDARY.digest(BOUNDARY.normalize_snapshot(value["semanticSnapshot"]))
        value["semanticSnapshotDigest"] = new_digest
        for observation in value["observations"]:
            observation["semanticSnapshotDigest"] = new_digest
        result = BOUNDARY.evaluate_envelope(value)
        self.assertTrue(result["toolEvidenceValid"])
        self.assertFalse(result["valid"])
        self.assertEqual("graph_rejected", result["decision"])
        self.assertEqual(["target_head_drift"], result["findingCodes"])

    def test_unknown_raw_provider_output_is_rejected_and_not_echoed(self) -> None:
        value = envelope()
        value["observations"][0]["rawOutput"] = "private-provider-transcript"
        result = BOUNDARY.evaluate_envelope(value)
        self.assertEqual(["invalid_tool_observation_envelope"], result["findingCodes"])
        self.assertNotIn("private-provider-transcript", json.dumps(result))

    def test_strict_schema_accepts_fixture_and_rejects_raw_output(self) -> None:
        valid = envelope()
        invalid = copy.deepcopy(valid)
        invalid["observations"][0]["rawOutput"] = "not-portable"
        self.assertEqual([True, False], ajv_acceptance([valid, invalid]))

    def test_domain_and_boundary_modules_have_no_external_io_imports(self) -> None:
        allowed = {
            "__future__",
            "hashlib",
            "itertools",
            "json",
            "re",
            "typing",
            "work_coordination_graph",
        }
        for filename in ("work_coordination_graph.py", "work_coordination_tool_boundary.py"):
            tree = ast.parse((SCRIPT_DIR / filename).read_text(encoding="utf-8"))
            imports = set()
            for node in ast.walk(tree):
                if isinstance(node, ast.Import):
                    imports.update(alias.name.split(".")[0] for alias in node.names)
                elif isinstance(node, ast.ImportFrom) and node.module:
                    imports.add(node.module.split(".")[0])
            self.assertEqual(set(), imports - allowed, f"unexpected imports in {filename}")

    def test_cli_is_only_an_inbound_file_adapter(self) -> None:
        completed = subprocess.run(
            [sys.executable, str(CLI), "--input", str(FIXTURE)],
            check=False,
            capture_output=True,
            text=True,
        )
        self.assertEqual(0, completed.returncode, completed.stderr or completed.stdout)
        result = json.loads(completed.stdout)
        self.assertEqual("analyzed", result["decision"])
        self.assertEqual("none", result["authorityEffect"])


if __name__ == "__main__":
    unittest.main()
