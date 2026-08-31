#!/usr/bin/env python3
"""Qualify one Harbor task-image platform path before provider admission."""

from __future__ import annotations


def _require(condition, message):
    if not condition:
        raise ValueError(message)


def _digest(value, name, nullable=False):
    if nullable and value is None:
        return None
    _require(
        isinstance(value, str) and value.startswith("sha256:") and len(value) == 71
        and all(char in "0123456789abcdef" for char in value[7:]),
        f"{name} must be a SHA-256 digest",
    )
    return value


def resolve(payload):
    fields = {
        "kind", "schemaVersion", "requestRevision", "imageDigest",
        "manifestInspection", "hostPlatform", "targetPlatform", "executionPath",
    }
    _require(isinstance(payload, dict) and set(payload) == fields, "request fields must be closed")
    _require(
        payload["kind"] == "harbor-environment-platform-preflight-request/v1"
        and payload["schemaVersion"] == 1,
        "request kind is unsupported",
    )
    _require(isinstance(payload["requestRevision"], str) and payload["requestRevision"], "requestRevision is required")
    image_digest = _digest(payload["imageDigest"], "imageDigest")
    for field in ["hostPlatform", "targetPlatform"]:
        _require(
            isinstance(payload[field], str) and "/" in payload[field] and not payload[field].startswith("/"),
            f"{field} must be an os/architecture platform",
        )

    inspection = payload["manifestInspection"]
    _require(
        isinstance(inspection, dict)
        and set(inspection) == {"status", "platforms", "evidenceDigest"},
        "manifestInspection fields must be closed",
    )
    _require(inspection["status"] in {"complete", "unavailable", "failed"}, "manifest inspection status is unsupported")
    platforms = inspection["platforms"]
    _require(
        isinstance(platforms, list) and len(platforms) == len(set(platforms))
        and all(isinstance(item, str) and "/" in item for item in platforms),
        "manifest platforms are invalid",
    )
    inspection_digest = _digest(inspection["evidenceDigest"], "manifestInspection.evidenceDigest", nullable=True)
    _require((inspection["status"] == "complete") == (inspection_digest is not None), "manifest evidence presence is inconsistent")

    path = payload["executionPath"]
    _require(
        isinstance(path, dict)
        and set(path) == {"mode", "emulatorState", "qualificationEvidenceDigest"},
        "executionPath fields must be closed",
    )
    _require(path["mode"] in {"native", "emulated"}, "execution path mode is unsupported")
    _require(path["emulatorState"] in {"not_required", "qualified", "unavailable"}, "emulatorState is unsupported")
    emulator_digest = _digest(path["qualificationEvidenceDigest"], "executionPath.qualificationEvidenceDigest", nullable=True)
    if path["emulatorState"] == "qualified":
        _require(emulator_digest is not None, "qualified emulator requires evidence")
    else:
        _require(emulator_digest is None, "non-qualified emulator cannot carry qualification evidence")

    blockers = []
    if inspection["status"] != "complete":
        status, next_action = "require_context", "inspect_image_manifest"
        blockers.append(f"image_manifest_inspection_{inspection['status']}")
    elif payload["targetPlatform"] not in platforms:
        status, next_action = "hold", "select_compatible_image_or_target"
        blockers.append("target_platform_missing_from_image_manifest")
    elif payload["hostPlatform"] == payload["targetPlatform"]:
        if path["mode"] != "native" or path["emulatorState"] != "not_required":
            status, next_action = "hold", "select_native_execution_path"
            blockers.append("native_platform_path_misconfigured")
        else:
            status, next_action = "qualified", "admit_provider_environment_build"
    elif path["mode"] != "emulated" or path["emulatorState"] != "qualified":
        status, next_action = "hold", "qualify_cross_platform_emulation"
        blockers.append("cross_platform_emulation_unqualified")
    else:
        status, next_action = "qualified", "admit_provider_environment_build"

    return {
        "kind": "harbor-environment-platform-preflight-decision/v1",
        "schemaVersion": 1,
        "requestRevision": payload["requestRevision"],
        "status": status,
        "imageDigest": image_digest,
        "hostPlatform": payload["hostPlatform"],
        "targetPlatform": payload["targetPlatform"],
        "effectiveExecutionPath": path["mode"] if status == "qualified" else None,
        "blockerCodes": sorted(blockers),
        "nextAction": next_action,
        "manifestEvidenceDigest": inspection_digest,
        "emulationQualificationEvidenceDigest": emulator_digest,
        "providerAdmissionEligible": status == "qualified",
        "authorityEffect": "none",
    }
