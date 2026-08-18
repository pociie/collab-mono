#!/usr/bin/env python3
"""Pure canonical source-bundle adapter for work-coordination graph snapshots."""

from __future__ import annotations

from typing import Any

from work_coordination_graph import (
    HEX_40_64,
    HEX_64,
    SAFE_ID,
    digest,
    normalize_snapshot,
)


KIND = "work-coordination-canonical-source-bundle/v1"
REPORT_KIND = "canonical-graph-snapshot-adapter-report/v1"
REVISION = "work-coordination-snapshot-adapter/v1"
COLLECTION_NAMES = (
    "nodeCollection",
    "precedenceCollection",
    "conflictCollection",
    "propagationCollection",
    "convergenceCollection",
)
COLLECTION_STATUSES = {"complete", "partial", "unknown", "stale", "unavailable"}


def _safe_id(value: Any, name: str) -> str:
    if not isinstance(value, str) or not SAFE_ID.fullmatch(value):
        raise ValueError(f"{name} must be a safe non-empty id")
    return value


def _digest(value: Any, name: str) -> str:
    if not isinstance(value, str) or not HEX_64.fullmatch(value):
        raise ValueError(f"{name} must be a sha256 digest")
    return value


def _commit(value: Any, name: str) -> str:
    if not isinstance(value, str) or not HEX_40_64.fullmatch(value):
        raise ValueError(f"{name} must be a commit/tree id")
    return value


def _id_set(value: Any, name: str, *, nonempty: bool = False) -> list[str]:
    if not isinstance(value, list) or not all(isinstance(item, str) for item in value):
        raise ValueError(f"{name} must be an array of ids")
    result = [_safe_id(item, name) for item in value]
    if len(result) != len(set(result)) or (nonempty and not result):
        raise ValueError(f"{name} must be a unique{' non-empty' if nonempty else ''} id set")
    return sorted(result)


def _positive_int(value: Any, name: str, *, minimum: int = 1) -> int:
    if not isinstance(value, int) or isinstance(value, bool) or value < minimum:
        raise ValueError(f"{name} must be an integer >= {minimum}")
    return value


def _normalize_collection(
    value: Any,
    name: str,
    *,
    data_field: str,
    normalized_data: Any,
) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError(f"{name} must be an object")
    expected = {"status", "sourceRefs", "coveredNodeIds", "missingNodeIds", data_field}
    if set(value) != expected:
        raise ValueError(f"{name} fields mismatch")
    status = value["status"]
    if status not in COLLECTION_STATUSES:
        raise ValueError(f"{name}.status is unknown")
    return {
        "status": status,
        "sourceRefs": _id_set(value["sourceRefs"], f"{name}.sourceRefs", nonempty=True),
        "coveredNodeIds": _id_set(value["coveredNodeIds"], f"{name}.coveredNodeIds"),
        "missingNodeIds": _id_set(value["missingNodeIds"], f"{name}.missingNodeIds"),
        data_field: normalized_data,
    }


