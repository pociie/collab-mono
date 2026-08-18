#!/usr/bin/env python3
"""Pure, report-only reviewer qualification evidence evaluators."""

from __future__ import annotations

from datetime import datetime, timezone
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
BASELINE_KEYS = {
    "kind", "reviewerClassRef", "lens", "catalog", "sourceSet",
    "calibrationDataset", "methodCapabilities", "competenceClaims",
    "evaluator", "freshness", "decisionRequest",
}
ASSIGNMENT_KEYS = {
    "kind", "lens", "subject", "catalog", "baseline", "runtime",
    "provenance", "bindings", "impactSignals", "objectiveExecutions",
    "relationship", "freshness", "decisionRequest",
}
PAIR_KEYS = {
    "kind", "subject", "implementationOwnerRef", "observations",
    "pairCorrelations", "authorityPolicy", "issuerDelegation", "decisionRequest",
}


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


def invalid_result(finding: str = "unsupported_packet_kind") -> dict[str, Any]:
    return _result("reviewer-qualification-evaluation/v1", "invalid_packet", {finding})


def _object_shape(packet: Any, allowed: set[str], required: set[str] | None = None) -> set[str]:
    if not isinstance(packet, dict):
        return {"packet_not_object"}
    findings = {f"unexpected_property:{name}" for name in set(packet) - allowed}
    for name in (required or allowed) - set(packet):
        findings.add(f"required_property_missing:{name}")
    return findings


def _add_shape(
    findings: set[str], prefix: str, value: Any, allowed: set[str], required: set[str] | None = None
) -> None:
    findings.update(f"{prefix}_{code}" for code in _object_shape(value, allowed, required))


def _string_list_valid(value: Any, *, minimum: int = 0, allowed: set[str] | None = None) -> bool:
    return (
        isinstance(value, list)
        and len(value) >= minimum
        and all(_ref(item) for item in value)
        and len(set(value)) == len(value)
        and (allowed is None or set(value).issubset(allowed))
    )


def _add_string_list(
    findings: set[str], prefix: str, value: Any, *, minimum: int = 0, allowed: set[str] | None = None
) -> None:
    if not _string_list_valid(value, minimum=minimum, allowed=allowed):
        findings.add(f"{prefix}_invalid_collection")


def _add_object_list(findings: set[str], prefix: str, value: Any, *, minimum: int = 0) -> None:
    if not isinstance(value, list) or len(value) < minimum or not all(isinstance(item, dict) for item in value):
        findings.add(f"{prefix}_invalid_collection")


def _add_unique_object_key(findings: set[str], prefix: str, value: Any, key: str) -> None:
    if not isinstance(value, list) or not all(isinstance(item, dict) for item in value):
        return
    keys = [item.get(key) for item in value]
    if not all(isinstance(item, str) and item for item in keys) or len(keys) != len(set(keys)):
        findings.add(f"{prefix}_duplicate_or_invalid_{key}")


def _instant(value: Any) -> datetime | None:
    if not isinstance(value, str) or not value:
        return None
    try:
        normalized = value[:-1] + "+00:00" if value.endswith("Z") else value
        parsed = datetime.fromisoformat(normalized)
        if parsed.tzinfo is None:
            return None
        return parsed.astimezone(timezone.utc)
    except ValueError:
        return None


def _current_interval(start: Any, end: Any, observed_at: Any) -> bool:
    start_at = _instant(start)
    end_at = _instant(end)
    observed = _instant(observed_at)
    return bool(start_at and end_at and observed and start_at <= observed <= end_at)


def _subject_valid(subject: Any) -> bool:
    return (
        isinstance(subject, dict)
        and _hex(subject.get("commit"), 40)
        and _hex(subject.get("tree"), 40)
        and _digest(subject.get("policyDigest"))
        and _digest(subject.get("evidenceBundleDigest"))
    )


def canonical_candidate_scope(subject: dict[str, Any]) -> str:
    return f"git:{subject.get('commit')}:tree:{subject.get('tree')}"


