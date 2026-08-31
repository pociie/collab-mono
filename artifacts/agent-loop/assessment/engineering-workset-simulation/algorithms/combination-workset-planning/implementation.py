#!/usr/bin/env python3
"""Build a stable neutral five-shard 6-mode x 6-pattern x subject-Swarm Workset."""

from __future__ import annotations


MODES = ["communication", "investigation", "single_task", "loop", "orchestration", "session_control"]
PATTERNS = ["expert_pool", "fan_out_fan_in", "generator_validator", "hierarchical_delegation", "pipeline", "supervisor"]
NO_TOPOLOGY_MODES = {"communication", "investigation", "session_control"}
LANE_IDS = [f"population-shard-{index}" for index in range(1, 6)]


class ContractError(ValueError):
    pass


def _require(condition, message):
    if not condition:
        raise ContractError(message)


def _portable(value, path):
    _require(isinstance(value, str) and value and not value.startswith("/") and ".." not in value, f"{path} must be portable")
    return value


def _unique(values, path):
    _require(isinstance(values, list) and all(isinstance(item, str) and item for item in values), f"{path} must contain strings")
    _require(len(values) == len(set(values)), f"{path} must be unique")
    return values


def resolve(payload):
    _require(isinstance(payload, dict) and set(payload) == {"kind", "schemaVersion", "requestRevision", "modes", "workflowPatterns", "subjectSwarms", "controllerTopologyRef"}, "request fields must be closed")
    _require(payload["kind"] == "engineering-workset-combination-plan-request/v1" and payload["schemaVersion"] == 1, "request kind is unsupported")
    _require(isinstance(payload["requestRevision"], str) and payload["requestRevision"], "requestRevision is required")
    _portable(payload["controllerTopologyRef"], "controllerTopologyRef")

    modes = _unique(payload["modes"], "modes")
    _require(sorted(modes) == sorted(MODES), "modes must contain the exact six-mode set")
    patterns = payload["workflowPatterns"]
    _require(isinstance(patterns, list) and len(patterns) == 6, "workflowPatterns must contain six entries")
    pattern_map = {}
    for index, item in enumerate(patterns):
        _require(isinstance(item, dict) and set(item) == {"id", "ref"}, f"workflowPatterns[{index}] fields must be closed")
        pattern_id = item["id"]
        _require(pattern_id in PATTERNS and pattern_id not in pattern_map, "workflow pattern id is unsupported or duplicated")
        pattern_map[pattern_id] = _portable(item["ref"], f"workflowPatterns[{index}].ref")
    _require(sorted(pattern_map) == PATTERNS, "workflowPatterns must contain the exact six-pattern set")

    swarms = payload["subjectSwarms"]
    _require(isinstance(swarms, list) and swarms, "subjectSwarms must not be empty")
    normalized_swarms = []
    identities = set()
    for index, item in enumerate(swarms):
        _require(isinstance(item, dict) and set(item) == {"id", "ref", "agentArchitectureRef", "compatibleModes", "workflowPatternBindings"}, f"subjectSwarms[{index}] fields must be closed")
        swarm_id = item["id"]
        _require(isinstance(swarm_id, str) and swarm_id and swarm_id not in identities, "subject Swarm id must be unique")
        identities.add(swarm_id)
        compatible_modes = set(_unique(item["compatibleModes"], f"subjectSwarms[{index}].compatibleModes"))
        _require(compatible_modes.issubset(set(MODES)), "subject Swarm mode is unsupported")
        bindings = item["workflowPatternBindings"]
        _require(isinstance(bindings, list) and bindings, "subject Swarm bindings must not be empty")
        binding_map = {}
        for binding_index, binding in enumerate(bindings):
            _require(isinstance(binding, dict) and set(binding) == {"patternId", "compatibleModes", "coordinationPolicyRef"}, "workflow pattern binding fields must be closed")
            pattern_id = binding["patternId"]
            _require(pattern_id in PATTERNS and pattern_id not in binding_map, "Swarm pattern binding is unsupported or duplicated")
            binding_modes = set(_unique(binding["compatibleModes"], f"subjectSwarms[{index}].workflowPatternBindings[{binding_index}].compatibleModes"))
            _require(binding_modes.issubset(compatible_modes), "Swarm binding modes must be a subset of compatibleModes")
            binding_map[pattern_id] = {
                "coordinationRef": _portable(binding["coordinationPolicyRef"], f"subjectSwarms[{index}].workflowPatternBindings[{binding_index}]"),
                "modes": binding_modes,
            }
        normalized_swarms.append({
            "id": swarm_id,
            "ref": _portable(item["ref"], f"subjectSwarms[{index}].ref"),
            "architectureRef": _portable(item["agentArchitectureRef"], f"subjectSwarms[{index}].agentArchitectureRef"),
            "modes": compatible_modes,
            "bindings": binding_map,
        })

    units = []
    for mode in MODES:
        for pattern_id in PATTERNS:
            for swarm in sorted(normalized_swarms, key=lambda item: item["id"]):
                binding = swarm["bindings"].get(pattern_id)
                coordination_ref = binding["coordinationRef"] if binding else None
                if mode in NO_TOPOLOGY_MODES:
                    classification = "no_topology"
                    topology_requirement = "none"
                    model_token_eligible = False
                    reason_codes = ["mode_forbids_separate_subject_topology"]
                elif mode not in swarm["modes"]:
                    classification = "incompatible"
                    topology_requirement = None
                    model_token_eligible = False
                    reason_codes = ["swarm_mode_incompatible"]
                elif coordination_ref is None:
                    classification = "incompatible"
                    topology_requirement = None
                    model_token_eligible = False
                    reason_codes = ["swarm_pattern_binding_missing"]
                elif mode not in binding["modes"]:
                    classification = "incompatible"
                    topology_requirement = None
                    model_token_eligible = False
                    reason_codes = ["swarm_pattern_mode_incompatible"]
                else:
                    classification = "eligible"
                    topology_requirement = "architecture_and_swarm"
                    model_token_eligible = True
                    reason_codes = ["exact_mode_pattern_swarm_candidate_compatible", "semantic_work_shape_qualification_required"]
                lane_id = LANE_IDS[len(units) % len(LANE_IDS)]
                units.append({
                    "id": f"{mode}__{pattern_id}__{swarm['id']}",
                    "laneId": lane_id,
                    "mode": mode,
                    "workflowPatternId": pattern_id,
                    "workflowPatternRef": pattern_map[pattern_id],
                    "candidateAgentArchitectureRef": swarm["architectureRef"],
                    "candidateAgentSwarmRef": swarm["ref"],
                    "coordinationPolicyRef": coordination_ref,
                    "bindingEffect": (
                        "candidate_binding"
                        if classification == "eligible"
                        else "coverage_stimulus_only"
                    ),
                    "classification": classification,
                    "topologyRequirement": topology_requirement,
                    "modelTokenEligible": False,
                    "requiresSemanticQualification": classification == "eligible",
                    "reasonCodes": reason_codes,
                    "controllerTopologyRef": payload["controllerTopologyRef"],
                    "authorityEffect": "none",
                })

    counts = {classification: sum(1 for item in units if item["classification"] == classification) for classification in ["eligible", "no_topology", "incompatible"]}
    lane_counts = {lane: sum(1 for item in units if item["laneId"] == lane) for lane in LANE_IDS}
    return {
        "kind": "engineering-workset-combination-plan/v1",
        "schemaVersion": 1,
        "requestRevision": payload["requestRevision"],
        "modeCount": 6,
        "workflowPatternCount": 6,
        "subjectSwarmCount": len(normalized_swarms),
        "unitCount": len(units),
        "classificationCounts": counts,
        "laneCounts": lane_counts,
        "units": units,
        "controllerTopologySeparate": True,
        "authorityEffect": "none",
    }
