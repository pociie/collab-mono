"""Deterministically project reusable Agent Swarm candidates from native descriptors."""

import hashlib
import json

OPERATING_STATUSES = {"report_only", "pilot", "active"}
SUPPORTED_SWARM_KINDS = {"agent-swarm/v1", "agent-swarm/v2", "agent-swarm/v3"}
MODES = {"single_task", "loop", "orchestration"}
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
    if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
        raise ValueError(f"{name} must be an array of non-empty strings")
    if non_empty and not value:
        raise ValueError(f"{name} must not be empty")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must not contain duplicates")
    return set(value)


def _agreement_policy_sha256(value, name):
    if not isinstance(value, dict):
        raise ValueError(f"{name} must be an object")
    required_fields = {
        "mechanism",
        "participantRoleIds",
        "requiredRoleIds",
        "decisionOwnerRoleId",
        "minimumApprovals",
        "vetoRoleIds",
        "abstentionPolicy",
        "evidenceRequired",
        "dissentDisposition",
        "timeoutDisposition",
    }
    if set(value) != required_fields:
        raise ValueError(f"{name} must contain the exact agreement policy fields")
    if value["mechanism"] not in AGREEMENT_MECHANISMS:
        raise ValueError(f"{name}.mechanism is unsupported")
    participants = _strings(value["participantRoleIds"], f"{name}.participantRoleIds", True)
    required = _strings(value["requiredRoleIds"], f"{name}.requiredRoleIds", True)
    vetoes = _strings(value["vetoRoleIds"], f"{name}.vetoRoleIds")
    if not required <= participants or not vetoes <= participants:
        raise ValueError(f"{name} required and veto roles must be participants")
    owner = value["decisionOwnerRoleId"]
    if owner is not None and (not isinstance(owner, str) or not owner or owner not in participants):
        raise ValueError(f"{name}.decisionOwnerRoleId must be null or a participant")
    if not isinstance(value["minimumApprovals"], int) or isinstance(
        value["minimumApprovals"], bool
    ) or not 0 <= value["minimumApprovals"] <= len(participants):
        raise ValueError(f"{name}.minimumApprovals is outside participant bounds")
    if value["abstentionPolicy"] not in {"exclude", "count_as_not_approved", "hold_required"}:
        raise ValueError(f"{name}.abstentionPolicy is unsupported")
    if not isinstance(value["evidenceRequired"], bool):
        raise ValueError(f"{name}.evidenceRequired must be a boolean")
    if value["dissentDisposition"] not in {"preserve", "route_to_independent_review"}:
        raise ValueError(f"{name}.dissentDisposition is unsupported")
    if value["timeoutDisposition"] not in {"hold", "replan", "route_to_hitl"}:
        raise ValueError(f"{name}.timeoutDisposition is unsupported")
    normalized = dict(value)
    for field in ("participantRoleIds", "requiredRoleIds", "vetoRoleIds"):
        normalized[field] = sorted(normalized[field])
    canonical = json.dumps(normalized, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    revision = payload.get("requestRevision")
    if not isinstance(revision, str) or not revision:
        raise ValueError("requestRevision must be a non-empty string")
    mode = payload.get("selectedMode")
    if mode not in MODES:
        raise ValueError("selectedMode must require an Agent execution topology")
    pattern = payload.get("workflowPatternId")
    if not isinstance(pattern, str) or not pattern:
        raise ValueError("workflowPatternId must be a non-empty string")
    required = _strings(
        payload.get("requiredResponsibilityClasses"),
        "requiredResponsibilityClasses",
        non_empty=True,
    )
    signals = _strings(payload.get("observedSignals"), "observedSignals")
    constraints = _strings(payload.get("constraints"), "constraints")
    artifacts = payload.get("artifacts")
    if not isinstance(artifacts, list) or not artifacts:
        raise ValueError("artifacts must be a non-empty array")

    refs = []
    normalized = []
    for index, item in enumerate(artifacts):
        if not isinstance(item, dict):
            raise ValueError(f"artifacts[{index}] must be an object")
        ref = item.get("artifactRef")
        if not isinstance(ref, str) or not ref:
            raise ValueError(f"artifacts[{index}].artifactRef must be a non-empty string")
        refs.append(ref)
        swarm = item.get("swarm")
        architecture = item.get("architecture")
        if not isinstance(swarm, dict) or not isinstance(architecture, dict):
            raise ValueError(f"artifacts[{index}] must include swarm and architecture objects")
        compatibility = swarm.get("topologyCompatibility")
        if not isinstance(compatibility, dict):
            raise ValueError(f"artifacts[{index}].swarm.topologyCompatibility must be an object")
        compatible_modes = _strings(
            compatibility.get("compatibleModes"),
            f"artifacts[{index}].swarm.topologyCompatibility.compatibleModes",
            non_empty=True,
        )
        bindings = compatibility.get("workflowPatternBindings")
        if not isinstance(bindings, list) or not bindings:
            raise ValueError(
                f"artifacts[{index}].swarm.topologyCompatibility.workflowPatternBindings must be a non-empty array"
            )
        binding_map = {}
        for binding_index, binding in enumerate(bindings):
            if not isinstance(binding, dict):
                raise ValueError(
                    f"artifacts[{index}].workflowPatternBindings[{binding_index}] must be an object"
                )
            pattern_id = binding.get("patternId")
            policy_ref = binding.get("coordinationPolicyRef")
            if not isinstance(pattern_id, str) or not pattern_id:
                raise ValueError("workflow pattern binding requires patternId")
            if not isinstance(policy_ref, str) or not policy_ref:
                raise ValueError("workflow pattern binding requires coordinationPolicyRef")
            binding_modes = _strings(
                binding.get("compatibleModes"),
                f"artifacts[{index}].workflowPatternBindings[{binding_index}].compatibleModes",
                non_empty=True,
            )
            if not binding_modes.issubset(compatible_modes):
                raise ValueError("workflow pattern binding modes must be a subset of compatibleModes")
            if pattern_id in binding_map:
                raise ValueError("workflow pattern binding ids must be unique")
            agreement_digest = _agreement_policy_sha256(
                binding.get("agreementPolicy"),
                f"artifacts[{index}].workflowPatternBindings[{binding_index}].agreementPolicy",
            )
            binding_map[pattern_id] = {
                "coordinationPolicyRef": policy_ref,
                "compatibleModes": binding_modes,
                "agreementPolicySha256": agreement_digest,
            }

        architecture_ref = architecture.get("artifactRef")
        role_bindings = architecture.get("roleBindings")
        if not isinstance(architecture_ref, str) or not architecture_ref:
            raise ValueError(f"artifacts[{index}].architecture.artifactRef must be a non-empty string")
        if not isinstance(role_bindings, list) or not role_bindings:
            raise ValueError(f"artifacts[{index}].architecture.roleBindings must be a non-empty array")
        role_map = {}
        for role in role_bindings:
            if not isinstance(role, dict):
                raise ValueError(f"artifacts[{index}].architecture.roleBindings must contain objects")
            role_id = role.get("id")
            responsibility = role.get("responsibilityClass")
            if not isinstance(role_id, str) or not role_id or role_id in role_map:
                raise ValueError("architecture role ids must be unique non-empty strings")
            if not isinstance(responsibility, str) or not responsibility:
                raise ValueError("architecture roles require responsibilityClass")
            role_map[role_id] = responsibility

        coordinator_id = swarm.get("coordinator", {}).get("roleId")
        member_ids = _strings(
            swarm.get("memberPolicy", {}).get("eligibleRoleIds"),
            f"artifacts[{index}].swarm.memberPolicy.eligibleRoleIds",
            non_empty=True,
        )
        activatable_ids = {coordinator_id, *member_ids}
        projected_responsibilities = {
            role_map[role_id] for role_id in activatable_ids if role_id in role_map
        }
        declared_responsibilities = _strings(
            compatibility.get("responsibilityClasses"),
            f"artifacts[{index}].swarm.topologyCompatibility.responsibilityClasses",
            non_empty=True,
        )
        architecture_patterns = {
            architecture.get("primaryPattern"),
            *_strings(architecture.get("nestedPatterns"), f"artifacts[{index}].architecture.nestedPatterns"),
        }
        architecture_selection = architecture.get("selection", {})
        required_signals = _strings(
            compatibility.get("requiredSignals"),
            f"artifacts[{index}].swarm.topologyCompatibility.requiredSignals",
        ) | _strings(
            architecture_selection.get("requiredSignals"),
            f"artifacts[{index}].architecture.selection.requiredSignals",
        )
        disqualifiers = _strings(
            compatibility.get("disqualifiers"),
            f"artifacts[{index}].swarm.topologyCompatibility.disqualifiers",
        ) | _strings(
            architecture_selection.get("disqualifiers"),
            f"artifacts[{index}].architecture.selection.disqualifiers",
        )
        structural_cost = compatibility.get("structuralCost")
        if not isinstance(structural_cost, int) or isinstance(structural_cost, bool) or structural_cost < 0:
            raise ValueError("topologyCompatibility.structuralCost must be a non-negative integer")
        normalized.append(
            {
                "artifactRef": ref,
                "swarm": swarm,
                "descriptorKind": swarm.get("kind"),
                "architectureRef": architecture_ref,
                "architecturePatterns": architecture_patterns,
                "bindingMap": binding_map,
                "compatibleModes": compatible_modes,
                "projectedResponsibilities": projected_responsibilities,
                "declaredResponsibilities": declared_responsibilities,
                "requiredSignals": required_signals,
                "disqualifiers": disqualifiers,
                "structuralCost": structural_cost,
                "availability": item.get("availability"),
                "qualification": item.get("qualification"),
                "qualificationEvidenceRefs": sorted(
                    _strings(
                        item.get("qualificationEvidenceRefs"),
                        f"artifacts[{index}].qualificationEvidenceRefs",
                    )
                ),
            }
        )
    if len(refs) != len(set(refs)):
        raise ValueError("Agent Swarm artifact refs must be unique")

    candidates = []
    rejected = []
    for item in sorted(normalized, key=lambda candidate: candidate["artifactRef"]):
        swarm = item["swarm"]
        reasons = []
        if swarm.get("kind") not in SUPPORTED_SWARM_KINDS or swarm.get("status") not in OPERATING_STATUSES:
            reasons.append("descriptor_not_operating")
        if item["availability"] != "available":
            reasons.append("availability_not_proven")
        if item["qualification"] != "qualified":
            reasons.append("qualification_not_proven")
        if swarm.get("agentArchitectureRef") != item["architectureRef"]:
            reasons.append("architecture_reference_mismatch")
        if item["projectedResponsibilities"] != item["declaredResponsibilities"]:
            reasons.append("responsibility_projection_mismatch")
        if not required.issubset(item["declaredResponsibilities"]):
            reasons.append("responsibility_gap")
        if mode not in item["compatibleModes"]:
            reasons.append("mode_incompatible")
        if pattern not in item["bindingMap"] or pattern not in item["architecturePatterns"]:
            reasons.append("workflow_pattern_incompatible")
        elif mode not in item["bindingMap"][pattern]["compatibleModes"]:
            reasons.append("workflow_pattern_mode_incompatible")
        if not item["requiredSignals"].issubset(signals):
            reasons.append("missing_selection_signal")
        if item["disqualifiers"].intersection(constraints):
            reasons.append("matched_disqualifier")
        if reasons:
            rejected.append({"artifactRef": item["artifactRef"], "reasons": sorted(reasons)})
            continue
        candidates.append(
            {
                "artifactRef": item["artifactRef"],
                "swarmId": swarm.get("id"),
                "descriptorKind": item["descriptorKind"],
                "agentArchitectureRef": item["architectureRef"],
                "eligibleResponsibilityClasses": sorted(item["declaredResponsibilities"]),
                "workflowPatternBindings": [
                    {
                        "patternId": pattern_id,
                        "compatibleModes": sorted(
                            item["bindingMap"][pattern_id]["compatibleModes"]
                        ),
                        "coordinationPolicyRef": item["bindingMap"][pattern_id][
                            "coordinationPolicyRef"
                        ],
                        "agreementPolicySha256": item["bindingMap"][pattern_id][
                            "agreementPolicySha256"
                        ],
                    }
                    for pattern_id in sorted(item["bindingMap"])
                ],
                "compatibleModes": sorted(item["compatibleModes"]),
                "availability": "available",
                "qualificationEvidenceRefs": item["qualificationEvidenceRefs"],
                "structuralCost": item["structuralCost"],
            }
        )
    return {
        "kind": "reusable-agent-swarm-candidate-projection/v1",
        "requestRevision": revision,
        "selectedMode": mode,
        "workflowPatternId": pattern,
        "status": "ready" if candidates else "hold",
        "swarmCandidates": candidates,
        "rejectedArtifacts": rejected,
        "authorityEffect": "none",
    }
