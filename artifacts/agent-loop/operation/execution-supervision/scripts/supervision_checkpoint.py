#!/usr/bin/env python3
"""Route one event-driven orchestration supervision checkpoint without effects."""

from __future__ import annotations

import argparse
from dataclasses import asdict, dataclass
from datetime import datetime
import hashlib
import json
from pathlib import Path
import re
import sys
from typing import Any


REQUIRED_EVENTS = {"worker_done", "escalation", "question"}
DIGEST = re.compile(r"^[0-9a-f]{64}$")
SUPERVISION_STATES = {
    "productive",
    "declared_wait",
    "settlement_pending",
    "blocked",
    "stalled",
    "orphaned",
}
LIFECYCLE_STATES = {"queued", "dispatched", "completed", "failed", "blocked"}
INSPECTOR_STATES = {"none", "active", "completed", "failed"}


@dataclass(frozen=True)
class CheckpointResult:
    decision: str
    reasonCodes: tuple[str, ...]
    affectedAssignmentRefs: tuple[str, ...]
    nextAction: str
    checkpointDigest: str
    inspectionRequest: dict[str, Any] | None = None


def canonical_digest(value: Any) -> str:
    payload = json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def _object(value: Any, name: str, exact: set[str]) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError(f"{name} must be an object")
    keys = set(value)
    missing = sorted(exact - keys)
    extra = sorted(keys - exact)
    if missing:
        raise ValueError(f"{name} missing fields: {', '.join(missing)}")
    if extra:
        raise ValueError(f"{name} has unsupported fields: {', '.join(extra)}")
    return value


def _ref(value: Any, name: str, *, nullable: bool = False) -> str | None:
    if nullable and value is None:
        return None
    if not isinstance(value, str) or not value or len(value) > 512 or "\n" in value or "\r" in value:
        raise ValueError(f"{name} must be one bounded single-line ref")
    return value


def _datetime(value: Any, name: str, *, nullable: bool = False) -> str | None:
    if nullable and value is None:
        return None
    if not isinstance(value, str):
        raise ValueError(f"{name} must be an RFC 3339 date-time")
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00").replace("z", "+00:00"))
    except ValueError as error:
        raise ValueError(f"{name} must be an RFC 3339 date-time") from error
    if parsed.tzinfo is None:
        raise ValueError(f"{name} must include a timezone")
    return value


def _integer(value: Any, name: str, minimum: int = 0) -> int:
    if not isinstance(value, int) or isinstance(value, bool) or value < minimum:
        raise ValueError(f"{name} must be an integer of at least {minimum}")
    return value


def _boolean(value: Any, name: str) -> bool:
    if not isinstance(value, bool):
        raise ValueError(f"{name} must be boolean")
    return value


def _unique_refs(value: Any, name: str, *, allow_empty: bool = False) -> list[str]:
    if not isinstance(value, list):
        raise ValueError(f"{name} must be an array")
    refs = [_ref(item, f"{name}[]") for item in value]
    assert all(isinstance(item, str) for item in refs)
    typed = [item for item in refs if isinstance(item, str)]
    if len(typed) != len(set(typed)):
        raise ValueError(f"{name} must contain unique refs")
    if not allow_empty and not typed:
        raise ValueError(f"{name} must not be empty")
    return typed


