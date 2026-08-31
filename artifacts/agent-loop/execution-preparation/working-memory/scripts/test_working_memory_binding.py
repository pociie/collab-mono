#!/usr/bin/env python3

import copy
import importlib.util
import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location(
    "working_memory_binding_checker", ROOT / "scripts" / "check_working_memory_binding.py"
)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
SPEC.loader.exec_module(MODULE)


class WorkingMemoryBindingTest(unittest.TestCase):
    def setUp(self):
        self.valid = json.loads(
            (ROOT / "examples" / "working-memory-binding.example.json").read_text(encoding="utf-8")
        )

    def test_valid_binding_passes(self):
        self.assertTrue(MODULE.validate(copy.deepcopy(self.valid))["valid"])

    def test_all_memory_classes_are_required(self):
        candidate = copy.deepcopy(self.valid)
        del candidate["memory_class_refs"]["recovery"]
        with self.assertRaisesRegex(ValueError, "five memory classes"):
            MODULE.validate(candidate)

    def test_private_content_key_is_rejected(self):
        candidate = copy.deepcopy(self.valid)
        candidate["promptBody"] = "private"
        with self.assertRaisesRegex(ValueError, "prohibited memory content key"):
            MODULE.validate(candidate)

    def test_duplicate_checkpoint_is_rejected(self):
        candidate = copy.deepcopy(self.valid)
        candidate["checkpoint_refs"].append(candidate["checkpoint_refs"][0])
        with self.assertRaisesRegex(ValueError, "must be unique"):
            MODULE.validate(candidate)

    def test_digest_detects_binding_tampering(self):
        candidate = copy.deepcopy(self.valid)
        candidate["session_cursor"] = "memory:example-work:run-001:cursor-2"
        with self.assertRaisesRegex(ValueError, "canonical working-memory binding"):
            MODULE.validate(candidate)

    def test_unknown_metadata_key_is_rejected(self):
        candidate = copy.deepcopy(self.valid)
        candidate["unscopedObservation"] = "opaque"
        with self.assertRaisesRegex(ValueError, "unknown keys"):
            MODULE.validate(candidate)


if __name__ == "__main__":
    unittest.main()
