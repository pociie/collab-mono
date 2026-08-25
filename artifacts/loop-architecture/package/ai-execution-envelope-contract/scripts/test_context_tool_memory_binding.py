#!/usr/bin/env python3
"""Adversarial tests for the context/tool/memory binding checker."""

from __future__ import annotations

import copy
import json
import tempfile
import unittest
from pathlib import Path

from check_context_tool_memory_binding import (
    canonical_digest,
    load_json,
    validate_binding,
    validate_receipt,
)

ROOT = Path(__file__).resolve().parents[1]
EXAMPLES = ROOT / "examples"


def signed(document: dict) -> dict:
    value = copy.deepcopy(document)
    value["integrity"]["digest"] = canonical_digest(value)
    return value


class ContextToolMemoryBindingTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.binding = load_json(EXAMPLES / "context-tool-memory-binding.example.json")
        cls.receipt = load_json(EXAMPLES / "loop-step-receipt.example.json")

    def test_examples_pass(self) -> None:
        self.assertEqual([], validate_binding(self.binding))
        self.assertEqual([], validate_receipt(self.receipt, self.binding))

    def test_claim_omission_must_be_explicit(self) -> None:
        binding = copy.deepcopy(self.binding)
        binding["context"]["selectedClaimRefs"].pop()
        binding = signed(binding)
        self.assertTrue(any("partition" in issue for issue in validate_binding(binding)))

    def test_mutating_tool_requires_pre_and_post_read(self) -> None:
        binding = copy.deepcopy(self.binding)
        binding["tools"]["selectedTools"][0]["postReadRequired"] = False
        binding = signed(binding)
        self.assertTrue(any("postReadRequired" in issue for issue in validate_binding(binding)))

    def test_reusable_memory_requires_validation_and_owner(self) -> None:
        receipt = copy.deepcopy(self.receipt)
        receipt["memoryTransitions"][0]["disposition"] = "accepted"
        receipt = signed(receipt)
        issues = validate_receipt(receipt, self.binding)
        self.assertTrue(any("validationRef" in issue for issue in issues))
        self.assertTrue(any("ownerDecisionRef" in issue for issue in issues))

    def test_invalidated_context_cannot_continue(self) -> None:
        receipt = copy.deepcopy(self.receipt)
        receipt["contextTransition"]["transitionKind"] = "invalidated"
        receipt["next"]["decision"] = "continue"
        receipt = signed(receipt)
        self.assertTrue(any("cannot continue" in issue for issue in validate_receipt(receipt, self.binding)))

    def test_unknown_mutation_cannot_be_settled(self) -> None:
        receipt = copy.deepcopy(self.receipt)
        receipt["toolAttempts"][0]["result"] = "unknown"
        receipt = signed(receipt)
        self.assertTrue(any("cannot be settled" in issue for issue in validate_receipt(receipt, self.binding)))

    def test_portable_documents_reject_runtime_handles(self) -> None:
        binding = copy.deepcopy(self.binding)
        binding["runtimeHandle"] = "terminal:42"
        binding = signed(binding)
        self.assertTrue(any("prohibited portable content" in issue for issue in validate_binding(binding)))

    def test_canonical_digest_survives_json_round_trip(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / "binding.json"
            target.write_text(json.dumps(self.binding, ensure_ascii=False, indent=4), encoding="utf-8")
            self.assertEqual(canonical_digest(self.binding), canonical_digest(load_json(target)))


if __name__ == "__main__":
    unittest.main()
