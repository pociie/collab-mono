#!/usr/bin/env python3
"""Tests for the deterministic bilingual active-work human view."""

from __future__ import annotations

import copy
import importlib.util
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from typing import Any


SCRIPT = Path(__file__).with_name("render_active_work_change_impact_human_view.py")
PACKAGE = SCRIPT.parent.parent
SCHEMA = PACKAGE / "schemas" / "active-work-change-impact-human-view.schema.json"
MACHINE_SCHEMA = PACKAGE / "schemas" / "active-work-change-impact.schema.json"
README = PACKAGE / "human-view" / "README.md"
FIXTURE = PACKAGE / "fixtures" / "human-view" / "phase2-blocked.input.json"
GOLDEN = PACKAGE / "fixtures" / "human-view" / "phase2-blocked.expected.md"
SPEC = importlib.util.spec_from_file_location("active_work_change_impact_human_view", SCRIPT)
if SPEC is None or SPEC.loader is None:
    raise RuntimeError(f"cannot load {SCRIPT}")
VIEW = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = VIEW
SPEC.loader.exec_module(VIEW)
MACHINE = VIEW.MACHINE

REQUEST_DIGEST = "1" * 64
DIRTY_DIGEST = "2" * 64
CONTRACT_DIGEST = "3" * 64
HEAD = "a" * 40
NOW = "2026-08-10T10:30:00Z"
NON_AUTHORITY = sorted(VIEW.NON_AUTHORITY_EFFECTS)


def seal(packet: dict[str, Any]) -> dict[str, Any]:
    packet["impactPacketDigest"] = MACHINE.canonical_digest(packet["review"])
    return packet


def make_packet(*, material: bool = False, report: bool = True) -> dict[str, Any]:
    review: dict[str, Any] = {
        "changeRequest": {"id": "change-illustrative", "digest": REQUEST_DIGEST, "summary": "not rendered"},
        "baseline": {
            "repositoryId": "collab-mono",
            "integrationTargetRef": "refs/heads/integration",
            "expectedTargetHead": HEAD,
            "observedTargetHead": HEAD,
            "dirtyStateDigest": DIRTY_DIGEST,
            "assignmentSetDigest": "0" * 64,
            "governingContractDigest": CONTRACT_DIGEST,
        },
        "planDelta": {
            "affectedAssignmentIds": ["lane-1"],
            "scopeChanged": material,
            "ownerChanged": False,
            "dependencyChanged": False,
            "acceptanceChanged": False,
            "contractChanged": False,
            "contributionValidityChanged": False,
        },
        "activeAssignments": [{
            "id": "lane-1",
            "tracking": "tracked",
            "access": "writer",
            "state": "working",
            "ownerRef": "orca:owner-1",
            "worktreeId": "worktree-1",
            "writePaths": ["artifacts/example"],
            "conflictDomains": ["agent-loop:example"],
        }],
        "impactReports": [],
        "safety": {"blockingReasonCodes": []},
    }
    assignment_digest = MACHINE.assignment_set_digest(review["activeAssignments"])
    review["baseline"]["assignmentSetDigest"] = assignment_digest
    if report:
        review["impactReports"].append({
            "assignmentId": "lane-1",
            "requestDigest": REQUEST_DIGEST,
            "assignmentSetDigest": assignment_digest,
            "acknowledgementRef": "orca:ack-1",
            "overlapKinds": ["contract"] if material else [],
            "recommendedDisposition": "checkpoint_then_pause" if material else "append_successor",
            "invalidatedEvidenceRefs": [],
        })
    return seal({
        "schemaVersion": 1,
        "review": review,
        "impactPacketDigest": "0" * 64,
        "humanDecision": {"required": False},
    })


def decide(packet: dict[str, Any], decision: str = "approve_pause_and_replan") -> dict[str, Any]:
    baseline = packet["review"]["baseline"]
    packet["humanDecision"] = {
        "required": True,
        "decision": decision,
        "decisionRef": "hitl:decision-1",
        "reviewedImpactPacketDigest": packet["impactPacketDigest"],
        "reviewedRequestDigest": packet["review"]["changeRequest"]["digest"],
        "reviewedTargetHead": baseline["observedTargetHead"],
        "reviewedAssignmentSetDigest": baseline["assignmentSetDigest"],
        "reviewedGoverningContractDigest": baseline["governingContractDigest"],
    }
    return packet


