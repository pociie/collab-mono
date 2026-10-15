"""Project a rubric assessment without inventing domain or pattern meaning."""

import hashlib
import json


MODES = {
    "communication",
    "investigation",
    "single_task",
    "loop",
    "orchestration",
    "session_control",
}
STATUSES = {"assessed", "not_applicable", "require_context"}
COVERAGE = {
    "not_applicable",
    "candidate_evaluation_required",
    "existing_structure",
    "dynamic_composition",
    "task_local_hypothesis",
    "reusable_pattern_candidate",
    "require_context",
}
ANCHORS = {
    "not_applicable",
    "unavailable",
    "conflicting",
    "fails_mandatory",
    "partially_supported",
    "supported",
    "independently_verified",
}
CORE_CRITERION_STAGE = {
    "domain.purpose_and_boundary": "semantic_facts",
    "domain.business_outcome_and_invariants": "semantic_facts",
    "domain.collaborators_language_and_evidence": "semantic_facts",
    "work.contribution_dependency_and_ownership": "pre_topology_requirement",
    "work.validation_agreement_and_recovery": "pre_topology_requirement",
    "reuse.existing_structure_coverage": "pre_topology_requirement",
}
KNOWLEDGE_CRITERION_STAGE = {
    "knowledge.question_and_abstraction_coverage": "semantic_facts",
    "knowledge.discovery_path_and_query_revision": "pre_topology_requirement",
    "expression.consumer_fidelity_and_format_roles": "pre_subject_binding",
    "projection.domain_concern_and_contribution_separation": "pre_topology_requirement",
}
CRITERION_STAGE = {**CORE_CRITERION_STAGE, **KNOWLEDGE_CRITERION_STAGE}
MANDATORY_CRITERIA = {
    "domain.purpose_and_boundary",
    "work.contribution_dependency_and_ownership",
    "work.validation_agreement_and_recovery",
    "reuse.existing_structure_coverage",
    "knowledge.question_and_abstraction_coverage",
    "knowledge.discovery_path_and_query_revision",
    "projection.domain_concern_and_contribution_separation",
}
QUERY_CLASSES = {
    "lookup", "relationship", "comparison", "causal", "diagnostic", "exploratory",
    "synthesis", "global",
}
DISCOVERY_PASSES = {
    "direct_identifier", "lexical", "semantic", "relational", "hierarchical",
    "contrastive", "multimodal",
}
REPRESENTATION_ROLES = {
    "structured_contract", "narrative_explanation", "interactive_explanation",
    "visual_explanation",
}
MEDIA_TYPES = {"application/json", "text/markdown", "text/html"}
EXPLANATION_CRITERIA = {
    "evidence_or_reasons", "audience_meaning", "observable_process_fidelity",
    "knowledge_limits", "contrastive_context",
}
SEMANTIC_HTML_PROFILE = "profile:semantic-html-report/v1"


def _digest(value):
    canonical = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return "sha256:" + hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def _strings(value, name, *, non_empty=False):
    if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
        raise ValueError(f"{name} must be an array of non-empty strings")
    if non_empty and not value:
        raise ValueError(f"{name} must not be empty")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must not contain duplicates")
    return sorted(value)


def _exact_object(value, name, required, optional=()):
    if not isinstance(value, dict):
        raise ValueError(f"{name} must be an object")
    missing = sorted(set(required) - set(value))
    extra = sorted(set(value) - set(required) - set(optional))
    if missing:
        raise ValueError(f"{name} missing required keys: {','.join(missing)}")
    if extra:
        raise ValueError(f"{name} has unknown keys: {','.join(extra)}")
    return value


def _optional_ref(value, name):
    if value is not None and (not isinstance(value, str) or not value):
        raise ValueError(f"{name} must be null or a non-empty string")
    return value


