#!/usr/bin/env python3
"""Pure, report-only graph analysis for bounded work coordination snapshots.

This module is the deterministic domain kernel.  It deliberately has no CLI,
filesystem, process, network, provider SDK, clock, or environment dependency.
The sibling ``work_coordination_graph_cli.py`` is the inbound file adapter.
"""

from __future__ import annotations

import hashlib
import itertools
import json
import re
from typing import Any


KIND = "work-coordination-graph-poc/v1"
ANALYSIS_REVISION = "work-coordination-graph-analysis/v1"
SAFE_ID = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._:/@#-]{0,255}$")
HEX_40_64 = re.compile(r"^[0-9a-f]{40,64}$")
HEX_64 = re.compile(r"^[0-9a-f]{64}$")
NODE_KINDS = {"work", "objective", "coordinator", "session", "effect"}
NODE_STATES = {"planned", "active", "completed", "withdrawn", "unknown"}
CONFLICT_KINDS = {
    "write_path",
    "read_write_path",
    "write_semantic_domain",
    "read_write_domain",
    "mutable_resource",
    "generated_output",
    "authority",
    "target",
    "objective",
}
PROPAGATION_KINDS = {"advertise", "replace", "withdraw"}


def canonical_json(value: Any) -> bytes:
    return json.dumps(
        value, sort_keys=True, separators=(",", ":"), ensure_ascii=False
    ).encode("utf-8")


def digest(value: Any) -> str:
    return hashlib.sha256(canonical_json(value)).hexdigest()


def _sorted_unique_strings(value: Any, name: str) -> list[str]:
    if not isinstance(value, list) or not all(isinstance(item, str) for item in value):
        raise ValueError(f"{name} must be an array of strings")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must not contain duplicates")
    return sorted(value)


def _require_safe_id(value: Any, name: str) -> str:
    if not isinstance(value, str) or not SAFE_ID.fullmatch(value):
        raise ValueError(f"{name} must be a safe non-empty id")
    return value


