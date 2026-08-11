#!/usr/bin/env python3
"""Validate one source-managed agent capability package."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any


REQUIRED_MANIFEST_KIND = "collab-agent-artifact-manifest"
AUTHORITY_MAP_REF = "artifacts/agents/agent-authority-map.json"
MUTABLE_KEYS = {
    "authenticated",
    "checkedAt",
    "generatedAt",
    "modelConnections",
    "selectedModel",
    "userId",
}
MCP_FORBIDDEN_KEYS = {"args", "command", "credentials", "env", "token"}


def read_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def contained(root: Path, candidate: Path) -> bool:
    try:
        candidate.resolve().relative_to(root.resolve())
        return True
    except ValueError:
        return False


def collect_keys(value: Any) -> set[str]:
    if isinstance(value, dict):
        return set(value) | set().union(*(collect_keys(item) for item in value.values()), set())
    if isinstance(value, list):
        return set().union(*(collect_keys(item) for item in value), set())
    return set()


def validate(package: Path, repository_root: Path) -> list[str]:
    issues: list[str] = []
    package = package.resolve()
    repository_root = repository_root.resolve()
    manifest_path = package / "runtime" / "manifest.json"
    authority_path = repository_root / AUTHORITY_MAP_REF
    responsibility_path = repository_root / "artifacts/loop-architecture/package/agent-responsibility-catalog.json"
    legacy_root = repository_root / ".collab.artifact" / "agents" / "personal"

    if legacy_root.exists():
        issues.append(f"legacy personal agent root still exists: {legacy_root.relative_to(repository_root)}")
    if not manifest_path.exists():
        return issues + ["missing runtime/manifest.json"]
    if not authority_path.exists():
        return issues + [f"missing authority map: {AUTHORITY_MAP_REF}"]
    if not responsibility_path.exists():
        return issues + ["missing framework responsibility catalog"]

    try:
        manifest = read_json(manifest_path)
        authority = read_json(authority_path)
        responsibility_catalog = read_json(responsibility_path)
    except (OSError, json.JSONDecodeError) as error:
        return issues + [f"invalid JSON: {error}"]

    if manifest.get("kind") != REQUIRED_MANIFEST_KIND:
        issues.append(f"manifest kind must be {REQUIRED_MANIFEST_KIND}")
    if manifest.get("version") != 1:
        issues.append("manifest version must be 1")
    if manifest.get("sourceLayer") != "project_profile":
        issues.append("manifest sourceLayer must be project_profile")
    if manifest.get("authorityMapRef") != AUTHORITY_MAP_REF:
        issues.append(f"manifest authorityMapRef must be {AUTHORITY_MAP_REF}")
    mutable = sorted(collect_keys(manifest) & MUTABLE_KEYS)
    if mutable:
        issues.append(f"manifest contains mutable runtime fields: {', '.join(mutable)}")

    authority_profiles = {
        entry.get("agentId"): entry
        for entry in authority.get("profiles", [])
        if isinstance(entry, dict) and entry.get("agentId")
    }
    responsibilities = {
        entry.get("id") for entry in responsibility_catalog.get("responsibilities", [])
        if isinstance(entry, dict)
    }
    authority_modes = set(responsibility_catalog.get("authorityModes", []))
    seen: set[str] = set()
    agents = manifest.get("agents")
    if not isinstance(agents, list) or not agents:
        return issues + ["manifest agents must be a non-empty array"]

    for entry in agents:
        if not isinstance(entry, dict):
            issues.append("manifest agent entry must be an object")
            continue
        agent_id = entry.get("id")
        if not isinstance(agent_id, str) or not agent_id:
            issues.append("manifest agent entry is missing id")
            continue
        if agent_id in seen:
            issues.append(f"duplicate agent id: {agent_id}")
        seen.add(agent_id)

        project_path = entry.get("projectPath")
        profile_ref = entry.get("profileRef")
        if not isinstance(project_path, str) or not project_path:
            issues.append(f"{agent_id}: missing projectPath")
            continue
        project_root = package / "runtime" / project_path
        if not contained(package / "runtime", project_root):
            issues.append(f"{agent_id}: projectPath escapes runtime package")
            continue
        project_file = project_root / "agent.json"
        if not project_file.exists():
            issues.append(f"{agent_id}: missing {project_file.relative_to(repository_root)}")
            continue
        try:
            project = read_json(project_file)
        except (OSError, json.JSONDecodeError) as error:
            issues.append(f"{agent_id}: invalid agent.json: {error}")
            continue

        mapped = authority_profiles.get(agent_id)
        if mapped is None:
            issues.append(f"{agent_id}: absent from project authority map")
        elif mapped.get("profileRef") != profile_ref:
            issues.append(f"{agent_id}: profileRef does not match project authority map")
        elif mapped.get("responsibilityClass") not in responsibilities:
            issues.append(f"{agent_id}: unknown responsibility class in authority map")
        elif mapped.get("authorityMode") not in authority_modes:
            issues.append(f"{agent_id}: unknown authority mode in authority map")
        elif not mapped.get("defaultOutputContract"):
            issues.append(f"{agent_id}: missing default output contract in authority map")
        profile_path = repository_root / str(profile_ref)
        if not isinstance(profile_ref, str) or not contained(package / "agents", profile_path):
            issues.append(f"{agent_id}: profileRef must stay inside the package agents directory")
        elif not profile_path.exists():
            issues.append(f"{agent_id}: missing profileRef {profile_ref}")
        elif mapped is not None:
            profile_text = profile_path.read_text(encoding="utf-8")
            if not re.search(rf"^\s*name:\s*['\"]?{re.escape(agent_id)}['\"]?\s*$", profile_text, re.MULTILINE):
                issues.append(f"{agent_id}: role profile name does not match agent id")
            output_contract = re.escape(str(mapped.get("defaultOutputContract", "")))
            if not re.search(rf"^\s*output_contract:\s*['\"]?{output_contract}['\"]?\s*$", profile_text, re.MULTILINE):
                issues.append(f"{agent_id}: role output contract does not match authority map")
            for marker in ("required_evidence:", "skills:", "stop_conditions:", "model_cost_bounds:", "reporting:"):
                if marker not in profile_text:
                    issues.append(f"{agent_id}: role profile is missing {marker[:-1]}")

        if project.get("id") != agent_id:
            issues.append(f"{agent_id}: agent.json id mismatch")
        if project.get("profileRef") != profile_ref:
            issues.append(f"{agent_id}: agent.json profileRef mismatch")
        mutable = sorted(collect_keys(project) & MUTABLE_KEYS)
        if mutable:
            issues.append(f"{agent_id}: agent.json contains mutable runtime fields: {', '.join(mutable)}")

        refs = {
            "instructionsPath": project.get("instructionsPath"),
            "initScriptPath": project.get("initScriptPath"),
            "skillManifestPath": project.get("skillManifestPath"),
            "mcpManifestPath": project.get("mcpManifestPath"),
        }
        resolved: dict[str, Path] = {}
        for key, ref in refs.items():
            if not isinstance(ref, str) or not ref:
                issues.append(f"{agent_id}: missing {key}")
                continue
            target = package / "runtime" / ref
            resolved[key] = target
            if not contained(package / "runtime", target):
                issues.append(f"{agent_id}: {key} escapes runtime package")
            elif not target.exists():
                issues.append(f"{agent_id}: missing {ref}")

        skill_path = resolved.get("skillManifestPath")
        if skill_path and skill_path.exists():
            try:
                skill_manifest = read_json(skill_path)
                if skill_manifest.get("agentId") != agent_id:
                    issues.append(f"{agent_id}: skill manifest agentId mismatch")
                for skill in skill_manifest.get("skills", []):
                    target_ref = skill.get("path") if isinstance(skill, dict) else None
                    target = repository_root / str(target_ref)
                    if not isinstance(target_ref, str) or not target_ref.startswith("artifacts/"):
                        issues.append(f"{agent_id}: skill path must be source-managed under artifacts/")
                    elif not target.exists():
                        issues.append(f"{agent_id}: missing skill {target_ref}")
            except (OSError, json.JSONDecodeError) as error:
                issues.append(f"{agent_id}: invalid skill manifest: {error}")

        mcp_path = resolved.get("mcpManifestPath")
        if mcp_path and mcp_path.exists():
            try:
                mcp_manifest = read_json(mcp_path)
                if mcp_manifest.get("agentId") != agent_id:
                    issues.append(f"{agent_id}: MCP manifest agentId mismatch")
                if collect_keys(mcp_manifest) & MCP_FORBIDDEN_KEYS:
                    issues.append(f"{agent_id}: MCP manifest contains executable or sensitive fields")
                for server in mcp_manifest.get("mcps", []):
                    if not isinstance(server, dict) or not server.get("adapterManifestRef"):
                        issues.append(f"{agent_id}: MCP entry requires adapterManifestRef")
            except (OSError, json.JSONDecodeError) as error:
                issues.append(f"{agent_id}: invalid MCP manifest: {error}")

    return issues


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--package", required=True, type=Path)
    parser.add_argument("--repository-root", type=Path, default=Path.cwd())
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()
    issues = validate(args.package, args.repository_root)
    print(json.dumps({"package": str(args.package), "issues": issues}, indent=2))
    return 1 if issues and args.strict else 0


if __name__ == "__main__":
    raise SystemExit(main())