def source_record(record_id: str, key: str, value: str) -> dict[str, Any]:
    kinds = {
        "target": "git_target",
        "assignments": "orca_run",
        "request": "generated_evidence",
        "contract": "governing_contract",
        "source": "repository_state",
    }
    return {
        "id": record_id,
        "sourceKind": kinds[key],
        "authorityClass": "runtime_observation",
        "reference": f"source:{record_id}",
        "observedAt": NOW,
        "observedRevisionOrDigest": value,
        "currentRevisionOrDigest": value,
        "invalidationKeys": [key],
        "collectedBy": "collector:test",
        "supersedesRefs": [],
    }


def envelope(packet: dict[str, Any] | None = None) -> dict[str, Any]:
    packet = packet or make_packet()
    baseline = packet["review"]["baseline"]
    sources = [
        source_record("target", "target", baseline["observedTargetHead"]),
        source_record("assignments", "assignments", baseline["assignmentSetDigest"]),
        source_record("request", "request", packet["review"]["changeRequest"]["digest"]),
        source_record("contract", "contract", baseline["governingContractDigest"]),
        source_record("state", "source", "source-state-v1"),
    ]
    return {
        "schemaVersion": 1,
        "canonicalPacket": packet,
        "generatedAt": NOW,
        "locale": "ko-KR+en-US",
        "sourceRecords": sources,
        "decisionReceipts": [],
        "history": [{
            "id": "history-1",
            "kind": "packet_created",
            "recordedAt": NOW,
            "ref": "evidence:packet-1",
            "supersedesRefs": [],
        }],
    }


def add_receipt(data: dict[str, Any]) -> None:
    decision = data["canonicalPacket"]["humanDecision"]
    data["decisionReceipts"] = [{
        "id": "receipt-1",
        "decision": decision["decision"],
        "decisionRef": decision["decisionRef"],
        "recordedAt": NOW,
        "expiresAt": "2026-08-11T10:30:00Z",
        "reviewedImpactPacketDigest": decision["reviewedImpactPacketDigest"],
        "reviewedRequestDigest": decision["reviewedRequestDigest"],
        "reviewedTargetHead": decision["reviewedTargetHead"],
        "reviewedAssignmentSetDigest": decision["reviewedAssignmentSetDigest"],
        "reviewedGoverningContractDigest": decision["reviewedGoverningContractDigest"],
        "effectsAuthorized": sorted(VIEW.DECISION_ELIGIBLE_EFFECTS[decision["decision"]]),
        "effectsNotAuthorized": list(NON_AUTHORITY),
        "invalidationKeys": ["target", "assignments", "request", "contract", "source"],
        "supersedesReceiptRefs": [],
    }]


def ajv_acceptance(cases: list[dict[str, Any]]) -> list[bool]:
    program = """
const fs = require('fs');
const [ajvPath, humanPath, machinePath] = process.argv.slice(1);
const Ajv2020 = require(ajvPath);
const human = JSON.parse(fs.readFileSync(humanPath, 'utf8'));
const machine = JSON.parse(fs.readFileSync(machinePath, 'utf8'));
const inputs = JSON.parse(fs.readFileSync(0, 'utf8'));
const ajv = new Ajv2020({strict: true, allErrors: true});
ajv.addSchema(machine);
const validate = ajv.compile(human);
process.stdout.write(JSON.stringify(inputs.map((input) => Boolean(validate(input)))));
"""
    repository_root = next(parent for parent in PACKAGE.parents if (parent / "package-lock.json").exists())
    candidates = [
        repository_root / "node_modules" / "ajv" / "dist" / "2020.js",
        *Path.home().glob(".npm/_npx/*/node_modules/ajv/dist/2020.js"),
    ]
    ajv_path = next(
        (
            candidate
            for candidate in candidates
            if candidate.exists()
            if json.loads((candidate.parent.parent / "package.json").read_text(encoding="utf-8"))["version"]
            == "8.17.1"
        ),
        None,
    )
    if ajv_path is None:
        raise AssertionError("strict AJV 8.17.1 is unavailable")
    completed = subprocess.run(
        ["node", "-e", program, str(ajv_path), str(SCHEMA), str(MACHINE_SCHEMA)],
        input=json.dumps(cases),
        capture_output=True,
        text=True,
        check=False,
    )
    if completed.returncode != 0:
        raise AssertionError(completed.stderr)
    return json.loads(completed.stdout)


