#!/usr/bin/env python3
"""Report-only semantic and privacy checks for adapter qualification records."""

from __future__ import annotations

import argparse
import json
import re
from collections import Counter
from pathlib import Path
from typing import Any

STAGES = (
    "process_started",
    "session_reported",
    "protocol_initialized",
    "capabilities_negotiated",
    "agent_ready",
    "input_accepted",
    "task_acknowledged",
    "executing",
    "output_verified",
    "completion_observed",
    "dispatch_closed",
    "evidence_archived",
    "resource_released",
)
RESULTS = {"verified", "failed", "unknown", "not_applicable"}
STATUSES = {"qualified", "qualified_with_limitations", "closed_unsuccessful", "incomplete"}
FAILURES = {
    "unsupported",
    "degraded",
    "authority_missing",
    "stale_revision",
    "timeout",
    "cancelled",
    "retry_exhausted",
    "invalid_input",
    "invalid_output",
    "external_outcome_unknown",
    "lifecycle_rejected",
    "release_rejected",
    "capability_unproven",
}
FORBIDDEN_KEYS = {
    "credential",
    "credentials",
    "secret",
    "token",
    "promptbody",
    "transcriptbody",
    "privatereasoning",
    "chainofthought",
    "rawoutput",
    "runtimehandle",
    "terminalhandle",
    "sessionid",
}
HANDLE_PATTERN = re.compile(r"\b(?:term|ctx|run|task|dispatch|session)_[0-9a-f-]{6,}\b", re.IGNORECASE)
SECRET_PATTERN = re.compile(r"\b(?:sk-[A-Za-z0-9_-]{12,}|gh[opusr]_[A-Za-z0-9]{12,})\b")
ABSOLUTE_PATH_PATTERN = re.compile(r"^(?:/Users/|/home/|[A-Za-z]:[\\/]|\\\\)")
DETAIL_PATTERN = re.compile(r"^[a-z][a-z0-9_]{2,95}$")
DATE_TIME_PATTERN = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$")


def _privacy_issues(value: Any, pointer: str = "$") -> list[str]:
    issues: list[str] = []
    if isinstance(value, dict):
        for key, child in value.items():
            normalized = re.sub(r"[^a-z]", "", key.lower())
            if normalized in FORBIDDEN_KEYS:
                issues.append(f"forbidden private field: {pointer}.{key}")
            issues.extend(_privacy_issues(child, f"{pointer}.{key}"))
    elif isinstance(value, list):
        for index, child in enumerate(value):
            issues.extend(_privacy_issues(child, f"{pointer}[{index}]"))
    elif isinstance(value, str):
        if ABSOLUTE_PATH_PATTERN.search(value):
            issues.append(f"absolute local path is forbidden: {pointer}")
        if HANDLE_PATTERN.search(value):
            issues.append(f"runtime handle is forbidden: {pointer}")
        if SECRET_PATTERN.search(value):
            issues.append(f"secret-shaped value is forbidden: {pointer}")
    return issues


def _refs(value: Any, pointer: str, *, nonempty: bool = False) -> list[str]:
    if not isinstance(value, list) or (nonempty and not value):
        return [f"{pointer} must be {'a non-empty' if nonempty else 'an'} array"]
    if any(not isinstance(item, str) or not item or len(item) > 512 for item in value):
        return [f"{pointer} entries must be non-empty bounded refs"]
    if len(value) != len(set(value)):
        return [f"{pointer} entries must be unique"]
    return []


def _closed(value: Any, pointer: str, allowed: set[str]) -> list[str]:
    if not isinstance(value, dict):
        return [f"{pointer} must be an object"]
    return [f"{pointer}.{key} is not allowed" for key in value if key not in allowed]


