"""Resolve a bounded reusable-plus-dynamic Artifact composition plan."""

import re


MODES = {
    "communication",
    "investigation",
    "single_task",
    "loop",
    "orchestration",
    "session_control",
}
RESOLUTION_STAGES = {"candidate_admission", "post_operation_evaluation"}
SHA256 = re.compile(r"^sha256:[a-f0-9]{64}$")


def _strings(value, name, non_empty=False):
    if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
        raise ValueError(f"{name} must be an array of non-empty strings")
    if non_empty and not value:
        raise ValueError(f"{name} must not be empty")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must not contain duplicates")
    return set(value)


def _ref(value, name):
    if not isinstance(value, str) or not value:
        raise ValueError(f"{name} must be a non-empty ref")
    return value


def _digest(value, name):
    if not isinstance(value, str) or not SHA256.fullmatch(value):
        raise ValueError(f"{name} must be a sha256 digest")
    return value


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    revision = _ref(payload.get("requestRevision"), "requestRevision")
    resolution_stage = payload.get("resolutionStage")
    if resolution_stage not in RESOLUTION_STAGES:
        raise ValueError(
            "resolutionStage must be candidate_admission or post_operation_evaluation"
        )
    mode = payload.get("selectedMode")
    if mode not in MODES:
        raise ValueError("selectedMode must be a supported mode")
    native_receipt = payload.get("nativeTopologyReceiptAvailable")
    if not isinstance(native_receipt, bool):
        raise ValueError("nativeTopologyReceiptAvailable must be boolean")
    native_receipt_ref = payload.get("nativeTopologyReceiptRef")
    native_receipt_digest = payload.get("nativeTopologyReceiptDigest")
    if native_receipt:
        native_receipt_ref = _ref(native_receipt_ref, "nativeTopologyReceiptRef")
        native_receipt_digest = _digest(
            native_receipt_digest, "nativeTopologyReceiptDigest"
        )
    elif native_receipt_ref is not None or native_receipt_digest is not None:
        raise ValueError("native topology receipt binding must be null when unavailable")
    if resolution_stage == "candidate_admission" and native_receipt:
        raise ValueError("candidate admission must not receive a native topology receipt")

    raw_gaps = payload.get("residualGaps")
    if not isinstance(raw_gaps, list):
        raise ValueError("residualGaps must be an array")
    gaps = {}
    for index, raw in enumerate(raw_gaps):
        if not isinstance(raw, dict):
            raise ValueError(f"residualGaps[{index}] must be an object")
        gap_id = _ref(raw.get("id"), f"residualGaps[{index}].id")
        if gap_id in gaps:
            raise ValueError("residual gap ids must be unique")
        gaps[gap_id] = {
            "capabilities": _strings(
                raw.get("requiredCapabilityIds"),
                f"residualGaps[{index}].requiredCapabilityIds",
            ),
            "allowedKinds": _strings(
                raw.get("allowedDynamicKinds"),
                f"residualGaps[{index}].allowedDynamicKinds",
                True,
            ),
        }

    reusable = []
    reusable_refs = set()
    for index, raw in enumerate(payload.get("reusableArtifacts", [])):
        if not isinstance(raw, dict):
            raise ValueError(f"reusableArtifacts[{index}] must be an object")
        ref = _ref(raw.get("artifactRef"), f"reusableArtifacts[{index}].artifactRef")
        if ref in reusable_refs:
            raise ValueError("reusable artifact refs must be unique")
        reusable_refs.add(ref)
        reusable.append(
            {
                "artifactRef": ref,
                "digest": _digest(raw.get("digest"), f"reusableArtifacts[{index}].digest"),
                "coveredGapIds": _strings(
                    raw.get("coveredGapIds"), f"reusableArtifacts[{index}].coveredGapIds"
                ).intersection(gaps),
                "qualified": raw.get("qualified") is True,
            }
        )

    remaining = set(gaps)
    selected_reusable = []
    for artifact in sorted(reusable, key=lambda item: item["artifactRef"]):
        covered = sorted(artifact["coveredGapIds"].intersection(remaining))
        if artifact["qualified"] and covered:
            selected_reusable.append(
                {
                    "artifactRef": artifact["artifactRef"],
                    "digest": artifact["digest"],
                    "coveredGapIds": covered,
                }
            )
            remaining.difference_update(covered)

    raw_dynamic = payload.get("dynamicCandidates")
    if not isinstance(raw_dynamic, list):
        raise ValueError("dynamicCandidates must be an array")
    candidates = []
    dynamic_refs = set()
    for index, raw in enumerate(raw_dynamic):
        if not isinstance(raw, dict):
            raise ValueError(f"dynamicCandidates[{index}] must be an object")
        ref = _ref(raw.get("artifactRef"), f"dynamicCandidates[{index}].artifactRef")
        if ref in dynamic_refs:
            raise ValueError("dynamic candidate refs must be unique")
        dynamic_refs.add(ref)
        cost = raw.get("structuralCost")
        if not isinstance(cost, int) or isinstance(cost, bool) or cost < 0:
            raise ValueError(f"dynamicCandidates[{index}].structuralCost must be non-negative")
        topology_bearing = raw.get("topologyBearing")
        if not isinstance(topology_bearing, bool):
            raise ValueError(f"dynamicCandidates[{index}].topologyBearing must be boolean")
        candidates.append(
            {
                "artifactRef": ref,
                "digest": _digest(raw.get("digest"), f"dynamicCandidates[{index}].digest"),
                "artifactKind": _ref(raw.get("artifactKind"), f"dynamicCandidates[{index}].artifactKind"),
                "coveredGapIds": _strings(
                    raw.get("coveredGapIds"), f"dynamicCandidates[{index}].coveredGapIds"
                ).intersection(gaps),
                "capabilityIds": _strings(
                    raw.get("capabilityIds"), f"dynamicCandidates[{index}].capabilityIds"
                ),
                "compatibleModes": _strings(
                    raw.get("compatibleModes"), f"dynamicCandidates[{index}].compatibleModes", True
                ),
                "validated": raw.get("validated") is True,
                "runPrivate": raw.get("runPrivate") is True,
                "topologyBearing": topology_bearing,
                "componentRefs": sorted(
                    _strings(raw.get("componentRefs"), f"dynamicCandidates[{index}].componentRefs", True)
                ),
                "validationEvidenceRefs": sorted(
                    _strings(
                        raw.get("validationEvidenceRefs"),
                        f"dynamicCandidates[{index}].validationEvidenceRefs",
                        True,
                    )
                ),
                "operationEvidenceContractRef": _ref(
                    raw.get("operationEvidenceContractRef"),
                    f"dynamicCandidates[{index}].operationEvidenceContractRef",
                ),
                "validityWindowRef": _ref(
                    raw.get("validityWindowRef"), f"dynamicCandidates[{index}].validityWindowRef"
                ),
                "expiryConditionRefs": sorted(
                    _strings(
                        raw.get("expiryConditionRefs"),
                        f"dynamicCandidates[{index}].expiryConditionRefs",
                        True,
                    )
                ),
                "invalidationConditionRefs": sorted(
                    _strings(
                        raw.get("invalidationConditionRefs"),
                        f"dynamicCandidates[{index}].invalidationConditionRefs",
                        True,
                    )
                ),
                "fallbackRef": _ref(raw.get("fallbackRef"), f"dynamicCandidates[{index}].fallbackRef"),
                "structuralCost": cost,
            }
        )

    eligible = []
    rejected = []
    for candidate in candidates:
        reasons = []
        if not candidate["validated"]:
            reasons.append("unvalidated")
        if not candidate["runPrivate"]:
            reasons.append("not_run_private")
        if not candidate["artifactRef"].startswith(".collab/artifacts/"):
            reasons.append("outside_run_private_artifact_boundary")
        if mode not in candidate["compatibleModes"]:
            reasons.append("incompatible_mode")
        compatible_gaps = set()
        for gap_id in candidate["coveredGapIds"]:
            gap = gaps[gap_id]
            if candidate["artifactKind"] not in gap["allowedKinds"]:
                continue
            if not gap["capabilities"].issubset(candidate["capabilityIds"]):
                continue
            compatible_gaps.add(gap_id)
        candidate["compatibleGapIds"] = compatible_gaps
        if not compatible_gaps:
            reasons.append("no_compatible_residual_gap")
        if reasons:
            rejected.append({"artifactRef": candidate["artifactRef"], "reasonCodes": sorted(reasons)})
        else:
            eligible.append(candidate)

    selected_dynamic = []
    while remaining:
        ranked = sorted(
            (
                (
                    -len(candidate["compatibleGapIds"].intersection(remaining)),
                    candidate["structuralCost"],
                    candidate["artifactRef"],
                    candidate,
                )
                for candidate in eligible
                if candidate["compatibleGapIds"].intersection(remaining)
            ),
            key=lambda item: item[:3],
        )
        if not ranked:
            break
        candidate = ranked[0][3]
        covered = sorted(candidate["compatibleGapIds"].intersection(remaining))
        selected_dynamic.append(
            {
                "artifactRef": candidate["artifactRef"],
                "digest": candidate["digest"],
                "artifactKind": candidate["artifactKind"],
                "coveredGapIds": covered,
                "componentRefs": candidate["componentRefs"],
                "validationEvidenceRefs": candidate["validationEvidenceRefs"],
                "operationEvidenceContractRef": candidate["operationEvidenceContractRef"],
                "validityWindowRef": candidate["validityWindowRef"],
                "expiryConditionRefs": candidate["expiryConditionRefs"],
                "invalidationConditionRefs": candidate["invalidationConditionRefs"],
                "fallbackRef": candidate["fallbackRef"],
                "topologyBearing": candidate["topologyBearing"],
            }
        )
        remaining.difference_update(covered)

    selected_refs = {item["artifactRef"] for item in selected_dynamic}
    for candidate in eligible:
        if candidate["artifactRef"] not in selected_refs:
            rejected.append(
                {"artifactRef": candidate["artifactRef"], "reasonCodes": ["not_selected_higher_structural_cost"]}
            )
    topology_selected = any(item["topologyBearing"] for item in selected_dynamic)
    receipt_pending = (
        resolution_stage == "post_operation_evaluation"
        and topology_selected
        and not native_receipt
    )
    if not gaps or (not selected_dynamic and not remaining):
        status = "no_dynamic_required"
    elif not remaining and not receipt_pending:
        status = "selected"
    else:
        status = "require_context"
    if not gaps or (not selected_dynamic and not remaining):
        candidate_disposition = "not_required"
        promotion_disposition = "not_applicable"
    elif remaining:
        candidate_disposition = "require_context"
        promotion_disposition = "blocked_uncovered_gap"
    else:
        candidate_disposition = "eligible_for_subject_operation"
        promotion_disposition = (
            "awaiting_native_topology_receipt"
            if topology_selected and not native_receipt
            else "eligible_for_owner_evaluation"
        )
    return {
        "kind": "dynamic-artifact-composition-resolution-decision/v1",
        "requestRevision": revision,
        "resolutionStage": resolution_stage,
        "selectedMode": mode,
        "status": status,
        "candidateDisposition": candidate_disposition,
        "promotionDisposition": promotion_disposition,
        "residualGapIds": sorted(gaps),
        "selectedReusableArtifactRefs": [item["artifactRef"] for item in selected_reusable],
        "selectedReusableArtifactBindings": selected_reusable,
        "selectedDynamicArtifacts": selected_dynamic,
        "remainingGapIds": sorted(remaining),
        "rejectedDynamicCandidates": sorted(rejected, key=lambda item: item["artifactRef"]),
        "dynamicCompositionEvaluationEligible": (
            status == "selected"
            and (
                not topology_selected
                or (
                    resolution_stage == "post_operation_evaluation"
                    and native_receipt
                )
            )
        ),
        "nativeTopologyEvidenceDisposition": (
            "separately_bound_not_inferred"
            if topology_selected and native_receipt
            else "awaiting_post_operation_receipt"
            if topology_selected
            else "not_required_not_claimed"
        ),
        "nativeTopologyReceiptBinding": (
            {"receiptRef": native_receipt_ref, "digest": native_receipt_digest}
            if (
                resolution_stage == "post_operation_evaluation"
                and native_receipt
                and topology_selected
            )
            else None
        ),
        "automaticPromotion": False,
        "authorityEffect": "none",
    }
