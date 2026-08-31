import copy
import importlib.util
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location(
    "quality_obligation_amendment_checker",
    ROOT / "scripts" / "check_quality_obligation_amendment.py",
)
CHECKER = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
SPEC.loader.exec_module(CHECKER)


DIGEST_A = "sha256:" + "a" * 64
DIGEST_B = "sha256:" + "b" * 64


def amendment(*, checkpoint="pre_execution", apply_at="pre_execution"):
    return {
        "kind": "engineering-workset-quality-obligation-amendment/v1",
        "schemaVersion": 1,
        "amendmentId": "amendment:run-1:route-evidence",
        "requestRevision": "request-revision-1",
        "subject": {
            "worksetRef": "memory:workset:run-1",
            "trialFingerprint": DIGEST_A,
            "checkpoint": checkpoint,
            "selectedMode": "single_task",
            "workflowPatternRef": "artifacts/loop-architecture/patterns/pipeline.json",
            "agentArchitectureRef": "artifacts/agents/engineering/architectures/pipeline.json",
            "agentSwarmRef": None,
            "coordinationPolicyRef": (
                "artifacts/loop-architecture/components/agent-architecture-coordination/policy.json"
            ),
        },
        "trigger": {
            "criterionIds": ["routing.completeness"],
            "gapClasses": ["routing_gap"],
            "evidenceRefs": ["memory:workset:run-1:checkpoint:pre-execution"],
        },
        "obligations": [
            {
                "obligationId": "obligation:route-evidence",
                "responsibilityOwnerRef": "artifacts/loop-architecture/components/execution-routing/component.json",
                "requiredOutcome": "publish the selected route and all unresolved route facts",
                "evidenceContractRef": "artifacts/loop-architecture/components/execution-routing/contract.md",
                "applyAtBoundary": apply_at,
            }
        ],
        "delivery": {
            "recipientRoleIds": ["subject:planner"],
            "acknowledgementRequired": True,
            "privateReasoningRequired": False,
        },
        "revision": {
            "baselineFingerprint": DIGEST_A,
            "candidateFingerprint": DIGEST_B,
            "invalidationConditions": ["route or selected topology revision changes"],
        },
        "status": "report_only",
        "authorityEffect": "none",
    }


class QualityObligationAmendmentCheckerTests(unittest.TestCase):
    def test_valid_declaration_passes_without_acknowledgement_payload(self):
        value = amendment()
        self.assertEqual(CHECKER.check(value), [])
        self.assertNotIn("acknowledgements", value)

    def test_route_observation_applies_at_first_later_boundary(self):
        self.assertEqual(
            CHECKER.check(amendment(checkpoint="route_resolution", apply_at="pre_execution")),
            [],
        )

    def test_obligation_cannot_apply_before_observation_boundary(self):
        findings = CHECKER.check(amendment(checkpoint="pre_aggregation", apply_at="pre_execution"))
        self.assertTrue(any("must not precede" in item for item in findings))

    def test_malformed_boundary_types_are_reported_without_crashing(self):
        value = amendment()
        value["subject"]["checkpoint"] = ["pre_execution"]
        value["obligations"][0]["applyAtBoundary"] = {"boundary": "pre_execution"}
        findings = CHECKER.check(value)
        self.assertTrue(any("checkpoint is unsupported" in item for item in findings))
        self.assertTrue(any("applyAtBoundary is unsupported" in item for item in findings))

    def test_kind_and_schema_version_are_exact(self):
        value = amendment()
        value["kind"] = "engineering-workset-quality-obligation-amendment/v2"
        value["schemaVersion"] = 2
        findings = CHECKER.check(value)
        self.assertTrue(any("kind must be" in item for item in findings))
        self.assertTrue(any("schemaVersion must be 1" in item for item in findings))

    def test_candidate_fingerprint_must_change_from_subject_baseline(self):
        value = amendment()
        value["revision"]["candidateFingerprint"] = DIGEST_A
        findings = CHECKER.check(value)
        self.assertTrue(any("must differ from baselineFingerprint" in item for item in findings))

        value = amendment()
        value["revision"]["baselineFingerprint"] = DIGEST_B
        findings = CHECKER.check(value)
        self.assertTrue(any("must match $.subject.trialFingerprint" in item for item in findings))

    def test_recipients_and_obligations_are_unique(self):
        value = amendment()
        value["delivery"]["recipientRoleIds"] = ["subject:planner", "subject:planner"]
        duplicate = copy.deepcopy(value["obligations"][0])
        value["obligations"].append(duplicate)
        findings = CHECKER.check(value)
        self.assertTrue(any("recipientRoleIds items must be unique" in item for item in findings))
        self.assertTrue(any("obligationId values must be unique" in item for item in findings))

    def test_acknowledgement_is_required_but_not_fabricated(self):
        value = amendment()
        value["delivery"]["acknowledgementRequired"] = False
        findings = CHECKER.check(value)
        self.assertTrue(any("acknowledgementRequired must be true" in item for item in findings))

    def test_private_reasoning_and_authority_are_forbidden(self):
        value = amendment()
        value["delivery"]["privateReasoningRequired"] = True
        value["authorityEffect"] = "grant"
        value["privateReasoningTrace"] = "must not be retained"
        findings = CHECKER.check(value)
        self.assertTrue(any("privateReasoningRequired must be false" in item for item in findings))
        self.assertTrue(any("authorityEffect must be none" in item for item in findings))
        self.assertTrue(any("forbidden private-reasoning or authority field" in item for item in findings))

    def test_refs_must_be_portable(self):
        value = amendment()
        value["subject"]["worksetRef"] = "/Users/local/workset"
        value["trigger"]["evidenceRefs"] = ["../private-evidence.json"]
        value["obligations"][0]["evidenceContractRef"] = "file:///tmp/contract.md"
        findings = CHECKER.check(value)
        portable_findings = [item for item in findings if "must be portable" in item]
        self.assertEqual(len(portable_findings), 3)

    def test_invalidation_conditions_are_non_empty_and_unique(self):
        value = amendment()
        value["revision"]["invalidationConditions"] = ["changed", "changed"]
        findings = CHECKER.check(value)
        self.assertTrue(any("invalidationConditions items must be unique" in item for item in findings))


if __name__ == "__main__":
    unittest.main()
