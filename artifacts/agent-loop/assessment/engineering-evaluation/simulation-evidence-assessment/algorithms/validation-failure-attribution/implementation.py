#!/usr/bin/env python3
"""Deterministically classify validation failures from paired observations."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any


KIND = "validation-failure-attribution-request/v1"
STATUSES = {"pass", "fail", "error", "not_run", "not_observed"}
SCOPE_RELATIONS = {"required", "affected", "adjacent", "unrelated", "unknown"}


def _nonempty_strings(value: Any, name: str) -> list[str]:
    if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
        raise ValueError(f"{name} must be an array of non-empty strings")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must not contain duplicates")
    return sorted(value)


def _fingerprint(value: Any, name: str) -> str | None:
    if value is not None and (not isinstance(value, str) or not value):
        raise ValueError(f"{name} must be null or a non-empty string")
    return value


def _classify(observation: dict[str, Any]) -> dict[str, Any]:
    candidate = observation["candidateStatus"]
    baseline = observation["baselineStatus"]
    candidate_fingerprint = observation["candidateFailureFingerprint"]
    baseline_fingerprint = observation["baselineFailureFingerprint"]
    environment_refs = observation["environmentEvidenceRefs"]
    scope = observation["scopeRelation"]

    if candidate == "pass":
        attribution = "no_failure"
        owner = "none"
        blocking = False
        reasons = ["candidate_validation_passed"]
    elif candidate in {"not_run", "not_observed"}:
        attribution = "unknown_or_incomplete"
        owner = "evaluation"
        blocking = True
        reasons = ["candidate_validation_missing"]
    elif baseline == "pass":
        attribution = "candidate_regression"
        owner = "candidate"
        blocking = True
        reasons = ["candidate_failed_while_frozen_baseline_passed"]
    elif (
        baseline in {"fail", "error"}
        and candidate_fingerprint is not None
        and candidate_fingerprint == baseline_fingerprint
    ):
        attribution = "preexisting_failure"
        owner = "baseline"
        blocking = scope in {"required", "affected", "adjacent", "unknown"}
        reasons = ["candidate_and_baseline_failure_fingerprints_match"]
        if blocking:
            reasons.append("failure_intersects_required_or_potentially_affected_scope")
    elif environment_refs and baseline != "pass":
        attribution = "environment_failure"
        owner = "environment"
        blocking = True
        reasons = ["exact_environment_evidence_present", "trial_not_valid_for_favorable_candidate_claim"]
    else:
        attribution = "unknown_or_incomplete"
        owner = "evaluation"
        blocking = True
        reasons = ["failure_attribution_not_established"]
        if baseline == "not_observed":
            reasons.append("frozen_baseline_not_observed")
        if scope == "unrelated":
            reasons.append("scope_label_alone_cannot_prove_unrelated_failure")

    return {
        "observationId": observation["observationId"],
        "attribution": attribution,
        "ownerClass": owner,
        "blocking": blocking,
        "reasonCodes": sorted(reasons),
    }


def resolve(payload: Any) -> dict[str, Any]:
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    if set(payload) != {"kind", "requestRevision", "observations"}:
        raise ValueError("request fields mismatch")
    if payload["kind"] != KIND:
        raise ValueError("kind mismatch")
    revision = payload["requestRevision"]
    if not isinstance(revision, str) or not revision:
        raise ValueError("requestRevision must be a non-empty string")
    raw_observations = payload["observations"]
    if not isinstance(raw_observations, list) or not raw_observations:
        raise ValueError("observations must be a non-empty array")

    normalized: list[dict[str, Any]] = []
    identities: set[str] = set()
    expected = {
        "observationId", "candidateStatus", "baselineStatus", "scopeRelation",
        "candidateFailureFingerprint", "baselineFailureFingerprint",
        "environmentEvidenceRefs",
    }
    for index, raw in enumerate(raw_observations):
        if not isinstance(raw, dict) or set(raw) != expected:
            raise ValueError(f"observations[{index}] fields mismatch")
        identity = raw["observationId"]
        if not isinstance(identity, str) or not identity or identity in identities:
            raise ValueError("observation identities must be unique non-empty strings")
        identities.add(identity)
        if raw["candidateStatus"] not in STATUSES - {"not_observed"}:
            raise ValueError(f"observations[{index}].candidateStatus invalid")
        if raw["baselineStatus"] not in STATUSES:
            raise ValueError(f"observations[{index}].baselineStatus invalid")
        if raw["scopeRelation"] not in SCOPE_RELATIONS:
            raise ValueError(f"observations[{index}].scopeRelation invalid")
        normalized.append({
            **raw,
            "candidateFailureFingerprint": _fingerprint(
                raw["candidateFailureFingerprint"],
                f"observations[{index}].candidateFailureFingerprint",
            ),
            "baselineFailureFingerprint": _fingerprint(
                raw["baselineFailureFingerprint"],
                f"observations[{index}].baselineFailureFingerprint",
            ),
            "environmentEvidenceRefs": _nonempty_strings(
                raw["environmentEvidenceRefs"],
                f"observations[{index}].environmentEvidenceRefs",
            ),
        })

    decisions = [_classify(item) for item in sorted(normalized, key=lambda item: item["observationId"])]
    return {
        "kind": "validation-failure-attribution-decision/v1",
        "requestRevision": revision,
        "decisions": decisions,
        "favorableUseAllowed": not any(item["blocking"] for item in decisions),
        "authorityEffect": "none",
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input")
    parser.add_argument("--pretty", action="store_true")
    args = parser.parse_args()
    try:
        payload = json.loads(Path(args.input).read_text(encoding="utf-8"))
        result = resolve(payload)
    except (OSError, ValueError, json.JSONDecodeError) as error:
        print(json.dumps({"valid": False, "finding": str(error), "authorityEffect": "none"}, indent=2))
        return 1
    print(json.dumps(result, ensure_ascii=False, sort_keys=True, indent=2 if args.pretty else None))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
