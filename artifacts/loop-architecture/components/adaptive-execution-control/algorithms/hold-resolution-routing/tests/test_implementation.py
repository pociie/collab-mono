"""Executable requirements for hold-resolution routing."""

import copy
import importlib.util
import pathlib
import unittest


UNIT = pathlib.Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("hold_resolution_routing", UNIT / "implementation.py")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def base_payload():
    return {
        "kind": "hold-resolution-request/v1",
        "requestRevision": "request-2",
        "routeRevision": "route-2",
        "sourceDecision": {
            "componentId": "agent-execution-topology-selection",
            "decisionRef": "runtime:topology-decision",
            "decisionSha256": "a" * 64,
            "status": "hold",
            "targetScope": "effective_primary",
            "holdReasonCodes": ["no_eligible_topology"],
        },
        "gap": {
            "gapId": "gap:supervisor-swarm",
            "fingerprint": "gap-fingerprint-a",
            "gapClass": "candidate_coverage_gap",
            "missingFactIds": [],
            "conflictingFactIds": [],
            "uncoveredResponsibilityIds": ["dynamic_assignment"],
            "rejectedCandidateRefs": ["candidate:architecture-only"],
            "evidenceRefs": ["evidence:topology-selection"],
        },
        "ownership": {
            "ownerClass": "repository",
            "discoverability": "local",
            "userOwnedInformationClasses": ["none"],
            "ownerRef": "owner:loop-architecture-adaptation",
        },
        "impact": {
            "material": True,
            "riskClass": "medium",
            "effectClass": "none",
            "reversibility": "reversible",
            "blockedOutputIds": ["topology-selection-decision"],
        },
        "resolutionContext": {
            "localDiscoveryExhausted": False,
            "externalEvidencePending": False,
            "safetyOrAuthorityBlocked": False,
            "humanDecisionKind": "none",
            "viableTaskLocalCandidate": False,
            "reusableCandidateSignal": False,
            "sourceAccessRefs": [],
            "limitationRefs": [],
            "alternativeRefs": [],
            "verificationRefs": [],
        },
        "questionHistory": {
            "questionFingerprint": None,
            "priorQuestionDisposition": "none",
            "unchangedFingerprintCount": 0,
        },
        "humanDecision": {
            "state": "absent",
            "requestRef": None,
            "requestDigest": None,
            "gapFingerprint": None,
            "semanticAcknowledgementDigest": None,
            "decisionReceiptRef": None,
            "decisionReceiptDigest": None,
            "resultDisposition": "none",
            "changedFactPaths": [],
            "invalidationRef": None,
        },
        "resume": {
            "earliestAffectedComponentId": "work-pattern-context-resolution",
            "noAnswerDisposition": "remain_held",
            "expiryRef": "policy:hold-expiry",
        },
        "outcome": {
            "settlementState": "unavailable",
            "acceptedOutcomeState": "unavailable",
            "outcomeRefs": [],
            "candidateClass": "none",
            "candidateOperation": "none",
            "repeatedRepresentativeGap": False,
            "metricIds": [],
        },
        "privacy": {
            "rawQuestionStored": False,
            "rawAnswerStored": False,
            "userIdentityStored": False,
            "runtimeHandleStored": False,
        },
        "authorityEffect": "none",
    }


def make_hitl(value, kind="clarification"):
    value["ownership"] = {
        "ownerClass": "user",
        "discoverability": "user_only",
        "userOwnedInformationClasses": ["collaboration_need"],
        "ownerRef": "human-agent:requester",
    }
    value["resolutionContext"].update({
        "localDiscoveryExhausted": True,
        "humanDecisionKind": kind,
        "sourceAccessRefs": ["source:current-topology-evidence"],
        "limitationRefs": ["limit:no-exact-supervisor-swarm"],
        "alternativeRefs": ["alternative:defer", "alternative:retain-scope"],
        "verificationRefs": ["check:topology-coverage"],
    })


