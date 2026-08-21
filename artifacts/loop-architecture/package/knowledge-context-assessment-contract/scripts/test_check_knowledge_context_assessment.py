#!/usr/bin/env python3

from __future__ import annotations

import copy
import importlib.util
import json
import unittest
from pathlib import Path


PACKAGE = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("assessment_checker", Path(__file__).with_name("check_knowledge_context_assessment.py"))
assert SPEC and SPEC.loader
CHECKER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CHECKER)


def example() -> dict:
    return json.loads((PACKAGE / "examples" / "knowledge-context-assessment.example.json").read_text(encoding="utf-8"))


class KnowledgeContextAssessmentTest(unittest.TestCase):
    def test_example_is_valid(self) -> None:
        self.assertEqual([], CHECKER.check(example()))

    def test_missing_assessment_identity_is_rejected(self) -> None:
        packet = example()
        packet.pop("assessmentId")
        self.assertTrue(CHECKER.check(packet))

    def test_no_match_cannot_be_sufficient(self) -> None:
        packet = example()
        packet["retrievalObservation"]["status"] = "no_match"
        self.assertTrue(any("non-success" in finding for finding in CHECKER.check(packet)))

    def test_first_arbitrary_claim_is_not_selected(self) -> None:
        packet = example()
        packet["retrievalObservation"]["candidateClaimRefs"] = []
        self.assertTrue(any("retrieval candidates" in finding for finding in CHECKER.check(packet)))

    def test_score_field_is_forbidden(self) -> None:
        packet = example()
        packet["retrievalObservation"]["score"] = 0.99
        self.assertTrue(any("is not allowed" in finding for finding in CHECKER.check(packet)))

    def test_provider_field_is_forbidden(self) -> None:
        packet = example()
        packet["retrievalObservation"]["provider"] = "adapter-a"
        self.assertTrue(any("is not allowed" in finding for finding in CHECKER.check(packet)))

    def test_adapter_private_receipt_value_is_rejected(self) -> None:
        packet = example()
        packet["retrievalObservation"]["adapterReceiptRef"] = (
            "receipt:lightrag:private-workspace:hybrid"
        )
        self.assertTrue(any("adapter-private value" in finding for finding in CHECKER.check(packet)))

    def test_sensitive_and_posix_local_values_are_rejected_recursively(self) -> None:
        for value in ("raw-prompt:synthetic", "runtime-handle:one", "/home/example/private"):
            with self.subTest(value=value):
                packet = example()
                packet["assessment"]["limitations"] = [value]
                self.assertTrue(CHECKER.check(packet))

    def test_nested_reason_codes_and_limitations_reject_private_semantics(self) -> None:
        mutations = (
            ("reasonCodes", "dense-query:tenant-workspace"),
            ("limitations", "endpoint storage/index embedding-model"),
        )
        for field, value in mutations:
            with self.subTest(field=field):
                packet = example()
                if field == "reasonCodes":
                    packet["coverage"][0][field] = [value]
                else:
                    packet["assessment"][field] = [value]
                self.assertTrue(
                    any("adapter-private value" in finding for finding in CHECKER.check(packet))
                )

    def test_embedded_windows_unc_paths_and_secret_shapes_are_rejected(self) -> None:
        values = (
            r"stored at prefix=C:\Users\example\private",
            r"stored at prefix=\\server\share\private",
            "AKIAIOSFODNN7EXAMPLE",
        )
        for value in values:
            with self.subTest(value=value):
                packet = example()
                packet["assessment"]["limitations"] = [value]
                self.assertTrue(CHECKER.check(packet))

    def test_unknown_fields_are_rejected_before_semantics(self) -> None:
        packet = example()
        packet["coverage"][0]["note"] = "query-mode:dense"
        self.assertEqual(["$.coverage[0].note is not allowed"], CHECKER.check(packet))

    def test_quarantined_projection_cannot_be_sufficient(self) -> None:
        packet = example()
        packet["projection"]["assuranceDecision"] = "quarantine"
        self.assertTrue(any("accepted Projection" in finding for finding in CHECKER.check(packet)))

    def test_insufficient_requests_context(self) -> None:
        packet = example()
        packet["assessment"]["status"] = "insufficient"
        self.assertTrue(any("incompatible" in finding for finding in CHECKER.check(packet)))

    def test_absolute_local_path_is_forbidden(self) -> None:
        packet = example()
        packet["assessment"]["limitations"] = ["read /Users/example/private"]
        self.assertTrue(any("absolute local path" in finding for finding in CHECKER.check(packet)))

    def test_block_material_rejects_deferred_material_conflict(self) -> None:
        packet = example()
        packet["conflicts"] = [
            {
                "conflictRef": "conflict:domain-vocabulary",
                "material": True,
                "status": "deferred",
                "claimRefs": ["claim:corpus:mechanism-metadata", "claim:alternate"],
            }
        ]
        findings = CHECKER.check(packet)
        self.assertTrue(any("block_material" in finding for finding in findings))

        packet["assessment"]["status"] = "blocked"
        packet["assessment"]["recommendation"] = "stop"
        self.assertFalse(any("block_material" in finding for finding in CHECKER.check(packet)))


if __name__ == "__main__":
    unittest.main()
