#!/usr/bin/env python3

import importlib.util
import json
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("check_tool_adapter_manifest.py")
SPEC = importlib.util.spec_from_file_location("adapter_check", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
EXAMPLE = SCRIPT.parents[1] / "examples/orchestration-adapter.example.json"


class AdapterCheckTest(unittest.TestCase):
    def manifest(self):
        return json.loads(EXAMPLE.read_text(encoding="utf-8"))

    def test_example_is_consistent(self):
        self.assertEqual([], MODULE.check(self.manifest()))

    def test_authority_widening_is_rejected(self):
        value = self.manifest()
        value["authority"]["canWidenAssignment"] = True
        self.assertTrue(any("widen" in issue for issue in MODULE.check(value)))

    def test_embedded_command_is_rejected(self):
        value = self.manifest()
        value["command"] = "unsafe"
        self.assertTrue(any("executable" in issue for issue in MODULE.check(value)))

    def test_incomplete_procedural_extension_is_rejected(self):
        value = self.manifest()
        value["extension"] = {"mode": "procedural", "justification": "dynamic discovery"}
        self.assertTrue(any("portRef" in issue for issue in MODULE.check(value)))


if __name__ == "__main__":
    unittest.main()
