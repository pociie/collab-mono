"""Pure deterministic route resolution owned by the execution-routing component."""

MODE_ORDER = (
    "communication",
    "investigation",
    "single_task",
    "loop",
    "orchestration",
    "session_control",
)

CONTAINMENT = {
    "communication": (),
    "investigation": ("communication",),
    "single_task": ("investigation", "communication"),
    "loop": ("single_task", "investigation", "communication"),
    "orchestration": ("loop", "single_task", "investigation", "communication"),
}

REQUEST_RELATIONS = {
    "new_objective": "new",
    "continue_objective": "unchanged",
    "explain_within_objective": "unchanged",
    "inspect_within_objective": "unchanged",
    "validate_current_outcome": "unchanged",
    "correct_prior_outcome": "refined",
    "refine_constraints": "refined",
    "change_execution_surface": "refined",
    "replace_objective": "replaced",
    "control_session": "control_action",
}

HISTORY_COVERAGE = {"not_applicable", "complete", "partial", "unavailable", "conflicting"}
SESSION_BOUNDARIES = {"not_applicable", "same_session", "cross_session", "unknown"}
OUTER_OBLIGATION_STATES = {"none", "active", "settled", "unknown"}
COMPLETION_EVIDENCE = {"not_applicable", "verified", "missing", "conflicting"}
EXECUTION_SURFACES = {
    "local_coordinator_only",
    "delegated_single_writer",
    "multiple_workers",
    "session_operator",
}

OPERATION_FAMILIES = {
    "direct_response",
    "information_acquisition",
    "criteria_evaluation",
    "outcome_production",
    "state_change",
    "session_operation",
}

OUTPUT_CONTENT_CLASSES = {
    "none",
    "sanitized",
    "personal_data",
    "secret",
    "runtime_private",
    "unknown",
}
OUTPUT_PURPOSES = {
    "none",
    "user_deliverable",
    "temporary_working_file",
    "runtime_state",
    "execution_evidence",
    "reusable_source",
    "external_delivery",
    "unknown",
}
OUTPUT_RETENTION_CLASSES = {
    "none",
    "temporary",
    "runtime_private",
    "sanitized_immutable",
    "versioned_source",
    "external_delivery",
    "unknown",
}
OUTPUT_TARGET_ROOTS = {
    "none",
    "collab_runtime",
    "collab_memory",
    "collab_artifacts",
    "artifacts_source",
    "external_delivery",
    "unknown",
}

PURPOSE_OPERATION_FAMILY = {
    "explain": "direct_response",
    "research": "information_acquisition",
    "diagnose": "information_acquisition",
    "plan": "outcome_production",
    "design": "outcome_production",
    "implement": "outcome_production",
    "refactor": "outcome_production",
    "validate": "criteria_evaluation",
    "integrate": "outcome_production",
    "monitor": "information_acquisition",
    "recover": "state_change",
    "deliver": "outcome_production",
}

ARCHITECTURE_COMPONENT_REFS = {
    "workflowPatternOwnerRef": "artifacts/loop-architecture/components/agentic-architecture/component.json",
    "agentTopologyOwnerRef": "artifacts/loop-architecture/components/agent-execution-topology-selection/component.json",
    "coordinationOwnerRef": "artifacts/loop-architecture/components/agent-architecture-coordination/component.json",
}

REQUIRED_FACTS = (
    "workPurpose",
    "effectIntent",
    "outputShape",
    "temporalShape",
    "contributionShape",
    "boundedIteration",
    "outputValidationContract",
    "explicitSessionRevision",
    "currentStateEvidenceRequired",
    "mutationRequired",
    "capabilityReadiness",
    "lifecycleReadiness",
    "authorityResolved",
    "effectAdmitted",
    "instructionAdmitted",
    "executionSurface",
)

REASSESSMENT_TRIGGERS = (
    "authority_or_instruction_admission_changes",
    "capability_or_lifecycle_readiness_changes",
    "dependency_or_contribution_shape_changes",
    "purpose_effect_or_output_changes",
    "request_relation_or_history_coverage_changes",
    "risk_reversibility_or_validation_boundary_changes",
    "outer_obligation_or_completion_evidence_changes",
    "execution_surface_changes_contribution_shape",
    "phase_completion_contract_change",
)


def _mapping(value, name):
    if not isinstance(value, dict):
        raise ValueError(f"{name} must be an object")
    return value


def _string_list(value, name):
    if not isinstance(value, list) or any(not isinstance(item, str) for item in value):
        raise ValueError(f"{name} must be an array of strings")
    return tuple(sorted(set(value)))


