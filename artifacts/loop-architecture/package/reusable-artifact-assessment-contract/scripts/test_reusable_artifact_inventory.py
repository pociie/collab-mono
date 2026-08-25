#!/usr/bin/env python3
"""Deterministic tests for reusable artifact inventory generation and checking."""

from __future__ import annotations

import importlib.util
import json
import sys
import tempfile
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


GENERATOR = load_module("test_reusable_inventory_generator", SCRIPT_DIR / "generate_reusable_artifact_inventory.py")
CHECKER = load_module("test_reusable_inventory_checker", SCRIPT_DIR / "check_reusable_artifact_inventory.py")
REPO = SCRIPT_DIR.parents[4]


class ReusableArtifactInventoryTests(unittest.TestCase):
    def test_generation_is_deterministic_and_partitioned(self) -> None:
        first = GENERATOR.build_inventory(REPO)
        second = GENERATOR.build_inventory(REPO)
        self.assertEqual(first, second)
        members = [path for unit in first["units"] for path in unit["sourceMembers"]]
        unresolved = first["unresolvedSourceMembers"]
        self.assertEqual(len(members), len(set(members)))
        self.assertFalse(set(members).intersection(unresolved))
        self.assertEqual(first["sourceSnapshot"]["memberCount"], len(members) + len(unresolved))

    def test_disposable_generated_projections_are_excluded_from_source_snapshot(self) -> None:
        inventory = GENERATOR.build_inventory(REPO)
        excluded = inventory["sourceSnapshot"]["excludedGeneratedMembers"]
        self.assertEqual(list(GENERATOR.EXCLUDED_GENERATED_MEMBERS), excluded)
        source_members = {
            path
            for unit in inventory["units"]
            for path in unit["sourceMembers"]
        } | set(inventory["unresolvedSourceMembers"])
        self.assertTrue(excluded)
        self.assertTrue(set(excluded).isdisjoint(source_members))
        for required in (
            GENERATOR.INVENTORY_PATH.as_posix(),
            "artifacts/loop-architecture/package/documentation-surface-contract/"
            "vocabularies/documentation-surface-catalog.json",
            "artifacts/loop-architecture/package/artifact-improvement-cycle-contract/"
            "examples/artifact-portfolio.current.snapshot.json",
            "artifacts/loop-architecture/package/artifact-improvement-cycle-contract/"
            "examples/artifact-semantic-consumer-graph.current.json",
        ):
            self.assertIn(required, excluded)

    def test_expected_anchor_families_are_discovered(self) -> None:
        inventory = GENERATOR.build_inventory(REPO)
        classes = inventory["summary"]["countsByBaseClass"]
        for required in ("loop", "skill", "agent_profile", "hook", "contract_checker", "knowledge_reference"):
            self.assertGreater(classes.get(required, 0), 0, required)

    def test_framework_scope_is_exact_and_other_scope_is_not_inferred(self) -> None:
        inventory = GENERATOR.build_inventory(REPO)
        for unit in inventory["units"]:
            if all(path.startswith("artifacts/loop-architecture/") for path in unit["sourceMembers"]):
                self.assertEqual("framework", unit["scope"]["value"])
                self.assertEqual("exact", unit["scope"]["evidenceClassification"])
            else:
                self.assertEqual("unresolved", unit["scope"]["value"])

    def test_real_inventory_and_view_match_generation(self) -> None:
        inventory_path = REPO / GENERATOR.INVENTORY_PATH
        inventory = json.loads(inventory_path.read_text(encoding="utf-8"))
        self.assertEqual([], CHECKER.check_inventory(inventory, REPO, True))

    def test_checker_rejects_duplicate_member_owner_and_missing_target(self) -> None:
        inventory = GENERATOR.build_inventory(REPO)
        self.assertGreaterEqual(len(inventory["units"]), 2)
        duplicated = json.loads(json.dumps(inventory))
        duplicated["units"][1]["sourceMembers"].append(duplicated["units"][0]["sourceMembers"][0])
        duplicated["units"][1]["sourceMembers"].sort()
        self.assertIn("duplicate_member_owner", CHECKER.check_inventory(duplicated, REPO, False))
        missing = json.loads(json.dumps(inventory))
        missing["units"][0]["relationships"].append({
            "type": "depends_on",
            "targetKind": "inventory_unit",
            "target": "contract:missing",
            "targetDigest": "0" * 64,
            "evidenceClassification": "inferred",
            "evidenceRefs": [],
        })
        self.assertIn("relationship_target_missing", CHECKER.check_inventory(missing, REPO, False))

    def test_checker_rejects_specialization_base_mismatch(self) -> None:
        inventory = GENERATOR.build_inventory(REPO)
        mismatched = json.loads(json.dumps(inventory))
        mismatched["units"][0]["baseResponsibilityClass"] = "knowledge_reference"
        mismatched["units"][0]["specialization"] = "prompt_contract"
        self.assertIn("specialization_base_mismatch", CHECKER.check_inventory(mismatched, REPO, False))

    def test_contract_packages_are_not_misclassified_as_owned_outputs(self) -> None:
        inventory = GENERATOR.build_inventory(REPO)
        units = {unit["id"]: unit for unit in inventory["units"]}
        self.assertIsNone(units["contract:workspace-memory-operation-contract"]["specialization"])
        self.assertIsNone(units["contract:knowledge-context-assessment-contract"]["specialization"])

    def test_checker_rejects_privacy_negative_card(self) -> None:
        path = REPO / "artifacts/loop-architecture/package/reusable-artifact-assessment-contract/examples/reusable-artifact-responsibility-card.example.json"
        card = json.loads(path.read_text(encoding="utf-8"))
        negative = json.loads(json.dumps(card))
        negative["sourceMembers"] = ["/Users/example/private/prompt.txt"]
        findings = CHECKER.check_card(negative)
        self.assertTrue(any(item.startswith("privacy_absolute_path") for item in findings))
        self.assertIn("source_members", findings)

    def test_checker_rejects_stale_card_integrity(self) -> None:
        path = REPO / "artifacts/loop-architecture/package/reusable-artifact-assessment-contract/examples/reusable-artifact-responsibility-card.example.json"
        card = json.loads(path.read_text(encoding="utf-8"))
        card["purpose"] += " changed"
        self.assertIn("integrity_mismatch", CHECKER.check_card(card))

    def test_fixture_inventory_finds_unresolved_member(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            repo = Path(temporary)
            (repo / "artifacts/misc").mkdir(parents=True)
            (repo / "artifacts/misc/unknown.bin").write_bytes(b"unknown")
            inventory = GENERATOR.build_inventory(repo)
            self.assertEqual(["artifacts/misc/unknown.bin"], inventory["unresolvedSourceMembers"])


if __name__ == "__main__":
    unittest.main()
