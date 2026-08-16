#!/usr/bin/env python3
"""Pure, report-only reviewer qualification evidence evaluators."""

from __future__ import annotations

from typing import Any


DIMENSIONS = {
    "lens_knowledge",
    "method_application",
    "project_context",
    "evidence_handling",
    "deterministic_tool_boundary",
}
METHODS = {"examine", "interview", "test", "scenario_analysis"}
AXES = {"model", "prompt", "sources", "harness", "dataset"}


def _hex(value: Any, length: int) -> bool:
    return isinstance(value, str) and len(value) == length and all(c in "0123456789abcdef" for c in value)


def _digest(value: Any) -> bool:
    return isinstance(value, str) and value.startswith("sha256:") and _hex(value[7:], 64)


def _ref(value: Any) -> bool:
    return isinstance(value, str) and bool(value.strip()) and not value.startswith("unknown:")


def _ref_digest(value: Any) -> bool:
    return isinstance(value, dict) and _ref(value.get("ref")) and _digest(value.get("digest"))


def _result(kind: str, decision: str, findings: set[str]) -> dict[str, Any]:
    return {
        "kind": kind,
        "decision": decision,
        "findingCodes": sorted(findings),
        "authorityEffect": "none",
        "eligibilityEffect": "none",
        "reviewAcceptanceEffect": "none",
        "riskAcceptanceEffect": "none",
        "integrationEffect": "none",
        "activationEffect": "none",
        "acceptedAsEligibility": False,
    }


def evaluate_baseline(packet: Any) -> dict[str, Any]:
    kind = "reviewer-baseline-competence-evaluation/v1"
    if not isinstance(packet, dict) or packet.get("kind") != "reviewer-baseline-competence/v1":
        return _result(kind, "baseline_competence_insufficient", {"invalid_baseline_packet"})

    findings: set[str] = set()
    disqualifiers: set[str] = set()
    if not _ref(packet.get("reviewerClassRef")):
        findings.add("reviewer_class_binding_invalid")
    if packet.get("lens") not in {"safety", "architecture"}:
        findings.add("invalid_lens")
    for name in ("catalog", "sourceSet", "calibrationDataset"):
        if not _ref_digest(packet.get(name)):
            findings.add(f"{name}_binding_invalid")

    evaluator = packet.get("evaluator", {})
    if not _ref(evaluator.get("identityRef")) or not evaluator.get("evidenceRefs"):
        findings.add("baseline_evaluator_provenance_missing")
    relation = evaluator.get("relationToReviewer")
    if relation == "self":
        disqualifiers.add("baseline_self_evaluation")
    elif relation != "separate":
        findings.add("baseline_evaluator_relation_unknown")

    capabilities = packet.get("methodCapabilities", [])
    observed_methods: set[str] = set()
    for item in capabilities if isinstance(capabilities, list) else []:
        if not isinstance(item, dict) or item.get("method") not in METHODS:
            findings.add("baseline_method_invalid")
            continue
        observed_methods.add(item["method"])
        if not item.get("exerciseRefs") or not item.get("evidenceRefs"):
            findings.add(f"baseline_{item['method']}_evidence_missing")
    if not {"examine", "test", "scenario_analysis"}.issubset(observed_methods):
        findings.add("baseline_method_coverage_incomplete")

    claims = packet.get("competenceClaims", [])
    claim_map = {item.get("dimension"): item for item in claims if isinstance(item, dict)}
    if set(claim_map) != DIMENSIONS:
        findings.add("baseline_competence_dimensions_incomplete")
    for dimension in DIMENSIONS:
        item = claim_map.get(dimension, {})
        if item.get("result") in {None, "missing", "unknown"}:
            findings.add(f"baseline_{dimension}_not_demonstrated")
        if not item.get("evidenceRefs") or not item.get("validityBasis"):
            findings.add(f"baseline_{dimension}_evidence_missing")

    freshness = packet.get("freshness", {})
    if freshness.get("state") != "current":
        findings.add("baseline_not_current")
    if not freshness.get("evaluatedAt") or not freshness.get("validUntil"):
        findings.add("baseline_calendar_validity_missing")
    required_triggers = {
        "catalog_change", "source_set_change", "calibration_change",
        "method_change", "runtime_class_change", "evaluator_change",
    }
    if not required_triggers.issubset(set(freshness.get("invalidationTriggers", []))):
        findings.add("baseline_invalidation_incomplete")

    if disqualifiers:
        return _result(kind, "baseline_competence_disqualified", disqualifiers | findings)
    if findings:
        return _result(kind, "baseline_competence_insufficient", findings)
    limited = any(item.get("result") == "limited" for item in claim_map.values())
    decision = "baseline_competence_limited" if limited else "baseline_competence_ready"
    return _result(kind, decision, {"baseline_evidence_structurally_admissible"})