def _enum(value, allowed, name):
    if value not in allowed:
        raise ValueError(f"{name} must be one of: {','.join(sorted(allowed))}")
    return value


def _optional_mode(value, name):
    if value is not None and value not in MODE_ORDER:
        raise ValueError(f"{name} must be null or a six-mode id")
    return value


def _portable_ref(value, name):
    if value is None:
        return None
    if not isinstance(value, str) or len(value) < 3 or value.startswith("/") or any(character.isspace() for character in value):
        raise ValueError(f"{name} must be null or an opaque portable ref")
    return value


def _phase_completion_contract(value):
    if value is None:
        return None
    value = _mapping(value, "facts.phaseCompletionContract")
    fields = {
        "contractRef",
        "contractDigest",
        "stopConditionRef",
        "checkpointPolicyRef",
    }
    missing = sorted(fields - set(value))
    extra = sorted(set(value) - fields)
    if missing:
        raise ValueError(
            "facts.phaseCompletionContract missing required keys: " + ",".join(missing)
        )
    if extra:
        raise ValueError(
            "facts.phaseCompletionContract has unknown keys: " + ",".join(extra)
        )
    digest = value["contractDigest"]
    if (
        not isinstance(digest, str)
        or len(digest) != 71
        or not digest.startswith("sha256:")
        or any(character not in "0123456789abcdef" for character in digest[7:])
    ):
        raise ValueError("facts.phaseCompletionContract.contractDigest must be a sha256 digest")
    return {
        "contractRef": _portable_ref(
            value["contractRef"], "facts.phaseCompletionContract.contractRef"
        ),
        "contractDigest": digest,
        "stopConditionRef": _portable_ref(
            value["stopConditionRef"],
            "facts.phaseCompletionContract.stopConditionRef",
        ),
        "checkpointPolicyRef": _portable_ref(
            value["checkpointPolicyRef"],
            "facts.phaseCompletionContract.checkpointPolicyRef",
        ),
    }


def _relative_output_path(value):
    if value is None:
        return None
    if not isinstance(value, str) or not value:
        raise ValueError(
            "facts.outputDisposition.targetPath must be null or a repository-relative path"
        )
    return value


def _output_disposition(value):
    if value is None:
        return None
    value = _mapping(value, "facts.outputDisposition")
    fields = {
        "contentClass",
        "purpose",
        "retentionClass",
        "targetRoot",
        "targetPath",
    }
    missing = sorted(fields - set(value))
    extra = sorted(set(value) - fields)
    if missing:
        raise ValueError(
            "facts.outputDisposition missing required keys: " + ",".join(missing)
        )
    if extra:
        raise ValueError(
            "facts.outputDisposition has unknown keys: " + ",".join(extra)
        )
    return {
        "contentClass": _enum(
            value["contentClass"],
            OUTPUT_CONTENT_CLASSES,
            "facts.outputDisposition.contentClass",
        ),
        "purpose": _enum(
            value["purpose"], OUTPUT_PURPOSES, "facts.outputDisposition.purpose"
        ),
        "retentionClass": _enum(
            value["retentionClass"],
            OUTPUT_RETENTION_CLASSES,
            "facts.outputDisposition.retentionClass",
        ),
        "targetRoot": _enum(
            value["targetRoot"],
            OUTPUT_TARGET_ROOTS,
            "facts.outputDisposition.targetRoot",
        ),
        "targetPath": _relative_output_path(value["targetPath"]),
    }


def _is_scoped_run_path(path, root, leaf=None):
    if path is None:
        return False
    parts = path.split("/")
    root_parts = root.split("/")
    if parts[: len(root_parts)] != root_parts:
        return False
    offset = len(root_parts)
    if len(parts) < offset + 3:
        return False
    if leaf is None:
        return True
    return len(parts) >= offset + 4 and parts[offset + 2] == leaf


def _is_repository_relative_path(path):
    if path is None:
        return True
    parts = path.split("/")
    return not (
        path.startswith(("/", "~"))
        or "\\" in path
        or (len(path) >= 2 and path[1] == ":")
        or any(part in {"", ".", ".."} for part in parts)
    )


