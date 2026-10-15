"""Executable requirements for Artifact RSI automation admission."""

import copy
import importlib.util
import pathlib
import unittest


UNIT = pathlib.Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("artifact_rsi_automation_admission", UNIT / "implementation.py")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def base_payload():
    return {
        "kind": "artifact-rsi-automation-admission-request/v1",
        "requestRevision": "automation-request-1",
        "rsiObservation": {
            "observationRef": "observation:supervisor-gap",
            "observationDigest": "1" * 64,
            "eligibility": "eligible",
            "profileRef": "artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/vocabularies/artifact-rsi-profile-policy.json#artifact-rsi:agent-swarm/v1",
            "candidateClass": "agent_swarm",
            "candidateOperation": "improve",
            "outcomeRefs": ["outcome:accepted", "settlement:origin"],
            "metricIds": ["qualified_dispatch_ratio"],
            "repeatedRepresentativeGap": True,
            "automaticPromotion": False,
        },
        "automationPolicy": {
            "mode": "observe_only",
            "maxAutomaticCycles": 3,
            "remainingAutomaticCycles": 3,
            "allowedCandidateOperations": ["create", "improve"],
            "targetRoots": ["artifacts/agent-swarms"],
            "standingAuthorization": {
                "state": "absent",
                "ref": None,
                "digest": None,
                "scopeRefs": [],
            },
        },
        "improvementCycle": {
            "state": "absent",
            "cycleRef": None,
            "cycleDigest": None,
            "disposition": "none",
            "candidateFingerprint": None,
            "baselineArtifacts": [
                {
                    "artifactRef": "artifacts/agent-swarms/example/swarm.json",
                    "digest": "2" * 64,
                }
            ],
            "candidateArtifacts": [],
            "deterministicValidationRefs": [],
            "independentValidationRefs": [],
            "consumerClosureRef": None,
            "migrationPlanRef": None,
            "rollbackPlanRef": None,
            "decisionRef": None,
            "decisionDigest": None,
        },
        "roleBindings": {
            "candidateAuthorRef": "role:candidate-author",
            "deterministicValidatorRef": "role:deterministic-validator",
            "independentValidatorRef": "role:independent-validator",
            "decisionOwnerRef": "role:decision-owner",
            "acceptanceOwnerRef": "role:acceptance-owner",
            "effectOwnerRef": "role:effect-owner",
        },
        "promotionEvidence": {
            "ownerAcceptance": {"state": "absent", "ref": None, "digest": None},
            "lifecycleTransition": {"state": "absent", "ref": None, "digest": None},
            "worktreeSettlementRefs": [],
            "sourcePreReads": [],
            "effectCapabilityRef": None,
        },
        "effectState": {
            "state": "not_requested",
            "operationReceiptRef": None,
            "readBackArtifacts": [],
            "postEffectValidationRefs": [],
            "settlementRefs": [],
        },
        "history": {
            "automationFingerprint": "automation-fingerprint-a",
            "unchangedFingerprintCount": 0,
            "priorDisposition": "none",
        },
        "privacy": {
            "rawPromptStored": False,
            "rawOutcomeStored": False,
            "privateReasoningStored": False,
            "credentialStored": False,
            "runtimeHandleStored": False,
        },
        "authorityEffect": "none",
    }


def make_candidate(value, state="candidate_ready"):
    cycle = value["improvementCycle"]
    cycle.update({
        "state": state,
        "cycleRef": "cycle:agent-swarm-improvement",
        "cycleDigest": "3" * 64,
        "candidateFingerprint": "candidate-fingerprint-a",
        "candidateArtifacts": [
            {
                "candidateRef": "sandbox:candidate/swarm.json",
                "candidateDigest": "4" * 64,
                "targetArtifactRef": "artifacts/agent-swarms/example/swarm.json",
            }
        ],
    })
    if state in {"validated", "decided"}:
        cycle["deterministicValidationRefs"] = ["validation:deterministic"]
        cycle["independentValidationRefs"] = ["validation:independent"]
    if state == "decided":
        cycle.update({
            "disposition": "recommend",
            "consumerClosureRef": "consumer-closure:exact",
            "migrationPlanRef": "migration:compatible",
            "rollbackPlanRef": "rollback:source-promotion",
            "decisionRef": "decision:recommend",
            "decisionDigest": "5" * 64,
        })


