#!/usr/bin/env python3
"""Generate a combined report-only phase observation coverage summary.

This script reads multiple phase observation mapping JSON files and the
canonical observation vocabulary, then prints aggregate category and improvement
route coverage.

It is advisory evidence only. It must not become a hard gate unless the harness
loop package is hardened through the documented lifecycle process.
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


def finding(identifier: str, reason: str) -> dict[str, str]:
    return {"id": identifier, "reason": reason}


def summarize(candidates: list[tuple[Path, dict[str, Any]]], vocabulary: dict[str, Any]) -> dict[str, Any]:
    categories = known_categories(vocabulary)
    routes = known_routes(vocabulary)
    assessments = allowed_assessments(vocabulary)

    used_categories: set[str] = set()
    used_routes: set[str] = set()
    phase_ids: set[str] = set()
    observation_count = 0
    findings: list[dict[str, str]] = []

    for path, candidate in candidates:
        phases = phase_observations(candidate)
        if not phases:
            findings.append(finding(
                "missing_phase_observations",
                f"{path} has no phase observation mappings.",
            ))
        for index, phase in enumerate(phases):
            phase_id = str(phase.get("phaseId", f"{path.name}:index-{index}"))
            phase_ids.add(phase_id)

            assessment = phase.get("overallAssessment")
            if assessment and str(assessment) not in assessments:
                findings.append(finding(
                    "unknown_overall_assessment",
                    f"{phase_id} uses unknown overall assessment: {assessment}.",
                ))

            observations = [
                observation
                for observation in as_list(phase, "observations")
                if isinstance(observation, dict)
            ]
            if not observations:
                findings.append(finding(
                    "missing_observations",
                    f"{phase_id} has no observation category mappings.",
                ))
            for observation_index, observation in enumerate(observations):
                observation_count += 1
                category = str(observation.get("category", ""))
                if category:
                    used_categories.add(category)
                if category and category not in categories:
                    findings.append(finding(
                        "unknown_observation_category",
                        f"{phase_id} observation {observation_index} uses unknown category: {category}.",
                    ))
                if not as_list(observation, "signals"):
                    findings.append(finding(
                        "missing_observation_signals",
                        f"{phase_id} observation {observation_index} has no signals.",
                    ))

            for route in as_list(phase, "improvementRouting"):
                route_id = str(route)
                used_routes.add(route_id)
                if route_id not in routes:
                    findings.append(finding(
                        "unknown_improvement_route",
                        f"{phase_id} uses unknown improvement route: {route_id}.",
                    ))

    used_known_categories = used_categories & categories
    used_known_routes = used_routes & routes
    return {
        "status": vocabulary.get("status", "report_only"),
        "fileCount": len(candidates),
        "phaseCount": len(phase_ids),
        "observationCount": observation_count,
        "coverage": {
            "knownCategoryCount": len(categories),
            "usedCategoryCount": len(used_known_categories),
            "missingCategoryCount": len(categories - used_known_categories),
            "usedCategories": sorted(used_categories),
            "missingCategories": sorted(categories - used_known_categories),
            "knownRouteCount": len(routes),
            "usedRouteCount": len(used_known_routes),
            "missingRouteCount": len(routes - used_known_routes),
            "usedRoutes": sorted(used_routes),
            "missingRoutes": sorted(routes - used_known_routes),
        },
        "findings": findings,
        "acceptedAsEvidence": len(findings) == 0,
        "recommendedNextAction": (
            "Use this combined observation coverage summary as advisory evidence; do not treat it as a hard gate."
        ),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidates", nargs="+", type=Path, help="Phase observation mapping JSON inputs.")
    parser.add_argument(
        "--vocabulary",
        type=Path,
        default=DEFAULT_VOCABULARY,
        help="Observation vocabulary JSON. Defaults to artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-observation-vocabulary.json.",
    )
    parser.add_argument("--pretty", action="store_true", help="Pretty-print the report JSON.")
    args = parser.parse_args()

    vocabulary = load_json(args.vocabulary)
    candidates = [(path, load_json(path)) for path in args.candidates]
    output = summarize(candidates, vocabulary)
    print(json.dumps(output, ensure_ascii=False, indent=2 if args.pretty else None))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
