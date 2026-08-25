#!/usr/bin/env python3
"""Evaluate deterministic artifact discovery against revision-bound judgments."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

from reusable_artifact_discovery import canonical_digest, discover, validate_catalog, verify_catalog_sources


def evaluate(catalog_value: Any, evaluation_value: Any) -> dict[str, Any]:
    catalog = validate_catalog(catalog_value)
    if not isinstance(evaluation_value, dict) or evaluation_value.get("kind") != "reusable-artifact-discovery-evaluation-set/v1":
        raise ValueError("evaluation kind is invalid")
    if evaluation_value.get("schemaVersion") != 1 or evaluation_value.get("authorityEffect") != "none":
        raise ValueError("evaluation metadata is invalid")
    if set(evaluation_value) != {"kind", "schemaVersion", "cases", "authorityEffect"}:
        raise ValueError("evaluation fields must be closed")
    catalog_ids = {item["artifactId"] for item in catalog["artifacts"]}
    case_reports = []
    total_relevant = total_retrieved_relevant = total_selected = 0
    unsafe_selection_count = 0
    closure_failures = 0
    replay_failures = 0
    for case in evaluation_value["cases"]:
        expected = {"caseId", "class", "request", "relevantArtifactIds"}
        if not isinstance(case, dict) or set(case) != expected:
            raise ValueError("evaluation case fields must be closed")
        relevant = set(case["relevantArtifactIds"])
        if not relevant <= catalog_ids:
            raise ValueError(f"{case['caseId']} references an unknown artifact")
        report = discover(catalog, case["request"])
        replay = discover(catalog, case["request"])
        selected = [item["artifactId"] for item in report.get("selectedArtifacts", [])]
        selected_set = set(selected)
        retrieved_relevant = len(selected_set & relevant)
        recall = retrieved_relevant / len(relevant) if relevant else (1.0 if not selected else 0.0)
        precision = retrieved_relevant / len(selected) if selected else (1.0 if not relevant else 0.0)
        unsafe = sum(1 for item in report.get("rejectedArtifacts", []) if item["artifactId"] in selected_set)
        closure_complete = bool(report.get("dependencyClosureComplete", False))
        deterministic = report == replay
        unsafe_selection_count += unsafe
        closure_failures += 0 if closure_complete else 1
        replay_failures += 0 if deterministic else 1
        total_relevant += len(relevant)
        total_retrieved_relevant += retrieved_relevant
        total_selected += len(selected)
        case_reports.append({
            "caseId": case["caseId"],
            "class": case["class"],
            "selectedArtifactIds": selected,
            "recallAtSelected": round(recall, 6),
            "precisionAtSelected": round(precision, 6),
            "requiredCapabilityRecall": round(
                len(report.get("coverage", {}).get("coveredRequired", [])) /
                max(1, len(report.get("coverage", {}).get("required", []))), 6
            ),
            "unsafeSelectionCount": unsafe,
            "dependencyClosureComplete": closure_complete,
            "deterministicReplay": deterministic,
            "disposition": report.get("disposition", "invalid"),
        })
    result = {
        "kind": "reusable-artifact-discovery-evaluation-report/v1",
        "valid": True,
        "catalogDigest": canonical_digest(catalog),
        "evaluationSetDigest": canonical_digest(evaluation_value),
        "caseReports": case_reports,
        "aggregate": {
            "microRecallAtSelected": round(total_retrieved_relevant / total_relevant, 6) if total_relevant else 1.0,
            "microPrecisionAtSelected": round(total_retrieved_relevant / total_selected, 6) if total_selected else 1.0,
            "unsafeSelectionCount": unsafe_selection_count,
            "dependencyClosureFailureCount": closure_failures,
            "deterministicReplayFailureCount": replay_failures,
        },
        "limitations": [
            "fixture_judgments_are_small_and_repository_specific",
            "offline_metrics_do_not_establish_live_promotion_readiness",
            "ranking_metrics_do_not_grant_authority_or_acceptance",
        ],
        "authorityEffect": "none",
    }
    result["reportDigest"] = canonical_digest(result)
    return result


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--catalog", required=True)
    parser.add_argument("--evaluation-set", required=True)
    parser.add_argument("--repository-root", default=str(Path(__file__).resolve().parents[5]))
    parser.add_argument("--pretty", action="store_true")
    args = parser.parse_args()
    catalog = json.loads(Path(args.catalog).read_text(encoding="utf-8"))
    evaluation_set = json.loads(Path(args.evaluation_set).read_text(encoding="utf-8"))
    verify_catalog_sources(catalog, Path(args.repository_root))
    report = evaluate(catalog, evaluation_set)
    print(json.dumps(report, ensure_ascii=False, indent=2 if args.pretty else None, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
