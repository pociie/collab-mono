#!/usr/bin/env python3

import copy
import hashlib
import importlib.util
import json
import subprocess
import sys
import tempfile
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
CATALOG = ROOT / "vocabularies/operational-metric-policy.json"
REPOSITORY_ROOT = ROOT.parents[4]
DOMAIN_CATALOG = (
    REPOSITORY_ROOT
    / "artifacts/agent-loop/meta/loop-architecture-requirement-realization/"
    "architecture-domain-research/vocabularies/architecture-domain-policy.json"
)
PRIVATE_IDENTIFIER_SAMPLES = {
    "dcap": "dcap_0123456789abcdef0123456789abcdef",
    "msg": "msg_a1b2c3d4e5f6",
    "term": "term_550e8400-e29b-41d4-a716-446655440000",
    "run": "run_deadbeef1234",
    "task": "task_0123456789ab",
    "dispatch": "dispatch_cafebabefeed",
    "ctx": "ctx_abcdef123456",
    "worker": "worker_123456abcdef",
    "session": "session_0123abcd4567",
    "credential": "credential_aabbccddeeff",
    "token": "token_001122334455",
    "ghp": "ghp_0123456789abcdef0123456789abcdef",
}
HISTORICAL_PLAN_DIGEST = "sha256:918a7293d9f6dd666f8cab4779e0b935ceca52ffe1432eda731a6e066e97a310"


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
        return [kind for kind, _ in self.findings(packet, catalog, schema)]

    def assert_finding_shape(self, findings):
        for kind, pointer in findings:
            self.assertRegex(kind, r"^[a-z][a-z0-9_]*$")
            self.assertRegex(pointer, r"^(?:/(?:[^~/]|~[01])*)*$")

    def cli_findings(self, packet, schema=None):
        with tempfile.TemporaryDirectory() as directory:
            input_path = Path(directory) / "input.json"
            input_path.write_text(json.dumps(packet, allow_nan=True), encoding="utf-8")
            command = [
                sys.executable,
                str(SCRIPT),
                "--input",
                str(input_path),
                "--format",
                "json",
                "--strict",
            ]
            if schema is not None:
                schema_path = Path(directory) / "schema.json"
                schema_path.write_text(json.dumps(schema), encoding="utf-8")
                command.extend(["--schema", str(schema_path)])
            result = subprocess.run(command, check=False, capture_output=True, text=True)
        output = json.loads(result.stdout)
        self.assertTrue(all(set(finding) == {"kind", "pointer"} for finding in output["findings"]))
        return result, output["findings"]

    def assert_direct_and_cli_probe(
        self,
        packet,
        *,
        schema=None,
        expected_valid,
        expected_finding=None,
        forbidden=(),
    ):
        direct_findings = self.findings(packet, schema=schema)
        self.assert_finding_shape(direct_findings)
        self.assertEqual(expected_valid, not direct_findings)
        direct_output = json.dumps(
            [{"kind": kind, "pointer": pointer} for kind, pointer in direct_findings]
        )
        if expected_finding is not None:
            self.assertIn(expected_finding, direct_findings)
        result, cli_findings = self.cli_findings(packet, schema)
        self.assertEqual(0 if expected_valid else 1, result.returncode)
        if expected_finding is not None:
            self.assertIn(
                {"kind": expected_finding[0], "pointer": expected_finding[1]},
                cli_findings,
            )
        for private_text in forbidden:
            self.assertNotIn(private_text, direct_output)
            self.assertNotIn(private_text, result.stdout)
            self.assertNotIn(private_text, result.stderr)
        return 2

    def one_of_schema(self, shape):
        choice = {"$ref": "#/$defs/choice"}
        schema = {
            "$defs": {
                "number": {"type": "number", "minimum": 0},
                "choice": {
                    "oneOf": [
                        {"$ref": "#/$defs/number"},
                        {"type": "string"},
                    ]
                },
            },
            "type": "object",
            "additionalProperties": False,
            "properties": {},
        }
        if shape == "array":
            schema["properties"]["root"] = {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": choice,
                },
            }
        else:
            schema["additionalProperties"] = choice
        return schema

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
        elif scenario == "non_finite_nan":
            packet["comparableLoad"]["candidate"]["requestCount"] = float("nan")
        elif scenario == "non_finite_positive_infinity":
            packet["comparableLoad"]["candidate"]["requestCount"] = float("inf")
        elif scenario == "non_finite_negative_infinity":
            packet["comparableLoad"]["candidate"]["requestCount"] = float("-inf")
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
            packet["domainParity"][0]["expectedConsumer"] = "term_550e8400-e29b-41d4-a716-446655440000"
        elif scenario.startswith("private_value_"):
            private_values = {
                "private_value_runtime_capability": "ordinary-dcap_0123456789abcdef0123456789abcdef-value",
                "private_value_message": "ordinary-msg_a1b2c3d4e5f6-value",
                "private_value_terminal": "ordinary-term_550e8400-e29b-41d4-a716-446655440000-value",
                "private_value_run": "ordinary-run_deadbeef1234-value",
                "private_value_task": "ordinary-task_0123456789ab-value",
                "private_value_dispatch": "ordinary-ctx_abcdef123456-value",
                "private_value_worker": "ordinary-worker_123456abcdef-value",
                "private_value_session": "ordinary-session_0123abcd4567-value",
                "private_value_credential": "ordinary-credential_aabbccddeeff-value",
                "private_value_token": "ordinary-ghp_0123456789abcdef0123456789abcdef-value",
            }
            packet["domainParity"][0]["expectedConsumer"] = private_values[scenario]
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
                self.assert_finding_shape(findings)
                self.assertEqual(case["expectedValid"], not findings)
                if not case["expectedValid"]:
                    expected = (case["expectedFindingCode"], case.get("expectedPointer", ""))
                    if "expectedPointer" in case:
                        self.assertIn(expected, findings)
                    else:
                        self.assertIn(case["expectedFindingCode"], [kind for kind, _ in findings])

    def test_revision_5_cases_cover_direct_api_and_cli_without_content_reflection(self):
        matrix = json.loads(FIXTURES.read_text(encoding="utf-8"))
        cases = [
            case
            for case in matrix["cases"]
            if case["scenario"].startswith(("non_finite_", "private_value_"))
        ]
        self.assertEqual(13, len(cases))
        for case in cases:
            with self.subTest(case=case["id"]):
                packet, catalog, schema = self.apply_scenario(
                    self.packet(), self.catalog(), self.schema(), case["scenario"]
                )
                direct_findings = self.findings(packet, catalog, schema)
                expected = (case["expectedFindingCode"], case["expectedPointer"])
                self.assertIn(expected, direct_findings)
                self.assert_finding_shape(direct_findings)
                direct_output = json.dumps(
                    [{"kind": kind, "pointer": pointer} for kind, pointer in direct_findings]
                )
                if "sentinel" in case:
                    self.assertNotIn(case["sentinel"], direct_output)
                    self.assertNotIn(case["forbiddenFragment"], direct_output)

                with tempfile.TemporaryDirectory() as directory:
                    input_path = Path(directory) / "input.json"
                    input_path.write_text(json.dumps(packet, allow_nan=True), encoding="utf-8")
                    result = subprocess.run(
                        [
                            sys.executable,
                            str(SCRIPT),
                            "--input",
                            str(input_path),
                            "--format",
                            "json",
                            "--strict",
                        ],
                        check=False,
                        capture_output=True,
                        text=True,
                    )
                self.assertEqual(1, result.returncode)
                cli_findings = json.loads(result.stdout)["findings"]
                self.assertIn(
                    {"kind": case["expectedFindingCode"], "pointer": case["expectedPointer"]},
                    cli_findings,
                )
                self.assertTrue(all(set(finding) == {"kind", "pointer"} for finding in cli_findings))
                if "sentinel" in case:
                    self.assertNotIn(case["sentinel"], result.stdout)
                    self.assertNotIn(case["forbiddenFragment"], result.stdout)

    def test_revision_6_validator_534_probe_categories(self):
        coverage = json.loads(FIXTURES.read_text(encoding="utf-8"))["revision6ProbeCoverage"]
        self.assertEqual(267, sum(row["logicalCases"] for row in coverage))
        self.assertEqual(534, sum(row["surfaceProbes"] for row in coverage))
        probe_count = 0

        boundary_builders = {
            "whole": lambda sample: sample,
            "start": lambda sample: f"{sample}.suffix",
            "middle": lambda sample: f"prefix.{sample}.suffix",
            "end": lambda sample: f"prefix.{sample}",
            "delimiter": lambda sample: f"prefix..{sample}..suffix",
        }
        for family, sample in PRIVATE_IDENTIFIER_SAMPLES.items():
            for boundary, build in boundary_builders.items():
                with self.subTest(category="private_identifier_boundary", family=family, boundary=boundary):
                    packet = self.packet()
                    private_value = build(sample)
                    packet["domainParity"][0]["expectedConsumer"] = private_value
                    expected_class = "whole" if boundary == "whole" else "embedded"
                    self.assertEqual(expected_class, MODULE.classify_private_identifier(private_value))
                    probe_count += self.assert_direct_and_cli_probe(
                        packet,
                        expected_valid=False,
                        expected_finding=("privacy", "/domainParity/0/expectedConsumer"),
                        forbidden=(sample, f"{family}_"),
                    )

            object_packet = self.packet()
            object_packet["domainParity"][3]["expectedConsumer"] = sample
            probe_count += self.assert_direct_and_cli_probe(
                object_packet,
                expected_valid=False,
                expected_finding=("privacy", "/domainParity/3/expectedConsumer"),
                forbidden=(sample, f"{family}_"),
            )

            array_packet = self.packet()
            array_packet["limitations"][0] = sample
            probe_count += self.assert_direct_and_cli_probe(
                array_packet,
                expected_valid=False,
                expected_finding=("privacy", "/limitations/0"),
                forbidden=(sample, f"{family}_"),
            )

            property_packet = self.packet()
            property_packet[sample] = "ordinary"
            probe_count += self.assert_direct_and_cli_probe(
                property_packet,
                expected_valid=False,
                expected_finding=("schema_additional_properties", "/<redacted>"),
                forbidden=(sample, f"{family}_"),
            )

        minimal_schema = {"type": "object"}
        opaque_tail = "0123456789ab"
        for family in PRIVATE_IDENTIFIER_SAMPLES:
            near_matches = {
                "ordinary_queue": f"{family}_queue",
                "ordinary_state": f"{family}_state",
                "incomplete_marker": f"{family}_",
                "short_marker": f"{family}_123",
                "left_alphanumeric_adjacency": f"alpha{family}_{opaque_tail}",
                "right_alphanumeric_adjacency": f"{family}_{opaque_tail}z",
                "both_alphanumeric_adjacency": f"alpha{family}_{opaque_tail}z",
                "escaped_slash_pointer": f"~1{family}~1_{opaque_tail}",
                "escaped_tilde_pointer": f"~0{family}_{opaque_tail}",
                "split_pointer_marker": f"/{family}_/{opaque_tail}",
            }
            for near_match, value in near_matches.items():
                with self.subTest(category="benign_near_match", family=family, near_match=near_match):
                    self.assertIsNone(MODULE.classify_private_identifier(value))
                    packet = self.packet()
                    packet["domainParity"][0]["expectedConsumer"] = value
                    probe_count += self.assert_direct_and_cli_probe(
                        packet,
                        schema=minimal_schema,
                        expected_valid=True,
                    )

        non_finite_values = {
            "nan": float("nan"),
            "positive_infinity": float("inf"),
            "negative_infinity": float("-inf"),
        }
        non_finite_paths = {
            "dot": ("dot.key", "/dot.key"),
            "bracket": ("bracket[0]", "/bracket[0]"),
            "numeric_object_key": ("0", "/0"),
            "rfc6901": ("a~b/c", "/a~0b~1c"),
            "array": ("a~b/c.d[0]", "/root/0/a~0b~1c.d[0]"),
        }
        for number_name, number in non_finite_values.items():
            for path_name, (token, pointer) in non_finite_paths.items():
                with self.subTest(category="non_finite_leaf", number=number_name, path=path_name):
                    if path_name == "array":
                        packet = {"root": [{token: number}]}
                        schema = self.one_of_schema("array")
                    else:
                        packet = {token: number}
                        schema = self.one_of_schema("object")
                    probe_count += self.assert_direct_and_cli_probe(
                        packet,
                        schema=schema,
                        expected_valid=False,
                        expected_finding=("schema_non_finite", pointer),
                    )

        structural_tokens = {
            "dot.key": "/dot.key",
            "bracket[0]": "/bracket[0]",
            "0": "/0",
            "a~b": "/a~0b",
            "a/b": "/a~1b",
            "a~b/c.d[0]": "/a~0b~1c.d[0]",
        }
        for token, pointer in structural_tokens.items():
            with self.subTest(category="structural_pointer", token=token):
                packet = {token: 1}
                schema = {
                    "type": "object",
                    "additionalProperties": {"type": "string"},
                }
                probe_count += self.assert_direct_and_cli_probe(
                    packet,
                    schema=schema,
                    expected_valid=False,
                    expected_finding=("schema_type", pointer),
                )

        alternate_ref = str(SCHEMA.relative_to(MODULE.REPO_ROOT))
        alternate_digest = "sha256:" + hashlib.sha256(SCHEMA.read_bytes()).hexdigest()
        source_plan_pairs = (
            ("historical_exact_pair", MODULE.FROZEN_SOURCE_PLAN_REF, HISTORICAL_PLAN_DIGEST, True, None),
            (
                "correct_path_wrong_digest",
                MODULE.FROZEN_SOURCE_PLAN_REF,
                digest("wrong-plan-digest"),
                False,
                ("binding_digest_mismatch", "/bindings/sourcePlanRef"),
            ),
            (
                "wrong_path_historical_digest",
                alternate_ref,
                HISTORICAL_PLAN_DIGEST,
                False,
                ("binding_ref", "/bindings/sourcePlanRef"),
            ),
            (
                "wrong_path_current_digest_cross_pair",
                alternate_ref,
                alternate_digest,
                False,
                ("binding_ref", "/bindings/sourcePlanRef"),
            ),
        )
        for pair_name, ref, plan_digest, valid, expected in source_plan_pairs:
            with self.subTest(category="source_plan_pair", pair=pair_name):
                packet = self.packet()
                packet["bindings"]["sourcePlanRef"] = ref
                packet["bindings"]["sourcePlanDigest"] = plan_digest
                probe_count += self.assert_direct_and_cli_probe(
                    packet,
                    expected_valid=valid,
                    expected_finding=expected,
                )

        for private_key in ("rawPrompt", PRIVATE_IDENTIFIER_SAMPLES["token"]):
            with self.subTest(category="safe_private_key", key_kind=private_key.split("_")[0]):
                packet = self.packet()
                packet[private_key] = "ordinary"
                probe_count += self.assert_direct_and_cli_probe(
                    packet,
                    expected_valid=False,
                    expected_finding=("schema_additional_properties", "/<redacted>"),
                    forbidden=(private_key,),
                )

        for family, sample in PRIVATE_IDENTIFIER_SAMPLES.items():
            for expected_class, value in (
                ("whole", sample),
                ("embedded", f"prefix.{sample}.suffix"),
            ):
                with self.subTest(category="classifier_type", family=family, classifier=expected_class):
                    self.assertEqual(expected_class, MODULE.classify_private_identifier(value))
                    packet = self.packet()
                    packet["domainParity"][0]["expectedConsumer"] = value
                    probe_count += self.assert_direct_and_cli_probe(
                        packet,
                        expected_valid=False,
                        expected_finding=("privacy", "/domainParity/0/expectedConsumer"),
                        forbidden=(sample, f"{family}_"),
                    )

        self.assertEqual(534, probe_count)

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
