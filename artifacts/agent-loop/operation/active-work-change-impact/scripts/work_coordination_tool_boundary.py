#!/usr/bin/env python3
"""Pure application boundary between tool observations and graph policy."""

from __future__ import annotations

from typing import Any

from work_coordination_graph import HEX_64, SAFE_ID, digest, evaluate, normalize_snapshot


KIND = "work-coordination-tool-observation/v1"
REPORT_KIND = "work-coordination-tool-boundary-report/v1"
BOUNDARY_REVISION = "work-coordination-tool-boundary/v1"
FACT_KINDS = {
    "repository_snapshot",
    "work_session_snapshot",
    "plan_snapshot",
    "propagation_snapshot",
    "convergence_snapshot",
}
OBSERVATION_STATUSES = {"current", "degraded", "unavailable", "unknown", "stale"}


def _safe_id(value: Any, name: str) -> str:
    if not isinstance(value, str) or not SAFE_ID.fullmatch(value):
        raise ValueError(f"{name} must be a safe non-empty id")
    return value


def normalize_envelope(value: Any) -> dict[str, Any]:
    """Validate and canonicalize a provider-neutral observation envelope."""
    if not isinstance(value, dict):
        raise ValueError("envelope must be an object")
    required = {
        "kind",
        "semanticSnapshot",
        "semanticSnapshotDigest",
        "requiredFactKinds",
        "observations",
    }
    if set(value) != required:
        raise ValueError("envelope fields mismatch")
    if value["kind"] != KIND:
        raise ValueError(f"kind must equal {KIND}")
    semantic_snapshot = normalize_snapshot(value["semanticSnapshot"])
    semantic_digest = value["semanticSnapshotDigest"]
    if not isinstance(semantic_digest, str) or not HEX_64.fullmatch(semantic_digest):
        raise ValueError("semanticSnapshotDigest must be a sha256 digest")

    required_facts = value["requiredFactKinds"]
    if (
        not isinstance(required_facts, list)
        or not required_facts
        or not all(item in FACT_KINDS for item in required_facts)
        or len(required_facts) != len(set(required_facts))
    ):
        raise ValueError("requiredFactKinds must be a non-empty unique known set")

    raw_observations = value["observations"]
    if not isinstance(raw_observations, list):
        raise ValueError("observations must be an array")
    observations: list[dict[str, Any]] = []
    observation_ids: set[str] = set()
    fields = {
        "id",
        "factKind",
        "providerRef",
        "adapterRevision",
        "capabilityRef",
        "status",
        "semanticSnapshotDigest",
        "targetRevision",
        "evidenceRef",
        "failureCode",
    }
    for index, raw in enumerate(raw_observations):
        if not isinstance(raw, dict) or set(raw) != fields:
            raise ValueError(f"observations[{index}] has invalid fields")
        observation_id = _safe_id(raw["id"], f"observations[{index}].id")
        if observation_id in observation_ids:
            raise ValueError(f"duplicate observation id: {observation_id}")
        observation_ids.add(observation_id)
        if raw["factKind"] not in FACT_KINDS:
            raise ValueError(f"observations[{index}].factKind is unknown")
        if raw["status"] not in OBSERVATION_STATUSES:
            raise ValueError(f"observations[{index}].status is unknown")
        observation_digest = raw["semanticSnapshotDigest"]
        if not isinstance(observation_digest, str) or not HEX_64.fullmatch(observation_digest):
            raise ValueError(
                f"observations[{index}].semanticSnapshotDigest must be a sha256 digest"
            )
        failure_code = raw["failureCode"]
        if failure_code is not None:
            failure_code = _safe_id(failure_code, f"observations[{index}].failureCode")
        observations.append(
            {
                "id": observation_id,
                "factKind": raw["factKind"],
                "providerRef": _safe_id(raw["providerRef"], f"observations[{index}].providerRef"),
                "adapterRevision": _safe_id(raw["adapterRevision"], f"observations[{index}].adapterRevision"),
                "capabilityRef": _safe_id(raw["capabilityRef"], f"observations[{index}].capabilityRef"),
                "status": raw["status"],
                "semanticSnapshotDigest": observation_digest,
                "targetRevision": _safe_id(raw["targetRevision"], f"observations[{index}].targetRevision"),
                "evidenceRef": _safe_id(raw["evidenceRef"], f"observations[{index}].evidenceRef"),
                "failureCode": failure_code,
            }
        )
    return {
        "kind": KIND,
        "semanticSnapshot": semantic_snapshot,
        "semanticSnapshotDigest": semantic_digest,
        "requiredFactKinds": sorted(required_facts),
        "observations": sorted(observations, key=lambda item: item["id"]),
    }


