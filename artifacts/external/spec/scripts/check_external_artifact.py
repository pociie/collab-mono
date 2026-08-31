#!/usr/bin/env python3
"""Check source-managed external-artifact/v1 records."""

from __future__ import annotations

import argparse
import json
import re
from datetime import date
from pathlib import Path, PurePosixPath
from typing import Any


ID = re.compile(r"^[a-z][a-z0-9_.:/-]+$")
CATEGORIES = {"provider_capability", "tool_surface", "mcp_surface", "external_domain_reference", "adapter_compatibility"}
EFFECTS = {"none", "read_only", "local_mutation", "external_mutation", "mixed"}
AVAILABILITY = {"advertised", "observed", "qualified", "unavailable", "unknown"}
FORBIDDEN_KEYS = {"command", "commands", "argv", "shell", "prompt", "promptBody", "credential", "credentials", "secret", "token", "runtimeHandle", "sessionHandle"}


def duplicates(values: list[Any]) -> set[Any]:
    seen: set[Any] = set()
    return {value for value in values if value in seen or seen.add(value)}


def portable_repository_ref(value: Any) -> bool:
    if not isinstance(value, str) or not value.startswith("artifacts/external/"):
        return False
    if value.startswith("/") or "\\" in value or ".." in PurePosixPath(value).parts:
        return False
    return True


def portable_ref(value: Any) -> bool:
    if not isinstance(value, str) or not value:
        return False
    if value.startswith(("https://", "http://", "knowledge:", "owner:", "qualification:", "artifact:", "port:")):
        return True
    if value.startswith(("/", "~", "file:", "local:")) or "\\" in value or re.match(r"^[A-Za-z]:", value):
        return False
    return ".." not in PurePosixPath(value.split("#", 1)[0]).parts


def scan_forbidden(value: Any, location: str = "$") -> list[str]:
    findings: list[str] = []
    if isinstance(value, dict):
        for key, item in value.items():
            if key in FORBIDDEN_KEYS: findings.append(f"forbidden_private_or_instruction_field:{location}.{key}")
            findings.extend(scan_forbidden(item, f"{location}.{key}"))
    elif isinstance(value, list):
        for index, item in enumerate(value): findings.extend(scan_forbidden(item, f"{location}[{index}]"))
    elif isinstance(value, str) and not portable_ref(value):
        findings.append(f"nonportable_value:{location}")
    return findings


def check(record: dict[str, Any], repo: Path) -> list[str]:
    findings = scan_forbidden(record)
    required = {
        "kind", "schemaVersion", "artifactId", "revision", "category", "status",
        "authorityEffect", "ownerRef", "externalOwnerRefs", "purpose", "factRefs",
        "sourceRefs", "currentness", "capabilities", "adapterRefs", "skillRefs",
        "toolRefs", "mcpRefs", "qualificationRef", "fallback", "limitations",
        "runtimeBoundary", "lifecycle",
    }
    if set(record) != required: findings.append("external_artifact_root_shape")
    if record.get("kind") != "external-artifact/v1": findings.append("kind")
    if record.get("schemaVersion") != 1: findings.append("schema_version")
    if record.get("status") != "report_only": findings.append("status")
    if record.get("authorityEffect") != "none": findings.append("authority_effect")
    if not isinstance(record.get("artifactId"), str) or not ID.fullmatch(record["artifactId"]): findings.append("artifact_id")
    if record.get("category") not in CATEGORIES: findings.append("category")
    for field in ("ownerRef", "qualificationRef"):
        if not portable_ref(record.get(field)): findings.append(field)
    for field in ("externalOwnerRefs", "sourceRefs", "adapterRefs", "skillRefs", "toolRefs", "mcpRefs"):
        values = record.get(field)
        if not isinstance(values, list) or duplicates(values) or not all(portable_ref(value) for value in values): findings.append(field)
    if not record.get("externalOwnerRefs") or not record.get("sourceRefs") or not record.get("adapterRefs"): findings.append("required_reference_set")
    facts = record.get("factRefs")
    if not isinstance(facts, list) or not facts or duplicates(facts): findings.append("fact_refs")
    else:
        for value in facts:
            if not portable_repository_ref(value): findings.append(f"fact_ref_boundary:{value}")
            elif not (repo / value).is_file(): findings.append(f"fact_ref_missing:{value}")
    currentness = record.get("currentness")
    if not isinstance(currentness, dict): findings.append("currentness")
    else:
        try: date.fromisoformat(currentness.get("observedAt", ""))
        except (TypeError, ValueError): findings.append("observed_at")
        expires = currentness.get("expiresAt")
        if expires is not None:
            try: date.fromisoformat(expires)
            except (TypeError, ValueError): findings.append("expires_at")
        triggers = currentness.get("refreshTriggers")
        if not isinstance(triggers, list) or not triggers or duplicates(triggers): findings.append("refresh_triggers")
        if currentness.get("status") not in {"observed", "stale", "unavailable"}: findings.append("currentness_status")
    capabilities = record.get("capabilities")
    if not isinstance(capabilities, list) or not capabilities: findings.append("capabilities")
    else:
        ids = [item.get("id") for item in capabilities if isinstance(item, dict)]
        if len(ids) != len(capabilities) or duplicates(ids): findings.append("capability_ids")
        for item in capabilities:
            if not isinstance(item, dict) or set(item) != {"id", "effectClass", "availability"}: findings.append("capability_shape")
            elif item.get("effectClass") not in EFFECTS or item.get("availability") not in AVAILABILITY: findings.append(f"capability_value:{item.get('id')}")
    runtime = record.get("runtimeBoundary")
    expected_runtime = {"credentialsStored": False, "mutableStateStored": False, "rawProviderPayloadStored": False, "runtimeHandlesStored": False}
    if runtime != expected_runtime: findings.append("runtime_boundary")
    limitations = record.get("limitations")
    if not isinstance(limitations, list) or not limitations or duplicates(limitations): findings.append("limitations")
    lifecycle = record.get("lifecycle")
    if not isinstance(lifecycle, dict) or lifecycle.get("state") not in {"candidate", "pilot", "operating", "deprecated", "retired"}: findings.append("lifecycle")
    elif not lifecycle.get("reviewTriggers") or not lifecycle.get("retirementPolicy"): findings.append("lifecycle_completeness")
    return sorted(set(findings))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input")
    parser.add_argument("--repo-root", default=".")
    parser.add_argument("--format", choices=("text", "json"), default="text")
    args = parser.parse_args()
    try:
        with open(args.input, encoding="utf-8") as handle:
            record = json.load(handle)
        if not isinstance(record, dict): raise ValueError("root must be an object")
        findings = check(record, Path(args.repo_root).resolve())
    except (OSError, ValueError, json.JSONDecodeError) as error:
        findings = [f"input_error:{error}"]
    result = {"valid": not findings, "findings": findings, "authorityEffect": "none"}
    if args.format == "json": print(json.dumps(result, indent=2))
    elif findings:
        for finding in findings: print(f"ERROR {finding}")
    else: print("OK external-artifact/v1")
    return 0 if not findings else 1


if __name__ == "__main__":
    raise SystemExit(main())