def normalize_snapshot(value: Any) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError("snapshot must be an object")
    required = {
        "kind",
        "sourcePacketDigest",
        "expectedTargetHead",
        "observedTargetHead",
        "expectedContractDigest",
        "observedContractDigest",
        "eventCursor",
        "nodes",
        "precedenceEdges",
        "conflictGroups",
        "propagationEdges",
        "focusNodeIds",
        "objectiveNodeIds",
        "candidateNodeIds",
        "candidateCapacity",
        "pairwiseProjectionLimit",
        "convergence",
    }
    missing = sorted(required - set(value))
    unknown = sorted(set(value) - required)
    if missing or unknown:
        raise ValueError(f"snapshot fields mismatch; missing={missing}, unknown={unknown}")
    if value["kind"] != KIND:
        raise ValueError(f"kind must equal {KIND}")
    for name in ("sourcePacketDigest", "expectedContractDigest", "observedContractDigest"):
        if not isinstance(value[name], str) or not HEX_64.fullmatch(value[name]):
            raise ValueError(f"{name} must be a sha256 digest")
    for name in ("expectedTargetHead", "observedTargetHead"):
        if not isinstance(value[name], str) or not HEX_40_64.fullmatch(value[name]):
            raise ValueError(f"{name} must be a 40-64 character commit id")
    if not isinstance(value["eventCursor"], int) or value["eventCursor"] < 0:
        raise ValueError("eventCursor must be a non-negative integer")
    if not isinstance(value["candidateCapacity"], int) or value["candidateCapacity"] < 1:
        raise ValueError("candidateCapacity must be a positive integer")
    if not isinstance(value["pairwiseProjectionLimit"], int) or value["pairwiseProjectionLimit"] < 1:
        raise ValueError("pairwiseProjectionLimit must be a positive integer")

    raw_nodes = value["nodes"]
    if not isinstance(raw_nodes, list):
        raise ValueError("nodes must be an array")
    nodes: list[dict[str, str]] = []
    node_ids: set[str] = set()
    for index, raw in enumerate(raw_nodes):
        if not isinstance(raw, dict) or set(raw) != {"id", "kind", "state"}:
            raise ValueError(f"nodes[{index}] must contain id, kind and state")
        node_id = _require_safe_id(raw["id"], f"nodes[{index}].id")
        if node_id in node_ids:
            raise ValueError(f"duplicate node id: {node_id}")
        node_ids.add(node_id)
        if raw["kind"] not in NODE_KINDS:
            raise ValueError(f"nodes[{index}].kind is unknown")
        if raw["state"] not in NODE_STATES:
            raise ValueError(f"nodes[{index}].state is unknown")
        nodes.append({"id": node_id, "kind": raw["kind"], "state": raw["state"]})

    def normalize_directed_edges(raw_value: Any, name: str, kinds: set[str] | None) -> list[dict[str, str]]:
        if not isinstance(raw_value, list):
            raise ValueError(f"{name} must be an array")
        result: list[dict[str, str]] = []
        seen: set[str] = set()
        for index, raw in enumerate(raw_value):
            expected = {"id", "sourceNodeId", "targetNodeId"}
            if kinds is not None:
                expected.add("kind")
            if not isinstance(raw, dict) or set(raw) != expected:
                raise ValueError(f"{name}[{index}] has invalid fields")
            edge_id = _require_safe_id(raw["id"], f"{name}[{index}].id")
            if edge_id in seen:
                raise ValueError(f"duplicate {name} id: {edge_id}")
            seen.add(edge_id)
            edge = {
                "id": edge_id,
                "sourceNodeId": _require_safe_id(raw["sourceNodeId"], f"{name}[{index}].sourceNodeId"),
                "targetNodeId": _require_safe_id(raw["targetNodeId"], f"{name}[{index}].targetNodeId"),
            }
            if kinds is not None:
                if raw["kind"] not in kinds:
                    raise ValueError(f"{name}[{index}].kind is unknown")
                edge["kind"] = raw["kind"]
            result.append(edge)
        return sorted(result, key=lambda item: item["id"])

    precedence = normalize_directed_edges(value["precedenceEdges"], "precedenceEdges", None)
    propagation = normalize_directed_edges(value["propagationEdges"], "propagationEdges", PROPAGATION_KINDS)

    raw_groups = value["conflictGroups"]
    if not isinstance(raw_groups, list):
        raise ValueError("conflictGroups must be an array")
    groups: list[dict[str, Any]] = []
    group_ids: set[str] = set()
    for index, raw in enumerate(raw_groups):
        if not isinstance(raw, dict) or set(raw) != {"id", "kind", "memberNodeIds"}:
            raise ValueError(f"conflictGroups[{index}] has invalid fields")
        group_id = _require_safe_id(raw["id"], f"conflictGroups[{index}].id")
        if group_id in group_ids:
            raise ValueError(f"duplicate conflict group id: {group_id}")
        group_ids.add(group_id)
        if raw["kind"] not in CONFLICT_KINDS:
            raise ValueError(f"conflictGroups[{index}].kind is unknown")
        members = _sorted_unique_strings(raw["memberNodeIds"], f"conflictGroups[{index}].memberNodeIds")
        if len(members) < 2:
            raise ValueError("conflict group must contain at least two nodes")
        groups.append({"id": group_id, "kind": raw["kind"], "memberNodeIds": members})

    convergence = value["convergence"]
    convergence_fields = {
        "currentWorkItemIds",
        "terminalWorkItemIds",
        "requiredAcknowledgementIds",
        "acknowledgedIds",
        "obsoleteAssignmentIds",
        "withdrawnAssignmentIds",
        "requiredEffectIds",
        "settledEffectIds",
        "intendedStateDigest",
        "observedStateDigest",
    }
    if not isinstance(convergence, dict) or set(convergence) != convergence_fields:
        raise ValueError("convergence has invalid fields")
    normalized_convergence: dict[str, Any] = {}
    for name in sorted(convergence_fields - {"intendedStateDigest", "observedStateDigest"}):
        normalized_convergence[name] = _sorted_unique_strings(convergence[name], f"convergence.{name}")
    for name in ("intendedStateDigest", "observedStateDigest"):
        if not isinstance(convergence[name], str) or not HEX_64.fullmatch(convergence[name]):
            raise ValueError(f"convergence.{name} must be a sha256 digest")
        normalized_convergence[name] = convergence[name]

    normalized = {
        "kind": KIND,
        "sourcePacketDigest": value["sourcePacketDigest"],
        "expectedTargetHead": value["expectedTargetHead"],
        "observedTargetHead": value["observedTargetHead"],
        "expectedContractDigest": value["expectedContractDigest"],
        "observedContractDigest": value["observedContractDigest"],
        "eventCursor": value["eventCursor"],
        "nodes": sorted(nodes, key=lambda item: item["id"]),
        "precedenceEdges": precedence,
        "conflictGroups": sorted(groups, key=lambda item: item["id"]),
        "propagationEdges": propagation,
        "focusNodeIds": _sorted_unique_strings(value["focusNodeIds"], "focusNodeIds"),
        "objectiveNodeIds": _sorted_unique_strings(value["objectiveNodeIds"], "objectiveNodeIds"),
        "candidateNodeIds": _sorted_unique_strings(value["candidateNodeIds"], "candidateNodeIds"),
        "candidateCapacity": value["candidateCapacity"],
        "pairwiseProjectionLimit": value["pairwiseProjectionLimit"],
        "convergence": normalized_convergence,
    }
    return normalized