def validate_input(value: Any) -> dict[str, Any]:
    root = _object(
        value,
        "input",
        {
            "schemaVersion",
            "observedAt",
            "runRef",
            "coordinatorRef",
            "snapshotRef",
            "snapshotDigest",
            "evidenceRefs",
            "delivery",
            "policy",
            "assignments",
        },
    )
    if root["schemaVersion"] != "orchestration-supervision-checkpoint/v1":
        raise ValueError("schemaVersion must equal orchestration-supervision-checkpoint/v1")
    _datetime(root["observedAt"], "observedAt")
    for field in ("runRef", "coordinatorRef", "snapshotRef"):
        _ref(root[field], field)
    if not isinstance(root["snapshotDigest"], str) or DIGEST.fullmatch(root["snapshotDigest"]) is None:
        raise ValueError("snapshotDigest must be a lowercase sha256 digest")
    _unique_refs(root["evidenceRefs"], "evidenceRefs")

    delivery = _object(root["delivery"], "delivery", {"state", "deliveryRef", "messageTypes", "acknowledged"})
    if delivery["state"] not in {"received", "timeout"}:
        raise ValueError("delivery.state must be received or timeout")
    delivery_ref = _ref(delivery["deliveryRef"], "delivery.deliveryRef", nullable=True)
    message_types = _unique_refs(delivery["messageTypes"], "delivery.messageTypes", allow_empty=True)
    unknown_types = sorted(set(message_types) - REQUIRED_EVENTS)
    if unknown_types:
        raise ValueError("delivery.messageTypes contains unsupported events")
    acknowledged = _boolean(delivery["acknowledged"], "delivery.acknowledged")
    if delivery["state"] == "received" and (delivery_ref is None or not message_types):
        raise ValueError("received delivery requires deliveryRef and messageTypes")
    if delivery["state"] == "timeout" and (delivery_ref is not None or message_types or acknowledged):
        raise ValueError("timeout delivery cannot contain a ref, events, or acknowledgement")

    policy = _object(
        root["policy"],
        "policy",
        {
            "completionSignal",
            "eventTypes",
            "acknowledgeDeliveries",
            "timeoutDisposition",
            "terminalStateRole",
            "inspectorActivationCheckpoint",
            "noProgressCheckpointLimit",
            "maxActiveInspectors",
            "timeoutAloneActivatesInspector",
        },
    )
    if policy["completionSignal"] != "orchestration_events":
        raise ValueError("completionSignal must be orchestration_events")
    if set(_unique_refs(policy["eventTypes"], "policy.eventTypes")) != REQUIRED_EVENTS:
        raise ValueError("policy.eventTypes must contain worker_done, escalation, and question exactly once")
    if policy["acknowledgeDeliveries"] is not True:
        raise ValueError("acknowledgeDeliveries must be true")
    if policy["timeoutDisposition"] != "checkpoint":
        raise ValueError("timeoutDisposition must be checkpoint")
    if policy["terminalStateRole"] != "liveness_only":
        raise ValueError("terminalStateRole must be liveness_only")
    activation = _integer(policy["inspectorActivationCheckpoint"], "inspectorActivationCheckpoint", 2)
    limit = _integer(policy["noProgressCheckpointLimit"], "noProgressCheckpointLimit", 2)
    if activation > limit:
        raise ValueError("inspectorActivationCheckpoint cannot exceed noProgressCheckpointLimit")
    if policy["maxActiveInspectors"] != 1:
        raise ValueError("maxActiveInspectors must equal 1")
    if policy["timeoutAloneActivatesInspector"] is not False:
        raise ValueError("timeoutAloneActivatesInspector must be false")

    assignments = root["assignments"]
    if not isinstance(assignments, list):
        raise ValueError("assignments must be an array")
    assignment_ids: list[str] = []
    active_inspectors = 0
    for index, raw in enumerate(assignments):
        name = f"assignments[{index}]"
        assignment = _object(
            raw,
            name,
            {
                "id",
                "taskRef",
                "dispatchRef",
                "lifecycleState",
                "supervisionState",
                "lastMeaningfulProgressAt",
                "lastLivenessAt",
                "progressFingerprint",
                "consecutiveNoProgressCheckpoints",
                "boundedActivity",
                "declaredWait",
                "workerIdentityResolved",
                "lifecycleDivergence",
                "inspector",
            },
        )
        assignment_id = _ref(assignment["id"], f"{name}.id")
        assert isinstance(assignment_id, str)
        assignment_ids.append(assignment_id)
        _ref(assignment["taskRef"], f"{name}.taskRef")
        _ref(assignment["dispatchRef"], f"{name}.dispatchRef")
        if assignment["lifecycleState"] not in LIFECYCLE_STATES:
            raise ValueError(f"{name}.lifecycleState is unsupported")
        if assignment["supervisionState"] not in SUPERVISION_STATES:
            raise ValueError(f"{name}.supervisionState is unsupported")
        _datetime(assignment["lastMeaningfulProgressAt"], f"{name}.lastMeaningfulProgressAt", nullable=True)
        _datetime(assignment["lastLivenessAt"], f"{name}.lastLivenessAt", nullable=True)
        fingerprint = _ref(assignment["progressFingerprint"], f"{name}.progressFingerprint", nullable=True)
        count = _integer(assignment["consecutiveNoProgressCheckpoints"], f"{name}.consecutiveNoProgressCheckpoints")
        if count > 0 and fingerprint is None:
            raise ValueError(f"{name} requires progressFingerprint when no-progress checkpoints are recorded")

        bounded = _object(assignment["boundedActivity"], f"{name}.boundedActivity", {"state", "ref", "expectedToProduceProgress"})
        if bounded["state"] not in {"active", "none"}:
            raise ValueError(f"{name}.boundedActivity.state is unsupported")
        bounded_ref = _ref(bounded["ref"], f"{name}.boundedActivity.ref", nullable=True)
        _boolean(bounded["expectedToProduceProgress"], f"{name}.boundedActivity.expectedToProduceProgress")
        if bounded["state"] == "active" and bounded_ref is None:
            raise ValueError(f"{name}.boundedActivity active state requires ref")
        if bounded["state"] == "none" and (bounded_ref is not None or bounded["expectedToProduceProgress"]):
            raise ValueError(f"{name}.boundedActivity none state cannot claim expected progress")

        declared = assignment["declaredWait"]
        if declared is not None:
            declared_wait = _object(declared, f"{name}.declaredWait", {"ownerRef", "wakeCondition", "nextCheckRef"})
            for field in ("ownerRef", "wakeCondition", "nextCheckRef"):
                _ref(declared_wait[field], f"{name}.declaredWait.{field}")
        _boolean(assignment["workerIdentityResolved"], f"{name}.workerIdentityResolved")
        _boolean(assignment["lifecycleDivergence"], f"{name}.lifecycleDivergence")

        inspector = _object(assignment["inspector"], f"{name}.inspector", {"state", "dispatchRef", "inspectedFingerprint"})
        if inspector["state"] not in INSPECTOR_STATES:
            raise ValueError(f"{name}.inspector.state is unsupported")
        inspector_dispatch = _ref(inspector["dispatchRef"], f"{name}.inspector.dispatchRef", nullable=True)
        inspected = _ref(inspector["inspectedFingerprint"], f"{name}.inspector.inspectedFingerprint", nullable=True)
        if inspector["state"] == "active":
            active_inspectors += 1
            if inspector_dispatch is None or inspected is None:
                raise ValueError(f"{name}.inspector active state requires dispatchRef and inspectedFingerprint")
        if inspector["state"] == "none" and (inspector_dispatch is not None or inspected is not None):
            raise ValueError(f"{name}.inspector none state cannot retain refs")

    if len(assignment_ids) != len(set(assignment_ids)):
        raise ValueError("assignments must have unique ids")
    if active_inspectors > policy["maxActiveInspectors"]:
        raise ValueError("active inspector count exceeds maxActiveInspectors")
    return root


