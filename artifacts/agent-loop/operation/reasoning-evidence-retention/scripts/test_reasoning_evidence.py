#!/usr/bin/env python3
"""Fake-only adversarial tests for the reasoning-evidence semantic checker."""

from __future__ import annotations

import copy
import hashlib
import hmac
import importlib.util
import json
import sys
import unittest
from datetime import datetime, timezone
from pathlib import Path


SCRIPT = Path(__file__).with_name("check_reasoning_evidence.py")
SPEC = importlib.util.spec_from_file_location("check_reasoning_evidence", SCRIPT)
assert SPEC and SPEC.loader
CHECKER = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = CHECKER
SPEC.loader.exec_module(CHECKER)

FAKE_PAYLOAD = b"FAKE_ONLY_reasoning_evidence_payload"
FAKE_KEY = b"FAKE_ONLY_tenant_digest_key"


def fake_ref(kind: str, serial: int = 1) -> str:
    return f"fake:v1:{kind}:{serial:032x}"


def metadata(**overrides: object) -> dict[str, object]:
    value: dict[str, object] = {
        "evidenceId": fake_ref("evidence"),
        "tenantRef": fake_ref("tenant"),
        "workspaceRef": fake_ref("workspace"),
        "sessionId": fake_ref("session"),
        "sliceRef": fake_ref("slice"),
        "runId": fake_ref("run"),
        "assignmentRef": fake_ref("assignment"),
        "contentKind": "free_form_reason",
        "producerType": "human",
        "sourceSystemRef": fake_ref("source-system"),
        "sourceEventRef": fake_ref("source-event"),
        "availability": "captured",
        "classification": "restricted",
        "mediaType": "text/plain",
        "byteLength": len(FAKE_PAYLOAD),
        "contentRef": fake_ref("content"),
        "keyedContentDigest": hmac.new(FAKE_KEY, FAKE_PAYLOAD, hashlib.sha256).hexdigest(),
        "digestAlgorithm": "HMAC-SHA-256",
        "digestKeyRef": fake_ref("digest-key"),
        "accessPolicyRef": fake_ref("access-policy"),
        "retentionPolicyRef": fake_ref("retention-policy"),
        "processingBasisRef": fake_ref("processing-basis"),
        "createdByPrincipalRef": fake_ref("principal"),
        "capturedAt": "2099-01-01T00:00:00Z",
        "expiresAt": "2099-02-01T00:00:00Z",
        "correlationRef": fake_ref("correlation"),
        "schemaVersion": 1,
        "policyVersion": fake_ref("policy-version"),
        "deletionState": "not_requested",
        "legalHoldState": "not_held",
    }
    value.update(overrides)
    return value


def envelope(meta: dict[str, object], **overrides: object) -> dict[str, object]:
    bound = {
        field: meta[field]
        for field in (
            "tenantRef",
            "workspaceRef",
            "sessionId",
            "evidenceId",
            "contentKind",
            "policyVersion",
        )
    }
    value: dict[str, object] = {
        "schemaVersion": 1,
        "envelopeId": fake_ref("envelope"),
        **bound,
        "accessPolicyRef": meta["accessPolicyRef"],
        "retentionPolicyRef": meta["retentionPolicyRef"],
        "processingBasisRef": meta["processingBasisRef"],
        "encryptionAlgorithm": "AES-256-GCM",
        "encryptionKeyRef": fake_ref("encryption-key"),
        "encryptionKeyVersionRef": fake_ref("key-version"),
        "wrappedDataKey": "RkFLRV9PTkxZ",
        "ciphertext": "RkFLRV9PTkxZX0NJUEhFUlRFWFQ=",
        "nonce": "RkFLRV9OT05DRQ==",
        "authenticationTag": "RkFLRV9UQUc=",
        "aad": bound,
        "createdAt": "2099-01-01T00:00:00Z",
    }
    value.update(overrides)
    return value


