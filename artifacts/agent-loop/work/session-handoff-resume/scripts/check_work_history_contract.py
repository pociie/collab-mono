#!/usr/bin/env python3
"""Report work-history, checkpoint, and recovery contract consistency."""

from __future__ import annotations

import json
import sys
from pathlib import Path

AGENT_LOOP_SPEC_SCRIPTS = Path(__file__).resolve().parents[3] / "spec" / "scripts"
sys.path.insert(0, str(AGENT_LOOP_SPEC_SCRIPTS))

from _loop_checks import Finding, LOOP_ARCHITECTURE, exit_code, print_report, read, rel


OWNER = Path(__file__).resolve().parents[1]
POLICY = OWNER / "policy" / "work-history-checkpoint-recovery.policy.json"
CONTRACT = OWNER / "work-history-checkpoint-recovery-contract.md"
HOOK = LOOP_ARCHITECTURE / "hooks" / "session-checkpoint.md"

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


def load_policy(findings: list[Finding]) -> dict[str, object]:
    if not POLICY.exists():
        findings.append(Finding("issue", rel(POLICY), "missing work-history policy"))
        return {}
    try:
        value = json.loads(read(POLICY))
    except (OSError, json.JSONDecodeError) as error:
        findings.append(Finding("issue", rel(POLICY), f"invalid JSON: {error}"))
        return {}
    if not isinstance(value, dict):
        findings.append(Finding("issue", rel(POLICY), "policy root must be an object"))
        return {}
    return value


def string_set(value: object) -> set[str]:
    if not isinstance(value, list):
        return set()
    return {item for item in value if isinstance(item, str) and item}


def check_contract() -> list[Finding]:
    findings: list[Finding] = []
    policy = load_policy(findings)
    if policy.get("schemaVersion") != "collab-work-history-checkpoint-recovery-catalog/v1":
        findings.append(Finding("issue", rel(POLICY), "unexpected schemaVersion"))
    if policy.get("status") != "report_only":
        findings.append(Finding("issue", rel(POLICY), "policy must remain report_only"))

    for key, required in REQUIRED_COLLECTIONS.items():
        actual = string_set(policy.get(key))
        missing = sorted(required - actual)
        if missing:
            findings.append(Finding("issue", rel(POLICY), f"{key} missing: {', '.join(missing)}"))
        values = policy.get(key)
        if isinstance(values, list) and len(values) != len(actual):
            findings.append(Finding("warning", rel(POLICY), f"{key} contains duplicate or empty values"))

    for key, required in (
        ("eventRequiredFields", REQUIRED_EVENT_FIELDS),
        ("checkpointRequiredFields", REQUIRED_CHECKPOINT_FIELDS),
    ):
        missing = sorted(required - string_set(policy.get(key)))
        if missing:
            findings.append(Finding("issue", rel(POLICY), f"{key} missing: {', '.join(missing)}"))

    for path, markers in (
        (CONTRACT, ("Rollback never rewrites facts", "fork_from_checkpoint", "Approval required")),
        (HOOK, ("timing, receipt requirements", "There is no global checkpoint order")),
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
