import copy
import importlib.util
import pathlib
import unittest


PATH = pathlib.Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("inflight_context", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
DIGEST_A = "sha256:" + "a" * 64
DIGEST_B = "sha256:" + "b" * 64


def binding(scope=DIGEST_A, phase=DIGEST_A, mode="mode-1", projection=DIGEST_A):
    return {
        "objectiveRevision": "objective-1",
        "requirementScopeDigest": scope,
        "activePhaseContractDigest": phase,
        "modeStateRevision": mode,
        "projectionRef": "memory:context:projection-1",
        "projectionDigest": projection,
    }


def request():
    return {
        "kind": "inflight-context-reconciliation-request/v1",
        "schemaVersion": 1,
        "requestRevision": "context-r2",
        "consumerRef": "agent:implementation-owner",
        "currentBinding": binding(),
        "successorBinding": binding(scope=DIGEST_B, phase=DIGEST_B, mode="mode-2", projection=DIGEST_A),
        "contextDelta": {
            "retainedClaimRefs": ["claim:prior-evidence"],
            "newRequirementClaimRefs": ["claim:new-requirement"],
            "protectedClaimRefs": ["claim:security-boundary"],
            "conflictRefs": [],
            "unknownRefs": [],
            "omissionRefs": ["omission:unrelated-history"],
            "stopRuleRefs": ["stop:material-conflict"],
        },
        "exampleCandidates": [
            {
                "exampleRef": "example:compatible",
                "relevantClaimRefs": ["claim:new-requirement"],
                "semanticallyMatched": True,
                "contractCompatible": True,
                "validated": True,
                "authorityEffect": "none",
            },
            {
                "exampleRef": "example:wrong-contract",
                "relevantClaimRefs": ["claim:new-requirement"],
                "semanticallyMatched": True,
                "contractCompatible": False,
                "validated": True,
                "authorityEffect": "none",
            },
        ],
        "budget": {"maxClaims": 8, "maxExamples": 1},
    }


class InflightContextTests(unittest.TestCase):
    def test_changed_requirement_recomposes_and_supersedes_mode_envelope(self):
        result = MODULE.resolve(request())
        self.assertEqual(result["action"], "recompose_projection")
        self.assertTrue(result["modeEnvelopeSupersessionRequired"])
        self.assertEqual(
            result["orderedClaimRefs"],
            ["claim:security-boundary", "claim:new-requirement", "claim:prior-evidence"],
        )
        self.assertEqual(result["selectedExampleRefs"], ["example:compatible"])
        self.assertEqual(result["omissionRefs"], ["omission:unrelated-history"])
        self.assertEqual(result["stopRuleRefs"], ["stop:material-conflict"])
        self.assertTrue(result["positionRobustnessEvaluationRequired"])

    def test_contract_incompatible_example_is_not_selected(self):
        result = MODULE.resolve(request())
        rejected = next(item for item in result["omittedExamples"] if item["exampleRef"] == "example:wrong-contract")
        self.assertIn("contract_incompatible", rejected["reasonCodes"])

    def test_conflict_holds_without_erasing_context(self):
        value = request()
        value["contextDelta"]["conflictRefs"] = ["conflict:requirement-vs-policy"]
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "require_context")
        self.assertEqual(result["action"], "hold")
        self.assertEqual(result["conflictRefs"], ["conflict:requirement-vs-policy"])
        self.assertTrue(result["modeEnvelopeSupersessionRequired"])

    def test_required_claim_budget_fails_closed(self):
        value = request()
        value["budget"]["maxClaims"] = 2
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "require_context")
        self.assertIn("protected_or_required_claim_budget_insufficient", result["reasonCodes"])

    def test_unchanged_binding_reuses_projection(self):
        value = request()
        value["successorBinding"] = copy.deepcopy(value["currentBinding"])
        value["contextDelta"]["newRequirementClaimRefs"] = []
        value["contextDelta"]["omissionRefs"] = []
        value["contextDelta"]["stopRuleRefs"] = []
        value["exampleCandidates"] = []
        result = MODULE.resolve(value)
        self.assertEqual(result["action"], "reuse_projection")
        self.assertFalse(result["modeEnvelopeSupersessionRequired"])

    def test_projection_change_alone_recomposes_exact_binding(self):
        value = request()
        value["successorBinding"] = copy.deepcopy(value["currentBinding"])
        value["successorBinding"]["projectionRef"] = "memory:context:projection-2"
        value["successorBinding"]["projectionDigest"] = DIGEST_B
        value["contextDelta"]["newRequirementClaimRefs"] = []
        value["contextDelta"]["omissionRefs"] = []
        value["contextDelta"]["stopRuleRefs"] = []
        value["exampleCandidates"] = []
        result = MODULE.resolve(value)
        self.assertEqual(result["action"], "recompose_projection")
        self.assertIn("projection_ref_changed", result["invalidationReasons"])
        self.assertIn("projection_digest_changed", result["invalidationReasons"])

    def test_input_is_immutable_and_result_is_repeatable(self):
        value = request()
        before = copy.deepcopy(value)
        self.assertEqual(MODULE.resolve(value), MODULE.resolve(value))
        self.assertEqual(value, before)


if __name__ == "__main__":
    unittest.main()
