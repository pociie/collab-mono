#!/usr/bin/env python3
"""Report-only validation for the phase runtime evidence policy packet."""

from __future__ import annotations

import argparse
import json
import re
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
REQUIRED_ROLES = {
    "project_owner",
    "storage_operator",
    "independent_validator",
    "developer",
    "restricted_content_reviewer",
}
TRACKED_SURFACES = {"artifact_knowledge", "project_reference", "plan_contract"}
PUBLICATION_SURFACES = {"artifact_knowledge", "project_reference", "github_work_item"}
REQUIRED_SURFACE_BINDINGS = {
    "sqlite_metadata_ledger": (
        ".collab/memory/session.db",
        "metadata_only",
        False,
        True,
        {"internal", "restricted"},
    ),
    "artifact_store": (
        "artifact-store:approved",
        "approved_content_bytes",
        False,
        True,
        {"internal", "restricted"},
    ),
    "session_projection": (
        ".collab/memory/sessions/<session-id>",
        "rebuildable_projection",
        False,
        True,
        {"internal", "restricted"},
    ),
    "artifact_knowledge": (
        "artifacts/knowledge",
        "sanitized_cross_loop_knowledge",
        True,
        False,
        {"public", "internal"},
    ),
    "project_reference": (
        "docs/reference",
        "sanitized_project_knowledge",
        True,
        False,
        {"public", "internal"},
    ),
    "github_work_item": (
        None,
        "sanitized_work_item_summary",
        False,
        True,
        {"public", "internal"},
    ),
    "plan_contract": ("docs/plan", "plan_contract", True, False, {"public", "internal"}),
}
ALLOWED_PUBLICATION_CONTENT = {
    "sanitized_summary",
    "digest",
    "provenance",
    "limitation",
    "non_replayable_decision_ref",
}
REQUIRED_PROMOTION_BINDINGS = {
    "policyDigest",
    "classification",
    "accessPurpose",
    "sourceDigest",
    "targetDigest",
    "governingContractDigest",
    "legalHoldState",
    "publicationDestination",
}
REQUIRED_RETENTION = {
    "decision_checkpoint_recovery_lineage": ("project_end", "project_lifetime+P1Y"),
    "contribution_validation_acceptance": ("project_end", "project_lifetime"),
    "task_dispatch_worker_lifecycle": ("settlement", "P1Y"),
    "operational_metric_event": ("observation_window_close", "P13M"),
    "terminal_transcript": ("settlement", "P30D"),
    "user_input_model_output": ("settlement", "P30D"),
    "session_projection_cache": ("settlement", "P7D"),
    "sanitized_cross_loop_knowledge": ("supersession_or_archive", "until_superseded_or_archived"),
    "sanitized_project_reference": ("supersession_or_archive", "until_superseded_or_archived"),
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
REQUIRED_REVIEW_TRIGGERS = {
    "law_changed",
    "security_posture_changed",
    "storage_adapter_changed",
    "runtime_schema_changed",
    "publication_boundary_changed",
}
REQUIRED_HANDLING = {
    "decision_checkpoint_recovery_lineage": ("metadata_only", "internal", "sqlite_metadata_ledger"),
    "contribution_validation_acceptance": ("metadata_only", "internal", "sqlite_metadata_ledger"),
    "task_dispatch_worker_lifecycle": ("metadata_only", "internal", "sqlite_metadata_ledger"),
    "operational_metric_event": ("metadata_only", "internal", "sqlite_metadata_ledger"),
    "terminal_transcript": ("approved_encrypted_content", "restricted", "artifact_store"),
    "user_input_model_output": ("approved_encrypted_content", "restricted", "artifact_store"),
    "session_projection_cache": ("rebuildable_projection", "restricted", "session_projection"),
    "sanitized_cross_loop_knowledge": ("sanitized_tracked_knowledge", "internal", "artifact_knowledge"),
    "sanitized_project_reference": ("sanitized_tracked_knowledge", "internal", "project_reference"),
    "prohibited_sensitive_or_authority_content": ("prohibited", "prohibited", "none"),
}
REQUIRED_PUBLICATION_BY_CLASS = {
    "sanitized_cross_loop_knowledge": {"artifact_knowledge", "github_work_item"},
    "sanitized_project_reference": {"project_reference", "github_work_item"},
}

Finding = tuple[str, str]


def _schema_target(root: dict[str, Any], reference: str) -> dict[str, Any]:
    value: Any = root
    for part in reference.removeprefix("#/").split("/"):
        value = value[part]
    return value


def validate_schema(root: dict[str, Any], schema: dict[str, Any], value: Any, location: str = "$") -> list[Finding]:
    """Apply the adjacent schema without adding a third-party runtime dependency."""
    findings: list[Finding] = []
    if "$ref" in schema:
        return validate_schema(root, _schema_target(root, schema["$ref"]), value, location)
    for child in schema.get("allOf", []):
        findings.extend(validate_schema(root, child, value, location))
    if "oneOf" in schema:
        matches = sum(
            not validate_schema(root, child, value, location)
            for child in schema["oneOf"]
        )
        if matches != 1:
            findings.append(("issue", f"schema {location} must match exactly one allowed binding"))
    if "const" in schema and value != schema["const"]:
        findings.append(("issue", f"schema {location} must equal {schema['const']!r}"))
    if "enum" in schema and value not in schema["enum"]:
        findings.append(("issue", f"schema {location} has a disallowed value"))
    schema_type = schema.get("type")
    valid_type = {
        "object": isinstance(value, dict),
        "array": isinstance(value, list),
        "string": isinstance(value, str),
        "boolean": isinstance(value, bool),
        "integer": isinstance(value, int) and not isinstance(value, bool),
    }.get(schema_type, True)
    if not valid_type:
        findings.append(("issue", f"schema {location} must be {schema_type}"))
        return findings
    if schema_type == "object":
        for key in schema.get("required", []):
            if key not in value:
                findings.append(("issue", f"schema {location} is missing {key}"))
        properties = schema.get("properties", {})
        if schema.get("additionalProperties") is False:
            for key in value:
                if key not in properties:
                    findings.append(("issue", f"schema {location} has extra property {key}"))
        for key, child in properties.items():
            if key in value:
                findings.extend(validate_schema(root, child, value[key], f"{location}.{key}"))
    elif schema_type == "array":
        if len(value) < schema.get("minItems", 0):
            findings.append(("issue", f"schema {location} has too few items"))
        if schema.get("uniqueItems") and len({json.dumps(item, sort_keys=True) for item in value}) != len(value):
            findings.append(("issue", f"schema {location} requires unique items"))
        for index, item in enumerate(value):
            findings.extend(validate_schema(root, schema.get("items", {}), item, f"{location}[{index}]"))
    elif schema_type == "string":
        if len(value) < schema.get("minLength", 0):
            findings.append(("issue", f"schema {location} is too short"))
        if schema.get("pattern") and re.search(schema["pattern"], value) is None:
            findings.append(("issue", f"schema {location} does not match its pattern"))
    return findings


def schema_findings(packet: dict[str, Any]) -> list[Finding]:
    schema_path = Path(__file__).resolve().parents[1] / "schemas" / "phase-runtime-evidence-policy.schema.json"
    schema = json.loads(schema_path.read_text(encoding="utf-8"))
    return validate_schema(schema, schema, packet)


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
    findings: list[Finding] = schema_findings(packet)
    if packet.get("kind") != KIND:
        findings.append(("issue", f"kind must be {KIND}"))
    if packet.get("authorityEffect") != "none":
        findings.append(("issue", "authorityEffect must be none"))
    if packet.get("canonicalRuntimeRoot") != ".collab/memory":
        findings.append(("issue", "canonicalRuntimeRoot must be .collab/memory"))
    if packet.get("policyId") != "policy:phase-runtime-evidence-retention/v1":
        findings.append(("issue", "policyId must identify the phase runtime evidence policy"))
    decision_ref = packet.get("decisionRef")
    if not isinstance(decision_ref, str) or not decision_ref.startswith(("decision:", "github:", "policy:")):
        findings.append(("issue", "decisionRef must bind an explicit portable decision artifact"))

    owners = packet.get("owners") if isinstance(packet.get("owners"), dict) else {}
    for key in (
        "policyOwnerRef",
        "privacySecurityOwnerRef",
        "deletionOwnerRef",
        "legalHoldOwnerRef",
        "publicationOwnerRef",
    ):
        owner_ref = owners.get(key)
        if not isinstance(owner_ref, str) or not owner_ref.strip():
            findings.append(("issue", f"owners.{key} must bind an explicit owner reference"))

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
    if set(surfaces) != REQUIRED_SURFACES:
        findings.append(("issue", "storage surfaces must match the approved responsibility map exactly"))
    for surface_id, expected in REQUIRED_SURFACE_BINDINGS.items():
        surface = surfaces.get(surface_id, {})
        locator = surface.get("locator")
        expected_locator = expected[0]
        locator_matches = (
            isinstance(locator, str)
            and re.fullmatch(r"github:[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", locator) is not None
            if surface_id == "github_work_item"
            else locator == expected_locator
        )
        observed_rest = (
            surface.get("contentMode"),
            surface.get("tracked"),
            surface.get("mutable"),
            set(surface.get("allowedClassifications", [])),
        )
        if not locator_matches or observed_rest != expected[1:]:
            findings.append(("issue", f"{surface_id} storage binding must remain {expected}"))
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
    expected_tracked_modes = {
        "artifact_knowledge": "sanitized_cross_loop_knowledge",
        "project_reference": "sanitized_project_knowledge",
        "plan_contract": "plan_contract",
    }
    for surface_id, content_mode in expected_tracked_modes.items():
        surface = surfaces.get(surface_id, {})
        if surface.get("contentMode") != content_mode or surface.get("mutable") is not False:
            findings.append(("issue", f"{surface_id} must remain immutable {content_mode}"))

    roles = objects_by_id(packet.get("accessRoles"), "accessRoles", findings)
    for role_id in REQUIRED_ROLES:
        if role_id not in roles:
            findings.append(("issue", f"missing access role: {role_id}"))
    if set(roles) != REQUIRED_ROLES:
        findings.append(("issue", "access roles must match the approved role set exactly"))
    for role_id, role in roles.items():
        if role.get("accessReceiptRequired") is not True:
            findings.append(("issue", f"{role_id} access must require a receipt"))
        if role.get("purposeBoundApprovalRequired") is not True:
            findings.append(("issue", f"{role_id} access must require purpose-bound approval"))

    classes = objects_by_id(packet.get("evidenceClasses"), "evidenceClasses", findings)
    if set(classes) != set(REQUIRED_RETENTION):
        findings.append(("issue", "evidence classes must match the approved classification set exactly"))
    for class_id, expected in REQUIRED_RETENTION.items():
        item = classes.get(class_id)
        if item is None:
            findings.append(("issue", f"missing evidence class: {class_id}"))
            continue
        observed = (item.get("retentionTrigger"), item.get("retention"))
        if observed != expected:
            findings.append(("issue", f"{class_id} retention must be {expected[0]} / {expected[1]}"))
        expected_handling = REQUIRED_HANDLING[class_id]
        observed_handling = (item.get("handling"), item.get("classification"), item.get("primarySurfaceId"))
        if observed_handling != expected_handling:
            findings.append(("issue", f"{class_id} handling/classification/primary surface must be {expected_handling}"))
        if set(item.get("promotionBindingRequirements", [])) != REQUIRED_PROMOTION_BINDINGS:
            findings.append(("issue", f"{class_id} must fail closed on every promotion binding"))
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
    for class_id, expected_surfaces in REQUIRED_PUBLICATION_BY_CLASS.items():
        if set(classes.get(class_id, {}).get("publicationSurfaceRefs", [])) != expected_surfaces:
            findings.append(("issue", f"{class_id} must publish only through its own knowledge adapter and GitHub summary"))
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
    if set(deletion.get("primaryDeletionReceiptOutcomes", [])) != {"completed", "failed", "unknown"}:
        findings.append(("issue", "primary deletion receipts must distinguish completed, failed, and unknown"))
    if deletion.get("backupPurgeReceiptRequired") is not True:
        findings.append(("issue", "backup purge requires its own operation receipt"))
    if deletion.get("legalHoldPropagatesToBackups") is not True:
        findings.append(("issue", "legal hold must propagate to backups"))
    hold = deletion.get("legalHold") if isinstance(deletion.get("legalHold"), dict) else {}
    for key in ("suspendsDeletion", "scopeRequired", "reasonRequired", "reviewAtRequired", "releaseReceiptRequired"):
        if hold.get(key) is not True:
            findings.append(("issue", f"deletionPolicy.legalHold.{key} must be true"))
    required_hold_fields = {"ownerRef", "scopeRefs", "reason", "startsAt", "reviewAt", "releaseReceiptRef"}
    if set(hold.get("requiredFields", [])) != required_hold_fields:
        findings.append(("issue", "legal hold records must bind owner, scope, reason, start, review, and release receipt"))

    publication = packet.get("publicationPolicy") if isinstance(packet.get("publicationPolicy"), dict) else {}
    if set(publication.get("allowlistedSurfaces", [])) != PUBLICATION_SURFACES:
        findings.append(("issue", "publication allowlist must be artifact knowledge, project reference, and GitHub"))
    if set(publication.get("allowedContent", [])) != ALLOWED_PUBLICATION_CONTENT:
        findings.append(("issue", "publication content allowlist contains a missing or unsafe value"))
    if publication.get("trackedRawContentProhibited") is not True:
        findings.append(("issue", "tracked raw content must be prohibited"))
    if publication.get("replayableAuthorityProhibited") is not True:
        findings.append(("issue", "replayable authority must be prohibited"))

    observed_invalidation = set(packet.get("invalidationTriggers", []))
    if observed_invalidation != REQUIRED_INVALIDATION:
        findings.append(("issue", "invalidation triggers must match the fail-closed set exactly"))
    review = packet.get("review") if isinstance(packet.get("review"), dict) else {}
    if review.get("cadence") != "P180D":
        findings.append(("issue", "review cadence must be P180D"))
    if set(review.get("earlyTriggers", [])) != REQUIRED_REVIEW_TRIGGERS:
        findings.append(("issue", "review requires legal, security, adapter, schema, and publication triggers"))
    if set(packet.get("prohibitedContent", [])) != REQUIRED_PROHIBITED:
        findings.append(("issue", "prohibited content must match the approved set exactly"))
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
