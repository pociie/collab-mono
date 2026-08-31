"""Project one exact Architecture/Swarm binding into bounded per-role context."""

from __future__ import annotations

import hashlib
import json
import re


MODES = {"single_task", "loop", "orchestration"}
PATTERNS = {
    "pipeline", "generator_validator", "fan_out_fan_in", "expert_pool",
    "supervisor", "hierarchical_delegation",
}
AGGREGATING_PATTERNS = {
    "fan_out_fan_in", "expert_pool", "supervisor", "hierarchical_delegation",
}
MEMBERSHIP_PATTERNS = {
    "fan_out_fan_in", "expert_pool", "supervisor", "hierarchical_delegation",
}
SHA256 = re.compile(r"^sha256:[0-9a-f]{64}$")


def _digest(value):
    raw = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return f"sha256:{hashlib.sha256(raw).hexdigest()}"


def _non_empty_string(value, name):
    if not isinstance(value, str) or not value:
        raise ValueError(f"{name} must be a non-empty string")
    return value


def _digest_string(value, name):
    if not isinstance(value, str) or SHA256.fullmatch(value) is None:
        raise ValueError(f"{name} must be a sha256 content digest")
    return value


def _descriptor(value, expected_kind, name):
    if not isinstance(value, dict):
        raise ValueError(f"{name} must be an object")
    if value.get("kind") != expected_kind:
        raise ValueError(f"{name}.kind is unsupported")
    if value.get("status") != "report_only" or value.get("authorityEffect") != "none":
        raise ValueError(f"{name} must be report-only and authority-neutral")
    return value


def _dependency_waves(role_ids, edges, aggregation_owner):
    """Return stable dependency waves and finite return edges to the aggregator."""
    order = {role_id: index for index, role_id in enumerate(role_ids)}
    feedback = [edge for edge in edges if edge["to"] == aggregation_owner and edge["from"] != aggregation_owner]
    feedback_ids = {id(edge) for edge in feedback}
    forward = [edge for edge in edges if id(edge) not in feedback_ids]
    remaining = set(role_ids)
    waves = []
    while remaining:
        ready = [
            role_id for role_id in role_ids
            if role_id in remaining
            and not any(edge["to"] == role_id and edge["from"] in remaining for edge in forward)
        ]
        if not ready:
            raise ValueError("active Architecture delivery edges contain a dependency cycle")
        ready.sort(key=order.get)
        waves.append(ready)
        remaining.difference_update(ready)
    return waves, feedback


def _role_ids(value, name, known_roles, *, non_empty=False):
    if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
        raise ValueError(f"{name} must be an array of non-empty role ids")
    if non_empty and not value:
        raise ValueError(f"{name} must not be empty")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must not contain duplicates")
    unknown = sorted(set(value) - set(known_roles))
    if unknown:
        raise ValueError(f"{name} contains unknown roles: {unknown}")
    return value


