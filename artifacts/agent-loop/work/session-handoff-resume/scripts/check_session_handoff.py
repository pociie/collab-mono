#!/usr/bin/env python3
"""Report whether a sealed Resume Capsule may be resumed by a new session."""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


REQUIRED_CHECKS = (
    "capsule_digest",
    "acceptance_binding",
    "checkpoint_freshness",
    "canonical_projection_reconciled",
    "source_claims_released_or_transfer_authorized",
    "target_claims_reacquired",
    "external_control_plane_reconciled",
    "target_run_recorded",
)

REQUIRED_OPERATIONS = (
    "verify_capsule_digest",
    "revalidate_freshness",
    "reconcile_canonical_projection",
    "release_or_authorize_source_claims",
    "reacquire_target_claims",
    "reconcile_external_control_plane",
    "record_target_run_and_epoch",
    "resume_dispatch",
)


@dataclass(frozen=True)
class Finding:
    code: str
    message: str


@dataclass(frozen=True)
class Report:
    decision: str
    handoff_id: str
    capsule_digest: str
    source_session_ref: str
    target_session_ref: str
    findings: tuple[Finding, ...]


def require_object(value: Any, name: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError(f"{name} must be an object")
    return value


def require_array(value: Any, name: str) -> list[Any]:
    if not isinstance(value, list):
        raise ValueError(f"{name} must be an array")
    return value


def require_string(value: Any, name: str) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{name} must be a non-empty string")
    return value.strip()


def require_int(value: Any, name: str) -> int:
    if not isinstance(value, int) or isinstance(value, bool) or value < 0:
        raise ValueError(f"{name} must be a non-negative integer")
    return value


def require_version(record: dict[str, Any], name: str) -> None:
    if record.get("schemaVersion") != 1:
        raise ValueError(f"{name}.schemaVersion must equal 1")


def parse_time(value: Any, name: str) -> datetime:
    rendered = require_string(value, name)
    try:
        parsed = datetime.fromisoformat(rendered.replace("Z", "+00:00"))
    except ValueError as error:
        raise ValueError(f"{name} must be an ISO-8601 timestamp") from error
    if parsed.tzinfo is None:
        raise ValueError(f"{name} must include a timezone")
    return parsed.astimezone(timezone.utc)


def canonical_digest(record: dict[str, Any]) -> str:
    payload = json.dumps(record, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return f"sha256:{hashlib.sha256(payload.encode('utf-8')).hexdigest()}"


def load_json(path: str) -> dict[str, Any]:
    with Path(path).open(encoding="utf-8") as handle:
        return require_object(json.load(handle), path)


def ref_set(values: Any, name: str) -> set[str]:
    return {require_string(item, name) for item in require_array(values, name)}


def add(findings: list[Finding], code: str, message: str) -> None:
    findings.append(Finding(code, message))


def evaluate(
    capsule_value: dict[str, Any],
    acceptance_value: dict[str, Any],
    plan_value: dict[str, Any],
    *,
    evaluated_at: datetime | None = None,
) -> Report:
    capsule = require_object(capsule_value, "capsule")
    acceptance = require_object(acceptance_value, "acceptance")
    plan = require_object(plan_value, "plan")
    require_version(capsule, "capsule")
    require_version(acceptance, "acceptance")
    require_version(plan, "plan")

    handoff_id = require_string(capsule.get("handoffId"), "capsule.handoffId")
    state = require_string(capsule.get("state"), "capsule.state")
    if state not in {"sealed", "offered"}:
        raise ValueError("capsule.state must be sealed or offered")
    source = require_object(capsule.get("source"), "capsule.source")
    target = require_object(acceptance.get("target"), "acceptance.target")
    checkpoint = require_object(capsule.get("checkpoint"), "capsule.checkpoint")
    observed = require_object(acceptance.get("observed"), "acceptance.observed")
    freshness = require_object(capsule.get("freshness"), "capsule.freshness")

    source_session = require_string(source.get("sessionRef"), "capsule.source.sessionRef")
    target_session = require_string(target.get("sessionRef"), "acceptance.target.sessionRef")
    capsule_hash = canonical_digest(capsule)
    findings: list[Finding] = []
    blocked: set[str] = set()

    if acceptance.get("handoffId") != handoff_id or plan.get("handoffId") != handoff_id:
        add(findings, "handoff_binding_mismatch", "acceptance and plan must bind the capsule handoff id")
        blocked.add("acceptance")
    if acceptance.get("capsuleDigest") != capsule_hash or plan.get("capsuleDigest") != capsule_hash:
        add(findings, "capsule_digest_mismatch", "acceptance and plan must bind the canonical capsule digest")
        blocked.add("acceptance")
    if acceptance.get("state") != "accepted":
        codes = acceptance.get("rejectionCodes", [])
        add(findings, "capsule_not_accepted", f"target rejected or has not accepted the capsule: {codes}")
        blocked.add("acceptance")
    elif require_array(acceptance.get("rejectionCodes"), "acceptance.rejectionCodes"):
        add(findings, "accepted_with_rejection_codes", "an accepted capsule cannot contain rejection codes")
        blocked.add("acceptance")

    if source_session == target_session:
        add(findings, "target_session_not_distinct", "new-session handoff requires a distinct target session")
        blocked.add("acceptance")

    if target.get("workspaceRef") != source.get("workspaceRef"):
        add(findings, "workspace_mismatch", "target workspace differs from the sealed source workspace")
        blocked.add("freshness")
    if target.get("workspaceRef") != require_object(capsule.get("targetIntent"), "capsule.targetIntent").get("workspaceRef"):
        add(findings, "target_constraint_mismatch", "target workspace violates the sealed target intent")
        blocked.add("freshness")

    observed_pairs = (
        ("checkpointRef", checkpoint.get("checkpointRef")),
        ("canonicalEventOffset", checkpoint.get("canonicalEventOffset")),
        ("sessionRevision", checkpoint.get("sessionRevision")),
        ("projectionRevision", checkpoint.get("projectionRevision")),
        ("stateDigest", checkpoint.get("stateDigest")),
        ("sourceRevision", source.get("sourceRevision")),
        ("preconditionDigest", freshness.get("preconditionDigest")),
    )
    for key, expected in observed_pairs:
        if observed.get(key) != expected:
            add(findings, "freshness_mismatch", f"acceptance observed a different {key}")
            blocked.add("freshness")

    now = evaluated_at or datetime.now(timezone.utc)
    sealed_at = parse_time(freshness.get("sealedAt"), "capsule.freshness.sealedAt")
    expires_at = parse_time(freshness.get("expiresAt"), "capsule.freshness.expiresAt")
    plan_expires_at = parse_time(plan.get("expiresAt"), "plan.expiresAt")
    if expires_at <= sealed_at or now >= expires_at or now >= plan_expires_at:
        add(findings, "handoff_expired", "capsule or resume plan is outside its freshness window")
        blocked.add("freshness")

    source_epoch = require_int(source.get("recoveryEpoch"), "capsule.source.recoveryEpoch")
    target_epoch = require_int(target.get("recoveryEpoch"), "acceptance.target.recoveryEpoch")
    plan_epoch = require_int(plan.get("targetRecoveryEpoch"), "plan.targetRecoveryEpoch")
    if target_epoch <= source_epoch or plan_epoch != target_epoch:
        add(findings, "recovery_epoch_invalid", "target recovery epoch must be newer and match the resume plan")
        blocked.add("plan")
    if plan.get("targetSessionRef") != target_session or plan.get("targetRunRef") != target.get("runRef"):
        add(findings, "target_binding_mismatch", "resume plan target must match the accepting session and run")
        blocked.add("plan")

    claims = require_array(capsule.get("ownershipClaims"), "capsule.ownershipClaims")
    claim_refs: set[str] = set()
    for index, raw_claim in enumerate(claims):
        claim = require_object(raw_claim, f"capsule.ownershipClaims[{index}]")
        claim_ref = require_string(claim.get("claimRef"), f"capsule.ownershipClaims[{index}].claimRef")
        if claim_ref in claim_refs:
            add(findings, "duplicate_claim", f"claim {claim_ref} appears more than once")
            blocked.add("ownership")
        claim_refs.add(claim_ref)
        require_string(claim.get("resourceRef"), f"capsule.ownershipClaims[{index}].resourceRef")
        if claim.get("disposition") not in {
            "release_on_acceptance",
            "transfer_on_acceptance",
            "target_reacquire",
        }:
            raise ValueError(f"capsule.ownershipClaims[{index}].disposition is invalid")
    accepted_claims = ref_set(acceptance.get("acceptedClaimRefs"), "acceptance.acceptedClaimRefs")
    if accepted_claims != claim_refs:
        add(findings, "claim_acceptance_incomplete", "target must atomically accept every sealed claim disposition")
        blocked.add("ownership")

    human_gates = ref_set(capsule.get("humanGateRefs"), "capsule.humanGateRefs")
    resolved_gates = ref_set(acceptance.get("resolvedHumanGateRefs"), "acceptance.resolvedHumanGateRefs")
    unresolved_gates = ref_set(plan.get("unresolvedHumanGateRefs"), "plan.unresolvedHumanGateRefs")
    if not human_gates.issubset(resolved_gates) or unresolved_gates:
        add(findings, "human_gate_unresolved", "all sealed human gates must be resolved before resume")
        blocked.add("plan")

    for index, raw_evidence in enumerate(
        require_array(capsule.get("contentEvidenceRefs"), "capsule.contentEvidenceRefs")
    ):
        evidence = require_object(raw_evidence, f"capsule.contentEvidenceRefs[{index}]")
        availability = require_string(
            evidence.get("availability"), f"capsule.contentEvidenceRefs[{index}].availability"
        )
        has_ref = isinstance(evidence.get("contentRef"), str) and bool(evidence.get("contentRef", "").strip())
        has_digest = isinstance(evidence.get("contentDigest"), str) and bool(
            evidence.get("contentDigest", "").strip()
        )
        if availability == "captured" and not (has_ref and has_digest):
            add(findings, "captured_content_missing_ref", "captured content requires an immutable ref and digest")
            blocked.add("evidence")
        if availability != "captured" and (has_ref or has_digest):
            add(findings, "unavailable_content_has_ref", "non-captured content must not fabricate a content ref")
            blocked.add("evidence")

    for index, raw_external in enumerate(
        require_array(capsule.get("externalControlPlaneRefs"), "capsule.externalControlPlaneRefs")
    ):
        external = require_object(raw_external, f"capsule.externalControlPlaneRefs[{index}]")
        if external.get("authoritative") is not False:
            add(findings, "external_ref_claims_authority", "provider and control-plane refs must be non-authoritative")
            blocked.add("lifecycle")

    checks = require_array(plan.get("readinessChecks"), "plan.readinessChecks")
    check_map: dict[str, dict[str, Any]] = {}
    for index, raw_check in enumerate(checks):
        check = require_object(raw_check, f"plan.readinessChecks[{index}]")
        code = require_string(check.get("code"), f"plan.readinessChecks[{index}].code")
        if code in check_map:
            add(findings, "duplicate_readiness_check", f"readiness check {code} appears more than once")
            blocked.add("plan")
        check_map[code] = check
    missing_checks = set(REQUIRED_CHECKS) - set(check_map)
    failed_checks = sorted(
        code for code in REQUIRED_CHECKS if code in check_map and check_map[code].get("status") != "passed"
    )
    empty_check_evidence = sorted(
        code
        for code in REQUIRED_CHECKS
        if code in check_map and not require_array(check_map[code].get("evidenceRefs"), f"check {code}.evidenceRefs")
    )
    if missing_checks or failed_checks or empty_check_evidence:
        add(
            findings,
            "readiness_incomplete",
            f"missing={sorted(missing_checks)}, not_passed={failed_checks}, missing_evidence={empty_check_evidence}",
        )
        blocked.add("lifecycle")

    operations = require_array(plan.get("operations"), "plan.operations")
    observed_kinds: list[str] = []
    operation_problem = False
    for index, raw_operation in enumerate(operations):
        operation = require_object(raw_operation, f"plan.operations[{index}]")
        observed_kinds.append(require_string(operation.get("kind"), f"plan.operations[{index}].kind"))
        if operation.get("sequence") != index + 1 or operation.get("status") != "passed":
            operation_problem = True
        if not require_array(operation.get("receiptRefs"), f"plan.operations[{index}].receiptRefs"):
            operation_problem = True
    if tuple(observed_kinds) != REQUIRED_OPERATIONS or operation_problem:
        add(findings, "operation_sequence_incomplete", "all ordered operations require passing durable receipts")
        blocked.add("lifecycle")

    work = require_object(capsule.get("work"), "capsule.work")
    settled_tasks = ref_set(work.get("settledTaskRefs"), "capsule.work.settledTaskRefs")
    pending_attempts = require_array(work.get("pendingAttempts"), "capsule.work.pendingAttempts")
    pending_by_task: dict[str, str] = {}
    for index, raw_attempt in enumerate(pending_attempts):
        attempt = require_object(raw_attempt, f"capsule.work.pendingAttempts[{index}]")
        task_ref = require_string(attempt.get("taskRef"), f"capsule.work.pendingAttempts[{index}].taskRef")
        attempt_ref = require_string(attempt.get("attemptRef"), f"capsule.work.pendingAttempts[{index}].attemptRef")
        if task_ref in settled_tasks or task_ref in pending_by_task:
            add(findings, "pending_lineage_invalid", f"task {task_ref} is settled or duplicated")
            blocked.add("retry")
        pending_by_task[task_ref] = attempt_ref

    retry_attempts = require_array(plan.get("retryAttempts"), "plan.retryAttempts")
    retry_tasks: set[str] = set()
    for index, raw_retry in enumerate(retry_attempts):
        retry = require_object(raw_retry, f"plan.retryAttempts[{index}]")
        task_ref = require_string(retry.get("taskRef"), f"plan.retryAttempts[{index}].taskRef")
        retry_of = require_string(retry.get("retryOfAttemptRef"), f"plan.retryAttempts[{index}].retryOfAttemptRef")
        target_attempt = require_string(retry.get("targetAttemptRef"), f"plan.retryAttempts[{index}].targetAttemptRef")
        if (
            task_ref in retry_tasks
            or task_ref not in pending_by_task
            or pending_by_task.get(task_ref) != retry_of
            or target_attempt == retry_of
            or task_ref in settled_tasks
        ):
            add(findings, "retry_lineage_invalid", f"retry lineage for task {task_ref} is not a fresh successor")
            blocked.add("retry")
        retry_tasks.add(task_ref)

    retryable_tasks = {
        require_string(item.get("taskRef"), "pending taskRef")
        for item in pending_attempts
        if require_object(item, "pending attempt").get("outcomeState") in {"failed_retryable", "blocked"}
    }
    if not retryable_tasks.issubset(retry_tasks):
        add(findings, "retry_lineage_missing", "every retryable or blocked attempt requires one successor attempt")
        blocked.add("retry")

    if plan.get("state") != "ready":
        add(findings, "resume_plan_not_ready", "resume plan state is not ready")
        blocked.add("plan")

    if not blocked:
        add(findings, "ready", "exact acceptance, ownership, freshness, lifecycle, and retry gates passed")
        decision = "ready_to_resume"
    else:
        priority = ("acceptance", "freshness", "ownership", "lifecycle", "retry", "evidence", "plan")
        decision = f"blocked_{next(item for item in priority if item in blocked)}"

    return Report(decision, handoff_id, capsule_hash, source_session, target_session, tuple(findings))


def print_markdown(report: Report) -> None:
    print("# Session Handoff Resume Check")
    print()
    print(f"- decision: `{report.decision}`")
    print(f"- handoff_id: `{report.handoff_id}`")
    print(f"- capsule_digest: `{report.capsule_digest}`")
    print(f"- source_session: `{report.source_session_ref}`")
    print(f"- target_session: `{report.target_session_ref}`")
    print()
    print("## Findings")
    for finding in report.findings:
        print(f"- `{finding.code}`: {finding.message}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--capsule", required=True)
    parser.add_argument("--acceptance")
    parser.add_argument("--plan")
    parser.add_argument(
        "--digest-only",
        action="store_true",
        help="print the canonical capsule digest before an acceptance exists",
    )
    parser.add_argument("--at", help="ISO-8601 evaluation time; defaults to now")
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    args = parser.parse_args()
    try:
        capsule = load_json(args.capsule)
        if args.digest_only:
            print(canonical_digest(capsule))
            return 0
        if not args.acceptance or not args.plan:
            parser.error("--acceptance and --plan are required unless --digest-only is used")
        evaluated_at = parse_time(args.at, "--at") if args.at else None
        report = evaluate(
            capsule,
            load_json(args.acceptance),
            load_json(args.plan),
            evaluated_at=evaluated_at,
        )
    except (OSError, json.JSONDecodeError, ValueError) as error:
        print(f"error: {error}", file=sys.stderr)
        return 1

    if args.format == "json":
        print(json.dumps(asdict(report), ensure_ascii=False, indent=2))
    else:
        print_markdown(report)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
