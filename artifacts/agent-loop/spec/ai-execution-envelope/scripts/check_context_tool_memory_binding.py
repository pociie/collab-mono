#!/usr/bin/env python3
"""Validate report-only context/tool/memory bindings and loop-step receipts."""

from __future__ import annotations

import argparse
import copy
import hashlib
import json
import re
import sys
from pathlib import Path
from typing import Any

SHA256_RE = re.compile(r"^sha256:[0-9a-f]{64}$")
SECRET_RE = re.compile(r"(?:sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{16,}|Bearer\s+\S+)")
FORBIDDEN_KEYS = {
    "absolutePath",
    "credential",
    "credentials",
    "privateReasoning",
    "prompt",
    "rawToolOutput",
    "runtimeHandle",
    "terminalHandle",
    "transcript",
}
MUTATING_EFFECTS = {"local_mutation", "external_mutation", "session_mutation"}
APPROVAL_EFFECTS = {"external_mutation", "session_mutation"}
MEMORY_DESTINATIONS = {
    "working": ("execution_context", "ephemeral_only"),
    "session_episodic": ("canonical_session_ledger", "append_fact"),
    "semantic": ("reusable_knowledge_store", "proposal_then_review"),
    "procedural": ("source_managed_instruction", "owner_publication"),
    "recovery": ("recovery_anchor", "checkpoint_only"),
}
REQUIRED_PROHIBITIONS = {
    "credentials",
    "private_reasoning",
    "raw_prompt_or_transcript",
    "runtime_handles",
    "unredacted_tool_output",
}


def load_json(path: Path) -> dict[str, Any]:
    with path.open(encoding="utf-8") as stream:
        value = json.load(stream)
    if not isinstance(value, dict):
        raise ValueError("document root must be an object")
    return value


def canonical_digest(document: dict[str, Any]) -> str:
    value = copy.deepcopy(document)
    if isinstance(value.get("integrity"), dict):
        value["integrity"].pop("digest", None)
    payload = json.dumps(
        value,
        ensure_ascii=False,
        separators=(",", ":"),
        sort_keys=True,
    ).encode("utf-8")
    return f"sha256:{hashlib.sha256(payload).hexdigest()}"


def add(issues: list[str], condition: bool, message: str) -> None:
    if not condition:
        issues.append(message)


def is_non_empty_string(value: Any) -> bool:
    return isinstance(value, str) and bool(value.strip())


def string_list(value: Any, *, allow_empty: bool = True) -> bool:
    return (
        isinstance(value, list)
        and (allow_empty or bool(value))
        and all(is_non_empty_string(item) for item in value)
        and len(value) == len(set(value))
    )


def object_at(document: dict[str, Any], key: str, issues: list[str]) -> dict[str, Any]:
    value = document.get(key)
    if not isinstance(value, dict):
        issues.append(f"{key} must be an object")
        return {}
    return value


def exact_keys(
    value: dict[str, Any], required: set[str], optional: set[str], path: str, issues: list[str]
) -> None:
    missing = sorted(required - set(value))
    unexpected = sorted(set(value) - required - optional)
    if missing:
        issues.append(f"{path} is missing fields: {', '.join(missing)}")
    if unexpected:
        issues.append(f"{path} has unsupported fields: {', '.join(unexpected)}")


def scan_portability(value: Any, path: str, issues: list[str]) -> None:
    if isinstance(value, dict):
        for key, child in value.items():
            child_path = f"{path}.{key}"
            if key in FORBIDDEN_KEYS:
                issues.append(f"{child_path} is prohibited portable content")
            scan_portability(child, child_path, issues)
    elif isinstance(value, list):
        for index, child in enumerate(value):
            scan_portability(child, f"{path}[{index}]", issues)
    elif isinstance(value, str):
        if value.startswith(("/Users/", "/home/")):
            issues.append(f"{path} contains a machine-local absolute path")
        if SECRET_RE.search(value):
            issues.append(f"{path} resembles credential material")


def validate_integrity(document: dict[str, Any], issues: list[str]) -> None:
    integrity = object_at(document, "integrity", issues)
    exact_keys(integrity, {"algorithm", "canonicalization", "digest"}, set(), "integrity", issues)
    add(issues, integrity.get("algorithm") == "sha256", "integrity.algorithm must be sha256")
    add(
        issues,
        integrity.get("canonicalization") == "sorted-json-without-integrity-digest/v1",
        "integrity.canonicalization is unsupported",
    )
    digest = integrity.get("digest")
    add(issues, isinstance(digest, str) and bool(SHA256_RE.fullmatch(digest)), "integrity.digest is malformed")
    if isinstance(digest, str) and SHA256_RE.fullmatch(digest):
        add(issues, digest == canonical_digest(document), "integrity.digest does not match canonical content")


