#!/usr/bin/env python3
"""Focused tests for the common Loop Architecture checker."""

from __future__ import annotations

import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace

from check_loop_architecture import (
    COMPOSED_CHECKS,
    REQUIRED_PATHS,
    composed_check_findings,
    json_integrity_findings,
)

REPOSITORY_ROOT = Path(__file__).resolve().parents[3]


class JsonIntegrityTest(unittest.TestCase):
    def check_text(self, text: str):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "candidate.json"
            path.write_text(text, encoding="utf-8")
            return json_integrity_findings(path)

    def test_valid_nested_json_has_no_findings(self) -> None:
        self.assertEqual(self.check_text('{"outer":{"left":1,"right":2}}'), [])

    def test_duplicate_key_is_rejected_before_schema_validation(self) -> None:
        findings = self.check_text('{"outer":{"responsibilityId":"a","responsibilityId":"b"}}')
        self.assertEqual(len(findings), 1)
        self.assertIn("duplicate JSON object key", findings[0].message)
        self.assertIn("responsibilityId", findings[0].message)

    def test_invalid_json_is_separate_from_duplicate_key(self) -> None:
        findings = self.check_text('{"outer":')
        self.assertEqual(len(findings), 1)
        self.assertIn("invalid JSON before schema validation", findings[0].message)

    def test_duplicate_responsibility_identity_is_rejected_with_collection_locations(self) -> None:
        findings = self.check_text(
            '{"responsibilities":['
            '{"responsibilityId":"writer"},'
            '{"responsibilityId":"writer"}]}'
        )
        self.assertEqual(len(findings), 1)
        self.assertIn("duplicate semantic responsibilityId", findings[0].message)
        self.assertIn("$.responsibilities[0]", findings[0].message)

    def test_same_responsibility_identity_in_distinct_collections_is_not_conflated(self) -> None:
        findings = self.check_text(
            '{"declared":[{"responsibilityId":"writer"}],'
            '"projection":[{"responsibilityId":"writer"}]}'
        )
        self.assertEqual(findings, [])


class SemanticIrCompositionTest(unittest.TestCase):
    def test_required_paths_cover_the_complete_semantic_ir_mechanism(self) -> None:
        for relative in (
            "package/architecture-domain-research-contract/schemas/architecture-domain-semantic-ir.schema.json",
            "package/architecture-domain-research-contract/examples/artifact-architecture-domain-semantic-ir.example.json",
            "package/architecture-domain-research-contract/scripts/check_architecture_domain_semantic_ir.cjs",
            "package/architecture-domain-research-contract/scripts/test_check_architecture_domain_semantic_ir.cjs",
            "package/semantic-rule-responsibility-contract/README.md",
            "package/semantic-rule-responsibility-contract/schemas/semantic-rule-responsibility-catalog.schema.json",
            "package/semantic-rule-responsibility-contract/examples/artifact-semantic-rule-responsibility-catalog.candidate.json",
            "package/semantic-rule-responsibility-contract/scripts/generate_semantic_rule_responsibility_candidate.cjs",
            "package/semantic-rule-responsibility-contract/scripts/check_semantic_rule_responsibility.cjs",
            "package/semantic-rule-responsibility-contract/scripts/test_check_semantic_rule_responsibility.cjs",
            "package/operation-order-lifecycle-contract/README.md",
            "package/operation-order-lifecycle-contract/schemas/operation-order-lifecycle-contract.schema.json",
            "package/operation-order-lifecycle-contract/vocabularies/property-semantics.json",
            "package/operation-order-lifecycle-contract/examples/operation-order-lifecycle.candidate.json",
            "package/operation-order-lifecycle-contract/fixtures/adversarial-fixtures.json",
            "package/operation-order-lifecycle-contract/scripts/operation_order_lifecycle_model.cjs",
            "package/operation-order-lifecycle-contract/scripts/generate_operation_order_lifecycle_candidate.cjs",
            "package/operation-order-lifecycle-contract/scripts/check_operation_order_lifecycle.cjs",
            "package/operation-order-lifecycle-contract/scripts/test_check_operation_order_lifecycle.cjs",
        ):
            self.assertIn(relative, REQUIRED_PATHS)

    def test_composed_check_ids_are_unique_and_stable(self) -> None:
        identifiers = [check_id for check_id, _ in COMPOSED_CHECKS]
        self.assertIn("checker:registry:check", identifiers)
        self.assertIn("checker:phase-realization:example", identifiers)
        self.assertIn("checker:documentation-surface:check", identifiers)
        self.assertIn("checker:runtime-parity:example", identifiers)
        self.assertIn("checker:final-evaluation:test", identifiers)
        self.assertIn("checker:portable-docs:check", identifiers)
        self.assertNotIn("checker:knowledge-adoption:generation", identifiers)
        self.assertNotIn("checker:engineering-operation:generation", identifiers)
        self.assertEqual(len(identifiers), len(set(identifiers)))

    def test_composed_checks_execute_and_name_a_failure(self) -> None:
        commands: list[tuple[str, ...]] = []

        failing = COMPOSED_CHECKS[3][1]

        def runner(command, **kwargs):
            commands.append(command)
            self.assertFalse(kwargs["check"])
            self.assertTrue(kwargs["capture_output"])
            self.assertEqual(kwargs["env"]["PYTHONDONTWRITEBYTECODE"], "1")
            return SimpleNamespace(returncode=1 if command == failing else 0)

        findings = composed_check_findings(runner=runner)
        self.assertEqual(commands, [command for _, command in COMPOSED_CHECKS])
        self.assertEqual(len(findings), 1)
        self.assertIn(COMPOSED_CHECKS[3][0], findings[0].message)

    def test_composed_checks_reject_write_effect(self) -> None:
        snapshots = iter(({"README.md": "before"}, {"README.md": "after"}))

        def runner(command, **kwargs):
            return SimpleNamespace(returncode=0)

        findings = composed_check_findings(
            checks=(("checker:test:no-write", ("python3", "test.py")),),
            runner=runner,
            snapshotter=lambda: next(snapshots),
        )
        self.assertEqual(len(findings), 1)
        self.assertIn("mutated repository files", findings[0].message)

    def test_ci_clone_preserves_digest_bound_history(self) -> None:
        workflow = (REPOSITORY_ROOT / ".woodpecker/ci-loop-architecture.yml").read_text(
            encoding="utf-8"
        )
        self.assertIn("      partial: false\n", workflow)
        self.assertIn("      depth: 0\n", workflow)


if __name__ == "__main__":
    unittest.main()
