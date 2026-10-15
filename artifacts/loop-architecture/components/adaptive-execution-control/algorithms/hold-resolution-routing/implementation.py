"""Deterministic coverage-gap and explicit-hold resolution routing."""

COMPONENT_IDS = (
    "execution-routing",
    "mode-reasoning-control",
    "artifact-reuse-resolution",
    "work-pattern-context-resolution",
    "execution-topology-requirement",
    "agentic-architecture",
    "agent-execution-topology-selection",
    "agent-architecture-coordination",
    "workflow-execution-coordination",
    "adaptive-execution-control",
)

USABLE_HUMAN_RESULTS = {"confirm", "correct", "narrow", "deny"}
NON_USABLE_HUMAN_RESULTS = {"ambiguous", "insufficient_information", "out_of_scope"}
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


def _non_empty_string(value, name, nullable=False):
    if nullable and value is None:
        return value
    if not isinstance(value, str) or not value:
        suffix = "null or a non-empty string" if nullable else "a non-empty string"
        raise ValueError(f"{name} must be {suffix}")
    return value


def _array(value, name, minimum=0):
    if not isinstance(value, list) or len(value) < minimum:
        raise ValueError(f"{name} must be an array with at least {minimum} item(s)")
    if len(value) != len({repr(item) for item in value}):
        raise ValueError(f"{name} must not contain duplicates")
    return value


def _rsi_observation(outcome, resolution):
    candidate_class = outcome["candidateClass"]
    candidate_operation = outcome["candidateOperation"]
    state = outcome["acceptedOutcomeState"]
    evidence = sorted(outcome["outcomeRefs"])
    metrics = sorted(outcome["metricIds"])

    if not resolution["reusableCandidateSignal"] and candidate_class == "none":
        return {
            "eligibility": "not_applicable",
            "profileRef": None,
            "candidateClass": "none",
            "candidateOperation": "none",
            "acceptedOutcomeState": state,
            "metricIds": metrics,
            "evidenceRefs": evidence,
            "reasonCodes": ["no_reusable_candidate_signal"],
            "automaticPromotion": False,
        }

    reasons = []
    eligible = True
    if not resolution["reusableCandidateSignal"]:
        eligible = False
        reasons.append("reusable_candidate_signal_required")
    if outcome["settlementState"] != "settled":
        eligible = False
        reasons.append("settlement_required")
    if state == "unavailable":
        eligible = False
        reasons.append("accepted_outcome_join_required")
    if not evidence:
        eligible = False
        reasons.append("outcome_evidence_required")
    if candidate_class == "none" or candidate_operation == "none":
        eligible = False
        reasons.append("candidate_class_and_operation_required")
    if candidate_operation == "create" and not outcome["repeatedRepresentativeGap"]:
        eligible = False
        reasons.append("representative_recurrence_required_for_create")

    if eligible:
        reasons.append("post_settlement_rsi_observation_eligible")
    return {
        "eligibility": "eligible" if eligible else "withheld",
        "profileRef": RSI_PROFILE_REFS.get(candidate_class),
        "candidateClass": candidate_class,
        "candidateOperation": candidate_operation,
        "acceptedOutcomeState": state,
        "metricIds": metrics,
        "evidenceRefs": evidence,
        "reasonCodes": reasons,
        "automaticPromotion": False,
    }


