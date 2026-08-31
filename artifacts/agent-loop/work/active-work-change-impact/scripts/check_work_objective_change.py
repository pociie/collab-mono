#!/usr/bin/env python3
"""Report-only consistency checks for a tool-neutral work-objective change."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any

KIND = "work-objective-change/v2"
SHA = re.compile(r"^[0-9a-f]{40}$")
DIGEST = re.compile(r"^sha256:[0-9a-f]{64}$")
SENSITIVE = {
    "rawprompt",
    "chainofthought",
    "privatedeliberation",
    "credential",
    "secret",
    "token",
    "terminaltranscript",
}
FORBIDDEN_COUPLING_FIELDS = {
    "architecturepattern",
    "transportadapterref",
    "deliverystate",
    "deliveryreceiptref",
    "messageid",
    "mailboxref",
}


def walk_fields(value: Any, forbidden: set[str], pointer: str = "$") -> list[str]:
    found: list[str] = []
    if isinstance(value, dict):
        for key, child in value.items():
            normalized = re.sub(r"[^a-z]", "", key.lower())
            if normalized in forbidden:
                found.append(f"{pointer}.{key}")
            found.extend(walk_fields(child, forbidden, f"{pointer}.{key}"))
    elif isinstance(value, list):
        for index, child in enumerate(value):
            found.extend(walk_fields(child, forbidden, f"{pointer}[{index}]"))
    return found


def _receipt_current(receipt: Any, propagation_id: str, revision: int, status: str) -> bool:
    return (
        isinstance(receipt, dict)
        and receipt.get("propagationId") == propagation_id
        and receipt.get("objectiveRevision") == revision
        and receipt.get("status") == status
    )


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
    governing_digest = str(source.get("governingContractDigest", ""))
    propagation_id = str(source.get("propagationId", ""))
    if not DIGEST.fullmatch(governing_digest):
        findings.append(("issue", "source.governingContractDigest must be sha256:<64 lowercase hex>"))
    if not DIGEST.fullmatch(propagation_id):
        findings.append(("issue", "source.propagationId must be sha256:<64 lowercase hex>"))

    targets = packet.get("targets") if isinstance(packet.get("targets"), list) else []
    target_refs: set[str] = set()
    accepted: set[str] = set()
    applied: set[str] = set()
    verified: set[str] = set()
    joined: set[str] = set()
    for index, raw in enumerate(targets):
        item = raw if isinstance(raw, dict) else {}
        target_ref = item.get("targetRef")
        if not isinstance(target_ref, str) or not target_ref:
            findings.append(("issue", f"targets[{index}].targetRef is required"))
            continue
        if target_ref in target_refs:
            findings.append(("issue", f"duplicate targetRef: {target_ref}"))
        target_refs.add(target_ref)
        if item.get("bindingRevision") != prior:
            findings.append(("issue", f"targets[{index}].bindingRevision must equal priorRevision"))
        if item.get("controlSurface") != "component_successor" and not item.get("controlRef"):
            findings.append(("issue", f"targets[{index}] selected control surface requires controlRef"))
        if item.get("boundaryKind") == "hitl" and not item.get("controlRef"):
            findings.append(("issue", f"targets[{index}] HITL boundary requires a decision controlRef"))
        if not DIGEST.fullmatch(str(item.get("semanticDecisionDigest", ""))):
            findings.append(("issue", f"targets[{index}] semanticDecisionDigest must be current"))
        if not isinstance(item.get("alignmentDecisionRef"), str) or not item.get("alignmentDecisionRef"):
            findings.append(("issue", f"targets[{index}] alignmentDecisionRef is required"))
        if not DIGEST.fullmatch(str(item.get("alignmentDecisionDigest", ""))):
            findings.append(("issue", f"targets[{index}] alignmentDecisionDigest must be current"))
        if item.get("alignmentStatus") not in {"aligned", "aligned_with_qualifications"}:
            findings.append(("issue", f"targets[{index}] receiver-understanding alignment is not consumable"))

        owner = item.get("ownerAcceptance")
        if _receipt_current(owner, propagation_id, nxt, "accepted"):
            if owner.get("semanticDecisionDigest") != item.get("semanticDecisionDigest"):
                findings.append(("issue", f"targets[{index}] owner acceptance semantic digest mismatch"))
            elif owner.get("alignmentDecisionDigest") != item.get("alignmentDecisionDigest"):
                findings.append(("issue", f"targets[{index}] owner acceptance alignment digest mismatch"))
            elif item.get("alignmentStatus") not in {"aligned", "aligned_with_qualifications"}:
                findings.append(("issue", f"targets[{index}] owner acceptance requires receiver-understanding alignment"))
            else:
                accepted.add(target_ref)
        application = item.get("application")
        if _receipt_current(application, propagation_id, nxt, "applied"):
            if target_ref not in accepted:
                findings.append(("issue", f"targets[{index}] application precedes current owner acceptance"))
            else:
                applied.add(target_ref)
        verification = item.get("verification")
        if _receipt_current(verification, propagation_id, nxt, "verified"):
            if target_ref not in applied:
                findings.append(("issue", f"targets[{index}] verification precedes current application"))
            elif not verification.get("evidenceRefs"):
                findings.append(("issue", f"targets[{index}] verification requires evidenceRefs"))
            else:
                verified.add(target_ref)
        outcome = item.get("acceptedOutcomeJoin")
        if _receipt_current(outcome, propagation_id, nxt, "accepted"):
            if target_ref not in verified:
                findings.append(("issue", f"targets[{index}] outcome join precedes current verification"))
            else:
                joined.add(target_ref)

    convergence = packet.get("convergence") if isinstance(packet.get("convergence"), dict) else {}
    required = set(convergence.get("requiredTargetRefs", [])) if isinstance(convergence.get("requiredTargetRefs"), list) else set()
    actual_missing = {
        "missingAcceptanceRefs": required - accepted,
        "missingApplicationRefs": required - applied,
        "missingVerificationRefs": required - verified,
        "missingOutcomeJoinRefs": required - joined,
    }
    for field, actual in actual_missing.items():
        declared = set(convergence.get(field, [])) if isinstance(convergence.get(field), list) else set()
        if declared != actual:
            findings.append(("issue", f"convergence.{field} does not match current receipts"))
    if required != target_refs:
        findings.append(("warning", "required targets and operation targets differ"))
    if convergence.get("state") == "ready" and any(actual_missing.values()):
        findings.append(("issue", "ready convergence has an incomplete receipt chain"))

    for pointer in walk_fields(packet, SENSITIVE):
        findings.append(("issue", f"forbidden sensitive field: {pointer}"))
    for pointer in walk_fields(packet, FORBIDDEN_COUPLING_FIELDS):
        findings.append(("issue", f"provider or architecture coupled propagation field: {pointer}"))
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
