#!/usr/bin/env python3
"""Validate the declarative Loop Architecture checker registry."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any, Optional


RUNTIME_FAMILIES = {"node", "python"}
OPERATION_KINDS = {"check", "test", "generation_check", "measurement"}
DEPENDENCY_POLICIES = {
    "stdlib_only",
    "repository_dependency",
    "repository_tool_adapter",
    "external_tool_runtime",
}
STABLE_ID = re.compile(r"^[a-z][a-z0-9._:-]{2,127}$")
WINDOWS_ABSOLUTE = re.compile(r"^[A-Za-z]:[\\/]")


def portable(value: Any) -> bool:
    if not isinstance(value, str) or not value or value.startswith("/"):
        return False
    if WINDOWS_ABSOLUTE.match(value):
        return False
    return ".." not in Path(value).parts


def command_script(command: list[str]) -> Optional[str]:
    for value in command[1:]:
        if value.endswith((".py", ".cjs", ".mjs", ".js")):
            return value
    return None


def validate(registry: dict[str, Any], repo_root: Path) -> dict[str, Any]:
    findings: list[dict[str, str]] = []

    def add(identifier: str, path: str, reason: str) -> None:
        findings.append({"id": identifier, "path": path, "reason": reason})

    expected = {
        "kind": "loop-architecture-checker-registry/v1",
        "schemaVersion": 1,
        "status": "report_only",
        "authorityEffect": "none",
    }
    for key, value in expected.items():
        if registry.get(key) != value:
            add("invalid_header", f"/{key}", f"expected {value!r}")

    profiles = registry.get("runtimeProfiles")
    if not isinstance(profiles, list) or not profiles:
        add("missing_runtime_profiles", "/runtimeProfiles", "at least one runtime profile is required")
        profiles = []
    profile_ids: set[str] = set()
    profile_families: dict[str, str] = {}
    for index, profile in enumerate(profiles):
        path = f"/runtimeProfiles/{index}"
        if not isinstance(profile, dict):
            add("invalid_runtime_profile", path, "profile must be an object")
            continue
        profile_id = profile.get("profileId")
        if not isinstance(profile_id, str) or not STABLE_ID.fullmatch(profile_id):
            add("invalid_profile_id", path + "/profileId", "invalid stable profile ID")
        if profile_id in profile_ids:
            add("duplicate_profile_id", path + "/profileId", f"duplicate profileId: {profile_id}")
        profile_ids.add(str(profile_id))
        family = profile.get("family")
        if family not in RUNTIME_FAMILIES:
            add("invalid_runtime_family", path + "/family", "runtime family must be node or python")
        profile_families[str(profile_id)] = str(family)
        refs = profile.get("versionSourceRefs")
        if not isinstance(refs, list) or not refs:
            add("missing_runtime_sources", path + "/versionSourceRefs", "runtime profile needs version sources")
            refs = []
        for ref_index, ref in enumerate(refs):
            if not portable(ref):
                add("nonportable_ref", f"{path}/versionSourceRefs/{ref_index}", "runtime source must be repository-relative")
            elif not (repo_root / ref).exists():
                add("missing_runtime_source", f"{path}/versionSourceRefs/{ref_index}", f"missing runtime source: {ref}")
        install = profile.get("dependencyInstall")
        if not isinstance(install, list):
            add("invalid_dependency_install", path + "/dependencyInstall", "dependencyInstall must be an array")
        if family == "node" and not install:
            add("node_profile_without_install", path + "/dependencyInstall", "repository Node profile needs a clean-install command")

    entries = registry.get("entries")
    if not isinstance(entries, list) or not entries:
        add("missing_entries", "/entries", "at least one checker entry is required")
        entries = []
    checker_ids: set[str] = set()
    central_count = 0
    for index, entry in enumerate(entries):
        path = f"/entries/{index}"
        if not isinstance(entry, dict):
            add("invalid_entry", path, "entry must be an object")
            continue
        checker_id = entry.get("checkerId")
        if not isinstance(checker_id, str) or not STABLE_ID.fullmatch(checker_id):
            add("invalid_checker_id", path + "/checkerId", "invalid stable checker ID")
        if checker_id in checker_ids:
            add("duplicate_checker_id", path + "/checkerId", f"duplicate checkerId: {checker_id}")
        checker_ids.add(str(checker_id))
        owner = entry.get("ownerPackageRef")
        if not portable(owner):
            add("nonportable_ref", path + "/ownerPackageRef", "owner package must be repository-relative")
        elif not (repo_root / owner).is_dir():
            add("missing_owner_package", path + "/ownerPackageRef", f"missing owner package: {owner}")
        command = entry.get("command")
        if not isinstance(command, list) or len(command) < 2 or not all(isinstance(value, str) and value for value in command):
            add("invalid_command", path + "/command", "command needs executable and arguments")
            command = []
        else:
            for part_index, part in enumerate(command):
                if part.startswith("/") or WINDOWS_ABSOLUTE.match(part):
                    add("absolute_command_path", f"{path}/command/{part_index}", "commands must not store machine-local executable paths")
            script = command_script(command)
            if script is None:
                add("missing_command_script", path + "/command", "command must name a repository script")
            elif not portable(script) or not (repo_root / script).is_file():
                add("missing_command_script", path + "/command", f"missing or nonportable command script: {script}")
        operation = entry.get("operationKind")
        if operation not in OPERATION_KINDS:
            add("invalid_operation_kind", path + "/operationKind", "unknown operation kind")
        if operation == "generation_check" and "--check" not in command and "--check-generation" not in command:
            add("generation_without_check_mode", path + "/command", "generation checks must select a no-write check mode")
        runtime_profile = entry.get("runtimeProfileRef")
        if runtime_profile not in profile_ids:
            add("unknown_runtime_profile", path + "/runtimeProfileRef", f"unknown runtime profile: {runtime_profile}")
        elif command:
            expected_executable = "node" if profile_families.get(str(runtime_profile)) == "node" else "python3"
            if command[0] != expected_executable:
                add("runtime_command_mismatch", path + "/command/0", f"expected {expected_executable} for {runtime_profile}")
        dependency = entry.get("dependencyPolicy")
        if dependency not in DEPENDENCY_POLICIES:
            add("invalid_dependency_policy", path + "/dependencyPolicy", "dependency policy must use the closed vocabulary")
        if dependency == "repository_dependency" and profile_families.get(str(runtime_profile)) != "node":
            add("repository_dependency_runtime_mismatch", path + "/dependencyPolicy", "repository dependency checks must use the repository Node profile")
        effect = entry.get("expectedEffect")
        write_paths = entry.get("writePaths")
        if not isinstance(write_paths, list):
            add("invalid_write_paths", path + "/writePaths", "writePaths must be an array")
            write_paths = []
        if effect == "no_write" and write_paths:
            add("no_write_declares_paths", path + "/writePaths", "no-write checker cannot declare write paths")
        if effect not in {"no_write", "declared_write"}:
            add("invalid_expected_effect", path + "/expectedEffect", "unknown effect")
        read_paths = entry.get("readPaths")
        if not isinstance(read_paths, list) or not read_paths:
            add("missing_read_paths", path + "/readPaths", "checker needs bounded read paths")
            read_paths = []
        for key, refs in (("readPaths", read_paths), ("writePaths", write_paths)):
            for ref_index, ref in enumerate(refs):
                if not portable(ref):
                    add("nonportable_ref", f"{path}/{key}/{ref_index}", "path must be repository-relative")
        central = entry.get("centralRequired")
        if not isinstance(central, bool):
            add("invalid_central_requirement", path + "/centralRequired", "centralRequired must be boolean")
        elif central:
            central_count += 1
            if effect != "no_write":
                add("central_write_effect", path + "/expectedEffect", "central-required checker must be no-write")
        else:
            deferment = entry.get("deferment")
            if not isinstance(deferment, dict):
                add("undeclared_central_deferment", path + "/deferment", "non-required checker needs a typed deferment")
            else:
                for field in ("reasonCode", "owner"):
                    if not isinstance(deferment.get(field), str) or not STABLE_ID.fullmatch(deferment[field]):
                        add("invalid_central_deferment", path + f"/deferment/{field}", "deferment needs a stable identity")
                for field in ("wakeCondition", "claimImpact"):
                    if not isinstance(deferment.get(field), str) or not deferment[field].strip():
                        add("invalid_central_deferment", path + f"/deferment/{field}", "deferment field must be non-empty")
        cache = entry.get("cache")
        if not isinstance(cache, dict) or cache.get("mode") not in {"disabled", "content_digest"}:
            add("invalid_cache_policy", path + "/cache", "cache policy must declare disabled or content_digest")
        elif cache.get("mode") == "content_digest" and not cache.get("inputRefs"):
            add("cache_without_inputs", path + "/cache/inputRefs", "content-digest cache needs invalidation inputs")

    node_profile = next((profile for profile in profiles if isinstance(profile, dict) and profile.get("profileId") == "runtime:repository-node"), None)
    if node_profile:
        selected_version = (repo_root / ".nvmrc").read_text(encoding="utf-8").strip()
        package = json.loads((repo_root / "package.json").read_text(encoding="utf-8"))
        engine = package.get("engines", {}).get("node", "")
        if not re.fullmatch(r"\d+\.\d+\.\d+", selected_version):
            add("invalid_repository_node_selector", "/runtimeProfiles", ".nvmrc must contain an exact semantic version")
        elif not engine.startswith(f">={selected_version.rsplit('.', 1)[0]}"):
            add("repository_node_engine_drift", "/runtimeProfiles", f"package engine {engine!r} does not admit the selected .nvmrc line explicitly")

    return {
        "kind": "loop-architecture-checker-registry-report/v1",
        "status": "report_only",
        "authorityEffect": "none",
        "entryCount": len(entries),
        "centralRequiredCount": central_count,
        "findings": findings,
        "acceptedAsEvidence": not findings,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--repo-root", type=Path)
    parser.add_argument("--pretty", action="store_true")
    args = parser.parse_args()
    repo_root = (args.repo_root or Path(__file__).resolve().parents[5]).resolve()
    registry = json.loads(args.input.read_text(encoding="utf-8"))
    report = validate(registry, repo_root)
    print(json.dumps(report, ensure_ascii=False, indent=2 if args.pretty else None, sort_keys=True))
    return 0 if report["acceptedAsEvidence"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
