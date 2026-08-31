#!/usr/bin/env python3
"""Compose plan requirement scope with in-flight context reconciliation."""

import hashlib
import importlib.util
import json
import pathlib


ROOT = pathlib.Path(__file__).resolve().parents[1]
RECONCILIATION_PATH = ROOT / "inflight-context-reconciliation" / "implementation.py"


def _load_reconciliation():
    spec = importlib.util.spec_from_file_location("inflight_context_reconciliation", RECONCILIATION_PATH)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


RECONCILIATION = _load_reconciliation()


def _closed(value, fields, name):
    if not isinstance(value, dict) or set(value) != set(fields):
        raise ValueError(f"{name} fields must be closed")
    return value


def _ref(value, name):
    if not isinstance(value, str) or not value or value.startswith("/") or any(character.isspace() for character in value):
        raise ValueError(f"{name} must be a portable ref")
    return value


def _refs(value, name):
    if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
        raise ValueError(f"{name} must be an array of non-empty refs")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must contain unique refs")
    return sorted(value)


def _digest(value):
    encoded = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()
    return "sha256:" + hashlib.sha256(encoded).hexdigest()


def _scope_decision(value):
    fields = {
        "kind", "requestRevision", "planRef", "activePhaseRef", "activePhaseRevision",
        "sourceInstructionRef", "decisions", "summary", "decisionDigest", "authorityEffect",
    }
    decision = _closed(value, fields, "scopeDecision")
    if decision["kind"] != "inflight-requirement-scope-decision/v1":
        raise ValueError("scopeDecision kind is unsupported")
    if decision["authorityEffect"] != "none":
        raise ValueError("scopeDecision must be authority-neutral")
    unsigned = {key: decision[key] for key in decision if key != "decisionDigest"}
    if decision["decisionDigest"] != _digest(unsigned):
        raise ValueError("scopeDecision digest is stale")
    decisions = decision["decisions"]
    if not isinstance(decisions, list) or not decisions:
        raise ValueError("scopeDecision.decisions must be non-empty")
    return decision


def _claim_bindings(value):
    if not isinstance(value, list) or not value:
        raise ValueError("claimBindings must be a non-empty array")
    by_requirement = {}
    seen_claims = set()
    for index, raw in enumerate(value):
        item = _closed(raw, {"requirementId", "claimRefs"}, f"claimBindings[{index}]")
        requirement_id = _ref(item["requirementId"], f"claimBindings[{index}].requirementId")
        claim_refs = _refs(item["claimRefs"], f"claimBindings[{index}].claimRefs")
        if not claim_refs:
            raise ValueError("claimBindings claimRefs must be non-empty")
        if requirement_id in by_requirement:
            raise ValueError("claimBindings requirement ids must be unique")
        overlap = seen_claims.intersection(claim_refs)
        if overlap:
            raise ValueError("claimBindings claim refs must be unique across requirements")
        seen_claims.update(claim_refs)
        by_requirement[requirement_id] = claim_refs
    return by_requirement


def _validate_document_actions(decision):
    disposition = decision["disposition"]
    actions = decision["documentActions"]
    expected = {
        "phase_local": (True, False, False, False),
        "plan_wide": (True, True, True, False),
        "successor_handoff": (False, False, True, False),
        "current_and_successor": (True, False, True, False),
        "separate_workstream": (False, False, False, True),
        "require_context": (False, False, False, False),
    }[disposition]
    actual = (
        actions.get("activePhaseAmendment"),
        actions.get("planWideBindingAmendment"),
        actions.get("successorRequirementHandoff"),
        actions.get("separatePlanRequired"),
    )
    if actual != expected:
        raise ValueError(f"scopeDecision document actions conflict with {disposition}")


def resolve(payload):
    fields = {"kind", "schemaVersion", "scopeDecision", "claimBindings", "reconciliationRequest"}
    request = _closed(payload, fields, "request")
    if request["kind"] != "requirement-scoped-context-adaptation-request/v1" or request["schemaVersion"] != 1:
        raise ValueError("request identity is unsupported")
    scope = _scope_decision(request["scopeDecision"])
    bindings = _claim_bindings(request["claimBindings"])
    reconciliation = request["reconciliationRequest"]
    if not isinstance(reconciliation, dict):
        raise ValueError("reconciliationRequest must be an object")
    if reconciliation.get("requestRevision") != scope["requestRevision"]:
        raise ValueError("scope and reconciliation request revisions must match")

    decision_ids = []
    current_claims = []
    successor_claims = []
    separate_claims = []
    unresolved_requirements = []
    disposition_bindings = []
    for index, decision in enumerate(scope["decisions"]):
        if not isinstance(decision, dict):
            raise ValueError(f"scopeDecision.decisions[{index}] must be an object")
        requirement_id = _ref(decision.get("requirementId"), f"scopeDecision.decisions[{index}].requirementId")
        if requirement_id in decision_ids:
            raise ValueError("scopeDecision requirement ids must be unique")
        decision_ids.append(requirement_id)
        if requirement_id not in bindings:
            raise ValueError("every scope decision requires an exact claim binding")
        _validate_document_actions(decision)
        claims = bindings[requirement_id]
        actions = decision["documentActions"]
        if actions["activePhaseAmendment"]:
            current_claims.extend(claims)
        if actions["successorRequirementHandoff"]:
            successor_claims.extend(claims)
        if actions["separatePlanRequired"]:
            separate_claims.extend(claims)
        if decision["disposition"] == "require_context":
            unresolved_requirements.append(requirement_id)
        disposition_bindings.append({
            "requirementId": requirement_id,
            "disposition": decision["disposition"],
            "claimRefs": claims,
        })
    if set(bindings) != set(decision_ids):
        raise ValueError("claimBindings must not contain unclassified requirements")

    current_claims = sorted(set(current_claims))
    successor_claims = sorted(set(successor_claims))
    separate_claims = sorted(set(separate_claims))
    declared_current = _refs(
        reconciliation.get("contextDelta", {}).get("newRequirementClaimRefs"),
        "reconciliationRequest.contextDelta.newRequirementClaimRefs",
    )
    if declared_current != current_claims:
        raise ValueError("reconciliation new requirement claims must equal active-phase scoped claims")

    context_decision = None
    if unresolved_requirements:
        status = "require_context"
        action = "hold"
        mode_supersession = False
        reason_codes = ["requirement_scope_unresolved"]
    else:
        context_decision = RECONCILIATION.resolve(reconciliation)
        status = context_decision["status"]
        action = context_decision["action"]
        mode_supersession = context_decision["modeEnvelopeSupersessionRequired"]
        reason_codes = context_decision["reasonCodes"]

    return {
        "kind": "requirement-scoped-context-adaptation-decision/v1",
        "schemaVersion": 1,
        "requestRevision": scope["requestRevision"],
        "activePhaseRef": scope["activePhaseRef"],
        "activePhaseRevision": scope["activePhaseRevision"],
        "status": status,
        "action": action,
        "claimDispositionBindings": sorted(disposition_bindings, key=lambda item: item["requirementId"]),
        "currentClaimRefs": current_claims,
        "successorClaimRefs": successor_claims,
        "separateWorkstreamClaimRefs": separate_claims,
        "unresolvedRequirementRefs": sorted(unresolved_requirements),
        "contextDecision": context_decision,
        "modeEnvelopeSupersessionRequired": mode_supersession,
        "phaseLocalLeakageDetected": False,
        "planWideOmissionDetected": False,
        "reasonCodes": sorted(set(reason_codes)),
        "promptBodyStored": False,
        "privateReasoningStored": False,
        "authorityEffect": "none",
    }