def _terminal_assignment(assignment: dict[str, Any]) -> bool:
    return assignment["lifecycleState"] in {"completed", "failed"}


def _protected_wait(assignment: dict[str, Any]) -> bool:
    bounded = assignment["boundedActivity"]
    return (
        assignment["supervisionState"] in {"productive", "declared_wait", "settlement_pending"}
        or assignment["declaredWait"] is not None
        or (bounded["state"] == "active" and bounded["expectedToProduceProgress"] is True)
    )


def _inspection_request(root: dict[str, Any], assignment: dict[str, Any], checkpoint_digest: str) -> dict[str, Any]:
    request_key = {
        "runRef": root["runRef"],
        "assignmentRef": assignment["id"],
        "fingerprint": assignment["progressFingerprint"],
        "checkpointDigest": checkpoint_digest,
    }
    return {
        "schemaVersion": "bottleneck-inspection-request/v1",
        "requestRef": f"inspection:{canonical_digest(request_key)[:24]}",
        "runRef": root["runRef"],
        "assignmentRef": assignment["id"],
        "taskRef": assignment["taskRef"],
        "dispatchRef": assignment["dispatchRef"],
        "snapshotRef": root["snapshotRef"],
        "snapshotDigest": root["snapshotDigest"],
        "progressFingerprint": assignment["progressFingerprint"],
        "checkpointCount": assignment["consecutiveNoProgressCheckpoints"],
        "evidenceRefs": root["evidenceRefs"],
        "authorityMode": "independent_validation",
        "allowedActions": ["read_canonical_runtime_facts", "read_bounded_worker_output", "emit_report"],
        "forbiddenActions": ["source_write", "git_mutation", "terminal_input", "worker_stop", "task_mutation", "delivery_acknowledgement", "gate_resolution"],
        "outputContract": "execution-bottleneck-inspection-report",
    }


