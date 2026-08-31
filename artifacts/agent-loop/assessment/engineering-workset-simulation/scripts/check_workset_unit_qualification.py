#!/usr/bin/env python3
"""Check one Workset unit qualification against exact native evidence."""

from __future__ import annotations

import argparse
import importlib.util
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
IMPLEMENTATION = ROOT / "algorithms/combination-workset-unit-qualification/implementation.py"
SPEC = importlib.util.spec_from_file_location("workset_unit_qualification", IMPLEMENTATION)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def check(request, decision):
    expected = MODULE.resolve(request)
    findings = []
    if decision != expected:
        findings.append("decision does not match deterministic Workset unit qualification")
    if decision.get("modelTokenEligible") != (decision.get("classification") == "eligible"):
        findings.append("only a semantically eligible unit may admit model tokens")
    if decision.get("controllerTopologySeparate") is not True:
        findings.append("controller topology must remain separate from subject qualification")
    if decision.get("authorityEffect") != "none":
        findings.append("unit qualification cannot create authority")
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
    print("Workset unit qualification check passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
