#!/usr/bin/env python3
"""Report whether a proposed repository assignment may use a shared worktree."""

from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
from dataclasses import asdict, dataclass
from pathlib import Path, PurePosixPath
from typing import Any


DENY_DECISIONS = {"deny_config", "deny_lifecycle", "deny_overlap", "deny_backpressure", "deny_retry"}
REQUIRED_DEPENDENCIES = {"accepted_revalidation", "scoped_integration"}
ALLOWED_MODES = {
    "isolated_child_required",
    "shared_read_only",
    "shared_single_writer",
    "shared_disjoint_writers",
}


@dataclass(frozen=True)
class Finding:
    code: str
    message: str


@dataclass(frozen=True)
class GitBaseline:
    repo_root: str
    worktree_path: str
    head: str
    dirty_paths: tuple[str, ...]
    dirty_digest: str


@dataclass(frozen=True)
class Report:
    decision: str
    findings: tuple[Finding, ...]
    baseline: GitBaseline
    assignment_id: str
    collaboration_mode: str
    execution_surface: str


def run_git(repo: Path, *args: str) -> str:
    result = subprocess.run(
        ["git", *args],
        cwd=repo,
        check=False,
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        raise ValueError(result.stderr.strip() or f"git {' '.join(args)} failed")
    return result.stdout


def normalize_path(value: str) -> str:
    candidate = value.strip().replace("\\", "/")
    if not candidate or candidate.startswith("/"):
        raise ValueError(f"path must be repository-relative: {value!r}")
    if any(token in candidate for token in "*?[]{}"):
        raise ValueError(f"write path must be exact, not a glob: {value!r}")
    normalized = PurePosixPath(candidate)
    if ".." in normalized.parts:
        raise ValueError(f"write path escapes the repository: {value!r}")
    rendered = normalized.as_posix().removeprefix("./").rstrip("/")
    if not rendered or rendered == ".":
        raise ValueError(f"write path must not be the repository root: {value!r}")
    return rendered


def paths_overlap(left: str, right: str) -> bool:
    return left == right or left.startswith(f"{right}/") or right.startswith(f"{left}/")


def collect_baseline(repo: Path) -> GitBaseline:
    root = Path(run_git(repo, "rev-parse", "--show-toplevel").strip()).resolve()
    head = run_git(root, "rev-parse", "HEAD").strip()
    status = run_git(root, "-c", "core.quotepath=false", "status", "--short", "--untracked-files=all")
    dirty_paths: list[str] = []
    for line in status.splitlines():
        if len(line) < 4:
            continue
        path = line[3:]
        if " -> " in path:
            path = path.split(" -> ", 1)[1]
        dirty_paths.append(normalize_path(path.strip('"')))
    ordered = tuple(sorted(set(dirty_paths)))
    digest = hashlib.sha256("\0".join(ordered).encode("utf-8")).hexdigest()
    return GitBaseline(str(root), str(repo.resolve()), head, ordered, digest)


def require_object(value: Any, name: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError(f"{name} must be an object")
    return value


def require_nonempty_string(value: Any, name: str) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{name} must be a non-empty string")
    return value.strip()


def require_count(value: Any, name: str, minimum: int = 0) -> int:
    if not isinstance(value, int) or isinstance(value, bool) or value < minimum:
        raise ValueError(f"{name} must be an integer >= {minimum}")
    return value


def require_paths(value: Any, name: str) -> tuple[str, ...]:
    if not isinstance(value, list):
        raise ValueError(f"{name} must be an array")
    return tuple(sorted({normalize_path(require_nonempty_string(item, name)) for item in value}))


def load_input(path: str) -> dict[str, Any]:
    if path == "-":
        value = json.load(sys.stdin)
    else:
        with Path(path).open(encoding="utf-8") as handle:
            value = json.load(handle)
    return require_object(value, "input")


def add(findings: list[Finding], code: str, message: str) -> None:
    findings.append(Finding(code, message))


def evaluate(data: dict[str, Any], baseline: GitBaseline) -> Report:
    if data.get("schemaVersion") != 1:
        raise ValueError("schemaVersion must equal 1")

    proposed = require_object(data.get("proposedAssignment"), "proposedAssignment")
    runtime = require_object(data.get("runtime"), "runtime")
    gates = require_object(data.get("gates"), "gates")
    active = data.get("activeAssignments")
    if not isinstance(active, list):
        raise ValueError("activeAssignments must be an array")

    assignment_id = require_nonempty_string(proposed.get("id"), "proposedAssignment.id")
    access = require_nonempty_string(proposed.get("access"), "proposedAssignment.access")
    if access not in {"read_only", "writer"}:
        raise ValueError("proposedAssignment.access must be read_only or writer")
    mode = require_nonempty_string(proposed.get("collaborationMode"), "proposedAssignment.collaborationMode")
    if mode not in ALLOWED_MODES:
        raise ValueError(f"unsupported collaboration mode: {mode}")
    execution_surface = require_nonempty_string(proposed.get("executionSurface"), "proposedAssignment.executionSurface")
    if execution_surface not in {"current_worktree", "new_child"}:
        raise ValueError("executionSurface must be current_worktree or new_child")
    worktree_id = require_nonempty_string(proposed.get("worktreeId"), "proposedAssignment.worktreeId")
    write_paths = require_paths(proposed.get("writePaths"), "proposedAssignment.writePaths")
    retry_count = require_count(proposed.get("retryCount"), "proposedAssignment.retryCount")
    retry_limit = require_count(proposed.get("retryLimit"), "proposedAssignment.retryLimit", minimum=1)
    if retry_limit > 2:
        raise ValueError("proposedAssignment.retryLimit must be <= 2")

    findings: list[Finding] = []
    decisions: set[str] = set()

    if access == "read_only":
        if write_paths:
            add(findings, "read_only_has_write_paths", "read-only assignment declares write paths")
            decisions.add("deny_config")
        elif mode != "shared_read_only":
            add(findings, "read_only_mode_mismatch", "read-only assignment must use shared_read_only")
            decisions.add("deny_config")
        else:
            add(findings, "read_only_allowed", "read-only inspection does not mutate the worktree")
            decisions.add("allow_read_only")
    else:
        if not write_paths:
            add(findings, "writer_without_paths", "writer must declare at least one exact write path")
            decisions.add("deny_config")
        if mode == "shared_read_only":
            add(findings, "writer_mode_mismatch", "writer cannot use shared_read_only")
            decisions.add("deny_config")

        expected_head = data.get("expectedHead")
        if expected_head is not None:
            expected = require_nonempty_string(expected_head, "expectedHead")
            if len(expected) < 40 or any(character not in "0123456789abcdef" for character in expected):
                raise ValueError("expectedHead must be a full lowercase hexadecimal commit id")
            if baseline.head != expected:
                add(findings, "stale_baseline_head", f"expected {expected}, observed {baseline.head}")
                decisions.add("require_isolated_child")

        consumer_count = require_count(runtime.get("canonicalConsumerCount"), "runtime.canonicalConsumerCount")
        unresolved_events = require_count(runtime.get("unresolvedLifecycleEvents"), "runtime.unresolvedLifecycleEvents")
        pending_reviews = require_count(runtime.get("pendingReviews"), "runtime.pendingReviews")
        review_capacity = require_count(runtime.get("reviewCapacity"), "runtime.reviewCapacity", minimum=1)
        pending_integrations = require_count(runtime.get("pendingIntegrations"), "runtime.pendingIntegrations")
        integration_capacity = require_count(runtime.get("integrationCapacity"), "runtime.integrationCapacity", minimum=1)

        if consumer_count != 1:
            add(findings, "canonical_consumer_count", f"expected one canonical consumer, observed {consumer_count}")
            decisions.add("deny_lifecycle")
        if unresolved_events:
            add(findings, "unresolved_lifecycle_events", f"{unresolved_events} lifecycle event(s) require reconciliation")
            decisions.add("deny_lifecycle")
        if pending_reviews >= review_capacity or pending_integrations >= integration_capacity:
            add(
                findings,
                "review_integration_backpressure",
                "review or integration queue is at capacity",
            )
            decisions.add("deny_backpressure")

        reviewer = require_nonempty_string(gates.get("independentReviewerId"), "gates.independentReviewerId")
        integration_owner = require_nonempty_string(gates.get("integrationOwnerId"), "gates.integrationOwnerId")
        dependencies = gates.get("nextPhaseDependsOn")
        if not isinstance(dependencies, list) or not all(isinstance(item, str) for item in dependencies):
            raise ValueError("gates.nextPhaseDependsOn must be an array of strings")
        missing_dependencies = REQUIRED_DEPENDENCIES - set(dependencies)
        if reviewer == integration_owner:
            add(findings, "reviewer_not_independent", "reviewer and integration owner must be different")
            decisions.add("deny_config")
        if missing_dependencies:
            add(findings, "next_phase_gate_incomplete", f"missing dependencies: {', '.join(sorted(missing_dependencies))}")
            decisions.add("deny_config")

        if retry_count >= retry_limit:
            add(findings, "failure_fingerprint_retry_exhausted", f"retry count {retry_count} reached limit {retry_limit}")
            decisions.add("deny_retry")

        for index, raw_assignment in enumerate(active):
            assignment = require_object(raw_assignment, f"activeAssignments[{index}]")
            other_id = require_nonempty_string(assignment.get("id"), f"activeAssignments[{index}].id")
            other_access = require_nonempty_string(assignment.get("access"), f"activeAssignments[{index}].access")
            other_worktree = require_nonempty_string(assignment.get("worktreeId"), f"activeAssignments[{index}].worktreeId")
            other_paths = require_paths(assignment.get("writePaths"), f"activeAssignments[{index}].writePaths")
            if other_access not in {"read_only", "writer"}:
                raise ValueError(f"activeAssignments[{index}].access must be read_only or writer")
            if other_id == assignment_id or other_access == "read_only" or other_worktree != worktree_id:
                continue
            collisions = sorted({left for left in write_paths for right in other_paths if paths_overlap(left, right)})
            if collisions:
                add(findings, "active_write_claim_overlap", f"assignment {other_id} overlaps: {', '.join(collisions)}")
                decisions.add("deny_overlap")

        if execution_surface == "current_worktree":
            dirty_collisions = sorted(
                {claimed for claimed in write_paths for dirty in baseline.dirty_paths if paths_overlap(claimed, dirty)}
            )
            if dirty_collisions:
                add(findings, "dirty_write_path_overlap", f"dirty paths overlap claims: {', '.join(dirty_collisions)}")
                decisions.add("deny_overlap")
            elif baseline.dirty_paths and mode != "isolated_child_required":
                add(findings, "unrelated_dirty_checkout", f"checkout has {len(baseline.dirty_paths)} dirty path(s)")
                decisions.add("require_isolated_child")

        if execution_surface == "new_child":
            add(findings, "new_child_selected", "create and bind a child worktree before dispatch")
            decisions.add("require_isolated_child")
        elif mode == "isolated_child_required" and not baseline.dirty_paths:
            add(findings, "isolated_child_ready", "current checkout is a clean isolated assignment surface")
            decisions.add("allow_isolated_writer")
        elif mode == "shared_single_writer" and not baseline.dirty_paths:
            add(findings, "single_writer_ready", "clean checkout is eligible for one bounded writer")
            decisions.add("allow_single_writer")
        elif mode == "shared_disjoint_writers" and not baseline.dirty_paths:
            writer_count = 1 + sum(
                1
                for item in active
                if isinstance(item, dict)
                and item.get("access") == "writer"
                and item.get("worktreeId") == worktree_id
                and item.get("id") != assignment_id
            )
            if writer_count > 2:
                add(findings, "shared_writer_limit", f"shared writer count {writer_count} exceeds limit 2")
                decisions.add("deny_backpressure")
            else:
                add(findings, "disjoint_writer_ready", "clean checkout and explicit claims satisfy the exceptional mode")
                decisions.add("allow_single_writer")

    priority = [
        "deny_retry",
        "deny_lifecycle",
        "deny_overlap",
        "deny_backpressure",
        "deny_config",
        "require_isolated_child",
        "allow_isolated_writer",
        "allow_single_writer",
        "allow_read_only",
    ]
    decision = next((item for item in priority if item in decisions), "deny_config")
    return Report(decision, tuple(findings), baseline, assignment_id, mode, execution_surface)


def print_markdown(report: Report) -> None:
    print("# Shared Worktree Preflight")
    print()
    print(f"- decision: `{report.decision}`")
    print(f"- assignment: `{report.assignment_id}`")
    print(f"- collaboration_mode: `{report.collaboration_mode}`")
    print(f"- execution_surface: `{report.execution_surface}`")
    print(f"- head: `{report.baseline.head}`")
    print(f"- worktree: `{report.baseline.worktree_path}`")
    print(f"- dirty_paths: `{len(report.baseline.dirty_paths)}`")
    print(f"- dirty_digest: `{report.baseline.dirty_digest}`")
    print()
    print("## Findings")
    for finding in report.findings:
        print(f"- `{finding.code}`: {finding.message}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo-root", type=Path, default=Path.cwd())
    parser.add_argument("--input", required=True, help="JSON file path or - for stdin")
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    args = parser.parse_args()

    try:
        baseline = collect_baseline(args.repo_root)
        report = evaluate(load_input(args.input), baseline)
    except (OSError, ValueError, json.JSONDecodeError) as error:
        print(f"shared-worktree preflight input error: {error}", file=sys.stderr)
        return 2

    if args.format == "json":
        print(json.dumps(asdict(report), ensure_ascii=False, indent=2))
    else:
        print_markdown(report)
    return 1 if report.decision in DENY_DECISIONS else 0


if __name__ == "__main__":
    raise SystemExit(main())
