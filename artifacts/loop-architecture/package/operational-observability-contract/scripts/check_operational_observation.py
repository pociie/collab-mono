#!/usr/bin/env python3
"""Report-only validation for operational observation snapshots."""

from __future__ import annotations

import argparse
import json
import math
import re
from datetime import datetime
from pathlib import Path
from typing import Any

KIND = "operational-observation-snapshot/v1"
CONTRACT_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CATALOG = CONTRACT_ROOT / "vocabularies/operational-metric-catalog.json"
SENSITIVE_KEYS = {
    "chainofthought",
    "credential",
    "email",
    "environmentdump",
    "hiddenreasoning",
    "privatedeliberation",
    "rawprompt",
    "secret",
    "sourcecontent",
    "terminaltranscript",
    "tokenvalue",
    "transcript",
}


def normalized_key(value: str) -> str:
    return re.sub(r"[^a-z]", "", value.lower())


def sensitive_pointers(value: Any, pointer: str = "$") -> list[str]:
    found: list[str] = []
    if isinstance(value, dict):
        for key, child in value.items():
            if normalized_key(str(key)) in SENSITIVE_KEYS:
                found.append(f"{pointer}.{key}")
            found.extend(sensitive_pointers(child, f"{pointer}.{key}"))
    elif isinstance(value, list):
        for index, child in enumerate(value):
            found.extend(sensitive_pointers(child, f"{pointer}[{index}]"))
    return found


def parse_time(value: Any) -> datetime | None:
    if not isinstance(value, str):
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None


def catalog_metrics(catalog: dict[str, Any]) -> dict[str, dict[str, Any]]:
    metrics = catalog.get("metrics") if isinstance(catalog.get("metrics"), list) else []
    return {
        item["id"]: item
        for item in metrics
        if isinstance(item, dict) and isinstance(item.get("id"), str)
    }


def check_catalog(catalog: dict[str, Any]) -> list[tuple[str, str]]:
    findings: list[tuple[str, str]] = []
    if catalog.get("kind") != "operational-metric-catalog/v1":
        findings.append(("issue", "metric catalog kind must be operational-metric-catalog/v1"))
    families = set(catalog.get("families", []))
    policy = catalog.get("dimensionPolicy") if isinstance(catalog.get("dimensionPolicy"), dict) else {}
    allowed = set(policy.get("allowed", []))
    forbidden = set(policy.get("forbidden", []))
    closed_values = policy.get("closedValues") if isinstance(policy.get("closedValues"), dict) else {}
    max_values = policy.get("maxValuesPerDimension")
    max_series = policy.get("maxSeriesPerWorkloadCell")
    if allowed.intersection(forbidden):
        findings.append(("issue", "metric catalog dimension policy overlaps allowed and forbidden keys"))
    if set(closed_values) != allowed:
        findings.append(("issue", "metric catalog requires one closed value vocabulary for every allowed dimension"))
    if max_values != 16:
        findings.append(("issue", "metric catalog maxValuesPerDimension must be 16"))
    if max_series != 256:
        findings.append(("issue", "metric catalog maxSeriesPerWorkloadCell must be 256"))
    for name, values in closed_values.items():
        if (
            not isinstance(values, list)
            or not values
            or len(values) > 16
            or not all(isinstance(value, str) for value in values)
            or len(set(values)) != len(values)
        ):
            findings.append(("issue", f"metric catalog dimension {name} requires 1..16 unique closed values"))
    seen: set[str] = set()
    metrics = catalog.get("metrics") if isinstance(catalog.get("metrics"), list) else []
    for index, raw in enumerate(metrics):
        item = raw if isinstance(raw, dict) else {}
        metric_id = item.get("id")
        if not isinstance(metric_id, str) or not metric_id:
            findings.append(("issue", f"metric catalog entry {index} requires id"))
        elif metric_id in seen:
            findings.append(("issue", f"duplicate metric catalog id: {metric_id}"))
        else:
            seen.add(metric_id)
        if item.get("family") not in families:
            findings.append(("issue", f"metric catalog entry {metric_id} has unknown family"))
        required = set(item.get("requiredDimensions", []))
        optional = set(item.get("optionalDimensions", []))
        if required.intersection(optional):
            findings.append(("issue", f"metric catalog entry {metric_id} repeats required dimensions as optional"))
        unknown = required.union(optional) - allowed
        if unknown:
            findings.append(("issue", f"metric catalog entry {metric_id} uses unknown dimensions: {sorted(unknown)}"))
        if not item.get("aggregationOperators"):
            findings.append(("issue", f"metric catalog entry {metric_id} requires aggregationOperators"))
        if not item.get("sourceKinds"):
            findings.append(("issue", f"metric catalog entry {metric_id} requires sourceKinds"))
    return findings