def _required_objectives(catalog: Any, lens: str, signals: set[str]) -> dict[str, dict[str, Any]]:
    if not isinstance(catalog, dict) or catalog.get("kind") != "review-objective-catalog/v1":
        return {}
    return {
        item["id"]: item
        for item in catalog.get("objectives", [])
        if isinstance(item, dict)
        and item.get("lens") == lens
        and ("always" in item.get("activation", []) or signals.intersection(item.get("activation", [])))
    }


def evaluate_assignment(packet: Any, catalog: Any) -> dict[str, Any]:
    kind = "reviewer-assignment-observation-evaluation/v1"
    if not isinstance(packet, dict) or packet.get("kind") != "reviewer-assignment-observation/v1":
        return _result(kind, "assignment_evidence_insufficient", {"invalid_assignment_packet"})

    findings: set[str] = set()
    disqualifiers: set[str] = set()
    lens = packet.get("lens")
    if lens not in {"safety", "architecture"}:
        findings.add("invalid_lens")
    subject = packet.get("subject", {})
    if not _hex(subject.get("commit"), 40) or not _hex(subject.get("tree"), 40):
        findings.add("exact_subject_invalid")
    if not _digest(subject.get("policyDigest")) or not _digest(subject.get("evidenceBundleDigest")):
        findings.add("subject_policy_or_evidence_invalid")

    baseline = packet.get("baseline", {})
    if not _ref(baseline.get("ref")) or not _digest(baseline.get("digest")):
        findings.add("baseline_binding_invalid")
    if baseline.get("decision") not in {"baseline_competence_ready", "baseline_competence_limited"}:
        findings.add("baseline_not_ready")
    if baseline.get("lens") != lens:
        findings.add("baseline_lens_mismatch")

    runtime = packet.get("runtime", {})
    for name in ("identityRef", "identityObserverRef", "profileRef"):
        if not _ref(runtime.get(name)):
            findings.add(f"runtime_{name}_missing")
    if not runtime.get("identityEvidenceRefs"):
        findings.add("runtime_identity_evidence_missing")
    if runtime.get("identityObserverRef") == runtime.get("identityRef"):
        findings.add("runtime_identity_self_observed")

    provenance = packet.get("provenance", {})
    for name in (
        "assignmentRef", "taskRef", "dispatchRef", "acknowledgementRef",
        "workerStartRef", "outputRef", "settlementRef",
    ):
        if not _ref(provenance.get(name)):
            findings.add(f"provenance_{name}_missing")
    for name in ("instructionDigest", "acknowledgedInstructionDigest", "outputDigest"):
        if not _digest(provenance.get(name)):
            findings.add(f"provenance_{name}_invalid")
    if provenance.get("instructionDigest") != provenance.get("acknowledgedInstructionDigest"):
        findings.add("instruction_acknowledgement_mismatch")

    bindings = packet.get("bindings", {})
    for name in ("promptContract", "sourceSet", "harness", "dataset"):
        if not _ref_digest(bindings.get(name)):
            findings.add(f"assignment_{name}_binding_invalid")
    if not _ref(bindings.get("modelRef")):
        findings.add("assignment_model_binding_invalid")

    required = _required_objectives(catalog, str(lens), set(packet.get("impactSignals", [])))
    if not required:
        findings.add("catalog_or_required_objectives_invalid")
    executions = packet.get("objectiveExecutions", [])
    by_id: dict[str, dict[str, Any]] = {}
    for item in executions if isinstance(executions, list) else []:
        if not isinstance(item, dict) or item.get("objectiveId") in by_id:
            findings.add("duplicate_or_invalid_objective_execution")
            continue
        by_id[item.get("objectiveId")] = item
    for objective_id, definition in required.items():
        item = by_id.get(objective_id)
        if not item:
            findings.add(f"{objective_id}_execution_missing")
            continue
        if not set(definition.get("requiredMethods", [])).issubset(set(item.get("methods", []))):
            findings.add(f"{objective_id}_performed_methods_incomplete")
        if not item.get("scenarioRefs") or not item.get("evidenceRefs") or not item.get("observedResultRef"):
            findings.add(f"{objective_id}_execution_evidence_missing")
        if item.get("result") in {None, "failed", "unknown"}:
            findings.add(f"{objective_id}_execution_not_satisfied")
        if item.get("result") == "limited" and not item.get("limitationIds"):
            findings.add(f"{objective_id}_limitation_unbound")

    relation = packet.get("relationship", {})
    if relation.get("relationToImplementer") == "same":
        disqualifiers.add("reviewer_is_implementer")
    elif relation.get("relationToImplementer") != "separate":
        findings.add("reviewer_implementer_relation_unknown")
    for field in ("candidateMutation", "candidateAuthorship", "priorImplementationParticipation"):
        value = relation.get(field)
        if value == "contributed":
            disqualifiers.add(f"reviewer_{field}")
        elif value != "none":
            findings.add(f"reviewer_{field}_unknown")
    if relation.get("incentiveConflict") == "present":
        disqualifiers.add("reviewer_incentive_conflict")
    elif relation.get("incentiveConflict") != "none_observed":
        findings.add("reviewer_incentive_conflict_unknown")
    if relation.get("recusalState") not in {"not_required", "resolved"}:
        findings.add("reviewer_recusal_unresolved")
    if not _ref(relation.get("observerRef")) or not relation.get("evidenceRefs"):
        findings.add("relationship_observation_missing")
    if relation.get("observerRef") == runtime.get("identityRef"):
        findings.add("relationship_self_observed")

    freshness = packet.get("freshness", {})
    if freshness.get("state") != "current":
        findings.add("assignment_not_current")
    if not freshness.get("observedAt") or not freshness.get("validUntil"):
        findings.add("assignment_calendar_validity_missing")

    if disqualifiers:
        return _result(kind, "assignment_disqualified", disqualifiers | findings)
    if findings:
        return _result(kind, "assignment_evidence_insufficient", findings)
    limited = baseline.get("decision") == "baseline_competence_limited" or any(
        item.get("result") == "limited" for item in by_id.values()
    )
    decision = "assignment_evidence_limited" if limited else "assignment_evidence_ready"
    return _result(kind, decision, {"assignment_execution_structurally_admissible"})


