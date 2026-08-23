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
SCHEMA = ROOT / "schemas/runtime-parity-observation.schema.json"
CATALOG = ROOT / "vocabularies/operational-metric-catalog.json"
DOMAIN_CATALOG = ROOT.parent / "architecture-domain-research-contract/vocabularies/architecture-domain-catalog.json"


def digest(value: str) -> str:
    return "sha256:" + hashlib.sha256(value.encode("utf-8")).hexdigest()


def live_fact(packet, surface):
    return next(row for row in packet["liveFacts"] if row["surface"] == surface)


class RuntimeParityObservationTest(unittest.TestCase):
    def packet(self):
        return json.loads(EXAMPLE.read_text(encoding="utf-8"))

    def schema(self):
        return json.loads(SCHEMA.read_text(encoding="utf-8"))

    def catalog(self):
        return json.loads(CATALOG.read_text(encoding="utf-8"))

    def domain_catalog(self):
        return json.loads(DOMAIN_CATALOG.read_text(encoding="utf-8"))

    def findings(self, packet, catalog=None, schema=None):
        return MODULE.check(packet, catalog or self.catalog(), self.domain_catalog(), schema or self.schema())

    def codes(self, packet, catalog=None, schema=None):
        return [code for _, code, _ in self.findings(packet, catalog, schema)]

    def exact_provider(self, packet):
        identity = digest("provider-event")
        adapter = digest("adapter-revision")
        packet["scope"]["evidenceClass"] = "owner_supplied_immutable"
        packet["providerEvidence"] = {
            "result": "exact",
            "adapterKind": "fixture",
            "adapterRevision": adapter,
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
        for surface in ("provider_write", "provider_readback"):
            live_fact(packet, surface).update({
                "result": "exact",
                "evidenceClass": "owner_supplied_immutable",
                "adapterRevision": adapter,
                "eventIdentity": identity,
                "evidenceRefs": [digest(f"owner-{surface}")],
            })
        return packet

    def six_attributes(self, packet):
        packet["metricObservations"][0]["attributes"] = {
            "observation_role": "candidate",
            "source_kind": "fixture",
            "outcome": "unavailable",
            "duration_kind": "wall_time",
            "entity_kind": "observation",
            "state": "unavailable",
        }
        packet["comparableLoad"]["candidate"]["attributeCount"] = 6

    def value_sweep(self, packet, catalog, count):
        values = catalog["dimensionPolicy"]["closedValues"]["state"]
        while len(values) < 16:
            values.append(f"bounded_{len(values)}")
        base = packet["metricObservations"][0]
        packet["metricObservations"] = []
        for index in range(count):
            row = copy.deepcopy(base)
            row["seriesRef"] = digest(f"value-series-{index}")
            row["attributes"] = {"state": values[index] if index < 16 else "bounded_16"}
            packet["metricObservations"].append(row)
        packet["comparableLoad"]["candidate"]["observedSeries"] = count
        packet["comparableLoad"]["candidate"]["attributeCount"] = 1
        packet["comparableLoad"]["candidate"]["maximumValuesPerAttribute"] = min(count, 16)

    def series_sweep(self, packet, count):
        base = packet["metricObservations"][0]
        packet["metricObservations"] = []
        for index in range(count):
            row = copy.deepcopy(base)
            row["seriesRef"] = digest(f"series-{index}")
            packet["metricObservations"].append(row)
        packet["comparableLoad"]["candidate"]["observedSeries"] = min(count, 256)

    def apply_scenario(self, packet, catalog, schema, scenario):
        if scenario == "identity":
            pass
        elif scenario == "provider_exact":
            self.exact_provider(packet)
        elif scenario == "missing_required_section":
            del packet["limitations"]
        elif scenario == "nested_required":
            del packet["comparableLoad"]["candidate"]["observationWindow"]["startedAt"]
        elif scenario == "unexpected_nested":
            packet["scope"]["unexpected"] = False
        elif scenario == "unexpected_top":
            packet["unexpected"] = False
        elif scenario == "wrong_scalar_type":
            packet["observedAt"] = 1
        elif scenario == "wrong_array_type":
            packet["limitations"] = {}
        elif scenario == "wrong_object_type":
            packet["scope"] = []
        elif scenario == "numeric_boolean":
            packet["comparableLoad"]["candidate"]["requestCount"] = True
        elif scenario == "below_minimum":
            packet["comparableLoad"]["candidate"]["requestCount"] = 0
        elif scenario == "unsupported_schema_keyword":
            schema["properties"]["scope"]["description"] = "unsupported"
        elif scenario == "non_local_schema_ref":
            schema["properties"]["kind"] = {"$ref": "https://example.invalid/schema"}
        elif scenario == "ambiguous_one_of":
            schema["properties"]["kind"] = {"oneOf": [{"type": "string"}, {"type": "string"}]}
        elif scenario == "missing_mode":
            packet["modeRequirements"].pop()
        elif scenario == "missing_domain":
            packet["domainParity"].pop()
        elif scenario == "missing_edge":
            packet["edgeParity"].pop()
        elif scenario == "invalid_live_unavailable":
            packet["liveFacts"][0]["result"] = "runtime_unavailable"
        elif scenario == "provider_unavailable_contradiction":
            live_fact(packet, "provider_write")["result"] = "exact"
        elif scenario == "provider_exact_unavailable_live":
            self.exact_provider(packet)
            live_fact(packet, "provider_readback").update({
                "result": "provider_readback_unavailable",
                "evidenceClass": "typed_unavailable",
                "adapterRevision": None,
                "eventIdentity": None,
            })
        elif scenario == "provider_exact_mismatched_live":
            self.exact_provider(packet)
            live_fact(packet, "provider_readback")["eventIdentity"] = digest("different")
        elif scenario == "provider_exact_missing_owner_evidence":
            self.exact_provider(packet)
            live_fact(packet, "provider_write")["evidenceRefs"] = []
        elif scenario == "provider_readback_mismatch":
            self.exact_provider(packet)
            packet["providerEvidence"]["storedEventIdentity"] = digest("different-event")
        elif scenario == "attribute_boundary_6":
            self.six_attributes(packet)
        elif scenario == "attribute_overflow_7":
            self.six_attributes(packet)
            packet["metricObservations"][0]["attributes"]["failure_code"] = "dropped_critical_join"
        elif scenario == "attribute_value_boundary_16":
            self.value_sweep(packet, catalog, 16)
        elif scenario == "attribute_value_overflow_17":
            self.value_sweep(packet, catalog, 17)
        elif scenario == "series_boundary_256":
            self.series_sweep(packet, 256)
        elif scenario == "series_overflow_257":
            self.series_sweep(packet, 257)
        elif scenario == "high_cardinality_key":
            packet["metricObservations"][0]["attributes"]["task_id"] = "exact"
        elif scenario == "high_cardinality_value":
            packet["metricObservations"][0]["attributes"]["state"] = "task-123"
        elif scenario == "non_digest_ref":
            packet["joinInventory"][0]["evidenceRefs"] = ["artifacts/private.json"]
        elif scenario == "portable_ref_runtime_handle":
            packet["domainParity"][0]["applicationDecisionRef"] = "term_123"
        elif scenario == "adapter_revision_path":
            packet["edgeParity"][0]["adapterRevision"] = "adapters/provider.py"
        elif scenario == "runtime_private_identity":
            packet["domainParity"][0]["expectedConsumer"] = "term_123"
        elif scenario == "dropped_critical_join":
            packet["dataQualityFailures"].append({"code": "dropped_critical_join", "evidenceRefs": [digest("drop")]})
            packet["attribution"]["efficiency"]["result"] = "available"
        elif scenario == "non_comparable_claim":
            packet["comparableLoad"]["candidate"]["requestCount"] += 1
            packet["comparableLoad"]["claim"] = "parity"
        elif scenario == "critical_causal_claim":
            packet["attribution"]["causal"]["result"] = "available"
        elif scenario == "critical_accepted_outcome_claim":
            packet["attribution"]["acceptedOutcome"]["result"] = "available"
        elif scenario == "critical_efficiency_claim":
            packet["attribution"]["efficiency"]["result"] = "available"
        elif scenario == "critical_comparable_claim":
            packet["comparableLoad"]["claim"] = "improved"
        elif scenario == "falsified_join_summary":
            packet["comparableLoad"]["candidate"]["observedJoinCount"] += 1
        elif scenario == "falsified_critical_identities":
            packet["comparableLoad"]["candidate"]["criticalJoinIds"].pop()
        elif scenario == "duplicate_join":
            packet["joinInventory"][0] = copy.deepcopy(packet["joinInventory"][1])
        elif scenario == "contradictory_join":
            packet["joinInventory"][0]["missing"] = ["assessment_mode"]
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
        elif scenario == "hold_missing":
            packet["stopFindings"].remove("runtime_hold_preserved")
        elif scenario == "hold_mutated":
            packet["stopFindings"][1] = "runtime_hold_released"
        else:
            self.fail(f"unknown fixture scenario: {scenario}")
        return packet, catalog, schema

    def test_fixture_matrix(self):
        matrix = json.loads(FIXTURES.read_text(encoding="utf-8"))
        self.assertEqual("none", matrix["authorityEffect"])
        for case in matrix["cases"]:
            with self.subTest(case=case["id"]):
                packet, catalog, schema = self.apply_scenario(
                    self.packet(), self.catalog(), self.schema(), case["scenario"]
                )
                findings = self.findings(packet, catalog, schema)
                self.assertEqual(case["expectedValid"], not findings)
                if not case["expectedValid"]:
                    self.assertIn(case["expectedFindingCode"], [code for _, code, _ in findings])

    def test_schema_keyword_inventory_is_fully_supported(self):
        discovered = set()

        def visit(schema):
            discovered.update(schema)
            for container in ("$defs", "properties"):
                for child in schema.get(container, {}).values():
                    visit(child)
            for keyword in ("items", "propertyNames"):
                if isinstance(schema.get(keyword), dict):
                    visit(schema[keyword])
            if isinstance(schema.get("additionalProperties"), dict):
                visit(schema["additionalProperties"])
            for child in schema.get("oneOf", []):
                visit(child)

        visit(self.schema())
        self.assertEqual(set(), discovered - MODULE.SCHEMA_KEYWORDS)

    def test_example_with_typed_unavailable_live_facts_is_clean(self):
        self.assertEqual([], self.findings(self.packet()))

    def test_all_six_modes_fourteen_domains_and_thirteen_edges_are_distinct(self):
        packet = self.packet()
        packet["modeRequirements"][0] = copy.deepcopy(packet["modeRequirements"][1])
        packet["domainParity"][0] = copy.deepcopy(packet["domainParity"][1])
        packet["edgeParity"][0] = copy.deepcopy(packet["edgeParity"][1])
        codes = self.codes(packet)
        self.assertIn("mode_completeness", codes)
        self.assertIn("domain_completeness", codes)
        self.assertIn("edge_completeness", codes)

    def test_catalog_requires_closed_bounded_attribute_vocabularies(self):
        catalog = self.catalog()
        catalog["dimensionPolicy"]["closedValues"]["state"].extend(["x", "y", "z", "q"])
        self.assertIn("metric_catalog", self.codes(self.packet(), catalog))

    def test_unavailable_metric_has_no_value(self):
        packet = self.packet()
        packet["metricObservations"][0]["quality"] = "unavailable"
        self.assertIn("metric_unavailable_value", self.codes(packet))


if __name__ == "__main__":
    unittest.main()
