#!/usr/bin/env python3
"""Validate content-bound Subject topology operation without Controller collapse."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

try:
    import yaml
except ImportError:  # pragma: no cover - exercised by dependency preflight
    yaml = None


NO_TOPOLOGY_MODES = {"communication", "investigation", "session_control"}
TOPOLOGY_MODES = {"single_task", "loop", "orchestration"}
BASE_DECISIONS = {
    "route",
    "reasoning_control",
    "reasoning_envelope",
    "artifact_reuse",
    "subject_operation_scope",
}
TOPOLOGY_DECISIONS = BASE_DECISIONS | {
    "topology_requirement",
    "workflow_pattern",
    "topology_selection",
    "coordination_plan",
    "coordination_closure",
    "role_context_projection",
}
RUNTIME_OBSERVATION_FAMILIES = {
    "member_qualification",
    "assignment_acknowledgement",
    "resource_settlement",
}
PATTERN_MINIMUMS = {
    "pipeline": {"assignment_acknowledgement", "contribution_packet", "handoff_packet", "resource_settlement"},
    "generator_validator": {"assignment_acknowledgement", "contribution_packet", "validation_packet", "resource_settlement"},
    "fan_out_fan_in": {"member_qualification", "assignment_acknowledgement", "contribution_packet", "aggregation", "resource_settlement"},
    "expert_pool": {"member_qualification", "assignment_acknowledgement", "contribution_packet", "aggregation", "resource_settlement"},
    "supervisor": {"member_qualification", "delegation_packet", "assignment_acknowledgement", "contribution_packet", "aggregation", "resource_settlement"},
    "hierarchical_delegation": {"member_qualification", "delegation_packet", "assignment_acknowledgement", "contribution_packet", "handoff_packet", "aggregation", "resource_settlement"},
}
VALIDATION_FIELDS = {
    "requestContentVerified",
    "decisionBindingsVerified",
    "profileApplicationsVerified",
    "roleResultsVerified",
    "packetsVerified",
    "runtimeAttestationsVerified",
}
ROLE_RESULT_FIELDS = {
    "kind", "schemaVersion", "requestId", "requestRevision", "roleId",
    "turnOrdinal", "turnKind", "disposition", "summary", "evidence",
    "unknowns", "handoff", "receivedPacketDigests", "emissions",
    "privateReasoningIncluded", "authorityEffect",
}
ACTOR_EVENT_FAMILIES = {
    "delegation_packet", "contribution_packet", "validation_packet",
    "dissent_packet", "aggregation", "handoff_packet", "reassignment",
    "recovery_packet",
}


def _digest(raw: bytes) -> str:
    return f"sha256:{hashlib.sha256(raw).hexdigest()}"


def _canonical_digest(value) -> str:
    encoded = json.dumps(
        value, ensure_ascii=False, sort_keys=True, separators=(",", ":")
    ).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


def _resolve(root: Path, ref: str):
    if not isinstance(ref, str) or not ref or ref.startswith(("/", "~")):
        return None
    candidate = (root / ref).resolve()
    if candidate != root and root not in candidate.parents:
        return None
    return candidate if candidate.is_file() else None


def _load_bound(root: Path, ref, expected_digest, label, findings):
    path = _resolve(root, ref)
    if path is None:
        findings.append(f"{label} ref is unresolved or non-portable")
        return None
    raw = path.read_bytes()
    if _digest(raw) != expected_digest:
        findings.append(f"{label} digest does not match content")
        return None
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError:
        findings.append(f"{label} is not valid UTF-8 JSON or YAML")
        return None
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        if yaml is None:
            findings.append(f"{label} is not valid JSON and YAML support is unavailable")
            return None
        try:
            value = yaml.safe_load(text)
        except yaml.YAMLError:
            findings.append(f"{label} is not valid JSON or YAML")
            return None
        if not isinstance(value, (dict, list)):
            findings.append(f"{label} JSON or YAML root is not structured")
            return None
        return value


def _check_ref_digest_pair(root, ref, digest, label, findings):
    return _load_bound(root, ref, digest, label, findings)


def _validate_role_result(value, request, operation_turn_keys, findings):
    if not isinstance(value, dict) or set(value) != ROLE_RESULT_FIELDS:
        findings.append("Subject role result shape does not match its native schema")
        return
    if (
        value.get("kind") != "subject-role-operation-result/v1"
        or value.get("schemaVersion") != 1
        or value.get("requestId") != request.get("requestId")
        or value.get("requestRevision") != request.get("requestRevision")
        or value.get("privateReasoningIncluded") is not False
        or value.get("authorityEffect") != "none"
        or value.get("disposition")
        not in {"completed", "held", "dissenting", "require_context", "rejected"}
        or not isinstance(value.get("summary"), str)
        or not value.get("summary")
        or not isinstance(value.get("handoff"), str)
    ):
        findings.append("Subject role result identity privacy or scalar fields are invalid")
    for field in ("evidence", "unknowns", "receivedPacketDigests"):
        items = value.get(field)
        if (
            not isinstance(items, list)
            or any(not isinstance(item, str) or not item for item in items)
            or len(items) != len(set(items))
        ):
            findings.append(f"Subject role result {field} is invalid")
    emissions = value.get("emissions")
    if not isinstance(emissions, list):
        findings.append("Subject role result emissions are invalid")
    else:
        seen = set()
        for emission in emissions:
            if not isinstance(emission, dict) or set(emission) != {
                "eventFamily", "toRoleId", "state", "summary"
            }:
                findings.append("Subject role result emission shape is invalid")
                continue
            key = (
                emission.get("eventFamily"), emission.get("toRoleId"),
                emission.get("state"), emission.get("summary"),
            )
            if (
                key in seen
                or emission.get("eventFamily") not in ACTOR_EVENT_FAMILIES
                or not isinstance(emission.get("summary"), str)
                or not emission.get("summary")
            ):
                findings.append("Subject role result emission content is invalid")
            seen.add(key)
    if (
        value.get("roleId"), value.get("turnOrdinal"), value.get("turnKind")
    ) not in operation_turn_keys:
        findings.append("Subject role result does not bind an exact operation-plan turn")


def check(receipt, root):
    root = Path(root).resolve()
    findings = []
    if not isinstance(receipt, dict):
        return ["receipt must be an object"]
    if receipt.get("kind") != "subject-topology-operation-receipt/v2" or receipt.get("schemaVersion") != 2:
        findings.append("receipt kind or schema version is invalid")
    if receipt.get("status") != "report_only" or receipt.get("authorityEffect") != "none":
        findings.append("receipt must be report-only and authority-neutral")

    request = _load_bound(root, receipt.get("requestRef"), receipt.get("requestDigest"), "operation request", findings)
    if not isinstance(request, dict):
        return sorted(set(findings))
    if request.get("kind") != "subject-topology-operation-request/v1" or request.get("schemaVersion") != 1:
        findings.append("operation request kind or schema version is invalid")
    if request.get("status") != "report_only" or request.get("authorityEffect") != "none":
        findings.append("operation request must be report-only and authority-neutral")
    if request.get("controllerMaySelect") is not False or request.get("subjectOwnsActivation") is not True:
        findings.append("operation request collapses Controller selection or Subject activation ownership")
    operation_status = receipt.get("operation", {}).get("status")
    contracts = request.get("operationContracts", {})
    expected_contracts = {
        "packetSchemaRef": "artifacts/agent-loop/work/workflow-pattern-execution/schemas/subject-operation-packet.schema.json",
        "roleResultSchemaRef": "artifacts/agent-loop/work/workflow-pattern-execution/schemas/subject-role-operation-result.schema.json",
        "executionRecordSchemaRef": "artifacts/agent-loop/work/workflow-pattern-execution/schemas/workflow-pattern-execution-record-v2.schema.json",
        "receiptSchemaRef": "artifacts/agent-loop/work/workflow-pattern-execution/schemas/subject-topology-operation-receipt-v2.schema.json",
    }
    if contracts != expected_contracts:
        findings.append("operation request does not bind the exact Subject operation contracts")

    runtime = request.get("runtimeBinding", {})
    controller_actor = runtime.get("controllerActorRef")
    controller = receipt.get("controller", {})
    if controller.get("actorRef") != controller_actor or controller.get("countedAsSubjectOperation") is not False or controller.get("mayAuthorPackets") is not False:
        findings.append("Controller identity or non-operation boundary is invalid")
    runtime_capability = _check_ref_digest_pair(root, runtime.get("capabilityEvidenceRef"), runtime.get("capabilityEvidenceDigest"), "runtime capability evidence", findings)

    decision_kinds = []
    decisions = {}
    for binding in request.get("decisionBindings", []):
        if not isinstance(binding, dict):
            findings.append("decision binding is invalid")
            continue
        kind = binding.get("decisionKind")
        decision_kinds.append(kind)
        record = _check_ref_digest_pair(
            root,
            binding.get("ref"),
            binding.get("digest"),
            f"{kind} decision",
            findings,
        )
        if isinstance(kind, str) and isinstance(record, dict):
            decisions[kind] = {"binding": binding, "record": record}
    if len(decision_kinds) != len(set(decision_kinds)):
        findings.append("decision binding kinds must be unique")

    mode = request.get("mode")
    topology = request.get("topologyRequirement")
    pattern = request.get("workflowPatternId")
    required_decisions = BASE_DECISIONS if mode in NO_TOPOLOGY_MODES else TOPOLOGY_DECISIONS
    if not required_decisions.issubset(set(decision_kinds)):
        findings.append("operation request is missing required native decision lineage")

    route_entry = decisions.get("route", {})
    control_entry = decisions.get("reasoning_control", {})
    envelope_entry = decisions.get("reasoning_envelope", {})
    scope_entry = decisions.get("subject_operation_scope", {})
    route = route_entry.get("record", {})
    control = control_entry.get("record", {})
    envelope = envelope_entry.get("record", {})
    scope_binding = scope_entry.get("record", {})
    target_scope = request.get("targetScope")
    effective_primary = scope_binding.get("effectivePrimaryMode")
    scope_bindings = scope_binding.get("scopeBindings", [])
    scope_by_kind = {
        item.get("scopeKind"): item
        for item in scope_bindings
        if isinstance(item, dict) and isinstance(item.get("scopeKind"), str)
    }
    subject_scope = scope_by_kind.get("subject", {})
    subject_operation = scope_binding.get("subjectOperation", {})
    if (
        scope_binding.get("kind") != "subject-operation-scope-binding-decision/v1"
        or scope_binding.get("requestRevision") != request.get("requestRevision")
        or scope_binding.get("targetScope") != target_scope
        or scope_binding.get("scopedMode") != mode
        or scope_binding.get("topologyRequirement") != topology
        or scope_binding.get("authorityEffect") != "none"
        or scope_binding.get("routeDecisionSha256") != _canonical_digest(route)
        or scope_binding.get("excludedScopeKinds")
        != ["ambient", "controller", "coverage"]
        or set(scope_by_kind) != {"coverage", "ambient", "controller", "subject"}
        or any(
            scope_by_kind.get(kind, {}).get("countedAsSubjectOperation") is not False
            for kind in ("coverage", "ambient", "controller")
        )
    ):
        findings.append(
            "Subject-operation scope binding is invalid or collapses non-Subject topology"
        )
    if (
        route.get("kind") != "six-mode-route-decision/v1"
        or route.get("status") != "selected"
        or route.get("selectedMode") != effective_primary
        or route.get("authorityEffect") != "none"
        or route.get("blockers")
        or route.get("missingFacts")
        or route.get("conflictingFacts")
    ):
        findings.append("route decision does not authorize the exact selected operation mode")
    if (
        control.get("kind") != "mode-reasoning-control-decision/v1"
        or control.get("status") != "eligible_report_only"
        or control.get("selectedMode") != mode
        or control.get("authorityEffect") != "none"
        or control.get("privateReasoningRequired") is not False
        or control.get("blockers")
        or control.get("action")
        not in {"create_envelope", "use_envelope", "supersede_envelope"}
    ):
        findings.append("reasoning control is not eligible for the exact selected operation mode")
    if route and control.get("routeDecisionSha256") != _canonical_digest(route):
        findings.append("reasoning control does not bind the exact route decision content")
    envelope_input = envelope.get("input", {})
    envelope_profile = envelope.get("profile", {})
    envelope_budget = envelope.get("reasoningBudgetHint", {})
    envelope_result = envelope.get("result", {})
    if (
        envelope.get("kind") != "mode-reasoning-envelope/v1"
        or envelope.get("status") != "report_only"
        or envelope.get("authorityEffect") != "none"
        or envelope.get("acceptedAsExecutionEvidence") is not False
        or envelope_profile.get("modeId") != mode
        or envelope_profile.get("callerOwnsMode") is not True
        or envelope_profile.get("maySelectOrChangeMode") is not False
        or envelope_result.get("disposition") != "eligible_report_only"
    ):
        findings.append("reasoning envelope is not eligible for the exact selected operation mode")
    if (
        envelope_input.get("modeDecisionRef") != route_entry.get("binding", {}).get("ref")
        or envelope_input.get("consumerRef") != control.get("consumerRef")
        or envelope_budget.get("runtimeSelectionOwnerRef")
        != control.get("runtimeSelectionOwnerRef")
        or envelope_budget.get("advisoryOnly") is not True
    ):
        findings.append("reasoning envelope does not bind the route control consumer and runtime owner")

    architecture_ref = request.get("agentArchitectureRef")
    architecture_digest = request.get("agentArchitectureDigest")
    swarm_ref = request.get("agentSwarmRef")
    swarm_digest = request.get("agentSwarmDigest")
    coordination_ref = request.get("coordinationPolicyRef")
    coordination_digest = request.get("coordinationPolicyDigest")
    if mode in NO_TOPOLOGY_MODES:
        if (
            scope_binding.get("status") != "not_required"
            or subject_scope.get("disposition") != "not_required"
            or subject_scope.get("countedAsSubjectOperation") is not False
            or subject_operation.get("disposition") != "not_required"
        ):
            findings.append(
                "a no-topology mode requires an explicit not-required Subject scope"
            )
        if topology != "none" or pattern is not None or any(value is not None for value in (architecture_ref, architecture_digest, swarm_ref, swarm_digest, coordination_ref, coordination_digest)):
            findings.append("a no-topology mode cannot carry Pattern Architecture Swarm or coordination selection")
    elif mode in TOPOLOGY_MODES:
        if (
            scope_binding.get("status") != "ready"
            or subject_scope.get("disposition") != "eligible_report_only"
            or subject_scope.get("countedAsSubjectOperation") is not True
            or subject_operation.get("disposition") != "eligible_report_only"
            or subject_operation.get("agentArchitectureRef") != architecture_ref
            or subject_operation.get("agentArchitectureDigest") != architecture_digest
            or subject_operation.get("agentSwarmRef") != swarm_ref
            or subject_operation.get("agentSwarmDigest") != swarm_digest
            or subject_operation.get("coordinationPolicyRef") != coordination_ref
            or subject_operation.get("coordinationPolicyDigest") != coordination_digest
            or subject_operation.get("workflowPatternId") != pattern
        ):
            findings.append(
                "Subject-operation scope does not bind the exact selected topology"
            )
        if topology not in {"architecture_only", "architecture_and_swarm"} or pattern not in PATTERN_MINIMUMS:
            findings.append("an execution-topology mode requires a selected Pattern and topology")
        _check_ref_digest_pair(root, architecture_ref, architecture_digest, "Agent Architecture", findings)
        _check_ref_digest_pair(root, coordination_ref, coordination_digest, "coordination policy", findings)
        if topology == "architecture_and_swarm":
            _check_ref_digest_pair(root, swarm_ref, swarm_digest, "Agent Swarm", findings)
        elif swarm_ref is not None or swarm_digest is not None:
            findings.append("Architecture-only operation cannot carry an Agent Swarm")
    else:
        findings.append("operation request mode is unsupported")

    projection_entry = decisions.get("role_context_projection", {})
    projection = projection_entry.get("record", {})
    projected_contexts = {}
    operation_turns = []
    operation_turn_keys = set()
    if mode in TOPOLOGY_MODES:
        if (
            projection.get("kind") != "role-context-projection-decision/v1"
            or projection.get("status") != "ready"
            or projection.get("requestRevision") != request.get("requestRevision")
            or projection.get("mode") != mode
            or projection.get("workflowPatternId") != pattern
            or projection.get("agentArchitectureRef") != architecture_ref
            or projection.get("agentArchitectureDigest") != architecture_digest
            or projection.get("agentSwarmRef") != swarm_ref
            or projection.get("agentSwarmDigest") != swarm_digest
            or projection.get("coordinationPolicyRef") != coordination_ref
            or projection.get("coordinationPolicyDigest") != coordination_digest
            or projection.get("authorityEffect") != "none"
        ):
            findings.append("role context projection does not bind the exact selected topology")
        for context in projection.get("roleContexts", []):
            if not isinstance(context, dict) or not isinstance(context.get("roleId"), str):
                findings.append("role context projection contains an invalid role context")
                continue
            role_id = context["roleId"]
            if role_id in projected_contexts:
                findings.append("role context projection contains duplicate roles")
                continue
            expected_context_digest = context.get("contextDigest")
            candidate = dict(context)
            candidate.pop("contextDigest", None)
            if expected_context_digest != f"sha256:{_canonical_digest(candidate)}":
                findings.append("role context projection digest does not match content")
            projected_contexts[role_id] = context
        operation_plan = projection.get("operationPlan", {})
        operation_turns = operation_plan.get("turns", [])
        execution_waves = operation_plan.get("executionWaves", [])
        if (
            operation_plan.get("scheduling") != "dependency_waves"
            or not isinstance(execution_waves, list)
            or not execution_waves
            or not isinstance(operation_turns, list)
            or not operation_turns
            or [turn.get("turnOrdinal") for turn in operation_turns]
            != list(range(len(operation_turns)))
            or any(
                turn.get("turnKind") not in {"operate", "aggregate"}
                or not isinstance(turn.get("roleId"), str)
                or not isinstance(turn.get("waveOrdinal"), int)
                or not isinstance(turn.get("requiredActorEmissions"), list)
                or not isinstance(turn.get("runtimeObservationFamilies"), list)
                for turn in operation_turns
            )
        ):
            findings.append("role context operation plan is invalid or non-contiguous")
        else:
            operation_turn_keys = {
                (turn["roleId"], turn["turnOrdinal"], turn["turnKind"])
                for turn in operation_turns
            }
            if len(operation_turn_keys) != len(operation_turns):
                findings.append("role context operation plan contains duplicate turns")
            projected_operate = [turn.get("roleId") for turn in operation_turns if turn.get("turnKind") == "operate"]
            if projected_operate != [role for wave in execution_waves for role in wave]:
                findings.append("role context operation turns do not match dependency waves")
        aggregate_replay = operation_plan.get("aggregateReplayRoleId")
        aggregate_turns = [
            turn for turn in operation_turns if turn.get("turnKind") == "aggregate"
        ]
        if aggregate_replay is None and aggregate_turns:
            findings.append("role context operation plan has an undeclared aggregate replay")
        if aggregate_replay is not None and (
            len(aggregate_turns) != 1
            or aggregate_turns[0].get("roleId") != aggregate_replay
            or aggregate_turns[0] != operation_turns[-1]
        ):
            findings.append("role context aggregate replay is not one bounded terminal turn")

    slots = request.get("responsibilitySlots", [])
    slot_map = {}
    profile_records = {}
    for slot in slots:
        if not isinstance(slot, dict) or not isinstance(slot.get("roleId"), str) or slot.get("roleId") in slot_map:
            findings.append("responsibility slots are invalid or duplicated")
            continue
        slot_map[slot["roleId"]] = slot
        profile = _check_ref_digest_pair(root, slot.get("profileRef"), slot.get("profileDigest"), f"Agent profile {slot['roleId']}", findings)
        if isinstance(profile, dict):
            profile_records[slot["roleId"]] = profile

    activation = receipt.get("activation", {})
    role_map = {}
    actor_refs = set()
    for binding in activation.get("roleBindings", []):
        if not isinstance(binding, dict):
            findings.append("activation role binding is invalid")
            continue
        role_id = binding.get("roleId")
        actor_ref = binding.get("actorRef")
        slot = slot_map.get(role_id)
        if slot is None or binding.get("profileRef") != slot.get("profileRef"):
            findings.append("activation role is not selected by the operation request")
            continue
        if not isinstance(actor_ref, str) or not actor_ref.startswith("subject-agent:") or actor_ref == controller_actor or actor_ref in actor_refs:
            findings.append("activation actor is invalid duplicated or collapsed with Controller")
            continue
        actor_refs.add(actor_ref)
        role_map[role_id] = binding
        evidence = _load_bound(root, binding.get("profileApplicationEvidenceRef"), binding.get("profileApplicationEvidenceDigest"), f"profile application {role_id}", findings)
        if not isinstance(evidence, dict):
            continue
        expected = {
            "kind": "subject-agent-profile-application-evidence/v2",
            "schemaVersion": 2,
            "operationRequestRef": receipt.get("requestRef"),
            "operationRequestDigest": receipt.get("requestDigest"),
            "actorRef": actor_ref,
            "roleId": role_id,
            "profileRef": slot.get("profileRef"),
            "profileDigest": slot.get("profileDigest"),
            "responsibilityClass": slot.get("responsibilityClass"),
            "agentArchitectureRef": architecture_ref,
            "agentArchitectureDigest": architecture_digest,
            "agentSwarmRef": swarm_ref,
            "agentSwarmDigest": swarm_digest,
            "actorClass": "subject_agent",
            "profileApplied": True,
            "benchmarkVerifier": False,
            "controllerActor": False,
            "authorityEffect": "none",
        }
        if any(evidence.get(key) != value for key, value in expected.items()):
            findings.append("profile application does not match the selected Subject role")
        application_turn = (
            role_id,
            evidence.get("turnOrdinal"),
            evidence.get("turnKind"),
        )
        if application_turn not in operation_turn_keys:
            findings.append("profile application does not bind an exact operation-plan turn")
        attestation = _check_ref_digest_pair(root, evidence.get("runtimeAttestationRef"), evidence.get("runtimeAttestationDigest"), f"profile runtime attestation {role_id}", findings)
        if isinstance(attestation, dict) and isinstance(runtime_capability, dict):
            declared_model = runtime_capability.get("model")
            declared_effort = runtime_capability.get("reasoningEffort")
            if (
                attestation.get("actorRef") != actor_ref
                or attestation.get("roleId") != role_id
                or attestation.get("providerRef") != runtime.get("providerRef")
                or attestation.get("subjectRuntimeRef") != runtime.get("subjectRuntimeRef")
                or attestation.get("turnOrdinal") != evidence.get("turnOrdinal")
                or attestation.get("turnKind") != evidence.get("turnKind")
            ):
                findings.append("profile runtime attestation identity does not match the activated Subject role")
            if declared_model is not None and attestation.get("model") != declared_model:
                findings.append("profile runtime attestation model does not match runtime capability")
            if declared_effort is not None and attestation.get("reasoningEffort") != declared_effort:
                findings.append("profile runtime attestation reasoning effort does not match runtime capability")
            if declared_model is not None and attestation.get("turnCompleted") is not True:
                findings.append("profile runtime attestation does not prove a completed model turn")
            profile = profile_records.get(role_id, {})
            allowed_efforts = (
                profile.get("role", {})
                .get("model_cost_bounds", {})
                .get("allowed_reasoning_efforts", [])
            )
            if allowed_efforts and attestation.get("reasoningEffort") not in allowed_efforts:
                findings.append("profile runtime attestation reasoning effort is outside the Agent Profile bounds")

    turn_binding_keys = set()
    for binding in activation.get("turnBindings", []):
        if not isinstance(binding, dict):
            findings.append("activation turn binding is invalid")
            continue
        key = (
            binding.get("roleId"), binding.get("turnOrdinal"), binding.get("turnKind")
        )
        if key in turn_binding_keys:
            findings.append("activation turn bindings must be unique")
        turn_binding_keys.add(key)
        if (
            key not in operation_turn_keys
            or role_map.get(binding.get("roleId"), {}).get("actorRef")
            != binding.get("actorRef")
        ):
            findings.append("activation turn binding does not match an exact activated operation turn")
        evidence = _load_bound(
            root,
            binding.get("profileApplicationEvidenceRef"),
            binding.get("profileApplicationEvidenceDigest"),
            "turn profile application",
            findings,
        )
        if isinstance(evidence, dict) and (
            evidence.get("roleId"), evidence.get("turnOrdinal"), evidence.get("turnKind")
        ) != key:
            findings.append("turn profile application identity does not match its activation binding")
    if mode in TOPOLOGY_MODES and operation_status in {"partially_operated", "operated"} and turn_binding_keys != operation_turn_keys:
        findings.append("activation turn bindings do not cover the exact operation plan")

    required_roles = {role_id for role_id, slot in slot_map.items() if slot.get("required") is True}
    if mode in TOPOLOGY_MODES and set(projected_contexts) != set(slot_map):
        findings.append("role context projection does not cover every selected role")
    activation_status = activation.get("status")
    if activation_status == "activated" and not required_roles.issubset(role_map):
        findings.append("activated claim does not bind every required role")
    if activation_status == "not_required" and (slot_map or role_map):
        findings.append("not-required activation cannot carry roles")

    packets = []
    packet_digests = []
    sequences = []
    role_results = {}
    declared_result_turns = set()
    for binding in receipt.get("operation", {}).get("roleResults", []):
        if not isinstance(binding, dict):
            findings.append("operation role-result binding is invalid")
            continue
        result = _load_bound(
            root,
            binding.get("roleResultRef"),
            binding.get("roleResultDigest"),
            "Subject role result",
            findings,
        )
        if not isinstance(result, dict):
            continue
        _validate_role_result(result, request, operation_turn_keys, findings)
        key = (
            binding.get("roleId"), binding.get("turnOrdinal"), binding.get("turnKind")
        )
        if key != (
            result.get("roleId"), result.get("turnOrdinal"), result.get("turnKind")
        ):
            findings.append("operation role-result binding identity is invalid")
        if key in declared_result_turns:
            findings.append("operation role-result bindings must be unique per turn")
        declared_result_turns.add(key)
        role_results[binding.get("roleResultRef")] = result
    if mode in TOPOLOGY_MODES and operation_status == "operated" and declared_result_turns != operation_turn_keys:
        findings.append("operation role results do not cover the exact operation plan")
    if operation_status == "not_operated" and declared_result_turns:
        findings.append("not-operated claim cannot carry Subject role results")
    for packet_binding in receipt.get("packets", []):
        if not isinstance(packet_binding, dict):
            findings.append("packet binding is invalid")
            continue
        packet = _load_bound(root, packet_binding.get("packetRef"), packet_binding.get("packetDigest"), "Subject packet", findings)
        if not isinstance(packet, dict):
            continue
        packets.append(packet)
        packet_digests.append(packet_binding.get("packetDigest"))
        sequences.append(packet.get("sequence"))
        if packet.get("kind") != "subject-operation-packet/v1" or packet.get("requestId") != request.get("requestId") or packet.get("requestRevision") != request.get("requestRevision"):
            findings.append("Subject packet does not bind the exact operation request")
        if packet.get("producedBySubject") is not True or packet.get("controllerAuthored") is not False or packet.get("authorityEffect") != "none":
            findings.append("Subject packet provenance or authority boundary is invalid")
        role_binding = role_map.get(packet.get("fromRoleId"))
        if role_binding is None or role_binding.get("actorRef") != packet.get("fromActorRef"):
            findings.append("Subject packet producer is not an activated role actor")
        if packet.get("fromActorRef") == controller_actor:
            findings.append("Controller cannot produce a Subject packet")
        if packet.get("toRoleId") is not None:
            target = role_map.get(packet.get("toRoleId"))
            if target is None or target.get("actorRef") != packet.get("toActorRef"):
                findings.append("Subject packet target is not an activated role actor")
        payload = _check_ref_digest_pair(
            root,
            packet.get("payloadRef"),
            packet.get("payloadDigest"),
            "Subject packet payload",
            findings,
        )
        source = packet.get("source", {})
        family = packet.get("eventFamily")
        source_class = source.get("sourceClass")
        if family in RUNTIME_OBSERVATION_FAMILIES:
            if (
                source_class != "subject_runtime_observation"
                or source.get("roleResultRef") is not None
                or source.get("roleResultDigest") is not None
                or source.get("emissionIndex") is not None
            ):
                findings.append("runtime lifecycle packet must be a runtime observation")
        else:
            if source_class != "actor_declaration":
                findings.append("Subject communication packet lacks actor declaration")
            role_result = _load_bound(
                root,
                source.get("roleResultRef"),
                source.get("roleResultDigest"),
                "Subject role result",
                findings,
            )
            if not isinstance(role_result, dict):
                role_result = {}
            if (
                role_result.get("kind") != "subject-role-operation-result/v1"
                or role_result.get("schemaVersion") != 1
                or role_result.get("requestId") != request.get("requestId")
                or role_result.get("requestRevision") != request.get("requestRevision")
                or role_result.get("roleId") != packet.get("fromRoleId")
                or role_result.get("privateReasoningIncluded") is not False
                or role_result.get("authorityEffect") != "none"
            ):
                findings.append("Subject role result identity or privacy boundary is invalid")
            _validate_role_result(role_result, request, operation_turn_keys, findings)
            result_turn_key = (
                role_result.get("roleId"),
                role_result.get("turnOrdinal"),
                role_result.get("turnKind"),
            )
            if result_turn_key not in operation_turn_keys:
                findings.append("Subject role result does not bind an exact operation-plan turn")
            result_ref = source.get("roleResultRef")
            existing = role_results.get(result_ref)
            if existing is not None and existing != role_result:
                findings.append("Subject role result ref resolves inconsistently")
            elif isinstance(result_ref, str):
                role_results[result_ref] = role_result
            emission_index = source.get("emissionIndex")
            emissions = role_result.get("emissions", [])
            emission = (
                emissions[emission_index]
                if isinstance(emission_index, int)
                and not isinstance(emission_index, bool)
                and 0 <= emission_index < len(emissions)
                else None
            )
            if not isinstance(emission, dict) or any(
                [
                    emission.get("eventFamily") != family,
                    emission.get("toRoleId") != packet.get("toRoleId"),
                    emission.get("state") != packet.get("state"),
                    packet.get("payloadRef") != source.get("roleResultRef"),
                    packet.get("payloadDigest") != source.get("roleResultDigest"),
                ]
            ):
                findings.append("Subject packet does not match its actor-declared emission")
            received = role_result.get("receivedPacketDigests", [])
            if not isinstance(received, list) or len(received) != len(set(received)):
                findings.append("Subject role result received-packet projection is invalid")

        attestation = packet.get("attestation", {})
        if attestation.get("providerRef") != runtime.get("providerRef") or attestation.get("subjectRuntimeRef") != runtime.get("subjectRuntimeRef") or attestation.get("issuerClass") != "subject_runtime":
            findings.append("Subject packet runtime attestation identity is invalid")
        if attestation.get("issuerRef") in {controller_actor, receipt.get("validation", {}).get("validatorRef")}:
            findings.append("Controller or evaluator cannot issue Subject runtime packet evidence")
        packet_attestation = _check_ref_digest_pair(root, attestation.get("evidenceRef"), attestation.get("evidenceDigest"), "packet runtime attestation", findings)
        if isinstance(packet_attestation, dict):
            expected_context = projected_contexts.get(packet.get("fromRoleId"), {})
            attested_turn = (
                packet.get("fromRoleId"),
                packet_attestation.get("turnOrdinal"),
                packet_attestation.get("turnKind"),
            )
            if (
                packet_attestation.get("actorRef") != packet.get("fromActorRef")
                or packet_attestation.get("roleId") != packet.get("fromRoleId")
                or packet_attestation.get("providerRef") != runtime.get("providerRef")
                or packet_attestation.get("subjectRuntimeRef") != runtime.get("subjectRuntimeRef")
                or packet_attestation.get("turnCompleted") is not True
                or packet_attestation.get("topologyCapsuleDigest")
                != expected_context.get("contextDigest")
                or attested_turn not in operation_turn_keys
            ):
                findings.append("packet runtime attestation does not bind actor role turn and context")
            result_ref = packet.get("source", {}).get("roleResultRef")
            result = role_results.get(result_ref)
            if (
                isinstance(result, dict)
                and packet_attestation.get("inputPacketDigests")
                != result.get("receivedPacketDigests")
            ):
                findings.append("runtime attestation does not bind exact delivered input packet digests")

    if sequences and (any(not isinstance(item, int) or isinstance(item, bool) for item in sequences) or sorted(sequences) != list(range(len(sequences)))):
        findings.append("Subject packet sequence must be unique contiguous and zero based")
    packet_by_digest = {
        digest: packet for digest, packet in zip(packet_digests, packets)
    }
    sequence_by_digest = {
        digest: packet.get("sequence") for digest, packet in zip(packet_digests, packets)
    }
    for packet, packet_digest in zip(packets, packet_digests):
        source = packet.get("source", {})
        if source.get("sourceClass") != "actor_declaration":
            continue
        role_result = _load_bound(
            root,
            source.get("roleResultRef"),
            source.get("roleResultDigest"),
            "Subject role result",
            findings,
        )
        if not isinstance(role_result, dict):
            continue
        for received_digest in role_result.get("receivedPacketDigests", []):
            received_packet = packet_by_digest.get(received_digest)
            if (
                received_packet is None
                or received_packet.get("toRoleId") != packet.get("fromRoleId")
                or not isinstance(sequence_by_digest.get(received_digest), int)
                or sequence_by_digest[received_digest] >= packet.get("sequence")
            ):
                findings.append("Subject role result claims an unaddressed or non-predecessor packet")
    observed_turn_keys = {
        (result.get("roleId"), result.get("turnOrdinal"), result.get("turnKind"))
        for result in role_results.values()
    }
    if operation_status == "operated" and operation_turn_keys and not operation_turn_keys.issubset(observed_turn_keys):
        findings.append("Subject role results do not cover every operation-plan turn")
    received_by_role = {}
    for result in role_results.values():
        received_by_role.setdefault(result.get("roleId"), set()).update(
            result.get("receivedPacketDigests", [])
        )
    for packet, packet_digest in zip(packets, packet_digests):
        if (
            packet.get("eventFamily") in {"handoff_packet", "delegation_packet"}
            and packet.get("toRoleId") is not None
            and packet_digest not in received_by_role.get(packet.get("toRoleId"), set())
        ):
            findings.append("addressed Subject handoff lacks target-role consumption evidence")
    active_edge_pairs = {
        (edge.get("from"), edge.get("to"))
        for edge in projection.get("operationPlan", {}).get("deliveryEdges", [])
        if isinstance(edge, dict)
    }
    packet_emission_keys = set()
    for packet in packets:
        if packet.get("eventFamily") not in ACTOR_EVENT_FAMILIES:
            continue
        source = packet.get("source", {})
        packet_emission_keys.add(
            (source.get("roleResultRef"), source.get("emissionIndex"))
        )
        target = packet.get("toRoleId")
        if (
            target is not None
            and target != packet.get("fromRoleId")
            and (packet.get("fromRoleId"), target) not in active_edge_pairs
        ):
            findings.append("actor-declared Subject packet bypasses the active Architecture edge set")
    for ref, result in role_results.items():
        for index, _ in enumerate(result.get("emissions", [])):
            if (ref, index) not in packet_emission_keys:
                findings.append("actor-declared Subject emission lacks exactly one content-bound packet")
        turn_key = (
            result.get("roleId"), result.get("turnOrdinal"), result.get("turnKind")
        )
        turn = next(
            (
                item
                for item in operation_turns
                if (item.get("roleId"), item.get("turnOrdinal"), item.get("turnKind"))
                == turn_key
            ),
            {},
        )
        declared = {
            (item.get("eventFamily"), item.get("toRoleId"), item.get("state"))
            for item in result.get("emissions", [])
            if isinstance(item, dict)
        }
        required = {
            (item.get("eventFamily"), item.get("toRoleId"), item.get("state"))
            for item in turn.get("requiredActorEmissions", [])
            if isinstance(item, dict)
        }
        if not required.issubset(declared):
            findings.append("Subject role result misses a native operation-turn emission obligation")
    runtime_observed_by_turn = {}
    for packet in packets:
        if packet.get("eventFamily") not in RUNTIME_OBSERVATION_FAMILIES:
            continue
        evidence = _load_bound(
            root,
            packet.get("attestation", {}).get("evidenceRef"),
            packet.get("attestation", {}).get("evidenceDigest"),
            "runtime observation turn attestation",
            findings,
        )
        if isinstance(evidence, dict):
            key = (evidence.get("roleId"), evidence.get("turnOrdinal"), evidence.get("turnKind"))
            runtime_observed_by_turn.setdefault(key, set()).add(packet.get("eventFamily"))
    turns_requiring_complete_runtime_evidence = operation_turns if operation_status == "operated" else []
    for turn in turns_requiring_complete_runtime_evidence:
        key = (turn.get("roleId"), turn.get("turnOrdinal"), turn.get("turnKind"))
        if not set(turn.get("runtimeObservationFamilies", [])).issubset(
            runtime_observed_by_turn.get(key, set())
        ):
            findings.append("operation turn misses a native runtime-observation obligation")
    operation = receipt.get("operation", {})
    observed = {packet.get("eventFamily") for packet in packets}
    expected = PATTERN_MINIMUMS.get(pattern, set())
    if set(operation.get("requiredEventFamilies", [])) != expected:
        findings.append("required event families do not match the selected Workflow Pattern")
    if set(operation.get("observedEventFamilies", [])) != observed:
        findings.append("observed event families do not match content-bound packets")
    if operation.get("packetDigests") != sorted(packet_digests) or len(packet_digests) != len(set(packet_digests)):
        findings.append("operation packet digest projection is incomplete duplicated or unstable")

    status = operation.get("status")
    settlement = receipt.get("settlement", {})
    complete = bool(expected) and expected.issubset(observed) and activation_status == "activated" and settlement.get("state") == "settled" and not settlement.get("unsettledResourceRefs")
    if status == "not_required":
        if mode not in NO_TOPOLOGY_MODES or packets or activation_status != "not_required" or settlement.get("state") != "not_required":
            findings.append("not-required operation is inconsistent")
    elif status == "not_operated":
        if (
            packets
            or role_results
            or activation_status != "not_activated"
            or receipt.get("activation", {}).get("roleBindings")
            or receipt.get("activation", {}).get("turnBindings")
            or settlement.get("state") not in {"not_started", "held"}
            or receipt.get("workflowExecutionRecordRef") is not None
            or receipt.get("workflowExecutionRecordDigest") is not None
        ):
            findings.append("not-operated claim carries execution-only evidence")
    elif status == "partially_operated":
        if not packets or complete:
            findings.append("partial operation claim is inconsistent")
    elif status == "operated":
        if not complete:
            findings.append("operated claim lacks activation Pattern packet or settlement evidence")
        record = _load_bound(root, receipt.get("workflowExecutionRecordRef"), receipt.get("workflowExecutionRecordDigest"), "Workflow execution record", findings)
        if (
            not isinstance(record, dict)
            or record.get("kind") != "workflow-pattern-execution-record/v2"
            or record.get("status") != "report_only"
            or record.get("authorityEffect") != "none"
            or record.get("pattern", {}).get("kernelId") != pattern
            or record.get("objective", {}).get("objectiveRevision")
            != request.get("requestRevision")
            or record.get("lifecycle", {}).get("selected", {}).get("state")
            != "selected"
            or record.get("lifecycle", {}).get("activated", {}).get("state")
            != "activated"
            or record.get("lifecycle", {}).get("completed", {}).get("state")
            != "completed"
            or record.get("settlement", {}).get("overall") != "settled"
        ):
            findings.append("operated claim lacks a v2 Workflow execution record")
        settlement_evidence = _check_ref_digest_pair(
            root,
            settlement.get("evidenceRef"),
            settlement.get("evidenceDigest"),
            "settlement evidence",
            findings,
        )
        if isinstance(settlement_evidence, dict):
            resources = settlement_evidence.get("resources", [])
            resource_refs = [
                item.get("resourceRef") for item in resources if isinstance(item, dict)
            ]
            attestation_refs = [
                item.get("runtimeAttestationRef")
                for item in resources
                if isinstance(item, dict)
            ]
            if (
                len(resources) != len(operation_turns)
                or len(resource_refs) != len(set(resource_refs))
                or len(attestation_refs) != len(set(attestation_refs))
                or any(
                    not isinstance(item, dict)
                    or item.get("disposition") != "settled"
                    or not isinstance(item.get("ownerRef"), str)
                    for item in resources
                )
            ):
                findings.append("settlement resources must be unique and cover every operation turn")
        validation = receipt.get("validation", {})
        if any(validation.get(field) is not True for field in VALIDATION_FIELDS):
            findings.append("operated claim lacks complete independent content validation")
        independent = set(validation.get("independentFromActorRefs", []))
        if validation.get("validatorRef") in actor_refs or not actor_refs.issubset(independent):
            findings.append("operation validator is not independent from every Subject actor")
    else:
        findings.append("operation status is unsupported")
    return sorted(set(findings))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--receipt", required=True)
    parser.add_argument("--root", default=".")
    args = parser.parse_args()
    receipt = json.loads(Path(args.receipt).read_text(encoding="utf-8"))
    findings = check(receipt, args.root)
    if findings:
        print("\n".join(findings))
        return 1
    print("Subject topology operation v2 check passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