def _assess_output_disposition(facts, missing, conflicts, blockers):
    disposition = facts.get("outputDisposition")
    materialization_required = (
        facts["outputShape"] == "artifact" and facts["mutationRequired"]
    )
    if disposition is None:
        if materialization_required:
            missing.add("output_disposition")
            blockers.append("privacy_or_security_boundary_unresolved")
        return

    if any(
        disposition[field] == "unknown"
        for field in ("contentClass", "purpose", "retentionClass", "targetRoot")
    ):
        missing.add("output_disposition")
        blockers.append("privacy_or_security_boundary_unresolved")
        return

    content_class = disposition["contentClass"]
    purpose = disposition["purpose"]
    retention = disposition["retentionClass"]
    target_root = disposition["targetRoot"]
    target_path = disposition["targetPath"]

    if target_path == ".collab.artifact" or (
        isinstance(target_path, str) and target_path.startswith(".collab.artifact/")
    ):
        conflicts.add("output_disposition.target_path")
        blockers.append("retired_artifact_root_forbidden")
        return

    if not _is_repository_relative_path(target_path):
        conflicts.add("output_disposition.target_path")
        blockers.append("privacy_or_security_boundary_unresolved")
        return

    runtime_leaf = {
        "user_deliverable": "deliverables",
        "temporary_working_file": "tmp",
    }.get(purpose)
    if target_root == "none":
        target_matches_path = target_path is None
    elif target_root == "collab_runtime":
        target_matches_path = runtime_leaf is not None and _is_scoped_run_path(
            target_path, ".collab/runtime", runtime_leaf
        )
    elif target_root == "collab_memory":
        target_matches_path = isinstance(target_path, str) and target_path.startswith(
            ".collab/memory/"
        )
    elif target_root == "collab_artifacts":
        target_matches_path = _is_scoped_run_path(target_path, ".collab/artifacts")
    elif target_root == "artifacts_source":
        target_matches_path = isinstance(target_path, str) and target_path.startswith(
            "artifacts/"
        )
    else:
        target_matches_path = target_path is None

    materialized_content_classes = {
        "sanitized",
        "personal_data",
        "secret",
        "runtime_private",
    }
    allowed_placement = (
        (content_class, purpose, retention, target_root)
        == ("none", "none", "none", "none")
        or (
            content_class in materialized_content_classes
            and purpose == "user_deliverable"
            and retention == "runtime_private"
            and target_root == "collab_runtime"
        )
        or (
            content_class in materialized_content_classes
            and purpose == "temporary_working_file"
            and retention == "temporary"
            and target_root == "collab_runtime"
        )
        or (
            content_class in materialized_content_classes
            and purpose == "runtime_state"
            and retention == "runtime_private"
            and target_root == "collab_memory"
        )
        or (
            content_class == "sanitized"
            and purpose == "execution_evidence"
            and retention == "sanitized_immutable"
            and target_root == "collab_artifacts"
        )
        or (
            content_class == "sanitized"
            and purpose == "reusable_source"
            and retention == "versioned_source"
            and target_root == "artifacts_source"
        )
        or (
            content_class in materialized_content_classes
            and purpose == "external_delivery"
            and retention == "external_delivery"
            and target_root == "external_delivery"
        )
    )
    if not target_matches_path:
        conflicts.add("output_disposition.target_path")
        blockers.append("privacy_or_security_boundary_unresolved")
    if not allowed_placement:
        conflicts.add("output_disposition")
        blockers.append("privacy_or_security_boundary_unresolved")


def _continuity(payload, execution_surface):
    value = payload.get("continuity")
    if value is None:
        raise ValueError("continuity must be an object")
    value = _mapping(value, "continuity")
    required = (
        "requestRelation",
        "historyCoverage",
        "sessionBoundary",
        "priorPrimaryMode",
        "outerObligationState",
        "priorCompletionEvidence",
        "projectionRef",
    )
    absent = [name for name in required if name not in value]
    if absent:
        raise ValueError(f"continuity missing required keys: {','.join(absent)}")
    unknown = sorted(set(value) - set(required))
    if unknown:
        raise ValueError(f"continuity has unknown keys: {','.join(unknown)}")
    request_relation = _enum(value["requestRelation"], set(REQUEST_RELATIONS), "continuity.requestRelation")
    return {
        "requestRelation": request_relation,
        "objectiveRelation": REQUEST_RELATIONS[request_relation],
        "historyCoverage": _enum(value["historyCoverage"], HISTORY_COVERAGE, "continuity.historyCoverage"),
        "sessionBoundary": _enum(value["sessionBoundary"], SESSION_BOUNDARIES, "continuity.sessionBoundary"),
        "priorPrimaryMode": _optional_mode(value["priorPrimaryMode"], "continuity.priorPrimaryMode"),
        "outerObligationState": _enum(
            value["outerObligationState"], OUTER_OBLIGATION_STATES, "continuity.outerObligationState"
        ),
        "priorCompletionEvidence": _enum(
            value["priorCompletionEvidence"], COMPLETION_EVIDENCE, "continuity.priorCompletionEvidence"
        ),
        "projectionRef": _portable_ref(value["projectionRef"], "continuity.projectionRef"),
        "executionSurface": execution_surface,
    }