def make_promotion_ready(value):
    value["automationPolicy"].update({
        "mode": "promotion_under_standing_authority",
        "standingAuthorization": {
            "state": "current",
            "ref": "authorization:artifact-source-promotion",
            "digest": "6" * 64,
            "scopeRefs": ["artifacts/agent-swarms"],
        },
    })
    make_candidate(value, "decided")
    value["promotionEvidence"] = {
        "ownerAcceptance": {
            "state": "accepted",
            "ref": "acceptance:agent-swarm-owner",
            "digest": "7" * 64,
        },
        "lifecycleTransition": {
            "state": "accepted",
            "ref": "transition:agent-swarm-candidate-to-active",
            "digest": "8" * 64,
        },
        "worktreeSettlementRefs": ["settlement:worktree-clean"],
        "sourcePreReads": [
            {
                "artifactRef": "artifacts/agent-swarms/example/swarm.json",
                "digest": "2" * 64,
            }
        ],
        "effectCapabilityRef": "capability:local-source-write-with-readback",
    }


class AutomationAdmissionTests(unittest.TestCase):
    def test_ineligible_observation_is_observed_only(self):
        value = base_payload()
        value["rsiObservation"]["eligibility"] = "withheld"
        result = MODULE.resolve(value)
        self.assertEqual(result["selectedAutomationStep"], "observe_only")
        self.assertFalse(result["observationConsumed"])

    def test_observe_only_policy_cannot_generate_candidate(self):
        result = MODULE.resolve(base_payload())
        self.assertEqual(result["selectedAutomationStep"], "observe_only")
        self.assertIsNone(result["actionCandidate"])

    def test_automatic_mode_generates_candidate(self):
        value = base_payload()
        value["automationPolicy"]["mode"] = "candidate_and_validation"
        result = MODULE.resolve(value)
        self.assertEqual(result["selectedAutomationStep"], "generate_improvement_candidate")
        self.assertTrue(result["actionCandidate"]["automaticInvocationAllowed"])

    def test_candidate_is_validated_independently(self):
        value = base_payload()
        value["automationPolicy"]["mode"] = "candidate_and_validation"
        make_candidate(value)
        result = MODULE.resolve(value)
        self.assertEqual(result["selectedAutomationStep"], "validate_improvement_candidate")
        self.assertIn("independent_validation", result["actionCandidate"]["requiredReceiptKinds"])

    def test_validated_candidate_requests_distinct_decision(self):
        value = base_payload()
        value["automationPolicy"]["mode"] = "candidate_and_validation"
        make_candidate(value, "validated")
        result = MODULE.resolve(value)
        self.assertEqual(result["selectedAutomationStep"], "request_improvement_decision")
        self.assertTrue(result["actionCandidate"]["manualOwnerBoundary"])

    def test_recommended_candidate_requests_owner_acceptance(self):
        value = base_payload()
        value["automationPolicy"]["mode"] = "candidate_and_validation"
        make_candidate(value, "decided")
        result = MODULE.resolve(value)
        self.assertEqual(result["selectedAutomationStep"], "request_owner_acceptance")

    def test_owner_accepted_candidate_requests_lifecycle_transition(self):
        value = base_payload()
        value["automationPolicy"]["mode"] = "candidate_and_validation"
        make_candidate(value, "decided")
        value["promotionEvidence"]["ownerAcceptance"] = {
            "state": "accepted", "ref": "acceptance:owner", "digest": "7" * 64
        }
        result = MODULE.resolve(value)
        self.assertEqual(result["selectedAutomationStep"], "request_lifecycle_transition")

    def test_candidate_mode_stops_before_source_promotion(self):
        value = base_payload()
        make_promotion_ready(value)
        value["automationPolicy"]["mode"] = "candidate_and_validation"
        result = MODULE.resolve(value)
        self.assertEqual(result["selectedAutomationStep"], "await_manual_promotion")
        self.assertFalse(result["automaticSourcePromotionEnabled"])

    def test_standing_authority_admits_automatic_source_promotion_request(self):
        value = base_payload()
        make_promotion_ready(value)
        result = MODULE.resolve(value)
        self.assertEqual(result["selectedAutomationStep"], "request_source_promotion_effect")
        self.assertTrue(result["sourcePromotionEligible"])
        self.assertTrue(result["actionCandidate"]["automaticInvocationAllowed"])
        self.assertEqual(result["actionCandidate"]["effectClass"], "local_source_write")
        self.assertIn(
            "authorization:artifact-source-promotion",
            result["actionCandidate"]["inputRefs"],
        )
        self.assertIn(
            "acceptance:agent-swarm-owner",
            result["actionCandidate"]["inputRefs"],
        )
        self.assertIn(
            "transition:agent-swarm-candidate-to-active",
            result["actionCandidate"]["inputRefs"],
        )
        self.assertIn(
            "rollback:source-promotion",
            result["actionCandidate"]["inputRefs"],
        )
        self.assertIn("4" * 64, result["actionCandidate"]["inputDigests"])
        self.assertIn("6" * 64, result["actionCandidate"]["inputDigests"])

    def test_stale_source_preread_blocks_promotion(self):
        value = base_payload()
        make_promotion_ready(value)
        value["promotionEvidence"]["sourcePreReads"][0]["digest"] = "9" * 64
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "require_context")
        self.assertIn("exact_source_preread", result["missingEvidenceIds"])

    def test_applied_effect_requires_readback_verification(self):
        value = base_payload()
        make_promotion_ready(value)
        value["effectState"].update({
            "state": "applied",
            "operationReceiptRef": "receipt:application",
        })
        result = MODULE.resolve(value)
        self.assertEqual(result["selectedAutomationStep"], "verify_source_promotion_effect")

    def test_unknown_effect_requires_reconciliation_without_auto_replay(self):
        value = base_payload()
        make_promotion_ready(value)
        value["effectState"].update({
            "state": "failed_unknown",
            "operationReceiptRef": "receipt:unknown-effect",
        })
        result = MODULE.resolve(value)
        self.assertEqual(result["selectedAutomationStep"], "reconcile_source_promotion_effect")
        self.assertFalse(result["actionCandidate"]["automaticInvocationAllowed"])

    def test_effect_state_requires_decided_recommended_candidate(self):
        value = base_payload()
        value["effectState"].update({
            "state": "applied",
            "operationReceiptRef": "receipt:invalid-application",
        })
        with self.assertRaisesRegex(
            ValueError, "requires a decided recommended improvementCycle"
        ):
            MODULE.resolve(value)

    def test_verified_effect_records_later_cycle_outcome(self):
        value = base_payload()
        make_promotion_ready(value)
        value["effectState"] = {
            "state": "verified",
            "operationReceiptRef": "receipt:application",
            "readBackArtifacts": [
                {
                    "artifactRef": "artifacts/agent-swarms/example/swarm.json",
                    "digest": "4" * 64,
                }
            ],
            "postEffectValidationRefs": ["validation:post-effect"],
            "settlementRefs": ["settlement:promotion-effect"],
        }
        result = MODULE.resolve(value)
        self.assertEqual(result["selectedAutomationStep"], "record_promoted_outcome")
        self.assertTrue(result["sourcePromotionEligible"])

    def test_unchanged_fingerprint_stops_equivalent_cycle(self):
        value = base_payload()
        value["automationPolicy"]["mode"] = "candidate_and_validation"
        value["history"]["unchangedFingerprintCount"] = 1
        result = MODULE.resolve(value)
        self.assertEqual(result["selectedAutomationStep"], "stop_unchanged_fingerprint")

    def test_cycle_budget_is_finite(self):
        value = base_payload()
        value["automationPolicy"].update({
            "mode": "candidate_and_validation",
            "remainingAutomaticCycles": 0,
        })
        result = MODULE.resolve(value)
        self.assertEqual(result["selectedAutomationStep"], "stop_cycle_budget")

    def test_role_collision_is_rejected(self):
        value = base_payload()
        value["roleBindings"]["effectOwnerRef"] = value["roleBindings"]["candidateAuthorRef"]
        with self.assertRaisesRegex(ValueError, "roles must be distinct"):
            MODULE.resolve(value)

    def test_profile_must_match_candidate_class(self):
        value = base_payload()
        value["rsiObservation"]["profileRef"] = (
            "artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/"
            "improvement-cycle/vocabularies/artifact-rsi-profile-policy.json"
            "#artifact-rsi:workflow/v1"
        )
        with self.assertRaisesRegex(ValueError, "profileRef must match candidateClass"):
            MODULE.resolve(value)

    def test_target_root_escape_is_rejected(self):
        value = base_payload()
        value["improvementCycle"]["baselineArtifacts"][0]["artifactRef"] = "apps/web/source.ts"
        with self.assertRaisesRegex(ValueError, "escapes"):
            MODULE.resolve(value)

    def test_input_is_immutable_and_order_invariant(self):
        value = base_payload()
        make_promotion_ready(value)
        value["rsiObservation"]["outcomeRefs"] = ["outcome:z", "outcome:a"]
        before = copy.deepcopy(value)
        reordered = copy.deepcopy(value)
        reordered["rsiObservation"]["outcomeRefs"].reverse()
        self.assertEqual(MODULE.resolve(value), MODULE.resolve(reordered))
        self.assertEqual(value, before)


if __name__ == "__main__":
    unittest.main()
