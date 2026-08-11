#!/usr/bin/env python3
"""Regression tests for the phase runtime evidence policy checker."""

from __future__ import annotations

import copy
import importlib.util
import json
import unittest
from pathlib import Path


PACKAGE = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("phase_evidence_policy_checker", Path(__file__).with_name("check_phase_runtime_evidence_policy.py"))
assert SPEC and SPEC.loader
CHECKER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CHECKER)


def example() -> dict:
    return json.loads((PACKAGE / "examples" / "phase-runtime-evidence-policy.example.json").read_text(encoding="utf-8"))


class PhaseRuntimeEvidencePolicyTest(unittest.TestCase):
    def test_example_is_valid(self) -> None:
        self.assertEqual([], CHECKER.check_policy(example()))

    def test_rejects_second_canonical_root(self) -> None:
        packet = example()
        packet["compatibilitySurface"]["mode"] = "read_only_projection"
        self.assertTrue(any("compatibility" in message for _, message in CHECKER.check_policy(packet)))

    def test_rejects_restricted_tracked_knowledge(self) -> None:
        packet = example()
        next(item for item in packet["storageSurfaces"] if item["id"] == "artifact_knowledge")["allowedClassifications"].append("restricted")
        self.assertTrue(any("restricted" in message for _, message in CHECKER.check_policy(packet)))

    def test_rejects_sqlite_content_bytes(self) -> None:
        packet = example()
        next(item for item in packet["storageSurfaces"] if item["id"] == "sqlite_metadata_ledger")["contentMode"] = "approved_content_bytes"
        self.assertTrue(any("SQLite" in message for _, message in CHECKER.check_policy(packet)))

    def test_rejects_missing_access_receipt(self) -> None:
        packet = example()
        packet["accessRoles"][0]["accessReceiptRequired"] = False
        self.assertTrue(any("access must require" in message for _, message in CHECKER.check_policy(packet)))

    def test_rejects_retention_drift(self) -> None:
        packet = example()
        next(item for item in packet["evidenceClasses"] if item["id"] == "terminal_transcript")["retention"] = "P1Y"
        self.assertTrue(any("terminal_transcript retention" in message for _, message in CHECKER.check_policy(packet)))

    def test_rejects_raw_publication(self) -> None:
        packet = example()
        next(item for item in packet["evidenceClasses"] if item["id"] == "user_input_model_output")["publicationSurfaceRefs"] = ["github_work_item"]
        self.assertTrue(any("must not have" in message for _, message in CHECKER.check_policy(packet)))

    def test_rejects_storage_for_prohibited_content(self) -> None:
        packet = example()
        next(
            item
            for item in packet["evidenceClasses"]
            if item["id"] == "prohibited_sensitive_or_authority_content"
        )["primarySurfaceId"] = "sqlite_metadata_ledger"
        self.assertTrue(any("must not name" in message for _, message in CHECKER.check_policy(packet)))

    def test_rejects_backup_purge_drift(self) -> None:
        packet = example()
        packet["deletionPolicy"]["backupPurgeGrace"] = "P90D"
        self.assertTrue(any("P30D" in message for _, message in CHECKER.check_policy(packet)))

    def test_rejects_incomplete_legal_hold(self) -> None:
        packet = example()
        packet["deletionPolicy"]["legalHold"]["releaseReceiptRequired"] = False
        self.assertTrue(any("releaseReceiptRequired" in message for _, message in CHECKER.check_policy(packet)))

    def test_rejects_missing_invalidation(self) -> None:
        packet = copy.deepcopy(example())
        packet["invalidationTriggers"].remove("evidence_missing_or_expired")
        self.assertTrue(any("missing invalidation" in message for _, message in CHECKER.check_policy(packet)))


if __name__ == "__main__":
    unittest.main()
