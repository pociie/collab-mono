#!/usr/bin/env python3
"""Validate task-relative Artifact Plugin capability resolution evidence."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
from typing import Any


REPOSITORY_ROOT = Path(__file__).resolve().parents[5]
CAPABILITY_FIELDS = {
    "skills": "skill",
    "tools": "tool",
    "mcpServers": "mcp",
    "apps": "app",
}
SENSITIVE_KEYS = {
    "prompt",
    "promptBody",
    "messages",
    "privateReasoning",
    "credentials",
    "runtimeHandle",
    "sessionHandle",
    "transcript",
}


def canonical_digest(record: Any, omitted_key: str) -> str:
    payload = {key: value for key, value in record.items() if key != omitted_key}
    encoded = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return f"sha256:{hashlib.sha256(encoded).hexdigest()}"


def portable_ref(value: Any) -> bool:
    return (
        isinstance(value, str)
        and bool(value)
        and not value.startswith(("/", "~", "file:"))
        and "\\" not in value
        and not any(part in {".", ".."} for part in value.split("/"))
    )


def ref_file(value: str) -> str:
    return value.split("#", 1)[0]


def read_json(path: Path) -> dict[str, Any] | None:
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None
    return value if isinstance(value, dict) else None


def capability_map(descriptor: dict[str, Any]) -> dict[str, dict[str, Any]]:
    result: dict[str, dict[str, Any]] = {}
    for field, kind in CAPABILITY_FIELDS.items():
        for capability in descriptor.get("capabilities", {}).get(field, []):
            if isinstance(capability, dict) and isinstance(capability.get("id"), str):
                result[f"{kind}:{capability['id']}"] = {"kind": kind, **capability}
    return result


def inspect_sensitive(value: Any, pointer: str = "$") -> list[str]:
    issues: list[str] = []
    if isinstance(value, list):
        for index, item in enumerate(value):
            issues.extend(inspect_sensitive(item, f"{pointer}[{index}]"))
    elif isinstance(value, dict):
        for key, item in value.items():
            if key in SENSITIVE_KEYS:
                issues.append(f"sensitive_field:{pointer}.{key}")
            issues.extend(inspect_sensitive(item, f"{pointer}.{key}"))
    return issues


def validate_request(request: dict[str, Any]) -> list[str]:
    issues: list[str] = []
    if request.get("kind") != "plugin-capability-resolution-request/v1":
        issues.append("request_kind_invalid")
    if request.get("schemaVersion") != 1:
        issues.append("request_schema_version_invalid")
    if request.get("pluginsRootRef") != "artifacts/plugins":
        issues.append("plugins_root_invalid")
    if request.get("requestDigest") != canonical_digest(request, "requestDigest"):
        issues.append("request_digest_mismatch")
    if not str(request.get("workingMemoryBindingRef", "")).startswith(".collab/memory/"):
        issues.append("working_memory_binding_invalid")

    intent = request.get("selectionIntent")
    exact = request.get("exactPlugin")
    requirement = request.get("workRequirement", {})
    if intent == "exact_package" and not isinstance(exact, dict):
        issues.append("exact_package_missing")
    if intent != "exact_package" and exact is not None:
        issues.append("unexpected_exact_package")
    if isinstance(exact, dict):
        plugin_id = exact.get("pluginId")
        if exact.get("packageRef") != f"artifacts/plugins/{plugin_id}":
            issues.append("exact_package_ref_mismatch")
    if intent == "exact_package" and not requirement.get("packagingRequired"):
        issues.append("exact_package_without_packaging_need")
    if requirement.get("nativeCapabilityRef") is not None and not portable_ref(
        requirement.get("nativeCapabilityRef")
    ):
        issues.append("native_capability_ref_invalid")

    constraints = request.get("constraints", {})
    if not isinstance(constraints.get("maxFrontMatterReads"), int) or constraints.get(
        "maxFrontMatterReads", 0
    ) < 1:
        issues.append("frontmatter_budget_invalid")
    if not isinstance(constraints.get("maxDescriptorReads"), int) or constraints.get(
        "maxDescriptorReads", 0
    ) < 1:
        issues.append("descriptor_budget_invalid")
    issues.extend(inspect_sensitive(request))
    return sorted(set(issues))


def validate_result(
    request: dict[str, Any],
    result: dict[str, Any],
    repository_root: Path = REPOSITORY_ROOT,
) -> list[str]:
    issues: list[str] = []
    if result.get("kind") != "plugin-capability-resolution/v1":
        issues.append("result_kind_invalid")
    if result.get("schemaVersion") != 1:
        issues.append("result_schema_version_invalid")
    if result.get("requestId") != request.get("requestId"):
        issues.append("request_result_identity_mismatch")
    if result.get("digest") != canonical_digest(result, "digest"):
        issues.append("result_digest_mismatch")
    if result.get("authorityEffect") != "none":
        issues.append("authority_effect_invalid")

    discovery = result.get("discovery", {})
    frontmatter_refs = discovery.get("frontMatterRefs", [])
    descriptor_refs = discovery.get("disclosedDescriptorRefs", [])
    budget = discovery.get("budget", {})
    if budget.get("frontMatterReadCount") != len(frontmatter_refs):
        issues.append("frontmatter_read_count_mismatch")
    if budget.get("descriptorReadCount") != len(descriptor_refs):
        issues.append("descriptor_read_count_mismatch")
    constraints = request.get("constraints", {})
    if len(frontmatter_refs) > constraints.get("maxFrontMatterReads", -1):
        issues.append("frontmatter_budget_exceeded")
    if len(descriptor_refs) > constraints.get("maxDescriptorReads", -1):
        issues.append("descriptor_budget_exceeded")
    for ref in frontmatter_refs:
        if not portable_ref(ref) or not ref.startswith("artifacts/plugins/") or not ref.endswith(
            "/plugin.md"
        ):
            issues.append(f"frontmatter_ref_invalid:{ref}")
    for ref in descriptor_refs:
        if not portable_ref(ref) or not ref.startswith("artifacts/plugins/") or not ref.endswith(
            "/artifact-plugin.json"
        ):
            issues.append(f"descriptor_ref_invalid:{ref}")

    selection = result.get("selection")
    disposition = result.get("dependencyDisposition")
    if disposition in {"required_plugin", "discoverable_plugin"} and not isinstance(selection, dict):
        issues.append("selected_disposition_without_selection")
    if disposition in {"native_capability_direct", "not_required"}:
        if selection is not None:
            issues.append("non_plugin_disposition_with_selection")
        if descriptor_refs:
            issues.append("non_plugin_disposition_disclosed_descriptor")

    if isinstance(selection, dict):
        plugin_id = selection.get("pluginId")
        package_ref = selection.get("packageRef")
        if package_ref != f"artifacts/plugins/{plugin_id}":
            issues.append("selected_package_ref_mismatch")
        descriptor_ref = f"{package_ref}/artifact-plugin.json"
        if descriptor_ref not in descriptor_refs:
            issues.append("selected_descriptor_not_disclosed")
        descriptor = read_json(repository_root / descriptor_ref)
        if descriptor is None:
            issues.append("selected_descriptor_missing")
        else:
            if descriptor.get("id") != plugin_id:
                issues.append("selected_plugin_id_mismatch")
            if descriptor.get("version") != selection.get("version"):
                issues.append("selected_plugin_version_mismatch")
            expected_rubric = descriptor.get("qualification", {}).get("rubricRef")
            if selection.get("rubricRef") != expected_rubric:
                issues.append("selected_rubric_ref_mismatch")
            evidence_refs = descriptor.get("qualification", {}).get("evidenceRefs", [])
            checker_refs = [
                ref
                for ref in evidence_refs
                if isinstance(ref, str) and ref.endswith("/scripts/check-artifact-plugin.cjs")
            ]
            checker_ref = selection.get("checkerRef")
            if checker_ref not in checker_refs:
                issues.append("selected_checker_ref_mismatch")
            if not portable_ref(checker_ref) or not (repository_root / checker_ref).is_file():
                issues.append("selected_checker_missing")
            if selection.get("status") == "qualified" and selection.get("validationStatus") != "pass":
                issues.append("qualified_without_checker_pass")
            capabilities = capability_map(descriptor)
            required_keys = sorted(
                key for key, value in capabilities.items() if value.get("membership") == "required"
            )
            closure = selection.get("requiredMembershipClosure", {})
            if sorted(closure.get("requiredKeys", [])) != required_keys:
                issues.append("required_membership_closure_mismatch")
            missing = []
            for key in required_keys:
                capability = capabilities.get(key, {})
                refs = [capability.get("ref"), capability.get("ownerRef")]
                if any(
                    not portable_ref(ref) or not (repository_root / ref_file(ref)).exists()
                    for ref in refs
                ):
                    missing.append(key)
            if closure.get("missingKeys") != missing:
                issues.append("required_membership_missing_keys_mismatch")
            if closure.get("status") != ("pass" if not missing else "fail"):
                issues.append("required_membership_status_mismatch")

            for selected in selection.get("selectedCapabilities", []):
                key = selected.get("key")
                native = capabilities.get(key)
                if native is None:
                    issues.append(f"selected_capability_missing:{key}")
                    continue
                for field in ("kind", "id", "membership", "ref", "ownerRef"):
                    if selected.get(field) != native.get(field):
                        issues.append(f"selected_capability_field_mismatch:{key}:{field}")
                ownership_class = native.get("ownershipClass", "native_artifact")
                if selected.get("ownershipClass", "native_artifact") != ownership_class:
                    issues.append(f"selected_capability_field_mismatch:{key}:ownershipClass")
                package_prefix = f"artifacts/plugins/{plugin_id}/"
                if ownership_class == "native_artifact":
                    if str(selected.get("ref", "")).startswith("artifacts/plugins/"):
                        issues.append(f"selected_capability_native_owner_fork:{key}")
                elif ownership_class == "external_surface":
                    if not str(selected.get("ref", "")).split("#", 1)[0].startswith(package_prefix):
                        issues.append(f"selected_capability_external_surface_boundary:{key}")
                    if not str(selected.get("ownerRef", "")).split("#", 1)[0].startswith(package_prefix):
                        issues.append(f"selected_capability_external_surface_owner_boundary:{key}")
                else:
                    issues.append(f"selected_capability_ownership_class:{key}")

        if request.get("selectionIntent") == "exact_package":
            exact = request.get("exactPlugin") or {}
            if plugin_id != exact.get("pluginId") or selection.get("version") != exact.get("version"):
                issues.append("required_plugin_identity_mismatch")

    criteria = result.get("assessment", [])
    criterion_ids = [item.get("criterionId") for item in criteria if isinstance(item, dict)]
    if len(criterion_ids) != len(set(criterion_ids)):
        issues.append("assessment_criterion_duplicate")
    if any(item.get("status") == "fail" for item in criteria) and result.get("status") == "eligible":
        issues.append("eligible_with_failed_criterion")
    if result.get("status") == "eligible" and isinstance(selection, dict):
        if selection.get("status") != "qualified" or selection.get("validationStatus") != "pass":
            issues.append("eligible_without_qualified_selection")
    if result.get("status") == "eligible" and result.get("unresolved"):
        issues.append("eligible_with_unresolved_facts")

    tool_boundary = result.get("toolBoundary", {})
    if tool_boundary != {
        "selectionOwnerRef": "artifacts/agent-loop/execution-preparation/tool-capability-resolution/loop.yaml",
        "invocationAdmitted": False,
        "effectAdmitted": False,
    }:
        issues.append("tool_boundary_invalid")
    if result.get("runtimeBoundary") != {
        "mutableRoot": ".collab/memory",
        "immutableEvidenceRoot": ".collab/artifacts",
        "pluginLocalGenerated": "prohibited",
    }:
        issues.append("runtime_boundary_invalid")
    issues.extend(inspect_sensitive(result))
    return sorted(set(issues))


def check(request_path: Path, result_path: Path) -> dict[str, Any]:
    request = read_json(request_path)
    result = read_json(result_path)
    issues: list[str] = []
    if request is None:
        issues.append("request_missing_or_invalid_json")
    if result is None:
        issues.append("result_missing_or_invalid_json")
    if request is not None:
        issues.extend(validate_request(request))
    if request is not None and result is not None:
        issues.extend(validate_result(request, result))
    unique = sorted(set(issues))
    return {
        "kind": "plugin-capability-resolution-validation/v1",
        "ok": not unique,
        "issues": unique,
        "authorityEffect": "none",
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--request", type=Path, required=True)
    parser.add_argument("--result", type=Path, required=True)
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    report = check(args.request, args.result)
    if args.json:
        print(json.dumps(report, indent=2))
    elif report["ok"]:
        print("Plugin Capability Resolution check passed")
    else:
        for issue in report["issues"]:
            print(issue)
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
