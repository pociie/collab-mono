#!/usr/bin/env python3
"""Tests for baseline, assignment, and reviewer-pair qualification."""

from __future__ import annotations

import copy
import json
import sys
import unittest
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
PACKAGE = SCRIPT_DIR.parent
sys.path.insert(0, str(SCRIPT_DIR))

from reviewer_qualification import evaluate_assignment, evaluate_baseline, evaluate_pair  # noqa: E402


class ReviewerQualificationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        examples = PACKAGE / "examples"
        cls.baseline = json.loads((examples / "ready-safety-baseline.json").read_text())
        cls.safety = json.loads((examples / "ready-safety-assignment-observation.json").read_text())
        cls.architecture = json.loads((examples / "ready-architecture-assignment-observation.json").read_text())
        cls.pair = json.loads((examples / "missing-external-authority-pair-admission.json").read_text())
        cls.catalog = json.loads((PACKAGE / "vocabularies" / "review-objective-catalog.json").read_text())

    def test_ready_baseline_has_no_authority_effect(self) -> None:
        result = evaluate_baseline(self.baseline)
        self.assertEqual("baseline_competence_ready", result["decision"])
        self.assertEqual("none", result["eligibilityEffect"])
        self.assertFalse(result["acceptedAsEligibility"])

    def test_baseline_self_evaluation_disqualifies(self) -> None:
        packet = copy.deepcopy(self.baseline)
        packet["evaluator"]["relationToReviewer"] = "self"
        self.assertEqual("baseline_competence_disqualified", evaluate_baseline(packet)["decision"])

    def test_ready_assignments_bind_actual_execution_fields(self) -> None:
        self.assertEqual("assignment_evidence_ready", evaluate_assignment(self.safety, self.catalog)["decision"])
        self.assertEqual("assignment_evidence_ready", evaluate_assignment(self.architecture, self.catalog)["decision"])

    def test_instruction_acknowledgement_mismatch_fails(self) -> None:
        packet = copy.deepcopy(self.safety)
        packet["provenance"]["acknowledgedInstructionDigest"] = "sha256:" + "0" * 64
        result = evaluate_assignment(packet, self.catalog)
        self.assertIn("instruction_acknowledgement_mismatch", result["findingCodes"])

    def test_method_label_without_performed_coverage_fails(self) -> None:
        packet = copy.deepcopy(self.architecture)
        packet["objectiveExecutions"][0]["methods"] = ["examine"]
        result = evaluate_assignment(packet, self.catalog)
        self.assertIn("ARCH-001_performed_methods_incomplete", result["findingCodes"])

    def test_candidate_participation_disqualifies(self) -> None:
        packet = copy.deepcopy(self.safety)
        packet["relationship"]["candidateMutation"] = "contributed"
        self.assertEqual("assignment_disqualified", evaluate_assignment(packet, self.catalog)["decision"])

    def test_missing_external_authority_is_first_external_gate(self) -> None:
        result = evaluate_pair(self.pair)
        self.assertEqual("require_external_issuer_authority", result["decision"])
        self.assertEqual("none", result["authorityEffect"])

    def test_reused_runtime_is_not_a_reviewer_pair(self) -> None:
        packet = copy.deepcopy(self.pair)
        packet["observations"]["architecture"]["runtimeIdentityRef"] = packet["observations"]["safety"]["runtimeIdentityRef"]
        self.assertEqual("require_distinct_reviewer_runtimes", evaluate_pair(packet)["decision"])

    def test_unknown_pair_correlation_fails_closed(self) -> None:
        packet = copy.deepcopy(self.pair)
        packet["pairCorrelations"]["model"] = {"state": "unknown", "evidenceRefs": [], "limitationIds": []}
        self.assertEqual("require_pair_correlation_evidence", evaluate_pair(packet)["decision"])

    def test_synthetic_external_authority_reaches_issuer_handoff_only(self) -> None:
        packet = copy.deepcopy(self.pair)
        packet["authorityPolicy"] = {
            "status": "current",
            "ownerRef": "external-owner:assurance-policy",
            "ref": "policy:reviewer-eligibility:v1",
            "version": "1.0.0",
            "digest": packet["subject"]["policyDigest"],
            "trustedRootRef": "trust-root:assurance-owner",
            "evidenceRefs": ["evidence:external-policy"],
        }
        packet["issuerDelegation"] = {
            "status": "current",
            "ref": "delegation:reviewer-issuer:v1",
            "delegatorRef": "external-owner:assurance-policy",
            "issuerRef": "runtime:eligibility-issuer",
            "permittedLenses": ["safety", "architecture"],
            "validFrom": "2026-08-16T00:00:00Z",
            "validUntil": "2026-09-15T00:00:00Z",
            "candidateScopeRef": "scope:exact-candidate",
            "evidenceRefs": ["evidence:external-delegation"],
        }
        result = evaluate_pair(packet)
        self.assertEqual("ready_for_eligibility_issuance", result["decision"])
        self.assertFalse(result["acceptedAsEligibility"])
        self.assertEqual("none", result["reviewAcceptanceEffect"])


if __name__ == "__main__":
    unittest.main()
