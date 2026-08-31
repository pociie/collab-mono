#!/usr/bin/env python3

from __future__ import annotations

import importlib.util
import json
import subprocess
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("inspect_loop_conformance.py")
SPEC = importlib.util.spec_from_file_location("inspect_loop_conformance", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC and SPEC.loader
SPEC.loader.exec_module(MODULE)
TARGET = "artifacts/agent-loop/execution-preparation/context-resolution/loop.yaml"


class InspectionTest(unittest.TestCase):
    def test_conformant_target_produces_stable_report(self):
        native = {"ok": True, "issues": [], "loops": 1, "loopRef": TARGET}

        def runner(*args, **kwargs):
            return subprocess.CompletedProcess(args[0], 0, json.dumps(native), "")

        first = MODULE.inspect(TARGET, runner=runner)
        second = MODULE.inspect(TARGET, runner=runner)
        self.assertEqual(first, second)
        self.assertEqual(first["disposition"], "conformant")
        self.assertEqual(MODULE.check_report(first), [])

    def test_native_findings_remain_attributable(self):
        native = {"ok": False, "issues": ["gate_ref:target:gate"], "loops": 1, "loopRef": TARGET}

        def runner(*args, **kwargs):
            return subprocess.CompletedProcess(args[0], 1, json.dumps(native), "")

        report = MODULE.inspect(TARGET, runner=runner)
        self.assertEqual(report["disposition"], "nonconformant")
        self.assertEqual(report["findings"], ["gate_ref:target:gate"])

    def test_non_loop_target_is_rejected(self):
        with self.assertRaises(ValueError):
            MODULE.inspect("artifacts/loop-architecture/README.md")

    def test_report_change_invalidates_digest(self):
        native = {"ok": True, "issues": [], "loops": 1, "loopRef": TARGET}

        def runner(*args, **kwargs):
            return subprocess.CompletedProcess(args[0], 0, json.dumps(native), "")

        report = MODULE.inspect(TARGET, runner=runner)
        report["limitations"].append("changed")
        self.assertIn("digest", MODULE.check_report(report))


if __name__ == "__main__":
    unittest.main()
