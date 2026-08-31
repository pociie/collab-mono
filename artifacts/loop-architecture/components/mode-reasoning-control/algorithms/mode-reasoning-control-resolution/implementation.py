"""Resolve the lifecycle action for a selected mode reasoning envelope."""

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
BOUNDARIES = {
    "route_resolution",
    "pre_execution",
    "material_change",
    "topology_transition",
    "recovery",
    "pre_aggregation",
    "post_execution",
}
ENVELOPE_STATES = {"absent", "eligible", "stale", "superseded", "incompatible"}
MATERIAL_CHANGES = {
    "objective_revision",
    "selected_mode",
    "mode_state",
    "target_scope",
    "rubric_binding",
    "artifact_binding",
    "requirement_scope",
    "phase_contract",
    "context_projection",
    "topology_only",
    "observation_only",
}
INVALIDATING_CHANGES = {
    "objective_revision",
    "selected_mode",
    "mode_state",
    "target_scope",
    "rubric_binding",
    "artifact_binding",
    "requirement_scope",
    "phase_contract",
    "context_projection",
}
META_LOOP_REF = "artifacts/agent-loop/meta/mode-aware-prompt-assistance/loop.yaml"
PROFILE_POLICY_REF = "artifacts/agent-loop/meta/mode-aware-prompt-assistance/vocabularies/mode-reasoning-profile-policy.json"
ENVELOPE_CONTRACT_REF = "artifacts/agent-loop/meta/mode-aware-prompt-assistance/schemas/mode-reasoning-envelope.schema.json"
RUBRIC_REF = "artifacts/agent-loop/meta/mode-aware-prompt-assistance/vocabularies/mode-reasoning-rubric-policy.json"


def _sha256(value):
    canonical = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def _non_empty_string(value, name):
    if not isinstance(value, str) or not value:
        raise ValueError(f"{name} must be a non-empty string")
    return value


def _changes(value):
    if not isinstance(value, list) or any(item not in MATERIAL_CHANGES for item in value):
        raise ValueError("materialChanges contains an unsupported value")
    if len(value) != len(set(value)):
        raise ValueError("materialChanges must not contain duplicates")
    return set(value)


