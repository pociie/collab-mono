#!/usr/bin/env python3
"""Build a deterministic, report-only component-derived lane plan."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any


class PlanError(ValueError):
    """The input cannot be interpreted without changing its declared contract."""


def _unique_strings(value: Any, field: str, *, required: bool = False) -> list[str]:
    if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
        raise PlanError(f"{field} must be an array of non-empty strings")
    if required and not value:
        raise PlanError(f"{field} must not be empty")
    if len(value) != len(set(value)):
        raise PlanError(f"{field} must contain unique values")
    return value


def _base_result(record: dict[str, Any], decision: str, reasons: list[str], hitl: list[str]) -> dict[str, Any]:
    components = record.get("components", [])
    disposition = "coordinator_only" if decision == "execute_coordinator_only" else "blocked"
    capacity = record.get("capacity", {})
    return {
        "schemaVersion": "bounded-lane-plan-decision/v1",
        "objectiveRef": record.get("objectiveRef", "unknown"),
        "phase": record.get("phase", {"ref": "unknown", "revision": 1, "digest": "0" * 64}),
        "decision": decision,
        "reasonCodes": sorted(set(reasons)),
        "effectiveCapacity": {
            "parallelLanes": 0,
            "parallelWriters": 0,
            "contextTokensPerWave": max(1, capacity.get("maxContextTokensPerWave", 1)),
            "totalContextTokens": sum(
                item.get("estimatedContextTokens", 0) for item in components if isinstance(item, dict)
            ),
        },
        "conflictEdges": [],
        "componentCoverage": [
            {"componentId": item["id"], "disposition": disposition, "laneId": None}
            for item in components
            if isinstance(item, dict) and isinstance(item.get("id"), str)
        ],
        "lanes": [],
        "waves": [],
        "fanIn": None,
        "hitlRequests": sorted(set(hitl)),
        "authorityEffect": "none",
        "runtimeMutation": False,
    }


def _paths_overlap(left: str, right: str) -> bool:
    left_parts = tuple(part for part in left.strip("/").split("/") if part)
    right_parts = tuple(part for part in right.strip("/").split("/") if part)
    shortest = min(len(left_parts), len(right_parts))
    return bool(shortest) and left_parts[:shortest] == right_parts[:shortest]


def _conflict_reasons(left: dict[str, Any], right: dict[str, Any]) -> list[str]:
    if left["mode"] != "writer" or right["mode"] != "writer":
        return []
    reasons: list[str] = []
    if any(_paths_overlap(a, b) for a in left["sourcePaths"] for b in right["sourcePaths"]):
        reasons.append("path_overlap")
    if set(left["semanticDomains"]) & set(right["semanticDomains"]):
        reasons.append("semantic_domain_overlap")
    if set(left["mutableResources"]) & set(right["mutableResources"]):
        reasons.append("mutable_resource_overlap")
    return reasons


def _validate_and_index(record: Any) -> tuple[dict[str, Any], dict[str, dict[str, Any]]]:
    if not isinstance(record, dict):
        raise PlanError("record must be an object")
    if record.get("schemaVersion") != "bounded-lane-plan-input/v1":
        raise PlanError("schemaVersion must be bounded-lane-plan-input/v1")
    components = record.get("components")
    if not isinstance(components, list) or not components:
        raise PlanError("components must contain at least one component")

    indexed: dict[str, dict[str, Any]] = {}
    for index, component in enumerate(components):
        if not isinstance(component, dict):
            raise PlanError(f"components[{index}] must be an object")
        component_id = component.get("id")
        if not isinstance(component_id, str) or not component_id:
            raise PlanError(f"components[{index}].id must be non-empty")
        if component_id in indexed:
            raise PlanError(f"duplicate component id: {component_id}")
        if component.get("mode") not in {"read_only", "writer"}:
            raise PlanError(f"component {component_id} has an unsupported mode")
        for field, required in (
            ("sourcePaths", True),
            ("semanticDomains", True),
            ("mutableResources", False),
            ("validationRefs", True),
            ("dependsOn", False),
            ("sharedContractRefs", False),
        ):
            _unique_strings(component.get(field), f"component {component_id}.{field}", required=required)
        context = component.get("estimatedContextTokens")
        if not isinstance(context, int) or isinstance(context, bool) or context < 1:
            raise PlanError(f"component {component_id}.estimatedContextTokens must be a positive integer")
        indexed[component_id] = component

    for component_id, component in indexed.items():
        for dependency in component["dependsOn"]:
            if dependency == component_id:
                raise PlanError(f"component {component_id} cannot depend on itself")
            if dependency not in indexed:
                raise PlanError(f"component {component_id} depends on unknown component {dependency}")

    temporary: set[str] = set()
    permanent: set[str] = set()

    def visit(component_id: str) -> None:
        if component_id in temporary:
            raise PlanError(f"component dependency cycle includes {component_id}")
        if component_id in permanent:
            return
        temporary.add(component_id)
        for dependency in indexed[component_id]["dependsOn"]:
            visit(dependency)
        temporary.remove(component_id)
        permanent.add(component_id)

    for component_id in sorted(indexed):
        visit(component_id)
    return record, indexed


def evaluate(value: Any) -> dict[str, Any]:
    record, components = _validate_and_index(value)
    capacity = record["capacity"]
    worktree = record["worktreePolicy"]
    completion = record["completionCapability"]

    shared = record.get("sharedContracts")
    if not isinstance(shared, list):
        raise PlanError("sharedContracts must be an array")
    shared_by_ref: dict[str, dict[str, Any]] = {}
    for item in shared:
        if not isinstance(item, dict) or not isinstance(item.get("ref"), str):
            raise PlanError("every shared contract requires a ref")
        if item["ref"] in shared_by_ref:
            raise PlanError(f"duplicate shared contract ref: {item['ref']}")
        shared_by_ref[item["ref"]] = item
    for component in components.values():
        unknown = sorted(set(component["sharedContractRefs"]) - set(shared_by_ref))
        if unknown:
            raise PlanError(f"component {component['id']} references unknown shared contracts: {', '.join(unknown)}")

    # INV-LANE-007: a systemic completion-signal failure must change execution
    # strategy; another equivalent worker wave would only repeat the failure.
    if completion.get("state") != "verified" or not completion.get("receiptRef"):
        if completion.get("state") == "failed" and completion.get("fallback") == "coordinator_only":
            return _base_result(
                record,
                "execute_coordinator_only",
                ["completion_capability_failed", "coordinator_only_fallback_selected"],
                [],
            )
        if completion.get("fallback") == "alternate_adapter":
            return _base_result(
                record,
                "ask_human",
                ["completion_capability_not_verified", "alternate_adapter_requires_selection"],
                ["select_and_verify_completion_adapter"],
            )
        return _base_result(
            record,
            "blocked",
            ["completion_capability_not_verified"],
            ["provide_completion_capability_receipt"],
        )

    # INV-LANE-002: component writers cannot discover or decide a shared
    # contract independently after their Dispatches have started.
    unresolved = sorted(
        item["ref"] for item in shared if item.get("state") != "frozen" or not item.get("decisionRef")
    )
    if unresolved:
        return _base_result(
            record,
            "ask_human",
            ["shared_contract_not_frozen"],
            [f"freeze_shared_contract:{ref}" for ref in unresolved],
        )

    if worktree.get("taskRootState") not in {"clean", "scoped_dirty"}:
        return _base_result(
            record,
            "blocked",
            ["task_root_not_settled"],
            ["settle_task_root_before_writer_dispatch"],
        )

    total_context = sum(component["estimatedContextTokens"] for component in components.values())
    if total_context > capacity["maxTotalContextTokens"]:
        return _base_result(
            record,
            "ask_human",
            ["total_context_budget_exceeded"],
            ["narrow_scope_or_raise_context_budget"],
        )
    oversized = sorted(
        component["id"]
        for component in components.values()
        if component["estimatedContextTokens"] > capacity["maxContextTokensPerWave"]
    )
    if oversized:
        return _base_result(
            record,
            "ask_human",
            ["component_context_budget_exceeded"],
            [f"split_or_rebudget_component:{component_id}" for component_id in oversized],
        )
    if len(components) + 2 > capacity["maxLanes"]:
        return _base_result(
            record,
            "ask_human",
            ["lane_count_budget_exceeded"],
            ["batch_components_or_raise_lane_budget"],
        )

    parallel_lanes = capacity["workerSlots"]
    basic_writer_capacity = min(
        capacity["workerSlots"],
        capacity["writerSlots"],
        capacity["reviewSlots"],
        capacity["integrationSlots"],
    )
    if worktree["allowCurrentWriter"] and worktree.get("allowDisjointWriters"):
        parallel_writers = basic_writer_capacity
    elif basic_writer_capacity >= 2 and worktree["isolatedChildSlots"] >= 2:
        parallel_writers = min(basic_writer_capacity, worktree["isolatedChildSlots"])
    elif worktree["allowCurrentWriter"] or worktree["isolatedChildSlots"] >= 1:
        parallel_writers = min(1, basic_writer_capacity)
    else:
        parallel_writers = 0

    if parallel_lanes < 1:
        return _base_result(record, "blocked", ["worker_capacity_unavailable"], ["provide_worker_capacity"])
    if any(component["mode"] == "writer" for component in components.values()) and parallel_writers < 1:
        return _base_result(record, "blocked", ["writer_capacity_unavailable"], ["provide_writer_or_worktree_capacity"])

    conflict_lookup: dict[frozenset[str], list[str]] = {}
    conflict_edges: list[dict[str, Any]] = []
    component_ids = sorted(components)
    for index, left_id in enumerate(component_ids):
        for right_id in component_ids[index + 1 :]:
            reasons = _conflict_reasons(components[left_id], components[right_id])
            if reasons:
                conflict_lookup[frozenset((left_id, right_id))] = reasons
                conflict_edges.append({"left": left_id, "right": right_id, "reasons": reasons})

    # INV-LANE-003/004: stable greedy waves serialize every declared conflict
    # and never exceed the smallest applicable capacity or context envelope.
    pending = set(component_ids)
    completed: set[str] = set()
    wave_components: list[list[str]] = []
    while pending:
        ready = [
            component_id
            for component_id in sorted(pending)
            if set(components[component_id]["dependsOn"]) <= completed
        ]
        if not ready:
            raise PlanError("no schedulable component remains")
        selected: list[str] = []
        context_tokens = 0
        writer_count = 0
        for component_id in ready:
            component = components[component_id]
            next_context = context_tokens + component["estimatedContextTokens"]
            if len(selected) >= parallel_lanes or next_context > capacity["maxContextTokensPerWave"]:
                continue
            if component["mode"] == "writer" and writer_count >= parallel_writers:
                continue
            if any(frozenset((component_id, other)) in conflict_lookup for other in selected):
                continue
            selected.append(component_id)
            context_tokens = next_context
            if component["mode"] == "writer":
                writer_count += 1
        if not selected:
            raise PlanError("declared capacity cannot schedule a ready component")
        wave_components.append(selected)
        pending.difference_update(selected)
        completed.update(selected)

    lanes: list[dict[str, Any]] = []
    waves: list[dict[str, Any]] = []
    for wave_index, selected in enumerate(wave_components, start=1):
        writer_count = sum(components[component_id]["mode"] == "writer" for component_id in selected)
        wave_lane_ids: list[str] = []
        for component_id in selected:
            component = components[component_id]
            lane_id = f"lane:{component_id}"
            wave_lane_ids.append(lane_id)
            if component["mode"] == "read_only":
                placement = "task_root"
                placement_reason = "read_only_lane_uses_shared_task_root"
            elif not worktree["allowCurrentWriter"]:
                placement = "isolated_child"
                placement_reason = "current_worktree_writer_not_admitted"
            elif writer_count > 1 and not worktree.get("allowDisjointWriters"):
                placement = "isolated_child"
                placement_reason = "disjoint_writer_capability_not_admitted"
            elif writer_count > 1:
                placement = "task_root"
                placement_reason = "conflict_free_scoped_writers_share_task_root"
            else:
                placement = "task_root"
                placement_reason = "scoped_writer_allowed_after_preflight"
            lanes.append(
                {
                    "laneId": lane_id,
                    "kind": component["mode"],
                    "componentIds": [component_id],
                    "ownerRef": component["ownerRef"],
                    "outputContract": component["outputContract"],
                    "dependsOn": [f"lane:{item}" for item in component["dependsOn"]],
                    "writePaths": component["sourcePaths"] if component["mode"] == "writer" else [],
                    "semanticDomains": component["semanticDomains"],
                    "mutableResources": component["mutableResources"],
                    "validationRefs": component["validationRefs"],
                    "contextTokens": component["estimatedContextTokens"],
                    "worktreePlacement": placement,
                    "placementReason": placement_reason,
                }
            )
        waves.append(
            {
                "waveId": f"wave:{wave_index}",
                "laneIds": wave_lane_ids,
                "contextTokens": sum(components[item]["estimatedContextTokens"] for item in selected),
            }
        )

    component_lane_ids = [f"lane:{component_id}" for component_id in component_ids]
    validator_lane_id = "lane:independent-validator"
    integration_lane_id = "lane:integration-owner"
    fan_in = record["fanIn"]
    # INV-LANE-005/009: validation sees every materialized component output,
    # and the sole integration owner consumes only the accepted validator fan-in.
    lanes.extend(
        [
            {
                "laneId": validator_lane_id,
                "kind": "validator",
                "componentIds": [],
                "ownerRef": fan_in["validatorOwnerRef"],
                "outputContract": fan_in["validatorOutputContract"],
                "dependsOn": component_lane_ids,
                "writePaths": [],
                "semanticDomains": [],
                "mutableResources": [],
                "validationRefs": ["validation:integrated-candidate"],
                "contextTokens": 0,
                "worktreePlacement": "task_root",
                "placementReason": "read_only_exact_candidate_validation",
            },
            {
                "laneId": integration_lane_id,
                "kind": "integration",
                "componentIds": [],
                "ownerRef": fan_in["integrationOwnerRef"],
                "outputContract": fan_in["integrationOutputContract"],
                "dependsOn": [validator_lane_id],
                "writePaths": [],
                "semanticDomains": [],
                "mutableResources": [],
                "validationRefs": ["validation:delivery-boundary"],
                "contextTokens": 0,
                "worktreePlacement": "task_root",
                "placementReason": "single_serialized_integration_owner",
            },
        ]
    )

    is_parallel = any(len(wave) > 1 for wave in wave_components)
    return {
        "schemaVersion": "bounded-lane-plan-decision/v1",
        "objectiveRef": record["objectiveRef"],
        "phase": record["phase"],
        "decision": "execute_bounded_parallel" if is_parallel else "execute_serial",
        "reasonCodes": [
            "component_inventory_covered",
            "explicit_validator_and_integration_fan_in",
            "bounded_parallel_waves_ready" if is_parallel else "serial_lane_plan_ready",
        ],
        "effectiveCapacity": {
            "parallelLanes": parallel_lanes,
            "parallelWriters": parallel_writers,
            "contextTokensPerWave": capacity["maxContextTokensPerWave"],
            "totalContextTokens": total_context,
        },
        "conflictEdges": conflict_edges,
        "componentCoverage": [
            {"componentId": component_id, "disposition": "planned", "laneId": f"lane:{component_id}"}
            for component_id in component_ids
        ],
        "lanes": lanes,
        "waves": waves,
        "fanIn": {
            "synthesisOwnerRef": fan_in["synthesisOwnerRef"],
            "validatorLaneId": validator_lane_id,
            "integrationLaneId": integration_lane_id,
        },
        "hitlRequests": [],
        "authorityEffect": "none",
        "runtimeMutation": False,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    try:
        result = evaluate(json.loads(args.input.read_text(encoding="utf-8")))
    except (OSError, json.JSONDecodeError, PlanError, KeyError, TypeError) as error:
        print(f"bounded lane plan rejected: {error}", file=sys.stderr)
        return 2
    rendered = json.dumps(result, indent=2, sort_keys=True) + "\n"
    if args.output is None:
        print(rendered, end="")
    else:
        args.output.write_text(rendered, encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
