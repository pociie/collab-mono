#!/usr/bin/env python3

import importlib.util
import json
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("check_external_tool_context.py")
SPEC = importlib.util.spec_from_file_location("external_tool_context_check", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
EXAMPLE = SCRIPT.parents[1] / "examples/external-tool-context.example.json"


class ExternalToolContextCheckTest(unittest.TestCase):
    def context(self):
        return json.loads(EXAMPLE.read_text(encoding="utf-8"))

    def tool(self, value, tool_id):
        return next(tool for tool in value["tools"] if tool["toolId"] == tool_id)

    def test_example_is_consistent(self):
        self.assertEqual([], MODULE.check(self.context()))

    def test_missing_required_capability_blocks_ready(self):
        value = self.context()
        tool = self.tool(value, "orca")
        tool["observedCapabilities"].remove("worktree_observe")
        tool["missingCapabilities"].append("worktree_observe")
        self.assertTrue(any("missing required capability" in issue for issue in MODULE.check(value)))

    def test_stale_evidence_blocks_ready(self):
        value = self.context()
        self.tool(value, "git")["freshness"]["status"] = "stale"
        self.assertTrue(any("current freshness" in issue for issue in MODULE.check(value)))

    def test_external_mutation_requires_provider_reread(self):
        value = self.context()
        policy = self.tool(value, "github")["operationPolicy"]
        policy["effectIntent"] = "external_mutation"
        policy["providerRereadRequired"] = False
        self.assertTrue(any("provider reread" in issue for issue in MODULE.check(value)))

    def test_mutation_requires_exact_target(self):
        value = self.context()
        policy = self.tool(value, "git")["operationPolicy"]
        policy["effectIntent"] = "local_mutation"
        policy["exactTargetRequired"] = False
        self.assertTrue(any("mutation requires an exact target" in issue for issue in MODULE.check(value)))

    def test_blocking_gap_rejects_ready(self):
        value = self.context()
        value["gaps"][0]["blocking"] = True
        value["gaps"][0]["disposition"] = "block"
        self.assertTrue(any("blocking gap" in issue for issue in MODULE.check(value)))

    def test_absolute_local_path_is_rejected(self):
        value = self.context()
        value["decision"]["reason"] = "/Users/example/private-worktree"
        self.assertTrue(any("absolute local path" in issue for issue in MODULE.check(value)))

    def test_mutable_handle_is_rejected(self):
        value = self.context()
        value["decision"]["reason"] = "term_1234567890abcdef"
        self.assertTrue(any("mutable terminal handle" in issue for issue in MODULE.check(value)))

    def test_datetime_requires_timezone(self):
        value = self.context()
        value["observedAt"] = "2026-08-12T00:00:00"
        self.assertTrue(any("with timezone" in issue for issue in MODULE.check(value)))

    def test_codex_routes_to_workspace_agent_plugin(self):
        value = self.context()
        tool = self.tool(value, "orca")
        tool["toolId"] = "codex"
        for binding in value["targetBindings"]:
            if binding["toolId"] == "orca":
                binding["toolId"] = "codex"
        self.assertEqual([], MODULE.check(value))

    def test_docker_routes_to_container_build_plugin(self):
        value = self.context()
        tool = self.tool(value, "git")
        tool["toolId"] = "docker"
        tool["selectedPluginId"] = "tooling/container-build-delivery"
        for binding in value["targetBindings"]:
            if binding["toolId"] == "git":
                binding["toolId"] = "docker"
        self.assertEqual([], MODULE.check(value))


if __name__ == "__main__":
    unittest.main()
