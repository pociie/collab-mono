#!/usr/bin/env python3
"""Tests for assurance eligibility, governance and activation reconciliation."""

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

import assurance_control_transition as ASSURANCE  # noqa: E402


PACKAGE = SCRIPT_DIR.parent
FIXTURE = PACKAGE / "examples" / "accepted-shadow-observed.json"
SCHEMA = PACKAGE / "schemas" / "assurance-control-transition.schema.json"
CLI = SCRIPT_DIR / "check_assurance_control_transition.py"


def packet() -> dict[str, object]:
    return json.loads(FIXTURE.read_text(encoding="utf-8"))


def not_selected(value: dict[str, object]) -> None:
    value["activation"] = {
        "state": "not_selected",
        "planRef": None,
        "operatorRef": None,
        "observerRef": None,
        "governanceDecisionRef": None,
        "binding": copy.deepcopy(value["governance"]["binding"]),  # type: ignore[index]
        "desiredProfile": None,
        "installedProfile": None,
        "observedProfile": None,
        "adapterRevision": None,
        "adapterCapabilityEvidenceRef": None,
        "installationReceiptRef": None,
        "convergence": "not_applicable",
        "rollbackPlanRef": None,
        "observationRef": None,
        "observationFreshness": "not_applicable",
    }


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


