#!/usr/bin/env python3
"""Check an observable quality-intervention decision against its exact request."""

from __future__ import annotations

import argparse
import importlib.util
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
IMPLEMENTATION = ROOT / "algorithms/observable-quality-intervention/implementation.py"
SPEC = importlib.util.spec_from_file_location("observable_quality_intervention", IMPLEMENTATION)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def check(request, decision):
    expected = MODULE.resolve(request)
    findings = []
    if decision != expected:
        findings.append("decision does not match deterministic observable quality intervention")
    if decision.get("privateReasoningRequired") is not False:
        findings.append("private reasoning must not be required")
    if decision.get("authorityEffect") != "none":
        findings.append("quality intervention cannot create authority")
    if decision.get("status") == "proceed" and any(
        decision.get(field)
        for field in ("failedProtectedCriteria", "failedRequiredCriteria", "unknownRequiredCriteria")
    ):
        findings.append("proceed cannot retain blocking criteria")
    return findings


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("request")
    parser.add_argument("decision")
    args = parser.parse_args()
    request = json.loads(Path(args.request).read_text(encoding="utf-8"))
    decision = json.loads(Path(args.decision).read_text(encoding="utf-8"))
    findings = check(request, decision)
    if findings:
        print("\n".join(findings))
        return 1
    print("Observable quality intervention check passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
