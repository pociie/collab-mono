"""Deterministic, tool-neutral work-understanding and change propagation."""

from __future__ import annotations

import hashlib
import json


COMPONENT_ORDER = (
    "execution-routing",
    "mode-reasoning-control",
    "artifact-reuse-resolution",
    "execution-topology-requirement",
    "agentic-architecture",
    "agent-execution-topology-selection",
    "agent-architecture-coordination",
    "workflow-execution-coordination",
    "work-queue-coordination",
    "adaptive-execution-control",
)

DIMENSION_FIELDS = (
    ("objective", "objectiveRefs"),
    ("outcome", "outcomeRefs"),
    ("requirement", "requirementRefs"),
    ("concern", "concernRefs"),
    ("bounded_context", "boundedContextRefs"),
    ("responsibility", "responsibilityRefs"),
    ("dependency", "dependencyRefs"),
    ("contract", "contractRefs"),
    ("capability", "capabilityRefs"),
    ("effect", "effectRefs"),
    ("acceptance", "acceptanceRefs"),
    ("structure", "structureRefs"),
    ("lifecycle_state", "lifecycleStateRefs"),
    ("evidence", "evidenceRefs"),
)
DIMENSIONS = tuple(dimension for dimension, _ in DIMENSION_FIELDS)
WORK_STATES = {
    "planned",
    "ready",
    "active",
    "held",
    "settled",
    "failed",
    "superseded",
}
RELATIONS = {
    "overlaps",
    "depends_on",
    "blocks",
    "invalidates",
    "supersedes",
    "conflicts",
    "unknown",
    "unaffected",
}
BOUNDARY_KINDS = {"direct", "structured", "hitl"}
CONTROL_SURFACES = {
    "component_successor",
    "coordination_plan",
    "workflow_ready_frontier",
}
GATE_DISPOSITIONS = {"open", "hold", "block"}
RECEIPT_KINDS = (
    "structure_resolution",
    "owner_acceptance",
    "application",
    "verification",
    "accepted_outcome_join",
)
RUBRIC_REF = (
    "artifacts/loop-architecture/components/adaptive-execution-control/algorithms/"
    "work-change-propagation-resolution/evaluation/rubric.json"
)


def _exact_object(value, keys, name):
    if not isinstance(value, dict):
        raise ValueError(f"{name} must be an object")
    actual = set(value)
    expected = set(keys)
    if actual != expected:
        missing = sorted(expected - actual)
        unexpected = sorted(actual - expected)
        details = []
        if missing:
            details.append("missing " + ", ".join(missing))
        if unexpected:
            details.append("unexpected " + ", ".join(unexpected))
        raise ValueError(f"{name} has invalid fields: {'; '.join(details)}")
    return value


def _string(value, name, *, nullable=False):
    if nullable and value is None:
        return None
    if not isinstance(value, str) or not value:
        suffix = " or null" if nullable else ""
        raise ValueError(f"{name} must be a non-empty string{suffix}")
    return value


def _strings(value, name, *, non_empty=False):
    if not isinstance(value, list) or any(
        not isinstance(item, str) or not item for item in value
    ):
        raise ValueError(f"{name} must be an array of non-empty strings")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must contain unique values")
    if non_empty and not value:
        raise ValueError(f"{name} must not be empty")
    return sorted(value)


def _canonical_digest(value):
    encoded = json.dumps(
        value,
        ensure_ascii=False,
        sort_keys=True,
        separators=(",", ":"),
    ).encode("utf-8")
    return "sha256:" + hashlib.sha256(encoded).hexdigest()


