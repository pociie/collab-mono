#!/usr/bin/env python3
"""Generate a report-only harness phase interruption and resume report.

This script checks whether phase interruption records include structured resume
material and avoid hidden state dependency.

It is advisory evidence only. It must not become a hard gate unless the harness
loop package is hardened through the documented lifecycle process.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[5]
DEFAULT_VOCABULARY = ROOT / "artifacts" / "loop-architecture" / "package" / "harness-phase-contract" / "vocabularies" / "phase-interruption-vocabulary.json"
HIDDEN_STATE_MARKERS = ("hidden", "memory only", "remembered", "implicit", "informal")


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


def known_kinds(vocabulary: dict[str, Any]) -> set[str]:
    return {
        str(kind["id"])
        for kind in as_list(vocabulary, "interruptionKinds")
        if isinstance(kind, dict) and kind.get("id")
    }


def owner_values(vocabulary: dict[str, Any]) -> set[str]:
    return {str(owner) for owner in as_list(vocabulary, "ownerValues")}


def interruption_records(candidate: dict[str, Any]) -> list[dict[str, Any]]:
    return [
        interruption
        for interruption in as_list(candidate, "interruptions")
        if isinstance(interruption, dict)
    ]


def non_empty(data: dict[str, Any], key: str) -> bool:
    value = data.get(key)
    return value not in ("", [], {}, None)


def finding(identifier: str, reason: str) -> dict[str, str]:
    return {"id": identifier, "reason": reason}


def hidden_state_dependency(data: Any) -> bool:
    text = json.dumps(data, ensure_ascii=False).lower()
    return any(marker in text for marker in HIDDEN_STATE_MARKERS)


def findings(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> list[dict[str, str]]:
    result: list[dict[str, str]] = []
    interruptions = interruption_records(candidate)
    kinds = known_kinds(vocabulary)
    owners = owner_values(vocabulary)
    interruption_required = [
        str(field)
        for field in as_list(nested_dict(vocabulary, "interruptionShape"), "requiredFields")
    ]
    resume_required = [
        str(field)
        for field in as_list(nested_dict(vocabulary, "resumeMaterialShape"), "requiredFields")
    ]

    if not interruptions:
        return [finding("missing_interruption_records", "No phase interruption records were provided.")]

    for index, interruption in enumerate(interruptions):
        label = f"interruption {index}"
        kind = str(interruption.get("kind", ""))
        owner = str(interruption.get("owner", ""))
        if kind and kind not in kinds:
            result.append(finding(
                "unknown_interruption_kind",
                f"{label} uses unknown kind: {kind}.",
            ))
        if owner and owner not in owners:
            result.append(finding(
                "unknown_interruption_owner",
                f"{label} uses unknown owner: {owner}.",
            ))
        for field in interruption_required:
            if not non_empty(interruption, field):
                result.append(finding(
                    "missing_interruption_field",
                    f"{label} is missing required field: {field}.",
                ))

        resume_material = nested_dict(interruption, "resumeMaterial")
        if not resume_material:
            result.append(finding(
                "missing_resume_material",
                f"{label} has no structured resume material.",
            ))
        for field in resume_required:
            if not non_empty(resume_material, field):
                result.append(finding(
                    "missing_resume_material_field",
                    f"{label} resume material is missing required field: {field}.",
                ))
        if hidden_state_dependency(interruption):
            result.append(finding(
                "hidden_state_dependency",
                f"{label} appears to depend on hidden or informal state.",
            ))
    return result


def coverage(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> dict[str, Any]:
    interruptions = interruption_records(candidate)
    used_kinds = {str(record.get("kind")) for record in interruptions if record.get("kind")}
    used_owners = {str(record.get("owner")) for record in interruptions if record.get("owner")}
    resume_material_count = sum(1 for record in interruptions if nested_dict(record, "resumeMaterial"))
    return {
        "interruptionCount": len(interruptions),
        "resumeMaterialCount": resume_material_count,
        "knownKindCount": len(known_kinds(vocabulary)),
        "usedKinds": sorted(used_kinds),
        "usedOwners": sorted(used_owners),
    }


def report(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> dict[str, Any]:
    interruption_findings = findings(candidate, vocabulary)
    return {
        "phaseId": candidate.get("phaseId", "unknown"),
        "phaseName": candidate.get("phaseName", "Unknown Phase"),
        "status": vocabulary.get("status", "report_only"),
        "owner": candidate.get("candidateOwner", "unknown"),
        "coverage": coverage(candidate, vocabulary),
        "findings": interruption_findings,
        "acceptedAsEvidence": len(interruption_findings) == 0,
        "recommendedNextAction": (
            "Use this interruption report as advisory evidence; do not treat it as a hard gate."
        ),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidate", type=Path, help="Phase interruption JSON input.")
    parser.add_argument(
        "--vocabulary",
        type=Path,
        default=DEFAULT_VOCABULARY,
        help="Interruption vocabulary JSON. Defaults to artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-interruption-vocabulary.json.",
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
