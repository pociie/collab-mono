"""Deterministic Agent Architecture and optional Agent Swarm selection."""

import hashlib
import json

MODES = {"single_task", "loop", "orchestration"}
TOPOLOGY_REQUIREMENTS = {"architecture_only", "architecture_and_swarm"}
EXPLICIT_ASSURANCE_RESPONSIBILITIES = {"independent_validation"}


def _strings(value, name, allow_empty=True):
    if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
        raise ValueError(f"{name} must be an array of non-empty strings")
    if not allow_empty and not value:
        raise ValueError(f"{name} must not be empty")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must not contain duplicates")
    return set(value)


def _sha256(value):
    canonical = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def _operation_qualification(payload, revision):
    qualification = payload.get("operationQualification")
    if not isinstance(qualification, dict):
        raise ValueError("operationQualification must be an object")
    if qualification.get("kind") != "subject-topology-operation-capability-qualification/v1":
        raise ValueError("operationQualification kind is unsupported")
    if qualification.get("requestRevision") != revision:
        raise ValueError("operationQualification revision does not match the selection request")
    if qualification.get("authorityEffect") != "none":
        raise ValueError("operationQualification must have no authority effect")
    adapter_ref = qualification.get("adapterRef")
    adapter_sha256 = qualification.get("adapterSha256")
    if not isinstance(adapter_ref, str) or not adapter_ref:
        raise ValueError("operationQualification.adapterRef must be a non-empty string")
    if (
        not isinstance(adapter_sha256, str)
        or len(adapter_sha256) != 64
        or any(character not in "0123456789abcdef" for character in adapter_sha256)
    ):
        raise ValueError("operationQualification.adapterSha256 must be a sha256 digest")

    bindings = {}
    raw_bindings = qualification.get("qualifiedTopologyBindings")
    if not isinstance(raw_bindings, list):
        raise ValueError("operationQualification.qualifiedTopologyBindings must be an array")
    for index, item in enumerate(raw_bindings):
        if not isinstance(item, dict):
            raise ValueError(
                f"operationQualification.qualifiedTopologyBindings[{index}] must be an object"
            )
        architecture_ref = item.get("agentArchitectureRef")
        swarm_ref = item.get("agentSwarmRef")
        pattern_id = item.get("workflowPatternId")
        policy_ref = item.get("coordinationPolicyRef")
        if not isinstance(architecture_ref, str) or not architecture_ref:
            raise ValueError("qualified topology binding requires agentArchitectureRef")
        if swarm_ref is not None and (not isinstance(swarm_ref, str) or not swarm_ref):
            raise ValueError("qualified topology binding agentSwarmRef must be null or non-empty")
        if not isinstance(pattern_id, str) or not pattern_id:
            raise ValueError("qualified topology binding requires workflowPatternId")
        if not isinstance(policy_ref, str) or not policy_ref:
            raise ValueError("qualified topology binding requires coordinationPolicyRef")
        modes = _strings(
            item.get("compatibleModes"),
            f"operationQualification.qualifiedTopologyBindings[{index}].compatibleModes",
            allow_empty=False,
        )
        evidence_refs = _strings(
            item.get("evidenceRefs"),
            f"operationQualification.qualifiedTopologyBindings[{index}].evidenceRefs",
            allow_empty=False,
        )
        key = (architecture_ref, swarm_ref, pattern_id, policy_ref)
        if key in bindings:
            raise ValueError("qualified topology bindings must not contain duplicate identities")
        bindings[key] = {"compatibleModes": modes, "evidenceRefs": evidence_refs}
    normalized_bindings = []
    for key in sorted(bindings, key=lambda item: tuple(value or "" for value in item)):
        architecture_ref, swarm_ref, pattern_id, policy_ref = key
        normalized_bindings.append(
            {
                "agentArchitectureRef": architecture_ref,
                "agentSwarmRef": swarm_ref,
                "workflowPatternId": pattern_id,
                "coordinationPolicyRef": policy_ref,
                "compatibleModes": sorted(bindings[key]["compatibleModes"]),
                "evidenceRefs": sorted(bindings[key]["evidenceRefs"]),
            }
        )
    normalized = {
        "kind": qualification["kind"],
        "requestRevision": qualification["requestRevision"],
        "adapterRef": adapter_ref,
        "adapterSha256": adapter_sha256,
        "qualifiedTopologyBindings": normalized_bindings,
        "authorityEffect": "none",
    }
    return normalized, adapter_ref, adapter_sha256, bindings


