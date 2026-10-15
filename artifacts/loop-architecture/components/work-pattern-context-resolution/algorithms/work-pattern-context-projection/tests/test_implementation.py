import copy
import importlib.util
import unittest
from pathlib import Path


PATH = Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("work_pattern_context_projection", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def assessment(**overrides):
    value = {
        "kind": "workset-domain-work-pattern-assessment/v1",
        "requestRevision": "request-1",
        "selectedMode": "loop",
        "targetScope": "effective_primary",
        "status": "assessed",
        "rubricRef": "artifacts/loop-architecture/components/work-pattern-context-resolution/rubrics/domain-work-pattern/rubric.json",
        "rubricSha256": "sha256:" + "a" * 64,
        "applicationStage": "pre_topology_requirement",
        "criterionAssessments": [
            {
                "criterionId": criterion_id,
                "applicationStage": MODULE.CRITERION_STAGE[criterion_id],
                "anchor": "supported",
                "evidenceRefs": ["evidence:requirements"],
                "unknowns": [],
            }
            for criterion_id in sorted(MODULE.CORE_CRITERION_STAGE)
        ],
        "domainContext": {
            "purposeRefs": ["domain:payment-retry"],
            "boundedContextRefs": ["context:payment"],
            "actorRefs": ["actor:merchant"],
            "businessOutcomeRefs": ["outcome:no-duplicate-charge"],
            "invariantRefs": ["invariant:idempotent-retry"],
            "eventRefs": ["event:payment-failed"],
        },
        "workRequirements": {
            "contributionShape": "multiple_dependent",
            "dependencyShape": "iterative",
            "responsibilityClasses": ["implementer", "validator"],
            "independentValidationRequired": True,
            "membershipShape": "static",
            "agreementRequirements": ["validator_acceptance"],
            "recoveryRequirements": ["bounded_revision"],
            "handoffRequirements": ["candidate_to_validator"],
            "settlementRequirements": ["tests_and_invariant_evidence"],
            "workflowSignals": ["candidate_revision", "independent_validation"],
            "topologySignals": ["separable_static_responsibilities"],
            "coordinationSignals": ["bounded_revision"],
        },
        "patternCoverage": {
            "disposition": "existing_structure",
            "existingPatternRefs": ["pattern:generator-validator"],
            "candidateHypothesisRef": None,
        },
        "evidenceRefs": ["evidence:requirements"],
        "unknowns": [],
        "conflicts": [],
        "authorityEffect": "none",
    }
    value.update(overrides)
    return value


class Tests(unittest.TestCase):
    def test_projects_existing_pattern_requirements(self):
        result = MODULE.resolve({
            "requestRevision": "request-1",
            "selectedMode": "loop",
            "targetScope": "effective_primary",
            "assessment": assessment(),
        })
        self.assertEqual(result["status"], "selected")
        self.assertEqual(result["patternCoverageDisposition"], "existing_structure")
        self.assertEqual(result["rubricAssessmentSummary"]["status"], "open")
        self.assertEqual(result["rubricAssessmentSummary"]["criterionCount"], 6)

    def test_nonblocking_unknown_is_preserved_without_expanding_a_hold(self):
        result = MODULE.resolve({
            "requestRevision": "request-1",
            "selectedMode": "loop",
            "targetScope": "effective_primary",
            "assessment": assessment(unknowns=["unknown:idempotency-policy"]),
        })
        self.assertEqual(result["status"], "selected")
        self.assertEqual(result["unknowns"], ["unknown:idempotency-policy"])
        self.assertEqual(result["blockers"], [])

    def test_knowledge_work_projects_multi_level_discovery_and_expression_needs(self):
        value = assessment()
        value["knowledgeWorkContext"] = {
            "disposition": "required",
            "decisionRefs": ["decision:explain-architecture"],
            "competencyQuestionRefs": ["question:why-agent-expression-is-lossy"],
            "queryClasses": ["causal", "global", "synthesis"],
            "abstractionLevelRefs": ["abstraction:mechanism", "abstraction:system"],
            "discoveryPasses": ["direct_identifier", "relational", "hierarchical"],
            "queryRevisionRef": "policy:revise-on-coverage-gap",
            "coverageLedgerRef": "ledger:knowledge-coverage",
            "evidenceModalityRefs": ["evidence:source", "evidence:rendered-report"],
            "expressionRequirements": {
                "consumerRefs": ["consumer:architecture-reviewer"],
                "semanticUnitRefs": ["claim:expression-gap"],
                "representationRoles": [
                    "structured_contract",
                    "narrative_explanation",
                    "interactive_explanation",
                ],
                "mediaTypes": ["application/json", "text/markdown", "text/html"],
                "explanationCriteria": [
                    "evidence_or_reasons",
                    "audience_meaning",
                    "knowledge_limits",
                    "contrastive_context",
                ],
                "structureProfileRefs": ["profile:semantic-html-report/v1"],
                "contextSynthesisRefs": ["context:task-domain-and-neighboring-knowledge"],
                "lossPolicy": "no_silent_loss",
                "provenanceRequired": True,
            },
            "domainProjectionRefs": [
                "domain:information-retrieval",
                "domain:explainable-ai",
            ],
            "materialContributionRefs": ["contribution:bounded-architecture-change"],
        }
        value["criterionAssessments"].extend(
            {
                "criterionId": criterion_id,
                "applicationStage": stage,
                "anchor": "supported",
                "evidenceRefs": ["evidence:knowledge-work-context"],
                "unknowns": [],
            }
            for criterion_id, stage in sorted(MODULE.KNOWLEDGE_CRITERION_STAGE.items())
        )
        result = MODULE.resolve({
            "requestRevision": "request-1",
            "selectedMode": "loop",
            "targetScope": "effective_primary",
            "assessment": value,
        })
        self.assertEqual(result["status"], "selected")
        self.assertEqual(result["rubricAssessmentSummary"]["criterionCount"], 10)
        self.assertEqual(len(result["knowledgeWorkContext"]["domainProjectionRefs"]), 2)
        self.assertEqual(len(result["knowledgeWorkContext"]["materialContributionRefs"]), 1)
        self.assertEqual(
            result["knowledgeWorkContext"]["expressionRequirements"][
                "structureProfileRefs"
            ],
            ["profile:semantic-html-report/v1"],
        )
        self.assertEqual(
            result["knowledgeWorkContext"]["expressionRequirements"][
                "contextSynthesisRefs"
            ],
            ["context:task-domain-and-neighboring-knowledge"],
        )

        del value["knowledgeWorkContext"]["expressionRequirements"][
            "structureProfileRefs"
        ]
        missing_profile = MODULE.resolve({
            "requestRevision": "request-1",
            "selectedMode": "loop",
            "targetScope": "effective_primary",
            "assessment": value,
        })
        self.assertEqual(missing_profile["status"], "hold")
        self.assertIn("html_structure_profile_missing", missing_profile["blockers"])

        value["knowledgeWorkContext"]["expressionRequirements"][
            "structureProfileRefs"
        ] = ["profile:semantic-html-report/v1"]
        del value["knowledgeWorkContext"]["expressionRequirements"][
            "contextSynthesisRefs"
        ]
        missing_context = MODULE.resolve({
            "requestRevision": "request-1",
            "selectedMode": "loop",
            "targetScope": "effective_primary",
            "assessment": value,
        })
        self.assertEqual(missing_context["status"], "hold")
        self.assertIn("html_context_synthesis_missing", missing_context["blockers"])

    def test_knowledge_work_rejects_lexical_only_discovery(self):
        value = assessment()
        value["knowledgeWorkContext"] = {
            "disposition": "required",
            "decisionRefs": ["decision:answer"],
            "competencyQuestionRefs": ["question:scope"],
            "queryClasses": ["exploratory"],
            "abstractionLevelRefs": ["abstraction:system"],
            "discoveryPasses": ["lexical"],
            "queryRevisionRef": "policy:revise",
            "coverageLedgerRef": "ledger:coverage",
            "evidenceModalityRefs": ["evidence:source"],
            "expressionRequirements": {
                "consumerRefs": ["consumer:reader"],
                "semanticUnitRefs": ["claim:answer"],
                "representationRoles": ["narrative_explanation"],
                "mediaTypes": ["text/markdown"],
                "explanationCriteria": ["knowledge_limits"],
                "lossPolicy": "no_silent_loss",
                "provenanceRequired": True,
            },
            "domainProjectionRefs": ["domain:subject"],
            "materialContributionRefs": ["contribution:answer"],
        }
        value["criterionAssessments"].extend(
            {
                "criterionId": criterion_id,
                "applicationStage": stage,
                "anchor": "supported",
                "evidenceRefs": ["evidence:declared-context"],
                "unknowns": [],
            }
            for criterion_id, stage in sorted(MODULE.KNOWLEDGE_CRITERION_STAGE.items())
        )
        result = MODULE.resolve({
            "requestRevision": "request-1",
            "selectedMode": "loop",
            "targetScope": "effective_primary",
            "assessment": value,
        })
        self.assertEqual(result["status"], "hold")
        self.assertIn("knowledge_discovery_too_narrow", result["blockers"])

    def test_qualifying_domain_conflict_is_preserved_without_global_hold(self):
        value = assessment(conflicts=["domain.business_outcome_and_invariants"])
        index = next(
            i
            for i, item in enumerate(value["criterionAssessments"])
            if item["criterionId"] == "domain.business_outcome_and_invariants"
        )
        value["criterionAssessments"][index] = {
            **value["criterionAssessments"][index],
            "anchor": "conflicting",
            "evidenceRefs": [],
            "unknowns": ["domain-invariant-value"],
        }
        result = MODULE.resolve({
            "requestRevision": "request-1",
            "selectedMode": "loop",
            "targetScope": "effective_primary",
            "assessment": value,
        })
        self.assertEqual(result["status"], "selected")
        self.assertEqual(
            result["conflicts"], ["domain.business_outcome_and_invariants"]
        )
        self.assertEqual(result["blockers"], [])

    def test_assessor_marks_material_unknown_as_require_context(self):
        result = MODULE.resolve({
            "requestRevision": "request-1",
            "selectedMode": "loop",
            "targetScope": "effective_primary",
            "assessment": assessment(
                status="require_context",
                unknowns=["unknown:decision-owner"],
            ),
        })
        self.assertEqual(result["status"], "hold")
        self.assertIn("rubric_assessment_requires_context", result["blockers"])

    def test_mandatory_criterion_failure_holds_even_when_scalar_fields_exist(self):
        value = assessment()
        index = next(
            i
            for i, item in enumerate(value["criterionAssessments"])
            if item["criterionId"] == "domain.purpose_and_boundary"
        )
        value["criterionAssessments"][index] = {
            **value["criterionAssessments"][index],
            "anchor": "fails_mandatory",
            "evidenceRefs": [],
            "unknowns": ["purpose-boundary-unresolved"],
        }
        result = MODULE.resolve({
            "requestRevision": "request-1",
            "selectedMode": "loop",
            "targetScope": "effective_primary",
            "assessment": value,
        })
        self.assertEqual(result["status"], "hold")
        self.assertEqual(result["rubricAssessmentSummary"]["status"], "hold")
        self.assertIn("mandatory_rubric_criterion_unresolved", result["blockers"])

    def test_input_is_not_mutated(self):
        value = {
            "requestRevision": "request-1",
            "selectedMode": "loop",
            "targetScope": "effective_primary",
            "assessment": assessment(),
        }
        before = copy.deepcopy(value)
        MODULE.resolve(value)
        self.assertEqual(value, before)

    def test_route_scope_mismatch_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "route scope"):
            MODULE.resolve({
                "requestRevision": "request-1",
                "selectedMode": "single_task",
                "targetScope": "effective_primary",
                "assessment": assessment(),
            })


if __name__ == "__main__":
    unittest.main()