def _normalize_change(value):
    change = _exact_object(
        value,
        {
            "kind", "previousRevision", "successorRevision", "status",
            "changedMaterialPaths", "resumeComponentId", "reasonCodes",
            "repeatedBlocker", "authorityEffect",
        },
        "changeDecision",
    )
    if change["kind"] != "material-change-reassessment-decision/v1":
        raise ValueError("changeDecision.kind is unsupported")
    if change["status"] not in {"reassess", "hold", "no_change"}:
        raise ValueError("changeDecision.status is unsupported")
    if change["authorityEffect"] != "none":
        raise ValueError("changeDecision.authorityEffect must equal none")
    if change["resumeComponentId"] is not None and change["resumeComponentId"] not in COMPONENT_ORDER:
        raise ValueError("changeDecision.resumeComponentId is unsupported")
    if not isinstance(change["repeatedBlocker"], bool):
        raise ValueError("changeDecision.repeatedBlocker must be boolean")
    return {
        **change,
        "previousRevision": _string(change["previousRevision"], "changeDecision.previousRevision"),
        "successorRevision": _string(change["successorRevision"], "changeDecision.successorRevision"),
        "changedMaterialPaths": _strings(change["changedMaterialPaths"], "changeDecision.changedMaterialPaths"),
        "reasonCodes": _strings(change["reasonCodes"], "changeDecision.reasonCodes"),
    }


def _normalize_candidate(value):
    candidate = _exact_object(
        value, {"kind", "candidateRef", "reallocationRef", "structureRevision"},
        "successorCandidate",
    )
    if candidate["kind"] not in {
        "none", "component_reassessment", "execution_shape",
        "topology_reallocation", "workflow_successor",
    }:
        raise ValueError("successorCandidate.kind is unsupported")
    return {
        "kind": candidate["kind"],
        "candidateRef": _string(candidate["candidateRef"], "successorCandidate.candidateRef", nullable=True),
        "reallocationRef": _string(candidate["reallocationRef"], "successorCandidate.reallocationRef", nullable=True),
        "structureRevision": _string(candidate["structureRevision"], "successorCandidate.structureRevision"),
    }


def _normalize_path(value):
    path = _exact_object(
        value,
        {"boundaryKind", "controlSurface", "controlRef", "runtimeOwnerRef", "humanDecisionRef"},
        "path",
    )
    if path["boundaryKind"] not in BOUNDARY_KINDS:
        raise ValueError("path.boundaryKind is unsupported")
    if path["controlSurface"] not in CONTROL_SURFACES:
        raise ValueError("path.controlSurface is unsupported")
    return {
        "boundaryKind": path["boundaryKind"],
        "controlSurface": path["controlSurface"],
        "controlRef": _string(path["controlRef"], "path.controlRef", nullable=True),
        "runtimeOwnerRef": _string(path["runtimeOwnerRef"], "path.runtimeOwnerRef", nullable=True),
        "humanDecisionRef": _string(path["humanDecisionRef"], "path.humanDecisionRef", nullable=True),
    }


def _normalize_semantic_boundary(value):
    semantic = _exact_object(
        value,
        {"decisionDigest", "alignmentDecisionDigest", "alignmentStatus", "gateDisposition"},
        "semanticBoundary",
    )
    for field in ("decisionDigest", "alignmentDecisionDigest"):
        decision_digest = _string(semantic[field], f"semanticBoundary.{field}")
        if not decision_digest.startswith("sha256:") or len(decision_digest) != 71:
            raise ValueError(f"semanticBoundary.{field} must be sha256:<64 hex>")
        try:
            int(decision_digest[7:], 16)
        except ValueError as error:
            raise ValueError(f"semanticBoundary.{field} must be sha256:<64 hex>") from error
    if semantic["alignmentStatus"] not in {
        "aligned",
        "aligned_with_qualifications",
        "clarification_required",
        "conflict",
        "rejected",
        "round_limit_reached",
    }:
        raise ValueError("semanticBoundary.alignmentStatus is unsupported")
    if semantic["gateDisposition"] not in GATE_DISPOSITIONS:
        raise ValueError("semanticBoundary.gateDisposition is unsupported")
    if semantic["gateDisposition"] == "open" and semantic["alignmentStatus"] not in {
        "aligned", "aligned_with_qualifications"
    }:
        raise ValueError("an open semantic boundary requires receiver-understanding alignment")
    return dict(semantic)


