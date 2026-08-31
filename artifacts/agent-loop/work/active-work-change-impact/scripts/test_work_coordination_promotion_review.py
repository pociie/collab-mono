#!/usr/bin/env python3
"""Tests for shadow, recovery, independent-review and governance readiness."""

from __future__ import annotations

import ast
import copy
import json
import subprocess
import sys
import unittest
from pathlib import Path


SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

import work_coordination_promotion_review as REVIEW  # noqa: E402


FIXTURE = SCRIPT_DIR.parent / "fixtures" / "work-coordination-promotion" / "review-ready-for-governance.json"
SCHEMA = SCRIPT_DIR.parent / "schemas" / "work-coordination-promotion-review.schema.json"
CLI = SCRIPT_DIR / "work_coordination_promotion_review_cli.py"


def packet() -> dict[str, object]:
    return json.loads(FIXTURE.read_text(encoding="utf-8"))


def ajv_acceptance(cases: list[dict[str, object]]) -> list[bool]:
    program = r"""
const fs = require('fs');
const Ajv2020 = require('ajv/dist/2020').default;
const schema = JSON.parse(fs.readFileSync(process.argv[1], 'utf8'));
const validate = new Ajv2020({strict: true, allErrors: true, validateFormats: false}).compile(schema);
const cases = JSON.parse(fs.readFileSync(0, 'utf8'));
process.stdout.write(JSON.stringify(cases.map((item) => Boolean(validate(item)))));
"""
    completed = subprocess.run(
        ["node", "-e", program, str(SCHEMA)],
        input=json.dumps(cases),
        check=False,
        capture_output=True,
        text=True,
    )
    if completed.returncode != 0:
        raise AssertionError(completed.stderr or completed.stdout)
    return json.loads(completed.stdout)


