#!/usr/bin/env python3
"""Check sanitized Harbor-adapter capability qualification records."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from datetime import date
from pathlib import Path, PurePosixPath
from typing import Any


KIND = "framework-capability-qualification/v1"
DIGEST = re.compile(r"^sha256:[0-9a-f]{64}$")
ID = re.compile(r"^[a-z][a-z0-9_.:/-]+$")
TRIAL_CLASSES = {"oracle_repeatability", "luna_reasoning"}
CRITERION_STATES = {"supported", "failed", "partial", "unavailable", "pending"}
FORBIDDEN_STRING_PATTERNS = (
    re.compile(r"(^|\s)/(?:private/)?tmp(?:/|\s|$)"),
    re.compile(r"(^|\s)/Users/"),
    re.compile(r"file://"),
    re.compile(r"-----BEGIN [A-Z ]+PRIVATE KEY-----"),
    re.compile(r"\bsk-[A-Za-z0-9_-]{8,}"),
)
ROOT_FIELDS = {
    "kind",
    "schemaVersion",
    "qualificationId",
    "revision",
    "status",
    "authorityEffect",
    "observedAt",
    "planRef",
    "scope",
    "bindings",
    "tools",
    "environment",
    "task",
    "trials",
    "criteria",
    "frameworkDecisions",
    "privacy",
    "cleanup",
    "review",
    "disposition",
}


def _digest_bytes(value: bytes) -> str:
    return "sha256:" + hashlib.sha256(value).hexdigest()


def _duplicates(values: list[Any]) -> bool:
    return len(values) != len(set(values))


def _portable_ref(value: Any) -> bool:
    if not isinstance(value, str) or not value:
        return False
    if value.startswith(("/", "~", "file:")) or "\\" in value:
        return False
    return ".." not in PurePosixPath(value.split("#", 1)[0]).parts


def _scan_private(value: Any, location: str = "$") -> list[str]:
    findings: list[str] = []
    if isinstance(value, dict):
        for key, item in value.items():
            lowered = key.lower()
            if lowered in {
                "promptbody",
                "rawprompt",
                "privatereasoning",
                "credential",
                "credentials",
                "secret",
                "token",
                "trajectory",
                "runtimehandle",
                "sessionhandle",
            }:
                findings.append(f"private_field:{location}.{key}")
            findings.extend(_scan_private(item, f"{location}.{key}"))
    elif isinstance(value, list):
        for index, item in enumerate(value):
            findings.extend(_scan_private(item, f"{location}[{index}]"))
    elif isinstance(value, str):
        if any(pattern.search(value) for pattern in FORBIDDEN_STRING_PATTERNS):
            findings.append(f"private_or_nonportable_string:{location}")
    return findings


def _rubric(repo: Path, record: dict[str, Any], findings: list[str]) -> dict[str, Any]:
    bindings = record.get("bindings")
    if not isinstance(bindings, dict) or set(bindings) != {"rubricRef", "rubricDigest"}:
        findings.append("bindings_shape")
        return {}
    ref = bindings.get("rubricRef")
    if not _portable_ref(ref):
        findings.append("rubric_ref")
        return {}
    path = repo / ref
    if not path.is_file():
        findings.append("rubric_missing")
        return {}
    if bindings.get("rubricDigest") != _digest_bytes(path.read_bytes()):
        findings.append("rubric_digest")
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        findings.append("rubric_invalid")
        return {}
    if value.get("kind") != "framework-qualification-rubric/v1":
        findings.append("rubric_kind")
    if value.get("reducer") != "all-required-supported":
        findings.append("rubric_reducer")
    return value


def _check_tools(record: dict[str, Any], findings: list[str]) -> None:
    tools = record.get("tools")
    if not isinstance(tools, list):
        findings.append("tools")
        return
    expected = {
        "harbor": "0.22.0",
        "harbor-rewardkit": "0.2.0",
        "codex": "0.150.1",
    }
    by_id = {item.get("id"): item for item in tools if isinstance(item, dict)}
    if set(by_id) != set(expected) or len(by_id) != len(tools):
        findings.append("tool_identity_set")
        return
    fields = {
        "id",
        "version",
        "installationRecordDigest",
        "installScope",
        "sourceRefs",
    }
    for tool_id, version in expected.items():
        item = by_id[tool_id]
        if set(item) != fields:
            findings.append(f"tool_shape:{tool_id}")
            continue
        if item.get("version") != version:
            findings.append(f"tool_version:{tool_id}")
        digest = item.get("installationRecordDigest")
        if tool_id != "codex" and not isinstance(digest, str):
            findings.append(f"tool_digest_missing:{tool_id}")
        if digest is not None and not DIGEST.fullmatch(digest):
            findings.append(f"tool_digest:{tool_id}")
        if item.get("installScope") not in {"run_private", "candidate_environment"}:
            findings.append(f"tool_scope:{tool_id}")
        refs = item.get("sourceRefs")
        if not isinstance(refs, list) or not refs or _duplicates(refs):
            findings.append(f"tool_sources:{tool_id}")


def _check_task_and_environment(record: dict[str, Any], findings: list[str]) -> None:
    task = record.get("task")
    if not isinstance(task, dict):
        findings.append("task")
        return
    if task.get("packageSchemaVersion") != "1.4":
        findings.append("task_schema_version")
    if not DIGEST.fullmatch(str(task.get("taskDigest", ""))):
        findings.append("task_digest")
    if task.get("materializationState") != "supported":
        findings.append("task_materialization")
    if task.get("promptTracked") is not False or task.get("hiddenOracleTracked") is not False:
        findings.append("task_privacy")
    environment = record.get("environment")
    if not isinstance(environment, dict):
        findings.append("environment")
        return
    if environment.get("candidateContainerized") is not True:
        findings.append("candidate_environment")
    if environment.get("verifierSeparate") is not True:
        findings.append("verifier_environment")
    network = environment.get("networkIsolation")
    if not isinstance(network, dict):
        findings.append("network_isolation")
    elif network.get("requiredForCurrentQualification") and network.get("state") != "supported":
        findings.append("required_network_isolation_unavailable")


def _check_trials(record: dict[str, Any], findings: list[str]) -> None:
    trials = record.get("trials")
    if not isinstance(trials, list):
        findings.append("trials")
        return
    if any(not isinstance(item, dict) for item in trials):
        findings.append("trial_shape")
        return
    oracle = [item for item in trials if item.get("trialClass") == "oracle_repeatability"]
    low = [
        item
        for item in trials
        if item.get("trialClass") == "luna_reasoning"
        and item.get("reasoningEffort") == "low"
    ]
    medium = [
        item
        for item in trials
        if item.get("trialClass") == "luna_reasoning"
        and item.get("reasoningEffort") == "medium"
    ]
    if len(oracle) != 1 or len(low) != 1 or len(medium) != 1 or len(trials) != 3:
        findings.append("required_trial_set")
        return
    task_digest = record.get("task", {}).get("taskDigest")
    for index, item in enumerate(trials):
        prefix = f"trial:{index}"
        if item.get("trialClass") not in TRIAL_CLASSES:
            findings.append(f"{prefix}:class")
        if item.get("taskDigest") != task_digest:
            findings.append(f"{prefix}:task_digest")
        if item.get("verifierEnvironmentMode") != "separate":
            findings.append(f"{prefix}:verifier_mode")
        count = item.get("attemptCount")
        for field in (
            "latenciesSeconds",
            "usage",
            "exceptionTypes",
            "attemptEvidenceDigests",
        ):
            values = item.get(field)
            if not isinstance(values, list) or len(values) != count:
                findings.append(f"{prefix}:{field}_count")
        if any(value is not None for value in item.get("exceptionTypes", [])):
            findings.append(f"{prefix}:exception")
        rewards = item.get("rewards")
        if not isinstance(rewards, dict) or set(rewards) != {
            "correctness",
            "hidden_isolation",
            "primary",
            "diagnostic",
        }:
            findings.append(f"{prefix}:rewards")
        elif (
            rewards.get("primary")
            != min(rewards.get("correctness", 0), rewards.get("hidden_isolation", 0))
            or rewards.get("primary") != 1.0
        ):
            findings.append(f"{prefix}:non_compensatory_reward")
        if not DIGEST.fullmatch(str(item.get("rawRewardDetailDigest", ""))):
            findings.append(f"{prefix}:raw_reward_digest")
        if any(not DIGEST.fullmatch(str(value)) for value in item.get("attemptEvidenceDigests", [])):
            findings.append(f"{prefix}:attempt_evidence_digest")
    oracle_trial = oracle[0]
    if oracle_trial.get("attemptCount") != 2:
        findings.append("oracle_attempt_count")
    if len(set(oracle_trial.get("attemptEvidenceDigests", []))) != 1:
        findings.append("oracle_not_repeatable")
    for effort_trial, effort in ((low[0], "low"), (medium[0], "medium")):
        if (
            effort_trial.get("modelId") != "gpt-5.6-luna"
            or effort_trial.get("reasoningEffort") != effort
            or effort_trial.get("attemptCount") != 1
        ):
            findings.append(f"luna_{effort}_binding")
        usage = effort_trial.get("usage")
        if not isinstance(usage, list) or not usage:
            findings.append(f"luna_{effort}_usage")
        else:
            required_usage = {"inputTokens", "cachedInputTokens", "outputTokens", "costUsd"}
            if set(usage[0]) != required_usage or any(usage[0].get(key) is None for key in required_usage):
                findings.append(f"luna_{effort}_usage")


def _check_criteria(
    record: dict[str, Any], rubric: dict[str, Any], findings: list[str]
) -> tuple[list[str], list[str]]:
    criteria = record.get("criteria")
    rubric_criteria = rubric.get("criteria")
    if not isinstance(criteria, list) or not isinstance(rubric_criteria, list):
        findings.append("criteria")
        return [], []
    expected = [item.get("id") for item in rubric_criteria]
    actual = [item.get("id") for item in criteria if isinstance(item, dict)]
    if actual != expected or len(actual) != len(criteria) or _duplicates(actual):
        findings.append("criterion_identity_or_order")
        return [], []
    network_required = bool(
        record.get("environment", {})
        .get("networkIsolation", {})
        .get("requiredForCurrentQualification")
    )
    hard: list[str] = []
    context: list[str] = []
    for item, definition in zip(criteria, rubric_criteria):
        criterion_id = item.get("id")
        expected_activation = (
            network_required
            if definition.get("activation") == "when_workload_requires_network_isolation"
            else True
        )
        if item.get("activated") is not expected_activation:
            findings.append(f"criterion_activation:{criterion_id}")
        state = item.get("state")
        if state not in CRITERION_STATES:
            findings.append(f"criterion_state:{criterion_id}")
        evidence = item.get("evidenceDigests")
        if not isinstance(evidence, list) or _duplicates(evidence):
            findings.append(f"criterion_evidence:{criterion_id}")
        elif state in {"supported", "failed", "partial"} and not evidence:
            findings.append(f"criterion_evidence_missing:{criterion_id}")
        elif any(not DIGEST.fullmatch(str(value)) for value in evidence):
            findings.append(f"criterion_evidence_digest:{criterion_id}")
        if expected_activation and state == "failed":
            hard.append(f"criterion_failed:{criterion_id}")
        elif expected_activation and state != "supported":
            context.append(f"criterion_not_supported:{criterion_id}")
    return hard, context


def _derived_disposition(record: dict[str, Any], hard: list[str], context: list[str]) -> tuple[str, list[str]]:
    privacy = record.get("privacy")
    if not isinstance(privacy, dict):
        hard.append("privacy_record_invalid")
    else:
        flags = (
            "credentialsStored",
            "rawPromptStored",
            "privateReasoningStored",
            "rawModelOutputStored",
            "hiddenOracleStored",
            "runtimeHandlesStored",
        )
        if any(privacy.get(flag) is not False for flag in flags):
            hard.append("tracked_private_material")
        scan = privacy.get("trackedProjectionScan")
        if scan == "failed":
            hard.append("tracked_projection_scan_failed")
        elif scan != "complete":
            context.append("tracked_projection_scan_pending")
    cleanup = record.get("cleanup")
    if not isinstance(cleanup, dict):
        hard.append("cleanup_record_invalid")
    else:
        for name, state in cleanup.items():
            if state == "failed":
                hard.append(f"cleanup_failed:{name}")
            elif state != "complete":
                context.append(f"cleanup_pending:{name}")
    review = record.get("review")
    if not isinstance(review, dict):
        hard.append("review_record_invalid")
    elif review.get("independentReviewState") == "rejected":
        hard.append("independent_review_rejected")
    elif review.get("independentReviewState") != "complete":
        context.append("independent_review_pending")
    elif not review.get("reviewerRef") or not review.get("evidenceRefs"):
        hard.append("independent_review_evidence_missing")
    blockers = sorted(set(hard if hard else context))
    if hard:
        return "blocked", blockers
    if context:
        return "require_context", blockers
    return "qualified_report_only", []


def check(record: dict[str, Any], repo: Path) -> list[str]:
    findings = _scan_private(record)
    if set(record) != ROOT_FIELDS:
        findings.append("root_shape")
    if record.get("kind") != KIND:
        findings.append("kind")
    if record.get("schemaVersion") != 1:
        findings.append("schema_version")
    if record.get("status") != "report_only":
        findings.append("status")
    if record.get("authorityEffect") != "none":
        findings.append("authority_effect")
    if not isinstance(record.get("qualificationId"), str) or not ID.fullmatch(record["qualificationId"]):
        findings.append("qualification_id")
    try:
        date.fromisoformat(record.get("observedAt", ""))
    except (TypeError, ValueError):
        findings.append("observed_at")
    plan_ref = record.get("planRef")
    if not _portable_ref(plan_ref) or not (repo / plan_ref).is_file():
        findings.append("plan_ref")
    scope = record.get("scope")
    if not isinstance(scope, dict) or any(
        scope.get(field) is not False
        for field in ("runtimeComponentsChanged", "largeWorksetStarted", "frameworkAdopted")
    ):
        findings.append("scope_boundary")
    rubric = _rubric(repo, record, findings)
    _check_tools(record, findings)
    _check_task_and_environment(record, findings)
    _check_trials(record, findings)
    hard, context = _check_criteria(record, rubric, findings)
    decisions = record.get("frameworkDecisions")
    if not isinstance(decisions, list):
        findings.append("framework_decisions")
    else:
        ids = [item.get("frameworkId") for item in decisions if isinstance(item, dict)]
        if set(ids) != {"inspect_ai", "openevals"} or len(ids) != len(decisions):
            findings.append("framework_decision_set")
        for item in decisions:
            if not isinstance(item, dict) or item.get("decision") not in {
                "qualified",
                "rejected",
                "deferred",
            }:
                findings.append("framework_decision")
            elif not item.get("activationTriggers"):
                findings.append(f"framework_activation_trigger:{item.get('frameworkId')}")
    expected_value, expected_codes = _derived_disposition(record, hard, context)
    declared = record.get("disposition")
    if not isinstance(declared, dict):
        findings.append("disposition")
    else:
        if declared.get("value") != expected_value:
            findings.append("derived_disposition")
        if declared.get("blockerCodes") != expected_codes:
            findings.append("derived_blocker_codes")
        if declared.get("phaseHandoffEligible") is not (expected_value == "qualified_report_only"):
            findings.append("phase_handoff_eligibility")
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
        if not isinstance(record, dict):
            raise ValueError("root must be an object")
        findings = check(record, Path(args.repo_root).resolve())
    except (OSError, ValueError, json.JSONDecodeError) as error:
        findings = [f"input_error:{error}"]
    result = {"valid": not findings, "findings": findings, "authorityEffect": "none"}
    if args.format == "json":
        print(json.dumps(result, indent=2))
    elif findings:
        for finding in findings:
            print(f"ERROR {finding}")
    else:
        print("OK framework-capability-qualification/v1")
    return 0 if not findings else 1


if __name__ == "__main__":
    raise SystemExit(main())
