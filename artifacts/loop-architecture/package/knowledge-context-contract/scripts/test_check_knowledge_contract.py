#!/usr/bin/env python3
"""Tests for the knowledge context and change-set report-only checker."""

from __future__ import annotations

import copy
import importlib.util
import json
import unittest
from pathlib import Path


PACKAGE = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("knowledge_checker", Path(__file__).with_name("check_knowledge_contract.py"))
assert SPEC and SPEC.loader
CHECKER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CHECKER)


def load_example(name: str) -> dict:
    return json.loads((PACKAGE / "examples" / name).read_text(encoding="utf-8"))


class KnowledgeContractTest(unittest.TestCase):
    def test_context_example_is_valid(self) -> None:
        self.assertEqual([], CHECKER.check_context(load_example("task-context.example.json")))

    def test_change_set_example_is_valid(self) -> None:
        self.assertEqual([], CHECKER.check_change_set(load_example("knowledge-change-set.example.json")))

    def test_context_rejects_selected_identity_drift(self) -> None:
        packet = load_example("task-context.example.json")
        packet["composition"]["selectedIds"] = ["knowledge:other"]
        self.assertTrue(any("selectedIds" in message for _, message in CHECKER.check_context(packet)))

    def test_context_rejects_missing_fact_source(self) -> None:
        packet = load_example("task-context.example.json")
        packet["items"][0]["claims"][0]["sourceRefs"] = ["source:missing"]
        self.assertTrue(any("missing sources" in message for _, message in CHECKER.check_context(packet)))

    def test_context_rejects_stale_item_under_strict_policy(self) -> None:
        packet = load_example("task-context.example.json")
        packet["items"][0]["freshness"]["state"] = "stale"
        self.assertTrue(any("exclude_stale" in message for _, message in CHECKER.check_context(packet)))

    def test_context_rejects_absolute_locator(self) -> None:
        packet = load_example("task-context.example.json")
        packet["items"][0]["contentRef"]["locator"] = "/tmp/private.md"
        self.assertTrue(any("non-portable" in message for _, message in CHECKER.check_context(packet)))

    def test_add_rejects_expected_digest(self) -> None:
        packet = load_example("knowledge-change-set.example.json")
        packet["operations"][0]["targetContentRef"]["expectedDigest"] = "sha256:" + "a" * 64
        self.assertTrue(any("add must not" in message for _, message in CHECKER.check_change_set(packet)))

    def test_update_requires_expected_digest(self) -> None:
        packet = load_example("knowledge-change-set.example.json")
        packet["operations"][0]["action"] = "update"
        self.assertTrue(any("requires expectedDigest" in message for _, message in CHECKER.check_change_set(packet)))

    def test_validator_must_be_independent(self) -> None:
        packet = load_example("knowledge-change-set.example.json")
        packet["publication"]["validatorRef"] = packet["operations"][0]["authorAssignmentRef"]
        self.assertTrue(any("differ" in message for _, message in CHECKER.check_change_set(packet)))

    def test_sensitive_key_is_rejected(self) -> None:
        packet = copy.deepcopy(load_example("task-context.example.json"))
        packet["rawPrompt"] = "do the thing"
        self.assertTrue(any("forbidden sensitive" in message for _, message in CHECKER.check_context(packet)))


if __name__ == "__main__":
    unittest.main()
