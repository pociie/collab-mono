"""Project one evidence-bound Workflow phase completion contract.

The projection is report-only.  It does not complete a phase or grant the
caller authority to execute one; it only turns a runtime-owned terminal and
checkpoint boundary into the exact four-field contract consumed by routing.
"""

from __future__ import annotations

import hashlib
import json


TERMINAL_EVIDENCE_KINDS = {
    "provider_execution_result",
    "deterministic_verifier_result",
    "reward_vector",
    "item_settlement",
}
CHECKPOINT_BOUNDARIES = {
    "item_settlement",
    "workflow_phase_settlement",
}


def _sha256(value, name):
    if (
        not isinstance(value, str)
        or len(value) != 71
        or not value.startswith("sha256:")
        or any(character not in "0123456789abcdef" for character in value[7:])
    ):
        raise ValueError(f"{name} must be a prefixed lowercase sha256 digest")
    return value


def _ref(value, name):
    if (
        not isinstance(value, str)
        or len(value) < 3
        or value.startswith("/")
        or "\\" in value
        or any(character.isspace() for character in value)
    ):
        raise ValueError(f"{name} must be an opaque portable ref")
    return value


def _strings(value, name, *, allowed=None):
    if not isinstance(value, list) or not value:
        raise ValueError(f"{name} must be a non-empty array")
    if any(not isinstance(item, str) or not item for item in value):
        raise ValueError(f"{name} must contain non-empty strings")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must not contain duplicates")
    if allowed is not None and any(item not in allowed for item in value):
        raise ValueError(f"{name} contains an unsupported value")
    return sorted(value)


def _digest(value):
    encoded = json.dumps(
        value, ensure_ascii=False, sort_keys=True, separators=(",", ":")
    ).encode("utf-8")
    return "sha256:" + hashlib.sha256(encoded).hexdigest()


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    expected = {
        "contractRef",
        "workflowRef",
        "workflowRevision",
        "terminalNodeId",
        "terminalEvidenceKinds",
        "checkpointBoundary",
        "sourceBindings",
        "authorityEffect",
    }
    if set(payload) != expected:
        raise ValueError("payload must contain the exact completion projection fields")
    if payload.get("authorityEffect") != "none":
        raise ValueError("phase completion projection must be authority-neutral")

    contract_ref = _ref(payload.get("contractRef"), "contractRef")
    workflow_ref = _ref(payload.get("workflowRef"), "workflowRef")
    workflow_revision = payload.get("workflowRevision")
    terminal_node_id = payload.get("terminalNodeId")
    if not isinstance(workflow_revision, str) or not workflow_revision:
        raise ValueError("workflowRevision must be a non-empty string")
    if not isinstance(terminal_node_id, str) or not terminal_node_id:
        raise ValueError("terminalNodeId must be a non-empty string")
    evidence_kinds = _strings(
        payload.get("terminalEvidenceKinds"),
        "terminalEvidenceKinds",
        allowed=TERMINAL_EVIDENCE_KINDS,
    )
    if "item_settlement" not in evidence_kinds:
        raise ValueError("terminalEvidenceKinds must include item_settlement")
    checkpoint_boundary = payload.get("checkpointBoundary")
    if checkpoint_boundary not in CHECKPOINT_BOUNDARIES:
        raise ValueError("checkpointBoundary is unsupported")

    raw_bindings = payload.get("sourceBindings")
    if not isinstance(raw_bindings, list) or not raw_bindings:
        raise ValueError("sourceBindings must be a non-empty array")
    bindings = []
    seen = set()
    for index, binding in enumerate(raw_bindings):
        if not isinstance(binding, dict) or set(binding) != {"ref", "sha256"}:
            raise ValueError(f"sourceBindings[{index}] must contain ref and sha256")
        ref = _ref(binding.get("ref"), f"sourceBindings[{index}].ref")
        if ref in seen:
            raise ValueError("sourceBindings must not contain duplicate refs")
        seen.add(ref)
        bindings.append(
            {
                "ref": ref,
                "sha256": _sha256(
                    binding.get("sha256"), f"sourceBindings[{index}].sha256"
                ),
            }
        )
    bindings.sort(key=lambda item: item["ref"])

    contract = {
        "workflowRef": workflow_ref,
        "workflowRevision": workflow_revision,
        "terminalNodeId": terminal_node_id,
        "terminalEvidenceKinds": evidence_kinds,
        "checkpointBoundary": checkpoint_boundary,
        "sourceBindings": bindings,
        "authorityEffect": "none",
    }
    contract_digest = _digest(contract)
    return {
        "kind": "phase-completion-contract-decision/v1",
        "status": "ready",
        "contractRef": contract_ref,
        "contractDigest": contract_digest,
        "stopConditionRef": contract_ref + "#stop-condition",
        "checkpointPolicyRef": contract_ref + "#checkpoint-policy",
        "workflowRef": workflow_ref,
        "workflowRevision": workflow_revision,
        "terminalNodeId": terminal_node_id,
        "terminalEvidenceKinds": evidence_kinds,
        "checkpointBoundary": checkpoint_boundary,
        "sourceBindings": bindings,
        "authorityEffect": "none",
    }
