#!/usr/bin/env python3
"""Regenerate the report-only examples with exact repository and catalog digests."""

from __future__ import annotations

import importlib.util
import json
from pathlib import Path
from typing import Any


PACKAGE = Path(__file__).resolve().parents[1]
REPO_ROOT = PACKAGE.parents[4]
EXAMPLES = PACKAGE / "examples"
CATALOG_PATH = PACKAGE / "vocabularies/component-interoperability-rubric-policy.json"
CHECKER_PATH = PACKAGE / "scripts/check_component_interoperability_rubric.py"
ARCHITECTURE_REF = "artifacts/loop-architecture/spec/workflow-loop-agent-responsibility-governance.md"


def load_checker():
    spec = importlib.util.spec_from_file_location("component_interoperability_checker", CHECKER_PATH)
    if spec is None or spec.loader is None:
        raise RuntimeError("unable to load checker")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


CHECKER = load_checker()


def evidence_result(
    criterion_id: str,
    kind: str,
    anchor: str,
    evidence_ref: str,
    limitation_ref: str,
) -> dict[str, Any]:
    return {
        "criterionId": criterion_id,
        "kind": kind,
        "anchor": anchor,
        "evidenceRefs": [evidence_ref] if anchor in CHECKER.FAVORABLE else [],
        "limitations": [] if anchor in CHECKER.FAVORABLE else [limitation_ref],
    }


def exact_result(criterion_id: str, state: str, edge_id: str) -> dict[str, Any]:
    return {
        "criterionId": criterion_id,
        "state": state,
        "evidenceRefs": [f"evidence:{edge_id}:{criterion_id}"] if state == "pass" else [],
        "limitations": [] if state == "pass" else [f"limitation:{edge_id}:{criterion_id}"],
    }


def semantic_result(criterion_id: str, anchor: str, edge_id: str) -> dict[str, Any]:
    return {
        "criterionId": criterion_id,
        "anchor": anchor,
        "evidenceRefs": [f"evidence:{edge_id}:{criterion_id}"] if anchor in CHECKER.FAVORABLE else [],
        "limitations": [] if anchor in CHECKER.FAVORABLE else [f"limitation:{edge_id}:{criterion_id}"],
    }


