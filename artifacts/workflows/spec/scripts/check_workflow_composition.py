#!/usr/bin/env python3
"""Check provider-neutral high-level Workflow composition invariants."""

from __future__ import annotations

import argparse
import json
import re
from collections import defaultdict, deque
from pathlib import PurePosixPath
from typing import Any


ID = re.compile(r"^[a-z][a-z0-9_.:/-]+$")
CAPABILITY_KINDS = {"skill", "tool", "mcp", "external_capability"}
EFFECT_CLASSES = {"none", "read_only", "local_mutation", "external_mutation", "mixed"}
FORBIDDEN_KEYS = {
    "command", "commands", "argv", "shell", "shellCommand", "prompt", "promptBody",
    "credential", "credentials", "secret", "token", "runtimeHandle", "sessionHandle",
}


def is_portable_ref(value: Any) -> bool:
    if not isinstance(value, str) or not value or value.startswith(("/", "~", "file:", "local:")):
        return False
    if "\\" in value or re.match(r"^[A-Za-z]:", value):
        return False
    path = value.split("#", 1)[0]
    return ".." not in PurePosixPath(path).parts


def duplicates(values: list[Any]) -> set[Any]:
    seen: set[Any] = set()
    return {value for value in values if value in seen or seen.add(value)}


def scan_forbidden(value: Any, location: str = "$") -> list[str]:
    findings: list[str] = []
    if isinstance(value, dict):
        for key, item in value.items():
            if key in FORBIDDEN_KEYS:
                findings.append(f"forbidden_runtime_or_instruction_field:{location}.{key}")
            findings.extend(scan_forbidden(item, f"{location}.{key}"))
    elif isinstance(value, list):
        for index, item in enumerate(value):
            findings.extend(scan_forbidden(item, f"{location}[{index}]"))
    elif isinstance(value, str) and not is_portable_ref(value) and (
        value.startswith(("/", "~", "file:", "local:")) or "\\" in value or re.match(r"^[A-Za-z]:", value)
    ):
        findings.append(f"nonportable_value:{location}")
    return findings


def check_required(record: dict[str, Any], findings: list[str]) -> None:
    required = {
        "kind", "schemaVersion", "workflowId", "revision", "status", "authorityEffect",
        "ownerRef", "purpose", "requirementRefs", "loopNodes",
        "entryNodeIds", "terminalNodeIds", "edges", "gateDefinitions", "gateBindings",
        "realizationBindings", "capabilityBindings", "outputMappings", "completion", "guardrails",
    }
    if set(record) != required:
        findings.append("workflow_root_shape")
    if record.get("kind") != "workflow-composition/v1": findings.append("workflow_kind")
    if record.get("schemaVersion") != 1: findings.append("schema_version")
    if record.get("status") != "report_only": findings.append("status")
    if record.get("authorityEffect") != "none": findings.append("authority_effect")
    if not isinstance(record.get("workflowId"), str) or not ID.fullmatch(record["workflowId"]): findings.append("workflow_id")
    for field in ("ownerRef",):
        if not is_portable_ref(record.get(field)): findings.append(f"{field}_ref")


