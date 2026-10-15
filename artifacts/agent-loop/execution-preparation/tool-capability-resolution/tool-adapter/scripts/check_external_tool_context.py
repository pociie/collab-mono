#!/usr/bin/env python3
"""Deterministic semantic checks for external-tool-context/v2."""

from __future__ import annotations

import argparse
import json
import re
from datetime import datetime
from pathlib import Path
from typing import Any

EXPECTED_PLUGINS = {
    "orca": "tooling/workspace-agent-operations",
    "codex": "tooling/workspace-agent-operations",
    "git": "tooling/source-collaboration",
    "github": "tooling/source-collaboration",
    "docker": "tooling/container-build-delivery",
}
READY = {"ready", "ready_with_limitations"}
OWNER_EVIDENCE = {"official_owner", "version_matched_owner"}
TOKEN_PATTERN = re.compile(r"\bgh[pousr]_[A-Za-z0-9_]{20,}\b")
HANDLE_PATTERN = re.compile(r"\bterm_[0-9a-f-]{12,}\b", re.IGNORECASE)
ABSOLUTE_PATH_PATTERN = re.compile(r"(?:^|[\s\"'])/(?:Users|home|var|tmp|private|opt|etc)/")


def is_timezone_aware_datetime(value: Any) -> bool:
    if not isinstance(value, str):
        return False
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return False
    return parsed.tzinfo is not None


def all_strings(value: Any):
    if isinstance(value, str):
        yield value
    elif isinstance(value, dict):
        for child in value.values():
            yield from all_strings(child)
    elif isinstance(value, list):
        for child in value:
            yield from all_strings(child)


def check(value: dict[str, Any]) -> list[str]:
    issues: list[str] = []
    if value.get("kind") != "external-tool-context/v2":
        issues.append("kind must be external-tool-context/v2")
    if value.get("authorityEffect") != "none":
        issues.append("external tool context must have authorityEffect none")
    if not is_timezone_aware_datetime(value.get("observedAt")):
        issues.append("observedAt must be an ISO date-time with timezone")

    decision = value.get("decision") if isinstance(value.get("decision"), dict) else {}
    outcome = decision.get("outcome")
    tools = value.get("tools") if isinstance(value.get("tools"), list) else []
    if not tools:
        issues.append("tools must be non-empty")

    tool_ids: list[str] = []
    target_tool_ids = {
        binding.get("toolId")
        for binding in value.get("targetBindings", [])
        if isinstance(binding, dict)
    }
    for index, tool in enumerate(tools):
        if not isinstance(tool, dict):
            issues.append(f"tools[{index}] must be an object")
            continue
        tool_id = tool.get("toolId")
        tool_ids.append(tool_id)
        prefix = f"tools[{index}]({tool_id})"
        if tool_id not in EXPECTED_PLUGINS:
            issues.append(f"{prefix}: unsupported toolId")
            continue
        if tool.get("selectedPluginId") != EXPECTED_PLUGINS[tool_id]:
            issues.append(f"{prefix}: selectedPluginId must be {EXPECTED_PLUGINS[tool_id]}")
        if not tool.get("profileRevision"):
            issues.append(f"{prefix}: profileRevision is required")

        required = set(tool.get("requiredCapabilities", []))
        observed = set(tool.get("observedCapabilities", []))
        missing = set(tool.get("missingCapabilities", []))
        if not required:
            issues.append(f"{prefix}: requiredCapabilities must be non-empty")
        if observed & missing:
            issues.append(f"{prefix}: a capability cannot be both observed and missing")
        if required - (observed | missing):
            issues.append(f"{prefix}: every required capability must be observed or missing")
        if outcome in READY and required & missing:
            issues.append(f"{prefix}: ready decision cannot retain a missing required capability")

        sources = tool.get("evidenceSources", [])
        classes = {
            source.get("class") for source in sources if isinstance(source, dict)
        }
        if "plugin_profile" not in classes:
            issues.append(f"{prefix}: Artifact Plugin profile evidence is required")
        if not classes & OWNER_EVIDENCE:
            issues.append(f"{prefix}: official or version-matched owner evidence is required")
        if "installed_observation" not in classes:
            issues.append(f"{prefix}: installed observation evidence is required")
        if "project_owner" not in classes:
            issues.append(f"{prefix}: project owner evidence is required")

        freshness = tool.get("freshness") if isinstance(tool.get("freshness"), dict) else {}
        if not is_timezone_aware_datetime(freshness.get("observedAt")):
            issues.append(f"{prefix}: freshness.observedAt must be an ISO date-time with timezone")
        if outcome in READY and freshness.get("status") != "current":
            issues.append(f"{prefix}: ready decision requires current freshness")
        if not freshness.get("refreshTriggers"):
            issues.append(f"{prefix}: refreshTriggers must be non-empty")

        policy = tool.get("operationPolicy") if isinstance(tool.get("operationPolicy"), dict) else {}
        if policy.get("exactTargetRequired") and tool_id not in target_tool_ids:
            issues.append(f"{prefix}: exact target is required but no target binding exists")
        if policy.get("effectIntent") == "external_mutation" and not policy.get("providerRereadRequired"):
            issues.append(f"{prefix}: external mutation requires provider reread")
        if policy.get("effectIntent") in {"local_mutation", "external_mutation"} and not policy.get("exactTargetRequired"):
            issues.append(f"{prefix}: mutation requires an exact target")

    if len(tool_ids) != len(set(tool_ids)):
        issues.append("toolId values must be unique")

    gaps = value.get("gaps") if isinstance(value.get("gaps"), list) else []
    unknowns = value.get("unknowns") if isinstance(value.get("unknowns"), list) else []
    if outcome in READY and any(item.get("blocking") for item in gaps if isinstance(item, dict)):
        issues.append("ready decision cannot retain a blocking gap")
    if outcome in READY and any(item.get("blocking") for item in unknowns if isinstance(item, dict)):
        issues.append("ready decision cannot retain a blocking unknown")
    for index, gap in enumerate(gaps):
        if not isinstance(gap, dict):
            continue
        if not gap.get("searchedEvidenceRefs"):
            issues.append(f"gaps[{index}]: searchedEvidenceRefs must be non-empty")
        if gap.get("blocking") and gap.get("disposition") not in {"ask_human", "block", "external_owner_request"}:
            issues.append(f"gaps[{index}]: blocking gap needs an owner escalation or block disposition")

    privacy = value.get("privacy") if isinstance(value.get("privacy"), dict) else {}
    if privacy != {
        "portable": True,
        "containsCredentials": False,
        "containsMutableHandles": False,
        "containsAbsoluteLocalPaths": False,
        "rawOutputRefs": [],
    }:
        issues.append("privacy must declare a portable, sanitized record with no raw output refs")

    for string in all_strings(value):
        if TOKEN_PATTERN.search(string):
            issues.append("record contains a token-like credential")
        if HANDLE_PATTERN.search(string):
            issues.append("record contains a mutable terminal handle")
        if ABSOLUTE_PATH_PATTERN.search(string):
            issues.append("record contains an absolute local path")

    return issues


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    args = parser.parse_args()
    try:
        value = json.loads(args.input.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        issues = [str(error)]
    else:
        issues = check(value if isinstance(value, dict) else {})
    if args.format == "json":
        print(json.dumps({"ok": not issues, "issues": issues}, indent=2))
    else:
        print("# External Tool Context Check")
        print(f"\n- issues: {len(issues)}")
        for issue in issues:
            print(f"- {issue}")
    return 1 if issues else 0


if __name__ == "__main__":
    raise SystemExit(main())