def _semantic_keys(ref_field):
    return {
        ref_field, "revision", *(field for _, field in DIMENSION_FIELDS),
        "invalidatedEvidenceRefs",
    }


def _normalize_semantics(value, name, ref_field):
    raw = _exact_object(value, _semantic_keys(ref_field), name)
    normalized = {
        ref_field: _string(raw[ref_field], f"{name}.{ref_field}"),
        "revision": _string(raw["revision"], f"{name}.revision"),
    }
    for _, field in DIMENSION_FIELDS:
        normalized[field] = _strings(raw[field], f"{name}.{field}")
    normalized["invalidatedEvidenceRefs"] = _strings(
        raw["invalidatedEvidenceRefs"], f"{name}.invalidatedEvidenceRefs"
    )
    return normalized


def _normalize_work_item(value, index):
    name = f"workImpact.currentWorkState.items[{index}]"
    keys = {
        "workItemRef", "revision", "state", "componentIds",
        *(field for _, field in DIMENSION_FIELDS), "invalidatedEvidenceRefs",
    }
    raw = _exact_object(value, keys, name)
    if raw["state"] not in WORK_STATES:
        raise ValueError(f"{name}.state is unsupported")
    components = _strings(raw["componentIds"], f"{name}.componentIds", non_empty=True)
    unsupported = sorted(set(components) - set(COMPONENT_ORDER))
    if unsupported:
        raise ValueError(f"{name}.componentIds contains unsupported component: {unsupported[0]}")
    result = {
        "workItemRef": _string(raw["workItemRef"], f"{name}.workItemRef"),
        "revision": _string(raw["revision"], f"{name}.revision"),
        "state": raw["state"],
        "componentIds": [item for item in COMPONENT_ORDER if item in components],
    }
    for _, field in DIMENSION_FIELDS:
        result[field] = _strings(raw[field], f"{name}.{field}")
    result["invalidatedEvidenceRefs"] = _strings(
        raw["invalidatedEvidenceRefs"], f"{name}.invalidatedEvidenceRefs"
    )
    return result


def _normalize_work_impact(value):
    impact = _exact_object(
        value, {"propagatedWork", "currentWorkState", "declaredRelations"}, "workImpact"
    )
    propagated = _normalize_semantics(
        impact["propagatedWork"], "workImpact.propagatedWork", "workRef"
    )
    state = _exact_object(
        impact["currentWorkState"],
        {"revision", "structureState", "previousStructureRevision", "currentStructureRevision", "items"},
        "workImpact.currentWorkState",
    )
    if state["structureState"] not in {"unchanged", "changed", "unknown"}:
        raise ValueError("workImpact.currentWorkState.structureState is unsupported")
    previous_structure = _string(
        state["previousStructureRevision"], "workImpact.currentWorkState.previousStructureRevision"
    )
    current_structure = _string(
        state["currentStructureRevision"], "workImpact.currentWorkState.currentStructureRevision"
    )
    if state["structureState"] == "unchanged" and previous_structure != current_structure:
        raise ValueError("unchanged currentWorkState structure revisions must match")
    if state["structureState"] == "changed" and previous_structure == current_structure:
        raise ValueError("changed currentWorkState structure revisions must differ")
    if not isinstance(state["items"], list) or not state["items"]:
        raise ValueError("workImpact.currentWorkState.items must not be empty")
    items = [_normalize_work_item(item, index) for index, item in enumerate(state["items"])]
    item_refs = [item["workItemRef"] for item in items]
    if len(item_refs) != len(set(item_refs)):
        raise ValueError("workImpact.currentWorkState.items must contain unique workItemRef values")
    items.sort(key=lambda item: item["workItemRef"])

    relations = impact["declaredRelations"]
    if not isinstance(relations, list):
        raise ValueError("workImpact.declaredRelations must be an array")
    normalized_relations = []
    seen_relations = set()
    for index, raw in enumerate(relations):
        name = f"workImpact.declaredRelations[{index}]"
        relation = _exact_object(raw, {"workItemRef", "dimension", "relation", "sourceRefs"}, name)
        work_item_ref = _string(relation["workItemRef"], f"{name}.workItemRef")
        if work_item_ref not in item_refs:
            raise ValueError(f"{name}.workItemRef does not name a current work item")
        if relation["dimension"] not in DIMENSIONS:
            raise ValueError(f"{name}.dimension is unsupported")
        if relation["relation"] not in RELATIONS:
            raise ValueError(f"{name}.relation is unsupported")
        identity = (work_item_ref, relation["dimension"], relation["relation"])
        if identity in seen_relations:
            raise ValueError("workImpact.declaredRelations contains a duplicate relation")
        seen_relations.add(identity)
        normalized_relations.append({
            "workItemRef": work_item_ref,
            "dimension": relation["dimension"],
            "relation": relation["relation"],
            "sourceRefs": _strings(relation["sourceRefs"], f"{name}.sourceRefs", non_empty=True),
        })
    normalized_relations.sort(
        key=lambda item: (item["workItemRef"], DIMENSIONS.index(item["dimension"]), item["relation"])
    )
    return {
        "propagatedWork": propagated,
        "currentWorkState": {
            "revision": _string(state["revision"], "workImpact.currentWorkState.revision"),
            "structureState": state["structureState"],
            "previousStructureRevision": previous_structure,
            "currentStructureRevision": current_structure,
            "items": items,
        },
        "declaredRelations": normalized_relations,
    }


