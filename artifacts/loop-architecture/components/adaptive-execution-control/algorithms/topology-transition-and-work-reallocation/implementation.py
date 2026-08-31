"""Resolve an evidence-bound successor topology and work reallocation candidate."""

import re

TOPOLOGY_FIELDS = ["agentArchitectureRef", "agentSwarmRef", "workflowPatternId", "coordinationPolicyRef"]
QUALIFICATION_FIELDS = {
    "qualificationRevision",
    "architectureDescriptorDigest",
    "architectureQualificationReceiptDigest",
    "swarmDescriptorDigest",
    "swarmQualificationReceiptDigest",
    "operationCapabilityEvidenceDigests",
}
SHA256 = re.compile(r"^sha256:[a-f0-9]{64}$")


def _strings(value, name, non_empty=False):
    if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
        raise ValueError(f"{name} must be an array of non-empty strings")
    if non_empty and not value:
        raise ValueError(f"{name} must not be empty")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must not contain duplicates")
    return set(value)


def _topology(value, name):
    if not isinstance(value, dict):
        raise ValueError(f"{name} must be an object")
    for field in TOPOLOGY_FIELDS:
        if not isinstance(value.get(field), str) or not value[field]:
            raise ValueError(f"{name}.{field} must be a non-empty string")
    return {field: value[field] for field in TOPOLOGY_FIELDS}


