"""Bind one routed scope to a selected Subject topology without control-plane collapse."""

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
TOPOLOGY_REQUIREMENTS = {"none", "architecture_only", "architecture_and_swarm"}
SCOPE_KINDS = ("coverage", "ambient", "controller")
SCOPE_STATES = {"present", "not_present", "unknown"}


def _canonical_sha256(value):
    canonical = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def _non_empty(value, name):
    if not isinstance(value, str) or not value:
        raise ValueError(f"{name} must be a non-empty string")
    return value


def _digest(value, name):
    if (
        not isinstance(value, str)
        or not value.startswith("sha256:")
        or len(value) != 71
        or any(character not in "0123456789abcdef" for character in value[7:])
    ):
        raise ValueError(f"{name} must be a sha256 digest")
    return value


def _nullable_digest(value, name):
    return None if value is None else _digest(value, name)


def _scope(raw, expected_kind):
    if not isinstance(raw, dict):
        raise ValueError(f"{expected_kind} scope must be an object")
    if raw.get("scopeKind") != expected_kind:
        raise ValueError(f"expected exactly one {expected_kind} scope")
    state = raw.get("state")
    if state not in SCOPE_STATES:
        raise ValueError(f"{expected_kind} scope state is unsupported")
    scope_id = raw.get("scopeId")
    ref = raw.get("ref")
    digest = raw.get("digest")
    if state == "present":
        _non_empty(scope_id, f"{expected_kind} scopeId")
        _non_empty(ref, f"{expected_kind} ref")
        _digest(digest, f"{expected_kind} digest")
    elif any(value is not None for value in (scope_id, ref, digest)):
        raise ValueError(f"{expected_kind} non-present scope cannot carry identity")
    return {
        "scopeKind": expected_kind,
        "scopeId": scope_id,
        "state": state,
        "ref": ref,
        "digest": digest,
        "disposition": {
            "coverage": "coverage_stimulus_only",
            "ambient": "context_only",
            "controller": "control_plane_only",
        }[expected_kind],
        "countedAsSubjectOperation": False,
    }


