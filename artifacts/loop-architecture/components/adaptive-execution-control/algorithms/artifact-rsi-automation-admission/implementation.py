"""Deterministic admission for bounded Artifact RSI automation and source promotion."""


AUTOMATIC_MODES = {
    "candidate_and_validation",
    "promotion_under_standing_authority",
}

RSI_PROFILE_REFS = {
    "workflow": "artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/vocabularies/artifact-rsi-profile-policy.json#artifact-rsi:workflow/v1",
    "loop": "artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/vocabularies/artifact-rsi-profile-policy.json#artifact-rsi:loop/v1",
    "agent_profile": "artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/vocabularies/artifact-rsi-profile-policy.json#artifact-rsi:agent-profile/v1",
    "agent_architecture": "artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/vocabularies/artifact-rsi-profile-policy.json#artifact-rsi:agent-architecture/v1",
    "agent_swarm": "artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/vocabularies/artifact-rsi-profile-policy.json#artifact-rsi:agent-swarm/v1",
    "skill": "artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/vocabularies/artifact-rsi-profile-policy.json#artifact-rsi:skill/v1",
    "plugin": "artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/vocabularies/artifact-rsi-profile-policy.json#artifact-rsi:plugin/v1",
    "hook": "artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/vocabularies/artifact-rsi-profile-policy.json#artifact-rsi:hook/v1",
    "gate": "artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/vocabularies/artifact-rsi-profile-policy.json#artifact-rsi:gate/v1",
    "contract_checker": "artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/vocabularies/artifact-rsi-profile-policy.json#artifact-rsi:contract-checker/v1",
    "knowledge_reference": "artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/vocabularies/artifact-rsi-profile-policy.json#artifact-rsi:knowledge-reference/v1",
    "dynamic_blueprint": "artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/vocabularies/artifact-rsi-profile-policy.json#artifact-rsi:dynamic-blueprint/v1",
}


def _object(value, name):
    if not isinstance(value, dict):
        raise ValueError(f"{name} must be an object")
    return value


def _string(value, name, nullable=False):
    if nullable and value is None:
        return value
    if not isinstance(value, str) or not value:
        expected = "null or a non-empty string" if nullable else "a non-empty string"
        raise ValueError(f"{name} must be {expected}")
    return value


def _array(value, name, minimum=0):
    if not isinstance(value, list) or len(value) < minimum:
        raise ValueError(f"{name} must be an array with at least {minimum} item(s)")
    identities = [repr(item) for item in value]
    if len(identities) != len(set(identities)):
        raise ValueError(f"{name} must not contain duplicates")
    return value


def _receipt(receipt, name):
    receipt = _object(receipt, name)
    state = receipt.get("state")
    if state not in {"absent", "accepted", "rejected", "stale", "revoked"}:
        raise ValueError(f"{name}.state is unsupported")
    if state == "absent":
        if receipt.get("ref") is not None or receipt.get("digest") is not None:
            raise ValueError(f"{name} absent state cannot contain receipt evidence")
    else:
        _string(receipt.get("ref"), f"{name}.ref")
        _string(receipt.get("digest"), f"{name}.digest")
    return receipt


def _artifact_map(items, name, ref_key="artifactRef", digest_key="digest"):
    result = {}
    for index, item in enumerate(_array(items, name)):
        item = _object(item, f"{name}[{index}]")
        ref = _string(item.get(ref_key), f"{name}[{index}].{ref_key}")
        digest = _string(item.get(digest_key), f"{name}[{index}].{digest_key}")
        if ref in result:
            raise ValueError(f"{name} must have unique {ref_key} values")
        result[ref] = digest
    return result


def _within(ref, scopes):
    for scope in scopes:
        prefix = scope.rstrip("/")
        if ref == prefix or ref.startswith(f"{prefix}/"):
            return True
    return False


