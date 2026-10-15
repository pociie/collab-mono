#!/usr/bin/env python3
"""Evaluate report-only request ingress for a multi-session worktree."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from dataclasses import dataclass
from pathlib import Path, PurePosixPath
from typing import Any

from work_coordination_graph import analyze_conflict_projection


KIND = "worktree-request-coordination/v1"
GRAPH_ANALYSIS_REVISION = "conflict-graph-analysis/v1"
HEX_40 = re.compile(r"^[0-9a-f]{40}$")
HEX_64 = re.compile(r"^[0-9a-f]{64}$")
SAFE_REF = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._:/@#-]{0,255}$")
TIMESTAMP = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$")

SESSION_STATES = {"working", "waiting", "checkpointed", "completed", "unknown"}
TRACKING = {"tracked", "untracked"}
ACCESS = {"read_only", "writer"}
OBJECTIVE_IMPACTS = {
    "none",
    "supports_current",
    "successor_only",
    "scope_change",
    "dependency_change",
    "acceptance_change",
    "objective_replacement",
    "unknown",
}
MATERIAL_IMPACTS = {
    "scope_change",
    "dependency_change",
    "acceptance_change",
    "objective_replacement",
}
CLASSIFICATION_METHODS = {"deterministic", "model_assisted", "human_supplied"}
HUMAN_DECISIONS = {"approve_goal_replan", "defer_request", "reject_request"}
PARALLEL_MODES = {"serialized_only", "shared_candidate_writers", "shared_disjoint_writers"}
CANDIDATE_MODES = {
    "private_overlay",
    "enforced_write_broker",
    "direct_shared_checkout",
}
ENFORCEMENT_LEVELS = {"report_only", "cooperative", "enforced", "unavailable"}
INTEGRATION_MODES = {"transactional_promotion", "isolated_contributions"}
CANDIDATE_STATES = {
    "preparing",
    "prepared",
    "reserved",
    "stale",
    "conflicted",
    "withdrawn",
}
SERIALIZED_COMMAND_CLASSES = {
    "git_index",
    "git_refs",
    "dependency_graph",
    "code_generation",
    "migration",
    "root_formatter",
}
REQUIRED_HUMAN_FIELDS = {
    "required",
    "decision",
    "decisionRef",
    "reviewedPacketDigest",
    "reviewedRequestDigest",
    "reviewedObjectiveDigest",
    "reviewedTargetHead",
    "reviewedSessionSetDigest",
}
ALLOW_DECISIONS = {
    "allow_read_only",
    "allow_serialized_execution",
    "allow_shared_candidate_preparation",
    "allow_shared_scoped_execution",
    "append_successor_plan",
    "hold_current_plan",
    "record_intent_withdrawal",
}


def canonical_json(value: Any) -> bytes:
    return json.dumps(
        value, sort_keys=True, separators=(",", ":"), ensure_ascii=False
    ).encode("utf-8")


def digest(value: Any) -> str:
    return hashlib.sha256(canonical_json(value)).hexdigest()


def normalize_session(session: dict[str, Any]) -> dict[str, Any]:
    normalized = dict(session)
    for field in (
        "readPaths",
        "writePaths",
        "readDomains",
        "conflictDomains",
        "mutableResources",
    ):
        normalized[field] = sorted(session[field])
    return normalized


def session_set_digest(sessions: list[dict[str, Any]]) -> str:
    return digest(sorted((normalize_session(item) for item in sessions), key=lambda item: item["id"]))


def packet_body(root: dict[str, Any]) -> dict[str, Any]:
    return {
        field: root[field]
        for field in (
            "request",
            "controlPlane",
            "baseline",
            "workflow",
            "sessions",
            "proposedWork",
            "parallelWritePolicy",
            "safety",
        )
    }


def footprint_digest(value: dict[str, Any]) -> str:
    return digest(
        {
            "access": value["access"],
            "readPaths": sorted(value["readPaths"]),
            "writePaths": sorted(value["writePaths"]),
            "readDomains": sorted(value["readDomains"]),
            "conflictDomains": sorted(value["conflictDomains"]),
            "mutableResources": sorted(value["mutableResources"]),
        }
    )


def coordination_packet_digest(root: dict[str, Any]) -> str:
    return digest(packet_body(root))


def require_object(value: Any, field: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError(f"{field} must be an object")
    return value


def require_array(value: Any, field: str) -> list[Any]:
    if not isinstance(value, list):
        raise ValueError(f"{field} must be an array")
    return value


def require_bool(value: Any, field: str) -> None:
    if not isinstance(value, bool):
        raise ValueError(f"{field} must be a boolean")


def require_safe_ref(value: Any, field: str) -> None:
    if not isinstance(value, str) or not SAFE_REF.fullmatch(value):
        raise ValueError(f"{field} must be a safe reference")


def require_digest(value: Any, field: str) -> None:
    if not isinstance(value, str) or not HEX_64.fullmatch(value):
        raise ValueError(f"{field} must be a lowercase SHA-256 digest")


def require_commit(value: Any, field: str) -> None:
    if not isinstance(value, str) or not HEX_40.fullmatch(value):
        raise ValueError(f"{field} must be a full lowercase Git commit")


def require_timestamp(value: Any, field: str) -> None:
    if not isinstance(value, str) or not TIMESTAMP.fullmatch(value):
        raise ValueError(f"{field} must be an RFC 3339 timestamp")


def require_choice(value: Any, field: str, choices: set[str]) -> None:
    if value not in choices:
        raise ValueError(f"{field} must be one of {sorted(choices)}")


def require_closed(obj: dict[str, Any], field: str, required: set[str], optional: set[str] = frozenset()) -> None:
    missing = sorted(required - obj.keys())
    extra = sorted(obj.keys() - required - optional)
    if missing:
        raise ValueError(f"{field} is missing required fields: {', '.join(missing)}")
    if extra:
        raise ValueError(f"{field} has unsupported fields: {', '.join(extra)}")


def require_unique_safe_refs(values: Any, field: str) -> list[str]:
    items = require_array(values, field)
    for index, item in enumerate(items):
        require_safe_ref(item, f"{field}[{index}]")
    if len(items) != len(set(items)):
        raise ValueError(f"{field} must contain unique values")
    return items


def require_paths(values: Any, field: str) -> list[str]:
    items = require_array(values, field)
    for index, item in enumerate(items):
        if not isinstance(item, str) or not item or item.startswith("/") or "\\" in item:
            raise ValueError(f"{field}[{index}] must be a repository-relative POSIX path")
        path = PurePosixPath(item)
        if any(part in {"", ".", ".."} for part in path.parts):
            raise ValueError(f"{field}[{index}] must be a normalized repository-relative path")
        require_safe_ref(item, f"{field}[{index}]")
    if len(items) != len(set(items)):
        raise ValueError(f"{field} must contain unique values")
    return items


def validate_candidate_receipt(value: Any, field: str) -> dict[str, Any]:
    receipt = require_object(value, field)
    require_closed(
        receipt,
        field,
        {
            "candidateRef",
            "footprintDigest",
            "baseDigest",
            "deltaDigest",
            "state",
            "capabilityRef",
        },
    )
    require_safe_ref(receipt["candidateRef"], f"{field}.candidateRef")
    for name in ("footprintDigest", "baseDigest", "deltaDigest"):
        require_digest(receipt[name], f"{field}.{name}")
    require_choice(receipt["state"], f"{field}.state", CANDIDATE_STATES)
    require_safe_ref(receipt["capabilityRef"], f"{field}.capabilityRef")
    return receipt


def validate_input(data: Any) -> dict[str, Any]:
    root = require_object(data, "packet")
    root_required = {
        "kind",
        "schemaVersion",
        "request",
        "controlPlane",
        "baseline",
        "workflow",
        "sessions",
        "proposedWork",
        "parallelWritePolicy",
        "safety",
        "coordinationPacketDigest",
        "humanDecision",
    }
    require_closed(root, "packet", root_required)
    if root["kind"] != KIND:
        raise ValueError(f"kind must be {KIND}")
    if isinstance(root["schemaVersion"], bool) or root["schemaVersion"] != 1:
        raise ValueError("schemaVersion must be the integer 1")

    request = require_object(root["request"], "request")
    require_closed(request, "request", {"id", "digest", "originSessionRef", "receivedAt"})
    require_safe_ref(request["id"], "request.id")
    require_digest(request["digest"], "request.digest")
    require_safe_ref(request["originSessionRef"], "request.originSessionRef")
    require_timestamp(request["receivedAt"], "request.receivedAt")

    control = require_object(root["controlPlane"], "controlPlane")
    require_closed(
        control,
        "controlPlane",
        {
            "currentNodeRef",
            "originatorRef",
            "intentRef",
            "intentSequence",
            "priorSelectedSequence",
            "propagationPath",
            "withdrawal",
            "replayCursorRef",
            "candidateMode",
            "candidateBaseDigest",
            "candidateDeltaDigest",
        },
    )
    for field in ("currentNodeRef", "originatorRef", "intentRef", "replayCursorRef"):
        require_safe_ref(control[field], f"controlPlane.{field}")
    for field in ("intentSequence", "priorSelectedSequence"):
        value = control[field]
        minimum = 1 if field == "intentSequence" else 0
        if isinstance(value, bool) or not isinstance(value, int) or value < minimum:
            raise ValueError(f"controlPlane.{field} must be an integer >= {minimum}")
    propagation_path = require_array(control["propagationPath"], "controlPlane.propagationPath")
    for index, item in enumerate(propagation_path):
        require_safe_ref(item, f"controlPlane.propagationPath[{index}]")
    require_bool(control["withdrawal"], "controlPlane.withdrawal")
    require_choice(
        control["candidateMode"], "controlPlane.candidateMode", CANDIDATE_MODES
    )
    require_digest(control["candidateBaseDigest"], "controlPlane.candidateBaseDigest")
    require_digest(control["candidateDeltaDigest"], "controlPlane.candidateDeltaDigest")

    baseline = require_object(root["baseline"], "baseline")
    require_closed(
        baseline,
        "baseline",
        {
            "repositoryId",
            "worktreeId",
            "integrationTargetRef",
            "expectedTargetHead",
            "observedTargetHead",
            "dirtyStateDigest",
            "dirtyPaths",
            "governingContractDigest",
            "sessionSetDigest",
            "observedAt",
        },
    )
    for field in ("repositoryId", "worktreeId", "integrationTargetRef"):
        require_safe_ref(baseline[field], f"baseline.{field}")
    for field in ("expectedTargetHead", "observedTargetHead"):
        require_commit(baseline[field], f"baseline.{field}")
    for field in ("dirtyStateDigest", "governingContractDigest", "sessionSetDigest"):
        require_digest(baseline[field], f"baseline.{field}")
    require_paths(baseline["dirtyPaths"], "baseline.dirtyPaths")
    require_timestamp(baseline["observedAt"], "baseline.observedAt")

    workflow = require_object(root["workflow"], "workflow")
    workflow_required = {"dedicatedLoop"}
    workflow_optional = {
        "loopRef",
        "objectiveRef",
        "objectiveRevision",
        "objectiveDigest",
        "planRef",
        "planRevision",
        "planDigest",
    }
    require_closed(workflow, "workflow", workflow_required, workflow_optional)
    require_bool(workflow["dedicatedLoop"], "workflow.dedicatedLoop")
    if workflow["dedicatedLoop"]:
        dedicated_fields = workflow_optional
        missing = sorted(dedicated_fields - workflow.keys())
        if missing:
            raise ValueError("workflow dedicated loop is missing fields: " + ", ".join(missing))
    for field in ("loopRef", "objectiveRef", "objectiveRevision", "planRef", "planRevision"):
        if field in workflow:
            require_safe_ref(workflow[field], f"workflow.{field}")
    for field in ("objectiveDigest", "planDigest"):
        if field in workflow:
            require_digest(workflow[field], f"workflow.{field}")

    sessions = require_array(root["sessions"], "sessions")
    seen_ids: set[str] = set()
    for index, value in enumerate(sessions):
        field = f"sessions[{index}]"
        session = require_object(value, field)
        require_closed(
            session,
            field,
            {
                "id",
                "tracking",
                "access",
                "state",
                "readPaths",
                "writePaths",
                "readDomains",
                "conflictDomains",
                "mutableResources",
            },
            {"ownerRef", "checkpointRef", "candidateReceipt"},
        )
        require_safe_ref(session["id"], f"{field}.id")
        if session["id"] in seen_ids:
            raise ValueError("sessions must have unique ids")
        seen_ids.add(session["id"])
        require_choice(session["tracking"], f"{field}.tracking", TRACKING)
        require_choice(session["access"], f"{field}.access", ACCESS)
        require_choice(session["state"], f"{field}.state", SESSION_STATES)
        if "ownerRef" in session:
            require_safe_ref(session["ownerRef"], f"{field}.ownerRef")
        if "checkpointRef" in session:
            require_safe_ref(session["checkpointRef"], f"{field}.checkpointRef")
        if "candidateReceipt" in session:
            validate_candidate_receipt(
                session["candidateReceipt"], f"{field}.candidateReceipt"
            )
        require_paths(session["readPaths"], f"{field}.readPaths")
        paths = require_paths(session["writePaths"], f"{field}.writePaths")
        require_unique_safe_refs(session["readDomains"], f"{field}.readDomains")
        domains = require_unique_safe_refs(session["conflictDomains"], f"{field}.conflictDomains")
        resources = require_unique_safe_refs(session["mutableResources"], f"{field}.mutableResources")
        if session["access"] == "read_only" and (paths or domains or resources):
            raise ValueError(f"{field} read-only sessions cannot claim write surfaces")

    proposed = require_object(root["proposedWork"], "proposedWork")
    require_closed(
        proposed,
        "proposedWork",
        {
            "access",
            "readPaths",
            "writePaths",
            "readDomains",
            "conflictDomains",
            "mutableResources",
            "objectiveImpact",
            "classification",
            "planBinding",
        },
        {"candidateReservation"},
    )
    require_choice(proposed["access"], "proposedWork.access", ACCESS)
    require_paths(proposed["readPaths"], "proposedWork.readPaths")
    proposed_paths = require_paths(proposed["writePaths"], "proposedWork.writePaths")
    require_unique_safe_refs(proposed["readDomains"], "proposedWork.readDomains")
    proposed_domains = require_unique_safe_refs(proposed["conflictDomains"], "proposedWork.conflictDomains")
    proposed_resources = require_unique_safe_refs(proposed["mutableResources"], "proposedWork.mutableResources")
    if proposed["access"] == "read_only" and (proposed_paths or proposed_domains or proposed_resources):
        raise ValueError("proposedWork read-only access cannot claim write surfaces")
    require_choice(proposed["objectiveImpact"], "proposedWork.objectiveImpact", OBJECTIVE_IMPACTS)
    if "candidateReservation" in proposed:
        validate_candidate_receipt(
            proposed["candidateReservation"], "proposedWork.candidateReservation"
        )

    classification = require_object(proposed["classification"], "proposedWork.classification")
    require_closed(
        classification,
        "proposedWork.classification",
        {"method", "evidenceRefs"},
        {"promptContractRef", "promptContractDigest"},
    )
    require_choice(classification["method"], "proposedWork.classification.method", CLASSIFICATION_METHODS)
    require_unique_safe_refs(classification["evidenceRefs"], "proposedWork.classification.evidenceRefs")
    if classification["method"] == "model_assisted" and not {
        "promptContractRef",
        "promptContractDigest",
    } <= classification.keys():
        raise ValueError(
            "model-assisted classification requires promptContractRef and promptContractDigest"
        )
    if "promptContractRef" in classification:
        require_safe_ref(classification["promptContractRef"], "proposedWork.classification.promptContractRef")
    if "promptContractDigest" in classification:
        require_digest(
            classification["promptContractDigest"],
            "proposedWork.classification.promptContractDigest",
        )

    plan = require_object(proposed["planBinding"], "proposedWork.planBinding")
    require_closed(plan, "proposedWork.planBinding", {"bound"}, {"planRef", "planRevision", "planDigest"})
    require_bool(plan["bound"], "proposedWork.planBinding.bound")
    if plan["bound"] and not {"planRef", "planRevision", "planDigest"} <= plan.keys():
        raise ValueError("bound planBinding requires planRef, planRevision and planDigest")
    for field in ("planRef", "planRevision"):
        if field in plan:
            require_safe_ref(plan[field], f"proposedWork.planBinding.{field}")
    if "planDigest" in plan:
        require_digest(plan["planDigest"], "proposedWork.planBinding.planDigest")

    policy = require_object(root["parallelWritePolicy"], "parallelWritePolicy")
    require_closed(
        policy,
        "parallelWritePolicy",
        {
            "mode",
            "coordinatorRef",
            "candidateCapacity",
            "integrationOwnerRef",
            "integrationMode",
            "enforcement",
            "dirtyAttribution",
            "serializedCommandClasses",
        },
    )
    require_choice(policy["mode"], "parallelWritePolicy.mode", PARALLEL_MODES)
    for field in ("coordinatorRef", "integrationOwnerRef"):
        require_safe_ref(policy[field], f"parallelWritePolicy.{field}")
    if (
        isinstance(policy["candidateCapacity"], bool)
        or not isinstance(policy["candidateCapacity"], int)
        or policy["candidateCapacity"] < 1
    ):
        raise ValueError(
            "parallelWritePolicy.candidateCapacity must be an integer >= 1"
        )
    require_choice(
        policy["integrationMode"],
        "parallelWritePolicy.integrationMode",
        INTEGRATION_MODES,
    )
    enforcement = require_object(policy["enforcement"], "parallelWritePolicy.enforcement")
    require_closed(
        enforcement,
        "parallelWritePolicy.enforcement",
        {"level", "evidenceRefs"},
        {"capabilityRef"},
    )
    require_choice(
        enforcement["level"],
        "parallelWritePolicy.enforcement.level",
        ENFORCEMENT_LEVELS,
    )
    require_unique_safe_refs(
        enforcement["evidenceRefs"], "parallelWritePolicy.enforcement.evidenceRefs"
    )
    if "capabilityRef" in enforcement:
        require_safe_ref(
            enforcement["capabilityRef"],
            "parallelWritePolicy.enforcement.capabilityRef",
        )

    attribution = require_object(
        policy["dirtyAttribution"], "parallelWritePolicy.dirtyAttribution"
    )
    require_closed(
        attribution,
        "parallelWritePolicy.dirtyAttribution",
        {"complete", "observedDirtyDigest", "attributedPaths"},
    )
    require_bool(
        attribution["complete"], "parallelWritePolicy.dirtyAttribution.complete"
    )
    require_digest(
        attribution["observedDirtyDigest"],
        "parallelWritePolicy.dirtyAttribution.observedDirtyDigest",
    )
    require_paths(
        attribution["attributedPaths"],
        "parallelWritePolicy.dirtyAttribution.attributedPaths",
    )
    command_classes = require_unique_safe_refs(
        policy["serializedCommandClasses"],
        "parallelWritePolicy.serializedCommandClasses",
    )
    unsupported_commands = sorted(set(command_classes) - SERIALIZED_COMMAND_CLASSES)
    if unsupported_commands:
        raise ValueError(
            "parallelWritePolicy.serializedCommandClasses has unsupported values: "
            + ", ".join(unsupported_commands)
        )

    safety = require_object(root["safety"], "safety")
    require_closed(safety, "safety", {"blockingReasonCodes"})
    require_unique_safe_refs(safety["blockingReasonCodes"], "safety.blockingReasonCodes")
    require_digest(root["coordinationPacketDigest"], "coordinationPacketDigest")

    human = require_object(root["humanDecision"], "humanDecision")
    require_closed(human, "humanDecision", {"required"}, REQUIRED_HUMAN_FIELDS - {"required"})
    require_bool(human["required"], "humanDecision.required")
    if human["required"] and not REQUIRED_HUMAN_FIELDS <= human.keys():
        missing = sorted(REQUIRED_HUMAN_FIELDS - human.keys())
        raise ValueError("humanDecision is missing required fields: " + ", ".join(missing))
    if human["required"]:
        require_choice(human["decision"], "humanDecision.decision", HUMAN_DECISIONS)
        require_safe_ref(human["decisionRef"], "humanDecision.decisionRef")
        require_commit(human["reviewedTargetHead"], "humanDecision.reviewedTargetHead")
        for field in (
            "reviewedPacketDigest",
            "reviewedRequestDigest",
            "reviewedObjectiveDigest",
            "reviewedSessionSetDigest",
        ):
            require_digest(human[field], f"humanDecision.{field}")
    elif len(human) != 1:
        raise ValueError("humanDecision fields are allowed only when required is true")
    return root


def path_overlap(left: str, right: str) -> bool:
    left_parts = PurePosixPath(left).parts
    right_parts = PurePosixPath(right).parts
    shortest = min(len(left_parts), len(right_parts))
    return left_parts[:shortest] == right_parts[:shortest]


def active_writer(session: dict[str, Any]) -> bool:
    return session["access"] == "writer" and session["state"] != "completed"


def overlaps(session: dict[str, Any], proposed: dict[str, Any]) -> dict[str, list[str]]:
    write_path_pairs = sorted(
        f"{current}|{incoming}"
        for current in session["writePaths"]
        for incoming in proposed["writePaths"]
        if path_overlap(current, incoming)
    )
    read_write_path_pairs = sorted(
        {
            f"active-write:{current}|incoming-read:{incoming}"
            for current in session["writePaths"]
            for incoming in proposed["readPaths"]
            if path_overlap(current, incoming)
        }
        | {
            f"active-read:{current}|incoming-write:{incoming}"
            for current in session["readPaths"]
            for incoming in proposed["writePaths"]
            if path_overlap(current, incoming)
        }
    )
    domains = sorted(set(session["conflictDomains"]) & set(proposed["conflictDomains"]))
    read_write_domains = sorted(
        (set(session["conflictDomains"]) & set(proposed["readDomains"]))
        | (set(session["readDomains"]) & set(proposed["conflictDomains"]))
    )
    resources = sorted(set(session["mutableResources"]) & set(proposed["mutableResources"]))
    result: dict[str, list[str]] = {}
    if write_path_pairs:
        result["write_path"] = write_path_pairs
    if read_write_path_pairs:
        result["read_write_path"] = read_write_path_pairs
    if domains:
        result["write_semantic_domain"] = domains
    if read_write_domains:
        result["read_write_domain"] = read_write_domains
    if resources:
        result["mutable_resource"] = resources
    return result


def existing_writer_conflicts(
    writers: list[dict[str, Any]],
) -> tuple[dict[str, Any], ...]:
    conflicts: list[dict[str, Any]] = []
    ordered = sorted(writers, key=lambda item: item["id"])
    for index, left in enumerate(ordered):
        for right in ordered[index + 1 :]:
            overlap = overlaps(left, right)
            if overlap:
                conflicts.append(
                    {
                        "sessionId": f"{left['id']}|{right['id']}",
                        "overlaps": overlap,
                    }
                )
    return tuple(conflicts)


def canonical_conflict_edge(
    left: str, right: str, overlap: dict[str, list[str]]
) -> dict[str, Any]:
    left_node, right_node = sorted((left, right))
    return {
        "leftNodeId": left_node,
        "rightNodeId": right_node,
        "kinds": sorted(overlap),
        "causes": {key: overlap[key] for key in sorted(overlap)},
    }


def conflict_graph_analysis(root: dict[str, Any]) -> dict[str, Any]:
    writers = sorted(
        (session for session in root["sessions"] if active_writer(session)),
        key=lambda item: item["id"],
    )
    proposed = root["proposedWork"]
    incoming_node_id = (
        f"incoming:{root['request']['id']}"
        if proposed["access"] == "writer"
        else None
    )
    node_ids = [writer["id"] for writer in writers]
    if incoming_node_id is not None:
        node_ids.append(incoming_node_id)
    node_ids = sorted(node_ids)

    edges: list[dict[str, Any]] = []
    for index, left in enumerate(writers):
        for right in writers[index + 1 :]:
            overlap = overlaps(left, right)
            if overlap:
                edges.append(canonical_conflict_edge(left["id"], right["id"], overlap))
    if incoming_node_id is not None:
        for writer in writers:
            overlap = overlaps(writer, proposed)
            if overlap:
                edges.append(
                    canonical_conflict_edge(
                        writer["id"], incoming_node_id, overlap
                    )
                )
    edges.sort(key=lambda item: (item["leftNodeId"], item["rightNodeId"]))

    capacity = root["parallelWritePolicy"]["candidateCapacity"]
    projection = analyze_conflict_projection(node_ids, edges, capacity)

    analysis = {
        "revision": GRAPH_ANALYSIS_REVISION,
        "sourcePacketDigest": root["coordinationPacketDigest"],
        "nodeSetDigest": digest(node_ids),
        "edgeSetDigest": digest(edges),
        "nodeCount": len(node_ids),
        "edgeCount": len(edges),
        "incomingNodeId": incoming_node_id,
        "edges": edges,
        "conflictComponents": projection["conflictComponents"],
        "candidateWaves": projection["candidateWaves"],
        "componentAlgorithm": "undirected-depth-first/v1",
        "waveAlgorithm": "deterministic-dsatur-capacity/v1",
        "lossy": False,
        "authorityEffect": "none",
    }
    analysis["graphDigest"] = digest(analysis)
    return analysis


def candidate_issue(
    value: dict[str, Any],
    receipt: Any,
    expected_states: set[str],
    expected_base_digest: str,
    expected_delta_digest: str | None,
    capability_ref: str | None,
) -> str | None:
    if not isinstance(receipt, dict):
        return "candidate_receipt_missing"
    if receipt["state"] not in expected_states:
        return f"candidate_state_{receipt['state']}"
    if receipt["footprintDigest"] != footprint_digest(value):
        return "candidate_footprint_digest_mismatch"
    if receipt["baseDigest"] != expected_base_digest:
        return "candidate_base_digest_mismatch"
    if expected_delta_digest is not None and receipt["deltaDigest"] != expected_delta_digest:
        return "candidate_delta_digest_mismatch"
    if capability_ref is None or receipt["capabilityRef"] != capability_ref:
        return "candidate_capability_ref_mismatch"
    return None


def dirty_attribution_issue(
    root: dict[str, Any], writers: list[dict[str, Any]]
) -> str | None:
    baseline = root["baseline"]
    attribution = root["parallelWritePolicy"]["dirtyAttribution"]
    if attribution["observedDirtyDigest"] != baseline["dirtyStateDigest"]:
        return "dirty_attribution_digest_stale"
    if not attribution["complete"]:
        return "dirty_attribution_incomplete"
    if sorted(attribution["attributedPaths"]) != sorted(baseline["dirtyPaths"]):
        return "dirty_attribution_path_set_mismatch"
    for path in baseline["dirtyPaths"]:
        holders = [
            writer["id"]
            for writer in writers
            if any(path_overlap(path, claimed) for claimed in writer["writePaths"])
        ]
        if len(holders) == 0:
            return "dirty_path_unattributed"
        if len(holders) > 1:
            return "dirty_path_multiply_attributed"
    return None


@dataclass(frozen=True)
class CoordinationResult:
    decision: str
    coordination_packet_digest: str
    coordination_mode: str
    active_writer_count: int
    reasons: tuple[str, ...]
    conflicts: tuple[dict[str, Any], ...]
    unresolved_owner_ids: tuple[str, ...]
    session_dispositions: tuple[dict[str, str], ...]
    incoming_disposition: str
    next_action: str
    graph_analysis: dict[str, Any]

    def to_dict(self) -> dict[str, Any]:
        return {
            "decision": self.decision,
            "coordinationPacketDigest": self.coordination_packet_digest,
            "coordinationMode": self.coordination_mode,
            "activeWriterCount": self.active_writer_count,
            "reasons": list(self.reasons),
            "conflicts": list(self.conflicts),
            "unresolvedOwnerIds": list(self.unresolved_owner_ids),
            "sessionDispositions": list(self.session_dispositions),
            "incomingDisposition": self.incoming_disposition,
            "nextAction": self.next_action,
            "graphAnalysis": self.graph_analysis,
            "authorityEffect": "none",
            "acceptedAsEvidence": False,
        }


def make_result(
    root: dict[str, Any],
    decision: str,
    reasons: tuple[str, ...],
    conflicts: tuple[dict[str, Any], ...],
    unresolved: tuple[str, ...],
    incoming: str,
    next_action: str,
) -> CoordinationResult:
    graph_analysis = conflict_graph_analysis(root)
    conflicting_ids = {
        session_id
        for item in conflicts
        for session_id in item["sessionId"].split("|")
    }
    dispositions = []
    for session in sorted(root["sessions"], key=lambda item: item["id"]):
        if session["state"] == "completed":
            action = "retain_as_settled_evidence"
        elif session["id"] in unresolved:
            action = "resolve_candidate_owner_and_footprint"
        elif session["id"] in conflicting_ids:
            action = "withdraw_checkpoint_preserve_and_fence_dependents"
        elif active_writer(session):
            action = (
                "continue_scoped_writer_until_checkpoint"
                if root["parallelWritePolicy"]["mode"] == "shared_disjoint_writers"
                else "continue_private_candidate_until_checkpoint"
            )
        else:
            action = "remain_read_only"
        dispositions.append({"sessionId": session["id"], "action": action})
    return CoordinationResult(
        decision,
        root["coordinationPacketDigest"],
        root["parallelWritePolicy"]["mode"],
        sum(1 for session in root["sessions"] if active_writer(session)),
        reasons,
        conflicts,
        unresolved,
        tuple(dispositions),
        incoming,
        next_action,
        graph_analysis,
    )


def evaluate(data: Any) -> CoordinationResult:
    root = validate_input(data)
    baseline = root["baseline"]
    control = root["controlPlane"]
    proposed = root["proposedWork"]
    workflow = root["workflow"]
    human = root["humanDecision"]
    sessions = root["sessions"]
    writers = [session for session in sessions if active_writer(session)]
    conflicts = tuple(
        {
            "sessionId": session["id"],
            "overlaps": overlap,
        }
        for session in sorted(writers, key=lambda item: item["id"])
        if (overlap := overlaps(session, proposed))
    )
    unresolved = tuple(
        sorted(
            session["id"]
            for session in writers
            if session["tracking"] == "untracked" or not session.get("ownerRef")
        )
    )

    if root["safety"]["blockingReasonCodes"]:
        return make_result(
            root,
            "block_safety",
            tuple(sorted(root["safety"]["blockingReasonCodes"])),
            conflicts,
            unresolved,
            "blocked",
            "route blockers to the existing safety capability owner",
        )
    if root["coordinationPacketDigest"] != coordination_packet_digest(root):
        return make_result(
            root,
            "require_revalidation",
            ("coordination_packet_digest_mismatch",),
            conflicts,
            unresolved,
            "wait_for_fresh_baseline",
            "rebuild and seal the canonical coordination packet",
        )
    if baseline["sessionSetDigest"] != session_set_digest(sessions):
        return make_result(
            root,
            "require_revalidation",
            ("session_set_digest_mismatch",),
            conflicts,
            unresolved,
            "wait_for_fresh_baseline",
            "capture the current session set and recompute its digest",
        )
    if baseline["expectedTargetHead"] != baseline["observedTargetHead"]:
        return make_result(
            root,
            "require_revalidation",
            ("integration_target_head_changed",),
            conflicts,
            unresolved,
            "wait_for_fresh_baseline",
            "capture a fresh Git target and repeat admission",
        )
    propagation_path = control["propagationPath"]
    if control["currentNodeRef"] in propagation_path or len(propagation_path) != len(
        set(propagation_path)
    ):
        return make_result(
            root,
            "block_propagation_loop",
            ("intent_advertisement_propagation_loop",),
            conflicts,
            unresolved,
            "reject_advertisement",
            "retain loop evidence and do not reflect the advertisement again",
        )
    if control["intentSequence"] <= control["priorSelectedSequence"]:
        return make_result(
            root,
            "reject_stale_intent",
            ("intent_sequence_not_newer_than_selected",),
            conflicts,
            unresolved,
            "retain_as_stale_evidence",
            "request replay from a current cursor or advertise a newer replacement",
        )
    if control["withdrawal"]:
        return make_result(
            root,
            "record_intent_withdrawal",
            ("current_intent_withdrawal",),
            conflicts,
            unresolved,
            "withdraw_outbound_assignments",
            "preserve candidates, withdraw the selected revision and reconcile recipients",
        )
    if unresolved:
        return make_result(
            root,
            "require_owner_resolution",
            ("active_candidate_owner_or_provenance_unknown",),
            conflicts,
            unresolved,
            "wait_for_owner_resolution",
            "identify each active candidate owner and its read/write footprint",
        )

    impact = proposed["objectiveImpact"]
    if workflow["dedicatedLoop"] and impact == "unknown":
        return make_result(root, "require_goal_decision", ("dedicated_loop_objective_impact_unknown",), conflicts, unresolved, "wait_for_goal_classification", "classify the request against the current objective revision")
    if workflow["dedicatedLoop"] and impact in MATERIAL_IMPACTS:
        if not human["required"]:
            return make_result(root, "require_goal_decision", ("material_objective_impact_requires_human_decision",), conflicts, unresolved, "wait_for_human_goal_decision", "present one digest-bound goal impact decision")
        bindings_match = (
            human["reviewedPacketDigest"] == root["coordinationPacketDigest"]
            and human["reviewedRequestDigest"] == root["request"]["digest"]
            and human["reviewedObjectiveDigest"] == workflow["objectiveDigest"]
            and human["reviewedTargetHead"] == baseline["observedTargetHead"]
            and human["reviewedSessionSetDigest"] == baseline["sessionSetDigest"]
        )
        if not bindings_match:
            return make_result(root, "require_revalidation", ("human_goal_decision_baseline_stale",), conflicts, unresolved, "wait_for_fresh_goal_decision", "obtain a decision bound to the current packet, objective, target and sessions")
        if human["decision"] in {"defer_request", "reject_request"}:
            return make_result(root, "hold_current_plan", (f"human_decision_{human['decision']}",), conflicts, unresolved, "do_not_dispatch_incoming_work", "preserve the current objective and plan")
        if human["decision"] != "approve_goal_replan":
            return make_result(root, "require_goal_decision", ("unsupported_goal_decision",), conflicts, unresolved, "wait_for_human_goal_decision", "obtain one supported goal decision")

    policy = root["parallelWritePolicy"]
    enforcement = policy["enforcement"]
    current_conflicts = existing_writer_conflicts(writers)
    if current_conflicts:
        decision = (
            "require_rebase_or_replan"
            if any(
                key.startswith("read_write")
                for conflict in current_conflicts
                for key in conflict["overlaps"]
            )
            else "require_replan_and_redistribution"
        )
        return make_result(
            root,
            decision,
            ("active_candidate_footprints_conflict",),
            current_conflicts,
            unresolved,
            "withdraw_freeze_and_replan",
            "preserve candidates, withdraw stale assignments and recompute the selected plan",
        )
    if impact == "successor_only":
        return make_result(
            root,
            "append_successor_plan",
            ("request_is_independent_successor",),
            conflicts,
            unresolved,
            "queue_after_current_slice",
            "bind a successor plan and do not change the active writer",
        )
    if proposed["access"] == "writer" and conflicts:
        decision = (
            "require_rebase_or_replan"
            if any(
                key.startswith("read_write")
                for conflict in conflicts
                for key in conflict["overlaps"]
            )
            else "require_replan_and_redistribution"
        )
        return make_result(
            root,
            decision,
            ("incoming_candidate_conflicts_with_active_candidate",),
            conflicts,
            unresolved,
            "withdraw_or_rebase_incoming_assignment",
            "preserve candidate deltas and recompute or revise the selected plan",
        )

    shared_state_needed = len(writers) > 1 or (
        len(writers) == 1 and proposed["access"] == "writer"
    )
    if shared_state_needed and policy["mode"] not in {"shared_candidate_writers", "shared_disjoint_writers"}:
        if proposed["access"] == "read_only":
            return make_result(
                root,
                "require_replan_and_redistribution",
                ("multiple_candidates_without_shared_candidate_mode",),
                conflicts,
                unresolved,
                "withdraw_freeze_and_replan",
                "preserve candidates and restore a valid serialized or shared-candidate state",
            )
        return make_result(
            root,
            "require_candidate_isolation",
            ("shared_candidate_mode_not_selected",),
            conflicts,
            unresolved,
            "route_to_isolated_child",
            "create an isolated child or serialize candidate preparation",
        )

    if shared_state_needed and policy["mode"] == "shared_disjoint_writers":
        writer_count = len(writers) + (1 if proposed["access"] == "writer" else 0)
        if writer_count > policy["candidateCapacity"]:
            return make_result(
                root,
                "require_backpressure",
                ("shared_writer_capacity_exceeded",),
                conflicts,
                unresolved,
                "queue_or_isolate_incoming_work",
                "wait for scoped writer capacity or select an isolated child",
            )
        if control["candidateMode"] != "direct_shared_checkout":
            return make_result(
                root,
                "require_candidate_capability",
                ("direct_scoped_checkout_not_selected",),
                conflicts,
                unresolved,
                "withhold_shared_checkout_write",
                "select the enforced direct shared-checkout claim capability",
            )
        if (
            enforcement["level"] != "enforced"
            or not enforcement.get("capabilityRef")
            or not enforcement["evidenceRefs"]
            or set(policy["serializedCommandClasses"]) != SERIALIZED_COMMAND_CLASSES
        ):
            return make_result(
                root,
                "require_candidate_capability",
                ("shared_scope_enforcement_not_proven",),
                conflicts,
                unresolved,
                "withhold_shared_checkout_write",
                "supply atomic scope-claim evidence and fences for shared command classes",
            )
        attribution_issue = dirty_attribution_issue(root, writers)
        if attribution_issue:
            decision = (
                "require_revalidation"
                if attribution_issue == "dirty_attribution_digest_stale"
                else "block_unattributed_mutation"
            )
            return make_result(
                root,
                decision,
                (attribution_issue,),
                conflicts,
                unresolved,
                "freeze_shared_scope_admission",
                "refresh or resolve every dirty-path owner before admitting another scoped writer",
            )
        if proposed["access"] == "read_only":
            return make_result(root, "allow_read_only", ("no_write_claim_requested",), conflicts, unresolved, "run_as_bounded_reader", "preserve the immutable baseline and perform no repository mutation")
        if not proposed["planBinding"]["bound"]:
            return make_result(root, "require_plan_binding", ("writer_plan_binding_missing",), conflicts, unresolved, "wait_for_selected_plan", "write and validate the bounded execution plan before dispatch")
        return make_result(
            root,
            "allow_shared_scoped_execution",
            ("conflict_free_direct_scope_claims",),
            conflicts,
            unresolved,
            "admit_scoped_shared_checkout_writer",
            "acquire the atomic path/domain/resource claim and keep shared Git command classes serialized",
        )

    if shared_state_needed:
        candidate_count = len(writers) + (1 if proposed["access"] == "writer" else 0)
        if candidate_count > policy["candidateCapacity"]:
            return make_result(
                root,
                "require_backpressure",
                ("candidate_capacity_exceeded",),
                conflicts,
                unresolved,
                "queue_or_isolate_incoming_work",
                "wait for integration capacity or create an isolated child",
            )
        if control["candidateMode"] == "direct_shared_checkout":
            return make_result(
                root,
                "require_candidate_isolation",
                ("direct_shared_checkout_parallel_write_denied",),
                conflicts,
                unresolved,
                "route_to_isolated_child",
                "use a private overlay, enforced write broker, child worktree or serialization",
            )
        if policy["integrationMode"] != "transactional_promotion":
            return make_result(
                root,
                "require_candidate_isolation",
                ("independent_contributions_require_isolation",),
                conflicts,
                unresolved,
                "route_to_isolated_child",
                "use isolated worktrees for separate contribution identities",
            )
        if (
            enforcement["level"] != "enforced"
            or not enforcement.get("capabilityRef")
            or not enforcement["evidenceRefs"]
            or set(policy["serializedCommandClasses"]) != SERIALIZED_COMMAND_CLASSES
        ):
            return make_result(
                root,
                "require_candidate_capability",
                ("candidate_boundary_enforcement_not_proven",),
                conflicts,
                unresolved,
                "withhold_candidate_write_authority",
                "supply private-overlay or write-broker capability evidence or isolate",
            )

        capability_ref = enforcement["capabilityRef"]
        for writer in sorted(writers, key=lambda item: item["id"]):
            issue = candidate_issue(
                writer,
                writer.get("candidateReceipt"),
                {"preparing", "prepared"},
                control["candidateBaseDigest"],
                None,
                capability_ref,
            )
            if issue:
                return make_result(
                    root,
                    "require_candidate_refresh",
                    (f"{writer['id']}:{issue}",),
                    conflicts,
                    unresolved,
                    "withdraw_stale_candidate_assignment",
                    "preserve the candidate and rebuild or rebase it against the selected base",
                )
        if proposed["access"] == "writer":
            issue = candidate_issue(
                proposed,
                proposed.get("candidateReservation"),
                {"reserved"},
                control["candidateBaseDigest"],
                control["candidateDeltaDigest"],
                capability_ref,
            )
            if issue:
                return make_result(
                    root,
                    "require_candidate_refresh",
                    (f"incoming:{issue}",),
                    conflicts,
                    unresolved,
                    "withhold_incoming_candidate",
                    "obtain a current private candidate reservation over the selected base",
                )
        attribution_issue = dirty_attribution_issue(root, writers)
        if baseline["dirtyPaths"]:
            attribution_issue = attribution_issue or "running_checkout_dirty_during_candidate_admission"
        if attribution_issue:
            decision = (
                "require_revalidation"
                if attribution_issue == "dirty_attribution_digest_stale"
                else "block_unattributed_mutation"
            )
            return make_result(
                root,
                decision,
                (attribution_issue,),
                conflicts,
                unresolved,
                "freeze_promotion_and_preserve_running_state",
                "snapshot the running manifest and resolve origin before candidate promotion",
            )

    if proposed["access"] == "read_only":
        return make_result(root, "allow_read_only", ("no_write_claim_requested",), conflicts, unresolved, "run_as_bounded_reader", "preserve the immutable baseline and perform no repository mutation")
    if not proposed["planBinding"]["bound"]:
        return make_result(root, "require_plan_binding", ("writer_plan_binding_missing",), conflicts, unresolved, "wait_for_selected_plan", "write and validate the bounded execution plan before dispatch")
    if writers:
        return make_result(
            root,
            "allow_shared_candidate_preparation",
            ("current_conflict_free_private_candidate",),
            conflicts,
            unresolved,
            "admit_reserved_private_candidate",
            "propagate the selected sequence, prepare privately and keep promotion with the integration owner",
        )
    return make_result(root, "allow_serialized_execution", ("single_writer_and_current_bindings",), conflicts, unresolved, "admit_single_writer", "run plan readiness and execution admission before mutation")


def render_markdown(result: CoordinationResult) -> str:
    body = result.to_dict()
    lines = [
        "# Worktree Request Coordination",
        "",
        f"- decision: `{body['decision']}`",
        f"- coordination_packet_digest: `{body['coordinationPacketDigest']}`",
        f"- coordination_mode: `{body['coordinationMode']}`",
        f"- active_writer_count: `{body['activeWriterCount']}`",
        f"- incoming_disposition: `{body['incomingDisposition']}`",
        f"- unresolved_owners: `{', '.join(body['unresolvedOwnerIds']) or 'none'}`",
        f"- next_action: {body['nextAction']}",
        "",
        "## Reasons",
        "",
    ]
    lines.extend(f"- `{reason}`" for reason in body["reasons"])
    lines.extend(("", "## Conflicts", ""))
    if body["conflicts"]:
        for conflict in body["conflicts"]:
            kinds = ", ".join(sorted(conflict["overlaps"]))
            lines.append(f"- `{conflict['sessionId']}`: `{kinds}`")
    else:
        lines.append("- none")
    graph = body["graphAnalysis"]
    lines.extend(
        (
            "",
            "## Graph Analysis",
            "",
            f"- revision: `{graph['revision']}`",
            f"- graph_digest: `{graph['graphDigest']}`",
            f"- nodes: `{graph['nodeCount']}`",
            f"- edges: `{graph['edgeCount']}`",
            f"- conflict_components: `{len(graph['conflictComponents'])}`",
            f"- candidate_waves: `{len(graph['candidateWaves'])}`",
            "- authority_effect: `none`",
        )
    )
    return "\n".join(lines) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--format", choices=("json", "markdown"), default="json")
    args = parser.parse_args()
    result = evaluate(json.loads(args.input.read_text(encoding="utf-8")))
    if args.format == "markdown":
        print(render_markdown(result), end="")
    else:
        print(json.dumps(result.to_dict(), indent=2, sort_keys=True))
    return 0 if result.decision in ALLOW_DECISIONS else 1


if __name__ == "__main__":
    raise SystemExit(main())
