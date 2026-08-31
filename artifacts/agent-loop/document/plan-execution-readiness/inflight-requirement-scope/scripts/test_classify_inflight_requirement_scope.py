import copy
import importlib.util
import pathlib
import unittest


PATH = pathlib.Path(__file__).with_name("classify_inflight_requirement_scope.py")
SPEC = importlib.util.spec_from_file_location("scope", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def request(item):
    return {
        "kind": "inflight-requirement-scope-request/v1",
        "requestRevision": "request-r2",
        "planRef": "docs/plan/example/00-roadmap.md",
        "activePhaseRef": "docs/plan/example/phases/20.md",
        "activePhaseRevision": "phase-r3",
        "sourceInstructionRef": "memory:instruction:follow-up",
        "items": [item],
    }


def item(**changes):
    value = {
        "requirementId": "requirement:x",
        "ownerRef": "owner:x",
        "affectsCurrentPhase": True,
        "affectsSuccessorPhases": False,
        "changesPlanWideInvariant": False,
        "changesCurrentPhaseContract": True,
        "changesSuccessorContract": False,
        "evidenceRefs": ["evidence:x"],
        "missingFacts": [],
        "conflictingFacts": [],
    }
    value.update(changes)
    return value


class ScopeTests(unittest.TestCase):
    def test_phase_local_amends_and_reassesses_current_phase(self):
        result = MODULE.resolve(request(item()))["decisions"][0]
        self.assertEqual(result["disposition"], "phase_local")
        self.assertTrue(result["documentActions"]["activePhaseAmendment"])
        self.assertTrue(result["modeReassessmentRequired"])

    def test_plan_wide_is_not_hidden_in_current_phase(self):
        result = MODULE.resolve(request(item(changesPlanWideInvariant=True, affectsSuccessorPhases=True)))["decisions"][0]
        self.assertEqual(result["disposition"], "plan_wide")
        self.assertTrue(result["documentActions"]["planWideBindingAmendment"])
        self.assertTrue(result["documentActions"]["successorRequirementHandoff"])

    def test_successor_only_does_not_rewrite_active_phase(self):
        result = MODULE.resolve(request(item(affectsCurrentPhase=False, changesCurrentPhaseContract=False, affectsSuccessorPhases=True, changesSuccessorContract=True)))["decisions"][0]
        self.assertEqual(result["disposition"], "successor_handoff")
        self.assertFalse(result["documentActions"]["activePhaseAmendment"])

    def test_missing_owner_requires_context(self):
        result = MODULE.resolve(request(item(ownerRef=None)))["decisions"][0]
        self.assertEqual(result["disposition"], "require_context")

    def test_repeatable_and_input_immutable(self):
        value = request(item(affectsSuccessorPhases=True))
        before = copy.deepcopy(value)
        self.assertEqual(MODULE.resolve(value), MODULE.resolve(value))
        self.assertEqual(value, before)

    def test_result_has_closed_contract_shape_and_digest(self):
        value = request(item(affectsSuccessorPhases=True))
        result = MODULE.resolve(value)
        self.assertEqual(
            set(result),
            {
                "kind",
                "requestRevision",
                "planRef",
                "activePhaseRef",
                "activePhaseRevision",
                "sourceInstructionRef",
                "decisions",
                "summary",
                "authorityEffect",
                "decisionDigest",
            },
        )
        self.assertRegex(result["decisionDigest"], r"^sha256:[a-f0-9]{64}$")

    def test_duplicate_requirement_is_invalid(self):
        value = request(item())
        value["items"].append(copy.deepcopy(value["items"][0]))
        with self.assertRaisesRegex(ValueError, "requirement ids must be unique"):
            MODULE.resolve(value)


if __name__ == "__main__":
    unittest.main()
