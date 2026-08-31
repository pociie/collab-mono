#!/usr/bin/env python3
"""Validate a frozen provider-neutral engineering simulation request."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path
from typing import Any


KIND = "engineering-workset-simulation-request/v1"
DIGEST_RE = re.compile(r"^sha256:[0-9a-f]{64}$")
SENSITIVE_KEY_RE = re.compile(
    r"(?:raw_?prompt|transcript|private_?reasoning|chain_?of_?thought|credential|secret|runtime_?handle|hidden_?oracle_?body)",
    re.IGNORECASE,
)
REQUIRED_PROHIBITIONS = {
    "raw_prompt",
    "transcript",
    "private_reasoning",
    "credential",
    "secret",
    "runtime_handle",
    "hidden_oracle_body",
}
REASONING_EFFORTS = {"none", "low", "medium", "high", "xhigh", "max"}


def canonical_digest(value: Any) -> str:
    copy = json.loads(json.dumps(value))
    copy.pop("digest", None)
    encoded = json.dumps(copy, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return "sha256:" + hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def _require(condition: bool, message: str) -> None:
    if not condition:
        raise ValueError(message)


def _closed(value: Any, fields: set[str], path: str) -> dict[str, Any]:
    _require(isinstance(value, dict), f"{path} must be an object")
    _require(set(value) == fields, f"{path} fields must be closed")
    return value


def _digest(value: Any, path: str) -> str:
    _require(isinstance(value, str) and DIGEST_RE.fullmatch(value) is not None, f"{path} must be sha256")
    return value


def _ref(value: Any, path: str) -> str:
    _require(isinstance(value, str) and value, f"{path} is required")
    _require(not value.startswith(("/", "~", "file:")) and "\\" not in value, f"{path} must be portable")
    _require(".." not in Path(value.split("#", 1)[0]).parts, f"{path} must not traverse parents")
    return value


def _scan_keys(value: Any, path: str = "$") -> None:
    if isinstance(value, dict):
        for key, child in value.items():
            _require(SENSITIVE_KEY_RE.search(key) is None, f"{path}.{key} is prohibited")
            _scan_keys(child, f"{path}.{key}")
    elif isinstance(value, list):
        for index, child in enumerate(value):
            _scan_keys(child, f"{path}[{index}]")


def validate(value: Any) -> dict[str, Any]:
    root = _closed(value, {
        "kind", "schemaVersion", "status", "authorityEffect", "objectiveRevision",
        "provider", "source", "license", "population", "environment", "verifier",
        "arms", "budget", "privacy", "digest",
    }, "request")
    _require(root["kind"] == KIND, f"kind must be {KIND}")
    _require(root["schemaVersion"] == 1, "schemaVersion must be 1")
    _require(root["status"] == "frozen", "status must be frozen")
    _require(root["authorityEffect"] == "none", "authorityEffect must be none")
    _require(isinstance(root["objectiveRevision"], str) and root["objectiveRevision"], "objectiveRevision is required")
    _scan_keys(root)

    provider = _closed(root["provider"], {"class", "adapterRef", "qualificationRef", "version", "digest"}, "provider")
    _require(isinstance(provider["class"], str) and provider["class"], "provider.class is required")
    _require(_ref(provider["adapterRef"], "provider.adapterRef").startswith("artifacts/agent-loop/assessment/engineering-workset-simulation/adapters/"), "provider.adapterRef must remain under the Simulation Loop adapter root")
    _ref(provider["qualificationRef"], "provider.qualificationRef")
    _require(isinstance(provider["version"], str) and provider["version"], "provider.version is required")
    _digest(provider["digest"], "provider.digest")

    source = _closed(root["source"], {"datasetRef", "datasetRevision", "datasetDigest"}, "source")
    _ref(source["datasetRef"], "source.datasetRef")
    _digest(source["datasetRevision"], "source.datasetRevision")
    _digest(source["datasetDigest"], "source.datasetDigest")

    license_value = _closed(root["license"], {"qualificationRef", "state", "limitations"}, "license")
    _ref(license_value["qualificationRef"], "license.qualificationRef")
    _require(license_value["state"] in {"qualified", "failed", "held"}, "license.state is invalid")
    _require(isinstance(license_value["limitations"], list), "license.limitations must be an array")

    population = _closed(root["population"], {"selectionRule", "frozenBeforeOutcome", "tasks"}, "population")
    _require(isinstance(population["selectionRule"], str) and population["selectionRule"], "population.selectionRule is required")
    _require(population["frozenBeforeOutcome"] is True, "population must be frozen before outcome observation")
    _require(isinstance(population["tasks"], list) and population["tasks"], "population.tasks must not be empty")
    task_ids: list[str] = []
    provider_refs: list[str] = []
    task_digests: list[str] = []
    for index, raw in enumerate(population["tasks"]):
        task = _closed(raw, {"taskId", "providerTaskRef", "taskDigest"}, f"population.tasks[{index}]")
        _require(isinstance(task["taskId"], str) and task["taskId"], f"population.tasks[{index}].taskId is required")
        task_ids.append(task["taskId"])
        provider_refs.append(_ref(task["providerTaskRef"], f"population.tasks[{index}].providerTaskRef"))
        task_digests.append(_digest(task["taskDigest"], f"population.tasks[{index}].taskDigest"))
    _require(len(task_ids) == len(set(task_ids)), "task ids must be unique")
    _require(len(provider_refs) == len(set(provider_refs)), "provider task refs must be unique")
    _require(len(task_digests) == len(set(task_digests)), "task digests must be unique")

    environment = _closed(root["environment"], {"hostPlatformRef", "targetPlatformRef", "environmentDigest", "emulationPolicy"}, "environment")
    host = _ref(environment["hostPlatformRef"], "environment.hostPlatformRef")
    target = _ref(environment["targetPlatformRef"], "environment.targetPlatformRef")
    _digest(environment["environmentDigest"], "environment.environmentDigest")
    policy = environment["emulationPolicy"]
    _require(policy in {"native", "qualified_emulation", "prohibited"}, "environment.emulationPolicy is invalid")
    if host == target:
        _require(policy == "native", "matching host and target platforms require native policy")
    else:
        _require(policy in {"qualified_emulation", "prohibited"}, "cross-platform execution must be qualified or prohibited explicitly")

    verifier = _closed(root["verifier"], {"oracleRequired", "verifierRef", "verifierDigest"}, "verifier")
    _require(verifier["oracleRequired"] is True, "Oracle qualification is mandatory")
    _ref(verifier["verifierRef"], "verifier.verifierRef")
    _digest(verifier["verifierDigest"], "verifier.verifierDigest")

    _require(isinstance(root["arms"], list) and root["arms"], "arms must not be empty")
    arm_ids: list[str] = []
    for index, raw in enumerate(root["arms"]):
        arm = _closed(
            raw,
            {
                "id",
                "armType",
                "modelRef",
                "requestedReasoningEffort",
                "allowedReasoningEfforts",
                "reasoningProfileRef",
                "instructionProfileRef",
                "artifactProjectionDigest",
            },
            f"arms[{index}]",
        )
        _require(isinstance(arm["id"], str) and arm["id"], f"arms[{index}].id is required")
        arm_ids.append(arm["id"])
        _require(arm["armType"] in {"artifact_blind", "artifact_aware", "mode_aware"}, f"arms[{index}].armType is invalid")
        _ref(arm["modelRef"], f"arms[{index}].modelRef")
        _require(
            arm["requestedReasoningEffort"] in REASONING_EFFORTS,
            f"arms[{index}].requestedReasoningEffort is invalid",
        )
        allowed_efforts = arm["allowedReasoningEfforts"]
        _require(
            isinstance(allowed_efforts, list)
            and allowed_efforts
            and len(allowed_efforts) == len(set(allowed_efforts))
            and all(effort in REASONING_EFFORTS for effort in allowed_efforts),
            f"arms[{index}].allowedReasoningEfforts is invalid",
        )
        _require(
            arm["requestedReasoningEffort"] in allowed_efforts,
            f"arms[{index}].requestedReasoningEffort must be allowed by its profile",
        )
        _ref(arm["reasoningProfileRef"], f"arms[{index}].reasoningProfileRef")
        _ref(arm["instructionProfileRef"], f"arms[{index}].instructionProfileRef")
        _digest(arm["artifactProjectionDigest"], f"arms[{index}].artifactProjectionDigest")
    _require(len(arm_ids) == len(set(arm_ids)), "arm ids must be unique")

    budget = _closed(root["budget"], {"maxTrials", "maxAttempts", "maxConcurrent"}, "budget")
    for field in ("maxTrials", "maxAttempts", "maxConcurrent"):
        _require(isinstance(budget[field], int) and not isinstance(budget[field], bool) and budget[field] >= 1, f"budget.{field} must be a positive integer")
    minimum_trials = len(task_ids) * len(arm_ids)
    _require(budget["maxTrials"] >= minimum_trials, "budget.maxTrials cannot cover the frozen task-arm matrix")
    _require(budget["maxConcurrent"] <= budget["maxTrials"], "budget.maxConcurrent cannot exceed maxTrials")

    privacy = _closed(root["privacy"], {"runtimePrivateRootRef", "workingMemoryBindingRef", "prohibitedContent"}, "privacy")
    _require(_ref(privacy["runtimePrivateRootRef"], "privacy.runtimePrivateRootRef").startswith(".collab/memory/"), "privacy.runtimePrivateRootRef must be under .collab/memory")
    _ref(privacy["workingMemoryBindingRef"], "privacy.workingMemoryBindingRef")
    _require(isinstance(privacy["prohibitedContent"], list), "privacy.prohibitedContent must be an array")
    _require(REQUIRED_PROHIBITIONS.issubset(set(privacy["prohibitedContent"])), "privacy.prohibitedContent is incomplete")

    expected = canonical_digest(root)
    _require(_digest(root["digest"], "digest") == expected, "digest does not match the frozen request")
    return {
        "valid": True,
        "taskCount": len(task_ids),
        "armCount": len(arm_ids),
        "targetPlatformRef": target,
        "emulationPolicy": policy,
        "authorityEffect": "none",
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("request")
    args = parser.parse_args()
    try:
        value = json.loads(Path(args.request).read_text(encoding="utf-8"))
        result = validate(value)
    except (OSError, ValueError, json.JSONDecodeError) as error:
        result = {"valid": False, "finding": str(error), "authorityEffect": "none"}
    print(json.dumps(result, ensure_ascii=False, sort_keys=True, indent=2))
    return 0 if result["valid"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