def _disposition(dimensions, relations):
    relation_kinds = {item["relation"] for item in relations}
    dimension_set = set(dimensions)
    if relation_kinds & {"conflicts", "unknown", "blocks"}:
        return "hold"
    if "supersedes" in relation_kinds:
        return "supersede"
    if "invalidates" in relation_kinds or dimension_set & {
        "requirement", "outcome", "contract", "acceptance", "evidence",
    }:
        return "revalidate"
    if dimension_set & {"capability", "effect"}:
        return "require_admission"
    if dimension_set & {"objective", "responsibility", "dependency", "structure", "lifecycle_state"}:
        return "replan"
    if dimension_set & {"concern", "bounded_context"}:
        return "rebind_context"
    return "continue"


def _resolve_work_impact(work_impact):
    propagated = work_impact["propagatedWork"]
    current = work_impact["currentWorkState"]
    declared_by_item = {}
    for relation in work_impact["declaredRelations"]:
        declared_by_item.setdefault(relation["workItemRef"], []).append(relation)

    decisions = []
    all_dimensions = set()
    all_relation_evidence = set()
    for item in current["items"]:
        relations = [
            dict(relation)
            for relation in declared_by_item.get(item["workItemRef"], [])
            if relation["relation"] != "unaffected"
        ]
        declared_dimensions = {relation["dimension"] for relation in relations}
        for dimension, field in DIMENSION_FIELDS:
            overlaps = sorted(set(propagated[field]) & set(item[field]))
            if overlaps and dimension not in declared_dimensions:
                relations.append({
                    "workItemRef": item["workItemRef"],
                    "dimension": dimension,
                    "relation": "overlaps",
                    "sourceRefs": overlaps,
                })
        relations.sort(key=lambda relation: (DIMENSIONS.index(relation["dimension"]), relation["relation"]))
        dimensions = [
            dimension for dimension in DIMENSIONS
            if any(relation["dimension"] == dimension for relation in relations)
        ]
        all_dimensions.update(dimensions)
        all_relation_evidence.update(ref for relation in relations for ref in relation["sourceRefs"])
        invalidated = sorted(
            (set(propagated["invalidatedEvidenceRefs"]) & set(item["evidenceRefs"]))
            | {
                ref for relation in relations
                if relation["dimension"] == "evidence" and relation["relation"] == "invalidates"
                for ref in relation["sourceRefs"]
            }
        )
        affected = bool(relations)
        decisions.append({
            "workItemRef": item["workItemRef"],
            "currentRevision": item["revision"],
            "currentState": item["state"],
            "componentIds": item["componentIds"],
            "affected": affected,
            "impactDimensions": dimensions,
            "relations": relations,
            "invalidatedEvidenceRefs": invalidated,
            "currentStructureRefs": item["structureRefs"],
            "disposition": _disposition(dimensions, relations) if affected else "continue",
        })

    affected_decisions = [item for item in decisions if item["affected"]]
    affected_refs = [item["workItemRef"] for item in affected_decisions]
    unaffected_refs = [item["workItemRef"] for item in decisions if not item["affected"]]
    affected_components = {component for item in affected_decisions for component in item["componentIds"]}
    resolved_structure_refs = sorted({
        ref for item in affected_decisions for ref in item["currentStructureRefs"]
    })
    structure_required = bool(affected_decisions) and (
        current["structureState"] != "unchanged" or "structure" in all_dimensions
    )
    missing_structure_bindings = sorted(
        item["workItemRef"] for item in affected_decisions
        if structure_required and not item["currentStructureRefs"]
    )
    return {
        "propagatedWorkRef": propagated["workRef"],
        "propagatedWorkRevision": propagated["revision"],
        "currentWorkRevision": current["revision"],
        "affectedWorkItemRefs": affected_refs,
        "unaffectedWorkItemRefs": unaffected_refs,
        "impactDimensions": [dimension for dimension in DIMENSIONS if dimension in all_dimensions],
        "workItemDecisions": decisions,
        "structureAssessment": {
            "required": structure_required,
            "state": current["structureState"],
            "previousRevision": current["previousStructureRevision"],
            "currentRevision": current["currentStructureRevision"],
            "affectedWorkItemRefs": affected_refs,
            "resolvedCurrentRefs": resolved_structure_refs,
            "missingBindingWorkItemRefs": missing_structure_bindings,
        },
        "directlyAffectedComponentIds": [
            component for component in COMPONENT_ORDER if component in affected_components
        ],
        "relationEvidenceRefs": sorted(all_relation_evidence),
    }


