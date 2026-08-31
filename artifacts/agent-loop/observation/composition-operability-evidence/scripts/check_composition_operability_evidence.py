#!/usr/bin/env python3
"""Validate metadata-only, non-compensatory Composition operability evidence."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path
from typing import Any


MANDATORY_DIMENSIONS = {
    "scope_binding",
    "reusable_artifact_selection",
    "workflow_operation",
    "architecture_swarm_operation",
    "deterministic_validation",
    "privacy_boundary",
    "resource_settlement",
}
TOPOLOGY_EVIDENCE_FIELDS = {
    "patternQualificationRef",
    "swarmExtractionRef",
    "topologySelectionRef",
    "coordinationPlanRef",
    "coordinationClosureRef",
    "workflowFrontierRef",
}
WORKFLOW_PATTERN_IDS = {
    "pipeline",
    "fan_out_fan_in",
    "expert_pool",
    "generator_validator",
    "supervisor",
    "hierarchical_delegation",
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
    "token",
    "tokens",
    "providerhandle",
    "terminalhandle",
    "rawresponse",
}
DIGEST = re.compile(r"^sha256:[a-f0-9]{64}$")
ID = re.compile(r"^[a-z][a-z0-9_.:/-]+$")


def compute_evidence_digest(record: dict[str, Any]) -> str:
    """Digest the canonical evidence envelope while excluding its digest field."""

    payload = dict(record)
    payload.pop("digest", None)
    canonical = json.dumps(
        payload,
        ensure_ascii=False,
        separators=(",", ":"),
        sort_keys=True,
    ).encode("utf-8")
    return f"sha256:{hashlib.sha256(canonical).hexdigest()}"


def _require_object(value: Any, label: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError(f"{label} must be an object")
    return value


def _require_fields(
    value: dict[str, Any],
    fields: set[str],
    label: str,
    *,
    allowed: set[str] | None = None,
) -> None:
    missing = sorted(fields - set(value))
    if missing:
        raise ValueError(f"{label} missing required keys: {','.join(missing)}")
    extras = sorted(set(value) - (allowed if allowed is not None else fields))
    if extras:
        raise ValueError(f"{label} contains unknown keys: {','.join(extras)}")


def _require_ref(value: Any, label: str) -> str:
    if not isinstance(value, str) or not value:
        raise ValueError(f"{label} must be a non-empty reference")
    if value.startswith(("/", "~", "file:")) or "\\" in value:
        raise ValueError(f"{label} must not be an absolute or file reference")
    if any(segment in {".", ".."} for segment in value.split("/")):
        raise ValueError(f"{label} must not contain relative path traversal")
    if re.match(r"^[A-Za-z]:[/\\]", value):
        raise ValueError(f"{label} must not be an absolute local path")
    return value


def _require_refs(value: Any, label: str, *, non_empty: bool = False) -> list[str]:
    if not isinstance(value, list) or (non_empty and not value):
        raise ValueError(f"{label} must be {'a non-empty ' if non_empty else 'an '}array")
    refs = [_require_ref(item, f"{label}[{index}]") for index, item in enumerate(value)]
    if len(refs) != len(set(refs)):
        raise ValueError(f"{label} must not contain duplicates")
    return refs


def _scan_prohibited(value: Any, path: str = "$") -> None:
    if isinstance(value, dict):
        for key, item in value.items():
            normalized = re.sub(r"[^a-z0-9]", "", key.lower())
            if normalized in PROHIBITED_KEYS:
                raise ValueError(f"prohibited tracked evidence key at {path}.{key}")
            _scan_prohibited(item, f"{path}.{key}")
    elif isinstance(value, list):
        for index, item in enumerate(value):
            _scan_prohibited(item, f"{path}[{index}]")
    elif isinstance(value, str):
        if value.startswith(("/Users/", "/home/", "file:")) or re.match(r"^[A-Za-z]:[/\\]", value):
            raise ValueError(f"absolute local path at {path}")


def validate(payload: Any) -> dict[str, Any]:
    record = _require_object(payload, "evidence")
    _scan_prohibited(record)
    root_fields = {
        "kind",
        "schemaVersion",
        "evidenceId",
        "status",
        "authorityEffect",
        "scope",
        "workingMemory",
        "artifactSelection",
        "topology",
        "contributors",
        "evaluation",
        "settlement",
        "privacy",
        "sourceRefs",
        "createdAt",
        "digest",
    }
    _require_fields(
        record,
        root_fields,
        "evidence",
        allowed=root_fields | {"supersedesEvidenceRef"},
    )
    if record["kind"] != "composition-operability-evidence/v1" or record["schemaVersion"] != 1:
        raise ValueError("unsupported evidence kind or schemaVersion")
    if record["authorityEffect"] != "none":
        raise ValueError("authorityEffect must be none")
    if record["status"] not in {"passed", "failed", "held"}:
        raise ValueError("status is invalid")
    _require_ref(record["evidenceId"], "evidenceId")
    if not DIGEST.fullmatch(record["digest"] if isinstance(record["digest"], str) else ""):
        raise ValueError("digest must be sha256:<64 lowercase hex>")
    scope = _require_object(record["scope"], "scope")
    scope_fields = {
        "workspaceRef",
        "sourceNamespaceRef",
        "objectiveRevision",
        "sessionRef",
        "runRef",
        "worktreeRef",
        "workflowRef",
        "workflowRevision",
        "componentCompositionRef",
        "componentCompositionRevision",
    }
    _require_fields(scope, scope_fields, "scope")
    for field in scope_fields - {"objectiveRevision", "workflowRevision", "componentCompositionRevision"}:
        _require_ref(scope[field], f"scope.{field}")
    for field in {"objectiveRevision", "workflowRevision", "componentCompositionRevision"}:
        if not isinstance(scope[field], str) or not scope[field]:
            raise ValueError(f"scope.{field} must be non-empty")

    memory = _require_object(record["workingMemory"], "workingMemory")
    _require_fields(
        memory,
        {"bindingRef", "namespaceRef", "sessionCursor", "checkpointRefs", "retention", "invalidation", "digest"},
        "workingMemory",
    )
    for field in {"bindingRef", "namespaceRef", "sessionCursor"}:
        _require_ref(memory[field], f"workingMemory.{field}")
    _require_refs(memory["checkpointRefs"], "workingMemory.checkpointRefs", non_empty=True)
    if memory["namespaceRef"] != scope["sourceNamespaceRef"]:
        raise ValueError("workingMemory.namespaceRef must match scope.sourceNamespaceRef")
    if not DIGEST.fullmatch(memory["digest"] if isinstance(memory["digest"], str) else ""):
        raise ValueError("workingMemory.digest is invalid")
    if not isinstance(memory["invalidation"], list) or not memory["invalidation"]:
        raise ValueError("workingMemory.invalidation must be non-empty")

    selection = _require_object(record["artifactSelection"], "artifactSelection")
    _require_fields(selection, {"selectorRef", "selectedRefs", "rejectedRefs", "residualGapRefs", "digest"}, "artifactSelection")
    _require_ref(selection["selectorRef"], "artifactSelection.selectorRef")
    _require_refs(selection["selectedRefs"], "artifactSelection.selectedRefs", non_empty=True)
    _require_refs(selection["rejectedRefs"], "artifactSelection.rejectedRefs")
    _require_refs(selection["residualGapRefs"], "artifactSelection.residualGapRefs")
    if not DIGEST.fullmatch(selection["digest"] if isinstance(selection["digest"], str) else ""):
        raise ValueError("artifactSelection.digest is invalid")

    topology = _require_object(record["topology"], "topology")
    topology_fields = {
        "workflowPatternRef",
        "workflowPatternId",
        "coordinationPolicyRef",
        "agentArchitectureRef",
        "agentSwarmRef",
        *TOPOLOGY_EVIDENCE_FIELDS,
    }
    _require_fields(topology, topology_fields, "topology")
    if topology["workflowPatternId"] not in WORKFLOW_PATTERN_IDS:
        raise ValueError("topology.workflowPatternId is not a reusable Workflow Pattern")
    for field in topology_fields - {"workflowPatternId"}:
        _require_ref(topology[field], f"topology.{field}")

    contributors = record["contributors"]
    if not isinstance(contributors, list) or len(contributors) < 2:
        raise ValueError("contributors must contain at least two attributed packets")
    tasks: list[str] = []
    dispatches: list[str] = []
    roles: list[str] = []
    for index, raw in enumerate(contributors):
        contributor = _require_object(raw, f"contributors[{index}]")
        _require_fields(
            contributor,
            {"taskRef", "dispatchRef", "roleId", "profileRef", "packetState", "settlementState", "evidenceRefs", "digest"},
            f"contributors[{index}]",
        )
        tasks.append(_require_ref(contributor["taskRef"], f"contributors[{index}].taskRef"))
        dispatches.append(_require_ref(contributor["dispatchRef"], f"contributors[{index}].dispatchRef"))
        roles.append(contributor["roleId"])
        if not isinstance(contributor["roleId"], str) or not ID.fullmatch(contributor["roleId"]):
            raise ValueError(f"contributors[{index}].roleId is invalid")
        _require_ref(contributor["profileRef"], f"contributors[{index}].profileRef")
        _require_refs(contributor["evidenceRefs"], f"contributors[{index}].evidenceRefs", non_empty=True)
        if contributor["packetState"] not in {"accepted", "rejected", "deferred", "dissenting", "unresolved"}:
            raise ValueError(f"contributors[{index}].packetState is invalid")
        if contributor["settlementState"] not in {"settled", "held"}:
            raise ValueError(f"contributors[{index}].settlementState is invalid")
        if not DIGEST.fullmatch(contributor["digest"] if isinstance(contributor["digest"], str) else ""):
            raise ValueError(f"contributors[{index}].digest is invalid")
    if len(tasks) != len(set(tasks)) or len(dispatches) != len(set(dispatches)):
        raise ValueError("contributor Task and Dispatch refs must be unique")
    if "validator" not in roles or len(set(roles) - {"validator"}) < 1:
        raise ValueError("contributors require an independent validator and at least one source role")

    evaluation = _require_object(record["evaluation"], "evaluation")
    _require_fields(evaluation, {"profileRef", "dimensions", "aggregation", "rootReward", "failureClasses"}, "evaluation")
    _require_ref(evaluation["profileRef"], "evaluation.profileRef")
    if evaluation["aggregation"] != "all_pass":
        raise ValueError("evaluation.aggregation must be all_pass")
    if evaluation["rootReward"] not in {0, 1}:
        raise ValueError("evaluation.rootReward must be zero or one")
    dimensions = evaluation["dimensions"]
    if not isinstance(dimensions, list):
        raise ValueError("evaluation.dimensions must be an array")
    dimension_map: dict[str, dict[str, Any]] = {}
    for index, raw in enumerate(dimensions):
        dimension = _require_object(raw, f"evaluation.dimensions[{index}]")
        _require_fields(dimension, {"id", "status", "evidenceRefs"}, f"evaluation.dimensions[{index}]")
        dimension_id = dimension["id"]
        if dimension_id in dimension_map:
            raise ValueError("evaluation dimension ids must be unique")
        if dimension["status"] not in {"pass", "fail", "unknown"}:
            raise ValueError(f"evaluation.dimensions[{index}].status is invalid")
        _require_refs(dimension["evidenceRefs"], f"evaluation.dimensions[{index}].evidenceRefs")
        dimension_map[dimension_id] = dimension
    if set(dimension_map) != MANDATORY_DIMENSIONS:
        raise ValueError("evaluation dimensions must equal the mandatory dimension set")

    settlement = _require_object(record["settlement"], "settlement")
    _require_fields(settlement, {"resourceRefs", "reconciliationRef", "state"}, "settlement")
    _require_refs(settlement["resourceRefs"], "settlement.resourceRefs", non_empty=True)
    _require_ref(settlement["reconciliationRef"], "settlement.reconciliationRef")
    if settlement["state"] not in {"complete", "held"}:
        raise ValueError("settlement.state is invalid")

    privacy = _require_object(record["privacy"], "privacy")
    _require_fields(privacy, {"metadataOnly", "prohibitedContentAbsent", "contentEvidenceRefs"}, "privacy")
    if privacy["metadataOnly"] is not True or privacy["prohibitedContentAbsent"] is not True:
        raise ValueError("privacy boundary must be metadata-only with prohibited content absent")
    _require_refs(privacy["contentEvidenceRefs"], "privacy.contentEvidenceRefs")
    _require_refs(record["sourceRefs"], "sourceRefs", non_empty=True)

    all_dimensions_pass = all(item["status"] == "pass" for item in dimension_map.values())
    contributors_settled = all(item["settlementState"] == "settled" for item in contributors)
    expected_reward = int(all_dimensions_pass and contributors_settled and settlement["state"] == "complete")
    if evaluation["rootReward"] != expected_reward:
        raise ValueError("rootReward violates the non-compensatory all-pass invariant")
    expected_status = "passed" if expected_reward == 1 else ("held" if settlement["state"] == "held" else "failed")
    if record["status"] != expected_status:
        raise ValueError("status does not match reward and settlement state")
    if expected_reward == 1 and evaluation["failureClasses"]:
        raise ValueError("passing evidence must not retain failureClasses")
    if expected_reward == 0 and not evaluation["failureClasses"]:
        raise ValueError("failed or held evidence must retain at least one failureClass")
    if record["digest"] != compute_evidence_digest(record):
        raise ValueError("digest does not match the canonical evidence envelope")

    return {
        "kind": "composition-operability-evidence-validation/v1",
        "evidenceId": record["evidenceId"],
        "valid": True,
        "rootReward": expected_reward,
        "mandatoryDimensions": sorted(MANDATORY_DIMENSIONS),
        "contributorCount": len(contributors),
        "authorityEffect": "none",
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("path", type=Path)
    parser.add_argument("--pretty", action="store_true")
    args = parser.parse_args()
    try:
        result = validate(json.loads(args.path.read_text(encoding="utf-8")))
    except (OSError, json.JSONDecodeError, ValueError) as error:
        print(json.dumps({"valid": False, "error": str(error)}, ensure_ascii=False))
        return 1
    print(json.dumps(result, ensure_ascii=False, indent=2 if args.pretty else None, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
