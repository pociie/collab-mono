"""Deterministic, report-only item-scoped execution intervention resolution."""

import re


DIGEST = re.compile(r"^sha256:[0-9a-f]{64}$")
STAGES = {
    "context_projection",
    "routing",
    "artifact_resolution",
    "workflow_resolution",
    "topology_resolution",
    "subject_binding",
    "execution",
    "reward",
    "settlement",
}
SCOPES = {"item", "lane", "population"}
GAP_CLASSES = {
    "context_gap",
    "routing_gap",
    "artifact_gap",
    "workflow_gap",
    "architecture_gap",
    "swarm_gap",
    "coordination_gap",
    "provider_transient",
    "provider_capability_gap",
    "reward_gap",
    "settlement_gap",
}
INTERVENTIONS = {
    "context_gap": {"context_amendment", "managed_file_binding"},
    "routing_gap": {"routing_amendment", "algorithm_candidate"},
    "artifact_gap": {"dynamic_artifact_composition", "managed_file_binding"},
    "workflow_gap": {"workflow_binding", "algorithm_candidate"},
    "architecture_gap": {"topology_overlay", "architecture_candidate"},
    "swarm_gap": {"topology_overlay", "swarm_candidate"},
    "coordination_gap": {"coordination_policy_binding", "algorithm_candidate"},
    "provider_transient": {"runtime_retry"},
    "provider_capability_gap": {"environment_adapter", "managed_file_binding"},
    "reward_gap": {"reward_binding", "managed_file_binding"},
    "settlement_gap": {"settlement_binding", "managed_file_binding"},
}


def _require(condition, message):
    if not condition:
        raise ValueError(message)


def _closed(value, fields, path):
    _require(isinstance(value, dict) and set(value) == fields, f"{path} fields must be closed")
    return value


def _digest(value, path, nullable=False):
    if nullable and value is None:
        return None
    _require(isinstance(value, str) and DIGEST.fullmatch(value), f"{path} must be sha256")
    return value


def _strings(value, path):
    _require(isinstance(value, list), f"{path} must be an array")
    _require(all(isinstance(item, str) and item for item in value), f"{path} items must be strings")
    _require(len(value) == len(set(value)), f"{path} items must be unique")
    return set(value)


def _ref(value, path, nullable=False):
    if nullable and value is None:
        return None
    _require(
        isinstance(value, str)
        and value
        and not value.startswith("/")
        and ".." not in value.split("/"),
        f"{path} must be portable",
    )
    return value