def _normalize_receipt(value, kind):
    if value is None:
        return None
    common = {"ref", "propagationId", "successorRevision", "status"}
    if kind == "structureResolution":
        keys = common | {"structureRevision", "resolvedStructureRefs", "evidenceRefs"}
    elif kind == "ownerAcceptance":
        keys = common | {"semanticDecisionDigest", "alignmentDecisionDigest"}
    elif kind == "verification":
        keys = common | {"evidenceRefs"}
    else:
        keys = common
    receipt = _exact_object(value, keys, f"receipts.{kind}")
    result = {
        "ref": _string(receipt["ref"], f"receipts.{kind}.ref"),
        "propagationId": _string(receipt["propagationId"], f"receipts.{kind}.propagationId"),
        "successorRevision": _string(receipt["successorRevision"], f"receipts.{kind}.successorRevision"),
        "status": _string(receipt["status"], f"receipts.{kind}.status"),
    }
    if kind == "structureResolution":
        result["structureRevision"] = _string(receipt["structureRevision"], "receipts.structureResolution.structureRevision")
        result["resolvedStructureRefs"] = _strings(
            receipt["resolvedStructureRefs"], "receipts.structureResolution.resolvedStructureRefs", non_empty=True
        )
        result["evidenceRefs"] = _strings(
            receipt["evidenceRefs"], "receipts.structureResolution.evidenceRefs", non_empty=True
        )
    if kind == "ownerAcceptance":
        result["semanticDecisionDigest"] = _string(
            receipt["semanticDecisionDigest"], "receipts.ownerAcceptance.semanticDecisionDigest"
        )
        result["alignmentDecisionDigest"] = _string(
            receipt["alignmentDecisionDigest"], "receipts.ownerAcceptance.alignmentDecisionDigest"
        )
    if kind == "verification":
        result["evidenceRefs"] = _strings(
            receipt["evidenceRefs"], "receipts.verification.evidenceRefs", non_empty=True
        )
    return result