def normalize_bundle(value: Any) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError("source bundle must be an object")
    required = {
        "kind",
        "sourcePacketDigest",
        "expectedTargetHead",
        "observedTargetHead",
        "expectedContractDigest",
        "observedContractDigest",
        "eventCursor",
        "collectionContractDigest",
        "collectorRevision",
        *COLLECTION_NAMES,
        "focusNodeIds",
        "objectiveNodeIds",
        "candidateNodeIds",
        "candidateCapacity",
        "overflowPolicy",
    }
    if set(value) != required or value.get("kind") != KIND:
        raise ValueError("source bundle fields or kind mismatch")

    overflow = value["overflowPolicy"]
    overflow_fields = {
        "maxNodes",
        "maxPrecedenceEdges",
        "maxConflictGroups",
        "maxConflictGroupMembers",
        "maxPairwiseProjectionCount",
        "maxPropagationEdges",
    }
    if not isinstance(overflow, dict) or set(overflow) != overflow_fields:
        raise ValueError("overflowPolicy fields mismatch")
    normalized_overflow = {
        "maxNodes": _positive_int(overflow["maxNodes"], "overflowPolicy.maxNodes"),
        "maxPrecedenceEdges": _positive_int(
            overflow["maxPrecedenceEdges"], "overflowPolicy.maxPrecedenceEdges", minimum=0
        ),
        "maxConflictGroups": _positive_int(
            overflow["maxConflictGroups"], "overflowPolicy.maxConflictGroups", minimum=0
        ),
        "maxConflictGroupMembers": _positive_int(
            overflow["maxConflictGroupMembers"], "overflowPolicy.maxConflictGroupMembers", minimum=2
        ),
        "maxPairwiseProjectionCount": _positive_int(
            overflow["maxPairwiseProjectionCount"], "overflowPolicy.maxPairwiseProjectionCount"
        ),
        "maxPropagationEdges": _positive_int(
            overflow["maxPropagationEdges"], "overflowPolicy.maxPropagationEdges", minimum=0
        ),
    }

    def collection_items(name: str) -> Any:
        collection = value[name]
        if not isinstance(collection, dict) or "items" not in collection:
            raise ValueError(f"{name}.items is required")
        return collection["items"]

    convergence_collection = value["convergenceCollection"]
    if not isinstance(convergence_collection, dict) or "data" not in convergence_collection:
        raise ValueError("convergenceCollection.data is required")
    graph_candidate = {
        "kind": "work-coordination-graph-poc/v1",
        "sourcePacketDigest": _digest(value["sourcePacketDigest"], "sourcePacketDigest"),
        "expectedTargetHead": _commit(value["expectedTargetHead"], "expectedTargetHead"),
        "observedTargetHead": _commit(value["observedTargetHead"], "observedTargetHead"),
        "expectedContractDigest": _digest(value["expectedContractDigest"], "expectedContractDigest"),
        "observedContractDigest": _digest(value["observedContractDigest"], "observedContractDigest"),
        "eventCursor": _positive_int(value["eventCursor"], "eventCursor", minimum=0),
        "nodes": collection_items("nodeCollection"),
        "precedenceEdges": collection_items("precedenceCollection"),
        "conflictGroups": collection_items("conflictCollection"),
        "propagationEdges": collection_items("propagationCollection"),
        "focusNodeIds": value["focusNodeIds"],
        "objectiveNodeIds": value["objectiveNodeIds"],
        "candidateNodeIds": value["candidateNodeIds"],
        "candidateCapacity": _positive_int(value["candidateCapacity"], "candidateCapacity"),
        "pairwiseProjectionLimit": normalized_overflow["maxPairwiseProjectionCount"],
        "convergence": convergence_collection["data"],
    }
    snapshot = normalize_snapshot(graph_candidate)

    return {
        "kind": KIND,
        "sourcePacketDigest": snapshot["sourcePacketDigest"],
        "expectedTargetHead": snapshot["expectedTargetHead"],
        "observedTargetHead": snapshot["observedTargetHead"],
        "expectedContractDigest": snapshot["expectedContractDigest"],
        "observedContractDigest": snapshot["observedContractDigest"],
        "eventCursor": snapshot["eventCursor"],
        "collectionContractDigest": _digest(
            value["collectionContractDigest"], "collectionContractDigest"
        ),
        "collectorRevision": _safe_id(value["collectorRevision"], "collectorRevision"),
        "nodeCollection": _normalize_collection(
            value["nodeCollection"], "nodeCollection", data_field="items", normalized_data=snapshot["nodes"]
        ),
        "precedenceCollection": _normalize_collection(
            value["precedenceCollection"],
            "precedenceCollection",
            data_field="items",
            normalized_data=snapshot["precedenceEdges"],
        ),
        "conflictCollection": _normalize_collection(
            value["conflictCollection"],
            "conflictCollection",
            data_field="items",
            normalized_data=snapshot["conflictGroups"],
        ),
        "propagationCollection": _normalize_collection(
            value["propagationCollection"],
            "propagationCollection",
            data_field="items",
            normalized_data=snapshot["propagationEdges"],
        ),
        "convergenceCollection": _normalize_collection(
            value["convergenceCollection"],
            "convergenceCollection",
            data_field="data",
            normalized_data=snapshot["convergence"],
        ),
        "focusNodeIds": snapshot["focusNodeIds"],
        "objectiveNodeIds": snapshot["objectiveNodeIds"],
        "candidateNodeIds": snapshot["candidateNodeIds"],
        "candidateCapacity": snapshot["candidateCapacity"],
        "overflowPolicy": normalized_overflow,
    }


