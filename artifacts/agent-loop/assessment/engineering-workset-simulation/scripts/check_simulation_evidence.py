#!/usr/bin/env python3
"""Validate provider-neutral, report-only engineering simulation evidence."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path
from typing import Any


DIGEST = re.compile(r"^sha256:[a-f0-9]{64}$")
ID = re.compile(r"^[a-z][a-z0-9_.:/-]+$")
REASONING_EFFORTS = {"none", "low", "medium", "high", "xhigh", "max"}
FAILURE_CLASSES = {
    "provider",
    "platform",
    "source",
    "license",
    "task",
    "environment",
    "verifier",
    "model",
    "artifact",
    "composition",
    "workflow",
    "architecture",
    "swarm",
    "evaluator",
    "settlement",
}
PROHIBITED_KEYS = {
    "prompt",
    "promptbody",
    "transcript",
    "privatereasoning",
    "chainofthought",
    "credential",
    "credentials",
    "secret",
    "secrets",
    "providerhandle",
    "terminalhandle",
    "containerid",
    "rawresponse",
    "hiddenverifier",
}


def compute_evidence_digest(record: dict[str, Any]) -> str:
    payload = dict(record)
    payload.pop("digest", None)
    canonical = json.dumps(payload, ensure_ascii=False, separators=(",", ":"), sort_keys=True).encode("utf-8")
    return f"sha256:{hashlib.sha256(canonical).hexdigest()}"


def _object(value: Any, label: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError(f"{label} must be an object")
    return value


def _fields(value: dict[str, Any], required: set[str], label: str) -> None:
    missing = sorted(required - set(value))
    extras = sorted(set(value) - required)
    if missing:
        raise ValueError(f"{label} missing required keys: {','.join(missing)}")
    if extras:
        raise ValueError(f"{label} contains unknown keys: {','.join(extras)}")


def _ref(value: Any, label: str) -> str:
    if not isinstance(value, str) or not value:
        raise ValueError(f"{label} must be a non-empty reference")
    if value.startswith(("/", "~", "file:")) or "\\" in value or re.match(r"^[A-Za-z]:[/\\]", value):
        raise ValueError(f"{label} must not be an absolute or file reference")
    if any(segment in {".", ".."} for segment in value.split("/")):
        raise ValueError(f"{label} must not contain path traversal")
    return value


def _refs(value: Any, label: str, *, non_empty: bool = False) -> list[str]:
    if not isinstance(value, list) or (non_empty and not value):
        raise ValueError(f"{label} must be {'a non-empty ' if non_empty else 'an '}array")
    result = [_ref(item, f"{label}[{index}]") for index, item in enumerate(value)]
    if len(result) != len(set(result)):
        raise ValueError(f"{label} must not contain duplicates")
    return result


def _digest(value: Any, label: str) -> str:
    if not isinstance(value, str) or not DIGEST.fullmatch(value):
        raise ValueError(f"{label} must be sha256:<64 lowercase hex>")
    return value


def _id(value: Any, label: str) -> str:
    if not isinstance(value, str) or not ID.fullmatch(value):
        raise ValueError(f"{label} is invalid")
    return value


def _strings(value: Any, label: str) -> list[str]:
    if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
        raise ValueError(f"{label} must be an array of non-empty strings")
    if len(value) != len(set(value)):
        raise ValueError(f"{label} must not contain duplicates")
    return value


def _scan_prohibited(value: Any, path: str = "$") -> None:
    if isinstance(value, dict):
        for key, item in value.items():
            normalized = re.sub(r"[^a-z0-9]", "", key.lower())
            if normalized in PROHIBITED_KEYS:
                raise ValueError(f"prohibited portable evidence key at {path}.{key}")
            _scan_prohibited(item, f"{path}.{key}")
    elif isinstance(value, list):
        for index, item in enumerate(value):
            _scan_prohibited(item, f"{path}[{index}]")
    elif isinstance(value, str):
        if value.startswith(("/Users/", "/home/", "file:")) or re.match(r"^[A-Za-z]:[/\\]", value):
            raise ValueError(f"absolute local path at {path}")


def validate(payload: Any) -> dict[str, Any]:
    record = _object(payload, "evidence")
    _scan_prohibited(record)
    root_fields = {
        "kind", "schemaVersion", "evidenceId", "status", "authorityEffect", "scope", "workingMemory", "provider",
        "population", "environment", "oracle", "arms", "trials", "outcomes", "failures", "privacy",
        "settlement", "sourceRefs", "createdAt", "digest",
    }
    _fields(record, root_fields, "evidence")
    if record["kind"] != "engineering-workset-simulation-evidence/v1" or record["schemaVersion"] != 1:
        raise ValueError("unsupported evidence kind or schemaVersion")
    _id(record["evidenceId"], "evidenceId")
    if record["status"] not in {"passed", "failed", "held"}:
        raise ValueError("status is invalid")
    if record["authorityEffect"] != "none":
        raise ValueError("authorityEffect must be none")

    scope = _object(record["scope"], "scope")
    _fields(scope, {"objectiveRevision", "requestDigest", "providerClass", "adapterRef", "sourceRevision", "sourceDigest", "verifierDigest", "rubricRefs"}, "scope")
    for field in ("objectiveRevision", "sourceRevision"):
        if not isinstance(scope[field], str) or not scope[field]:
            raise ValueError(f"scope.{field} must be non-empty")
    _digest(scope["requestDigest"], "scope.requestDigest")
    _id(scope["providerClass"], "scope.providerClass")
    _ref(scope["adapterRef"], "scope.adapterRef")
    _digest(scope["sourceDigest"], "scope.sourceDigest")
    _digest(scope["verifierDigest"], "scope.verifierDigest")
    _refs(scope["rubricRefs"], "scope.rubricRefs")

    memory = _object(record["workingMemory"], "workingMemory")
    _fields(memory, {"bindingRef", "namespaceRef", "sessionCursor", "checkpointRefs", "retention", "invalidation", "digest"}, "workingMemory")
    _ref(memory["bindingRef"], "workingMemory.bindingRef")
    namespace_ref = _ref(memory["namespaceRef"], "workingMemory.namespaceRef")
    _ref(memory["sessionCursor"], "workingMemory.sessionCursor")
    _refs(memory["checkpointRefs"], "workingMemory.checkpointRefs", non_empty=True)
    if not isinstance(memory["retention"], str) or not memory["retention"]:
        raise ValueError("workingMemory.retention must be non-empty")
    if not _strings(memory["invalidation"], "workingMemory.invalidation"):
        raise ValueError("workingMemory.invalidation must be non-empty")
    _digest(memory["digest"], "workingMemory.digest")

    provider = _object(record["provider"], "provider")
    _fields(provider, {"qualificationRef", "qualificationDigest", "state", "limitations"}, "provider")
    _ref(provider["qualificationRef"], "provider.qualificationRef")
    _digest(provider["qualificationDigest"], "provider.qualificationDigest")
    if provider["state"] not in {"qualified", "failed", "held"}:
        raise ValueError("provider.state is invalid")
    _strings(provider["limitations"], "provider.limitations")

    population = _object(record["population"], "population")
    _fields(population, {"selectionRule", "taskCount", "taskDigests", "exclusions"}, "population")
    if not isinstance(population["selectionRule"], str) or not population["selectionRule"]:
        raise ValueError("population.selectionRule must be non-empty")
    if not isinstance(population["taskCount"], int) or population["taskCount"] < 1:
        raise ValueError("population.taskCount must be a positive integer")
    task_digests = population["taskDigests"]
    if not isinstance(task_digests, list) or len(task_digests) != population["taskCount"]:
        raise ValueError("population.taskDigests must match taskCount")
    for index, value in enumerate(task_digests):
        _digest(value, f"population.taskDigests[{index}]")
    if len(task_digests) != len(set(task_digests)):
        raise ValueError("population.taskDigests must be unique")
    _strings(population["exclusions"], "population.exclusions")

    environment = _object(record["environment"], "environment")
    _fields(environment, {"platformRef", "environmentDigest", "compatibilityState", "limitations"}, "environment")
    _ref(environment["platformRef"], "environment.platformRef")
    _digest(environment["environmentDigest"], "environment.environmentDigest")
    if environment["compatibilityState"] not in {"qualified", "failed", "held"}:
        raise ValueError("environment.compatibilityState is invalid")
    _strings(environment["limitations"], "environment.limitations")

    oracle = _object(record["oracle"], "oracle")
    _fields(oracle, {"state", "taskResults"}, "oracle")
    if oracle["state"] not in {"passed", "failed", "held", "not_run"}:
        raise ValueError("oracle.state is invalid")
    if not isinstance(oracle["taskResults"], list):
        raise ValueError("oracle.taskResults must be an array")
    oracle_task_ids: list[str] = []
    oracle_task_digests: list[str] = []
    oracle_statuses: list[str] = []
    for index, raw in enumerate(oracle["taskResults"]):
        result = _object(raw, f"oracle.taskResults[{index}]")
        _fields(result, {"taskId", "taskDigest", "status", "reward", "evidenceRefs", "failureRefs"}, f"oracle.taskResults[{index}]")
        oracle_task_ids.append(_id(result["taskId"], f"oracle.taskResults[{index}].taskId"))
        oracle_task_digests.append(_digest(result["taskDigest"], f"oracle.taskResults[{index}].taskDigest"))
        if result["taskDigest"] not in task_digests:
            raise ValueError(f"oracle.taskResults[{index}] taskDigest is outside the frozen population")
        if result["status"] not in {"passed", "failed", "error", "timeout", "cancelled", "not_run"}:
            raise ValueError(f"oracle.taskResults[{index}].status is invalid")
        oracle_statuses.append(result["status"])
        if result["reward"] is not None and not isinstance(result["reward"], (int, float)):
            raise ValueError(f"oracle.taskResults[{index}].reward must be numeric or null")
        _refs(result["evidenceRefs"], f"oracle.taskResults[{index}].evidenceRefs")
        _refs(result["failureRefs"], f"oracle.taskResults[{index}].failureRefs")
    if len(oracle_task_ids) != len(set(oracle_task_ids)) or len(oracle_task_digests) != len(set(oracle_task_digests)):
        raise ValueError("oracle task identities must be unique")
    if oracle["state"] == "passed" and (len(oracle_task_digests) != len(task_digests) or any(state != "passed" for state in oracle_statuses)):
        raise ValueError("oracle passed requires every frozen task to pass")
    if oracle["state"] == "not_run" and oracle["taskResults"]:
        raise ValueError("oracle not_run must not contain task results")

    if not isinstance(record["arms"], list):
        raise ValueError("arms must be an array")
    arms: dict[str, dict[str, Any]] = {}
    for index, raw in enumerate(record["arms"]):
        arm = _object(raw, f"arms[{index}]")
        _fields(
            arm,
            {
                "id",
                "modelRef",
                "requestedReasoningEffort",
                "allowedReasoningEfforts",
                "reasoningProfileRef",
                "instructionProfileRef",
                "artifactProjectionDigest",
                "admitted",
            },
            f"arms[{index}]",
        )
        arm_id = _id(arm["id"], f"arms[{index}].id")
        if arm_id in arms:
            raise ValueError("arm ids must be unique")
        _ref(arm["modelRef"], f"arms[{index}].modelRef")
        if arm["requestedReasoningEffort"] not in REASONING_EFFORTS:
            raise ValueError(f"arms[{index}].requestedReasoningEffort is invalid")
        allowed_efforts = _strings(
            arm["allowedReasoningEfforts"], f"arms[{index}].allowedReasoningEfforts"
        )
        if not allowed_efforts or any(effort not in REASONING_EFFORTS for effort in allowed_efforts):
            raise ValueError(f"arms[{index}].allowedReasoningEfforts is invalid")
        if arm["requestedReasoningEffort"] not in allowed_efforts:
            raise ValueError(
                f"arms[{index}].requestedReasoningEffort must be allowed by the reasoning profile"
            )
        _ref(arm["reasoningProfileRef"], f"arms[{index}].reasoningProfileRef")
        _ref(arm["instructionProfileRef"], f"arms[{index}].instructionProfileRef")
        _digest(arm["artifactProjectionDigest"], f"arms[{index}].artifactProjectionDigest")
        if not isinstance(arm["admitted"], bool):
            raise ValueError(f"arms[{index}].admitted must be boolean")
        arms[arm_id] = arm

    admission_ready = provider["state"] == "qualified" and environment["compatibilityState"] == "qualified" and oracle["state"] == "passed"
    if not admission_ready and any(arm["admitted"] for arm in arms.values()):
        raise ValueError("model arms cannot be admitted before provider, platform, and Oracle qualification")

    if not isinstance(record["trials"], list):
        raise ValueError("trials must be an array")
    trials: dict[str, dict[str, Any]] = {}
    for index, raw in enumerate(record["trials"]):
        trial = _object(raw, f"trials[{index}]")
        _fields(
            trial,
            {
                "trialId",
                "taskId",
                "taskDigest",
                "armId",
                "state",
                "reasoningObservation",
                "usage",
                "benchmarkOutcome",
                "artifactObservationRef",
                "evidenceRefs",
            },
            f"trials[{index}]",
        )
        trial_id = _id(trial["trialId"], f"trials[{index}].trialId")
        if trial_id in trials:
            raise ValueError("trial ids must be unique")
        _id(trial["taskId"], f"trials[{index}].taskId")
        _digest(trial["taskDigest"], f"trials[{index}].taskDigest")
        if trial["taskDigest"] not in task_digests:
            raise ValueError(f"trials[{index}] taskDigest is outside the frozen population")
        arm_id = _id(trial["armId"], f"trials[{index}].armId")
        if arm_id not in arms or not arms[arm_id]["admitted"]:
            raise ValueError(f"trials[{index}] must bind an admitted arm")
        if trial["state"] not in {"passed", "failed", "error", "timeout", "cancelled"}:
            raise ValueError(f"trials[{index}].state is invalid")
        reasoning = _object(trial["reasoningObservation"], f"trials[{index}].reasoningObservation")
        _fields(
            reasoning,
            {"requestedEffort", "effectiveEffort", "status", "evidenceRefs", "limitationCodes"},
            f"trials[{index}].reasoningObservation",
        )
        if reasoning["requestedEffort"] != arms[arm_id]["requestedReasoningEffort"]:
            raise ValueError(f"trials[{index}] requested reasoning effort must match its arm")
        effective_effort = reasoning["effectiveEffort"]
        if effective_effort is not None and effective_effort not in REASONING_EFFORTS:
            raise ValueError(f"trials[{index}] effective reasoning effort is invalid")
        if effective_effort is not None and effective_effort not in arms[arm_id]["allowedReasoningEfforts"]:
            raise ValueError(f"trials[{index}] effective reasoning effort is outside the allowed profile")
        if reasoning["status"] not in {"compatible", "mismatch", "unverified"}:
            raise ValueError(f"trials[{index}] reasoning observation status is invalid")
        if reasoning["status"] == "compatible" and effective_effort is None:
            raise ValueError(f"trials[{index}] compatible reasoning requires effective effort evidence")
        if reasoning["status"] == "unverified" and effective_effort is not None:
            raise ValueError(f"trials[{index}] unverified reasoning must not claim effective effort")
        _refs(reasoning["evidenceRefs"], f"trials[{index}].reasoningObservation.evidenceRefs")
        reasoning_limitations = _strings(
            reasoning["limitationCodes"], f"trials[{index}].reasoningObservation.limitationCodes"
        )
        if reasoning["status"] == "unverified" and not reasoning_limitations:
            raise ValueError(f"trials[{index}] unverified reasoning requires a limitation code")

        usage = _object(trial["usage"], f"trials[{index}].usage")
        _fields(
            usage,
            {
                "status",
                "inputTokens",
                "cachedInputTokens",
                "outputTokens",
                "cost",
                "elapsedMs",
                "evidenceRefs",
                "limitationCodes",
            },
            f"trials[{index}].usage",
        )
        if usage["status"] not in {"observed", "unavailable"}:
            raise ValueError(f"trials[{index}].usage.status is invalid")
        numeric_fields = ("inputTokens", "cachedInputTokens", "outputTokens", "elapsedMs")
        for field in numeric_fields:
            value = usage[field]
            if value is not None and (not isinstance(value, int) or isinstance(value, bool) or value < 0):
                raise ValueError(f"trials[{index}].usage.{field} must be a non-negative integer or null")
        cost = _object(usage["cost"], f"trials[{index}].usage.cost")
        _fields(cost, {"currency", "value"}, f"trials[{index}].usage.cost")
        if cost["currency"] is not None and (not isinstance(cost["currency"], str) or not cost["currency"]):
            raise ValueError(f"trials[{index}].usage.cost.currency must be non-empty or null")
        if cost["value"] is not None and (
            not isinstance(cost["value"], (int, float)) or isinstance(cost["value"], bool) or cost["value"] < 0
        ):
            raise ValueError(f"trials[{index}].usage.cost.value must be non-negative or null")
        _refs(usage["evidenceRefs"], f"trials[{index}].usage.evidenceRefs")
        usage_limitations = _strings(usage["limitationCodes"], f"trials[{index}].usage.limitationCodes")
        observed_values = [usage[field] for field in numeric_fields] + [cost["currency"], cost["value"]]
        if usage["status"] == "observed" and any(value is None for value in observed_values):
            raise ValueError(f"trials[{index}] observed usage requires complete token, cost, and latency values")
        if usage["status"] == "unavailable":
            if any(value is not None for value in observed_values):
                raise ValueError(f"trials[{index}] unavailable usage must not claim observed values")
            if not usage_limitations:
                raise ValueError(f"trials[{index}] unavailable usage requires a limitation code")
        outcome = _object(trial["benchmarkOutcome"], f"trials[{index}].benchmarkOutcome")
        _fields(outcome, {"verifierState", "reward"}, f"trials[{index}].benchmarkOutcome")
        if outcome["verifierState"] not in {"passed", "failed", "error", "timeout", "not_scored"}:
            raise ValueError(f"trials[{index}].benchmarkOutcome.verifierState is invalid")
        if outcome["reward"] is not None and not isinstance(outcome["reward"], (int, float)):
            raise ValueError(f"trials[{index}].benchmarkOutcome.reward must be numeric or null")
        if trial["artifactObservationRef"] is not None:
            _ref(trial["artifactObservationRef"], f"trials[{index}].artifactObservationRef")
        _refs(trial["evidenceRefs"], f"trials[{index}].evidenceRefs")
        trials[trial_id] = trial

    if not admission_ready and trials:
        raise ValueError("model trials cannot exist before provider, platform, and Oracle qualification")

    failures = record["failures"]
    if not isinstance(failures, list):
        raise ValueError("failures must be an array")
    failure_ids: list[str] = []
    blocking_failure = False
    admission_blocking_failure = False
    benchmark_disqualified = False
    architecture_disqualified = False
    for index, raw in enumerate(failures):
        failure = _object(raw, f"failures[{index}]")
        _fields(failure, {"id", "class", "code", "subjectRef", "evidenceRefs", "blocking", "eligibilityImpact"}, f"failures[{index}]")
        failure_ids.append(_id(failure["id"], f"failures[{index}].id"))
        if failure["class"] not in FAILURE_CLASSES:
            raise ValueError(f"failures[{index}].class is invalid")
        _id(failure["code"], f"failures[{index}].code")
        _ref(failure["subjectRef"], f"failures[{index}].subjectRef")
        _refs(failure["evidenceRefs"], f"failures[{index}].evidenceRefs", non_empty=True)
        if not isinstance(failure["blocking"], bool):
            raise ValueError(f"failures[{index}].blocking must be boolean")
        if failure["eligibilityImpact"] not in {"none", "benchmark", "architecture", "both"}:
            raise ValueError(f"failures[{index}].eligibilityImpact is invalid")
        blocking_failure = blocking_failure or failure["blocking"]
        admission_blocking_failure = admission_blocking_failure or (
            failure["blocking"]
            and failure["class"] in {"provider", "platform", "source", "license", "environment", "verifier"}
        )
        benchmark_disqualified = benchmark_disqualified or failure["eligibilityImpact"] in {"benchmark", "both"}
        architecture_disqualified = architecture_disqualified or failure["eligibilityImpact"] in {"architecture", "both"}
    if len(failure_ids) != len(set(failure_ids)):
        raise ValueError("failure ids must be unique")
    if admission_blocking_failure and (any(arm["admitted"] for arm in arms.values()) or trials):
        raise ValueError("blocking source, license, provider, platform, environment, or verifier evidence prohibits admitted model trials")

    privacy = _object(record["privacy"], "privacy")
    _fields(privacy, {"metadataOnly", "prohibitedContentAbsent", "runtimePrivateRootRef", "contentEvidenceRefs"}, "privacy")
    if privacy["metadataOnly"] is not True or privacy["prohibitedContentAbsent"] is not True:
        raise ValueError("privacy must assert metadata-only prohibited-content-free evidence")
    runtime_root = _ref(privacy["runtimePrivateRootRef"], "privacy.runtimePrivateRootRef")
    if not runtime_root.startswith(".collab/memory/"):
        raise ValueError("privacy.runtimePrivateRootRef must use .collab/memory")
    if namespace_ref not in runtime_root and runtime_root not in namespace_ref:
        raise ValueError("privacy runtime root must remain bound to the working-memory namespace")
    if _refs(privacy["contentEvidenceRefs"], "privacy.contentEvidenceRefs"):
        raise ValueError("portable evidence must not contain content evidence refs")

    settlement = _object(record["settlement"], "settlement")
    _fields(settlement, {"state", "resources", "reconciliationRef"}, "settlement")
    if settlement["state"] not in {"complete", "held"}:
        raise ValueError("settlement.state is invalid")
    if not isinstance(settlement["resources"], list):
        raise ValueError("settlement.resources must be an array")
    resource_digests: list[str] = []
    held_resource = False
    for index, raw in enumerate(settlement["resources"]):
        resource = _object(raw, f"settlement.resources[{index}]")
        _fields(resource, {"resourceClass", "resourceRefDigest", "state", "evidenceRefs"}, f"settlement.resources[{index}]")
        _id(resource["resourceClass"], f"settlement.resources[{index}].resourceClass")
        resource_digests.append(_digest(resource["resourceRefDigest"], f"settlement.resources[{index}].resourceRefDigest"))
        if resource["state"] not in {"settled", "deleted", "held"}:
            raise ValueError(f"settlement.resources[{index}].state is invalid")
        held_resource = held_resource or resource["state"] == "held"
        _refs(resource["evidenceRefs"], f"settlement.resources[{index}].evidenceRefs")
    if len(resource_digests) != len(set(resource_digests)):
        raise ValueError("settlement resource digests must be unique")
    _ref(settlement["reconciliationRef"], "settlement.reconciliationRef")
    if (settlement["state"] == "complete") == held_resource:
        raise ValueError("settlement state must agree with per-resource states")

    outcomes = _object(record["outcomes"], "outcomes")
    _fields(outcomes, {"benchmarkEligibility", "architectureInterpretationEligibility", "eligibleTrialIds", "disqualifications"}, "outcomes")
    if not isinstance(outcomes["benchmarkEligibility"], bool) or not isinstance(outcomes["architectureInterpretationEligibility"], bool):
        raise ValueError("outcome eligibility fields must be boolean")
    eligible_trial_ids = [_id(item, f"outcomes.eligibleTrialIds[{index}]") for index, item in enumerate(outcomes["eligibleTrialIds"])] if isinstance(outcomes["eligibleTrialIds"], list) else None
    if eligible_trial_ids is None or len(eligible_trial_ids) != len(set(eligible_trial_ids)):
        raise ValueError("outcomes.eligibleTrialIds must be a unique array")
    if any(trial_id not in trials for trial_id in eligible_trial_ids):
        raise ValueError("outcomes.eligibleTrialIds must reference recorded trials")
    _strings(outcomes["disqualifications"], "outcomes.disqualifications")
    eligible_floor = admission_ready and not benchmark_disqualified and settlement["state"] == "complete" and not held_resource and bool(trials)
    if outcomes["benchmarkEligibility"] != eligible_floor:
        raise ValueError("benchmarkEligibility must reflect qualification, settlement, and recorded trials")
    architecture_floor = eligible_floor and not architecture_disqualified and any(trial["artifactObservationRef"] is not None for trial in trials.values())
    if outcomes["architectureInterpretationEligibility"] != architecture_floor:
        raise ValueError("architectureInterpretationEligibility requires eligible trials with Artifact observations")
    if outcomes["benchmarkEligibility"] and set(eligible_trial_ids) != set(trials):
        raise ValueError("eligible benchmark evidence must enumerate every recorded trial")
    if not outcomes["benchmarkEligibility"] and eligible_trial_ids:
        raise ValueError("ineligible evidence must not expose eligible trial ids")
    if (not outcomes["benchmarkEligibility"] or blocking_failure) and not outcomes["disqualifications"]:
        raise ValueError("ineligible or blocking evidence requires disqualifications")

    _refs(record["sourceRefs"], "sourceRefs", non_empty=True)
    if not isinstance(record["createdAt"], str) or not record["createdAt"]:
        raise ValueError("createdAt must be non-empty")
    expected_status = "held" if settlement["state"] == "held" or provider["state"] == "held" or environment["compatibilityState"] == "held" or oracle["state"] == "held" else ("failed" if not admission_ready or blocking_failure else "passed")
    if record["status"] != expected_status:
        raise ValueError("status must reflect qualification, blocking failures, and settlement")
    _digest(record["digest"], "digest")
    if record["digest"] != compute_evidence_digest(record):
        raise ValueError("digest does not match the canonical evidence envelope")
    return {
        "valid": True,
        "status": record["status"],
        "taskCount": population["taskCount"],
        "trialCount": len(trials),
        "failureClasses": sorted({failure["class"] for failure in failures}),
        "benchmarkEligibility": outcomes["benchmarkEligibility"],
        "architectureInterpretationEligibility": outcomes["architectureInterpretationEligibility"],
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("evidence", type=Path)
    parser.add_argument("--pretty", action="store_true")
    parser.add_argument("--print-digest", action="store_true")
    args = parser.parse_args()
    try:
        payload = json.loads(args.evidence.read_text(encoding="utf-8"))
        if args.print_digest:
            print(compute_evidence_digest(payload))
            return 0
        result = validate(payload)
    except (OSError, json.JSONDecodeError, ValueError) as error:
        print(json.dumps({"valid": False, "error": str(error)}, ensure_ascii=False, indent=2 if args.pretty else None))
        return 1
    print(json.dumps(result, ensure_ascii=False, indent=2 if args.pretty else None, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