def strongly_connected_components(node_ids: list[str], edges: list[tuple[str, str]]) -> list[list[str]]:
    adjacency: dict[str, list[str]] = {node_id: [] for node_id in node_ids}
    for source, target in edges:
        if source in adjacency and target in adjacency:
            adjacency[source].append(target)
    for node_id in adjacency:
        adjacency[node_id] = sorted(set(adjacency[node_id]))

    index = 0
    indices: dict[str, int] = {}
    lowlinks: dict[str, int] = {}
    stack: list[str] = []
    on_stack: set[str] = set()
    components: list[list[str]] = []

    def visit(node_id: str) -> None:
        nonlocal index
        indices[node_id] = index
        lowlinks[node_id] = index
        index += 1
        stack.append(node_id)
        on_stack.add(node_id)
        for target in adjacency[node_id]:
            if target not in indices:
                visit(target)
                lowlinks[node_id] = min(lowlinks[node_id], lowlinks[target])
            elif target in on_stack:
                lowlinks[node_id] = min(lowlinks[node_id], indices[target])
        if lowlinks[node_id] == indices[node_id]:
            component: list[str] = []
            while True:
                current = stack.pop()
                on_stack.remove(current)
                component.append(current)
                if current == node_id:
                    break
            components.append(sorted(component))

    for node_id in sorted(node_ids):
        if node_id not in indices:
            visit(node_id)
    return sorted(components, key=lambda item: tuple(item))


def _reachability(starts: list[str], adjacency: dict[str, set[str]]) -> list[str]:
    visited: set[str] = set()
    stack = list(reversed(sorted(starts)))
    while stack:
        current = stack.pop()
        if current in visited or current not in adjacency:
            continue
        visited.add(current)
        for target in sorted(adjacency[current], reverse=True):
            if target not in visited:
                stack.append(target)
    return sorted(visited)


def analyze_conflict_projection(
    node_ids: list[str], edges: list[dict[str, Any]], capacity: int
) -> dict[str, Any]:
    ordered_nodes = sorted(set(node_ids))
    adjacency: dict[str, set[str]] = {node_id: set() for node_id in ordered_nodes}
    for edge in edges:
        left = edge["leftNodeId"]
        right = edge["rightNodeId"]
        if left in adjacency and right in adjacency and left != right:
            adjacency[left].add(right)
            adjacency[right].add(left)

    components: list[dict[str, Any]] = []
    unseen = set(ordered_nodes)
    while unseen:
        start = min(unseen)
        stack = [start]
        unseen.remove(start)
        members: list[str] = []
        while stack:
            current = stack.pop()
            members.append(current)
            for neighbor in sorted(adjacency[current], reverse=True):
                if neighbor in unseen:
                    unseen.remove(neighbor)
                    stack.append(neighbor)
        members.sort()
        member_set = set(members)
        components.append(
            {
                "componentId": f"conflict-component:{len(components) + 1}",
                "nodeIds": members,
                "edgeCount": sum(
                    1
                    for edge in edges
                    if edge["leftNodeId"] in member_set
                    and edge["rightNodeId"] in member_set
                ),
            }
        )

    colors: dict[str, int] = {}
    uncolored = set(ordered_nodes)
    while uncolored:
        current = sorted(
            uncolored,
            key=lambda node_id: (
                -len({colors[item] for item in adjacency[node_id] if item in colors}),
                -len(adjacency[node_id]),
                node_id,
            ),
        )[0]
        used = {colors[item] for item in adjacency[current] if item in colors}
        color = 0
        while color in used:
            color += 1
        colors[current] = color
        uncolored.remove(current)

    waves: list[dict[str, Any]] = []
    for color in sorted(set(colors.values())):
        color_nodes = sorted(node_id for node_id, assigned in colors.items() if assigned == color)
        for offset in range(0, len(color_nodes), capacity):
            waves.append(
                {
                    "wave": len(waves) + 1,
                    "color": color,
                    "nodeIds": color_nodes[offset : offset + capacity],
                }
            )
    return {"conflictComponents": components, "candidateWaves": waves}