def validate_binding(document: dict[str, Any]) -> list[str]:
    issues: list[str] = []
    exact_keys(
        document,
        {
            "kind",
            "schemaVersion",
            "status",
            "bindingId",
            "objective",
            "consumer",
            "context",
            "tools",
            "memory",
            "lifecycle",
            "privacy",
            "authorityEffect",
            "integrity",
        },
        set(),
        "binding",
        issues,
    )
    add(issues, document.get("kind") == "context-tool-memory-binding/v1", "binding kind must be context-tool-memory-binding/v1")
    add(issues, document.get("schemaVersion") == 1, "binding schemaVersion must be 1")
    add(issues, document.get("status") == "report_only", "binding status must remain report_only")
    add(issues, is_non_empty_string(document.get("bindingId")), "bindingId must be a non-empty string")
    add(issues, document.get("authorityEffect") == "none", "binding authorityEffect must be none")

    objective = object_at(document, "objective", issues)
    exact_keys(objective, {"objectiveRef", "revision", "mode", "phaseRef", "targetRevision"}, set(), "objective", issues)
    add(
        issues,
        objective.get("mode") in {"investigation", "single_task", "loop", "orchestration", "session_control"},
        "objective.mode must be a non-communication mode",
    )
    add(issues, isinstance(objective.get("revision"), int) and objective.get("revision", 0) >= 1, "objective.revision must be positive")
    for key in ("objectiveRef", "phaseRef", "targetRevision"):
        add(issues, is_non_empty_string(objective.get(key)), f"objective.{key} must be non-empty")

    consumer = object_at(document, "consumer", issues)
    exact_keys(consumer, {"sessionRef", "runRef", "assignmentRef", "consumerRef"}, set(), "consumer", issues)
    for key in ("sessionRef", "runRef", "assignmentRef", "consumerRef"):
        add(issues, is_non_empty_string(consumer.get(key)), f"consumer.{key} must be non-empty")

    context = object_at(document, "context", issues)
    context_required = {
        "projectionRef",
        "projectionDigest",
        "executionContextRef",
        "contextDigest",
        "claimInventoryRefs",
        "selectedClaimRefs",
        "omissions",
        "conflictRefs",
        "unknownRefs",
        "declaredTokenBudget",
        "measuredTokenUse",
        "freshnessPolicyRef",
        "invalidationTriggers",
    }
    exact_keys(context, context_required, set(), "context", issues)
    for key in ("projectionDigest", "contextDigest"):
        add(issues, isinstance(context.get(key), str) and bool(SHA256_RE.fullmatch(context[key])), f"context.{key} must be sha256")
    for key in ("claimInventoryRefs", "selectedClaimRefs", "conflictRefs", "unknownRefs"):
        add(issues, string_list(context.get(key)), f"context.{key} must be a duplicate-free string list")
    add(issues, string_list(context.get("invalidationTriggers"), allow_empty=False), "context.invalidationTriggers must be non-empty")
    omissions = context.get("omissions")
    add(issues, isinstance(omissions, list), "context.omissions must be a list")
    omission_refs: list[str] = []
    if isinstance(omissions, list):
        for index, omission in enumerate(omissions):
            if not isinstance(omission, dict):
                issues.append(f"context.omissions[{index}] must be an object")
                continue
            exact_keys(omission, {"claimRef", "reason"}, set(), f"context.omissions[{index}]", issues)
            if is_non_empty_string(omission.get("claimRef")):
                omission_refs.append(omission["claimRef"])
            else:
                issues.append(f"context.omissions[{index}].claimRef must be non-empty")
            add(issues, is_non_empty_string(omission.get("reason")), f"context.omissions[{index}].reason must be non-empty")
    inventory = context.get("claimInventoryRefs", [])
    selected = context.get("selectedClaimRefs", [])
    if isinstance(inventory, list) and isinstance(selected, list):
        add(issues, not (set(selected) & set(omission_refs)), "selected claims and omissions must be disjoint")
        add(issues, set(selected) | set(omission_refs) == set(inventory), "selected claims and omissions must partition the claim inventory")
    declared = context.get("declaredTokenBudget")
    measured = context.get("measuredTokenUse")
    add(issues, isinstance(declared, int) and declared > 0, "context.declaredTokenBudget must be positive")
    add(issues, isinstance(measured, int) and measured >= 0, "context.measuredTokenUse must be non-negative")
    if isinstance(declared, int) and isinstance(measured, int):
        add(issues, measured <= declared, "context measured token use exceeds the declared budget")

    tools = object_at(document, "tools", issues)
    exact_keys(
        tools,
        {"toolContextRef", "adapterManifestRefs", "operationBindingRefs", "capabilityRefs", "authorityCeilingRef", "selectedTools"},
        set(),
        "tools",
        issues,
    )
    for key in ("adapterManifestRefs", "operationBindingRefs", "capabilityRefs"):
        add(issues, string_list(tools.get(key), allow_empty=False), f"tools.{key} must be a non-empty duplicate-free string list")
    selected_tools = tools.get("selectedTools")
    add(issues, isinstance(selected_tools, list) and bool(selected_tools), "tools.selectedTools must be non-empty")
    tool_refs: list[str] = []
    if isinstance(selected_tools, list):
        required_tool_keys = {
            "toolRef",
            "effectClass",
            "exactTargetRequired",
            "preReadRequired",
            "postReadRequired",
            "idempotencyRequired",
            "approvalRequired",
            "fallback",
        }
        for index, tool in enumerate(selected_tools):
            if not isinstance(tool, dict):
                issues.append(f"tools.selectedTools[{index}] must be an object")
                continue
            exact_keys(tool, required_tool_keys, set(), f"tools.selectedTools[{index}]", issues)
            if is_non_empty_string(tool.get("toolRef")):
                tool_refs.append(tool["toolRef"])
            effect = tool.get("effectClass")
            if effect in MUTATING_EFFECTS:
                for key in ("exactTargetRequired", "preReadRequired", "postReadRequired", "idempotencyRequired"):
                    add(issues, tool.get(key) is True, f"mutating tool {tool.get('toolRef')} requires {key}=true")
            if effect in APPROVAL_EFFECTS:
                add(issues, tool.get("approvalRequired") is True, f"{effect} tool {tool.get('toolRef')} requires approvalRequired=true")
    add(issues, len(tool_refs) == len(set(tool_refs)), "selected tool refs must be unique")

    memory = object_at(document, "memory", issues)
    exact_keys(
        memory,
        {"canonicalRoot", "sessionRef", "eventCursor", "checkpointPolicyRef", "handoffPolicyRef", "recoveryPolicyRef", "memoryClasses", "writeCandidates"},
        set(),
        "memory",
        issues,
    )
    add(issues, memory.get("canonicalRoot") == ".collab/memory", "memory.canonicalRoot must be .collab/memory")
    add(issues, memory.get("sessionRef") == consumer.get("sessionRef"), "memory session must match consumer session")
    add(issues, isinstance(memory.get("eventCursor"), int) and memory.get("eventCursor", -1) >= 0, "memory.eventCursor must be non-negative")
    classes = memory.get("memoryClasses")
    observed_classes: list[str] = []
    if isinstance(classes, list):
        for index, item in enumerate(classes):
            if not isinstance(item, dict):
                issues.append(f"memory.memoryClasses[{index}] must be an object")
                continue
            exact_keys(item, {"class", "ownerRef", "destinationClass", "writePolicy"}, set(), f"memory.memoryClasses[{index}]", issues)
            memory_class = item.get("class")
            if memory_class in MEMORY_DESTINATIONS:
                observed_classes.append(memory_class)
                expected_destination, expected_policy = MEMORY_DESTINATIONS[memory_class]
                add(issues, item.get("destinationClass") == expected_destination, f"memory class {memory_class} has incorrect destination")
                add(issues, item.get("writePolicy") == expected_policy, f"memory class {memory_class} has incorrect write policy")
            else:
                issues.append(f"memory.memoryClasses[{index}].class is unknown")
    else:
        issues.append("memory.memoryClasses must be a list")
    add(issues, set(observed_classes) == set(MEMORY_DESTINATIONS) and len(observed_classes) == 5, "memory classes must cover each canonical class exactly once")
    candidates = memory.get("writeCandidates")
    add(issues, isinstance(candidates, list), "memory.writeCandidates must be a list")
    if isinstance(candidates, list):
        for index, candidate in enumerate(candidates):
            if not isinstance(candidate, dict):
                issues.append(f"memory.writeCandidates[{index}] must be an object")
                continue
            exact_keys(candidate, {"candidateRef", "class", "sourceRefs", "disposition"}, {"validatorRef", "ownerDecisionRef"}, f"memory.writeCandidates[{index}]", issues)
            if candidate.get("disposition") == "accepted" and candidate.get("class") in {"semantic", "procedural"}:
                add(issues, is_non_empty_string(candidate.get("validatorRef")), f"accepted reusable candidate {index} requires validatorRef")
                add(issues, is_non_empty_string(candidate.get("ownerDecisionRef")), f"accepted reusable candidate {index} requires ownerDecisionRef")

    lifecycle = object_at(document, "lifecycle", issues)
    exact_keys(lifecycle, {"entryBoundary", "nextBoundary", "reassessmentTriggers", "stopConditions"}, set(), "lifecycle", issues)
    add(issues, string_list(lifecycle.get("reassessmentTriggers"), allow_empty=False), "lifecycle.reassessmentTriggers must be non-empty")
    add(issues, string_list(lifecycle.get("stopConditions"), allow_empty=False), "lifecycle.stopConditions must be non-empty")

    privacy = object_at(document, "privacy", issues)
    exact_keys(privacy, {"classification", "prohibitedPortableContent", "retentionPolicyRef"}, set(), "privacy", issues)
    prohibitions = privacy.get("prohibitedPortableContent")
    add(issues, string_list(prohibitions, allow_empty=False), "privacy.prohibitedPortableContent must be a non-empty duplicate-free string list")
    if isinstance(prohibitions, list):
        add(issues, REQUIRED_PROHIBITIONS <= set(prohibitions), "privacy prohibition set is incomplete")

    scan_portability(document, "binding", issues)
    validate_integrity(document, issues)
    return issues


