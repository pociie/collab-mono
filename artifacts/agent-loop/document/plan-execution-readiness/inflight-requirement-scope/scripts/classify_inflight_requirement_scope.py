"""Classify in-flight requirements by durable plan-document scope."""

import hashlib
import json


def _ref(value, name, nullable=False):
    if nullable and value is None:
        return None
    if not isinstance(value, str) or not value:
        raise ValueError(f"{name} must be a non-empty ref")
    return value


def _refs(value, name):
    if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
        raise ValueError(f"{name} must be an array of non-empty refs")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must not contain duplicates")
    return sorted(value)


def _flag(value, name):
    if not isinstance(value, bool):
        raise ValueError(f"{name} must be boolean")
    return value


def _digest(value):
    encoded = json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode()
    return "sha256:" + hashlib.sha256(encoded).hexdigest()


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    if payload.get("kind") != "inflight-requirement-scope-request/v1":
        raise ValueError("kind must be inflight-requirement-scope-request/v1")
    root = {
        "requestRevision": _ref(payload.get("requestRevision"), "requestRevision"),
        "planRef": _ref(payload.get("planRef"), "planRef"),
        "activePhaseRef": _ref(payload.get("activePhaseRef"), "activePhaseRef"),
        "activePhaseRevision": _ref(payload.get("activePhaseRevision"), "activePhaseRevision"),
        "sourceInstructionRef": _ref(payload.get("sourceInstructionRef"), "sourceInstructionRef"),
    }
    items = payload.get("items")
    if not isinstance(items, list) or not items:
        raise ValueError("items must be a non-empty array")
    seen = set()
    decisions = []
    for index, item in enumerate(items):
        if not isinstance(item, dict):
            raise ValueError(f"items[{index}] must be an object")
        item_id = _ref(item.get("requirementId"), f"items[{index}].requirementId")
        if item_id in seen:
            raise ValueError("requirement ids must be unique")
        seen.add(item_id)
        owner = _ref(item.get("ownerRef"), f"items[{index}].ownerRef", True)
        current = _flag(item.get("affectsCurrentPhase"), f"items[{index}].affectsCurrentPhase")
        successor = _flag(item.get("affectsSuccessorPhases"), f"items[{index}].affectsSuccessorPhases")
        plan_wide = _flag(item.get("changesPlanWideInvariant"), f"items[{index}].changesPlanWideInvariant")
        current_contract = _flag(item.get("changesCurrentPhaseContract"), f"items[{index}].changesCurrentPhaseContract")
        successor_contract = _flag(item.get("changesSuccessorContract"), f"items[{index}].changesSuccessorContract")
        evidence = _refs(item.get("evidenceRefs"), f"items[{index}].evidenceRefs")
        missing = _refs(item.get("missingFacts"), f"items[{index}].missingFacts")
        conflicts = _refs(item.get("conflictingFacts"), f"items[{index}].conflictingFacts")
        if owner is None or missing or conflicts:
            disposition = "require_context"
        elif plan_wide:
            disposition = "plan_wide"
        elif current and successor:
            disposition = "current_and_successor"
        elif current:
            disposition = "phase_local"
        elif successor:
            disposition = "successor_handoff"
        else:
            disposition = "separate_workstream"
        active_amendment = disposition in {"plan_wide", "current_and_successor", "phase_local"} and (current or current_contract)
        successor_handoff = disposition in {"plan_wide", "current_and_successor", "successor_handoff"} and (successor or successor_contract or plan_wide)
        decisions.append({
            "requirementId": item_id,
            "ownerRef": owner,
            "disposition": disposition,
            "evidenceRefs": evidence,
            "missingFacts": missing,
            "conflictingFacts": conflicts,
            "documentActions": {
                "activePhaseAmendment": active_amendment,
                "planWideBindingAmendment": disposition == "plan_wide",
                "successorRequirementHandoff": successor_handoff,
                "separatePlanRequired": disposition == "separate_workstream",
            },
            "phaseReassessmentRequired": active_amendment,
            "modeReassessmentRequired": active_amendment or disposition == "plan_wide",
        })
    decisions.sort(key=lambda item: item["requirementId"])
    summary = {key: sum(item["disposition"] == key for item in decisions) for key in (
        "phase_local", "plan_wide", "successor_handoff", "current_and_successor", "separate_workstream", "require_context"
    )}
    result = {
        "kind": "inflight-requirement-scope-decision/v1",
        **root,
        "decisions": decisions,
        "summary": summary,
        "authorityEffect": "none",
    }
    result["decisionDigest"] = _digest(result)
    return result