def _qualification_evidence(value):
    if not isinstance(value, dict):
        raise ValueError("qualificationEvidence must be an object")
    unknown = sorted(set(value) - QUALIFICATION_FIELDS)
    if unknown:
        raise ValueError(f"qualificationEvidence has unknown keys: {','.join(unknown)}")
    absent = sorted(QUALIFICATION_FIELDS - set(value))
    if absent:
        raise ValueError(f"qualificationEvidence missing required keys: {','.join(absent)}")
    revision = value["qualificationRevision"]
    if not isinstance(revision, str) or not revision:
        raise ValueError("qualificationEvidence.qualificationRevision must be a non-empty string")
    for field in (
        "architectureDescriptorDigest",
        "architectureQualificationReceiptDigest",
        "swarmDescriptorDigest",
        "swarmQualificationReceiptDigest",
    ):
        if not isinstance(value[field], str) or not SHA256.fullmatch(value[field]):
            raise ValueError(f"qualificationEvidence.{field} must be a sha256 digest")
    operation_digests = value["operationCapabilityEvidenceDigests"]
    if not isinstance(operation_digests, list) or not operation_digests or any(
        not isinstance(digest, str) or not SHA256.fullmatch(digest) for digest in operation_digests
    ):
        raise ValueError(
            "qualificationEvidence.operationCapabilityEvidenceDigests must be a non-empty array of sha256 digests"
        )
    if len(operation_digests) != len(set(operation_digests)):
        raise ValueError(
            "qualificationEvidence.operationCapabilityEvidenceDigests must not contain duplicates"
        )
    return revision


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    revision = payload.get("requestRevision")
    if not isinstance(revision, str) or not revision:
        raise ValueError("requestRevision must be a non-empty string")
    fingerprint = payload.get("triggerFingerprint")
    prior_fingerprint = payload.get("priorTriggerFingerprint")
    if not isinstance(fingerprint, str) or not fingerprint:
        raise ValueError("triggerFingerprint must be a non-empty string")
    if prior_fingerprint is not None and (not isinstance(prior_fingerprint, str) or not prior_fingerprint):
        raise ValueError("priorTriggerFingerprint must be null or non-empty")
    material_changes = sorted(_strings(payload.get("materialChanges"), "materialChanges"))
    current = _topology(payload.get("currentTopology"), "currentTopology")
    proposed_source = payload.get("proposedTopology")
    proposed = _topology(proposed_source, "proposedTopology")
    qualification_revision = _qualification_evidence(payload.get("qualificationEvidence"))

    preconditions = payload.get("transitionPreconditions")
    if not isinstance(preconditions, dict):
        raise ValueError("transitionPreconditions must be an object")
    prior_disposition = preconditions.get("priorTopologyDisposition")
    if prior_disposition not in {"settled", "held", "explicitly_retained", "working"}:
        raise ValueError("priorTopologyDisposition is unsupported")

    items = payload.get("workItems")
    roles = payload.get("roles")
    if not isinstance(items, list) or not isinstance(roles, list):
        raise ValueError("workItems and roles must be arrays")
    normalized_items = []
    item_ids = []
    for index, item in enumerate(items):
        if not isinstance(item, dict):
            raise ValueError(f"workItems[{index}] must be an object")
        item_id = item.get("id")
        if not isinstance(item_id, str) or not item_id:
            raise ValueError(f"workItems[{index}].id must be a non-empty string")
        item_ids.append(item_id)
        state = item.get("state")
        if state not in {"pending", "working", "completed", "held"}:
            raise ValueError(f"workItems[{index}].state is unsupported")
        current_role = item.get("currentRoleId")
        if current_role is not None and (not isinstance(current_role, str) or not current_role):
            raise ValueError(f"workItems[{index}].currentRoleId must be null or non-empty")
        resource = item.get("exclusiveResourceRef")
        if resource is not None and (not isinstance(resource, str) or not resource):
            raise ValueError(f"workItems[{index}].exclusiveResourceRef must be null or non-empty")
        normalized_items.append(
            {
                "id": item_id,
                "state": state,
                "releasable": item.get("releasable") is True,
                "currentRoleId": current_role,
                "requiredCapabilities": _strings(
                    item.get("requiredCapabilities"),
                    f"workItems[{index}].requiredCapabilities",
                    True,
                ),
                "forbiddenRoleIds": _strings(
                    item.get("forbiddenRoleIds"), f"workItems[{index}].forbiddenRoleIds"
                ),
                "exclusiveResourceRef": resource,
                "obligationRefs": sorted(
                    _strings(
                        item.get("obligationRefs", []),
                        f"workItems[{index}].obligationRefs",
                    )
                ),
            }
        )
    if len(item_ids) != len(set(item_ids)):
        raise ValueError("work item ids must be unique")

    normalized_roles = []
    role_ids = []
    for index, role in enumerate(roles):
        if not isinstance(role, dict):
            raise ValueError(f"roles[{index}] must be an object")
        role_id = role.get("roleId")
        if not isinstance(role_id, str) or not role_id:
            raise ValueError(f"roles[{index}].roleId must be a non-empty string")
        role_ids.append(role_id)
        capacity = role.get("capacity")
        if not isinstance(capacity, int) or isinstance(capacity, bool) or capacity < 0:
            raise ValueError(f"roles[{index}].capacity must be a non-negative integer")
        normalized_roles.append(
            {
                "roleId": role_id,
                "agentArchitectureRef": role.get("agentArchitectureRef"),
                "agentSwarmRef": role.get("agentSwarmRef"),
                "available": role.get("available") is True,
                "qualified": role.get("qualified") is True,
                "capacity": capacity,
                "capabilities": _strings(
                    role.get("capabilities"), f"roles[{index}].capabilities", True
                ),
            }
        )
    if len(role_ids) != len(set(role_ids)):
        raise ValueError("role ids must be unique")

    retained = []
    for item in sorted(normalized_items, key=lambda candidate: candidate["id"]):
        if item["state"] not in {"working", "completed"}:
            continue
        retained_item = {
            "workItemId": item["id"],
            "roleId": item["currentRoleId"],
            "state": item["state"],
        }
        if item["obligationRefs"]:
            retained_item["obligationRefs"] = item["obligationRefs"]
        retained.append(retained_item)
    base = {
        "kind": "topology-transition-work-reallocation-decision/v1",
        "requestRevision": revision,
        "transition": None,
        "reassignments": [],
        "retainedAssignments": retained,
        "unmatchedWorkItems": [],
        "reasonCodes": [],
        "authorityEffect": "none",
    }
    if not material_changes or fingerprint == prior_fingerprint:
        return {**base, "status": "no_change"}

    reasons = []
    if qualification_revision != revision:
        reasons.append("qualification_revision_mismatch")
    if proposed_source.get("swarmAgentArchitectureRef") != proposed["agentArchitectureRef"]:
        reasons.append("architecture_swarm_mismatch")
    compatible_patterns = _strings(
        proposed_source.get("compatiblePatternIds"), "proposedTopology.compatiblePatternIds", True
    )
    policy_refs = _strings(
        proposed_source.get("coordinationPolicyRefs"),
        "proposedTopology.coordinationPolicyRefs",
        True,
    )
    if proposed["workflowPatternId"] not in compatible_patterns:
        reasons.append("workflow_pattern_incompatible")
    if proposed["coordinationPolicyRef"] not in policy_refs:
        reasons.append("coordination_policy_incompatible")
    if prior_disposition not in {"settled", "held", "explicitly_retained"}:
        reasons.append("prior_topology_not_disposed")
    if preconditions.get("effectOwnerKnown") is not True:
        reasons.append("effect_owner_unknown")
    if preconditions.get("workflowRevisionStable") is not True:
        reasons.append("workflow_revision_changed")

    role_by_id = {role["roleId"]: role for role in normalized_roles}
    for item in normalized_items:
        if item["state"] == "working":
            owner = role_by_id.get(item["currentRoleId"])
            if not owner or not owner["available"]:
                reasons.append(f"in_flight_owner_unavailable:{item['id']}")

    allocatable = [
        item
        for item in normalized_items
        if item["state"] == "pending" or (item["state"] == "held" and item["releasable"])
    ]
    resources = [item["exclusiveResourceRef"] for item in allocatable if item["exclusiveResourceRef"]]
    duplicate_resources = sorted({resource for resource in resources if resources.count(resource) > 1})
    reasons.extend(f"exclusive_resource_conflict:{resource}" for resource in duplicate_resources)

    transition = {
        "from": current,
        "to": proposed,
        "materialChanges": material_changes,
        "triggerFingerprint": fingerprint,
    }
    if reasons:
        return {**base, "status": "hold", "transition": transition, "reasonCodes": sorted(set(reasons))}

    eligible_roles = [
        role
        for role in normalized_roles
        if role["available"]
        and role["qualified"]
        and role["capacity"] > 0
        and role["agentArchitectureRef"] == proposed["agentArchitectureRef"]
        and role["agentSwarmRef"] == proposed["agentSwarmRef"]
    ]
    slots = []
    slot_role = {}
    for role in sorted(eligible_roles, key=lambda candidate: candidate["roleId"]):
        for index in range(role["capacity"]):
            slot = f"{role['roleId']}#{index}"
            slots.append(slot)
            slot_role[slot] = role

    candidates = {}
    for item in sorted(allocatable, key=lambda candidate: candidate["id"]):
        candidates[item["id"]] = [
            slot
            for slot in slots
            if slot_role[slot]["roleId"] not in item["forbiddenRoleIds"]
            and item["requiredCapabilities"].issubset(slot_role[slot]["capabilities"])
        ]

    matched_slot = {}

    def assign(item_id, seen):
        for slot in candidates[item_id]:
            if slot in seen:
                continue
            seen.add(slot)
            if slot not in matched_slot or assign(matched_slot[slot], seen):
                matched_slot[slot] = item_id
                return True
        return False

    for item_id in sorted(candidates):
        assign(item_id, set())
    assignment = {item_id: slot_role[slot]["roleId"] for slot, item_id in matched_slot.items()}
    reassignments = []
    unmatched = []
    item_by_id = {item["id"]: item for item in allocatable}
    for item_id in sorted(item_by_id):
        item = item_by_id[item_id]
        if item_id in assignment:
            reassignment = {
                "workItemId": item_id,
                "fromRoleId": item["currentRoleId"],
                "toRoleId": assignment[item_id],
                "reasonCode": "maximum_compatible_coverage",
            }
            if item["obligationRefs"]:
                reassignment["obligationRefs"] = item["obligationRefs"]
            reassignments.append(reassignment)
        else:
            unmatched.append({"workItemId": item_id, "reasonCodes": ["no_compatible_capacity"]})
    status = "ready" if not unmatched else "hold"
    return {
        **base,
        "status": status,
        "transition": transition,
        "reassignments": reassignments,
        "unmatchedWorkItems": unmatched,
        "reasonCodes": ["unmatched_work_items"] if unmatched else [],
    }