def set_path(data: dict[str, Any], path: tuple[str | int, ...], value: Any) -> None:
    target: Any = data
    for segment in path[:-1]:
        target = target[segment]
    target[path[-1]] = value


class HumanViewTests(unittest.TestCase):
    def test_fixed_heading_order(self) -> None:
        rendered = VIEW.render(envelope())
        headings = [
            "## Current state / 현재 상태",
            "## Why it matters / 왜 중요한가",
            "## Decisions needed / 필요한 결정",
            "## Next actions / 다음 조치",
            "## Ownership / 소유권",
            "## Evidence / 근거",
            "## Sources / 출처",
            "## History / 이력",
        ]
        positions = [rendered.index(heading) for heading in headings]
        self.assertEqual(positions, sorted(positions))
        self.assertEqual(8, sum(rendered.count(heading) for heading in headings))

    def test_bilingual_mappings_are_exhaustive(self) -> None:
        self.assertEqual(VIEW.DECISIONS, set(VIEW.DECISION_LABELS))
        self.assertEqual(set(VIEW.STATUS_PRECEDENCE), set(VIEW.STATUS_LABELS))
        self.assertEqual({"FRESH", *VIEW.FRESHNESS_PRECEDENCE}, set(VIEW.FRESHNESS_LABELS))
        for mapping in (VIEW.DECISION_LABELS, VIEW.STATUS_LABELS, VIEW.FRESHNESS_LABELS):
            for korean, english in mapping.values():
                self.assertTrue(korean)
                self.assertTrue(english)
        self.assertEqual(VIEW.SOURCE_KINDS, set(VIEW.SOURCE_KIND_LABELS))
        self.assertEqual(VIEW.AUTHORITY_CLASSES, set(VIEW.AUTHORITY_LABELS))

    def test_deterministic_golden_output(self) -> None:
        data = json.loads(FIXTURE.read_text(encoding="utf-8"))
        self.assertEqual(GOLDEN.read_text(encoding="utf-8"), VIEW.render(data))

    def test_canonical_digest_and_refs_are_preserved(self) -> None:
        data = envelope()
        before = copy.deepcopy(data["canonicalPacket"])
        rendered = VIEW.render(data)
        self.assertEqual(before, data["canonicalPacket"])
        self.assertIn(before["impactPacketDigest"], rendered)
        self.assertIn("orca:ack-1", rendered)

    def test_schema_and_manual_validation_share_closed_envelope(self) -> None:
        schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
        self.assertFalse(schema["additionalProperties"])
        self.assertEqual({"type": "integer", "const": 1}, schema["properties"]["schemaVersion"])
        self.assertEqual(
            "active-work-change-impact.schema.json",
            schema["properties"]["canonicalPacket"]["allOf"][0]["$ref"],
        )
        bad = envelope()
        bad["schemaVersion"] = True
        with self.assertRaisesRegex(ValueError, "integer 1"):
            VIEW.validate_envelope(bad)
        bad = envelope()
        bad["extra"] = "forbidden"
        with self.assertRaisesRegex(ValueError, "unknown fields"):
            VIEW.validate_envelope(bad)

    def test_semantic_policy_covers_every_rendered_slot_with_ajv_parity(self) -> None:
        ordinary_paths: list[tuple[str | int, ...]] = [
            ("canonicalPacket", "review", "changeRequest", "id"),
            ("canonicalPacket", "review", "baseline", "repositoryId"),
            ("canonicalPacket", "review", "baseline", "integrationTargetRef"),
            ("canonicalPacket", "review", "planDelta", "affectedAssignmentIds", 0),
            ("canonicalPacket", "review", "activeAssignments", 0, "id"),
            ("canonicalPacket", "review", "activeAssignments", 0, "ownerRef"),
            ("canonicalPacket", "review", "activeAssignments", 0, "worktreeId"),
            ("canonicalPacket", "review", "activeAssignments", 0, "writePaths", 0),
            ("canonicalPacket", "review", "activeAssignments", 0, "conflictDomains", 0),
            ("canonicalPacket", "review", "impactReports", 0, "assignmentId"),
            ("canonicalPacket", "review", "impactReports", 0, "acknowledgementRef"),
            ("sourceRecords", 0, "id"),
            ("sourceRecords", 0, "reference"),
            ("sourceRecords", 0, "observedRevisionOrDigest"),
            ("sourceRecords", 0, "currentRevisionOrDigest"),
            ("sourceRecords", 0, "collectedBy"),
            ("history", 0, "id"),
            ("history", 0, "ref"),
        ]
        unsafe_values = ("s-e-c-r-e-t", "sk-proj-opaque", "token:opaque", "private:data")
        cases: list[dict[str, Any]] = []
        for unsafe in unsafe_values:
            for path in ordinary_paths:
                data = envelope()
                set_path(data, path, unsafe)
                cases.append(data)
        list_slots = [
            ("canonicalPacket", "review", "impactReports", 0, "invalidatedEvidenceRefs"),
            ("sourceRecords", 0, "supersedesRefs"),
            ("history", 0, "supersedesRefs"),
        ]
        for unsafe in unsafe_values:
            for path in list_slots:
                data = envelope()
                set_path(data, path, [unsafe])
                cases.append(data)
            decided = envelope(decide(make_packet(material=True)))
            decided["canonicalPacket"]["humanDecision"]["decisionRef"] = unsafe
            cases.append(decided)
            receipt_slots = [("id",), ("decisionRef",), ("supersedesReceiptRefs",)]
            for slot in receipt_slots:
                data = envelope(decide(make_packet(material=True)))
                add_receipt(data)
                data["decisionReceipts"][0][slot[0]] = (
                    [unsafe] if slot[0] == "supersedesReceiptRefs" else unsafe
                )
                cases.append(data)
            superseded = envelope()
            superseded["supersededByRef"] = unsafe
            cases.append(superseded)

        for data in cases:
            with self.assertRaisesRegex(ValueError, "semantically unsafe"):
                VIEW.validate_envelope(data)
        self.assertEqual([False] * len(cases), ajv_acceptance(cases))

    def test_semantic_separator_casing_and_concatenation_variants_never_echo(self) -> None:
        variants = [
            "credential",
            "s-e-c-r-e-t",
            "access_token",
            "accessToken",
            "accesstoken",
            "sk-proj-opaque",
            "token:opaque",
            "private:data",
            "evidence:private",
            "t-o-k-e-n",
            "privateData",
            "p.r.i.v.a.t.e",
            "sk_proj",
            "SKPROJ",
            "BEARER",
            "pass.word",
            "apiKey",
            "p-r-i-v-a-t-e-k-e-y",
            "rawPrompt",
            "p.r.o.m.p.t",
            "contentPayload",
            "instruction-payload",
        ]
        cases = []
        for unsafe in variants:
            data = envelope()
            data["sourceRecords"][0]["reference"] = unsafe
            cases.append(data)
            with tempfile.TemporaryDirectory() as directory:
                path = Path(directory) / "input.json"
                path.write_text(json.dumps(data), encoding="utf-8")
                completed = subprocess.run(
                    [sys.executable, str(SCRIPT), "--input", str(path)],
                    capture_output=True,
                    text=True,
                    check=False,
                )
            self.assertEqual(2, completed.returncode)
            self.assertNotIn(unsafe, completed.stderr)
            self.assertEqual("", completed.stdout)
        self.assertEqual([False] * len(cases), ajv_acceptance(cases))

    def test_legitimate_refs_paths_digests_and_domains_remain_valid(self) -> None:
        legitimate = [
            "orca:owner-1",
            "refs/heads/integration",
            "fixture:phase2-blocked",
            "a" * 40,
            "b" * 64,
            "artifacts/example/evidence.json",
            "agent-loop:example",
            "source:domain",
        ]
        cases = []
        for value in legitimate:
            data = envelope()
            data["sourceRecords"][0]["reference"] = value
            VIEW.validate_envelope(data)
            cases.append(data)
        self.assertEqual([True] * len(cases), ajv_acceptance(cases))

    def test_receipt_must_bind_packet_and_preserve_non_authority(self) -> None:
        data = envelope(decide(make_packet(material=True)))
        add_receipt(data)
        VIEW.validate_envelope(data)
        rendered = VIEW.render(data)
        self.assertIn("apply_approved_plan_delta", rendered)
        self.assertIn("source_mutation", rendered)
        self.assertIn("This receipt does not perform effects", rendered)
        data["decisionReceipts"][0]["reviewedRequestDigest"] = "f" * 64
        with self.assertRaisesRegex(ValueError, "does not bind"):
            VIEW.validate_envelope(data)
        data = envelope(decide(make_packet(material=True)))
        add_receipt(data)
        data["decisionReceipts"][0]["effectsNotAuthorized"].remove("source_mutation")
        with self.assertRaisesRegex(ValueError, "report-only non-authority"):
            VIEW.validate_envelope(data)

    def test_status_precedence(self) -> None:
        packet = make_packet(material=True, report=False)
        packet["review"]["safety"]["blockingReasonCodes"] = ["safety-stop"]
        seal(packet)
        data = envelope(packet)
        data["sourceRecords"][0]["currentRevisionOrDigest"] = "b" * 40
        self.assertEqual("safety_blocked", VIEW.derive_status(data, "block_safety", VIEW.derive_freshness(data)))
        unresolved = envelope(make_packet(material=True))
        unresolved["canonicalPacket"]["review"]["activeAssignments"][0]["tracking"] = "untracked"
        unresolved["canonicalPacket"]["review"]["activeAssignments"][0].pop("ownerRef")
        new_digest = MACHINE.assignment_set_digest(unresolved["canonicalPacket"]["review"]["activeAssignments"])
        unresolved["canonicalPacket"]["review"]["baseline"]["assignmentSetDigest"] = new_digest
        unresolved["canonicalPacket"]["review"]["impactReports"][0]["assignmentSetDigest"] = new_digest
        seal(unresolved["canonicalPacket"])
        unresolved = envelope(unresolved["canonicalPacket"])
        result = MACHINE.evaluate(unresolved["canonicalPacket"])
        self.assertEqual("resolving_ownership", VIEW.derive_status(unresolved, result.decision, "FRESH"))

    def test_each_stale_marker(self) -> None:
        cases = {
            "target": (0, "b" * 40, "STALE_TARGET"),
            "assignments": (1, "b" * 64, "STALE_ASSIGNMENTS"),
            "request": (2, "c" * 64, "STALE_REQUEST"),
            "contract": (3, "d" * 64, "STALE_CONTRACT"),
            "source": (4, "source-state-v2", "SOURCE_STATE_CHANGED"),
        }
        for name, (index, current, expected) in cases.items():
            with self.subTest(name=name):
                data = envelope()
                data["sourceRecords"][index]["currentRevisionOrDigest"] = current
                self.assertEqual(expected, VIEW.derive_freshness(data))

    def test_observed_dimensions_bind_to_the_canonical_packet(self) -> None:
        cases = {
            "target": (0, "b" * 40, "STALE_TARGET"),
            "assignments": (1, "b" * 64, "STALE_ASSIGNMENTS"),
            "request": (2, "c" * 64, "STALE_REQUEST"),
            "contract": (3, "d" * 64, "STALE_CONTRACT"),
        }
        for name, (index, wrong, expected) in cases.items():
            with self.subTest(name=name):
                data = envelope()
                data["sourceRecords"][index]["observedRevisionOrDigest"] = wrong
                data["sourceRecords"][index]["currentRevisionOrDigest"] = wrong
                self.assertEqual(expected, VIEW.derive_freshness(data))

    def test_freshness_requires_complete_dimension_and_current_revision_coverage(self) -> None:
        for key in sorted(VIEW.INVALIDATION_KEYS):
            with self.subTest(missing_dimension=key):
                data = envelope()
                data["sourceRecords"] = [
                    record for record in data["sourceRecords"] if key not in record["invalidationKeys"]
                ]
                self.assertEqual("UNKNOWN_FRESHNESS", VIEW.derive_freshness(data))
            with self.subTest(missing_current=key):
                data = envelope()
                record = next(
                    record for record in data["sourceRecords"] if key in record["invalidationKeys"]
                )
                record.pop("currentRevisionOrDigest")
                self.assertEqual("UNKNOWN_FRESHNESS", VIEW.derive_freshness(data))

    def test_freshness_duplicate_ordering_and_precedence_are_fail_closed(self) -> None:
        data = envelope()
        data["sourceRecords"].append(copy.deepcopy(data["sourceRecords"][0]))
        data["sourceRecords"][-1]["id"] = "target-duplicate"
        data["sourceRecords"][-1]["reference"] = "source:target-duplicate"
        data["sourceRecords"].reverse()
        self.assertEqual("FRESH", VIEW.derive_freshness(data))
        data["sourceRecords"][0]["currentRevisionOrDigest"] = "b" * 40
        self.assertEqual("STALE_TARGET", VIEW.derive_freshness(data))

        precedence = envelope()
        precedence["sourceRecords"][0]["currentRevisionOrDigest"] = "b" * 40
        precedence["sourceRecords"][1]["currentRevisionOrDigest"] = "c" * 64
        precedence["sourceRecords"][3].pop("currentRevisionOrDigest")
        self.assertEqual("STALE_TARGET", VIEW.derive_freshness(precedence))

    def test_unknown_freshness(self) -> None:
        data = envelope()
        data["sourceRecords"][0].pop("currentRevisionOrDigest")
        self.assertEqual("UNKNOWN_FRESHNESS", VIEW.derive_freshness(data))

    def test_non_fresh_projection_suppresses_positive_action_language(self) -> None:
        data = envelope()
        data["sourceRecords"][0]["currentRevisionOrDigest"] = "b" * 40
        rendered = VIEW.render(data)
        self.assertIn("재검증 전 실행 금지 / Do not act before revalidation", rendered)
        for forbidden in ("Independent successor eligible", "Ready for successor", "독립 후속 작업 가능", "후속 작업 준비됨"):
            self.assertNotIn(forbidden, rendered)

    def test_unsafe_ref_is_rejected_without_echo(self) -> None:
        data = envelope()
        unsafe = "SECRET|`terminal transcript`"
        data["sourceRecords"][0]["reference"] = unsafe
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "input.json"
            path.write_text(json.dumps(data), encoding="utf-8")
            completed = subprocess.run([sys.executable, str(SCRIPT), "--input", str(path)], capture_output=True, text=True, check=False)
        self.assertEqual(2, completed.returncode)
        self.assertNotIn(unsafe, completed.stderr)
        self.assertEqual("", completed.stdout)

    def test_plan_documents_are_labeled_history_only(self) -> None:
        readme = README.read_text(encoding="utf-8")
        self.assertIn("planning history", readme)
        self.assertIn("계획 이력", readme)
        rendered = VIEW.render(envelope())
        self.assertIn("`docs/plan/**` is planning history, not current operational state", rendered)

    def test_source_drift_changes_projection_not_canonical_packet(self) -> None:
        data = envelope()
        canonical = json.dumps(data["canonicalPacket"], sort_keys=True)
        fresh = VIEW.render(data)
        data["sourceRecords"][4]["currentRevisionOrDigest"] = "source-state-v2"
        stale = VIEW.render(data)
        self.assertNotEqual(fresh, stale)
        self.assertIn("SOURCE_STATE_CHANGED", stale)
        self.assertEqual(canonical, json.dumps(data["canonicalPacket"], sort_keys=True))
        self.assertIn(data["canonicalPacket"]["impactPacketDigest"], fresh)
        self.assertIn(data["canonicalPacket"]["impactPacketDigest"], stale)

    def test_supersession_suppresses_positive_status(self) -> None:
        data = envelope()
        data["supersededByRef"] = "evidence:replacement-2"
        result = MACHINE.evaluate(data["canonicalPacket"])
        self.assertEqual("superseded", VIEW.derive_status(data, result.decision, "FRESH"))
        rendered = VIEW.render(data)
        self.assertIn("(`superseded`)", rendered)
        self.assertNotIn("Independent successor eligible", rendered)

    def test_receipt_expiry_requires_unknown_freshness(self) -> None:
        data = envelope(decide(make_packet(material=True)))
        add_receipt(data)
        data["decisionReceipts"][0]["expiresAt"] = NOW
        self.assertEqual("UNKNOWN_FRESHNESS", VIEW.derive_freshness(data))

    def test_receipt_effect_scope_is_exact_and_schema_aligned(self) -> None:
        valid_cases = []
        for decision, allowed in VIEW.DECISION_ELIGIBLE_EFFECTS.items():
            data = envelope(decide(make_packet(material=True), decision))
            add_receipt(data)
            data["decisionReceipts"][0]["effectsAuthorized"] = sorted(allowed)
            VIEW.validate_envelope(data)
            valid_cases.append(data)
        self.assertEqual([True] * len(valid_cases), ajv_acceptance(valid_cases))

        invalid_cases = []
        for decision in VIEW.HUMAN_DECISIONS:
            outside = sorted(VIEW.EFFECTS - VIEW.DECISION_ELIGIBLE_EFFECTS[decision])[0]
            data = envelope(decide(make_packet(material=True), decision))
            add_receipt(data)
            data["decisionReceipts"][0]["effectsAuthorized"] = [outside]
            if outside in data["decisionReceipts"][0]["effectsNotAuthorized"]:
                data["decisionReceipts"][0]["effectsNotAuthorized"].remove(outside)
            with self.assertRaisesRegex(ValueError, "effect scope"):
                VIEW.validate_envelope(data)
            invalid_cases.append(data)
        self.assertEqual([False] * len(invalid_cases), ajv_acceptance(invalid_cases))

    def test_receipt_requires_every_non_authority_effect(self) -> None:
        cases = []
        for effect in sorted(VIEW.NON_AUTHORITY_EFFECTS):
            data = envelope(decide(make_packet(material=True)))
            add_receipt(data)
            data["decisionReceipts"][0]["effectsNotAuthorized"].remove(effect)
            with self.assertRaisesRegex(ValueError, "report-only non-authority"):
                VIEW.validate_envelope(data)
            cases.append(data)
        self.assertEqual([False] * len(cases), ajv_acceptance(cases))

    def test_receipt_requires_every_invalidation_dimension(self) -> None:
        cases = []
        for key in sorted(VIEW.INVALIDATION_KEYS):
            data = envelope(decide(make_packet(material=True)))
            add_receipt(data)
            data["decisionReceipts"][0]["invalidationKeys"].remove(key)
            with self.assertRaisesRegex(ValueError, "every invalidation dimension"):
                VIEW.validate_envelope(data)
            cases.append(data)
        self.assertEqual([False] * len(cases), ajv_acceptance(cases))

    def test_receipt_rendering_names_eligible_follow_up_effects_only(self) -> None:
        data = envelope(decide(make_packet(material=True)))
        add_receipt(data)
        rendered = VIEW.render(data)
        self.assertIn("Eligible follow-up effects", rendered)
        self.assertNotIn("Currently eligible effects", rendered)
        self.assertNotIn("Currently authorized effects", rendered)


if __name__ == "__main__":
    unittest.main()
