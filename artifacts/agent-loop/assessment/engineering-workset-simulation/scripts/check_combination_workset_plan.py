#!/usr/bin/env python3
"""Check a complete combination Workset plan against its exact request."""

from __future__ import annotations

import argparse
import importlib.util
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
IMPLEMENTATION = ROOT / "algorithms/combination-workset-planning/implementation.py"
SPEC = importlib.util.spec_from_file_location("combination_workset_planning", IMPLEMENTATION)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def check(request, plan):
    expected = MODULE.resolve(request)
    findings = []
    if plan != expected:
        findings.append("plan does not match deterministic combination Workset planning")
    if plan.get("unitCount") != 6 * 6 * plan.get("subjectSwarmCount", 0):
        findings.append("plan does not cover the complete mode-pattern-subject-Swarm product")
    if sum(plan.get("classificationCounts", {}).values()) != plan.get("unitCount"):
        findings.append("classification counts do not settle every matrix unit")
    if plan.get("controllerTopologySeparate") is not True:
        findings.append("controller topology must remain outside the subject Swarm population")
    for unit in plan.get("units", []):
        if unit.get("classification") != "eligible" and unit.get("modelTokenEligible") is not False:
            findings.append(f"non-eligible unit admits model tokens: {unit.get('id')}")
    return findings


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("request")
    parser.add_argument("plan")
    args = parser.parse_args()
    request = json.loads(Path(args.request).read_text(encoding="utf-8"))
    plan = json.loads(Path(args.plan).read_text(encoding="utf-8"))
    findings = check(request, plan)
    if findings:
        print("\n".join(findings))
        return 1
    print("Combination Workset plan check passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
