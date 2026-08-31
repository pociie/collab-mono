#!/usr/bin/env python3
"""Generate a report-only harness phase lifecycle transition report.

This script checks whether lifecycle transition decisions use accepted status
values, include required evidence, and avoid persistence, socket payload,
public contract, or hard gate changes before model-change acceptance.

It is advisory evidence only. It must not become a hard gate unless the harness
loop package is hardened through the documented lifecycle process.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[5]
DEFAULT_VOCABULARY = ROOT / "artifacts" / "loop-architecture" / "package" / "harness-phase-contract" / "vocabularies" / "phase-lifecycle-transition-vocabulary.json"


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


def finding(identifier: str, reason: str) -> dict[str, str]:
    return {"id": identifier, "reason": reason}


def lifecycle_status_values(vocabulary: dict[str, Any]) -> set[str]:
    return {
        str(status["id"])
        for status in as_list(vocabulary, "statusValues")
        if isinstance(status, dict) and status.get("id")
    }


def vocabulary_set(vocabulary: dict[str, Any], key: str) -> set[str]:
    return {str(value) for value in as_list(vocabulary, key)}


def transition_records(candidate: dict[str, Any]) -> list[dict[str, Any]]:
    return [
        decision
        for decision in as_list(candidate, "transitionDecisions")
        if isinstance(decision, dict)
    ]


def allowed_transition_map(vocabulary: dict[str, Any]) -> dict[tuple[str, str], set[str]]:
    transitions: dict[tuple[str, str], set[str]] = {}
    for transition in as_list(vocabulary, "allowedTransitions"):
        if not isinstance(transition, dict):
            continue
        from_status = str(transition.get("from", ""))
        to_status = str(transition.get("to", ""))
        if not from_status or not to_status:
            continue
        transitions[(from_status, to_status)] = {
            str(ref)
            for ref in as_list(transition, "requiredEvidence")
        }
    return transitions


def forbidden_impact_map(vocabulary: dict[str, Any]) -> dict[str, set[str]]:
    forbidden = nested_dict(vocabulary, "forbiddenWithoutAcceptance")
    return {
        key: {str(value) for value in values}
        for key, values in forbidden.items()
        if isinstance(values, list)
    }


def findings(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> list[dict[str, str]]:
    result: list[dict[str, str]] = []
    records = transition_records(candidate)
    if not records:
        return [finding("missing_transition_decisions", "No lifecycle transition decisions were provided.")]

    statuses = lifecycle_status_values(vocabulary)
    owners = vocabulary_set(vocabulary, "ownerValues")
    decisions = vocabulary_set(vocabulary, "decisionValues")
    impact_values = vocabulary_set(vocabulary, "impactValues")
    transitions = allowed_transition_map(vocabulary)
    forbidden_impacts = forbidden_impact_map(vocabulary)
    required_fields = [
        str(field)
        for field in as_list(nested_dict(vocabulary, "transitionDecisionShape"), "requiredFields")
    ]

    for index, record in enumerate(records):
        label = f"transition {index}"
        for field in required_fields:
            if not non_empty(record, field):
                result.append(finding(
                    "missing_transition_field",
                    f"{label} is missing required field: {field}.",
                ))

        from_status = str(record.get("fromStatus", ""))
        to_status = str(record.get("toStatus", ""))
        owner = str(record.get("owner", ""))
        decision = str(record.get("decision", ""))

        for field_name, status in (("fromStatus", from_status), ("toStatus", to_status)):
            if status and status not in statuses:
                result.append(finding(
                    "unknown_lifecycle_status",
                    f"{label} field {field_name} uses unknown status: {status}.",
                ))
        if owner and owner not in owners:
            result.append(finding(
                "unknown_transition_owner",
                f"{label} uses unknown owner: {owner}.",
            ))
        if decision and decision not in decisions:
            result.append(finding(
                "unknown_transition_decision",
                f"{label} uses unknown decision: {decision}.",
            ))

        transition_key = (from_status, to_status)
        required_evidence = transitions.get(transition_key)
        if from_status and to_status and required_evidence is None:
            result.append(finding(
                "disallowed_transition",
                f"{label} requests disallowed transition: {from_status} -> {to_status}.",
            ))
        else:
            evidence_refs = {str(ref) for ref in as_list(record, "evidenceRefs")}
            missing_refs = sorted((required_evidence or set()) - evidence_refs)
            for missing_ref in missing_refs:
                result.append(finding(
                    "missing_required_transition_evidence",
                    f"{label} is missing required evidence ref: {missing_ref}.",
                ))

        for impact_field in (
            "publicContractImpact",
            "persistenceImpact",
            "socketPayloadImpact",
            "hardGateImpact",
        ):
            impact = str(record.get(impact_field, ""))
            if impact and impact not in impact_values:
                result.append(finding(
                    "unknown_impact_value",
                    f"{label} field {impact_field} uses unknown impact: {impact}.",
                ))
            if impact in forbidden_impacts.get(impact_field, set()):
                result.append(finding(
                    "unaccepted_hardening_impact",
                    f"{label} field {impact_field} requires model-change acceptance before implementation.",
                ))
    return result


def coverage(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> dict[str, Any]:
    records = transition_records(candidate)
    used_statuses = {
        str(record.get(key))
        for record in records
        for key in ("fromStatus", "toStatus")
        if record.get(key)
    }
    used_owners = {str(record.get("owner")) for record in records if record.get("owner")}
    used_decisions = {str(record.get("decision")) for record in records if record.get("decision")}
    transitions = {
        f"{record.get('fromStatus')}->{record.get('toStatus')}"
        for record in records
        if record.get("fromStatus") and record.get("toStatus")
    }
    return {
        "transitionDecisionCount": len(records),
        "knownStatusCount": len(lifecycle_status_values(vocabulary)),
        "allowedTransitionCount": len(allowed_transition_map(vocabulary)),
        "usedStatuses": sorted(used_statuses),
        "usedOwners": sorted(used_owners),
        "usedDecisions": sorted(used_decisions),
        "usedTransitions": sorted(transitions),
    }


def report(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> dict[str, Any]:
    transition_findings = findings(candidate, vocabulary)
    return {
        "phaseId": candidate.get("phaseId", "unknown"),
        "phaseName": candidate.get("phaseName", "Unknown Phase"),
        "status": vocabulary.get("status", "report_only"),
        "owner": candidate.get("candidateOwner", "unknown"),
        "proposalRef": candidate.get("proposalRef"),
        "coverage": coverage(candidate, vocabulary),
        "findings": transition_findings,
        "acceptedAsEvidence": len(transition_findings) == 0,
        "recommendedNextAction": (
            "Use this lifecycle transition report as advisory evidence; "
            "do not treat it as a hard gate or implementation approval."
        ),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidate", type=Path, help="Phase lifecycle transition JSON input.")
    parser.add_argument(
        "--vocabulary",
        type=Path,
        default=DEFAULT_VOCABULARY,
        help=(
            "Lifecycle transition vocabulary JSON. Defaults to "
            "artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-lifecycle-transition-vocabulary.json."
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
