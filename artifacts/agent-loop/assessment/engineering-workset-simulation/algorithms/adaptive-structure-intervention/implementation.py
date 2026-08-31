#!/usr/bin/env python3
"""Resolve one bounded run-private structural intervention."""

from __future__ import annotations

import re


DIGEST_RE = re.compile(r"^sha256:[0-9a-f]{64}$")
MODES = {"communication", "investigation", "single_task", "loop", "orchestration", "session_control"}
TOPOLOGIES = {"none", "architecture_only", "architecture_and_swarm"}
GAP_CLASSES = {
    "component_responsibility_gap", "ambiguous_representation", "communication_gap",
    "coordination_gap", "operation_capability_gap", "environment_gap", "algorithm_gap",
    "settlement_gap",
}
CONTROL_KINDS = {
    "component_responsibility_gap": {"workflow_binding", "topology_overlay", "algorithm_candidate"},
    "ambiguous_representation": {"communication_contract", "managed_file_binding", "workflow_binding", "topology_overlay"},
    "communication_gap": {"communication_contract", "managed_file_binding"},
    "coordination_gap": {"communication_contract", "workflow_binding", "topology_overlay"},
    "operation_capability_gap": {"managed_file_binding", "environment_adapter"},
    "environment_gap": {"environment_adapter"},
    "algorithm_gap": {"algorithm_candidate"},
    "settlement_gap": {"communication_contract", "managed_file_binding", "environment_adapter"},
}


class ContractError(ValueError):
    pass


def _require(condition, message):
    if not condition:
        raise ContractError(message)


def _closed(value, fields, path):
    _require(isinstance(value, dict) and set(value) == fields, f"{path} fields must be closed")
    return value


def _strings(value, path):
    _require(isinstance(value, list), f"{path} must be an array")
    _require(all(isinstance(item, str) and item for item in value), f"{path} items must be strings")
    _require(len(value) == len(set(value)), f"{path} items must be unique")
    return set(value)


def _digest(value, path, nullable=False):
    if nullable and value is None:
        return None
    _require(isinstance(value, str) and DIGEST_RE.fullmatch(value), f"{path} must be sha256")
    return value


def _ref(value, path, nullable=False):
    if nullable and value is None:
        return None
    _require(isinstance(value, str) and value and not value.startswith("/") and ".." not in value, f"{path} must be portable")
    return value


