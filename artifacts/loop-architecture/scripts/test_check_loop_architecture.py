#!/usr/bin/env python3
"""Focused tests for the common Loop Architecture checker."""

from __future__ import annotations

import tempfile
import unittest
from pathlib import Path

from check_loop_architecture import json_integrity_findings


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


if __name__ == "__main__":
    unittest.main()
