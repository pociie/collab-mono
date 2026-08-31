#!/usr/bin/env python3
"""Generate a report-only harness phase communication policy report.

This script is intentionally advisory. It reads a communication policy example
JSON file and the canonical communication vocabulary, then prints a JSON report
with coverage, findings, and recommended next action.

It must not be used as a hard gate unless the harness loop package is hardened
through the documented lifecycle process.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[5]
DEFAULT_VOCABULARY = ROOT / "artifacts" / "loop-architecture" / "package" / "harness-phase-contract" / "vocabularies" / "phase-communication-policy-vocabulary.json"


def load_json(path: Path) -> dict[str, Any]:
    with path.open(encoding="utf-8") as file:
        data = json.load(file)
    if not isinstance(data, dict):
        raise ValueError(f"expected object JSON: {path}")
    return data


def as_list(data: dict[str, Any], key: str) -> list[Any]:
    value = data.get(key, [])
    return value if isinstance(value, list) else []


def nested_dict(data: dict[str, Any], key: str) -> dict[str, Any]:
    value = data.get(key, {})
    return value if isinstance(value, dict) else {}


def method_catalog(vocabulary: dict[str, Any]) -> dict[str, dict[str, Any]]:
    catalog: dict[str, dict[str, Any]] = {}
    for method in as_list(vocabulary, "communicationMethods"):
        if isinstance(method, dict) and isinstance(method.get("id"), str):
            catalog[method["id"]] = method
    return catalog


def message_policy(candidate: dict[str, Any]) -> dict[str, Any]:
    return nested_dict(candidate, "communicationPolicy")


def policy_messages(candidate: dict[str, Any]) -> list[dict[str, Any]]:
    messages = as_list(message_policy(candidate), "messages")
    return [message for message in messages if isinstance(message, dict)]


def policy_methods(candidate: dict[str, Any]) -> list[str]:
    return [str(method) for method in as_list(message_policy(candidate), "methods")]


def has_required(message: dict[str, Any], requirement: str) -> bool:
    if requirement in message and message[requirement] not in ("", [], {}, None):
        return True
    if requirement in {"targetRole", "targetGroup"}:
        return bool(message.get("targetRoleOrGroup"))
    if requirement == "budget":
        return bool(message.get("budget") or message.get("deadline"))
    if requirement == "maximumRevisionCount":
        budget = message.get("budget")
        return isinstance(budget, dict) and budget.get("maximumRevisionCount") is not None
    return False


def findings(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> list[dict[str, str]]:
    result: list[dict[str, str]] = []
    catalog = method_catalog(vocabulary)
    declared_methods = policy_methods(candidate)
    messages = policy_messages(candidate)

    for method_id in declared_methods:
        if method_id not in catalog:
            result.append(finding(
                "unknown_communication_method",
                f"Declared communication method is not in vocabulary: {method_id}.",
            ))

    message_methods = []
    for index, message in enumerate(messages):
        method_id = str(message.get("method", ""))
        message_methods.append(method_id)
        if method_id not in catalog:
            result.append(finding(
                "unknown_message_method",
                f"Message {index} uses a communication method that is not in vocabulary: {method_id}.",
            ))
            continue
        if method_id not in declared_methods:
            result.append(finding(
                "undeclared_message_method",
                f"Message {index} uses method {method_id}, but the policy did not declare it.",
            ))
        for required in as_list(nested_dict(vocabulary, "messageShape"), "requiredFields"):
            if not has_required(message, str(required)):
                result.append(finding(
                    "missing_message_field",
                    f"Message {index} for {method_id} is missing required field: {required}.",
                ))
        for required in as_list(catalog[method_id], "requires"):
            if not has_required(message, str(required)):
                result.append(finding(
                    "missing_method_field",
                    f"Message {index} for {method_id} is missing method field: {required}.",
                ))

    for method_id in declared_methods:
        if method_id in catalog and method_id not in message_methods:
            result.append(finding(
                "method_without_message",
                f"Declared method has no message example: {method_id}.",
            ))

    interruption = nested_dict(candidate, "interruptionPolicy")
    if as_list(interruption, "kinds") and not as_list(interruption, "resumeMaterial"):
        result.append(finding(
            "missing_resume_material",
            "Interruption policy declares kinds but no resume material.",
        ))

    return result


def finding(identifier: str, reason: str) -> dict[str, str]:
    return {"id": identifier, "reason": reason}


def coverage(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> dict[str, Any]:
    catalog = method_catalog(vocabulary)
    declared_methods = policy_methods(candidate)
    messages = policy_messages(candidate)
    known_methods = [method for method in declared_methods if method in catalog]
    return {
        "declaredMethodCount": len(declared_methods),
        "knownMethodCount": len(known_methods),
        "messageCount": len(messages),
        "declaredMethods": declared_methods,
    }


def report(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> dict[str, Any]:
    policy_findings = findings(candidate, vocabulary)
    return {
        "phaseId": candidate.get("phaseId", "unknown"),
        "phaseName": candidate.get("phaseName", "Unknown Phase"),
        "status": vocabulary.get("status", "report_only"),
        "owner": candidate.get("candidateOwner", "unknown"),
        "coverage": coverage(candidate, vocabulary),
        "findings": policy_findings,
        "acceptedAsEvidence": len(policy_findings) == 0,
        "recommendedNextAction": (
            "Use this communication policy report as advisory evidence; do not treat it as a hard gate."
        ),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidate", type=Path, help="Phase communication policy JSON input.")
    parser.add_argument(
        "--vocabulary",
        type=Path,
        default=DEFAULT_VOCABULARY,
        help="Communication vocabulary JSON. Defaults to artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-communication-policy-vocabulary.json.",
    )
    parser.add_argument("--pretty", action="store_true", help="Pretty-print the report JSON.")
    args = parser.parse_args()

    candidate = load_json(args.candidate)
    vocabulary = load_json(args.vocabulary)
    output = report(candidate, vocabulary)
    print(json.dumps(output, ensure_ascii=False, indent=2 if args.pretty else None))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
