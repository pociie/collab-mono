#!/usr/bin/env python3
"""Tests for ordered assurance authority and effect admission."""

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

import assurance_authority_transition as TRANSITION  # noqa: E402


PACKAGE = SCRIPT_DIR.parent
READY = PACKAGE / "examples" / "ready-for-integration.synthetic.json"
MISSING = PACKAGE / "examples" / "missing-external-authority.synthetic.json"
SCHEMA = PACKAGE / "schemas" / "assurance-authority-transition.schema.json"
CLI = SCRIPT_DIR / "check_assurance_authority_transition.py"


def ready_packet() -> dict[str, object]:
    return json.loads(READY.read_text(encoding="utf-8"))


def missing_packet() -> dict[str, object]:
    return json.loads(MISSING.read_text(encoding="utf-8"))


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


class AssuranceAuthorityTransitionTests(unittest.TestCase):
    def test_synthetic_complete_chain_stops_before_integration(self) -> None:
        result = TRANSITION.evaluate(ready_packet())
        self.assertTrue(result["valid"])
        self.assertEqual("ready_for_integration_decision", result["decision"])
        self.assertEqual([], result["findingCodes"])
        self.assertTrue(result["reviewerEligibility"]["complete"])
        self.assertTrue(result["independentReview"]["complete"])
        self.assertTrue(result["riskAcceptance"]["accepted"])
        self.assertTrue(result["effectAdmission"]["ready"])
        self.assertEqual("none", result["authorityEffect"])
        self.assertFalse(result["acceptedAsEvidence"])

    def test_missing_actual_like_evidence_reports_all_gaps_and_first_gate(self) -> None:
        result = TRANSITION.evaluate(missing_packet())
        self.assertEqual("require_reviewer_qualification", result["decision"])
        self.assertIn("external_policy_owner_approval_missing_or_invalid", result["findingCodes"])
        self.assertIn("owner_issuer_delegation_missing_or_invalid", result["findingCodes"])
        self.assertIn("eligibility_required_lenses_incomplete", result["findingCodes"])
        self.assertIn("independent_review_required_lenses_incomplete", result["findingCodes"])
        self.assertIn("governance_risk_acceptance_missing_or_invalid", result["findingCodes"])

    def test_policy_owner_cannot_be_implementation_owner(self) -> None:
        value = ready_packet()
        value["policyApproval"]["ownerRef"] = "owner:implementation"  # type: ignore[index]
        value["issuerDelegation"]["ownerRef"] = "owner:implementation"  # type: ignore[index]
        result = TRANSITION.evaluate(value)
        self.assertEqual("require_external_policy_owner_approval", result["decision"])
        self.assertIn("policy_owner_is_implementation_owner", result["findingCodes"])

    def test_delegation_must_be_current_direct_and_scope_narrowing(self) -> None:
        revoked = ready_packet()
        revoked["issuerDelegation"]["status"] = "revoked"  # type: ignore[index]
        result = TRANSITION.evaluate(revoked)
        self.assertEqual("require_owner_issuer_delegation", result["decision"])

        widened = ready_packet()
        widened["issuerDelegation"]["scopeRef"] = "scope:wider"  # type: ignore[index]
        result = TRANSITION.evaluate(widened)
        self.assertIn("delegation_scope_widened_or_changed", result["findingCodes"])

        redelegated = ready_packet()
        redelegated["issuerDelegation"]["redelegationPermitted"] = True  # type: ignore[index]
        result = TRANSITION.evaluate(redelegated)
        self.assertIn("delegation_redelegation_widened", result["findingCodes"])

    def test_eligibility_requires_exact_pair_and_distinct_reviewers(self) -> None:
        stale_pair = ready_packet()
        stale_pair["reviewerEligibility"][0]["pairAdmissionDigest"] = "0" * 64  # type: ignore[index]
        result = TRANSITION.evaluate(stale_pair)
        self.assertEqual("require_reviewer_eligibility", result["decision"])
        self.assertIn("eligibility_candidate_or_pair_mismatch", result["findingCodes"])

        same = ready_packet()
        same["reviewerEligibility"][1]["reviewerRef"] = "reviewer:safety"  # type: ignore[index]
        same["reviews"][1]["reviewerRef"] = "reviewer:safety"  # type: ignore[index]
        result = TRANSITION.evaluate(same)
        self.assertIn("reviewers_not_distinct", result["findingCodes"])

    def test_rejected_review_revises_candidate(self) -> None:
        value = ready_packet()
        value["reviews"][0]["decision"] = "rejected"  # type: ignore[index]
        result = TRANSITION.evaluate(value)
        self.assertEqual("revise_candidate", result["decision"])
        self.assertIn("independent_review_rejected", result["findingCodes"])

    def test_review_must_bind_eligibility_and_exact_candidate(self) -> None:
        value = ready_packet()
        value["reviews"][0]["eligibilityReceiptDigest"] = "0" * 64  # type: ignore[index]
        value["reviews"][1]["binding"]["candidateTree"] = "3" * 40  # type: ignore[index]
        result = TRANSITION.evaluate(value)
        self.assertEqual("require_independent_review_acceptance", result["decision"])
        self.assertIn("review_eligibility_binding_mismatch", result["findingCodes"])
        self.assertIn("review_candidate_mismatch", result["findingCodes"])

    def test_governance_must_retain_all_limitations(self) -> None:
        value = ready_packet()
        value["reviewerEligibility"][0]["decision"] = "eligible_with_limitations"  # type: ignore[index]
        value["reviewerEligibility"][0]["limitationIds"] = ["limitation:shared-model"]  # type: ignore[index]
        value["reviews"][0]["decision"] = "accepted_with_limitations"  # type: ignore[index]
        value["reviews"][0]["limitationIds"] = ["limitation:shared-source"]  # type: ignore[index]
        result = TRANSITION.evaluate(value)
        self.assertEqual("require_governance_risk_acceptance", result["decision"])
        self.assertIn("risk_acceptance_dropped_limitations", result["findingCodes"])

    def test_risk_acceptance_cannot_be_self_or_reviewer_owned(self) -> None:
        value = ready_packet()
        value["riskAcceptance"]["ownerRef"] = "reviewer:safety"  # type: ignore[index]
        result = TRANSITION.evaluate(value)
        self.assertEqual("require_governance_risk_acceptance", result["decision"])
        self.assertIn("risk_acceptance_role_conflict", result["findingCodes"])

    def test_effect_must_be_inside_envelope(self) -> None:
        value = ready_packet()
        value["riskAcceptance"]["permittedEffects"] = ["activation"]  # type: ignore[index]
        result = TRANSITION.evaluate(value)
        self.assertEqual("effect_not_authorized", result["decision"])
        self.assertIn("requested_effect_outside_risk_envelope", result["findingCodes"])

    def test_integration_admission_needs_target_and_plan(self) -> None:
        value = ready_packet()
        value["effectRequest"]["expectedTargetCommit"] = None  # type: ignore[index]
        result = TRANSITION.evaluate(value)
        self.assertEqual("require_integration_admission_evidence", result["decision"])
        self.assertIn("integration_admission_evidence_incomplete", result["findingCodes"])

    def test_activation_admission_is_separate_and_requires_prestate_and_rollback(self) -> None:
        incomplete = ready_packet()
        incomplete["riskAcceptance"]["permittedEffects"] = ["activation"]  # type: ignore[index]
        incomplete["effectRequest"]["kind"] = "activation"  # type: ignore[index]
        incomplete["effectRequest"]["expectedTargetCommit"] = None  # type: ignore[index]
        result = TRANSITION.evaluate(incomplete)
        self.assertEqual("require_activation_admission_evidence", result["decision"])

        complete = copy.deepcopy(incomplete)
        effect = complete["effectRequest"]  # type: ignore[assignment]
        effect["capabilityEvidenceRef"] = "evidence:adapter-capability"
        effect["capabilityEvidenceDigest"] = "1" * 64
        effect["preStateObservationRef"] = "observation:pre-state"
        effect["preStateObservationDigest"] = "2" * 64
        effect["rollbackPlanRef"] = "plan:rollback"
        effect["rollbackPlanDigest"] = "3" * 64
        result = TRANSITION.evaluate(complete)
        self.assertEqual("ready_for_activation_decision", result["decision"])
        self.assertEqual("none", result["authorityEffect"])

    def test_schema_is_closed_and_requires_policy_redelegation_rule(self) -> None:
        valid = ready_packet()
        unknown = copy.deepcopy(valid)
        unknown["policyApproval"]["rawSignature"] = "forbidden"  # type: ignore[index]
        missing = copy.deepcopy(valid)
        del missing["policyApproval"]["redelegationPermitted"]  # type: ignore[index]
        self.assertEqual([True, False, False], ajv_acceptance([valid, unknown, missing]))

    def test_pure_evaluator_imports_no_external_io(self) -> None:
        tree = ast.parse((SCRIPT_DIR / "assurance_authority_transition.py").read_text(encoding="utf-8"))
        imports = set()
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                imports.update(alias.name.split(".")[0] for alias in node.names)
            elif isinstance(node, ast.ImportFrom) and node.module:
                imports.add(node.module.split(".")[0])
        self.assertEqual(set(), imports - {"__future__", "typing"})

    def test_cli_is_report_only(self) -> None:
        completed = subprocess.run(
            [sys.executable, str(CLI), "--input", str(READY)],
            check=False,
            capture_output=True,
            text=True,
        )
        self.assertEqual(0, completed.returncode, completed.stderr or completed.stdout)
        result = json.loads(completed.stdout)
        self.assertEqual("ready_for_integration_decision", result["decision"])
        self.assertEqual("none", result["authorityEffect"])
        self.assertFalse(result["acceptedAsEvidence"])


if __name__ == "__main__":
    unittest.main()