def resolve(payload):
    value = _closed(
        payload,
        {"kind", "schemaVersion", "requestRevision", "claim", "observation", "candidate", "budget"},
        "request",
    )
    _require(
        value["kind"] == "item-scoped-structure-intervention-request/v1",
        "kind is unsupported",
    )
    _require(value["schemaVersion"] == 1, "schemaVersion must be 1")
    _require(isinstance(value["requestRevision"], str) and value["requestRevision"], "requestRevision is required")

    claim = _closed(
        value["claim"],
        {"identityDigest", "laneId", "queueRevision", "activeStructureFingerprint"},
        "claim",
    )
    identity = _digest(claim["identityDigest"], "claim.identityDigest")
    active_fingerprint = _digest(
        claim["activeStructureFingerprint"], "claim.activeStructureFingerprint"
    )
    _require(isinstance(claim["laneId"], str) and claim["laneId"], "claim.laneId is required")
    _require(isinstance(claim["queueRevision"], str) and claim["queueRevision"], "claim.queueRevision is required")

    observation = _closed(
        value["observation"],
        {
            "observed",
            "stage",
            "failureClass",
            "scope",
            "gapClasses",
            "evidenceRefs",
            "sharedPreconditionEvidenceRefs",
            "affectedRoleIds",
        },
        "observation",
    )
    _require(isinstance(observation["observed"], bool), "observation.observed must be boolean")
    _require(observation["stage"] in STAGES, "observation.stage is unsupported")
    _require(
        observation["failureClass"] is None
        or (isinstance(observation["failureClass"], str) and observation["failureClass"]),
        "observation.failureClass is invalid",
    )
    _require(observation["scope"] in SCOPES, "observation.scope is unsupported")
    gaps = _strings(observation["gapClasses"], "observation.gapClasses")
    _require(gaps.issubset(GAP_CLASSES), "observation.gapClasses contains unsupported value")
    evidence = _strings(observation["evidenceRefs"], "observation.evidenceRefs")
    shared = _strings(
        observation["sharedPreconditionEvidenceRefs"],
        "observation.sharedPreconditionEvidenceRefs",
    )
    affected_roles = _strings(observation["affectedRoleIds"], "observation.affectedRoleIds")
    _require(observation["observed"] == bool(gaps), "observation and gapClasses must agree")
    if observation["observed"]:
        _require(bool(evidence), "observed gap requires evidence")

    candidate = _closed(
        value["candidate"],
        {
            "status",
            "interventionKind",
            "targetGapClasses",
            "ref",
            "digest",
            "changedFingerprint",
            "validationStatus",
            "validationEvidenceRefs",
            "acknowledgedRoleIds",
            "residualGapClasses",
        },
        "candidate",
    )
    _require(candidate["status"] in {"absent", "proposed"}, "candidate.status is unsupported")
    targets = _strings(candidate["targetGapClasses"], "candidate.targetGapClasses")
    _require(targets.issubset(gaps), "candidate target gaps must be observed")
    residual = _strings(candidate["residualGapClasses"], "candidate.residualGapClasses")
    _require(residual.issubset(gaps), "candidate residual gaps must be observed")
    validation_refs = _strings(
        candidate["validationEvidenceRefs"], "candidate.validationEvidenceRefs"
    )
    acknowledged_roles = _strings(candidate["acknowledgedRoleIds"], "candidate.acknowledgedRoleIds")
    _require(
        candidate["validationStatus"] in {"not_run", "passed", "failed", "unknown"},
        "candidate.validationStatus is unsupported",
    )

    if candidate["status"] == "absent":
        _require(candidate["interventionKind"] == "none", "absent candidate cannot select an intervention")
        _require(not targets and not residual, "absent candidate cannot target gaps")
        _require(
            candidate["ref"] is None
            and candidate["digest"] is None
            and candidate["changedFingerprint"] is None,
            "absent candidate cannot have identity",
        )
        _require(
            candidate["validationStatus"] == "not_run"
            and not validation_refs
            and not acknowledged_roles,
            "absent candidate cannot have validation or acknowledgement",
        )
        candidate_ref = candidate_digest = changed_fingerprint = None
    else:
        intervention = candidate["interventionKind"]
        _require(isinstance(intervention, str) and intervention != "none", "proposed candidate requires interventionKind")
        _require(bool(targets), "proposed candidate requires target gaps")
        for gap in targets:
            _require(intervention in INTERVENTIONS[gap], "intervention kind is incompatible with target gap")
        candidate_ref = _ref(candidate["ref"], "candidate.ref")
        candidate_digest = _digest(candidate["digest"], "candidate.digest")
        changed_fingerprint = _digest(candidate["changedFingerprint"], "candidate.changedFingerprint")
        _require(changed_fingerprint != active_fingerprint, "candidate fingerprint must change")
        if candidate["validationStatus"] == "passed":
            _require(bool(validation_refs), "passed validation requires evidence")

    budget = _closed(value["budget"], {"interventionsUsed", "maxInterventions", "retryCount", "maxTransientRetries"}, "budget")
    for key in budget:
        _require(isinstance(budget[key], int) and not isinstance(budget[key], bool) and budget[key] >= 0, f"budget.{key} is invalid")
    _require(budget["interventionsUsed"] <= budget["maxInterventions"], "intervention budget is inconsistent")
    _require(budget["retryCount"] <= budget["maxTransientRetries"], "retry budget is inconsistent")

    effective_scope = observation["scope"]
    scope_admitted = True
    diagnostics = []
    if effective_scope != "item" and not shared:
        effective_scope = "item"
        scope_admitted = False
        diagnostics.append("broad_scope_not_proven")

    status = "continue"
    next_action = "continue_current_claim"
    if not observation["observed"]:
        diagnostics.append("no_structural_gap")
    elif gaps == {"provider_transient"} and candidate["status"] == "absent":
        if budget["retryCount"] < budget["maxTransientRetries"]:
            status, next_action = "retry", "retry_same_structure_after_backoff"
            diagnostics.append("bounded_transient_retry")
        else:
            status, next_action = "hold", "hold_item_for_changed_provider_state"
            diagnostics.append("transient_retry_budget_exhausted")
    elif budget["interventionsUsed"] >= budget["maxInterventions"]:
        status, next_action = "hold", "hold_item_for_changed_fingerprint"
        diagnostics.append("intervention_budget_exhausted")
    elif candidate["status"] == "absent":
        status, next_action = "propose", "compose_run_private_candidate"
        diagnostics.append("run_private_candidate_required")
    elif candidate["validationStatus"] == "not_run":
        status, next_action = "validate", "independently_validate_candidate"
        diagnostics.append("independent_validation_required")
    elif candidate["validationStatus"] == "unknown":
        status, next_action = "require_context", "acquire_validation_context"
        diagnostics.append("candidate_validation_unknown")
    elif candidate["validationStatus"] == "failed":
        status, next_action = "hold", "hold_item_for_changed_candidate"
        diagnostics.append("candidate_validation_failed")
    elif not affected_roles.issubset(acknowledged_roles):
        status, next_action = "acknowledge", "obtain_affected_role_acknowledgement"
        diagnostics.append("affected_role_acknowledgement_required")
    else:
        status, next_action = "resume", "resume_same_claim_with_changed_structure"
        diagnostics.append("validated_changed_candidate_admitted")
        if residual:
            diagnostics.append("residual_gaps_preserved")

    return {
        "kind": "item-scoped-structure-intervention-decision/v1",
        "schemaVersion": 1,
        "requestRevision": value["requestRevision"],
        "claimIdentityDigest": identity,
        "laneId": claim["laneId"],
        "queueRevision": claim["queueRevision"],
        "status": status,
        "nextAction": next_action,
        "effectiveScope": effective_scope,
        "scopeEscalationAdmitted": scope_admitted,
        "targetGapClasses": sorted(targets),
        "residualGapClasses": sorted(residual),
        "candidateRef": candidate_ref,
        "candidateDigest": candidate_digest,
        "changedStructureFingerprint": changed_fingerprint,
        "diagnosticCodes": sorted(diagnostics),
        "currentClaimFrozen": True,
        "trackedSourceMutationAllowed": False,
        "privateReasoningRequired": False,
        "authorityEffect": "none",
    }
