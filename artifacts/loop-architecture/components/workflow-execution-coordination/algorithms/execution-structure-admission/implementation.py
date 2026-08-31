"""Admit one Workflow node only from a complete execution-structure bundle."""

from __future__ import annotations

import hashlib
import json


REQUIRED_DECISION_IDS = {
    "route-decision",
    "mode-reasoning-control-decision",
    "artifact-reuse-plan",
    "dynamic-artifact-composition-plan",
    "topology-requirement-decision",
    "reusable-agent-swarm-candidates",
    "selected-workflow-pattern",
    "agentic-architecture-decision",
    "topology-selection-decision",
    "subject-operation-scope-binding",
    "selected-agent-architecture",
    "selected-agent-swarm",
    "coordination-result",
    "coordination-plan",
    "swarm-agreement-decision",
    "role-context-projection",
    "workflow-orchestration-decision",
    "reassessment-decision",
    "topology-transition-decision",
    "execution-shape-transition-decision",
}
SHA256_LENGTH = 64


def _closed(value, fields, name):
    if not isinstance(value, dict) or set(value) != set(fields):
        raise ValueError(f"{name} must contain exactly {sorted(fields)}")
    return value


def _text(value, name, nullable=False):
    if nullable and value is None:
        return None
    if not isinstance(value, str) or not value:
        raise ValueError(f"{name} must be a non-empty string")
    return value


def _sha256(value, name, nullable=False):
    if nullable and value is None:
        return None
    if (
        not isinstance(value, str)
        or len(value) != SHA256_LENGTH
        or any(character not in "0123456789abcdef" for character in value)
    ):
        raise ValueError(f"{name} must be a lowercase sha256 digest")
    return value


def _digest(value):
    encoded = json.dumps(
        value, ensure_ascii=False, sort_keys=True, separators=(",", ":")
    ).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


