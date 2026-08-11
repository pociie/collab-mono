#!/usr/bin/env python3
"""Report-only consistency checks for a work-objective-change envelope."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any

KIND = "work-objective-change/v1"
SHA = re.compile(r"^[0-9a-f]{40}$")
DIGEST = re.compile(r"^sha256:[0-9a-f]{64}$")
SENSITIVE = {"rawprompt", "chainofthought", "privatedeliberation", "credential", "secret", "token", "terminaltranscript"}


def walk_sensitive(value: Any, pointer: str = "$") -> list[str]:
    found: list[str] = []
    if isinstance(value, dict):
        for key, child in value.items():
            normalized = re.sub(r"[^a-z]", "", key.lower())
            if normalized in SENSITIVE:
                found.append(f"{pointer}.{key}")
            found.extend(walk_sensitive(child, f"{pointer}.{key}"))
    elif isinstance(value, list):
        for index, child in enumerate(value):
            found.extend(walk_sensitive(child, f"{pointer}[{index}]"))
    return found


def check(packet: dict[str, Any]) -> list[tuple[str, str]]:
    findings: list[tuple[str, str]] = []
    if packet.get("kind") != KIND:
        findings.append(("issue", f"kind must be {KIND}"))
    repository = packet.get("repository") if isinstance(packet.get("repository"), dict) else {}
    if not SHA.fullmatch(str(repository.get("targetHead", ""))):
        findings.append(("issue", "repository.targetHead must be a full lowercase Git SHA"))
    objective = packet.get("objective") if isinstance(packet.get("objective"), dict) else {}
    prior = objective.get("priorRevision")
    nxt = objective.get("nextRevision")
    if not isinstance(prior, int) or not isinstance(nxt, int) or nxt <= prior:
        findings.append(("issue", "objective.nextRevision must be greater than priorRevision"))
    source = packet.get("source") if isinstance(packet.get("source"), dict) else {}
    if not DIGEST.fullmatch(str(source.get("governingContractDigest", ""))):
        findings.append(("issue", "source.governingContractDigest must be sha256:<64 lowercase hex>"))

    messages = packet.get("messages") if isinstance(packet.get("messages"), list) else []
    message_ids: set[str] = set()
    assignment_refs: set[str] = set()
    current_acks: set[str] = set()
    for index, raw in enumerate(messages):
        item = raw if isinstance(raw, dict) else {}
        message_id = item.get("messageId")
        assignment = item.get("assignmentRef")
        if not isinstance(message_id, str) or not message_id:
            findings.append(("issue", f"messages[{index}].messageId is required"))
        elif message_id in message_ids:
            findings.append(("issue", f"duplicate messageId: {message_id}"))
        else:
            message_ids.add(message_id)
        if not isinstance(assignment, str) or not assignment:
            findings.append(("issue", f"messages[{index}].assignmentRef is required"))
        elif assignment in assignment_refs:
            findings.append(("issue", f"duplicate assignment message: {assignment}"))
        else:
            assignment_refs.add(assignment)
        if item.get("bindingRevision") != prior:
            findings.append(("issue", f"messages[{index}].bindingRevision must equal priorRevision"))
        delivery = item.get("deliveryState")
        receipt = item.get("deliveryReceiptRef")
        ack = item.get("acknowledgement")
        if delivery == "delivered" and not receipt:
            findings.append(("issue", f"messages[{index}] delivered without receipt"))
        if isinstance(ack, dict):
            if ack.get("messageId") != message_id or ack.get("assignmentRef") != assignment:
                findings.append(("issue", f"messages[{index}] acknowledgement identity mismatch"))
            if ack.get("objectiveRevision") != nxt:
                findings.append(("issue", f"messages[{index}] acknowledgement revision is stale"))
            if (
                ack.get("messageId") == message_id
                and ack.get("assignmentRef") == assignment
                and ack.get("objectiveRevision") == nxt
                and ack.get("disposition") not in {"reject_stale", "escalate"}
            ):
                current_acks.add(str(assignment))

    convergence = packet.get("convergence") if isinstance(packet.get("convergence"), dict) else {}
    required = set(convergence.get("requiredAssignmentRefs", [])) if isinstance(convergence.get("requiredAssignmentRefs"), list) else set()
    missing = set(convergence.get("missingAssignmentRefs", [])) if isinstance(convergence.get("missingAssignmentRefs"), list) else set()
    actual_missing = required - current_acks
    if missing != actual_missing:
        findings.append(("issue", "convergence.missingAssignmentRefs does not match current acknowledgements"))
    if required != assignment_refs:
        findings.append(("warning", "required assignments and message assignments differ"))
    if convergence.get("state") == "ready":
        if actual_missing:
            findings.append(("issue", "ready convergence has missing or non-current acknowledgements"))
        if not convergence.get("appliedLifecycleRefs"):
            findings.append(("issue", "ready convergence requires appliedLifecycleRefs"))
    for pointer in walk_sensitive(packet):
        findings.append(("issue", f"forbidden sensitive field: {pointer}"))
    return findings


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()
    try:
        packet = json.loads(args.input.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        print(json.dumps({"issues": [str(error)]}) if args.format == "json" else f"- issue: {error}")
        return 1
    findings = check(packet if isinstance(packet, dict) else {})
    if args.format == "json":
        print(json.dumps({"findings": [{"severity": severity, "message": message} for severity, message in findings]}, indent=2))
    else:
        print("# Work Objective Change Check")
        print("\n- ok" if not findings else "")
        for severity, message in findings:
            print(f"- {severity}: {message}")
    issues = any(severity == "issue" for severity, _ in findings)
    warnings = any(severity == "warning" for severity, _ in findings)
    return 1 if issues or (args.strict and warnings) else 0


if __name__ == "__main__":
    raise SystemExit(main())