def _action(step, payload, automatic, manual_boundary, effect_class, receipts):
    cycle = payload["improvementCycle"]
    observation = payload["rsiObservation"]
    baseline_refs = [item["artifactRef"] for item in cycle["baselineArtifacts"]]
    candidate_targets = [item["targetArtifactRef"] for item in cycle["candidateArtifacts"]]
    targets = sorted(set(candidate_targets or baseline_refs))
    input_refs = [observation["observationRef"]]
    input_digests = [observation["observationDigest"]]
    for key in (
        "cycleRef",
        "consumerClosureRef",
        "migrationPlanRef",
        "rollbackPlanRef",
        "decisionRef",
    ):
        if cycle.get(key):
            input_refs.append(cycle[key])
    for key in ("cycleDigest", "decisionDigest"):
        if cycle.get(key):
            input_digests.append(cycle[key])
    for item in cycle["baselineArtifacts"]:
        input_refs.append(item["artifactRef"])
        input_digests.append(item["digest"])
    for item in cycle["candidateArtifacts"]:
        input_refs.append(item["candidateRef"])
        input_digests.append(item["candidateDigest"])
    for container in (
        cycle.get("deterministicValidationRefs", []),
        cycle.get("independentValidationRefs", []),
        payload["promotionEvidence"].get("worktreeSettlementRefs", []),
        payload["effectState"].get("postEffectValidationRefs", []),
        payload["effectState"].get("settlementRefs", []),
    ):
        input_refs.extend(container)
    authorization = payload["automationPolicy"]["standingAuthorization"]
    if authorization.get("ref"):
        input_refs.append(authorization["ref"])
    if authorization.get("digest"):
        input_digests.append(authorization["digest"])
    promotion = payload["promotionEvidence"]
    for receipt_name in ("ownerAcceptance", "lifecycleTransition"):
        receipt_ref = promotion[receipt_name].get("ref")
        if receipt_ref:
            input_refs.append(receipt_ref)
        receipt_digest = promotion[receipt_name].get("digest")
        if receipt_digest:
            input_digests.append(receipt_digest)
    if promotion.get("effectCapabilityRef"):
        input_refs.append(promotion["effectCapabilityRef"])
    input_refs.extend(
        item["artifactRef"] for item in promotion.get("sourcePreReads", [])
    )
    input_digests.extend(
        item["digest"] for item in promotion.get("sourcePreReads", [])
    )
    if payload["effectState"].get("operationReceiptRef"):
        input_refs.append(payload["effectState"]["operationReceiptRef"])
    return {
        "kind": "artifact-rsi-automation-action-candidate/v1",
        "action": step,
        "inputRefs": sorted(set(input_refs)),
        "inputDigests": sorted(set(input_digests)),
        "targetArtifactRefs": targets,
        "requiredReceiptKinds": sorted(set(receipts)),
        "automaticInvocationAllowed": automatic,
        "manualOwnerBoundary": manual_boundary,
        "effectClass": effect_class,
        "idempotencyKey": (
            f"{payload['requestRevision']}:{payload['history']['automationFingerprint']}:{step}"
        ),
        "authorityEffect": "none",
    }


def _decision(payload, step, reasons, *, status="routed", action=None, missing=None,
              consumed=True, promotion_eligible=False):
    mode = payload["automationPolicy"]["mode"]
    return {
        "kind": "artifact-rsi-automation-admission-decision/v1",
        "requestRevision": payload["requestRevision"],
        "status": status,
        "selectedAutomationStep": step,
        "observationConsumed": consumed,
        "automaticImprovementEnabled": mode in AUTOMATIC_MODES,
        "automaticSourcePromotionEnabled": mode == "promotion_under_standing_authority",
        "sourcePromotionEligible": promotion_eligible,
        "holdDisposition": "remain_held_until_effect_verified",
        "actionCandidate": action,
        "reasonCodes": sorted(set(reasons)),
        "missingEvidenceIds": sorted(set(missing or [])),
        "remainingCycleBudget": payload["automationPolicy"]["remainingAutomaticCycles"],
        "authorityEffect": "none",
    }


