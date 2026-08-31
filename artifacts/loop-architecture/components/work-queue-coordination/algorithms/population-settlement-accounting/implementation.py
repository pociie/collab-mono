"""Derive exact population progress from item-bound claims and receipts."""

import re


DIGEST = re.compile(r"^[0-9a-f]{64}$")
TERMINAL_STATES = {"completed", "failed", "held", "cancelled"}
ATTEMPT_STATES = {"not_started", "admitted_not_started", "finished", "aborted"}


def _require(condition, message):
    if not condition:
        raise ValueError(message)


def _closed(value, fields, path):
    _require(isinstance(value, dict) and set(value) == fields, f"{path} fields must be closed")
    return value


def _ref(value, path):
    _require(
        isinstance(value, str)
        and value
        and not value.startswith(("/", "~", "file:"))
        and "\\" not in value
        and ".." not in value.split("/"),
        f"{path} must be portable",
    )
    return value


def _digest(value, path):
    _require(isinstance(value, str) and DIGEST.fullmatch(value), f"{path} is invalid")
    return value


def _unique(values, path):
    _require(len(values) == len(set(values)), f"{path} must be unique")


def resolve(payload):
    root = _closed(
        payload,
        {
            "queueId",
            "queueRevision",
            "eventCursor",
            "eventHeadSha256",
            "populationPlanRef",
            "populationPlanSha256",
            "populationItemIds",
            "activeClaims",
            "terminalReceipts",
        },
        "request",
    )
    for field in ("queueId", "queueRevision", "populationPlanRef"):
        _ref(root[field], field)
    _require(
        isinstance(root["eventCursor"], int)
        and not isinstance(root["eventCursor"], bool)
        and root["eventCursor"] >= 0,
        "eventCursor is invalid",
    )
    _digest(root["eventHeadSha256"], "eventHeadSha256")
    _digest(root["populationPlanSha256"], "populationPlanSha256")

    _require(
        isinstance(root["populationItemIds"], list) and root["populationItemIds"],
        "populationItemIds must not be empty",
    )
    population = [
        _ref(value, f"populationItemIds[{index}]")
        for index, value in enumerate(root["populationItemIds"])
    ]
    _unique(population, "populationItemIds")
    population_set = set(population)

    _require(isinstance(root["activeClaims"], list), "activeClaims must be an array")
    active_items = []
    active_lanes = []
    active_workers = []
    for index, raw in enumerate(root["activeClaims"]):
        claim = _closed(
            raw,
            {"itemId", "laneId", "claimWorkerRef", "claimFrameworkRevision"},
            f"activeClaims[{index}]",
        )
        for field in claim:
            _ref(claim[field], f"activeClaims[{index}].{field}")
        _require(claim["itemId"] in population_set, "active claim item is outside population")
        active_items.append(claim["itemId"])
        active_lanes.append(claim["laneId"])
        active_workers.append(claim["claimWorkerRef"])
    _unique(active_items, "active claim itemId")
    _unique(active_lanes, "active claim laneId")
    _unique(active_workers, "active claim worker")

    _require(isinstance(root["terminalReceipts"], list), "terminalReceipts must be an array")
    terminal_items = []
    terminal_refs = []
    terminal_digests = []
    executed_items = []
    held_without_attempt = []
    counts = {state: 0 for state in sorted(TERMINAL_STATES)}
    for index, raw in enumerate(root["terminalReceipts"]):
        receipt = _closed(
            raw,
            {
                "itemId",
                "laneId",
                "claimWorkerRef",
                "claimFrameworkRevision",
                "terminalReceiptRef",
                "terminalReceiptSha256",
                "itemTerminalStatus",
                "operationAttempted",
                "attemptState",
                "wakeConditionRef",
                "wakeConditionSha256",
            },
            f"terminalReceipts[{index}]",
        )
        for field in (
            "itemId",
            "laneId",
            "claimWorkerRef",
            "claimFrameworkRevision",
            "terminalReceiptRef",
        ):
            _ref(receipt[field], f"terminalReceipts[{index}].{field}")
        _digest(receipt["terminalReceiptSha256"], f"terminalReceipts[{index}].terminalReceiptSha256")
        _require(
            receipt["itemTerminalStatus"] in TERMINAL_STATES,
            "terminal receipt status is unsupported",
        )
        _require(receipt["itemId"] in population_set, "terminal receipt item is outside population")
        _require(isinstance(receipt["operationAttempted"], bool), "terminal receipt operationAttempted must be boolean")
        _require(receipt["attemptState"] in ATTEMPT_STATES, "terminal receipt attemptState is unsupported")
        expected_attempted = receipt["attemptState"] in {"finished", "aborted"}
        _require(
            receipt["operationAttempted"] == expected_attempted,
            "terminal receipt operationAttempted contradicts attemptState",
        )
        wake_ref = receipt["wakeConditionRef"]
        wake_digest = receipt["wakeConditionSha256"]
        _require((wake_ref is None) == (wake_digest is None), "terminal receipt wake-condition evidence must be paired")
        if wake_ref is not None:
            _ref(wake_ref, f"terminalReceipts[{index}].wakeConditionRef")
            _digest(wake_digest, f"terminalReceipts[{index}].wakeConditionSha256")
        if receipt["itemTerminalStatus"] in {"completed", "failed", "cancelled"}:
            _require(receipt["operationAttempted"], "non-held terminal receipt requires an operation attempt")
        if receipt["itemTerminalStatus"] == "held" and wake_ref is None:
            raise ValueError("held terminal receipt requires an exact wake condition")
        if receipt["operationAttempted"]:
            executed_items.append(receipt["itemId"])
        elif receipt["itemTerminalStatus"] == "held":
            held_without_attempt.append(receipt["itemId"])
        terminal_items.append(receipt["itemId"])
        terminal_refs.append(receipt["terminalReceiptRef"])
        terminal_digests.append(receipt["terminalReceiptSha256"])
        counts[receipt["itemTerminalStatus"]] += 1
    _unique(terminal_items, "terminal receipt itemId")
    _unique(terminal_refs, "terminal receipt ref")
    _unique(terminal_digests, "terminal receipt digest")

    active_set = set(active_items)
    terminal_set = set(terminal_items)
    _require(not active_set.intersection(terminal_set), "an item cannot be both active and terminal")

    pending = sorted(population_set - active_set - terminal_set)
    active = sorted(active_set)
    terminal = sorted(terminal_set)
    disposition_complete = len(terminal) == len(population)
    execution_complete = disposition_complete and len(executed_items) == len(population)
    if execution_complete:
        next_action = "population_complete"
    elif disposition_complete:
        next_action = "await_reentry"
    elif pending:
        next_action = "continue_claiming"
    else:
        next_action = "await_active_settlement"

    diagnostics = []
    if pending:
        diagnostics.append("population_items_pending")
    if active:
        diagnostics.append("active_claims_unsettled")
    if held_without_attempt:
        diagnostics.append("held_items_not_attempted")

    return {
        "kind": "population-settlement-accounting-decision/v1",
        "queueId": root["queueId"],
        "queueRevision": root["queueRevision"],
        "eventCursor": root["eventCursor"],
        "eventHeadSha256": root["eventHeadSha256"],
        "populationPlanRef": root["populationPlanRef"],
        "populationPlanSha256": root["populationPlanSha256"],
        "populationCount": len(population),
        "pendingItemIds": pending,
        "activeItemIds": active,
        "terminalItemIds": terminal,
        "executedItemIds": sorted(executed_items),
        "heldWithoutAttemptItemIds": sorted(held_without_attempt),
        "terminalCounts": counts,
        "populationDispositionComplete": disposition_complete,
        "executionComplete": execution_complete,
        "populationComplete": execution_complete,
        "nextAction": next_action,
        "diagnosticCodes": diagnostics,
        "authorityEffect": "none",
    }
