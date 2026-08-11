#!/usr/bin/env python3

import importlib.util
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[5]
MODULE_PATH = Path(__file__).with_name("check_work_objective_change.py")
SPEC = importlib.util.spec_from_file_location("objective_change", MODULE_PATH)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
EXAMPLE = ROOT / "artifacts/loop-architecture/package/work-objective-change-contract/examples/fan-out-replan.example.json"


class ObjectiveChangeTest(unittest.TestCase):
    def packet(self):
        return json.loads(EXAMPLE.read_text(encoding="utf-8"))

    def test_example_is_ready(self):
        self.assertEqual([], MODULE.check(self.packet()))

    def test_stale_ack_fences_ready(self):
        packet = self.packet()
        packet["messages"][0]["acknowledgement"]["objectiveRevision"] = 1
        messages = [message for _, message in MODULE.check(packet)]
        self.assertTrue(any("stale" in message for message in messages))
        self.assertTrue(any("ready convergence" in message for message in messages))

    def test_duplicate_assignment_is_rejected(self):
        packet = self.packet()
        duplicate = dict(packet["messages"][0])
        duplicate["messageId"] = "message:duplicate"
        packet["messages"].append(duplicate)
        messages = [message for _, message in MODULE.check(packet)]
        self.assertTrue(any("duplicate assignment" in message for message in messages))

    def test_sensitive_content_key_is_rejected(self):
        packet = self.packet()
        packet["rawPrompt"] = "not allowed"
        messages = [message for _, message in MODULE.check(packet)]
        self.assertTrue(any("sensitive" in message for message in messages))


if __name__ == "__main__":
    unittest.main()
