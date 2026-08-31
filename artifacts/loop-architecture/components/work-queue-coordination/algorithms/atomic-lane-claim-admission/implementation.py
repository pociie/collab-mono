"""Deterministically admit concurrent lane-claim proposals against one snapshot."""

import re


DIGEST = re.compile(r"^[0-9a-f]{64}$")


def _require(condition, message):
    if not condition:
        raise ValueError(message)


def _text(value, path):
    _require(isinstance(value, str) and value, f"{path} must be a non-empty string")
    return value


def _digest(value, path):
    _require(isinstance(value, str) and DIGEST.fullmatch(value), f"{path} must be a lowercase sha256 digest")
    return value


def _claim(value, path, proposal=False):
    fields = {"laneId", "workerId", "itemId"}
    if proposal:
        fields |= {
            "proposalId", "priority", "sequence", "expectedQueueRevision",
            "expectedEventCursor", "expectedEventHeadSha256",
        }
    _require(isinstance(value, dict) and set(value) == fields, f"{path} fields must be closed")
    for field in ("laneId", "workerId", "itemId"):
        _text(value[field], f"{path}.{field}")
    if proposal:
        _text(value["proposalId"], f"{path}.proposalId")
        _text(value["expectedQueueRevision"], f"{path}.expectedQueueRevision")
        _digest(value["expectedEventHeadSha256"], f"{path}.expectedEventHeadSha256")
        for field, minimum in (("priority", 0), ("sequence", 1), ("expectedEventCursor", 0)):
            _require(
                isinstance(value[field], int) and not isinstance(value[field], bool) and value[field] >= minimum,
                f"{path}.{field} is invalid",
            )
    return dict(value)


def _assert_unique(records, field, message):
    values = [record[field] for record in records]
    _require(len(values) == len(set(values)), message)


def resolve(payload):
    fields = {
        "queueId", "queueRevision", "eventCursor", "eventHeadSha256",
        "maxConcurrency", "activeClaims", "proposals",
    }
    _require(isinstance(payload, dict) and set(payload) == fields, "request fields must be closed")
    queue_id = _text(payload["queueId"], "queueId")
    queue_revision = _text(payload["queueRevision"], "queueRevision")
    event_cursor = payload["eventCursor"]
    _require(isinstance(event_cursor, int) and not isinstance(event_cursor, bool) and event_cursor >= 0, "eventCursor is invalid")
    event_head = _digest(payload["eventHeadSha256"], "eventHeadSha256")
    ceiling = payload["maxConcurrency"]
    _require(isinstance(ceiling, int) and not isinstance(ceiling, bool) and 1 <= ceiling <= 1000, "maxConcurrency is invalid")
    _require(isinstance(payload["activeClaims"], list), "activeClaims must be an array")
    _require(isinstance(payload["proposals"], list), "proposals must be an array")
    active = [_claim(value, f"activeClaims[{index}]") for index, value in enumerate(payload["activeClaims"])]
    proposals = [_claim(value, f"proposals[{index}]", True) for index, value in enumerate(payload["proposals"])]
    for field in ("laneId", "workerId", "itemId"):
        _assert_unique(active, field, f"active claims must have unique {field}")
    _assert_unique(proposals, "proposalId", "proposal ids must be unique")
    _require(len(active) <= ceiling, "active claims exceed maxConcurrency")

    occupied = {
        "laneId": {claim["laneId"] for claim in active},
        "workerId": {claim["workerId"] for claim in active},
        "itemId": {claim["itemId"] for claim in active},
    }
    admitted = []
    rejected = []
    capacity = ceiling - len(active)
    ordered = sorted(
        proposals,
        key=lambda value: (-value["priority"], value["sequence"], value["proposalId"]),
    )
    for proposal in ordered:
        reasons = []
        if proposal["expectedQueueRevision"] != queue_revision:
            reasons.append("stale_queue_revision")
        if proposal["expectedEventCursor"] != event_cursor:
            reasons.append("stale_event_cursor")
        if proposal["expectedEventHeadSha256"] != event_head:
            reasons.append("stale_event_head")
        for field in ("laneId", "workerId", "itemId"):
            if proposal[field] in occupied[field]:
                reasons.append(f"{field}_already_claimed")
        if not reasons and len(admitted) >= capacity:
            reasons.append("concurrency_capacity_exhausted")
        if reasons:
            rejected.append({"proposalId": proposal["proposalId"], "reasonCodes": sorted(reasons)})
            continue
        binding = {
            "proposalId": proposal["proposalId"],
            "laneId": proposal["laneId"],
            "workerId": proposal["workerId"],
            "itemId": proposal["itemId"],
        }
        admitted.append(binding)
        for field in ("laneId", "workerId", "itemId"):
            occupied[field].add(proposal[field])

    return {
        "kind": "atomic-lane-claim-admission-decision/v1",
        "queueId": queue_id,
        "queueRevision": queue_revision,
        "eventCursor": event_cursor,
        "eventHeadSha256": event_head,
        "maxConcurrency": ceiling,
        "activeClaimCount": len(active),
        "admitted": admitted,
        "rejected": sorted(rejected, key=lambda value: value["proposalId"]),
        "commitPrecondition": {
            "queueRevision": queue_revision,
            "eventCursor": event_cursor,
            "eventHeadSha256": event_head,
        },
        "authorityEffect": "none",
    }