def resolve(payload):
    value = _closed(payload, {"kind", "schemaVersion", "requestRevision", "subject", "controller", "gap", "candidate", "resume"}, "request")
    _require(value["kind"] == "engineering-workset-structure-intervention-request/v1", "kind is unsupported")
    _require(value["schemaVersion"] == 1, "schemaVersion must be 1")
    _require(isinstance(value["requestRevision"], str) and value["requestRevision"], "requestRevision is required")

    subject = _closed(value["subject"], {"matrixUnitId", "mode", "workflowPatternId", "agentArchitectureRef", "agentSwarmRef", "topologyRequirement", "identityDigest"}, "subject")
    _require(isinstance(subject["matrixUnitId"], str) and subject["matrixUnitId"], "subject.matrixUnitId is required")
    _require(subject["mode"] in MODES, "subject.mode is unsupported")
    _ref(subject["workflowPatternId"], "subject.workflowPatternId", True)
    _ref(subject["agentArchitectureRef"], "subject.agentArchitectureRef", True)
    _ref(subject["agentSwarmRef"], "subject.agentSwarmRef", True)
    _require(subject["topologyRequirement"] in TOPOLOGIES, "subject.topologyRequirement is unsupported")
    subject_digest = _digest(subject["identityDigest"], "subject.identityDigest")

    controller = _closed(value["controller"], {"agentArchitectureRef", "identityDigest", "privateReasoningAccess"}, "controller")
    _ref(controller["agentArchitectureRef"], "controller.agentArchitectureRef")
    controller_digest = _digest(controller["identityDigest"], "controller.identityDigest")
    _require(controller["privateReasoningAccess"] is False, "controller.privateReasoningAccess must be false")
    _require(subject_digest != controller_digest, "controller and subject topology identities must differ")

    gap = _closed(value["gap"], {"observed", "classes", "nativeOwnerRefs", "evidenceRefs", "dissentRefs"}, "gap")
    _require(isinstance(gap["observed"], bool), "gap.observed must be boolean")
    gap_classes = _strings(gap["classes"], "gap.classes")
    _require(gap_classes.issubset(GAP_CLASSES), "gap.classes contains unsupported value")
    owners = _strings(gap["nativeOwnerRefs"], "gap.nativeOwnerRefs")
    evidence = _strings(gap["evidenceRefs"], "gap.evidenceRefs")
    _strings(gap["dissentRefs"], "gap.dissentRefs")
    for index, item in enumerate(sorted(owners)):
        _ref(item, f"gap.nativeOwnerRefs[{index}]")
    _require(gap["observed"] == bool(gap_classes), "gap observation and classes must agree")
    if gap["observed"]:
        _require(bool(owners) and bool(evidence), "observed gap requires owners and evidence")

    candidate = _closed(value["candidate"], {"status", "interventionKind", "targetGapClasses", "ref", "digest", "sourceScope", "managedFileRefs", "changedRepresentationKinds", "validatorState", "validatorEvidenceRefs"}, "candidate")
    _require(candidate["status"] in {"absent", "proposed"}, "candidate.status is unsupported")
    intervention_kind = candidate["interventionKind"]
    target_gap_classes = _strings(candidate["targetGapClasses"], "candidate.targetGapClasses")
    _require(target_gap_classes.issubset(gap_classes), "candidate target gaps must be observed")
    managed_refs = _strings(candidate["managedFileRefs"], "candidate.managedFileRefs")
    changed_kinds = _strings(candidate["changedRepresentationKinds"], "candidate.changedRepresentationKinds")
    validator_refs = _strings(candidate["validatorEvidenceRefs"], "candidate.validatorEvidenceRefs")
    _require(candidate["validatorState"] in {"not_run", "passed", "failed", "unknown"}, "candidate.validatorState is unsupported")

    if candidate["status"] == "absent":
        _require(intervention_kind == "none" and not target_gap_classes, "absent candidate cannot select an intervention")
        _require(candidate["ref"] is None and candidate["digest"] is None and candidate["sourceScope"] == "none", "absent candidate cannot have identity")
        _require(not managed_refs and not changed_kinds and candidate["validatorState"] == "not_run" and not validator_refs, "absent candidate cannot have operation or validation evidence")
        candidate_ref = candidate_digest = None
    else:
        _require(intervention_kind != "none" and target_gap_classes, "proposed candidate requires a targeted intervention")
        _require(candidate["sourceScope"] == "run_private", "candidate must remain run_private")
        candidate_ref = _ref(candidate["ref"], "candidate.ref")
        candidate_digest = _digest(candidate["digest"], "candidate.digest")
        _require(bool(changed_kinds), "proposed candidate requires changed representations")
        for gap_class in target_gap_classes:
            _require(intervention_kind in CONTROL_KINDS[gap_class], "intervention kind is incompatible with targeted gap")
        if candidate["validatorState"] == "passed":
            _require(bool(validator_refs), "passed validator requires evidence")

    resume = _closed(value["resume"], {"baselineFingerprint", "candidateFingerprint", "priorRejectedFingerprints", "interventionsUsed", "maxInterventions"}, "resume")
    baseline = _digest(resume["baselineFingerprint"], "resume.baselineFingerprint")
    candidate_fingerprint = _digest(resume["candidateFingerprint"], "resume.candidateFingerprint", True)
    rejected = _strings(resume["priorRejectedFingerprints"], "resume.priorRejectedFingerprints")
    for index, item in enumerate(sorted(rejected)):
        _digest(item, f"resume.priorRejectedFingerprints[{index}]")
    used = resume["interventionsUsed"]
    maximum = resume["maxInterventions"]
    _require(isinstance(used, int) and not isinstance(used, bool) and used >= 0, "resume.interventionsUsed is invalid")
    _require(isinstance(maximum, int) and not isinstance(maximum, bool) and maximum >= 0 and used <= maximum, "resume.maxInterventions is invalid")
    if candidate["status"] == "proposed":
        _require(candidate_fingerprint is not None, "proposed candidate requires candidate fingerprint")
    else:
        _require(candidate_fingerprint is None, "absent candidate cannot have candidate fingerprint")

    diagnostic_codes = []
    remaining = sorted(gap_classes - target_gap_classes)
    status = "continue_subject"
    next_action = "continue_subject"
    if not gap["observed"]:
        pass
    elif used >= maximum:
        status, next_action = "stop_budget", "stop"
        diagnostic_codes.append("intervention_budget_exhausted")
    elif candidate["status"] == "absent":
        status, next_action = "propose_run_private", "create_run_private_candidate"
        diagnostic_codes.append("run_private_structure_intervention_required")
    elif candidate_fingerprint == baseline or candidate_fingerprint in rejected:
        status, next_action = "stop_unchanged", "stop"
        diagnostic_codes.append("unchanged_or_rejected_candidate_fingerprint")
    elif candidate["validatorState"] == "not_run":
        status, next_action = "validate_candidate", "independent_validation"
        diagnostic_codes.append("independent_validation_required")
    elif candidate["validatorState"] == "unknown":
        status, next_action = "require_context", "request_context"
        diagnostic_codes.append("candidate_validation_unknown")
    elif candidate["validatorState"] == "failed":
        status, next_action = "hold", "hold_for_owner"
        diagnostic_codes.append("candidate_validation_failed")
    else:
        status, next_action = "resume_changed", "resume_subject_workset"
        diagnostic_codes.append("changed_run_private_candidate_validated")
        if remaining:
            diagnostic_codes.append("unresolved_gap_classes_preserved")

    return {
        "kind": "engineering-workset-structure-intervention-decision/v1",
        "schemaVersion": 1,
        "requestRevision": value["requestRevision"],
        "matrixUnitId": subject["matrixUnitId"],
        "status": status,
        "nextAction": next_action,
        "interventionKind": intervention_kind,
        "targetGapClasses": sorted(target_gap_classes),
        "remainingGapClasses": remaining,
        "nativeOwnerRefs": sorted(owners),
        "candidateRef": candidate_ref,
        "candidateDigest": candidate_digest,
        "candidateFingerprint": candidate_fingerprint,
        "managedFileRefs": sorted(managed_refs),
        "diagnosticCodes": sorted(diagnostic_codes),
        "controllerTopologySeparate": True,
        "subjectTopologyPreserved": True,
        "subjectAutonomyPreserved": True,
        "trackedSourceMutationAllowed": False,
        "privateReasoningRequired": False,
        "authorityEffect": "none",
    }
