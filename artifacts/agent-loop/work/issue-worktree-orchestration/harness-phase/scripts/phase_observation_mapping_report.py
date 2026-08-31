#!/usr/bin/env python3
"""Generate a report-only harness phase observation mapping report.

This script is intentionally advisory. It reads a phase observation mapping JSON
file and the canonical observation vocabulary, then prints a JSON report with
coverage, findings, and recommended next action.

It must not be used as a hard gate unless the harness loop package is hardened
through the documented lifecycle process.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[5]
DEFAULT_VOCABULARY = ROOT / "artifacts" / "loop-architecture" / "package" / "harness-phase-contract" / "vocabularies" / "phase-observation-vocabulary.json"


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


def known_categories(vocabulary: dict[str, Any]) -> set[str]:
    return {
        str(category["id"])
        for category in as_list(vocabulary, "observationCategories")
        if isinstance(category, dict) and category.get("id")
    }


def known_routes(vocabulary: dict[str, Any]) -> set[str]:
    return {
        str(route["id"])
        for route in as_list(vocabulary, "improvementRoutes")
        if isinstance(route, dict) and route.get("id")
    }


def allowed_assessments(vocabulary: dict[str, Any]) -> set[str]:
    shape = nested_dict(vocabulary, "qualityAssessmentShape")
    return {str(value) for value in as_list(shape, "overallAssessmentValues")}


def phase_observations(candidate: dict[str, Any]) -> list[dict[str, Any]]:
    return [
        phase
        for phase in as_list(candidate, "phaseObservations")
        if isinstance(phase, dict)
    ]


def non_empty(data: dict[str, Any], key: str) -> bool:
    value = data.get(key)
    return value not in ("", [], {}, None)


def findings(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> list[dict[str, str]]:
    result: list[dict[str, str]] = []
    categories = known_categories(vocabulary)
    routes = known_routes(vocabulary)
    assessments = allowed_assessments(vocabulary)

    phases = phase_observations(candidate)
    if not phases:
        result.append(finding("missing_phase_observations", "No phase observation mappings were provided."))
        return result

    for index, phase in enumerate(phases):
        phase_id = str(phase.get("phaseId", f"index-{index}"))
        for required in ("phaseId", "owner", "observations", "overallAssessment", "improvementRouting"):
            if not non_empty(phase, required):
                result.append(finding(
                    "missing_phase_observation_field",
                    f"{phase_id} is missing required field: {required}.",
                ))

        assessment = phase.get("overallAssessment")
        if assessment and str(assessment) not in assessments:
            result.append(finding(
                "unknown_overall_assessment",
                f"{phase_id} uses unknown overall assessment: {assessment}.",
            ))

        observations = [
            observation
            for observation in as_list(phase, "observations")
            if isinstance(observation, dict)
        ]
        if not observations:
            result.append(finding(
                "missing_observations",
                f"{phase_id} has no observation category mappings.",
            ))
        for observation_index, observation in enumerate(observations):
            category = str(observation.get("category", ""))
            if category not in categories:
                result.append(finding(
                    "unknown_observation_category",
                    f"{phase_id} observation {observation_index} uses unknown category: {category}.",
                ))
            if not as_list(observation, "signals"):
                result.append(finding(
                    "missing_observation_signals",
                    f"{phase_id} observation {observation_index} has no signals.",
                ))

        for route in as_list(phase, "improvementRouting"):
            route_id = str(route)
            if route_id not in routes:
                result.append(finding(
                    "unknown_improvement_route",
                    f"{phase_id} uses unknown improvement route: {route_id}.",
                ))

    return result


def finding(identifier: str, reason: str) -> dict[str, str]:
    return {"id": identifier, "reason": reason}


def coverage(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> dict[str, Any]:
    phases = phase_observations(candidate)
    categories = known_categories(vocabulary)
    routes = known_routes(vocabulary)
    used_categories: set[str] = set()
    used_routes: set[str] = set()
    observation_count = 0
    for phase in phases:
        for observation in as_list(phase, "observations"):
            if isinstance(observation, dict):
                observation_count += 1
                if observation.get("category"):
                    used_categories.add(str(observation["category"]))
        used_routes.update(str(route) for route in as_list(phase, "improvementRouting"))
    return {
        "phaseCount": len(phases),
        "observationCount": observation_count,
        "knownCategoryCount": len(categories),
        "usedCategoryCount": len(used_categories & categories),
        "knownRouteCount": len(routes),
        "usedRouteCount": len(used_routes & routes),
        "usedCategories": sorted(used_categories),
        "usedRoutes": sorted(used_routes),
    }


def report(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> dict[str, Any]:
    mapping_findings = findings(candidate, vocabulary)
    return {
        "status": vocabulary.get("status", "report_only"),
        "phaseCount": len(phase_observations(candidate)),
        "coverage": coverage(candidate, vocabulary),
        "findings": mapping_findings,
        "acceptedAsEvidence": len(mapping_findings) == 0,
        "recommendedNextAction": (
            "Use this observation mapping report as advisory evidence; do not treat it as a hard gate."
        ),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidate", type=Path, help="Phase observation mapping JSON input.")
    parser.add_argument(
        "--vocabulary",
        type=Path,
        default=DEFAULT_VOCABULARY,
        help="Observation vocabulary JSON. Defaults to artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-observation-vocabulary.json.",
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