def _normalize_knowledge_context(value):
    if value is None:
        return None
    value = _exact_object(
        value,
        "assessment.knowledgeWorkContext",
        {
            "disposition", "decisionRefs", "competencyQuestionRefs", "queryClasses",
            "abstractionLevelRefs", "discoveryPasses", "queryRevisionRef",
            "coverageLedgerRef", "evidenceModalityRefs", "expressionRequirements",
            "domainProjectionRefs", "materialContributionRefs",
        },
    )
    if value["disposition"] not in {"not_applicable", "required", "require_context"}:
        raise ValueError("knowledgeWorkContext disposition is unsupported")
    query_classes = _strings(value["queryClasses"], "knowledgeWorkContext.queryClasses")
    if not set(query_classes).issubset(QUERY_CLASSES):
        raise ValueError("knowledgeWorkContext queryClasses is unsupported")
    discovery_passes = _strings(
        value["discoveryPasses"], "knowledgeWorkContext.discoveryPasses"
    )
    if not set(discovery_passes).issubset(DISCOVERY_PASSES):
        raise ValueError("knowledgeWorkContext discoveryPasses is unsupported")
    expression = _exact_object(
        value["expressionRequirements"],
        "assessment.knowledgeWorkContext.expressionRequirements",
        {
            "consumerRefs", "semanticUnitRefs", "representationRoles", "mediaTypes",
            "explanationCriteria", "lossPolicy", "provenanceRequired",
        },
        {"structureProfileRefs", "contextSynthesisRefs"},
    )
    representation_roles = _strings(
        expression["representationRoles"], "expressionRequirements.representationRoles"
    )
    if not set(representation_roles).issubset(REPRESENTATION_ROLES):
        raise ValueError("expressionRequirements representationRoles is unsupported")
    media_types = _strings(expression["mediaTypes"], "expressionRequirements.mediaTypes")
    if not set(media_types).issubset(MEDIA_TYPES):
        raise ValueError("expressionRequirements mediaTypes is unsupported")
    explanation_criteria = _strings(
        expression["explanationCriteria"], "expressionRequirements.explanationCriteria"
    )
    if not set(explanation_criteria).issubset(EXPLANATION_CRITERIA):
        raise ValueError("expressionRequirements explanationCriteria is unsupported")
    if expression["lossPolicy"] not in {"no_silent_loss", "lossy_with_explicit_omissions"}:
        raise ValueError("expressionRequirements lossPolicy is unsupported")
    if not isinstance(expression["provenanceRequired"], bool):
        raise ValueError("expressionRequirements provenanceRequired must be boolean")
    normalized_expression = {
        "consumerRefs": _strings(
            expression["consumerRefs"], "expressionRequirements.consumerRefs"
        ),
        "semanticUnitRefs": _strings(
            expression["semanticUnitRefs"], "expressionRequirements.semanticUnitRefs"
        ),
        "representationRoles": representation_roles,
        "mediaTypes": media_types,
        "explanationCriteria": explanation_criteria,
        "lossPolicy": expression["lossPolicy"],
        "provenanceRequired": expression["provenanceRequired"],
    }
    if "structureProfileRefs" in expression:
        normalized_expression["structureProfileRefs"] = _strings(
            expression["structureProfileRefs"],
            "expressionRequirements.structureProfileRefs",
        )
    if "contextSynthesisRefs" in expression:
        normalized_expression["contextSynthesisRefs"] = _strings(
            expression["contextSynthesisRefs"],
            "expressionRequirements.contextSynthesisRefs",
        )
    return {
        "disposition": value["disposition"],
        "decisionRefs": _strings(value["decisionRefs"], "knowledgeWorkContext.decisionRefs"),
        "competencyQuestionRefs": _strings(
            value["competencyQuestionRefs"], "knowledgeWorkContext.competencyQuestionRefs"
        ),
        "queryClasses": query_classes,
        "abstractionLevelRefs": _strings(
            value["abstractionLevelRefs"], "knowledgeWorkContext.abstractionLevelRefs"
        ),
        "discoveryPasses": discovery_passes,
        "queryRevisionRef": _optional_ref(
            value["queryRevisionRef"], "knowledgeWorkContext.queryRevisionRef"
        ),
        "coverageLedgerRef": _optional_ref(
            value["coverageLedgerRef"], "knowledgeWorkContext.coverageLedgerRef"
        ),
        "evidenceModalityRefs": _strings(
            value["evidenceModalityRefs"], "knowledgeWorkContext.evidenceModalityRefs"
        ),
        "expressionRequirements": normalized_expression,
        "domainProjectionRefs": _strings(
            value["domainProjectionRefs"], "knowledgeWorkContext.domainProjectionRefs"
        ),
        "materialContributionRefs": _strings(
            value["materialContributionRefs"], "knowledgeWorkContext.materialContributionRefs"
        ),
    }