def _agentic_architecture_decision(payload, revision, pattern, coordination_policy_ref):
    decision = payload.get("agenticArchitectureDecision")
    if not isinstance(decision, dict):
        raise ValueError("agenticArchitectureDecision must be an object")
    if decision.get("kind") != "agentic-architecture-decision/v1":
        raise ValueError("agenticArchitectureDecision kind is unsupported")
    if decision.get("routeRevision") != revision:
        raise ValueError("agenticArchitectureDecision revision does not match")
    if decision.get("status") != "selected":
        raise ValueError("agenticArchitectureDecision must be selected")
    if (
        decision.get("selectedPatternId") != pattern
        or decision.get("selectedCoordinationPolicyRef") != coordination_policy_ref
    ):
        raise ValueError("agenticArchitectureDecision does not match Pattern and policy")
    if decision.get("authorityEffect") != "none":
        raise ValueError("agenticArchitectureDecision must have no authority effect")
    return decision


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    revision = payload.get("requestRevision")
    if not isinstance(revision, str) or not revision:
        raise ValueError("requestRevision must be a non-empty string")
    mode = payload.get("selectedMode")
    if mode not in MODES:
        raise ValueError("selectedMode must require an Agent execution topology")
    pattern = payload.get("workflowPatternId")
    if not isinstance(pattern, str) or not pattern:
        raise ValueError("workflowPatternId must be a non-empty string")
    coordination_policy_ref = payload.get("coordinationPolicyRef")
    if not isinstance(coordination_policy_ref, str) or not coordination_policy_ref:
        raise ValueError("coordinationPolicyRef must be a non-empty string")
    agentic_architecture_decision = _agentic_architecture_decision(
        payload, revision, pattern, coordination_policy_ref
    )
    topology_requirement = payload.get("topologyRequirement")
    if topology_requirement not in TOPOLOGY_REQUIREMENTS:
        raise ValueError(
            "topologyRequirement must be architecture_only or architecture_and_swarm"
        )
    target_scope = payload.get("targetScope")
    if target_scope not in {"effective_primary", "segment"}:
        raise ValueError("targetScope must be effective_primary or segment")
    requirement_decision = payload.get("topologyRequirementDecision")
    if not isinstance(requirement_decision, dict):
        raise ValueError("topologyRequirementDecision must be an object")
    if requirement_decision.get("kind") != "execution-topology-requirement-decision/v1":
        raise ValueError("topologyRequirementDecision kind is unsupported")
    if requirement_decision.get("status") != "selected" or requirement_decision.get("blockers") != []:
        raise ValueError("topologyRequirementDecision must be selected without blockers")
    if requirement_decision.get("authorityEffect") != "none":
        raise ValueError("topologyRequirementDecision must have no authority effect")
    if (
        requirement_decision.get("requestRevision") != revision
        or requirement_decision.get("selectedMode") != mode
        or requirement_decision.get("topologyRequirement") != topology_requirement
        or requirement_decision.get("targetScope") != target_scope
    ):
        raise ValueError("topologyRequirementDecision does not match the selection request")
    required_capabilities = _strings(
        requirement_decision.get("requiredCapabilityClasses"),
        "topologyRequirementDecision.requiredCapabilityClasses",
    )
    expected_capabilities = {"agent_architecture_operation"}
    if topology_requirement == "architecture_and_swarm":
        expected_capabilities.add("agent_swarm_operation")
    if required_capabilities != expected_capabilities:
        raise ValueError("topologyRequirementDecision required capabilities do not match topologyRequirement")
    if mode == "orchestration" and topology_requirement != "architecture_and_swarm":
        raise ValueError("orchestration requires architecture_and_swarm")
    required_roles = _strings(
        payload.get("requiredResponsibilityClasses"),
        "requiredResponsibilityClasses",
        allow_empty=False,
    )
    observed_signals = _strings(payload.get("observedSignals"), "observedSignals")
    constraints = _strings(payload.get("constraints"), "constraints")
    operation_qualification, operation_adapter_ref, operation_adapter_sha256, operation_bindings = (
        _operation_qualification(payload, revision)
    )

    architectures = []
    architecture_refs = set()
    for index, raw in enumerate(payload.get("architectureCandidates", [])):
        if not isinstance(raw, dict):
            raise ValueError(f"architectureCandidates[{index}] must be an object")
        ref = raw.get("artifactRef")
        if not isinstance(ref, str) or not ref:
            raise ValueError(f"architectureCandidates[{index}].artifactRef must be a non-empty string")
        if ref in architecture_refs:
            raise ValueError("architecture candidate refs must be unique")
        architecture_refs.add(ref)
        architecture_id = raw.get("architectureId")
        if not isinstance(architecture_id, str) or not architecture_id:
            raise ValueError(
                f"architectureCandidates[{index}].architectureId must be a non-empty string"
            )
        primary_pattern = raw.get("primaryPattern")
        if not isinstance(primary_pattern, str) or not primary_pattern:
            raise ValueError(
                f"architectureCandidates[{index}].primaryPattern must be a non-empty string"
            )
        nested_patterns = _strings(
            raw.get("nestedPatterns"),
            f"architectureCandidates[{index}].nestedPatterns",
        )
        cost = raw.get("structuralCost")
        if not isinstance(cost, int) or isinstance(cost, bool) or cost < 0:
            raise ValueError(f"architectureCandidates[{index}].structuralCost must be a non-negative integer")
        responsibility_classes = _strings(
            raw.get("responsibilityClasses"),
            f"architectureCandidates[{index}].responsibilityClasses",
        )
        author_responsibilities = _strings(
            raw.get("authorResponsibilityClasses", raw.get("responsibilityClasses")),
            f"architectureCandidates[{index}].authorResponsibilityClasses",
        )
        validator_responsibilities = _strings(
            raw.get("validatorResponsibilityClasses", []),
            f"architectureCandidates[{index}].validatorResponsibilityClasses",
        )
        if not author_responsibilities.issubset(responsibility_classes):
            raise ValueError(
                f"architectureCandidates[{index}].authorResponsibilityClasses must be a subset of responsibilityClasses"
            )
        if not validator_responsibilities.issubset(responsibility_classes):
            raise ValueError(
                f"architectureCandidates[{index}].validatorResponsibilityClasses must be a subset of responsibilityClasses"
            )
        coverage_basis = raw.get("responsibilityCoverageBasis", "all_roles")
        if coverage_basis not in {"all_roles", "author_roles"}:
            raise ValueError(
                f"architectureCandidates[{index}].responsibilityCoverageBasis is unsupported"
            )
        if coverage_basis == "author_roles" and "authorResponsibilityClasses" not in raw:
            raise ValueError(
                f"architectureCandidates[{index}].authorResponsibilityClasses is required for author_roles coverage"
            )
        architectures.append(
            {
                "artifactRef": ref,
                "architectureId": architecture_id,
                "primaryPattern": primary_pattern,
                "patterns": {primary_pattern, *nested_patterns},
                "responsibilities": responsibility_classes,
                "authorResponsibilities": author_responsibilities,
                "validatorResponsibilities": validator_responsibilities,
                "responsibilityCoverageBasis": coverage_basis,
                "requiredSignals": _strings(raw.get("requiredSignals"), f"architectureCandidates[{index}].requiredSignals"),
                "disqualifiers": _strings(raw.get("disqualifiers"), f"architectureCandidates[{index}].disqualifiers"),
                "compatibleModes": _strings(raw.get("compatibleModes"), f"architectureCandidates[{index}].compatibleModes", allow_empty=False),
                "availability": raw.get("availability"),
                "structuralCost": cost,
            }
        )

    swarms = []
    swarm_refs = set()
    for index, raw in enumerate(payload.get("swarmCandidates", [])):
        if not isinstance(raw, dict):
            raise ValueError(f"swarmCandidates[{index}] must be an object")
        ref = raw.get("artifactRef")
        if not isinstance(ref, str) or not ref:
            raise ValueError(f"swarmCandidates[{index}].artifactRef must be a non-empty string")
        if ref in swarm_refs:
            raise ValueError("swarm candidate refs must be unique")
        swarm_refs.add(ref)
        swarm_id = raw.get("swarmId")
        if not isinstance(swarm_id, str) or not swarm_id:
            raise ValueError(f"swarmCandidates[{index}].swarmId must be a non-empty string")
        architecture_ref = raw.get("agentArchitectureRef")
        if not isinstance(architecture_ref, str) or not architecture_ref:
            raise ValueError(
                f"swarmCandidates[{index}].agentArchitectureRef must be a non-empty string"
            )
        cost = raw.get("structuralCost")
        if not isinstance(cost, int) or isinstance(cost, bool) or cost < 0:
            raise ValueError(f"swarmCandidates[{index}].structuralCost must be a non-negative integer")
        raw_bindings = raw.get("workflowPatternBindings")
        if not isinstance(raw_bindings, list) or not raw_bindings:
            raise ValueError(
                f"swarmCandidates[{index}].workflowPatternBindings must be a non-empty array"
            )
        swarm_modes = _strings(
            raw.get("compatibleModes"),
            f"swarmCandidates[{index}].compatibleModes",
            allow_empty=False,
        )
        workflow_bindings = {}
        for binding_index, binding in enumerate(raw_bindings):
            if not isinstance(binding, dict):
                raise ValueError(
                    f"swarmCandidates[{index}].workflowPatternBindings[{binding_index}] must be an object"
                )
            pattern_id = binding.get("patternId")
            policy_ref = binding.get("coordinationPolicyRef")
            agreement_policy_digest = binding.get("agreementPolicySha256")
            if not isinstance(pattern_id, str) or not pattern_id:
                raise ValueError("workflow pattern binding requires patternId")
            if not isinstance(policy_ref, str) or not policy_ref:
                raise ValueError("workflow pattern binding requires coordinationPolicyRef")
            if not isinstance(agreement_policy_digest, str) or len(agreement_policy_digest) != 64 or any(
                character not in "0123456789abcdef" for character in agreement_policy_digest
            ):
                raise ValueError("workflow pattern binding requires agreementPolicySha256")
            binding_modes = _strings(
                binding.get("compatibleModes"),
                f"swarmCandidates[{index}].workflowPatternBindings[{binding_index}].compatibleModes",
                allow_empty=False,
            )
            if not binding_modes.issubset(swarm_modes):
                raise ValueError("workflow pattern binding modes must be a subset of swarm compatibleModes")
            pair = (pattern_id, policy_ref)
            if pair in workflow_bindings:
                raise ValueError("workflow pattern bindings must not contain duplicate pairs")
            workflow_bindings[pair] = {
                "compatibleModes": binding_modes,
                "agreementPolicySha256": agreement_policy_digest,
            }
        qualification_evidence_refs = _strings(
            raw.get("qualificationEvidenceRefs"),
            f"swarmCandidates[{index}].qualificationEvidenceRefs",
            allow_empty=False,
        )
        swarms.append(
            {
                "artifactRef": ref,
                "swarmId": swarm_id,
                "agentArchitectureRef": architecture_ref,
                "responsibilities": _strings(raw.get("eligibleResponsibilityClasses"), f"swarmCandidates[{index}].eligibleResponsibilityClasses"),
                "workflowBindings": workflow_bindings,
                "modes": swarm_modes,
                "availability": raw.get("availability"),
                "qualificationEvidenceRefs": qualification_evidence_refs,
                "structuralCost": cost,
            }
        )

    eligible_pairs = []
    rejected_pairs = []
    for architecture in sorted(architectures, key=lambda item: item["artifactRef"]):
        architecture_reasons = []
        if architecture["availability"] != "available":
            architecture_reasons.append("architecture_unavailable")
        if mode not in architecture["compatibleModes"]:
            architecture_reasons.append("incompatible_mode")
        if pattern not in architecture["patterns"]:
            architecture_reasons.append("incompatible_workflow_pattern")
        # Structural validators do not satisfy arbitrary material work.  A
        # request may, however, explicitly require the canonical independent
        # validation responsibility.  In that one case the independent
        # validator is the requested contributor rather than an implicit
        # extra role.
        coverage_responsibilities = (
            architecture["authorResponsibilities"]
            | (
                architecture["validatorResponsibilities"]
                & required_roles
                & EXPLICIT_ASSURANCE_RESPONSIBILITIES
            )
            if architecture["responsibilityCoverageBasis"] == "author_roles"
            else architecture["responsibilities"]
        )
        coverage_mismatch = (
            coverage_responsibilities != required_roles
            if architecture["responsibilityCoverageBasis"] == "author_roles"
            else not required_roles.issubset(coverage_responsibilities)
        )
        if coverage_mismatch:
            architecture_reasons.append("architecture_role_gap")
        if not architecture["requiredSignals"].issubset(observed_signals):
            architecture_reasons.append("missing_selection_signal")
        if architecture["disqualifiers"].intersection(constraints):
            architecture_reasons.append("matched_disqualifier")

        if topology_requirement == "architecture_only":
            operation_binding = operation_bindings.get(
                (architecture["artifactRef"], None, pattern, coordination_policy_ref)
            )
            if operation_binding is None or mode not in operation_binding["compatibleModes"]:
                architecture_reasons.append("subject_operation_topology_unqualified")
            if architecture_reasons:
                rejected_pairs.append(
                    {
                        "agentArchitectureRef": architecture["artifactRef"],
                        "agentSwarmRef": None,
                        "reasons": sorted(architecture_reasons),
                    }
                )
            else:
                eligible_pairs.append(
                    (
                        architecture["structuralCost"],
                        architecture["artifactRef"],
                        None,
                        (
                            "primary"
                            if architecture["primaryPattern"] == pattern
                            else "nested"
                        ),
                    )
                )
            continue

        for swarm in sorted(swarms, key=lambda item: item["artifactRef"]):
            reasons = list(architecture_reasons)
            if swarm["availability"] != "available":
                reasons.append("swarm_unavailable")
            if swarm["agentArchitectureRef"] != architecture["artifactRef"]:
                reasons.append("architecture_swarm_mismatch")
            if mode not in swarm["modes"]:
                reasons.append("incompatible_mode")
            selected_binding = swarm["workflowBindings"].get((pattern, coordination_policy_ref))
            if selected_binding is None:
                reasons.append("incompatible_workflow_pattern_coordination_policy_binding")
            elif mode not in selected_binding["compatibleModes"]:
                reasons.append("incompatible_workflow_pattern_coordination_policy_mode_binding")
            if not required_roles.issubset(swarm["responsibilities"]):
                reasons.append("swarm_role_gap")
            operation_binding = operation_bindings.get(
                (
                    architecture["artifactRef"],
                    swarm["artifactRef"],
                    pattern,
                    coordination_policy_ref,
                )
            )
            if operation_binding is None or mode not in operation_binding["compatibleModes"]:
                reasons.append("subject_operation_topology_unqualified")
            if reasons:
                rejected_pairs.append(
                    {
                        "agentArchitectureRef": architecture["artifactRef"],
                        "agentSwarmRef": swarm["artifactRef"],
                        "reasons": sorted(reasons),
                    }
                )
            else:
                eligible_pairs.append(
                    (
                        architecture["structuralCost"] + swarm["structuralCost"],
                        architecture["artifactRef"],
                        swarm["artifactRef"],
                        (
                            "primary"
                            if architecture["primaryPattern"] == pattern
                            else "nested"
                        ),
                    )
                )

    eligible_pairs.sort()
    minimum_cost_pairs = []
    if eligible_pairs:
        minimum_cost = eligible_pairs[0][0]
        minimum_cost_pairs = [pair for pair in eligible_pairs if pair[0] == minimum_cost]
    selected = minimum_cost_pairs[0] if len(minimum_cost_pairs) == 1 else None
    if selected:
        selection_reason_codes = ["unique_minimum_structural_cost"]
    elif minimum_cost_pairs:
        selection_reason_codes = ["ambiguous_minimum_structural_cost"]
    else:
        selection_reason_codes = ["no_eligible_topology"]
    selected_agreement_policy_digest = None
    selected_operation_evidence_refs = []
    if selected and selected[2] is not None:
        selected_swarm = next(item for item in swarms if item["artifactRef"] == selected[2])
        selected_agreement_policy_digest = selected_swarm["workflowBindings"][
            (pattern, coordination_policy_ref)
        ]["agreementPolicySha256"]
    if selected:
        selected_operation_evidence_refs = sorted(
            operation_bindings[
                (selected[1], selected[2], pattern, coordination_policy_ref)
            ]["evidenceRefs"]
        )
    return {
        "kind": "agent-execution-topology-selection-decision/v1",
        "requestRevision": revision,
        "selectedMode": mode,
        "targetScope": target_scope,
        "topologyRequirement": topology_requirement,
        "routeDecisionSha256": requirement_decision["routeDecisionSha256"],
        "topologyRequirementDecisionSha256": _sha256(requirement_decision),
        "agenticArchitectureDecisionSha256": _sha256(agentic_architecture_decision),
        "workflowPatternId": pattern,
        "coordinationPolicyRef": coordination_policy_ref,
        "status": "selected" if selected else "hold",
        "selectedAgentArchitectureRef": selected[1] if selected else None,
        "selectedAgentSwarmRef": selected[2] if selected else None,
        "selectedAgentArchitecturePatternMatch": selected[3] if selected else None,
        "selectedAgentSwarmBindingPatternId": (
            pattern if selected and selected[2] is not None else None
        ),
        "selectedAgreementPolicySha256": selected_agreement_policy_digest,
        "operationQualificationSha256": _sha256(operation_qualification),
        "operationAdapterRef": operation_adapter_ref,
        "operationAdapterSha256": operation_adapter_sha256,
        "selectedOperationQualificationEvidenceRefs": selected_operation_evidence_refs,
        "requiredResponsibilityClasses": sorted(required_roles),
        "minimumCostEligiblePairCount": len(minimum_cost_pairs),
        "selectionReasonCodes": selection_reason_codes,
        "rejectedPairs": rejected_pairs,
        "authorityEffect": "none",
    }
