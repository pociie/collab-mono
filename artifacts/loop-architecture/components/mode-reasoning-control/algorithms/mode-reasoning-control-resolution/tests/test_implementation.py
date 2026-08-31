#!/usr/bin/env python3
"""Focused tests for mode reasoning control resolution."""

import copy
import hashlib
import importlib.util
import json
from pathlib import Path
import unittest


ROOT = Path(__file__).resolve().parents[1]
CASES = json.loads((ROOT / "evaluation/cases.json").read_text(encoding="utf-8"))["cases"]
SPEC = importlib.util.spec_from_file_location("mode_reasoning_control", ROOT / "implementation.py")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def digest(value):
    canonical = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


class ModeReasoningControlTests(unittest.TestCase):
    def test_evaluation_cases(self):
        for case in CASES:
            with self.subTest(case=case["id"]):
                payload = copy.deepcopy(case["input"])
                original = copy.deepcopy(payload)
                if "expectedError" in case:
                    with self.assertRaisesRegex(ValueError, f"^{case['expectedError']['message']}$"):
                        MODULE.resolve(payload)
                else:
                    first = MODULE.resolve(payload)
                    second = MODULE.resolve(copy.deepcopy(payload))
                    self.assertEqual(first, second)
                    self.assertEqual(digest(first), case["expectedSha256"])
                    self.assertEqual(first["authorityEffect"], "none")
                    self.assertFalse(first["privateReasoningRequired"])
                    self.assertTrue(first["advisoryBudgetOnly"])
                self.assertEqual(payload, original)

    def test_phase_contract_change_supersedes_current_envelope(self):
        case = next(item for item in CASES if item["id"] == "loop-material-change")
        payload = copy.deepcopy(case["input"])
        payload["materialChanges"] = ["phase_contract", "requirement_scope"]
        result = MODULE.resolve(payload)
        self.assertEqual(result["action"], "supersede_envelope")
        self.assertTrue(result["invokeMetaLoop"])
        self.assertEqual(result["envelopeDisposition"], "supersede")

    def test_recomposed_context_projection_supersedes_current_envelope(self):
        case = next(item for item in CASES if item["id"] == "loop-material-change")
        payload = copy.deepcopy(case["input"])
        payload["materialChanges"] = ["context_projection"]
        result = MODULE.resolve(payload)
        self.assertEqual(result["action"], "supersede_envelope")
        self.assertTrue(result["invokeMetaLoop"])


if __name__ == "__main__":
    unittest.main()
