#!/usr/bin/env python3
"""Project phase-bound task attempts and worker settlement without runtime mutation."""

from __future__ import annotations

import argparse
import json
import sys
from collections import Counter
from pathlib import Path
from typing import Any


ATTEMPT_STATES = {"active", "completed", "rejected", "failed", "superseded"}
DISPATCH_STATES = {"active", "settled", "inactive", "unknown"}
OWNERSHIP_STATES = {"owned", "external", "unknown"}
TERMINAL_PRESENCE = {"present", "absent", "unknown"}
RELEASE_STATES = {"not_requested", "pending", "unknown", "completed", "retained"}
RELEASE_OUTCOMES = {"not_attempted", "pending", "accepted", "rejected", "unknown"}
RECONCILIATION_DISPOSITIONS = {
    "unresolved",
    "classified_stale_metadata",
    "released",
    "retained",
}
WORKER_CLASSES = (
    "currentActiveOwned",
    "currentSettledReleasable",
    "currentExplicitlyRetained",
    "currentExternalTerminal",
    "currentStaleRetentionMetadata",
    "currentReleasePending",
    "currentReleaseUnknown",
    "currentReleaseRejectedSettled",
    "currentTerminalPresenceUnknown",
    "otherPhase",
    "unboundStaleRetentionMetadata",
    "unboundLiveOrUnknown",
)


def _object(value: Any) -> dict[str, Any]:
    return value if isinstance(value, dict) else {}


def _list(value: Any) -> list[Any]:
    return value if isinstance(value, list) else []


def load_document(source: str) -> dict[str, Any]:
    if source == "-":
        value = json.load(sys.stdin)
    else:
        with Path(source).open(encoding="utf-8") as handle:
            value = json.load(handle)
    if not isinstance(value, dict):
        raise ValueError("observation input must be a JSON object")
    return value