def _hitl_candidate(payload, purpose):
    ownership = payload["ownership"]
    context = payload["resolutionContext"]
    classes = sorted(item for item in ownership["userOwnedInformationClasses"] if item != "none")
    if not classes:
        return None
    if (
        not context["sourceAccessRefs"]
        or not context["limitationRefs"]
        or not context["alternativeRefs"]
        or not context["verificationRefs"]
    ):
        return None
    return {
        "consumer": "loop_architecture_hold_resolution",
        "purpose": purpose,
        "informationClasses": classes,
        "questionSetMaxItems": 8,
        "directReevaluationTarget": payload["resume"]["earliestAffectedComponentId"],
        "noAnswerDisposition": "remain_held",
        "sourceAccessRefs": sorted(context["sourceAccessRefs"]),
        "limitationRefs": sorted(context["limitationRefs"]),
        "alternativeRefs": sorted(context["alternativeRefs"]),
        "verificationRefs": sorted(context["verificationRefs"]),
        "rawPromptStored": False,
    }


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    for field in (
        "kind",
        "requestRevision",
        "routeRevision",
        "sourceDecision",
        "gap",
        "ownership",
        "impact",
        "resolutionContext",
        "questionHistory",
        "humanDecision",
        "resume",
        "outcome",
        "privacy",
        "authorityEffect",
    ):
        if field not in payload:
            raise ValueError(f"{field} is required")

    if payload["kind"] != "hold-resolution-request/v1":
        raise ValueError("kind must be hold-resolution-request/v1")
    if payload["authorityEffect"] != "none":
        raise ValueError("authorityEffect must be none")

    request_revision = _non_empty_string(payload["requestRevision"], "requestRevision")
    route_revision = _non_empty_string(payload["routeRevision"], "routeRevision")
    source = _object(payload["sourceDecision"], "sourceDecision")
    gap = _object(payload["gap"], "gap")
    ownership = _object(payload["ownership"], "ownership")
    impact = _object(payload["impact"], "impact")
    context = _object(payload["resolutionContext"], "resolutionContext")
    history = _object(payload["questionHistory"], "questionHistory")
    human = _object(payload["humanDecision"], "humanDecision")
    resume = _object(payload["resume"], "resume")
    outcome = _object(payload["outcome"], "outcome")
    privacy = _object(payload["privacy"], "privacy")

    if source.get("componentId") not in COMPONENT_IDS:
        raise ValueError("sourceDecision.componentId is unsupported")
    if source.get("status") != "hold":
        raise ValueError("sourceDecision.status must be hold")
    _non_empty_string(source.get("decisionRef"), "sourceDecision.decisionRef")
    _non_empty_string(source.get("decisionSha256"), "sourceDecision.decisionSha256")
    _array(source.get("holdReasonCodes"), "sourceDecision.holdReasonCodes", 1)
    _non_empty_string(gap.get("gapId"), "gap.gapId")
    fingerprint = _non_empty_string(gap.get("fingerprint"), "gap.fingerprint")
    evidence = sorted(_array(gap.get("evidenceRefs"), "gap.evidenceRefs", 1))
    unresolved = sorted(set(gap.get("missingFactIds", [])) | set(gap.get("conflictingFactIds", [])))

    information_classes = ownership.get("userOwnedInformationClasses")
    _array(information_classes, "ownership.userOwnedInformationClasses", 1)
    if "none" in information_classes and len(information_classes) != 1:
        raise ValueError("ownership.userOwnedInformationClasses cannot mix none with other values")
    if resume.get("earliestAffectedComponentId") not in COMPONENT_IDS:
        raise ValueError("resume.earliestAffectedComponentId is unsupported")
    if resume.get("noAnswerDisposition") != "remain_held":
        raise ValueError("resume.noAnswerDisposition must be remain_held")
    if any(privacy.get(key) is not False for key in (
        "rawQuestionStored",
        "rawAnswerStored",
        "userIdentityStored",
        "runtimeHandleStored",
    )):
        raise ValueError("privacy flags must all be false")

    human_state = human.get("state")
    result_disposition = human.get("resultDisposition")
    if human_state == "absent":
        if any(human.get(key) is not None for key in (
            "requestRef",
            "requestDigest",
            "gapFingerprint",
            "semanticAcknowledgementDigest",
            "decisionReceiptRef",
            "decisionReceiptDigest",
            "invalidationRef",
        )) or result_disposition != "none" or human.get("changedFactPaths"):
            raise ValueError("absent humanDecision must not contain decision evidence")
    elif human_state == "resolved":
        for key in (
            "requestRef",
            "requestDigest",
            "gapFingerprint",
            "semanticAcknowledgementDigest",
            "decisionReceiptRef",
            "decisionReceiptDigest",
        ):
            _non_empty_string(human.get(key), f"humanDecision.{key}")
        if human["gapFingerprint"] != fingerprint:
            raise ValueError("humanDecision.gapFingerprint must match gap.fingerprint")
        if result_disposition == "none":
            raise ValueError("resolved humanDecision requires a resultDisposition")
    else:
        if result_disposition not in {"none", "ambiguous", "insufficient_information", "out_of_scope"}:
            raise ValueError("non-resolved humanDecision cannot contain an affirmative result")

    rsi = _rsi_observation(outcome, context)
    route = "require_context"
    status = "routed"
    hitl_eligible = False
    human_candidate = None
    resume_component = None
    reasons = []
    retry = "reassess_on_material_change"

    if context.get("safetyOrAuthorityBlocked") or ownership.get("ownerClass") in {"authority", "safety"}:
        route = "block_safety_or_authority"
        reasons.append("safety_or_authority_owner_required")
    elif human_state == "resolved" and result_disposition in USABLE_HUMAN_RESULTS:
        if not human.get("changedFactPaths"):
            raise ValueError("usable humanDecision requires changedFactPaths")
        route = "reassess_native_owner"
        resume_component = resume["earliestAffectedComponentId"]
        reasons.extend(["human_decision_evidence_available", "native_owner_reassessment_required"])
    elif human_state == "resolved" and result_disposition in NON_USABLE_HUMAN_RESULTS:
        route = "remain_held"
        reasons.append("human_decision_not_usable_for_reassessment")
    elif human_state in {"declined", "deferred", "expired", "withdrawn"}:
        route = "remain_held"
        reasons.append(f"human_decision_{human_state}")
    elif rsi["eligibility"] == "eligible":
        route = "record_post_settlement_rsi_signal"
        reasons.append("settled_outcome_ready_for_rsi_evaluation")
    elif history.get("unchangedFingerprintCount", 0) > 0 or history.get("priorQuestionDisposition") != "none":
        route = "stop_unchanged_fingerprint"
        reasons.append("unchanged_or_previously_disposed_question_fingerprint")
        retry = "stop_unchanged_fingerprint"
    elif not context.get("localDiscoveryExhausted") and ownership.get("discoverability") in {"local", "runtime", "unknown"}:
        route = "investigate_local_evidence"
        reasons.append("technical_or_runtime_discovery_precedes_hitl")
    elif context.get("externalEvidencePending") or ownership.get("discoverability") == "external":
        route = "await_external_evidence"
        reasons.append("external_evidence_precedes_hitl")
    elif ownership.get("ownerClass") == "user" and ownership.get("discoverability") == "user_only" and context.get("humanDecisionKind") in {"clarification", "material_decision"}:
        purpose = "requirement_clarification" if context["humanDecisionKind"] == "clarification" else "material_tradeoff"
        human_candidate = _hitl_candidate(payload, purpose)
        if human_candidate is None:
            status = "require_context"
            reasons.append("hitl_source_limit_and_verification_context_required")
        else:
            hitl_eligible = True
            route = "request_user_clarification" if purpose == "requirement_clarification" else "require_material_human_decision"
            reasons.extend(["user_owned_fact_not_recoverable_from_technical_sources", "human_decision_cannot_activate_successor"])
    elif context.get("viableTaskLocalCandidate"):
        route = "retain_task_local_gap"
        reasons.append("task_local_candidate_requires_separate_validation")
    else:
        status = "require_context"
        reasons.append("resolution_owner_or_evidence_unresolved")

    if route == "record_post_settlement_rsi_signal":
        retry = "not_applicable"
    required_evidence = sorted(
        set(
            evidence
            + context.get("sourceAccessRefs", [])
            + context.get("alternativeRefs", [])
            + context.get("verificationRefs", [])
        )
    )
    return {
        "kind": "hold-resolution-decision/v1",
        "requestRevision": request_revision,
        "routeRevision": route_revision,
        "sourceDecisionSha256": source["decisionSha256"],
        "gapFingerprint": fingerprint,
        "status": status,
        "selectedResolutionRoute": route,
        "holdDisposition": "remain_held_until_native_reassessment",
        "hitlEligible": hitl_eligible,
        "humanDecisionRequestCandidate": human_candidate,
        "resumeComponentId": resume_component,
        "reasonCodes": sorted(set(reasons)),
        "requiredEvidenceRefs": required_evidence,
        "unresolvedFactIds": unresolved,
        "retryDisposition": retry,
        "rsiObservation": rsi,
        "authorityEffect": "none",
    }