def _continuity_blockers(continuity, candidate):
    blockers = []
    relation = continuity["objectiveRelation"]
    coverage = continuity["historyCoverage"]
    boundary = continuity["sessionBoundary"]
    prior_mode = continuity["priorPrimaryMode"]
    obligation = continuity["outerObligationState"]
    completion = continuity["priorCompletionEvidence"]
    projection_ref = continuity["projectionRef"]

    if relation == "new":
        if (
            coverage != "not_applicable"
            or boundary != "not_applicable"
            or prior_mode is not None
            or obligation != "none"
            or completion != "not_applicable"
            or projection_ref is not None
        ):
            blockers.append("new_objective_has_prior_state")
        return blockers

    if coverage != "complete":
        blockers.append("request_history_incomplete")
    if boundary in {"not_applicable", "unknown"}:
        blockers.append("session_boundary_unresolved")
    if prior_mode is None:
        blockers.append("prior_primary_mode_missing")
    if projection_ref is None:
        blockers.append("continuity_projection_missing")
    if obligation == "unknown":
        blockers.append("outer_obligation_unknown")
    if completion == "conflicting":
        blockers.append("prior_completion_evidence_conflicting")
    if obligation == "active" and completion == "verified":
        blockers.append("active_obligation_completion_conflict")
    if obligation == "settled" and completion != "verified":
        blockers.append("prior_settlement_unverified")
    if relation == "replaced" and obligation == "active":
        blockers.append("prior_outer_obligation_unsettled")
    if relation == "control_action" and candidate not in {None, "session_control"}:
        blockers.append("control_action_requires_session_control")
    return blockers


def _continuity_decision(continuity, candidate, blockers):
    prior_mode = continuity["priorPrimaryMode"]
    obligation = continuity["outerObligationState"]
    relation = continuity["objectiveRelation"]
    decision = {
        **continuity,
        "candidateMode": candidate,
        "effectivePrimaryMode": None,
        "segmentMode": None,
        "disposition": "require_context",
        "outerObligationAction": "none",
        "modeCompositionRequired": relation != "new",
    }
    if blockers or candidate is None:
        if relation == "replaced" and obligation == "active":
            decision["outerObligationAction"] = "settlement_required"
        elif obligation == "active":
            decision["outerObligationAction"] = "preserve"
        return decision

    if relation == "new":
        decision["effectivePrimaryMode"] = candidate
        decision["disposition"] = "standalone"
        return decision

    if relation == "control_action":
        decision["effectivePrimaryMode"] = candidate
        decision["disposition"] = "transition_candidate"
        decision["outerObligationAction"] = "preserve" if obligation == "active" else "none"
        return decision

    if obligation == "active" and prior_mode in CONTAINMENT and candidate in CONTAINMENT[prior_mode]:
        decision["effectivePrimaryMode"] = prior_mode
        decision["segmentMode"] = candidate
        decision["disposition"] = "nested_segment"
        decision["outerObligationAction"] = "preserve"
        return decision

    if candidate == prior_mode:
        decision["effectivePrimaryMode"] = prior_mode
        decision["disposition"] = "reaffirm"
        decision["outerObligationAction"] = "preserve" if obligation == "active" else "none"
        return decision

    decision["effectivePrimaryMode"] = candidate
    decision["disposition"] = "transition_candidate"
    decision["outerObligationAction"] = "preserve" if obligation == "active" else "none"
    return decision


def _operation_family(facts):
    explicit = facts.get("operationFamily")
    if explicit is not None:
        return _enum(explicit, OPERATION_FAMILIES, "facts.operationFamily")
    purpose = facts["workPurpose"]
    if purpose not in PURPOSE_OPERATION_FAMILY:
        raise ValueError("facts.workPurpose must map to a known operation family")
    return PURPOSE_OPERATION_FAMILY[purpose]


def _architecture_requirement(mode):
    if mode is None:
        return "unresolved", "not_started"
    if mode == "orchestration":
        return "required", "deferred_to_architecture_components"
    if mode in {"single_task", "loop"}:
        return "eligible", "deferred_to_architecture_components"
    return "not_required", "not_applicable"


