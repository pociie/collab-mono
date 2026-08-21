#!/usr/bin/env python3
"""Validate provider-neutral knowledge-context assessment semantics."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any


PACKAGE = Path(__file__).resolve().parents[1]
SCHEMA = json.loads(
    (PACKAGE / "schemas" / "knowledge-context-assessment.schema.json").read_text(
        encoding="utf-8"
    )
)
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
DIGEST = re.compile(r"^sha256:[0-9a-f]{64}$")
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


def inspect_portability(value: Any, pointer: str = "$", field: str = "") -> list[str]:
    findings: list[str] = []
    if isinstance(value, dict):
        for key, child in value.items():
            child_pointer = f"{pointer}.{key}"
            if normalized(key) in FORBIDDEN_KEYS:
                findings.append(f"provider mechanism field is forbidden: {child_pointer}")
            findings.extend(inspect_portability(child, child_pointer, key))
    elif isinstance(value, list):
        for index, child in enumerate(value):
            findings.extend(inspect_portability(child, f"{pointer}[{index}]", field))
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


def check(packet: dict[str, Any]) -> list[str]:
    unknown_fields = unknown_field_findings(packet)
    if unknown_fields:
        return unknown_fields
    findings = inspect_portability(packet)
    required = {
        "kind", "assessmentId", "need", "retrievalObservation", "projection",
        "executionContext", "coverage", "claimDispositions", "conflicts",
        "staleClaimRefs", "unknowns", "missingRequirements", "safety",
        "assessment", "authorityEffect",
    }
    findings.extend(f"$.{key} is required" for key in sorted(required - set(packet)))
    if packet.get("kind") != "knowledge-context-assessment/v1":
        findings.append("kind must be knowledge-context-assessment/v1")
    if packet.get("authorityEffect") != "none":
        findings.append("authorityEffect must be none")

    need = packet.get("need") if isinstance(packet.get("need"), dict) else {}
    requirements = need.get("requirements") if isinstance(need.get("requirements"), list) else []
    required_ids = {
        item.get("requirementId") for item in requirements
        if isinstance(item, dict) and item.get("required") is True
    }
    all_ids = [item.get("requirementId") for item in requirements if isinstance(item, dict)]
    if not all_ids or len(all_ids) != len(set(all_ids)):
        findings.append("need requirements must be non-empty with unique requirementId values")

    coverage = packet.get("coverage") if isinstance(packet.get("coverage"), list) else []
    coverage_ids = [item.get("requirementId") for item in coverage if isinstance(item, dict)]
    if sorted(all_ids) != sorted(coverage_ids):
        findings.append("coverage must contain exactly one entry for every need requirement")

    observation = packet.get("retrievalObservation") if isinstance(packet.get("retrievalObservation"), dict) else {}
    candidates = set(observation.get("candidateClaimRefs") or [])
    dispositions = packet.get("claimDispositions") if isinstance(packet.get("claimDispositions"), dict) else {}
    selected = set(dispositions.get("selectedClaimRefs") or [])
    excluded = {
        item.get("claimRef") for item in dispositions.get("excludedClaims", [])
        if isinstance(item, dict) and item.get("claimRef")
    }
    if selected & excluded:
        findings.append("selected and excluded claim refs must be disjoint")
    if not selected.issubset(candidates):
        findings.append("selected claims must be present in retrieval candidates")
    for item in coverage:
        if isinstance(item, dict) and not set(item.get("claimRefs") or []).issubset(selected):
            findings.append(f"coverage {item.get('requirementId')} cites a non-selected claim")

    assessment = packet.get("assessment") if isinstance(packet.get("assessment"), dict) else {}
    status = assessment.get("status")
    recommendation = assessment.get("recommendation")
    expected = {
        "sufficient": {"continue"},
        "insufficient": {"request_context"},
        "blocked": {"stop"},
        "unknown": {"request_context", "stop"},
    }
    if recommendation not in expected.get(status, set()):
        findings.append(f"assessment status {status!r} is incompatible with recommendation {recommendation!r}")

    coverage_by_id = {
        item.get("requirementId"): item for item in coverage if isinstance(item, dict)
    }
    missing = set(packet.get("missingRequirements") or [])
    block_material = any(
        isinstance(item, dict) and item.get("conflictPolicy") == "block_material"
        for item in requirements
    )
    unresolved_material_conflict = any(
        isinstance(item, dict) and item.get("material") and item.get("status") != "resolved"
        for item in packet.get("conflicts", [])
    )
    projection = packet.get("projection") if isinstance(packet.get("projection"), dict) else {}
    context = packet.get("executionContext") if isinstance(packet.get("executionContext"), dict) else {}
    for label, binding in (("projection", projection), ("executionContext", context)):
        if not binding.get("recordRef") or not DIGEST.fullmatch(str(binding.get("digest", ""))):
            findings.append(f"{label} requires a recordRef and sha256 digest")
    safety = packet.get("safety") if isinstance(packet.get("safety"), dict) else {}
    unavailable_statuses = {"no_match", "unavailable", "denied", "invalid_response", "stale_corpus"}
    if status == "sufficient":
        if any(coverage_by_id.get(ref, {}).get("status") != "covered" for ref in required_ids):
            findings.append("sufficient requires every required need to be covered")
        if missing or packet.get("staleClaimRefs") or unresolved_material_conflict:
            findings.append("sufficient cannot hide missing, stale, or blocked-conflict evidence")
        if projection.get("assuranceDecision") != "accepted" or context.get("assuranceDecision") != "accepted":
            findings.append("sufficient requires accepted Projection and Execution Context assurance")
        if observation.get("status") in unavailable_statuses:
            findings.append("non-success retrieval status cannot satisfy a required need")
        if safety.get("injectionDisposition") == "quarantined" or safety.get("privacyDisposition") == "blocked":
            findings.append("sufficient cannot override safety or privacy blockers")
    if block_material and unresolved_material_conflict and (
        status != "blocked" or recommendation != "stop"
    ):
        findings.append("block_material requires blocked/stop for every unresolved material conflict")
    if not str(observation.get("adapterReceiptRef", "")).startswith("receipt:"):
        findings.append("retrieval observation requires an opaque adapterReceiptRef")
    return findings


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()
    try:
        packet = json.loads(args.input.read_text(encoding="utf-8"))
        findings = check(packet) if isinstance(packet, dict) else ["input must be an object"]
    except (OSError, json.JSONDecodeError) as error:
        findings = [str(error)]
    report = {
        "schemaVersion": "knowledge-context-assessment-check-report/v1",
        "status": "report_only",
        "acceptedAsEvidence": not findings,
        "authorityEffect": "none",
        "findings": findings,
    }
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 1 if findings else 0


if __name__ == "__main__":
    raise SystemExit(main())
