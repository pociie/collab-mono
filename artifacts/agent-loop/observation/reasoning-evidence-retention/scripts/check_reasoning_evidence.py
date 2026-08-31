#!/usr/bin/env python3
"""Report-only semantic checks for reasoning-evidence retention records.

The checker never prints inspected content. Its public failures are limited to
the accepted no-echo shape: code, evidence/operation ref, retryability, and
correlation ref.
"""

from __future__ import annotations

import argparse
import hashlib
import hmac
import json
import re
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterable, Mapping, Sequence


CONTENT_KINDS = frozenset(
    {
        "free_form_reason",
        "natural_language_rationale",
        "provider_reasoning_summary",
        "provider_exposed_reasoning_trace",
        "raw_prompt",
        "model_decision_narrative",
        "lifecycle_narrative",
    }
)
REF_PATTERN_TEXT = (
    r"^[a-z][a-z0-9-]{1,15}:v[1-9][0-9]?:"
    r"[a-z][a-z0-9-]{1,31}:[0-9a-f]{32}$"
)
REF_PATTERN = re.compile(REF_PATTERN_TEXT)
UNRESOLVED_REF = "system:v1:unresolved:00000000000000000000000000000000"
AVAILABILITIES = frozenset(
    {
        "captured",
        "redacted",
        "not_exposed_by_provider",
        "withheld_by_provider",
        "capture_not_supported",
        "unavailable",
    }
)
HIDDEN_AVAILABILITIES = frozenset(
    {
        "not_exposed_by_provider",
        "withheld_by_provider",
        "capture_not_supported",
        "unavailable",
    }
)
CLASSIFICATIONS = frozenset(
    {"public", "workspace_internal", "restricted", "secret_prohibited"}
)
PROVIDER_CONTENT_KINDS = frozenset(
    {"provider_reasoning_summary", "provider_exposed_reasoning_trace"}
)
CONTENT_METADATA_FIELDS = frozenset(
    {
        "mediaType",
        "byteLength",
        "contentRef",
        "keyedContentDigest",
        "digestAlgorithm",
        "digestKeyRef",
    }
)
METADATA_FIELDS = frozenset(
    {
        "evidenceId",
        "tenantRef",
        "workspaceRef",
        "sessionId",
        "sliceRef",
        "runId",
        "assignmentRef",
        "contentKind",
        "producerType",
        "sourceSystemRef",
        "providerRef",
        "modelRef",
        "providerExposureRef",
        "sourceEventRef",
        "availability",
        "classification",
        "mediaType",
        "byteLength",
        "contentRef",
        "keyedContentDigest",
        "digestAlgorithm",
        "digestKeyRef",
        "accessPolicyRef",
        "retentionPolicyRef",
        "processingBasisRef",
        "consentRef",
        "createdByPrincipalRef",
        "capturedAt",
        "expiresAt",
        "correlationRef",
        "causationRef",
        "schemaVersion",
        "policyVersion",
        "supersedesRef",
        "deletionState",
        "legalHoldState",
    }
)
PROJECTION_FIELDS = frozenset(
    {
        "evidenceId",
        "contentKind",
        "availability",
        "classification",
        "sourceSystemRef",
        "providerRef",
        "modelRef",
        "providerExposureRef",
        "sourceEventRef",
        "contentRef",
        "keyedContentDigest",
        "digestAlgorithm",
        "digestKeyRef",
        "accessPolicyRef",
        "retentionPolicyRef",
        "capturedAt",
        "expiresAt",
        "correlationRef",
        "schemaVersion",
        "policyVersion",
        "deletionState",
        "legalHoldState",
    }
)
METADATA_REF_FIELDS = frozenset(
    {
        "evidenceId",
        "tenantRef",
        "workspaceRef",
        "sessionId",
        "sliceRef",
        "runId",
        "assignmentRef",
        "sourceSystemRef",
        "providerRef",
        "modelRef",
        "providerExposureRef",
        "sourceEventRef",
        "contentRef",
        "digestKeyRef",
        "accessPolicyRef",
        "retentionPolicyRef",
        "processingBasisRef",
        "consentRef",
        "createdByPrincipalRef",
        "correlationRef",
        "causationRef",
        "policyVersion",
        "supersedesRef",
    }
)
PROJECTION_REF_FIELDS = METADATA_REF_FIELDS.intersection(PROJECTION_FIELDS)
FORBIDDEN_PROJECTION_KEYS = frozenset(
    {
        "payload",
        "plaintext",
        "ciphertext",
        "nonce",
        "authenticationTag",
        "wrappedDataKey",
        "excerpt",
        "promptExcerpt",
        "providerPayload",
        "narrativeFragment",
        "reasoningDelta",
        "hiddenReasoning",
    }
)
REQUIRED_REFS = (
    "evidenceId",
    "tenantRef",
    "workspaceRef",
    "sessionId",
    "sourceSystemRef",
    "sourceEventRef",
    "accessPolicyRef",
    "retentionPolicyRef",
    "createdByPrincipalRef",
    "correlationRef",
    "policyVersion",
)
DELETE_STATES = (
    "not_requested",
    "requested",
    "approved",
    "tombstoned",
    "key_destroyed",
    "ciphertext_purged",
    "verified",
)


