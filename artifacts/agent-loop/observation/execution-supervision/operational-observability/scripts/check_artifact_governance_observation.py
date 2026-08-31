#!/usr/bin/env python3
"""Validate bounded, report-only artifact-governance observations."""

from __future__ import annotations

import argparse
import json
import math
import re
from datetime import datetime
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_PROFILE = ROOT / "vocabularies/artifact-governance-metric-profile.json"
DIGEST = re.compile(r"^sha256:[0-9a-f]{64}$")


def check(observation: dict[str, Any], profile: dict[str, Any]) -> list[str]:
    findings: list[str] = []
    if profile.get("kind") != "artifact-governance-metric-profile/v1":
        findings.append("profile kind must be artifact-governance-metric-profile/v1")
    if profile.get("authorityEffect") != "none":
        findings.append("profile authorityEffect must be none")
    if observation.get("kind") != "artifact-governance-observation/v1":
        findings.append("observation kind must be artifact-governance-observation/v1")
    if observation.get("authorityEffect") != "none":
        findings.append("observation authorityEffect must be none")
    try:
        datetime.fromisoformat(str(observation.get("observedAt", "")).replace("Z", "+00:00"))
    except ValueError:
        findings.append("observedAt must be an ISO date-time")

    policy = profile.get("dimensionPolicy", {})
    allowed = policy.get("allowed", {})
    forbidden = set(policy.get("forbidden", []))
    metrics = profile.get("metrics", [])
    metric_by_id = {item.get("id"): item for item in metrics if isinstance(item, dict)}
    if len(metric_by_id) != len(metrics):
        findings.append("metric ids must be unique and non-empty")
    if policy.get("maxDimensions") != 6 or policy.get("maxSeriesPerWorkloadCell") != 256:
        findings.append("profile must preserve the six-dimension and 256-series budgets")
    for dimension, values in allowed.items():
        if not values or len(values) > 16 or len(values) != len(set(values)):
            findings.append(f"dimension {dimension} must have 1..16 unique closed values")

    subject_refs = observation.get("subjectRefs", [])
    if (
        not subject_refs
        or len(subject_refs) != len(set(subject_refs))
        or any(not isinstance(item, str) or not DIGEST.fullmatch(item) for item in subject_refs)
    ):
        findings.append("subjectRefs must contain content-addressed sha256 references")

    identities: set[tuple[str, str]] = set()
    for index, raw in enumerate(observation.get("metrics", [])):
        item = raw if isinstance(raw, dict) else {}
        prefix = f"metrics[{index}]"
        definition = metric_by_id.get(item.get("metricId"))
        if not definition:
            findings.append(f"{prefix} uses an unknown metricId")
            continue
        if item.get("unit") != definition.get("unit"):
            findings.append(f"{prefix} unit does not match the profile")
        dimensions = item.get("dimensions", {}) if isinstance(item.get("dimensions"), dict) else {}
        if len(dimensions) > policy.get("maxDimensions", 0):
            findings.append(f"{prefix} exceeds the dimension budget")
        for key, value in dimensions.items():
            if key in forbidden:
                findings.append(f"{prefix} uses forbidden high-cardinality dimension {key}")
            elif key not in allowed:
                findings.append(f"{prefix} uses unknown dimension {key}")
            elif value not in allowed[key]:
                findings.append(f"{prefix} uses uncataloged dimension value {key}={value}")
        identity = (str(item.get("metricId")), json.dumps(dimensions, sort_keys=True))
        if identity in identities:
            findings.append(f"{prefix} duplicates a metric/dimension identity")
        identities.add(identity)

        state = item.get("state")
        value = item.get("value")
        limitations = item.get("limitationCodes", [])
        if state == "observed":
            if not isinstance(value, (int, float)) or isinstance(value, bool):
                findings.append(f"{prefix} observed value must be numeric")
        elif state in {"unavailable", "not_applicable", "omitted"}:
            if value is not None:
                findings.append(f"{prefix} non-observed value must be null")
            if not limitations:
                findings.append(f"{prefix} non-observed state requires a limitation code")
        else:
            findings.append(f"{prefix} has an invalid state")

        numerator = item.get("numerator")
        denominator = item.get("denominator")
        if definition.get("unit") == "ratio" and state == "observed":
            if (
                not isinstance(numerator, (int, float))
                or isinstance(numerator, bool)
                or not isinstance(denominator, (int, float))
                or isinstance(denominator, bool)
                or denominator <= 0
            ):
                findings.append(f"{prefix} observed ratio requires numeric numerator and positive denominator")
            elif isinstance(value, (int, float)) and not math.isclose(value, numerator / denominator):
                findings.append(f"{prefix} ratio value does not match numerator/denominator")
        elif numerator is not None or denominator is not None:
            findings.append(f"{prefix} must omit ratio operands as null")

        refs = item.get("sourceRefs", [])
        if not refs or any(not isinstance(ref, str) or not DIGEST.fullmatch(ref) for ref in refs):
            findings.append(f"{prefix} sourceRefs must be content-addressed sha256 references")

    serialized = json.dumps(observation)
    if re.search(
        r"(?:/Users/|/home/|[A-Za-z]:\\\\Users\\\\|term_[0-9a-f]{8,}|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})",
        serialized,
        re.I,
    ):
        findings.append("observation contains a machine path, email-like value, or runtime terminal handle")
    return findings


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    parser.add_argument("--profile", default=str(DEFAULT_PROFILE))
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()
    observation = json.loads(Path(args.input).read_text(encoding="utf-8"))
    profile = json.loads(Path(args.profile).read_text(encoding="utf-8"))
    findings = check(observation, profile)
    if args.format == "json":
        print(json.dumps({"valid": not findings, "authorityEffect": "none", "findings": findings}, indent=2))
    else:
        print(f"{'PASS' if not findings else 'FAIL'} artifact governance observation ({len(findings)} findings)")
        for finding in findings:
            print(f"- {finding}")
    return 1 if findings and args.strict else 0


if __name__ == "__main__":
    raise SystemExit(main())
