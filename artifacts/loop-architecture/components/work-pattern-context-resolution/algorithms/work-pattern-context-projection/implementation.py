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
CRITERION_STAGE = {
    "domain.purpose_and_boundary": "semantic_facts",
    "domain.business_outcome_and_invariants": "semantic_facts",
    "domain.collaborators_language_and_evidence": "semantic_facts",
    "work.contribution_dependency_and_ownership": "pre_topology_requirement",
    "work.validation_agreement_and_recovery": "pre_topology_requirement",
    "reuse.existing_structure_coverage": "pre_topology_requirement",
}
MANDATORY_CRITERIA = {
    "domain.purpose_and_boundary",
    "work.contribution_dependency_and_ownership",
    "work.validation_agreement_and_recovery",
    "reuse.existing_structure_coverage",
}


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


def _exact_object(value, name, required):
    if not isinstance(value, dict):
        raise ValueError(f"{name} must be an object")
    missing = sorted(set(required) - set(value))
    extra = sorted(set(value) - set(required))
    if missing:
        raise ValueError(f"{name} missing required keys: {','.join(missing)}")
    if extra:
        raise ValueError(f"{name} has unknown keys: {','.join(extra)}")
    return value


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

    criterion_assessments = []
    seen_criteria = set()
    for item in assessment["criterionAssessments"]:
        item = _exact_object(
            item,
            "assessment.criterionAssessments[]",
            {"criterionId", "applicationStage", "anchor", "evidenceRefs", "unknowns"},
        )
        criterion_id = item["criterionId"]
        if criterion_id not in CRITERION_STAGE or criterion_id in seen_criteria:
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
    if seen_criteria != set(CRITERION_STAGE):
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
    mandatory_unresolved = sorted(
        item["criterionId"]
        for item in criterion_assessments
        if item["criterionId"] in MANDATORY_CRITERIA
        and item["anchor"] in {"unavailable", "conflicting", "fails_mandatory"}
    )
    if mandatory_unresolved:
        blockers.append("mandatory_rubric_criterion_unresolved")

    stage_counts = {
        stage: sum(
            1 for item in criterion_assessments if item["applicationStage"] == stage
        )
        for stage in {"semantic_facts", "pre_topology_requirement"}
    }
    rubric_summary = {
        "status": "hold" if mandatory_unresolved else "open",
        "criterionCount": len(criterion_assessments),
        "expectedCriterionCount": len(CRITERION_STAGE),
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

    return {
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
