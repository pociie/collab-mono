#!/usr/bin/env python3
"""Check one population-shard plan against its exact frozen request."""

from __future__ import annotations

import argparse
import importlib.util
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
IMPLEMENTATION = ROOT / "algorithms/population-shard-planning/implementation.py"
SPEC = importlib.util.spec_from_file_location("population_shard_planning", IMPLEMENTATION)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def check(request, plan):
    expected = MODULE.resolve(request)
    findings = []
    if plan != expected:
        findings.append("plan does not match deterministic population shard planning")
    if plan.get("itemCount") != len(plan.get("assignments", [])):
        findings.append("assignment count does not cover the frozen population")
    if sum(plan.get("shardCounts", {}).values()) != plan.get("itemCount"):
        findings.append("shard counts do not settle every population identity")
    if plan.get("routingEffect") != "none" or plan.get("topologySelectionEffect") != "none":
        findings.append("population sharding must not select routing or topology")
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
    print("Population shard plan check passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
