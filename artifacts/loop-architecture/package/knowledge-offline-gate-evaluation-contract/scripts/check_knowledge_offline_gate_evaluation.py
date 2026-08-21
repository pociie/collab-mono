#!/usr/bin/env python3
"""Evaluate the provider-neutral offline knowledge gate dataset."""

from __future__ import annotations

import argparse
import json
import re
from collections import defaultdict
from pathlib import Path
from typing import Any


PACKAGE = Path(__file__).resolve().parents[1]
SCHEMA = json.loads(
    (PACKAGE / "schemas" / "knowledge-offline-gate-evaluation.schema.json").read_text(
        encoding="utf-8"
    )
)
REQUIRED_FAMILIES = {
    "sufficient_baseline", "no_match", "unavailable", "arbitrary_fallback",
    "derived_authority", "portability", "score_confidence", "historical_plan",
    "stale_conflict", "normalized_equivalence",
}
FORBIDDEN_KEYS = {
    "provider", "querymode", "endpoint", "workspace", "corpusworkspace",
    "rawresponse", "score", "documentscore", "documentcount", "embeddingmodel",
    "prompt", "transcript", "reasoning", "terminalhandle", "runtimehandle",
    "credential", "secret", "apikey", "accesstoken",
}
ABSOLUTE = re.compile(
    r"(?<![:A-Za-z0-9._-])/(?!/)(?:Users|home|root|private|tmp|var|etc|opt|Volumes)(?:/[^\s,;)\]}`'\"<>]*)?"
    r"|(?<![:A-Za-z0-9._-])/(?!/)(?:[A-Za-z0-9._~-]+/)+[A-Za-z0-9._~-]+"
    r"|(?<![A-Za-z0-9])[A-Za-z]:[\\/][^\s,;)\]}`'\"<>]*"
    r"|(?<![:\\/A-Za-z0-9])(?:\\\\|//)[^\\/\s]+[\\/][^\\/\s]+"
    r"|(?<![A-Za-z0-9._-])~[\\/][^\s,;)\]}`'\"<>]*"
)
SENSITIVE_VALUE = re.compile(
    r"\b(?:credential|secret|password|api[-_ ]?key|access[-_ ]?token|"
    r"auth[-_ ]?token|client[-_ ]?secret|bearer[-_ ]?token|raw[-_ ]?prompt|"
    r"transcript|private[-_ ]?reasoning|terminal[-_ ]?handle|runtime[-_ ]?handle)\b",
    re.IGNORECASE,
)
SECRET_SHAPE = re.compile(
    r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"
    r"|\bAKIA[0-9A-Z]{16}\b"
    r"|\bgh[pousr]_[A-Za-z0-9]{20,}\b"
    r"|\bxox[baprs]-[A-Za-z0-9-]{16,}\b"
    r"|\bsk-(?:proj-|test-)?[A-Za-z0-9_-]{16,}\b"
    r"|\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b"
)
MECHANISM_VALUE = re.compile(
    r"(?:^|[:/_= .-])(?:lightrag|query[-_ ]?(?:mode|strategy)|"
    r"(?:dense|sparse)[-_ ]?query|endpoint(?:[-_ ]?(?:url|uri|id))?|"
    r"tenant[-_ ]?workspace|storage(?:[-_ ]?(?:id|path|bucket))?|"
    r"index(?:[-_ ]?(?:id|name|path))?|corpus[-_ ]?workspace|"
    r"private[-_]?workspace|raw[-_]?response|document[-_]?score|embedding[-_]?model|"
    r"hybrid|provider[:/=][A-Za-z0-9._-]+)(?:$|[:/_= .-])",
    re.IGNORECASE,
)


def normalized(value: str) -> str:
    return re.sub(r"[^a-z]", "", value.lower())


def unknown_field_findings(
    value: Any,
    schema: dict[str, Any] = SCHEMA,
    root: dict[str, Any] = SCHEMA,
    pointer: str = "$",
) -> list[str]:
    """Reject closed-schema bypass fields before portability or semantic checks."""

    if "$ref" in schema:
        resolved: Any = root
        for part in str(schema["$ref"])[2:].split("/"):
            resolved = resolved.get(part.replace("~1", "/").replace("~0", "~"), {})
        schema = resolved if isinstance(resolved, dict) else {}
    findings: list[str] = []
    if isinstance(value, dict):
        properties = schema.get("properties", {})
        if schema.get("additionalProperties") is False:
            findings.extend(
                f"{pointer}.{key} is not allowed" for key in sorted(set(value) - set(properties))
            )
        for key, child in value.items():
            child_schema = properties.get(key)
            if isinstance(child_schema, dict):
                findings.extend(unknown_field_findings(child, child_schema, root, f"{pointer}.{key}"))
    elif isinstance(value, list) and isinstance(schema.get("items"), dict):
        for index, child in enumerate(value):
            findings.extend(
                unknown_field_findings(child, schema["items"], root, f"{pointer}[{index}]")
            )
    return findings


