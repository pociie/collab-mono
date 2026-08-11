#!/usr/bin/env python3
"""Report-only validation for the phase runtime evidence policy packet."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any


KIND = "phase-runtime-evidence-policy/v1"
REQUIRED_SURFACES = {
    "sqlite_metadata_ledger",
    "artifact_store",
    "session_projection",
    "artifact_knowledge",
    "project_reference",
    "github_work_item",
    "plan_contract",
}
TRACKED_SURFACES = {"artifact_knowledge", "project_reference", "plan_contract"}
PUBLICATION_SURFACES = {"artifact_knowledge", "project_reference", "github_work_item"}
REQUIRED_RETENTION = {
    "decision_checkpoint_recovery_lineage": ("project_end", "project_lifetime+P1Y"),
    "contribution_validation_acceptance": ("project_end", "project_lifetime"),
    "task_dispatch_worker_lifecycle": ("settlement", "P1Y"),
    "operational_metric_event": ("observation_window_close", "P13M"),
    "terminal_transcript": ("settlement", "P30D"),
    "user_input_model_output": ("settlement", "P30D"),
    "session_projection_cache": ("settlement", "P7D"),
    "sanitized_knowledge": ("supersession_or_archive", "until_superseded_or_archived"),
    "prohibited_sensitive_or_authority_content": ("ingestion", "P0D"),
}
REQUIRED_INVALIDATION = {
    "policy_digest_changed",
    "policy_owner_changed",
    "classification_changed",
    "access_purpose_changed",
    "source_digest_changed",
    "target_digest_changed",
    "evidence_missing_or_expired",
    "legal_hold_state_changed",
    "governing_contract_changed",
    "publication_destination_changed",
}
REQUIRED_PROHIBITED = {
    "credentials",
    "secrets",
    "private_reasoning",
    "unredacted_tool_output",
    "replayable_authority",
}

Finding = tuple[str, str]


def objects_by_id(value: Any, field: str, findings: list[Finding]) -> dict[str, dict[str, Any]]:
    result: dict[str, dict[str, Any]] = {}
    if not isinstance(value, list):
        findings.append(("issue", f"{field} must be an array"))
        return result
    for index, item in enumerate(value):
        if not isinstance(item, dict) or not isinstance(item.get("id"), str):
            findings.append(("issue", f"{field}[{index}] requires an id"))
            continue
        item_id = item["id"]
        if item_id in result:
            findings.append(("issue", f"duplicate {field} id: {item_id}"))
        result[item_id] = item
    return result


def check_policy(packet: dict[str, Any]) -> list[Finding]:
    findings: list[Finding] = []
    if packet.get("kind") != KIND:
        findings.append(("issue", f"kind must be {KIND}"))
    if packet.get("authorityEffect") != "none":
        findings.append(("issue", "authorityEffect must be none"))
    if packet.get("canonicalRuntimeRoot") != ".collab/memory":
        findings.append(("issue", "canonicalRuntimeRoot must be .collab/memory"))

    owners = packet.get("owners") if isinstance(packet.get("owners"), dict) else {}
    for key in (
        "policyOwnerRef",
        "privacySecurityOwnerRef",
        "deletionOwnerRef",
        "legalHoldOwnerRef",
        "publicationOwnerRef",
    ):
        if owners.get(key) != "github:judangs":
            findings.append(("issue", f"owners.{key} must initially be github:judangs"))

    compatibility = packet.get("compatibilitySurface") if isinstance(packet.get("compatibilitySurface"), dict) else {}
    if compatibility != {
        "requestedRoot": ".collab/session",
        "mode": "disabled",
        "canonicalOutputRoot": ".collab/memory",
    }:
        findings.append(("issue", ".collab/session compatibility must remain disabled in the accepted baseline"))

    surfaces = objects_by_id(packet.get("storageSurfaces"), "storageSurfaces", findings)
    missing_surfaces = REQUIRED_SURFACES - set(surfaces)
    if missing_surfaces:
        findings.append(("issue", f"missing storage surfaces: {', '.join(sorted(missing_surfaces))}"))
    for surface_id in TRACKED_SURFACES:
        surface = surfaces.get(surface_id, {})
        if surface.get("tracked") is not True:
            findings.append(("issue", f"{surface_id} must be a tracked surface"))
        if "restricted" in surface.get("allowedClassifications", []):
            findings.append(("issue", f"{surface_id} cannot accept restricted content"))
    if surfaces.get("sqlite_metadata_ledger", {}).get("contentMode") != "metadata_only":
        findings.append(("issue", "SQLite responsibility must remain metadata_only"))
    if surfaces.get("artifact_store", {}).get("contentMode") != "approved_content_bytes":
        findings.append(("issue", "artifact store must own approved content bytes"))
    if surfaces.get("session_projection", {}).get("contentMode") != "rebuildable_projection":
        findings.append(("issue", "session projection must remain rebuildable"))

    roles = objects_by_id(packet.get("accessRoles"), "accessRoles", findings)
    for role_id in ("project_owner", "storage_operator", "independent_validator", "developer"):
        if role_id not in roles:
            findings.append(("issue", f"missing access role: {role_id}"))
    for role_id, role in roles.items():
        if role.get("accessReceiptRequired") is not True:
            findings.append(("issue", f"{role_id} access must require a receipt"))

    classes = objects_by_id(packet.get("evidenceClasses"), "evidenceClasses", findings)
    for class_id, expected in REQUIRED_RETENTION.items():
        item = classes.get(class_id)
        if item is None:
            findings.append(("issue", f"missing evidence class: {class_id}"))
            continue
        observed = (item.get("retentionTrigger"), item.get("retention"))
        if observed != expected:
            findings.append(("issue", f"{class_id} retention must be {expected[0]} / {expected[1]}"))
        primary_surface = item.get("primarySurfaceId")
        if item.get("handling") == "prohibited":
            if primary_surface != "none":
                findings.append(("issue", f"{class_id} must not name a storage surface"))
        elif primary_surface not in surfaces:
            findings.append(("issue", f"{class_id} cites missing primary surface: {primary_surface}"))
        missing_roles = set(item.get("accessRoleRefs", [])) - set(roles)
        if missing_roles:
            findings.append(("issue", f"{class_id} cites missing roles: {', '.join(sorted(missing_roles))}"))
        missing_publication = set(item.get("publicationSurfaceRefs", [])) - PUBLICATION_SURFACES
        if missing_publication:
            findings.append(("issue", f"{class_id} cites disallowed publication surfaces: {', '.join(sorted(missing_publication))}"))
    for class_id in ("terminal_transcript", "user_input_model_output", "session_projection_cache", "prohibited_sensitive_or_authority_content"):
        if classes.get(class_id, {}).get("publicationSurfaceRefs"):
            findings.append(("issue", f"{class_id} must not have a publication surface"))
    prohibited = classes.get("prohibited_sensitive_or_authority_content", {})
    if prohibited.get("handling") != "prohibited":
        findings.append(("issue", "prohibited content class must use prohibited handling"))

    deletion = packet.get("deletionPolicy") if isinstance(packet.get("deletionPolicy"), dict) else {}
    if deletion.get("automaticExpiry") is not True or deletion.get("appendOnlyReceiptRequired") is not True:
        findings.append(("issue", "expiry must be automatic and append an operation receipt"))
    if deletion.get("backupPurgeGrace") != "P30D":
        findings.append(("issue", "backup purge grace must be P30D"))
    if deletion.get("unknownBackupOutcome") != "block_completed_deletion":
        findings.append(("issue", "unknown backup outcome must block completed deletion"))
    hold = deletion.get("legalHold") if isinstance(deletion.get("legalHold"), dict) else {}
    for key in ("suspendsDeletion", "scopeRequired", "reasonRequired", "reviewAtRequired", "releaseReceiptRequired"):
        if hold.get(key) is not True:
            findings.append(("issue", f"deletionPolicy.legalHold.{key} must be true"))

    publication = packet.get("publicationPolicy") if isinstance(packet.get("publicationPolicy"), dict) else {}
    if set(publication.get("allowlistedSurfaces", [])) != PUBLICATION_SURFACES:
        findings.append(("issue", "publication allowlist must be artifact knowledge, project reference, and GitHub"))
    if publication.get("trackedRawContentProhibited") is not True:
        findings.append(("issue", "tracked raw content must be prohibited"))
    if publication.get("replayableAuthorityProhibited") is not True:
        findings.append(("issue", "replayable authority must be prohibited"))

    missing_invalidation = REQUIRED_INVALIDATION - set(packet.get("invalidationTriggers", []))
    if missing_invalidation:
        findings.append(("issue", f"missing invalidation triggers: {', '.join(sorted(missing_invalidation))}"))
    review = packet.get("review") if isinstance(packet.get("review"), dict) else {}
    if review.get("cadence") != "P180D":
        findings.append(("issue", "review cadence must be P180D"))
    if len(review.get("earlyTriggers", [])) < 5:
        findings.append(("issue", "review requires legal, security, adapter, schema, and publication triggers"))
    missing_prohibited = REQUIRED_PROHIBITED - set(packet.get("prohibitedContent", []))
    if missing_prohibited:
        findings.append(("issue", f"missing prohibited content: {', '.join(sorted(missing_prohibited))}"))
    return findings


def load(path: Path) -> dict[str, Any]:
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, dict):
        raise ValueError(f"{path} must contain a JSON object")
    return value


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()
    findings = check_policy(load(args.input))
    if args.format == "json":
        print(json.dumps({"kind": KIND, "findings": [{"severity": severity, "message": message} for severity, message in findings]}, indent=2))
    else:
        print(f"# Phase Runtime Evidence Policy Report\n\n- Issues: {sum(1 for severity, _ in findings if severity == 'issue')}\n- Warnings: {sum(1 for severity, _ in findings if severity == 'warning')}")
        for severity, message in findings:
            print(f"- **{severity}**: {message}")
    return 1 if args.strict and findings else 0


if __name__ == "__main__":
    raise SystemExit(main())
