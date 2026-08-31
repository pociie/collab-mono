"""Resolve a mode and evidence-bound execution-topology successor shape."""

import re

MODES = {
    "communication",
    "investigation",
    "single_task",
    "loop",
    "orchestration",
    "session_control",
}
TOPOLOGY_REQUIREMENTS = {"none", "architecture_only", "architecture_and_swarm"}
SHAPE_FIELDS = (
    "selectedMode",
    "topologyRequirement",
    "workflowPatternRef",
    "agentArchitectureRef",
    "agentSwarmRef",
    "coordinationPolicyRef",
)
QUALIFICATION_FIELDS = {
    "qualificationRevision",
    "architectureDescriptorDigest",
    "architectureQualificationReceiptDigest",
    "swarmDescriptorDigest",
    "swarmQualificationReceiptDigest",
    "operationCapabilityEvidenceDigests",
}
SHA256 = re.compile(r"^sha256:[a-f0-9]{64}$")


def _strings(value, name):
    if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
        raise ValueError(f"{name} must be an array of non-empty strings")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must not contain duplicates")
    return set(value)


def _optional_ref(value, name):
    if value is not None and (not isinstance(value, str) or not value):
        raise ValueError(f"{name} must be null or a non-empty string")
    return value


def _shape(value, name):
    if not isinstance(value, dict):
        raise ValueError(f"{name} must be an object")
    unknown = sorted(set(value) - set(SHAPE_FIELDS))
    if unknown:
        raise ValueError(f"{name} has unknown keys: {','.join(unknown)}")
    absent = [field for field in SHAPE_FIELDS if field not in value]
    if absent:
        raise ValueError(f"{name} missing required keys: {','.join(absent)}")
    mode = value["selectedMode"]
    requirement = value["topologyRequirement"]
    if mode not in MODES:
        raise ValueError(f"{name}.selectedMode must be a six-mode id")
    if requirement not in TOPOLOGY_REQUIREMENTS:
        raise ValueError(f"{name}.topologyRequirement is unsupported")
    return {
        "selectedMode": mode,
        "topologyRequirement": requirement,
        "workflowPatternRef": _optional_ref(value["workflowPatternRef"], f"{name}.workflowPatternRef"),
        "agentArchitectureRef": _optional_ref(value["agentArchitectureRef"], f"{name}.agentArchitectureRef"),
        "agentSwarmRef": _optional_ref(value["agentSwarmRef"], f"{name}.agentSwarmRef"),
        "coordinationPolicyRef": _optional_ref(value["coordinationPolicyRef"], f"{name}.coordinationPolicyRef"),
    }


def _shape_findings(shape, prefix):
    requirement = shape["topologyRequirement"]
    mode = shape["selectedMode"]
    refs = {
        "workflow": shape["workflowPatternRef"],
        "architecture": shape["agentArchitectureRef"],
        "swarm": shape["agentSwarmRef"],
        "coordination": shape["coordinationPolicyRef"],
    }
    findings = []
    if mode in {"communication", "session_control"} and requirement != "none":
        findings.append(f"{prefix}_mode_forbids_topology")
    if mode == "orchestration" and requirement != "architecture_and_swarm":
        findings.append(f"{prefix}_orchestration_requires_architecture_and_swarm")
    if mode == "investigation" and requirement == "architecture_and_swarm":
        findings.append(f"{prefix}_investigation_swarm_requires_orchestration_transition")
    if requirement == "none" and any(refs.values()):
        findings.append(f"{prefix}_unexpected_topology_ref")
    if requirement == "architecture_only":
        if not refs["workflow"] or not refs["architecture"] or not refs["coordination"]:
            findings.append(f"{prefix}_architecture_binding_incomplete")
        if refs["swarm"]:
            findings.append(f"{prefix}_unexpected_swarm_ref")
    if requirement == "architecture_and_swarm" and not all(refs.values()):
        findings.append(f"{prefix}_swarm_binding_incomplete")
    return findings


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
    normalized = {"qualificationRevision": revision}
    for field in (
        "architectureDescriptorDigest",
        "architectureQualificationReceiptDigest",
        "swarmDescriptorDigest",
        "swarmQualificationReceiptDigest",
    ):
        digest = value[field]
        if digest is not None and (not isinstance(digest, str) or not SHA256.fullmatch(digest)):
            raise ValueError(f"qualificationEvidence.{field} must be null or a sha256 digest")
        normalized[field] = digest
    operation_digests = value["operationCapabilityEvidenceDigests"]
    if not isinstance(operation_digests, list) or any(
        not isinstance(digest, str) or not SHA256.fullmatch(digest) for digest in operation_digests
    ):
        raise ValueError(
            "qualificationEvidence.operationCapabilityEvidenceDigests must be an array of sha256 digests"
        )
    if len(operation_digests) != len(set(operation_digests)):
        raise ValueError(
            "qualificationEvidence.operationCapabilityEvidenceDigests must not contain duplicates"
        )
    normalized["operationCapabilityEvidenceDigests"] = sorted(operation_digests)
    return normalized


