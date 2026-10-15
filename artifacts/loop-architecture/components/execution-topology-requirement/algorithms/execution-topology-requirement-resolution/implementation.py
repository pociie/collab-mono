"""Resolve the least observable execution-topology requirement."""

import hashlib
import json

MODES = {
    "communication",
    "investigation",
    "single_task",
    "loop",
    "orchestration",
    "session_control",
}
CONTRIBUTION_SHAPES = {
    "one_owner",
    "multiple_independent",
    "multiple_dependent",
    "dynamic",
    "multi_level",
}
EXECUTION_SURFACES = {
    "local_coordinator_only",
    "delegated_single_writer",
    "multiple_workers",
    "session_operator",
}


def _strings(value, name):
    if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
        raise ValueError(f"{name} must be an array of non-empty strings")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must not contain duplicates")
    return set(value)


def _sha256(value):
    canonical = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    revision = payload.get("requestRevision")
    if not isinstance(revision, str) or not revision:
        raise ValueError("requestRevision must be a non-empty string")
    mode = payload.get("selectedMode")
    if mode not in MODES:
        raise ValueError("selectedMode must be a six-mode id")
    target_scope = payload.get("targetScope")
    if target_scope not in {"effective_primary", "segment"}:
        raise ValueError("targetScope must be effective_primary or segment")
    route_decision = payload.get("routeDecision")
    if not isinstance(route_decision, dict):
        raise ValueError("routeDecision must be an object")
    if route_decision.get("kind") != "six-mode-route-decision/v1":
        raise ValueError("routeDecision kind is unsupported")
    if route_decision.get("requestRevision") != revision:
        raise ValueError("routeDecision revision does not match the topology request")
    if route_decision.get("status") != "selected" or route_decision.get("authorityEffect") != "none":
        raise ValueError("routeDecision must be selected and authority-neutral")
    if any(route_decision.get(field) for field in ("blockers", "missingFacts", "conflictingFacts")):
        raise ValueError("routeDecision must not retain blockers, missing facts, or conflicting facts")
    continuity = route_decision.get("continuityDecision")
    architecture_selection = route_decision.get("architectureSelection")
    if not isinstance(continuity, dict) or not isinstance(architecture_selection, dict):
        raise ValueError("routeDecision continuityDecision and architectureSelection must be objects")
    if route_decision.get("selectedMode") != continuity.get("effectivePrimaryMode"):
        raise ValueError("routeDecision selectedMode must match its effective primary mode")
    scoped_mode = (
        continuity.get("effectivePrimaryMode")
        if target_scope == "effective_primary"
        else continuity.get("segmentMode")
    )
    if mode != scoped_mode:
        raise ValueError("selectedMode does not match the requested route scope")
    if architecture_selection.get("effectivePrimaryMode") != continuity.get("effectivePrimaryMode"):
        raise ValueError("routeDecision Architecture primary scope is inconsistent")
    if architecture_selection.get("segmentMode") != continuity.get("segmentMode"):
        raise ValueError("routeDecision Architecture segment scope is inconsistent")
    contribution = payload.get("contributionShape")
    if contribution not in CONTRIBUTION_SHAPES:
        raise ValueError("contributionShape is unsupported")
    surface = payload.get("executionSurface")
    if surface not in EXECUTION_SURFACES:
        raise ValueError("executionSurface is unsupported")
    roles = _strings(payload.get("requiredResponsibilityClasses"), "requiredResponsibilityClasses")
    role_count = payload.get("separableRoleCount")
    if not isinstance(role_count, int) or isinstance(role_count, bool) or role_count < 1:
        raise ValueError("separableRoleCount must be a positive integer")
    independent_validation = payload.get("independentValidationRequired")
    dynamic_membership = payload.get("dynamicMembershipRequired")
    if not isinstance(independent_validation, bool):
        raise ValueError("independentValidationRequired must be boolean")
    if not isinstance(dynamic_membership, bool):
        raise ValueError("dynamicMembershipRequired must be boolean")
    capabilities = payload.get("operationCapabilities")
    if not isinstance(capabilities, dict) or set(capabilities) != {"agentArchitecture", "agentSwarm"}:
        raise ValueError("operationCapabilities must contain agentArchitecture and agentSwarm")
    if any(not isinstance(value, bool) for value in capabilities.values()):
        raise ValueError("operationCapabilities values must be boolean")
    constraints = _strings(payload.get("constraints"), "constraints")
    topology_evidence = payload.get("topologyEvidence")
    normalized_topology_evidence = None
    domain_projections = set()
    material_contributions = set()
    role_separation_evidence = set()
    if topology_evidence is not None:
        if not isinstance(topology_evidence, dict) or set(topology_evidence) != {
            "domainProjectionRefs",
            "materialContributionRefs",
            "roleSeparationEvidenceRefs",
            "domainProjectionCountIsTopologySignal",
        }:
            raise ValueError("topologyEvidence has an unsupported shape")
        domain_projections = _strings(
            topology_evidence.get("domainProjectionRefs"),
            "topologyEvidence.domainProjectionRefs",
        )
        material_contributions = _strings(
            topology_evidence.get("materialContributionRefs"),
            "topologyEvidence.materialContributionRefs",
        )
        role_separation_evidence = _strings(
            topology_evidence.get("roleSeparationEvidenceRefs"),
            "topologyEvidence.roleSeparationEvidenceRefs",
        )
        if topology_evidence.get("domainProjectionCountIsTopologySignal") is not False:
            raise ValueError("domainProjectionCountIsTopologySignal must be false")
        normalized_topology_evidence = {
            "domainProjectionRefs": sorted(domain_projections),
            "materialContributionRefs": sorted(material_contributions),
            "roleSeparationEvidenceRefs": sorted(role_separation_evidence),
            "domainProjectionCountIsTopologySignal": False,
        }

    reasons = []
    blockers = []
    required_capabilities = []
    requirement = "none"

    if domain_projections:
        reasons.append("domain_projections_are_context_not_topology")
    if contribution != "one_owner" and topology_evidence is not None and not material_contributions:
        blockers.append("material_contribution_evidence_missing")
    if (
        topology_evidence is not None
        and (role_count > 1 or len(roles) > 1 or independent_validation)
        and not role_separation_evidence
    ):
        blockers.append("role_separation_evidence_missing")

    if mode in {"communication", "investigation", "session_control"}:
        reasons.append("mode_has_no_separate_execution_topology")
        if contribution != "one_owner":
            blockers.append("no_topology_mode_has_multi_contribution_obligation")
        if dynamic_membership:
            blockers.append("no_topology_mode_has_dynamic_membership_obligation")
        # Responsibility vocabulary may describe several obligations composed
        # by one accountable investigation owner. Only an independently
        # accountable validation boundary proves a separate execution role.
        if independent_validation:
            blockers.append("no_topology_mode_has_separable_role_obligation")
    elif mode == "orchestration":
        requirement = "architecture_and_swarm"
        reasons.append("orchestration_requires_multi_agent_topology")
        required_capabilities = ["agent_architecture_operation", "agent_swarm_operation"]
    else:
        dynamic_need = dynamic_membership or contribution in {"dynamic", "multi_level"}
        static_need = (
            role_count > 1
            or len(roles) > 1
            or independent_validation
            or contribution in {"multiple_independent", "multiple_dependent"}
        )
        if dynamic_need:
            requirement = "architecture_and_swarm"
            reasons.append("dynamic_membership_or_multi_level_contribution")
            required_capabilities = ["agent_architecture_operation", "agent_swarm_operation"]
        elif static_need:
            requirement = "architecture_only"
            reasons.append("separable_static_responsibilities")
            required_capabilities = ["agent_architecture_operation"]
        else:
            reasons.append("one_owner_local_execution_is_sufficient")

    if requirement in {"architecture_only", "architecture_and_swarm"} and not capabilities["agentArchitecture"]:
        blockers.append("agent_architecture_operation_unavailable")
    if requirement == "architecture_and_swarm" and not capabilities["agentSwarm"]:
        blockers.append("agent_swarm_operation_unavailable")
    if "forbid_multi_agent_operation" in constraints and requirement != "none":
        blockers.append("multi_agent_operation_forbidden")

    result = {
        "kind": "execution-topology-requirement-decision/v1",
        "requestRevision": revision,
        "selectedMode": mode,
        "targetScope": target_scope,
        "routeDecisionSha256": _sha256(route_decision),
        "status": "hold" if blockers else "selected",
        "topologyRequirement": requirement,
        "requiredCapabilityClasses": required_capabilities,
        "reasonCodes": sorted(reasons),
        "blockers": sorted(blockers),
        "authorityEffect": "none",
    }
    if normalized_topology_evidence is not None:
        result["topologyEvidenceSha256"] = _sha256(normalized_topology_evidence)
    return result
