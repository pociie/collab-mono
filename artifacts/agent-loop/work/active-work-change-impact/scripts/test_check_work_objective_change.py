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
EXAMPLE = ROOT / "artifacts/agent-loop/work/active-work-change-impact/examples/fan-out-replan.example.json"


class ObjectiveChangeTest(unittest.TestCase):
    def packet(self):
        return json.loads(EXAMPLE.read_text(encoding="utf-8"))

    def test_example_is_ready(self):
        self.assertEqual([], MODULE.check(self.packet()))

    def test_stale_acceptance_fences_ready(self):
        packet = self.packet()
        packet["targets"][0]["ownerAcceptance"]["objectiveRevision"] = 1
        messages = [message for _, message in MODULE.check(packet)]
        self.assertTrue(any("missingAcceptanceRefs" in message for message in messages))
        self.assertTrue(any("incomplete receipt chain" in message for message in messages))

    def test_duplicate_target_is_rejected(self):
        packet = self.packet()
        duplicate = dict(packet["targets"][0])
        packet["targets"].append(duplicate)
        messages = [message for _, message in MODULE.check(packet)]
        self.assertTrue(any("duplicate targetRef" in message for message in messages))

    def test_owner_acceptance_requires_exact_receiver_alignment_digest(self):
        packet = self.packet()
        packet["targets"][0]["ownerAcceptance"]["alignmentDecisionDigest"] = (
            "sha256:" + "f" * 64
        )
        messages = [message for _, message in MODULE.check(packet)]
        self.assertTrue(any("alignment digest mismatch" in message for message in messages))
        self.assertTrue(any("missingAcceptanceRefs" in message for message in messages))

    def test_scalar_acknowledgement_without_alignment_cannot_be_consumed(self):
        packet = self.packet()
        packet["targets"][0]["alignmentStatus"] = "clarification_required"
        packet["targets"][0]["alignmentDecisionRef"] = ""
        messages = [message for _, message in MODULE.check(packet)]
        self.assertTrue(any("alignmentDecisionRef is required" in message for message in messages))
        self.assertTrue(any("alignment is not consumable" in message for message in messages))
        self.assertTrue(any("missingAcceptanceRefs" in message for message in messages))

    def test_transport_or_architecture_coupling_is_rejected(self):
        packet = self.packet()
        packet["targets"][0]["architecturePattern"] = "fan_out_fan_in"
        messages = [message for _, message in MODULE.check(packet)]
        self.assertTrue(any("architecture coupled" in message for message in messages))

    def test_sensitive_content_key_is_rejected(self):
        packet = self.packet()
        packet["rawPrompt"] = "not allowed"
        messages = [message for _, message in MODULE.check(packet)]
        self.assertTrue(any("sensitive" in message for message in messages))


if __name__ == "__main__":
    unittest.main()