def _normalize_receipts(value):
    receipts = _exact_object(
        value,
        {"structureResolution", "ownerAcceptance", "application", "verification", "acceptedOutcomeJoin"},
        "receipts",
    )
    return {
        "structureResolution": _normalize_receipt(receipts["structureResolution"], "structureResolution"),
        "ownerAcceptance": _normalize_receipt(receipts["ownerAcceptance"], "ownerAcceptance"),
        "application": _normalize_receipt(receipts["application"], "application"),
        "verification": _normalize_receipt(receipts["verification"], "verification"),
        "acceptedOutcomeJoin": _normalize_receipt(receipts["acceptedOutcomeJoin"], "acceptedOutcomeJoin"),
    }


def _operation(operation, propagation_id, successor_revision, path, input_refs):
    receipt_by_operation = {
        "resolve_structure_binding": "structure_resolution",
        "accept_change": "owner_acceptance",
        "apply_change": "application",
        "verify_change": "verification",
        "join_outcome": "accepted_outcome_join",
    }
    return {
        "kind": "runtime-operation-request/v1",
        "operation": operation,
        "runtimeOwnerRef": path["runtimeOwnerRef"],
        "propagationId": propagation_id,
        "successorRevision": successor_revision,
        "controlSurface": path["controlSurface"],
        "controlRef": path["controlRef"],
        "inputRefs": sorted(set(input_refs)),
        "requiredOutputReceiptKind": receipt_by_operation[operation],
        "authorityEffect": "none",
    }


