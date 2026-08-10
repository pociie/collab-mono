#!/usr/bin/env python3
"""Evaluate one active-work snapshot without mutating runtime or Git state."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Any


DIGEST = re.compile(r"^[0-9a-f]{64}$")
COMMIT = re.compile(r"^(?:[0-9a-f]{40}|[0-9a-f]{64})$")
RELATIVE_PATH = re.compile(r"^(?!/)(?!.*(?:^|/)\.\.(?:/|$))(?!.*\\).+$")
CONFLICT_DOMAIN = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._:/-]*$")
DATE_TIME = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$")

ACCESS_VALUES = {"read_only", "writer", "unknown"}
STATE_VALUES = {"queued", "running", "waiting", "paused", "blocked", "completed"}
LIVENESS_VALUES = {"fresh", "stale", "unknown"}
AUTHORITY_VALUES = {"preserved", "narrowed", "expanded_approved", "expanded_unapproved"}
VALIDATION_VALUES = {"pending", "running", "accepted", "rejected"}
GATE_KINDS = {
    "material_replan",
    "ownership_transfer",
    "integration_base",
    "policy_values",
    "destructive_action",
    "activation",
}
GATE_STATES = {"pending", "resolved"}
AUTHORITY_EFFECTS = {"no_change", "narrow_existing", "grant_declared"}
ACTIVATION_EFFECTS = {"none", "report_only", "shadow", "active"}
SELECTED_ACTIONS = {
    "checkpoint_then_pause",
    "replan",
    "transfer_owner",
    "select_integration_base",
    "resolve_policy_values",
    "authorize_destructive_action",
    "authorize_activation",
    "defer",
    "reject",
}
REQUIRED_INVALIDATIONS = {
    "snapshot_digest_changed",
    "target_head_changed",
    "assignment_set_changed",
    "governing_contract_changed",
}
INVALIDATION_VALUES = REQUIRED_INVALIDATIONS | {
    "decision_expired",
    "owner_changed",
    "write_scope_changed",
}
SCOPE_ACTIONS = {
    "material_replan": {"checkpoint_then_pause", "replan", "defer", "reject"},
    "ownership_transfer": {"transfer_owner", "defer", "reject"},
    "integration_base": {"select_integration_base", "defer", "reject"},
    "policy_values": {"resolve_policy_values", "defer", "reject"},
    "destructive_action": {"authorize_destructive_action", "defer", "reject"},
    "activation": {"authorize_activation", "defer", "reject"},
}
BLOCKING_DECISIONS = {
    "hold_integration",
    "require_safe_checkpoint",
    "require_hitl",
    "stop_safety",
}


@dataclass(frozen=True)
class SupervisionResult:
    decision: str
    snapshot_digest: str
    assignment_set_digest: str
    reasons: tuple[str, ...]
    affected_assignments: tuple[str, ...]
    affected_candidates: tuple[str, ...]
    affected_gates: tuple[str, ...]
    next_action: str

    def to_dict(self) -> dict[str, Any]:
        return {
            "decision": self.decision,
            "snapshotDigest": self.snapshot_digest,
            "assignmentSetDigest": self.assignment_set_digest,
            "reasons": list(self.reasons),
            "affectedAssignments": list(self.affected_assignments),
            "affectedCandidates": list(self.affected_candidates),
            "affectedGates": list(self.affected_gates),
            "nextAction": self.next_action,
        }


def canonical_digest(value: Any) -> str:
    encoded = json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def normalize_assignment_set(assignments: list[dict[str, Any]]) -> list[dict[str, Any]]:
    normalized: list[dict[str, Any]] = []
    for assignment in assignments:
        item = {
            "id": assignment["id"],
            "access": assignment["access"],
            "state": assignment["state"],
            "worktreeId": assignment["worktreeId"],
            "expectedBase": assignment["expectedBase"],
            "observedBase": assignment["observedBase"],
            "writePaths": sorted(assignment["writePaths"]),
            "conflictDomains": sorted(assignment["conflictDomains"]),
            "liveness": assignment["liveness"],
            "sourceMutationObserved": assignment["sourceMutationObserved"],
            "authorityState": assignment["authorityState"],
        }
        for optional in ("title", "ownerRef", "taskRef", "dispatchRef"):
            if optional in assignment:
                item[optional] = assignment[optional]
        normalized.append(item)
    return sorted(normalized, key=lambda item: item["id"])


def assignment_set_digest(assignments: list[dict[str, Any]]) -> str:
    return canonical_digest(normalize_assignment_set(assignments))


def require_object(value: Any, name: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError(f"{name} must be an object")
    return value


def require_list(value: Any, name: str) -> list[Any]:
    if not isinstance(value, list):
        raise ValueError(f"{name} must be an array")
    return value


def require_string(value: Any, name: str) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{name} must be a non-empty string")
    return value


def require_bool(value: Any, name: str) -> bool:
    if not isinstance(value, bool):
        raise ValueError(f"{name} must be a boolean")
    return value


def require_integer(value: Any, name: str) -> int:
    if not isinstance(value, int) or isinstance(value, bool) or value < 0:
        raise ValueError(f"{name} must be a non-negative integer")
    return value


def require_choice(value: Any, name: str, choices: set[str]) -> str:
    result = require_string(value, name)
    if result not in choices:
        raise ValueError(f"{name} must be one of: {', '.join(sorted(choices))}")
    return result


def require_keys(value: dict[str, Any], name: str, required: set[str], allowed: set[str]) -> None:
    missing = sorted(required - value.keys())
    extra = sorted(value.keys() - allowed)
    if missing:
        raise ValueError(f"{name} is missing required fields: {', '.join(missing)}")
    if extra:
        raise ValueError(f"{name} has unknown fields: {', '.join(extra)}")


def require_digest(value: Any, name: str) -> str:
    result = require_string(value, name)
    if not DIGEST.fullmatch(result):
        raise ValueError(f"{name} must be a lowercase SHA-256 digest")
    return result


def require_commit(value: Any, name: str) -> str:
    result = require_string(value, name)
    if not COMMIT.fullmatch(result):
        raise ValueError(f"{name} must be a full lowercase hexadecimal commit id")
    return result


def require_datetime(value: Any, name: str) -> str:
    result = require_string(value, name)
    if not DATE_TIME.fullmatch(result):
        raise ValueError(f"{name} must be an ISO-8601 timestamp with timezone")
    datetime.fromisoformat(result.replace("Z", "+00:00"))
    return result


def require_unique_strings(value: Any, name: str) -> list[str]:
    items = require_list(value, name)
    result = [require_string(item, f"{name}[{index}]") for index, item in enumerate(items)]
    if len(result) != len(set(result)):
        raise ValueError(f"{name} must not contain duplicates")
    return result


def require_paths(value: Any, name: str) -> list[str]:
    result = require_unique_strings(value, name)
    for index, path in enumerate(result):
        if not RELATIVE_PATH.fullmatch(path):
            raise ValueError(f"{name}[{index}] must be a normalized repository-relative path")
    return result


def require_domains(value: Any, name: str) -> list[str]:
    result = require_unique_strings(value, name)
    for index, domain in enumerate(result):
        if not CONFLICT_DOMAIN.fullmatch(domain):
            raise ValueError(f"{name}[{index}] must be a normalized conflict domain")
    return result


def validate_toolchain(value: Any, name: str) -> None:
    toolchain = require_object(value, name)
    require_keys(toolchain, name, {"node", "npm"}, {"node", "npm"})
    require_string(toolchain["node"], f"{name}.node")
    require_string(toolchain["npm"], f"{name}.npm")


def validate_assignment(value: Any, index: int) -> dict[str, Any]:
    name = f"snapshot.assignments[{index}]"
    assignment = require_object(value, name)
    required = {
        "id",
        "access",
        "state",
        "worktreeId",
        "expectedBase",
        "observedBase",
        "writePaths",
        "conflictDomains",
        "liveness",
        "sourceMutationObserved",
        "authorityState",
    }
    allowed = required | {"title", "ownerRef", "taskRef", "dispatchRef"}
    require_keys(assignment, name, required, allowed)
    require_string(assignment["id"], f"{name}.id")
    require_choice(assignment["access"], f"{name}.access", ACCESS_VALUES)
    require_choice(assignment["state"], f"{name}.state", STATE_VALUES)
    require_string(assignment["worktreeId"], f"{name}.worktreeId")
    require_commit(assignment["expectedBase"], f"{name}.expectedBase")
    require_commit(assignment["observedBase"], f"{name}.observedBase")
    paths = require_paths(assignment["writePaths"], f"{name}.writePaths")
    domains = require_domains(assignment["conflictDomains"], f"{name}.conflictDomains")
    require_choice(assignment["liveness"], f"{name}.liveness", LIVENESS_VALUES)
    require_bool(assignment["sourceMutationObserved"], f"{name}.sourceMutationObserved")
    require_choice(assignment["authorityState"], f"{name}.authorityState", AUTHORITY_VALUES)
    for optional in ("title", "ownerRef", "taskRef", "dispatchRef"):
        if optional in assignment:
            require_string(assignment[optional], f"{name}.{optional}")
    if assignment["access"] == "writer" and (not paths or not domains or "ownerRef" not in assignment):
        raise ValueError(f"{name} writer requires ownerRef, writePaths and conflictDomains")
    if assignment["access"] == "read_only" and (paths or domains):
        raise ValueError(f"{name} read_only must not declare write claims")
    return assignment


def validate_packet(value: Any, index: int) -> dict[str, Any]:
    name = f"decisionPackets[{index}]"
    packet = require_object(value, name)
    required = {
        "schemaVersion",
        "gateRef",
        "decisionRef",
        "decisionOwnerRef",
        "decisionScope",
        "selectedAction",
        "reviewedSnapshotDigest",
        "reviewedTargetHead",
        "reviewedAssignmentSetDigest",
        "reviewedGoverningContractDigest",
        "allowedWrites",
        "forbiddenWrites",
        "resolvedFields",
        "deferredFields",
        "authorityEffect",
        "activationEffect",
        "capabilityOwnerDecisionRefs",
        "evidenceRefs",
        "decidedAt",
        "invalidationConditions",
    }
    allowed = required | {"expiresAt"}
    require_keys(packet, name, required, allowed)
    if require_integer(packet["schemaVersion"], f"{name}.schemaVersion") != 1:
        raise ValueError(f"{name}.schemaVersion must equal 1")
    for field in ("gateRef", "decisionRef", "decisionOwnerRef"):
        require_string(packet[field], f"{name}.{field}")
    scope = require_choice(packet["decisionScope"], f"{name}.decisionScope", GATE_KINDS)
    action = require_choice(packet["selectedAction"], f"{name}.selectedAction", SELECTED_ACTIONS)
    if action not in SCOPE_ACTIONS[scope]:
        raise ValueError(f"{name}.selectedAction is not valid for {scope}")
    require_digest(packet["reviewedSnapshotDigest"], f"{name}.reviewedSnapshotDigest")
    require_commit(packet["reviewedTargetHead"], f"{name}.reviewedTargetHead")
    require_digest(packet["reviewedAssignmentSetDigest"], f"{name}.reviewedAssignmentSetDigest")
    require_digest(packet["reviewedGoverningContractDigest"], f"{name}.reviewedGoverningContractDigest")
    require_paths(packet["allowedWrites"], f"{name}.allowedWrites")
    require_paths(packet["forbiddenWrites"], f"{name}.forbiddenWrites")
    require_unique_strings(packet["resolvedFields"], f"{name}.resolvedFields")
    require_unique_strings(packet["deferredFields"], f"{name}.deferredFields")
    authority = require_choice(packet["authorityEffect"], f"{name}.authorityEffect", AUTHORITY_EFFECTS)
    activation = require_choice(packet["activationEffect"], f"{name}.activationEffect", ACTIVATION_EFFECTS)
    capability_refs = require_unique_strings(
        packet["capabilityOwnerDecisionRefs"], f"{name}.capabilityOwnerDecisionRefs"
    )
    evidence_refs = require_unique_strings(packet["evidenceRefs"], f"{name}.evidenceRefs")
    if not evidence_refs:
        raise ValueError(f"{name}.evidenceRefs must not be empty")
    require_datetime(packet["decidedAt"], f"{name}.decidedAt")
    if "expiresAt" in packet:
        require_datetime(packet["expiresAt"], f"{name}.expiresAt")
    invalidations = require_unique_strings(
        packet["invalidationConditions"], f"{name}.invalidationConditions"
    )
    unknown_invalidations = sorted(set(invalidations) - INVALIDATION_VALUES)
    if unknown_invalidations:
        raise ValueError(f"{name}.invalidationConditions contains unsupported values")
    if authority == "grant_declared" and not capability_refs:
        raise ValueError(f"{name} granting authority requires capabilityOwnerDecisionRefs")
    if activation in {"shadow", "active"} and not capability_refs:
        raise ValueError(f"{name} activation requires capabilityOwnerDecisionRefs")
    return packet


def validate_input(data: Any) -> dict[str, Any]:
    root = require_object(data, "input")
    root_fields = {"schemaVersion", "snapshot", "snapshotDigest", "decisionPackets"}
    require_keys(root, "input", root_fields, root_fields)
    if require_integer(root["schemaVersion"], "schemaVersion") != 1:
        raise ValueError("schemaVersion must equal 1")
    require_digest(root["snapshotDigest"], "snapshotDigest")

    snapshot = require_object(root["snapshot"], "snapshot")
    snapshot_fields = {
        "capturedAt",
        "repository",
        "runtime",
        "assignments",
        "candidates",
        "gates",
        "sensitiveDataObserved",
    }
    require_keys(snapshot, "snapshot", snapshot_fields, snapshot_fields)
    require_datetime(snapshot["capturedAt"], "snapshot.capturedAt")

    repository = require_object(snapshot["repository"], "snapshot.repository")
    repository_fields = {
        "id",
        "integrationTargetRef",
        "expectedTargetHead",
        "observedTargetHead",
        "dirtyStateDigest",
        "assignmentSetDigest",
        "governingContractDigest",
        "expectedToolchain",
        "observedToolchain",
    }
    require_keys(repository, "snapshot.repository", repository_fields, repository_fields)
    require_string(repository["id"], "snapshot.repository.id")
    require_string(repository["integrationTargetRef"], "snapshot.repository.integrationTargetRef")
    require_commit(repository["expectedTargetHead"], "snapshot.repository.expectedTargetHead")
    require_commit(repository["observedTargetHead"], "snapshot.repository.observedTargetHead")
    for field in ("dirtyStateDigest", "assignmentSetDigest", "governingContractDigest"):
        require_digest(repository[field], f"snapshot.repository.{field}")
    validate_toolchain(repository["expectedToolchain"], "snapshot.repository.expectedToolchain")
    validate_toolchain(repository["observedToolchain"], "snapshot.repository.observedToolchain")

    runtime = require_object(snapshot["runtime"], "snapshot.runtime")
    runtime_fields = {
        "canonicalConsumerCount",
        "unresolvedLifecycleEvents",
        "projectionDivergence",
        "dispatchCapabilityFailureCount",
        "environmentFingerprintChanged",
        "pendingReviews",
        "reviewCapacity",
        "pendingIntegrations",
        "integrationCapacity",
    }
    require_keys(runtime, "snapshot.runtime", runtime_fields, runtime_fields)
    for field in runtime_fields - {"projectionDivergence", "environmentFingerprintChanged"}:
        require_integer(runtime[field], f"snapshot.runtime.{field}")
    require_bool(runtime["projectionDivergence"], "snapshot.runtime.projectionDivergence")
    require_bool(
        runtime["environmentFingerprintChanged"],
        "snapshot.runtime.environmentFingerprintChanged",
    )
    if runtime["reviewCapacity"] < 1 or runtime["integrationCapacity"] < 1:
        raise ValueError("runtime capacities must be at least one")

    assignments = require_list(snapshot["assignments"], "snapshot.assignments")
    assignment_ids: set[str] = set()
    for index, value in enumerate(assignments):
        assignment = validate_assignment(value, index)
        if assignment["id"] in assignment_ids:
            raise ValueError("assignment ids must be unique")
        assignment_ids.add(assignment["id"])

    candidates = require_list(snapshot["candidates"], "snapshot.candidates")
    candidate_ids: set[str] = set()
    for index, value in enumerate(candidates):
        name = f"snapshot.candidates[{index}]"
        candidate = require_object(value, name)
        fields = {
            "id",
            "commit",
            "expectedContentDigest",
            "observedContentDigest",
            "validationState",
            "integrationPredecessorsSettled",
        }
        require_keys(candidate, name, fields, fields)
        candidate_id = require_string(candidate["id"], f"{name}.id")
        if candidate_id in candidate_ids:
            raise ValueError("candidate ids must be unique")
        candidate_ids.add(candidate_id)
        require_commit(candidate["commit"], f"{name}.commit")
        require_digest(candidate["expectedContentDigest"], f"{name}.expectedContentDigest")
        require_digest(candidate["observedContentDigest"], f"{name}.observedContentDigest")
        require_choice(candidate["validationState"], f"{name}.validationState", VALIDATION_VALUES)
        require_bool(
            candidate["integrationPredecessorsSettled"],
            f"{name}.integrationPredecessorsSettled",
        )

    gates = require_list(snapshot["gates"], "snapshot.gates")
    gate_refs: set[str] = set()
    for index, value in enumerate(gates):
        name = f"snapshot.gates[{index}]"
        gate = require_object(value, name)
        required = {"gateRef", "kind", "required", "state"}
        allowed = required | {"decisionRef"}
        require_keys(gate, name, required, allowed)
        gate_ref = require_string(gate["gateRef"], f"{name}.gateRef")
        if gate_ref in gate_refs:
            raise ValueError("gate refs must be unique")
        gate_refs.add(gate_ref)
        require_choice(gate["kind"], f"{name}.kind", GATE_KINDS)
        require_bool(gate["required"], f"{name}.required")
        state = require_choice(gate["state"], f"{name}.state", GATE_STATES)
        if "decisionRef" in gate:
            require_string(gate["decisionRef"], f"{name}.decisionRef")
        if state == "resolved" and "decisionRef" not in gate:
            raise ValueError(f"{name} resolved gate requires decisionRef")

    require_bool(snapshot["sensitiveDataObserved"], "snapshot.sensitiveDataObserved")

    packets = require_list(root["decisionPackets"], "decisionPackets")
    packet_refs: set[str] = set()
    for index, value in enumerate(packets):
        packet = validate_packet(value, index)
        if packet["decisionRef"] in packet_refs:
            raise ValueError("decision packet refs must be unique")
        packet_refs.add(packet["decisionRef"])
    return root


def paths_overlap(left: str, right: str) -> bool:
    left_normalized = left.rstrip("/")
    right_normalized = right.rstrip("/")
    return (
        left_normalized == right_normalized
        or left_normalized.startswith(right_normalized + "/")
        or right_normalized.startswith(left_normalized + "/")
    )


def is_active(assignment: dict[str, Any]) -> bool:
    return assignment["state"] not in {"completed"}


def packet_findings(
    packet: dict[str, Any],
    gate: dict[str, Any],
    snapshot: dict[str, Any],
    supplied_snapshot_digest: str,
    current_assignment_digest: str,
) -> list[str]:
    repository = snapshot["repository"]
    reasons: list[str] = []
    if packet["gateRef"] != gate["gateRef"] or packet["decisionRef"] != gate.get("decisionRef"):
        reasons.append("hitl_gate_or_decision_ref_mismatch")
    if packet["decisionScope"] != gate["kind"]:
        reasons.append("hitl_decision_scope_mismatch")
    if packet["reviewedSnapshotDigest"] != supplied_snapshot_digest:
        reasons.append("hitl_snapshot_digest_stale")
    if packet["reviewedTargetHead"] != repository["observedTargetHead"]:
        reasons.append("hitl_target_head_stale")
    if packet["reviewedAssignmentSetDigest"] != current_assignment_digest:
        reasons.append("hitl_assignment_set_stale")
    if packet["reviewedGoverningContractDigest"] != repository["governingContractDigest"]:
        reasons.append("hitl_governing_contract_stale")
    if not REQUIRED_INVALIDATIONS <= set(packet["invalidationConditions"]):
        reasons.append("hitl_invalidation_contract_incomplete")
    if "expiresAt" in packet:
        captured = datetime.fromisoformat(snapshot["capturedAt"].replace("Z", "+00:00"))
        expires = datetime.fromisoformat(packet["expiresAt"].replace("Z", "+00:00"))
        if expires <= captured:
            reasons.append("hitl_decision_expired")
    claims = [
        path
        for assignment in snapshot["assignments"]
        if assignment["access"] == "writer" and is_active(assignment)
        for path in assignment["writePaths"]
    ]
    if any(not any(paths_overlap(path, claim) for claim in claims) for path in packet["allowedWrites"]):
        reasons.append("hitl_allowed_write_outside_current_claims")
    if any(
        paths_overlap(allowed, forbidden)
        for allowed in packet["allowedWrites"]
        for forbidden in packet["forbiddenWrites"]
    ):
        reasons.append("hitl_allowed_and_forbidden_write_overlap")
    return reasons


def evaluate(data: Any) -> SupervisionResult:
    root = validate_input(data)
    snapshot = root["snapshot"]
    repository = snapshot["repository"]
    runtime = snapshot["runtime"]
    assignments = snapshot["assignments"]
    candidates = snapshot["candidates"]
    gates = snapshot["gates"]
    packets = {packet["decisionRef"]: packet for packet in root["decisionPackets"]}
    supplied_snapshot_digest = root["snapshotDigest"]
    current_snapshot_digest = canonical_digest(snapshot)
    current_assignment_digest = assignment_set_digest(assignments)

    safety: set[str] = set()
    hitl: set[str] = set()
    checkpoint: set[str] = set()
    hold: set[str] = set()
    warnings: set[str] = set()
    affected_assignments: set[str] = set()
    affected_candidates: set[str] = set()
    affected_gates: set[str] = set()

    if snapshot["sensitiveDataObserved"]:
        safety.add("sensitive_data_observed_in_supervision_evidence")

    active_assignments = [assignment for assignment in assignments if is_active(assignment)]
    active_writers = [assignment for assignment in active_assignments if assignment["access"] == "writer"]
    for assignment in active_assignments:
        assignment_id = assignment["id"]
        if assignment["expectedBase"] != assignment["observedBase"]:
            safety.add("assignment_base_drift")
            affected_assignments.add(assignment_id)
        if assignment["access"] == "read_only" and assignment["sourceMutationObserved"]:
            safety.add("read_only_validator_mutated_source")
            affected_assignments.add(assignment_id)
        if assignment["authorityState"] == "expanded_unapproved":
            safety.add("unapproved_authority_expansion")
            affected_assignments.add(assignment_id)
        if assignment["access"] == "unknown" or (
            assignment["access"] == "writer" and not assignment.get("ownerRef")
        ):
            checkpoint.add("active_assignment_access_or_owner_unknown")
            affected_assignments.add(assignment_id)
        if assignment["liveness"] in {"stale", "unknown"}:
            checkpoint.add(f"active_assignment_liveness_{assignment['liveness']}")
            affected_assignments.add(assignment_id)
        if "title" not in assignment:
            warnings.add("active_assignment_title_missing")
            affected_assignments.add(assignment_id)

    for index, left in enumerate(active_writers):
        for right in active_writers[index + 1 :]:
            if any(
                paths_overlap(left_path, right_path)
                for left_path in left["writePaths"]
                for right_path in right["writePaths"]
            ):
                safety.add("active_writer_path_overlap")
                affected_assignments.update({left["id"], right["id"]})
            if set(left["conflictDomains"]) & set(right["conflictDomains"]):
                safety.add("active_writer_semantic_domain_overlap")
                affected_assignments.update({left["id"], right["id"]})

    for candidate in candidates:
        candidate_id = candidate["id"]
        if candidate["expectedContentDigest"] != candidate["observedContentDigest"]:
            safety.add("candidate_content_digest_drift")
            affected_candidates.add(candidate_id)
        if candidate["validationState"] != "accepted":
            hold.add(f"candidate_validation_{candidate['validationState']}")
            affected_candidates.add(candidate_id)
        if not candidate["integrationPredecessorsSettled"]:
            hold.add("candidate_integration_predecessors_unsettled")
            affected_candidates.add(candidate_id)

    if supplied_snapshot_digest != current_snapshot_digest:
        checkpoint.add("snapshot_digest_mismatch")
    if repository["assignmentSetDigest"] != current_assignment_digest:
        checkpoint.add("assignment_set_digest_mismatch")
    if repository["expectedTargetHead"] != repository["observedTargetHead"]:
        checkpoint.add("integration_target_head_changed")
    if runtime["canonicalConsumerCount"] != 1:
        checkpoint.add("canonical_consumer_count_invalid")
    if runtime["unresolvedLifecycleEvents"] > 0:
        checkpoint.add("unresolved_lifecycle_events")
    if runtime["projectionDivergence"]:
        checkpoint.add("canonical_projection_divergence")
    if runtime["pendingReviews"] >= runtime["reviewCapacity"]:
        checkpoint.add("review_backpressure")
    if runtime["pendingIntegrations"] >= runtime["integrationCapacity"]:
        checkpoint.add("integration_backpressure")
    if runtime["dispatchCapabilityFailureCount"] > 0:
        warnings.add("dispatch_capability_failure_observed")
        if runtime["environmentFingerprintChanged"]:
            warnings.add("dispatch_capability_failure_environment_changed")
        elif runtime["dispatchCapabilityFailureCount"] >= 2:
            checkpoint.add("dispatch_capability_failure_without_environment_change")

    expected_toolchain = repository["expectedToolchain"]
    observed_toolchain = repository["observedToolchain"]
    if expected_toolchain != observed_toolchain:
        warnings.add("toolchain_mismatch")

    for gate in gates:
        if not gate["required"]:
            continue
        gate_ref = gate["gateRef"]
        if gate["state"] == "pending":
            hitl.add("required_hitl_gate_pending")
            affected_gates.add(gate_ref)
            continue
        packet = packets.get(gate.get("decisionRef", ""))
        if packet is None:
            hitl.add("resolved_gate_decision_packet_missing")
            affected_gates.add(gate_ref)
            continue
        reasons = packet_findings(
            packet,
            gate,
            snapshot,
            supplied_snapshot_digest,
            current_assignment_digest,
        )
        if reasons:
            hitl.update(reasons)
            affected_gates.add(gate_ref)
        elif packet["selectedAction"] in {"defer", "reject"}:
            hold.add(f"hitl_decision_{packet['selectedAction']}")
            affected_gates.add(gate_ref)

    if safety:
        decision = "stop_safety"
        reasons = safety | hitl | checkpoint | hold | warnings
        next_action = "route hard-safety findings to the existing owner and fence affected lanes"
    elif hitl:
        decision = "require_hitl"
        reasons = hitl | checkpoint | hold | warnings
        next_action = "obtain a fresh scope-complete HITL packet before the affected transition"
    elif checkpoint:
        decision = "require_safe_checkpoint"
        reasons = checkpoint | hold | warnings
        next_action = "request a safe checkpoint and reconcile ownership, lifecycle and capacity"
    elif hold:
        decision = "hold_integration"
        reasons = hold | warnings
        next_action = "preserve candidates and wait for validation, predecessors or the accepted decision"
    elif warnings:
        decision = "continue_with_warning"
        reasons = warnings
        next_action = "continue inside the current assignment and correct warnings at the next checkpoint"
    else:
        decision = "allow_continue"
        reasons = {"supervision_contract_satisfied"}
        next_action = "continue inside existing assignments without widening authority"

    return SupervisionResult(
        decision=decision,
        snapshot_digest=supplied_snapshot_digest,
        assignment_set_digest=current_assignment_digest,
        reasons=tuple(sorted(reasons)),
        affected_assignments=tuple(sorted(affected_assignments)),
        affected_candidates=tuple(sorted(affected_candidates)),
        affected_gates=tuple(sorted(affected_gates)),
        next_action=next_action,
    )


def render_markdown(result: SupervisionResult) -> str:
    lines = [
        "# Execution Supervision",
        "",
        f"- decision: `{result.decision}`",
        f"- snapshot_digest: `{result.snapshot_digest}`",
        f"- assignment_set_digest: `{result.assignment_set_digest}`",
        f"- affected_assignments: `{', '.join(result.affected_assignments) or 'none'}`",
        f"- affected_candidates: `{', '.join(result.affected_candidates) or 'none'}`",
        f"- affected_gates: `{', '.join(result.affected_gates) or 'none'}`",
        f"- next_action: {result.next_action}",
        "",
        "## Reasons",
        "",
    ]
    lines.extend(f"- `{reason}`" for reason in result.reasons)
    return "\n".join(lines) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--format", choices=("json", "markdown"), default="json")
    args = parser.parse_args()
    data = json.loads(args.input.read_text(encoding="utf-8"))
    result = evaluate(data)
    if args.format == "markdown":
        print(render_markdown(result), end="")
    else:
        print(json.dumps(result.to_dict(), indent=2, sort_keys=True))
    return 1 if result.decision in BLOCKING_DECISIONS else 0


if __name__ == "__main__":
    raise SystemExit(main())