def graph_findings(record: dict[str, Any]) -> list[str]:
    findings: list[str] = []
    nodes = record.get("loopNodes")
    edges = record.get("edges")
    if not isinstance(nodes, list) or len(nodes) < 2:
        return ["loop_nodes_minimum"]
    if not isinstance(edges, list) or not edges:
        return ["edges_minimum"]
    node_ids = [item.get("id") for item in nodes if isinstance(item, dict)]
    if len(node_ids) != len(nodes) or duplicates(node_ids): findings.append("loop_node_ids_unique")
    node_set = set(node_ids)
    for node in nodes:
        if not isinstance(node, dict):
            findings.append("loop_node_shape")
            continue
        if set(node) != {"id", "loopRef", "purpose", "ownedRequirementRefs", "inputContractKinds", "outputContractKinds"}:
            findings.append(f"loop_node_shape:{node.get('id')}")
        if not is_portable_ref(node.get("loopRef")) or not str(node.get("loopRef", "")).endswith("/loop.yaml"):
            findings.append(f"loop_ref:{node.get('id')}")
        owned = node.get("ownedRequirementRefs")
        if not isinstance(owned, list) or not owned or duplicates(owned): findings.append(f"owned_requirements:{node.get('id')}")
    entries = record.get("entryNodeIds")
    terminals = record.get("terminalNodeIds")
    if not isinstance(entries, list) or not entries or duplicates(entries) or not set(entries) <= node_set: findings.append("entry_nodes")
    if not isinstance(terminals, list) or not terminals or duplicates(terminals) or not set(terminals) <= node_set: findings.append("terminal_nodes")
    edge_ids: list[Any] = []
    outgoing: dict[str, set[str]] = defaultdict(set)
    incoming: dict[str, set[str]] = defaultdict(set)
    indegree = {node: 0 for node in node_set}
    for edge in edges:
        if not isinstance(edge, dict):
            findings.append("edge_shape")
            continue
        edge_ids.append(edge.get("id"))
        source, target = edge.get("from"), edge.get("to")
        if source not in node_set or target not in node_set: findings.append(f"edge_endpoint:{edge.get('id')}")
        elif target not in outgoing[source]:
            outgoing[source].add(target)
            incoming[target].add(source)
            indegree[target] += 1
        if not is_portable_ref(edge.get("handoffContractRef")): findings.append(f"handoff_ref:{edge.get('id')}")
    if duplicates(edge_ids): findings.append("edge_ids_unique")
    queue = deque(node for node, degree in indegree.items() if degree == 0)
    visited: list[str] = []
    while queue:
        node = queue.popleft()
        visited.append(node)
        for target in outgoing[node]:
            indegree[target] -= 1
            if indegree[target] == 0: queue.append(target)
    if len(visited) != len(node_set): findings.append("workflow_cycle")
    reachable: set[str] = set()
    queue = deque(entries if isinstance(entries, list) else [])
    while queue:
        node = queue.popleft()
        if node in reachable or node not in node_set: continue
        reachable.add(node)
        queue.extend(outgoing[node])
    if reachable != node_set: findings.append("entry_reachability")
    can_reach_terminal: set[str] = set()
    queue = deque(terminals if isinstance(terminals, list) else [])
    while queue:
        node = queue.popleft()
        if node in can_reach_terminal or node not in node_set: continue
        can_reach_terminal.add(node)
        queue.extend(incoming[node])
    if can_reach_terminal != node_set: findings.append("terminal_reachability")
    return findings


