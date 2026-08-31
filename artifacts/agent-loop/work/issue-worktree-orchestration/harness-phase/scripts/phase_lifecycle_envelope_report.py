#!/usr/bin/env python3
"""Generate a report-only harness phase lifecycle envelope report.

This script checks whether a proposed loop execution envelope is transient,
ref-only, and free of embedded cross-module state.

It is advisory evidence only. It must not become a hard gate unless the harness
loop package is hardened through the documented lifecycle process.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[5]
DEFAULT_VOCABULARY = ROOT / "artifacts" / "loop-architecture" / "package" / "harness-phase-contract" / "vocabularies" / "phase-lifecycle-envelope-vocabulary.json"


def load_json(path: Path) -> dict[str, Any]:
    with path.open(encoding="utf-8") as file:
        data = json.load(file)
    if not isinstance(data, dict):
        raise ValueError(f"expected object JSON: {path}")
    return data


def as_list(data: dict[str, Any], key: str) -> list[Any]:
    value = data.get(key, [])
    return value if isinstance(value, list) else []


def nested_dict(data: dict[str, Any], key: str) -> dict[str, Any]:
    value = data.get(key, {})
    return value if isinstance(value, dict) else {}


def non_empty(data: dict[str, Any], key: str) -> bool:
    value = data.get(key)
    return value not in ("", [], {}, None)


def vocabulary_set(vocabulary: dict[str, Any], key: str) -> set[str]:
    return {str(value) for value in as_list(vocabulary, key)}


def finding(identifier: str, reason: str) -> dict[str, str]:
    return {"id": identifier, "reason": reason}


def envelope(candidate: dict[str, Any]) -> dict[str, Any]:
    return nested_dict(candidate, "envelope")


def contains_forbidden_key(data: Any, forbidden_keys: set[str]) -> str | None:
    if isinstance(data, dict):
        for key, value in data.items():
            if str(key) in forbidden_keys:
                return str(key)
            nested = contains_forbidden_key(value, forbidden_keys)
            if nested:
                return nested
    if isinstance(data, list):
        for item in data:
            nested = contains_forbidden_key(item, forbidden_keys)
            if nested:
                return nested
    return None


def hidden_state_dependency(data: Any, markers: set[str]) -> str | None:
    text = json.dumps(data, ensure_ascii=False).lower()
    for marker in sorted(markers):
        if marker in text:
            return marker
    return None


def findings(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> list[dict[str, str]]:
    result: list[dict[str, str]] = []
    current_envelope = envelope(candidate)
    if not current_envelope:
        return [finding("missing_envelope", "No lifecycle envelope was provided.")]

    required_fields = [
        str(field)
        for field in as_list(nested_dict(vocabulary, "envelopeShape"), "requiredFields")
    ]
    for field in required_fields:
        if not non_empty(current_envelope, field):
            result.append(finding(
                "missing_envelope_field",
                f"Envelope is missing required field: {field}.",
            ))

    ref_policies = vocabulary_set(vocabulary, "refPolicyValues")
    for field in ("promptRunRefPolicy", "conversationRequestRefPolicy", "runtimeRunRefPolicy"):
        value = str(current_envelope.get(field, ""))
        if value and value not in ref_policies:
            result.append(finding(
                "unknown_ref_policy",
                f"Envelope field {field} uses unknown ref policy: {value}.",
            ))

    persistence_policy = str(current_envelope.get("persistencePolicy", ""))
    if persistence_policy and persistence_policy not in vocabulary_set(vocabulary, "persistencePolicyValues"):
        result.append(finding(
            "unknown_persistence_policy",
            f"Envelope uses unknown persistence policy: {persistence_policy}.",
        ))

    socket_policy = str(current_envelope.get("socketPayloadPolicy", ""))
    if socket_policy and socket_policy not in vocabulary_set(vocabulary, "socketPayloadPolicyValues"):
        result.append(finding(
            "unknown_socket_payload_policy",
            f"Envelope uses unknown socket payload policy: {socket_policy}.",
        ))

    hard_gate_policy = str(current_envelope.get("hardGatePolicy", ""))
    if hard_gate_policy and hard_gate_policy not in vocabulary_set(vocabulary, "hardGatePolicyValues"):
        result.append(finding(
            "unknown_hard_gate_policy",
            f"Envelope uses unknown hard gate policy: {hard_gate_policy}.",
        ))

    forbidden_key = contains_forbidden_key(
        current_envelope,
        vocabulary_set(vocabulary, "forbiddenEnvelopeKeys"),
    )
    if forbidden_key:
        result.append(finding(
            "forbidden_envelope_state",
            f"Envelope contains forbidden key: {forbidden_key}.",
        ))

    marker = hidden_state_dependency(
        current_envelope,
        vocabulary_set(vocabulary, "hiddenStateMarkers"),
    )
    if marker:
        result.append(finding(
            "hidden_state_dependency",
            f"Envelope appears to depend on hidden or informal state marker: {marker}.",
        ))
    return result


def coverage(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> dict[str, Any]:
    current_envelope = envelope(candidate)
    ref_policy_fields = [
        "promptRunRefPolicy",
        "conversationRequestRefPolicy",
        "runtimeRunRefPolicy",
    ]
    ref_policies = {
        str(current_envelope.get(field))
        for field in ref_policy_fields
        if current_envelope.get(field)
    }
    return {
        "hasEnvelope": bool(current_envelope),
        "requiredFieldCount": len(as_list(nested_dict(vocabulary, "envelopeShape"), "requiredFields")),
        "presentFieldCount": len([key for key in current_envelope if current_envelope.get(key) is not None]),
        "usedRefPolicies": sorted(ref_policies),
        "persistencePolicy": current_envelope.get("persistencePolicy"),
        "socketPayloadPolicy": current_envelope.get("socketPayloadPolicy"),
        "hardGatePolicy": current_envelope.get("hardGatePolicy"),
    }


def report(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> dict[str, Any]:
    envelope_findings = findings(candidate, vocabulary)
    return {
        "phaseId": candidate.get("phaseId", "unknown"),
        "phaseName": candidate.get("phaseName", "Unknown Phase"),
        "status": vocabulary.get("status", "report_only"),
        "owner": candidate.get("candidateOwner", "unknown"),
        "proposalRef": candidate.get("proposalRef"),
        "coverage": coverage(candidate, vocabulary),
        "findings": envelope_findings,
        "acceptedAsEvidence": len(envelope_findings) == 0,
        "recommendedNextAction": (
            "Use this lifecycle envelope report as advisory evidence; "
            "do not treat it as persistence approval or implementation approval."
        ),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidate", type=Path, help="Phase lifecycle envelope JSON input.")
    parser.add_argument(
        "--vocabulary",
        type=Path,
        default=DEFAULT_VOCABULARY,
        help=(
            "Lifecycle envelope vocabulary JSON. Defaults to "
            "artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-lifecycle-envelope-vocabulary.json."
        ),
    )
    parser.add_argument("--pretty", action="store_true", help="Pretty-print the report JSON.")
    args = parser.parse_args()

    candidate = load_json(args.candidate)
    vocabulary = load_json(args.vocabulary)
    output = report(candidate, vocabulary)
    print(json.dumps(output, ensure_ascii=False, indent=2 if args.pretty else None))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