def _qualification_findings(evidence, requirement, revision):
    architecture_complete = bool(
        evidence["architectureDescriptorDigest"]
        and evidence["architectureQualificationReceiptDigest"]
        and evidence["operationCapabilityEvidenceDigests"]
    )
    swarm_complete = bool(
        evidence["swarmDescriptorDigest"] and evidence["swarmQualificationReceiptDigest"]
    )
    findings = []
    if evidence["qualificationRevision"] != revision:
        findings.append("qualification_revision_mismatch")
    if requirement == "none" and (architecture_complete or swarm_complete):
        findings.append("unexpected_qualification_evidence")
    if requirement != "none" and not architecture_complete:
        findings.append("architecture_qualification_evidence_incomplete")
    if requirement == "architecture_only" and swarm_complete:
        findings.append("unexpected_swarm_qualification_evidence")
    if requirement == "architecture_and_swarm" and not swarm_complete:
        findings.append("swarm_qualification_evidence_incomplete")
    return findings


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    revision = payload.get("requestRevision")
    fingerprint = payload.get("triggerFingerprint")
    prior_fingerprint = payload.get("priorTriggerFingerprint")
    if not isinstance(revision, str) or not revision:
        raise ValueError("requestRevision must be a non-empty string")
    if not isinstance(fingerprint, str) or not fingerprint:
        raise ValueError("triggerFingerprint must be a non-empty string")
    if prior_fingerprint is not None and (not isinstance(prior_fingerprint, str) or not prior_fingerprint):
        raise ValueError("priorTriggerFingerprint must be null or non-empty")
    material_changes = sorted(_strings(payload.get("materialChanges"), "materialChanges"))
    allowed_targets = _strings(payload.get("allowedModeTransitionTargets"), "allowedModeTransitionTargets")
    current = _shape(payload.get("currentShape"), "currentShape")
    proposed = _shape(payload.get("proposedShape"), "proposedShape")
    qualification_evidence = _qualification_evidence(payload.get("qualificationEvidence"))
    preconditions = payload.get("transitionPreconditions")
    if not isinstance(preconditions, dict):
        raise ValueError("transitionPreconditions must be an object")
    prior_disposition = preconditions.get("priorShapeDisposition")
    if prior_disposition not in {"settled", "held", "explicitly_retained", "working"}:
        raise ValueError("priorShapeDisposition is unsupported")

    base = {
        "kind": "execution-shape-transition-decision/v1",
        "requestRevision": revision,
        "status": "no_change",
        "transition": None,
        "changedDimensions": [],
        "reasonCodes": [],
        "nextAlgorithmRef": None,
        "authorityEffect": "none",
    }
    if not material_changes or fingerprint == prior_fingerprint:
        return base

    changed_dimensions = [field for field in SHAPE_FIELDS if current[field] != proposed[field]]
    transition = {
        "from": current,
        "to": proposed,
        "materialChanges": material_changes,
        "triggerFingerprint": fingerprint,
    }
    reasons = _shape_findings(current, "current") + _shape_findings(proposed, "proposed")
    reasons.extend(
        _qualification_findings(
            qualification_evidence,
            proposed["topologyRequirement"],
            revision,
        )
    )
    if current["selectedMode"] != proposed["selectedMode"] and proposed["selectedMode"] not in allowed_targets:
        reasons.append("mode_transition_not_allowed")
    if not changed_dimensions:
        reasons.append("equivalent_shape_retry")
    if prior_disposition not in {"settled", "held", "explicitly_retained"}:
        reasons.append("prior_shape_not_disposed")
    for field, reason in (
        ("effectOwnerKnown", "effect_owner_unknown"),
        ("workflowRevisionStable", "workflow_revision_changed"),
        ("allResourcesClassified", "resources_unsettled"),
    ):
        if preconditions.get(field) is not True:
            reasons.append(reason)
    if proposed["topologyRequirement"] != "none" and preconditions.get("architectureCandidateQualified") is not True:
        reasons.append("architecture_candidate_unqualified")
    if proposed["topologyRequirement"] == "architecture_and_swarm" and preconditions.get("swarmCandidateQualified") is not True:
        reasons.append("swarm_candidate_unqualified")

    next_algorithm = None
    if not reasons and proposed["topologyRequirement"] == "architecture_and_swarm":
        next_algorithm = (
            "artifacts/loop-architecture/components/adaptive-execution-control/algorithms/"
            "topology-transition-and-work-reallocation/algorithm.json"
        )
    return {
        **base,
        "status": "hold" if reasons else "ready",
        "transition": transition,
        "changedDimensions": sorted(changed_dimensions),
        "reasonCodes": sorted(set(reasons)),
        "nextAlgorithmRef": next_algorithm,
    }
