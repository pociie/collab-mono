#!/usr/bin/env python3
"""Pure admission checker for work-coordination collector manifests."""

from __future__ import annotations

from typing import Any

from work_coordination_graph import HEX_40_64, HEX_64, SAFE_ID, digest


KIND = "work-coordination-collector-manifest-set/v1"
REPORT_KIND = "work-coordination-collector-manifest-report/v1"
REVISION = "work-coordination-collector-manifest-checker/v1"
COLLECTION_KINDS = {
    "nodeCollection",
    "precedenceCollection",
    "conflictCollection",
    "propagationCollection",
    "convergenceCollection",
}
FAILURE_STATUSES = {"partial", "unknown", "stale", "unavailable"}


def _safe_id(value: Any, name: str) -> str:
    if not isinstance(value, str) or not SAFE_ID.fullmatch(value):
        raise ValueError(f"{name} must be a safe id")
    return value


def _normalize_set(value: Any, allowed: set[str], name: str, *, nonempty: bool = True) -> list[str]:
    if not isinstance(value, list) or not all(isinstance(item, str) for item in value):
        raise ValueError(f"{name} must be an array")
    if len(value) != len(set(value)) or (nonempty and not value) or not set(value) <= allowed:
        raise ValueError(f"{name} must be a unique allowed set")
    return sorted(value)


def normalize(value: Any) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError("manifest set must be an object")
    required = {
        "kind",
        "targetHead",
        "collectionContractDigest",
        "requiredCollectionKinds",
        "manifests",
    }
    if set(value) != required or value.get("kind") != KIND:
        raise ValueError("manifest set fields or kind mismatch")
    if not isinstance(value["targetHead"], str) or not HEX_40_64.fullmatch(value["targetHead"]):
        raise ValueError("targetHead must be a commit")
    if not isinstance(value["collectionContractDigest"], str) or not HEX_64.fullmatch(
        value["collectionContractDigest"]
    ):
        raise ValueError("collectionContractDigest must be a digest")
    required_kinds = _normalize_set(
        value["requiredCollectionKinds"], COLLECTION_KINDS, "requiredCollectionKinds"
    )
    raw_manifests = value["manifests"]
    if not isinstance(raw_manifests, list) or not raw_manifests:
        raise ValueError("manifests must be non-empty")
    fields = {
        "id",
        "revision",
        "providerRef",
        "collectionKinds",
        "completenessClaim",
        "sourceRevisionBinding",
        "coverageMode",
        "failureStatuses",
        "duplicatePolicy",
        "retryPolicy",
        "orderingPolicy",
        "rawOutputPolicy",
        "effectAuthority",
        "evidenceRef",
    }
    manifests: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    for index, raw in enumerate(raw_manifests):
        if not isinstance(raw, dict) or set(raw) != fields:
            raise ValueError(f"manifests[{index}] fields mismatch")
        manifest_id = _safe_id(raw["id"], f"manifests[{index}].id")
        if manifest_id in seen_ids:
            raise ValueError("duplicate manifest id")
        seen_ids.add(manifest_id)
        manifests.append(
            {
                "id": manifest_id,
                "revision": _safe_id(raw["revision"], f"manifests[{index}].revision"),
                "providerRef": _safe_id(raw["providerRef"], f"manifests[{index}].providerRef"),
                "collectionKinds": _normalize_set(
                    raw["collectionKinds"], COLLECTION_KINDS, f"manifests[{index}].collectionKinds"
                ),
                "completenessClaim": raw["completenessClaim"],
                "sourceRevisionBinding": raw["sourceRevisionBinding"],
                "coverageMode": raw["coverageMode"],
                "failureStatuses": _normalize_set(
                    raw["failureStatuses"], FAILURE_STATUSES, f"manifests[{index}].failureStatuses"
                ),
                "duplicatePolicy": raw["duplicatePolicy"],
                "retryPolicy": raw["retryPolicy"],
                "orderingPolicy": raw["orderingPolicy"],
                "rawOutputPolicy": raw["rawOutputPolicy"],
                "effectAuthority": raw["effectAuthority"],
                "evidenceRef": _safe_id(raw["evidenceRef"], f"manifests[{index}].evidenceRef"),
            }
        )
    return {
        "kind": KIND,
        "targetHead": value["targetHead"],
        "collectionContractDigest": value["collectionContractDigest"],
        "requiredCollectionKinds": required_kinds,
        "manifests": sorted(manifests, key=lambda item: item["id"]),
    }


def evaluate(value: Any) -> dict[str, Any]:
    try:
        manifest_set = normalize(value)
    except (TypeError, ValueError):
        return _closed_report()

    findings: set[str] = set()
    owners: dict[str, list[str]] = {kind: [] for kind in manifest_set["requiredCollectionKinds"]}
    for manifest in manifest_set["manifests"]:
        for kind in manifest["collectionKinds"]:
            if kind in owners:
                owners[kind].append(manifest["id"])
        if manifest["completenessClaim"] != "complete_or_unknown":
            findings.add("collector_completeness_policy_unsafe")
        if manifest["sourceRevisionBinding"] != "exact":
            findings.add("collector_revision_binding_unsafe")
        if manifest["coverageMode"] != "closed_node_set":
            findings.add("collector_coverage_policy_unsafe")
        if set(manifest["failureStatuses"]) != FAILURE_STATUSES:
            findings.add("collector_failure_status_incomplete")
        expected = {
            "duplicatePolicy": "idempotent_by_observation_id",
            "retryPolicy": "changed_fingerprint_only",
            "orderingPolicy": "monotonic_cursor_with_rebuild",
            "rawOutputPolicy": "excluded",
            "effectAuthority": "none",
        }
        if any(manifest[field] != expected_value for field, expected_value in expected.items()):
            findings.add("collector_operational_policy_unsafe")
    missing = sorted(kind for kind, refs in owners.items() if not refs)
    duplicate = sorted(kind for kind, refs in owners.items() if len(refs) > 1)
    if missing:
        findings.add("collector_owner_missing")
    if duplicate:
        findings.add("collector_owner_ambiguous")
    decision = "collector_manifest_ready" if not findings else "revise_collector_manifest"
    result = {
        "kind": REPORT_KIND,
        "revision": REVISION,
        "decision": decision,
        "valid": not findings,
        "manifestSetDigest": digest(manifest_set),
        "ownerRefsByCollection": {kind: sorted(refs) for kind, refs in sorted(owners.items())},
        "missingCollectionKinds": missing,
        "ambiguousCollectionKinds": duplicate,
        "findingCodes": sorted(findings),
        "authorityEffect": "none",
        "acceptedAsEvidence": False,
    }
    result["manifestReportDigest"] = digest(result)
    return result


def _closed_report() -> dict[str, Any]:
    result = {
        "kind": REPORT_KIND,
        "revision": REVISION,
        "decision": "invalid_collector_manifest",
        "valid": False,
        "manifestSetDigest": digest({"kind": KIND, "structuralStatus": "invalid"}),
        "ownerRefsByCollection": {},
        "missingCollectionKinds": sorted(COLLECTION_KINDS),
        "ambiguousCollectionKinds": [],
        "findingCodes": ["invalid_collector_manifest"],
        "authorityEffect": "none",
        "acceptedAsEvidence": False,
    }
    result["manifestReportDigest"] = digest(result)
    return result
