#!/usr/bin/env python3

import importlib.util
import json
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("check_user_understanding_projection.py")
SPEC = importlib.util.spec_from_file_location("user_understanding_projection_check", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
ROOT = SCRIPT.parents[1]
PERSONA_EXAMPLE = ROOT / "examples/engineering-user-persona-projection.example.json"
SUPPORT_EXAMPLE = ROOT / "examples/mode-user-support-projection.investigation.example.json"
DELIVERY_EXAMPLE = ROOT / "examples/mode-user-support-delivery-binding.shared-team.example.json"


class UserUnderstandingProjectionTest(unittest.TestCase):
    def load(self, path):
        return json.loads(path.read_text(encoding="utf-8"))

    def resign(self, value):
        value["integrity"]["digest"] = "sha256:" + MODULE.canonical_digest(value)
        return value

    def issues(self, value):
        return MODULE.check(self.resign(value))

    def test_examples_are_consistent(self):
        self.assertEqual([], MODULE.check(self.load(PERSONA_EXAMPLE)))
        self.assertEqual([], MODULE.check(self.load(SUPPORT_EXAMPLE)))
        self.assertEqual([], MODULE.check(self.load(DELIVERY_EXAMPLE)))

    def test_schemas_and_catalogs_are_json(self):
        paths = [
            ROOT / "schemas/engineering-user-persona-projection.schema.json",
            ROOT / "schemas/mode-user-support-projection.schema.json",
            ROOT / "schemas/mode-user-support-delivery-binding.schema.json",
            MODULE.PERSONA_POLICY,
            MODULE.SUPPORT_PROFILE_CATALOG,
            MODULE.RUBRIC_CATALOG,
            MODULE.METRIC_CATALOG,
            MODULE.DELIVERY_RUBRIC_CATALOG,
        ]
        for path in paths:
            self.assertIsInstance(self.load(path), dict)

    def test_persona_identity_storage_is_rejected(self):
        value = self.load(PERSONA_EXAMPLE)
        value["subject"]["identityStored"] = True
        self.assertTrue(any("must not store identity" in issue for issue in self.issues(value)))

    def test_synthetic_evidence_cannot_support_task_user(self):
        value = self.load(PERSONA_EXAMPLE)
        evidence = value["evidenceItems"][0]
        evidence["evidenceClass"] = "synthetic_simulation"
        evidence["sourceClass"] = "synthetic_fixture"
        self.assertTrue(any("incompatible with task_user" in issue for issue in self.issues(value)))

    def test_persona_attribute_must_retain_universal_prohibited_uses(self):
        value = self.load(PERSONA_EXAMPLE)
        value["attributes"][0]["prohibitedUses"].remove("authority")
        self.assertTrue(any("universal prohibited use" in issue for issue in self.issues(value)))

    def test_persona_cannot_outlive_seven_days(self):
        value = self.load(PERSONA_EXAMPLE)
        value["boundary"]["expiresAt"] = "2026-09-25T09:00:00+09:00"
        self.assertTrue(any("within 168 hours" in issue for issue in self.issues(value)))

    def test_support_requires_exact_eight_facets(self):
        value = self.load(SUPPORT_EXAMPLE)
        value["facets"].pop()
        self.assertTrue(any("exact eight core facets" in issue for issue in self.issues(value)))

    def test_model_hypothesis_cannot_support_user_context(self):
        value = self.load(SUPPORT_EXAMPLE)
        value["facets"][0]["sourceObservations"][0]["sourceClass"] = "model_hypothesis"
        self.assertTrue(any("model hypothesis" in issue for issue in self.issues(value)))

    def test_mode_profile_mismatch_is_rejected(self):
        value = self.load(SUPPORT_EXAMPLE)
        value["modeBinding"]["supportProfileRef"] = "mode-user-support:communication:v1"
        self.assertTrue(any("supportProfileRef" in issue for issue in self.issues(value)))

    def test_required_mode_lens_cannot_be_hidden(self):
        value = self.load(SUPPORT_EXAMPLE)
        value["modeLenses"][0]["coverage"] = "missing"
        value["modeLenses"][0]["sourceObservations"] = []
        self.assertTrue(any("unresolved required mode lenses" in issue for issue in self.issues(value)))
        self.assertTrue(any("ready terminal" in issue for issue in self.issues(value)))

    def test_persona_attribute_must_be_selected(self):
        value = self.load(SUPPORT_EXAMPLE)
        value["personaBindings"][0]["selectedAttributeRefs"] = []
        self.assertTrue(any("unselected persona attributes" in issue for issue in self.issues(value)))

    def test_recipient_cannot_receive_whole_persona(self):
        value = self.load(SUPPORT_EXAMPLE)
        value["recipientProjections"][0]["wholePersonaDisclosed"] = True
        self.assertTrue(any("whole persona" in issue for issue in self.issues(value)))

    def test_support_item_cannot_drop_authority_non_effect(self):
        value = self.load(SUPPORT_EXAMPLE)
        value["supportItems"][0]["prohibitedUses"].remove("authority")
        self.assertTrue(any("universal non-effects" in issue for issue in self.issues(value)))

    def test_unavailable_metric_must_preserve_null(self):
        value = self.load(SUPPORT_EXAMPLE)
        value["observations"]["metricRecords"][1]["value"] = 0
        self.assertTrue(any("preserve null" in issue for issue in self.issues(value)))

    def test_raw_prompt_is_rejected(self):
        value = self.load(SUPPORT_EXAMPLE)
        value["rawPrompt"] = "private prompt body"
        issues = self.issues(value)
        self.assertTrue(any("unknown top-level" in issue for issue in issues))
        self.assertTrue(any("forbidden content-bearing" in issue for issue in issues))

    def test_integrity_detects_change(self):
        value = self.load(SUPPORT_EXAMPLE)
        value["revision"] = "revision:changed"
        self.assertTrue(any("integrity.digest mismatch" in issue for issue in MODULE.check(value)))

    def test_team_context_cannot_become_individual_preference(self):
        value = self.load(DELIVERY_EXAMPLE)
        team = next(row for row in value["audienceContexts"] if row["scope"] == "team")
        team["representsIndividualPreference"] = True
        self.assertTrue(any("may not become individual preference" in issue for issue in self.issues(value)))

    def test_single_member_cannot_define_team_context(self):
        value = self.load(DELIVERY_EXAMPLE)
        team = next(row for row in value["audienceContexts"] if row["scope"] == "team")
        team["singleMemberGeneralization"] = True
        self.assertTrue(any("single-member generalization" in issue for issue in self.issues(value)))

    def test_consumer_binding_must_be_unique_and_minimized(self):
        value = self.load(DELIVERY_EXAMPLE)
        value["consumerBindings"][1]["consumerRef"] = value["consumerBindings"][0]["consumerRef"]
        self.assertTrue(any("one minimized binding" in issue for issue in self.issues(value)))

    def test_consumer_cannot_outlive_support_projection(self):
        value = self.load(DELIVERY_EXAMPLE)
        value["consumerBindings"][0]["expiresAt"] = "2026-09-01T09:00:00+09:00"
        self.assertTrue(any("cannot outlive support projection" in issue for issue in self.issues(value)))

    def test_delivery_must_retain_all_timely_checkpoints(self):
        value = self.load(DELIVERY_EXAMPLE)
        value["rubricBinding"]["checkpointIds"].remove("post_outcome_join")
        self.assertTrue(any("every timely rubric checkpoint" in issue for issue in self.issues(value)))


if __name__ == "__main__":
    unittest.main()
