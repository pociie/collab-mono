"""Resolve whether a selected Agent Swarm actually operated and settled."""

import hashlib
import json


def _sha256(value):
    canonical = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def _indexed(records, key, name):
    if not isinstance(records, list):
        raise ValueError(f"{name} must be an array")
    result = {}
    for record in records:
        if not isinstance(record, dict):
            raise ValueError(f"{name} entries must be objects")
        identity = record.get(key)
        if not isinstance(identity, str) or not identity:
            raise ValueError(f"{name}.{key} must be a non-empty string")
        if identity in result:
            raise ValueError(f"{name} must not contain duplicate {key}")
        result[identity] = record
    return result


def _strings(value, name, *, nonempty=False):
    if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
        raise ValueError(f"{name} must be an array of non-empty strings")
    if nonempty and not value:
        raise ValueError(f"{name} must not be empty")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must not contain duplicates")
    return sorted(value)


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    revision = payload.get("requestRevision")
    if not isinstance(revision, str) or not revision:
        raise ValueError("requestRevision must be a non-empty string")
    mode = payload.get("selectedMode")
    if mode not in {"loop", "orchestration"}:
        raise ValueError("selectedMode must be loop or orchestration")

    admission = payload.get("planAdmissionDecision")
    expertise = payload.get("phaseDomainExpertiseDecision")
    topology = payload.get("topologySelectionDecision")
    coordination = payload.get("coordinationPlanDecision")
    if not all(isinstance(value, dict) for value in (admission, expertise, topology, coordination)):
        raise ValueError("plan expertise topology and coordination decisions are required")
    if admission.get("kind") != "execution-plan-admission-decision/v1":
        raise ValueError("planAdmissionDecision kind is unsupported")
    if expertise.get("kind") != "phase-domain-expertise-decision/v1":
        raise ValueError("phaseDomainExpertiseDecision kind is unsupported")
    if topology.get("kind") != "agent-execution-topology-selection-decision/v1":
        raise ValueError("topologySelectionDecision kind is unsupported")
    if coordination.get("kind") != "agent-coordination-plan-decision/v1":
        raise ValueError("coordinationPlanDecision kind is unsupported")

    blockers = []
    reasons = ["selection_activation_operation_and_settlement_evidence_separated"]
    for label, decision in (
        ("plan_admission", admission),
        ("phase_domain_expertise", expertise),
        ("topology_selection", topology),
        ("coordination_plan", coordination),
    ):
        if decision.get("requestRevision") != revision:
            blockers.append(f"{label}_request_revision_mismatch")
        if decision.get("authorityEffect") != "none":
            blockers.append(f"{label}_authority_invalid")
    if admission.get("selectedMode") != mode or expertise.get("selectedMode") != mode:
        blockers.append("plan_or_expertise_mode_mismatch")
    if topology.get("selectedMode") != mode:
        blockers.append("topology_mode_mismatch")
    if admission.get("status") != "ready":
        blockers.append("plan_admission_not_ready")
    if expertise.get("status") != "ready":
        blockers.append("phase_domain_expertise_not_ready")
    if topology.get("status") != "selected":
        blockers.append("topology_selection_not_ready")
    if coordination.get("status") != "ready":
        blockers.append("coordination_plan_not_ready")
    if topology.get("topologyRequirement") != "architecture_and_swarm":
        blockers.append("architecture_and_swarm_not_selected")
    if not topology.get("selectedAgentArchitectureRef"):
        blockers.append("agent_architecture_selection_missing")
    if not topology.get("selectedAgentSwarmRef"):
        blockers.append("agent_swarm_selection_missing")

    plan_digest = admission.get("planDigest")
    phase_digest = admission.get("phaseDigest")
    if expertise.get("planDigest") != plan_digest or expertise.get("phaseDigest") != phase_digest:
        blockers.append("expertise_plan_or_phase_digest_mismatch")

    contribution_bindings = _indexed(
        expertise.get("contributionBindings"), "contributionId", "expertise.contributionBindings"
    )
    role_bindings = _indexed(
        expertise.get("expertRoleBindings"), "roleId", "expertise.expertRoleBindings"
    )
    participants = _indexed(payload.get("participants"), "memberId", "participants")
    packets = _indexed(payload.get("contributionPackets"), "contributionId", "contributionPackets")
    validations = _indexed(payload.get("validationRecords"), "contributionId", "validationRecords")
    communications = payload.get("communicationReceipts")
    if not isinstance(communications, list):
        raise ValueError("communicationReceipts must be an array")
    aggregation = payload.get("aggregation")
    if not isinstance(aggregation, dict):
        raise ValueError("aggregation must be an object")

    role_participants = {}
    required_member_ids = set()
    for member_id, participant in sorted(participants.items()):
        role_id = participant.get("roleId")
        if role_id in role_participants:
            blockers.append(f"duplicate_runtime_role:{role_id}")
        role_participants[role_id] = participant
        if not participant.get("activationAcknowledged"):
            blockers.append(f"member_activation_unacknowledged:{member_id}")
        if not participant.get("activationReceiptRef"):
            blockers.append(f"member_activation_receipt_missing:{member_id}")

    ledger = []
    for contribution_id, binding in sorted(contribution_bindings.items()):
        owner_role_id = binding.get("ownerRoleId")
        owner = role_participants.get(owner_role_id)
        if owner is None:
            blockers.append(f"runtime_owner_missing:{contribution_id}")
            continue
        member_id = owner.get("memberId")
        required_member_ids.add(member_id)
        packet = packets.get(contribution_id)
        if packet is None:
            blockers.append(f"contribution_packet_missing:{contribution_id}")
            continue
        if packet.get("memberId") != member_id or packet.get("roleId") != owner_role_id:
            blockers.append(f"contribution_packet_owner_mismatch:{contribution_id}")
        if packet.get("planDigest") != plan_digest or packet.get("phaseDigest") != phase_digest:
            blockers.append(f"contribution_packet_plan_or_phase_stale:{contribution_id}")
        expected_kinds = set(binding.get("expectedArtifactKinds", []))
        if packet.get("artifactKind") not in expected_kinds:
            blockers.append(f"contribution_artifact_kind_mismatch:{contribution_id}")
        if packet.get("status") != "delivered":
            blockers.append(f"contribution_not_delivered:{contribution_id}")
        evidence_refs = _strings(
            packet.get("evidenceRefs"),
            f"contributionPackets.{contribution_id}.evidenceRefs",
            nonempty=True,
        )
        if not packet.get("artifactRef") or not packet.get("artifactDigest"):
            blockers.append(f"contribution_artifact_missing:{contribution_id}")
        if not packet.get("deliveryReceiptRef"):
            blockers.append(f"contribution_delivery_receipt_missing:{contribution_id}")

        validation = validations.get(contribution_id)
        validator_role_id = binding.get("validatorRoleId")
        validation_status = "not_required"
        validation_evidence = []
        if binding.get("independentValidationRequired"):
            validator = role_participants.get(validator_role_id)
            if validator is None or validator.get("memberId") == member_id:
                blockers.append(f"independent_validator_runtime_member_missing:{contribution_id}")
            else:
                required_member_ids.add(validator.get("memberId"))
            if validation is None:
                blockers.append(f"validation_record_missing:{contribution_id}")
            else:
                if validator is not None and validation.get("validatorMemberId") != validator.get("memberId"):
                    blockers.append(f"validation_member_mismatch:{contribution_id}")
                validation_status = validation.get("status")
                validation_evidence = _strings(
                    validation.get("evidenceRefs"),
                    f"validationRecords.{contribution_id}.evidenceRefs",
                    nonempty=True,
                )
                if validation_status != "accepted":
                    blockers.append(f"contribution_validation_not_accepted:{contribution_id}")
                if validation.get("dissentStatus") == "unresolved":
                    blockers.append(f"contribution_dissent_unresolved:{contribution_id}")

        ledger.append(
            {
                "contributionId": contribution_id,
                "memberId": member_id,
                "roleId": owner_role_id,
                "artifactRef": packet.get("artifactRef"),
                "artifactDigest": packet.get("artifactDigest"),
                "artifactKind": packet.get("artifactKind"),
                "evidenceRefs": evidence_refs,
                "deliveryReceiptRef": packet.get("deliveryReceiptRef"),
                "validationStatus": validation_status,
                "validationEvidenceRefs": validation_evidence,
            }
        )

    for contribution_id in sorted(set(packets) - set(contribution_bindings)):
        blockers.append(f"unplanned_contribution_packet:{contribution_id}")

    aggregator_role_id = expertise.get("aggregatorRoleId")
    aggregator = role_participants.get(aggregator_role_id)
    if aggregator is None:
        blockers.append("aggregator_runtime_member_missing")
        aggregator_member_id = None
    else:
        aggregator_member_id = aggregator.get("memberId")
        required_member_ids.add(aggregator_member_id)
    if aggregation.get("aggregatorMemberId") != aggregator_member_id:
        blockers.append("aggregation_member_mismatch")
    if aggregation.get("status") != "complete":
        blockers.append("aggregation_incomplete")
    if not aggregation.get("artifactRef") or not aggregation.get("artifactDigest"):
        blockers.append("aggregation_artifact_missing")
    aggregation_evidence = _strings(
        aggregation.get("evidenceRefs"), "aggregation.evidenceRefs", nonempty=True
    )

    communication_refs = []
    communication_pairs = set()
    for index, receipt in enumerate(communications):
        if not isinstance(receipt, dict):
            raise ValueError("communicationReceipts entries must be objects")
        receipt_ref = receipt.get("receiptRef")
        if not isinstance(receipt_ref, str) or not receipt_ref:
            raise ValueError(f"communicationReceipts[{index}].receiptRef is required")
        communication_refs.append(receipt_ref)
        pair = (receipt.get("senderMemberId"), receipt.get("receiverMemberId"), receipt.get("payloadArtifactRef"))
        communication_pairs.add(pair)
        if receipt.get("status") != "acknowledged":
            blockers.append(f"communication_not_acknowledged:{receipt_ref}")
        if not receipt.get("triggerRef") or not receipt.get("acknowledgementRef"):
            blockers.append(f"communication_contract_incomplete:{receipt_ref}")
    for row in ledger:
        if row["memberId"] != aggregator_member_id:
            pair = (row["memberId"], aggregator_member_id, row["artifactRef"])
            if pair not in communication_pairs:
                blockers.append(f"contribution_communication_receipt_missing:{row['contributionId']}")

    for member_id in sorted(required_member_ids):
        participant = participants[member_id]
        if participant.get("settlementState") not in {"settled", "retained"}:
            blockers.append(f"required_member_unsettled:{member_id}")
        if not participant.get("settlementEvidenceRef"):
            blockers.append(f"settlement_evidence_missing:{member_id}")

    normalized = {
        "participants": [participants[key] for key in sorted(participants)],
        "artifactLedger": ledger,
        "validationRecords": [validations[key] for key in sorted(validations)],
        "communicationReceipts": sorted(communications, key=lambda item: item.get("receiptRef", "")),
        "aggregation": aggregation,
    }
    ready = not blockers
    if ready:
        reasons.append("all_required_swarm_contributions_validated_aggregated_and_settled")
    receipt = None
    if ready:
        receipt = {
            "kind": "agent-swarm-operation-receipt/v1",
            "requestRevision": revision,
            "selectedMode": mode,
            "planRef": admission.get("planRef"),
            "planDigest": plan_digest,
            "phaseRef": admission.get("phaseRef"),
            "phaseDigest": phase_digest,
            "workflowPatternId": topology.get("workflowPatternId"),
            "agentArchitectureRef": topology.get("selectedAgentArchitectureRef"),
            "agentSwarmRef": topology.get("selectedAgentSwarmRef"),
            "actualMemberCount": len(required_member_ids),
            "completedContributionIds": sorted(contribution_bindings),
            "artifactLedgerSha256": _sha256(ledger),
            "communicationReceiptRefs": sorted(communication_refs),
            "aggregationArtifactRef": aggregation.get("artifactRef"),
            "settlementEvidenceRefs": sorted(
                participants[member_id]["settlementEvidenceRef"] for member_id in required_member_ids
            ),
            "authorityEffect": "none",
        }

    return {
        "kind": "agent-swarm-operation-decision/v1",
        "requestRevision": revision,
        "selectedMode": mode,
        "planAdmissionSha256": _sha256(admission),
        "phaseDomainExpertiseSha256": _sha256(expertise),
        "topologySelectionSha256": _sha256(topology),
        "coordinationPlanSha256": _sha256(coordination),
        "status": "ready" if ready else "hold",
        "operationEvidenceSha256": _sha256(normalized),
        "artifactLedger": ledger,
        "aggregationEvidenceRefs": aggregation_evidence,
        "operationReceipt": receipt,
        "reasonCodes": sorted(reasons),
        "blockers": sorted(set(blockers)),
        "authorityEffect": "none",
    }