def _validate(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    for field in (
        "kind",
        "requestRevision",
        "rsiObservation",
        "automationPolicy",
        "improvementCycle",
        "roleBindings",
        "promotionEvidence",
        "effectState",
        "history",
        "privacy",
        "authorityEffect",
    ):
        if field not in payload:
            raise ValueError(f"{field} is required")
    if payload["kind"] != "artifact-rsi-automation-admission-request/v1":
        raise ValueError("kind must be artifact-rsi-automation-admission-request/v1")
    if payload["authorityEffect"] != "none":
        raise ValueError("authorityEffect must be none")
    _string(payload["requestRevision"], "requestRevision")

    observation = _object(payload["rsiObservation"], "rsiObservation")
    _string(observation.get("observationRef"), "rsiObservation.observationRef")
    _string(observation.get("observationDigest"), "rsiObservation.observationDigest")
    _array(observation.get("outcomeRefs"), "rsiObservation.outcomeRefs")
    _array(observation.get("metricIds"), "rsiObservation.metricIds")
    if observation.get("automaticPromotion") is not False:
        raise ValueError("rsiObservation.automaticPromotion must be false")
    if observation.get("candidateOperation") == "create" and observation.get("eligibility") == "eligible":
        if observation.get("repeatedRepresentativeGap") is not True:
            raise ValueError("eligible create observation requires representative recurrence")
    if observation.get("eligibility") == "eligible":
        _string(observation.get("profileRef"), "rsiObservation.profileRef")
        if observation.get("candidateClass") == "none":
            raise ValueError("eligible observation requires an exact candidateClass")
        if observation.get("profileRef") != RSI_PROFILE_REFS.get(observation.get("candidateClass")):
            raise ValueError("eligible observation profileRef must match candidateClass")
        if observation.get("candidateOperation") == "none":
            raise ValueError("eligible observation requires an exact candidateOperation")
        _array(observation.get("outcomeRefs"), "rsiObservation.outcomeRefs", 1)
        _array(observation.get("metricIds"), "rsiObservation.metricIds", 1)

    policy = _object(payload["automationPolicy"], "automationPolicy")
    if policy.get("mode") not in {"observe_only", *AUTOMATIC_MODES}:
        raise ValueError("automationPolicy.mode is unsupported")
    maximum = policy.get("maxAutomaticCycles")
    remaining = policy.get("remainingAutomaticCycles")
    if not isinstance(maximum, int) or isinstance(maximum, bool) or maximum < 1 or maximum > 8:
        raise ValueError("automationPolicy.maxAutomaticCycles must be between 1 and 8")
    if not isinstance(remaining, int) or isinstance(remaining, bool) or remaining < 0 or remaining > maximum:
        raise ValueError("automationPolicy.remainingAutomaticCycles must be within the maximum")
    _array(policy.get("allowedCandidateOperations"), "automationPolicy.allowedCandidateOperations", 1)
    roots = _array(policy.get("targetRoots"), "automationPolicy.targetRoots", 1)
    for index, root in enumerate(roots):
        _string(root, f"automationPolicy.targetRoots[{index}]")
    authorization = _object(policy.get("standingAuthorization"), "automationPolicy.standingAuthorization")
    if authorization.get("state") not in {"absent", "current", "stale", "revoked"}:
        raise ValueError("automationPolicy.standingAuthorization.state is unsupported")
    if authorization.get("state") == "absent":
        if authorization.get("ref") is not None or authorization.get("digest") is not None or authorization.get("scopeRefs"):
            raise ValueError("absent standing authorization cannot contain evidence")
    else:
        _string(authorization.get("ref"), "automationPolicy.standingAuthorization.ref")
        _string(authorization.get("digest"), "automationPolicy.standingAuthorization.digest")
        _array(authorization.get("scopeRefs"), "automationPolicy.standingAuthorization.scopeRefs", 1)

    cycle = _object(payload["improvementCycle"], "improvementCycle")
    state = cycle.get("state")
    if state not in {"absent", "candidate_ready", "validated", "decided"}:
        raise ValueError("improvementCycle.state is unsupported")
    baseline = _artifact_map(cycle.get("baselineArtifacts"), "improvementCycle.baselineArtifacts")
    candidates = _artifact_map(
        cycle.get("candidateArtifacts"),
        "improvementCycle.candidateArtifacts",
        "candidateRef",
        "candidateDigest",
    )
    for item in cycle["candidateArtifacts"]:
        _string(item.get("targetArtifactRef"), "improvementCycle.candidateArtifacts.targetArtifactRef")
    for ref in [*baseline, *(item["targetArtifactRef"] for item in cycle["candidateArtifacts"])]:
        if not _within(ref, roots):
            raise ValueError("artifact target escapes automationPolicy.targetRoots")
    if state == "absent":
        for key in ("cycleRef", "cycleDigest", "candidateFingerprint", "decisionRef", "decisionDigest"):
            if cycle.get(key) is not None:
                raise ValueError("absent improvementCycle cannot contain cycle or decision evidence")
        if candidates or cycle.get("deterministicValidationRefs") or cycle.get("independentValidationRefs"):
            raise ValueError("absent improvementCycle cannot contain candidate or validation evidence")
        if cycle.get("disposition") != "none":
            raise ValueError("absent improvementCycle disposition must be none")
    else:
        for key in ("cycleRef", "cycleDigest", "candidateFingerprint"):
            _string(cycle.get(key), f"improvementCycle.{key}")
        if not candidates:
            raise ValueError("non-absent improvementCycle requires candidateArtifacts")
    if state in {"validated", "decided"}:
        _array(cycle.get("deterministicValidationRefs"), "improvementCycle.deterministicValidationRefs", 1)
        _array(cycle.get("independentValidationRefs"), "improvementCycle.independentValidationRefs", 1)
    if state == "decided":
        if cycle.get("disposition") == "none":
            raise ValueError("decided improvementCycle requires a disposition")
        _string(cycle.get("decisionRef"), "improvementCycle.decisionRef")
        _string(cycle.get("decisionDigest"), "improvementCycle.decisionDigest")
    elif cycle.get("disposition") != "none":
        raise ValueError("only a decided improvementCycle may contain a disposition")

    roles = _object(payload["roleBindings"], "roleBindings")
    role_values = []
    for key in (
        "candidateAuthorRef",
        "deterministicValidatorRef",
        "independentValidatorRef",
        "decisionOwnerRef",
        "acceptanceOwnerRef",
        "effectOwnerRef",
    ):
        role_values.append(_string(roles.get(key), f"roleBindings.{key}"))
    if len(role_values) != len(set(role_values)):
        raise ValueError("candidate validation decision acceptance and effect roles must be distinct")

    promotion = _object(payload["promotionEvidence"], "promotionEvidence")
    _receipt(promotion.get("ownerAcceptance"), "promotionEvidence.ownerAcceptance")
    _receipt(promotion.get("lifecycleTransition"), "promotionEvidence.lifecycleTransition")
    _array(promotion.get("worktreeSettlementRefs"), "promotionEvidence.worktreeSettlementRefs")
    _artifact_map(promotion.get("sourcePreReads"), "promotionEvidence.sourcePreReads")
    _string(promotion.get("effectCapabilityRef"), "promotionEvidence.effectCapabilityRef", nullable=True)

    effect = _object(payload["effectState"], "effectState")
    if effect.get("state") == "not_requested":
        if effect.get("operationReceiptRef") is not None or effect.get("readBackArtifacts") or effect.get("postEffectValidationRefs") or effect.get("settlementRefs"):
            raise ValueError("not_requested effectState cannot contain effect receipts")
    elif effect.get("state") in {"requested", "applied", "verified", "failed_unknown"}:
        _string(effect.get("operationReceiptRef"), "effectState.operationReceiptRef")
        if cycle.get("state") != "decided" or cycle.get("disposition") != "recommend":
            raise ValueError(
                "a source-promotion effect requires a decided recommended improvementCycle"
            )
    else:
        raise ValueError("effectState.state is unsupported")
    _artifact_map(effect.get("readBackArtifacts"), "effectState.readBackArtifacts")
    _array(effect.get("postEffectValidationRefs"), "effectState.postEffectValidationRefs")
    _array(effect.get("settlementRefs"), "effectState.settlementRefs")

    history = _object(payload["history"], "history")
    _string(history.get("automationFingerprint"), "history.automationFingerprint")
    count = history.get("unchangedFingerprintCount")
    if not isinstance(count, int) or isinstance(count, bool) or count < 0:
        raise ValueError("history.unchangedFingerprintCount must be a non-negative integer")

    privacy = _object(payload["privacy"], "privacy")
    if any(
        privacy.get(key) is not False
        for key in (
            "rawPromptStored",
            "rawOutcomeStored",
            "privateReasoningStored",
            "credentialStored",
            "runtimeHandleStored",
        )
    ):
        raise ValueError("privacy flags must all be false")


def _promotion_missing(payload):
    cycle = payload["improvementCycle"]
    policy = payload["automationPolicy"]
    promotion = payload["promotionEvidence"]
    baseline = {item["artifactRef"]: item["digest"] for item in cycle["baselineArtifacts"]}
    preread = {item["artifactRef"]: item["digest"] for item in promotion["sourcePreReads"]}
    targets = sorted({item["targetArtifactRef"] for item in cycle["candidateArtifacts"]})
    missing = []
    if not cycle["deterministicValidationRefs"]:
        missing.append("deterministic_validation")
    if not cycle["independentValidationRefs"]:
        missing.append("independent_validation")
    if not cycle["consumerClosureRef"]:
        missing.append("consumer_closure")
    if not cycle["migrationPlanRef"]:
        missing.append("migration_plan")
    if not cycle["rollbackPlanRef"]:
        missing.append("rollback_plan")
    if cycle["disposition"] != "recommend" or not cycle["decisionRef"] or not cycle["decisionDigest"]:
        missing.append("improvement_decision")
    authorization = policy["standingAuthorization"]
    if authorization["state"] != "current" or not authorization["ref"] or not authorization["digest"]:
        missing.append("current_standing_authorization")
    elif any(not _within(target, authorization["scopeRefs"]) for target in targets):
        missing.append("standing_authorization_scope")
    if not promotion["worktreeSettlementRefs"]:
        missing.append("worktree_settlement")
    if preread != baseline:
        missing.append("exact_source_preread")
    if not promotion["effectCapabilityRef"]:
        missing.append("effect_capability")
    return missing


def resolve(payload):
    _validate(payload)
    observation = payload["rsiObservation"]
    policy = payload["automationPolicy"]
    cycle = payload["improvementCycle"]
    promotion = payload["promotionEvidence"]
    effect = payload["effectState"]
    history = payload["history"]

    if effect["state"] == "failed_unknown":
        action = _action(
            "reconcile_source_promotion",
            payload,
            False,
            True,
            "none",
            ["effect_reconciliation", "source_read_back", "settlement"],
        )
        return _decision(
            payload,
            "reconcile_source_promotion_effect",
            ["unknown_or_partial_effect_requires_reconciliation"],
            status="blocked",
            action=action,
        )
    if effect["state"] == "requested":
        return _decision(
            payload,
            "await_source_promotion_effect",
            ["source_promotion_effect_receipt_pending"],
        )
    if effect["state"] == "applied":
        action = _action(
            "verify_source_promotion",
            payload,
            True,
            False,
            "none",
            ["source_read_back", "post_effect_validation", "effect_settlement"],
        )
        return _decision(
            payload,
            "verify_source_promotion_effect",
            ["application_receipt_requires_read_back_validation_and_settlement"],
            action=action,
        )
    if effect["state"] == "verified":
        candidate_by_target = {
            item["targetArtifactRef"]: item["candidateDigest"]
            for item in cycle["candidateArtifacts"]
        }
        read_back = {
            item["artifactRef"]: item["digest"]
            for item in effect["readBackArtifacts"]
        }
        missing = []
        if not candidate_by_target:
            missing.append("candidate_artifacts")
        if candidate_by_target != read_back:
            missing.append("candidate_read_back_match")
        if not effect["postEffectValidationRefs"]:
            missing.append("post_effect_validation")
        if not effect["settlementRefs"]:
            missing.append("effect_settlement")
        if missing:
            return _decision(
                payload,
                "require_context",
                ["verified_effect_evidence_incomplete"],
                status="require_context",
                missing=missing,
            )
        action = _action(
            "record_promoted_outcome",
            payload,
            True,
            False,
            "none",
            ["accepted_outcome_observation"],
        )
        return _decision(
            payload,
            "record_promoted_outcome",
            ["source_promotion_verified_and_settled", "later_rsi_cycle_requires_outcome_join"],
            action=action,
            promotion_eligible=True,
        )

    if observation["eligibility"] != "eligible":
        return _decision(
            payload,
            "observe_only",
            ["rsi_observation_not_eligible_for_automation"],
            consumed=False,
        )
    if observation["candidateOperation"] == "retain":
        return _decision(
            payload,
            "observe_only",
            ["retain_operation_requires_no_source_change"],
        )
    if history["unchangedFingerprintCount"] > 0 or history["priorDisposition"] != "none":
        return _decision(
            payload,
            "stop_unchanged_fingerprint",
            ["unchanged_or_previously_disposed_automation_fingerprint"],
        )
    if policy["mode"] == "observe_only":
        return _decision(
            payload,
            "observe_only",
            ["automation_policy_observe_only"],
        )
    if policy["remainingAutomaticCycles"] == 0:
        return _decision(
            payload,
            "stop_cycle_budget",
            ["automatic_cycle_budget_exhausted"],
            status="blocked",
        )
    if observation["candidateOperation"] not in policy["allowedCandidateOperations"]:
        return _decision(
            payload,
            "require_context",
            ["candidate_operation_not_allowed_by_automation_policy"],
            status="require_context",
            missing=["allowed_candidate_operation"],
        )

    if cycle["state"] == "absent":
        action = _action(
            "generate_improvement_candidate",
            payload,
            True,
            False,
            "none",
            ["immutable_candidate", "candidate_fingerprint"],
        )
        return _decision(
            payload,
            "generate_improvement_candidate",
            ["eligible_rsi_observation_admitted_for_bounded_candidate_generation"],
            action=action,
        )
    if cycle["state"] == "candidate_ready":
        action = _action(
            "validate_improvement_candidate",
            payload,
            True,
            False,
            "none",
            ["deterministic_validation", "independent_validation"],
        )
        return _decision(
            payload,
            "validate_improvement_candidate",
            ["immutable_candidate_requires_separated_validation"],
            action=action,
        )
    if cycle["state"] == "validated":
        action = _action(
            "request_improvement_decision",
            payload,
            True,
            True,
            "none",
            ["improvement_decision"],
        )
        return _decision(
            payload,
            "request_improvement_decision",
            ["validated_candidate_requires_distinct_decision_owner"],
            action=action,
        )
    if cycle["disposition"] == "reject":
        return _decision(
            payload,
            "reject_candidate",
            ["improvement_decision_rejected_candidate"],
            status="blocked",
        )
    if cycle["disposition"] == "require_context":
        return _decision(
            payload,
            "require_context",
            ["improvement_decision_requires_context"],
            status="require_context",
        )

    owner_state = promotion["ownerAcceptance"]["state"]
    if owner_state == "absent":
        action = _action(
            "request_owner_acceptance",
            payload,
            True,
            True,
            "none",
            ["owner_acceptance"],
        )
        return _decision(
            payload,
            "request_owner_acceptance",
            ["recommended_candidate_requires_owner_acceptance"],
            action=action,
        )
    if owner_state != "accepted":
        return _decision(
            payload,
            "reject_candidate" if owner_state == "rejected" else "require_context",
            [f"owner_acceptance_{owner_state}"],
            status="blocked" if owner_state == "rejected" else "require_context",
        )

    transition_state = promotion["lifecycleTransition"]["state"]
    if transition_state == "absent":
        action = _action(
            "request_lifecycle_transition",
            payload,
            True,
            True,
            "none",
            ["lifecycle_transition"],
        )
        return _decision(
            payload,
            "request_lifecycle_transition",
            ["accepted_candidate_requires_separate_lifecycle_transition"],
            action=action,
        )
    if transition_state != "accepted":
        return _decision(
            payload,
            "reject_candidate" if transition_state == "rejected" else "require_context",
            [f"lifecycle_transition_{transition_state}"],
            status="blocked" if transition_state == "rejected" else "require_context",
        )

    if policy["mode"] == "candidate_and_validation":
        return _decision(
            payload,
            "await_manual_promotion",
            ["automation_policy_does_not_allow_source_promotion"],
        )

    missing = _promotion_missing(payload)
    if missing:
        return _decision(
            payload,
            "require_context",
            ["source_promotion_preconditions_incomplete"],
            status="require_context",
            missing=missing,
        )
    action = _action(
        "apply_source_promotion",
        payload,
        True,
        False,
        "local_source_write",
        [
            "application_receipt",
            "source_read_back",
            "post_effect_validation",
            "effect_settlement",
        ],
    )
    return _decision(
        payload,
        "request_source_promotion_effect",
        [
            "standing_authority_and_lifecycle_evidence_admit_automatic_invocation",
            "effect_owner_executes_and_returns_verification_receipts",
        ],
        action=action,
        promotion_eligible=True,
    )
