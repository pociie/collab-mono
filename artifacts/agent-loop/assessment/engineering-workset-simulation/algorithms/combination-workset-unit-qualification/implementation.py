#!/usr/bin/env python3
"""Semantically qualify one candidate Workset matrix unit."""

from __future__ import annotations


MODES = {"communication", "investigation", "single_task", "loop", "orchestration", "session_control"}
PATTERNS = {"pipeline", "generator_validator", "fan_out_fan_in", "expert_pool", "supervisor", "hierarchical_delegation"}
REQUIREMENTS = {"none", "architecture_only", "architecture_and_swarm"}


class ContractError(ValueError):
    pass


def _require(condition, message):
    if not condition:
        raise ContractError(message)


def _digest(value, path, nullable=False):
    if nullable and value is None:
        return None
    valid = (
        isinstance(value, str)
        and value.startswith("sha256:")
        and len(value) == 71
        and all(char in "0123456789abcdef" for char in value[7:])
    )
    _require(valid, f"{path} must be a SHA-256 digest")
    return value


def _ref(value, path, nullable=False):
    if nullable and value is None:
        return None
    _require(
        isinstance(value, str)
        and value
        and not value.startswith("/")
        and ".." not in value,
        f"{path} must be portable",
    )
    return value


def resolve(payload):
    root_fields = {
        "kind", "schemaVersion", "requestRevision", "matrixUnit",
        "routeContext", "topologyRequirement", "subjectBinding",
        "semanticQualification",
    }
    _require(isinstance(payload, dict) and set(payload) == root_fields, "request fields must be closed")
    _require(
        payload["kind"] == "engineering-workset-unit-qualification-request/v1"
        and payload["schemaVersion"] == 1,
        "request kind is unsupported",
    )
    revision = payload["requestRevision"]
    _require(isinstance(revision, str) and revision, "requestRevision is required")

    unit = payload["matrixUnit"]
    unit_fields = {
        "id", "mode", "workflowPatternId", "workflowPatternRef",
        "candidateAgentArchitectureRef", "candidateAgentSwarmRef",
        "coordinationPolicyRef", "bindingEffect",
    }
    _require(isinstance(unit, dict) and set(unit) == unit_fields, "matrixUnit fields must be closed")
    mode = unit["mode"]
    pattern = unit["workflowPatternId"]
    _require(mode in MODES and pattern in PATTERNS, "matrix unit mode or pattern is unsupported")
    for field in ["workflowPatternRef", "candidateAgentArchitectureRef", "candidateAgentSwarmRef"]:
        _ref(unit[field], f"matrixUnit.{field}")
    _ref(unit["coordinationPolicyRef"], "matrixUnit.coordinationPolicyRef", nullable=True)
    _require(
        unit["bindingEffect"] in {"coverage_stimulus_only", "candidate_binding"},
        "matrixUnit.bindingEffect is unsupported",
    )

    route = payload["routeContext"]
    route_fields = {
        "status", "targetScope", "effectivePrimaryMode", "segmentMode",
        "continuityDisposition", "decisionDigest",
    }
    _require(isinstance(route, dict) and set(route) == route_fields, "routeContext fields must be closed")
    _require(route["status"] in {"selected", "require_context", "no_eligible_mode"}, "route status is unsupported")
    _require(route["targetScope"] in {"effective_primary", "segment"}, "targetScope is unsupported")
    _require(route["effectivePrimaryMode"] in MODES, "effectivePrimaryMode is unsupported")
    _require(route["segmentMode"] is None or route["segmentMode"] in MODES, "segmentMode is unsupported")
    _require(
        route["continuityDisposition"]
        in {"standalone", "reaffirm", "nested_segment", "transition_candidate", "suspend", "resume"},
        "continuity disposition is unsupported",
    )
    route_digest = _digest(route["decisionDigest"], "routeContext.decisionDigest")
    scoped_mode = route["effectivePrimaryMode"] if route["targetScope"] == "effective_primary" else route["segmentMode"]
    _require(scoped_mode == mode, "matrix unit mode does not match the routed target scope")

    topology = payload["topologyRequirement"]
    topology_fields = {"status", "topologyRequirement", "targetScope", "decisionDigest", "blockers"}
    _require(isinstance(topology, dict) and set(topology) == topology_fields, "topologyRequirement fields must be closed")
    _require(
        topology["status"] in {"selected", "hold"}
        and topology["topologyRequirement"] in REQUIREMENTS,
        "topology requirement is unsupported",
    )
    _require(topology["targetScope"] == route["targetScope"], "route and topology target scopes differ")
    topology_digest = _digest(topology["decisionDigest"], "topologyRequirement.decisionDigest")
    _require(
        isinstance(topology["blockers"], list)
        and all(isinstance(item, str) and item for item in topology["blockers"]),
        "topology blockers are invalid",
    )

    binding = payload["subjectBinding"]
    binding_fields = {
        "selectionDisposition", "workflowPatternId", "agentArchitectureRef",
        "agentSwarmRef", "coordinationPolicyRef", "operationCapability",
        "selectionDecisionDigest", "operationEvidenceDigests",
    }
    _require(isinstance(binding, dict) and set(binding) == binding_fields, "subjectBinding fields must be closed")
    _require(
        binding["selectionDisposition"]
        in {"not_required", "selected", "hold", "unavailable", "rejected"},
        "selection disposition is unsupported",
    )
    _require(binding["workflowPatternId"] is None or binding["workflowPatternId"] in PATTERNS, "bound workflow pattern is unsupported")
    for field in ["agentArchitectureRef", "agentSwarmRef", "coordinationPolicyRef"]:
        _ref(binding[field], f"subjectBinding.{field}", nullable=True)
    _require(
        binding["operationCapability"]
        in {"not_required", "qualified", "unavailable", "unknown"},
        "operation capability is unsupported",
    )
    selection_digest = _digest(
        binding["selectionDecisionDigest"],
        "subjectBinding.selectionDecisionDigest",
        nullable=True,
    )
    operation_digests = binding["operationEvidenceDigests"]
    _require(
        isinstance(operation_digests, list)
        and len(operation_digests) == len(set(operation_digests)),
        "operation evidence digests must be unique",
    )
    for index, value in enumerate(operation_digests):
        _digest(value, f"subjectBinding.operationEvidenceDigests[{index}]")

    semantic = payload["semanticQualification"]
    _require(
        isinstance(semantic, dict)
        and set(semantic) == {"status", "reasonCodes"},
        "semanticQualification fields must be closed",
    )
    _require(
        semantic["status"] in {"qualified", "rejected", "require_context"},
        "semantic qualification status is unsupported",
    )
    _require(
        isinstance(semantic["reasonCodes"], list)
        and semantic["reasonCodes"]
        and len(semantic["reasonCodes"]) == len(set(semantic["reasonCodes"])),
        "semantic reason codes are invalid",
    )

    classification = "incompatible"
    reasons = list(semantic["reasonCodes"])
    if route["status"] != "selected" or semantic["status"] == "require_context":
        classification = "expected_hold"
        reasons.append("route_or_semantic_context_required")
    elif route["targetScope"] == "segment" and route["continuityDisposition"] == "nested_segment":
        classification = "nested_segment"
        reasons.append("nested_segment_is_transition_coverage_not_subject_topology_claim")
    elif topology["status"] == "hold":
        classification = "expected_hold"
        reasons.extend(topology["blockers"] or ["topology_requirement_held"])
    elif topology["topologyRequirement"] == "none":
        if unit["bindingEffect"] != "coverage_stimulus_only":
            classification = "incompatible"
            reasons.append("no_topology_unit_must_not_expose_candidate_binding")
        else:
            classification = "no_topology"
            reasons.append("native_topology_requirement_is_none")
    elif semantic["status"] == "rejected" or binding["selectionDisposition"] == "rejected":
        classification = "incompatible"
        reasons.append("semantic_or_selection_rejected")
    elif (
        binding["selectionDisposition"] in {"hold", "unavailable"}
        or binding["operationCapability"] in {"unavailable", "unknown"}
    ):
        classification = "expected_hold"
        reasons.append("selected_subject_operation_unavailable")
    elif topology["topologyRequirement"] == "architecture_only":
        valid = (
            binding["selectionDisposition"] == "selected"
            and binding["workflowPatternId"] == pattern
            and binding["agentArchitectureRef"] == unit["candidateAgentArchitectureRef"]
            and binding["agentSwarmRef"] is None
            and binding["coordinationPolicyRef"] == unit["coordinationPolicyRef"]
            and binding["operationCapability"] == "qualified"
            and selection_digest is not None
            and bool(operation_digests)
        )
        classification = "eligible" if valid else "incompatible"
        reasons.append("architecture_only_binding_qualified" if valid else "architecture_only_binding_mismatch")
    else:
        valid = (
            binding["selectionDisposition"] == "selected"
            and binding["workflowPatternId"] == pattern
            and binding["agentArchitectureRef"] == unit["candidateAgentArchitectureRef"]
            and binding["agentSwarmRef"] == unit["candidateAgentSwarmRef"]
            and binding["coordinationPolicyRef"] == unit["coordinationPolicyRef"]
            and binding["operationCapability"] == "qualified"
            and selection_digest is not None
            and bool(operation_digests)
        )
        classification = "eligible" if valid else "incompatible"
        reasons.append("architecture_swarm_binding_qualified" if valid else "architecture_swarm_binding_mismatch")

    return {
        "kind": "engineering-workset-unit-qualification-decision/v1",
        "schemaVersion": 1,
        "requestRevision": revision,
        "matrixUnitId": unit["id"],
        "classification": classification,
        "topologyRequirement": topology["topologyRequirement"],
        "effectiveWorkflowPatternId": binding["workflowPatternId"],
        "selectedAgentArchitectureRef": binding["agentArchitectureRef"],
        "selectedAgentSwarmRef": binding["agentSwarmRef"],
        "operationCapability": binding["operationCapability"],
        "modelTokenEligible": classification == "eligible",
        "reasonCodes": sorted(set(reasons)),
        "sourceDecisionDigests": {
            "route": route_digest,
            "topologyRequirement": topology_digest,
            "topologySelection": selection_digest,
            "operationEvidence": sorted(operation_digests),
        },
        "controllerTopologySeparate": True,
        "authorityEffect": "none",
    }
