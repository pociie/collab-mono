"""Pure deterministic reassessment owned by adaptive-execution-control."""

COMPONENT_ORDER = (
    "execution-routing",
    "mode-reasoning-control",
    "artifact-reuse-resolution",
    "execution-topology-requirement",
    "agentic-architecture",
    "agent-execution-topology-selection",
    "agent-architecture-coordination",
    "workflow-execution-coordination",
    "adaptive-execution-control",
)

MISSING = object()

NATIVE_PATH_OWNERS = {
    "requirements.scopeDecisionDigest": "execution-routing",
    "plan.activePhaseContractDigest": "execution-routing",
    "reasoning.envelopeDigest": "mode-reasoning-control",
    "context.projectionDigest": "mode-reasoning-control",
}


def _value_at_path(value, path):
    current = value
    for segment in path.split("."):
        if not isinstance(current, dict) or segment not in current:
            return MISSING
        current = current[segment]
    return current


def _fingerprint(value, name):
    if value is not None and (not isinstance(value, str) or not value):
        raise ValueError(f"{name} must be null or a non-empty string")
    return value


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    previous_revision = payload.get("previousRevision")
    current_revision = payload.get("currentRevision")
    if not isinstance(previous_revision, str) or not previous_revision:
        raise ValueError("previousRevision must be a non-empty string")
    if not isinstance(current_revision, str) or not current_revision:
        raise ValueError("currentRevision must be a non-empty string")
    if previous_revision == current_revision:
        raise ValueError("currentRevision must differ from previousRevision")
    previous_facts = payload.get("previousFacts")
    current_facts = payload.get("currentFacts")
    if not isinstance(previous_facts, dict) or not isinstance(current_facts, dict):
        raise ValueError("previousFacts and currentFacts must be objects")
    previous_blocker = _fingerprint(payload.get("previousBlockerFingerprint"), "previousBlockerFingerprint")
    current_blocker = _fingerprint(payload.get("currentBlockerFingerprint"), "currentBlockerFingerprint")
    owners = payload.get("materialPathOwners")
    if not isinstance(owners, list) or not owners:
        raise ValueError("materialPathOwners must be a non-empty array")

    owner_by_path = dict(NATIVE_PATH_OWNERS)
    for index, binding in enumerate(owners):
        if not isinstance(binding, dict):
            raise ValueError(f"materialPathOwners[{index}] must be an object")
        path = binding.get("path")
        component = binding.get("componentId")
        if not isinstance(path, str) or not path:
            raise ValueError(f"materialPathOwners[{index}].path must be a non-empty string")
        if component not in COMPONENT_ORDER:
            raise ValueError(f"unsupported componentId: {component}")
        if path in owner_by_path:
            if owner_by_path[path] != component:
                raise ValueError("native material path owner cannot be overridden")
            continue
        owner_by_path[path] = component

    changed = []
    for path in sorted(owner_by_path):
        previous = _value_at_path(previous_facts, path)
        current = _value_at_path(current_facts, path)
        if previous is MISSING and current is MISSING:
            continue
        if previous is MISSING or current is MISSING or previous != current:
            changed.append(path)

    repeated_blocker = bool(previous_blocker and previous_blocker == current_blocker)
    reasons = []
    resume_component = None
    if changed:
        status = "reassess"
        earliest = min(COMPONENT_ORDER.index(owner_by_path[path]) for path in changed)
        resume_component = COMPONENT_ORDER[earliest]
        reasons.append("material_change_detected")
    elif repeated_blocker:
        status = "hold"
        reasons.append("repeated_unchanged_blocker")
    else:
        status = "no_change"
        reasons.append("no_material_change")

    return {
        "kind": "material-change-reassessment-decision/v1",
        "previousRevision": previous_revision,
        "successorRevision": current_revision,
        "status": status,
        "changedMaterialPaths": changed,
        "resumeComponentId": resume_component,
        "reasonCodes": reasons,
        "repeatedBlocker": repeated_blocker,
        "authorityEffect": "none",
    }
