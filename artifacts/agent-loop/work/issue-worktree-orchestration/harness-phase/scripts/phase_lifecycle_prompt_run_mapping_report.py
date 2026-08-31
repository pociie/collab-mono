#!/usr/bin/env python3
"""Generate a report-only phase lifecycle to prompt-run diagnostic mapping report.

This script checks whether lifecycle statuses are mapped only to allowed
chat-gateway diagnostic projection statuses and do not require public socket
event or payload changes.

It is advisory evidence only. It must not become a hard gate unless the harness
loop package is hardened through the documented lifecycle process.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[5]
DEFAULT_VOCABULARY = ROOT / "artifacts" / "loop-architecture" / "package" / "harness-phase-contract" / "vocabularies" / "phase-lifecycle-prompt-run-mapping-vocabulary.json"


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


def mapping_records(candidate: dict[str, Any]) -> list[dict[str, Any]]:
    return [
        record
        for record in as_list(candidate, "mappingRecords")
        if isinstance(record, dict)
    ]


def allowed_mapping_map(vocabulary: dict[str, Any]) -> dict[str, set[str]]:
    allowed: dict[str, set[str]] = {}
    for mapping in as_list(vocabulary, "allowedDiagnosticMappings"):
        if not isinstance(mapping, dict):
            continue
        lifecycle_status = str(mapping.get("phaseLifecycleStatus", ""))
        if not lifecycle_status:
            continue
        allowed[lifecycle_status] = {
            str(value)
            for value in as_list(mapping, "diagnosticStatusValues")
        }
    return allowed


def findings(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> list[dict[str, str]]:
    result: list[dict[str, str]] = []
    records = mapping_records(candidate)
    if not records:
        return [finding("missing_mapping_records", "No prompt-run lifecycle mapping records were provided.")]

    lifecycle_statuses = vocabulary_set(vocabulary, "lifecycleStatusValues")
    diagnostic_statuses = vocabulary_set(vocabulary, "diagnosticStatusValues")
    owners = vocabulary_set(vocabulary, "ownerValues")
    socket_impacts = vocabulary_set(vocabulary, "socketImpactValues")
    allowed_mappings = allowed_mapping_map(vocabulary)
    required_fields = [
        str(field)
        for field in as_list(nested_dict(vocabulary, "mappingShape"), "requiredFields")
    ]

    for index, record in enumerate(records):
        label = f"mapping {index}"
        for field in required_fields:
            if not non_empty(record, field):
                result.append(finding(
                    "missing_mapping_field",
                    f"{label} is missing required field: {field}.",
                ))

        lifecycle_status = str(record.get("phaseLifecycleStatus", ""))
        diagnostic_status = str(record.get("promptRunDiagnosticStatus", ""))
        owner = str(record.get("owner", ""))

        if lifecycle_status and lifecycle_status not in lifecycle_statuses:
            result.append(finding(
                "unknown_lifecycle_status",
                f"{label} uses unknown lifecycle status: {lifecycle_status}.",
            ))
        if diagnostic_status and diagnostic_status not in diagnostic_statuses:
            result.append(finding(
                "unknown_diagnostic_status",
                f"{label} uses unknown diagnostic status: {diagnostic_status}.",
            ))
        if owner and owner not in owners:
            result.append(finding(
                "unknown_mapping_owner",
                f"{label} uses unknown owner: {owner}.",
            ))

        allowed_diagnostics = allowed_mappings.get(lifecycle_status, set())
        if lifecycle_status and diagnostic_status and diagnostic_status not in allowed_diagnostics:
            result.append(finding(
                "disallowed_diagnostic_mapping",
                f"{label} maps {lifecycle_status} to disallowed diagnostic status: {diagnostic_status}.",
            ))

        event_impact = str(record.get("publicSocketEventImpact", ""))
        payload_impact = str(record.get("publicSocketPayloadImpact", ""))
        if event_impact and event_impact not in socket_impacts:
            result.append(finding(
                "socket_event_change_not_allowed",
                f"{label} uses unknown public socket event impact: {event_impact}.",
            ))
        if payload_impact and payload_impact not in socket_impacts:
            result.append(finding(
                "socket_payload_change_not_allowed",
                f"{label} uses unknown public socket payload impact: {payload_impact}.",
            ))
        if event_impact == "requires_model_change":
            result.append(finding(
                "socket_event_change_not_allowed",
                f"{label} requires public socket event change before model-change acceptance.",
            ))
        if payload_impact == "requires_model_change":
            result.append(finding(
                "socket_payload_change_not_allowed",
                f"{label} requires public socket payload change before model-change acceptance.",
            ))
    return result


def coverage(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> dict[str, Any]:
    records = mapping_records(candidate)
    used_lifecycle_statuses = {
        str(record.get("phaseLifecycleStatus"))
        for record in records
        if record.get("phaseLifecycleStatus")
    }
    used_diagnostic_statuses = {
        str(record.get("promptRunDiagnosticStatus"))
        for record in records
        if record.get("promptRunDiagnosticStatus")
    }
    socket_event_impacts = {
        str(record.get("publicSocketEventImpact"))
        for record in records
        if record.get("publicSocketEventImpact")
    }
    socket_payload_impacts = {
        str(record.get("publicSocketPayloadImpact"))
        for record in records
        if record.get("publicSocketPayloadImpact")
    }
    return {
        "mappingCount": len(records),
        "knownLifecycleStatusCount": len(vocabulary_set(vocabulary, "lifecycleStatusValues")),
        "usedLifecycleStatuses": sorted(used_lifecycle_statuses),
        "usedDiagnosticStatuses": sorted(used_diagnostic_statuses),
        "socketEventImpacts": sorted(socket_event_impacts),
        "socketPayloadImpacts": sorted(socket_payload_impacts),
    }


def report(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> dict[str, Any]:
    mapping_findings = findings(candidate, vocabulary)
    return {
        "phaseId": candidate.get("phaseId", "unknown"),
        "phaseName": candidate.get("phaseName", "Unknown Phase"),
        "status": vocabulary.get("status", "report_only"),
        "owner": candidate.get("candidateOwner", "unknown"),
        "proposalRef": candidate.get("proposalRef"),
        "coverage": coverage(candidate, vocabulary),
        "findings": mapping_findings,
        "acceptedAsEvidence": len(mapping_findings) == 0,
        "recommendedNextAction": (
            "Use this prompt-run lifecycle mapping report as advisory evidence; "
            "do not treat it as public socket contract approval."
        ),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidate", type=Path, help="Prompt-run lifecycle mapping JSON input.")
    parser.add_argument(
        "--vocabulary",
        type=Path,
        default=DEFAULT_VOCABULARY,
        help=(
            "Prompt-run lifecycle mapping vocabulary JSON. Defaults to "
            "artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-lifecycle-prompt-run-mapping-vocabulary.json."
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