def evaluate(value: Any) -> CheckpointResult:
    root = validate_input(value)
    checkpoint_digest = canonical_digest(root)
    delivery = root["delivery"]
    assignments = root["assignments"]
    policy = root["policy"]

    if delivery["state"] == "received" and not delivery["acknowledged"]:
        return CheckpointResult(
            "route_delivery",
            ("canonical_delivery_requires_processing",),
            (),
            "Process every message, reply or gate as required, settle completed workers, then acknowledge the whole Delivery.",
            checkpoint_digest,
        )

    divergent = [item for item in assignments if not _terminal_assignment(item) and (item["lifecycleDivergence"] or not item["workerIdentityResolved"] or item["supervisionState"] == "orphaned")]
    if divergent:
        return CheckpointResult(
            "reconcile_lifecycle",
            ("canonical_assignment_lifecycle_unresolved",),
            tuple(item["id"] for item in divergent),
            "Preserve output, request a safe checkpoint, and route to lifecycle reconciliation before retry or integration.",
            checkpoint_digest,
        )

    active_inspectors = [item for item in assignments if item["inspector"]["state"] == "active"]
    if active_inspectors:
        return CheckpointResult(
            "await_inspector",
            ("single_inspector_already_active",),
            tuple(item["id"] for item in active_inspectors),
            "Wait for the inspector report, question, or escalation event; do not dispatch another inspector.",
            checkpoint_digest,
        )

    exhausted = [
        item
        for item in assignments
        if not _terminal_assignment(item)
        and not _protected_wait(item)
        and item["progressFingerprint"] is not None
        and (
            item["consecutiveNoProgressCheckpoints"] >= policy["noProgressCheckpointLimit"]
            or (item["inspector"]["state"] in {"completed", "failed"} and item["inspector"]["inspectedFingerprint"] == item["progressFingerprint"])
            or item["supervisionState"] == "stalled"
        )
    ]
    if exhausted:
        reasons = ["equivalent_attempt_limit_reached"]
        if any(item["inspector"]["state"] == "failed" for item in exhausted):
            reasons.append("inspector_failed_without_environment_change")
        if any(item["inspector"]["state"] == "completed" for item in exhausted):
            reasons.append("inspection_completed_without_meaningful_progress")
        return CheckpointResult(
            "require_replan_or_hitl",
            tuple(reasons),
            tuple(item["id"] for item in exhausted),
            "Stop equivalent Task creation. Change strategy, owner, scope or environment, or create one resumable HITL gate.",
            checkpoint_digest,
        )

    candidates = [
        item
        for item in assignments
        if not _terminal_assignment(item)
        and not _protected_wait(item)
        and item["progressFingerprint"] is not None
        and item["consecutiveNoProgressCheckpoints"] >= policy["inspectorActivationCheckpoint"]
        and item["inspector"]["state"] == "none"
    ]
    if candidates:
        candidate = sorted(candidates, key=lambda item: (-item["consecutiveNoProgressCheckpoints"], item["id"]))[0]
        return CheckpointResult(
            "dispatch_inspector",
            ("repeated_no_progress_fingerprint", "inspector_capacity_available"),
            (candidate["id"],),
            "Create one read-only inspector Task bound to this exact snapshot and fingerprint; wait for its canonical report event.",
            checkpoint_digest,
            _inspection_request(root, candidate, checkpoint_digest),
        )

    return CheckpointResult(
        "continue_event_wait",
        ("no_actionable_supervision_change",),
        (),
        "Continue the bounded blocking event wait. A later timeout creates a new immutable checkpoint, not a failure.",
        checkpoint_digest,
    )


def render(result: CheckpointResult, output_format: str) -> str:
    payload = asdict(result)
    if output_format == "json":
        return json.dumps(payload, ensure_ascii=False, indent=2)
    lines = [
        "# Orchestration Supervision Checkpoint",
        "",
        f"- decision: `{result.decision}`",
        f"- checkpoint_digest: `{result.checkpointDigest}`",
        f"- affected_assignments: `{len(result.affectedAssignmentRefs)}`",
        "",
        "## Reasons",
        "",
    ]
    lines.extend(f"- `{reason}`" for reason in result.reasonCodes)
    lines.extend(["", "## Next Action", "", result.nextAction])
    if result.inspectionRequest is not None:
        lines.extend(["", "## Inspection Request", "", "```json", json.dumps(result.inspectionRequest, ensure_ascii=False, indent=2), "```"])
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True)
    parser.add_argument("--format", choices=("json", "markdown"), default="json")
    args = parser.parse_args()
    try:
        raw = sys.stdin.read() if args.input == "-" else Path(args.input).read_text(encoding="utf-8")
        value = json.loads(raw)
        result = evaluate(value)
    except (OSError, json.JSONDecodeError, ValueError) as error:
        print(json.dumps({"valid": False, "errors": [str(error)]}, ensure_ascii=False, indent=2))
        return 2
    print(render(result, args.format))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
