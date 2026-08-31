#!/usr/bin/env python3

import importlib.util
import json
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("check_mode_reasoning_envelope.py")
SPEC = importlib.util.spec_from_file_location("mode_reasoning_check", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
ROOT = SCRIPT.parents[1]
EXAMPLE = ROOT / "examples/mode-reasoning-envelope.example.json"
SCHEMA = ROOT / "schemas/mode-reasoning-envelope.schema.json"
LEGACY = ROOT / "vocabularies/legacy-how-context-mapping.json"


class ModeReasoningEnvelopeCheckTest(unittest.TestCase):
    def record(self):
        return json.loads(EXAMPLE.read_text(encoding="utf-8"))

    def resign(self, value):
        value["integrity"]["digest"] = "sha256:" + MODULE.canonical_digest(value)
        return value

    def issues(self, value):
        return MODULE.check(self.resign(value))

    def test_example_is_consistent(self):
        self.assertEqual([], MODULE.check(self.record()))

    def test_schema_catalog_and_legacy_mapping_are_json(self):
        schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
        legacy = json.loads(LEGACY.read_text(encoding="utf-8"))
        self.assertEqual("mode-reasoning-envelope.schema.json", schema["$id"])
        self.assertEqual("prompt-how-context/v1", legacy["sourceKind"])
        self.assertEqual(MODULE.MODES, set(MODULE.catalog_model([])["profiles"]))

    def test_mode_profile_must_match(self):
        value = self.record()
        value["profile"]["profileId"] = "mode-reasoning:loop:v1"
        self.assertTrue(any("profileId must match" in issue for issue in self.issues(value)))

    def test_required_operator_is_enforced(self):
        value = self.record()
        value["reasoningEnvelope"]["operatorRefs"].pop()
        self.assertTrue(any("required then activated" in issue for issue in self.issues(value)))

    def test_prohibited_operator_is_rejected(self):
        value = self.record()
        value["reasoningEnvelope"]["operatorRefs"].append("work_decomposition")
        self.assertTrue(any("prohibited operator" in issue for issue in self.issues(value)))

    def test_operator_order_is_enforced(self):
        value = self.record()
        operators = value["reasoningEnvelope"]["operatorRefs"]
        operators[0], operators[1] = operators[1], operators[0]
        self.assertTrue(any("catalog order" in issue for issue in self.issues(value)))

    def test_eligible_requires_every_mode_lens(self):
        value = self.record()
        claim = next(item for item in value["context"]["claims"] if item["lensId"] == "avoidance")
        claim["disposition"] = "omit"
        value["context"]["includedClaimRefs"].remove(claim["claimRef"])
        value["context"]["omittedClaimRefs"].append(claim["claimRef"])
        self.assertTrue(any("required context lenses" in issue for issue in self.issues(value)))

    def test_model_hypothesis_cannot_be_included(self):
        value = self.record()
        claim = next(item for item in value["context"]["claims"] if item["sourceClass"] == "model_hypothesis")
        claim["disposition"] = "include"
        claim["evidenceRefs"] = ["evidence:synthetic"]
        value["context"]["omittedClaimRefs"].remove(claim["claimRef"])
        value["context"]["includedClaimRefs"].append(claim["claimRef"])
        self.assertTrue(any("may not be included" in issue for issue in self.issues(value)))

    def test_confirmed_profile_must_expire(self):
        value = self.record()
        claim = next(item for item in value["context"]["claims"] if item["sourceClass"] == "confirmed_profile")
        claim["expiresAt"] = None
        self.assertTrue(any("must expire" in issue for issue in self.issues(value)))

    def test_aggregate_score_is_rejected(self):
        value = self.record()
        value["rubric"]["aggregateScoreAllowed"] = True
        self.assertTrue(any("aggregate scores" in issue for issue in self.issues(value)))

    def test_selected_mode_criteria_are_required(self):
        value = self.record()
        value["rubric"]["criteria"] = [
            row for row in value["rubric"]["criteria"]
            if row["criterionId"] != "single_task.validation_alignment"
        ]
        self.assertTrue(any("missing selected profile criteria" in issue for issue in self.issues(value)))

    def test_eligible_rejects_unresolved_mandatory(self):
        value = self.record()
        criterion = next(row for row in value["rubric"]["criteria"] if row["criterionId"] == "single_task.validation_alignment")
        criterion["anchor"] = "unavailable"
        criterion["evidenceRefs"] = []
        criterion["limitationRefs"] = ["limitation:validation-not-run"]
        criterion["nextActionRef"] = "action:run-focused-validation"
        self.assertTrue(any("eligible result requires all mandatory" in issue for issue in self.issues(value)))

    def test_reasoning_budget_is_advisory(self):
        value = self.record()
        value["reasoningBudgetHint"]["advisoryOnly"] = False
        self.assertTrue(any("reasoning budget must be advisory" in issue for issue in self.issues(value)))

    def test_unavailable_metric_preserves_null(self):
        value = self.record()
        metric = next(row for row in value["observations"]["metricRecords"] if row["state"] == "unavailable")
        metric["value"] = 0
        self.assertTrue(any("preserve null observations" in issue for issue in self.issues(value)))

    def test_raw_prompt_field_is_rejected(self):
        value = self.record()
        value["rawPrompt"] = "private prompt body"
        issues = self.issues(value)
        self.assertTrue(any("unknown top-level" in issue for issue in issues))
        self.assertTrue(any("forbidden content-bearing" in issue for issue in issues))

    def test_catalog_digest_must_match(self):
        value = self.record()
        value["catalogBinding"]["profileCatalogDigest"] = "sha256:" + "0" * 64
        self.assertTrue(any("profileCatalogDigest" in issue for issue in self.issues(value)))

    def test_user_support_delivery_must_match_consumer(self):
        value = self.record()
        value["input"]["modeUserSupportDeliveryBinding"]["consumerRef"] = "consumer:other"
        self.assertTrue(any("must match envelope consumer" in issue for issue in self.issues(value)))

    def test_user_support_delivery_must_be_fresh_at_consumption(self):
        value = self.record()
        value["input"]["modeUserSupportDeliveryBinding"]["expiresAt"] = "2026-08-19T09:00:00+09:00"
        self.assertTrue(any("is stale for this consumer" in issue for issue in self.issues(value)))

    def test_explicit_absence_of_user_support_is_valid(self):
        value = self.record()
        value["input"]["modeUserSupportDeliveryBinding"] = None
        self.assertFalse(any("mode user support delivery" in issue for issue in self.issues(value)))

    def test_integrity_detects_change(self):
        value = self.record()
        value["revision"] = "v2"
        self.assertTrue(any("integrity.digest mismatch" in issue for issue in MODULE.check(value)))


if __name__ == "__main__":
    unittest.main()
