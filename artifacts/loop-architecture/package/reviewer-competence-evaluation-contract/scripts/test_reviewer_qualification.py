#!/usr/bin/env python3
"""Tests for baseline, assignment, and reviewer-pair qualification."""

from __future__ import annotations

import copy
import hashlib
import json
import sys
import unittest
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
PACKAGE = SCRIPT_DIR.parent
sys.path.insert(0, str(SCRIPT_DIR))

from reviewer_qualification import canonical_candidate_scope, evaluate_assignment, evaluate_baseline, evaluate_pair  # noqa: E402


class ReviewerQualificationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        examples = PACKAGE / "examples"
        cls.baseline = json.loads((examples / "ready-safety-baseline.json").read_text())
        cls.safety = json.loads((examples / "ready-safety-assignment-observation.json").read_text())
        cls.architecture = json.loads((examples / "ready-architecture-assignment-observation.json").read_text())
        cls.pair = json.loads((examples / "missing-external-authority-pair-admission.json").read_text())
        cls.catalog = json.loads((PACKAGE / "vocabularies" / "review-objective-catalog.json").read_text())
        cls.observed_at = "2026-08-16T12:00:00Z"
        cls.catalog_binding = cls.safety["catalog"]
        cls.profiles = {
            "safety": {"ref": cls.safety["runtime"]["profileRef"], "digest": cls.safety["runtime"]["profileDigest"]},
            "architecture": {"ref": cls.architecture["runtime"]["profileRef"], "digest": cls.architecture["runtime"]["profileDigest"]},
        }
        cls.resolved = {}
        for lens, filename, packet in (
            ("safety", "ready-safety-assignment-observation.json", cls.safety),
            ("architecture", "ready-architecture-assignment-observation.json", cls.architecture),
        ):
            path = examples / filename
            cls.resolved[lens] = {
                "ref": f"artifacts/loop-architecture/package/reviewer-competence-evaluation-contract/examples/{filename}",
                "digest": "sha256:" + hashlib.sha256(path.read_bytes()).hexdigest(),
                "decision": "assignment_evidence_ready",
                "lens": lens,
                "subject": packet["subject"],
                "runtimeIdentityRef": packet["runtime"]["identityRef"],
                "taskRef": packet["provenance"]["taskRef"],
                "dispatchRef": packet["provenance"]["dispatchRef"],
            }

    def assignment_result(self, packet: dict) -> dict:
        return evaluate_assignment(
            packet,
            self.catalog,
            observed_at=self.observed_at,
            trusted_catalog=self.catalog_binding,
            trusted_profiles=self.profiles,
        )

    def pair_result(self, packet: dict) -> dict:
        return evaluate_pair(packet, observed_at=self.observed_at, resolved_observations=self.resolved)

    def synthetic_authority_pair(self) -> dict:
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
            "candidateScopeRef": canonical_candidate_scope(packet["subject"]),
            "evidenceRefs": ["evidence:external-delegation"],
        }
        return packet

    def test_ready_baseline_has_no_authority_effect(self) -> None:
        result = evaluate_baseline(self.baseline, self.observed_at)
        self.assertEqual("baseline_competence_ready", result["decision"])
        self.assertEqual("none", result["eligibilityEffect"])
        self.assertFalse(result["acceptedAsEligibility"])

    def test_baseline_self_evaluation_disqualifies(self) -> None:
        packet = copy.deepcopy(self.baseline)
        packet["evaluator"]["relationToReviewer"] = "self"
        self.assertEqual("baseline_competence_disqualified", evaluate_baseline(packet, self.observed_at)["decision"])

    def test_ready_assignments_bind_actual_execution_fields(self) -> None:
        self.assertEqual("assignment_evidence_ready", self.assignment_result(self.safety)["decision"])
        self.assertEqual("assignment_evidence_ready", self.assignment_result(self.architecture)["decision"])

    def test_instruction_acknowledgement_mismatch_fails(self) -> None:
        packet = copy.deepcopy(self.safety)
        packet["provenance"]["acknowledgedInstructionDigest"] = "sha256:" + "0" * 64
        result = self.assignment_result(packet)
        self.assertIn("instruction_acknowledgement_mismatch", result["findingCodes"])

    def test_method_label_without_performed_coverage_fails(self) -> None:
        packet = copy.deepcopy(self.architecture)
        packet["objectiveExecutions"][0]["methods"] = ["examine"]
        result = self.assignment_result(packet)
        self.assertIn("ARCH-001_performed_methods_incomplete", result["findingCodes"])

    def test_method_depth_and_coverage_are_required(self) -> None:
        packet = copy.deepcopy(self.architecture)
        del packet["objectiveExecutions"][0]["depth"]
        result = self.assignment_result(packet)
        self.assertIn("ARCH-001_method_depth_or_coverage_missing", result["findingCodes"])

    def test_candidate_participation_disqualifies(self) -> None:
        packet = copy.deepcopy(self.safety)
        packet["relationship"]["candidateMutation"] = "contributed"
        self.assertEqual("assignment_disqualified", self.assignment_result(packet)["decision"])

    def test_missing_external_authority_is_first_external_gate(self) -> None:
        result = self.pair_result(self.pair)
        self.assertEqual("require_external_issuer_authority", result["decision"])
        self.assertEqual("none", result["authorityEffect"])

    def test_reused_runtime_is_not_a_reviewer_pair(self) -> None:
        packet = copy.deepcopy(self.pair)
        packet["observations"]["architecture"]["runtimeIdentityRef"] = packet["observations"]["safety"]["runtimeIdentityRef"]
        resolved = copy.deepcopy(self.resolved)
        resolved["architecture"]["runtimeIdentityRef"] = packet["observations"]["architecture"]["runtimeIdentityRef"]
        self.assertEqual(
            "require_distinct_reviewer_runtimes",
            evaluate_pair(packet, observed_at=self.observed_at, resolved_observations=resolved)["decision"],
        )

    def test_unknown_pair_correlation_fails_closed(self) -> None:
        packet = copy.deepcopy(self.pair)
        packet["pairCorrelations"]["model"] = {"state": "unknown", "evidenceRefs": [], "limitationIds": []}
        self.assertEqual("require_pair_correlation_evidence", self.pair_result(packet)["decision"])

    def test_synthetic_external_authority_reaches_issuer_handoff_only(self) -> None:
        packet = self.synthetic_authority_pair()
        result = self.pair_result(packet)
        self.assertEqual("ready_for_eligibility_issuance", result["decision"])
        self.assertFalse(result["acceptedAsEligibility"])
        self.assertEqual("none", result["reviewAcceptanceEffect"])

    def test_malformed_assignment_is_structured_failure(self) -> None:
        packet = copy.deepcopy(self.safety)
        packet["impactSignals"] = None
        result = self.assignment_result(packet)
        self.assertEqual("assignment_evidence_insufficient", result["decision"])
        self.assertIn("impact_signals_invalid", result["findingCodes"])

    def test_expired_baseline_and_assignment_fail(self) -> None:
        baseline = copy.deepcopy(self.baseline)
        baseline["freshness"]["validUntil"] = "2000-01-01T00:00:00Z"
        self.assertEqual("baseline_competence_insufficient", evaluate_baseline(baseline, self.observed_at)["decision"])
        assignment = copy.deepcopy(self.safety)
        assignment["freshness"]["validUntil"] = "2000-01-01T00:00:00Z"
        self.assertIn("assignment_calendar_validity_invalid", self.assignment_result(assignment)["findingCodes"])

    def test_profile_and_catalog_substitution_fail(self) -> None:
        packet = copy.deepcopy(self.safety)
        packet["runtime"] = copy.deepcopy(self.architecture["runtime"])
        self.assertIn("runtime_profile_lens_binding_mismatch", self.assignment_result(packet)["findingCodes"])
        catalog = copy.deepcopy(self.catalog)
        catalog["objectives"] = catalog["objectives"][:1]
        result = evaluate_assignment(
            self.safety,
            catalog,
            observed_at=self.observed_at,
            trusted_catalog={"ref": "substituted", "digest": "sha256:" + "0" * 64},
            trusted_profiles=self.profiles,
        )
        self.assertIn("assignment_catalog_not_trusted", result["findingCodes"])

    def test_unknown_impact_signal_fails_closed(self) -> None:
        packet = copy.deepcopy(self.safety)
        packet["impactSignals"].append("unknown_material_change")
        self.assertIn("impact_signals_unknown", self.assignment_result(packet)["findingCodes"])

    def test_pair_requires_resolved_assignment_packets(self) -> None:
        result = evaluate_pair(self.pair, observed_at=self.observed_at)
        self.assertEqual("require_assignment_observation", result["decision"])
        self.assertIn("safety_assignment_resolution_missing", result["findingCodes"])

    def test_expired_or_misscoped_delegation_fails(self) -> None:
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
            "validFrom": "1999-01-01T00:00:00Z",
            "validUntil": "2000-01-01T00:00:00Z",
            "candidateScopeRef": "scope:another-candidate",
            "evidenceRefs": ["evidence:external-delegation"],
        }
        result = self.pair_result(packet)
        self.assertEqual("require_external_issuer_authority", result["decision"])
        self.assertIn("issuer_candidate_scope_mismatch", result["findingCodes"])
        self.assertIn("issuer_delegation_calendar_validity_invalid", result["findingCodes"])

    def test_wrong_request_and_extra_property_fail(self) -> None:
        packet = copy.deepcopy(self.safety)
        packet["decisionRequest"] = "evaluate_something_else"
        packet["unexpected"] = True
        result = self.assignment_result(packet)
        self.assertEqual("assignment_evidence_insufficient", result["decision"])
        self.assertIn("assignment_decision_request_invalid", result["findingCodes"])
        self.assertIn("unexpected_property:unexpected", result["findingCodes"])

    def test_nested_extra_property_fails(self) -> None:
        packet = copy.deepcopy(self.safety)
        packet["runtime"]["unexpected"] = True
        result = self.assignment_result(packet)
        self.assertEqual("assignment_evidence_insufficient", result["decision"])
        self.assertIn("runtime_unexpected_property:unexpected", result["findingCodes"])

    def test_baseline_nested_collections_are_typed(self) -> None:
        for path in (
            ("evaluator", "evidenceRefs"),
            ("methodCapabilities", 0, "exerciseRefs"),
            ("competenceClaims", 0, "evidenceRefs"),
        ):
            packet = copy.deepcopy(self.baseline)
            target = packet
            for part in path[:-1]:
                target = target[part]
            target[path[-1]] = "evidence:not-a-list"
            self.assertEqual(
                "baseline_competence_insufficient",
                evaluate_baseline(packet, self.observed_at)["decision"],
            )

    def test_baseline_exact_and_semantic_duplicates_fail(self) -> None:
        for collection, finding in (
            ("methodCapabilities", "methodCapabilities_duplicate_or_invalid_method"),
            ("competenceClaims", "competenceClaims_duplicate_or_invalid_dimension"),
        ):
            for change_evidence in (False, True):
                packet = copy.deepcopy(self.baseline)
                duplicate = copy.deepcopy(packet[collection][0])
                if change_evidence:
                    duplicate["evidenceRefs"] = ["evidence:semantically-duplicate-entry"]
                packet[collection].append(duplicate)
                result = evaluate_baseline(packet, self.observed_at)
                self.assertEqual("baseline_competence_insufficient", result["decision"])
                self.assertIn(finding, result["findingCodes"])

    def test_assignment_nested_collections_are_typed(self) -> None:
        mutations = (
            lambda packet: packet["runtime"].__setitem__("identityEvidenceRefs", "evidence:not-a-list"),
            lambda packet: packet["objectiveExecutions"][0].__setitem__("scenarioRefs", "scenario:not-a-list"),
            lambda packet: packet["objectiveExecutions"][0].__setitem__("methods", ["examine", "invented_method"]),
        )
        for mutate in mutations:
            packet = copy.deepcopy(self.safety)
            mutate(packet)
            self.assertEqual("assignment_evidence_insufficient", self.assignment_result(packet)["decision"])

    def test_pair_nested_collections_cannot_reach_issuer_handoff(self) -> None:
        for mutate in (
            lambda packet: packet["pairCorrelations"]["model"].__setitem__(
                "evidenceRefs", "evidence:not-a-list"
            ),
            lambda packet: packet["authorityPolicy"].__setitem__("evidenceRefs", "evidence:not-a-list"),
        ):
            packet = self.synthetic_authority_pair()
            mutate(packet)
            result = self.pair_result(packet)
            self.assertEqual("invalid_packet", result["decision"])
            self.assertFalse(result["acceptedAsEligibility"])

    def test_malformed_nested_pair_is_structured_failure(self) -> None:
        packet = copy.deepcopy(self.pair)
        packet["issuerDelegation"]["permittedLenses"] = None
        result = self.pair_result(packet)
        self.assertEqual("invalid_packet", result["decision"])
        self.assertIn("issuerDelegation_permittedLenses_invalid_type", result["findingCodes"])

    def test_resolved_assignments_are_lens_bound(self) -> None:
        packet = copy.deepcopy(self.pair)
        packet["observations"]["safety"], packet["observations"]["architecture"] = (
            packet["observations"]["architecture"],
            packet["observations"]["safety"],
        )
        resolved = {
            "safety": copy.deepcopy(self.resolved["architecture"]),
            "architecture": copy.deepcopy(self.resolved["safety"]),
        }
        resolved["safety"]["lens"] = "architecture"
        resolved["architecture"]["lens"] = "safety"
        result = evaluate_pair(packet, observed_at=self.observed_at, resolved_observations=resolved)
        self.assertEqual("require_assignment_observation", result["decision"])
        self.assertIn("safety_resolved_lens_mismatch", result["findingCodes"])


if __name__ == "__main__":
    unittest.main()
