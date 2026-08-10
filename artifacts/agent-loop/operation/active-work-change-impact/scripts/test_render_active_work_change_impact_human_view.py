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
        "effectsAuthorized": ["request_safe_checkpoint", "apply_approved_plan_delta", "renew_plan_readiness"],
        "effectsNotAuthorized": NON_AUTHORITY,
        "invalidationKeys": ["target", "assignments", "request", "contract", "source"],
        "supersedesReceiptRefs": [],
    }]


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
        self.assertEqual("active-work-change-impact.schema.json", schema["properties"]["canonicalPacket"]["$ref"])
        bad = envelope()
        bad["schemaVersion"] = True
        with self.assertRaisesRegex(ValueError, "integer 1"):
            VIEW.validate_envelope(bad)
        bad = envelope()
        bad["extra"] = "forbidden"
        with self.assertRaisesRegex(ValueError, "unknown fields"):
            VIEW.validate_envelope(bad)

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


if __name__ == "__main__":
    unittest.main()
