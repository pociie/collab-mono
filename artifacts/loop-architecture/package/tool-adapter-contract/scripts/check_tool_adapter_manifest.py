#!/usr/bin/env python3
"""Report-only boundary checks for a tool adapter manifest."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any

CAPABILITIES = {
    "work_item_read",
    "work_item_write",
    "orchestration_read",
    "orchestration_mutate",
    "message_deliver",
    "message_acknowledge",
    "worker_place",
    "task_instruction_submit",
    "task_instruction_ack_observe",
    "worker_completion_observe",
    "completion_signal_send",
    "dispatch_terminal_observe",
    "terminal_disposition_observe",
    "terminal_disposition_mutate",
    "resource_release",
    "resource_release_observe",
    "source_read",
    "source_write",
    "source_publish",
    "validation_execute",
    "artifact_read",
    "artifact_publish",
    "runtime_observe",
    "runtime_mutate",
    "human_decision_request",
}
FORBIDDEN_KEYS = {"command", "shell", "script", "eval", "credential", "credentials", "token", "secret", "rawprompt", "chainofthought"}


def forbidden(value: Any, pointer: str = "$") -> list[str]:
    found: list[str] = []
    if isinstance(value, dict):
        for key, child in value.items():
            normalized = re.sub(r"[^a-z]", "", key.lower())
            if normalized in FORBIDDEN_KEYS:
                found.append(f"{pointer}.{key}")
            found.extend(forbidden(child, f"{pointer}.{key}"))
    elif isinstance(value, list):
        for index, child in enumerate(value):
            found.extend(forbidden(child, f"{pointer}[{index}]"))
    return found


def check(value: dict[str, Any]) -> list[str]:
    issues: list[str] = []
    if value.get("kind") != "tool-adapter-manifest/v1":
        issues.append("kind must be tool-adapter-manifest/v1")
    capabilities = value.get("capabilities") if isinstance(value.get("capabilities"), list) else []
    if not capabilities or set(capabilities) - CAPABILITIES:
        issues.append("capabilities must be non-empty and canonical")
    provider = value.get("provider") if isinstance(value.get("provider"), dict) else {}
    if provider.get("bindingLayer") != "composition":
        issues.append("provider bindingLayer must be composition")
    authority = value.get("authority") if isinstance(value.get("authority"), dict) else {}
    if authority.get("canWidenAssignment") is not False:
        issues.append("adapter must never widen assignment authority")
    execution = value.get("execution") if isinstance(value.get("execution"), dict) else {}
    if not isinstance(execution.get("maxAttempts"), int) or not 1 <= execution.get("maxAttempts", 0) <= 5:
        issues.append("execution.maxAttempts must be between one and five")
    extension = value.get("extension") if isinstance(value.get("extension"), dict) else {}
    if extension.get("mode") == "procedural":
        for field in ("justification", "portRef", "deterministicBoundaryRefs", "sandboxRef", "sensitiveDataPolicyRef", "expiry"):
            if not extension.get(field):
                issues.append(f"procedural extension requires {field}")
        if len(extension.get("deterministicBoundaryRefs", [])) < 2:
            issues.append("procedural extension requires pre and post deterministic boundaries")
    elif extension.get("mode") != "declarative":
        issues.append("extension.mode must be declarative or procedural")
    for pointer in forbidden(value):
        issues.append(f"forbidden executable or sensitive field: {pointer}")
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
        print("# Tool Adapter Manifest Check")
        print(f"\n- issues: {len(issues)}")
        for issue in issues:
            print(f"- {issue}")
    return 1 if issues else 0


if __name__ == "__main__":
    raise SystemExit(main())