def validate_receipt(document: dict[str, Any], binding: dict[str, Any] | None = None) -> list[str]:
    issues: list[str] = []
    exact_keys(
        document,
        {"kind", "schemaVersion", "status", "receiptId", "bindingRef", "bindingDigest", "step", "contextTransition", "toolAttempts", "memoryTransitions", "checkpoint", "observations", "next", "authorityEffect", "integrity"},
        set(),
        "receipt",
        issues,
    )
    add(issues, document.get("kind") == "loop-step-receipt/v1", "receipt kind must be loop-step-receipt/v1")
    add(issues, document.get("schemaVersion") == 1, "receipt schemaVersion must be 1")
    add(issues, document.get("status") == "report_only", "receipt status must remain report_only")
    add(issues, document.get("authorityEffect") == "none", "receipt authorityEffect must be none")
    add(issues, isinstance(document.get("bindingDigest"), str) and bool(SHA256_RE.fullmatch(document.get("bindingDigest", ""))), "receipt bindingDigest must be sha256")

    step = object_at(document, "step", issues)
    exact_keys(step, {"sessionRef", "runRef", "assignmentRef", "correlationId", "causationId", "eventSequence"}, set(), "step", issues)
    add(issues, isinstance(step.get("eventSequence"), int) and step.get("eventSequence", 0) >= 1, "step.eventSequence must be positive")

    transition = object_at(document, "contextTransition", issues)
    exact_keys(transition, {"beforeContextDigest", "afterContextDigest", "transitionKind", "selectedClaimRefs", "omittedClaimRefs", "transformationRefs"}, set(), "contextTransition", issues)
    if transition.get("transitionKind") in {"compressed", "reassembled"}:
        add(issues, string_list(transition.get("transformationRefs"), allow_empty=False), "compressed or reassembled context requires transformation refs")
    if transition.get("transitionKind") == "unchanged":
        add(issues, transition.get("beforeContextDigest") == transition.get("afterContextDigest"), "unchanged context must preserve its digest")

    attempts = document.get("toolAttempts")
    add(issues, isinstance(attempts, list), "toolAttempts must be a list")
    if isinstance(attempts, list):
        for index, attempt in enumerate(attempts):
            if not isinstance(attempt, dict):
                issues.append(f"toolAttempts[{index}] must be an object")
                continue
            exact_keys(attempt, {"attemptRef", "toolRef", "effectClass", "result", "settled"}, {"targetRef", "precheckReceiptRef", "operationReceiptRef", "postReadReceiptRef", "retryFingerprint"}, f"toolAttempts[{index}]", issues)
            if attempt.get("effectClass") in MUTATING_EFFECTS:
                for key in ("targetRef", "precheckReceiptRef", "operationReceiptRef", "postReadReceiptRef"):
                    add(issues, is_non_empty_string(attempt.get(key)), f"mutating tool attempt {index} requires {key}")
            if attempt.get("result") == "unknown":
                add(issues, attempt.get("settled") is False, f"unknown tool attempt {index} cannot be settled")
            if attempt.get("effectClass") in MUTATING_EFFECTS and attempt.get("result") == "succeeded":
                add(issues, attempt.get("settled") is True, f"successful mutating tool attempt {index} must be settled")

    memory_transitions = document.get("memoryTransitions")
    add(issues, isinstance(memory_transitions, list), "memoryTransitions must be a list")
    if isinstance(memory_transitions, list):
        for index, transition_item in enumerate(memory_transitions):
            if not isinstance(transition_item, dict):
                issues.append(f"memoryTransitions[{index}] must be an object")
                continue
            exact_keys(transition_item, {"candidateRef", "class", "disposition"}, {"ledgerEventRef", "validationRef", "ownerDecisionRef"}, f"memoryTransitions[{index}]", issues)
            if transition_item.get("disposition") == "accepted" and transition_item.get("class") == "session_episodic":
                add(issues, is_non_empty_string(transition_item.get("ledgerEventRef")), f"accepted episodic transition {index} requires ledgerEventRef")
            if transition_item.get("disposition") == "accepted" and transition_item.get("class") in {"semantic", "procedural"}:
                add(issues, is_non_empty_string(transition_item.get("validationRef")), f"accepted reusable transition {index} requires validationRef")
                add(issues, is_non_empty_string(transition_item.get("ownerDecisionRef")), f"accepted reusable transition {index} requires ownerDecisionRef")

    checkpoint = object_at(document, "checkpoint", issues)
    exact_keys(checkpoint, {"decision", "eventCursor"}, {"checkpointRef"}, "checkpoint", issues)
    if checkpoint.get("decision") == "created":
        add(issues, is_non_empty_string(checkpoint.get("checkpointRef")), "created checkpoint requires checkpointRef")

    observations = object_at(document, "observations", issues)
    exact_keys(observations, {"validationRefs", "limitations"}, {"usageRef"}, "observations", issues)
    add(issues, string_list(observations.get("validationRefs")), "observations.validationRefs must be duplicate-free")
    add(issues, string_list(observations.get("limitations")), "observations.limitations must be duplicate-free")

    next_step = object_at(document, "next", issues)
    exact_keys(next_step, {"decision", "reasonCodes"}, set(), "next", issues)
    add(issues, string_list(next_step.get("reasonCodes"), allow_empty=False), "next.reasonCodes must be non-empty")
    if transition.get("transitionKind") == "invalidated":
        add(issues, next_step.get("decision") in {"request_context", "recover", "stop"}, "invalidated context cannot continue execution")

    if binding is not None:
        consumer = binding.get("consumer", {})
        context = binding.get("context", {})
        memory = binding.get("memory", {})
        add(issues, document.get("bindingRef") == binding.get("bindingId"), "receipt bindingRef does not match bindingId")
        add(issues, document.get("bindingDigest") == canonical_digest(binding), "receipt bindingDigest does not match binding content")
        for key in ("sessionRef", "runRef", "assignmentRef"):
            add(issues, step.get(key) == consumer.get(key), f"receipt step {key} does not match binding consumer")
        add(issues, transition.get("beforeContextDigest") == context.get("contextDigest"), "receipt beforeContextDigest does not match bound context")
        receipt_claims = set(transition.get("selectedClaimRefs", [])) | set(transition.get("omittedClaimRefs", []))
        add(issues, receipt_claims == set(context.get("claimInventoryRefs", [])), "receipt context claims must account for the bound inventory")
        if isinstance(checkpoint.get("eventCursor"), int) and isinstance(memory.get("eventCursor"), int):
            add(issues, checkpoint["eventCursor"] >= memory["eventCursor"], "receipt event cursor cannot precede the bound memory cursor")

    scan_portability(document, "receipt", issues)
    validate_integrity(document, issues)
    return issues


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--binding", type=Path, required=True)
    parser.add_argument("--receipt", type=Path)
    parser.add_argument("--format", choices=("text", "json"), default="text")
    args = parser.parse_args()

    try:
        binding = load_json(args.binding)
        issues = [f"binding: {issue}" for issue in validate_binding(binding)]
        if args.receipt:
            receipt = load_json(args.receipt)
            issues.extend(f"receipt: {issue}" for issue in validate_receipt(receipt, binding))
    except (OSError, ValueError, json.JSONDecodeError) as error:
        issues = [str(error)]

    result = {
        "contract": "context-tool-memory-binding/v1",
        "status": "fail" if issues else "pass",
        "authorityEffect": "none",
        "issues": issues,
    }
    if args.format == "json":
        print(json.dumps(result, ensure_ascii=False, indent=2, sort_keys=True))
    elif issues:
        print("context/tool/memory binding check: FAIL")
        for issue in issues:
            print(f"- {issue}")
    else:
        print("context/tool/memory binding check: PASS (report-only, authorityEffect=none)")
    return 1 if issues else 0


if __name__ == "__main__":
    sys.exit(main())
