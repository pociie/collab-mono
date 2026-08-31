#!/usr/bin/env python3
"""Resolve an ordered compound instruction into a six-mode journey."""

import copy
import hashlib
import importlib.util
import json
import pathlib


ALGORITHMS_ROOT = pathlib.Path(__file__).resolve().parents[1]
ROUTER_PATH = ALGORITHMS_ROOT / "six-mode-route-resolution" / "implementation.py"


def _load_router():
    spec = importlib.util.spec_from_file_location("six_mode_route_resolution", ROUTER_PATH)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


ROUTER = _load_router()


def _closed(value, fields, name):
    if not isinstance(value, dict) or set(value) != set(fields):
        raise ValueError(f"{name} fields must be closed")
    return value


def _ref(value, name, nullable=False):
    if nullable and value is None:
        return None
    if not isinstance(value, str) or not value or value.startswith("/") or any(character.isspace() for character in value):
        raise ValueError(f"{name} must be a portable ref")
    return value


def _refs(value, name):
    if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
        raise ValueError(f"{name} must be an array of non-empty refs")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must contain unique refs")
    return sorted(value)


def _sha256(value):
    canonical = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return "sha256:" + hashlib.sha256(canonical.encode()).hexdigest()


def _initial_continuity(value):
    fields = {
        "requestRelation", "historyCoverage", "sessionBoundary", "priorPrimaryMode",
        "outerObligationState", "priorCompletionEvidence", "projectionRef",
    }
    return copy.deepcopy(_closed(value, fields, "initialContinuity"))


def _next_continuity(previous, route):
    selected = route.get("selectedMode")
    return {
        "requestRelation": "continue_objective",
        "historyCoverage": "complete",
        "sessionBoundary": "same_session",
        "priorPrimaryMode": selected,
        "outerObligationState": "active",
        "priorCompletionEvidence": "missing",
        "projectionRef": previous["projectionRef"] or "projection:compound-instruction:active",
    }


def _transition_kind(route, index):
    disposition = route["continuityDecision"]["disposition"]
    if disposition == "standalone":
        return "activate_primary"
    if disposition == "nested_segment":
        return "activate_nested_segment"
    if disposition == "reaffirm":
        return "reuse_primary"
    if disposition == "transition_candidate":
        return "propose_primary_transition"
    if index == 0:
        return "hold_initial_scope"
    return "hold_successor_scope"


def _reasoning_requirement(obligation_id, route, index):
    continuity = route["continuityDecision"]
    segment = continuity.get("segmentMode")
    selected = segment or continuity.get("effectivePrimaryMode")
    if selected is None:
        return None
    transition_kind = _transition_kind(route, index)
    boundary = "material_change" if transition_kind == "propose_primary_transition" else "route_resolution"
    return {
        "obligationId": obligation_id,
        "targetScope": "segment" if segment is not None else "effective_primary",
        "selectedMode": selected,
        "boundary": boundary,
        "routeDecisionDigest": _sha256(route),
        "modeEnvelopeAction": "supersede_or_create" if boundary == "material_change" else "create_or_reuse",
        "metaLoopRef": "artifacts/agent-loop/meta/mode-aware-prompt-assistance/loop.yaml",
        "controlComponentRef": "artifacts/loop-architecture/components/mode-reasoning-control/component.json",
        "required": True,
    }


