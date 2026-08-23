#!/usr/bin/env python3

import copy
import hashlib
import importlib.util
import json
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("check_runtime_parity_observation.py")
SPEC = importlib.util.spec_from_file_location("runtime_parity_observation", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
ROOT = Path(__file__).resolve().parents[1]
EXAMPLE = ROOT / "examples/runtime-parity-observation.phase-60.example.json"
FIXTURES = ROOT / "fixtures/runtime-parity-observation.phase-60-fixtures.json"
CATALOG = ROOT / "vocabularies/operational-metric-catalog.json"
DOMAIN_CATALOG = (
    ROOT.parent
    / "architecture-domain-research-contract/vocabularies/architecture-domain-catalog.json"
)


def digest(value: str) -> str:
    return "sha256:" + hashlib.sha256(value.encode("utf-8")).hexdigest()


class RuntimeParityObservationTest(unittest.TestCase):
    def packet(self):
        return json.loads(EXAMPLE.read_text(encoding="utf-8"))

    def catalog(self):
        return json.loads(CATALOG.read_text(encoding="utf-8"))

    def domain_catalog(self):
        return json.loads(DOMAIN_CATALOG.read_text(encoding="utf-8"))

    def findings(self, packet, catalog=None):
        return MODULE.check(packet, catalog or self.catalog(), self.domain_catalog())

    def codes(self, packet, catalog=None):
        return [code for _, code, _ in self.findings(packet, catalog)]

    def exact_provider(self, packet):
        identity = digest("provider-event")
        packet["providerEvidence"] = {
            "result": "exact",
            "adapterKind": "fixture",
            "adapterRevision": digest("adapter-revision"),
            "stableEventIdentity": identity,
            "writeRequestDigest": digest("write-request"),
            "writeReceiptRef": digest("write-receipt-ref"),
            "writeReceiptDigest": digest("write-receipt"),
            "readbackRequestDigest": digest("readback-request"),
            "readbackReceiptRef": digest("readback-receipt-ref"),
            "readbackReceiptDigest": digest("readback-receipt"),
            "storedEventIdentity": identity,
            "orderingLimitations": ["fixture_order_only"],
            "clockLimitations": ["fixture_clock_only"],
            "retryIdempotencyResult": "exact",
        }
        return packet

    def apply_scenario(self, packet, scenario):
        if scenario == "identity":
            return packet
        if scenario == "provider_exact":
            return self.exact_provider(packet)
        if scenario == "missing_required_section":
            del packet["limitations"]
        elif scenario == "missing_mode":
            packet["modeRequirements"].pop()
        elif scenario == "missing_domain":
            packet["domainParity"].pop()
        elif scenario == "missing_edge":
            packet["edgeParity"].pop()
        elif scenario == "invalid_live_unavailable":
            packet["liveFacts"][0]["result"] = "runtime_unavailable"
        elif scenario == "critical_missing_attribution":
            packet["attribution"]["causal"]["result"] = "available"
        elif scenario == "provider_mismatch":
            self.exact_provider(packet)
            packet["providerEvidence"]["storedEventIdentity"] = digest("different-event")
        elif scenario == "attribute_overflow":
            packet["metricObservations"][0]["attributes"].update(
                {
                    "duration_kind": "wall_time",
                    "entity_kind": "observation",
                    "state": "unavailable",
                    "failure_code": "dropped_critical_join",
                }
            )
        elif scenario == "attribute_value_overflow":
            base = packet["metricObservations"][0]
            packet["metricObservations"] = []
            for index in range(17):
                row = copy.deepcopy(base)
                row["seriesRef"] = digest(f"value-series-{index}")
                row["attributes"]["state"] = f"dynamic_state_{index}"
                packet["metricObservations"].append(row)
        elif scenario == "series_overflow":
            base = packet["metricObservations"][0]
            packet["metricObservations"] = []
            for index in range(257):
                row = copy.deepcopy(base)
                row["seriesRef"] = digest(f"series-{index}")
                packet["metricObservations"].append(row)
        elif scenario == "high_cardinality_key":
            packet["metricObservations"][0]["attributes"]["task_id"] = "task-123"
        elif scenario == "high_cardinality_value":
            packet["metricObservations"][0]["attributes"]["state"] = "task-123"
        elif scenario == "non_digest_ref":
            packet["joinInventory"][0]["evidenceRefs"] = ["task-123"]
        elif scenario == "dropped_critical_join":
            packet["dataQualityFailures"].append(
                {"code": "dropped_critical_join", "evidenceRefs": [digest("drop")]}
            )
            packet["attribution"]["efficiency"]["result"] = "available"
        elif scenario == "non_comparable_claim":
            packet["comparableLoad"]["candidate"]["requestCount"] += 1
            packet["comparableLoad"]["claim"] = "parity"
        elif scenario == "semantic_loss_claim":
            packet["comparableLoad"]["claim"] = "improved"
        elif scenario == "privacy_content":
            packet["rawPrompt"] = "forbidden"
        elif scenario == "authority_widening":
            packet["authorityEffect"] = "runtime_mutation"
        elif scenario == "missing_composition":
            packet["composedEvidence"].pop()
        elif scenario == "domain_exact_without_chain":
            packet["domainParity"][0]["result"] = "exact"
        elif scenario == "edge_exact_without_owner":
            packet["edgeParity"][0]["result"] = "exact"
        else:
            self.fail(f"unknown fixture scenario: {scenario}")
        return packet

    def test_fixture_matrix(self):
        matrix = json.loads(FIXTURES.read_text(encoding="utf-8"))
        self.assertEqual("none", matrix["authorityEffect"])
        for case in matrix["cases"]:
            with self.subTest(case=case["id"]):
                packet = self.apply_scenario(self.packet(), case["scenario"])
                findings = self.findings(packet)
                self.assertEqual(case["expectedValid"], not findings)
                if not case["expectedValid"]:
                    self.assertIn(case["expectedFindingCode"], [code for _, code, _ in findings])

    def test_example_with_typed_unavailable_live_facts_is_clean(self):
        self.assertEqual([], self.findings(self.packet()))

    def test_exact_provider_write_and_readback_chain_is_clean(self):
        self.assertEqual([], self.findings(self.exact_provider(self.packet())))

    def test_all_six_modes_are_required(self):
        packet = self.packet()
        packet["modeRequirements"][0]["modeId"] = "single_task"
        self.assertIn("mode_completeness", self.codes(packet))

    def test_all_fourteen_domain_rows_are_required(self):
        packet = self.packet()
        packet["domainParity"][0] = copy.deepcopy(packet["domainParity"][1])
        self.assertIn("domain_completeness", self.codes(packet))

    def test_all_thirteen_edge_rows_are_required(self):
        packet = self.packet()
        packet["edgeParity"][0] = copy.deepcopy(packet["edgeParity"][1])
        self.assertIn("edge_completeness", self.codes(packet))

    def test_domain_and_edge_results_are_closed(self):
        packet = self.packet()
        packet["domainParity"][0]["result"] = "partial"
        packet["edgeParity"][0]["result"] = "partial"
        codes = self.codes(packet)
        self.assertIn("domain_result", codes)
        self.assertIn("edge_result", codes)

    def test_catalog_requires_closed_bounded_attribute_vocabularies(self):
        catalog = self.catalog()
        catalog["dimensionPolicy"]["closedValues"]["state"].extend(["x", "y", "z", "q"])
        self.assertIn("metric_catalog", self.codes(self.packet(), catalog))

    def test_provider_unavailable_result_is_typed(self):
        packet = self.packet()
        packet["providerEvidence"]["result"] = "unavailable"
        self.assertIn("provider_unavailable_type", self.codes(packet))

    def test_comparable_load_requires_all_burden_fields(self):
        packet = self.packet()
        del packet["comparableLoad"]["candidate"]["operatorQueryStepCount"]
        self.assertIn("comparable_load_payload", self.codes(packet))

    def test_unavailable_metric_has_no_value(self):
        packet = self.packet()
        packet["metricObservations"][0]["quality"] = "unavailable"
        self.assertIn("metric_unavailable_value", self.codes(packet))


if __name__ == "__main__":
    unittest.main()
