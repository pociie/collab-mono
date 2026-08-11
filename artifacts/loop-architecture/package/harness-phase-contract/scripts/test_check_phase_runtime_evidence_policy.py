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

    def test_rejects_access_without_purpose_bound_approval(self) -> None:
        packet = example()
        packet["accessRoles"][0]["purposeBoundApprovalRequired"] = False
        self.assertTrue(any("purpose-bound" in message or "schema" in message for _, message in CHECKER.check_policy(packet)))

    def test_rejects_retention_drift(self) -> None:
        packet = example()
        next(item for item in packet["evidenceClasses"] if item["id"] == "terminal_transcript")["retention"] = "P1Y"
        self.assertTrue(any("terminal_transcript retention" in message for _, message in CHECKER.check_policy(packet)))

    def test_rejects_raw_publication(self) -> None:
        packet = example()
        next(item for item in packet["evidenceClasses"] if item["id"] == "user_input_model_output")["publicationSurfaceRefs"] = ["github_work_item"]
        self.assertTrue(any("must not have" in message for _, message in CHECKER.check_policy(packet)))

    def test_rejects_unsafe_publication_allowlist(self) -> None:
        packet = example()
        packet["publicationPolicy"]["allowedContent"] = [
            "raw_prompt",
            "credential",
            "secret",
            "replayable_authority",
            "sanitized_summary",
        ]
        self.assertTrue(any("publication content" in message or "schema" in message for _, message in CHECKER.check_policy(packet)))

    def test_rejects_unencrypted_terminal_transcript(self) -> None:
        packet = example()
        next(item for item in packet["evidenceClasses"] if item["id"] == "terminal_transcript")["handling"] = "metadata_only"
        self.assertTrue(any("terminal_transcript handling" in message for _, message in CHECKER.check_policy(packet)))

    def test_rejects_cross_loop_and_project_adapter_copying(self) -> None:
        packet = example()
        next(item for item in packet["evidenceClasses"] if item["id"] == "sanitized_cross_loop_knowledge")["publicationSurfaceRefs"].append("project_reference")
        self.assertTrue(any("own knowledge adapter" in message for _, message in CHECKER.check_policy(packet)))

    def test_rejects_swapped_knowledge_adapter_locators(self) -> None:
        packet = example()
        artifact = next(item for item in packet["storageSurfaces"] if item["id"] == "artifact_knowledge")
        project = next(item for item in packet["storageSurfaces"] if item["id"] == "project_reference")
        artifact["locator"], project["locator"] = project["locator"], artifact["locator"]
        self.assertTrue(any("allowed binding" in message for _, message in CHECKER.schema_findings(packet)))
        self.assertTrue(any("storage binding" in message for _, message in CHECKER.check_policy(packet)))

    def test_schema_rejects_every_storage_binding_drift(self) -> None:
        baseline = example()
        surfaces = baseline["storageSurfaces"]
        for index, surface in enumerate(surfaces):
            other = surfaces[(index + 1) % len(surfaces)]
            mutations = {
                "locator": other["locator"],
                "contentMode": other["contentMode"],
                "tracked": not surface["tracked"],
                "mutable": not surface["mutable"],
                "allowedClassifications": ["public"],
            }
            for field, value in mutations.items():
                with self.subTest(surface=surface["id"], field=field):
                    packet = copy.deepcopy(baseline)
                    target = next(item for item in packet["storageSurfaces"] if item["id"] == surface["id"])
                    target[field] = value
                    self.assertTrue(CHECKER.schema_findings(packet))

    def test_rejects_mutable_artifact_knowledge(self) -> None:
        packet = example()
        next(item for item in packet["storageSurfaces"] if item["id"] == "artifact_knowledge")["mutable"] = True
        self.assertTrue(any("artifact_knowledge must remain immutable" in message for _, message in CHECKER.check_policy(packet)))

    def test_rejects_missing_promotion_binding(self) -> None:
        packet = example()
        packet["evidenceClasses"][0]["promotionBindingRequirements"].remove("legalHoldState")
        self.assertTrue(any("promotion binding" in message or "schema" in message for _, message in CHECKER.check_policy(packet)))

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

    def test_rejects_legal_hold_without_owner_or_start_fields(self) -> None:
        packet = example()
        packet["deletionPolicy"]["legalHold"]["requiredFields"].remove("ownerRef")
        self.assertTrue(any("legal hold records" in message or "schema" in message for _, message in CHECKER.check_policy(packet)))

    def test_rejects_missing_backup_purge_receipt(self) -> None:
        packet = example()
        packet["deletionPolicy"]["backupPurgeReceiptRequired"] = False
        self.assertTrue(any("backup purge" in message or "schema" in message for _, message in CHECKER.check_policy(packet)))

    def test_rejects_missing_invalidation(self) -> None:
        packet = copy.deepcopy(example())
        packet["invalidationTriggers"].remove("evidence_missing_or_expired")
        self.assertTrue(any("invalidation triggers" in message for _, message in CHECKER.check_policy(packet)))

    def test_rejects_meaningless_review_triggers(self) -> None:
        packet = example()
        packet["review"]["earlyTriggers"] = ["one", "two", "three", "four", "five"]
        self.assertTrue(any("review requires" in message or "schema" in message for _, message in CHECKER.check_policy(packet)))

    def test_cli_checker_applies_adjacent_schema(self) -> None:
        packet = example()
        del packet["decisionRef"]
        self.assertTrue(any("schema $ is missing decisionRef" in message for _, message in CHECKER.check_policy(packet)))


if __name__ == "__main__":
    unittest.main()