def resolve(payload):
    fields = {
        "kind", "schemaVersion", "requestRevision", "outerObjectiveRef", "sourceInstructionRef",
        "contextProjectionRef", "initialContinuity", "obligations",
    }
    request = _closed(payload, fields, "request")
    if request["kind"] != "compound-instruction-mode-journey-request/v1" or request["schemaVersion"] != 1:
        raise ValueError("request identity is unsupported")
    request_revision = _ref(request["requestRevision"], "requestRevision")
    outer_objective = _ref(request["outerObjectiveRef"], "outerObjectiveRef")
    source_instruction = _ref(request["sourceInstructionRef"], "sourceInstructionRef")
    context_projection = _ref(request["contextProjectionRef"], "contextProjectionRef")
    continuity = _initial_continuity(request["initialContinuity"])
    if continuity["projectionRef"] is None:
        continuity["projectionRef"] = context_projection if continuity["requestRelation"] != "new_objective" else None

    obligations = request["obligations"]
    if not isinstance(obligations, list) or not obligations:
        raise ValueError("obligations must be a non-empty array")
    seen = set()
    previous_id = None
    results = []
    workflow_handoffs = []
    blocked = set()
    for index, raw in enumerate(obligations):
        item = _closed(raw, {"obligationId", "requirementRefs", "dependsOn", "facts", "missingFacts", "conflictingFacts"}, f"obligations[{index}]")
        obligation_id = _ref(item["obligationId"], f"obligations[{index}].obligationId")
        if obligation_id in seen:
            raise ValueError("obligation ids must be unique")
        requirement_refs = _refs(item["requirementRefs"], f"obligations[{index}].requirementRefs")
        if not requirement_refs:
            raise ValueError("every obligation requires at least one requirement ref")
        depends_on = _refs(item["dependsOn"], f"obligations[{index}].dependsOn")
        expected_dependencies = [] if previous_id is None else [previous_id]
        if depends_on != expected_dependencies:
            raise ValueError("compound mode journey must be a total ordered chain; branching belongs to Workflow and topology selection")
        seen.add(obligation_id)

        if any(dependency in blocked for dependency in depends_on):
            blocked.add(obligation_id)
            results.append({
                "obligationId": obligation_id,
                "requirementRefs": requirement_refs,
                "dependsOn": depends_on,
                "status": "blocked_by_dependency",
                "routeDecision": None,
                "transitionKind": "hold_successor_scope",
                "reasoningEnvelopeRequirement": None,
            })
            previous_id = obligation_id
            continue

        route_request = {
            "requestRevision": f"{request_revision}:{obligation_id}",
            "facts": copy.deepcopy(item["facts"]),
            "continuity": copy.deepcopy(continuity),
            "missingFacts": list(item["missingFacts"]),
            "conflictingFacts": list(item["conflictingFacts"]),
        }
        route = ROUTER.resolve(route_request)
        status = route["status"]
        reasoning = _reasoning_requirement(obligation_id, route, index)
        results.append({
            "obligationId": obligation_id,
            "requirementRefs": requirement_refs,
            "dependsOn": depends_on,
            "status": status,
            "routeDecision": route,
            "transitionKind": _transition_kind(route, index),
            "reasoningEnvelopeRequirement": reasoning,
        })
        if previous_id is not None:
            workflow_handoffs.append({
                "fromObligationId": previous_id,
                "toObligationId": obligation_id,
                "handoffKind": "typed_requirement_scope",
            })
        if status != "selected":
            blocked.add(obligation_id)
        else:
            continuity = _next_continuity(continuity, route)
        previous_id = obligation_id

    statuses = {item["status"] for item in results}
    if "require_context" in statuses or "blocked_by_dependency" in statuses:
        overall_status = "require_context"
    elif "no_eligible_mode" in statuses:
        overall_status = "no_eligible_mode"
    else:
        overall_status = "selected"
    reasoning_requirements = [item["reasoningEnvelopeRequirement"] for item in results if item["reasoningEnvelopeRequirement"] is not None]
    return {
        "kind": "compound-instruction-mode-journey-decision/v1",
        "schemaVersion": 1,
        "requestRevision": request_revision,
        "outerObjectiveRef": outer_objective,
        "sourceInstructionRef": source_instruction,
        "contextProjectionRef": context_projection,
        "status": overall_status,
        "obligationDecisions": results,
        "workflowHandoffs": workflow_handoffs,
        "reasoningEnvelopeRequirements": reasoning_requirements,
        "modeSequence": [item["selectedMode"] for item in reasoning_requirements],
        "transitionCount": sum(item["transitionKind"] == "propose_primary_transition" for item in results),
        "nestedSegmentCount": sum(item["transitionKind"] == "activate_nested_segment" for item in results),
        "workflowCompositionRequired": len(results) > 1,
        "branchingDeferredToWorkflow": True,
        "promptBodyStored": False,
        "privateReasoningStored": False,
        "authorityEffect": "none",
    }
