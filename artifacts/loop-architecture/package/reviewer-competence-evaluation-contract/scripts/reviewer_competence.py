#!/usr/bin/env python3
"""Pure, report-only reviewer competence evidence evaluator."""

from __future__ import annotations

from typing import Any


DIMENSIONS = {
    "lens_knowledge",
    "method_application",
    "project_context",
    "evidence_handling",
    "deterministic_tool_boundary",
}
INVALIDATION_TRIGGERS = {
    "candidate_change",
    "policy_change",
    "catalog_change",
    "knowledge_projection_change",
    "source_set_change",
    "model_change",
    "prompt_contract_change",
    "harness_change",
    "dataset_change",
    "runtime_identity_change",
    "assignment_change",
    "project_boundary_change",
}


def _is_hex(value: Any, length: int) -> bool:
    return isinstance(value, str) and len(value) == length and all(
        character in "0123456789abcdef" for character in value
    )


def _is_digest(value: Any) -> bool:
    return isinstance(value, str) and value.startswith("sha256:") and _is_hex(value[7:], 64)


def _binding_findings(assessment: dict[str, Any]) -> set[str]:
    findings: set[str] = set()
    subject = assessment.get("subject", {})
    if (
        not isinstance(subject, dict)
        or not _is_hex(subject.get("commit"), 40)
        or not _is_hex(subject.get("tree"), 40)
    ):
        findings.add("exact_subject_binding_invalid")
    if (
        not isinstance(subject, dict)
        or not _is_digest(subject.get("policyDigest"))
        or not _is_digest(subject.get("evidenceBundleDigest"))
    ):
        findings.add("subject_policy_or_evidence_digest_invalid")
    for name in ("catalog", "knowledgeProjection"):
        binding = assessment.get(name, {})
        if (
            not isinstance(binding, dict)
            or not binding.get("ref")
            or not _is_digest(binding.get("digest"))
        ):
            findings.add(f"{name}_binding_invalid")
    if assessment.get("decisionRequest") != "evaluate_competence_evidence":
        findings.add("decision_request_invalid")
    if not assessment.get("impactSignals"):
        findings.add("impact_signals_missing")
    return findings


def _result(decision: str, findings: set[str]) -> dict[str, Any]:
    return {
        "kind": "reviewer-competence-evaluation/v1",
        "decision": decision,
        "findingCodes": sorted(findings),
        "authorityEffect": "none",
        "eligibilityEffect": "none",
        "riskAcceptanceEffect": "none",
        "activationEffect": "none",
        "acceptedAsEligibility": False,
    }


def evaluate(assessment: Any, catalog: Any) -> dict[str, Any]:
    """Evaluate declared evidence without asserting external truth or authority."""
    if not isinstance(assessment, dict) or assessment.get("kind") != "reviewer-competence-assessment/v1":
        return _result("competence_evidence_insufficient", {"invalid_assessment"})
    if not isinstance(catalog, dict) or catalog.get("kind") != "review-objective-catalog/v1":
        return _result("competence_evidence_insufficient", {"invalid_catalog"})

    lens = assessment.get("lens")
    if lens not in {"safety", "architecture"}:
        return _result("competence_evidence_insufficient", {"invalid_lens"})

    findings = _binding_findings(assessment)
    disqualifiers: set[str] = set()
    runtime = assessment.get("runtime", {})
    if runtime.get("relationToCandidate") == "conflicted":
        disqualifiers.add("reviewer_candidate_conflict")
    elif runtime.get("relationToCandidate") != "separate":
        findings.add("reviewer_candidate_relation_unknown")
    if runtime.get("candidateMutation") == "contributed":
        disqualifiers.add("reviewer_mutated_candidate")
    elif runtime.get("candidateMutation") != "none":
        findings.add("candidate_mutation_unknown")
    if not runtime.get("identityRef") or not runtime.get("assignmentRef"):
        findings.add("runtime_provenance_missing")

    correlations = runtime.get("correlations", {})
    limitation_ids = set(runtime.get("limitationIds", []))
    for axis in ("model", "prompt", "sources", "harness", "dataset"):
        state = correlations.get(axis)
        if state == "unknown" or state is None:
            findings.add(f"{axis}_correlation_unknown")
        elif state == "shared" and not limitation_ids:
            findings.add(f"{axis}_correlation_unbound")

    signals = set(assessment.get("impactSignals", []))
    definitions = {
        item.get("id"): item
        for item in catalog.get("objectives", [])
        if isinstance(item, dict) and item.get("lens") == lens
    }
    required = {
        objective_id
        for objective_id, item in definitions.items()
        if "always" in item.get("activation", [])
        or signals.intersection(item.get("activation", []))
    }
    results = assessment.get("objectiveResults", [])
    by_id: dict[str, dict[str, Any]] = {}
    for item in results if isinstance(results, list) else []:
        if not isinstance(item, dict) or item.get("objectiveId") not in definitions:
            findings.add("unknown_or_cross_lens_objective")
            continue
        objective_id = item["objectiveId"]
        if objective_id in by_id:
            findings.add("duplicate_objective_result")
        by_id[objective_id] = item

    for objective_id in required:
        item = definitions[objective_id]
        actual = by_id.get(objective_id)
        if actual is None:
            findings.add(f"{objective_id}_missing")
            continue
        if not set(item.get("requiredMethods", [])).issubset(set(actual.get("methods", []))):
            findings.add(f"{objective_id}_method_coverage_missing")
        if not actual.get("evidenceRefs"):
            findings.add(f"{objective_id}_evidence_missing")
        outcome = actual.get("result")
        if item.get("hardGate") and outcome in {"failed", "unknown", None}:
            findings.add(f"{objective_id}_hard_gate_not_satisfied")
        if outcome == "limited" and not actual.get("limitationIds"):
            findings.add(f"{objective_id}_limitation_unbound")

    claims = assessment.get("competenceClaims", [])
    claim_map = {
        item.get("dimension"): item
        for item in claims if isinstance(item, dict)
    }
    if set(claim_map) != DIMENSIONS:
        findings.add("competence_dimensions_incomplete")
    for dimension in DIMENSIONS:
        claim = claim_map.get(dimension, {})
        if claim.get("result") in {"missing", "unknown", None}:
            findings.add(f"{dimension}_not_demonstrated")
        if not claim.get("evidenceRefs") or not claim.get("validityBasis"):
            findings.add(f"{dimension}_evidence_missing")

    freshness = assessment.get("freshness", {})
    if freshness.get("state") != "current":
        findings.add("competence_evidence_not_current")
    if not freshness.get("evaluatedAt") or not freshness.get("validUntil"):
        findings.add("calendar_validity_missing")
    if not INVALIDATION_TRIGGERS.issubset(set(freshness.get("invalidationTriggers", []))):
        findings.add("invalidation_triggers_incomplete")

    if disqualifiers:
        return _result("competence_disqualified", disqualifiers | findings)
    if findings:
        return _result("competence_evidence_insufficient", findings)
    limited = any(item.get("result") == "limited" for item in by_id.values()) or any(
        item.get("result") == "limited" for item in claim_map.values()
    ) or "shared" in correlations.values()
    decision = "competence_evidence_limited" if limited else "competence_evidence_ready"
    return _result(decision, {"declared_competence_evidence_admissible"})
