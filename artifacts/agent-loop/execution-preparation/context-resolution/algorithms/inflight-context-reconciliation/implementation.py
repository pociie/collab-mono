#!/usr/bin/env python3
"""Resolve a minimal runtime context intervention for an in-flight requirement."""

import re


DIGEST = re.compile(r"^sha256:[0-9a-f]{64}$")


def _closed(value, fields, name):
    if not isinstance(value, dict) or set(value) != set(fields):
        raise ValueError(f"{name} fields must be closed")
    return value


def _ref(value, name):
    if not isinstance(value, str) or not value or value.startswith("/") or any(ch.isspace() for ch in value):
        raise ValueError(f"{name} must be a portable ref")
    return value


def _digest(value, name):
    if not isinstance(value, str) or not DIGEST.fullmatch(value):
        raise ValueError(f"{name} must be sha256")
    return value


def _refs(value, name):
    if not isinstance(value, list):
        raise ValueError(f"{name} must be an array of non-empty refs")
    for index, item in enumerate(value):
        _ref(item, f"{name}[{index}]")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must contain unique refs")
    return sorted(value)


def _binding(value, name):
    fields = {
        "objectiveRevision", "requirementScopeDigest", "activePhaseContractDigest",
        "modeStateRevision", "projectionRef", "projectionDigest",
    }
    item = _closed(value, fields, name)
    return {
        "objectiveRevision": _ref(item["objectiveRevision"], f"{name}.objectiveRevision"),
        "requirementScopeDigest": _digest(item["requirementScopeDigest"], f"{name}.requirementScopeDigest"),
        "activePhaseContractDigest": _digest(item["activePhaseContractDigest"], f"{name}.activePhaseContractDigest"),
        "modeStateRevision": _ref(item["modeStateRevision"], f"{name}.modeStateRevision"),
        "projectionRef": _ref(item["projectionRef"], f"{name}.projectionRef"),
        "projectionDigest": _digest(item["projectionDigest"], f"{name}.projectionDigest"),
    }


def _stable_claim_order(protected, new, retained):
    seen = set()
    result = []
    for group in (protected, new, retained):
        for ref in sorted(group):
            if ref not in seen:
                seen.add(ref)
                result.append(ref)
    return result


