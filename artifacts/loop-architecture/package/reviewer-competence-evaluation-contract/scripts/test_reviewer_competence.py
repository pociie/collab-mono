#!/usr/bin/env python3
"""Tests for reviewer competence evaluation."""

from __future__ import annotations

import copy
import json
import sys
import unittest
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
PACKAGE = SCRIPT_DIR.parent
sys.path.insert(0, str(SCRIPT_DIR))

from reviewer_competence import evaluate  # noqa: E402


class ReviewerCompetenceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.example = json.loads((PACKAGE / "examples" / "ready-safety-assessment.json").read_text())
        cls.catalog = json.loads((PACKAGE / "vocabularies" / "review-objective-catalog.json").read_text())

    def packet(self) -> dict:
        return copy.deepcopy(self.example)

    def test_ready_example_has_no_authority_effect(self) -> None:
        result = evaluate(self.example, self.catalog)
        self.assertEqual("competence_evidence_ready", result["decision"])
        self.assertEqual("none", result["authorityEffect"])
        self.assertFalse(result["acceptedAsEligibility"])

    def test_triggered_objective_is_required(self) -> None:
        value = self.packet()
        value["impactSignals"].append("privacy_change")
        result = evaluate(value, self.catalog)
        self.assertIn("SAFE-005_missing", result["findingCodes"])

    def test_required_method_cannot_be_replaced_by_model_claim(self) -> None:
        value = self.packet()
        value["objectiveResults"][3]["methods"] = ["scenario_analysis"]
        self.assertIn("SAFE-006_method_coverage_missing", evaluate(value, self.catalog)["findingCodes"])

    def test_unknown_correlation_fails_closed(self) -> None:
        value = self.packet()
        value["runtime"]["correlations"]["dataset"] = "unknown"
        self.assertEqual("competence_evidence_insufficient", evaluate(value, self.catalog)["decision"])

    def test_shared_correlation_is_retained_as_limitation(self) -> None:
        value = self.packet()
        value["runtime"]["correlations"]["model"] = "shared"
        value["runtime"]["limitationIds"] = ["limitation:shared-model"]
        self.assertEqual("competence_evidence_limited", evaluate(value, self.catalog)["decision"])

    def test_candidate_mutation_disqualifies(self) -> None:
        value = self.packet()
        value["runtime"]["candidateMutation"] = "contributed"
        self.assertEqual("competence_disqualified", evaluate(value, self.catalog)["decision"])

    def test_missing_competence_dimension_fails(self) -> None:
        value = self.packet()
        value["competenceClaims"].pop()
        self.assertIn("competence_dimensions_incomplete", evaluate(value, self.catalog)["findingCodes"])

    def test_stale_evidence_fails(self) -> None:
        value = self.packet()
        value["freshness"]["state"] = "stale"
        self.assertIn("competence_evidence_not_current", evaluate(value, self.catalog)["findingCodes"])

    def test_subject_and_policy_bindings_are_required(self) -> None:
        value = self.packet()
        value["subject"]["policyDigest"] = "unbound"
        self.assertIn(
            "subject_policy_or_evidence_digest_invalid",
            evaluate(value, self.catalog)["findingCodes"],
        )


if __name__ == "__main__":
    unittest.main()