def build_assessment(catalog: dict[str, Any]) -> dict[str, Any]:
    component_specs = [
        (
            "component:workflow-governance", "component:workflow/v1",
            "artifacts/loop-architecture/spec/workflow-loop-agent-responsibility-governance.md",
            {},
        ),
        (
            "component:loop-governance", "component:loop/v1",
            "artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/artifact-recursive-improvement-governance.md",
            {
                "component.loop.checkpoint_recovery": "partially_supported",
                "component.loop.convergence_settlement": "unavailable",
            },
        ),
        (
            "component:agent-profile-governance", "component:agent-profile/v1",
            "artifacts/loop-architecture/spec/workflow-loop-agent-responsibility-governance.md",
            {"component.agent_profile.portability_validation": "partially_supported"},
        ),
        (
            "component:agent-architecture-governance", "component:agent-architecture/v1",
            "artifacts/agent-loop/meta/agent-coordination-policy/distributed-collaboration/contract.md",
            {
                "component.agent_architecture.correlation_dissent": "partially_supported",
                "component.agent_architecture.owner_recovery_settlement": "unavailable",
            },
        ),
        (
            "component:skill-contract", "component:skill/v1",
            "artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/skill/skill-extraction/SKILL.md",
            {"component.skill.portability_repeatability": "partially_supported"},
        ),
        (
            "component:hook-contract", "component:hook/v1",
            "artifacts/gates/hooks/README.md",
            {
                "component.hook.receipt_idempotency": "partially_supported",
                "component.hook.timeout_failure": "partially_supported",
            },
        ),
        (
            "component:memory-operation", "component:memory-operation/v1",
            "artifacts/agent-loop/execution-preparation/working-memory/loop.yaml",
            {
                "component.memory_operation.correction_expiry": "partially_supported",
                "component.memory_operation.publication_settlement": "partially_supported",
            },
        ),
        (
            "component:dynamic-blueprint", "component:dynamic-blueprint/v1",
            "artifacts/agent-loop/spec/dynamic-loop-composition/contract.md",
            {
                "component.dynamic_blueprint.finite_nonpromotion": "partially_supported",
                "component.dynamic_blueprint.expiry_fallback": "partially_supported",
            },
        ),
        (
            "component:prompt-engineering-contract", "component:prompt-contract/v1",
            "artifacts/agent-loop/execution-preparation/prompt-assistance/README.md",
            {
                "component.prompt_contract.context_tool_output": "partially_supported",
                "component.prompt_contract.evaluation_stop": "partially_supported",
            },
        ),
        (
            "component:knowledge-reference", "component:knowledge-reference/v1",
            "artifacts/agent-loop/assessment/engineering-evaluation/component-interoperability/research-evidence.md",
            {},
        ),
        (
            "component:context-projection", "component:context-projection/v1",
            "artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context/contract.md",
            {
                "component.context_projection.freshness_conflict": "partially_supported",
                "component.context_projection.disclosure_budget": "unavailable",
            },
        ),
        (
            "component:tool-adapter", "component:tool-adapter/v1",
            "artifacts/agent-loop/work/workflow-pattern-execution/pattern-kernel-compatibility/policy/delivery-adapters.json",
            {
                "component.tool_adapter.idempotency_retry": "partially_supported",
                "component.tool_adapter.receipt_readback": "unavailable",
            },
        ),
        (
            "component:contract-checker", "component:contract-checker/v1",
            "artifacts/agent-loop/assessment/engineering-evaluation/component-interoperability/scripts/check_component_interoperability_rubric.py",
            {},
        ),
        (
            "component:rubric-definition", "component:rubric-definition/v1",
            "artifacts/agent-loop/assessment/engineering-evaluation/rubric-operation/engineering-rubric-operation-governance.md",
            {
                "component.rubric_definition.anchor_evidence": "partially_supported",
                "component.rubric_definition.lifecycle_limitations": "partially_supported",
            },
        ),
        (
            "component:rubric-profile", "component:rubric-profile/v1",
            "artifacts/agent-loop/assessment/engineering-evaluation/component-interoperability/vocabularies/component-interoperability-rubric-policy.json",
            {
                "component.rubric_profile.consumer_scope": "partially_supported",
                "component.rubric_profile.invalidation_migration": "unavailable",
            },
        ),
    ]
    profiles = {item["profileId"]: item for item in catalog["componentProfiles"]}
    components = []
    for component_id, profile_id, component_ref, overrides in component_specs:
        profile = profiles[profile_id]
        criteria = []
        for criterion in profile["criteria"]:
            anchor = overrides.get(criterion["id"], "supported")
            criteria.append(
                evidence_result(
                    criterion["id"], criterion["kind"], anchor,
                    f"evidence:{component_id}:{criterion['id']}",
                    f"limitation:{component_id}:{criterion['id']}",
                )
            )
        disposition = CHECKER.derive_component_disposition(
            profile, {item["criterionId"]: item for item in criteria}
        )
        components.append(
            {
                "componentId": component_id,
                "componentClass": profile["componentClass"],
                "componentRef": component_ref,
                "profileId": profile_id,
                "criterionResults": criteria,
                "disposition": disposition,
            }
        )

    relation_specs = [
        (
            "edge:workflow-loop", "component:workflow-governance", "component:loop-governance",
            "relation:workflow-produces-loop/v1", {"handoff_ack_identity": "unavailable"},
            {"failure_state_preserved": "partially_supported"},
        ),
        (
            "edge:agent-prompt", "component:agent-profile-governance", "component:prompt-engineering-contract",
            "relation:agent-profile-materializes-prompt/v1", {},
            {"stop_and_evidence_preserved": "partially_supported"},
        ),
        (
            "edge:architecture-agent-profile", "component:agent-architecture-governance", "component:agent-profile-governance",
            "relation:agent-architecture-coordinates-profile/v1", {"role_cardinality_budget": "unavailable"},
            {"owner_failure_recovery_preserved": "partially_supported"},
        ),
        (
            "edge:skill-tool", "component:skill-contract", "component:tool-adapter",
            "relation:prompt-invokes-tool/v1", {"effect_target_precheck": "unavailable"},
            {"tool_use_supports_objective": "partially_supported"},
        ),
        (
            "edge:hook-loop", "component:hook-contract", "component:loop-governance",
            "relation:hook-triggers-loop/v1", {"receipt_idempotency": "unavailable"},
            {"failure_does_not_imply_acceptance": "partially_supported"},
        ),
        (
            "edge:memory-context", "component:memory-operation", "component:context-projection",
            "relation:memory-supplies-context/v1", {"expiry_correction_state": "unavailable"},
            {"memory_relevance_supported": "partially_supported"},
        ),
        (
            "edge:dynamic-blueprint-loop", "component:dynamic-blueprint", "component:loop-governance",
            "relation:dynamic-blueprint-materializes-loop/v1", {"finite_lifecycle_budget": "unavailable"},
            {"expiry_fallback_preserves_authority": "partially_supported"},
        ),
        (
            "edge:knowledge-context", "component:knowledge-reference", "component:context-projection",
            "relation:knowledge-projects-context/v1", {},
            {"conflict_and_limitation_preserved": "partially_supported"},
        ),
        (
            "edge:context-prompt", "component:context-projection", "component:prompt-engineering-contract",
            "relation:context-supplies-prompt/v1", {"context_budget": "unavailable"},
            {"required_context_coverage": "partially_supported"},
        ),
        (
            "edge:prompt-tool", "component:prompt-engineering-contract", "component:tool-adapter",
            "relation:prompt-invokes-tool/v1", {"effect_target_precheck": "unavailable"},
            {"uncertain_effect_routes_to_stop": "partially_supported"},
        ),
        (
            "edge:checker-workflow", "component:contract-checker", "component:workflow-governance",
            "relation:checker-validates-component/v1", {}, {},
        ),
        (
            "edge:profile-definition", "component:rubric-profile", "component:rubric-definition",
            "relation:rubric-profile-specializes-definition/v1", {},
            {"consumer_context_is_explicit": "partially_supported"},
        ),
        (
            "edge:rubric-workflow", "component:rubric-definition", "component:workflow-governance",
            "relation:rubric-assesses-component/v1", {},
            {"responsibility_fit": "partially_supported"},
        ),
    ]
    relation_profiles = {item["profileId"]: item for item in catalog["relationProfiles"]}
    relations = []
    for edge_id, producer, consumer, profile_id, exact_overrides, semantic_overrides in relation_specs:
        profile = relation_profiles[profile_id]
        exact = [
            exact_result(criterion, exact_overrides.get(criterion, "pass"), edge_id)
            for criterion in profile["exactInvariants"]
        ]
        semantic = [
            semantic_result(criterion, semantic_overrides.get(criterion, "supported"), edge_id)
            for criterion in profile["semanticCriteria"]
        ]
        disposition = CHECKER.derive_relation_disposition(
            {item["criterionId"]: item for item in exact},
            {item["criterionId"]: item for item in semantic},
        )
        relations.append(
            {
                "edgeId": edge_id,
                "producerComponentId": producer,
                "consumerComponentId": consumer,
                "relationType": profile["relationType"],
                "profileId": profile_id,
                "exactInvariantResults": exact,
                "semanticCriterionResults": semantic,
                "scenarioRefs": [f"scenario:{edge_id}:{name}" for name in profile["scenarioClasses"]],
                "disposition": disposition,
            }
        )

    perspective_refs = {
        "responsibility": (
            [
                "component:workflow-governance",
                "component:loop-governance",
                "component:agent-profile-governance",
                "component:agent-architecture-governance",
                "component:skill-contract",
                "component:hook-contract",
                "component:memory-operation",
                "component:dynamic-blueprint",
            ],
            [
                "edge:workflow-loop",
                "edge:agent-prompt",
                "edge:architecture-agent-profile",
                "edge:skill-tool",
                "edge:hook-loop",
                "edge:memory-context",
                "edge:dynamic-blueprint-loop",
            ],
        ),
        "structural": (
            ["component:workflow-governance", "component:contract-checker"],
            ["edge:checker-workflow"],
        ),
        "semantic": (
            ["component:knowledge-reference", "component:context-projection", "component:rubric-definition"],
            ["edge:knowledge-context", "edge:profile-definition", "edge:rubric-workflow"],
        ),
        "behavioral": (
            ["component:loop-governance", "component:tool-adapter", "component:hook-contract", "component:skill-contract"],
            ["edge:workflow-loop", "edge:prompt-tool", "edge:hook-loop", "edge:skill-tool"],
        ),
        "authority_effect": (
            [
                "component:agent-profile-governance",
                "component:agent-architecture-governance",
                "component:prompt-engineering-contract",
                "component:tool-adapter",
                "component:dynamic-blueprint",
            ],
            [
                "edge:agent-prompt",
                "edge:architecture-agent-profile",
                "edge:prompt-tool",
                "edge:dynamic-blueprint-loop",
            ],
        ),
        "lifecycle_recovery": (
            [
                "component:loop-governance",
                "component:tool-adapter",
                "component:rubric-profile",
                "component:memory-operation",
                "component:dynamic-blueprint",
            ],
            [
                "edge:workflow-loop",
                "edge:prompt-tool",
                "edge:profile-definition",
                "edge:memory-context",
                "edge:dynamic-blueprint-loop",
            ],
        ),
        "observability_provenance": (
            [
                "component:knowledge-reference",
                "component:context-projection",
                "component:tool-adapter",
                "component:memory-operation",
            ],
            ["edge:knowledge-context", "edge:prompt-tool", "edge:memory-context"],
        ),
        "operational": (
            [
                "component:context-projection",
                "component:tool-adapter",
                "component:agent-architecture-governance",
                "component:skill-contract",
            ],
            [
                "edge:context-prompt",
                "edge:prompt-tool",
                "edge:architecture-agent-profile",
                "edge:skill-tool",
            ],
        ),
        "evolution": (
            [
                "component:rubric-definition",
                "component:rubric-profile",
                "component:contract-checker",
                "component:dynamic-blueprint",
            ],
            ["edge:profile-definition", "edge:rubric-workflow", "edge:dynamic-blueprint-loop"],
        ),
    }
    component_states = {item["componentId"]: item["disposition"] for item in components}
    edge_states = {item["edgeId"]: item["disposition"] for item in relations}
    perspectives = []
    for perspective in catalog["perspectives"]:
        component_ids, edge_ids = perspective_refs[perspective["id"]]
        status = CHECKER.derive_perspective_status(
            [component_states[item] for item in component_ids],
            [edge_states[item] for item in edge_ids],
        )
        perspectives.append(
            {
                "perspectiveId": perspective["id"],
                "status": status,
                "componentIds": component_ids,
                "edgeIds": edge_ids,
                "evidenceRefs": [f"evidence:perspective:{perspective['id']}"] if status == "supported" else [],
                "limitations": [] if status == "supported" else [f"limitation:perspective:{perspective['id']}:runtime-or-outcome-evidence"],
            }
        )

    record = {
        "kind": "component-interoperability-assessment/v1",
        "schemaVersion": 1,
        "assessmentId": "assessment:loop-architecture:component-interoperability:2026-08-24",
        "revision": "report-only-foundation-v1",
        "status": "report_only",
        "authorityEffect": "none",
        "subject": {
            "architectureRef": ARCHITECTURE_REF,
            "architectureRevision": "working-tree-observation-2026-08-24",
            "architectureDigest": CHECKER.digest_file(REPO_ROOT / ARCHITECTURE_REF),
            "objectiveRef": "objective:component-responsibility-interoperability-and-rubric-rsi",
            "executionMode": "loop",
        },
        "catalogBinding": {"ref": CHECKER.CATALOG_REF, "digest": CHECKER.digest_file(CATALOG_PATH)},
        "componentAssessments": components,
        "relationAssessments": relations,
        "perspectiveAssessments": perspectives,
        "composition": {
            "requiredComponentIds": [item["componentId"] for item in components],
            "requiredEdgeIds": [item["edgeId"] for item in relations],
            "allMandatoryComponentsEligible": all(item["disposition"] == "eligible_report_only" for item in components),
            "allMandatoryEdgesEligible": all(item["disposition"] == "eligible_report_only" for item in relations),
            "requiredScenariosCovered": True,
            "acceptedOutcomeJoin": "unavailable",
            "disposition": "require_context",
        },
        "limitations": [
            "limitation:static-repository-evidence-does-not-prove-runtime-interoperability",
            "limitation:accepted-outcome-and-independent-consumer-labels-unavailable",
        ],
        "nextActions": [
            "action:collect-runtime-edge-and-scenario-receipts",
            "action:join-independent-consumer-outcomes-before-enforcement",
        ],
        "integrity": {"algorithm": "sha256", "digest": ""},
    }
    record["integrity"]["digest"] = CHECKER.digest_value(record)
    return record