class ReasoningEvidenceCheckerTests(unittest.TestCase):
    def test_closed_vocabularies_are_exact(self) -> None:
        self.assertEqual(
            {
                "free_form_reason",
                "natural_language_rationale",
                "provider_reasoning_summary",
                "provider_exposed_reasoning_trace",
                "raw_prompt",
                "model_decision_narrative",
                "lifecycle_narrative",
            },
            set(CHECKER.CONTENT_KINDS),
        )
        self.assertEqual(
            {
                "not_exposed_by_provider",
                "withheld_by_provider",
                "capture_not_supported",
                "unavailable",
            },
            set(CHECKER.HIDDEN_AVAILABILITIES),
        )

    def test_accepts_valid_fake_captured_metadata_and_envelope(self) -> None:
        meta = metadata()
        self.assertEqual([], CHECKER.check_metadata(meta))
        self.assertEqual([], CHECKER.check_envelope_binding(meta, envelope(meta)))
        self.assertEqual([], CHECKER.verify_keyed_digest(meta, FAKE_PAYLOAD, FAKE_KEY))

    def test_reference_grammar_matches_canonical_fake_refs(self) -> None:
        self.assertTrue(CHECKER._valid_ref(fake_ref("evidence")))
        schema_dir = SCRIPT.parent.parent / "schemas"
        for name in (
            "reasoning-evidence-metadata.schema.json",
            "sensitive-content-envelope.schema.json",
            "reasoning-evidence-audit-event.schema.json",
        ):
            schema = json.loads((schema_dir / name).read_text(encoding="utf-8"))
            self.assertEqual(CHECKER.REF_PATTERN_TEXT, schema["$defs"]["ref"]["pattern"])
        for invalid in (
            "FAKE_ONLY plaintext-shaped evidence reference",
            "fake:evidence:1",
            "fake:v1:evidence:not-hexadecimal-opaque-token",
            "fake:v0:evidence:00000000000000000000000000000001",
        ):
            self.assertFalse(CHECKER._valid_ref(invalid))

    def test_rejects_hidden_payload_and_hidden_content_kind(self) -> None:
        hidden = metadata(
            contentKind="hidden_reasoning",
            availability="not_exposed_by_provider",
            hiddenReasoning="FAKE_ONLY_MUST_NOT_ECHO",
        )
        codes = {issue.code for issue in CHECKER.check_metadata(hidden)}
        self.assertIn("content_kind_not_allowed", codes)
        self.assertIn("hidden_reasoning_payload_forbidden", codes)
        self.assertIn("availability_content_conflict", codes)

    def test_rejects_digest_mismatch_without_echo(self) -> None:
        issues = CHECKER.verify_keyed_digest(metadata(), b"FAKE_ONLY_wrong", FAKE_KEY)
        rendered = json.dumps(CHECKER.safe_result(issues))
        self.assertEqual("digest_mismatch", issues[0].code)
        self.assertNotIn("FAKE_ONLY_wrong", rendered)
        self.assertEqual(
            {"code", "evidenceRef", "retryable", "correlationRef"},
            set(CHECKER.safe_result(issues)["failures"][0]),
        )

    def test_rejects_subject_mismatch_as_typed_decrypt_failure(self) -> None:
        meta = metadata()
        mismatched = envelope(meta, tenantRef=fake_ref("tenant", 2))
        issues = CHECKER.check_envelope_binding(meta, mismatched)
        self.assertEqual({"decrypt_failed"}, {issue.code for issue in issues})

    def test_unvalidated_refs_never_echo_in_failures_or_projections(self) -> None:
        plaintext_ref = "FAKE_ONLY plaintext-shaped subject and policy ref"
        malformed_ref = "fake:v1:content:not-opaque"
        invalid = metadata(
            evidenceId=plaintext_ref,
            tenantRef=plaintext_ref,
            contentRef=malformed_ref,
            accessPolicyRef=plaintext_ref,
            correlationRef=malformed_ref,
        )
        issues = CHECKER.check_metadata(invalid)
        rendered = json.dumps(CHECKER.safe_result(issues))
        self.assertIn("payload_ref_missing", {issue.code for issue in issues})
        self.assertNotIn(plaintext_ref, rendered)
        self.assertNotIn(malformed_ref, rendered)
        self.assertTrue(
            all(
                failure["evidenceRef"] == CHECKER.UNRESOLVED_REF
                and failure["correlationRef"] == CHECKER.UNRESOLVED_REF
                for failure in CHECKER.safe_result(issues)["failures"]
            )
        )

        meta = metadata()
        invalid_envelope = envelope(
            meta,
            tenantRef=plaintext_ref,
            encryptionKeyRef=malformed_ref,
        )
        envelope_result = json.dumps(
            CHECKER.safe_result(CHECKER.check_envelope_binding(meta, invalid_envelope))
        )
        self.assertNotIn(plaintext_ref, envelope_result)
        self.assertNotIn(malformed_ref, envelope_result)

        invalid_projection = {
            "evidenceId": meta["evidenceId"],
            "contentRef": plaintext_ref,
            "accessPolicyRef": malformed_ref,
        }
        projection_issues = CHECKER.check_projection(meta, invalid_projection)
        self.assertEqual("payload_ref_missing", projection_issues[0].code)
        projection_result = json.dumps(CHECKER.safe_result(projection_issues))
        self.assertNotIn(plaintext_ref, projection_result)
        self.assertNotIn(malformed_ref, projection_result)

    def test_access_denial_never_echoes_content(self) -> None:
        meta = metadata()
        issues = CHECKER.authorize_content_access(
            meta,
            access_allowed=False,
            purpose_allowed=True,
            now=datetime(2099, 1, 2, tzinfo=timezone.utc),
        )
        rendered = json.dumps(CHECKER.safe_result(issues))
        self.assertEqual("access_denied", issues[0].code)
        self.assertNotIn(FAKE_PAYLOAD.decode(), rendered)

    def test_hold_blocks_delete_and_deleted_content_blocks_read(self) -> None:
        held = metadata(legalHoldState="active", deletionState="approved")
        self.assertEqual("legal_hold_active", CHECKER.authorize_deletion(held)[0].code)
        self.assertEqual(
            "legal_hold_active",
            CHECKER.check_delete_transition(held, "tombstoned")[0].code,
        )
        deleted = metadata(deletionState="tombstoned")
        issues = CHECKER.authorize_content_access(
            deleted,
            access_allowed=True,
            purpose_allowed=True,
            now=datetime(2099, 1, 2, tzinfo=timezone.utc),
        )
        self.assertIn("content_deleted", {issue.code for issue in issues})

    def test_active_hold_suspends_expiry_without_granting_access(self) -> None:
        held_and_expired = metadata(
            legalHoldState="active", expiresAt="2099-01-01T00:00:00Z"
        )
        self.assertEqual(
            [],
            CHECKER.authorize_content_access(
                held_and_expired,
                access_allowed=True,
                purpose_allowed=True,
                now=datetime(2099, 1, 2, tzinfo=timezone.utc),
            ),
        )
        denied = CHECKER.authorize_content_access(
            held_and_expired,
            access_allowed=False,
            purpose_allowed=False,
            now=datetime(2099, 1, 2, tzinfo=timezone.utc),
        )
        self.assertEqual(
            {"access_denied", "purpose_not_allowed"}, {issue.code for issue in denied}
        )
        held_expired_deleted = metadata(
            legalHoldState="active",
            deletionState="tombstoned",
            expiresAt="2099-01-01T00:00:00Z",
        )
        deleted_codes = {
            issue.code
            for issue in CHECKER.authorize_content_access(
                held_expired_deleted,
                access_allowed=True,
                purpose_allowed=True,
                now=datetime(2099, 1, 2, tzinfo=timezone.utc),
            )
        }
        self.assertEqual({"content_deleted"}, deleted_codes)
        unheld = metadata(expiresAt="2099-01-01T00:00:00Z")
        self.assertIn(
            "content_expired",
            {
                issue.code
                for issue in CHECKER.authorize_content_access(
                    unheld,
                    access_allowed=True,
                    purpose_allowed=True,
                    now=datetime(2099, 1, 2, tzinfo=timezone.utc),
                )
            },
        )

    def test_active_hold_fences_tombstone_key_destruction_and_purge(self) -> None:
        for current, target in (
            ("approved", "tombstoned"),
            ("tombstoned", "key_destroyed"),
            ("key_destroyed", "ciphertext_purged"),
        ):
            issues = CHECKER.check_delete_transition(
                metadata(legalHoldState="active", deletionState=current), target
            )
            self.assertEqual({"legal_hold_active"}, {issue.code for issue in issues})

    def test_ref_only_projection_rejects_content_leakage(self) -> None:
        meta = metadata()
        safe_projection = {
            "evidenceId": meta["evidenceId"],
            "contentKind": meta["contentKind"],
            "availability": meta["availability"],
            "contentRef": meta["contentRef"],
            "keyedContentDigest": meta["keyedContentDigest"],
            "policyVersion": meta["policyVersion"],
        }
        self.assertEqual([], CHECKER.check_projection(meta, safe_projection))
        leaking = {**safe_projection, "providerPayload": "FAKE_ONLY_MUST_NOT_ECHO"}
        issues = CHECKER.check_projection(meta, leaking)
        rendered = json.dumps(CHECKER.safe_result(issues))
        self.assertEqual("hidden_reasoning_payload_forbidden", issues[0].code)
        self.assertNotIn("FAKE_ONLY_MUST_NOT_ECHO", rendered)

    def test_provider_summary_and_trace_are_not_interchangeable(self) -> None:
        summary = metadata(
            contentKind="provider_reasoning_summary",
            producerType="provider",
            providerRef=fake_ref("provider"),
            providerExposureRef=fake_ref("provider-exposure"),
        )
        self.assertEqual([], CHECKER.check_provider_exposure(summary, "summary"))
        self.assertEqual(
            "provider_exposure_unverified",
            CHECKER.check_provider_exposure(summary, "trace")[0].code,
        )
        trace = copy.deepcopy(summary)
        trace["contentKind"] = "provider_exposed_reasoning_trace"
        self.assertEqual([], CHECKER.check_provider_exposure(trace, "trace"))

    def test_missing_policy_and_basis_refs_fail_closed(self) -> None:
        invalid = metadata(accessPolicyRef="", retentionPolicyRef="", processingBasisRef="")
        codes = {issue.code for issue in CHECKER.check_metadata(invalid)}
        self.assertIn("payload_ref_missing", codes)
        self.assertIn("retention_policy_missing", codes)
        self.assertIn("purpose_not_allowed", codes)


if __name__ == "__main__":
    unittest.main()