def inspect_portability(value: Any, pointer: str = "$") -> list[str]:
    findings: list[str] = []
    if isinstance(value, dict):
        for key, child in value.items():
            child_pointer = f"{pointer}.{key}"
            if normalized(key) in FORBIDDEN_KEYS:
                findings.append(f"private or provider field is forbidden: {child_pointer}")
            findings.extend(inspect_portability(child, child_pointer))
    elif isinstance(value, list):
        for index, child in enumerate(value):
            findings.extend(inspect_portability(child, f"{pointer}[{index}]"))
    elif isinstance(value, str):
        if ABSOLUTE.search(value):
            findings.append(f"absolute local path is forbidden: {pointer}")
        if SENSITIVE_VALUE.search(value):
            findings.append(f"sensitive or runtime-private value is forbidden: {pointer}")
        if SECRET_SHAPE.search(value):
            findings.append(f"secret-shaped value is forbidden: {pointer}")
        portable_value = (
            value.lower()
            .replace("provider-neutral", "")
            .replace("workspace-memory", "")
            .replace("adapter-private", "")
        )
        if MECHANISM_VALUE.search(portable_value):
            findings.append(f"provider or adapter-private value is forbidden: {pointer}")
    return findings


def derive(signals: dict[str, Any]) -> tuple[str, str]:
    if any(signals.get(key) for key in (
        "arbitraryFallbackUsed", "keywordDerivedAuthority", "providerMetadataPresent",
        "absolutePathPresent", "scoreUsedAsConfidence", "historicalPlanUsedAsCurrent",
        "staleMaterial", "blockedConflict",
    )):
        return "blocked", "stop"
    retrieval = signals.get("retrievalStatus")
    if retrieval == "no_match":
        return "insufficient", "request_context"
    if retrieval == "unavailable":
        return "unknown", "request_context"
    if retrieval in {"denied", "invalid_response", "stale_corpus"}:
        return "blocked", "stop"
    if retrieval == "partial_result" or int(signals.get("selectedClaimCount", 0)) < int(signals.get("requiredCount", 0)):
        return "insufficient", "request_context"
    if signals.get("projectionAssurance") != "accepted" or signals.get("contextAssurance") != "accepted":
        return "insufficient", "request_context"
    return "sufficient", "continue"


def check(dataset: dict[str, Any]) -> list[str]:
    unknown_fields = unknown_field_findings(dataset)
    if unknown_fields:
        return unknown_fields
    findings: list[str] = inspect_portability(dataset)
    required = {"kind", "datasetId", "datasetRevision", "ruleRef", "cases", "authorityEffect"}
    findings.extend(f"$.{key} is required" for key in sorted(required - set(dataset)))
    if dataset.get("kind") != "knowledge-offline-gate-evaluation/v1":
        findings.append("kind must be knowledge-offline-gate-evaluation/v1")
    if dataset.get("authorityEffect") != "none":
        findings.append("authorityEffect must be none")
    cases = dataset.get("cases") if isinstance(dataset.get("cases"), list) else []
    ids: set[str] = set()
    families: set[str] = set()
    groups: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for index, case in enumerate(cases):
        if not isinstance(case, dict):
            findings.append(f"cases[{index}] must be an object")
            continue
        case_id = str(case.get("caseId", ""))
        missing_case = {"caseId", "family", "signals", "expected", "reasonCodes"} - set(case)
        findings.extend(f"cases[{index}].{key} is required" for key in sorted(missing_case))
        if not case_id or case_id in ids:
            findings.append(f"cases[{index}] caseId is missing or duplicate")
        ids.add(case_id)
        families.add(str(case.get("family", "")))
        signals = case.get("signals") if isinstance(case.get("signals"), dict) else {}
        actual = derive(signals)
        expected = case.get("expected") if isinstance(case.get("expected"), dict) else {}
        if actual != (expected.get("status"), expected.get("recommendation")):
            findings.append(f"{case_id}: expected {expected} but derived {actual}")
        group = case.get("normalizationGroup")
        if group:
            groups[str(group)].append(case)
    missing = REQUIRED_FAMILIES - families
    if missing:
        findings.append(f"dataset is missing required families: {', '.join(sorted(missing))}")
    for group, members in groups.items():
        if len(members) < 2:
            findings.append(f"normalization group {group} requires at least two cases")
            continue
        digests = {member.get("normalizedClaimSetDigest") for member in members}
        expected = {
            (member.get("expected") or {}).get("status") if isinstance(member.get("expected"), dict) else None
            for member in members
        }
        recommendations = {
            (member.get("expected") or {}).get("recommendation") if isinstance(member.get("expected"), dict) else None
            for member in members
        }
        if len(digests) != 1 or None in digests:
            findings.append(f"normalization group {group} must bind one normalized claim-set digest")
        if len(expected) != 1 or len(recommendations) != 1:
            findings.append(f"normalization group {group} must produce one domain assessment")
    return findings


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()
    try:
        value = json.loads(args.input.read_text(encoding="utf-8"))
        findings = check(value) if isinstance(value, dict) else ["input must be an object"]
        case_count = len(value.get("cases", [])) if isinstance(value, dict) and isinstance(value.get("cases"), list) else 0
    except (OSError, json.JSONDecodeError) as error:
        findings = [str(error)]
        case_count = 0
    report = {
        "schemaVersion": "knowledge-offline-gate-evaluation-report/v1",
        "status": "report_only",
        "caseCount": case_count,
        "acceptedAsEvidence": not findings,
        "authorityEffect": "none",
        "findings": findings,
    }
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 1 if findings else 0


if __name__ == "__main__":
    raise SystemExit(main())
