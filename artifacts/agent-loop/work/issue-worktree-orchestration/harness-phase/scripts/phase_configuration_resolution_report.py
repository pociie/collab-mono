#!/usr/bin/env python3
"""Generate a report-only harness configuration resolution report.

This script checks whether framework, project, and personal harness settings
resolve according to priority without weakening guardrails.

It is advisory evidence only. It must not become a hard gate unless the harness
loop package is hardened through the documented lifecycle process.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[5]
DEFAULT_VOCABULARY = ROOT / "artifacts" / "loop-architecture" / "package" / "harness-phase-contract" / "vocabularies" / "phase-configuration-resolution-vocabulary.json"
FORBIDDEN_PERSONAL_REASONS = {
    "hard_guardrail_weakening",
    "project_boundary_override",
    "approval_policy_widening",
    "sandbox_policy_widening",
    "tool_grant_widening",
    "ownership_boundary_override",
}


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


def resolution_records(candidate: dict[str, Any]) -> list[dict[str, Any]]:
    return [
        resolution
        for resolution in as_list(candidate, "resolutions")
        if isinstance(resolution, dict)
    ]


def vocabulary_set(vocabulary: dict[str, Any], key: str) -> set[str]:
    return {str(value) for value in as_list(vocabulary, key)}


def findings(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> list[dict[str, str]]:
    result: list[dict[str, str]] = []
    records = resolution_records(candidate)
    if not records:
        return [finding("missing_resolution_records", "No configuration resolution records were provided.")]

    keys = vocabulary_set(vocabulary, "configurationKeys")
    sources = vocabulary_set(vocabulary, "sourceValues")
    decisions = vocabulary_set(vocabulary, "decisionValues")
    reasons = vocabulary_set(vocabulary, "conflictReasons")
    required_fields = [
        str(field)
        for field in as_list(nested_dict(vocabulary, "resolutionShape"), "requiredFields")
    ]
    interruption_fields = [
        str(field)
        for field in as_list(nested_dict(vocabulary, "resolutionShape"), "interruptionRequiredFields")
    ]

    for index, record in enumerate(records):
        label = f"resolution {index}"
        for field in required_fields:
            if not non_empty(record, field):
                result.append(finding(
                    "missing_resolution_field",
                    f"{label} is missing required field: {field}.",
                ))

        configuration_key = str(record.get("configurationKey", ""))
        requested_by = str(record.get("requestedBy", ""))
        resolved_by = str(record.get("resolvedBy", ""))
        decision = str(record.get("decision", ""))
        reason = str(record.get("reason", ""))

        if configuration_key and configuration_key not in keys:
            result.append(finding(
                "unknown_configuration_key",
                f"{label} uses unknown configuration key: {configuration_key}.",
            ))
        for source_field, source_value in (("requestedBy", requested_by), ("resolvedBy", resolved_by)):
            if source_value and source_value not in sources:
                result.append(finding(
                    "unknown_configuration_source",
                    f"{label} field {source_field} uses unknown source: {source_value}.",
                ))
        if decision and decision not in decisions:
            result.append(finding(
                "unknown_resolution_decision",
                f"{label} uses unknown decision: {decision}.",
            ))
        if reason and reason not in reasons:
            result.append(finding(
                "unknown_conflict_reason",
                f"{label} uses unknown reason: {reason}.",
            ))

        if requested_by == "personal_harness_settings" and reason in FORBIDDEN_PERSONAL_REASONS:
            if decision in {"accepted", "default_selected", "narrowed"}:
                result.append(finding(
                    "forbidden_personal_override_accepted",
                    f"{label} accepts personal setting despite forbidden reason: {reason}.",
                ))

        if decision == "interruption_required":
            for field in interruption_fields:
                if not non_empty(record, field):
                    result.append(finding(
                        "missing_interruption_requirement",
                        f"{label} requires interruption but is missing field: {field}.",
                    ))
    return result


def coverage(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> dict[str, Any]:
    records = resolution_records(candidate)
    used_keys = {str(record.get("configurationKey")) for record in records if record.get("configurationKey")}
    used_decisions = {str(record.get("decision")) for record in records if record.get("decision")}
    requested_sources = {str(record.get("requestedBy")) for record in records if record.get("requestedBy")}
    resolved_sources = {str(record.get("resolvedBy")) for record in records if record.get("resolvedBy")}
    return {
        "resolutionCount": len(records),
        "knownConfigurationKeyCount": len(vocabulary_set(vocabulary, "configurationKeys")),
        "usedConfigurationKeys": sorted(used_keys),
        "usedDecisions": sorted(used_decisions),
        "requestedSources": sorted(requested_sources),
        "resolvedSources": sorted(resolved_sources),
    }


def report(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> dict[str, Any]:
    resolution_findings = findings(candidate, vocabulary)
    return {
        "phaseId": candidate.get("phaseId", "unknown"),
        "phaseName": candidate.get("phaseName", "Unknown Phase"),
        "status": vocabulary.get("status", "report_only"),
        "owner": candidate.get("candidateOwner", "unknown"),
        "coverage": coverage(candidate, vocabulary),
        "findings": resolution_findings,
        "acceptedAsEvidence": len(resolution_findings) == 0,
        "recommendedNextAction": (
            "Use this configuration resolution report as advisory evidence; do not treat it as a hard gate."
        ),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidate", type=Path, help="Phase configuration resolution JSON input.")
    parser.add_argument(
        "--vocabulary",
        type=Path,
        default=DEFAULT_VOCABULARY,
        help="Configuration resolution vocabulary JSON. Defaults to artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-configuration-resolution-vocabulary.json.",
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