@dataclass(frozen=True)
class Failure:
    code: str
    evidenceRef: str
    retryable: bool
    correlationRef: str


def _safe_ref(record: Mapping[str, Any]) -> str:
    value = record.get("evidenceId") or record.get("operationRef")
    return value if _valid_ref(value) else UNRESOLVED_REF


def _safe_correlation(record: Mapping[str, Any]) -> str:
    value = record.get("correlationRef")
    return value if _valid_ref(value) else UNRESOLVED_REF


def failure(record: Mapping[str, Any], code: str, *, retryable: bool = False) -> Failure:
    return Failure(code, _safe_ref(record), retryable, _safe_correlation(record))


def _valid_ref(value: Any) -> bool:
    return isinstance(value, str) and REF_PATTERN.fullmatch(value) is not None


def _valid_record_ref(record: Mapping[str, Any], field: str) -> bool:
    return _valid_ref(record.get(field))


def check_metadata(record: Mapping[str, Any]) -> list[Failure]:
    """Check the content-free metadata contract without returning record values."""

    issues: list[Failure] = []
    unknown = set(record) - METADATA_FIELDS
    if unknown:
        issues.append(failure(record, "hidden_reasoning_payload_forbidden"))

    if record.get("contentKind") not in CONTENT_KINDS:
        issues.append(failure(record, "content_kind_not_allowed"))
    if record.get("availability") not in AVAILABILITIES:
        issues.append(failure(record, "availability_content_conflict"))
    if record.get("classification") not in CLASSIFICATIONS:
        issues.append(failure(record, "classification_required"))

    for field in REQUIRED_REFS:
        if not _valid_record_ref(record, field):
            if field == "retentionPolicyRef":
                code = "retention_policy_missing"
            elif field == "createdByPrincipalRef":
                code = "authorship_unverified"
            else:
                code = "payload_ref_missing"
            issues.append(failure(record, code))

    for field in METADATA_REF_FIELDS.intersection(record):
        if field not in REQUIRED_REFS and not _valid_record_ref(record, field):
            issues.append(failure(record, "payload_ref_missing"))

    if not (
        _valid_record_ref(record, "processingBasisRef")
        or _valid_record_ref(record, "consentRef")
    ):
        issues.append(failure(record, "purpose_not_allowed"))

    availability = record.get("availability")
    present_content_fields = CONTENT_METADATA_FIELDS.intersection(record)
    if availability == "captured":
        missing = CONTENT_METADATA_FIELDS - set(record)
        if missing:
            issues.append(failure(record, "payload_ref_missing"))
        if record.get("digestAlgorithm") != "HMAC-SHA-256":
            issues.append(failure(record, "digest_mismatch"))
        if record.get("classification") == "secret_prohibited":
            issues.append(failure(record, "content_kind_not_allowed"))
        if record.get("contentKind") in PROVIDER_CONTENT_KINDS:
            if record.get("producerType") != "provider" or not _valid_record_ref(
                record, "providerExposureRef"
            ):
                issues.append(failure(record, "provider_exposure_unverified"))
    elif present_content_fields:
        issues.append(failure(record, "availability_content_conflict"))

    if availability in HIDDEN_AVAILABILITIES and present_content_fields:
        issues.append(failure(record, "hidden_reasoning_payload_forbidden"))

    return _deduplicate(issues)


def check_envelope_binding(
    metadata: Mapping[str, Any], envelope: Mapping[str, Any]
) -> list[Failure]:
    """Fail closed when encrypted subject/AAD bindings diverge from metadata."""

    issues: list[Failure] = []
    aad = envelope.get("aad")
    if not isinstance(aad, Mapping):
        return [failure(metadata, "decrypt_failed")]

    bound_fields = (
        "tenantRef",
        "workspaceRef",
        "sessionId",
        "evidenceId",
        "contentKind",
        "policyVersion",
    )
    bound_ref_fields = tuple(field for field in bound_fields if field != "contentKind")
    if any(
        not _valid_record_ref(metadata, field)
        or not _valid_record_ref(envelope, field)
        for field in bound_ref_fields
    ) or any(envelope.get(field) != metadata.get(field) for field in bound_fields):
        issues.append(failure(metadata, "decrypt_failed"))
    if any(not _valid_record_ref(aad, field) for field in bound_ref_fields) or any(
        aad.get(field) != metadata.get(field) for field in bound_fields
    ):
        issues.append(failure(metadata, "decrypt_failed"))
    if not _valid_record_ref(envelope, "envelopeId"):
        issues.append(failure(metadata, "payload_ref_missing"))
    for field in ("encryptionKeyRef", "encryptionKeyVersionRef"):
        if not _valid_record_ref(envelope, field):
            issues.append(failure(metadata, "key_unavailable", retryable=True))
    for field in ("accessPolicyRef", "retentionPolicyRef"):
        if (
            not _valid_record_ref(envelope, field)
            or not _valid_record_ref(metadata, field)
            or envelope.get(field) != metadata.get(field)
        ):
            issues.append(failure(metadata, "decrypt_failed"))
    for field in ("processingBasisRef", "consentRef"):
        if field in envelope and not _valid_record_ref(envelope, field):
            issues.append(failure(metadata, "purpose_not_allowed"))
    if not (
        _valid_record_ref(envelope, "processingBasisRef")
        or _valid_record_ref(envelope, "consentRef")
    ):
        issues.append(failure(metadata, "purpose_not_allowed"))
    return _deduplicate(issues)