def _base(payload, route, selected_mode, status, action, invoke, disposition, reasons, blockers):
    return {
        "kind": "mode-reasoning-control-decision/v1",
        "requestRevision": payload["requestRevision"],
        "routeDecisionSha256": _sha256(route),
        "status": status,
        "selectedMode": selected_mode,
        "targetScope": payload["targetScope"],
        "boundary": payload["boundary"],
        "action": action,
        "invokeMetaLoop": invoke,
        "envelopeDisposition": disposition,
        "metaLoopRef": META_LOOP_REF,
        "profilePolicyRef": PROFILE_POLICY_REF,
        "envelopeContractRef": ENVELOPE_CONTRACT_REF,
        "reasoningRubricRef": RUBRIC_REF,
        "consumerRef": payload["consumerRef"],
        "runtimeSelectionOwnerRef": payload["runtimeSelectionOwnerRef"],
        "advisoryBudgetOnly": True,
        "privateReasoningRequired": False,
        "reasonCodes": sorted(reasons),
        "blockers": sorted(blockers),
        "authorityEffect": "none",
    }


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    if payload.get("kind") != "mode-reasoning-control-request/v1":
        raise ValueError("kind must be mode-reasoning-control-request/v1")
    revision = _non_empty_string(payload.get("requestRevision"), "requestRevision")
    _non_empty_string(payload.get("modeStateRevision"), "modeStateRevision")
    _non_empty_string(payload.get("consumerRef"), "consumerRef")
    _non_empty_string(payload.get("runtimeSelectionOwnerRef"), "runtimeSelectionOwnerRef")
    target_scope = payload.get("targetScope")
    if target_scope not in {"effective_primary", "segment"}:
        raise ValueError("targetScope must be effective_primary or segment")
    boundary = payload.get("boundary")
    if boundary not in BOUNDARIES:
        raise ValueError("boundary is unsupported")
    changes = _changes(payload.get("materialChanges"))
    if boundary in {"material_change", "topology_transition"} and not changes:
        raise ValueError("a change boundary requires materialChanges")
    if boundary not in {"material_change", "topology_transition"} and changes:
        raise ValueError("materialChanges are only valid at change boundaries")

    route = payload.get("routeDecision")
    if not isinstance(route, dict) or route.get("kind") != "six-mode-route-decision/v1":
        raise ValueError("routeDecision kind is unsupported")
    if route.get("requestRevision") != revision:
        raise ValueError("routeDecision revision does not match the request")
    if route.get("authorityEffect") != "none":
        raise ValueError("routeDecision must be authority-neutral")
    route_status = route.get("status")
    if route_status not in {"selected", "require_context", "no_eligible_mode"}:
        raise ValueError("routeDecision status is unsupported")

    envelope = payload.get("envelope")
    if not isinstance(envelope, dict) or envelope.get("state") not in ENVELOPE_STATES:
        raise ValueError("envelope state is unsupported")
    envelope_state = envelope["state"]
    envelope_mode = envelope.get("modeId")
    envelope_revision = envelope.get("modeStateRevision")
    if envelope_state == "absent":
        if envelope_mode is not None or envelope_revision is not None:
            raise ValueError("an absent envelope cannot carry mode or revision")
    elif envelope_mode not in MODES or not isinstance(envelope_revision, str) or not envelope_revision:
        raise ValueError("a present envelope requires a valid mode and revision")

    if route_status != "selected":
        if envelope_state != "absent":
            raise ValueError("a held route cannot carry a reasoning envelope")
        reasons = ["route_not_selected"]
        blockers = sorted(set(route.get("blockers", [])) | set(route.get("missingFacts", [])) | set(route.get("conflictingFacts", [])))
        return _base(payload, route, None, "no_envelope", "none", False, "not_applicable", reasons, blockers)

    if any(route.get(field) for field in ("blockers", "missingFacts", "conflictingFacts")):
        raise ValueError("a selected route cannot retain blockers missing facts or conflicts")
    continuity = route.get("continuityDecision")
    if not isinstance(continuity, dict):
        raise ValueError("routeDecision continuityDecision must be an object")
    selected_mode = continuity.get("effectivePrimaryMode") if target_scope == "effective_primary" else continuity.get("segmentMode")
    if selected_mode not in MODES:
        raise ValueError("the requested route scope does not resolve to a six-mode id")
    if route.get("selectedMode") != continuity.get("effectivePrimaryMode"):
        raise ValueError("routeDecision selectedMode must match the effective primary mode")

    mode_revision = payload["modeStateRevision"]
    if envelope_state == "incompatible":
        return _base(payload, route, selected_mode, "incompatible", "hold", False, "blocked", ["prior_envelope_incompatible"], ["reasoning_envelope_incompatible"])
    if envelope_state != "absent" and (envelope_mode != selected_mode or envelope_revision != mode_revision):
        if boundary in {"route_resolution", "material_change", "topology_transition", "recovery"}:
            return _base(payload, route, selected_mode, "eligible_report_only", "supersede_envelope", True, "supersede", ["route_or_mode_state_changed"], [])
        return _base(payload, route, selected_mode, "require_context", "hold", False, "blocked", ["envelope_binding_mismatch"], ["current_mode_reasoning_envelope_required"])

    if boundary == "pre_aggregation" and selected_mode != "orchestration":
        return _base(payload, route, selected_mode, "incompatible", "hold", False, "blocked", ["aggregation_boundary_requires_orchestration"], ["boundary_mode_incompatible"])
    if boundary == "topology_transition" and selected_mode not in {"single_task", "loop", "orchestration"}:
        return _base(payload, route, selected_mode, "incompatible", "hold", False, "blocked", ["topology_transition_requires_execution_topology_mode"], ["boundary_mode_incompatible"])
    if boundary == "recovery" and selected_mode not in {"loop", "orchestration", "session_control"}:
        return _base(payload, route, selected_mode, "incompatible", "hold", False, "blocked", ["recovery_boundary_requires_stateful_mode"], ["boundary_mode_incompatible"])

    if envelope_state == "absent":
        if boundary in {"route_resolution", "material_change", "topology_transition", "recovery"}:
            return _base(payload, route, selected_mode, "eligible_report_only", "create_envelope", True, "absent", ["selected_mode_requires_envelope"], [])
        return _base(payload, route, selected_mode, "require_context", "hold", False, "blocked", ["execution_boundary_missing_envelope"], ["current_mode_reasoning_envelope_required"])

    if envelope_state in {"stale", "superseded"}:
        if boundary in {"route_resolution", "material_change", "topology_transition", "recovery"}:
            return _base(payload, route, selected_mode, "eligible_report_only", "supersede_envelope", True, "supersede", ["prior_envelope_not_current"], [])
        return _base(payload, route, selected_mode, "require_context", "hold", False, "blocked", ["execution_boundary_stale_envelope"], ["current_mode_reasoning_envelope_required"])

    if boundary == "post_execution":
        return _base(payload, route, selected_mode, "eligible_report_only", "observe_envelope_outcome", True, "observe", ["join_observable_outcome"], [])
    if boundary == "topology_transition":
        return _base(payload, route, selected_mode, "eligible_report_only", "supersede_envelope", True, "supersede", ["topology_transition_refreshes_execution_obligations"], [])
    if boundary == "recovery":
        return _base(payload, route, selected_mode, "eligible_report_only", "supersede_envelope", True, "supersede", ["recovery_refreshes_stateful_obligations"], [])
    if boundary == "material_change" and changes & INVALIDATING_CHANGES:
        return _base(payload, route, selected_mode, "eligible_report_only", "supersede_envelope", True, "supersede", ["material_change_invalidates_envelope"], [])
    if boundary == "material_change":
        return _base(payload, route, selected_mode, "eligible_report_only", "use_envelope", False, "current", ["non_semantic_change_preserves_envelope"], [])
    return _base(payload, route, selected_mode, "eligible_report_only", "use_envelope", False, "current", ["current_envelope_matches_route"], [])
