#!/usr/bin/env python3

import importlib.util
import json
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("check_prompt_engineering_contract.py")
SPEC = importlib.util.spec_from_file_location("prompt_contract_check", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
ROOT = SCRIPT.parents[1]
EXAMPLE = ROOT / "examples/prompt-engineering-contract.example.json"
SCHEMA = ROOT / "schemas/prompt-engineering-contract.schema.json"
VOCABULARY = ROOT / "vocabularies/prompt-method-catalog.json"


class PromptEngineeringContractCheckTest(unittest.TestCase):
    def contract(self):
        return json.loads(EXAMPLE.read_text(encoding="utf-8"))

    def test_example_is_consistent(self):
        self.assertEqual([], MODULE.check(self.contract()))

    def test_schema_and_vocabulary_are_json(self):
        schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
        vocabulary = json.loads(VOCABULARY.read_text(encoding="utf-8"))
        self.assertEqual("prompt-engineering-contract.schema.json", schema["$id"])
        self.assertEqual(MODULE.METHODS, {item["id"] for item in vocabulary["methods"]})

    def test_authority_widening_is_rejected(self):
        value = self.contract()
        value["instructionLayers"][3]["mayWidenAuthority"] = True
        self.assertTrue(any("may not widen authority" in issue for issue in MODULE.check(value)))

    def test_content_bearing_prompt_field_is_rejected(self):
        value = self.contract()
        value["promptText"] = "do the task"
        issues = MODULE.check(value)
        self.assertTrue(any("unknown top-level" in issue for issue in issues))
        self.assertTrue(any("forbidden content-bearing" in issue for issue in issues))

    def test_dynamic_agent_requires_projection_layer(self):
        value = self.contract()
        value["instructionLayers"] = [
            layer for layer in value["instructionLayers"] if layer["kind"] != "knowledge_projection"
        ]
        for index, layer in enumerate(value["instructionLayers"]):
            layer["order"] = index
        self.assertTrue(any("dynamic_agent requires knowledge_projection" in issue for issue in MODULE.check(value)))

    def test_self_consistency_requires_samples_and_aggregator(self):
        value = self.contract()
        method = json.loads(json.dumps(value["methods"][0]))
        method["id"] = "self_consistency"
        value["methods"].append(method)
        issues = MODULE.check(value)
        self.assertTrue(any("aggregatorRef" in issue for issue in issues))
        self.assertTrue(any("maxSamples between two" in issue for issue in issues))

    def test_feedback_revision_is_bounded(self):
        value = self.contract()
        revision = next(item for item in value["methods"] if item["id"] == "external_feedback_revision")
        revision["budget"]["maxRevisions"] = 3
        self.assertTrue(any("between one and two" in issue for issue in MODULE.check(value)))

    def test_uncertain_effect_must_reread_then_stop(self):
        value = self.contract()
        value["toolPolicy"]["onUncertainEffect"] = "retry"
        self.assertTrue(any("uncertain effects" in issue for issue in MODULE.check(value)))

    def test_waits_are_bounded_per_fingerprint(self):
        value = self.contract()
        value["stopping"]["maxWaitsPerFingerprint"] = 10
        self.assertTrue(any("maxWaitsPerFingerprint" in issue for issue in MODULE.check(value)))

    def test_privacy_retention_is_rejected(self):
        value = self.contract()
        value["privacy"]["storeTranscripts"] = True
        self.assertTrue(any("storeTranscripts must be false" in issue for issue in MODULE.check(value)))

    def test_integrity_detects_changes(self):
        value = self.contract()
        value["revision"] = "v2"
        self.assertTrue(any("integrity.digest mismatch" in issue for issue in MODULE.check(value)))


if __name__ == "__main__":
    unittest.main()
