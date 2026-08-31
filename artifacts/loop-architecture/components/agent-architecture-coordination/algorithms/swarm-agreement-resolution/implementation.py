"""Resolve one provider-neutral Agent Swarm agreement round."""

from __future__ import annotations

import hashlib
import json


MECHANISMS = {
    "not_required",
    "all_required",
    "quorum_with_veto",
    "consent_no_material_objection",
    "evidence_adjudication",
    "owner_decides_after_advice",
    "negotiated_revision",
    "human_mediation",
}
OWNER_MECHANISMS = {
    "evidence_adjudication",
    "owner_decides_after_advice",
    "negotiated_revision",
}


def _strings(value, name, non_empty=False):
    if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
        raise ValueError(f"{name} must be an array of non-empty strings")
    if non_empty and not value:
        raise ValueError(f"{name} must not be empty")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must not contain duplicates")
    return set(value)


def _next_for_timeout(disposition):
    return {
        "hold": ("hold", "hold"),
        "replan": ("replan", "replan"),
        "route_to_hitl": ("escalate", "route_to_hitl"),
    }[disposition]


def _agreement_policy_sha256(policy):
    canonical_policy = dict(policy)
    for field in ("participantRoleIds", "requiredRoleIds", "vetoRoleIds"):
        if isinstance(canonical_policy.get(field), list):
            canonical_policy[field] = sorted(canonical_policy[field])
    canonical = json.dumps(
        canonical_policy, ensure_ascii=False, sort_keys=True, separators=(",", ":")
    )
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    revision = payload.get("requestRevision")
    if not isinstance(revision, str) or not revision:
        raise ValueError("requestRevision must be a non-empty string")
    binding = payload.get("binding")
    policy = payload.get("agreementPolicy")
    round_state = payload.get("round")
    if not all(isinstance(value, dict) for value in (binding, policy, round_state)):
        raise ValueError("binding, agreementPolicy, and round must be objects")
    for name in (
        "agentSwarmRef",
        "workflowPatternId",
        "coordinationPolicyRef",
        "patternAgreementMechanism",
        "agreementPolicySha256",
    ):
        if not isinstance(binding.get(name), str) or not binding[name]:
            raise ValueError(f"binding.{name} must be a non-empty string")
    if len(binding["agreementPolicySha256"]) != 64 or any(
        character not in "0123456789abcdef" for character in binding["agreementPolicySha256"]
    ):
        raise ValueError("binding.agreementPolicySha256 must be a sha256 digest")
    mechanism = policy.get("mechanism")
    if mechanism not in MECHANISMS:
        raise ValueError("agreementPolicy.mechanism is unsupported")
    participants_allowed = _strings(
        policy.get("participantRoleIds"), "agreementPolicy.participantRoleIds", True
    )
    required = _strings(policy.get("requiredRoleIds"), "agreementPolicy.requiredRoleIds", True)
    veto_roles = _strings(policy.get("vetoRoleIds"), "agreementPolicy.vetoRoleIds")
    active = _strings(payload.get("activeRoleIds"), "activeRoleIds", True)
    if not isinstance(policy.get("minimumApprovals"), int) or isinstance(
        policy["minimumApprovals"], bool
    ) or policy["minimumApprovals"] < 0:
        raise ValueError("agreementPolicy.minimumApprovals must be a non-negative integer")
    if policy.get("abstentionPolicy") not in {
        "exclude",
        "count_as_not_approved",
        "hold_required",
    }:
        raise ValueError("agreementPolicy.abstentionPolicy is unsupported")
    if policy.get("timeoutDisposition") not in {"hold", "replan", "route_to_hitl"}:
        raise ValueError("agreementPolicy.timeoutDisposition is unsupported")
    if not isinstance(policy.get("evidenceRequired"), bool):
        raise ValueError("agreementPolicy.evidenceRequired must be a boolean")
    if policy.get("dissentDisposition") not in {
        "preserve",
        "route_to_independent_review",
    }:
        raise ValueError("agreementPolicy.dissentDisposition is unsupported")
    if not isinstance(round_state.get("ordinal"), int) or round_state["ordinal"] < 1:
        raise ValueError("round.ordinal must be a positive integer")
    if not isinstance(round_state.get("maximumRounds"), int) or round_state["maximumRounds"] < 1:
        raise ValueError("round.maximumRounds must be a positive integer")
    if not isinstance(round_state.get("repeatedFingerprint"), bool):
        raise ValueError("round.repeatedFingerprint must be a boolean")

    raw_participants = payload.get("participants")
    if not isinstance(raw_participants, list):
        raise ValueError("participants must be an array")
    participant_map = {}
    for index, participant in enumerate(raw_participants):
        if not isinstance(participant, dict):
            raise ValueError(f"participants[{index}] must be an object")
        role_id = participant.get("roleId")
        if not isinstance(role_id, str) or not role_id:
            raise ValueError(f"participants[{index}].roleId must be a non-empty string")
        if role_id in participant_map:
            raise ValueError("participant role ids must be unique")
        if participant.get("decision") not in {
            "approve",
            "reject",
            "abstain",
            "object",
            "veto",
            "pending",
            "not_required",
        }:
            raise ValueError(f"participants[{index}].decision is unsupported")
        _strings(participant.get("evidenceRefs"), f"participants[{index}].evidenceRefs")
        if not isinstance(participant.get("timedOut"), bool):
            raise ValueError(f"participants[{index}].timedOut must be a boolean")
        dissent = participant.get("dissent")
        if dissent is not None and (not isinstance(dissent, str) or not dissent):
            raise ValueError(f"participants[{index}].dissent must be null or non-empty")
        participant_map[role_id] = participant

    observed = set(participant_map)
    reasons = []
    policy_digest = _agreement_policy_sha256(policy)
    if policy_digest != binding["agreementPolicySha256"]:
        reasons.append("agreement_policy_digest_mismatch")
    if binding["patternAgreementMechanism"] != mechanism:
        reasons.append("pattern_agreement_mismatch")
    if not required <= participants_allowed:
        reasons.append("required_roles_not_participants")
    if not veto_roles <= participants_allowed:
        reasons.append("veto_roles_not_participants")
    if not active <= participants_allowed:
        reasons.append("active_roles_not_agreement_participants")
    if not required <= active:
        reasons.append("required_roles_not_active")
    missing = sorted(active - observed)
    unexpected = sorted(observed - active)
    if missing:
        reasons.append("missing_active_participants")
    if unexpected:
        reasons.append("unexpected_participants")
    owner = policy.get("decisionOwnerRoleId")
    if owner is not None and (not isinstance(owner, str) or not owner):
        raise ValueError("agreementPolicy.decisionOwnerRoleId must be null or non-empty")
    if mechanism in OWNER_MECHANISMS and owner not in active:
        reasons.append("decision_owner_not_active")
    if mechanism == "not_required" and policy["minimumApprovals"] != 0:
        reasons.append("not_required_approval_threshold_nonzero")
    if mechanism == "quorum_with_veto" and policy["minimumApprovals"] < 1:
        reasons.append("quorum_approval_threshold_missing")
    if mechanism == "all_required" and policy["minimumApprovals"] != len(required):
        reasons.append("all_required_threshold_mismatch")
    if policy["minimumApprovals"] > len(active):
        reasons.append("approval_threshold_exceeds_active_roles")

    selected = [participant_map[role_id] for role_id in sorted(active & observed)]
    approvals = sorted(item["roleId"] for item in selected if item["decision"] == "approve")
    rejections = sorted(item["roleId"] for item in selected if item["decision"] == "reject")
    objections = sorted(item["roleId"] for item in selected if item["decision"] == "object")
    abstentions = sorted(item["roleId"] for item in selected if item["decision"] == "abstain")
    pending = sorted(item["roleId"] for item in selected if item["decision"] == "pending")
    vetoes = sorted(item["roleId"] for item in selected if item["decision"] == "veto")
    unauthorized_vetoes = sorted(set(vetoes) - veto_roles)
    if unauthorized_vetoes:
        reasons.append("unauthorized_veto")
    missing_evidence = sorted(
        item["roleId"]
        for item in selected
        if policy["evidenceRequired"]
        and item["decision"] not in {"pending", "abstain", "not_required"}
        and not item["evidenceRefs"]
    )
    if missing_evidence:
        reasons.append("decision_evidence_missing")
    timed_out = sorted(item["roleId"] for item in selected if item["timedOut"])
    required_abstentions = sorted(set(abstentions) & required)
    if policy["abstentionPolicy"] == "hold_required" and required_abstentions:
        reasons.append("required_role_abstained")

    status = "hold"
    next_action = "hold"
    satisfied = False
    if not reasons:
        decisions = {item["roleId"]: item["decision"] for item in selected}
        if mechanism == "not_required":
            satisfied = True
        elif mechanism == "all_required":
            satisfied = all(decisions.get(role_id) == "approve" for role_id in required)
        elif mechanism == "quorum_with_veto":
            satisfied = not vetoes and len(approvals) >= policy["minimumApprovals"]
        elif mechanism == "consent_no_material_objection":
            satisfied = not rejections and not objections and not vetoes and not pending
        elif mechanism in {"evidence_adjudication", "owner_decides_after_advice"}:
            satisfied = decisions.get(owner) == "approve" and not vetoes
        elif mechanism == "negotiated_revision":
            satisfied = (
                decisions.get(owner) == "approve"
                and not rejections
                and not objections
                and not vetoes
                and not pending
            )
        else:
            status, next_action = "escalate", "route_to_hitl"

        if mechanism != "human_mediation":
            if satisfied:
                status, next_action = "agreed", "aggregate"
            elif rejections or decisions.get(owner) == "reject":
                status, next_action = "rejected", "none"
            elif mechanism == "negotiated_revision" and (objections or vetoes):
                status, next_action = "hold", "revise"

    if timed_out or round_state["repeatedFingerprint"] or (
        status == "hold" and round_state["ordinal"] >= round_state["maximumRounds"]
    ):
        status, next_action = _next_for_timeout(policy["timeoutDisposition"])
        reasons.append("agreement_round_exhausted")
    if status != "agreed":
        if vetoes and not unauthorized_vetoes:
            reasons.append("authorized_veto")
        if rejections:
            reasons.append("participant_rejection")
        if objections:
            reasons.append("material_objection")
        if pending:
            reasons.append("participant_pending")
    dissent = [
        {"roleId": item["roleId"], "statement": item["dissent"]}
        for item in selected
        if item["dissent"]
    ]
    if (
        dissent
        and policy["dissentDisposition"] == "route_to_independent_review"
        and status != "escalate"
    ):
        status, next_action = "hold", "independent_review"
        reasons.append("dissent_requires_independent_review")
    return {
        "kind": "swarm-agreement-decision/v1",
        "requestRevision": revision,
        "agentSwarmRef": binding["agentSwarmRef"],
        "workflowPatternId": binding["workflowPatternId"],
        "coordinationPolicyRef": binding["coordinationPolicyRef"],
        "agreementPolicySha256": policy_digest,
        "status": status,
        "agreementMechanism": mechanism,
        "agreementSatisfied": status == "agreed" and satisfied,
        "nextAction": next_action,
        "activeRoleIds": sorted(active),
        "missingRoleIds": missing,
        "unexpectedRoleIds": unexpected,
        "approvalRoleIds": approvals,
        "rejectionRoleIds": rejections,
        "objectionRoleIds": objections,
        "abstentionRoleIds": abstentions,
        "vetoRoleIds": vetoes,
        "pendingRoleIds": pending,
        "timedOutRoleIds": timed_out,
        "missingEvidenceRoleIds": missing_evidence,
        "dissent": dissent,
        "reasonCodes": sorted(set(reasons)),
        "authorityEffect": "none",
    }
