#!/usr/bin/env python3

from __future__ import annotations

import copy
import importlib.util
import json
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("check_tool_adapter_qualification.py")
SPEC = importlib.util.spec_from_file_location("qualification_check", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
EXAMPLE = SCRIPT.parents[1] / "examples/orca-orchestration-qualification.failed.example.json"


class QualificationCheckTest(unittest.TestCase):
    def record(self) -> dict:
        return json.loads(EXAMPLE.read_text(encoding="utf-8"))

    def test_failed_orca_fixture_is_valid_and_unsuccessful(self) -> None:
        value = self.record()
        self.assertEqual([], MODULE.check(value))
        report = MODULE.summary(value)
        self.assertTrue(report["ok"])
        self.assertEqual("closed_unsuccessful", report["status"])
        self.assertFalse(report["providerFailureConfirmed"])

    def test_unknown_required_stage_cannot_be_qualified(self) -> None:
        value = self.record()
        value["status"] = "qualified"
        self.assertTrue(any("requires every required stage" in issue for issue in MODULE.check(value)))

    def test_release_does_not_repair_missing_archive(self) -> None:
        value = self.record()
        archive = next(item for item in value["stages"] if item["stage"] == "evidence_archived")
        archive["result"] = "verified"
        archive.pop("failure")
        self.assertTrue(any("archiveResult" in issue for issue in MODULE.check(value)))

    def test_provider_failure_requires_confirmed_provider_root_cause(self) -> None:
        value = self.record()
        value["providerFailureConfirmed"] = True
        self.assertTrue(any("confirmed provider root cause" in issue for issue in MODULE.check(value)))

    def test_failed_and_unknown_stages_require_typed_failures(self) -> None:
        value = self.record()
        session = next(item for item in value["stages"] if item["stage"] == "session_reported")
        session.pop("failure")
        self.assertTrue(any("session_reported unknown" in issue for issue in MODULE.check(value)))

    def test_verified_stage_rejects_failure_payload(self) -> None:
        value = self.record()
        started = next(item for item in value["stages"] if item["stage"] == "process_started")
        started["failure"] = {"category": "degraded", "detailCode": "not_allowed"}
        self.assertTrue(any("process_started verified" in issue for issue in MODULE.check(value)))

    def test_portable_record_rejects_private_surfaces(self) -> None:
        cases = [
            ("terminalHandle", "term_123456abcdef"),
            ("promptBody", "do the private task"),
            ("note", "/Users/example/private/output.json"),
            ("note", "ghp_1234567890abcdefghij"),
        ]
        for key, content in cases:
            with self.subTest(key=key, content=content):
                value = self.record()
                value[key] = content
                self.assertTrue(MODULE.check(value))

    def test_closed_contract_rejects_unknown_fields(self) -> None:
        value = self.record()
        value["opaqueProviderEscape"] = "not-permitted"
        self.assertTrue(any("is not allowed" in issue for issue in MODULE.check(value)))

    def test_every_lifecycle_stage_is_required_in_projection(self) -> None:
        value = self.record()
        value["stages"] = value["stages"][:-1]
        self.assertTrue(any("every canonical lifecycle stage" in issue for issue in MODULE.check(value)))

    def test_closed_unsuccessful_must_be_terminal(self) -> None:
        value = self.record()
        value["stop"]["terminal"] = False
        self.assertTrue(any("terminal stop" in issue for issue in MODULE.check(value)))

    def test_input_is_not_mutated(self) -> None:
        value = self.record()
        before = copy.deepcopy(value)
        MODULE.check(value)
        self.assertEqual(before, value)


if __name__ == "__main__":
    unittest.main()
