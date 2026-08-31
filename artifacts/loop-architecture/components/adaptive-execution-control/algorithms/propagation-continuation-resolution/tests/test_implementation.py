import copy
import importlib.util
import pathlib
import unittest


ROOT = pathlib.Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location(
    "propagation_continuation_resolution", ROOT / "implementation.py"
)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
DIGEST_A = "sha256:" + "a" * 64
DIGEST_B = "sha256:" + "b" * 64


def candidate(name="apply", role="primary", compatibility="qualified", missing=False):
    return {
        "algorithmRef": f"algorithm:{name}",
        "role": role,
        "compatibility": compatibility,
        "inputContractRef": f"schema:{name}:input",
        "supportedOperationKinds": ["apply_change"],
        "requiredInputRefs": ["input:change", "input:work-state"],
        "availableInputRefs": ["input:change"] if missing else ["input:change", "input:work-state"],
        "validationEvidenceRefs": [f"evidence:{name}:qualified"],
    }


def request(*candidates):
    return {
        "kind": "propagation-continuation-request/v1",
        "propagation": {
            "propagationId": DIGEST_A,
            "successorRevision": "work-change:r2",
            "status": "awaiting_application",
            "nextOperationRef": "operation:apply-change:r2",
            "nextOperationKind": "apply_change",
            "requiredReceiptKind": "application",
            "impactAssessmentDigest": DIGEST_B,
        },
        "semanticAlignment": {
            "decisionRef": "alignment:r2",
            "decisionDigest": DIGEST_B,
            "status": "aligned",
        },
        "candidateAlgorithms": list(candidates) or [candidate()],
        "attempt": {
            "index": 0,
            "maximumAttempts": 3,
            "lastStatus": "not_started",
            "previousFailureFingerprint": None,
            "sameFingerprintCount": 0,
        },
        "failure": {"class": "none", "evidenceRefs": [], "retryAfterRef": None},
        "recoveryPolicy": {
            "retryableFailureClasses": ["transient", "throttled", "timeout"],
            "failFastFailureClasses": [
                "semantic_conflict",
                "contract_invalid",
                "authorization_denied",
                "application_rejected",
                "verification_failed",
            ],
            "replaySafety": "idempotent",
            "retryBudgetRemaining": 2,
            "maximumSameFingerprintRetries": 1,
            "backoffPolicyRef": "policy:bounded-jitter-backoff",
            "refreshPolicyRef": "policy:refresh-revision",
            "compensationRef": None,
            "retryLayerOwnerRef": "owner:adaptive-execution-control",
        },
    }


def fail(value, failure_class="transient", status="failed"):
    value["attempt"]["lastStatus"] = status
    value["failure"] = {
        "class": failure_class,
        "evidenceRefs": [f"evidence:failure:{failure_class}"],
        "retryAfterRef": "evidence:retry-after" if failure_class == "throttled" else None,
    }
    return value


class PropagationContinuationResolutionTests(unittest.TestCase):
    def test_qualified_algorithm_with_complete_inputs_is_ready(self):
        result = MODULE.resolve(request())
        self.assertEqual(result["status"], "ready_to_continue")
        self.assertEqual(result["selectedAlgorithmRef"], "algorithm:apply")
        self.assertEqual(result["operationRequest"]["operationKind"], "apply_change")

    def test_receiver_alignment_pending_holds_continuation(self):
        value = request()
        value["semanticAlignment"]["status"] = "clarification_required"
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "hold")
        self.assertEqual(result["action"], "request_context")

    def test_receiver_semantic_conflict_fails_fast(self):
        value = request()
        value["semanticAlignment"]["status"] = "conflict"
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "fail_fast")
        self.assertEqual(result["action"], "stop_propagation")

    def test_transient_idempotent_failure_has_one_bounded_retry(self):
        value = fail(request())
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "retry_eligible")
        self.assertEqual(result["action"], "retry_after_backoff")
        self.assertEqual(result["retryDecision"]["nextAttemptIndex"], 1)
        self.assertEqual(result["retryDecision"]["nextRetryBudgetRemaining"], 1)

    def test_non_repeatable_or_unknown_effect_requires_reconciliation(self):
        value = fail(
            request(candidate(), candidate("reconcile", role="reconciliation")),
            "non_idempotent_partial_effect",
            "effect_unknown",
        )
        value["recoveryPolicy"]["replaySafety"] = "non_repeatable"
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "effect_reconciliation_required")
        self.assertEqual(result["selectedAlgorithmRef"], "algorithm:reconcile")

    def test_stale_revision_uses_qualified_refresh_algorithm(self):
        value = fail(request(candidate(), candidate("refresh", role="refresh")), "stale_revision")
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "refresh_required")
        self.assertEqual(result["action"], "refresh_and_requalify")

    def test_permanent_contract_failure_fails_fast_without_retry(self):
        value = fail(request(), "contract_invalid")
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "fail_fast")
        self.assertIsNone(result["operationRequest"])

    def test_repeated_failure_fingerprint_uses_qualified_fallback(self):
        value = fail(request(candidate(), candidate("fallback", role="fallback")))
        first = MODULE.resolve(value)
        repeated = copy.deepcopy(value)
        repeated["attempt"]["index"] = 1
        repeated["attempt"]["previousFailureFingerprint"] = first["retryDecision"][
            "failureFingerprint"
        ]
        repeated["attempt"]["sameFingerprintCount"] = 1
        result = MODULE.resolve(repeated)
        self.assertEqual(result["status"], "fallback_ready")
        self.assertEqual(result["selectedAlgorithmRef"], "algorithm:fallback")

    def test_operation_success_reenters_propagation_receipt_resolution(self):
        value = request()
        value["attempt"]["lastStatus"] = "succeeded"
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "receipt_reentry_ready")
        self.assertEqual(
            result["operationRequest"]["operationKind"],
            "reenter_work_change_propagation",
        )
        self.assertIn("work-change-propagation-resolution", result["operationRequest"]["algorithmRef"])

    def test_missing_input_closure_holds_instead_of_guessing(self):
        result = MODULE.resolve(request(candidate(missing=True)))
        self.assertEqual(result["status"], "hold")
        self.assertIn(
            "input:work-state", result["candidateSummary"][0]["missingInputRefs"]
        )

    def test_candidate_order_is_irrelevant_and_input_is_immutable(self):
        value = request(candidate("z"), candidate("a"))
        before = copy.deepcopy(value)
        reordered = copy.deepcopy(value)
        reordered["candidateAlgorithms"].reverse()
        self.assertEqual(MODULE.resolve(value), MODULE.resolve(reordered))
        self.assertEqual(MODULE.resolve(value)["selectedAlgorithmRef"], "algorithm:a")
        self.assertEqual(value, before)


if __name__ == "__main__":
    unittest.main()