def _architecture_selection(continuity_decision, facts):
    mode = continuity_decision["effectivePrimaryMode"]
    segment_mode = continuity_decision["segmentMode"]
    requirement, selection_status = _architecture_requirement(mode)
    segment_requirement, segment_selection_status = _architecture_requirement(segment_mode)

    contribution_signal = {
        "one_owner": "one_material_contribution",
        "multiple_independent": "multiple_independent_contributions",
        "multiple_dependent": "multiple_dependent_contributions",
        "dynamic": "dynamic_contributions",
        "multi_level": "multi_level_contributions",
    }[facts["contributionShape"]]
    candidate_signals = [contribution_signal]
    return {
        "requirement": requirement,
        "selectionStatus": selection_status,
        "targetScope": "effective_primary",
        "effectivePrimaryMode": mode,
        "structuralSignals": [] if segment_mode is not None else candidate_signals,
        "segmentMode": segment_mode,
        "segmentRequirement": segment_requirement if segment_mode is not None else None,
        "segmentSelectionStatus": segment_selection_status if segment_mode is not None else None,
        "segmentStructuralSignals": candidate_signals if segment_mode is not None else [],
        **ARCHITECTURE_COMPONENT_REFS,
        "patternSelectedByRouting": False,
    }


def _eligibility(facts):
    operation_family = _operation_family(facts)
    phase_completion_contract = facts.get("phaseCompletionContract")
    loop_boundary_available = facts["boundedIteration"] or isinstance(
        phase_completion_contract, dict
    )
    checks = {
        "communication": (
            (operation_family == "direct_response", "operation_not_direct_response"),
            (facts["effectIntent"] == "none", "effect_not_none"),
            (facts["outputShape"] == "response", "output_not_response"),
            (facts["temporalShape"] == "immediate", "temporal_not_immediate"),
            (facts["contributionShape"] == "one_owner", "contribution_not_one_owner"),
            (not facts["currentStateEvidenceRequired"], "current_state_evidence_required"),
        ),
        "investigation": (
            (operation_family == "information_acquisition", "operation_not_information_acquisition"),
            (facts["effectIntent"] == "read_only", "effect_not_read_only"),
            (
                facts["outputShape"] in {"finding", "decision", "research_finding"},
                "output_not_information_finding",
            ),
            (facts["temporalShape"] in {"single_boundary", "continuous"}, "temporal_not_investigative"),
            (facts["contributionShape"] == "one_owner", "contribution_not_one_owner"),
            (not facts["mutationRequired"], "mutation_required"),
        ),
        "single_task": (
            (
                operation_family in {"criteria_evaluation", "outcome_production", "state_change"},
                "operation_not_bounded_outcome",
            ),
            (
                facts["outputShape"]
                in {
                    "decision",
                    "plan",
                    "artifact",
                    "change_set",
                    "validated_candidate",
                    "validation_report",
                    "assessment_result",
                },
                "output_not_bounded_candidate",
            ),
            (facts["temporalShape"] == "single_boundary", "temporal_not_single_boundary"),
            (facts["contributionShape"] == "one_owner", "contribution_not_one_owner"),
            (facts["outputValidationContract"], "missing_output_validation_contract"),
        ),
        "loop": (
            (
                operation_family not in {"direct_response", "session_operation"},
                "operation_not_iterative_work",
            ),
            (facts["temporalShape"] in {"iterative", "multi_phase", "recovery"}, "temporal_not_iterative"),
            (facts["contributionShape"] == "one_owner", "contribution_not_one_owner"),
            (loop_boundary_available, "iteration_not_bounded"),
            (facts["outputValidationContract"], "missing_output_validation_contract"),
        ),
        "orchestration": (
            (
                operation_family not in {"direct_response", "session_operation"},
                "operation_not_multi_contribution_work",
            ),
            (facts["contributionShape"] in {"multiple_independent", "multiple_dependent", "dynamic", "multi_level"}, "contribution_not_multi_owner"),
            (
                facts["outputShape"]
                in {
                    "finding",
                    "decision",
                    "plan",
                    "artifact",
                    "change_set",
                    "validated_candidate",
                    "aggregate",
                    "research_finding",
                    "validation_report",
                    "assessment_result",
                },
                "output_not_composable_result",
            ),
            (facts["capabilityReadiness"] == "verified", "capability_not_verified"),
            (facts["lifecycleReadiness"] == "verified", "lifecycle_not_verified"),
        ),
        "session_control": (
            (operation_family == "session_operation", "operation_not_session_operation"),
            (facts["effectIntent"] in {"read_only", "session_mutation"}, "effect_not_session_control"),
            (facts["outputShape"] in {"control_receipt", "finding"}, "output_not_control_receipt_or_finding"),
            (facts["explicitSessionRevision"], "session_revision_not_explicit"),
        ),
    }
    eligible = []
    rejected = []
    for mode in MODE_ORDER:
        reasons = [reason for passed, reason in checks[mode] if not passed]
        if reasons:
            rejected.append({"mode": mode, "reasonCodes": reasons})
        else:
            eligible.append(mode)
    return eligible, rejected