def evaluate_envelope(value: Any) -> dict[str, Any]:
    """Admit complete current evidence, then invoke the deterministic kernel."""
    try:
        envelope = normalize_envelope(value)
    except (TypeError, ValueError):
        return _closed_report(
            semantic_snapshot_digest=None,
            tool_evidence_digest=digest({"kind": KIND, "structuralStatus": "invalid"}),
            finding_codes=["invalid_tool_observation_envelope"],
        )

    expected_digest = digest(envelope["semanticSnapshot"])
    findings: set[str] = set()
    if envelope["semanticSnapshotDigest"] != expected_digest:
        findings.add("semantic_snapshot_digest_mismatch")

    current_by_fact: dict[str, int] = {}
    current_targets_by_fact: dict[str, set[str]] = {}
    seen_by_fact: dict[str, int] = {}
    for observation in envelope["observations"]:
        fact_kind = observation["factKind"]
        seen_by_fact[fact_kind] = seen_by_fact.get(fact_kind, 0) + 1
        if observation["semanticSnapshotDigest"] != expected_digest:
            findings.add("observation_semantic_digest_mismatch")
        if observation["status"] == "current":
            current_by_fact[fact_kind] = current_by_fact.get(fact_kind, 0) + 1
            current_targets_by_fact.setdefault(fact_kind, set()).add(
                observation["targetRevision"]
            )
            if observation["failureCode"] is not None:
                findings.add("current_observation_has_failure")
        elif observation["failureCode"] is None:
            findings.add("noncurrent_observation_missing_failure")

    if any(len(targets) > 1 for targets in current_targets_by_fact.values()):
        findings.add("contradictory_current_observations")

    for fact_kind in envelope["requiredFactKinds"]:
        if not seen_by_fact.get(fact_kind):
            findings.add("required_fact_missing")
        elif not current_by_fact.get(fact_kind):
            findings.add("required_fact_not_current")

    evidence_projection = {
        "kind": KIND,
        "semanticSnapshotDigest": envelope["semanticSnapshotDigest"],
        "requiredFactKinds": envelope["requiredFactKinds"],
        "observations": envelope["observations"],
    }
    evidence_digest = digest(evidence_projection)
    if findings:
        return _closed_report(
            semantic_snapshot_digest=expected_digest,
            tool_evidence_digest=evidence_digest,
            finding_codes=sorted(findings),
        )

    analysis = evaluate(envelope["semanticSnapshot"])
    decision = "analyzed" if analysis["valid"] else "graph_rejected"
    result = {
        "kind": REPORT_KIND,
        "revision": BOUNDARY_REVISION,
        "valid": analysis["valid"],
        "toolEvidenceValid": True,
        "decision": decision,
        "findingCodes": analysis["findingCodes"],
        "semanticSnapshotDigest": expected_digest,
        "toolEvidenceDigest": evidence_digest,
        "semanticGraphDigest": analysis["graphDigest"],
        "analysis": analysis,
        "authorityEffect": "none",
        "acceptedAsEvidence": False,
    }
    result["boundaryReportDigest"] = digest(result)
    return result


def _closed_report(
    *,
    semantic_snapshot_digest: str | None,
    tool_evidence_digest: str,
    finding_codes: list[str],
) -> dict[str, Any]:
    result = {
        "kind": REPORT_KIND,
        "revision": BOUNDARY_REVISION,
        "valid": False,
        "toolEvidenceValid": False,
        "decision": "tool_evidence_unavailable",
        "findingCodes": finding_codes,
        "semanticSnapshotDigest": semantic_snapshot_digest,
        "toolEvidenceDigest": tool_evidence_digest,
        "semanticGraphDigest": None,
        "analysis": None,
        "authorityEffect": "none",
        "acceptedAsEvidence": False,
    }
    result["boundaryReportDigest"] = digest(result)
    return result
