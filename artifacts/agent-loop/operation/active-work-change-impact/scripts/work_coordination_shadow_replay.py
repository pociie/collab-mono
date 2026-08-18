#!/usr/bin/env python3
"""Replay sanitized graph snapshots and compare report-only safety expectations."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

from work_coordination_graph import digest, evaluate


KIND = "work-coordination-graph-shadow-suite/v1"


def _expected_projection(result: dict[str, Any]) -> dict[str, Any]:
    return {
        "valid": result["valid"],
        "findingCodes": result["findingCodes"],
        "readyFrontier": result["precedenceAnalysis"]["readyFrontier"],
        "affectedObjectiveNodeIds": result["precedenceAnalysis"]["affectedObjectiveNodeIds"],
        "candidateWaves": [
            item["nodeIds"] for item in result["conflictAnalysis"]["candidateWaves"]
        ],
        "convergenceComplete": result["convergenceAnalysis"]["complete"],
    }


def replay(value: Any, suite_path: Path) -> dict[str, Any]:
    if not isinstance(value, dict) or set(value) != {"kind", "cases"}:
        raise ValueError("shadow suite must contain only kind and cases")
    if value["kind"] != KIND or not isinstance(value["cases"], list):
        raise ValueError(f"shadow suite kind must equal {KIND}")
    seen: set[str] = set()
    case_results: list[dict[str, Any]] = []
    for index, case in enumerate(value["cases"]):
        if not isinstance(case, dict) or set(case) != {"id", "inputRef", "expect"}:
            raise ValueError(f"cases[{index}] has invalid fields")
        case_id = case["id"]
        input_ref = case["inputRef"]
        expected = case["expect"]
        if not isinstance(case_id, str) or not case_id or case_id in seen:
            raise ValueError(f"cases[{index}].id must be unique")
        if not isinstance(input_ref, str) or not input_ref or Path(input_ref).is_absolute() or ".." in Path(input_ref).parts:
            raise ValueError(f"cases[{index}].inputRef must be a safe relative path")
        expected_fields = {
            "valid",
            "findingCodes",
            "readyFrontier",
            "affectedObjectiveNodeIds",
            "candidateWaves",
            "convergenceComplete",
        }
        if not isinstance(expected, dict) or set(expected) != expected_fields:
            raise ValueError(f"cases[{index}].expect has invalid fields")
        seen.add(case_id)
        input_path = (suite_path.parent / input_ref).resolve()
        if suite_path.parent.resolve() not in input_path.parents:
            raise ValueError(f"cases[{index}].inputRef escapes the fixture directory")
        with input_path.open(encoding="utf-8") as handle:
            result = evaluate(json.load(handle))
        actual = _expected_projection(result)
        case_results.append(
            {
                "id": case_id,
                "inputRef": input_ref,
                "inputDigest": result["sourceSnapshotDigest"],
                "graphDigest": result["graphDigest"],
                "passed": actual == expected,
                "expected": expected,
                "actual": actual,
            }
        )
    passed = sum(1 for item in case_results if item["passed"])
    report: dict[str, Any] = {
        "kind": "work-coordination-graph-shadow-report/v1",
        "suiteDigest": digest(value),
        "caseCount": len(case_results),
        "passedCount": passed,
        "failedCount": len(case_results) - passed,
        "cases": case_results,
        "authorityEffect": "none",
        "acceptedAsEvidence": False,
    }
    report["reportDigest"] = digest(report)
    return report


def render_markdown(result: dict[str, Any]) -> str:
    lines = [
        "# Work Coordination Graph Shadow Replay",
        "",
        f"- suite_digest: `{result['suiteDigest']}`",
        f"- passed: `{result['passedCount']}/{result['caseCount']}`",
        f"- failed: `{result['failedCount']}`",
        "- authority_effect: `none`",
        "",
        "## Cases",
        "",
    ]
    for item in result["cases"]:
        lines.append(f"- `{item['id']}`: `{'pass' if item['passed'] else 'fail'}`")
    return "\n".join(lines) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True)
    parser.add_argument("--format", choices=("json", "markdown"), default="json")
    args = parser.parse_args()
    suite_path = Path(args.input)
    with suite_path.open(encoding="utf-8") as handle:
        result = replay(json.load(handle), suite_path)
    if args.format == "json":
        print(json.dumps(result, indent=2, sort_keys=True))
    else:
        print(render_markdown(result), end="")
    return 0 if result["failedCount"] == 0 else 2


if __name__ == "__main__":
    raise SystemExit(main())