def _evaluate_baseline(packet: Any, observed_at: str | None = None) -> dict[str, Any]:
    kind = "reviewer-baseline-competence-evaluation/v1"
    if not isinstance(packet, dict) or packet.get("kind") != "reviewer-baseline-competence/v1":
        return _result(kind, "baseline_competence_insufficient", {"invalid_baseline_packet"})

    findings = _object_shape(packet, BASELINE_KEYS)
    for name in ("catalog", "sourceSet", "calibrationDataset"):
        _add_shape(findings, name, packet.get(name), {"ref", "digest"})
    _add_shape(findings, "evaluator", packet.get("evaluator"), {"identityRef", "relationToReviewer", "evidenceRefs"})
    _add_shape(findings, "freshness", packet.get("freshness"), {"state", "evaluatedAt", "validUntil", "invalidationTriggers"})
    _add_object_list(findings, "methodCapabilities", packet.get("methodCapabilities"), minimum=3)
    _add_object_list(findings, "competenceClaims", packet.get("competenceClaims"), minimum=5)
    _add_unique_object_key(findings, "methodCapabilities", packet.get("methodCapabilities"), "method")
    _add_unique_object_key(findings, "competenceClaims", packet.get("competenceClaims"), "dimension")
    evaluator_shape = packet.get("evaluator", {}) if isinstance(packet.get("evaluator"), dict) else {}
    freshness_shape = packet.get("freshness", {}) if isinstance(packet.get("freshness"), dict) else {}
    _add_string_list(findings, "evaluator_evidenceRefs", evaluator_shape.get("evidenceRefs"), minimum=1)
    _add_string_list(findings, "freshness_invalidationTriggers", freshness_shape.get("invalidationTriggers"), minimum=1)
    for index, item in enumerate(packet.get("methodCapabilities", []) if isinstance(packet.get("methodCapabilities"), list) else []):
        _add_shape(findings, f"methodCapabilities_{index}", item, {"method", "exerciseRefs", "evidenceRefs"})
        if isinstance(item, dict):
            _add_string_list(findings, f"methodCapabilities_{index}_exerciseRefs", item.get("exerciseRefs"), minimum=1)
            _add_string_list(findings, f"methodCapabilities_{index}_evidenceRefs", item.get("evidenceRefs"), minimum=1)
    for index, item in enumerate(packet.get("competenceClaims", []) if isinstance(packet.get("competenceClaims"), list) else []):
        _add_shape(findings, f"competenceClaims_{index}", item, {"dimension", "result", "evidenceRefs", "validityBasis"})
        if isinstance(item, dict):
            _add_string_list(findings, f"competenceClaims_{index}_evidenceRefs", item.get("evidenceRefs"), minimum=1)
            if not isinstance(item.get("validityBasis"), str) or not item.get("validityBasis", "").strip():
                findings.add(f"competenceClaims_{index}_validityBasis_invalid")
    disqualifiers: set[str] = set()
    if packet.get("decisionRequest") != "evaluate_baseline_competence":
        findings.add("baseline_decision_request_invalid")
    if not _ref(packet.get("reviewerClassRef")):
        findings.add("reviewer_class_binding_invalid")
    if packet.get("lens") not in {"safety", "architecture"}:
        findings.add("invalid_lens")
    for name in ("catalog", "sourceSet", "calibrationDataset"):
        if not _ref_digest(packet.get(name)):
            findings.add(f"{name}_binding_invalid")

    evaluator = packet.get("evaluator", {}) if isinstance(packet.get("evaluator"), dict) else {}
    if not _ref(evaluator.get("identityRef")) or not _string_list_valid(evaluator.get("evidenceRefs"), minimum=1):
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
        if not _string_list_valid(item.get("exerciseRefs"), minimum=1) or not _string_list_valid(
            item.get("evidenceRefs"), minimum=1
        ):
            findings.add(f"baseline_{item['method']}_evidence_missing")
    if not {"examine", "test", "scenario_analysis"}.issubset(observed_methods):
        findings.add("baseline_method_coverage_incomplete")

    claims = packet.get("competenceClaims", [])
    claim_map = {item.get("dimension"): item for item in claims if isinstance(item, dict)} if isinstance(claims, list) else {}
    if set(claim_map) != DIMENSIONS:
        findings.add("baseline_competence_dimensions_incomplete")
    for dimension in DIMENSIONS:
        item = claim_map.get(dimension, {})
        if item.get("result") not in {"demonstrated", "limited"}:
            findings.add(f"baseline_{dimension}_not_demonstrated")
        if not _string_list_valid(item.get("evidenceRefs"), minimum=1) or not isinstance(
            item.get("validityBasis"), str
        ) or not item.get("validityBasis", "").strip():
            findings.add(f"baseline_{dimension}_evidence_missing")

    freshness = packet.get("freshness", {}) if isinstance(packet.get("freshness"), dict) else {}
    if freshness.get("state") != "current":
        findings.add("baseline_not_current")
    if not _current_interval(freshness.get("evaluatedAt"), freshness.get("validUntil"), observed_at):
        findings.add("baseline_calendar_validity_invalid")
    required_triggers = {
        "catalog_change", "source_set_change", "calibration_change",
        "method_change", "runtime_class_change", "evaluator_change",
    }
    triggers = freshness.get("invalidationTriggers", [])
    if not isinstance(triggers, list) or not required_triggers.issubset(set(triggers)):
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


