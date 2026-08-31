"""Resolve a finite provider-neutral coordination plan for one selected pattern."""

import hashlib
import json

PATTERNS = {
    "pipeline": {
        "topology": "ordered_handoff",
        "agreement": "not_required",
        "signal": "ordered_dependency",
    },
    "fan_out_fan_in": {
        "topology": "coordinator_brokered_artifact_fan_in",
        "agreement": "evidence_adjudication",
        "signal": "independent_partitions",
    },
    "expert_pool": {
        "topology": "contract_net_then_request_reply",
        "agreement": "owner_decides_after_advice",
        "signal": "capability_candidates",
    },
    "generator_validator": {
        "topology": "ordered_handoff_bounded_feedback",
        "agreement": "negotiated_revision",
        "signal": "separate_generator_validator",
    },
    "supervisor": {
        "topology": "event_mailbox_and_artifact_blackboard",
        "agreement": "owner_decides_after_advice",
        "signal": "dynamic_bounded_tasks",
    },
    "hierarchical_delegation": {
        "topology": "bounded_hierarchical_up_down",
        "agreement": "all_required_for_declared_boundaries",
        "signal": "hierarchical_ownership",
    },
}


def _strings(value, name, non_empty=False):
    if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
        raise ValueError(f"{name} must be an array of non-empty strings")
    if non_empty and not value:
        raise ValueError(f"{name} must not be empty")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must not contain duplicates")
    return set(value)


