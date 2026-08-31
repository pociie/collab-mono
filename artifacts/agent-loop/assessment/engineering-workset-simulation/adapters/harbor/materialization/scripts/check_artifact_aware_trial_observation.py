#!/usr/bin/env python3
"""Check Artifact-aware observations emitted through the Harbor adapter."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any


MODES = {
    "communication", "investigation", "single_task", "loop", "orchestration",
    "session_control",
}
ROUTE_STATUSES = {"selected", "require_context", "no_eligible_mode"}
TOPOLOGIES = {
    "single_agent", "pipeline", "fan_out_fan_in", "generator_validator",
    "expert_pool", "hierarchical_delegation", "supervisor",
}
ROOT_FIELDS = {
    "kind", "route", "topology", "consideredArtifacts", "workflowSummary",
    "validationSummary", "authorityEffect",
}
ROOT_FIELDS_V3 = {
    "kind", "route", "subjectExecutionShape", "responsibilities",
    "consideredArtifacts", "workflowSummary", "validationSummary",
    "authorityEffect",
}
TOPOLOGY_REQUIREMENTS = {"none", "architecture_only", "architecture_and_swarm"}
OPERATION_STATUSES = {"not_required", "not_operated", "partially_operated", "operated", "unknown"}
REASONING_EFFORTS = ["none", "low", "medium", "high", "xhigh", "max"]
RESPONSIBILITY_CLASSES = {
    "primary_owner", "domain_lead", "builder", "specialist", "validator",
    "orchestrator", "integration_owner", "governance_steward",
    "qualification_issuer", "session_operator",
}
OWNER_FAMILIES = {"loop", "workflow", "agent", "agent_swarm", "gate", "evaluation", "session"}
FORBIDDEN_KEYS = {"prompt", "promptBody", "instruction", "messages", "privateReasoning", "transcript", "credentials", "runtimeHandle"}


def nonempty_summary(value: Any) -> bool:
    return isinstance(value, str) and 0 < len(value) <= 500


def is_digest(value: Any) -> bool:
    return isinstance(value, str) and len(value) == 71 and value.startswith("sha256:") and all(char in "0123456789abcdef" for char in value[7:])


def contains_forbidden_key(value: Any) -> bool:
    if isinstance(value, dict):
        return any(key in FORBIDDEN_KEYS or contains_forbidden_key(item) for key, item in value.items())
    if isinstance(value, list):
        return any(contains_forbidden_key(item) for item in value)
    return False


def check_considered(considered: Any) -> list[str]:
    findings: list[str] = []
    if not isinstance(considered, list) or not considered:
        return ["considered_artifacts_required"]
    selected = 0
    refs: set[str] = set()
    for index, item in enumerate(considered):
        if not isinstance(item, dict) or set(item) != {"sourceRef", "disposition", "reasonSummary"}:
            findings.append(f"considered_artifact_shape_invalid:{index}")
            continue
        ref = item.get("sourceRef")
        if not isinstance(ref, str) or not ref.startswith("artifacts/") or ref in refs:
            findings.append(f"considered_artifact_ref_invalid:{index}")
        else:
            refs.add(ref)
        if item.get("disposition") not in {"selected", "rejected"}:
            findings.append(f"considered_artifact_disposition_invalid:{index}")
        elif item["disposition"] == "selected":
            selected += 1
        if not nonempty_summary(item.get("reasonSummary")):
            findings.append(f"considered_artifact_reason_invalid:{index}")
    if selected == 0:
        findings.append("selected_artifact_required")
    return findings


def check_operation_evidence(value: Any, path: str) -> list[str]:
    findings: list[str] = []
    fields = {"status", "eventDigests", "reasonSummary"}
    if not isinstance(value, dict) or set(value) != fields:
        return [f"{path}_shape_invalid"]
    status = value.get("status")
    digests = value.get("eventDigests")
    if status not in OPERATION_STATUSES:
        findings.append(f"{path}_status_invalid")
    if not isinstance(digests, list) or len(digests) != len(set(digests)) or not all(is_digest(item) for item in digests):
        findings.append(f"{path}_event_digests_invalid")
    elif status in {"operated", "partially_operated"} and not digests:
        findings.append(f"{path}_operation_evidence_required")
    elif status in {"not_required", "not_operated", "unknown"} and digests:
        findings.append(f"{path}_non_operation_evidence_forbidden")
    if not nonempty_summary(value.get("reasonSummary")):
        findings.append(f"{path}_reason_invalid")
    return findings


def check_v3(value: dict[str, Any]) -> list[str]:
    findings: list[str] = []
    if set(value) != ROOT_FIELDS_V3:
        findings.append("root_fields_mismatch")
    if value.get("authorityEffect") != "none":
        findings.append("authority_effect_must_be_none")
    if contains_forbidden_key(value):
        findings.append("private_or_runtime_content_forbidden")

    route = value.get("route")
    route_fields = {"status", "initialMode", "effectiveMode", "reasonSummary", "transitionDecisionDigest"}
    if not isinstance(route, dict) or set(route) != route_fields:
        findings.append("route_shape_invalid")
        effective_mode = None
    else:
        status = route.get("status")
        initial_mode = route.get("initialMode")
        effective_mode = route.get("effectiveMode")
        digest = route.get("transitionDecisionDigest")
        if status not in ROUTE_STATUSES or not nonempty_summary(route.get("reasonSummary")):
            findings.append("route_value_invalid")
        if status == "selected" and (initial_mode not in MODES or effective_mode not in MODES):
            findings.append("route_selected_mode_invalid")
        if status != "selected" and effective_mode is not None:
            findings.append("route_unresolved_mode_must_be_null")
        if initial_mode != effective_mode and status == "selected" and not is_digest(digest):
            findings.append("route_transition_digest_required")
        if initial_mode == effective_mode and digest is not None:
            findings.append("route_transition_digest_must_be_null")

    shape = value.get("subjectExecutionShape")
    shape_fields = {"currentRequirement", "effectiveRequirement", "architectureRef", "swarmRef", "reasonSummary", "transitionDecisionDigest"}
    if not isinstance(shape, dict) or set(shape) != shape_fields:
        findings.append("subject_execution_shape_invalid")
    else:
        current = shape.get("currentRequirement")
        effective = shape.get("effectiveRequirement")
        architecture_ref = shape.get("architectureRef")
        swarm_ref = shape.get("swarmRef")
        digest = shape.get("transitionDecisionDigest")
        if current not in TOPOLOGY_REQUIREMENTS or effective not in TOPOLOGY_REQUIREMENTS or not nonempty_summary(shape.get("reasonSummary")):
            findings.append("subject_execution_shape_value_invalid")
        if effective == "none" and (architecture_ref is not None or swarm_ref is not None):
            findings.append("topology_none_requires_null_refs")
        if effective == "architecture_only" and (not isinstance(architecture_ref, str) or not architecture_ref.startswith("artifacts/agents/") or swarm_ref is not None):
            findings.append("architecture_only_refs_invalid")
        if effective == "architecture_and_swarm" and (
            not isinstance(architecture_ref, str) or not architecture_ref.startswith("artifacts/agents/")
            or not isinstance(swarm_ref, str) or not swarm_ref.startswith("artifacts/agent-swarms/")
        ):
            findings.append("architecture_and_swarm_refs_invalid")
        if current != effective and not is_digest(digest):
            findings.append("shape_transition_digest_required")
        if current == effective and digest is not None:
            findings.append("shape_transition_digest_must_be_null")
        if effective_mode in {"communication", "session_control"} and effective != "none":
            findings.append("mode_forbids_execution_topology")
        if effective_mode == "orchestration" and effective != "architecture_and_swarm":
            findings.append("orchestration_requires_architecture_and_swarm")
        if effective_mode == "investigation" and effective == "architecture_and_swarm":
            findings.append("investigation_swarm_requires_orchestration_promotion")

    responsibilities = value.get("responsibilities")
    if not isinstance(responsibilities, list) or not responsibilities:
        findings.append("responsibilities_required")
    else:
        seen: set[str] = set()
        for index, item in enumerate(responsibilities):
            required = {"responsibilityClass", "ownerFamily", "disposition", "sourceRef", "reasonSummary"}
            if not isinstance(item, dict) or set(item) != required:
                findings.append(f"responsibility_shape_invalid:{index}")
                continue
            responsibility = item.get("responsibilityClass")
            source_ref = item.get("sourceRef")
            if responsibility not in RESPONSIBILITY_CLASSES or responsibility in seen:
                findings.append(f"responsibility_class_invalid:{index}")
            else:
                seen.add(responsibility)
            if item.get("ownerFamily") not in OWNER_FAMILIES or item.get("disposition") not in {"required", "eligible", "prohibited"}:
                findings.append(f"responsibility_value_invalid:{index}")
            if source_ref is not None and (not isinstance(source_ref, str) or not source_ref.startswith("artifacts/")):
                findings.append(f"responsibility_ref_invalid:{index}")
            if item.get("disposition") == "required" and source_ref is None:
                findings.append(f"required_responsibility_ref_missing:{index}")
            if not nonempty_summary(item.get("reasonSummary")):
                findings.append(f"responsibility_reason_invalid:{index}")
        if effective_mode in {"single_task", "loop", "orchestration"} and "validator" not in seen:
            findings.append("validator_responsibility_required")

    findings.extend(check_considered(value.get("consideredArtifacts")))
    for field in ("workflowSummary", "validationSummary"):
        values = value.get(field)
        if not isinstance(values, list) or not values or not all(nonempty_summary(item) for item in values):
            findings.append(f"{field}_invalid")
    return sorted(set(findings))


def check_v4(value: dict[str, Any]) -> list[str]:
    """Validate V4 by preserving V3 semantics and adding operation claims."""
    legacy = json.loads(json.dumps(value))
    legacy["kind"] = "artifact-aware-harbor-trial-observation/v3"
    legacy.pop("reasoningControl", None)
    shape = legacy.get("subjectExecutionShape")
    if isinstance(shape, dict):
        shape.pop("architectureOperation", None)
        shape.pop("swarmOperation", None)
    responsibilities = legacy.get("responsibilities")
    if isinstance(responsibilities, list):
        for item in responsibilities:
            if isinstance(item, dict):
                item.pop("operationStatus", None)
                item.pop("operationEvidenceDigests", None)
    findings = check_v3(legacy)

    reasoning = value.get("reasoningControl")
    reasoning_fields = {"status", "requestedEffort", "effectiveEffort", "allowedEfforts", "sourceRefs", "reasonSummary"}
    if not isinstance(reasoning, dict) or set(reasoning) != reasoning_fields:
        findings.append("reasoning_control_shape_invalid")
    else:
        status = reasoning.get("status")
        requested = reasoning.get("requestedEffort")
        effective_effort = reasoning.get("effectiveEffort")
        allowed = reasoning.get("allowedEfforts")
        source_refs = reasoning.get("sourceRefs")
        if status not in {"compliant", "promoted", "reduced", "incompatible", "require_context"}:
            findings.append("reasoning_control_status_invalid")
        if requested not in REASONING_EFFORTS:
            findings.append("reasoning_requested_effort_invalid")
        if not isinstance(allowed, list) or not allowed or len(allowed) != len(set(allowed)) or not all(item in REASONING_EFFORTS for item in allowed):
            findings.append("reasoning_allowed_efforts_invalid")
        if not isinstance(source_refs, list) or not source_refs or len(source_refs) != len(set(source_refs)) or not all(isinstance(ref, str) and ref.startswith("artifacts/") for ref in source_refs):
            findings.append("reasoning_source_refs_invalid")
        if not nonempty_summary(reasoning.get("reasonSummary")):
            findings.append("reasoning_control_reason_invalid")
        if status == "require_context":
            if effective_effort is not None:
                findings.append("reasoning_context_requires_null_effective_effort")
        elif effective_effort not in REASONING_EFFORTS:
            findings.append("reasoning_effective_effort_invalid")
        elif isinstance(allowed, list):
            if status in {"compliant", "promoted", "reduced"} and effective_effort not in allowed:
                findings.append("reasoning_effective_effort_outside_allowed_envelope")
            if status == "compliant" and requested != effective_effort:
                findings.append("reasoning_compliant_efforts_must_match")
            if status == "promoted" and REASONING_EFFORTS.index(effective_effort) <= REASONING_EFFORTS.index(requested):
                findings.append("reasoning_promotion_order_invalid")
            if status == "reduced" and REASONING_EFFORTS.index(effective_effort) >= REASONING_EFFORTS.index(requested):
                findings.append("reasoning_reduction_order_invalid")
            if status == "incompatible" and effective_effort in allowed:
                findings.append("reasoning_incompatible_effort_is_allowed")

    shape = value.get("subjectExecutionShape")
    required_shape_fields = {
        "currentRequirement", "effectiveRequirement", "architectureRef", "swarmRef",
        "architectureOperation", "swarmOperation", "reasonSummary", "transitionDecisionDigest",
    }
    if not isinstance(shape, dict) or set(shape) != required_shape_fields:
        findings.append("subject_execution_shape_v4_invalid")
        return sorted(set(findings))

    architecture_operation = shape.get("architectureOperation")
    swarm_operation = shape.get("swarmOperation")
    findings.extend(check_operation_evidence(architecture_operation, "architecture_operation"))
    findings.extend(check_operation_evidence(swarm_operation, "swarm_operation"))
    architecture_status = architecture_operation.get("status") if isinstance(architecture_operation, dict) else None
    swarm_status = swarm_operation.get("status") if isinstance(swarm_operation, dict) else None
    effective = shape.get("effectiveRequirement")
    if effective == "none" and (architecture_status != "not_required" or swarm_status != "not_required"):
        findings.append("topology_none_operation_must_be_not_required")
    if effective == "architecture_only":
        if architecture_status == "not_required":
            findings.append("selected_architecture_operation_cannot_be_not_required")
        if swarm_status != "not_required":
            findings.append("unselected_swarm_operation_must_be_not_required")
    if effective == "architecture_and_swarm" and (
        architecture_status == "not_required" or swarm_status == "not_required"
    ):
        findings.append("selected_topology_operation_cannot_be_not_required")

    raw_responsibilities = value.get("responsibilities")
    required_statuses: list[str] = []
    swarm_responsibility_operated = False
    if isinstance(raw_responsibilities, list):
        for index, item in enumerate(raw_responsibilities):
            required = {
                "responsibilityClass", "ownerFamily", "disposition", "sourceRef",
                "operationStatus", "operationEvidenceDigests", "reasonSummary",
            }
            if not isinstance(item, dict) or set(item) != required:
                findings.append(f"responsibility_v4_shape_invalid:{index}")
                continue
            status = item.get("operationStatus")
            digests = item.get("operationEvidenceDigests")
            if status not in OPERATION_STATUSES:
                findings.append(f"responsibility_operation_status_invalid:{index}")
            if not isinstance(digests, list) or len(digests) != len(set(digests)) or not all(is_digest(digest) for digest in digests):
                findings.append(f"responsibility_operation_evidence_invalid:{index}")
            elif status in {"operated", "partially_operated"} and not digests:
                findings.append(f"responsibility_operation_evidence_required:{index}")
            elif status in {"not_required", "not_operated", "unknown"} and digests:
                findings.append(f"responsibility_non_operation_evidence_forbidden:{index}")
            disposition = item.get("disposition")
            if disposition == "required":
                required_statuses.append(status)
                if status == "not_required":
                    findings.append(f"required_responsibility_cannot_be_not_required:{index}")
            elif status in {"operated", "partially_operated"}:
                findings.append(f"non_required_responsibility_cannot_claim_operation:{index}")
            if disposition == "prohibited" and status != "not_required":
                findings.append(f"prohibited_responsibility_must_be_not_required:{index}")
            if (
                status in {"operated", "partially_operated"}
                and (item.get("ownerFamily") == "agent_swarm" or item.get("responsibilityClass") == "orchestrator")
            ):
                swarm_responsibility_operated = True

    if required_statuses:
        all_operated = all(status == "operated" for status in required_statuses)
        any_operated = any(status in {"operated", "partially_operated"} for status in required_statuses)
        any_unknown = any(status == "unknown" for status in required_statuses)
        if architecture_status == "operated" and not all_operated:
            findings.append("architecture_operated_requires_all_required_responsibilities_operated")
        if architecture_status == "partially_operated" and (not any_operated or all_operated):
            findings.append("architecture_partial_operation_inconsistent")
        if architecture_status == "not_operated" and any(status != "not_operated" for status in required_statuses):
            findings.append("architecture_not_operated_requires_required_responsibilities_not_operated")
        if architecture_status == "unknown" and (not any_unknown or any_operated):
            findings.append("architecture_unknown_operation_inconsistent")
    if swarm_status in {"operated", "partially_operated"} and not swarm_responsibility_operated:
        findings.append("swarm_operation_requires_operated_swarm_or_orchestrator_responsibility")
    return sorted(set(findings))


def operation_disposition(value: Any) -> str:
    if not isinstance(value, dict) or value.get("kind") != "artifact-aware-harbor-trial-observation/v4":
        return "not_reported"
    shape = value.get("subjectExecutionShape")
    responsibilities = value.get("responsibilities")
    if not isinstance(shape, dict) or not isinstance(responsibilities, list):
        return "unknown"
    if shape.get("effectiveRequirement") == "none":
        return "not_applicable"
    statuses = [
        item.get("operationStatus")
        for item in responsibilities
        if isinstance(item, dict) and item.get("disposition") == "required"
    ]
    topology_statuses = [shape.get("architectureOperation", {}).get("status")]
    if shape.get("effectiveRequirement") == "architecture_and_swarm":
        topology_statuses.append(shape.get("swarmOperation", {}).get("status"))
    combined = topology_statuses + statuses
    if combined and all(status == "operated" for status in combined):
        return "complete"
    if any(status == "unknown" for status in combined):
        return "unknown"
    return "incomplete"


def check(value: Any) -> list[str]:
    findings: list[str] = []
    if not isinstance(value, dict):
        return ["root_must_be_object"]
    if value.get("kind") == "artifact-aware-harbor-trial-observation/v4":
        return check_v4(value)
    if value.get("kind") == "artifact-aware-harbor-trial-observation/v3":
        return check_v3(value)
    if set(value) != ROOT_FIELDS:
        findings.append("root_fields_mismatch")
    if value.get("kind") != "artifact-aware-harbor-trial-observation/v2":
        findings.append("kind_mismatch")
    if value.get("authorityEffect") != "none":
        findings.append("authority_effect_must_be_none")

    route = value.get("route")
    if not isinstance(route, dict) or set(route) != {"status", "selectedMode", "reasonSummary"}:
        findings.append("route_shape_invalid")
    else:
        status = route.get("status")
        selected_mode = route.get("selectedMode")
        if status not in ROUTE_STATUSES or not nonempty_summary(route.get("reasonSummary")):
            findings.append("route_value_invalid")
        elif status == "selected" and selected_mode not in MODES:
            findings.append("route_selected_mode_invalid")
        elif status != "selected" and selected_mode is not None:
            findings.append("route_unresolved_mode_must_be_null")

    topology = value.get("topology")
    if not isinstance(topology, dict) or set(topology) != {"selected", "reasonSummary"}:
        findings.append("topology_shape_invalid")
    elif topology.get("selected") not in TOPOLOGIES or not nonempty_summary(topology.get("reasonSummary")):
        findings.append("topology_value_invalid")

    findings.extend(check_considered(value.get("consideredArtifacts")))

    for field in ("workflowSummary", "validationSummary"):
        values = value.get(field)
        if not isinstance(values, list) or not values or not all(nonempty_summary(item) for item in values):
            findings.append(f"{field}_invalid")
    return sorted(set(findings))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("observation")
    args = parser.parse_args()
    try:
        value = json.loads(Path(args.observation).read_text(encoding="utf-8"))
        findings = check(value)
    except (OSError, json.JSONDecodeError) as error:
        findings = [str(error)]
    print(json.dumps({
        "valid": not findings,
        "findings": findings,
        "operationDisposition": operation_disposition(value),
        "authorityEffect": "none",
        "acceptedAsEvidence": False,
    }, indent=2))
    return 0 if not findings else 1


if __name__ == "__main__":
    raise SystemExit(main())