def check(snapshot: dict[str, Any], catalog: dict[str, Any]) -> list[tuple[str, str]]:
    findings: list[tuple[str, str]] = check_catalog(catalog)
    if snapshot.get("kind") != KIND:
        findings.append(("issue", f"kind must be {KIND}"))
    if snapshot.get("authorityEffect") != "none":
        findings.append(("issue", "snapshot authorityEffect must be none"))

    observed_at = parse_time(snapshot.get("observedAt"))
    scope = snapshot.get("scope") if isinstance(snapshot.get("scope"), dict) else {}
    window = scope.get("window") if isinstance(scope.get("window"), dict) else {}
    started_at = parse_time(window.get("startedAt"))
    ended_at = parse_time(window.get("endedAt"))
    if not observed_at or not started_at or not ended_at:
        findings.append(("issue", "observedAt and scope window must be ISO date-times"))
    elif started_at > ended_at or ended_at > observed_at:
        findings.append(("issue", "scope window must satisfy startedAt <= endedAt <= observedAt"))

    populations = scope.get("populations") if isinstance(scope.get("populations"), list) else []
    population_kinds: set[str] = set()
    for index, item in enumerate(populations):
        if not isinstance(item, dict):
            findings.append(("issue", f"scope.populations[{index}] must be an object"))
            continue
        kind = item.get("entityKind")
        if not isinstance(kind, str) or not kind:
            findings.append(("issue", f"scope.populations[{index}].entityKind is required"))
        elif kind in population_kinds:
            findings.append(("issue", f"duplicate population entityKind: {kind}"))
        else:
            population_kinds.add(kind)
        for field in ("includedCount", "excludedCount"):
            value = item.get(field)
            if not isinstance(value, int) or value < 0:
                findings.append(("issue", f"scope.populations[{index}].{field} must be a non-negative integer"))

    adapters = snapshot.get("sourceAdapters") if isinstance(snapshot.get("sourceAdapters"), list) else []
    adapter_refs: set[str] = set()
    source_kinds: set[str] = set()
    for index, item in enumerate(adapters):
        if not isinstance(item, dict):
            findings.append(("issue", f"sourceAdapters[{index}] must be an object"))
            continue
        adapter_ref = item.get("adapterRef")
        if not isinstance(adapter_ref, str) or not adapter_ref:
            findings.append(("issue", f"sourceAdapters[{index}].adapterRef is required"))
        elif adapter_ref in adapter_refs:
            findings.append(("issue", f"duplicate source adapter: {adapter_ref}"))
        else:
            adapter_refs.add(adapter_ref)
        if isinstance(item.get("sourceKind"), str):
            source_kinds.add(item["sourceKind"])
        captured_at = parse_time(item.get("capturedAt"))
        if not captured_at:
            findings.append(("issue", f"sourceAdapters[{index}].capturedAt must be an ISO date-time"))
        elif observed_at and captured_at > observed_at:
            findings.append(("issue", f"sourceAdapters[{index}] was captured after observedAt"))
        if not isinstance(item.get("sourceRefs"), list) or not item.get("sourceRefs"):
            findings.append(("issue", f"sourceAdapters[{index}].sourceRefs must not be empty"))

    policy = catalog.get("dimensionPolicy") if isinstance(catalog.get("dimensionPolicy"), dict) else {}
    allowed_dimensions = set(policy.get("allowed", []))
    forbidden_dimensions = set(policy.get("forbidden", []))
    closed_values = policy.get("closedValues") if isinstance(policy.get("closedValues"), dict) else {}
    max_dimensions = policy.get("maxDimensionsPerObservation", 0)
    metrics = catalog_metrics(catalog)
    if not metrics:
        findings.append(("issue", "metric catalog has no metrics"))

    observations = snapshot.get("observations") if isinstance(snapshot.get("observations"), list) else []
    observation_ids: set[str] = set()
    observation_quality: dict[str, str] = {}
    identity_keys: set[tuple[str, str]] = set()
    for index, raw in enumerate(observations):
        item = raw if isinstance(raw, dict) else {}
        observation_id = item.get("observationId")
        if not isinstance(observation_id, str) or not observation_id:
            findings.append(("issue", f"observations[{index}].observationId is required"))
        elif observation_id in observation_ids:
            findings.append(("issue", f"duplicate observationId: {observation_id}"))
        else:
            observation_ids.add(observation_id)
            observation_quality[observation_id] = str(item.get("quality", ""))

        metric_id = item.get("metricId")
        definition = metrics.get(metric_id) if isinstance(metric_id, str) else None
        if not definition:
            findings.append(("issue", f"observations[{index}] uses unknown metricId: {metric_id}"))
            continue
        if item.get("family") != definition.get("family"):
            findings.append(("issue", f"observations[{index}] family does not match catalog"))
        if item.get("unit") != definition.get("unit"):
            findings.append(("issue", f"observations[{index}] unit does not match catalog"))
        if item.get("aggregationOperator") not in definition.get("aggregationOperators", []):
            findings.append(("issue", f"observations[{index}] aggregationOperator is not allowed by catalog"))
        if source_kinds and not source_kinds.intersection(definition.get("sourceKinds", [])):
            findings.append(("issue", f"observations[{index}] has no compatible source adapter kind"))

        dimensions = item.get("dimensions") if isinstance(item.get("dimensions"), dict) else {}
        dimension_keys = set(dimensions)
        if not isinstance(max_dimensions, int) or len(dimension_keys) > max_dimensions:
            findings.append(("issue", f"observations[{index}] exceeds the dimension cardinality budget"))
        for key in sorted(dimension_keys):
            if key in forbidden_dimensions:
                findings.append(("issue", f"observations[{index}] uses forbidden high-cardinality dimension: {key}"))
            elif key not in allowed_dimensions:
                findings.append(("issue", f"observations[{index}] uses unknown dimension: {key}"))
            elif dimensions[key] not in closed_values.get(key, []):
                findings.append(("issue", f"observations[{index}] uses uncataloged dimension value: {key}={dimensions[key]}"))
        required_dimensions = set(definition.get("requiredDimensions", []))
        optional_dimensions = set(definition.get("optionalDimensions", []))
        missing_dimensions = required_dimensions - dimension_keys
        unexpected_dimensions = dimension_keys - required_dimensions - optional_dimensions
        if missing_dimensions:
            findings.append(("issue", f"observations[{index}] is missing dimensions: {sorted(missing_dimensions)}"))
        if unexpected_dimensions:
            findings.append(("issue", f"observations[{index}] has dimensions not allowed for metric: {sorted(unexpected_dimensions)}"))

        identity = (str(metric_id), json.dumps(dimensions, sort_keys=True))
        if identity in identity_keys:
            findings.append(("issue", f"duplicate metric and dimension identity: {metric_id}"))
        identity_keys.add(identity)

        quality = item.get("quality")
        value = item.get("value")
        limitations = item.get("limitationCodes") if isinstance(item.get("limitationCodes"), list) else []
        if quality == "unavailable":
            if value is not None:
                findings.append(("issue", f"observations[{index}] unavailable value must be null"))
            if not limitations:
                findings.append(("issue", f"observations[{index}] unavailable observation needs a limitation code"))
        elif not isinstance(value, (int, float)) or isinstance(value, bool):
            findings.append(("issue", f"observations[{index}] available value must be numeric"))
        if not isinstance(item.get("sourceRefs"), list) or not item.get("sourceRefs"):
            findings.append(("issue", f"observations[{index}].sourceRefs must not be empty"))

        if definition.get("unit") == "ratio":
            numerator = item.get("numerator")
            denominator = item.get("denominator")
            if not isinstance(numerator, (int, float)) or not isinstance(denominator, (int, float)) or denominator <= 0:
                findings.append(("issue", f"observations[{index}] ratio requires a positive denominator and numeric numerator"))
            elif isinstance(value, (int, float)) and not math.isclose(value, numerator / denominator, rel_tol=1e-8, abs_tol=1e-8):
                findings.append(("issue", f"observations[{index}] ratio value does not match numerator/denominator"))
        elif "numerator" in item or "denominator" in item:
            findings.append(("issue", f"observations[{index}] non-ratio metric must not declare numerator/denominator"))

        distribution = item.get("distribution")
        if item.get("aggregationOperator") == "distribution":
            if not isinstance(distribution, dict):
                findings.append(("issue", f"observations[{index}] distribution aggregation requires distribution data"))
            else:
                values = [distribution.get(name) for name in ("minimum", "p50", "p95", "maximum")]
                if not all(isinstance(entry, (int, float)) for entry in values) or values != sorted(values):
                    findings.append(("issue", f"observations[{index}] distribution must satisfy minimum <= p50 <= p95 <= maximum"))
                if not isinstance(distribution.get("sampleCount"), int) or distribution.get("sampleCount", 0) < 1:
                    findings.append(("issue", f"observations[{index}] distribution needs a positive sampleCount"))
        elif distribution is not None:
            findings.append(("issue", f"observations[{index}] distribution data requires distribution aggregation"))

    signals = snapshot.get("signals") if isinstance(snapshot.get("signals"), list) else []
    signal_ids: set[str] = set()
    for index, raw in enumerate(signals):
        item = raw if isinstance(raw, dict) else {}
        signal_id = item.get("signalId")
        if not isinstance(signal_id, str) or not signal_id:
            findings.append(("issue", f"signals[{index}].signalId is required"))
        elif signal_id in signal_ids:
            findings.append(("issue", f"duplicate signalId: {signal_id}"))
        else:
            signal_ids.add(signal_id)
        refs = item.get("metricRefs") if isinstance(item.get("metricRefs"), list) else []
        unknown_refs = sorted(set(refs) - observation_ids)
        if unknown_refs:
            findings.append(("issue", f"signals[{index}] references unknown observations: {unknown_refs}"))
        if item.get("authorityEffect") != "none":
            findings.append(("issue", f"signals[{index}].authorityEffect must be none"))
        if item.get("state") == "threshold_breached" and not item.get("decisionOwnerRef"):
            findings.append(("issue", f"signals[{index}] threshold breach requires decisionOwnerRef"))
        if item.get("state") in {"improving", "degrading", "threshold_breached"}:
            weak = [ref for ref in refs if observation_quality.get(ref) in {"inferred", "unavailable"}]
            if weak:
                findings.append(("issue", f"signals[{index}] actionable state uses inferred or unavailable observations: {weak}"))
        if not isinstance(item.get("guardrailRefs"), list) or not item.get("guardrailRefs"):
            findings.append(("issue", f"signals[{index}].guardrailRefs must not be empty"))

    privacy = snapshot.get("privacy") if isinstance(snapshot.get("privacy"), dict) else {}
    if privacy.get("containsSensitiveData") is not False:
        findings.append(("issue", "privacy.containsSensitiveData must be false"))
    if privacy.get("highCardinalityRefsExternalized") is not True:
        findings.append(("issue", "privacy.highCardinalityRefsExternalized must be true"))
    for pointer in sensitive_pointers(snapshot):
        findings.append(("issue", f"forbidden sensitive field: {pointer}"))
    return findings


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--catalog", type=Path, default=DEFAULT_CATALOG)
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()
    try:
        snapshot = json.loads(args.input.read_text(encoding="utf-8"))
        catalog = json.loads(args.catalog.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        print(json.dumps({"issues": [str(error)]}) if args.format == "json" else f"- issue: {error}")
        return 1
    findings = check(snapshot if isinstance(snapshot, dict) else {}, catalog if isinstance(catalog, dict) else {})
    if args.format == "json":
        print(json.dumps({"findings": [{"severity": severity, "message": message} for severity, message in findings]}, indent=2))
    else:
        print("# Operational Observation Check")
        print("\n- ok" if not findings else "")
        for severity, message in findings:
            print(f"- {severity}: {message}")
    issues = any(severity == "issue" for severity, _ in findings)
    warnings = any(severity == "warning" for severity, _ in findings)
    return 1 if issues or (args.strict and warnings) else 0


if __name__ == "__main__":
    raise SystemExit(main())
