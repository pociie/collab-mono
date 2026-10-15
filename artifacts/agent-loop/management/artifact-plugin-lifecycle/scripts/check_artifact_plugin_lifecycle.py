#!/usr/bin/env python3
"""Validate Artifact Plugin operation requests, portfolio identity, and lifecycle decisions."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path
from typing import Any


REPOSITORY_ROOT = Path(__file__).resolve().parents[5]
MANAGEMENT_LOOP_REF = "artifacts/agent-loop/management/artifact-plugin-lifecycle/loop.yaml"
OPERATIONS = {
    "discover",
    "author",
    "qualify",
    "extend",
    "update",
    "improve",
    "deprecate",
    "retire",
    "rollback",
    "reconcile",
}
TARGET_OPTIONAL_OPERATIONS = {"discover"}
VERSION_OPTIONAL_OPERATIONS = {"discover", "author"}
CAPABILITY_FIELDS = {
    "skills": "skill",
    "tools": "tool",
    "mcpServers": "mcp",
    "apps": "app",
}
FORBIDDEN_KEYS = {
    "prompt",
    "promptBody",
    "messages",
    "privateReasoning",
    "credentials",
    "runtimeHandle",
    "sessionHandle",
    "transcript",
}


def canonical_digest(record: Any, omitted_key: str | None = None) -> str:
    payload = record
    if omitted_key and isinstance(record, dict):
        payload = {key: value for key, value in record.items() if key != omitted_key}
    encoded = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return f"sha256:{hashlib.sha256(encoded).hexdigest()}"


def portable_ref(value: Any) -> bool:
    if not isinstance(value, str) or not value or value.startswith(("/", "~", "file:")):
        return False
    return "\\" not in value and not any(part in {".", ".."} for part in value.split("/"))


def ref_file(value: str) -> str:
    return value.split("#", 1)[0]


def package_ref_for(plugin_id: str) -> str:
    return f"artifacts/plugins/{plugin_id}"


def plugin_local(ref: Any, plugin_id: str) -> bool:
    return portable_ref(ref) and ref_file(ref).startswith(f"{package_ref_for(plugin_id)}/")


def read_json(path: Path) -> dict[str, Any] | None:
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None
    return value if isinstance(value, dict) else None


def frontmatter_scalar(path: Path, key: str) -> str | None:
    try:
        text = path.read_text(encoding="utf-8")
    except OSError:
        return None
    match = re.match(r"^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)", text)
    if not match:
        return None
    field = re.search(rf"(?m)^{re.escape(key)}:\s*([^\n#]+?)\s*$", match.group(1))
    return field.group(1).strip(" '\"") if field else None


def _relative(path: Path, repository_root: Path) -> str:
    return path.resolve().relative_to(repository_root.resolve()).as_posix()


def inventory_plugins(
    plugins_root: Path, repository_root: Path = REPOSITORY_ROOT
) -> tuple[dict[str, Any], list[str]]:
    """Build a deterministic in-memory portfolio projection without writing a catalog."""

    issues: list[str] = []
    packages: list[dict[str, Any]] = []
    if not plugins_root.is_dir():
        return {"pluginsRootRef": "artifacts/plugins", "packages": [], "digest": canonical_digest([])}, [
            "plugins_root_missing"
        ]

    for frontmatter_path in sorted(plugins_root.glob("*/*/plugin.md")):
        package_dir = frontmatter_path.parent
        try:
            package_ref = _relative(package_dir, repository_root)
        except ValueError:
            issues.append(f"package_outside_repository:{package_dir}")
            continue
        plugin_id = "/".join(package_ref.split("/")[-2:])
        descriptor_path = package_dir / "artifact-plugin.json"
        descriptor = read_json(descriptor_path)
        if descriptor is None:
            issues.append(f"descriptor_missing_or_invalid:{package_ref}")
            continue

        descriptor_id = descriptor.get("id")
        if descriptor_id != plugin_id:
            issues.append(f"plugin_id_path_mismatch:{package_ref}:{descriptor_id}")
        if descriptor.get("ownerRef") != MANAGEMENT_LOOP_REF:
            issues.append(f"plugin_management_owner_mismatch:{package_ref}")
        if frontmatter_scalar(frontmatter_path, "name") != plugin_id.split("/", 1)[1]:
            issues.append(f"frontmatter_name_mismatch:{package_ref}")
        if frontmatter_scalar(frontmatter_path, "version") != str(descriptor.get("version")):
            issues.append(f"frontmatter_version_mismatch:{package_ref}")

        generated = [path for path in package_dir.rglob("generated") if path.is_dir()]
        if generated:
            issues.append(f"plugin_local_generated:{package_ref}")

        capabilities: list[dict[str, str]] = []
        capability_refs: list[str] = []
        for field, kind in CAPABILITY_FIELDS.items():
            for capability in descriptor.get("capabilities", {}).get(field, []) or []:
                capability_id = capability.get("id")
                native_ref = capability.get("ref")
                owner_ref = capability.get("ownerRef")
                ownership_class = capability.get("ownershipClass", "native_artifact")
                key = f"{plugin_id}:{kind}:{capability_id}"
                capabilities.append(
                    {
                        "key": key,
                        "kind": kind,
                        "capabilityId": capability_id,
                        "ownershipClass": ownership_class,
                        "nativeRef": native_ref,
                        "nativeOwnerRef": owner_ref,
                    }
                )
                if isinstance(native_ref, str):
                    capability_refs.append(native_ref)
                if ownership_class == "native_artifact":
                    if not portable_ref(native_ref) or str(native_ref).startswith("artifacts/plugins/"):
                        issues.append(f"native_ref_boundary:{key}")
                    if not portable_ref(owner_ref) or plugin_local(owner_ref, plugin_id):
                        issues.append(f"native_owner_ref:{key}")
                elif ownership_class == "external_surface":
                    if not plugin_local(native_ref, plugin_id):
                        issues.append(f"external_surface_ref_boundary:{key}")
                    if not plugin_local(owner_ref, plugin_id):
                        issues.append(f"external_surface_owner_boundary:{key}")
                else:
                    issues.append(f"capability_ownership_class:{key}:{ownership_class}")

        host_names: list[str] = []
        for projection in descriptor.get("hostProjections", []) or []:
            manifest_ref = projection.get("manifestRef")
            if not plugin_local(manifest_ref, plugin_id):
                issues.append(f"host_manifest_boundary:{package_ref}:{manifest_ref}")
                continue
            manifest = read_json(repository_root / ref_file(manifest_ref))
            if manifest and isinstance(manifest.get("name"), str):
                host_names.append(f"{projection.get('host')}:{manifest['name']}")

        package_contract_refs = [
            descriptor.get("discovery", {}).get("frontMatterRef"),
            descriptor.get("qualification", {}).get("rubricRef"),
            descriptor.get("qualification", {}).get("operationPolicyRef"),
            descriptor.get("lifecycle", {}).get("policyRef"),
        ]
        if any(not plugin_local(ref, plugin_id) for ref in package_contract_refs):
            issues.append(f"package_contract_boundary:{package_ref}")

        packages.append(
            {
                "pluginId": plugin_id,
                "packageRef": package_ref,
                "version": descriptor.get("version"),
                "frontMatterRef": _relative(frontmatter_path, repository_root),
                "descriptorRef": _relative(descriptor_path, repository_root),
                "descriptorDigest": canonical_digest(descriptor),
                "hostNames": sorted(set(host_names)),
                "capabilities": sorted(capabilities, key=lambda item: item["key"]),
                "capabilityRefs": sorted(set(capability_refs)),
            }
        )

    plugin_ids: dict[str, list[str]] = {}
    host_names: dict[str, list[str]] = {}
    capability_keys: dict[str, list[str]] = {}
    for package in packages:
        plugin_ids.setdefault(package["pluginId"], []).append(package["packageRef"])
        for name in package["hostNames"]:
            host_names.setdefault(name, []).append(package["pluginId"])
        for capability in package["capabilities"]:
            capability_keys.setdefault(capability["key"], []).append(package["packageRef"])
    for identity, refs in sorted(plugin_ids.items()):
        if len(refs) > 1:
            issues.append(f"duplicate_plugin_id:{identity}")
    for identity, refs in sorted(host_names.items()):
        if len(set(refs)) > 1:
            issues.append(f"duplicate_host_package_name:{identity}")
    for identity, refs in sorted(capability_keys.items()):
        if len(refs) > 1:
            issues.append(f"duplicate_capability_key:{identity}")

    packages.sort(key=lambda item: item["pluginId"])
    projection = {
        "pluginsRootRef": _relative(plugins_root, repository_root),
        "packages": packages,
    }
    projection["digest"] = canonical_digest(projection)
    return projection, sorted(set(issues))


def _forbidden_key_issues(value: Any, pointer: str = "$") -> list[str]:
    issues: list[str] = []
    if isinstance(value, list):
        for index, item in enumerate(value):
            issues.extend(_forbidden_key_issues(item, f"{pointer}[{index}]"))
    elif isinstance(value, dict):
        for key, item in value.items():
            if key in FORBIDDEN_KEYS:
                issues.append(f"forbidden_runtime_field:{pointer}.{key}")
            issues.extend(_forbidden_key_issues(item, f"{pointer}.{key}"))
    return issues


def check_request(request: dict[str, Any]) -> list[str]:
    issues: list[str] = []
    if request.get("kind") != "artifact-plugin-operation-request/v1" or request.get("schemaVersion") != 1:
        issues.append("request_identity")
    if request.get("operation") not in OPERATIONS:
        issues.append("request_operation")
    if request.get("pluginsRootRef") != "artifacts/plugins":
        issues.append("request_plugins_root")
    if request.get("authorityEffect") != "none":
        issues.append("request_authority_effect")

    target = request.get("target")
    if not isinstance(target, dict):
        issues.append("request_target")
        target = {}
    plugin_id = target.get("pluginId")
    package_ref = target.get("packageRef")
    expected_version = target.get("expectedVersion")
    operation = request.get("operation")
    if operation not in TARGET_OPTIONAL_OPERATIONS and (not plugin_id or not package_ref):
        issues.append("request_target_required")
    if operation in TARGET_OPTIONAL_OPERATIONS and bool(plugin_id) != bool(package_ref):
        issues.append("request_target_pair")
    if plugin_id and package_ref != package_ref_for(plugin_id):
        issues.append("request_target_path")
    if operation not in VERSION_OPTIONAL_OPERATIONS and not expected_version:
        issues.append("request_expected_version")

    constraints = request.get("constraints")
    if not isinstance(constraints, dict):
        issues.append("request_constraints")
    else:
        if not isinstance(constraints.get("maxCandidates"), int) or not 1 <= constraints["maxCandidates"] <= 50:
            issues.append("request_max_candidates")
        if constraints.get("requirePackageLocalContracts") is not True:
            issues.append("request_package_local_contracts")
        if constraints.get("allowSourceMutation") is not False:
            issues.append("request_source_mutation")
        capability_kinds = constraints.get("requiredCapabilityKinds")
        if not isinstance(capability_kinds, list) or any(
            kind not in CAPABILITY_FIELDS.values() for kind in capability_kinds
        ):
            issues.append("request_capability_kinds")
    if not portable_ref(request.get("workingMemoryBindingRef")):
        issues.append("request_working_memory_binding")
    if request.get("requestDigest") != canonical_digest(request, "requestDigest"):
        issues.append("request_digest")
    issues.extend(_forbidden_key_issues(request))
    return sorted(set(issues))


def check_decision(
    decision: dict[str, Any],
    request: dict[str, Any] | None = None,
    inventory: dict[str, Any] | None = None,
    inventory_issues: list[str] | None = None,
    repository_root: Path = REPOSITORY_ROOT,
) -> list[str]:
    issues: list[str] = []
    if decision.get("kind") != "artifact-plugin-lifecycle-decision/v1" or decision.get("schemaVersion") != 1:
        issues.append("decision_identity")
    if decision.get("operation") not in OPERATIONS:
        issues.append("decision_operation")
    if decision.get("authorityEffect") != "none":
        issues.append("decision_authority_effect")
    if decision.get("digest") != canonical_digest(decision, "digest"):
        issues.append("decision_digest")

    if request:
        if decision.get("requestId") != request.get("requestId"):
            issues.append("decision_request_id")
        if decision.get("requestDigest") != request.get("requestDigest"):
            issues.append("decision_request_digest")
        if decision.get("operation") != request.get("operation"):
            issues.append("decision_request_operation")
        request_target = request.get("target", {})
        target = decision.get("target", {})
        if target.get("pluginId") != request_target.get("pluginId"):
            issues.append("decision_target_plugin")
        if target.get("packageRef") != request_target.get("packageRef"):
            issues.append("decision_target_package")
        expected = request_target.get("expectedVersion")
        if expected is not None and target.get("baseVersion") != expected:
            issues.append("decision_base_version")

    discovery = decision.get("discovery")
    if not isinstance(discovery, dict):
        issues.append("decision_discovery")
        discovery = {}
    if discovery.get("strategy") != "front_matter_then_descriptor":
        issues.append("decision_discovery_strategy")
    if inventory and discovery.get("inventoryDigest") != inventory.get("digest"):
        issues.append("decision_inventory_digest")

    target = decision.get("target") if isinstance(decision.get("target"), dict) else {}
    plugin_id = target.get("pluginId")
    package_ref = target.get("packageRef")
    if plugin_id and package_ref != package_ref_for(plugin_id):
        issues.append("decision_target_path")
    for field in ("frontMatterRefs", "disclosedDescriptorRefs"):
        refs = discovery.get(field)
        if not isinstance(refs, list) or len(refs) != len(set(refs)):
            issues.append(f"decision_{field}")
        elif any(not portable_ref(ref) or not ref.startswith("artifacts/plugins/") for ref in refs):
            issues.append(f"decision_{field}_boundary")

    package_contract = decision.get("packageContract")
    if not isinstance(package_contract, dict):
        issues.append("decision_package_contract")
        package_contract = {}
    contract_fields = (
        "manifestRefs",
        "descriptorRefs",
        "schemaRefs",
        "rubricRefs",
        "lifecyclePolicyRefs",
        "checkerRefs",
    )
    for field in contract_fields:
        refs = package_contract.get(field)
        if not isinstance(refs, list) or len(refs) != len(set(refs)):
            issues.append(f"decision_contract_{field}")
            continue
        for ref in refs:
            if not portable_ref(ref) or not ref.startswith("artifacts/plugins/"):
                issues.append(f"decision_contract_{field}_boundary")
            elif decision.get("operation") != "author" and not (repository_root / ref_file(ref)).exists():
                issues.append(f"decision_contract_{field}_missing")
    if plugin_id:
        for field in contract_fields:
            if any(not plugin_local(ref, plugin_id) for ref in package_contract.get(field, [])):
                issues.append(f"decision_contract_{field}_target")
    if decision.get("operation") != "discover":
        for field in contract_fields:
            if not package_contract.get(field):
                issues.append(f"decision_contract_{field}_required")
        if not discovery.get("frontMatterRefs") or not discovery.get("disclosedDescriptorRefs"):
            issues.append("decision_target_discovery_required")

    capabilities = package_contract.get("capabilities")
    if not isinstance(capabilities, list):
        issues.append("decision_capabilities")
        capabilities = []
    keys: list[str] = []
    for index, capability in enumerate(capabilities):
        if not isinstance(capability, dict):
            issues.append(f"decision_capability_shape:{index}")
            continue
        expected_key = f"{capability.get('pluginId')}:{capability.get('kind')}:{capability.get('capabilityId')}"
        keys.append(capability.get("key"))
        if capability.get("key") != expected_key:
            issues.append(f"decision_capability_key:{index}")
        ownership_class = capability.get("ownershipClass", "native_artifact")
        capability_plugin = capability.get("pluginId")
        if ownership_class == "native_artifact":
            if str(capability.get("nativeRef", "")).startswith("artifacts/plugins/"):
                issues.append(f"decision_capability_native_boundary:{index}")
        elif ownership_class == "external_surface":
            if not plugin_local(capability.get("nativeRef"), capability_plugin):
                issues.append(f"decision_capability_external_surface_boundary:{index}")
            if not plugin_local(capability.get("nativeOwnerRef"), capability_plugin):
                issues.append(f"decision_capability_external_surface_owner_boundary:{index}")
        else:
            issues.append(f"decision_capability_ownership_class:{index}")
        if not portable_ref(capability.get("nativeOwnerRef")):
            issues.append(f"decision_capability_owner:{index}")
    if len(keys) != len(set(keys)):
        issues.append("decision_duplicate_capability_key")
    if inventory and plugin_id:
        inventory_package = next(
            (item for item in inventory.get("packages", []) if item.get("pluginId") == plugin_id),
            None,
        )
        if inventory_package is None and decision.get("operation") != "author":
            issues.append("decision_target_not_in_inventory")
        elif inventory_package:
            expected_capabilities = {
                item["key"]: item for item in inventory_package.get("capabilities", [])
            }
            for capability in capabilities:
                expected = expected_capabilities.get(capability.get("key"))
                if expected is None:
                    issues.append(f"decision_capability_not_in_inventory:{capability.get('key')}")
                elif (
                    expected.get("nativeRef") != capability.get("nativeRef")
                    or expected.get("nativeOwnerRef") != capability.get("nativeOwnerRef")
                ):
                    issues.append(f"decision_capability_inventory_drift:{capability.get('key')}")

    assessment = decision.get("assessment")
    if not isinstance(assessment, dict):
        issues.append("decision_assessment")
        assessment = {}
    validations = assessment.get("packageValidation")
    if not isinstance(validations, list):
        issues.append("decision_package_validation")
        validations = []
    for index, validation in enumerate(validations):
        validation_plugin = validation.get("pluginId") if isinstance(validation, dict) else None
        checker_ref = validation.get("checkerRef") if isinstance(validation, dict) else None
        if not validation_plugin or not plugin_local(checker_ref, validation_plugin):
            issues.append(f"decision_package_validation_checker:{index}")
        if checker_ref not in package_contract.get("checkerRefs", []):
            issues.append(f"decision_package_validation_unbound_checker:{index}")
    if decision.get("operation") != "discover" and not validations:
        issues.append("decision_package_validation_required")

    rubric_results = assessment.get("rubricResults")
    if not isinstance(rubric_results, list):
        issues.append("decision_rubric_results")
        rubric_results = []
    for index, result in enumerate(rubric_results):
        result_plugin = result.get("pluginId") if isinstance(result, dict) else None
        rubric_ref = result.get("rubricRef") if isinstance(result, dict) else None
        if not result_plugin or not plugin_local(rubric_ref, result_plugin):
            issues.append(f"decision_rubric_ref:{index}")
        if rubric_ref not in package_contract.get("rubricRefs", []):
            issues.append(f"decision_rubric_unbound:{index}")
    if decision.get("operation") != "discover" and not rubric_results:
        issues.append("decision_rubric_results_required")
    for rubric_ref in package_contract.get("rubricRefs", []):
        rubric = read_json(repository_root / ref_file(rubric_ref))
        if rubric is None:
            continue
        rubric_plugin_id = rubric.get("pluginId")
        required_ids = {
            item.get("id")
            for item in rubric.get("mandatoryCriteria", [])
            if isinstance(item, dict) and item.get("id")
        }
        result_ids = {
            item.get("criterionId")
            for item in rubric_results
            if isinstance(item, dict)
            and item.get("pluginId") == rubric_plugin_id
            and item.get("rubricRef") == rubric_ref
            and item.get("mandatory") is True
        }
        if required_ids != result_ids:
            issues.append(f"decision_mandatory_rubric_coverage:{rubric_plugin_id}")

    collisions = assessment.get("collisionFindings")
    if not isinstance(collisions, list):
        issues.append("decision_collision_findings")
        collisions = []
    for index, finding in enumerate(collisions):
        if not isinstance(finding, dict):
            issues.append(f"decision_collision_shape:{index}")
            continue
        if finding.get("kind") == "none" and (
            finding.get("blocking") is not False or finding.get("identities")
        ):
            issues.append(f"decision_no_collision_semantics:{index}")
        if finding.get("kind") == "native_ref_shared" and finding.get("blocking") is True:
            issues.append(f"decision_shared_native_ref_as_collision:{index}")
    blocking_collision = any(
        isinstance(finding, dict) and finding.get("blocking") is True for finding in collisions
    )
    if inventory_issues and any(
        issue.startswith(("duplicate_plugin_id:", "duplicate_host_package_name:", "duplicate_capability_key:"))
        for issue in inventory_issues
    ):
        blocking_collision = True
        if not any(isinstance(finding, dict) and finding.get("blocking") for finding in collisions):
            issues.append("decision_unreported_portfolio_collision")

    transition = assessment.get("lifecycleTransition")
    if not isinstance(transition, dict):
        issues.append("decision_lifecycle_transition")
        transition = {}
    policy_ref = transition.get("policyRef")
    if plugin_id and not plugin_local(policy_ref, plugin_id):
        issues.append("decision_lifecycle_policy_boundary")

    mandatory_block = any(
        isinstance(item, dict)
        and item.get("mandatory") is True
        and item.get("status") in {"fail", "unresolved"}
        for item in rubric_results
    )
    validation_block = any(
        isinstance(item, dict) and item.get("status") != "pass" for item in validations
    )
    if (mandatory_block or validation_block or blocking_collision) and transition.get("eligible") is True:
        issues.append("decision_ineligible_transition")
    if decision.get("disposition") == "qualified":
        if mandatory_block or validation_block or blocking_collision or decision.get("unresolved"):
            issues.append("decision_false_qualification")
        if transition.get("eligible") is not True:
            issues.append("decision_qualified_transition")

    runtime = decision.get("runtimeBoundary")
    if not isinstance(runtime, dict):
        issues.append("decision_runtime_boundary")
    else:
        if runtime.get("mutableNamespaceRoot") != ".collab/memory":
            issues.append("decision_mutable_root")
        if runtime.get("immutableEvidenceRoot") != ".collab/artifacts":
            issues.append("decision_evidence_root")
        if runtime.get("pluginLocalGenerated") != "prohibited":
            issues.append("decision_plugin_generated")
        if request and runtime.get("workingMemoryBindingRef") != request.get("workingMemoryBindingRef"):
            issues.append("decision_working_memory_binding")

    owner_action = decision.get("ownerAction")
    if not isinstance(owner_action, dict):
        issues.append("decision_owner_action")
    else:
        if owner_action.get("required") is True and not portable_ref(owner_action.get("ownerRef")):
            issues.append("decision_owner_action_ref")
        if owner_action.get("required") is True and owner_action.get("action") == "none":
            issues.append("decision_required_owner_action")
        if owner_action.get("required") is False and owner_action.get("action") != "none":
            issues.append("decision_unrequired_owner_action")
        if owner_action.get("action") not in {
            "none",
            "resolve_evidence",
            decision.get("operation"),
        }:
            issues.append("decision_owner_action_operation")

    serialized = json.dumps(decision, sort_keys=True)
    if "artifacts/plugins/protocol" in serialized or "generated-plugin-catalog" in serialized:
        issues.append("decision_central_plugin_contract")
    if re.search(r"artifacts/plugins/[^\"]+/generated(?:/|\")", serialized):
        issues.append("decision_plugin_local_generated_ref")
    issues.extend(_forbidden_key_issues(decision))
    return sorted(set(issues))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--plugins-root", type=Path, default=Path("artifacts/plugins"))
    parser.add_argument("--request", type=Path)
    parser.add_argument("--decision", type=Path)
    parser.add_argument("--inventory-json", action="store_true")
    args = parser.parse_args()

    plugins_root = args.plugins_root.resolve()
    inventory, inventory_issues = inventory_plugins(plugins_root)
    issues = list(inventory_issues)
    request = read_json(args.request) if args.request else None
    decision = read_json(args.decision) if args.decision else None
    if args.request:
        if request is None:
            issues.append("request_missing_or_invalid")
        else:
            issues.extend(check_request(request))
    if args.decision:
        if decision is None:
            issues.append("decision_missing_or_invalid")
        else:
            issues.extend(check_decision(decision, request, inventory, inventory_issues))

    result = {
        "kind": "artifact-plugin-lifecycle-validation/v1",
        "valid": not issues,
        "issues": sorted(set(issues)),
        "inventory": inventory,
        "authorityEffect": "none",
    }
    if args.inventory_json:
        print(json.dumps(result, indent=2))
    elif issues:
        print("\n".join(sorted(set(issues))))
    else:
        print(
            f"Artifact Plugin lifecycle check passed ({len(inventory['packages'])} package(s), no central catalog written)"
        )
    return 1 if issues else 0


if __name__ == "__main__":
    raise SystemExit(main())