def _actor_obligations(pattern, role_id, is_validator, outbound, aggregation_owner, replay):
    outbound_roles = [edge["to"] for edge in outbound]
    if aggregation_owner != role_id and aggregation_owner in outbound_roles:
        contribution_target = aggregation_owner
    elif len(outbound_roles) == 1:
        contribution_target = outbound_roles[0]
    else:
        contribution_target = None
    obligations = [{"eventFamily": "contribution_packet", "toRoleId": contribution_target, "state": "completed"}]
    obligations.extend(
        {"eventFamily": "handoff_packet", "toRoleId": target, "state": "proposed"}
        for target in outbound_roles
    )
    if is_validator:
        target = aggregation_owner if aggregation_owner in outbound_roles else contribution_target
        obligations.append({"eventFamily": "validation_packet", "toRoleId": target, "state": "completed"})
    if role_id == aggregation_owner and pattern in AGGREGATING_PATTERNS and not replay:
        obligations.append({"eventFamily": "aggregation", "toRoleId": None, "state": "completed"})
    if role_id == aggregation_owner and pattern in {"supervisor", "hierarchical_delegation"}:
        obligations.extend(
            {"eventFamily": "delegation_packet", "toRoleId": target, "state": "acknowledged"}
            for target in outbound_roles
        )
    return obligations


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    revision = _non_empty_string(payload.get("requestRevision"), "requestRevision")
    mode = payload.get("mode")
    pattern = payload.get("workflowPatternId")
    if mode not in MODES:
        raise ValueError("mode is unsupported for Subject topology operation")
    if pattern not in PATTERNS:
        raise ValueError("workflowPatternId is unsupported")

    architecture_ref = _non_empty_string(payload.get("agentArchitectureRef"), "agentArchitectureRef")
    architecture_digest = _digest_string(payload.get("agentArchitectureDigest"), "agentArchitectureDigest")
    coordination_ref = _non_empty_string(payload.get("coordinationPolicyRef"), "coordinationPolicyRef")
    coordination_digest = _digest_string(payload.get("coordinationPolicyDigest"), "coordinationPolicyDigest")
    architecture = _descriptor(payload.get("agentArchitecture"), "agent-architecture-profile/v1", "agentArchitecture")
    coordination = _descriptor(payload.get("coordinationPolicy"), "architecture-pattern/v1", "coordinationPolicy")
    if architecture.get("primaryPattern") != pattern and pattern not in architecture.get("nestedPatterns", []):
        raise ValueError("Workflow Pattern is not supported by the Agent Architecture")
    coordination_body = coordination.get("coordination", {})
    if coordination_body.get("patternId") != pattern:
        raise ValueError("coordination policy does not match Workflow Pattern")

    swarm_ref = payload.get("agentSwarmRef")
    swarm_digest = payload.get("agentSwarmDigest")
    swarm = payload.get("agentSwarm")
    if any(value is not None for value in (swarm_ref, swarm_digest, swarm)):
        _non_empty_string(swarm_ref, "agentSwarmRef")
        _digest_string(swarm_digest, "agentSwarmDigest")
        swarm = _descriptor(swarm, "agent-swarm/v1", "agentSwarm")
        if swarm.get("agentArchitectureRef") != architecture_ref:
            raise ValueError("Agent Swarm does not bind the selected Agent Architecture")
        compatibility = swarm.get("topologyCompatibility", {})
        if mode not in compatibility.get("compatibleModes", []):
            raise ValueError("Agent Swarm is incompatible with selected mode")
        pattern_bindings = [
            item for item in compatibility.get("workflowPatternBindings", [])
            if item.get("patternId") == pattern
            and mode in item.get("compatibleModes", [])
            and item.get("coordinationPolicyRef") == coordination_ref
        ]
        if not pattern_bindings:
            raise ValueError("Agent Swarm lacks exact Pattern and coordination binding")
    else:
        swarm_ref = swarm_digest = swarm = None
        pattern_bindings = []

    slots = payload.get("responsibilitySlots")
    if not isinstance(slots, list) or not slots:
        raise ValueError("responsibilitySlots must be a non-empty array")
    slot_map = {}
    for index, slot in enumerate(slots):
        if not isinstance(slot, dict):
            raise ValueError(f"responsibilitySlots[{index}] must be an object")
        role_id = _non_empty_string(slot.get("roleId"), f"responsibilitySlots[{index}].roleId")
        if role_id in slot_map:
            raise ValueError("responsibilitySlots role ids must be unique")
        _digest_string(slot.get("profileDigest"), f"responsibilitySlots[{index}].profileDigest")
        slot_map[role_id] = slot

    architecture_bindings = architecture.get("roleBindings", [])
    if not isinstance(architecture_bindings, list) or not architecture_bindings:
        raise ValueError("agentArchitecture.roleBindings must be a non-empty array")
    binding_map = {}
    for index, item in enumerate(architecture_bindings):
        if not isinstance(item, dict):
            raise ValueError(f"agentArchitecture.roleBindings[{index}] must be an object")
        role_id = _non_empty_string(item.get("id"), f"agentArchitecture.roleBindings[{index}].id")
        if role_id in binding_map:
            raise ValueError("agentArchitecture role ids must be unique")
        if "validatorRoleId" not in item:
            raise ValueError(
                f"agentArchitecture.roleBindings[{index}].validatorRoleId is required"
            )
        binding_map[role_id] = item
    active_role_ids = [item["id"] for item in architecture_bindings if item["id"] in slot_map]
    if set(active_role_ids) != set(slot_map):
        missing = sorted(set(slot_map) - set(active_role_ids))
        raise ValueError(f"responsibilitySlots contain roles outside Architecture: {missing}")
    for role_id, slot in slot_map.items():
        binding = binding_map[role_id]
        if slot.get("profileRef") != binding.get("profileRef"):
            raise ValueError("responsibility slot profile does not match Architecture binding")
        if slot.get("responsibilityClass") != binding.get("responsibilityClass"):
            raise ValueError("responsibility slot class does not match Architecture binding")

    independence = architecture.get("independence")
    if not isinstance(independence, dict):
        raise ValueError("agentArchitecture.independence must be an object")
    author_role_ids = _role_ids(
        independence.get("authorRoleIds"),
        "agentArchitecture.independence.authorRoleIds",
        binding_map,
        non_empty=True,
    )
    validator_role_ids = _role_ids(
        independence.get("validatorRoleIds"),
        "agentArchitecture.independence.validatorRoleIds",
        binding_map,
        non_empty=True,
    )
    if set(author_role_ids) & set(validator_role_ids):
        raise ValueError("Architecture author and validator roles must be independent")
    inactive_semantic_roles = sorted(
        (set(author_role_ids) | set(validator_role_ids)) - set(active_role_ids)
    )
    if inactive_semantic_roles:
        raise ValueError(
            "Architecture author and validator roles must be active: "
            f"{inactive_semantic_roles}"
        )
    validator_roles = set(validator_role_ids)
    author_roles = set(author_role_ids)
    for role_id, binding in binding_map.items():
        validator_role = binding.get("validatorRoleId")
        if validator_role is not None and validator_role not in validator_roles:
            raise ValueError(
                f"Architecture role {role_id} validatorRoleId must reference a declared validator"
            )

    if swarm is not None:
        coordinator_role = swarm.get("coordinator", {}).get("roleId")
        if coordinator_role not in active_role_ids:
            raise ValueError("Agent Swarm coordinator must be an active Architecture role")
        member_roles = [role for role in active_role_ids if role != coordinator_role]
        policy = swarm.get("memberPolicy", {})
        eligible = set(policy.get("eligibleRoleIds", []))
        if any(role not in eligible for role in member_roles):
            raise ValueError("active Swarm member is not eligible")
        minimum = policy.get("minimumActiveMembers")
        maximum = policy.get("maximumActiveMembers")
        if not isinstance(minimum, int) or not isinstance(maximum, int):
            raise ValueError("Agent Swarm member bounds are invalid")
        if not minimum <= len(member_roles) <= maximum:
            raise ValueError("active Swarm member count is outside descriptor bounds")

    all_edges = architecture.get("edges", [])
    if not isinstance(all_edges, list):
        raise ValueError("agentArchitecture.edges must be an array")
    edge_keys = set()
    normalized_edges = []
    for index, edge in enumerate(all_edges):
        if not isinstance(edge, dict):
            raise ValueError(f"agentArchitecture.edges[{index}] must be an object")
        source = _non_empty_string(edge.get("from"), f"agentArchitecture.edges[{index}].from")
        target = _non_empty_string(edge.get("to"), f"agentArchitecture.edges[{index}].to")
        if source not in binding_map or target not in binding_map:
            raise ValueError("Architecture edge references an unknown role")
        key = (source, target, edge.get("handoffContract"))
        if key in edge_keys:
            raise ValueError("Architecture delivery edges must be unique")
        edge_keys.add(key)
        normalized_edges.append(edge)
    active = set(active_role_ids)
    edges = [edge for edge in normalized_edges if edge["from"] in active and edge["to"] in active]
    omitted_edges = [edge for edge in normalized_edges if edge not in edges]
    omitted = sorted(set(binding_map) - active)
    aggregation_owner = architecture.get("aggregation", {}).get("ownerRoleId")
    if aggregation_owner not in active:
        raise ValueError("Architecture aggregation owner must be active")
    if aggregation_owner in validator_roles:
        raise ValueError("Architecture aggregation owner must be independent from validators")
    # Independent validators execute after author contributions and any
    # aggregating replay.  Their delivery edges remain active and visible, but
    # do not make validation concurrent with the candidate it is meant to
    # assess.
    operative_role_ids = [role_id for role_id in active_role_ids if role_id not in validator_roles]
    operative_edges = [
        edge for edge in edges
        if edge["from"] in operative_role_ids and edge["to"] in operative_role_ids
    ]
    waves, feedback_edges = _dependency_waves(
        operative_role_ids, operative_edges, aggregation_owner
    )

    contexts = []
    for role_id in active_role_ids:
        slot = slot_map[role_id]
        binding = binding_map[role_id]
        inbound = [edge for edge in edges if edge.get("to") == role_id]
        outbound = [edge for edge in edges if edge.get("from") == role_id]
        context = {
            "roleId": role_id,
            "responsibilityClass": slot.get("responsibilityClass"),
            "profileRef": slot.get("profileRef"),
            "profileDigest": slot.get("profileDigest"),
            "roleSemantics": {
                "author": role_id in author_roles,
                "validator": role_id in validator_roles,
                "aggregator": role_id == aggregation_owner,
                "coordinator": (
                    swarm is not None
                    and role_id == swarm.get("coordinator", {}).get("roleId")
                ),
            },
            "architecture": {
                "ref": architecture_ref, "digest": architecture_digest,
                "id": architecture.get("id"), "purpose": architecture.get("purpose"),
                "primaryPattern": architecture.get("primaryPattern"),
                "nestedPatterns": architecture.get("nestedPatterns", []),
                "selectedRoleBinding": binding, "inboundEdges": inbound,
                "outboundEdges": outbound, "aggregation": architecture.get("aggregation"),
                "independence": architecture.get("independence"),
                "settlement": architecture.get("settlement"),
                "selection": architecture.get("selection"),
                "nonAuthority": architecture.get("nonAuthority", []),
            },
            "swarm": ({
                "ref": swarm_ref, "digest": swarm_digest, "id": swarm.get("id"),
                "purpose": swarm.get("purpose"), "coordinator": swarm.get("coordinator"),
                "memberPolicy": swarm.get("memberPolicy"), "dispatchPolicy": swarm.get("dispatchPolicy"),
                "selectedPatternCompatibility": pattern_bindings,
                "aggregationPolicy": swarm.get("aggregationPolicy"),
                "stopConditions": swarm.get("stopConditions", []),
                "settlement": swarm.get("settlement"), "nonAuthority": swarm.get("nonAuthority", []),
            } if swarm is not None else None),
            "coordination": {
                "ref": coordination_ref, "digest": coordination_digest,
                "id": coordination.get("id"), "purpose": coordination.get("purpose"),
                "communicationTopology": coordination_body.get("communicationTopology"),
                "deliverySemantics": coordination_body.get("deliverySemantics"),
                "acknowledgement": coordination_body.get("acknowledgement"),
                "agreementMechanism": coordination_body.get("agreementMechanism"),
                "closureConditions": coordination_body.get("closureConditions", []),
                "dissentPolicy": coordination_body.get("dissentPolicy"),
                "settlementRequirements": coordination_body.get("settlementRequirements", []),
            },
            "communication": {
                "activeRoleIds": active_role_ids, "omittedRoleIds": omitted,
                "inboundRoleIds": [edge["from"] for edge in inbound],
                "outboundRoleIds": [edge["to"] for edge in outbound],
                "aggregationOwnerRoleId": aggregation_owner,
                "requiredInboundContracts": [edge.get("handoffContract") for edge in inbound],
                "allowedOutboundContracts": [edge.get("handoffContract") for edge in outbound],
            },
        }
        context["contextDigest"] = _digest(context)
        contexts.append(context)

    # Aggregating Patterns complete only after all material contributions are
    # available.  A coordinator's initial operate turn cannot truthfully claim
    # aggregation merely because no explicit feedback edge was declared.
    # Always schedule one bounded aggregate replay for these Patterns; the
    # replay consumes the runtime-delivered contribution packets.
    replay = bool(feedback_edges) or pattern in AGGREGATING_PATTERNS
    turns = []
    context_map = {item["roleId"]: item for item in contexts}
    for wave_ordinal, wave in enumerate(waves):
        for role_id in wave:
            ordinal = len(turns)
            context = context_map[role_id]
            turns.append({
                "turnOrdinal": ordinal, "turnId": f"turn:{ordinal}:{role_id}:operate",
                "waveOrdinal": wave_ordinal, "roleId": role_id, "turnKind": "operate",
                "requiredActorEmissions": _actor_obligations(
                    pattern, role_id, context["roleSemantics"]["validator"],
                    context["architecture"]["outboundEdges"], aggregation_owner, replay,
                ),
                "runtimeObservationFamilies": [
                    *(["member_qualification"] if pattern in MEMBERSHIP_PATTERNS else []),
                    "assignment_acknowledgement", "resource_settlement",
                ],
            })
    aggregate_replay_role_id = aggregation_owner if replay else None
    if replay:
        ordinal = len(turns)
        validator_handoffs = [
            {"eventFamily": "handoff_packet", "toRoleId": role_id, "state": "proposed"}
            for role_id in validator_role_ids
        ]
        turns.append({
            "turnOrdinal": ordinal,
            "turnId": f"turn:{ordinal}:{aggregation_owner}:aggregate",
            "waveOrdinal": len(waves), "roleId": aggregation_owner, "turnKind": "aggregate",
            "requiredActorEmissions": [
                {"eventFamily": "aggregation", "toRoleId": None, "state": "completed"},
                *validator_handoffs,
            ],
            "runtimeObservationFamilies": ["assignment_acknowledgement", "resource_settlement"],
        })

    validation_wave_ordinal = len(waves) + (1 if replay else 0)
    for role_id in validator_role_ids:
        ordinal = len(turns)
        context = context_map[role_id]
        turns.append({
            "turnOrdinal": ordinal,
            "turnId": f"turn:{ordinal}:{role_id}:operate",
            "waveOrdinal": validation_wave_ordinal,
            "roleId": role_id,
            "turnKind": "operate",
            "requiredActorEmissions": _actor_obligations(
                pattern, role_id, True,
                context["architecture"]["outboundEdges"], aggregation_owner, replay,
            ),
            "runtimeObservationFamilies": [
                *(["member_qualification"] if pattern in MEMBERSHIP_PATTERNS else []),
                "assignment_acknowledgement", "resource_settlement",
            ],
        })

    execution_waves = [*waves, [*validator_role_ids]]

    return {
        "kind": "role-context-projection-decision/v1", "requestRevision": revision,
        "status": "ready", "mode": mode, "workflowPatternId": pattern,
        "agentArchitectureRef": architecture_ref, "agentArchitectureDigest": architecture_digest,
        "agentSwarmRef": swarm_ref, "agentSwarmDigest": swarm_digest,
        "coordinationPolicyRef": coordination_ref, "coordinationPolicyDigest": coordination_digest,
        "operationPlan": {
            "scheduling": "dependency_waves", "executionWaves": execution_waves,
            "turns": turns, "deliveryEdges": edges, "omittedEdges": omitted_edges,
            "feedbackEdges": feedback_edges, "aggregateReplayRoleId": aggregate_replay_role_id,
        },
        "roleContexts": contexts, "reasonCodes": [], "authorityEffect": "none",
    }
