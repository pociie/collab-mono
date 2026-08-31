#!/usr/bin/env python3
"""Check a structure-intervention decision against its exact request."""

from __future__ import annotations

import argparse
import importlib.util
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
IMPLEMENTATION = ROOT / "algorithms/adaptive-structure-intervention/implementation.py"
SPEC = importlib.util.spec_from_file_location("adaptive_structure_intervention", IMPLEMENTATION)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def check(request, decision):
    expected = MODULE.resolve(request)
    findings = []
    if decision != expected:
        findings.append("decision does not match deterministic adaptive structure intervention")
    if decision.get("trackedSourceMutationAllowed") is not False:
        findings.append("run-private intervention cannot mutate tracked source")
    if decision.get("controllerTopologySeparate") is not True or decision.get("subjectAutonomyPreserved") is not True:
        findings.append("controller and autonomous subject topology boundary must be preserved")
    if decision.get("privateReasoningRequired") is not False or decision.get("authorityEffect") != "none":
        findings.append("intervention cannot require private reasoning or create authority")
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
    print("Adaptive structure intervention check passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