def verify_keyed_digest(
    metadata: Mapping[str, Any], plaintext: bytes, digest_key: bytes
) -> list[Failure]:
    """Verify fake/decrypted bytes without including them in the result."""

    expected = metadata.get("keyedContentDigest")
    if not isinstance(expected, str) or not digest_key:
        return [failure(metadata, "digest_mismatch")]
    actual = hmac.new(digest_key, plaintext, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(actual, expected):
        return [failure(metadata, "digest_mismatch")]
    return []


def authorize_content_access(
    metadata: Mapping[str, Any],
    *,
    access_allowed: bool,
    purpose_allowed: bool,
    now: datetime | None = None,
) -> list[Failure]:
    issues: list[Failure] = []
    if not access_allowed:
        issues.append(failure(metadata, "access_denied"))
    if not purpose_allowed:
        issues.append(failure(metadata, "purpose_not_allowed"))
    if metadata.get("deletionState") in DELETE_STATES[3:]:
        issues.append(failure(metadata, "content_deleted"))

    if metadata.get("legalHoldState") != "active":
        expiry = metadata.get("expiresAt")
        if isinstance(expiry, str):
            try:
                parsed = datetime.fromisoformat(expiry.replace("Z", "+00:00"))
                current = now or datetime.now(timezone.utc)
                if parsed <= current:
                    issues.append(failure(metadata, "content_expired"))
            except ValueError:
                issues.append(failure(metadata, "content_expired"))
    return _deduplicate(issues)


def authorize_deletion(metadata: Mapping[str, Any]) -> list[Failure]:
    if metadata.get("legalHoldState") == "active":
        return [failure(metadata, "legal_hold_active")]
    return []


def check_delete_transition(
    metadata: Mapping[str, Any], target_state: str
) -> list[Failure]:
    current = metadata.get("deletionState")
    if current not in DELETE_STATES or target_state not in DELETE_STATES:
        return [failure(metadata, "content_deleted")]
    if metadata.get("legalHoldState") == "active" and target_state in DELETE_STATES[3:]:
        return [failure(metadata, "legal_hold_active")]
    if DELETE_STATES.index(target_state) != DELETE_STATES.index(current) + 1:
        return [failure(metadata, "content_deleted")]
    return []


def check_projection(
    metadata: Mapping[str, Any], projection: Mapping[str, Any]
) -> list[Failure]:
    keys = set(projection)
    if keys - PROJECTION_FIELDS or keys.intersection(FORBIDDEN_PROJECTION_KEYS):
        return [failure(metadata, "hidden_reasoning_payload_forbidden")]
    if any(
        not _valid_record_ref(projection, field)
        for field in PROJECTION_REF_FIELDS.intersection(projection)
    ):
        return [failure(metadata, "payload_ref_missing")]
    return []


def check_provider_exposure(
    metadata: Mapping[str, Any], exposed_kind: str
) -> list[Failure]:
    expected = {
        "summary": "provider_reasoning_summary",
        "trace": "provider_exposed_reasoning_trace",
    }.get(exposed_kind)
    if expected is None or metadata.get("contentKind") != expected:
        return [failure(metadata, "provider_exposure_unverified")]
    if metadata.get("producerType") != "provider" or not _valid_record_ref(
        metadata, "providerExposureRef"
    ):
        return [failure(metadata, "provider_exposure_unverified")]
    return []


def _deduplicate(issues: Iterable[Failure]) -> list[Failure]:
    return list(dict.fromkeys(issues))


def safe_result(issues: Sequence[Failure]) -> dict[str, Any]:
    return {"accepted": not issues, "failures": [asdict(issue) for issue in issues]}


def _read_object(path: Path) -> Mapping[str, Any]:
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, dict):
        raise ValueError("expected JSON object")
    return value


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--metadata", type=Path, required=True)
    parser.add_argument("--envelope", type=Path)
    parser.add_argument("--projection", type=Path)
    args = parser.parse_args()

    try:
        metadata = _read_object(args.metadata)
        issues = check_metadata(metadata)
        if args.envelope:
            issues.extend(check_envelope_binding(metadata, _read_object(args.envelope)))
        if args.projection:
            issues.extend(check_projection(metadata, _read_object(args.projection)))
        issues = _deduplicate(issues)
    except (OSError, ValueError, json.JSONDecodeError):
        placeholder = {
            "evidenceId": UNRESOLVED_REF,
            "correlationRef": UNRESOLVED_REF,
        }
        issues = [failure(placeholder, "payload_ref_missing")]

    print(json.dumps(safe_result(issues), sort_keys=True))
    return 0 if not issues else 1


if __name__ == "__main__":
    raise SystemExit(main())
