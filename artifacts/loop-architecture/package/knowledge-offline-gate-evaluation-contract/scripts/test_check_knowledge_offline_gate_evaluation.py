#!/usr/bin/env python3

from __future__ import annotations

import copy
import importlib.util
import json
import unittest
from pathlib import Path


PACKAGE = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("offline_checker", Path(__file__).with_name("check_knowledge_offline_gate_evaluation.py"))
assert SPEC and SPEC.loader
CHECKER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CHECKER)


def dataset() -> dict:
    return json.loads((PACKAGE / "examples" / "knowledge-offline-gate-evaluation.example.json").read_text(encoding="utf-8"))


class KnowledgeOfflineGateEvaluationTest(unittest.TestCase):
    def test_example_is_valid(self) -> None:
        self.assertEqual([], CHECKER.check(dataset()))

    def test_missing_dataset_revision_is_rejected(self) -> None:
        candidate = dataset()
        candidate.pop("datasetRevision")
        self.assertTrue(CHECKER.check(candidate))

    def test_unavailable_is_not_no_match(self) -> None:
        self.assertEqual(("unknown", "request_context"), CHECKER.derive({"retrievalStatus": "unavailable", "requiredCount": 1, "selectedClaimCount": 0}))
        self.assertEqual(("insufficient", "request_context"), CHECKER.derive({"retrievalStatus": "no_match", "requiredCount": 1, "selectedClaimCount": 0}))

    def test_arbitrary_fallback_blocks(self) -> None:
        signals = dataset()["cases"][3]["signals"]
        self.assertEqual(("blocked", "stop"), CHECKER.derive(signals))

    def test_missing_family_fails(self) -> None:
        candidate = copy.deepcopy(dataset())
        candidate["cases"] = [case for case in candidate["cases"] if case["family"] != "historical_plan"]
        self.assertTrue(any("missing required families" in finding for finding in CHECKER.check(candidate)))

    def test_normalization_drift_fails(self) -> None:
        candidate = copy.deepcopy(dataset())
        candidate["cases"][-1]["normalizedClaimSetDigest"] = "sha256:" + "0" * 64
        self.assertTrue(any("one normalized claim-set" in finding for finding in CHECKER.check(candidate)))

    def test_nested_reason_codes_reject_private_semantics(self) -> None:
        for value in ("dense-query:hybrid", "tenant-workspace:storage/index"):
            with self.subTest(value=value):
                candidate = copy.deepcopy(dataset())
                candidate["cases"][0]["reasonCodes"] = [value]
                self.assertTrue(
                    any("adapter-private value" in finding for finding in CHECKER.check(candidate))
                )

    def test_embedded_windows_unc_paths_and_secret_shapes_are_rejected(self) -> None:
        values = (
            r"stored at prefix=C:\Users\example\private",
            r"stored at prefix=\\server\share\private",
            "sk-test-abcdefghijklmnopqrstuvwxyz",
        )
        for value in values:
            with self.subTest(value=value):
                candidate = copy.deepcopy(dataset())
                candidate["cases"][0]["reasonCodes"] = [value]
                self.assertTrue(CHECKER.check(candidate))

    def test_unknown_fields_are_rejected_before_semantics(self) -> None:
        candidate = copy.deepcopy(dataset())
        candidate["cases"][0]["signals"]["note"] = "query-mode:dense"
        self.assertEqual(
            ["$.cases[0].signals.note is not allowed"], CHECKER.check(candidate)
        )


if __name__ == "__main__":
    unittest.main()