def resolve(payload):
    fields = {
        "kind", "schemaVersion", "requestRevision", "consumerRef", "currentBinding",
        "successorBinding", "contextDelta", "exampleCandidates", "budget",
    }
    value = _closed(payload, fields, "request")
    if value["kind"] != "inflight-context-reconciliation-request/v1" or value["schemaVersion"] != 1:
        raise ValueError("request identity is unsupported")
    request_revision = _ref(value["requestRevision"], "requestRevision")
    consumer_ref = _ref(value["consumerRef"], "consumerRef")
    current = _binding(value["currentBinding"], "currentBinding")
    successor = _binding(value["successorBinding"], "successorBinding")

    delta = _closed(
        value["contextDelta"],
        {
            "retainedClaimRefs", "newRequirementClaimRefs", "protectedClaimRefs",
            "conflictRefs", "unknownRefs", "omissionRefs", "stopRuleRefs",
        },
        "contextDelta",
    )
    retained = _refs(delta["retainedClaimRefs"], "contextDelta.retainedClaimRefs")
    new_claims = _refs(delta["newRequirementClaimRefs"], "contextDelta.newRequirementClaimRefs")
    protected = _refs(delta["protectedClaimRefs"], "contextDelta.protectedClaimRefs")
    conflicts = _refs(delta["conflictRefs"], "contextDelta.conflictRefs")
    unknowns = _refs(delta["unknownRefs"], "contextDelta.unknownRefs")
    omissions = _refs(delta["omissionRefs"], "contextDelta.omissionRefs")
    stop_rules = _refs(delta["stopRuleRefs"], "contextDelta.stopRuleRefs")

    budget = _closed(value["budget"], {"maxClaims", "maxExamples"}, "budget")
    max_claims = budget["maxClaims"]
    max_examples = budget["maxExamples"]
    if not isinstance(max_claims, int) or isinstance(max_claims, bool) or max_claims < 1:
        raise ValueError("budget.maxClaims must be a positive integer")
    if not isinstance(max_examples, int) or isinstance(max_examples, bool) or max_examples < 0:
        raise ValueError("budget.maxExamples must be a non-negative integer")

    ordered_claims = _stable_claim_order(protected, new_claims, retained)
    invalidation_reasons = []
    for field, reason in (
        ("objectiveRevision", "objective_revision_changed"),
        ("requirementScopeDigest", "requirement_scope_changed"),
        ("activePhaseContractDigest", "active_phase_contract_changed"),
        ("modeStateRevision", "mode_state_changed"),
        ("projectionRef", "projection_ref_changed"),
        ("projectionDigest", "projection_digest_changed"),
    ):
        if current[field] != successor[field]:
            invalidation_reasons.append(reason)
    if new_claims:
        invalidation_reasons.append("new_requirement_claims")
    if conflicts:
        invalidation_reasons.append("material_conflict_present")
    if unknowns:
        invalidation_reasons.append("required_context_unknown")
    if omissions:
        invalidation_reasons.append("context_omissions_changed")
    if stop_rules:
        invalidation_reasons.append("stop_rules_changed")

    selected_examples = []
    omitted_examples = []
    candidates = value["exampleCandidates"]
    if not isinstance(candidates, list):
        raise ValueError("exampleCandidates must be an array")
    seen_examples = set()
    eligible = []
    relevant_claims = set(ordered_claims)
    for index, raw in enumerate(candidates):
        item = _closed(
            raw,
            {"exampleRef", "relevantClaimRefs", "semanticallyMatched", "contractCompatible", "validated", "authorityEffect"},
            f"exampleCandidates[{index}]",
        )
        ref = _ref(item["exampleRef"], f"exampleCandidates[{index}].exampleRef")
        if ref in seen_examples:
            raise ValueError("exampleCandidates refs must be unique")
        seen_examples.add(ref)
        example_claims = _refs(item["relevantClaimRefs"], f"exampleCandidates[{index}].relevantClaimRefs")
        reasons = []
        if item["semanticallyMatched"] is not True:
            reasons.append("semantic_match_unqualified")
        if item["contractCompatible"] is not True:
            reasons.append("contract_incompatible")
        if item["validated"] is not True:
            reasons.append("example_unvalidated")
        if item["authorityEffect"] != "none":
            reasons.append("example_has_authority_effect")
        coverage = len(relevant_claims.intersection(example_claims))
        if coverage == 0:
            reasons.append("no_relevant_claim_coverage")
        if reasons:
            omitted_examples.append({"exampleRef": ref, "reasonCodes": sorted(reasons)})
        else:
            eligible.append((-coverage, ref))
    for _, ref in sorted(eligible)[:max_examples]:
        selected_examples.append(ref)
    for _, ref in sorted(eligible)[max_examples:]:
        omitted_examples.append({"exampleRef": ref, "reasonCodes": ["example_budget_deferred"]})

    if selected_examples:
        invalidation_reasons.append("in_context_examples_selected")

    budget_insufficient = len(ordered_claims) > max_claims
    unresolved = bool(conflicts or unknowns or budget_insufficient)
    changed = bool(invalidation_reasons)
    if unresolved:
        status = "require_context"
        action = "hold"
    elif changed:
        status = "eligible_report_only"
        action = "recompose_projection"
    else:
        status = "no_change"
        action = "reuse_projection"

    reason_codes = list(invalidation_reasons)
    if budget_insufficient:
        reason_codes.append("protected_or_required_claim_budget_insufficient")

    return {
        "kind": "inflight-context-reconciliation-decision/v1",
        "schemaVersion": 1,
        "requestRevision": request_revision,
        "consumerRef": consumer_ref,
        "status": status,
        "action": action,
        "predecessorProjectionRef": current["projectionRef"],
        "predecessorProjectionDigest": current["projectionDigest"],
        "successorBinding": successor,
        "orderedClaimRefs": ordered_claims,
        "selectedExampleRefs": selected_examples,
        "omittedExamples": sorted(omitted_examples, key=lambda item: item["exampleRef"]),
        "conflictRefs": conflicts,
        "unknownRefs": unknowns,
        "omissionRefs": omissions,
        "stopRuleRefs": stop_rules,
        "invalidationReasons": sorted(invalidation_reasons),
        "reasonCodes": sorted(set(reason_codes)),
        "projectionRevalidationRequired": changed or unresolved,
        "modeEnvelopeSupersessionRequired": changed,
        "positionRobustnessEvaluationRequired": bool(selected_examples or len(ordered_claims) > 8),
        "promptBodyStored": False,
        "privateReasoningStored": False,
        "authorityEffect": "none",
    }
