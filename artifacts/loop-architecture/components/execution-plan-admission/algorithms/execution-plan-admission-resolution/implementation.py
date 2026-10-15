"""Resolve exact plan and active-phase admission after six-mode routing."""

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
PLAN_MODES = {"loop", "orchestration"}
LOOP_EVIDENCE = ["phase_completion_contract", "plan_execution_receipt"]
ORCHESTRATION_EVIDENCE = LOOP_EVIDENCE + [
    "phase_domain_expertise",
    "agent_architecture_selection",
    "agent_swarm_selection",
    "agent_swarm_operation_receipt",
    "contribution_artifact_ledger",
    "independent_validation",
    "aggregation",
    "resource_settlement",
]


def _sha256(value):
    canonical = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def _validate_route(payload):
    revision = payload.get("requestRevision")
    if not isinstance(revision, str) or not revision:
        raise ValueError("requestRevision must be a non-empty string")
    mode = payload.get("selectedMode")
    if mode not in MODES:
        raise ValueError("selectedMode must be a six-mode id")
    target_scope = payload.get("targetScope")
    if target_scope not in {"effective_primary", "segment"}:
        raise ValueError("targetScope must be effective_primary or segment")
    route = payload.get("routeDecision")
    if not isinstance(route, dict) or route.get("kind") != "six-mode-route-decision/v1":
        raise ValueError("routeDecision kind is unsupported")
    if route.get("requestRevision") != revision:
        raise ValueError("routeDecision revision does not match the admission request")
    if route.get("status") != "selected" or route.get("authorityEffect") != "none":
        raise ValueError("routeDecision must be selected and authority-neutral")
    if any(route.get(field) for field in ("blockers", "missingFacts", "conflictingFacts")):
        raise ValueError("routeDecision must not retain blockers missing facts or conflicts")
    continuity = route.get("continuityDecision")
    architecture = route.get("architectureSelection")
    if not isinstance(continuity, dict) or not isinstance(architecture, dict):
        raise ValueError("routeDecision continuity and Architecture selection are required")
    scoped_mode = (
        continuity.get("effectivePrimaryMode")
        if target_scope == "effective_primary"
        else continuity.get("segmentMode")
    )
    if scoped_mode != mode:
        raise ValueError("selectedMode does not match the requested route scope")
    if route.get("selectedMode") != continuity.get("effectivePrimaryMode"):
        raise ValueError("routeDecision selectedMode must match its effective primary mode")
    if architecture.get("effectivePrimaryMode") != continuity.get("effectivePrimaryMode"):
        raise ValueError("routeDecision Architecture primary scope is inconsistent")
    if architecture.get("segmentMode") != continuity.get("segmentMode"):
        raise ValueError("routeDecision Architecture segment scope is inconsistent")
    return revision, mode, target_scope, route


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    revision, mode, target_scope, route = _validate_route(payload)
    binding = payload.get("planBinding")
    required = mode in PLAN_MODES
    blockers = []
    reasons = []
    plan_ref = None
    plan_digest = None
    phase_ref = None
    phase_digest = None
    binding_digest = None

    if not required:
        reasons.append("selected_mode_does_not_require_plan_admission")
        if binding is not None:
            raise ValueError("planBinding must be null when plan admission is not required")
        status = "not_required"
        downstream = []
    else:
        reasons.append("selected_mode_requires_plan_and_active_phase")
        downstream = ORCHESTRATION_EVIDENCE if mode == "orchestration" else LOOP_EVIDENCE
        if not isinstance(binding, dict):
            blockers.append("plan_binding_missing")
        else:
            selected = binding.get("selectedPlan")
            entry = binding.get("phaseEntry")
            readiness = binding.get("readinessReview")
            if not all(isinstance(value, dict) for value in (selected, entry, readiness)):
                raise ValueError("planBinding requires selectedPlan phaseEntry and readinessReview")
            plan_ref = selected.get("planRef")
            plan_digest = selected.get("planDigest")
            phase_ref = selected.get("activePhaseRef")
            phase_digest = selected.get("activePhaseDigest")
            exact_pairs = (
                (entry.get("requestRevision"), revision, "phase_entry_request_revision_stale"),
                (readiness.get("requestRevision"), revision, "readiness_request_revision_stale"),
                (entry.get("selectedMode"), mode, "phase_entry_mode_mismatch"),
                (readiness.get("selectedMode"), mode, "readiness_mode_mismatch"),
                (entry.get("planRef"), plan_ref, "phase_entry_plan_ref_mismatch"),
                (readiness.get("planRef"), plan_ref, "readiness_plan_ref_mismatch"),
                (entry.get("planDigest"), plan_digest, "phase_entry_plan_digest_stale"),
                (readiness.get("planDigest"), plan_digest, "readiness_plan_digest_stale"),
                (entry.get("phaseRef"), phase_ref, "phase_entry_phase_ref_mismatch"),
                (readiness.get("activePhaseRef"), phase_ref, "readiness_phase_ref_mismatch"),
                (entry.get("phaseDigest"), phase_digest, "phase_entry_phase_digest_stale"),
                (readiness.get("activePhaseDigest"), phase_digest, "readiness_phase_digest_stale"),
            )
            blockers.extend(code for observed, expected, code in exact_pairs if observed != expected)
            if entry.get("decision") != "execute_now":
                blockers.append("phase_entry_not_executable")
            if readiness.get("status") not in {"ready", "ready_with_warnings"}:
                blockers.append("plan_readiness_not_ready")
            if readiness.get("blockers"):
                blockers.append("plan_readiness_has_blockers")
            if readiness.get("unresolvedFields"):
                blockers.append("plan_readiness_has_unresolved_fields")
            if not isinstance(entry.get("phaseGeneration"), int) or isinstance(
                entry.get("phaseGeneration"), bool
            ) or entry.get("phaseGeneration") < 1:
                raise ValueError("phaseEntry phaseGeneration must be a positive integer")
            binding_digest = _sha256(binding)
            reasons.append("plan_phase_and_readiness_evidence_compared")
        status = "hold" if blockers else "ready"
        if mode == "orchestration":
            reasons.append("orchestration_requires_swarm_operation_evidence_downstream")

    return {
        "kind": "execution-plan-admission-decision/v1",
        "requestRevision": revision,
        "selectedMode": mode,
        "targetScope": target_scope,
        "routeDecisionSha256": _sha256(route),
        "status": status,
        "planRequired": required,
        "planBindingSha256": binding_digest,
        "planRef": plan_ref,
        "planDigest": plan_digest,
        "phaseRef": phase_ref,
        "phaseDigest": phase_digest,
        "requiredDownstreamEvidence": sorted(downstream),
        "reasonCodes": sorted(reasons),
        "blockers": sorted(set(blockers)),
        "authorityEffect": "none",
    }
