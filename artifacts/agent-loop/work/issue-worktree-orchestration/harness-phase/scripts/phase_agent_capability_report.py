#!/usr/bin/env python3
"""Generate a report-only harness phase agent capability binding report.

This script checks whether a phase candidate describes agent role and
capability binding without selecting concrete agent implementations.

It is advisory evidence only. It must not become a hard gate unless the harness
loop package is hardened through the documented lifecycle process.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[5]
DEFAULT_VOCABULARY = ROOT / "artifacts" / "loop-architecture" / "package" / "harness-phase-contract" / "vocabularies" / "phase-agent-capability-vocabulary.json"


def load_json(path: Path) -> dict[str, Any]:
    with path.open(encoding="utf-8") as file:
        data = json.load(file)
    if not isinstance(data, dict):
        raise ValueError(f"expected object JSON: {path}")
    return data


def as_list(data: dict[str, Any], key: str) -> list[Any]:
    value = data.get(key, [])
    return value if isinstance(value, list) else []


def nested_dict(data: dict[str, Any], key: str) -> dict[str, Any]:
    value = data.get(key, {})
    return value if isinstance(value, dict) else {}


def role_catalog(vocabulary: dict[str, Any]) -> set[str]:
    return {
        str(role["id"])
        for role in as_list(vocabulary, "roleCatalog")
        if isinstance(role, dict) and role.get("id")
    }


def capability_shape(vocabulary: dict[str, Any]) -> dict[str, Any]:
    return nested_dict(vocabulary, "capabilityRequirementShape")


def role_requirements(candidate: dict[str, Any]) -> list[dict[str, Any]]:
    return [
        role
        for role in as_list(candidate, "agentRoleRequirements")
        if isinstance(role, dict)
    ]


def non_empty(data: dict[str, Any], key: str) -> bool:
    value = data.get(key)
    return value not in ("", [], {}, None)


def finding(identifier: str, reason: str) -> dict[str, str]:
    return {"id": identifier, "reason": reason}


def has_disallowed_concrete_binding(role: dict[str, Any], vocabulary: dict[str, Any]) -> str | None:
    for field in as_list(capability_shape(vocabulary), "disallowedConcreteBindingFields"):
        field_name = str(field)
        if field_name in role and role[field_name] not in ("", [], {}, None):
            return field_name
    return None


def validate_tool_grants(role: dict[str, Any], vocabulary: dict[str, Any], role_label: str) -> list[dict[str, str]]:
    result: list[dict[str, str]] = []
    policy = nested_dict(vocabulary, "toolGrantPolicy")
    grant_values = {str(value) for value in as_list(policy, "grantValues")}
    required_fields = [str(field) for field in as_list(policy, "requiredFields")]
    for index, grant in enumerate(as_list(role, "toolGrants")):
        if not isinstance(grant, dict):
            continue
        for field in required_fields:
            if not non_empty(grant, field):
                result.append(finding(
                    "missing_tool_grant_field",
                    f"{role_label} tool grant {index} is missing required field: {field}.",
                ))
        grant_value = str(grant.get("grant", ""))
        if grant_value and grant_value not in grant_values:
            result.append(finding(
                "unknown_tool_grant",
                f"{role_label} tool grant {index} uses unknown grant value: {grant_value}.",
            ))
    return result


def validate_hook_bindings(role: dict[str, Any], vocabulary: dict[str, Any], role_label: str) -> list[dict[str, str]]:
    result: list[dict[str, str]] = []
    policy = nested_dict(vocabulary, "hookBindingPolicy")
    timing_values = {str(value) for value in as_list(policy, "timingValues")}
    required_fields = [str(field) for field in as_list(policy, "requiredFields")]
    for index, binding in enumerate(as_list(role, "hookBindings")):
        if not isinstance(binding, dict):
            continue
        for field in required_fields:
            if not non_empty(binding, field):
                result.append(finding(
                    "missing_hook_field",
                    f"{role_label} hook binding {index} is missing required field: {field}.",
                ))
        timing = str(binding.get("timing", ""))
        if timing and timing not in timing_values:
            result.append(finding(
                "unknown_hook_timing",
                f"{role_label} hook binding {index} uses unknown timing: {timing}.",
            ))
    return result


def validate_skill_bindings(role: dict[str, Any], vocabulary: dict[str, Any], role_label: str) -> list[dict[str, str]]:
    result: list[dict[str, str]] = []
    policy = nested_dict(vocabulary, "skillBindingPolicy")
    required_fields = [str(field) for field in as_list(policy, "requiredFields")]
    for index, binding in enumerate(as_list(role, "skillBindings")):
        if not isinstance(binding, dict):
            continue
        for field in required_fields:
            if not non_empty(binding, field):
                result.append(finding(
                    "missing_skill_field",
                    f"{role_label} skill binding {index} is missing required field: {field}.",
                ))
    return result


def findings(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> list[dict[str, str]]:
    result: list[dict[str, str]] = []
    known_roles = role_catalog(vocabulary)
    required_role_fields = [str(field) for field in as_list(capability_shape(vocabulary), "requiredRoleFields")]
    roles = role_requirements(candidate)
    if not roles:
        return [finding("missing_role_requirements", "No agent role requirements were provided.")]

    for index, role in enumerate(roles):
        role_id = str(role.get("role", f"index-{index}"))
        role_label = f"role {index} ({role_id})"
        if role_id not in known_roles:
            result.append(finding("unknown_role", f"{role_label} is not in the role catalog."))
        for field in required_role_fields:
            if not non_empty(role, field):
                result.append(finding(
                    "missing_role_field",
                    f"{role_label} is missing required field: {field}.",
                ))
        concrete_field = has_disallowed_concrete_binding(role, vocabulary)
        if concrete_field:
            result.append(finding(
                "concrete_agent_binding",
                f"{role_label} includes concrete binding field: {concrete_field}.",
            ))
        result.extend(validate_skill_bindings(role, vocabulary, role_label))
        result.extend(validate_tool_grants(role, vocabulary, role_label))
        result.extend(validate_hook_bindings(role, vocabulary, role_label))
    return result


def coverage(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> dict[str, Any]:
    roles = role_requirements(candidate)
    used_roles = {str(role.get("role")) for role in roles if role.get("role")}
    skill_binding_count = 0
    tool_grant_count = 0
    hook_binding_count = 0
    required_capability_count = 0
    forbidden_capability_count = 0
    for role in roles:
        skill_binding_count += len(as_list(role, "skillBindings"))
        tool_grant_count += len(as_list(role, "toolGrants"))
        hook_binding_count += len(as_list(role, "hookBindings"))
        required_capability_count += len(as_list(role, "requiredCapabilities"))
        forbidden_capability_count += len(as_list(role, "forbiddenCapabilities"))
    return {
        "roleRequirementCount": len(roles),
        "knownRoleCount": len(role_catalog(vocabulary)),
        "usedRoles": sorted(used_roles),
        "requiredCapabilityCount": required_capability_count,
        "forbiddenCapabilityCount": forbidden_capability_count,
        "skillBindingCount": skill_binding_count,
        "toolGrantCount": tool_grant_count,
        "hookBindingCount": hook_binding_count,
    }


def report(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> dict[str, Any]:
    capability_findings = findings(candidate, vocabulary)
    return {
        "phaseId": candidate.get("phaseId", "unknown"),
        "phaseName": candidate.get("phaseName", "Unknown Phase"),
        "status": vocabulary.get("status", "report_only"),
        "owner": candidate.get("candidateOwner", "unknown"),
        "coverage": coverage(candidate, vocabulary),
        "findings": capability_findings,
        "acceptedAsEvidence": len(capability_findings) == 0,
        "recommendedNextAction": (
            "Use this agent capability binding report as advisory evidence; do not treat it as a hard gate."
        ),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidate", type=Path, help="Phase agent capability binding JSON input.")
    parser.add_argument(
        "--vocabulary",
        type=Path,
        default=DEFAULT_VOCABULARY,
        help="Agent capability vocabulary JSON. Defaults to artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-agent-capability-vocabulary.json.",
    )
    parser.add_argument("--pretty", action="store_true", help="Pretty-print the report JSON.")
    args = parser.parse_args()

    candidate = load_json(args.candidate)
    vocabulary = load_json(args.vocabulary)
    output = report(candidate, vocabulary)
    print(json.dumps(output, ensure_ascii=False, indent=2 if args.pretty else None))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
