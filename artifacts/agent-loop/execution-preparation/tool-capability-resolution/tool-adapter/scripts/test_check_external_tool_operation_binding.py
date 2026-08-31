#!/usr/bin/env python3

import copy
import importlib.util
import json
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("check_external_tool_operation_binding.py")
SPEC = importlib.util.spec_from_file_location("external_tool_operation_binding_check", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
PACKAGE = SCRIPT.parents[1]
AMBIENT = PACKAGE / "examples/external-tool-operation-binding.ambient-notice.example.json"
TARGETED = PACKAGE / "examples/external-tool-operation-binding.targeted-lifecycle.example.json"
SCHEMA = PACKAGE / "schemas/external-tool-operation-binding.schema.json"


class ExternalToolOperationBindingCheckTest(unittest.TestCase):
    def load(self, path):
        return json.loads(path.read_text(encoding="utf-8"))

    def ambient(self):
        return copy.deepcopy(self.load(AMBIENT))

    def targeted(self):
        return copy.deepcopy(self.load(TARGETED))

    def test_examples_are_consistent(self):
        self.assertEqual([], MODULE.check(self.ambient()))
        self.assertEqual([], MODULE.check(self.targeted()))

    def test_schema_identifies_closed_report_only_binding(self):
        schema = self.load(SCHEMA)
        self.assertEqual("external-tool-operation-binding.schema.json", schema["$id"])
        self.assertFalse(schema["additionalProperties"])
        self.assertEqual(
            "external-tool-operation-binding/v1",
            schema["properties"]["kind"]["const"],
        )
        self.assertEqual("report_only", schema["properties"]["status"]["const"])

    def test_worktree_broadcast_cannot_be_actionable(self):
        value = self.targeted()
        value["event"]["scope"] = "worktree_observers"
        value["event"]["recipient"]["kind"] = "observer_group"
        issues = MODULE.check(value)
        self.assertTrue(any("one actionable recipient" in issue for issue in issues))
        self.assertTrue(any("cannot target a group" in issue for issue in issues))

    def test_ambient_notice_cannot_change_assignment_or_request_ack(self):
        value = self.ambient()
        value["event"]["acknowledgement"] = "required"
        value["event"]["assignmentEffect"] = "apply_to_bound_assignment"
        value["instruction"]["instructionRef"] = "instruction:foreign-task"
        value["instruction"]["instructionDigest"] = "a" * 64
        issues = MODULE.check(value)
        self.assertTrue(any("must not request acknowledgement" in issue for issue in issues))
        self.assertTrue(any("preserve every existing assignment" in issue for issue in issues))
        self.assertTrue(any("must not contain a task instruction" in issue for issue in issues))

    def test_actionable_event_requires_exact_recipient_tuple(self):
        value = self.targeted()
        value["event"]["recipient"]["sessionRef"] = None
        value["event"]["recipient"]["attemptRef"] = None
        value["event"]["recipient"]["runRef"] = None
        issues = MODULE.check(value)
        self.assertTrue(any("exact sessionRef" in issue for issue in issues))
        self.assertTrue(any("exact attemptRef" in issue for issue in issues))
        self.assertTrue(any("run ref" in issue for issue in issues))

    def test_recipient_assignment_cannot_converge_on_foreign_work(self):
        value = self.targeted()
        value["event"]["recipient"]["assignmentRef"] = "assignment:writer-b:revision-1"
        self.assertTrue(
            any("recipient assignment" in issue for issue in MODULE.check(value))
        )

    def test_instruction_requires_digest_and_owner_guide(self):
        value = self.targeted()
        value["instruction"]["ownerGuideRequired"] = False
        value["instruction"]["instructionDigest"] = None
        issues = MODULE.check(value)
        self.assertTrue(any("instruction digest" in issue for issue in issues))
        self.assertTrue(any("selected owner guide" in issue for issue in issues))

    def test_mutation_requires_target_gates_reread_and_idempotency(self):
        value = self.targeted()
        value["operation"]["exactTargetRequired"] = False
        value["operation"]["exactTargetRef"] = None
        value["operation"]["gateRefs"] = []
        value["operation"]["providerReread"] = "not_required"
        value["operation"]["idempotencyKeyRef"] = None
        issues = MODULE.check(value)
        self.assertTrue(any("exact target" in issue for issue in issues))
        self.assertTrue(any("authority gates" in issue for issue in issues))
        self.assertTrue(any("provider reread" in issue for issue in issues))
        self.assertTrue(any("idempotency" in issue for issue in issues))

    def test_ownership_and_source_effects_cannot_bypass_mutation_gates(self):
        for event_class, effect_class in (
            ("ownership_effect", "orchestration_mutation"),
            ("source_effect", "source_publish"),
        ):
            with self.subTest(event_class=event_class):
                value = self.targeted()
                value["event"]["class"] = event_class
                value["event"]["assignmentEffect"] = (
                    "transfer_by_separate_receipt"
                    if event_class == "ownership_effect"
                    else "apply_to_bound_assignment"
                )
                value["operation"]["effectClass"] = effect_class
                value["operation"]["exactTargetRequired"] = False
                value["operation"]["exactTargetRef"] = None
                value["operation"]["gateRefs"] = []
                issues = MODULE.check(value)
                self.assertTrue(any("exact target" in issue for issue in issues))
                self.assertTrue(any("authority gates" in issue for issue in issues))

    def test_portable_binding_cannot_widen_authority(self):
        value = self.targeted()
        value["authority"]["executionAuthorized"] = True
        value["authority"]["ownershipTransferred"] = True
        self.assertTrue(
            any("cannot grant execution" in issue for issue in MODULE.check(value))
        )

    def test_provider_command_and_raw_command_field_are_rejected(self):
        value = self.targeted()
        value["tool"]["ownerGuideRevisionRef"] = "orca terminals send exact-target"
        value["command"] = "opaque"
        issues = MODULE.check(value)
        self.assertTrue(any("provider command" in issue for issue in issues))
        self.assertTrue(any("forbidden executable" in issue for issue in issues))

    def test_mutable_local_locators_are_rejected(self):
        value = self.targeted()
        value["evidence"]["preEffectRefs"] = [
            "/Users/example/private-worktree",
            "term_1234567890abcdef",
        ]
        issues = MODULE.check(value)
        self.assertTrue(any("absolute local locator" in issue for issue in issues))
        self.assertTrue(any("mutable terminal handle" in issue for issue in issues))


if __name__ == "__main__":
    unittest.main()
