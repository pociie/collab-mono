#!/usr/bin/env python3
"""Tests for deterministic validation-failure attribution."""

from __future__ import annotations

import copy
import importlib.util
import unittest
from pathlib import Path


SCRIPT = Path(__file__).parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("validation_failure_attribution", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def observation(identity: str, **overrides: object) -> dict[str, object]:
    value: dict[str, object] = {
        "observationId": identity,
        "candidateStatus": "fail",
        "baselineStatus": "not_observed",
        "scopeRelation": "unknown",
        "candidateFailureFingerprint": "sha256:candidate",
        "baselineFailureFingerprint": None,
        "environmentEvidenceRefs": [],
    }
    value.update(overrides)
    return value


def request(*items: dict[str, object]) -> dict[str, object]:
    return {
        "kind": "validation-failure-attribution-request/v1",
        "requestRevision": "round-1",
        "observations": list(items),
    }


class ValidationFailureAttributionTest(unittest.TestCase):
    def test_candidate_failure_against_passing_baseline_is_regression(self) -> None:
        result = MODULE.resolve(request(observation("hidden", baselineStatus="pass")))
        self.assertEqual(result["decisions"][0]["attribution"], "candidate_regression")
        self.assertTrue(result["decisions"][0]["blocking"])
        self.assertFalse(result["favorableUseAllowed"])

    def test_matching_failure_fingerprint_can_be_preexisting(self) -> None:
        result = MODULE.resolve(request(observation(
            "lint",
            baselineStatus="fail",
            baselineFailureFingerprint="sha256:same",
            candidateFailureFingerprint="sha256:same",
            scopeRelation="unrelated",
        )))
        self.assertEqual(result["decisions"][0]["attribution"], "preexisting_failure")
        self.assertFalse(result["decisions"][0]["blocking"])
        self.assertTrue(result["favorableUseAllowed"])

    def test_unrelated_label_without_paired_evidence_remains_unknown(self) -> None:
        result = MODULE.resolve(request(observation("broad-suite", scopeRelation="unrelated")))
        decision = result["decisions"][0]
        self.assertEqual(decision["attribution"], "unknown_or_incomplete")
        self.assertIn("scope_label_alone_cannot_prove_unrelated_failure", decision["reasonCodes"])
        self.assertTrue(decision["blocking"])

    def test_environment_attribution_requires_exact_evidence(self) -> None:
        result = MODULE.resolve(request(observation(
            "container",
            candidateStatus="error",
            baselineStatus="error",
            environmentEvidenceRefs=["evidence:container-image-unavailable"],
        )))
        self.assertEqual(result["decisions"][0]["ownerClass"], "environment")
        self.assertTrue(result["decisions"][0]["blocking"])

    def test_output_is_order_invariant_and_input_is_not_mutated(self) -> None:
        payload = request(
            observation("z", candidateStatus="pass", candidateFailureFingerprint=None),
            observation("a", baselineStatus="pass"),
        )
        original = copy.deepcopy(payload)
        first = MODULE.resolve(payload)
        second = MODULE.resolve(request(*reversed(payload["observations"])))
        self.assertEqual(payload, original)
        self.assertEqual(first, second)
        self.assertEqual([item["observationId"] for item in first["decisions"]], ["a", "z"])

    def test_rejects_duplicate_observation_identity(self) -> None:
        with self.assertRaisesRegex(ValueError, "identities must be unique"):
            MODULE.resolve(request(observation("same"), observation("same")))


if __name__ == "__main__":
    unittest.main()