def semantic_findings(record: dict[str, Any]) -> list[str]:
    findings: list[str] = []
    requirements = record.get("requirementRefs")
    if not isinstance(requirements, list) or not requirements or duplicates(requirements):
        findings.append("requirement_refs")
        requirements = []
    requirement_set = set(requirements)
    nodes = record.get("loopNodes") if isinstance(record.get("loopNodes"), list) else []
    node_set = {node.get("id") for node in nodes if isinstance(node, dict)}
    owned: dict[str, list[str]] = defaultdict(list)
    for node in nodes:
        if isinstance(node, dict):
            for requirement in node.get("ownedRequirementRefs", []): owned[requirement].append(node.get("id"))
    for requirement in requirement_set:
        if len(owned[requirement]) != 1: findings.append(f"requirement_primary_owner:{requirement}")
    if set(owned) - requirement_set: findings.append("unknown_owned_requirement")

    definitions = record.get("gateDefinitions") if isinstance(record.get("gateDefinitions"), list) else []
    definition_ids = [item.get("id") for item in definitions if isinstance(item, dict)]
    if len(definition_ids) != len(definitions) or duplicates(definition_ids): findings.append("gate_definition_ids")
    for item in definitions:
        if not isinstance(item, dict) or not is_portable_ref(item.get("definitionRef")): findings.append("gate_definition_ref")
    binding_items = record.get("gateBindings") if isinstance(record.get("gateBindings"), list) else []
    binding_ids = [item.get("id") for item in binding_items if isinstance(item, dict)]
    if len(binding_ids) != len(binding_items) or duplicates(binding_ids): findings.append("gate_binding_ids")
    edge_items = record.get("edges") if isinstance(record.get("edges"), list) else []
    edge_ids = {item.get("id") for item in edge_items if isinstance(item, dict)}
    binding_by_id = {item.get("id"): item for item in binding_items if isinstance(item, dict)}
    for binding in binding_items:
        if binding.get("gateDefinitionId") not in set(definition_ids): findings.append(f"gate_definition_missing:{binding.get('id')}")
        if binding.get("edgeId") not in edge_ids: findings.append(f"gate_edge_missing:{binding.get('id')}")
        if not is_portable_ref(binding.get("subjectRef")): findings.append(f"gate_subject_ref:{binding.get('id')}")
    used_bindings: set[str] = set()
    for edge in edge_items:
        for binding_id in edge.get("gateBindingRefs", []):
            used_bindings.add(binding_id)
            binding = binding_by_id.get(binding_id)
            if binding is None: findings.append(f"edge_gate_binding_missing:{edge.get('id')}:{binding_id}")
            elif binding.get("edgeId") != edge.get("id"): findings.append(f"edge_gate_binding_mismatch:{edge.get('id')}:{binding_id}")
    if set(binding_ids) != used_bindings: findings.append("unused_gate_binding")

    realization_items = record.get("realizationBindings") if isinstance(record.get("realizationBindings"), list) else []
    realization_requirements = [item.get("requirementRef") for item in realization_items if isinstance(item, dict)]
    if len(realization_requirements) != len(realization_items) or duplicates(realization_requirements):
        findings.append("realization_binding_ids")
    if set(realization_requirements) != requirement_set:
        findings.append("realization_requirement_coverage")
    realization_fields = {
        "requirementRef", "primaryLoopNodeId", "localWorkflowRef", "agentArchitectureRef",
        "agentProfileRefs", "dynamicAgentContractRefs", "gateBindingRefs", "contractRefs",
        "checkerRefs", "runtimeEvidenceContractRefs",
    }
    for item in realization_items:
        if not isinstance(item, dict):
            findings.append("realization_binding_shape")
            continue
        requirement = item.get("requirementRef")
        node_id = item.get("primaryLoopNodeId")
        if set(item) != realization_fields: findings.append(f"realization_binding_shape:{requirement}")
        if node_id not in node_set or node_id not in owned.get(requirement, []):
            findings.append(f"realization_primary_loop:{requirement}")
        for field in ("localWorkflowRef", "agentArchitectureRef"):
            if not is_portable_ref(item.get(field)): findings.append(f"realization_{field}:{requirement}")
        profile_refs = item.get("agentProfileRefs")
        dynamic_refs = item.get("dynamicAgentContractRefs")
        if not isinstance(profile_refs, list) or duplicates(profile_refs):
            findings.append(f"realization_agent_profiles:{requirement}")
            profile_refs = []
        if not isinstance(dynamic_refs, list) or duplicates(dynamic_refs):
            findings.append(f"realization_dynamic_agents:{requirement}")
            dynamic_refs = []
        if not profile_refs and not dynamic_refs:
            findings.append(f"realization_agent_responsibility:{requirement}")
        for field, values in (
            ("agentProfileRefs", profile_refs),
            ("dynamicAgentContractRefs", dynamic_refs),
            ("gateBindingRefs", item.get("gateBindingRefs")),
            ("contractRefs", item.get("contractRefs")),
            ("checkerRefs", item.get("checkerRefs")),
            ("runtimeEvidenceContractRefs", item.get("runtimeEvidenceContractRefs")),
        ):
            if not isinstance(values, list) or (field not in {"agentProfileRefs", "dynamicAgentContractRefs"} and not values) or duplicates(values or []):
                findings.append(f"realization_{field}:{requirement}")
                continue
            for value in values:
                if not is_portable_ref(value): findings.append(f"realization_{field}:{requirement}")
        for gate_binding_id in item.get("gateBindingRefs") or []:
            binding = binding_by_id.get(gate_binding_id)
            if binding is None or binding.get("subjectRef") != requirement:
                findings.append(f"realization_gate_binding:{requirement}:{gate_binding_id}")

    capability_items = record.get("capabilityBindings") if isinstance(record.get("capabilityBindings"), list) else []
    capability_ids = [item.get("id") for item in capability_items if isinstance(item, dict)]
    if len(capability_ids) != len(capability_items) or duplicates(capability_ids): findings.append("capability_binding_ids")
    for item in capability_items:
        if not isinstance(item, dict):
            findings.append("capability_binding_shape")
            continue
        if item.get("kind") not in CAPABILITY_KINDS: findings.append(f"capability_kind:{item.get('id')}")
        if item.get("effectClass") not in EFFECT_CLASSES: findings.append(f"capability_effect:{item.get('id')}")
        if item.get("requirementRef") not in requirement_set: findings.append(f"capability_requirement:{item.get('id')}")
        for field in ("artifactRef", "applicationPortRef", "qualificationRef"):
            if not is_portable_ref(item.get(field)): findings.append(f"capability_{field}:{item.get('id')}")

    mappings = record.get("outputMappings") if isinstance(record.get("outputMappings"), list) else []
    mapped = [item.get("requirementRef") for item in mappings if isinstance(item, dict)]
    if duplicates(mapped) or set(mapped) != requirement_set: findings.append("requirement_output_mapping")
    for item in mappings:
        if item.get("producerLoopNodeId") not in node_set: findings.append(f"output_producer:{item.get('requirementRef')}")
        elif item.get("producerLoopNodeId") not in owned.get(item.get("requirementRef"), []): findings.append(f"output_owner_mismatch:{item.get('requirementRef')}")
        if not is_portable_ref(item.get("outputContractRef")): findings.append(f"output_contract_ref:{item.get('requirementRef')}")
    completion = record.get("completion")
    if not isinstance(completion, dict): findings.append("completion_shape")
    else:
        for field in ("convergenceContractRef", "settlementContractRef"):
            if not is_portable_ref(completion.get(field)): findings.append(f"completion_{field}")
    required_guardrails = {"no_runtime_state", "no_implicit_authority", "no_inline_provider_commands", "one_primary_loop_owner_per_requirement"}
    if not required_guardrails <= set(record.get("guardrails", [])): findings.append("required_guardrails")
    return findings


def check(record: dict[str, Any]) -> list[str]:
    findings = scan_forbidden(record)
    check_required(record, findings)
    findings.extend(graph_findings(record))
    findings.extend(semantic_findings(record))
    return sorted(set(findings))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input")
    parser.add_argument("--format", choices=("text", "json"), default="text")
    args = parser.parse_args()
    try:
        with open(args.input, encoding="utf-8") as handle:
            record = json.load(handle)
        if not isinstance(record, dict): raise ValueError("root must be an object")
        findings = check(record)
    except (OSError, ValueError, json.JSONDecodeError) as error:
        findings = [f"input_error:{error}"]
    result = {"valid": not findings, "findings": findings, "authorityEffect": "none"}
    if args.format == "json": print(json.dumps(result, indent=2))
    elif findings:
        for finding in findings: print(f"ERROR {finding}")
    else: print("OK workflow-composition/v1")
    return 0 if not findings else 1


if __name__ == "__main__":
    raise SystemExit(main())
