#!/usr/bin/env python3
"""Report runtime operation convergence from a normalized public snapshot."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

AGENT_LOOP_SPEC_SCRIPTS = Path(__file__).resolve().parents[3] / "spec" / "scripts"
sys.path.insert(0, str(AGENT_LOOP_SPEC_SCRIPTS))

from _loop_checks import Finding, exit_code, print_report


CONTRACT_KIND = "runtime-operation-convergence"
CONTRACT_KINDS = {"runtime-operation-convergence/v1", "runtime-operation-convergence/v2"}
OPEN_TASK_STATES = {"pending", "ready", "dispatched", "running", "in_progress"}
ACTIVE_WORKER_STATES = {"created", "ready", "running", "executing", "waiting"}
SETTLED_RUN_STATES = {"completed", "settled", "archived"}
SETTLED_SESSION_STATES = {"completed", "archived"}
TRANSPORT_FAILURES = {"transport_failed", "lifecycle_rejected"}
TERMINAL_DISPATCH_STATES = {"succeeded", "failed", "stopped", "inactive", "settled"}
FINAL_RESOURCE_DISPOSITIONS = {"released", "retained", "transferred", "stale_metadata"}


def finding(code: str, message: str, severity: str = "warning") -> Finding:
    return Finding(severity, CONTRACT_KIND, f"[{code}] {message}")


def as_dict(value: Any) -> dict[str, Any]:
    return value if isinstance(value, dict) else {}


def as_list(value: Any) -> list[Any]:
    return value if isinstance(value, list) else []


def require_shape(snapshot: dict[str, Any]) -> list[Finding]:
    findings: list[Finding] = []
    if snapshot.get("kind") not in CONTRACT_KINDS:
        findings.append(
            finding(
                "snapshot.kind",
                f"kind must be one of: {', '.join(sorted(CONTRACT_KINDS))}",
                "issue",
            )
        )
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

    if snapshot.get("kind") == "runtime-operation-convergence/v2":
        for index, raw in enumerate(as_list(snapshot.get("workers"))):
            worker = as_dict(raw)
            for field in (
                "ref",
                "state",
                "assignmentRef",
                "taskRef",
                "dispatchRef",
                "startupStage",
                "instruction",
                "completion",
                "dispatch",
                "terminal",
                "resource",
            ):
                if field not in worker:
                    findings.append(
                        finding(
                            f"worker.v2.{field}_missing",
                            f"workers[{index}].{field} is required by v2",
                            "issue",
                        )
                    )
            nested_required = {
                "instruction": (
                    "expectedDigest",
                    "acknowledgedDigest",
                    "transportReceiptRef",
                    "acknowledgementReceiptRef",
                ),
                "completion": ("outputDelivered", "workerDoneState", "workerDoneReceiptRef"),
                "dispatch": ("state", "terminalReceiptRef"),
                "terminal": ("presence", "disposition"),
                "resource": (
                    "releaseAttempted",
                    "releaseOutcome",
                    "releaseReceiptRef",
                    "releaseRejectionCode",
                    "finalDisposition",
                    "ownerRef",
                    "wakeConditionRef",
                    "reconciliationRef",
                ),
            }
            for object_name, fields in nested_required.items():
                value = as_dict(worker.get(object_name))
                for field in fields:
                    if field not in value:
                        findings.append(
                            finding(
                                f"worker.v2.{object_name}_{field}_missing",
                                f"workers[{index}].{object_name}.{field} is required by v2",
                                "issue",
                            )
                        )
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
        and (
            as_dict(as_dict(worker).get("resource")).get("finalDisposition")
            if snapshot.get("kind") == "runtime-operation-convergence/v2"
            else as_dict(worker).get("resourceDisposition")
        )
        not in FINAL_RESOURCE_DISPOSITIONS
    ]
    if undisposed_workers:
        findings.append(
            finding(
                "completion.worker_disposition",
                f"completion has settled workers without resource disposition: {', '.join(undisposed_workers)}",
            )
        )

    unresolved_v2_resources = [
        as_dict(worker).get("ref", "<unknown>")
        for worker in workers
        if snapshot.get("kind") == "runtime-operation-convergence/v2"
        and as_dict(as_dict(worker).get("resource")).get("finalDisposition")
        not in FINAL_RESOURCE_DISPOSITIONS
    ]
    if unresolved_v2_resources:
        findings.append(
            finding(
                "completion.resource_disposition",
                "completion has workers without terminal resource disposition: "
                + ", ".join(unresolved_v2_resources),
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

        if snapshot.get("kind") != "runtime-operation-convergence/v2":
            continue

        instruction = as_dict(worker.get("instruction"))
        completion = as_dict(worker.get("completion"))
        dispatch = as_dict(worker.get("dispatch"))
        terminal = as_dict(worker.get("terminal"))
        resource = as_dict(worker.get("resource"))

        if stage in {"input_submitted", "input_accepted"} and not instruction.get(
            "acknowledgementReceiptRef"
        ):
            findings.append(
                finding(
                    "worker.input_transport_without_task_ack",
                    f"{ref} has transport acceptance without worker Task acknowledgement",
                )
            )

        expected_digest = instruction.get("expectedDigest")
        acknowledged_digest = instruction.get("acknowledgedDigest")
        if expected_digest and acknowledged_digest and expected_digest != acknowledged_digest:
            findings.append(
                finding(
                    "worker.instruction_revision_mismatch",
                    f"{ref} acknowledged a different Task instruction digest",
                )
            )

        worker_done_state = completion.get("workerDoneState")
        dispatch_state = dispatch.get("state")
        allowed_values = {
            "completion.workerDoneState": ({"none", "accepted", "rejected", "unknown"}, worker_done_state),
            "dispatch.state": (
                {"pending", "active", "succeeded", "failed", "stopped", "inactive", "settled", "unknown"},
                dispatch_state,
            ),
            "terminal.presence": ({"present", "absent", "unknown"}, terminal.get("presence")),
            "resource.releaseOutcome": (
                {"not_attempted", "pending", "accepted", "rejected", "unknown"},
                resource.get("releaseOutcome"),
            ),
            "resource.finalDisposition": (
                {"unresolved", *FINAL_RESOURCE_DISPOSITIONS},
                resource.get("finalDisposition"),
            ),
        }
        for field, (allowed, value) in allowed_values.items():
            if value not in allowed:
                findings.append(
                    finding(
                        "worker.lifecycle_value_invalid",
                        f"{ref} {field} has unsupported value {value!r}",
                        "issue",
                    )
                )
        if worker_done_state == "rejected":
            findings.append(
                finding(
                    "worker.completion_delivery_rejected",
                    f"{ref} worker_done delivery was rejected",
                )
            )
        elif dispatch_state in TERMINAL_DISPATCH_STATES and worker_done_state != "accepted":
            findings.append(
                finding(
                    "dispatch.terminal_without_worker_completion",
                    f"{ref} Dispatch is terminal without accepted worker_done",
                )
            )
        if worker_done_state == "accepted" and not completion.get("workerDoneReceiptRef"):
            findings.append(
                finding(
                    "worker.completion_receipt_missing",
                    f"{ref} accepted worker_done without a receipt",
                )
            )
        if worker_done_state == "accepted" and completion.get("outputDelivered") is not True:
            findings.append(
                finding(
                    "worker.completion_without_output",
                    f"{ref} accepted worker_done without bounded output delivery",
                )
            )

        release_outcome = resource.get("releaseOutcome")
        final_disposition = resource.get("finalDisposition")
        release_attempted = resource.get("releaseAttempted")
        if (release_outcome == "not_attempted" and release_attempted is not False) or (
            release_outcome in {"pending", "accepted", "rejected"} and release_attempted is not True
        ):
            findings.append(
                finding(
                    "resource.release_attempt_inconsistent",
                    f"{ref} releaseAttempted does not match releaseOutcome {release_outcome!r}",
                )
            )
        release_reconciled_as_stale = (
            release_outcome == "rejected"
            and final_disposition == "stale_metadata"
            and resource.get("reconciliationRef")
            and resource.get("ownerRef")
            and resource.get("wakeConditionRef")
            and terminal.get("presence") == "absent"
            and dispatch_state in TERMINAL_DISPATCH_STATES
        )
        if release_outcome == "rejected" and not release_reconciled_as_stale:
            findings.append(
                finding(
                    "resource.release_rejected_after_stop",
                    f"{ref} release was rejected and remains unreconciled"
                    + (
                        f" ({resource.get('releaseRejectionCode')})"
                        if resource.get("releaseRejectionCode")
                        else ""
                    ),
                )
            )
        if (
            terminal.get("presence") == "absent"
            and release_outcome == "rejected"
            and final_disposition in {None, "unresolved"}
        ):
            findings.append(
                finding(
                    "resource.terminal_absent_but_row_retained",
                    f"{ref} terminal is absent while provider resource metadata remains unresolved",
                )
            )
        if final_disposition == "released" and release_outcome != "accepted":
            findings.append(
                finding(
                    "resource.disposition_inconsistent",
                    f"{ref} is marked released without an accepted release result",
                )
            )
        if release_outcome == "accepted" and not resource.get("releaseReceiptRef"):
            findings.append(
                finding(
                    "resource.release_receipt_missing",
                    f"{ref} accepted release without a receipt",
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
    lifecycle_codes = {
        "worker.input_transport_without_task_ack",
        "worker.instruction_revision_mismatch",
        "worker.completion_delivery_rejected",
        "worker.completion_receipt_missing",
        "worker.completion_without_output",
        "worker.lifecycle_value_invalid",
        "dispatch.terminal_without_worker_completion",
        "resource.release_rejected_after_stop",
        "resource.terminal_absent_but_row_retained",
        "resource.disposition_inconsistent",
        "resource.release_receipt_missing",
        "resource.release_attempt_inconsistent",
        "completion.resource_disposition",
    }
    if snapshot.get("kind") == "runtime-operation-convergence/v2" and any(
        any(f"[{code}]" in item.message for code in lifecycle_codes) for item in findings
    ):
        findings.append(
            finding(
                "operation.lifecycle_not_converged",
                "runtime lifecycle stages do not form one terminal-compatible operation",
            )
        )
    return findings


def json_report(snapshot_path: Path, findings: list[Finding], report_version: int) -> None:
    print(
        json.dumps(
            {
                "kind": f"runtime-operation-convergence-report/v{report_version}",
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
    parser.add_argument(
        "snapshot", type=Path, help="Normalized runtime-operation-convergence/v1 or v2 JSON."
    )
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
        report_version = 2 if snapshot.get("kind", "").endswith("/v2") else 1
        json_report(args.snapshot, findings, report_version)
    else:
        print_report(f"Runtime Operation Convergence: `{args.snapshot}`", findings)
    return exit_code(findings, args.strict)


if __name__ == "__main__":
    raise SystemExit(main())