def resolve(payload):
    payload = _exact_object(
        payload,
        "payload",
        {"requestRevision", "selectedMode", "targetScope", "assessment"},
    )
    revision = payload["requestRevision"]
    mode = payload["selectedMode"]
    target_scope = payload["targetScope"]
    if not isinstance(revision, str) or not revision:
        raise ValueError("requestRevision must be a non-empty string")
    if mode not in MODES:
        raise ValueError("selectedMode must be a six-mode id")
    if target_scope not in {"effective_primary", "segment"}:
        raise ValueError("targetScope must be effective_primary or segment")

    assessment = _exact_object(
        payload["assessment"],
        "assessment",
        {
            "kind",
            "requestRevision",
            "selectedMode",
            "targetScope",
            "status",
            "rubricRef",
            "rubricSha256",
            "applicationStage",
            "criterionAssessments",
            "domainContext",
            "workRequirements",
            "patternCoverage",
            "evidenceRefs",
            "unknowns",
            "conflicts",
            "authorityEffect",
        },
        {"knowledgeWorkContext"},
    )
    if assessment["kind"] != "workset-domain-work-pattern-assessment/v1":
        raise ValueError("assessment kind is unsupported")
    if assessment["requestRevision"] != revision:
        raise ValueError("assessment requestRevision must match")
    if assessment["selectedMode"] != mode or assessment["targetScope"] != target_scope:
        raise ValueError("assessment route scope must match")
    if assessment["status"] not in STATUSES:
        raise ValueError("assessment status is unsupported")
    if assessment["authorityEffect"] != "none":
        raise ValueError("assessment must be authority-neutral")
    if not isinstance(assessment["rubricRef"], str) or not assessment["rubricRef"]:
        raise ValueError("assessment rubricRef must be a non-empty string")
    rubric_digest = assessment["rubricSha256"]
    if (
        not isinstance(rubric_digest, str)
        or len(rubric_digest) != 71
        or not rubric_digest.startswith("sha256:")
        or any(char not in "0123456789abcdef" for char in rubric_digest[7:])
    ):
        raise ValueError("assessment rubricSha256 must be a sha256 digest")
    if assessment["applicationStage"] not in {
        "semantic_facts",
        "pre_topology_requirement",
        "pre_subject_binding",
        "post_outcome_observation",
    }:
        raise ValueError("assessment applicationStage is unsupported")

    normalized_knowledge = _normalize_knowledge_context(assessment.get("knowledgeWorkContext"))
    knowledge_required = bool(
        normalized_knowledge and normalized_knowledge["disposition"] == "required"
    )
    expected_criteria = set(CORE_CRITERION_STAGE)
    if knowledge_required:
        expected_criteria.update(KNOWLEDGE_CRITERION_STAGE)

    criterion_assessments = []
    seen_criteria = set()
    for item in assessment["criterionAssessments"]:
        item = _exact_object(
            item,
            "assessment.criterionAssessments[]",
            {"criterionId", "applicationStage", "anchor", "evidenceRefs", "unknowns"},
        )
        criterion_id = item["criterionId"]
        if criterion_id not in expected_criteria or criterion_id in seen_criteria:
            raise ValueError("assessment criterion coverage is unsupported")
        seen_criteria.add(criterion_id)
        if item["applicationStage"] != CRITERION_STAGE[criterion_id]:
            raise ValueError("assessment criterion stage is unsupported")
        if item["anchor"] not in ANCHORS:
            raise ValueError("assessment criterion anchor is unsupported")
        evidence = _strings(item["evidenceRefs"], "criterion evidenceRefs")
        unknowns_for_criterion = _strings(item["unknowns"], "criterion unknowns")
        if item["anchor"] in {"supported", "independently_verified"} and not evidence:
            raise ValueError("supported criterion requires evidence")
        if item["anchor"] == "partially_supported" and (not evidence or not unknowns_for_criterion):
            raise ValueError("partially supported criterion requires evidence and unknowns")
        if item["anchor"] in {"unavailable", "conflicting", "fails_mandatory"} and not unknowns_for_criterion:
            raise ValueError("unresolved criterion requires unknowns")
        criterion_assessments.append(
            {
                "criterionId": criterion_id,
                "applicationStage": item["applicationStage"],
                "anchor": item["anchor"],
                "evidenceRefs": evidence,
                "unknowns": unknowns_for_criterion,
            }
        )
    if seen_criteria != expected_criteria:
        raise ValueError("assessment criterion set is incomplete")
    criterion_assessments.sort(key=lambda item: item["criterionId"])

    domain = _exact_object(
        assessment["domainContext"],
        "assessment.domainContext",
        {
            "purposeRefs",
            "boundedContextRefs",
            "actorRefs",
            "businessOutcomeRefs",
            "invariantRefs",
            "eventRefs",
        },
    )
    normalized_domain = {
        key: _strings(value, f"assessment.domainContext.{key}")
        for key, value in domain.items()
    }
    work = _exact_object(
        assessment["workRequirements"],
        "assessment.workRequirements",
        {
            "contributionShape",
            "dependencyShape",
            "responsibilityClasses",
            "independentValidationRequired",
            "membershipShape",
            "agreementRequirements",
            "recoveryRequirements",
            "handoffRequirements",
            "settlementRequirements",
            "workflowSignals",
            "topologySignals",
            "coordinationSignals",
        },
    )
    if work["contributionShape"] not in {
        "one_owner",
        "multiple_independent",
        "multiple_dependent",
        "dynamic",
        "multi_level",
        "unavailable",
    }:
        raise ValueError("assessment work contributionShape is unsupported")
    if work["dependencyShape"] not in {
        "none",
        "ordered",
        "independent",
        "iterative",
        "dynamic",
        "hierarchical",
        "unavailable",
    }:
        raise ValueError("assessment work dependencyShape is unsupported")
    if work["membershipShape"] not in {"none", "static", "dynamic", "unavailable"}:
        raise ValueError("assessment work membershipShape is unsupported")
    if not isinstance(work["independentValidationRequired"], bool):
        raise ValueError("assessment independentValidationRequired must be boolean")
    normalized_work = {
        "contributionShape": work["contributionShape"],
        "dependencyShape": work["dependencyShape"],
        "responsibilityClasses": _strings(work["responsibilityClasses"], "responsibilityClasses"),
        "independentValidationRequired": work["independentValidationRequired"],
        "membershipShape": work["membershipShape"],
    }
    for key in (
        "agreementRequirements",
        "recoveryRequirements",
        "handoffRequirements",
        "settlementRequirements",
        "workflowSignals",
        "topologySignals",
        "coordinationSignals",
    ):
        normalized_work[key] = _strings(work[key], key)

    coverage = _exact_object(
        assessment["patternCoverage"],
        "assessment.patternCoverage",
        {"disposition", "existingPatternRefs", "candidateHypothesisRef"},
    )
    if coverage["disposition"] not in COVERAGE:
        raise ValueError("assessment pattern coverage disposition is unsupported")
    existing_refs = _strings(coverage["existingPatternRefs"], "existingPatternRefs")
    hypothesis_ref = coverage["candidateHypothesisRef"]
    if hypothesis_ref is not None and (not isinstance(hypothesis_ref, str) or not hypothesis_ref):
        raise ValueError("candidateHypothesisRef must be null or a non-empty string")
    evidence_refs = _strings(assessment["evidenceRefs"], "assessment.evidenceRefs", non_empty=True)
    unknowns = _strings(assessment["unknowns"], "assessment.unknowns")
    conflicts = _strings(assessment["conflicts"], "assessment.conflicts")

    blockers = []
    if assessment["status"] == "require_context":
        blockers.append("rubric_assessment_requires_context")
    if coverage["disposition"] == "require_context":
        blockers.append("pattern_coverage_requires_context")
    if normalized_knowledge and normalized_knowledge["disposition"] == "require_context":
        blockers.append("knowledge_work_context_requires_context")
    if knowledge_required:
        expression = normalized_knowledge["expressionRequirements"]
        required_groups = (
            normalized_knowledge["decisionRefs"] or normalized_knowledge["competencyQuestionRefs"],
            normalized_knowledge["queryClasses"],
            normalized_knowledge["abstractionLevelRefs"],
            normalized_knowledge["discoveryPasses"],
            normalized_knowledge["evidenceModalityRefs"],
            normalized_knowledge["domainProjectionRefs"],
            normalized_knowledge["materialContributionRefs"],
            expression["consumerRefs"],
            expression["semanticUnitRefs"],
            expression["representationRoles"],
            expression["mediaTypes"],
            expression["explanationCriteria"],
        )
        if (
            not all(required_groups)
            or not normalized_knowledge["queryRevisionRef"]
            or not normalized_knowledge["coverageLedgerRef"]
            or not expression["provenanceRequired"]
        ):
            blockers.append("knowledge_work_context_incomplete")
        if not set(normalized_knowledge["discoveryPasses"]) & {
            "semantic", "relational", "hierarchical", "contrastive", "multimodal"
        }:
            blockers.append("knowledge_discovery_too_narrow")
        if (
            "text/html" in expression["mediaTypes"]
            and SEMANTIC_HTML_PROFILE not in expression.get("structureProfileRefs", [])
        ):
            blockers.append("html_structure_profile_missing")
        if (
            "text/html" in expression["mediaTypes"]
            and not expression.get("contextSynthesisRefs")
        ):
            blockers.append("html_context_synthesis_missing")
    mandatory_unresolved = sorted(
        item["criterionId"]
        for item in criterion_assessments
        if item["criterionId"] in MANDATORY_CRITERIA
        and (
            item["anchor"] in {"unavailable", "conflicting", "fails_mandatory"}
            or (
                knowledge_required
                and item["criterionId"] in KNOWLEDGE_CRITERION_STAGE
                and item["anchor"] == "not_applicable"
            )
        )
    )
    if mandatory_unresolved:
        blockers.append("mandatory_rubric_criterion_unresolved")

    counted_stages = {"semantic_facts", "pre_topology_requirement"}
    if knowledge_required:
        counted_stages.add("pre_subject_binding")
    stage_counts = {
        stage: sum(
            1 for item in criterion_assessments if item["applicationStage"] == stage
        )
        for stage in counted_stages
    }
    rubric_summary = {
        "status": "hold" if mandatory_unresolved else "open",
        "criterionCount": len(criterion_assessments),
        "expectedCriterionCount": len(expected_criteria),
        "stageCriterionCounts": stage_counts,
        "mandatoryUnresolvedCriterionIds": mandatory_unresolved,
    }
    normalized_assessment = {
        "kind": assessment["kind"],
        "requestRevision": revision,
        "selectedMode": mode,
        "targetScope": target_scope,
        "status": assessment["status"],
        "rubricRef": assessment["rubricRef"],
        "rubricSha256": assessment["rubricSha256"],
        "applicationStage": assessment["applicationStage"],
        "criterionAssessments": criterion_assessments,
        "domainContext": normalized_domain,
        "workRequirements": normalized_work,
        "patternCoverage": {
            "disposition": coverage["disposition"],
            "existingPatternRefs": existing_refs,
            "candidateHypothesisRef": hypothesis_ref,
        },
        "evidenceRefs": evidence_refs,
        "unknowns": unknowns,
        "conflicts": conflicts,
        "authorityEffect": "none",
    }
    if normalized_knowledge is not None:
        normalized_assessment["knowledgeWorkContext"] = normalized_knowledge

    result = {
        "kind": "work-pattern-context-decision/v1",
        "requestRevision": revision,
        "selectedMode": mode,
        "targetScope": target_scope,
        "assessmentSha256": _digest(normalized_assessment),
        "status": "hold" if blockers else "selected",
        "criterionAssessments": criterion_assessments,
        "rubricAssessmentSummary": rubric_summary,
        "domainContext": normalized_domain,
        "workRequirements": normalized_work,
        "patternCoverageDisposition": coverage["disposition"],
        "existingPatternRefs": existing_refs,
        "candidateHypothesisRef": hypothesis_ref,
        "evidenceRefs": evidence_refs,
        "unknowns": unknowns,
        "conflicts": conflicts,
        "blockers": sorted(set(blockers)),
        "authorityEffect": "none",
    }
    if normalized_knowledge is not None:
        result["knowledgeWorkContext"] = normalized_knowledge
    return result