def resolve(payload):
    payload = _closed(
        payload,
        {
            "workflowRef",
            "workflowRevision",
            "nodeId",
            "bindingScope",
            "topologyRequirement",
            "decisionBindings",
            "subjectOperationRequest",
            "controllerIntervention",
        },
        "payload",
    )
    workflow_ref = _text(payload["workflowRef"], "workflowRef")
    workflow_revision = _text(payload["workflowRevision"], "workflowRevision")
    node_id = _text(payload["nodeId"], "nodeId")
    if payload["bindingScope"] not in {"loop_operation", "subject_execution"}:
        raise ValueError("bindingScope is unsupported")
    topology_requirement = payload["topologyRequirement"]
    if topology_requirement not in {"none", "architecture_only", "architecture_and_swarm"}:
        raise ValueError("topologyRequirement is unsupported")

    bindings = payload["decisionBindings"]
    if not isinstance(bindings, dict):
        raise ValueError("decisionBindings must be an object")
    unexpected = sorted(set(bindings) - REQUIRED_DECISION_IDS)
    if unexpected:
        raise ValueError(f"decisionBindings contains unsupported ids {unexpected}")
    normalized = {}
    hold_reasons = []
    for decision_id, item in bindings.items():
        item = _closed(item, {"sha256", "status"}, f"decisionBindings.{decision_id}")
        if item["status"] not in {"ready", "not_required", "hold"}:
            raise ValueError(f"decisionBindings.{decision_id}.status is unsupported")
        normalized[decision_id] = {
            "sha256": _sha256(item["sha256"], f"decisionBindings.{decision_id}.sha256"),
            "status": item["status"],
        }
        if item["status"] == "hold":
            hold_reasons.append(f"decision_held:{decision_id}")

    missing = sorted(REQUIRED_DECISION_IDS - set(normalized))
    hold_reasons.extend(f"decision_missing:{decision_id}" for decision_id in missing)

    def require_status(decision_id, expected):
        actual = normalized.get(decision_id, {}).get("status")
        if actual is not None and actual != expected:
            hold_reasons.append(f"decision_status:{decision_id}:{expected}")

    require_status("subject-operation-scope-binding", "ready")
    if topology_requirement == "none":
        require_status("selected-agent-architecture", "not_required")
        require_status("selected-agent-swarm", "not_required")
        require_status("coordination-plan", "not_required")
        require_status("swarm-agreement-decision", "not_required")
        require_status("role-context-projection", "not_required")
    elif topology_requirement == "architecture_only":
        require_status("selected-agent-architecture", "ready")
        require_status("selected-agent-swarm", "not_required")
        require_status("coordination-plan", "ready")
        require_status("swarm-agreement-decision", "not_required")
        require_status("role-context-projection", "ready")
    else:
        for decision_id in [
            "selected-agent-architecture",
            "selected-agent-swarm",
            "coordination-plan",
            "swarm-agreement-decision",
            "role-context-projection",
        ]:
            require_status(decision_id, "ready")

    subject_request = _closed(
        payload["subjectOperationRequest"],
        {"status", "ref", "sha256"},
        "subjectOperationRequest",
    )
    if subject_request["status"] not in {"ready", "not_required", "hold"}:
        raise ValueError("subjectOperationRequest.status is unsupported")
    request_ref = _text(subject_request["ref"], "subjectOperationRequest.ref", nullable=True)
    request_digest = _sha256(
        subject_request["sha256"], "subjectOperationRequest.sha256", nullable=True
    )
    if topology_requirement == "none":
        if subject_request["status"] != "not_required" or request_ref is not None or request_digest is not None:
            hold_reasons.append("unexpected_subject_operation_request")
    elif subject_request["status"] != "ready" or request_ref is None or request_digest is None:
        hold_reasons.append("subject_operation_request_not_ready")

    intervention = _closed(
        payload["controllerIntervention"],
        {
            "status",
            "amendmentRef",
            "amendmentSha256",
            "baselineFingerprint",
            "candidateFingerprint",
            "independentValidationSha256",
            "roleAcknowledgementSha256s",
        },
        "controllerIntervention",
    )
    if intervention["status"] not in {"none", "admitted"}:
        raise ValueError("controllerIntervention.status is unsupported")
    acknowledgement_digests = intervention["roleAcknowledgementSha256s"]
    if not isinstance(acknowledgement_digests, list) or len(acknowledgement_digests) != len(set(acknowledgement_digests)):
        raise ValueError("roleAcknowledgementSha256s must be a unique array")
    for index, digest in enumerate(acknowledgement_digests):
        _sha256(digest, f"roleAcknowledgementSha256s[{index}]")
    nullable_fields = [
        ("amendmentRef", _text),
        ("amendmentSha256", _sha256),
        ("baselineFingerprint", _sha256),
        ("candidateFingerprint", _sha256),
        ("independentValidationSha256", _sha256),
    ]
    normalized_intervention = {}
    for field, validator in nullable_fields:
        normalized_intervention[field] = validator(
            intervention[field], f"controllerIntervention.{field}", nullable=True
        )
    if intervention["status"] == "none":
        if any(value is not None for value in normalized_intervention.values()) or acknowledgement_digests:
            hold_reasons.append("unexpected_controller_intervention_evidence")
    else:
        if any(value is None for value in normalized_intervention.values()):
            hold_reasons.append("controller_intervention_evidence_missing")
        if not acknowledgement_digests:
            hold_reasons.append("controller_intervention_acknowledgement_missing")
        if (
            normalized_intervention["baselineFingerprint"] is not None
            and normalized_intervention["baselineFingerprint"]
            == normalized_intervention["candidateFingerprint"]
        ):
            hold_reasons.append("unchanged_intervention_fingerprint")

    normalized_bindings = [
        {"id": decision_id, **normalized[decision_id]} for decision_id in sorted(normalized)
    ]
    return {
        "kind": "execution-structure-admission-decision/v1",
        "workflowRef": workflow_ref,
        "workflowRevision": workflow_revision,
        "nodeId": node_id,
        "bindingScope": payload["bindingScope"],
        "topologyRequirement": topology_requirement,
        "status": "hold" if hold_reasons else "ready",
        "decisionBundleSha256": _digest(normalized_bindings),
        "admittedDecisionIds": [item["id"] for item in normalized_bindings],
        "missingDecisionIds": missing,
        "subjectOperationRequestStatus": subject_request["status"],
        "controllerInterventionStatus": intervention["status"],
        "holdReasonCodes": sorted(set(hold_reasons)),
        "authorityEffect": "none",
    }