def _selected_subject(raw, requirement, selection):
    if not isinstance(raw, dict):
        raise ValueError("selectedSubjectTopology must be an object")
    result = {
        "scopeId": _non_empty(raw.get("scopeId"), "selectedSubjectTopology.scopeId"),
        "bindingRef": _non_empty(raw.get("bindingRef"), "selectedSubjectTopology.bindingRef"),
        "bindingDigest": _digest(
            raw.get("bindingDigest"), "selectedSubjectTopology.bindingDigest"
        ),
        "workflowPatternId": _non_empty(
            raw.get("workflowPatternId"), "selectedSubjectTopology.workflowPatternId"
        ),
        "workflowPatternRef": _non_empty(
            raw.get("workflowPatternRef"), "selectedSubjectTopology.workflowPatternRef"
        ),
        "workflowPatternDigest": _digest(
            raw.get("workflowPatternDigest"),
            "selectedSubjectTopology.workflowPatternDigest",
        ),
        "agentArchitectureRef": _non_empty(
            raw.get("agentArchitectureRef"),
            "selectedSubjectTopology.agentArchitectureRef",
        ),
        "agentArchitectureDigest": _digest(
            raw.get("agentArchitectureDigest"),
            "selectedSubjectTopology.agentArchitectureDigest",
        ),
        "agentSwarmRef": raw.get("agentSwarmRef"),
        "agentSwarmDigest": _nullable_digest(
            raw.get("agentSwarmDigest"), "selectedSubjectTopology.agentSwarmDigest"
        ),
        "coordinationPolicyRef": _non_empty(
            raw.get("coordinationPolicyRef"),
            "selectedSubjectTopology.coordinationPolicyRef",
        ),
        "coordinationPolicyDigest": _digest(
            raw.get("coordinationPolicyDigest"),
            "selectedSubjectTopology.coordinationPolicyDigest",
        ),
    }
    if result["workflowPatternId"] != selection.get("workflowPatternId"):
        raise ValueError("selected Subject workflow pattern does not match topology selection")
    if result["coordinationPolicyRef"] != selection.get("coordinationPolicyRef"):
        raise ValueError("selected Subject coordination policy does not match topology selection")
    if result["agentArchitectureRef"] != selection.get("selectedAgentArchitectureRef"):
        raise ValueError("selected Subject Architecture does not match topology selection")
    if result["agentSwarmRef"] != selection.get("selectedAgentSwarmRef"):
        raise ValueError("selected Subject Swarm does not match topology selection")
    if requirement == "architecture_only" and any(
        value is not None for value in (result["agentSwarmRef"], result["agentSwarmDigest"])
    ):
        raise ValueError("Architecture-only Subject topology cannot carry a Swarm")
    if requirement == "architecture_and_swarm":
        _non_empty(result["agentSwarmRef"], "selectedSubjectTopology.agentSwarmRef")
        _digest(result["agentSwarmDigest"], "selectedSubjectTopology.agentSwarmDigest")
    return result


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    revision = _non_empty(payload.get("requestRevision"), "requestRevision")
    target_scope = payload.get("targetScope")
    if target_scope not in {"effective_primary", "segment"}:
        raise ValueError("targetScope must be effective_primary or segment")
    if not isinstance(payload.get("coverageEvidenceRequired"), bool):
        raise ValueError("coverageEvidenceRequired must be boolean")
    if not isinstance(payload.get("ambientTopologyRequired"), bool):
        raise ValueError("ambientTopologyRequired must be boolean")

    route = payload.get("routeDecision")
    if not isinstance(route, dict) or route.get("kind") != "six-mode-route-decision/v1":
        raise ValueError("routeDecision kind is unsupported")
    if route.get("requestRevision") != revision:
        raise ValueError("routeDecision revision does not match the binding request")
    if route.get("status") != "selected" or route.get("authorityEffect") != "none":
        raise ValueError("routeDecision must be selected and authority-neutral")
    if any(route.get(field) for field in ("blockers", "missingFacts", "conflictingFacts")):
        raise ValueError("routeDecision must not retain unresolved facts")
    continuity = route.get("continuityDecision")
    if not isinstance(continuity, dict):
        raise ValueError("routeDecision continuityDecision must be an object")
    effective_primary = continuity.get("effectivePrimaryMode")
    segment = continuity.get("segmentMode")
    if effective_primary not in MODES or (segment is not None and segment not in MODES):
        raise ValueError("routeDecision continuity modes are unsupported")
    if route.get("selectedMode") != effective_primary:
        raise ValueError("routeDecision selectedMode must match effectivePrimaryMode")
    scoped_mode = effective_primary if target_scope == "effective_primary" else segment
    if scoped_mode not in MODES:
        raise ValueError("targetScope does not resolve to a mode")

    requirement_decision = payload.get("topologyRequirementDecision")
    if (
        not isinstance(requirement_decision, dict)
        or requirement_decision.get("kind")
        != "execution-topology-requirement-decision/v1"
    ):
        raise ValueError("topologyRequirementDecision kind is unsupported")
    if (
        requirement_decision.get("requestRevision") != revision
        or requirement_decision.get("selectedMode") != scoped_mode
        or requirement_decision.get("targetScope") != target_scope
    ):
        raise ValueError("topologyRequirementDecision does not match the routed scope")
    if requirement_decision.get("authorityEffect") != "none":
        raise ValueError("topologyRequirementDecision must be authority-neutral")
    requirement = requirement_decision.get("topologyRequirement")
    if requirement not in TOPOLOGY_REQUIREMENTS:
        raise ValueError("topologyRequirementDecision requirement is unsupported")
    requirement_status = requirement_decision.get("status")
    requirement_blockers = requirement_decision.get("blockers")
    if requirement_status not in {"selected", "hold"}:
        raise ValueError("topologyRequirementDecision status is unsupported")
    if not isinstance(requirement_blockers, list):
        raise ValueError("topologyRequirementDecision blockers must be an array")
    requirement_held = requirement_status == "hold" or bool(requirement_blockers)

    raw_scopes = payload.get("nonSubjectScopes")
    if not isinstance(raw_scopes, list) or len(raw_scopes) != len(SCOPE_KINDS):
        raise ValueError("nonSubjectScopes must contain coverage ambient and controller once")
    raw_by_kind = {}
    for item in raw_scopes:
        kind = item.get("scopeKind") if isinstance(item, dict) else None
        if kind in raw_by_kind:
            raise ValueError("nonSubjectScopes must not contain duplicate kinds")
        raw_by_kind[kind] = item
    if set(raw_by_kind) != set(SCOPE_KINDS):
        raise ValueError("nonSubjectScopes must contain coverage ambient and controller once")
    scopes = [_scope(raw_by_kind[kind], kind) for kind in SCOPE_KINDS]
    scopes_by_kind = {scope["scopeKind"]: scope for scope in scopes}
    present_ids = [scope["scopeId"] for scope in scopes if scope["state"] == "present"]
    if len(present_ids) != len(set(present_ids)):
        raise ValueError("non-Subject scope identities must be distinct")

    blockers = []
    reasons = ["non_subject_scopes_explicitly_excluded"]
    if payload["coverageEvidenceRequired"] and scopes_by_kind["coverage"]["state"] != "present":
        blockers.append("required_coverage_scope_unavailable")
    if payload["ambientTopologyRequired"] and scopes_by_kind["ambient"]["state"] != "present":
        blockers.append("required_ambient_scope_unavailable")

    selection = payload.get("topologySelectionDecision")
    selected_subject = payload.get("selectedSubjectTopology")
    selection_digest = None
    subject_state = "not_required"
    subject_disposition = "not_required"

    if requirement == "none":
        if selection is not None or selected_subject is not None:
            raise ValueError("no-topology scope cannot carry a selected Subject topology")
        if requirement_held:
            blockers.append("topology_requirement_held")
            subject_state = "held"
            subject_disposition = "hold"
        else:
            reasons.append("routed_scope_requires_no_subject_topology")
    else:
        subject_state = "unknown"
        subject_disposition = "require_context"
        if requirement_held:
            blockers.append("topology_requirement_held")
        if not isinstance(selection, dict):
            blockers.append("topology_selection_missing")
        else:
            if selection.get("kind") != "agent-execution-topology-selection-decision/v1":
                raise ValueError("topologySelectionDecision kind is unsupported")
            if (
                selection.get("requestRevision") != revision
                or selection.get("selectedMode") != scoped_mode
                or selection.get("targetScope") != target_scope
                or selection.get("topologyRequirement") != requirement
            ):
                raise ValueError("topologySelectionDecision does not match the routed scope")
            if selection.get("authorityEffect") != "none":
                raise ValueError("topologySelectionDecision must be authority-neutral")
            selection_digest = _canonical_sha256(selection)
            if selection.get("status") == "hold":
                blockers.append("topology_selection_held")
                subject_state = "held"
                subject_disposition = "hold"
            elif selection.get("status") != "selected":
                raise ValueError("topologySelectionDecision status is unsupported")
            elif selected_subject is None:
                blockers.append("selected_subject_topology_content_missing")
            else:
                selected_subject = _selected_subject(selected_subject, requirement, selection)
                subject_state = "selected"
                subject_disposition = "eligible_report_only"
                reasons.append("selected_subject_topology_content_bound")

        controller_state = scopes_by_kind["controller"]["state"]
        ambient_state = scopes_by_kind["ambient"]["state"]
        if controller_state != "present":
            blockers.append("controller_scope_identity_unavailable")
        if ambient_state == "unknown":
            blockers.append("ambient_scope_identity_unknown")
        if selected_subject is not None and selected_subject["scopeId"] in present_ids:
            raise ValueError("Subject scope identity must differ from non-Subject scopes")

    if blockers:
        if any(blocker in blockers for blocker in ("topology_requirement_held", "topology_selection_held")):
            status = "hold"
            subject_state = "held"
            subject_disposition = "hold"
        else:
            status = "require_context"
            if requirement != "none":
                subject_disposition = "require_context"
    else:
        status = "not_required" if requirement == "none" else "ready"

    subject_scope = {
        "scopeKind": "subject",
        "scopeId": selected_subject["scopeId"] if isinstance(selected_subject, dict) else None,
        "state": subject_state,
        "ref": selected_subject["bindingRef"] if isinstance(selected_subject, dict) else None,
        "digest": selected_subject["bindingDigest"] if isinstance(selected_subject, dict) else None,
        "disposition": subject_disposition,
        "countedAsSubjectOperation": status == "ready",
    }
    subject_operation = {
        "disposition": subject_disposition,
        "scopeId": subject_scope["scopeId"],
        "bindingRef": subject_scope["ref"],
        "bindingDigest": subject_scope["digest"],
        "workflowPatternId": selected_subject["workflowPatternId"] if isinstance(selected_subject, dict) else None,
        "workflowPatternRef": selected_subject["workflowPatternRef"] if isinstance(selected_subject, dict) else None,
        "workflowPatternDigest": selected_subject["workflowPatternDigest"] if isinstance(selected_subject, dict) else None,
        "agentArchitectureRef": selected_subject["agentArchitectureRef"] if isinstance(selected_subject, dict) else None,
        "agentArchitectureDigest": selected_subject["agentArchitectureDigest"] if isinstance(selected_subject, dict) else None,
        "agentSwarmRef": selected_subject["agentSwarmRef"] if isinstance(selected_subject, dict) else None,
        "agentSwarmDigest": selected_subject["agentSwarmDigest"] if isinstance(selected_subject, dict) else None,
        "coordinationPolicyRef": selected_subject["coordinationPolicyRef"] if isinstance(selected_subject, dict) else None,
        "coordinationPolicyDigest": selected_subject["coordinationPolicyDigest"] if isinstance(selected_subject, dict) else None,
    }

    return {
        "kind": "subject-operation-scope-binding-decision/v1",
        "requestRevision": revision,
        "effectivePrimaryMode": effective_primary,
        "segmentMode": segment,
        "targetScope": target_scope,
        "scopedMode": scoped_mode,
        "topologyRequirement": requirement,
        "routeDecisionSha256": _canonical_sha256(route),
        "topologyRequirementDecisionSha256": _canonical_sha256(requirement_decision),
        "topologySelectionDecisionSha256": selection_digest,
        "status": status,
        "scopeBindings": [*scopes, subject_scope],
        "subjectOperation": subject_operation,
        "excludedScopeKinds": ["ambient", "controller", "coverage"],
        "reasonCodes": sorted(set(reasons)),
        "blockers": sorted(set(blockers)),
        "authorityEffect": "none",
    }
