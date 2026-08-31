#!/usr/bin/env python3
"""Reduce sanitized Harbor Codex authentication metadata before a trial."""

from __future__ import annotations


def _require(condition, message):
    if not condition:
        raise ValueError(message)


def _digest(value, name, nullable=False):
    if nullable and value is None:
        return None
    _require(
        isinstance(value, str)
        and value.startswith("sha256:")
        and len(value) == 71
        and all(char in "0123456789abcdef" for char in value[7:]),
        f"{name} must be a SHA-256 digest",
    )
    return value


def resolve(payload):
    fields = {
        "kind", "schemaVersion", "requestRevision", "harborVersion",
        "agentKind", "selectedMechanism", "openaiApiKeyState",
        "authJson", "initializationProbe", "environmentAuthRevisionDigest",
    }
    _require(isinstance(payload, dict) and set(payload) == fields, "request fields must be closed")
    _require(
        payload["kind"] == "harbor-codex-credential-preflight-request/v1"
        and payload["schemaVersion"] == 1,
        "request kind is unsupported",
    )
    _require(isinstance(payload["requestRevision"], str) and payload["requestRevision"], "requestRevision is required")
    _require(isinstance(payload["harborVersion"], str) and payload["harborVersion"], "harborVersion is required")
    _require(payload["agentKind"] == "codex", "only the Harbor Codex adapter is supported")
    mechanism = payload["selectedMechanism"]
    _require(mechanism in {"openai_api_key", "codex_auth_json"}, "selectedMechanism is unsupported")
    key_state = payload["openaiApiKeyState"]
    _require(key_state in {"missing", "empty", "nonempty"}, "openaiApiKeyState is unsupported")
    auth = payload["authJson"]
    _require(
        isinstance(auth, dict)
        and set(auth) == {"selectionSource", "fileState", "recognizedCredentialState"},
        "authJson fields must be closed",
    )
    _require(auth["selectionSource"] in {"not_selected", "explicit_path", "forced_default"}, "authJson selectionSource is unsupported")
    _require(auth["fileState"] in {"not_checked", "missing", "empty", "unreadable", "readable"}, "authJson fileState is unsupported")
    _require(auth["recognizedCredentialState"] in {"not_checked", "missing", "empty", "nonempty"}, "authJson credential state is unsupported")
    probe = payload["initializationProbe"]
    _require(
        isinstance(probe, dict) and set(probe) == {"status", "evidenceDigest"},
        "initializationProbe fields must be closed",
    )
    _require(probe["status"] in {"not_run", "passed", "failed"}, "initialization probe status is unsupported")
    probe_digest = _digest(probe["evidenceDigest"], "initializationProbe.evidenceDigest", nullable=True)
    _require((probe["status"] == "not_run") == (probe_digest is None), "initialization probe digest presence is inconsistent")
    environment_digest = _digest(payload["environmentAuthRevisionDigest"], "environmentAuthRevisionDigest")

    blocker_codes = []
    if mechanism == "openai_api_key" and key_state != "nonempty":
        blocker_codes.append(f"selected_openai_api_key_{key_state}")
    if mechanism == "codex_auth_json":
        if auth["selectionSource"] == "not_selected":
            blocker_codes.append("auth_json_mechanism_not_selected")
        if auth["fileState"] != "readable":
            blocker_codes.append(f"auth_json_file_{auth['fileState']}")
        if auth["recognizedCredentialState"] != "nonempty":
            blocker_codes.append(f"auth_json_credential_{auth['recognizedCredentialState']}")
    if probe["status"] == "failed":
        blocker_codes.append("inert_initialization_probe_failed")

    if blocker_codes:
        status, next_action = "hold", "repair_credential_mechanism"
    elif probe["status"] == "not_run":
        status, next_action = "require_context", "run_inert_initialization_probe"
        blocker_codes.append("inert_initialization_probe_required")
    else:
        status, next_action = "qualified", "admit_pre_execution_checkpoint"

    return {
        "kind": "harbor-codex-credential-preflight-decision/v1",
        "schemaVersion": 1,
        "requestRevision": payload["requestRevision"],
        "status": status,
        "selectedMechanism": mechanism,
        "blockerCodes": sorted(blocker_codes),
        "nextAction": next_action,
        "initializationProbeEvidenceDigest": probe_digest,
        "environmentAuthRevisionDigest": environment_digest,
        "credentialValueRetained": False,
        "modelTokenAdmissionEligible": status == "qualified",
        "authorityEffect": "none",
    }