def _evaluate_assignment(
    packet: Any,
    catalog: Any,
    *,
    observed_at: str | None = None,
    trusted_catalog: dict[str, str] | None = None,
    trusted_profiles: dict[str, dict[str, str]] | None = None,
) -> dict[str, Any]:
    kind = "reviewer-assignment-observation-evaluation/v1"
    if not isinstance(packet, dict) or packet.get("kind") != "reviewer-assignment-observation/v1":
        return _result(kind, "assignment_evidence_insufficient", {"invalid_assignment_packet"})

    findings = _object_shape(packet, ASSIGNMENT_KEYS)
    _add_shape(findings, "subject", packet.get("subject"), {"commit", "tree", "policyDigest", "evidenceBundleDigest"})
    _add_shape(findings, "catalog", packet.get("catalog"), {"ref", "digest"})
    _add_shape(findings, "baseline", packet.get("baseline"), {"ref", "digest", "lens", "decision"})
    _add_shape(
        findings,
        "runtime",
        packet.get("runtime"),
        {"identityRef", "identityObserverRef", "profileRef", "profileDigest", "identityEvidenceRefs"},
    )
    _add_shape(
        findings,
        "provenance",
        packet.get("provenance"),
        {
            "assignmentRef", "taskRef", "dispatchRef", "instructionDigest",
            "acknowledgementRef", "acknowledgedInstructionDigest", "workerStartRef",
            "outputRef", "outputDigest", "settlementRef",
        },
    )
    _add_shape(findings, "bindings", packet.get("bindings"), {"modelRef", "promptContract", "sourceSet", "harness", "dataset"})
    bindings_shape = packet.get("bindings", {}) if isinstance(packet.get("bindings"), dict) else {}
    for name in ("promptContract", "sourceSet", "harness", "dataset"):
        _add_shape(findings, f"bindings_{name}", bindings_shape.get(name), {"ref", "digest"})
    for index, item in enumerate(packet.get("objectiveExecutions", []) if isinstance(packet.get("objectiveExecutions"), list) else []):
        _add_shape(
            findings,
            f"objectiveExecutions_{index}",
            item,
            {
                "objectiveId", "methods", "depth", "coverage", "scenarioSummary",
                "scenarioRefs", "evidenceRefs", "observedResultRef", "result", "limitationIds",
            },
        )
    _add_shape(
        findings,
        "relationship",
        packet.get("relationship"),
        {
            "relationToImplementer", "candidateMutation", "candidateAuthorship",
            "priorImplementationParticipation", "incentiveConflict", "recusalState",
            "observerRef", "evidenceRefs",
        },
    )
    _add_shape(findings, "freshness", packet.get("freshness"), {"state", "observedAt", "validUntil"})
    runtime_shape = packet.get("runtime", {}) if isinstance(packet.get("runtime"), dict) else {}
    relationship_shape = packet.get("relationship", {}) if isinstance(packet.get("relationship"), dict) else {}
    _add_string_list(findings, "runtime_identityEvidenceRefs", runtime_shape.get("identityEvidenceRefs"), minimum=1)
    _add_string_list(findings, "impactSignals", packet.get("impactSignals"), minimum=1)
    _add_object_list(findings, "objectiveExecutions", packet.get("objectiveExecutions"), minimum=1)
    _add_string_list(findings, "relationship_evidenceRefs", relationship_shape.get("evidenceRefs"), minimum=1)
    for index, item in enumerate(packet.get("objectiveExecutions", []) if isinstance(packet.get("objectiveExecutions"), list) else []):
        if isinstance(item, dict):
            _add_string_list(findings, f"objectiveExecutions_{index}_methods", item.get("methods"), minimum=1, allowed=METHODS)
            _add_string_list(findings, f"objectiveExecutions_{index}_scenarioRefs", item.get("scenarioRefs"), minimum=1)
            _add_string_list(findings, f"objectiveExecutions_{index}_evidenceRefs", item.get("evidenceRefs"), minimum=1)
            _add_string_list(findings, f"objectiveExecutions_{index}_limitationIds", item.get("limitationIds"))
    disqualifiers: set[str] = set()
    if packet.get("decisionRequest") != "evaluate_assignment_observation":
        findings.add("assignment_decision_request_invalid")
    lens = packet.get("lens")
    if lens not in {"safety", "architecture"}:
        findings.add("invalid_lens")
    subject = packet.get("subject", {})
    if not _subject_valid(subject):
        findings.add("exact_subject_invalid")

    catalog_binding = packet.get("catalog")
    if not _ref_digest(catalog_binding):
        findings.add("assignment_catalog_binding_invalid")
    if not trusted_catalog or catalog_binding != trusted_catalog:
        findings.add("assignment_catalog_not_trusted")

    baseline = packet.get("baseline", {}) if isinstance(packet.get("baseline"), dict) else {}
    if not _ref(baseline.get("ref")) or not _digest(baseline.get("digest")):
        findings.add("baseline_binding_invalid")
    if baseline.get("decision") not in {"baseline_competence_ready", "baseline_competence_limited"}:
        findings.add("baseline_not_ready")
    if baseline.get("lens") != lens:
        findings.add("baseline_lens_mismatch")

    runtime = packet.get("runtime", {}) if isinstance(packet.get("runtime"), dict) else {}
    for name in ("identityRef", "identityObserverRef", "profileRef"):
        if not _ref(runtime.get(name)):
            findings.add(f"runtime_{name}_missing")
    if not _digest(runtime.get("profileDigest")):
        findings.add("runtime_profileDigest_invalid")
    expected_profile = (trusted_profiles or {}).get(str(lens))
    if not expected_profile or runtime.get("profileRef") != expected_profile.get("ref") or runtime.get("profileDigest") != expected_profile.get("digest"):
        findings.add("runtime_profile_lens_binding_mismatch")
    if not _string_list_valid(runtime.get("identityEvidenceRefs"), minimum=1):
        findings.add("runtime_identity_evidence_missing")
    if runtime.get("identityObserverRef") == runtime.get("identityRef"):
        findings.add("runtime_identity_self_observed")

    provenance = packet.get("provenance", {}) if isinstance(packet.get("provenance"), dict) else {}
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

    bindings = packet.get("bindings", {}) if isinstance(packet.get("bindings"), dict) else {}
    for name in ("promptContract", "sourceSet", "harness", "dataset"):
        if not _ref_digest(bindings.get(name)):
            findings.add(f"assignment_{name}_binding_invalid")
    if not _ref(bindings.get("modelRef")):
        findings.add("assignment_model_binding_invalid")

    raw_signals = packet.get("impactSignals")
    signals = set(raw_signals) if isinstance(raw_signals, list) and all(isinstance(item, str) for item in raw_signals) else set()
    if not isinstance(raw_signals, list) or len(signals) != len(raw_signals):
        findings.add("impact_signals_invalid")
    catalog_items = catalog.get("objectives", []) if isinstance(catalog, dict) else []
    known_signals = {
        signal
        for item in catalog_items if isinstance(item, dict)
        for signal in item.get("activation", []) if signal != "always"
    }
    unknown_signals = signals - known_signals
    if unknown_signals:
        findings.add("impact_signals_unknown")
    required = _required_objectives(catalog, str(lens), signals)
    if not required:
        findings.add("catalog_or_required_objectives_invalid")
    executions = packet.get("objectiveExecutions", [])
    by_id: dict[str, dict[str, Any]] = {}
    for item in executions if isinstance(executions, list) else []:
        objective_id = item.get("objectiveId") if isinstance(item, dict) else None
        prefix = "SAFE-" if lens == "safety" else "ARCH-"
        if (
            not isinstance(item, dict)
            or not isinstance(objective_id, str)
            or not objective_id.startswith(prefix)
            or len(objective_id) != len(prefix) + 3
            or not objective_id[-3:].isdigit()
            or objective_id in by_id
        ):
            findings.add("duplicate_or_invalid_objective_execution")
            continue
        by_id[objective_id] = item
    for objective_id, definition in required.items():
        item = by_id.get(objective_id)
        if not item:
            findings.add(f"{objective_id}_execution_missing")
            continue
        methods = item.get("methods")
        if not _string_list_valid(methods, minimum=1, allowed=METHODS) or not set(
            definition.get("requiredMethods", [])
        ).issubset(set(methods)):
            findings.add(f"{objective_id}_performed_methods_incomplete")
        if not all(isinstance(item.get(name), str) and item.get(name).strip() for name in ("depth", "coverage", "scenarioSummary")):
            findings.add(f"{objective_id}_method_depth_or_coverage_missing")
        if (
            not _string_list_valid(item.get("scenarioRefs"), minimum=1)
            or not _string_list_valid(item.get("evidenceRefs"), minimum=1)
            or not _ref(item.get("observedResultRef"))
        ):
            findings.add(f"{objective_id}_execution_evidence_missing")
        if item.get("result") not in {"satisfied", "limited"}:
            findings.add(f"{objective_id}_execution_not_satisfied")
        if item.get("result") == "limited" and not _string_list_valid(item.get("limitationIds"), minimum=1):
            findings.add(f"{objective_id}_limitation_unbound")

    relation = packet.get("relationship", {}) if isinstance(packet.get("relationship"), dict) else {}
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
    if not _ref(relation.get("observerRef")) or not _string_list_valid(relation.get("evidenceRefs"), minimum=1):
        findings.add("relationship_observation_missing")
    if relation.get("observerRef") == runtime.get("identityRef"):
        findings.add("relationship_self_observed")

    freshness = packet.get("freshness", {}) if isinstance(packet.get("freshness"), dict) else {}
    if freshness.get("state") != "current":
        findings.add("assignment_not_current")
    if not _current_interval(freshness.get("observedAt"), freshness.get("validUntil"), observed_at):
        findings.add("assignment_calendar_validity_invalid")

    if disqualifiers:
        return _result(kind, "assignment_disqualified", disqualifiers | findings)
    if findings:
        return _result(kind, "assignment_evidence_insufficient", findings)
    limited = baseline.get("decision") == "baseline_competence_limited" or any(
        item.get("result") == "limited" for item in by_id.values()
    )
    decision = "assignment_evidence_limited" if limited else "assignment_evidence_ready"
    return _result(kind, decision, {"assignment_execution_structurally_admissible"})