def validate(document: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    if document.get("schemaVersion") not in {
        "phase-runtime-observation/v1",
        "phase-runtime-observation/v2",
    }:
        errors.append("schemaVersion must be phase-runtime-observation/v1 or v2")
    for key in ("capturedAt", "sourceRef", "sourceDigest", "phase", "tasks", "workers"):
        if key not in document:
            errors.append(f"{key} is required")

    phase = _object(document.get("phase"))
    if not isinstance(phase.get("phaseId"), str) or not phase.get("phaseId"):
        errors.append("phase.phaseId is required")
    if not isinstance(phase.get("phaseRevision"), int) or phase.get("phaseRevision", 0) < 1:
        errors.append("phase.phaseRevision must be a positive integer")

    task_ids: list[str] = []
    attempt_ids: list[str] = []
    for index, task in enumerate(_list(document.get("tasks"))):
        if not isinstance(task, dict):
            errors.append(f"tasks[{index}] must be an object")
            continue
        for key in ("taskId", "attemptId", "phaseId", "fingerprint"):
            if not isinstance(task.get(key), str) or not task.get(key):
                errors.append(f"tasks[{index}].{key} is required")
        if not isinstance(task.get("phaseRevision"), int) or task.get("phaseRevision", 0) < 1:
            errors.append(f"tasks[{index}].phaseRevision must be a positive integer")
        if task.get("status") not in ATTEMPT_STATES:
            errors.append(f"tasks[{index}].status is unknown")
        if isinstance(task.get("taskId"), str):
            task_ids.append(task["taskId"])
        if isinstance(task.get("attemptId"), str):
            attempt_ids.append(task["attemptId"])

    if len(task_ids) != len(set(task_ids)):
        errors.append("taskId values must be unique")
    if len(attempt_ids) != len(set(attempt_ids)):
        errors.append("attemptId values must be unique")

    resource_ids: list[str] = []
    for index, worker in enumerate(_list(document.get("workers"))):
        if not isinstance(worker, dict):
            errors.append(f"workers[{index}] must be an object")
            continue
        for key in ("resourceId", "taskId"):
            if not isinstance(worker.get(key), str) or not worker.get(key):
                errors.append(f"workers[{index}].{key} is required")
        if worker.get("dispatchState") not in DISPATCH_STATES:
            errors.append(f"workers[{index}].dispatchState is unknown")
        if worker.get("ownershipState") not in OWNERSHIP_STATES:
            errors.append(f"workers[{index}].ownershipState is unknown")
        if worker.get("terminalPresence") not in TERMINAL_PRESENCE:
            errors.append(f"workers[{index}].terminalPresence is unknown")
        if worker.get("releaseState") not in RELEASE_STATES:
            errors.append(f"workers[{index}].releaseState is unknown")
        if document.get("schemaVersion") == "phase-runtime-observation/v2":
            for key in (
                "releaseAttempted",
                "releaseOutcome",
                "terminalPresenceEvidenceRef",
                "resourceOwnerRef",
                "reconciliationDisposition",
            ):
                if key not in worker:
                    errors.append(f"workers[{index}].{key} is required by v2")
            if worker.get("releaseOutcome") not in RELEASE_OUTCOMES:
                errors.append(f"workers[{index}].releaseOutcome is unknown")
            if (
                worker.get("releaseOutcome") == "not_attempted"
                and worker.get("releaseAttempted") is not False
            ) or (
                worker.get("releaseOutcome") in {"pending", "accepted", "rejected"}
                and worker.get("releaseAttempted") is not True
            ):
                errors.append(
                    f"workers[{index}].releaseAttempted does not match releaseOutcome"
                )
            if worker.get("reconciliationDisposition") not in RECONCILIATION_DISPOSITIONS:
                errors.append(f"workers[{index}].reconciliationDisposition is unknown")
            if worker.get("releaseOutcome") == "rejected" and not worker.get(
                "releaseRejectionCode"
            ):
                errors.append(
                    f"workers[{index}].releaseRejectionCode is required for rejected release"
                )
            if worker.get("reconciliationDisposition") == "classified_stale_metadata":
                if worker.get("releaseOutcome") != "rejected":
                    errors.append(
                        f"workers[{index}].classified_stale_metadata requires rejected release"
                    )
                for key in ("reconciliationRef", "wakeConditionRef"):
                    if not worker.get(key):
                        errors.append(
                            f"workers[{index}].{key} is required for stale metadata reconciliation"
                        )
        if isinstance(worker.get("resourceId"), str):
            resource_ids.append(worker["resourceId"])
    if len(resource_ids) != len(set(resource_ids)):
        errors.append("resourceId values must be unique")
    return errors


def classify_worker(
    worker: dict[str, Any], task: dict[str, Any] | None, phase_id: str, phase_revision: int
) -> str:
    dispatch_state = worker.get("dispatchState")
    terminal_presence = worker.get("terminalPresence")
    release_outcome = worker.get("releaseOutcome")

    if task is None:
        if worker.get("releaseState") == "pending":
            return "currentReleasePending"
        if worker.get("releaseState") == "unknown":
            return "currentReleaseUnknown"
        if dispatch_state in {"settled", "inactive"} and terminal_presence == "absent":
            return "unboundStaleRetentionMetadata"
        return "unboundLiveOrUnknown"

    if task.get("phaseId") != phase_id or task.get("phaseRevision") != phase_revision:
        return "otherPhase"

    if worker.get("ownershipState") == "external":
        return "currentExternalTerminal"
    if terminal_presence == "unknown" or worker.get("ownershipState") == "unknown":
        return "currentTerminalPresenceUnknown"
    if release_outcome == "pending" or worker.get("releaseState") == "pending":
        return "currentReleasePending"
    if release_outcome == "unknown" or worker.get("releaseState") == "unknown":
        return "currentReleaseUnknown"
    if release_outcome == "rejected":
        if (
            worker.get("reconciliationDisposition") == "classified_stale_metadata"
            and worker.get("reconciliationRef")
            and worker.get("wakeConditionRef")
            and dispatch_state in {"settled", "inactive"}
            and terminal_presence == "absent"
        ):
            return "currentStaleRetentionMetadata"
        if dispatch_state in {"settled", "inactive"} and terminal_presence == "absent":
            return "currentReleaseRejectedSettled"
        return "currentReleaseUnknown"
    if release_outcome == "accepted" and terminal_presence != "absent":
        return "currentReleaseUnknown"
    if worker.get("releaseState") == "completed" and terminal_presence != "absent":
        return "currentReleaseUnknown"
    if dispatch_state == "active" and terminal_presence == "present":
        return "currentActiveOwned"
    if dispatch_state in {"settled", "inactive"} and terminal_presence == "absent":
        return "currentStaleRetentionMetadata"
    if worker.get("releaseState") == "retained" or worker.get("retainedReason"):
        return "currentExplicitlyRetained"
    if dispatch_state in {"settled", "inactive"} and terminal_presence == "present":
        return "currentSettledReleasable"
    return "currentReleaseUnknown"


def project(document: dict[str, Any]) -> dict[str, Any]:
    errors = validate(document)
    if errors:
        return {
            "schemaVersion": "phase-runtime-projection/v1",
            "status": "invalid",
            "errors": errors,
        }

    phase = _object(document["phase"])
    phase_id = str(phase["phaseId"])
    phase_revision = int(phase["phaseRevision"])
    tasks = [task for task in document["tasks"] if isinstance(task, dict)]
    task_by_id = {str(task["taskId"]): task for task in tasks}
    attempts = [
        {
            "attemptId": task["attemptId"],
            "taskId": task["taskId"],
            "phaseId": task["phaseId"],
            "phaseRevision": task["phaseRevision"],
            "status": task["status"],
            "fingerprint": task["fingerprint"],
            **({"retryOf": task["retryOf"]} if task.get("retryOf") else {}),
        }
        for task in tasks
        if task["phaseId"] == phase_id and task["phaseRevision"] == phase_revision
    ]

    classifications: list[dict[str, str]] = []
    counts: Counter[str] = Counter()
    for worker in document["workers"]:
        worker_class = classify_worker(
            worker, task_by_id.get(str(worker["taskId"])), phase_id, phase_revision
        )
        counts[worker_class] += 1
        classifications.append(
            {
                "resourceId": worker["resourceId"],
                "taskId": worker["taskId"],
                "workerClass": worker_class,
            }
        )

    return {
        "schemaVersion": (
            "phase-runtime-projection/v2"
            if document.get("schemaVersion") == "phase-runtime-observation/v2"
            else "phase-runtime-projection/v1"
        ),
        "status": "report_only",
        "phaseId": phase_id,
        "phaseRevision": phase_revision,
        "attempts": attempts,
        "workerProjection": {
            "sourceRef": document["sourceRef"],
            "sourceDigest": document["sourceDigest"],
            "observedWorkerCount": len(document["workers"]),
            "classes": {name: counts[name] for name in WORKER_CLASSES},
        },
        "classifications": classifications,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("observation", help="Observation JSON path, or - for stdin.")
    parser.add_argument("--pretty", action="store_true")
    args = parser.parse_args()
    try:
        result = project(load_document(args.observation))
    except (OSError, ValueError, json.JSONDecodeError) as error:
        print(json.dumps({"status": "error", "error": str(error)}), file=sys.stderr)
        return 2
    print(json.dumps(result, ensure_ascii=False, indent=2 if args.pretty else None, sort_keys=True))
    return 1 if result["status"] == "invalid" else 0


if __name__ == "__main__":
    raise SystemExit(main())
