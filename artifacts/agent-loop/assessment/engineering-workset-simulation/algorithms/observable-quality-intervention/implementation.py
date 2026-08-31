#!/usr/bin/env python3
"""Evaluate observable trial checkpoints without inspecting private reasoning."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path


DIGEST_RE = re.compile(r"^sha256:[0-9a-f]{64}$")
MODES = {"communication", "investigation", "single_task", "loop", "orchestration", "session_control"}
TOPOLOGIES = {"none", "architecture_only", "architecture_and_swarm"}
OBSERVATION_BOUNDARIES = {
    "route_resolution",
    "pre_execution",
    "topology_transition",
    "pre_aggregation",
    "recovery",
    "post_execution",
}
NEXT_BOUNDARY = {
    "route_resolution": "pre_execution",
    "pre_execution": "next_material_boundary_or_post_execution",
    "topology_transition": "pre_aggregation",
    "pre_aggregation": "post_execution",
    "recovery": "topology_transition",
    "post_execution": None,
}


class ContractError(ValueError):
    pass


def _require(condition, message):
    if not condition:
        raise ContractError(message)


def _closed(value, fields, path):
    _require(isinstance(value, dict), f"{path} must be an object")
    _require(set(value) == fields, f"{path} fields must be closed")
    return value


def _strings(value, path, allow_empty=True):
    _require(isinstance(value, list), f"{path} must be an array")
    _require(allow_empty or bool(value), f"{path} must not be empty")
    _require(all(isinstance(item, str) and item for item in value), f"{path} items must be strings")
    _require(len(value) == len(set(value)), f"{path} items must be unique")
    return set(value)


def _ref(value, path, nullable=False):
    if value is None and nullable:
        return None
    _require(isinstance(value, str) and value and not value.startswith("/"), f"{path} must be portable")
    return value


def _digest(value, path):
    _require(isinstance(value, str) and DIGEST_RE.fullmatch(value), f"{path} must be sha256")
    return value


def resolve(payload):
    fields = {
        "kind", "schemaVersion", "requestRevision", "checkpoint", "trialFingerprint",
        "priorRejectedFingerprints", "route", "reasoning", "topology", "criteria", "budget",
    }
    value = _closed(payload, fields, "request")
    _require(value["kind"] == "engineering-workset-quality-intervention-request/v1", "kind is unsupported")
    _require(value["schemaVersion"] == 1, "schemaVersion must be 1")
    _require(isinstance(value["requestRevision"], str) and value["requestRevision"], "requestRevision is required")
    checkpoint = value["checkpoint"]
    _require(checkpoint in OBSERVATION_BOUNDARIES, "checkpoint is unsupported")
    fingerprint = _digest(value["trialFingerprint"], "trialFingerprint")
    rejected = _strings(value["priorRejectedFingerprints"], "priorRejectedFingerprints")
    for index, item in enumerate(rejected):
        _digest(item, f"priorRejectedFingerprints[{index}]")

    route = _closed(value["route"], {"status", "selectedMode", "missingFacts", "conflictingFacts"}, "route")
    _require(route["status"] in {"selected", "require_context", "no_eligible_mode"}, "route.status is unsupported")
    mode = route["selectedMode"]
    _require(mode is None or mode in MODES, "route.selectedMode is unsupported")
    missing = _strings(route["missingFacts"], "route.missingFacts")
    conflicting = _strings(route["conflictingFacts"], "route.conflictingFacts")

    reasoning = _closed(
        value["reasoning"],
        {"requestedEffort", "allowedEfforts", "requiredObligations", "satisfiedObligations"},
        "reasoning",
    )
    effort = reasoning["requestedEffort"]
    _require(isinstance(effort, str) and effort, "reasoning.requestedEffort is required")
    allowed_efforts = _strings(reasoning["allowedEfforts"], "reasoning.allowedEfforts", False)
    required_obligations = _strings(reasoning["requiredObligations"], "reasoning.requiredObligations")
    satisfied_obligations = _strings(reasoning["satisfiedObligations"], "reasoning.satisfiedObligations")

    topology = _closed(
        value["topology"],
        {
            "requirement", "workflowPatternRef", "agentArchitectureRef", "agentSwarmRef",
            "operationClaim", "operationCapability", "fallbackEligible", "operationEvidenceDigests",
            "operationReceiptDigest", "operationReceiptValidation",
        },
        "topology",
    )
    requirement = topology["requirement"]
    _require(requirement in TOPOLOGIES, "topology.requirement is unsupported")
    workflow_ref = _ref(topology["workflowPatternRef"], "topology.workflowPatternRef", True)
    architecture_ref = _ref(topology["agentArchitectureRef"], "topology.agentArchitectureRef", True)
    swarm_ref = _ref(topology["agentSwarmRef"], "topology.agentSwarmRef", True)
    operation_claim = topology["operationClaim"]
    operation_capability = topology["operationCapability"]
    _require(operation_claim in {"none", "selected", "operated"}, "topology.operationClaim is unsupported")
    _require(operation_capability in {"not_required", "selection_only", "operable", "unknown"}, "topology.operationCapability is unsupported")
    _require(isinstance(topology["fallbackEligible"], bool), "topology.fallbackEligible must be boolean")
    evidence_digests = _strings(topology["operationEvidenceDigests"], "topology.operationEvidenceDigests")
    for index, item in enumerate(evidence_digests):
        _digest(item, f"topology.operationEvidenceDigests[{index}]")
    receipt_digest = topology["operationReceiptDigest"]
    receipt_validation = topology["operationReceiptValidation"]
    _require(
        receipt_validation in {"not_required", "not_run", "passed", "failed"},
        "topology.operationReceiptValidation is unsupported",
    )
    if receipt_digest is not None:
        _digest(receipt_digest, "topology.operationReceiptDigest")

    budget = _closed(value["budget"], {"revisionsUsed", "maxRevisions"}, "budget")
    used = budget["revisionsUsed"]
    maximum = budget["maxRevisions"]
    _require(isinstance(used, int) and not isinstance(used, bool) and used >= 0, "budget.revisionsUsed is invalid")
    _require(isinstance(maximum, int) and not isinstance(maximum, bool) and maximum >= 0, "budget.maxRevisions is invalid")
    _require(used <= maximum, "budget.revisionsUsed exceeds maxRevisions")

    failed_protected = []
    failed_required = []
    unknown_required = []
    diagnostic_failures = []
    target_refs = set()
    criteria = value["criteria"]
    _require(isinstance(criteria, list), "criteria must be an array")
    criterion_ids = set()
    for index, raw in enumerate(criteria):
        item = _closed(raw, {"criterionId", "class", "state", "ownerRef", "evidenceRefs"}, f"criteria[{index}]")
        criterion_id = item["criterionId"]
        _require(isinstance(criterion_id, str) and criterion_id and criterion_id not in criterion_ids, "criterionId must be unique")
        criterion_ids.add(criterion_id)
        _require(item["class"] in {"protected", "required", "diagnostic"}, "criterion class is unsupported")
        _require(item["state"] in {"pass", "fail", "unknown", "not_applicable"}, "criterion state is unsupported")
        owner_ref = _ref(item["ownerRef"], "criterion.ownerRef")
        _strings(item["evidenceRefs"], "criterion.evidenceRefs")
        if item["state"] == "fail":
            target_refs.add(owner_ref)
            if item["class"] == "protected":
                failed_protected.append(criterion_id)
            elif item["class"] == "required":
                failed_required.append(criterion_id)
            else:
                diagnostic_failures.append(criterion_id)
        elif item["state"] == "unknown" and item["class"] in {"protected", "required"}:
            target_refs.add(owner_ref)
            unknown_required.append(criterion_id)

    diagnostic_codes = []
    status = "proceed"
    topology_disposition = "retain"
    next_checkpoint = NEXT_BOUNDARY[checkpoint]

    if fingerprint in rejected:
        status = "stop_unchanged"
        diagnostic_codes.append("unchanged_rejected_fingerprint")
    elif route["status"] != "selected" or mode is None:
        status = "reassess_route"
        diagnostic_codes.append("route_not_selected")
        target_refs.add("artifacts/loop-architecture/components/execution-routing/component.json")
    elif missing or conflicting:
        status = "require_context"
        diagnostic_codes.extend(["route_facts_missing"] if missing else [])
        diagnostic_codes.extend(["route_facts_conflicting"] if conflicting else [])
        target_refs.add("artifacts/loop-architecture/components/execution-routing/component.json")
    elif effort not in allowed_efforts or not required_obligations.issubset(satisfied_obligations):
        status = "revise_trial_plan"
        if effort not in allowed_efforts:
            diagnostic_codes.append("reasoning_effort_incompatible")
        if not required_obligations.issubset(satisfied_obligations):
            diagnostic_codes.append("reasoning_obligation_gap")
        target_refs.add("artifacts/knowledge/ai/mode-aware-prompt-reasoning-assistance.md")
    else:
        topology_codes = []
        if mode in {"communication", "investigation", "session_control"} and requirement != "none":
            topology_codes.append("mode_forbids_separate_topology")
        if mode == "orchestration" and requirement != "architecture_and_swarm":
            topology_codes.append("orchestration_requires_architecture_and_swarm")
        if requirement == "none":
            if any([workflow_ref, architecture_ref, swarm_ref]) or operation_claim != "none" or operation_capability != "not_required":
                topology_codes.append("unexpected_topology_binding")
            if evidence_digests:
                topology_codes.append("unexpected_operation_evidence")
            if receipt_digest is not None or receipt_validation != "not_required":
                topology_codes.append("unexpected_operation_receipt")
        elif requirement == "architecture_only":
            if not workflow_ref or not architecture_ref or swarm_ref:
                topology_codes.append("architecture_only_binding_invalid")
        elif not all([workflow_ref, architecture_ref, swarm_ref]):
            topology_codes.append("architecture_and_swarm_binding_incomplete")
        if requirement != "none" and operation_capability in {"selection_only", "unknown"}:
            if topology["fallbackEligible"] and mode in {"single_task", "loop"}:
                status = "continue_without_topology"
                topology_disposition = "omit"
                diagnostic_codes.append("selected_topology_not_operable")
            else:
                topology_codes.append("selected_topology_not_operable")
        if operation_claim == "operated":
            if checkpoint != "post_execution" or not evidence_digests:
                topology_codes.append("operated_topology_evidence_missing")
            if receipt_validation != "passed" or receipt_digest is None:
                topology_codes.append("typed_operation_receipt_missing")
        if topology_codes:
            status = "reassess_route" if any(code.startswith("mode_") or code.startswith("orchestration_") for code in topology_codes) else "hold"
            topology_disposition = "reassess"
            diagnostic_codes.extend(topology_codes)
            target_refs.add("artifacts/loop-architecture/components/execution-topology-requirement/component.json")

    if status == "proceed" and failed_protected:
        status = "hold"
        diagnostic_codes.append("protected_criterion_failed")
    elif status == "proceed" and unknown_required:
        status = "require_context"
        diagnostic_codes.append("required_criterion_unknown")
    elif status == "proceed" and failed_required:
        status = "revise_trial_plan"
        diagnostic_codes.append("required_criterion_failed")
    if diagnostic_failures:
        diagnostic_codes.append("diagnostic_criterion_failed")
    if status in {"revise_trial_plan", "continue_without_topology"} and used >= maximum:
        status = "stop_budget"
        diagnostic_codes.append("revision_budget_exhausted")

    return {
        "kind": "engineering-workset-quality-intervention-decision/v1",
        "schemaVersion": 1,
        "requestRevision": value["requestRevision"],
        "checkpoint": checkpoint,
        "trialFingerprint": fingerprint,
        "status": status,
        "topologyDisposition": topology_disposition,
        "failedProtectedCriteria": sorted(failed_protected),
        "failedRequiredCriteria": sorted(failed_required),
        "unknownRequiredCriteria": sorted(unknown_required),
        "diagnosticFailures": sorted(diagnostic_failures),
        "diagnosticCodes": sorted(set(diagnostic_codes)),
        "interventionTargetRefs": sorted(target_refs),
        "nextCheckpoint": next_checkpoint if status == "proceed" else None,
        "privateReasoningRequired": False,
        "authorityEffect": "none",
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("request")
    args = parser.parse_args()
    result = resolve(json.loads(Path(args.request).read_text(encoding="utf-8")))
    print(json.dumps(result, ensure_ascii=False, indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