class AssuranceControlTransitionTests(unittest.TestCase):
    def test_synthetic_accepted_observed_fixture_is_structurally_converged(self) -> None:
        result = ASSURANCE.evaluate(packet())
        self.assertTrue(result["valid"])
        self.assertEqual("control_profile_observed", result["decision"])
        self.assertEqual([], result["findingCodes"])
        self.assertTrue(result["independentReview"]["complete"])
        self.assertTrue(result["governance"]["accepted"])
        self.assertTrue(result["activation"]["converged"])
        self.assertEqual("none", result["authorityEffect"])
        self.assertFalse(result["acceptedAsEvidence"])

    def test_v1_packet_is_legacy_until_independent_knowledge_verification_exists(self) -> None:
        value = packet()
        value["kind"] = "assurance-control-transition/v1"
        del value["knowledgeVerification"]
        for field in (
            "planRef",
            "observerRef",
            "adapterCapabilityEvidenceRef",
            "installationReceiptRef",
            "observationFreshness",
        ):
            del value["activation"][field]  # type: ignore[index]
        result = ASSURANCE.evaluate(value)
        self.assertTrue(result["valid"])
        self.assertEqual("require_independent_knowledge_verification", result["decision"])
        self.assertIn("independent_knowledge_verification_missing", result["findingCodes"])

    def test_knowledge_verifier_must_be_distinct_and_exact_candidate_bound(self) -> None:
        self_review = packet()
        self_review["knowledgeVerification"]["verifierRef"] = "owner:implementation"  # type: ignore[index]
        result = ASSURANCE.evaluate(self_review)
        self.assertEqual("require_independent_knowledge_verification", result["decision"])
        self.assertIn("knowledge_verifier_not_independent", result["findingCodes"])

        stale = packet()
        stale["knowledgeVerification"]["binding"]["policyDigest"] = "9" * 64  # type: ignore[index]
        result = ASSURANCE.evaluate(stale)
        self.assertIn("knowledge_verification_candidate_mismatch", result["findingCodes"])

    def test_revise_or_correlated_knowledge_verification_cannot_advance(self) -> None:
        revise = packet()
        revise["knowledgeVerification"]["decision"] = "revise"  # type: ignore[index]
        result = ASSURANCE.evaluate(revise)
        self.assertEqual("revise_knowledge", result["decision"])

        correlated = packet()
        correlated["knowledgeVerification"]["correlations"]["sources"] = "shared"  # type: ignore[index]
        result = ASSURANCE.evaluate(correlated)
        self.assertEqual("require_independent_knowledge_verification", result["decision"])
        self.assertIn("knowledge_correlation_limitation_unbound", result["findingCodes"])

    def test_governance_must_retain_knowledge_verification_limitations(self) -> None:
        value = packet()
        value["knowledgeVerification"]["decision"] = "accepted_with_limitations"  # type: ignore[index]
        value["knowledgeVerification"]["limitationIds"] = ["limitation:shared-source-family"]  # type: ignore[index]
        result = ASSURANCE.evaluate(value)
        self.assertEqual("require_governance_revalidation", result["decision"])
        self.assertIn("accepted_assurance_limitations_unbound", result["findingCodes"])

    def test_missing_reviews_requires_independent_review_before_governance(self) -> None:
        value = packet()
        value["reviewerEligibility"] = []
        value["reviews"] = []
        value["governance"]["decision"] = "pending"  # type: ignore[index]
        value["governance"]["permittedEnvelope"] = None  # type: ignore[index]
        not_selected(value)
        result = ASSURANCE.evaluate(value)
        self.assertEqual("require_independent_review", result["decision"])
        self.assertIn("reviewer_eligibility_lens_incomplete", result["findingCodes"])

    def test_implementation_owner_or_self_issuer_cannot_grant_eligibility(self) -> None:
        value = packet()
        eligibility = value["reviewerEligibility"][0]  # type: ignore[index]
        eligibility["reviewerRef"] = "owner:implementation"
        value["reviews"][0]["reviewerRef"] = "owner:implementation"  # type: ignore[index]
        result = ASSURANCE.evaluate(value)
        self.assertEqual("require_independent_review", result["decision"])
        self.assertIn("reviewer_is_implementation_owner", result["findingCodes"])

        value = packet()
        value["reviewerEligibility"][0]["issuerRef"] = "reviewer:safety"  # type: ignore[index]
        result = ASSURANCE.evaluate(value)
        self.assertIn("reviewer_eligibility_issuer_not_independent", result["findingCodes"])

    def test_unknown_or_unbound_shared_correlation_fails_closed(self) -> None:
        unknown = packet()
        unknown["reviewerEligibility"][0]["correlations"]["model"] = "unknown"  # type: ignore[index]
        result = ASSURANCE.evaluate(unknown)
        self.assertEqual("require_independent_review", result["decision"])
        self.assertIn("reviewer_material_correlation_unknown", result["findingCodes"])

        shared = packet()
        shared["reviewerEligibility"][0]["correlations"]["model"] = "shared"  # type: ignore[index]
        result = ASSURANCE.evaluate(shared)
        self.assertIn("reviewer_correlation_limitation_unbound", result["findingCodes"])

    def test_relationship_evidence_cannot_be_replaced_by_independent_label(self) -> None:
        value = packet()
        value["reviewerEligibility"][0]["relationshipEvidence"]["organizationalRelation"] = "same_reporting_line"  # type: ignore[index]
        result = ASSURANCE.evaluate(value)
        self.assertEqual("require_independent_review", result["decision"])
        self.assertIn("reviewer_relationship_independence_unproven", result["findingCodes"])

    def test_required_lenses_need_distinct_reviewers(self) -> None:
        value = packet()
        value["reviewerEligibility"][1]["reviewerRef"] = "reviewer:safety"  # type: ignore[index]
        value["reviews"][1]["reviewerRef"] = "reviewer:safety"  # type: ignore[index]
        result = ASSURANCE.evaluate(value)
        self.assertEqual("require_independent_review", result["decision"])
        self.assertIn("required_reviewers_not_distinct", result["findingCodes"])

    def test_policy_or_evidence_digest_drift_invalidates_review(self) -> None:
        value = packet()
        value["reviews"][0]["binding"]["policyDigest"] = "d" * 64  # type: ignore[index]
        result = ASSURANCE.evaluate(value)
        self.assertEqual("require_independent_review", result["decision"])
        self.assertIn("review_candidate_mismatch", result["findingCodes"])

    def test_rejected_independent_review_requires_candidate_revision(self) -> None:
        value = packet()
        value["reviews"][0]["decision"] = "rejected"  # type: ignore[index]
        result = ASSURANCE.evaluate(value)
        self.assertEqual("revise_candidate", result["decision"])
        self.assertIn("independent_review_rejected", result["findingCodes"])

    def test_complete_reviews_with_pending_governance_are_ready_for_owner(self) -> None:
        value = packet()
        value["governance"]["decision"] = "pending"  # type: ignore[index]
        value["governance"]["permittedEnvelope"] = None  # type: ignore[index]
        not_selected(value)
        result = ASSURANCE.evaluate(value)
        self.assertEqual("ready_for_governance_acceptance", result["decision"])
        self.assertFalse(result["governance"]["accepted"])

    def test_governance_self_approval_or_stale_authority_is_revalidated(self) -> None:
        self_approved = packet()
        self_approved["governance"]["ownerRef"] = "owner:implementation"  # type: ignore[index]
        not_selected(self_approved)
        result = ASSURANCE.evaluate(self_approved)
        self.assertEqual("require_governance_revalidation", result["decision"])
        self.assertIn("governance_self_approval", result["findingCodes"])

        stale = packet()
        stale["governance"]["authorityStatus"] = "stale"  # type: ignore[index]
        not_selected(stale)
        result = ASSURANCE.evaluate(stale)
        self.assertIn("governance_authority_not_current", result["findingCodes"])

    def test_control_envelope_keeps_failure_mode_as_allowlist(self) -> None:
        value = packet()
        value["governance"]["permittedEnvelope"]["permittedFailureModes"] = ["defer_to_human"]  # type: ignore[index]
        not_selected(value)
        result = ASSURANCE.evaluate(value)
        self.assertEqual("control_profile_not_permitted", result["decision"])
        self.assertIn("requested_profile_not_permitted", result["findingCodes"])

    def test_accepted_profile_without_activation_is_ready_for_separate_plan(self) -> None:
        value = packet()
        not_selected(value)
        result = ASSURANCE.evaluate(value)
        self.assertEqual("ready_for_activation_plan", result["decision"])
        self.assertTrue(result["governance"]["accepted"])
        self.assertFalse(result["activation"]["converged"])

    def test_desired_installed_and_observed_state_must_converge(self) -> None:
        value = packet()
        value["activation"]["observedProfile"]["exposure"] = "full"  # type: ignore[index]
        value["activation"]["convergence"] = "diverged"  # type: ignore[index]
        result = ASSURANCE.evaluate(value)
        self.assertEqual("activation_reconciliation_required", result["decision"])
        self.assertIn("activation_observed_state_diverged", result["findingCodes"])
        self.assertFalse(result["activation"]["converged"])

    def test_observed_state_needs_separate_current_observer_and_receipt(self) -> None:
        same_actor = packet()
        same_actor["activation"]["observerRef"] = same_actor["activation"]["operatorRef"]  # type: ignore[index]
        result = ASSURANCE.evaluate(same_actor)
        self.assertEqual("activation_reconciliation_required", result["decision"])
        self.assertIn("activation_observer_not_independent", result["findingCodes"])

        stale = packet()
        stale["activation"]["observationFreshness"] = "stale"  # type: ignore[index]
        result = ASSURANCE.evaluate(stale)
        self.assertIn("activation_observation_not_current", result["findingCodes"])

        reused = packet()
        reused["activation"]["observationRef"] = reused["activation"]["installationReceiptRef"]  # type: ignore[index]
        result = ASSURANCE.evaluate(reused)
        self.assertIn("activation_installation_observation_receipt_reused", result["findingCodes"])

    def test_packet_order_is_semantically_invariant(self) -> None:
        baseline = ASSURANCE.evaluate(packet())
        value = packet()
        value["reviewerEligibility"].reverse()  # type: ignore[union-attr]
        value["reviews"].reverse()  # type: ignore[union-attr]
        value["governance"]["residualRiskIds"].reverse()  # type: ignore[index]
        self.assertEqual(baseline, ASSURANCE.evaluate(value))

    def test_strict_schema_rejects_unknown_fields_and_missing_relationships(self) -> None:
        valid = packet()
        unknown = copy.deepcopy(valid)
        unknown["governance"]["rawApproval"] = "forbidden"  # type: ignore[index]
        missing = copy.deepcopy(valid)
        del missing["reviewerEligibility"][0]["relationshipEvidence"]  # type: ignore[index]
        self.assertEqual([True, False, False], ajv_acceptance([valid, unknown, missing]))

    def test_pure_evaluator_imports_no_external_io(self) -> None:
        tree = ast.parse((SCRIPT_DIR / "assurance_control_transition.py").read_text(encoding="utf-8"))
        imports = set()
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                imports.update(alias.name.split(".")[0] for alias in node.names)
            elif isinstance(node, ast.ImportFrom) and node.module:
                imports.add(node.module.split(".")[0])
        self.assertEqual(set(), imports - {"__future__", "typing"})

    def test_cli_reports_without_effect_authority(self) -> None:
        completed = subprocess.run(
            [sys.executable, str(CLI), "--input", str(FIXTURE)],
            check=False,
            capture_output=True,
            text=True,
        )
        self.assertEqual(0, completed.returncode, completed.stderr or completed.stdout)
        result = json.loads(completed.stdout)
        self.assertEqual("control_profile_observed", result["decision"])
        self.assertEqual("none", result["authorityEffect"])


if __name__ == "__main__":
    unittest.main()