class HoldResolutionTests(unittest.TestCase):
    def test_local_technical_discovery_precedes_hitl(self):
        result = MODULE.resolve(base_payload())
        self.assertEqual(result["selectedResolutionRoute"], "investigate_local_evidence")
        self.assertFalse(result["hitlEligible"])

    def test_external_evidence_precedes_hitl(self):
        value = base_payload()
        value["ownership"]["ownerClass"] = "external"
        value["ownership"]["discoverability"] = "external"
        value["resolutionContext"]["localDiscoveryExhausted"] = True
        value["resolutionContext"]["externalEvidencePending"] = True
        self.assertEqual(MODULE.resolve(value)["selectedResolutionRoute"], "await_external_evidence")

    def test_clarification_projects_bounded_human_decision_candidate(self):
        value = base_payload()
        make_hitl(value)
        result = MODULE.resolve(value)
        self.assertEqual(result["selectedResolutionRoute"], "request_user_clarification")
        self.assertTrue(result["hitlEligible"])
        self.assertEqual(result["humanDecisionRequestCandidate"]["questionSetMaxItems"], 8)
        self.assertFalse(result["humanDecisionRequestCandidate"]["rawPromptStored"])

    def test_material_decision_is_distinct_from_clarification(self):
        value = base_payload()
        make_hitl(value, "material_decision")
        value["ownership"]["userOwnedInformationClasses"] = ["risk_tolerance", "effect_boundary"]
        result = MODULE.resolve(value)
        self.assertEqual(result["selectedResolutionRoute"], "require_material_human_decision")
        self.assertEqual(result["humanDecisionRequestCandidate"]["purpose"], "material_tradeoff")

    def test_hitl_requires_sources_limitations_and_verification(self):
        value = base_payload()
        make_hitl(value)
        value["resolutionContext"]["limitationRefs"] = []
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "require_context")
        self.assertFalse(result["hitlEligible"])

    def test_hitl_requires_bounded_alternatives(self):
        value = base_payload()
        make_hitl(value)
        value["resolutionContext"]["alternativeRefs"] = []
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "require_context")
        self.assertIsNone(result["humanDecisionRequestCandidate"])

    def test_safety_block_has_precedence(self):
        value = base_payload()
        make_hitl(value)
        value["ownership"]["ownerClass"] = "safety"
        value["resolutionContext"]["safetyOrAuthorityBlocked"] = True
        self.assertEqual(MODULE.resolve(value)["selectedResolutionRoute"], "block_safety_or_authority")

    def test_unchanged_question_fingerprint_stops_reissue(self):
        value = base_payload()
        make_hitl(value)
        value["questionHistory"].update({
            "questionFingerprint": "question-a",
            "priorQuestionDisposition": "deferred",
            "unchangedFingerprintCount": 1,
        })
        result = MODULE.resolve(value)
        self.assertEqual(result["selectedResolutionRoute"], "stop_unchanged_fingerprint")
        self.assertEqual(result["retryDisposition"], "stop_unchanged_fingerprint")

    def test_resolved_human_decision_requests_native_owner_reassessment(self):
        value = base_payload()
        make_hitl(value)
        value["humanDecision"] = {
            "state": "resolved",
            "requestRef": "hitl:request-a",
            "requestDigest": "b" * 64,
            "gapFingerprint": value["gap"]["fingerprint"],
            "semanticAcknowledgementDigest": "c" * 64,
            "decisionReceiptRef": "hitl:decision-a",
            "decisionReceiptDigest": "d" * 64,
            "resultDisposition": "narrow",
            "changedFactPaths": ["workRequirements.membership"],
            "invalidationRef": None,
        }
        result = MODULE.resolve(value)
        self.assertEqual(result["selectedResolutionRoute"], "reassess_native_owner")
        self.assertEqual(result["resumeComponentId"], "work-pattern-context-resolution")
        self.assertEqual(result["holdDisposition"], "remain_held_until_native_reassessment")

    def test_non_answer_remains_held(self):
        value = base_payload()
        make_hitl(value)
        value["humanDecision"]["state"] = "deferred"
        result = MODULE.resolve(value)
        self.assertEqual(result["selectedResolutionRoute"], "remain_held")
        self.assertIsNone(result["resumeComponentId"])

    def test_mismatched_human_decision_is_rejected(self):
        value = base_payload()
        make_hitl(value)
        value["humanDecision"] = {
            "state": "resolved",
            "requestRef": "hitl:request-a",
            "requestDigest": "b" * 64,
            "gapFingerprint": "different-gap",
            "semanticAcknowledgementDigest": "c" * 64,
            "decisionReceiptRef": "hitl:decision-a",
            "decisionReceiptDigest": "d" * 64,
            "resultDisposition": "confirm",
            "changedFactPaths": ["workRequirements.membership"],
            "invalidationRef": None,
        }
        with self.assertRaisesRegex(ValueError, "must match gap.fingerprint"):
            MODULE.resolve(value)

    def test_task_local_gap_is_not_promoted(self):
        value = base_payload()
        value["resolutionContext"].update({
            "localDiscoveryExhausted": True,
            "viableTaskLocalCandidate": True,
        })
        result = MODULE.resolve(value)
        self.assertEqual(result["selectedResolutionRoute"], "retain_task_local_gap")
        self.assertEqual(result["rsiObservation"]["eligibility"], "not_applicable")

    def test_settled_repeated_supervisor_gap_emits_rsi_observation(self):
        value = base_payload()
        value["resolutionContext"].update({
            "localDiscoveryExhausted": True,
            "reusableCandidateSignal": True,
        })
        value["outcome"] = {
            "settlementState": "settled",
            "acceptedOutcomeState": "accepted",
            "outcomeRefs": ["outcome:accepted-a", "settlement:receipt-a"],
            "candidateClass": "agent_swarm",
            "candidateOperation": "create",
            "repeatedRepresentativeGap": True,
            "metricIds": ["qualified_dispatch_ratio", "human_decision_burden"],
        }
        result = MODULE.resolve(value)
        self.assertEqual(result["selectedResolutionRoute"], "record_post_settlement_rsi_signal")
        self.assertEqual(result["rsiObservation"]["eligibility"], "eligible")
        self.assertFalse(result["rsiObservation"]["automaticPromotion"])

    def test_unsettled_rsi_is_withheld(self):
        value = base_payload()
        value["resolutionContext"].update({
            "localDiscoveryExhausted": True,
            "reusableCandidateSignal": True,
        })
        value["outcome"].update({
            "settlementState": "pending",
            "candidateClass": "contract_checker",
            "candidateOperation": "improve",
            "metricIds": ["false_negative"],
        })
        result = MODULE.resolve(value)
        self.assertEqual(result["rsiObservation"]["eligibility"], "withheld")
        self.assertIn("settlement_required", result["rsiObservation"]["reasonCodes"])

    def test_rsi_profile_mapping_covers_knowledge_reference(self):
        value = base_payload()
        value["resolutionContext"].update({
            "localDiscoveryExhausted": True,
            "reusableCandidateSignal": True,
        })
        value["outcome"] = {
            "settlementState": "settled",
            "acceptedOutcomeState": "accepted",
            "outcomeRefs": ["outcome:accepted-knowledge", "settlement:knowledge"],
            "candidateClass": "knowledge_reference",
            "candidateOperation": "improve",
            "repeatedRepresentativeGap": False,
            "metricIds": ["grounded_claim_ratio"],
        }
        result = MODULE.resolve(value)
        self.assertEqual(result["rsiObservation"]["eligibility"], "eligible")
        self.assertTrue(
            result["rsiObservation"]["profileRef"].endswith(
                "#artifact-rsi:knowledge-reference/v1"
            )
        )

    def test_rsi_candidate_requires_explicit_reusable_signal(self):
        value = base_payload()
        value["resolutionContext"]["localDiscoveryExhausted"] = True
        value["outcome"] = {
            "settlementState": "settled",
            "acceptedOutcomeState": "accepted",
            "outcomeRefs": ["outcome:accepted-a", "settlement:receipt-a"],
            "candidateClass": "agent_swarm",
            "candidateOperation": "improve",
            "repeatedRepresentativeGap": True,
            "metricIds": ["qualified_dispatch_ratio"],
        }
        result = MODULE.resolve(value)
        self.assertEqual(result["rsiObservation"]["eligibility"], "withheld")
        self.assertIn("reusable_candidate_signal_required", result["rsiObservation"]["reasonCodes"])

    def test_input_order_is_irrelevant_and_input_is_immutable(self):
        value = base_payload()
        make_hitl(value)
        value["ownership"]["userOwnedInformationClasses"] = ["risk_tolerance", "collaboration_need"]
        value["resolutionContext"]["sourceAccessRefs"] = ["source:b", "source:a"]
        value["resolutionContext"]["alternativeRefs"] = ["alternative:b", "alternative:a"]
        before = copy.deepcopy(value)
        reordered = copy.deepcopy(value)
        reordered["ownership"]["userOwnedInformationClasses"].reverse()
        reordered["resolutionContext"]["sourceAccessRefs"].reverse()
        reordered["resolutionContext"]["alternativeRefs"].reverse()
        self.assertEqual(MODULE.resolve(value), MODULE.resolve(reordered))
        self.assertEqual(value, before)

    def test_private_interaction_retention_is_rejected(self):
        value = base_payload()
        value["privacy"]["rawAnswerStored"] = True
        with self.assertRaisesRegex(ValueError, "privacy flags must all be false"):
            MODULE.resolve(value)


if __name__ == "__main__":
    unittest.main()