def resolve(payload):
    request = _exact_object(
        payload,
        {"kind", "changeDecision", "activeComponentIds", "successorCandidate", "path", "semanticBoundary", "workImpact", "receipts"},
        "payload",
    )
    if request["kind"] != "work-change-propagation-request/v1":
        raise ValueError("payload.kind is unsupported")

    change = _normalize_change(request["changeDecision"])
    active = _strings(request["activeComponentIds"], "activeComponentIds", non_empty=True)
    unsupported = sorted(set(active) - set(COMPONENT_ORDER))
    if unsupported:
        raise ValueError(f"activeComponentIds contains unsupported component: {unsupported[0]}")
    active_set = set(active)
    active_ordered = [component for component in COMPONENT_ORDER if component in active_set]
    candidate = _normalize_candidate(request["successorCandidate"])
    path = _normalize_path(request["path"])
    semantic = _normalize_semantic_boundary(request["semanticBoundary"])
    work_impact = _normalize_work_impact(request["workImpact"])
    impact = _resolve_work_impact(work_impact)
    structure = impact["structureAssessment"]
    receipts = _normalize_receipts(request["receipts"])

    identity = {
        "changeDecision": change,
        "activeComponentIds": active_ordered,
        "successorCandidate": candidate,
        "path": path,
        "semanticBoundary": semantic,
        "workImpact": work_impact,
    }
    propagation_id = _canonical_digest(identity)
    reasons = []

    direct_components = impact["directlyAffectedComponentIds"]
    resume_candidates = [
        component for component in [change["resumeComponentId"], *direct_components]
        if component in active_set
    ]
    resume = min(resume_candidates, key=COMPONENT_ORDER.index) if resume_candidates else change["resumeComponentId"]
    affected = []
    if resume in active_set:
        start = COMPONENT_ORDER.index(resume)
        affected = [component for component in COMPONENT_ORDER[start:] if component in active_set]

    propagated = work_impact["propagatedWork"]
    current = work_impact["currentWorkState"]
    propagated_content_refs = {
        ref for _, field in DIMENSION_FIELDS for ref in propagated[field]
        if field != "evidenceRefs"
    }
    inactive_direct = sorted(set(direct_components) - active_set)
    blocking_dispositions = sorted(
        item["workItemRef"] for item in impact["workItemDecisions"]
        if item["affected"] and item["disposition"] == "hold"
    )

    status = None
    next_operation = None
    if change["status"] == "no_change":
        status = "no_change"
        affected = []
        reasons.append("no_material_change")
    elif change["status"] == "hold" or change["repeatedBlocker"]:
        status = "hold"
        reasons.append("equivalent_blocker_suppressed" if change["repeatedBlocker"] else "material_change_reassessment_held")
    elif propagated["revision"] != change["successorRevision"]:
        status = "hold"
        reasons.append("propagated_work_revision_mismatch")
    elif current["revision"] != change["previousRevision"]:
        status = "hold"
        reasons.append("current_work_revision_stale")
    elif not propagated_content_refs:
        status = "hold"
        reasons.append("propagated_work_content_empty")
    elif not impact["affectedWorkItemRefs"]:
        status = "hold"
        reasons.append("work_impact_not_established")
    elif inactive_direct:
        status = "hold"
        reasons.append("affected_work_component_not_active")
    elif blocking_dispositions:
        status = "hold"
        reasons.append("work_relation_requires_resolution")
    elif not resume or resume not in active_set:
        status = "hold"
        reasons.append("resume_component_not_active")
    elif candidate["kind"] == "none" or not candidate["candidateRef"]:
        status = "hold"
        reasons.append("successor_candidate_required")
    elif semantic["gateDisposition"] != "open":
        status = "hold"
        reasons.append("semantic_context_blocked" if semantic["gateDisposition"] == "block" else "semantic_context_unresolved")
    elif path["boundaryKind"] == "hitl" and not path["humanDecisionRef"]:
        status = "hold"
        reasons.append("human_decision_required")
    elif path["boundaryKind"] == "structured" and path["controlSurface"] == "component_successor":
        status = "hold"
        reasons.append("structured_control_plan_required")
    elif path["controlSurface"] != "component_successor" and not path["controlRef"]:
        status = "hold"
        reasons.append("control_surface_ref_required")
    elif not path["runtimeOwnerRef"]:
        status = "hold"
        reasons.append("runtime_owner_required")
    elif structure["state"] == "unknown":
        status = "hold"
        reasons.append("current_structure_state_unknown")
    elif candidate["structureRevision"] != structure["currentRevision"]:
        status = "hold"
        reasons.append("successor_candidate_structure_revision_stale")
    elif structure["required"] and structure["missingBindingWorkItemRefs"]:
        status = "hold"
        reasons.append("current_work_structure_binding_missing")

    receipt_refs = []
    verification_evidence = []
    structure_receipt_evidence = []
    stale = []
    for key, receipt in receipts.items():
        if receipt is None:
            continue
        receipt_refs.append(receipt["ref"])
        if receipt["propagationId"] != propagation_id:
            stale.append(f"{key}_propagation_mismatch")
        if receipt["successorRevision"] != change["successorRevision"]:
            stale.append(f"{key}_revision_mismatch")
        if key == "ownerAcceptance" and receipt["semanticDecisionDigest"] != semantic["decisionDigest"]:
            stale.append("owner_acceptance_semantic_digest_mismatch")
        if key == "ownerAcceptance" and receipt["alignmentDecisionDigest"] != semantic["alignmentDecisionDigest"]:
            stale.append("owner_acceptance_alignment_digest_mismatch")
        if key == "structureResolution":
            if receipt["structureRevision"] != structure["currentRevision"]:
                stale.append("structure_resolution_revision_mismatch")
            structure_receipt_evidence.extend(receipt["evidenceRefs"])
        if key == "verification":
            verification_evidence.extend(receipt["evidenceRefs"])
    if stale:
        status = "hold"
        reasons.extend(stale)

    structure_resolution = receipts["structureResolution"]
    owner = receipts["ownerAcceptance"]
    application = receipts["application"]
    verification = receipts["verification"]
    outcome_join = receipts["acceptedOutcomeJoin"]

    if status is None:
        if structure["required"] and structure_resolution is None:
            status = "awaiting_structure_resolution"
            operation = "resolve_structure_binding"
        elif structure["required"] and structure_resolution["status"] != "resolved":
            status = "hold"
            operation = None
            reasons.append(f"structure_resolution_{structure_resolution['status']}")
        elif structure["required"] and set(structure_resolution["resolvedStructureRefs"]) != set(structure["resolvedCurrentRefs"]):
            status = "hold"
            operation = None
            reasons.append("structure_resolution_current_refs_mismatch")
        elif owner is None:
            status = "ready_for_runtime"
            operation = "accept_change"
        elif owner["status"] != "accepted":
            status = "hold"
            operation = None
            reasons.append(f"owner_acceptance_{owner['status']}")
        elif application is None:
            status = "awaiting_application"
            operation = "apply_change"
        elif application["status"] != "applied":
            status = "hold"
            operation = None
            reasons.append(f"application_{application['status']}")
        elif verification is None:
            status = "awaiting_verification"
            operation = "verify_change"
        elif verification["status"] != "verified":
            status = "hold"
            operation = None
            reasons.append(f"verification_{verification['status']}")
        elif outcome_join is None:
            status = "awaiting_outcome_join"
            operation = "join_outcome"
        elif outcome_join["status"] != "accepted":
            status = "hold"
            operation = None
            reasons.append(f"accepted_outcome_join_{outcome_join['status']}")
        else:
            status = "complete"
            operation = None

        if operation:
            operation_inputs = [
                candidate["candidateRef"], candidate["reallocationRef"], path["controlRef"],
                path["humanDecisionRef"], semantic["decisionDigest"],
                semantic["alignmentDecisionDigest"], impact["propagatedWorkRef"],
                *impact["affectedWorkItemRefs"], *impact["relationEvidenceRefs"],
                *structure["resolvedCurrentRefs"], *receipt_refs,
            ]
            next_operation = _operation(
                operation, propagation_id, change["successorRevision"], path,
                [item for item in operation_inputs if item],
            )

    satisfied = []
    if (
        structure["required"] and structure_resolution
        and structure_resolution["status"] == "resolved" and not stale
        and set(structure_resolution["resolvedStructureRefs"]) == set(structure["resolvedCurrentRefs"])
    ):
        satisfied.append("structure_resolution")
    if owner and owner["status"] == "accepted" and not stale:
        satisfied.append("owner_acceptance")
    if application and application["status"] == "applied" and "owner_acceptance" in satisfied:
        satisfied.append("application")
    if verification and verification["status"] == "verified" and "application" in satisfied:
        satisfied.append("verification")
    if outcome_join and outcome_join["status"] == "accepted" and "verification" in satisfied:
        satisfied.append("accepted_outcome_join")

    evidence_refs = sorted(
        set([
            candidate["candidateRef"], candidate["reallocationRef"], path["controlRef"],
            path["humanDecisionRef"], semantic["decisionDigest"],
            semantic["alignmentDecisionDigest"], impact["propagatedWorkRef"],
            *impact["relationEvidenceRefs"], *receipt_refs, *verification_evidence,
            *structure_receipt_evidence,
        ]) - {None}
    )
    rubric_stage_by_status = {
        "no_change": "impact_assessment",
        "hold": "blocked_evidence_review",
        "awaiting_structure_resolution": "structure_resolution",
        "ready_for_runtime": "owner_acceptance",
        "awaiting_application": "application",
        "awaiting_verification": "verification",
        "awaiting_outcome_join": "accepted_outcome_join",
        "complete": "post_application_observation",
    }
    return {
        "kind": "work-change-propagation-decision/v1",
        "propagationId": propagation_id,
        "status": status,
        "previousRevision": change["previousRevision"],
        "successorRevision": change["successorRevision"],
        "affectedComponentIds": affected,
        "resumeComponentId": resume,
        "selectedPath": path,
        "successorCandidate": candidate,
        "impactAssessment": impact,
        "nextOperation": next_operation,
        "requiredReceiptKinds": list(RECEIPT_KINDS if structure["required"] else RECEIPT_KINDS[1:]),
        "satisfiedReceiptKinds": satisfied,
        "reasonCodes": sorted(set(reasons)),
        "evidenceRefs": evidence_refs,
        "rubricRef": RUBRIC_REF,
        "rubricStage": rubric_stage_by_status[status],
        "authorityEffect": "none",
        "runtimeEffect": "none",
    }
