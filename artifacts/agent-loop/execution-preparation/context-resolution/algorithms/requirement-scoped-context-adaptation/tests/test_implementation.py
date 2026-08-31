import copy
import importlib.util
import pathlib
import unittest


ALGORITHM_ROOT = pathlib.Path(__file__).resolve().parents[1]
CONTEXT_ROOT = ALGORITHM_ROOT.parents[1]
SCOPE_PATH = CONTEXT_ROOT.parents[1] / "document" / "plan-execution-readiness" / "inflight-requirement-scope" / "scripts" / "classify_inflight_requirement_scope.py"


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


MODULE = load("requirement_scoped_context", ALGORITHM_ROOT / "implementation.py")
SCOPE = load("inflight_requirement_scope", SCOPE_PATH)
DIGEST_A = "sha256:" + "a" * 64
DIGEST_B = "sha256:" + "b" * 64


def scope_item(requirement_id="requirement:current", **changes):
    value = {
        "requirementId": requirement_id,
        "ownerRef": "owner:current",
        "affectsCurrentPhase": True,
        "affectsSuccessorPhases": False,
        "changesPlanWideInvariant": False,
        "changesCurrentPhaseContract": True,
        "changesSuccessorContract": False,
        "evidenceRefs": ["evidence:current"],
        "missingFacts": [],
        "conflictingFacts": [],
    }
    value.update(changes)
    return value


def scope_decision(*items):
    return SCOPE.resolve({
        "kind": "inflight-requirement-scope-request/v1",
        "requestRevision": "request-r1",
        "planRef": "docs/plan/example/00-roadmap.md",
        "activePhaseRef": "docs/plan/example/20-current.md",
        "activePhaseRevision": "phase-r2",
        "sourceInstructionRef": "memory:instruction:follow-up",
        "items": list(items),
    })


def reconciliation(new_claims):
    binding = {
        "objectiveRevision": "objective-r1",
        "requirementScopeDigest": DIGEST_A,
        "activePhaseContractDigest": DIGEST_A,
        "modeStateRevision": "mode-loop-r1",
        "projectionRef": "memory:projection:r1",
        "projectionDigest": DIGEST_A,
    }
    successor = copy.deepcopy(binding)
    successor["requirementScopeDigest"] = DIGEST_B
    successor["activePhaseContractDigest"] = DIGEST_B
    successor["projectionRef"] = "memory:projection:r2"
    successor["projectionDigest"] = DIGEST_B
    return {
        "kind": "inflight-context-reconciliation-request/v1",
        "schemaVersion": 1,
        "requestRevision": "request-r1",
        "consumerRef": "agent:implementation-owner",
        "currentBinding": binding,
        "successorBinding": successor,
        "contextDelta": {
            "retainedClaimRefs": ["claim:retained"],
            "newRequirementClaimRefs": list(new_claims),
            "protectedClaimRefs": ["claim:protected"],
            "conflictRefs": [],
            "unknownRefs": [],
            "omissionRefs": ["omission:raw-history"],
            "stopRuleRefs": ["stop:material-conflict"],
        },
        "exampleCandidates": [],
        "budget": {"maxClaims": 8, "maxExamples": 0},
    }


def request(scope, bindings, current_claims):
    return {
        "kind": "requirement-scoped-context-adaptation-request/v1",
        "schemaVersion": 1,
        "scopeDecision": scope,
        "claimBindings": bindings,
        "reconciliationRequest": reconciliation(current_claims),
    }


