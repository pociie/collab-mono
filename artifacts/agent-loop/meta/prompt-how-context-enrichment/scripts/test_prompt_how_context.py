#!/usr/bin/env python3

import importlib.util
import json
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("check_prompt_how_context.py")
SPEC = importlib.util.spec_from_file_location("prompt_how_context_check", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
ROOT = SCRIPT.parents[1]
EXAMPLE = ROOT / "examples/prompt-how-context.example.json"
SCHEMA = ROOT / "schemas/prompt-how-context.schema.json"


class PromptHowContextCheckTest(unittest.TestCase):
    def record(self):
        return json.loads(EXAMPLE.read_text(encoding="utf-8"))

    def resign(self, value):
        value["integrity"]["digest"] = "sha256:" + MODULE.canonical_digest(value)
        return value

    def issues(self, value):
        return MODULE.check(self.resign(value))

    def test_example_is_consistent(self):
        self.assertEqual([], MODULE.check(self.record()))

    def test_schema_and_local_policies_are_json(self):
        schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
        self.assertEqual("prompt-how-context.schema.json", schema["$id"])
        self.assertEqual(
            MODULE.FACETS,
            {item["id"] for item in json.loads(MODULE.FACET_CATALOG.read_text())["facets"]},
        )

    def test_all_eight_facets_are_required(self):
        value = self.record()
        value["facets"].pop()
        self.assertTrue(any("exact eight facets" in issue for issue in self.issues(value)))

    def test_model_hypothesis_cannot_assert_user_context(self):
        value = self.record()
        observation = value["facets"][1]["sourceObservations"][0]
        observation["sourceClass"] = "model_hypothesis"
        self.assertTrue(any("user-specific context" in issue for issue in self.issues(value)))

    def test_material_gap_requires_divergent_signatures(self):
        value = self.record()
        value["gaps"][0]["plausibleBranchCount"] = 1
        value["gaps"][0]["branchSignatureRefs"] = ["signature:only-one"]
        self.assertTrue(any("at least two divergent" in issue for issue in self.issues(value)))

    def test_question_selection_is_lexicographic(self):
        value = self.record()
        value["clarification"]["questionCandidates"][0]["selected"] = False
        value["clarification"]["questionCandidates"][1]["selected"] = True
        value["clarification"]["selectedQuestionRefs"] = ["question:generic-storage-preference"]
        value["gaps"][0]["selectedQuestionRef"] = "question:generic-storage-preference"
        self.assertTrue(any("lexicographically best" in issue for issue in self.issues(value)))

    def test_aggregate_score_is_rejected(self):
        value = self.record()
        value["rubric"]["aggregateScoreAllowed"] = True
        self.assertTrue(any("aggregate scores" in issue for issue in self.issues(value)))

    def test_ready_cannot_hide_material_gap(self):
        value = self.record()
        value["terminal"]["disposition"] = "ready"
        value["terminal"]["nextOwnerRef"] = None
        value["terminal"]["nextActionRef"] = None
        self.assertTrue(any("ready disposition" in issue for issue in self.issues(value)))

    def test_context_terminal_requires_matching_route(self):
        value = self.record()
        value["terminal"]["disposition"] = "needs_user_context"
        self.assertTrue(any("needs_user_context requires" in issue for issue in self.issues(value)))

    def test_unavailable_metric_cannot_contain_a_value(self):
        value = self.record()
        metric = next(
            item for item in value["observations"]["metricRecords"]
            if item["metricId"] == "how_context.false_ask"
        )
        metric["value"] = 0
        self.assertTrue(any("preserve null observations" in issue for issue in self.issues(value)))

    def test_mode_selection_cannot_be_claimed(self):
        value = self.record()
        value["modeBinding"]["mayChangeMode"] = True
        self.assertTrue(any("may not select or change" in issue for issue in self.issues(value)))

    def test_ephemeral_rubric_expires_within_seven_days(self):
        value = self.record()
        value["rubric"]["expiresAt"] = "2026-09-24T09:00:00+09:00"
        self.assertTrue(any("within 168 hours" in issue for issue in self.issues(value)))

    def test_raw_prompt_field_is_rejected(self):
        value = self.record()
        value["rawPrompt"] = "untracked private prompt body"
        issues = self.issues(value)
        self.assertTrue(any("unknown top-level" in issue for issue in issues))
        self.assertTrue(any("forbidden content-bearing" in issue for issue in issues))

    def test_integrity_detects_change(self):
        value = self.record()
        value["revision"] = "v2"
        self.assertTrue(any("integrity.digest mismatch" in issue for issue in MODULE.check(value)))


if __name__ == "__main__":
    unittest.main()
