"""Executable requirements for the execution-routing decision engine."""

import copy
import importlib.util
import pathlib
import unittest


UNIT = pathlib.Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("six_mode_route_resolution", UNIT / "implementation.py")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def facts(**overrides):
    value = {
        "workPurpose": "implement",
        "effectIntent": "local_mutation",
        "outputShape": "validated_candidate",
        "temporalShape": "multi_phase",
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


def continuity(**overrides):
    value = {
        "requestRelation": "continue_objective",
        "historyCoverage": "complete",
        "sessionBoundary": "same_session",
        "priorPrimaryMode": "loop",
        "outerObligationState": "active",
        "priorCompletionEvidence": "missing",
        "projectionRef": "projection:request-thread:current",
    }
    value.update(overrides)
    return value


def standalone_continuity():
    return {
        "requestRelation": "new_objective",
        "historyCoverage": "not_applicable",
        "sessionBoundary": "not_applicable",
        "priorPrimaryMode": None,
        "outerObligationState": "none",
        "priorCompletionEvidence": "not_applicable",
        "projectionRef": None,
    }


def private_deliverable_disposition(**overrides):
    value = {
        "contentClass": "personal_data",
        "purpose": "user_deliverable",
        "retentionClass": "runtime_private",
        "targetRoot": "collab_runtime",
        "targetPath": ".collab/runtime/petition/2026-10-15/deliverables/petition.pdf",
    }
    value.update(overrides)
    return value


class RouteResolutionTests(unittest.TestCase):
    def test_selects_loop_for_bounded_multi_phase_one_owner_work(self):
        result = MODULE.resolve(
            {
                "requestRevision": "r1",
                "facts": facts(),
                "continuity": standalone_continuity(),
                "missingFacts": [],
                "conflictingFacts": [],
            }
        )
        self.assertEqual(result["status"], "selected")
        self.assertEqual(result["selectedMode"], "loop")
        self.assertEqual(result["continuityDecision"]["disposition"], "standalone")

    def test_explanation_is_nested_without_settling_active_loop(self):
        result = MODULE.resolve(
            {
                "requestRevision": "r-loop-explain",
                "facts": facts(
                    workPurpose="explain",
                    effectIntent="none",
                    outputShape="response",
                    temporalShape="immediate",
                    boundedIteration=False,
                    outputValidationContract=False,
                    mutationRequired=False,
                ),
                "continuity": continuity(requestRelation="explain_within_objective"),
                "missingFacts": [],
                "conflictingFacts": [],
            }
        )
        self.assertEqual(result["selectedMode"], "loop")
        self.assertEqual(result["continuityDecision"]["candidateMode"], "communication")
        self.assertEqual(result["continuityDecision"]["segmentMode"], "communication")
        self.assertEqual(result["continuityDecision"]["disposition"], "nested_segment")
        self.assertEqual(result["continuityDecision"]["outerObligationAction"], "preserve")
        self.assertEqual(result["architectureSelection"]["targetScope"], "effective_primary")
        self.assertEqual(result["architectureSelection"]["effectivePrimaryMode"], "loop")
        self.assertEqual(result["architectureSelection"]["structuralSignals"], [])
        self.assertEqual(result["architectureSelection"]["segmentMode"], "communication")
        self.assertEqual(result["architectureSelection"]["segmentRequirement"], "not_required")
        self.assertEqual(
            result["architectureSelection"]["segmentStructuralSignals"],
            ["one_material_contribution"],
        )

    def test_cross_session_bounded_change_is_nested_in_active_loop(self):
        result = MODULE.resolve(
            {
                "requestRevision": "r-cross-session-change",
                "facts": facts(temporalShape="single_boundary"),
                "continuity": continuity(
                    requestRelation="continue_objective",
                    sessionBoundary="cross_session",
                    projectionRef="projection:request-thread:predecessor",
                ),
                "missingFacts": [],
                "conflictingFacts": [],
            }
        )
        self.assertEqual(result["selectedMode"], "loop")
        self.assertEqual(result["continuityDecision"]["candidateMode"], "single_task")
        self.assertEqual(result["continuityDecision"]["segmentMode"], "single_task")

    def test_delegated_single_writer_does_not_imply_orchestration(self):
        result = MODULE.resolve(
            {
                "requestRevision": "r-delegated-writer",
                "facts": facts(
                    temporalShape="single_boundary",
                    executionSurface="delegated_single_writer",
                ),
                "continuity": standalone_continuity(),
                "missingFacts": [],
                "conflictingFacts": [],
            }
        )
        self.assertEqual(result["selectedMode"], "single_task")
        self.assertEqual(result["continuityDecision"]["executionSurface"], "delegated_single_writer")

    def test_multiple_material_contributions_promote_active_loop(self):
        result = MODULE.resolve(
            {
                "requestRevision": "r-multi-contribution",
                "facts": facts(
                    outputShape="aggregate",
                    temporalShape="single_boundary",
                    contributionShape="multiple_independent",
                    dependencyAggregationContract=False,
                    executionSurface="multiple_workers",
                ),
                "continuity": continuity(requestRelation="change_execution_surface"),
                "missingFacts": [],
                "conflictingFacts": [],
            }
        )
        self.assertEqual(result["selectedMode"], "orchestration")
        self.assertEqual(result["continuityDecision"]["disposition"], "transition_candidate")
        self.assertEqual(result["architectureSelection"]["requirement"], "required")
        self.assertEqual(
            result["architectureSelection"]["selectionStatus"],
            "deferred_to_architecture_components",
        )
        self.assertFalse(result["architectureSelection"]["patternSelectedByRouting"])
        self.assertEqual(
            result["architectureSelection"]["structuralSignals"],
            ["multiple_independent_contributions"],
        )

    def test_read_only_criteria_evaluation_is_single_task_not_investigation(self):
        result = MODULE.resolve(
            {
                "requestRevision": "r-read-only-validation",
                "facts": facts(
                    workPurpose="validate",
                    operationFamily="criteria_evaluation",
                    effectIntent="read_only",
                    outputShape="validation_report",
                    temporalShape="single_boundary",
                    boundedIteration=False,
                    mutationRequired=False,
                    currentStateEvidenceRequired=True,
                ),
                "continuity": standalone_continuity(),
                "missingFacts": [],
                "conflictingFacts": [],
            }
        )
        self.assertEqual(result["selectedMode"], "single_task")
        self.assertNotIn("investigation", result["eligibleModes"])
        self.assertEqual(result["architectureSelection"]["requirement"], "eligible")

    def test_multiple_research_contributions_promote_to_orchestration(self):
        result = MODULE.resolve(
            {
                "requestRevision": "r-multi-research",
                "facts": facts(
                    workPurpose="research",
                    operationFamily="information_acquisition",
                    effectIntent="read_only",
                    outputShape="research_finding",
                    temporalShape="single_boundary",
                    contributionShape="multiple_independent",
                    boundedIteration=False,
                    mutationRequired=False,
                    currentStateEvidenceRequired=True,
                    executionSurface="multiple_workers",
                ),
                "continuity": standalone_continuity(),
                "missingFacts": [],
                "conflictingFacts": [],
            }
        )
        self.assertEqual(result["selectedMode"], "orchestration")
        self.assertNotIn("investigation", result["eligibleModes"])
        self.assertEqual(result["architectureSelection"]["requirement"], "required")
        self.assertEqual(
            result["architectureSelection"]["structuralSignals"],
            ["multiple_independent_contributions"],
        )

    def test_iterative_criteria_evaluation_is_loop(self):
        result = MODULE.resolve(
            {
                "requestRevision": "r-iterative-validation",
                "facts": facts(
                    workPurpose="validate",
                    operationFamily="criteria_evaluation",
                    effectIntent="read_only",
                    outputShape="validated_candidate",
                    temporalShape="iterative",
                    mutationRequired=False,
                ),
                "continuity": standalone_continuity(),
                "missingFacts": [],
                "conflictingFacts": [],
            }
        )
        self.assertEqual(result["selectedMode"], "loop")
        self.assertNotIn("investigation", result["eligibleModes"])

    def test_unbounded_multi_phase_one_owner_work_requires_completion_contract(self):
        result = MODULE.resolve(
            {
                "requestRevision": "r-multi-phase-missing-bound",
                "facts": facts(boundedIteration=False),
                "continuity": standalone_continuity(),
                "missingFacts": [],
                "conflictingFacts": [],
            }
        )
        self.assertEqual(result["status"], "require_context")
        self.assertIsNone(result["selectedMode"])
        self.assertIn("phase_completion_contract", result["missingFacts"])
        self.assertIn("loop_phase_contract_missing", result["blockers"])

    def test_explicit_phase_completion_contract_qualifies_multi_phase_loop(self):
        result = MODULE.resolve(
            {
                "requestRevision": "r-multi-phase-explicit-bound",
                "facts": facts(
                    boundedIteration=False,
                    phaseCompletionContract={
                        "contractRef": "contract:phase-completion:r1",
                        "contractDigest": "sha256:" + "a" * 64,
                        "stopConditionRef": "condition:all-phases-validated",
                        "checkpointPolicyRef": "policy:phase-checkpoint",
                    },
                ),
                "continuity": standalone_continuity(),
                "missingFacts": [],
                "conflictingFacts": [],
            }
        )
        self.assertEqual(result["status"], "selected")
        self.assertEqual(result["selectedMode"], "loop")
        self.assertIn(
            "phase_completion_contract_change", result["reassessmentTriggers"]
        )

    def test_malformed_phase_completion_contract_fails_closed(self):
        payload = {
            "requestRevision": "r-multi-phase-malformed-bound",
            "facts": facts(
                boundedIteration=False,
                phaseCompletionContract={"contractRef": "contract:missing-digest"},
            ),
            "continuity": standalone_continuity(),
            "missingFacts": [],
            "conflictingFacts": [],
        }
        with self.assertRaisesRegex(
            ValueError, "phaseCompletionContract missing required keys"
        ):
            MODULE.resolve(payload)

    def test_information_acquisition_with_mutation_requires_compound_journey(self):
        result = MODULE.resolve(
            {
                "requestRevision": "r-research-and-change",
                "facts": facts(
                    workPurpose="research",
                    operationFamily="information_acquisition",
                    effectIntent="mixed",
                    outputShape="artifact",
                    temporalShape="single_boundary",
                    boundedIteration=False,
                    currentStateEvidenceRequired=True,
                    mutationRequired=True,
                ),
                "continuity": standalone_continuity(),
                "missingFacts": [],
                "conflictingFacts": [],
            }
        )
        self.assertEqual(result["status"], "require_context")
        self.assertIsNone(result["selectedMode"])
        self.assertIn("operation_effect_scope", result["conflictingFacts"])
        self.assertIn("semantic_operation_scope_ambiguous", result["blockers"])

    def test_artifact_materialization_without_output_disposition_requires_context(self):
        result = MODULE.resolve(
            {
                "requestRevision": "r-artifact-missing-disposition",
                "facts": facts(
                    outputShape="artifact",
                    temporalShape="single_boundary",
                    boundedIteration=False,
                ),
                "continuity": standalone_continuity(),
                "missingFacts": [],
                "conflictingFacts": [],
            }
        )
        self.assertEqual(result["status"], "require_context")
        self.assertIn("output_disposition", result["missingFacts"])
        self.assertIn(
            "privacy_or_security_boundary_unresolved", result["blockers"]
        )

    def test_private_user_deliverable_uses_scoped_runtime_root(self):
        result = MODULE.resolve(
            {
                "requestRevision": "r-private-runtime-deliverable",
                "facts": facts(
                    outputShape="artifact",
                    temporalShape="single_boundary",
                    boundedIteration=False,
                    outputDisposition=private_deliverable_disposition(),
                ),
                "continuity": standalone_continuity(),
                "missingFacts": [],
                "conflictingFacts": [],
            }
        )
        self.assertEqual(result["status"], "selected")
        self.assertEqual(result["selectedMode"], "single_task")

    def test_private_user_deliverable_rejects_tracked_evidence_root(self):
        result = MODULE.resolve(
            {
                "requestRevision": "r-private-tracked-deliverable",
                "facts": facts(
                    outputShape="artifact",
                    temporalShape="single_boundary",
                    boundedIteration=False,
                    outputDisposition=private_deliverable_disposition(
                        targetRoot="collab_artifacts",
                        targetPath=".collab/artifacts/petition/2026-10-15/petition.pdf",
                    ),
                ),
                "continuity": standalone_continuity(),
                "missingFacts": [],
                "conflictingFacts": [],
            }
        )
        self.assertEqual(result["status"], "require_context")
        self.assertIn("output_disposition", result["conflictingFacts"])
        self.assertIn(
            "privacy_or_security_boundary_unresolved", result["blockers"]
        )

    def test_retired_singular_artifact_root_is_rejected(self):
        result = MODULE.resolve(
            {
                "requestRevision": "r-retired-artifact-root",
                "facts": facts(
                    outputShape="artifact",
                    temporalShape="single_boundary",
                    boundedIteration=False,
                    outputDisposition=private_deliverable_disposition(
                        targetPath=".collab.artifact/petition/petition.pdf"
                    ),
                ),
                "continuity": standalone_continuity(),
                "missingFacts": [],
                "conflictingFacts": [],
            }
        )
        self.assertEqual(result["status"], "require_context")
        self.assertIn("retired_artifact_root_forbidden", result["blockers"])
        self.assertIn(
            "output_disposition.target_path", result["conflictingFacts"]
        )

    def test_absolute_output_path_requires_context(self):
        result = MODULE.resolve(
            {
                "requestRevision": "r-absolute-output-path",
                "facts": facts(
                    outputShape="artifact",
                    temporalShape="single_boundary",
                    boundedIteration=False,
                    outputDisposition=private_deliverable_disposition(
                        targetPath="/tmp/petition.pdf"
                    ),
                ),
                "continuity": standalone_continuity(),
                "missingFacts": [],
                "conflictingFacts": [],
            }
        )
        self.assertEqual(result["status"], "require_context")
        self.assertIn(
            "output_disposition.target_path", result["conflictingFacts"]
        )
        self.assertIn(
            "privacy_or_security_boundary_unresolved", result["blockers"]
        )

    def test_multi_contribution_validation_defers_pattern_selection(self):
        result = MODULE.resolve(
            {
                "requestRevision": "r-multi-validation",
                "facts": facts(
                    workPurpose="validate",
                    operationFamily="criteria_evaluation",
                    effectIntent="read_only",
                    outputShape="assessment_result",
                    temporalShape="single_boundary",
                    contributionShape="multiple_dependent",
                    mutationRequired=False,
                    executionSurface="multiple_workers",
                ),
                "continuity": standalone_continuity(),
                "missingFacts": [],
                "conflictingFacts": [],
            }
        )
        self.assertEqual(result["selectedMode"], "orchestration")
        self.assertEqual(result["architectureSelection"]["requirement"], "required")
        self.assertEqual(
            result["architectureSelection"]["structuralSignals"],
            ["multiple_dependent_contributions"],
        )
        self.assertFalse(result["architectureSelection"]["patternSelectedByRouting"])

    def test_partial_cross_session_history_requires_context(self):
        result = MODULE.resolve(
            {
                "requestRevision": "r-partial-history",
                "facts": facts(temporalShape="single_boundary"),
                "continuity": continuity(
                    historyCoverage="partial",
                    sessionBoundary="cross_session",
                    projectionRef="projection:request-thread:partial",
                ),
                "missingFacts": [],
                "conflictingFacts": [],
            }
        )
        self.assertEqual(result["status"], "require_context")
        self.assertIn("request_history_incomplete", result["blockers"])

    def test_user_correction_invalidates_unverified_prior_settlement(self):
        result = MODULE.resolve(
            {
                "requestRevision": "r-correction",
                "facts": facts(temporalShape="single_boundary"),
                "continuity": continuity(
                    requestRelation="correct_prior_outcome",
                    outerObligationState="settled",
                    priorCompletionEvidence="conflicting",
                ),
                "missingFacts": [],
                "conflictingFacts": [],
            }
        )
        self.assertEqual(result["status"], "require_context")
        self.assertIn("prior_completion_evidence_conflicting", result["blockers"])
        self.assertIn("prior_settlement_unverified", result["blockers"])

    def test_replacement_waits_for_active_outer_obligation_settlement(self):
        result = MODULE.resolve(
            {
                "requestRevision": "r-replacement",
                "facts": facts(temporalShape="single_boundary"),
                "continuity": continuity(requestRelation="replace_objective"),
                "missingFacts": [],
                "conflictingFacts": [],
            }
        )
        self.assertEqual(result["status"], "require_context")
        self.assertIn("prior_outer_obligation_unsettled", result["blockers"])
        self.assertEqual(result["continuityDecision"]["outerObligationAction"], "settlement_required")

    def test_non_compensatory_blocker_requires_context(self):
        result = MODULE.resolve(
            {
                "requestRevision": "r2",
                "facts": facts(),
                "continuity": standalone_continuity(),
                "missingFacts": ["effect_owner"],
                "conflictingFacts": [],
            }
        )
        self.assertEqual(result["status"], "require_context")
        self.assertIsNone(result["selectedMode"])

    def test_is_repeatable_and_does_not_mutate_input(self):
        payload = {
            "requestRevision": "r3",
            "facts": facts(),
            "continuity": standalone_continuity(),
            "missingFacts": [],
            "conflictingFacts": [],
        }
        before = copy.deepcopy(payload)
        self.assertEqual(MODULE.resolve(payload), MODULE.resolve(payload))
        self.assertEqual(payload, before)

    def test_missing_required_fact_is_rejected(self):
        payload = {
            "requestRevision": "r4",
            "facts": facts(),
            "continuity": standalone_continuity(),
            "missingFacts": [],
            "conflictingFacts": [],
        }
        del payload["facts"]["workPurpose"]
        with self.assertRaisesRegex(ValueError, "facts missing required keys: workPurpose"):
            MODULE.resolve(payload)

    def test_missing_continuity_is_rejected_instead_of_assuming_new_objective(self):
        payload = {
            "requestRevision": "r5",
            "facts": facts(),
            "missingFacts": [],
            "conflictingFacts": [],
        }
        with self.assertRaisesRegex(ValueError, "continuity must be an object"):
            MODULE.resolve(payload)


if __name__ == "__main__":
    unittest.main()
