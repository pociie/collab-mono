#!/usr/bin/env python3
"""Report runtime operation convergence from a normalized public snapshot."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

from _loop_checks import Finding, exit_code, print_report


CONTRACT_KIND = "runtime-operation-convergence/v1"
OPEN_TASK_STATES = {"pending", "ready", "dispatched", "running", "in_progress"}
ACTIVE_WORKER_STATES = {"created", "ready", "running", "executing", "waiting"}
SETTLED_RUN_STATES = {"completed", "settled", "archived"}
SETTLED_SESSION_STATES = {"completed", "archived"}
TRANSPORT_FAILURES = {"transport_failed", "lifecycle_rejected"}


def finding(code: str, message: str, severity: str = "warning") -> Finding:
    return Finding(severity, CONTRACT_KIND, f"[{code}] {message}")


def as_dict(value: Any) -> dict[str, Any]:
    return value if isinstance(value, dict) else {}


def as_list(value: Any) -> list[Any]:
    return value if isinstance(value, list) else []


def require_shape(snapshot: dict[str, Any]) -> list[Finding]:
    findings: list[Finding] = []
    if snapshot.get("kind") != CONTRACT_KIND:
        findings.append(finding("snapshot.kind", f"kind must be {CONTRACT_KIND}", "issue"))
    if not isinstance(snapshot.get("observedAt"), str) or not snapshot.get("observedAt"):
        findings.append(finding("snapshot.observed_at", "observedAt is required", "issue"))

    for field in ("worktree", "session", "run"):
        if not isinstance(snapshot.get(field), dict):
            findings.append(finding(f"snapshot.{field}", f"{field} must be an object", "issue"))

    required_object_fields = {
        "worktree": ("ref", "workspaceStatus"),
        "session": (
            "ref",
            "state",
            "canonicalEventOffset",
            "projectionEventOffset",
            "activeAssignmentRefs",
            "activeClaimRefs",
            "closeCheckpointRef",
            "finalReportRef",
        ),
        "run": ("ref", "state", "executionSurface", "tasks"),
    }
    for object_name, fields in required_object_fields.items():
        value = as_dict(snapshot.get(object_name))
        for field in fields:
            if field not in value:
                findings.append(
                    finding(
                        f"snapshot.{object_name}.{field}",
                        f"{object_name}.{field} is required",
                        "issue",
                    )
                )

    for field in ("workers", "gates", "decisions", "decisionProjectionParity"):
        if not isinstance(snapshot.get(field), list):
            findings.append(finding(f"snapshot.{field}", f"{field} must be an explicit array", "issue"))

    run = as_dict(snapshot.get("run"))
    if not isinstance(run.get("tasks"), list):
        findings.append(finding("snapshot.run.tasks", "run.tasks must be an explicit array", "issue"))
    return findings


def check_completion(snapshot: dict[str, Any]) -> list[Finding]:
    findings: list[Finding] = []
    worktree = as_dict(snapshot.get("worktree"))
    session = as_dict(snapshot.get("session"))
    run = as_dict(snapshot.get("run"))
    tasks = as_list(run.get("tasks"))
    workers = as_list(snapshot.get("workers"))

    completion_claimed = (
        worktree.get("workspaceStatus") == "completed"
        or session.get("state") in SETTLED_SESSION_STATES
    )
    if not completion_claimed:
        return findings

    if session.get("state") not in SETTLED_SESSION_STATES:
        findings.append(
            finding(
                "completion.session_state",
                "worktree completion requires a completed or archived canonical session",
            )
        )
    if run.get("state") not in SETTLED_RUN_STATES:
        findings.append(
            finding("completion.run_state", "completion requires a settled, completed, or archived run")
        )

    open_tasks = [as_dict(task).get("ref", "<unknown>") for task in tasks if as_dict(task).get("status") in OPEN_TASK_STATES]
    if open_tasks:
        findings.append(finding("completion.open_tasks", f"completion has open tasks: {', '.join(open_tasks)}"))

    active_workers = [
        as_dict(worker).get("ref", "<unknown>")
        for worker in workers
        if as_dict(worker).get("state") in ACTIVE_WORKER_STATES
    ]
    if active_workers:
        findings.append(
            finding("completion.active_workers", f"completion has active workers: {', '.join(active_workers)}")
        )

    undisposed_workers = [
        as_dict(worker).get("ref", "<unknown>")
        for worker in workers
        if as_dict(worker).get("state") not in ACTIVE_WORKER_STATES
        and as_dict(worker).get("resourceDisposition") not in {"released", "retained", "transferred"}
    ]
    if undisposed_workers:
        findings.append(
            finding(
                "completion.worker_disposition",
                f"completion has settled workers without resource disposition: {', '.join(undisposed_workers)}",
            )
        )

    if as_list(session.get("activeAssignmentRefs")):
        findings.append(finding("completion.active_assignments", "completion has active assignments"))
    if as_list(session.get("activeClaimRefs")):
        findings.append(finding("completion.active_claims", "completion has active ownership claims"))
    if not session.get("closeCheckpointRef"):
        findings.append(finding("completion.close_checkpoint", "completion is missing closeCheckpointRef"))
    if not session.get("finalReportRef"):
        findings.append(finding("completion.final_report", "completion is missing finalReportRef"))
    return findings


def check_projection_offset(snapshot: dict[str, Any]) -> list[Finding]:
    session = as_dict(snapshot.get("session"))
    canonical = session.get("canonicalEventOffset")
    projection = session.get("projectionEventOffset")
    if canonical is not None and projection is not None and canonical != projection:
        return [
            finding(
                "projection.event_offset_mismatch",
                f"canonical event offset {canonical} does not match projection offset {projection}",
            )
        ]
    return []


def check_tasks(snapshot: dict[str, Any]) -> list[Finding]:
    findings: list[Finding] = []
    tasks = as_list(as_dict(snapshot.get("run")).get("tasks"))
    for raw in tasks:
        task = as_dict(raw)
        ref = task.get("ref", "<unknown>")
        if (
            task.get("executionOutcome") == "succeeded"
            and task.get("deliveryOutcome") in TRANSPORT_FAILURES
        ):
            delivery_outcome = task.get("deliveryOutcome")
            task_status = task.get("status", "<unknown>")
            findings.append(
                finding(
                    "task.transport_failure_misclassified",
                    f"{ref} executed successfully but delivery ended as {delivery_outcome}; "
                    f"status {task_status} cannot make the operation converged",
                )
            )
        if task.get("kind") == "validation" and task.get("executionOutcome") == "succeeded":
            verdict = task.get("validationVerdict")
            if verdict in (None, "", "unknown"):
                findings.append(
                    finding("task.validation_verdict_missing", f"{ref} completed validation without a verdict")
                )
            if verdict == "accepted" and not task.get("acceptanceDecisionRef"):
                findings.append(
                    finding(
                        "task.acceptance_decision_missing",
                        f"{ref} has an accepted verdict without acceptanceDecisionRef",
                    )
                )
        if task.get("status") == "blocked" and task.get("kind") in {"publication", "integration"}:
            if not task.get("continuationOwnerRef") or not task.get("resumeCondition"):
                findings.append(
                    finding(
                        "task.blocked_delivery_continuation_missing",
                        f"{ref} is blocked delivery work without continuation owner and resume condition",
                    )
                )

    run = as_dict(snapshot.get("run"))
    if (
        run.get("executionSurface") == "orca_orchestration"
        and tasks
        and not as_list(as_dict(snapshot.get("session")).get("activeAssignmentRefs"))
        and any(as_dict(task).get("status") in OPEN_TASK_STATES for task in tasks)
    ):
        findings.append(
            finding(
                "session.assignment_evidence_missing",
                "active orchestrated tasks have no active canonical session assignment refs",
            )
        )
    return findings


def check_workers(
    snapshot: dict[str, Any], startup_grace_seconds: int, heartbeat_stale_seconds: int
) -> list[Finding]:
    findings: list[Finding] = []
    for raw in as_list(snapshot.get("workers")):
        worker = as_dict(raw)
        ref = worker.get("ref", "<unknown>")
        stage = worker.get("startupStage")
        startup_age = worker.get("startupAgeSeconds")
        if (
            stage in {"input_submitted", "input_accepted"}
            and not worker.get("firstAcknowledgedAt")
            and isinstance(startup_age, (int, float))
            and startup_age > startup_grace_seconds
        ):
            findings.append(
                finding(
                    "worker.first_ack_timeout",
                    f"{ref} accepted input but produced no task acknowledgement within {startup_grace_seconds}s",
                )
            )
        heartbeat_age = worker.get("heartbeatAgeSeconds")
        if (
            worker.get("state") in ACTIVE_WORKER_STATES
            and isinstance(heartbeat_age, (int, float))
            and heartbeat_age > heartbeat_stale_seconds
        ):
            findings.append(
                finding(
                    "worker.stale_heartbeat",
                    f"{ref} heartbeat age {heartbeat_age}s exceeds {heartbeat_stale_seconds}s",
                )
            )
    return findings


def check_gates(snapshot: dict[str, Any]) -> list[Finding]:
    findings: list[Finding] = []
    decisions = {
        decision.get("ref"): decision
        for decision in (as_dict(item) for item in as_list(snapshot.get("decisions")))
        if decision.get("ref")
    }
    tasks = {
        task.get("ref"): task
        for task in (as_dict(item) for item in as_list(as_dict(snapshot.get("run")).get("tasks")))
        if task.get("ref")
    }

    for raw in as_list(snapshot.get("gates")):
        gate = as_dict(raw)
        ref = gate.get("ref", "<unknown>")
        successor = gate.get("successorRef")
        if gate.get("status") == "resolved":
            required = (
                "acceptanceDecisionRef",
                "candidateRevision",
                "candidateDigest",
                "successorRef",
                "resolvedBy",
                "resolvedAt",
            )
            missing = [field for field in required if not gate.get(field)]
            if missing:
                findings.append(
                    finding("gate.evidence_missing", f"{ref} resolved without: {', '.join(missing)}")
                )
                continue
            decision = decisions.get(gate.get("acceptanceDecisionRef"))
            if not decision:
                findings.append(
                    finding("gate.decision_not_found", f"{ref} references an unavailable acceptance decision")
                )
                continue
            mismatch = (
                decision.get("kind") != "phase_acceptance/v1"
                or decision.get("verdict") != "accepted"
                or decision.get("candidateRevision") != gate.get("candidateRevision")
                or decision.get("candidateDigest") != gate.get("candidateDigest")
                or decision.get("successorRef") != successor
            )
            if mismatch:
                findings.append(
                    finding(
                        "gate.decision_mismatch",
                        f"{ref} does not match its accepted revision-bound direct-successor decision",
                    )
                )
        elif successor and as_dict(tasks.get(successor)).get("status") in OPEN_TASK_STATES - {"pending"}:
            findings.append(
                finding(
                    "gate.successor_active_while_closed",
                    f"{successor} is active while predecessor gate {ref} is unresolved",
                )
            )
    return findings


def check_decision_parity(snapshot: dict[str, Any]) -> list[Finding]:
    findings: list[Finding] = []
    for raw in as_list(snapshot.get("decisionProjectionParity")):
        parity = as_dict(raw)
        ref = parity.get("decisionRef", "<unknown>")
        canonical = parity.get("canonicalDigest")
        projection = parity.get("projectionDigest")
        if not canonical or not projection:
            findings.append(finding("decision.parity_evidence_missing", f"{ref} lacks canonical or projection digest"))
        elif canonical != projection:
            findings.append(finding("decision.projection_mismatch", f"{ref} projection differs from canonical decision"))
    return findings


def check_activation(snapshot: dict[str, Any]) -> list[Finding]:
    activation = snapshot.get("activation")
    if activation is None:
        return []
    if not isinstance(activation, dict):
        return [finding("activation.shape", "activation must be an object or null", "issue")]

    findings: list[Finding] = []
    allowed = {
        "approvalState": {"approved", "not_approved"},
        "configurationState": {"configured", "not_configured"},
        "effectiveState": {"active", "inactive"},
        "observationState": {"unobserved", "observing", "evaluated"},
    }
    for field, values in allowed.items():
        if activation.get(field) not in values:
            findings.append(
                finding(
                    f"activation.{field}",
                    f"{field} must be one of: {', '.join(sorted(values))}",
                    "issue",
                )
            )
    effective = activation.get("effectiveState")
    approved = activation.get("approvalState") == "approved"
    configured = activation.get("configurationState") == "configured"
    observing = activation.get("observationState") == "observing"
    if effective == "active" and not (approved and configured):
        findings.append(
            finding("activation.authority_order", "effective activation requires approval and configuration")
        )
    if observing and effective != "active":
        findings.append(
            finding("activation.observation_order", "current observation requires effective activation")
        )
    return findings


def check_snapshot(
    snapshot: dict[str, Any], startup_grace_seconds: int = 60, heartbeat_stale_seconds: int = 300
) -> list[Finding]:
    findings = require_shape(snapshot)
    findings.extend(check_completion(snapshot))
    findings.extend(check_projection_offset(snapshot))
    findings.extend(check_tasks(snapshot))
    findings.extend(check_workers(snapshot, startup_grace_seconds, heartbeat_stale_seconds))
    findings.extend(check_gates(snapshot))
    findings.extend(check_decision_parity(snapshot))
    findings.extend(check_activation(snapshot))
    return findings


def json_report(snapshot_path: Path, findings: list[Finding]) -> None:
    print(
        json.dumps(
            {
                "kind": "runtime-operation-convergence-report/v1",
                "snapshot": str(snapshot_path),
                "issues": sum(item.severity == "issue" for item in findings),
                "warnings": sum(item.severity == "warning" for item in findings),
                "findings": [item.__dict__ for item in findings],
            },
            indent=2,
            sort_keys=True,
        )
    )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", type=Path, help="Normalized runtime-operation-convergence/v1 JSON.")
    parser.add_argument("--startup-grace-seconds", type=int, default=60)
    parser.add_argument("--heartbeat-stale-seconds", type=int, default=300)
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    parser.add_argument("--strict", action="store_true", help="Exit non-zero on warnings as well as issues.")
    args = parser.parse_args()

    try:
        snapshot = json.loads(args.snapshot.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise SystemExit(f"cannot read runtime convergence snapshot: {error}") from error
    if not isinstance(snapshot, dict):
        raise SystemExit("runtime convergence snapshot must be a JSON object")

    findings = check_snapshot(snapshot, args.startup_grace_seconds, args.heartbeat_stale_seconds)
    if args.format == "json":
        json_report(args.snapshot, findings)
    else:
        print_report(f"Runtime Operation Convergence: `{args.snapshot}`", findings)
    return exit_code(findings, args.strict)


if __name__ == "__main__":
    raise SystemExit(main())
