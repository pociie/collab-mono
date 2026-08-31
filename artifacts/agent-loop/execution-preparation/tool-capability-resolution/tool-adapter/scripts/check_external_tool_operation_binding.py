#!/usr/bin/env python3
"""Report-only checks for external-tool use, instruction, and operation binding."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any


ROOT_KEYS = {
    "kind",
    "bindingId",
    "revision",
    "status",
    "objectiveRef",
    "assignmentRef",
    "operationRevisionRef",
    "tool",
    "port",
    "event",
    "instruction",
    "operation",
    "authority",
    "evidence",
    "privacy",
}
TOOL_KEYS = {
    "id",
    "surface",
    "contextRef",
    "adapterManifestRef",
    "ownerGuideRef",
    "ownerGuideRevisionRef",
    "refreshTriggers",
}
PORT_KEYS = {"ref", "capability"}
EVENT_KEYS = {
    "class",
    "scope",
    "actionability",
    "recipient",
    "foreignRecipientDisposition",
    "acknowledgement",
    "assignmentEffect",
}
RECIPIENT_KEYS = {"kind", "ref", "sessionRef", "assignmentRef", "attemptRef", "runRef"}
INSTRUCTION_KEYS = {
    "ownerGuideRequired",
    "instructionRef",
    "instructionDigest",
    "commandBodyEmbedded",
    "rawPromptEmbedded",
}
OPERATION_KEYS = {
    "effectClass",
    "exactTargetRequired",
    "exactTargetRef",
    "gateRefs",
    "providerReread",
    "idempotencyKeyRef",
    "fallback",
}
AUTHORITY_KEYS = {
    "authorityEffect",
    "canWidenAssignment",
    "executionAuthorized",
    "acceptanceAuthorized",
    "ownershipTransferred",
}
EVIDENCE_KEYS = {
    "preEffectRefs",
    "postEffectRefs",
    "normalizedResult",
    "providerRefsOpaque",
    "rawOutputRetention",
}
PRIVACY_KEYS = {
    "portable",
    "credentialsExcluded",
    "mutableLocatorsExcluded",
    "promptAndReasoningExcluded",
}

EVENT_CLASSES = {
    "ambient_observation",
    "targeted_instruction",
    "lifecycle_signal",
    "ownership_effect",
    "source_effect",
}
EFFECT_CLASSES = {
    "read_only",
    "orchestration_mutation",
    "repository_write",
    "source_publish",
    "runtime_mutation",
    "external_effect",
}
ACTIONABLE_RECIPIENTS = {"session", "assignment", "attempt", "run_consumer", "external_target"}
FORBIDDEN_KEYS = {
    "command",
    "shell",
    "script",
    "eval",
    "credential",
    "token",
    "secret",
    "rawprompt",
    "promptbody",
    "chainofthought",
    "terminalhandle",
    "absolutepath",
    "rawoutput",
}
DIGEST = re.compile(r"^[a-f0-9]{64}$")
ABSOLUTE_PATH = re.compile(r"(?:^|[\s=])(?:/(?:Users|home|tmp|var|etc|opt|private)/|[A-Za-z]:[\\/])")
MUTABLE_HANDLE = re.compile(r"(?:^|[^A-Za-z0-9])term_[A-Za-z0-9-]+")
PROVIDER_COMMAND = re.compile(
    r"(?:^|\s)(?:orca(?:-ide|-dev)?|gh|git|npm|npx|curl)\s+(?:--?[A-Za-z]|[A-Za-z0-9_.:/-])",
    re.IGNORECASE,
)
REPLAYABLE_SECRET = re.compile(r"(?:ghp_[A-Za-z0-9]+|sk-[A-Za-z0-9_-]+|Bearer\s+[A-Za-z0-9._-]+)")


def obj(value: Any) -> dict[str, Any]:
    return value if isinstance(value, dict) else {}


def array(value: Any) -> list[Any]:
    return value if isinstance(value, list) else []


def present_ref(value: Any) -> bool:
    return isinstance(value, str) and bool(value.strip()) and len(value) <= 512


def closed_object(value: Any, expected: set[str], pointer: str, issues: list[str]) -> dict[str, Any]:
    if not isinstance(value, dict):
        issues.append(f"{pointer} must be an object")
        return {}
    missing = expected - set(value)
    extra = set(value) - expected
    if missing:
        issues.append(f"{pointer} missing fields: {', '.join(sorted(missing))}")
    if extra:
        issues.append(f"{pointer} has unknown fields: {', '.join(sorted(extra))}")
    return value


def forbidden_content(value: Any, pointer: str = "$") -> list[str]:
    issues: list[str] = []
    if isinstance(value, dict):
        for key, child in value.items():
            normalized = re.sub(r"[^a-z]", "", key.lower())
            if normalized in FORBIDDEN_KEYS:
                issues.append(f"forbidden executable or sensitive field: {pointer}.{key}")
            issues.extend(forbidden_content(child, f"{pointer}.{key}"))
    elif isinstance(value, list):
        for index, child in enumerate(value):
            issues.extend(forbidden_content(child, f"{pointer}[{index}]"))
    elif isinstance(value, str):
        if ABSOLUTE_PATH.search(value):
            issues.append(f"absolute local locator is forbidden: {pointer}")
        if MUTABLE_HANDLE.search(value):
            issues.append(f"mutable terminal handle is forbidden: {pointer}")
        if PROVIDER_COMMAND.search(value):
            issues.append(f"provider command belongs in an owner guide or scoped skill: {pointer}")
        if REPLAYABLE_SECRET.search(value):
            issues.append(f"replayable credential or secret is forbidden: {pointer}")
    return issues


def check(value: dict[str, Any]) -> list[str]:
    issues: list[str] = []
    root = closed_object(value, ROOT_KEYS, "$", issues)
    tool = closed_object(root.get("tool"), TOOL_KEYS, "$.tool", issues)
    port = closed_object(root.get("port"), PORT_KEYS, "$.port", issues)
    event = closed_object(root.get("event"), EVENT_KEYS, "$.event", issues)
    recipient = closed_object(event.get("recipient"), RECIPIENT_KEYS, "$.event.recipient", issues)
    instruction = closed_object(root.get("instruction"), INSTRUCTION_KEYS, "$.instruction", issues)
    operation = closed_object(root.get("operation"), OPERATION_KEYS, "$.operation", issues)
    authority = closed_object(root.get("authority"), AUTHORITY_KEYS, "$.authority", issues)
    evidence = closed_object(root.get("evidence"), EVIDENCE_KEYS, "$.evidence", issues)
    privacy = closed_object(root.get("privacy"), PRIVACY_KEYS, "$.privacy", issues)

    if root.get("kind") != "external-tool-operation-binding/v1":
        issues.append("kind must be external-tool-operation-binding/v1")
    if root.get("status") != "report_only":
        issues.append("binding status must remain report_only")
    if not isinstance(root.get("revision"), int) or root.get("revision", 0) < 1:
        issues.append("revision must be a positive integer")
    for field in ("bindingId", "objectiveRef", "assignmentRef", "operationRevisionRef"):
        if not present_ref(root.get(field)):
            issues.append(f"{field} must be a non-empty portable ref")

    for field in ("id", "contextRef", "adapterManifestRef", "ownerGuideRef", "ownerGuideRevisionRef"):
        if not present_ref(tool.get(field)):
            issues.append(f"tool.{field} must be a non-empty ref")
    if tool.get("surface") not in {"cli", "mcp", "api", "sdk", "runtime", "connected_app"}:
        issues.append("tool.surface is not supported")
    if not array(tool.get("refreshTriggers")) or not all(present_ref(item) for item in array(tool.get("refreshTriggers"))):
        issues.append("tool.refreshTriggers must contain current invalidation refs")
    if not present_ref(port.get("ref")) or not present_ref(port.get("capability")):
        issues.append("port requires a ref and capability")

    event_class = event.get("class")
    scope = event.get("scope")
    actionability = event.get("actionability")
    recipient_kind = recipient.get("kind")
    if event_class not in EVENT_CLASSES:
        issues.append("event.class is not supported")
    if event.get("foreignRecipientDisposition") != "ignore_and_preserve_assignment":
        issues.append("foreign recipients must ignore the event and preserve their assignment")
    if not present_ref(recipient.get("ref")):
        issues.append("event recipient requires a portable ref")

    if event_class == "ambient_observation":
        if scope not in {"group", "worktree_observers"}:
            issues.append("ambient observation must target a group or worktree observer projection")
        if actionability != "observation_only":
            issues.append("ambient observation must be observation_only")
        if recipient_kind != "observer_group":
            issues.append("ambient observation recipient must be observer_group")
        if any(recipient.get(field) is not None for field in ("sessionRef", "assignmentRef", "attemptRef", "runRef")):
            issues.append("ambient observation must not bind or replace a session assignment")
        if event.get("acknowledgement") != "forbidden":
            issues.append("ambient observation must not request acknowledgement")
        if event.get("assignmentEffect") != "preserve":
            issues.append("ambient observation must preserve every existing assignment")
        if operation.get("effectClass") != "read_only":
            issues.append("ambient observation effectClass must be read_only")
        if operation.get("exactTargetRequired") is not False or operation.get("exactTargetRef") is not None:
            issues.append("ambient observation must not claim an exact mutation target")
        if array(operation.get("gateRefs")):
            issues.append("ambient observation must not carry mutation gates")
        if instruction.get("instructionRef") is not None or instruction.get("instructionDigest") is not None:
            issues.append("ambient observation must not contain a task instruction")
    else:
        if scope != "single_recipient" or actionability != "actionable":
            issues.append("instruction, lifecycle, ownership and source events require one actionable recipient")
        if recipient_kind not in ACTIONABLE_RECIPIENTS:
            issues.append("actionable event cannot target a group or worktree observer")
        for field in ("ref", "sessionRef", "assignmentRef", "attemptRef"):
            if not present_ref(recipient.get(field)):
                issues.append(f"actionable recipient requires exact {field}")
        if recipient.get("assignmentRef") != root.get("assignmentRef"):
            issues.append("recipient assignment must equal the binding assignment")
        if event_class in {"targeted_instruction", "lifecycle_signal"}:
            if not present_ref(instruction.get("instructionRef")):
                issues.append(f"{event_class} requires an instruction reference")
            if not isinstance(instruction.get("instructionDigest"), str) or not DIGEST.fullmatch(instruction.get("instructionDigest", "")):
                issues.append(f"{event_class} requires a lowercase SHA-256 instruction digest")
            if event.get("assignmentEffect") != "apply_to_bound_assignment":
                issues.append(f"{event_class} may apply only to its bound assignment")
        if event_class == "lifecycle_signal":
            if recipient_kind != "run_consumer" or not present_ref(recipient.get("runRef")):
                issues.append("lifecycle signal requires the exact run consumer and run ref")
            if event.get("acknowledgement") != "required":
                issues.append("lifecycle signal requires a separate acknowledgement")
        if event_class == "ownership_effect" and event.get("assignmentEffect") != "transfer_by_separate_receipt":
            issues.append("ownership effect requires a separate transfer receipt")
        if event_class == "source_effect" and event.get("assignmentEffect") != "apply_to_bound_assignment":
            issues.append("source effect may apply only to its bound assignment")

    if instruction.get("ownerGuideRequired") is not True:
        issues.append("provider-specific instruction requires the selected owner guide")
    if instruction.get("commandBodyEmbedded") is not False or instruction.get("rawPromptEmbedded") is not False:
        issues.append("commands and raw prompts must remain outside the portable binding")

    effect_class = operation.get("effectClass")
    if effect_class not in EFFECT_CLASSES:
        issues.append("operation.effectClass is not supported")
    if operation.get("providerReread") not in {
        "not_required",
        "before_and_after",
        "after_unknown_outcome",
    }:
        issues.append("operation.providerReread is not supported")
    mutation = effect_class in EFFECT_CLASSES - {"read_only"}
    if mutation:
        if operation.get("exactTargetRequired") is not True or not present_ref(operation.get("exactTargetRef")):
            issues.append("mutation-bearing operation requires an exact target")
        if not array(operation.get("gateRefs")) or not all(present_ref(item) for item in array(operation.get("gateRefs"))):
            issues.append("mutation-bearing operation requires current authority gates")
        if operation.get("providerReread") == "not_required":
            issues.append("mutation-bearing operation requires provider reread policy")
        if not present_ref(operation.get("idempotencyKeyRef")):
            issues.append("mutation-bearing operation requires an idempotency key ref")
    if operation.get("fallback") not in {"report_only", "typed_noop", "alternate_adapter", "fail_closed"}:
        issues.append("operation.fallback is not supported")

    expected_authority = {
        "authorityEffect": "none",
        "canWidenAssignment": False,
        "executionAuthorized": False,
        "acceptanceAuthorized": False,
        "ownershipTransferred": False,
    }
    if any(authority.get(key) != expected for key, expected in expected_authority.items()):
        issues.append("portable binding cannot grant execution, acceptance, ownership or widened authority")

    if evidence.get("normalizedResult") is not True or evidence.get("providerRefsOpaque") is not True:
        issues.append("evidence must use normalized results and opaque provider refs")
    for field in ("preEffectRefs", "postEffectRefs"):
        if not isinstance(evidence.get(field), list) or not all(present_ref(item) for item in array(evidence.get(field))):
            issues.append(f"evidence.{field} must be a portable ref array")
    if evidence.get("rawOutputRetention") not in {"none", "policy_bounded"}:
        issues.append("evidence.rawOutputRetention is not supported")
    if any(privacy.get(field) is not True for field in PRIVACY_KEYS):
        issues.append("portable privacy exclusions must all be true")

    issues.extend(forbidden_content(root))
    return issues


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    args = parser.parse_args()
    try:
        loaded = json.loads(args.input.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        issues = [str(error)]
    else:
        issues = check(loaded if isinstance(loaded, dict) else {})
    if args.format == "json":
        print(json.dumps({"ok": not issues, "issues": issues}, indent=2))
    else:
        print("# External Tool Operation Binding Check")
        print(f"\n- issues: {len(issues)}")
        for issue in issues:
            print(f"- {issue}")
    return 1 if issues else 0


if __name__ == "__main__":
    raise SystemExit(main())