def _sha256(value):
    canonical = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def _is_prefixed_digest(value):
    return (
        isinstance(value, str)
        and len(value) == 71
        and value.startswith("sha256:")
        and all(char in "0123456789abcdef" for char in value[7:])
    )


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    revision = payload.get("requestRevision")
    if not isinstance(revision, str) or not revision:
        raise ValueError("requestRevision must be a non-empty string")
    pattern = payload.get("workflowPatternId")
    if pattern not in PATTERNS:
        raise ValueError("workflowPatternId is unsupported")
    policy = payload.get("coordinationPolicy")
    topology = payload.get("topologyBinding")
    topology_selection = payload.get("topologySelectionDecision")
    shape = payload.get("workShape")
    limits = payload.get("limits")
    if not all(isinstance(value, dict) for value in [policy, topology, topology_selection, shape, limits]):
        raise ValueError(
            "coordinationPolicy, topologyBinding, topologySelectionDecision, workShape, and limits must be objects"
        )

    for name in ["artifactRef", "patternId"]:
        if not isinstance(policy.get(name), str) or not policy[name]:
            raise ValueError(f"coordinationPolicy.{name} must be a non-empty string")
    for name in ["agentArchitectureRef", "aggregationOwnerRoleId"]:
        if not isinstance(topology.get(name), str) or not topology[name]:
            raise ValueError(f"topologyBinding.{name} must be a non-empty string")
    swarm_ref = topology.get("agentSwarmRef")
    swarm_architecture_ref = topology.get("swarmAgentArchitectureRef")
    if (swarm_ref is None) != (swarm_architecture_ref is None):
        raise ValueError(
            "topologyBinding Agent Swarm and Swarm Architecture refs must both be null or non-empty strings"
        )
    if swarm_ref is not None:
        for name, value in [
            ("agentSwarmRef", swarm_ref),
            ("swarmAgentArchitectureRef", swarm_architecture_ref),
        ]:
            if not isinstance(value, str) or not value:
                raise ValueError(f"topologyBinding.{name} must be null or a non-empty string")
    for name in ["maxConcurrency", "maxRounds", "maxDepth"]:
        value = limits.get(name)
        if not isinstance(value, int) or isinstance(value, bool) or value < 1:
            raise ValueError(f"limits.{name} must be a positive integer")

    participants = payload.get("participants")
    if not isinstance(participants, list) or not participants:
        raise ValueError("participants must be a non-empty array")
    normalized = []
    role_ids = []
    for index, participant in enumerate(participants):
        if not isinstance(participant, dict):
            raise ValueError(f"participants[{index}] must be an object")
        role_id = participant.get("roleId")
        if not isinstance(role_id, str) or not role_id:
            raise ValueError(f"participants[{index}].roleId must be a non-empty string")
        role_ids.append(role_id)
        parent = participant.get("parentRoleId")
        if parent is not None and (not isinstance(parent, str) or not parent):
            raise ValueError(f"participants[{index}].parentRoleId must be null or non-empty")
        normalized.append(
            {
                "roleId": role_id,
                "selected": participant.get("selected") is True,
                "qualified": participant.get("qualified") is True,
                "available": participant.get("available") is True,
                "parentRoleId": parent,
                "responsibilityClasses": _strings(
                    participant.get("responsibilityClasses"),
                    f"participants[{index}].responsibilityClasses",
                    non_empty=True,
                ),
            }
        )
    if len(role_ids) != len(set(role_ids)):
        raise ValueError("participant role ids must be unique")

    signals = _strings(payload.get("signals"), "signals")
    selected = sorted(item["roleId"] for item in normalized if item["selected"])
    selected_set = set(selected)
    reasons = []
    workflow_qualification = payload.get("workflowQualificationDecision")
    qualified_candidate_basis = False
    if workflow_qualification is not None:
        if not isinstance(workflow_qualification, dict):
            raise ValueError("workflowQualificationDecision must be an object")
        if workflow_qualification.get("kind") != "agentic-architecture-decision/v1":
            reasons.append("workflow_qualification_kind_invalid")
        if workflow_qualification.get("routeRevision") != revision:
            reasons.append("workflow_qualification_revision_mismatch")
        if workflow_qualification.get("status") != "selected":
            reasons.append("workflow_qualification_not_selected")
        if workflow_qualification.get("selectedPatternId") != pattern:
            reasons.append("workflow_qualification_pattern_mismatch")
        if workflow_qualification.get("selectedCoordinationPolicyRef") != policy.get("artifactRef"):
            reasons.append("workflow_qualification_policy_mismatch")
        if workflow_qualification.get("authorityEffect") != "none":
            reasons.append("workflow_qualification_authority_invalid")
        evidence_basis = workflow_qualification.get("selectedEvidenceBasis")
        binding_digest = workflow_qualification.get("selectedQualificationBindingDigest")
        if evidence_basis == "qualified_candidate_binding":
            if _is_prefixed_digest(binding_digest):
                qualified_candidate_basis = True
            else:
                reasons.append("workflow_qualification_binding_invalid")
        elif evidence_basis == "observed_signals":
            if binding_digest is not None:
                reasons.append("workflow_qualification_binding_unexpected")
        else:
            reasons.append("workflow_qualification_evidence_basis_invalid")
    if topology_selection.get("kind") != "agent-execution-topology-selection-decision/v1":
        reasons.append("topology_selection_kind_invalid")
    if topology_selection.get("status") != "selected":
        reasons.append("topology_not_selected")
    if topology_selection.get("authorityEffect") != "none":
        reasons.append("topology_selection_authority_invalid")
    if topology_selection.get("requestRevision") != revision:
        reasons.append("topology_selection_revision_mismatch")
    if topology_selection.get("workflowPatternId") != pattern:
        reasons.append("topology_selection_pattern_mismatch")
    if topology_selection.get("coordinationPolicyRef") != policy.get("artifactRef"):
        reasons.append("topology_selection_policy_mismatch")
    if topology_selection.get("selectedAgentArchitectureRef") != topology.get("agentArchitectureRef"):
        reasons.append("topology_selection_architecture_mismatch")
    if topology_selection.get("selectedAgentSwarmRef") != swarm_ref:
        reasons.append("topology_selection_swarm_mismatch")
    expected_requirement = "architecture_and_swarm" if swarm_ref is not None else "architecture_only"
    if topology_selection.get("topologyRequirement") != expected_requirement:
        reasons.append("topology_selection_requirement_mismatch")
    if policy["patternId"] != pattern:
        reasons.append("coordination_policy_pattern_mismatch")
    if swarm_ref is not None and topology["agentArchitectureRef"] != swarm_architecture_ref:
        reasons.append("architecture_swarm_mismatch")
    if PATTERNS[pattern]["signal"] not in signals and not qualified_candidate_basis:
        reasons.append("missing_pattern_signal")
    if topology["aggregationOwnerRoleId"] not in selected_set:
        reasons.append("aggregation_owner_not_selected")
    for item in normalized:
        if item["selected"] and not item["available"]:
            reasons.append(f"selected_role_unavailable:{item['roleId']}")
        if item["selected"] and not item["qualified"]:
            reasons.append(f"selected_role_unqualified:{item['roleId']}")

    if pattern == "pipeline" and shape.get("orderedStageCount", 0) < 2:
        reasons.append("pipeline_requires_ordered_stages")
    if pattern == "fan_out_fan_in":
        if shape.get("independentLaneCount", 0) < 2:
            reasons.append("fan_out_requires_independent_lanes")
        if shape.get("sharedMutableOutput") is True:
            reasons.append("fan_out_shared_mutable_output")
    if pattern == "expert_pool" and shape.get("specialistCandidateCount", 0) < 2:
        reasons.append("expert_pool_requires_distinct_candidates")
    if pattern == "generator_validator":
        generator = shape.get("generatorRoleId")
        validator = shape.get("validatorRoleId")
        if not generator or not validator or generator == validator:
            reasons.append("generator_validator_independence_missing")
        elif generator not in selected_set or validator not in selected_set:
            reasons.append("generator_validator_role_not_selected")
        if limits["maxRounds"] > 3:
            reasons.append("revision_limit_exceeded")
    if pattern == "supervisor":
        supervisor = shape.get("supervisorRoleId")
        if not supervisor or supervisor not in selected_set:
            reasons.append("supervisor_not_selected")
        if shape.get("dynamicTaskCount", 0) < 2:
            reasons.append("supervisor_requires_dynamic_tasks")
    if pattern == "hierarchical_delegation":
        depth = shape.get("hierarchyDepth", 0)
        if depth < 2 or depth > limits["maxDepth"]:
            reasons.append("hierarchy_depth_invalid")
        for item in normalized:
            if item["selected"] and item["roleId"] != topology["aggregationOwnerRoleId"]:
                if item["parentRoleId"] not in selected_set:
                    reasons.append(f"hierarchy_parent_missing:{item['roleId']}")

    unique_reasons = sorted(set(reasons))
    if unique_reasons:
        plan = None
        status = "hold"
    else:
        plan = {
            "selectedMode": topology_selection["selectedMode"],
            "workflowPatternId": pattern,
            "coordinationPolicyRef": policy["artifactRef"],
            "agentArchitectureRef": topology["agentArchitectureRef"],
            "agentSwarmRef": topology["agentSwarmRef"],
            "targetScope": topology_selection["targetScope"],
            "routeDecisionSha256": topology_selection["routeDecisionSha256"],
            "topologySelectionDecisionSha256": _sha256(topology_selection),
            "communicationTopology": PATTERNS[pattern]["topology"],
            "agreementMechanism": PATTERNS[pattern]["agreement"],
            "aggregationOwnerRoleId": topology["aggregationOwnerRoleId"],
            "selectedRoleIds": selected,
            "maxConcurrency": min(limits["maxConcurrency"], len(selected)),
            "maxRounds": limits["maxRounds"],
            "closureConditions": sorted(
                _strings(policy.get("closureConditions"), "coordinationPolicy.closureConditions", True)
            ),
            "settlementRequirements": sorted(
                _strings(
                    policy.get("settlementRequirements"),
                    "coordinationPolicy.settlementRequirements",
                    True,
                )
            ),
        }
        status = "ready"
    return {
        "kind": "agent-coordination-plan-decision/v1",
        "requestRevision": revision,
        "status": status,
        "targetScope": topology_selection["targetScope"],
        "routeDecisionSha256": topology_selection["routeDecisionSha256"],
        "topologySelectionDecisionSha256": _sha256(topology_selection),
        "coordinationPlan": plan,
        "reasonCodes": unique_reasons,
        "authorityEffect": "none",
    }