def _evaluate_pair(
    packet: Any,
    *,
    observed_at: str | None = None,
    resolved_observations: dict[str, dict[str, Any]] | None = None,
) -> dict[str, Any]:
    kind = "reviewer-pair-admission-evaluation/v1"
    if not isinstance(packet, dict) or packet.get("kind") != "reviewer-pair-admission/v1":
        return _result(kind, "invalid_packet", {"invalid_pair_packet"})
    shape_findings = _object_shape(packet, PAIR_KEYS)
    _add_shape(shape_findings, "subject", packet.get("subject"), {"commit", "tree", "policyDigest", "evidenceBundleDigest"})
    _add_shape(shape_findings, "observations", packet.get("observations"), {"safety", "architecture"})
    observations_shape = packet.get("observations", {}) if isinstance(packet.get("observations"), dict) else {}
    for lens in ("safety", "architecture"):
        _add_shape(
            shape_findings,
            f"observations_{lens}",
            observations_shape.get(lens),
            {"ref", "digest", "decision", "subject", "runtimeIdentityRef", "taskRef", "dispatchRef"},
        )
        item = observations_shape.get(lens, {}) if isinstance(observations_shape.get(lens), dict) else {}
        _add_shape(
            shape_findings,
            f"observations_{lens}_subject",
            item.get("subject"),
            {"commit", "tree", "policyDigest", "evidenceBundleDigest"},
        )
    _add_shape(shape_findings, "pairCorrelations", packet.get("pairCorrelations"), AXES)
    correlations_shape = packet.get("pairCorrelations", {}) if isinstance(packet.get("pairCorrelations"), dict) else {}
    for axis in AXES:
        _add_shape(shape_findings, f"pairCorrelations_{axis}", correlations_shape.get(axis), {"state", "evidenceRefs", "limitationIds"})
        item = correlations_shape.get(axis, {}) if isinstance(correlations_shape.get(axis), dict) else {}
        _add_string_list(shape_findings, f"pairCorrelations_{axis}_evidenceRefs", item.get("evidenceRefs"))
        _add_string_list(shape_findings, f"pairCorrelations_{axis}_limitationIds", item.get("limitationIds"))
    _add_shape(
        shape_findings,
        "authorityPolicy",
        packet.get("authorityPolicy"),
        {"status", "ownerRef", "ref", "version", "digest", "trustedRootRef", "evidenceRefs"},
    )
    _add_shape(
        shape_findings,
        "issuerDelegation",
        packet.get("issuerDelegation"),
        {
            "status", "ref", "delegatorRef", "issuerRef", "permittedLenses",
            "validFrom", "validUntil", "candidateScopeRef", "evidenceRefs",
        },
    )
    delegation_shape = packet.get("issuerDelegation", {}) if isinstance(packet.get("issuerDelegation"), dict) else {}
    policy_shape = packet.get("authorityPolicy", {}) if isinstance(packet.get("authorityPolicy"), dict) else {}
    _add_string_list(shape_findings, "authorityPolicy_evidenceRefs", policy_shape.get("evidenceRefs"))
    _add_string_list(
        shape_findings,
        "issuerDelegation_permittedLenses",
        delegation_shape.get("permittedLenses"),
        allowed={"safety", "architecture"},
    )
    _add_string_list(shape_findings, "issuerDelegation_evidenceRefs", delegation_shape.get("evidenceRefs"))
    if not isinstance(delegation_shape.get("permittedLenses"), list):
        shape_findings.add("issuerDelegation_permittedLenses_invalid_type")
    if not isinstance(delegation_shape.get("evidenceRefs"), list):
        shape_findings.add("issuerDelegation_evidenceRefs_invalid_type")
    if not _ref(packet.get("implementationOwnerRef")):
        shape_findings.add("implementation_owner_ref_invalid")
    if packet.get("decisionRequest") != "evaluate_reviewer_pair_admission":
        shape_findings.add("pair_decision_request_invalid")
    subject = packet.get("subject", {})
    if not _subject_valid(subject):
        shape_findings.add("exact_subject_invalid")
    if shape_findings:
        return _result(kind, "invalid_packet", shape_findings)

    observations = packet.get("observations", {}) if isinstance(packet.get("observations"), dict) else {}
    safety = observations.get("safety", {}) if isinstance(observations.get("safety"), dict) else {}
    architecture = observations.get("architecture", {}) if isinstance(observations.get("architecture"), dict) else {}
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
        resolved = (resolved_observations or {}).get(lens)
        if not resolved:
            findings.add(f"{lens}_assignment_resolution_missing")
        else:
            if resolved.get("lens") != lens:
                findings.add(f"{lens}_resolved_lens_mismatch")
            for name in ("ref", "digest", "decision", "subject", "runtimeIdentityRef", "taskRef", "dispatchRef"):
                if resolved.get(name) != item.get(name):
                    findings.add(f"{lens}_resolved_{name}_mismatch")
    if findings:
        return _result(kind, "require_assignment_observation", findings)

    duplicate_fields = {
        name for name in ("runtimeIdentityRef", "taskRef", "dispatchRef")
        if safety.get(name) == architecture.get(name)
    }
    if duplicate_fields:
        return _result(kind, "require_distinct_reviewer_runtimes", {f"reviewer_{name}_reused" for name in duplicate_fields})

    correlations = packet.get("pairCorrelations", {}) if isinstance(packet.get("pairCorrelations"), dict) else {}
    correlation_findings: set[str] = set()
    limitation_count = 0
    for axis in AXES:
        item = correlations.get(axis, {}) if isinstance(correlations.get(axis), dict) else {}
        state = item.get("state")
        if state not in {"distinct", "partially_shared", "shared"}:
            correlation_findings.add(f"{axis}_pair_correlation_unknown")
        if not _string_list_valid(item.get("evidenceRefs"), minimum=1):
            correlation_findings.add(f"{axis}_pair_correlation_evidence_missing")
        if state in {"partially_shared", "shared"}:
            if not _string_list_valid(item.get("limitationIds"), minimum=1):
                correlation_findings.add(f"{axis}_pair_correlation_limitation_missing")
            limitation_count += len(item.get("limitationIds", [])) if isinstance(item.get("limitationIds"), list) else 0
    if correlation_findings:
        return _result(kind, "require_pair_correlation_evidence", correlation_findings)

    implementation_owner = packet.get("implementationOwnerRef")
    policy = packet.get("authorityPolicy", {}) if isinstance(packet.get("authorityPolicy"), dict) else {}
    delegation = packet.get("issuerDelegation", {}) if isinstance(packet.get("issuerDelegation"), dict) else {}
    authority_findings: set[str] = set()
    if policy.get("status") != "current" or not _ref(policy.get("ownerRef")):
        authority_findings.add("external_authority_policy_not_current")
    if not _ref_digest({"ref": policy.get("ref"), "digest": policy.get("digest")}):
        authority_findings.add("external_authority_policy_binding_invalid")
    if policy.get("digest") != subject.get("policyDigest"):
        authority_findings.add("external_authority_policy_subject_mismatch")
    if not _ref(policy.get("version")) or not _ref(policy.get("trustedRootRef")) or not _string_list_valid(
        policy.get("evidenceRefs"), minimum=1
    ):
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
    if delegation.get("issuerRef") in {implementation_owner, safety.get("runtimeIdentityRef"), architecture.get("runtimeIdentityRef")}:
        authority_findings.add("issuer_role_conflict")
    permitted_lenses = delegation.get("permittedLenses")
    if not isinstance(permitted_lenses, list) or set(permitted_lenses) != {"safety", "architecture"}:
        authority_findings.add("issuer_lens_scope_incomplete")
    if delegation.get("candidateScopeRef") != canonical_candidate_scope(subject):
        authority_findings.add("issuer_candidate_scope_mismatch")
    if not _current_interval(delegation.get("validFrom"), delegation.get("validUntil"), observed_at):
        authority_findings.add("issuer_delegation_calendar_validity_invalid")
    if not _string_list_valid(delegation.get("evidenceRefs"), minimum=1):
        authority_findings.add("issuer_delegation_evidence_missing")
    if authority_findings:
        return _result(kind, "require_external_issuer_authority", authority_findings)

    result_findings = {"reviewer_pair_structurally_admissible"}
    if limitation_count or any(item.get("decision") == "assignment_evidence_limited" for item in (safety, architecture)):
        result_findings.add("retained_limitations_require_issuer_narrowing")
    return _result(kind, "ready_for_eligibility_issuance", result_findings)


