#!/usr/bin/env python3
"""Generate a report-only harness phase artifact integration report.

This script checks whether artifact package, skill, and fitness evidence refs
are structured and point at local repository material.

It is advisory evidence only. It must not become a hard gate unless the harness
loop package is hardened through the documented lifecycle process.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[5]
DEFAULT_VOCABULARY = ROOT / "artifacts" / "loop-architecture" / "package" / "harness-phase-contract" / "vocabularies" / "phase-artifact-integration-vocabulary.json"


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


def artifact_bindings(candidate: dict[str, Any]) -> list[dict[str, Any]]:
    return [
        binding
        for binding in as_list(candidate, "artifactBindings")
        if isinstance(binding, dict)
    ]


def finding(identifier: str, reason: str) -> dict[str, str]:
    return {"id": identifier, "reason": reason}


def findings(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> list[dict[str, str]]:
    result: list[dict[str, str]] = []
    bindings = artifact_bindings(candidate)
    if not bindings:
        return [finding("missing_artifact_bindings", "No artifact bindings were provided.")]

    kinds = vocabulary_set(vocabulary, "artifactKindValues")
    sources = vocabulary_set(vocabulary, "artifactSourceValues")
    fitness_statuses = vocabulary_set(vocabulary, "fitnessStatusValues")
    shape = nested_dict(vocabulary, "phaseArtifactBindingShape")
    required_fields = [str(field) for field in as_list(shape, "requiredFields")]
    fitness_required = [str(field) for field in as_list(shape, "fitnessRequiredFields")]
    disallowed_fields = [str(field) for field in as_list(shape, "disallowedFields")]

    for index, binding in enumerate(bindings):
        label = f"artifact binding {index}"
        for field in required_fields:
            if not non_empty(binding, field):
                result.append(finding(
                    "missing_artifact_field",
                    f"{label} is missing required field: {field}.",
                ))

        artifact_kind = str(binding.get("artifactKind", ""))
        source = str(binding.get("source", ""))
        if artifact_kind and artifact_kind not in kinds:
            result.append(finding(
                "unknown_artifact_kind",
                f"{label} uses unknown artifact kind: {artifact_kind}.",
            ))
        if source and source not in sources:
            result.append(finding(
                "unknown_artifact_source",
                f"{label} uses unknown artifact source: {source}.",
            ))

        for field in disallowed_fields:
            if field in binding and binding[field] not in ("", [], {}, None):
                result.append(finding(
                    "disallowed_artifact_field",
                    f"{label} includes disallowed field: {field}.",
                ))

        path_value = binding.get("path")
        if isinstance(path_value, str) and path_value:
            path = ROOT / path_value
            if not path.exists():
                result.append(finding(
                    "missing_local_path",
                    f"{label} references a path that does not exist: {path_value}.",
                ))

        fitness = nested_dict(binding, "fitnessEvidence")
        for field in fitness_required:
            if not non_empty(fitness, field):
                result.append(finding(
                    "missing_fitness_field",
                    f"{label} fitness evidence is missing required field: {field}.",
                ))
        fitness_status = str(fitness.get("status", ""))
        if fitness_status and fitness_status not in fitness_statuses:
            result.append(finding(
                "unknown_fitness_status",
                f"{label} uses unknown fitness status: {fitness_status}.",
            ))
    return result


def coverage(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> dict[str, Any]:
    bindings = artifact_bindings(candidate)
    used_kinds = {str(binding.get("artifactKind")) for binding in bindings if binding.get("artifactKind")}
    used_sources = {str(binding.get("source")) for binding in bindings if binding.get("source")}
    fitness_statuses = {
        str(nested_dict(binding, "fitnessEvidence").get("status"))
        for binding in bindings
        if nested_dict(binding, "fitnessEvidence").get("status")
    }
    return {
        "artifactBindingCount": len(bindings),
        "knownArtifactKindCount": len(vocabulary_set(vocabulary, "artifactKindValues")),
        "usedArtifactKinds": sorted(used_kinds),
        "usedSources": sorted(used_sources),
        "fitnessStatuses": sorted(fitness_statuses),
    }


def report(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> dict[str, Any]:
    artifact_findings = findings(candidate, vocabulary)
    return {
        "phaseId": candidate.get("phaseId", "unknown"),
        "phaseName": candidate.get("phaseName", "Unknown Phase"),
        "status": vocabulary.get("status", "report_only"),
        "owner": candidate.get("candidateOwner", "unknown"),
        "coverage": coverage(candidate, vocabulary),
        "findings": artifact_findings,
        "acceptedAsEvidence": len(artifact_findings) == 0,
        "recommendedNextAction": (
            "Use this artifact integration report as advisory evidence; do not treat it as a hard gate."
        ),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidate", type=Path, help="Phase artifact integration JSON input.")
    parser.add_argument(
        "--vocabulary",
        type=Path,
        default=DEFAULT_VOCABULARY,
        help="Artifact integration vocabulary JSON. Defaults to artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-artifact-integration-vocabulary.json.",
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
