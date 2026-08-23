#!/usr/bin/env python3

import importlib.util
import json
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("check_operational_observation.py")
SPEC = importlib.util.spec_from_file_location("operational_observation", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
ROOT = Path(__file__).resolve().parents[1]
EXAMPLE = ROOT / "examples/orca-history-baseline.example.json"
CATALOG = ROOT / "vocabularies/operational-metric-catalog.json"


class OperationalObservationTest(unittest.TestCase):
    def packet(self):
        return json.loads(EXAMPLE.read_text(encoding="utf-8"))

    def catalog(self):
        return json.loads(CATALOG.read_text(encoding="utf-8"))

    def messages(self, packet):
        return [message for _, message in MODULE.check(packet, self.catalog())]

    def test_example_is_clean(self):
        self.assertEqual([], MODULE.check(self.packet(), self.catalog()))

    def test_unknown_metric_is_rejected(self):
        packet = self.packet()
        packet["observations"][0]["metricId"] = "unknown.metric"
        self.assertTrue(any("unknown metricId" in message for message in self.messages(packet)))

    def test_ratio_must_match_numerator_and_denominator(self):
        packet = self.packet()
        observation = next(item for item in packet["observations"] if item["unit"] == "ratio")
        observation["value"] = 0.9
        self.assertTrue(any("ratio value" in message for message in self.messages(packet)))

    def test_high_cardinality_dimension_is_rejected(self):
        packet = self.packet()
        packet["observations"][0]["dimensions"]["worker_id"] = "worker-1"
        messages = self.messages(packet)
        self.assertTrue(any("high-cardinality" in message for message in messages))

    def test_unknown_closed_scope_value_is_rejected(self):
        packet = self.packet()
        packet["observations"][0]["metricId"] = "inventory.loop_scope.binding_coverage_ratio"
        packet["observations"][0]["family"] = "quality"
        packet["observations"][0]["unit"] = "ratio"
        packet["observations"][0]["aggregationOperator"] = "latest"
        packet["observations"][0]["dimensions"] = {"loop_scope": "individual"}
        packet["observations"][0]["value"] = 1
        packet["observations"][0]["numerator"] = 1
        packet["observations"][0]["denominator"] = 1
        self.assertTrue(any("uncataloged dimension value" in message for message in self.messages(packet)))

    def test_unavailable_observation_must_be_null(self):
        packet = self.packet()
        packet["observations"][0]["quality"] = "unavailable"
        self.assertTrue(any("unavailable value must be null" in message for message in self.messages(packet)))

    def test_actionable_signal_rejects_inferred_observation(self):
        packet = self.packet()
        target_ref = packet["signals"][2]["metricRefs"][0]
        target = next(item for item in packet["observations"] if item["observationId"] == target_ref)
        target["quality"] = "inferred"
        self.assertTrue(any("inferred or unavailable" in message for message in self.messages(packet)))

    def test_distribution_order_is_checked(self):
        packet = self.packet()
        target = next(item for item in packet["observations"] if "distribution" in item)
        target["distribution"]["p95"] = 1
        self.assertTrue(any("minimum <= p50" in message for message in self.messages(packet)))

    def test_sensitive_field_is_rejected(self):
        packet = self.packet()
        packet["rawPrompt"] = "not allowed"
        self.assertTrue(any("sensitive" in message for message in self.messages(packet)))

    def test_duplicate_catalog_metric_is_rejected(self):
        catalog = self.catalog()
        catalog["metrics"].append(dict(catalog["metrics"][0]))
        messages = [message for _, message in MODULE.check(self.packet(), catalog)]
        self.assertTrue(any("duplicate metric catalog id" in message for message in messages))

    def test_dimension_value_must_be_in_closed_catalog(self):
        packet = self.packet()
        packet["observations"][0]["dimensions"]["entity_kind"] = "task-identity-123"
        self.assertTrue(any("uncataloged dimension value" in message for message in self.messages(packet)))

    def test_catalog_dimension_value_budget_is_bounded(self):
        catalog = self.catalog()
        catalog["dimensionPolicy"]["closedValues"]["state"].extend(["x", "y", "z", "q"])
        messages = [message for _, message in MODULE.check(self.packet(), catalog)]
        self.assertTrue(any("1..16 unique closed values" in message for message in messages))


if __name__ == "__main__":
    unittest.main()