def adapt(value: Any) -> dict[str, Any]:
    try:
        bundle = normalize_bundle(value)
    except (TypeError, ValueError):
        return _closed_report("invalid_source_bundle", ["invalid_source_bundle"])

    node_ids = {item["id"] for item in bundle["nodeCollection"]["items"]}
    findings: set[str] = set()
    incomplete_kinds: list[str] = []
    status_by_kind: dict[str, str] = {}
    for name in COLLECTION_NAMES:
        collection = bundle[name]
        status_by_kind[name] = collection["status"]
        complete = (
            collection["status"] == "complete"
            and set(collection["coveredNodeIds"]) == node_ids
            and not collection["missingNodeIds"]
        )
        if not complete:
            incomplete_kinds.append(name)
            if collection["status"] != "complete":
                findings.add("collection_status_not_complete")
            if set(collection["coveredNodeIds"]) != node_ids:
                findings.add("collection_coverage_incomplete")
            if collection["missingNodeIds"]:
                findings.add("collection_declares_missing_nodes")

    groups = bundle["conflictCollection"]["items"]
    counts = {
        "nodes": len(node_ids),
        "precedenceEdges": len(bundle["precedenceCollection"]["items"]),
        "conflictGroups": len(groups),
        "maxConflictGroupMembers": max((len(group["memberNodeIds"]) for group in groups), default=0),
        "pairwiseProjectionCount": sum(
            len(group["memberNodeIds"]) * (len(group["memberNodeIds"]) - 1) // 2
            for group in groups
        ),
        "propagationEdges": len(bundle["propagationCollection"]["items"]),
    }
    policy = bundle["overflowPolicy"]
    dimensions = {
        "nodes": "maxNodes",
        "precedenceEdges": "maxPrecedenceEdges",
        "conflictGroups": "maxConflictGroups",
        "maxConflictGroupMembers": "maxConflictGroupMembers",
        "pairwiseProjectionCount": "maxPairwiseProjectionCount",
        "propagationEdges": "maxPropagationEdges",
    }
    exceeded = sorted(
        dimension
        for dimension, limit_name in dimensions.items()
        if counts[dimension] > policy[limit_name]
    )
    if exceeded:
        findings.add("snapshot_overflow")

    snapshot = {
        "kind": "work-coordination-graph-poc/v1",
        "sourcePacketDigest": bundle["sourcePacketDigest"],
        "expectedTargetHead": bundle["expectedTargetHead"],
        "observedTargetHead": bundle["observedTargetHead"],
        "expectedContractDigest": bundle["expectedContractDigest"],
        "observedContractDigest": bundle["observedContractDigest"],
        "eventCursor": bundle["eventCursor"],
        "nodes": bundle["nodeCollection"]["items"],
        "precedenceEdges": bundle["precedenceCollection"]["items"],
        "conflictGroups": groups,
        "propagationEdges": bundle["propagationCollection"]["items"],
        "focusNodeIds": bundle["focusNodeIds"],
        "objectiveNodeIds": bundle["objectiveNodeIds"],
        "candidateNodeIds": bundle["candidateNodeIds"],
        "candidateCapacity": bundle["candidateCapacity"],
        "pairwiseProjectionLimit": policy["maxPairwiseProjectionCount"],
        "convergence": bundle["convergenceCollection"]["data"],
    }
    decision = "overflow" if exceeded else "collection_incomplete" if incomplete_kinds else "snapshot_ready"
    result = {
        "kind": REPORT_KIND,
        "revision": REVISION,
        "decision": decision,
        "valid": decision == "snapshot_ready",
        "sourceBundleDigest": digest(bundle),
        "snapshotDigest": digest(snapshot) if decision == "snapshot_ready" else None,
        "snapshot": snapshot if decision == "snapshot_ready" else None,
        "completeness": {
            "complete": not incomplete_kinds,
            "statusByCollection": status_by_kind,
            "incompleteCollectionKinds": sorted(incomplete_kinds),
        },
        "overflow": {
            "counts": counts,
            "limits": policy,
            "exceededDimensions": exceeded,
        },
        "findingCodes": sorted(findings),
        "authorityEffect": "none",
        "acceptedAsEvidence": False,
    }
    result["adapterReportDigest"] = digest(result)
    return result


def _closed_report(decision: str, finding_codes: list[str]) -> dict[str, Any]:
    result = {
        "kind": REPORT_KIND,
        "revision": REVISION,
        "decision": decision,
        "valid": False,
        "sourceBundleDigest": digest({"kind": KIND, "structuralStatus": "invalid"}),
        "snapshotDigest": None,
        "snapshot": None,
        "completeness": {
            "complete": False,
            "statusByCollection": {},
            "incompleteCollectionKinds": list(COLLECTION_NAMES),
        },
        "overflow": {"counts": {}, "limits": {}, "exceededDimensions": []},
        "findingCodes": finding_codes,
        "authorityEffect": "none",
        "acceptedAsEvidence": False,
    }
    result["adapterReportDigest"] = digest(result)
    return result
