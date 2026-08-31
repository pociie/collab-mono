import copy
import importlib.util
import pathlib
import unittest


PATH = pathlib.Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("compound_mode_journey", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def facts(**overrides):
    value = {
        "workPurpose": "implement",
        "effectIntent": "local_mutation",
        "outputShape": "validated_candidate",
        "temporalShape": "single_boundary",
        "contributionShape": "one_owner",
        "boundedIteration": True,
        "outputValidationContract": True,
        "dependencyAggregationContract": False,
        "explicitSessionRevision": False,
        "currentStateEvidenceRequired": False,
        "mutationRequired": True,
        "capabilityReadiness": "verified",
        "lifecycleReadiness": "verified",
        "authorityResolved": True,
        "effectAdmitted": True,
        "instructionAdmitted": True,
        "executionSurface": "local_coordinator_only",
    }
    value.update(overrides)
    return value


def obligation(identifier, task_facts, depends_on=None, missing=None):
    return {
        "obligationId": identifier,
        "requirementRefs": [f"requirement:{identifier}"],
        "dependsOn": [] if depends_on is None else [depends_on],
        "facts": task_facts,
        "missingFacts": [] if missing is None else missing,
        "conflictingFacts": [],
    }


def request(obligations, continuity=None):
    return {
        "kind": "compound-instruction-mode-journey-request/v1",
        "schemaVersion": 1,
        "requestRevision": "compound-r1",
        "outerObjectiveRef": "objective:compound-engineering",
        "sourceInstructionRef": "memory:instruction:compound-r1",
        "contextProjectionRef": "memory:projection:compound-r1",
        "initialContinuity": continuity or {
            "requestRelation": "new_objective",
            "historyCoverage": "not_applicable",
            "sessionBoundary": "not_applicable",
            "priorPrimaryMode": None,
            "outerObligationState": "none",
            "priorCompletionEvidence": "not_applicable",
            "projectionRef": None,
        },
        "obligations": obligations,
    }


class CompoundInstructionModeJourneyTests(unittest.TestCase):
    def test_compound_instruction_activates_ordered_mode_journey(self):
        value = request([
            obligation("explain", facts(
                workPurpose="explain", effectIntent="none", outputShape="response",
                temporalShape="immediate", boundedIteration=False,
                outputValidationContract=False, mutationRequired=False,
            )),
            obligation("investigate", facts(
                workPurpose="research", operationFamily="information_acquisition",
                effectIntent="read_only", outputShape="research_finding",
                currentStateEvidenceRequired=True, mutationRequired=False,
                boundedIteration=False,
            ), "explain"),
            obligation("implement", facts(), "investigate"),
        ])
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "selected")
        self.assertEqual(result["modeSequence"], ["communication", "investigation", "single_task"])
        self.assertEqual(result["transitionCount"], 2)
        self.assertEqual(len(result["reasoningEnvelopeRequirements"]), 3)
        self.assertEqual(result["reasoningEnvelopeRequirements"][1]["boundary"], "material_change")

    def test_active_loop_keeps_lower_modes_as_nested_segments(self):
        continuity = {
            "requestRelation": "refine_constraints",
            "historyCoverage": "complete",
            "sessionBoundary": "cross_session",
            "priorPrimaryMode": "loop",
            "outerObligationState": "active",
            "priorCompletionEvidence": "missing",
            "projectionRef": "memory:projection:outer-loop",
        }
        result = MODULE.resolve(request([
            obligation("explain", facts(
                workPurpose="explain", effectIntent="none", outputShape="response",
                temporalShape="immediate", boundedIteration=False,
                outputValidationContract=False, mutationRequired=False,
            )),
            obligation("change", facts(), "explain"),
        ], continuity))
        self.assertEqual(result["modeSequence"], ["communication", "single_task"])
        self.assertEqual(result["nestedSegmentCount"], 2)
        self.assertEqual(result["transitionCount"], 0)
        self.assertTrue(all(item["targetScope"] == "segment" for item in result["reasoningEnvelopeRequirements"]))

    def test_held_scope_blocks_only_its_ordered_successors(self):
        result = MODULE.resolve(request([
            obligation("inspect", facts(
                workPurpose="research", operationFamily="information_acquisition",
                effectIntent="read_only", outputShape="research_finding",
                currentStateEvidenceRequired=True, mutationRequired=False,
                boundedIteration=False,
            ), missing=["source_revision"]),
            obligation("implement", facts(), "inspect"),
        ]))
        self.assertEqual(result["status"], "require_context")
        self.assertEqual(result["obligationDecisions"][0]["status"], "require_context")
        self.assertEqual(result["obligationDecisions"][1]["status"], "blocked_by_dependency")

    def test_branching_is_deferred_to_workflow_and_topology_selection(self):
        value = request([
            obligation("a", facts()),
            obligation("b", facts(), "a"),
            obligation("c", facts(), "a"),
        ])
        with self.assertRaisesRegex(ValueError, "branching belongs to Workflow"):
            MODULE.resolve(value)

    def test_is_repeatable_and_input_immutable(self):
        value = request([obligation("implement", facts())])
        before = copy.deepcopy(value)
        self.assertEqual(MODULE.resolve(value), MODULE.resolve(value))
        self.assertEqual(value, before)


if __name__ == "__main__":
    unittest.main()