def analyze(snapshot: Any) -> dict[str, Any]:
    root = normalize_snapshot(snapshot)
    nodes = {item["id"]: item for item in root["nodes"]}
    node_ids = sorted(nodes)
    findings: list[dict[str, str]] = []

    def finding(code: str, message: str) -> None:
        if code not in {item["code"] for item in findings}:
            findings.append({"code": code, "message": message})

    if root["expectedTargetHead"] != root["observedTargetHead"]:
        finding("target_head_drift", "observed target HEAD differs from the snapshot expectation")
    if root["expectedContractDigest"] != root["observedContractDigest"]:
        finding("governing_contract_drift", "observed graph contract differs from the snapshot expectation")

    referenced_lists = {
        "focus": root["focusNodeIds"],
        "objective": root["objectiveNodeIds"],
        "candidate": root["candidateNodeIds"],
    }
    for label, references in referenced_lists.items():
        missing = sorted(set(references) - set(node_ids))
        if missing:
            finding("dangling_node_reference", f"{label} references missing nodes: {', '.join(missing)}")
    for node_id in root["objectiveNodeIds"]:
        if node_id in nodes and nodes[node_id]["kind"] != "objective":
            finding("objective_node_kind_mismatch", f"{node_id} is not an objective node")
    for node_id in root["candidateNodeIds"]:
        if node_id in nodes and (
            nodes[node_id]["kind"] != "work"
            or nodes[node_id]["state"] not in {"planned", "active"}
        ):
            finding("candidate_node_not_eligible", f"{node_id} is not eligible candidate work")

    def valid_directed_edges(name: str) -> list[dict[str, Any]]:
        result: list[dict[str, Any]] = []
        for edge in root[name]:
            source = edge["sourceNodeId"]
            target = edge["targetNodeId"]
            if source not in nodes or target not in nodes:
                finding("dangling_edge_endpoint", f"{edge['id']} references a missing endpoint")
                continue
            if source == target:
                finding("forbidden_self_loop", f"{edge['id']} is a forbidden self-loop")
                continue
            result.append(edge)
        return result

    precedence_edges = valid_directed_edges("precedenceEdges")
    propagation_edges = valid_directed_edges("propagationEdges")
    precedence_pairs = [(edge["sourceNodeId"], edge["targetNodeId"]) for edge in precedence_edges]
    propagation_pairs = [(edge["sourceNodeId"], edge["targetNodeId"]) for edge in propagation_edges]

    precedence_sccs = strongly_connected_components(node_ids, precedence_pairs)
    propagation_sccs = strongly_connected_components(node_ids, propagation_pairs)
    precedence_cycles = [component for component in precedence_sccs if len(component) > 1]
    propagation_cycles = [component for component in propagation_sccs if len(component) > 1]
    if precedence_cycles:
        finding("precedence_cycle", "precedence graph contains a nontrivial strongly connected component")
    if propagation_cycles:
        finding("propagation_loop", "propagation graph contains a nontrivial strongly connected component")

    forward: dict[str, set[str]] = {node_id: set() for node_id in node_ids}
    reverse: dict[str, set[str]] = {node_id: set() for node_id in node_ids}
    for source, target in precedence_pairs:
        forward[source].add(target)
        reverse[target].add(source)
    impacted = _reachability(root["focusNodeIds"], forward)
    prerequisites = _reachability(root["focusNodeIds"], reverse)
    affected_objectives = sorted(set(impacted) & set(root["objectiveNodeIds"]))

    ready: list[str] = []
    if not precedence_cycles:
        for node_id, node in sorted(nodes.items()):
            if node["kind"] != "work" or node["state"] != "planned":
                continue
            predecessors = reverse[node_id]
            if all(nodes[item]["state"] == "completed" for item in predecessors):
                ready.append(node_id)

    projected_causes: dict[tuple[str, str], list[dict[str, str]]] = {}
    projected_pair_count = 0
    for group in root["conflictGroups"]:
        missing = sorted(set(group["memberNodeIds"]) - set(node_ids))
        if missing:
            finding("dangling_conflict_member", f"{group['id']} references missing nodes: {', '.join(missing)}")
            continue
        for left, right in itertools.combinations(group["memberNodeIds"], 2):
            projected_pair_count += 1
            key = tuple(sorted((left, right)))
            projected_causes.setdefault(key, []).append({"groupId": group["id"], "kind": group["kind"]})
    if projected_pair_count > root["pairwiseProjectionLimit"]:
        finding("pairwise_projection_overflow", "conflict hypergraph exceeds the bounded pairwise projection limit")

    conflict_edges: list[dict[str, Any]] = []
    if projected_pair_count <= root["pairwiseProjectionLimit"]:
        for (left, right), causes in sorted(projected_causes.items()):
            ordered_causes = sorted(causes, key=lambda item: (item["kind"], item["groupId"]))
            conflict_edges.append(
                {
                    "leftNodeId": left,
                    "rightNodeId": right,
                    "kinds": sorted({item["kind"] for item in ordered_causes}),
                    "causes": ordered_causes,
                }
            )

    eligible = [node_id for node_id in root["candidateNodeIds"] if node_id in nodes]
    eligible_edges = [
        edge
        for edge in conflict_edges
        if edge["leftNodeId"] in eligible and edge["rightNodeId"] in eligible
    ]
    conflict_projection = analyze_conflict_projection(eligible, eligible_edges, root["candidateCapacity"])

    convergence = root["convergence"]
    missing_current = sorted(set(convergence["currentWorkItemIds"]) - set(node_ids))
    if missing_current:
        finding("dangling_convergence_work", f"current work is missing: {', '.join(missing_current)}")
    terminal_without_current = sorted(
        set(convergence["terminalWorkItemIds"]) - set(convergence["currentWorkItemIds"])
    )
    if terminal_without_current:
        finding("terminal_without_current_work", f"terminal work is not current: {', '.join(terminal_without_current)}")
    terminal_state_mismatch = sorted(
        node_id
        for node_id in convergence["terminalWorkItemIds"]
        if node_id in nodes and nodes[node_id]["state"] not in {"completed", "withdrawn"}
    )
    if terminal_state_mismatch:
        finding("terminal_work_state_mismatch", f"terminal work has a nonterminal node state: {', '.join(terminal_state_mismatch)}")
    blockers = {
        "unfinishedWorkItemIds": sorted(set(convergence["currentWorkItemIds"]) - set(convergence["terminalWorkItemIds"])),
        "missingAcknowledgementIds": sorted(set(convergence["requiredAcknowledgementIds"]) - set(convergence["acknowledgedIds"])),
        "unwithdrawnObsoleteAssignmentIds": sorted(set(convergence["obsoleteAssignmentIds"]) - set(convergence["withdrawnAssignmentIds"])),
        "unsettledEffectIds": sorted(set(convergence["requiredEffectIds"]) - set(convergence["settledEffectIds"])),
        "stateDiverged": convergence["intendedStateDigest"] != convergence["observedStateDigest"],
    }
    convergence_complete = not any(
        value if isinstance(value, bool) else bool(value) for value in blockers.values()
    )

    findings.sort(key=lambda item: (item["code"], item["message"]))
    valid = not findings
    candidate_waves = conflict_projection["candidateWaves"] if valid else []
    finding_codes = [item["code"] for item in findings]
    analysis: dict[str, Any] = {
        "kind": "work-coordination-graph-analysis/v1",
        "revision": ANALYSIS_REVISION,
        "sourceSnapshotDigest": digest(root),
        "sourcePacketDigest": root["sourcePacketDigest"],
        "eventCursor": root["eventCursor"],
        "nodeSetDigest": digest(root["nodes"]),
        "edgeSetDigest": digest(
            {
                "precedenceEdges": root["precedenceEdges"],
                "conflictGroups": root["conflictGroups"],
                "propagationEdges": root["propagationEdges"],
            }
        ),
        "valid": valid,
        "findingCodes": finding_codes,
        "findings": findings,
        "precedenceAnalysis": {
            "stronglyConnectedComponents": precedence_sccs,
            "cycleComponents": precedence_cycles,
            "readyFrontier": ready if valid else [],
            "focusReachableNodeIds": impacted,
            "focusPrerequisiteNodeIds": prerequisites,
            "affectedObjectiveNodeIds": affected_objectives,
            "algorithm": "tarjan-scc-kahn-frontier-reachability/v1",
        },
        "conflictAnalysis": {
            "groups": root["conflictGroups"],
            "pairwiseRequiredCount": projected_pair_count,
            "pairwiseProjectionLimit": root["pairwiseProjectionLimit"],
            "edges": conflict_edges,
            "conflictComponents": conflict_projection["conflictComponents"],
            "candidateWaves": candidate_waves,
            "algorithm": "cause-preserving-pairwise-dsatur-capacity/v1",
        },
        "propagationAnalysis": {
            "stronglyConnectedComponents": propagation_sccs,
            "loopComponents": propagation_cycles,
            "algorithm": "tarjan-scc/v1",
        },
        "convergenceAnalysis": {
            "complete": valid and convergence_complete,
            "blockers": blockers,
            "algorithm": "set-settlement-and-state-digest/v1",
        },
        "lossy": bool(
            {
                "dangling_node_reference",
                "dangling_edge_endpoint",
                "dangling_conflict_member",
                "dangling_convergence_work",
                "pairwise_projection_overflow",
            }
            & set(finding_codes)
        ),
        "authorityEffect": "none",
        "acceptedAsEvidence": False,
    }
    analysis["graphDigest"] = digest(analysis)
    return analysis