def build_rsi_review(catalog: dict[str, Any]) -> dict[str, Any]:
    favorable = {
        "purpose_fit", "responsibility_boundary", "construct_coverage",
        "interoperability_coverage", "noncompensatory_integrity",
        "evidence_traceability", "anchor_clarity",
    }
    meta = []
    for criterion_id in catalog["metaCriteria"]:
        anchor = "supported" if criterion_id in favorable else "partially_supported"
        meta.append(
            {
                "criterionId": criterion_id,
                "anchor": anchor,
                "evidenceRefs": [f"evidence:rubric-meta:{criterion_id}"] if anchor in CHECKER.FAVORABLE else [],
                "limitations": [] if anchor in CHECKER.FAVORABLE else [f"limitation:rubric-meta:{criterion_id}:holdout-or-outcome-unavailable"],
            }
        )
    binding = {"ref": CHECKER.CATALOG_REF, "digest": CHECKER.digest_file(CATALOG_PATH)}
    record = {
        "kind": "rubric-rsi-review/v1",
        "schemaVersion": 1,
        "reviewId": "review:component-interoperability-rubric-rsi:2026-08-24",
        "revision": "report-only-foundation-v1",
        "status": "report_only",
        "authorityEffect": "none",
        "subject": {
            "rubricDefinition": binding,
            "rubricProfiles": [binding],
            "consumerPopulationRef": "population:component-interoperability:current-static-contracts",
        },
        "catalogBinding": binding,
        "baseline": {
            "populationRef": "population:component-interoperability:current-static-contracts",
            "windowRef": "window:pre-runtime-pilot:2026-08-24",
            "acceptedOutcomeJoin": "unavailable",
            "independentlyLabeled": False,
            "metrics": [
                {
                    "metricId": metric,
                    "status": "unavailable",
                    "value": None,
                    "unit": unit,
                    "evidenceRefs": [],
                }
                for metric, unit in (
                    ("false_allow_rate", "ratio"),
                    ("false_block_rate", "ratio"),
                    ("abstention_rate", "ratio"),
                    ("assessor_disagreement_rate", "ratio"),
                    ("accepted_outcome_join_rate", "ratio"),
                    ("drift_detection_delay", "duration_ms"),
                    ("assessment_latency", "duration_ms"),
                    ("assessment_cost", "currency_or_compute_unit"),
                )
            ],
        },
        "metaAssessment": meta,
        "candidate": {
            "operation": "improve",
            "targetRefs": [CHECKER.CATALOG_REF],
            "proposedRefs": ["candidate:component-interoperability-rubric-runtime-calibration"],
            "evidenceRefs": [
                "evidence:static-contract-coverage",
                "evidence:missing-runtime-outcome-baseline",
            ],
            "migrationRef": "plan:rubric-rsi-runtime-calibration:migration",
            "rollbackRef": "plan:rubric-rsi-runtime-calibration:rollback",
            "candidateAuthorRef": "role:rubric-candidate-author",
            "independentValidatorRef": "role:independent-rubric-validator",
            "decisionOwnerRef": "role:rubric-decision-owner",
            "effectOwnerRef": "role:rubric-effect-owner",
        },
        "replay": {
            "historicalLabelCorpus": "partial",
            "temporalHoldout": "unavailable",
            "componentFamilyHoldout": "partial",
            "relationFailureHoldout": "partial",
            "status": "partial",
        },
        "disposition": {
            "decision": "require_context",
            "reasonCodes": [
                "reason:accepted-outcome-join-unavailable",
                "reason:independent-labels-unavailable",
                "reason:temporal-and-relation-holdout-incomplete",
            ],
        },
        "limitations": [
            "limitation:static-design-review-cannot-estimate-false-allow-or-false-block",
            "limitation:proposed-migration-and-rollback-refs-are-plans-not-settled-evidence",
        ],
        "nextActions": [
            "action:build-independent-historical-label-corpus",
            "action:shadow-replay-component-family-and-relation-failure-holdouts",
            "action:join-rubric-decisions-to-accepted-outcomes-and-corrections",
        ],
        "integrity": {"algorithm": "sha256", "digest": ""},
    }
    record["integrity"]["digest"] = CHECKER.digest_value(record)
    return record


def write_json(path: Path, value: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main() -> int:
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    assessment = build_assessment(catalog)
    review = build_rsi_review(catalog)
    write_json(EXAMPLES / "current-loop-architecture-assessment.example.json", assessment)
    write_json(EXAMPLES / "current-rubric-rsi-review.example.json", review)
    for value in (assessment, review):
        report = CHECKER.validate(value, catalog)
        if not report["valid"]:
            raise RuntimeError(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
