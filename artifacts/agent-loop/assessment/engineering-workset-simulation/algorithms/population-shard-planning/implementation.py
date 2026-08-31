#!/usr/bin/env python3
"""Assign a frozen engineering Workset population to neutral logical shards."""

from __future__ import annotations

import hashlib
import unicodedata


ALGORITHM = "sha256-prefix64-modulo-v1"


class ContractError(ValueError):
    pass


def _require(condition, message):
    if not condition:
        raise ContractError(message)


def _identities(value, path, *, maximum=None):
    _require(isinstance(value, list) and value, f"{path} must be a non-empty array")
    _require(all(isinstance(item, str) and item for item in value), f"{path} must contain non-empty strings")
    _require(
        all(item == item.strip() and item == unicodedata.normalize("NFC", item) for item in value),
        f"{path} identities must be trimmed NFC strings",
    )
    _require(len(value) == len(set(value)), f"{path} must contain unique identities")
    if maximum is not None:
        _require(len(value) <= maximum, f"{path} exceeds the supported bound")
    return sorted(value)


def resolve(payload):
    fields = {
        "kind",
        "schemaVersion",
        "requestRevision",
        "populationRevision",
        "itemIds",
        "shardIds",
        "algorithm",
    }
    _require(isinstance(payload, dict) and set(payload) == fields, "request fields must be closed")
    _require(payload["kind"] == "engineering-workset-population-shard-plan-request/v1", "request kind is unsupported")
    _require(payload["schemaVersion"] == 1, "schemaVersion must be 1")
    _require(isinstance(payload["requestRevision"], str) and payload["requestRevision"], "requestRevision is required")
    _require(isinstance(payload["populationRevision"], str) and payload["populationRevision"], "populationRevision is required")
    _require(payload["algorithm"] == ALGORITHM, "algorithm is unsupported")
    item_ids = _identities(payload["itemIds"], "itemIds")
    shard_ids = _identities(payload["shardIds"], "shardIds", maximum=64)

    assignments = []
    counts = {shard_id: 0 for shard_id in shard_ids}
    for item_id in item_ids:
        digest = hashlib.sha256(item_id.encode("utf-8")).hexdigest()
        shard_id = shard_ids[int(digest[:16], 16) % len(shard_ids)]
        counts[shard_id] += 1
        assignments.append({
            "itemId": item_id,
            "identityDigest": f"sha256:{digest}",
            "shardId": shard_id,
        })

    return {
        "kind": "engineering-workset-population-shard-plan/v1",
        "schemaVersion": 1,
        "requestRevision": payload["requestRevision"],
        "populationRevision": payload["populationRevision"],
        "algorithm": ALGORITHM,
        "itemCount": len(item_ids),
        "shardCount": len(shard_ids),
        "shardCounts": counts,
        "assignments": assignments,
        "routingEffect": "none",
        "topologySelectionEffect": "none",
        "authorityEffect": "none",
    }
