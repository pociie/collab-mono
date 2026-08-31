#!/usr/bin/env python3
"""Generate a report-only phase lifecycle rollback policy report.

This script checks whether transient lifecycle hardening has a rollback policy
that returns to read-only projections and report-only evidence without changing
public contracts or persisted state.

It is advisory evidence only. It must not become a hard gate unless the harness
loop package is hardened through the documented lifecycle process.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[5]
DEFAULT_VOCABULARY = ROOT / "artifacts" / "loop-architecture" / "package" / "harness-phase-contract" / "vocabularies" / "phase-lifecycle-rollback-vocabulary.json"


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


def non_empty(data: dict[str, Any], key: str) -> bool:
    value = data.get(key)
    return value not in ("", [], {}, None)


def vocabulary_set(vocabulary: dict[str, Any], key: str) -> set[str]:
    return {str(value) for value in as_list(vocabulary, key)}


def finding(identifier: str, reason: str) -> dict[str, str]:
    return {"id": identifier, "reason": reason}


def rollback_policies(candidate: dict[str, Any]) -> list[dict[str, Any]]:
    return [
        policy
        for policy in as_list(candidate, "rollbackPolicies")
        if isinstance(policy, dict)
    ]


def findings(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> list[dict[str, str]]:
    result: list[dict[str, str]] = []
    policies = rollback_policies(candidate)
    if not policies:
        return [finding("missing_rollback_policy", "No lifecycle rollback policy was provided.")]

    triggers = vocabulary_set(vocabulary, "rollbackTriggerValues")
    actions = vocabulary_set(vocabulary, "rollbackActionValues")
    owners = vocabulary_set(vocabulary, "ownerValues")
    preserved_contracts = vocabulary_set(vocabulary, "preservedContractValues")
    forbidden_actions = vocabulary_set(vocabulary, "forbiddenActions")
    required_fields = [
        str(field)
        for field in as_list(nested_dict(vocabulary, "policyShape"), "requiredFields")
    ]

    for index, policy in enumerate(policies):
        label = f"rollback policy {index}"
        for field in required_fields:
            if not non_empty(policy, field):
                result.append(finding(
                    "missing_rollback_field",
                    f"{label} is missing required field: {field}.",
                ))

        owner = str(policy.get("owner", ""))
        if owner and owner not in owners:
            result.append(finding(
                "unknown_rollback_owner",
                f"{label} uses unknown owner: {owner}.",
            ))

        for trigger in as_list(policy, "triggers"):
            trigger_value = str(trigger)
            if trigger_value not in triggers:
                result.append(finding(
                    "unknown_rollback_trigger",
                    f"{label} uses unknown trigger: {trigger_value}.",
                ))

        for action in as_list(policy, "actions"):
            action_value = str(action)
            if action_value not in actions:
                result.append(finding(
                    "unknown_rollback_action",
                    f"{label} uses unknown action: {action_value}.",
                ))
            if action_value in forbidden_actions:
                result.append(finding(
                    "forbidden_rollback_action",
                    f"{label} uses forbidden action: {action_value}.",
                ))

        for contract in as_list(policy, "preservedContracts"):
            contract_value = str(contract)
            if contract_value not in preserved_contracts:
                result.append(finding(
                    "unknown_preserved_contract",
                    f"{label} uses unknown preserved contract: {contract_value}.",
                ))
    return result


def coverage(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> dict[str, Any]:
    policies = rollback_policies(candidate)
    used_triggers = {
        str(trigger)
        for policy in policies
        for trigger in as_list(policy, "triggers")
    }
    used_actions = {
        str(action)
        for policy in policies
        for action in as_list(policy, "actions")
    }
    used_contracts = {
        str(contract)
        for policy in policies
        for contract in as_list(policy, "preservedContracts")
    }
    return {
        "rollbackPolicyCount": len(policies),
        "knownTriggerCount": len(vocabulary_set(vocabulary, "rollbackTriggerValues")),
        "knownActionCount": len(vocabulary_set(vocabulary, "rollbackActionValues")),
        "usedTriggers": sorted(used_triggers),
        "usedActions": sorted(used_actions),
        "preservedContracts": sorted(used_contracts),
    }


def report(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> dict[str, Any]:
    rollback_findings = findings(candidate, vocabulary)
    return {
        "phaseId": candidate.get("phaseId", "unknown"),
        "phaseName": candidate.get("phaseName", "Unknown Phase"),
        "status": vocabulary.get("status", "report_only"),
        "owner": candidate.get("candidateOwner", "unknown"),
        "proposalRef": candidate.get("proposalRef"),
        "coverage": coverage(candidate, vocabulary),
        "findings": rollback_findings,
        "acceptedAsEvidence": len(rollback_findings) == 0,
        "recommendedNextAction": (
            "Use this lifecycle rollback report as advisory evidence; "
            "do not treat it as implementation approval."
        ),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidate", type=Path, help="Phase lifecycle rollback JSON input.")
    parser.add_argument(
        "--vocabulary",
        type=Path,
        default=DEFAULT_VOCABULARY,
        help=(
            "Lifecycle rollback vocabulary JSON. Defaults to "
            "artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-lifecycle-rollback-vocabulary.json."
        ),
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
