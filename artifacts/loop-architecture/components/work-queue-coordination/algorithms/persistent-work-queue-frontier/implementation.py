"""Resolve a deterministic frontier for persistent, revision-bound work lanes."""

LANE_STATES = {"idle", "working", "settling", "blocked"}
ITEM_STATES = {"pending", "claimed", "completed", "failed", "held"}
QUALIFICATIONS = {"eligible", "held", "incompatible", "unknown"}
TERMINAL_ITEM_STATES = {"completed", "failed", "held"}
ATTEMPT_STATES = {"not_started", "admitted_not_started", "running", "finished", "aborted"}
SHA256_LENGTH = 64


def _string(value, name):
    if not isinstance(value, str) or not value:
        raise ValueError(f"{name} must be a non-empty string")
    return value


def _digest(value, name):
    if (
        not isinstance(value, str)
        or len(value) != SHA256_LENGTH
        or any(character not in "0123456789abcdef" for character in value)
    ):
        raise ValueError(f"{name} must be a lowercase sha256 digest")
    return value


def _nullable_digest(value, name):
    return None if value is None else _digest(value, name)


def _strings(value, name):
    if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
        raise ValueError(f"{name} must be an array of non-empty strings")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must not contain duplicates")
    return value


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    queue_id = _string(payload.get("queueId"), "queueId")
    queue_revision = _string(payload.get("queueRevision"), "queueRevision")
    framework_revision = _string(payload.get("frameworkRevision"), "frameworkRevision")
    event_cursor = payload.get("eventCursor")
    if not isinstance(event_cursor, int) or isinstance(event_cursor, bool) or event_cursor < 0:
        raise ValueError("eventCursor must be a non-negative integer")
    event_head = _digest(payload.get("eventHeadSha256"), "eventHeadSha256")
    max_concurrency = payload.get("maxConcurrency")
    if (
        not isinstance(max_concurrency, int)
        or isinstance(max_concurrency, bool)
        or max_concurrency < 1
        or max_concurrency > 1000
    ):
        raise ValueError("maxConcurrency must be an integer between 1 and 1000")
    if not isinstance(payload.get("intakeClosed"), bool):
        raise ValueError("intakeClosed must be a boolean")

    resource_observation = payload.get("resourceObservation")
    if not isinstance(resource_observation, dict) or set(resource_observation) != {
        "queueRevision", "eventCursor", "eventHeadSha256", "activeItemIds", "runningItemIds"
    }:
        raise ValueError("resourceObservation must be a closed current queue observation")
    if (
        resource_observation["queueRevision"] != queue_revision
        or resource_observation["eventCursor"] != event_cursor
        or resource_observation["eventHeadSha256"] != event_head
    ):
        raise ValueError("resourceObservation does not match the queue event head")
    observed_active = set(_strings(resource_observation["activeItemIds"], "resourceObservation.activeItemIds"))
    observed_running = set(_strings(resource_observation["runningItemIds"], "resourceObservation.runningItemIds"))
    if not observed_running.issubset(observed_active):
        raise ValueError("resourceObservation running items must be active")

    raw_lanes = payload.get("lanes")
    if not isinstance(raw_lanes, list) or not raw_lanes:
        raise ValueError("lanes must be a non-empty array")
    lanes = {}
    for index, raw in enumerate(raw_lanes):
        if not isinstance(raw, dict):
            raise ValueError(f"lanes[{index}] must be an object")
        lane_id = _string(raw.get("laneId"), f"lanes[{index}].laneId")
        if lane_id in lanes:
            raise ValueError("lane ids must be unique")
        worker_id = _string(raw.get("workerId"), f"lanes[{index}].workerId")
        state = raw.get("state")
        if state not in LANE_STATES:
            raise ValueError(f"lanes[{index}].state is unsupported")
        loaded_revision = _string(
            raw.get("loadedFrameworkRevision"), f"lanes[{index}].loadedFrameworkRevision"
        )
        current_item = raw.get("currentItemId")
        if current_item is not None:
            _string(current_item, f"lanes[{index}].currentItemId")
        if state in {"working", "settling"} and current_item is None:
            raise ValueError("working or settling lane must name currentItemId")
        if state in {"idle", "blocked"} and current_item is not None:
            raise ValueError("idle or blocked lane cannot name currentItemId")
        lanes[lane_id] = {
            "laneId": lane_id,
            "workerId": worker_id,
            "state": state,
            "loadedFrameworkRevision": loaded_revision,
            "currentItemId": current_item,
        }
    worker_ids = [lane["workerId"] for lane in lanes.values()]
    if len(worker_ids) != len(set(worker_ids)):
        raise ValueError("lane worker ids must be unique")

    raw_items = payload.get("items")
    if not isinstance(raw_items, list):
        raise ValueError("items must be an array")
    items = {}
    lane_sequences = set()
    for index, raw in enumerate(raw_items):
        if not isinstance(raw, dict):
            raise ValueError(f"items[{index}] must be an object")
        item_id = _string(raw.get("itemId"), f"items[{index}].itemId")
        if item_id in items:
            raise ValueError("item ids must be unique")
        lane_id = raw.get("laneId")
        if lane_id not in lanes:
            raise ValueError(f"items[{index}].laneId is unknown")
        sequence = raw.get("sequence")
        if not isinstance(sequence, int) or isinstance(sequence, bool) or sequence < 1:
            raise ValueError(f"items[{index}].sequence must be a positive integer")
        if (lane_id, sequence) in lane_sequences:
            raise ValueError("item sequences must be unique within a lane")
        lane_sequences.add((lane_id, sequence))
        priority = raw.get("priority")
        if not isinstance(priority, int) or isinstance(priority, bool) or priority < 0:
            raise ValueError(f"items[{index}].priority must be a non-negative integer")
        status = raw.get("status")
        if status not in ITEM_STATES:
            raise ValueError(f"items[{index}].status is unsupported")
        qualification = raw.get("qualification")
        if qualification not in QUALIFICATIONS:
            raise ValueError(f"items[{index}].qualification is unsupported")
        required_revision = _string(
            raw.get("requiredFrameworkRevision"), f"items[{index}].requiredFrameworkRevision"
        )
        predecessors = _strings(raw.get("predecessorItemIds"), f"items[{index}].predecessorItemIds")
        work_ref = _string(raw.get("workRef"), f"items[{index}].workRef")
        claim_worker = raw.get("claimWorkerId")
        claim_revision = raw.get("claimFrameworkRevision")
        if claim_worker is not None:
            _string(claim_worker, f"items[{index}].claimWorkerId")
        if claim_revision is not None:
            _string(claim_revision, f"items[{index}].claimFrameworkRevision")
        settled = raw.get("settled")
        if not isinstance(settled, bool):
            raise ValueError(f"items[{index}].settled must be a boolean")
        if status == "claimed" and (claim_worker is None or claim_revision is None or settled):
            raise ValueError("claimed item must have an unsettled worker and revision claim")
        if status != "claimed" and (claim_worker is not None or claim_revision is not None):
            raise ValueError("only claimed item may carry a worker or revision claim")
        if status in TERMINAL_ITEM_STATES and not settled:
            raise ValueError("terminal item must be settled")
        if status == "pending" and settled:
            raise ValueError("pending item cannot be settled")
        attempted = raw.get("operationAttempted")
        attempt_state = raw.get("attemptState")
        if not isinstance(attempted, bool):
            raise ValueError(f"items[{index}].operationAttempted must be a boolean")
        if attempt_state not in ATTEMPT_STATES:
            raise ValueError(f"items[{index}].attemptState is unsupported")
        expected_attempted = attempt_state in {"running", "finished", "aborted"}
        if attempted != expected_attempted:
            raise ValueError("item operationAttempted contradicts attemptState")
        wake_ref = raw.get("wakeConditionRef")
        wake_digest = _nullable_digest(raw.get("wakeConditionSha256"), f"items[{index}].wakeConditionSha256")
        if (wake_ref is None) != (wake_digest is None):
            raise ValueError("item wake-condition reference and digest must be paired")
        if wake_ref is not None:
            _string(wake_ref, f"items[{index}].wakeConditionRef")
        if status == "pending" and attempt_state != "not_started":
            raise ValueError("pending item attempt must be not_started")
        if status == "claimed" and attempt_state not in {"admitted_not_started", "running"}:
            raise ValueError("claimed item attempt must be admitted or running")
        if status == "completed" and (not attempted or attempt_state != "finished"):
            raise ValueError("completed item requires a finished operation attempt")
        if status == "failed" and (not attempted or attempt_state not in {"finished", "aborted"}):
            raise ValueError("failed item requires a terminal operation attempt")
        if status == "held":
            if attempt_state == "running":
                raise ValueError("running item cannot be terminally held")
            if wake_ref is None:
                raise ValueError("held item requires an exact wake condition")
        items[item_id] = {
            "itemId": item_id,
            "laneId": lane_id,
            "sequence": sequence,
            "priority": priority,
            "status": status,
            "qualification": qualification,
            "requiredFrameworkRevision": required_revision,
            "predecessorItemIds": predecessors,
            "workRef": work_ref,
            "claimWorkerId": claim_worker,
            "claimFrameworkRevision": claim_revision,
            "settled": settled,
            "operationAttempted": attempted,
            "attemptState": attempt_state,
            "wakeConditionRef": wake_ref,
            "wakeConditionSha256": wake_digest,
        }

    for item in items.values():
        if any(predecessor not in items for predecessor in item["predecessorItemIds"]):
            raise ValueError("item dependency must reference an existing item")
    visiting = set()
    visited = set()

    def visit(item_id):
        if item_id in visiting:
            raise ValueError("item dependency graph must be acyclic")
        if item_id in visited:
            return
        visiting.add(item_id)
        for predecessor in items[item_id]["predecessorItemIds"]:
            visit(predecessor)
        visiting.remove(item_id)
        visited.add(item_id)

    for item_id in sorted(items):
        visit(item_id)

    active_items = sorted(item["itemId"] for item in items.values() if item["status"] == "claimed")
    if len(active_items) > max_concurrency:
        raise ValueError("active claims exceed maxConcurrency")
    running_items = sorted(
        item["itemId"] for item in items.values() if item["attemptState"] == "running"
    )
    if set(active_items) != observed_active or set(running_items) != observed_running:
        raise ValueError("resourceObservation is stale for active or running items")
    current_items = set()
    for lane in lanes.values():
        current = lane["currentItemId"]
        if current is None:
            continue
        if current in current_items or current not in items:
            raise ValueError("lane currentItemId must reference one unique item")
        current_items.add(current)
        item = items[current]
        if (
            item["status"] != "claimed"
            or item["laneId"] != lane["laneId"]
            or item["claimWorkerId"] != lane["workerId"]
            or item["claimFrameworkRevision"] != lane["loadedFrameworkRevision"]
        ):
            raise ValueError("lane current item must match its exact active claim")
    if current_items != set(active_items):
        raise ValueError("every active claim must be the current item of exactly one lane")

    revision_actions = []
    ready_lanes = []
    for lane in sorted(lanes.values(), key=lambda value: value["laneId"]):
        stale = lane["loadedFrameworkRevision"] != framework_revision
        if stale:
            action = "finish_current_then_refresh" if lane["state"] in {"working", "settling"} else "refresh_before_next"
            revision_actions.append(
                {
                    "laneId": lane["laneId"],
                    "workerId": lane["workerId"],
                    "action": action,
                    "fromFrameworkRevision": lane["loadedFrameworkRevision"],
                    "toFrameworkRevision": framework_revision,
                }
            )
        elif lane["state"] == "idle":
            ready_lanes.append(lane)

    held_items = []
    waiting_items = []
    candidates = []
    for item in sorted(items.values(), key=lambda value: (value["laneId"], value["sequence"], value["itemId"])):
        if item["status"] == "held":
            reasons = ["terminal_hold"]
            if not item["operationAttempted"]:
                reasons.append("operation_not_attempted")
            held_items.append({
                "itemId": item["itemId"],
                "reasonCodes": reasons,
                "wakeConditionRef": item["wakeConditionRef"],
                "wakeConditionSha256": item["wakeConditionSha256"],
            })
            continue
        if item["status"] != "pending":
            continue
        reason_codes = []
        if item["qualification"] != "eligible":
            reason_codes.append(f"qualification_{item['qualification']}")
        if item["requiredFrameworkRevision"] != framework_revision:
            reason_codes.append("item_framework_revision_stale")
        failed_predecessors = sorted(
            predecessor
            for predecessor in item["predecessorItemIds"]
            if items[predecessor]["status"] in {"failed", "held"}
        )
        incomplete_predecessors = sorted(
            predecessor
            for predecessor in item["predecessorItemIds"]
            if items[predecessor]["status"] not in TERMINAL_ITEM_STATES
        )
        if failed_predecessors:
            reason_codes.extend(f"blocking_predecessor:{value}" for value in failed_predecessors)
        if reason_codes:
            held_items.append({
                "itemId": item["itemId"], "reasonCodes": reason_codes,
                "wakeConditionRef": None, "wakeConditionSha256": None,
            })
            continue
        if incomplete_predecessors:
            waiting_items.append(
                {
                    "itemId": item["itemId"],
                    "reasonCodes": [f"predecessor_not_settled:{value}" for value in incomplete_predecessors],
                }
            )
            continue
        lane = lanes[item["laneId"]]
        if lane not in ready_lanes:
            waiting_items.append({"itemId": item["itemId"], "reasonCodes": ["lane_not_ready"]})
            continue
        candidates.append(item)

    best_by_lane = {}
    for item in candidates:
        key = (-item["priority"], item["sequence"], item["itemId"])
        current = best_by_lane.get(item["laneId"])
        if current is None or key < current[0]:
            best_by_lane[item["laneId"]] = (key, item)
    capacity = max_concurrency - len(active_items)
    selected = sorted(
        (value[1] for value in best_by_lane.values()),
        key=lambda item: (-item["priority"], item["sequence"], item["itemId"], item["laneId"]),
    )[:capacity]
    selected_ids = {item["itemId"] for item in selected}
    for item in candidates:
        if item["itemId"] not in selected_ids and not any(
            entry["itemId"] == item["itemId"] for entry in waiting_items
        ):
            waiting_items.append({"itemId": item["itemId"], "reasonCodes": ["lane_or_capacity_frontier"]})
    dispatches = [
        {
            "laneId": item["laneId"],
            "workerId": lanes[item["laneId"]]["workerId"],
            "itemId": item["itemId"],
            "frameworkRevision": framework_revision,
            "workRef": item["workRef"],
        }
        for item in selected
    ]
    waiting_items.sort(key=lambda value: value["itemId"])
    held_items.sort(key=lambda value: value["itemId"])

    disposition_complete = all(item["status"] in TERMINAL_ITEM_STATES for item in items.values())
    execution_complete = disposition_complete and all(
        item["operationAttempted"] and item["attemptState"] in {"finished", "aborted"}
        for item in items.values()
    )
    if payload["intakeClosed"] and disposition_complete and execution_complete and not active_items:
        status = "converged"
    elif dispatches or active_items:
        status = "running"
    elif revision_actions:
        status = "refresh_required"
    elif not payload["intakeClosed"] and not items:
        status = "awaiting_intake"
    elif held_items or waiting_items:
        status = "held"
    elif not payload["intakeClosed"]:
        status = "awaiting_intake"
    else:
        status = "held"

    return {
        "kind": "persistent-work-queue-decision/v2",
        "queueId": queue_id,
        "queueRevision": queue_revision,
        "eventCursor": event_cursor,
        "eventHeadSha256": event_head,
        "frameworkRevision": framework_revision,
        "status": status,
        "maxConcurrency": max_concurrency,
        "activeItemIds": active_items,
        "runningItemIds": running_items,
        "populationDispositionComplete": disposition_complete,
        "executionComplete": execution_complete,
        "dispatches": dispatches,
        "revisionActions": revision_actions,
        "waitingItems": waiting_items,
        "heldItems": held_items,
        "authorityEffect": "none",
    }
