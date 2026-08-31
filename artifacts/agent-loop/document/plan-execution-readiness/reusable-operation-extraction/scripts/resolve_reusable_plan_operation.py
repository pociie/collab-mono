#!/usr/bin/env python3
"""Resolve a plan-derived operation against current native source owners."""

from __future__ import annotations

import argparse
import copy
import hashlib
import json
import re
from pathlib import Path
from typing import Any


DIGEST_RE = re.compile(r"^sha256:[0-9a-f]{64}$")


class ContractError(ValueError):
    pass


def _require(condition: bool, message: str) -> None:
    if not condition:
        raise ContractError(message)


def _closed(value: Any, fields: set[str], path: str) -> dict[str, Any]:
    _require(isinstance(value, dict), f"{path} must be an object")
    _require(set(value) == fields, f"{path} fields must be closed")
    return value


def _digest(value: Any, path: str) -> str:
    _require(isinstance(value, str) and DIGEST_RE.fullmatch(value) is not None, f"{path} must be sha256")
    return value


def _ref(value: Any, path: str) -> str:
    _require(isinstance(value, str) and value, f"{path} is required")
    _require(not value.startswith(("/", "~", "file:")) and "\\" not in value, f"{path} must be portable")
    _require(".." not in Path(value.split("#", 1)[0]).parts, f"{path} must not traverse parents")
    return value


def _ids(value: Any, path: str, *, allow_empty: bool = False) -> list[str]:
    _require(isinstance(value, list), f"{path} must be an array")
    _require(allow_empty or bool(value), f"{path} must not be empty")
    _require(all(isinstance(item, str) and item for item in value), f"{path} must contain non-empty strings")
    _require(len(value) == len(set(value)), f"{path} must be unique")
    return list(value)


def _ref_digest_list(value: Any, path: str) -> list[dict[str, str]]:
    _require(isinstance(value, list) and value, f"{path} must not be empty")
    result = []
    refs = set()
    for index, raw in enumerate(value):
        item = _closed(raw, {"ref", "digest"}, f"{path}[{index}]")
        ref = _ref(item["ref"], f"{path}[{index}].ref")
        _require(ref not in refs, f"{path} refs must be unique")
        refs.add(ref)
        result.append({"ref": ref, "digest": _digest(item["digest"], f"{path}[{index}].digest")})
    return sorted(result, key=lambda item: item["ref"])


