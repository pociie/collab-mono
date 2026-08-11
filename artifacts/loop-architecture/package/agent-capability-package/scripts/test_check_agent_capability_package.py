#!/usr/bin/env python3
"""Tests for the source-managed agent capability package checker."""

from __future__ import annotations

import importlib.util
import json
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("check_agent_capability_package.py")
SPEC = importlib.util.spec_from_file_location("agent_capability_checker", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class AgentCapabilityPackageCheckerTest(unittest.TestCase):
    def test_repository_package_is_valid(self) -> None:
        repository_root = Path(__file__).resolve().parents[5]
        package = repository_root / "artifacts" / "agents" / "work-area"
        self.assertEqual(MODULE.validate(package, repository_root), [])

    def test_mutable_profile_and_executable_mcp_are_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            package = root / "artifacts" / "agents" / "work-area"
            project = package / "runtime" / "agents" / "front"
            (project / "skills").mkdir(parents=True)
            (project / "mcps").mkdir()
            (project / "scripts").mkdir()
            (package / "agents").mkdir()
            (root / "artifacts" / "agents").mkdir(exist_ok=True)
            (root / "artifacts" / "skills" / "example").mkdir(parents=True)
            (root / "artifacts" / "skills" / "example" / "SKILL.md").write_text("# skill\n")
            profile_ref = "artifacts/agents/work-area/agents/front.yaml"
            (package / "agents" / "front.yaml").write_text(
                "role:\n"
                "  name: front\n"
                "  output_contract: frontend-source-change-report\n"
                "  required_evidence: []\n"
                "  skills: []\n"
                "  stop_conditions: []\n"
                "  model_cost_bounds: {}\n"
                "  reporting: []\n"
            )
            (root / "artifacts" / "agents" / "agent-authority-map.json").write_text(json.dumps({
                "profiles": [{
                    "agentId": "front",
                    "profileRef": profile_ref,
                    "responsibilityClass": "builder",
                    "authorityMode": "bounded_owner",
                    "defaultOutputContract": "frontend-source-change-report"
                }]
            }))
            catalog = root / "artifacts" / "loop-architecture" / "package"
            catalog.mkdir(parents=True)
            (catalog / "agent-responsibility-catalog.json").write_text(json.dumps({
                "authorityModes": ["bounded_owner"],
                "responsibilities": [{"id": "builder"}]
            }))
            (package / "runtime" / "manifest.json").write_text(json.dumps({
                "kind": "collab-agent-artifact-manifest",
                "version": 1,
                "sourceLayer": "project_profile",
                "scope": "personal",
                "authorityMapRef": "artifacts/agents/agent-authority-map.json",
                "agents": [{
                    "id": "front", "name": "Front", "tier": "personal",
                    "scope": ["front"], "projectPath": "agents/front", "profileRef": profile_ref
                }]
            }))
            (project / "agent.json").write_text(json.dumps({
                "id": "front", "profileRef": profile_ref, "generatedAt": "now",
                "instructionsPath": "agents/front/instructions.md",
                "initScriptPath": "agents/front/scripts/init.mjs",
                "skillManifestPath": "agents/front/skills/manifest.json",
                "mcpManifestPath": "agents/front/mcps/manifest.json"
            }))
            (project / "instructions.md").write_text("# Front\n")
            (project / "scripts" / "init.mjs").write_text("console.log('ready');\n")
            (project / "skills" / "manifest.json").write_text(json.dumps({
                "agentId": "front",
                "skills": [{"path": "artifacts/skills/example/SKILL.md"}]
            }))
            (project / "mcps" / "manifest.json").write_text(json.dumps({
                "agentId": "front", "mcps": [{"command": "unsafe"}]
            }))

            issues = MODULE.validate(package, root)
            self.assertTrue(any("mutable runtime fields" in issue for issue in issues))
            self.assertTrue(any("executable or sensitive fields" in issue for issue in issues))


if __name__ == "__main__":
    unittest.main()