def resolve(payload):
    payload = _mapping(payload, "payload")
    revision = payload.get("requestRevision")
    if not isinstance(revision, str) or not revision:
        raise ValueError("requestRevision must be a non-empty string")
    facts = dict(_mapping(payload.get("facts"), "facts"))
    absent = [name for name in REQUIRED_FACTS if name not in facts]
    if absent:
        raise ValueError(f"facts missing required keys: {','.join(absent)}")
    facts["phaseCompletionContract"] = _phase_completion_contract(
        facts.get("phaseCompletionContract")
    )
    facts["outputDisposition"] = _output_disposition(
        facts.get("outputDisposition")
    )
    execution_surface = _enum(
        facts.get("executionSurface", "local_coordinator_only"), EXECUTION_SURFACES, "facts.executionSurface"
    )
    continuity = _continuity(payload, execution_surface)
    missing = set(_string_list(payload.get("missingFacts", []), "missingFacts"))
    conflicts = set(_string_list(payload.get("conflictingFacts", []), "conflictingFacts"))
    blockers = []

    _assess_output_disposition(facts, missing, conflicts, blockers)

    # A multi-phase one-owner request cannot be admitted as a Loop merely
    # because its temporal label says multi_phase.  When boundedIteration is
    # false, the missing completion boundary is an explicit context hold, not
    # an unhelpful no_eligible_mode result.
    if (
        facts["temporalShape"] == "multi_phase"
        and facts["contributionShape"] == "one_owner"
        and not facts["boundedIteration"]
        and not isinstance(facts.get("phaseCompletionContract"), dict)
    ):
        missing.add("phase_completion_contract")
        blockers.append("loop_phase_contract_missing")

    # Information acquisition and mutation are separate obligations.  The
    # router does not silently reinterpret research as implementation; it asks
    # the compound-instruction journey owner to split and order them.
    operation_family = _operation_family(facts)
    if operation_family == "information_acquisition" and (
        facts["mutationRequired"]
        or facts["effectIntent"] in {"local_mutation", "external_mutation", "mixed"}
    ):
        conflicts.add("operation_effect_scope")
        blockers.append("semantic_operation_scope_ambiguous")

    if missing:
        blockers.append("missing_routing_facts")
    if conflicts:
        blockers.append("conflicting_routing_facts")
    if not facts["authorityResolved"]:
        blockers.append("authority_unresolved")
    if not facts["effectAdmitted"]:
        blockers.append("effect_not_admitted")
    if not facts["instructionAdmitted"]:
        blockers.append("instruction_not_admitted")
    if facts["capabilityReadiness"] == "unknown":
        blockers.append("capability_readiness_unknown")
    if facts["lifecycleReadiness"] == "unknown":
        blockers.append("lifecycle_readiness_unknown")

    eligible, rejected = _eligibility(facts)
    candidate = eligible[0] if eligible else None
    blockers.extend(_continuity_blockers(continuity, candidate))
    blockers = sorted(set(blockers))
    continuity_decision = _continuity_decision(continuity, candidate, blockers)
    status = "selected"
    selected = continuity_decision["effectivePrimaryMode"]
    if blockers:
        status = "require_context"
        selected = None
    elif not eligible:
        status = "no_eligible_mode"

    return {
        "kind": "six-mode-route-decision/v1",
        "requestRevision": revision,
        "status": status,
        "selectedMode": selected,
        "continuityDecision": continuity_decision,
        "architectureSelection": _architecture_selection(continuity_decision, facts),
        "eligibleModes": eligible,
        "rejectedModes": rejected,
        "blockers": sorted(blockers),
        "missingFacts": sorted(missing),
        "conflictingFacts": sorted(conflicts),
        "reassessmentTriggers": list(REASSESSMENT_TRIGGERS),
        "authorityEffect": "none",
    }