def _decision_digest(value: dict[str, Any]) -> str:
    material = copy.deepcopy(value)
    material.pop("decisionDigest", None)
    encoded = json.dumps(material, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return "sha256:" + hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def resolve(payload: Any) -> dict[str, Any]:
    root = _closed(payload, {
        "kind", "schemaVersion", "requestRevision", "planBinding",
        "currentSourceBinding", "operationScope", "priorEvidence", "authorityEffect",
    }, "request")
    _require(root["kind"] == "reusable-plan-operation-extraction-request/v1", "request kind is unsupported")
    _require(root["schemaVersion"] == 1, "schemaVersion must be 1")
    _require(isinstance(root["requestRevision"], str) and root["requestRevision"], "requestRevision is required")
    _require(root["authorityEffect"] == "none", "authorityEffect must be none")

    plan = _closed(root["planBinding"], {
        "planId", "roadmapRef", "roadmapRevision", "roadmapDigest",
        "objectiveIds", "reusableBindingRefs",
    }, "planBinding")
    _require(isinstance(plan["planId"], str) and plan["planId"], "planBinding.planId is required")
    roadmap_ref = _ref(plan["roadmapRef"], "planBinding.roadmapRef")
    _require(isinstance(plan["roadmapRevision"], str) and plan["roadmapRevision"], "planBinding.roadmapRevision is required")
    _digest(plan["roadmapDigest"], "planBinding.roadmapDigest")
    plan_objectives = _ids(plan["objectiveIds"], "planBinding.objectiveIds")
    reusable_bindings = _ref_digest_list(plan["reusableBindingRefs"], "planBinding.reusableBindingRefs")

    source = _closed(root["currentSourceBinding"], {
        "sourceRevision", "structureDigest", "discoveryComplete",
        "structureEvidenceRefs", "ownerBindings",
    }, "currentSourceBinding")
    _require(isinstance(source["sourceRevision"], str) and source["sourceRevision"], "currentSourceBinding.sourceRevision is required")
    structure_digest = _digest(source["structureDigest"], "currentSourceBinding.structureDigest")
    _require(isinstance(source["discoveryComplete"], bool), "currentSourceBinding.discoveryComplete must be boolean")
    structure_evidence = _ref_digest_list(source["structureEvidenceRefs"], "currentSourceBinding.structureEvidenceRefs")
    _require(isinstance(source["ownerBindings"], list) and source["ownerBindings"], "currentSourceBinding.ownerBindings must not be empty")
    owners: dict[str, dict[str, str]] = {}
    owner_refs = set()
    for index, raw in enumerate(source["ownerBindings"]):
        item = _closed(raw, {"responsibilityId", "ref", "digest"}, f"currentSourceBinding.ownerBindings[{index}]")
        responsibility_id = item["responsibilityId"]
        _require(isinstance(responsibility_id, str) and responsibility_id, "owner responsibilityId is required")
        _require(responsibility_id not in owners, "owner responsibilityId must be unique")
        ref = _ref(item["ref"], f"currentSourceBinding.ownerBindings[{index}].ref")
        _require(ref not in owner_refs, "owner refs must be unique")
        owner_refs.add(ref)
        owners[responsibility_id] = {
            "responsibilityId": responsibility_id,
            "ref": ref,
            "digest": _digest(item["digest"], f"currentSourceBinding.ownerBindings[{index}].digest"),
        }

    scope = _closed(root["operationScope"], {
        "operationId", "selectedObjectiveIds", "requiredResponsibilityIds",
        "evidenceClasses", "providerClass",
    }, "operationScope")
    _require(isinstance(scope["operationId"], str) and scope["operationId"], "operationScope.operationId is required")
    selected_objectives = _ids(scope["selectedObjectiveIds"], "operationScope.selectedObjectiveIds")
    _require(set(selected_objectives).issubset(set(plan_objectives)), "selected objectives must belong to the bound plan")
    required_responsibilities = _ids(scope["requiredResponsibilityIds"], "operationScope.requiredResponsibilityIds")
    evidence_classes = _ids(scope["evidenceClasses"], "operationScope.evidenceClasses")
    provider_class = scope["providerClass"]
    _require(provider_class is None or (isinstance(provider_class, str) and provider_class), "operationScope.providerClass is invalid")

    blockers = []
    if not source["discoveryComplete"]:
        blockers.append("current_source_discovery_incomplete")
    missing_responsibilities = sorted(set(required_responsibilities) - set(owners))
    blockers.extend(f"missing_current_owner:{item}" for item in missing_responsibilities)

    prior = root["priorEvidence"]
    _require(isinstance(prior, list), "priorEvidence must be an array")
    dispositions = []
    evidence_refs = set()
    for index, raw in enumerate(prior):
        item = _closed(raw, {
            "evidenceRef", "evidenceDigest", "sourceRevision", "phaseRef", "claimedOwnerRefs",
        }, f"priorEvidence[{index}]")
        evidence_ref = _ref(item["evidenceRef"], f"priorEvidence[{index}].evidenceRef")
        _require(evidence_ref not in evidence_refs, "prior evidence refs must be unique")
        evidence_refs.add(evidence_ref)
        evidence_digest = _digest(item["evidenceDigest"], f"priorEvidence[{index}].evidenceDigest")
        evidence_source_revision = item["sourceRevision"]
        _require(
            evidence_source_revision is None or (isinstance(evidence_source_revision, str) and evidence_source_revision),
            f"priorEvidence[{index}].sourceRevision is invalid",
        )
        phase_ref = item["phaseRef"]
        if phase_ref is not None:
            _ref(phase_ref, f"priorEvidence[{index}].phaseRef")
        claimed_owner_refs = _ids(item["claimedOwnerRefs"], f"priorEvidence[{index}].claimedOwnerRefs", allow_empty=True)
        for owner_index, owner_ref in enumerate(claimed_owner_refs):
            _ref(owner_ref, f"priorEvidence[{index}].claimedOwnerRefs[{owner_index}]")

        if evidence_source_revision is None or not claimed_owner_refs:
            disposition = "require_context"
            reasons = ["evidence_applicability_identity_incomplete"]
        elif evidence_source_revision != source["sourceRevision"]:
            disposition = "historical_only"
            reasons = ["source_revision_changed"]
        elif not set(claimed_owner_refs).issubset(owner_refs):
            disposition = "historical_only"
            reasons = ["native_owner_identity_changed"]
        else:
            disposition = "candidate_supporting"
            reasons = ["exact_source_and_owner_identity_match", "independent_validation_still_required"]

        dispositions.append({
            "evidenceRef": evidence_ref,
            "evidenceDigest": evidence_digest,
            "phaseRef": phase_ref,
            "disposition": disposition,
            "use": "supporting_only",
            "reasonCodes": reasons,
        })

    current_bindings = [owners[item] for item in sorted(set(required_responsibilities) & set(owners))]
    next_steps = [
        "route_bounded_scopes_against_current_execution_routing",
        "resolve_current_reusable_artifact_workflow_and_topology",
        "bind_working_memory_and_freeze_operation_round",
    ]
    if provider_class is not None:
        next_steps.append("qualify_requested_provider_adapter")
    next_steps.extend([
        "operate_and_independently_validate",
        "settle_and_classify_native_owner_findings",
    ])

    result = {
        "kind": "reusable-plan-operation-resolution/v1",
        "schemaVersion": 1,
        "requestRevision": root["requestRevision"],
        "status": "ready_for_routing" if not blockers else "require_current_source",
        "planId": plan["planId"],
        "roadmapRef": roadmap_ref,
        "roadmapRevision": plan["roadmapRevision"],
        "sourceRevision": source["sourceRevision"],
        "structureDigest": structure_digest,
        "operationId": scope["operationId"],
        "selectedObjectiveIds": sorted(selected_objectives),
        "evidenceClasses": sorted(evidence_classes),
        "reusableBindingRefs": reusable_bindings,
        "structureEvidenceRefs": structure_evidence,
        "currentNativeOwnerBindings": current_bindings,
        "priorEvidenceDispositions": sorted(dispositions, key=lambda item: item["evidenceRef"]),
        "phaseBindingRequired": False,
        "historicalEvidenceCannotSelectCurrentStructure": True,
        "providerProjection": {
            "providerClass": provider_class,
            "semanticOwner": False,
            "architectureSelectionEffect": "none",
        },
        "blockers": blockers,
        "requiredNextSteps": next_steps,
        "authorityEffect": "none",
    }
    result["decisionDigest"] = _decision_digest(result)
    return result


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input")
    parser.add_argument("--pretty", action="store_true")
    args = parser.parse_args()
    try:
        payload = json.loads(Path(args.input).read_text(encoding="utf-8"))
        result = resolve(payload)
    except (OSError, json.JSONDecodeError, ContractError) as error:
        print(json.dumps({"valid": False, "finding": str(error), "authorityEffect": "none"}, ensure_ascii=False, sort_keys=True, indent=2))
        return 1
    print(json.dumps(result, ensure_ascii=False, sort_keys=True, indent=2 if args.pretty else None))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