def check(value: dict[str, Any]) -> list[str]:
    issues: list[str] = []
    issues.extend(_closed(value, "$", {
        "kind", "qualificationId", "adapterRef", "adapterRevision",
        "targetClass", "observedAt", "status", "requiredStages", "stages",
        "stop", "rootCause", "providerFailureConfirmed", "evidencePolicy",
        "fallback", "authorityEffect",
    }))
    if value.get("kind") != "tool-adapter-qualification/v1":
        issues.append("kind must be tool-adapter-qualification/v1")
    if not isinstance(value.get("qualificationId"), str) or not value.get("qualificationId"):
        issues.append("qualificationId must be a non-empty ref")
    if not isinstance(value.get("adapterRef"), str) or not value.get("adapterRef"):
        issues.append("adapterRef must be a non-empty ref")
    if not isinstance(value.get("adapterRevision"), int) or value.get("adapterRevision", 0) < 1:
        issues.append("adapterRevision must be a positive integer")
    if not isinstance(value.get("targetClass"), str) or not value.get("targetClass"):
        issues.append("targetClass must be a non-empty ref")
    if not isinstance(value.get("observedAt"), str) or not DATE_TIME_PATTERN.fullmatch(value.get("observedAt", "")):
        issues.append("observedAt must be a UTC date-time")
    if value.get("status") not in STATUSES:
        issues.append("status must use the closed qualification vocabulary")
    if value.get("authorityEffect") != "none":
        issues.append("qualification authorityEffect must be none")

    required = value.get("requiredStages")
    issues.extend(_refs(required, "requiredStages", nonempty=True))
    required_set = set(required) if isinstance(required, list) else set()
    if required_set - set(STAGES):
        issues.append("requiredStages must use canonical lifecycle stages")

    stages = value.get("stages")
    if not isinstance(stages, list):
        issues.append("stages must be an array")
        stages = []
    stage_names = [item.get("stage") for item in stages if isinstance(item, dict)]
    if len(stage_names) != len(stages):
        issues.append("every stage entry must be an object with a stage")
    if len(stage_names) != len(set(stage_names)):
        issues.append("stage entries must be unique")
    if set(stage_names) != set(STAGES):
        issues.append("stages must contain every canonical lifecycle stage exactly once")

    results: dict[str, str] = {}
    for index, item in enumerate(stages):
        if not isinstance(item, dict):
            continue
        issues.extend(_closed(item, f"stages[{index}]", {"stage", "result", "evidenceRefs", "failure"}))
        stage = item.get("stage")
        result = item.get("result")
        if stage not in STAGES:
            issues.append(f"stages[{index}].stage is not canonical")
            continue
        if result not in RESULTS:
            issues.append(f"stages[{index}].result is not canonical")
            continue
        results[stage] = result
        issues.extend(_refs(item.get("evidenceRefs"), f"stages[{index}].evidenceRefs", nonempty=True))
        failure = item.get("failure")
        if result in {"failed", "unknown"}:
            if not isinstance(failure, dict):
                issues.append(f"{stage} {result} requires a typed failure")
            else:
                issues.extend(_closed(failure, f"stages[{index}].failure", {"category", "detailCode"}))
                if failure.get("category") not in FAILURES:
                    issues.append(f"{stage} failure category is not canonical")
                detail = failure.get("detailCode")
                if not isinstance(detail, str) or not DETAIL_PATTERN.fullmatch(detail):
                    issues.append(f"{stage} failure detailCode is invalid")
        elif failure is not None:
            issues.append(f"{stage} {result} must not contain a failure")

    missing_required = required_set - set(results)
    if missing_required:
        issues.append("requiredStages must be present in stages")
    required_results = [results.get(stage) for stage in required_set]
    all_required_verified = bool(required_set) and all(result == "verified" for result in required_results)
    any_required_unverified = any(result in {"failed", "unknown", "not_applicable", None} for result in required_results)

    stop = value.get("stop") if isinstance(value.get("stop"), dict) else {}
    issues.extend(_closed(value.get("stop"), "stop", {"initiatedBy", "terminal", "reasonCode"}))
    if stop.get("initiatedBy") not in {"none", "provider", "coordinator", "worker", "external"}:
        issues.append("stop.initiatedBy is invalid")
    if not isinstance(stop.get("terminal"), bool):
        issues.append("stop.terminal must be boolean")
    if not isinstance(stop.get("reasonCode"), str) or not stop.get("reasonCode"):
        issues.append("stop.reasonCode must be a non-empty ref")

    status = value.get("status")
    if status in {"qualified", "qualified_with_limitations"} and not all_required_verified:
        issues.append(f"{status} requires every required stage to be verified")
    if status == "closed_unsuccessful" and (stop.get("terminal") is not True or not any_required_unverified):
        issues.append("closed_unsuccessful requires a terminal stop and an unverified required stage")
    if status == "incomplete" and (all_required_verified or stop.get("terminal") is True):
        issues.append("incomplete requires unverified evidence and a non-terminal observation")

    root = value.get("rootCause") if isinstance(value.get("rootCause"), dict) else {}
    issues.extend(_closed(value.get("rootCause"), "rootCause", {"status", "owner", "code"}))
    if root.get("status") not in {"confirmed", "suspected", "unproven"}:
        issues.append("rootCause.status is invalid")
    if root.get("owner") not in {"provider", "coordinator", "worker", "external", "unknown"}:
        issues.append("rootCause.owner is invalid")
    if not isinstance(root.get("code"), str) or not root.get("code"):
        issues.append("rootCause.code must be a non-empty ref")
    confirmed_provider = root.get("status") == "confirmed" and root.get("owner") == "provider"
    if value.get("providerFailureConfirmed") is not confirmed_provider:
        issues.append("providerFailureConfirmed must exactly match a confirmed provider root cause")

    evidence = value.get("evidencePolicy") if isinstance(value.get("evidencePolicy"), dict) else {}
    issues.extend(_closed(value.get("evidencePolicy"), "evidencePolicy", {"rawEvidence", "portableProjection", "archiveResult"}))
    if evidence.get("rawEvidence") != "private_only":
        issues.append("raw evidence must remain private_only")
    if evidence.get("portableProjection") != "sanitized":
        issues.append("portable projection must be sanitized")
    if evidence.get("archiveResult") not in RESULTS:
        issues.append("evidencePolicy.archiveResult is invalid")
    elif results.get("evidence_archived") != evidence.get("archiveResult"):
        issues.append("archiveResult must match the evidence_archived stage")

    fallback = value.get("fallback") if isinstance(value.get("fallback"), dict) else {}
    issues.extend(_closed(value.get("fallback"), "fallback", {"selected", "reasonCodes"}))
    if fallback.get("selected") not in {"report_only", "typed_noop", "alternate_adapter", "fail_closed", "none"}:
        issues.append("fallback.selected is invalid")
    issues.extend(_refs(fallback.get("reasonCodes"), "fallback.reasonCodes"))
    if status in {"qualified", "qualified_with_limitations"} and fallback.get("selected") not in {"none", "report_only"}:
        issues.append("qualified records cannot select a mutating failure fallback")

    issues.extend(_privacy_issues(value))
    return issues