def evaluate_pair(packet: Any) -> dict[str, Any]:
    kind = "reviewer-pair-admission-evaluation/v1"
    if not isinstance(packet, dict) or packet.get("kind") != "reviewer-pair-admission/v1":
        return _result(kind, "invalid_packet", {"invalid_pair_packet"})

    subject = packet.get("subject", {})
    if not _hex(subject.get("commit"), 40) or not _hex(subject.get("tree"), 40):
        return _result(kind, "invalid_packet", {"exact_subject_invalid"})
    observations = packet.get("observations", {})
    safety = observations.get("safety", {}) if isinstance(observations, dict) else {}
    architecture = observations.get("architecture", {}) if isinstance(observations, dict) else {}
    findings: set[str] = set()
    for lens, item in (("safety", safety), ("architecture", architecture)):
        if not _ref(item.get("ref")) or not _digest(item.get("digest")):
            findings.add(f"{lens}_assignment_binding_invalid")
        if item.get("decision") not in {"assignment_evidence_ready", "assignment_evidence_limited"}:
            findings.add(f"{lens}_assignment_not_ready")
        for name in ("runtimeIdentityRef", "taskRef", "dispatchRef"):
            if not _ref(item.get(name)):
                findings.add(f"{lens}_{name}_missing")
        if item.get("subject") != subject:
            findings.add(f"{lens}_subject_mismatch")
    if findings:
        return _result(kind, "require_assignment_observation", findings)

    duplicate_fields = {
        name for name in ("runtimeIdentityRef", "taskRef", "dispatchRef")
        if safety.get(name) == architecture.get(name)
    }
    if duplicate_fields:
        return _result(
            kind,
            "require_distinct_reviewer_runtimes",
            {f"reviewer_{name}_reused" for name in duplicate_fields},
        )

    correlations = packet.get("pairCorrelations", {})
    correlation_findings: set[str] = set()
    limitation_count = 0
    for axis in AXES:
        item = correlations.get(axis, {}) if isinstance(correlations, dict) else {}
        state = item.get("state")
        if state not in {"distinct", "partially_shared", "shared"}:
            correlation_findings.add(f"{axis}_pair_correlation_unknown")
        if not item.get("evidenceRefs"):
            correlation_findings.add(f"{axis}_pair_correlation_evidence_missing")
        if state in {"partially_shared", "shared"}:
            if not item.get("limitationIds"):
                correlation_findings.add(f"{axis}_pair_correlation_limitation_missing")
            limitation_count += len(item.get("limitationIds", []))
    if correlation_findings:
        return _result(kind, "require_pair_correlation_evidence", correlation_findings)

    implementation_owner = packet.get("implementationOwnerRef")
    policy = packet.get("authorityPolicy", {})
    delegation = packet.get("issuerDelegation", {})
    authority_findings: set[str] = set()
    if policy.get("status") != "current" or not _ref(policy.get("ownerRef")):
        authority_findings.add("external_authority_policy_not_current")
    if not _ref_digest({"ref": policy.get("ref"), "digest": policy.get("digest")}):
        authority_findings.add("external_authority_policy_binding_invalid")
    if policy.get("digest") != subject.get("policyDigest"):
        authority_findings.add("external_authority_policy_subject_mismatch")
    if not policy.get("version") or not _ref(policy.get("trustedRootRef")) or not policy.get("evidenceRefs"):
        authority_findings.add("external_authority_policy_evidence_missing")
    if policy.get("ownerRef") == implementation_owner:
        authority_findings.add("implementation_owner_is_policy_owner")
    if delegation.get("status") != "current":
        authority_findings.add("issuer_delegation_not_current")
    for name in ("ref", "delegatorRef", "issuerRef"):
        if not _ref(delegation.get(name)):
            authority_findings.add(f"issuer_delegation_{name}_missing")
    if delegation.get("delegatorRef") != policy.get("ownerRef"):
        authority_findings.add("policy_owner_delegation_chain_mismatch")
    if delegation.get("issuerRef") in {
        implementation_owner, safety.get("runtimeIdentityRef"), architecture.get("runtimeIdentityRef")
    }:
        authority_findings.add("issuer_role_conflict")
    if set(delegation.get("permittedLenses", [])) != {"safety", "architecture"}:
        authority_findings.add("issuer_lens_scope_incomplete")
    if not _ref(delegation.get("candidateScopeRef")):
        authority_findings.add("issuer_candidate_scope_missing")
    if not delegation.get("validFrom") or not delegation.get("validUntil") or not delegation.get("evidenceRefs"):
        authority_findings.add("issuer_delegation_evidence_missing")
    if authority_findings:
        return _result(kind, "require_external_issuer_authority", authority_findings)

    decision = "ready_for_eligibility_issuance"
    result_findings = {"reviewer_pair_structurally_admissible"}
    if limitation_count or any(
        item.get("decision") == "assignment_evidence_limited" for item in (safety, architecture)
    ):
        result_findings.add("retained_limitations_require_issuer_narrowing")
    return _result(kind, decision, result_findings)