def evaluate_baseline(packet: Any, observed_at: str | None = None) -> dict[str, Any]:
    try:
        return _evaluate_baseline(packet, observed_at)
    except (AttributeError, KeyError, TypeError, ValueError):
        return _result(
            "reviewer-baseline-competence-evaluation/v1",
            "baseline_competence_insufficient",
            {"malformed_nested_packet"},
        )


def evaluate_assignment(
    packet: Any,
    catalog: Any,
    *,
    observed_at: str | None = None,
    trusted_catalog: dict[str, str] | None = None,
    trusted_profiles: dict[str, dict[str, str]] | None = None,
) -> dict[str, Any]:
    try:
        return _evaluate_assignment(
            packet,
            catalog,
            observed_at=observed_at,
            trusted_catalog=trusted_catalog,
            trusted_profiles=trusted_profiles,
        )
    except (AttributeError, KeyError, TypeError, ValueError):
        return _result(
            "reviewer-assignment-observation-evaluation/v1",
            "assignment_evidence_insufficient",
            {"malformed_nested_packet"},
        )


def evaluate_pair(
    packet: Any,
    *,
    observed_at: str | None = None,
    resolved_observations: dict[str, dict[str, Any]] | None = None,
) -> dict[str, Any]:
    try:
        return _evaluate_pair(packet, observed_at=observed_at, resolved_observations=resolved_observations)
    except (AttributeError, KeyError, TypeError, ValueError):
        return _result("reviewer-pair-admission-evaluation/v1", "invalid_packet", {"malformed_nested_packet"})