def summary(value: dict[str, Any], issues: list[str] | None = None) -> dict[str, Any]:
    found = check(value) if issues is None else issues
    counts = Counter(
        item.get("result")
        for item in value.get("stages", [])
        if isinstance(item, dict) and item.get("result") in RESULTS
    )
    return {
        "ok": not found,
        "status": value.get("status", "invalid"),
        "stageCounts": {result: counts.get(result, 0) for result in sorted(RESULTS)},
        "providerFailureConfirmed": value.get("providerFailureConfirmed", False),
        "authorityEffect": value.get("authorityEffect", "invalid"),
        "issues": found,
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    args = parser.parse_args()
    try:
        value = json.loads(args.input.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        report = {"ok": False, "status": "invalid", "stageCounts": {}, "providerFailureConfirmed": False, "authorityEffect": "invalid", "issues": [str(error)]}
    else:
        record = value if isinstance(value, dict) else {}
        report = summary(record)
    if args.format == "json":
        print(json.dumps(report, indent=2, sort_keys=True))
    else:
        print("# Tool Adapter Qualification Check")
        print(f"\n- ok: {str(report['ok']).lower()}")
        print(f"- status: {report['status']}")
        print(f"- issues: {len(report['issues'])}")
        for issue in report["issues"]:
            print(f"- {issue}")
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
