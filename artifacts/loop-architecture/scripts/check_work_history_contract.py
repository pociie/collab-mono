#!/usr/bin/env python3
"""Report work-history, checkpoint, and recovery contract consistency."""

from __future__ import annotations

import json

from _loop_checks import Finding, LOOP_ARCHITECTURE, exit_code, print_report, read, rel


CATALOG = LOOP_ARCHITECTURE / "package" / "work-history-checkpoint-recovery-catalog.json"
CONTRACT = LOOP_ARCHITECTURE / "package" / "work-history-checkpoint-recovery-contract.md"
HOOK = LOOP_ARCHITECTURE / "hooks" / "checkpoint-recovery.md"

REQUIRED_COLLECTIONS = {
    "eventFamilies": {"session", "assignment", "checkpoint", "rollback", "recovery"},
    "checkpointKinds": {"activation", "validation", "pause", "recovery", "delivery"},
    "recoveryModes": {"resume", "restore_owned_paths", "fork_from_checkpoint"},
    "recoveryDecisions": {"ready", "approval_required", "blocked"},
    "approvalRequiredEffects": {"tracked_source_restore", "external_compensation"},
    "forbiddenActions": {"rewrite_canonical_history", "mutate_unclaimed_resource"},
}

REQUIRED_EVENT_FIELDS = {
    "eventId", "eventType", "sessionRef", "sessionSequence", "recoveryEpoch",
    "correlationId", "causationId", "actorRef", "payloadDigest",
}

REQUIRED_CHECKPOINT_FIELDS = {
    "checkpointId", "checkpointKind", "sessionRef", "canonicalEventOffset",
    "projectionRevision", "stateDigest", "resourceSnapshotRefs", "continuationRef",
}


def load_catalog(findings: list[Finding]) -> dict[str, object]:
    if not CATALOG.exists():
        findings.append(Finding("issue", rel(CATALOG), "missing work-history catalog"))
        return {}
    try:
        value = json.loads(read(CATALOG))
    except (OSError, json.JSONDecodeError) as error:
        findings.append(Finding("issue", rel(CATALOG), f"invalid JSON: {error}"))
        return {}
    if not isinstance(value, dict):
        findings.append(Finding("issue", rel(CATALOG), "catalog root must be an object"))
        return {}
    return value


def string_set(value: object) -> set[str]:
    if not isinstance(value, list):
        return set()
    return {item for item in value if isinstance(item, str) and item}


def check_contract() -> list[Finding]:
    findings: list[Finding] = []
    catalog = load_catalog(findings)
    if catalog.get("schemaVersion") != "collab-work-history-checkpoint-recovery-catalog/v1":
        findings.append(Finding("issue", rel(CATALOG), "unexpected schemaVersion"))
    if catalog.get("status") != "report_only":
        findings.append(Finding("issue", rel(CATALOG), "new catalog must remain report_only"))

    for key, required in REQUIRED_COLLECTIONS.items():
        actual = string_set(catalog.get(key))
        missing = sorted(required - actual)
        if missing:
            findings.append(Finding("issue", rel(CATALOG), f"{key} missing: {', '.join(missing)}"))
        values = catalog.get(key)
        if isinstance(values, list) and len(values) != len(actual):
            findings.append(Finding("warning", rel(CATALOG), f"{key} contains duplicate or empty values"))

    for key, required in (
        ("eventRequiredFields", REQUIRED_EVENT_FIELDS),
        ("checkpointRequiredFields", REQUIRED_CHECKPOINT_FIELDS),
    ):
        missing = sorted(required - string_set(catalog.get(key)))
        if missing:
            findings.append(Finding("issue", rel(CATALOG), f"{key} missing: {', '.join(missing)}"))

    for path, markers in (
        (CONTRACT, ("Rollback never rewrites facts", "fork_from_checkpoint", "Approval required")),
        (HOOK, ("Create a safety checkpoint", "Increment the recovery epoch")),
    ):
        if not path.exists():
            findings.append(Finding("issue", rel(path), "missing required contract file"))
            continue
        content = read(path)
        for marker in markers:
            if marker not in content:
                findings.append(Finding("issue", rel(path), f"missing marker: {marker}"))

    return findings


def main() -> int:
    findings = check_contract()
    print_report("Work History Checkpoint Recovery Contract", findings)
    return exit_code(findings)


if __name__ == "__main__":
    raise SystemExit(main())