class WorkCoordinationPromotionReviewTests(unittest.TestCase):
    def test_v1_independent_label_is_legacy_and_requires_assurance_transition(self) -> None:
        result = REVIEW.review(packet())
        self.assertFalse(result["valid"])
        self.assertEqual("require_assurance_transition", result["decision"])
        self.assertEqual(["legacy_scalar_assurance_packet"], result["findingCodes"])
        self.assertTrue(result["recovery"]["complete"])
        self.assertTrue(result["independentReview"]["complete"])
        self.assertEqual([], result["shadow"]["falseNegativeConflictPairs"])
        self.assertEqual("none", result["authorityEffect"])
        self.assertFalse(result["acceptedAsEvidence"])

    def test_v1_governance_acceptance_cannot_accept_corrected_profile(self) -> None:
        value = packet()
        value["governanceAcceptance"]["decision"] = "accepted"
        value["governanceAcceptance"]["acceptedControlStrength"] = "operator_advisory"
        result = REVIEW.review(value)
        self.assertEqual("require_assurance_transition", result["decision"])
        self.assertFalse(result["valid"])
        self.assertEqual("none", result["authorityEffect"])

    def test_conflict_false_negative_requires_candidate_revision(self) -> None:
        value = packet()
        value["shadowCases"][0]["predictedConflictPairs"] = []
        result = REVIEW.review(value)
        self.assertEqual("revise_candidate", result["decision"])
        self.assertEqual(["shadow_conflict_false_negative"], result["findingCodes"])
        self.assertEqual([["work:a", "work:b"]], [item["pair"] for item in result["shadow"]["falseNegativeConflictPairs"]])

    def test_false_completion_requires_candidate_revision(self) -> None:
        value = packet()
        value["shadowCases"][1]["observedComplete"] = False
        result = REVIEW.review(value)
        self.assertEqual("revise_candidate", result["decision"])
        self.assertEqual(["shadow_false_completion"], result["findingCodes"])

    def test_unknown_label_and_missing_recovery_require_more_evidence(self) -> None:
        value = packet()
        value["shadowCases"][0]["labelStatus"] = "unknown"
        value["shadowCases"][0]["observedComplete"] = None
        value["recovery"]["passedScenarioIds"].remove("state_divergence")
        result = REVIEW.review(value)
        self.assertEqual("require_evidence", result["decision"])
        self.assertEqual(["recovery_scenario_missing", "shadow_label_unknown"], result["findingCodes"])

    def test_failed_recovery_is_a_hard_candidate_revision(self) -> None:
        value = packet()
        value["recovery"]["passedScenarioIds"].remove("projection_overflow")
        value["recovery"]["failedScenarioIds"] = ["projection_overflow"]
        result = REVIEW.review(value)
        self.assertEqual("revise_candidate", result["decision"])
        self.assertEqual(["recovery_scenario_failed"], result["findingCodes"])

    def test_missing_or_self_review_cannot_satisfy_independence(self) -> None:
        missing = packet()
        missing["independentReviews"].pop()
        self.assertEqual("require_independent_review", REVIEW.review(missing)["decision"])

        self_review = packet()
        self_review["independentReviews"][0]["reviewerRef"] = "owner:implementation"
        self_review["independentReviews"][0]["relationship"] = "implementation_owner"
        result = REVIEW.review(self_review)
        self.assertEqual("require_independent_review", result["decision"])
        self.assertIn("reviewer_independence_unproven", result["findingCodes"])

    def test_review_candidate_mismatch_requires_fresh_independent_review(self) -> None:
        value = packet()
        value["independentReviews"][0]["candidateTree"] = "f" * 40
        result = REVIEW.review(value)
        self.assertEqual("require_independent_review", result["decision"])
        self.assertIn("review_candidate_mismatch", result["findingCodes"])

    def test_review_rejection_is_noncompensable(self) -> None:
        value = packet()
        value["independentReviews"][1]["decision"] = "rejected"
        result = REVIEW.review(value)
        self.assertEqual("revise_candidate", result["decision"])
        self.assertIn("independent_review_rejected", result["findingCodes"])

    def test_v1_governance_variants_still_require_corrected_assurance(self) -> None:
        mismatch = packet()
        mismatch["governanceAcceptance"]["candidateCommit"] = "f" * 40
        mismatch_result = REVIEW.review(mismatch)
        self.assertEqual("require_assurance_transition", mismatch_result["decision"])
        self.assertIn("governance_candidate_mismatch", mismatch_result["findingCodes"])

        lower = packet()
        lower["governanceAcceptance"]["decision"] = "accepted"
        lower["governanceAcceptance"]["acceptedControlStrength"] = "report_only"
        self.assertEqual("require_assurance_transition", REVIEW.review(lower)["decision"])

    def test_permutation_and_pair_order_are_invariant(self) -> None:
        baseline = REVIEW.review(packet())
        value = packet()
        value["shadowCases"].reverse()
        value["independentReviews"].reverse()
        value["recovery"]["requiredScenarioIds"].reverse()
        value["recovery"]["passedScenarioIds"].reverse()
        value["shadowCases"][1]["predictedConflictPairs"][0].reverse()
        value["shadowCases"][1]["observedConflictPairs"][0].reverse()
        self.assertEqual(baseline, REVIEW.review(value))

    def test_structural_failure_is_sanitized(self) -> None:
        value = packet()
        value["rawApproval"] = "replayable-private-approval"
        result = REVIEW.review(value)
        self.assertEqual("invalid_review_packet", result["decision"])
        self.assertNotIn("replayable-private-approval", json.dumps(result))

    def test_strict_schema_accepts_fixture_and_rejects_unknown_field(self) -> None:
        valid = packet()
        invalid = copy.deepcopy(valid)
        invalid["governanceAcceptance"]["rawOutput"] = "not-portable"
        self.assertEqual([True, False], ajv_acceptance([valid, invalid]))

    def test_pure_checker_has_no_external_io_import(self) -> None:
        allowed = {"__future__", "typing", "work_coordination_graph"}
        tree = ast.parse((SCRIPT_DIR / "work_coordination_promotion_review.py").read_text(encoding="utf-8"))
        imports = set()
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                imports.update(alias.name.split(".")[0] for alias in node.names)
            elif isinstance(node, ast.ImportFrom) and node.module:
                imports.add(node.module.split(".")[0])
        self.assertEqual(set(), imports - allowed)

    def test_cli_emits_transition_requirement_without_activation_authority(self) -> None:
        completed = subprocess.run(
            [sys.executable, str(CLI), "--input", str(FIXTURE)],
            check=False,
            capture_output=True,
            text=True,
        )
        self.assertEqual(2, completed.returncode, completed.stderr or completed.stdout)
        result = json.loads(completed.stdout)
        self.assertEqual("require_assurance_transition", result["decision"])
        self.assertEqual("none", result["authorityEffect"])


if __name__ == "__main__":
    unittest.main()
