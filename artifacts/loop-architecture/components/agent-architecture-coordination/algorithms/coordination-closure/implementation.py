"""Pure deterministic closure owned by agent-architecture-coordination."""

import hashlib
import json

AGREEMENT_MECHANISMS = {
    "not_required",
    "all_required",
    "quorum_with_veto",
    "consent_no_material_objection",
    "evidence_adjudication",
    "owner_decides_after_advice",
    "negotiated_revision",
    "human_mediation",
}


def _strings(value, name, non_empty=False):
    if not isinstance(value, list) or any(not isinstance(item, str) for item in value):
        raise ValueError(f"{name} must be an array of strings")
    if non_empty and not value:
        raise ValueError(f"{name} must be a non-empty array")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must not contain duplicates")
    return set(value)


def _sha256(value):
    canonical = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def _agreement_satisfied(policy, participants):
    agreement = policy["agreement"]
    mechanism = agreement["mechanism"]
    if mechanism not in AGREEMENT_MECHANISMS:
        raise ValueError(f"unsupported agreement mechanism: {mechanism}")
    decisions = [participant["agreementDecision"] for participant in participants]
    if mechanism == "not_required":
        return True
    if mechanism == "all_required":
        return all(decision == "approve" for decision in decisions)
    if mechanism == "quorum_with_veto":
        return "veto" not in decisions and decisions.count("approve") >= agreement["minimumApprovals"]
    if mechanism == "consent_no_material_objection":
        return not any(decision in {"object", "veto"} for decision in decisions)
    if mechanism in {"evidence_adjudication", "owner_decides_after_advice"}:
        return agreement["ownerDecisionRecorded"]
    if mechanism == "negotiated_revision":
        return agreement["revisionDisposition"] in {"accepted", "rejected", "held"}
    return agreement["mediationDecisionRecorded"]


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    revision = payload.get("coordinationRevision")
    if not isinstance(revision, str) or not revision:
        raise ValueError("coordinationRevision must be a non-empty string")
    binding = payload.get("topologyBinding")
    if not isinstance(binding, dict):
        raise ValueError("topologyBinding must be an object")
    binding_fields = (
        "workflowPatternId",
        "coordinationPolicyRef",
        "selectedAgentArchitectureRef",
        "selectedAgentSwarmRef",
        "swarmAgentArchitectureRef",
        "swarmWorkflowPatternBindings",
        "targetScope",
        "routeDecisionSha256",
        "topologySelectionDecisionSha256",
    )
    missing_binding = [field for field in binding_fields if field not in binding]
    if missing_binding:
        raise ValueError(f"topologyBinding missing required keys: {','.join(missing_binding)}")
    for field in binding_fields[:3]:
        if not isinstance(binding[field], str) or not binding[field]:
            raise ValueError(f"topologyBinding.{field} must be a non-empty string")
    selected_swarm_ref = binding["selectedAgentSwarmRef"]
    swarm_architecture_ref = binding["swarmAgentArchitectureRef"]
    if (selected_swarm_ref is None) != (swarm_architecture_ref is None):
        raise ValueError(
            "topologyBinding Agent Swarm and Swarm Architecture refs must both be null or non-empty strings"
        )
    if selected_swarm_ref is not None:
        for field, value in [
            ("selectedAgentSwarmRef", selected_swarm_ref),
            ("swarmAgentArchitectureRef", swarm_architecture_ref),
        ]:
            if not isinstance(value, str) or not value:
                raise ValueError(f"topologyBinding.{field} must be null or a non-empty string")
    has_swarm = selected_swarm_ref is not None
    target_scope = binding["targetScope"]
    if target_scope not in {"effective_primary", "segment"}:
        raise ValueError("topologyBinding.targetScope must be effective_primary or segment")
    route_decision_digest = binding["routeDecisionSha256"]
    if not isinstance(route_decision_digest, str) or len(route_decision_digest) != 64:
        raise ValueError("topologyBinding.routeDecisionSha256 must be a sha256 digest")
    topology_selection_digest = binding["topologySelectionDecisionSha256"]
    if not isinstance(topology_selection_digest, str) or len(topology_selection_digest) != 64:
        raise ValueError("topologyBinding.topologySelectionDecisionSha256 must be a sha256 digest")
    raw_workflow_bindings = binding["swarmWorkflowPatternBindings"]
    if not isinstance(raw_workflow_bindings, list) or (has_swarm and not raw_workflow_bindings):
        raise ValueError(
            "topologyBinding.swarmWorkflowPatternBindings must be a non-empty array when a Swarm is selected"
        )
    workflow_bindings = {}
    for index, item in enumerate(raw_workflow_bindings):
        if not isinstance(item, dict):
            raise ValueError(f"topologyBinding.swarmWorkflowPatternBindings[{index}] must be an object")
        pattern_id = item.get("patternId")
        policy_ref = item.get("coordinationPolicyRef")
        compatible_modes = _strings(
            item.get("compatibleModes"),
            f"topologyBinding.swarmWorkflowPatternBindings[{index}].compatibleModes",
            non_empty=True,
        )
        if not isinstance(pattern_id, str) or not pattern_id:
            raise ValueError("swarm Workflow binding requires patternId")
        if not isinstance(policy_ref, str) or not policy_ref:
            raise ValueError("swarm Workflow binding requires coordinationPolicyRef")
        pair = (pattern_id, policy_ref)
        if pair in workflow_bindings:
            raise ValueError("swarm Workflow bindings must not contain duplicate pairs")
        workflow_bindings[pair] = compatible_modes
    binding_reasons = []
    if has_swarm and binding["selectedAgentArchitectureRef"] != swarm_architecture_ref:
        binding_reasons.append("architecture_swarm_mismatch")
    selected_binding_modes = workflow_bindings.get(
        (binding["workflowPatternId"], binding["coordinationPolicyRef"])
    )
    if has_swarm and selected_binding_modes is None:
        binding_reasons.append("swarm_workflow_policy_binding_mismatch")
    coordination_plan_decision = payload.get("coordinationPlanDecision")
    if not isinstance(coordination_plan_decision, dict):
        raise ValueError("coordinationPlanDecision must be an object")
    plan_reasons = []
    if coordination_plan_decision.get("kind") != "agent-coordination-plan-decision/v1":
        plan_reasons.append("coordination_plan_kind_invalid")
    if coordination_plan_decision.get("status") != "ready":
        plan_reasons.append("coordination_plan_not_ready")
    if coordination_plan_decision.get("requestRevision") != revision:
        plan_reasons.append("coordination_plan_revision_mismatch")
    if coordination_plan_decision.get("authorityEffect") != "none":
        plan_reasons.append("coordination_plan_authority_invalid")
    if coordination_plan_decision.get("targetScope") != target_scope:
        plan_reasons.append("coordination_plan_target_scope_mismatch")
    if coordination_plan_decision.get("routeDecisionSha256") != route_decision_digest:
        plan_reasons.append("coordination_plan_route_digest_mismatch")
    plan = coordination_plan_decision.get("coordinationPlan")
    if not isinstance(plan, dict):
        plan_reasons.append("coordination_plan_missing")
    else:
        selected_mode = plan.get("selectedMode")
        if selected_mode not in {"single_task", "loop", "orchestration"}:
            plan_reasons.append("coordination_plan_selected_mode_invalid")
        elif has_swarm and selected_binding_modes is not None and selected_mode not in selected_binding_modes:
            binding_reasons.append("swarm_workflow_mode_binding_mismatch")
        expected_plan_values = {
            "workflowPatternId": binding["workflowPatternId"],
            "coordinationPolicyRef": binding["coordinationPolicyRef"],
            "agentArchitectureRef": binding["selectedAgentArchitectureRef"],
            "agentSwarmRef": binding["selectedAgentSwarmRef"],
            "targetScope": target_scope,
            "routeDecisionSha256": route_decision_digest,
            "topologySelectionDecisionSha256": topology_selection_digest,
        }
        for field, expected in expected_plan_values.items():
            if plan.get(field) != expected:
                plan_reasons.append(f"coordination_plan_{field}_mismatch")
    if coordination_plan_decision.get("topologySelectionDecisionSha256") != topology_selection_digest:
        plan_reasons.append("coordination_plan_topology_digest_mismatch")
    policy = payload.get("policy")
    if not isinstance(policy, dict):
        raise ValueError("policy must be an object")
    required_fields = ("requiredParticipantIds", "terminalPacketStates", "settledStates", "timeoutAction", "agreement")
    missing_policy = [field for field in required_fields if field not in policy]
    if missing_policy:
        raise ValueError(f"policy missing required keys: {','.join(missing_policy)}")
    required_ids = _strings(policy["requiredParticipantIds"], "policy.requiredParticipantIds", non_empty=True)
    terminal_states = _strings(policy["terminalPacketStates"], "policy.terminalPacketStates", non_empty=True)
    settled_states = _strings(policy["settledStates"], "policy.settledStates", non_empty=True)
    if policy["timeoutAction"] not in {"hold", "escalate"}:
        raise ValueError("policy.timeoutAction must be hold or escalate")
    agreement = policy["agreement"]
    if not isinstance(agreement, dict):
        raise ValueError("policy.agreement must be an object")
    agreement_defaults = {
        "minimumApprovals": 0,
        "ownerDecisionRecorded": False,
        "mediationDecisionRecorded": False,
        "revisionDisposition": "none",
    }
    for field, default in agreement_defaults.items():
        if field not in agreement:
            raise ValueError(f"policy.agreement missing required key: {field}")
        if isinstance(default, bool) and not isinstance(agreement[field], bool):
            raise ValueError(f"policy.agreement.{field} must be a boolean")
    if not isinstance(agreement.get("minimumApprovals"), int) or agreement["minimumApprovals"] < 0:
        raise ValueError("policy.agreement.minimumApprovals must be a non-negative integer")

    raw_participants = payload.get("participants")
    if not isinstance(raw_participants, list):
        raise ValueError("participants must be an array")
    participant_map = {}
    for index, participant in enumerate(raw_participants):
        if not isinstance(participant, dict):
            raise ValueError(f"participants[{index}] must be an object")
        participant_id = participant.get("participantId")
        if not isinstance(participant_id, str) or not participant_id:
            raise ValueError(f"participants[{index}].participantId must be a non-empty string")
        if participant_id in participant_map:
            raise ValueError("participantId values must be unique")
        for field in ("deliveryAcknowledged", "packetState", "settlementState", "agreementDecision", "timedOut", "dissent"):
            if field not in participant:
                raise ValueError(f"participants[{index}] missing required key: {field}")
        participant_map[participant_id] = participant

    present_ids = set(participant_map)
    missing_ids = sorted(required_ids - present_ids)
    unexpected_ids = sorted(present_ids - required_ids)
    selected = [participant_map[participant_id] for participant_id in sorted(required_ids & present_ids)]
    unacknowledged = sorted(participant["participantId"] for participant in selected if not participant["deliveryAcknowledged"])
    nonterminal = sorted(participant["participantId"] for participant in selected if participant["packetState"] not in terminal_states)
    unsettled = sorted(participant["participantId"] for participant in selected if participant["settlementState"] not in settled_states)
    timed_out = sorted(participant["participantId"] for participant in selected if participant["timedOut"])
    dissents = [
        {"participantId": participant["participantId"], "statement": participant["dissent"]}
        for participant in selected
        if isinstance(participant["dissent"], str) and participant["dissent"]
    ]
    agreement_ok = _agreement_satisfied(policy, selected) if not missing_ids and not unexpected_ids else False

    reasons = []
    if binding_reasons:
        reasons.append("topology_binding_invalid")
    if plan_reasons:
        reasons.append("coordination_plan_binding_invalid")
    if missing_ids:
        reasons.append("missing_participants")
    if unexpected_ids:
        reasons.append("unexpected_participants")
    if unacknowledged:
        reasons.append("delivery_not_acknowledged")
    if nonterminal:
        reasons.append("packet_not_terminal")
    if unsettled:
        reasons.append("settlement_incomplete")
    if timed_out:
        reasons.append("participant_timed_out")
    if not agreement_ok:
        reasons.append("agreement_incomplete")
    status = "closed" if not reasons else "hold"
    if reasons and timed_out and policy["timeoutAction"] == "escalate":
        status = "escalate"

    return {
        "kind": "coordination-closure-decision/v1",
        "coordinationRevision": revision,
        "workflowPatternId": binding["workflowPatternId"],
        "coordinationPolicyRef": binding["coordinationPolicyRef"],
        "targetScope": target_scope,
        "routeDecisionSha256": route_decision_digest,
        "agentArchitectureRef": binding["selectedAgentArchitectureRef"],
        "agentSwarmRef": binding["selectedAgentSwarmRef"],
        "topologyBindingValidated": not binding_reasons,
        "topologyBindingReasonCodes": sorted(binding_reasons),
        "coordinationPlanDecisionSha256": _sha256(coordination_plan_decision),
        "coordinationPlanValidated": not plan_reasons,
        "coordinationPlanReasonCodes": sorted(plan_reasons),
        "status": status,
        "reasonCodes": reasons,
        "missingParticipantIds": missing_ids,
        "unexpectedParticipantIds": unexpected_ids,
        "unacknowledgedParticipantIds": unacknowledged,
        "nonterminalParticipantIds": nonterminal,
        "unsettledParticipantIds": unsettled,
        "timedOutParticipantIds": timed_out,
        "agreementSatisfied": agreement_ok,
        "dissent": dissents,
        "authorityEffect": "none",
    }
