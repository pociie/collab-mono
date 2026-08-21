#!/usr/bin/env python3
"""Validate a portable agent knowledge-consumption receipt."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any


PACKAGE = Path(__file__).resolve().parents[1]
SCHEMA = json.loads(
    (PACKAGE / "schemas" / "agent-knowledge-consumption-receipt.schema.json").read_text(
        encoding="utf-8"
    )
)
STATES = (
    "available", "discovered", "retrieved", "selected", "delivered", "applied", "accepted"
)
FORBIDDEN_KEYS = {
    "provider", "querymode", "endpoint", "workspace", "corpusworkspace",
    "rawresponse", "score", "prompt", "transcript", "reasoning", "terminalhandle",
    "runtimehandle", "credential", "secret", "apikey", "accesstoken",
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
                findings.append(f"private or provider field is forbidden: {child_pointer}")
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


def check(receipt: dict[str, Any]) -> list[str]:
    unknown_fields = unknown_field_findings(receipt)
    if unknown_fields:
        return unknown_fields
    findings = inspect_portability(receipt)
    required = {
        "kind", "receiptId", "consumerRef", "objectiveRef", "channel",
        "sourceNamespace", "sourceRef", "sourceDigest", "disclosure",
        "consumptionState", "evidenceRefs", "omissions", "freshness",
        "limitations", "portable", "authorityEffect",
    }
    findings.extend(f"$.{key} is required" for key in sorted(required - set(receipt)))
    if receipt.get("kind") != "agent-knowledge-consumption-receipt/v1":
        findings.append("kind must be agent-knowledge-consumption-receipt/v1")
    if receipt.get("authorityEffect") != "none":
        findings.append("authorityEffect must be none")
    if receipt.get("portable") is not True:
        findings.append("portable must be true")
    if not DIGEST.fullmatch(str(receipt.get("sourceDigest", ""))):
        findings.append("sourceDigest must be a sha256 digest")

    channel = receipt.get("channel")
    disclosure = receipt.get("disclosure")
    if channel in {"local_input", "runtime_memory"} and disclosure == "full_content":
        findings.append("local_input and runtime_memory cannot disclose full content")
    if channel == "derived_corpus" and not isinstance(receipt.get("corpusProjectionBinding"), dict):
        findings.append("derived_corpus requires corpusProjectionBinding")
    plan_purpose = receipt.get("planPurpose")
    if channel == "selected_plan":
        if plan_purpose not in {"selected_current", "historical_analysis"}:
            findings.append("selected_plan requires selected_current or historical_analysis purpose")
    elif plan_purpose not in {None, "not_applicable"}:
        findings.append("planPurpose must be not_applicable outside selected_plan")

    state = receipt.get("consumptionState")
    if state not in STATES:
        findings.append("consumptionState is invalid")
    evidence = receipt.get("evidenceRefs")
    if state in STATES[1:] and (not isinstance(evidence, list) or not evidence):
        findings.append("states after available require at least one evidenceRef")
    if state in STATES[3:] and not isinstance(receipt.get("projectionBinding"), dict):
        findings.append("selected or later states require projectionBinding")
    if state in STATES[4:] and not isinstance(receipt.get("executionContextBinding"), dict):
        findings.append("delivered or later states require executionContextBinding")
    acceptance = receipt.get("acceptanceBinding")
    if state == "accepted":
        required_acceptance = {
            "subjectRef", "subjectDigest", "decisionRef", "decisionDigest",
            "deciderRef", "eligibilitySourceRef", "authorityPolicyRef",
            "authorityPolicyDigest",
        }
        if not isinstance(acceptance, dict):
            findings.append("accepted requires an exact acceptanceBinding")
        else:
            missing = required_acceptance - set(acceptance)
            if missing:
                findings.append(
                    "acceptanceBinding is missing exact acceptance fields: "
                    + ", ".join(sorted(missing))
                )
            for field in (
                "subjectDigest", "decisionDigest", "authorityPolicyDigest"
            ):
                if not DIGEST.fullmatch(str(acceptance.get(field, ""))):
                    findings.append(f"acceptanceBinding.{field} must be a sha256 digest")
            for field in (
                "subjectRef", "decisionRef", "deciderRef", "eligibilitySourceRef",
                "authorityPolicyRef",
            ):
                if not str(acceptance.get(field, "")).strip():
                    findings.append(f"acceptanceBinding.{field} is required")
    elif acceptance is not None:
        findings.append("acceptanceBinding is valid only for accepted consumptionState")

    if channel == "runtime_memory":
        namespace = str(receipt.get("sourceNamespace", ""))
        source_ref = str(receipt.get("sourceRef", ""))
        source_digest = str(receipt.get("sourceDigest", ""))
        projection = receipt.get("projectionBinding")
        memory = receipt.get("workspaceMemoryBinding")
        if not re.fullmatch(r"workspace-memory:[A-Za-z0-9._-]+", namespace):
            findings.append("runtime_memory requires a source-namespaced workspace-memory namespace")
        if not source_ref.startswith(f"{namespace}:"):
            findings.append("runtime_memory sourceRef must be scoped by sourceNamespace")
        if not isinstance(receipt.get("projectionBinding"), dict):
            findings.append("runtime_memory requires projectionBinding provenance")
        if not isinstance(memory, dict):
            findings.append("runtime_memory requires workspaceMemoryBinding provenance")
        else:
            if memory.get("sourceNamespace") != namespace:
                findings.append("workspaceMemoryBinding sourceNamespace must match sourceNamespace")
            if not memory.get("projectionRef") or not DIGEST.fullmatch(
                str(memory.get("projectionDigest", ""))
            ):
                findings.append("workspaceMemoryBinding requires Projection ref and sha256 digest")
            if isinstance(projection, dict):
                if projection.get("recordRef") != source_ref or memory.get("projectionRef") != source_ref:
                    findings.append(
                        "runtime_memory sourceRef, projectionBinding recordRef, and "
                        "workspaceMemoryBinding projectionRef must match exactly"
                    )
                if projection.get("digest") != source_digest or memory.get(
                    "projectionDigest"
                ) != source_digest:
                    findings.append(
                        "runtime_memory sourceDigest, projectionBinding digest, and "
                        "workspaceMemoryBinding projectionDigest must match exactly"
                    )
    elif receipt.get("workspaceMemoryBinding") is not None:
        findings.append("workspaceMemoryBinding is valid only for runtime_memory")
    for name in ("projectionBinding", "executionContextBinding", "corpusProjectionBinding"):
        binding = receipt.get(name)
        if isinstance(binding, dict) and (
            not binding.get("recordRef") or not DIGEST.fullmatch(str(binding.get("digest", "")))
        ):
            findings.append(f"{name} requires a recordRef and sha256 digest")
    return findings


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()
    try:
        value = json.loads(args.input.read_text(encoding="utf-8"))
        findings = check(value) if isinstance(value, dict) else ["input must be an object"]
    except (OSError, json.JSONDecodeError) as error:
        findings = [str(error)]
    report = {
        "schemaVersion": "agent-knowledge-consumption-check-report/v1",
        "status": "report_only",
        "acceptedAsEvidence": not findings,
        "authorityEffect": "none",
        "findings": findings,
    }
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 1 if findings else 0


if __name__ == "__main__":
    raise SystemExit(main())
