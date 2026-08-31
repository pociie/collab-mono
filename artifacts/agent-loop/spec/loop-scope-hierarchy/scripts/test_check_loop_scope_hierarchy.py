#!/usr/bin/env python3

from __future__ import annotations

import copy
import importlib.util
import json
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("check_loop_scope_hierarchy.py")
SPEC = importlib.util.spec_from_file_location("loop_scope_hierarchy", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
PACKAGE = SCRIPT.parents[1]


class LoopScopeHierarchyTest(unittest.TestCase):
    def example(self, name: str):
        return json.loads((PACKAGE / "examples" / name).read_text(encoding="utf-8"))

    def messages(self, record):
        return MODULE.validate_binding(record)

    def test_all_examples_are_valid(self):
        for path in sorted((PACKAGE / "examples").glob("*.json")):
            with self.subTest(path=path.name):
                self.assertEqual([], MODULE.validate_binding(json.loads(path.read_text(encoding="utf-8"))))

    def test_registry_covers_every_loop_and_keeps_unknowns_report_only(self):
        registry = json.loads(
            (PACKAGE / "vocabularies" / "loop-scope-registry.json").read_text(encoding="utf-8")
        )
        issues, warnings = MODULE.validate_registry(registry)
        self.assertEqual([], issues)
        self.assertGreater(len(warnings), 0)
        strict_issues, strict_warnings = MODULE.validate_registry(registry, strict=True)
        self.assertGreater(len(strict_issues), 0)
        self.assertEqual([], strict_warnings)

    def test_bound_loop_manifests_reference_the_exact_binding(self):
        registry = json.loads(
            (PACKAGE / "vocabularies" / "loop-scope-registry.json").read_text(encoding="utf-8")
        )
        for entry in registry["entries"]:
            if entry["classificationState"] == "bound":
                self.assertEqual(
                    entry["bindingRef"], MODULE.manifest_scope_binding_ref(entry["loopRef"])
                )

    def test_framework_parent_is_rejected(self):
        record = self.example("framework-workflow-pattern-execution.example.json")
        record["scope"]["parentKind"] = "framework"
        record["scope"]["parentRef"] = "framework:other"
        self.assertTrue(any("framework scope must not" in item for item in self.messages(record)))

    def test_team_requires_framework_parent(self):
        record = self.example("team-visual-parity-remediation.example.json")
        record["scope"]["parentKind"] = "team"
        self.assertTrue(any("team scope requires" in item for item in self.messages(record)))

    def test_personal_direct_framework_parent_requires_exception(self):
        record = self.example("personal-engineering-loop-template.example.json")
        del record["scope"]["parentExceptionReasonCode"]
        self.assertTrue(any("no_team_context_selected" in item for item in self.messages(record)))

    def test_child_cannot_drop_prohibited_widening_floor(self):
        record = self.example("team-visual-parity-remediation.example.json")
        record["inheritance"]["prohibitedWidening"].remove("authority")
        self.assertTrue(any("prohibitedWidening" in item for item in self.messages(record)))

    def test_runtime_instance_cannot_be_reusable(self):
        record = self.example("personal-engineering-loop-template.example.json")
        record["runtime"]["runtimeInstanceReusable"] = True
        self.assertTrue(any("must not be reusable" in item for item in self.messages(record)))

    def test_mcp_binding_requires_trust_approval_and_readback(self):
        record = self.example("personal-engineering-loop-template.example.json")
        binding = next(item for item in record["componentBindings"] if item["kind"] == "mcp_binding")
        binding["capabilityPolicy"]["readbackRequired"] = False
        self.assertTrue(any("requires read-back" in item for item in self.messages(record)))

    def test_sensitive_fields_are_rejected(self):
        record = self.example("personal-engineering-loop-template.example.json")
        record["rawPrompt"] = "do not retain"
        messages = self.messages(record)
        self.assertTrue(any("unknown top-level" in item for item in messages))
        self.assertTrue(any("sensitive" in item for item in messages))

    def test_binding_subject_must_match_registry_loop(self):
        registry = json.loads(
            (PACKAGE / "vocabularies" / "loop-scope-registry.json").read_text(encoding="utf-8")
        )
        changed = copy.deepcopy(registry)
        first_bound = next(item for item in changed["entries"] if item["classificationState"] == "bound")
        first_bound["loopRef"] = "artifacts/agent-loop/design/design-editor/loop.yaml"
        issues, _ = MODULE.validate_registry(changed)
        self.assertTrue(any("coverage mismatch" in item or "does not match" in item for item in issues))


if __name__ == "__main__":
    unittest.main()
