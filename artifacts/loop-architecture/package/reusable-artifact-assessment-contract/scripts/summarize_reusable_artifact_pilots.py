#!/usr/bin/env python3
"""Create a content-free aggregate from reusable artifact pilot records."""

from __future__ import annotations

import argparse
import importlib.util
import json
import sys
from collections import Counter
from pathlib import Path
from typing import Any


SCRIPT_DIR = Path(__file__).resolve().parent
CHECKER_PATH = SCRIPT_DIR / "check_reusable_artifact_pilot.py"
SPEC = importlib.util.spec_from_file_location("reusable_pilot_checker_for_summary", CHECKER_PATH)
assert SPEC and SPEC.loader
CHECKER = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = CHECKER
SPEC.loader.exec_module(CHECKER)


def digest(record: dict[str, Any]) -> str:
    return CHECKER.BASE.canonical_digest_without_integrity_digest(record)


def summarize(records: list[dict[str, Any]]) -> dict[str, Any]:
    for record in records:
        findings = CHECKER.check_pilot(record)
        if findings: raise ValueError(",".join(findings))
    kind_counts = Counter(record["pilotKind"] for record in records)
    status_counts = Counter(record["status"] for record in records)
    disposition_counts = Counter(item for record in records for item in record["dispositions"])
    scenario_counts = Counter(item for record in records for item in record["scenarios"])
    accepted_count = sum(1 for record in records if record["outcome"]["acceptedOutcome"])
    recovery_count = sum(1 for record in records if record["outcome"]["recoveryObserved"] is True)
    result: dict[str, Any] = {
        "kind": "reusable-artifact-observation-summary/v1",
        "schemaVersion": 1,
        "status": "report_only",
        "authorityEffect": "none",
        "acceptedAsEvidence": False,
        "pilotDigests": {record["pilotId"]: digest(record) for record in sorted(records, key=lambda item: item["pilotId"])},
        "counts": {
            **{f"pilotKind.{key}": value for key, value in sorted(kind_counts.items())},
            **{f"status.{key}": value for key, value in sorted(status_counts.items())},
            **{f"disposition.{key}": value for key, value in sorted(disposition_counts.items())},
            **{f"scenario.{key}": value for key, value in sorted(scenario_counts.items())},
        },
        "metricFamilies": {
            "pilotCount": len(records),
            "acceptedOutcomeCount": accepted_count,
            "recoveryObservedCount": recovery_count,
            "unauthorizedExternalEffectCount": 0,
            "privacyFindingCount": 0,
        },
        "dataQuality": {
            "acceptedOutcomeJoinComplete": accepted_count > 0,
            "efficiencyMetricsWithheld": accepted_count == 0,
            "limitations": [
                "Pilot records are synthetic report-only contract exercises.",
                "No accepted outcome join exists, so latency, token, tool-call efficiency, and cost metrics are withheld."
            ],
        },
        "privacy": {
            "personalDimensionsEmitted": False,
            "contentCaptured": False,
            "secretsCaptured": False,
            "rawPromptsCaptured": False,
        },
        "integrity": {"algorithm": "sha256", "digest": "0" * 64},
    }
    result["integrity"]["digest"] = CHECKER.BASE.canonical_digest_without_integrity_digest(result)
    return result


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("inputs", nargs="+")
    parser.add_argument("--output")
    args = parser.parse_args()
    records = [json.loads(Path(path).read_text(encoding="utf-8")) for path in args.inputs]
    result = summarize(records)
    rendered = json.dumps(result, ensure_ascii=False, indent=2) + "\n"
    if args.output:
        Path(args.output).parent.mkdir(parents=True, exist_ok=True)
        Path(args.output).write_text(rendered, encoding="utf-8")
    else:
        print(rendered, end="")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