def evaluate(snapshot: Any) -> dict[str, Any]:
    """Return a closed report for both valid and structurally invalid snapshots."""
    try:
        return analyze(snapshot)
    except (TypeError, ValueError):
        result: dict[str, Any] = {
            "kind": "work-coordination-graph-analysis/v1",
            "revision": ANALYSIS_REVISION,
            "sourceSnapshotDigest": digest(snapshot),
            "valid": False,
            "findingCodes": ["invalid_snapshot"],
            "findings": [
                {
                    "code": "invalid_snapshot",
                    "message": "snapshot failed closed structural validation",
                }
            ],
            "lossy": True,
            "authorityEffect": "none",
            "acceptedAsEvidence": False,
        }
        result["graphDigest"] = digest(result)
        return result


def render_markdown(result: dict[str, Any]) -> str:
    precedence = result.get("precedenceAnalysis", {})
    conflict = result.get("conflictAnalysis", {})
    convergence = result.get("convergenceAnalysis", {})
    lines = [
        "# Work Coordination Graph POC",
        "",
        f"- valid: `{str(result['valid']).lower()}`",
        f"- graph_digest: `{result['graphDigest']}`",
        f"- findings: `{', '.join(result['findingCodes']) or 'none'}`",
        f"- ready_frontier: `{', '.join(precedence.get('readyFrontier', [])) or 'none'}`",
        f"- affected_objectives: `{', '.join(precedence.get('affectedObjectiveNodeIds', [])) or 'none'}`",
        f"- candidate_waves: `{len(conflict.get('candidateWaves', []))}`",
        f"- convergence_complete: `{str(convergence.get('complete', False)).lower()}`",
        "- authority_effect: `none`",
    ]
    return "\n".join(lines) + "\n"