class RequirementScopedContextAdaptationTests(unittest.TestCase):
    def test_phase_local_claim_enters_current_projection_only(self):
        result = MODULE.resolve(request(
            scope_decision(scope_item()),
            [{"requirementId": "requirement:current", "claimRefs": ["claim:current"]}],
            ["claim:current"],
        ))
        self.assertEqual(result["currentClaimRefs"], ["claim:current"])
        self.assertEqual(result["successorClaimRefs"], [])
        self.assertEqual(result["action"], "recompose_projection")
        self.assertTrue(result["modeEnvelopeSupersessionRequired"])

    def test_plan_wide_claim_enters_current_and_successor(self):
        item = scope_item(
            requirement_id="requirement:global",
            affectsSuccessorPhases=True,
            changesPlanWideInvariant=True,
            changesSuccessorContract=True,
        )
        result = MODULE.resolve(request(
            scope_decision(item),
            [{"requirementId": "requirement:global", "claimRefs": ["claim:global"]}],
            ["claim:global"],
        ))
        self.assertEqual(result["currentClaimRefs"], ["claim:global"])
        self.assertEqual(result["successorClaimRefs"], ["claim:global"])
        self.assertFalse(result["planWideOmissionDetected"])

    def test_successor_only_claim_cannot_leak_into_current_projection(self):
        item = scope_item(
            requirement_id="requirement:future",
            affectsCurrentPhase=False,
            changesCurrentPhaseContract=False,
            affectsSuccessorPhases=True,
            changesSuccessorContract=True,
        )
        result = MODULE.resolve(request(
            scope_decision(item),
            [{"requirementId": "requirement:future", "claimRefs": ["claim:future"]}],
            [],
        ))
        self.assertEqual(result["currentClaimRefs"], [])
        self.assertEqual(result["successorClaimRefs"], ["claim:future"])

    def test_separate_workstream_is_not_current_or_successor_context(self):
        item = scope_item(
            requirement_id="requirement:separate",
            affectsCurrentPhase=False,
            changesCurrentPhaseContract=False,
        )
        result = MODULE.resolve(request(
            scope_decision(item),
            [{"requirementId": "requirement:separate", "claimRefs": ["claim:separate"]}],
            [],
        ))
        self.assertEqual(result["separateWorkstreamClaimRefs"], ["claim:separate"])
        self.assertEqual(result["currentClaimRefs"], [])
        self.assertEqual(result["successorClaimRefs"], [])

    def test_unresolved_scope_holds_before_context_or_mode_refresh(self):
        item = scope_item(ownerRef=None)
        result = MODULE.resolve(request(
            scope_decision(item),
            [{"requirementId": "requirement:current", "claimRefs": ["claim:current"]}],
            [],
        ))
        self.assertEqual(result["status"], "require_context")
        self.assertEqual(result["action"], "hold")
        self.assertIsNone(result["contextDecision"])
        self.assertFalse(result["modeEnvelopeSupersessionRequired"])

    def test_current_projection_must_equal_active_scope_claims(self):
        value = request(
            scope_decision(scope_item()),
            [{"requirementId": "requirement:current", "claimRefs": ["claim:current"]}],
            ["claim:wrong"],
        )
        with self.assertRaisesRegex(ValueError, "must equal active-phase scoped claims"):
            MODULE.resolve(value)

    def test_stale_scope_decision_digest_is_rejected(self):
        scope = scope_decision(scope_item())
        scope["activePhaseRevision"] = "phase-r3"
        with self.assertRaisesRegex(ValueError, "digest is stale"):
            MODULE.resolve(request(
                scope,
                [{"requirementId": "requirement:current", "claimRefs": ["claim:current"]}],
                ["claim:current"],
            ))

    def test_phase_local_successor_action_conflict_is_rejected(self):
        scope = scope_decision(scope_item())
        scope["decisions"][0]["documentActions"]["successorRequirementHandoff"] = True
        unsigned = {key: scope[key] for key in scope if key != "decisionDigest"}
        scope["decisionDigest"] = SCOPE._digest(unsigned)
        with self.assertRaisesRegex(ValueError, "document actions conflict"):
            MODULE.resolve(request(
                scope,
                [{"requirementId": "requirement:current", "claimRefs": ["claim:current"]}],
                ["claim:current"],
            ))

    def test_is_repeatable_and_input_immutable(self):
        value = request(
            scope_decision(scope_item()),
            [{"requirementId": "requirement:current", "claimRefs": ["claim:current"]}],
            ["claim:current"],
        )
        before = copy.deepcopy(value)
        self.assertEqual(MODULE.resolve(value), MODULE.resolve(value))
        self.assertEqual(value, before)


if __name__ == "__main__":
    unittest.main()
