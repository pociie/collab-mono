#!/usr/bin/env python3
"""Validate the small phase Workflow composition manifest."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path, PurePosixPath
from typing import Any


EXAMPLE = Path(
    "artifacts/workflows/spec/phase-workflow-composition/"
    "examples/phase-workflow-composition.example.json"
)
STABLE_ID = re.compile(r"^[a-z][a-z0-9._:-]{2,127}$")
REF_LISTS = (
    "gateBindingRefs",
    "contractRefs",
    "checkerRefs",
    "runtimeEvidenceContractRefs",
)
FORBIDDEN_KEYS = {"prompt", "command", "credential", "secret", "runtimeHandle", "assignment"}
ROOT_KEYS = {
    "kind", "schemaVersion", "status", "authorityEffect", "compositionRef",
    "phaseRef", "requirementRefs", "primaryLoopRef", "loopLocalWorkflowRef",
    "workflowPatternBinding", "agentBinding", "gateBindingRefs",
    "capabilityBindings", "contractRefs", "checkerRefs",
    "runtimeEvidenceContractRefs", "phaseRealizationContractRef",
    "executionBindingRef", "deliveryAdapterRef", "convergenceContractRef",
    "limitations",
}


def portable_ref(value: Any) -> bool:
    if not isinstance(value, str) or not value or value.startswith("/") or "\\" in value:
        return False
    path = PurePosixPath(value)
    return ".." not in path.parts and path.as_posix() == value


def scan_forbidden(value: Any, path: str = "$") -> list[str]:
    findings: list[str] = []
    if isinstance(value, dict):
        for key, item in value.items():
            if key in FORBIDDEN_KEYS:
                findings.append(f"forbidden_key:{path}.{key}")
            findings.extend(scan_forbidden(item, f"{path}.{key}"))
    elif isinstance(value, list):
        for index, item in enumerate(value):
            findings.extend(scan_forbidden(item, f"{path}[{index}]"))
    elif isinstance(value, str) and value.startswith(("/Users/", "/home/", "/root/", "file://")):
        findings.append(f"private_or_absolute_ref:{path}")
    return findings


def validate(manifest: dict[str, Any], repo: Path) -> list[str]:
    findings = scan_forbidden(manifest)
    if set(manifest) != ROOT_KEYS:
        findings.append("root_shape")
    expected_header = {
        "kind": "phase-workflow-composition/v1",
        "schemaVersion": 1,
        "status": "report_only",
        "authorityEffect": "none",
    }
    for key, expected in expected_header.items():
        if manifest.get(key) != expected:
            findings.append(f"header:{key}")

    for key in ("compositionRef", "phaseRef"):
        if not isinstance(manifest.get(key), str) or not STABLE_ID.fullmatch(manifest[key]):
            findings.append(f"stable_id:{key}")
    requirements = manifest.get("requirementRefs")
    if not isinstance(requirements, list) or not requirements or requirements != sorted(set(requirements)):
        findings.append("requirement_refs")
    elif not all(isinstance(item, str) and STABLE_ID.fullmatch(item) for item in requirements):
        findings.append("requirement_ref_identity")

    repository_refs: list[tuple[str, Any]] = []
    for key in (
        "primaryLoopRef",
        "loopLocalWorkflowRef",
        "phaseRealizationContractRef",
        "executionBindingRef",
        "deliveryAdapterRef",
        "convergenceContractRef",
    ):
        repository_refs.append((key, manifest.get(key)))
    pattern = manifest.get("workflowPatternBinding")
    if not isinstance(pattern, dict):
        findings.append("workflow_pattern_binding")
    else:
        if set(pattern) != {"registryRef", "primaryPattern", "nestedPatterns"}:
            findings.append("workflow_pattern_binding_shape")
        repository_refs.append(("workflowPatternBinding.registryRef", pattern.get("registryRef")))
        allowed_patterns = {
            "pipeline", "fan_out_fan_in", "expert_pool", "generator_validator",
            "supervisor", "hierarchical_delegation",
        }
        if pattern.get("primaryPattern") not in allowed_patterns:
            findings.append("primary_pattern")
        nested = pattern.get("nestedPatterns")
        if not isinstance(nested, list) or nested != sorted(set(nested)) or not set(nested).issubset(allowed_patterns):
            findings.append("nested_patterns")

    agents = manifest.get("agentBinding")
    if not isinstance(agents, dict):
        findings.append("agent_binding")
    else:
        if set(agents) != {"architectureRef", "profileRefs", "dynamicAgentContractRefs"}:
            findings.append("agent_binding_shape")
        repository_refs.append(("agentBinding.architectureRef", agents.get("architectureRef")))
        profiles = agents.get("profileRefs")
        dynamic = agents.get("dynamicAgentContractRefs")
        if not isinstance(profiles, list) or not isinstance(dynamic, list) or not profiles + dynamic:
            findings.append("agent_profile_or_dynamic_required")
        else:
            if profiles != sorted(set(profiles)) or dynamic != sorted(set(dynamic)):
                findings.append("agent_refs_unique_sorted")
            for index, ref in enumerate(profiles):
                repository_refs.append((f"agentBinding.profileRefs[{index}]", ref))
            for index, ref in enumerate(dynamic):
                repository_refs.append((f"agentBinding.dynamicAgentContractRefs[{index}]", ref))

    for key in REF_LISTS:
        values = manifest.get(key)
        if not isinstance(values, list) or not values or values != sorted(set(values)):
            findings.append(f"reference_list:{key}")
        else:
            for index, ref in enumerate(values):
                repository_refs.append((f"{key}[{index}]", ref))

    capabilities = manifest.get("capabilityBindings")
    if not isinstance(capabilities, list):
        findings.append("capability_bindings")
    else:
        for index, binding in enumerate(capabilities):
            if not isinstance(binding, dict):
                findings.append(f"capability_shape:{index}")
                continue
            if set(binding) != {
                "kind", "capabilityRef", "applicationPortRef", "qualificationRef",
                "effectClass", "fallback", "failurePolicy",
            }:
                findings.append(f"capability_keys:{index}")
            if binding.get("kind") not in {"skill", "tool", "mcp", "external_capability"}:
                findings.append(f"capability_kind:{index}")
            for key in ("capabilityRef", "applicationPortRef", "qualificationRef"):
                repository_refs.append((f"capabilityBindings[{index}].{key}", binding.get(key)))
            if binding.get("effectClass") not in {"none", "read", "write", "external"}:
                findings.append(f"capability_effect:{index}")
            if binding.get("fallback") not in {"stop", "ask_owner", "qualified_alternative"}:
                findings.append(f"capability_fallback:{index}")
            if binding.get("failurePolicy") not in {"fail_closed", "degrade_report_only"}:
                findings.append(f"capability_failure:{index}")

    for path, ref in repository_refs:
        if not portable_ref(ref):
            findings.append(f"repository_ref:{path}")
        elif not (repo / ref).is_file():
            findings.append(f"missing_ref:{path}")

    limitations = manifest.get("limitations")
    if not isinstance(limitations, list) or not limitations:
        findings.append("limitations")
    return sorted(set(findings))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo-root", default=".")
    parser.add_argument("--input", default=str(EXAMPLE))
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    repo = Path(args.repo_root).resolve()
    path = Path(args.input)
    if not path.is_absolute():
        path = repo / path
    try:
        manifest = json.loads(path.read_text(encoding="utf-8"))
        findings = validate(manifest, repo)
    except (OSError, json.JSONDecodeError) as error:
        findings = [f"input_error:{error}"]
    result = {"valid": not findings, "findings": findings, "authorityEffect": "none"}
    if args.json:
        print(json.dumps(result, indent=2))
    elif findings:
        for finding in findings:
            print(f"ERROR {finding}")
    else:
        print("OK phase Workflow composition")
    return 0 if not findings else 1


if __name__ == "__main__":
    raise SystemExit(main())
