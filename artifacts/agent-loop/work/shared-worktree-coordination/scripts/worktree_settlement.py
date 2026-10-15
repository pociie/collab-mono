#!/usr/bin/env python3
"""Report whether work may continue, move to a child, recover, or retire."""

from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
from dataclasses import asdict, dataclass, replace
from pathlib import Path, PurePosixPath
from typing import Any


OPERATIONS = {
    "assess_writer",
    "resume",
    "settle_interruption",
    "change_ref",
    "integrate",
    "retire",
    "abandon",
}
ACTIVE_ASSIGNMENT_STATES = {"active", "paused", "interrupted", "unknown"}
WORKSPACE_STATES = {"todo", "in-progress", "in-review", "completed", "unknown"}
COMMENT_STATES = {"fresh", "stale", "unknown"}
CHECKPOINT_STATES = {"none", "fresh", "stale", "rejected"}
CANONICAL_STATES = {
    "active",
    "paused",
    "blocked",
    "completed",
    "superseded",
    "abandoned",
    "missing",
    "unknown",
}
EXTERNAL_STATES = {"active", "completed", "interrupted", "missing", "unknown"}
PROJECTION_STATES = {"fresh", "stale", "diverged", "unknown"}
EXTERNAL_EFFECT_STATES = {"none", "settled", "pending", "unknown"}
CONTRIBUTION_STATES = {
    "none",
    "working",
    "committed_unreviewed",
    "review_accepted",
    "integration_ready",
    "integrated",
    "superseded",
    "orphaned_contribution",
    "abandoned_preserved",
}
SETTLED_CONTRIBUTION_STATES = {
    "none",
    "integrated",
    "superseded",
    "abandoned_preserved",
}
TOOL_EFFECT_CLASSES = {
    "read_only",
    "path_scoped_write",
    "generated_scoped_write",
    "git_index_write",
    "git_ref_write",
    "workspace_global_write",
    "external_effect",
}
SERIALIZED_TOOL_EFFECT_CLASSES = {
    "git_index_write",
    "git_ref_write",
    "workspace_global_write",
}
PROBLEM_FINGERPRINTS = {
    "worktree.comment_git_state_drift",
    "worktree.read_only_mutation_detected",
    "worktree.terminal_lifecycle_divergence",
    "worktree.unknown_dirty_owner",
    "worktree.stale_checkpoint",
    "worktree.target_drift",
    "worktree.duplicate_retained_contribution",
    "worktree.task_resource_leak",
    "worktree.generated_output_provenance_gap",
}
CHILD_REASON_CODES = {
    "concurrent_writer_isolation", "different_accepted_git_base", "broad_or_destructive_tooling",
    "immutable_checkpoint_recovery", "long_running_availability", "serialized_semantic_conflict",
}


@dataclass(frozen=True)
class Finding:
    code: str
    message: str


@dataclass(frozen=True)
class GitSnapshot:
    repository_root: str
    worktree_path: str
    head: str
    tree: str
    staged_paths: tuple[str, ...]
    unstaged_paths: tuple[str, ...]
    conflicted_paths: tuple[str, ...]
    untracked_paths: tuple[str, ...]
    dirty_paths: tuple[str, ...]
    dirty_digest: str


@dataclass(frozen=True)
class Report:
    decision: str
    next_action: str
    operation: str
    assignment_id: str
    worktree_id: str
    snapshot: GitSnapshot
    findings: tuple[Finding, ...]
    improvement_signals: tuple[str, ...]


def run_git_bytes(repo: Path, *args: str) -> bytes:
    result = subprocess.run(
        ["git", *args],
        cwd=repo,
        check=False,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    if result.returncode != 0:
        raise ValueError(result.stderr.decode("utf-8", "replace").strip() or "git command failed")
    return result.stdout


def run_git(repo: Path, *args: str) -> str:
    return run_git_bytes(repo, *args).decode("utf-8", "strict").strip()


def normalize_path(value: str) -> str:
    candidate = value.strip().replace("\\", "/")
    if not candidate or candidate.startswith("/"):
        raise ValueError(f"path must be repository-relative: {value!r}")
    if any(token in candidate for token in "*?[]{}"):
        raise ValueError(f"path must be exact, not a glob: {value!r}")
    normalized = PurePosixPath(candidate)
    if ".." in normalized.parts:
        raise ValueError(f"path escapes the repository: {value!r}")
    rendered = normalized.as_posix().removeprefix("./").rstrip("/")
    if not rendered or rendered == ".":
        raise ValueError("path must not be the repository root")
    return rendered


def paths_overlap(left: str, right: str) -> bool:
    return left == right or left.startswith(f"{right}/") or right.startswith(f"{left}/")


def collect_snapshot(repo: Path) -> GitSnapshot:
    root = Path(run_git(repo, "rev-parse", "--show-toplevel")).resolve()
    head = run_git(root, "rev-parse", "HEAD")
    tree = run_git(root, "rev-parse", "HEAD^{tree}")
    raw_status = run_git_bytes(root, "status", "--porcelain=v1", "-z", "--untracked-files=all")
    records = raw_status.split(b"\0")
    staged: set[str] = set()
    unstaged: set[str] = set()
    conflicted: set[str] = set()
    untracked: set[str] = set()
    index = 0
    conflict_codes = {"DD", "AU", "UD", "UA", "DU", "AA", "UU"}

    while index < len(records):
        record = records[index]
        index += 1
        if len(record) < 4:
            continue
        code = record[:2].decode("ascii", "strict")
        paths = [normalize_path(record[3:].decode("utf-8", "surrogateescape"))]
        if code[0] in "RC" or code[1] in "RC":
            if index >= len(records) or not records[index]:
                raise ValueError("git status returned an incomplete rename or copy record")
            paths.append(normalize_path(records[index].decode("utf-8", "surrogateescape")))
            index += 1
        if code == "??":
            untracked.update(paths)
            continue
        if code in conflict_codes:
            conflicted.update(paths)
        if code[0] not in {" ", "?"}:
            staged.update(paths)
        if code[1] not in {" ", "?"}:
            unstaged.update(paths)

    dirty = tuple(sorted(staged | unstaged | conflicted | untracked))
    return GitSnapshot(
        repository_root=str(root),
        worktree_path=str(repo.resolve()),
        head=head,
        tree=tree,
        staged_paths=tuple(sorted(staged)),
        unstaged_paths=tuple(sorted(unstaged)),
        conflicted_paths=tuple(sorted(conflicted)),
        untracked_paths=tuple(sorted(untracked)),
        dirty_paths=dirty,
        dirty_digest=hashlib.sha256(raw_status).hexdigest(),
    )


def require_object(value: Any, name: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError(f"{name} must be an object")
    return value


def require_string(value: Any, name: str) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{name} must be a non-empty string")
    return value.strip()


def require_bool(value: Any, name: str) -> bool:
    if not isinstance(value, bool):
        raise ValueError(f"{name} must be a boolean")
    return value


def require_enum(value: Any, name: str, allowed: set[str]) -> str:
    result = require_string(value, name)
    if result not in allowed:
        raise ValueError(f"{name} must be one of: {', '.join(sorted(allowed))}")
    return result


def require_count(value: Any, name: str) -> int:
    if not isinstance(value, int) or isinstance(value, bool) or value < 0:
        raise ValueError(f"{name} must be an integer >= 0")
    return value


def require_commit(value: Any, name: str) -> str:
    result = require_string(value, name)
    if len(result) < 40 or len(result) > 64 or any(char not in "0123456789abcdef" for char in result):
        raise ValueError(f"{name} must be a full lowercase hexadecimal commit id")
    return result


def require_digest(value: Any, name: str) -> str:
    result = require_string(value, name)
    if len(result) != 64 or any(char not in "0123456789abcdef" for char in result):
        raise ValueError(f"{name} must be a lowercase sha256 digest")
    return result


def require_paths(value: Any, name: str) -> tuple[str, ...]:
    if not isinstance(value, list):
        raise ValueError(f"{name} must be an array")
    return tuple(sorted({normalize_path(require_string(item, name)) for item in value}))


def require_domains(value: Any, name: str) -> tuple[str, ...]:
    if not isinstance(value, list):
        raise ValueError(f"{name} must be an array")
    result = tuple(sorted({require_string(item, name) for item in value}))
    allowed = set("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789._:/-")
    if any(not item[0].isalnum() or any(char not in allowed for char in item) for item in result):
        raise ValueError(f"{name} contains an invalid semantic conflict domain")
    return result


def require_generated_effects(value: Any) -> tuple[dict[str, Any], ...]:
    if not isinstance(value, list):
        raise ValueError("resources.generatedEffects must be an array")
    effects: list[dict[str, Any]] = []
    seen: set[str] = set()
    for index, raw_effect in enumerate(value):
        name = f"resources.generatedEffects[{index}]"
        effect = require_object(raw_effect, name)
        effect_id = require_string(effect.get("id"), f"{name}.id")
        if effect_id in seen:
            raise ValueError(f"duplicate generated effect id: {effect_id}")
        seen.add(effect_id)
        producer_assignment_id = require_string(
            effect.get("producerAssignmentId"),
            f"{name}.producerAssignmentId",
        )
        producer_command = require_string(effect.get("producerCommand"), f"{name}.producerCommand")
        source_ref = require_commit(effect.get("sourceRef"), f"{name}.sourceRef")
        path_roots = require_paths(effect.get("pathRoots"), f"{name}.pathRoots")
        if not path_roots:
            raise ValueError(f"{name}.pathRoots must be non-empty")
        ignore_policy = require_enum(
            effect.get("ignorePolicy"),
            f"{name}.ignorePolicy",
            {"ignored", "tracked", "unknown"},
        )
        reproducibility = require_enum(
            effect.get("reproducibility"),
            f"{name}.reproducibility",
            {"reproducible", "non_reproducible", "unknown"},
        )
        settlement_policy = require_enum(
            effect.get("settlementPolicy"),
            f"{name}.settlementPolicy",
            {"remove_before_ref_change", "retain_with_checkpoint", "commit_as_source", "unknown"},
        )
        state = require_enum(
            effect.get("state"),
            f"{name}.state",
            {"planned", "present", "settled", "unknown"},
        )
        evidence_refs_raw = effect.get("evidenceRefs")
        if not isinstance(evidence_refs_raw, list) or not evidence_refs_raw:
            raise ValueError(f"{name}.evidenceRefs must be a non-empty array")
        evidence_refs = tuple(sorted({require_string(item, f"{name}.evidenceRefs") for item in evidence_refs_raw}))
        effects.append({
            "id": effect_id,
            "producerAssignmentId": producer_assignment_id,
            "producerCommand": producer_command,
            "sourceRef": source_ref,
            "pathRoots": path_roots,
            "ignorePolicy": ignore_policy,
            "reproducibility": reproducibility,
            "settlementPolicy": settlement_policy,
            "state": state,
            "evidenceRefs": evidence_refs,
        })
    return tuple(effects)


def generated_effect_findings(
    effects: tuple[dict[str, Any], ...],
    snapshot: GitSnapshot,
) -> tuple[list[Finding], set[str]]:
    findings: list[Finding] = []
    improvements: set[str] = set()
    for effect in effects:
        unknown_policy = (
            effect["ignorePolicy"] == "unknown"
            or effect["reproducibility"] == "unknown"
            or effect["settlementPolicy"] == "unknown"
            or effect["state"] == "unknown"
        )
        if unknown_policy:
            improvements.add("worktree.generated_output_provenance_gap")
            findings.append(Finding(
                "generated_output_provenance_gap",
                f"generated effect {effect['id']} lacks complete producer, ownership, or settlement evidence",
            ))
        if effect["state"] == "present" and effect["sourceRef"] != snapshot.head:
            improvements.add("worktree.generated_output_provenance_gap")
            findings.append(Finding(
                "generated_output_source_drift",
                f"generated effect {effect['id']} was produced at a different source ref",
            ))
    return findings, improvements


def decision_report(
    decision: str,
    next_action: str,
    operation: str,
    assignment_id: str,
    worktree_id: str,
    snapshot: GitSnapshot,
    findings: list[Finding],
    improvements: set[str],
) -> Report:
    return Report(
        decision=decision,
        next_action=next_action,
        operation=operation,
        assignment_id=assignment_id,
        worktree_id=worktree_id,
        snapshot=snapshot,
        findings=tuple(findings),
        improvement_signals=tuple(sorted(improvements)),
    )


def _evaluate_v1(data: dict[str, Any], snapshot: GitSnapshot) -> Report:
    if data.get("schemaVersion") != 1:
        raise ValueError("schemaVersion must be 1")
    operation = require_string(data.get("operation"), "operation")
    if operation not in OPERATIONS:
        raise ValueError(f"unsupported operation: {operation}")

    expected_head = require_commit(data.get("expectedHead"), "expectedHead")
    expected_dirty_digest = require_digest(data.get("expectedDirtyDigest"), "expectedDirtyDigest")
    repository = require_object(data.get("repository"), "repository")
    require_string(repository.get("id"), "repository.id")
    require_string(repository.get("integrationTargetRef"), "repository.integrationTargetRef")
    expected_target = require_commit(repository.get("expectedTargetHead"), "repository.expectedTargetHead")
    observed_target = require_commit(repository.get("observedTargetHead"), "repository.observedTargetHead")

    worktree = require_object(data.get("worktree"), "worktree")
    worktree_id = require_string(worktree.get("id"), "worktree.id")
    dedicated_child = require_bool(worktree.get("isDedicatedChild"), "worktree.isDedicatedChild")
    require_enum(worktree.get("workspaceStatus"), "worktree.workspaceStatus", WORKSPACE_STATES)
    comment_state = require_enum(worktree.get("commentState"), "worktree.commentState", COMMENT_STATES)

    proposed = require_object(data.get("proposedAssignment"), "proposedAssignment")
    assignment_id = require_string(proposed.get("id"), "proposedAssignment.id")
    require_string(proposed.get("sessionRef"), "proposedAssignment.sessionRef")
    access = require_enum(proposed.get("access"), "proposedAssignment.access", {"read_only", "writer"})
    write_paths = require_paths(proposed.get("writePaths"), "proposedAssignment.writePaths")
    read_paths = require_paths(proposed.get("readPaths", []), "proposedAssignment.readPaths")
    conflict_domains = require_domains(
        proposed.get("conflictDomains"),
        "proposedAssignment.conflictDomains",
    )
    mutable_resources = require_domains(
        proposed.get("mutableResources", []),
        "proposedAssignment.mutableResources",
    )
    generated_output_groups = require_domains(
        proposed.get("generatedOutputGroups", []),
        "proposedAssignment.generatedOutputGroups",
    )
    tool_effect_class = require_enum(
        proposed.get("toolEffectClass", "path_scoped_write" if access == "writer" else "read_only"),
        "proposedAssignment.toolEffectClass",
        TOOL_EFFECT_CLASSES,
    )
    same_slice = require_bool(proposed.get("sameAcceptedSlice"), "proposedAssignment.sameAcceptedSlice")
    long_running = require_bool(proposed.get("longRunning"), "proposedAssignment.longRunning")
    cross_module = require_bool(proposed.get("crossModule"), "proposedAssignment.crossModule")
    commit_expected = require_bool(proposed.get("commitExpected"), "proposedAssignment.commitExpected")
    if access == "writer" and (not write_paths or not conflict_domains):
        raise ValueError("writer must declare exact write paths and semantic conflict domains")

    lifecycle = require_object(data.get("lifecycle"), "lifecycle")
    canonical_state = require_enum(
        lifecycle.get("canonicalState"),
        "lifecycle.canonicalState",
        CANONICAL_STATES,
    )
    external_state = require_enum(
        lifecycle.get("externalState"),
        "lifecycle.externalState",
        EXTERNAL_STATES,
    )
    projection_state = require_enum(
        lifecycle.get("projectionState"),
        "lifecycle.projectionState",
        PROJECTION_STATES,
    )
    unresolved_events = require_count(lifecycle.get("unresolvedEvents"), "lifecycle.unresolvedEvents")
    owner_resolved = require_bool(lifecycle.get("ownerResolved"), "lifecycle.ownerResolved")
    active_claims = require_count(lifecycle.get("activeClaims"), "lifecycle.activeClaims")

    resources = require_object(data.get("resources"), "resources")
    effects_state = require_enum(
        resources.get("externalEffectsState"),
        "resources.externalEffectsState",
        EXTERNAL_EFFECT_STATES,
    )
    active_resources = require_count(
        resources.get("activeTaskOwnedResources"),
        "resources.activeTaskOwnedResources",
    )
    active_terminals = require_count(resources.get("activeTerminals"), "resources.activeTerminals")

    checkpoint = require_object(data.get("checkpoint"), "checkpoint")
    checkpoint_state = require_enum(checkpoint.get("state"), "checkpoint.state", CHECKPOINT_STATES)
    checkpoint_ref = checkpoint.get("ref")
    if checkpoint_ref is not None:
        require_string(checkpoint_ref, "checkpoint.ref")
    checkpoint_head = checkpoint.get("head")
    checkpoint_digest = checkpoint.get("dirtyDigest")
    if checkpoint_head is not None:
        checkpoint_head = require_commit(checkpoint_head, "checkpoint.head")
    if checkpoint_digest is not None:
        checkpoint_digest = require_digest(checkpoint_digest, "checkpoint.dirtyDigest")
    checkpoint_fresh = (
        checkpoint_state == "fresh"
        and checkpoint_head == snapshot.head
        and checkpoint_digest == snapshot.dirty_digest
    )

    contribution = require_object(data.get("contribution"), "contribution")
    contribution_state = require_enum(
        contribution.get("state"),
        "contribution.state",
        CONTRIBUTION_STATES,
    )
    contribution_commit = contribution.get("commit")
    if contribution_commit is not None:
        require_commit(contribution_commit, "contribution.commit")
    contribution_reachable = require_bool(contribution.get("reachable"), "contribution.reachable")
    require_bool(contribution.get("reviewAccepted"), "contribution.reviewAccepted")
    contribution_integrated = require_bool(contribution.get("integrated"), "contribution.integrated")
    retained_ref = contribution.get("retainedRef")
    if retained_ref is not None:
        retained_ref = require_string(retained_ref, "contribution.retainedRef")

    approvals = require_object(data.get("approvals"), "approvals")
    abandon_approved = require_bool(approvals.get("abandon"), "approvals.abandon")

    observations = data.get("observations")
    if not isinstance(observations, list):
        raise ValueError("observations must be an array")
    improvements = {require_string(item, "observations") for item in observations}
    unknown_fingerprints = improvements - PROBLEM_FINGERPRINTS
    if unknown_fingerprints:
        raise ValueError(f"unknown problem fingerprints: {', '.join(sorted(unknown_fingerprints))}")

    findings: list[Finding] = []
    if comment_state == "stale":
        improvements.add("worktree.comment_git_state_drift")
        findings.append(Finding("comment_git_state_drift", "worktree comment does not match observed Git state"))

    if snapshot.head != expected_head or snapshot.dirty_digest != expected_dirty_digest:
        improvements.add("worktree.stale_checkpoint")
        findings.append(Finding("snapshot_drift", "observed HEAD or dirty digest changed from the accepted snapshot"))
        return decision_report(
            "require_revalidation",
            "capture a fresh immutable worktree snapshot before any mutation",
            operation,
            assignment_id,
            worktree_id,
            snapshot,
            findings,
            improvements,
        )

    if observed_target != expected_target:
        improvements.add("worktree.target_drift")
        findings.append(Finding("target_drift", "integration target HEAD changed"))
        return decision_report(
            "require_revalidation",
            "fence the contribution and revalidate against the accepted target",
            operation,
            assignment_id,
            worktree_id,
            snapshot,
            findings,
            improvements,
        )

    dirty_ownership_raw = data.get("dirtyOwnership")
    if not isinstance(dirty_ownership_raw, list):
        raise ValueError("dirtyOwnership must be an array")
    dirty_owners: dict[str, str | None] = {}
    for index, raw_owner in enumerate(dirty_ownership_raw):
        owner = require_object(raw_owner, f"dirtyOwnership[{index}]")
        path = normalize_path(require_string(owner.get("path"), f"dirtyOwnership[{index}].path"))
        if path in dirty_owners:
            raise ValueError(f"duplicate dirty ownership path: {path}")
        owner_id = owner.get("ownerAssignmentId")
        if owner_id is not None:
            owner_id = require_string(owner_id, f"dirtyOwnership[{index}].ownerAssignmentId")
        dirty_owners[path] = owner_id

    if set(dirty_owners) != set(snapshot.dirty_paths):
        improvements.add("worktree.stale_checkpoint")
        findings.append(Finding("dirty_ownership_manifest_mismatch", "dirty ownership does not match observed paths"))
        return decision_report(
            "require_revalidation",
            "recapture the dirty manifest and assign every observed path",
            operation,
            assignment_id,
            worktree_id,
            snapshot,
            findings,
            improvements,
        )

    active_raw = data.get("activeAssignments")
    if not isinstance(active_raw, list):
        raise ValueError("activeAssignments must be an array")
    active_writers: list[dict[str, Any]] = []
    for index, raw_assignment in enumerate(active_raw):
        assignment = require_object(raw_assignment, f"activeAssignments[{index}]")
        item_id = require_string(assignment.get("id"), f"activeAssignments[{index}].id")
        session_ref = assignment.get("sessionRef")
        if session_ref is not None:
            require_string(session_ref, f"activeAssignments[{index}].sessionRef")
        item_access = require_enum(
            assignment.get("access"),
            f"activeAssignments[{index}].access",
            {"read_only", "writer"},
        )
        item_state = require_enum(
            assignment.get("state"),
            f"activeAssignments[{index}].state",
            {"active", "paused", "interrupted", "completed", "unknown"},
        )
        item = {
            "id": item_id,
            "worktreeId": require_string(
                assignment.get("worktreeId"),
                f"activeAssignments[{index}].worktreeId",
            ),
            "access": item_access,
            "tracking": require_enum(
                assignment.get("tracking"),
                f"activeAssignments[{index}].tracking",
                {"tracked", "untracked"},
            ),
            "state": item_state,
            "writePaths": require_paths(
                assignment.get("writePaths"),
                f"activeAssignments[{index}].writePaths",
            ),
            "readPaths": require_paths(
                assignment.get("readPaths", []),
                f"activeAssignments[{index}].readPaths",
            ),
            "conflictDomains": require_domains(
                assignment.get("conflictDomains"),
                f"activeAssignments[{index}].conflictDomains",
            ),
            "mutableResources": require_domains(
                assignment.get("mutableResources", []),
                f"activeAssignments[{index}].mutableResources",
            ),
            "generatedOutputGroups": require_domains(
                assignment.get("generatedOutputGroups", []),
                f"activeAssignments[{index}].generatedOutputGroups",
            ),
            "toolEffectClass": require_enum(
                assignment.get("toolEffectClass", "path_scoped_write" if item_access == "writer" else "read_only"),
                f"activeAssignments[{index}].toolEffectClass",
                TOOL_EFFECT_CLASSES,
            ),
        }
        if item_access == "writer" and item_state in ACTIVE_ASSIGNMENT_STATES and item_id != assignment_id:
            active_writers.append(item)

    if access == "read_only" and operation in {"assess_writer", "resume", "settle_interruption"}:
        findings.append(Finding("read_only_only", "write eligibility remains ungranted"))
        return decision_report(
            "allow_read_only",
            "inspect without mutating files, tasks, claims, terminals, or external effects",
            operation,
            assignment_id,
            worktree_id,
            snapshot,
            findings,
            improvements,
        )

    lifecycle_diverged = (
        unresolved_events > 0
        or projection_state in {"stale", "diverged", "unknown"}
        or (external_state == "completed" and canonical_state != "completed")
    )
    if lifecycle_diverged:
        improvements.add("worktree.terminal_lifecycle_divergence")
        findings.append(Finding("lifecycle_divergence", "external, canonical, or projection state is unsettled"))
        return decision_report(
            "require_lifecycle_reconciliation",
            "fence successors and reconcile canonical lifecycle facts",
            operation,
            assignment_id,
            worktree_id,
            snapshot,
            findings,
            improvements,
        )

    if effects_state in {"pending", "unknown"}:
        findings.append(Finding("external_effect_unsettled", "external effect outcome is not settled"))
        return decision_report(
            "require_external_effect_reconciliation",
            "resolve the existing effect outcome before retry, transfer, or retirement",
            operation,
            assignment_id,
            worktree_id,
            snapshot,
            findings,
            improvements,
        )

    unknown_dirty_owner = any(owner is None for owner in dirty_owners.values())
    untracked_writer = any(writer["tracking"] == "untracked" for writer in active_writers)
    if not owner_resolved or unknown_dirty_owner or untracked_writer:
        improvements.add("worktree.unknown_dirty_owner")
        findings.append(Finding("owner_unresolved", "dirty state or an active writer lacks canonical ownership"))
        return decision_report(
            "require_owner_resolution",
            "quarantine mutation and obtain an explicit owner and claim decision",
            operation,
            assignment_id,
            worktree_id,
            snapshot,
            findings,
            improvements,
        )

    same_worktree_writers = [writer for writer in active_writers if writer["worktreeId"] == worktree_id]
    cross_worktree_writers = [writer for writer in active_writers if writer["worktreeId"] != worktree_id]
    for writer in same_worktree_writers:
        path_conflict = any(paths_overlap(left, right) for left in write_paths for right in writer["writePaths"])
        read_write_conflict = (
            any(paths_overlap(left, right) for left in write_paths for right in writer["readPaths"])
            or any(paths_overlap(left, right) for left in read_paths for right in writer["writePaths"])
        )
        domain_conflict = bool(set(conflict_domains) & set(writer["conflictDomains"]))
        resource_conflict = bool(
            set(mutable_resources) & set(writer["mutableResources"])
            or set(generated_output_groups) & set(writer["generatedOutputGroups"])
        )
        if path_conflict or read_write_conflict or domain_conflict or resource_conflict:
            findings.append(Finding("same_worktree_writer_overlap", "another writer owns overlapping work"))
            return decision_report(
                "require_owner_resolution",
                "checkpoint the current writer and serialize or transfer the overlapping claims",
                operation,
                assignment_id,
                worktree_id,
                snapshot,
                findings,
                improvements,
            )

    for writer in cross_worktree_writers:
        path_conflict = any(paths_overlap(left, right) for left in write_paths for right in writer["writePaths"])
        read_write_conflict = (
            any(paths_overlap(left, right) for left in write_paths for right in writer["readPaths"])
            or any(paths_overlap(left, right) for left in read_paths for right in writer["writePaths"])
        )
        domain_conflict = bool(set(conflict_domains) & set(writer["conflictDomains"]))
        resource_conflict = bool(
            set(mutable_resources) & set(writer["mutableResources"])
            or set(generated_output_groups) & set(writer["generatedOutputGroups"])
        )
        if path_conflict or read_write_conflict or domain_conflict or resource_conflict:
            findings.append(Finding("cross_worktree_predecessor_required", "another worktree owns an ordered conflict"))
            return decision_report(
                "require_serialized_predecessor",
                "record and settle an explicit integration predecessor",
                operation,
                assignment_id,
                worktree_id,
                snapshot,
                findings,
                improvements,
            )

    if operation == "retire":
        retirement_ready = (
            not snapshot.dirty_paths
            and not active_writers
            and active_claims == 0
            and active_resources == 0
            and active_terminals == 0
            and contribution_state in SETTLED_CONTRIBUTION_STATES
            and (contribution_commit is None or contribution_integrated or contribution_reachable)
            and canonical_state in {"completed", "superseded", "abandoned"}
        )
        if retirement_ready:
            return decision_report(
                "allow_retirement",
                "record retirement approval, then let the managing adapter remove the worktree",
                operation,
                assignment_id,
                worktree_id,
                snapshot,
                findings,
                improvements,
            )
        findings.append(Finding("retirement_unsettled", "worktree, resources, claims, or contribution remain unsettled"))
        return decision_report(
            "deny_retirement",
            "settle dirty state, resources, claims, lifecycle, and contribution reachability",
            operation,
            assignment_id,
            worktree_id,
            snapshot,
            findings,
            improvements,
        )

    if operation == "abandon":
        preserved = retained_ref is not None or checkpoint_fresh or (
            not snapshot.dirty_paths and contribution_state == "none"
        )
        if abandon_approved and preserved:
            return decision_report(
                "preserve_and_abandon",
                "record the preserved evidence and canonical abandonment decision",
                operation,
                assignment_id,
                worktree_id,
                snapshot,
                findings,
                improvements,
            )
        findings.append(Finding("abandonment_unpreserved", "abandonment lacks approval or immutable preservation"))
        return decision_report(
            "require_safe_checkpoint",
            "create an approved safety checkpoint or retained ref before abandonment",
            operation,
            assignment_id,
            worktree_id,
            snapshot,
            findings,
            improvements,
        )

    if operation == "settle_interruption":
        if snapshot.dirty_paths:
            if checkpoint_fresh:
                return decision_report(
                    "allow_recovery_planning",
                    "choose resume, transfer, checkpoint fork, owned restore, or preserved abandonment",
                    operation,
                    assignment_id,
                    worktree_id,
                    snapshot,
                    findings,
                    improvements,
                )
            improvements.add("worktree.stale_checkpoint")
            findings.append(Finding("safety_checkpoint_required", "interrupted dirty work lacks a fresh checkpoint"))
            return decision_report(
                "require_safe_checkpoint",
                "capture current owned state before transfer, fork, restore, or abandonment",
                operation,
                assignment_id,
                worktree_id,
                snapshot,
                findings,
                improvements,
            )
        if contribution_state in {"committed_unreviewed", "orphaned_contribution"}:
            return decision_report(
                "allow_orphaned_commit_review",
                "preserve the immutable commit and assign a read-only independent reviewer",
                operation,
                assignment_id,
                worktree_id,
                snapshot,
                findings,
                improvements,
            )

    serialized_peer_writers = tuple(
        writer
        for writer in active_writers
        if writer["toolEffectClass"] in SERIALIZED_TOOL_EFFECT_CLASSES
    )
    if active_writers and (
        operation in {"change_ref", "integrate"}
        or tool_effect_class in SERIALIZED_TOOL_EFFECT_CLASSES
        or serialized_peer_writers
    ):
        findings.append(Finding(
            "shared_git_state_busy",
            "another scoped writer is active while a repository-shared Git or workspace effect is requested or held",
        ))
        return decision_report(
            "require_shared_resource_serialization",
            "wait for active path-scoped writers, then acquire the exclusive index/ref or integration lease",
            operation,
            assignment_id,
            worktree_id,
            snapshot,
            findings,
            improvements,
        )

    overlapping_dirty_paths = tuple(
        path
        for path in snapshot.dirty_paths
        if any(paths_overlap(path, owned) for owned in write_paths)
    )
    overlapping_dirty_owned = all(
        dirty_owners[path] == assignment_id for path in overlapping_dirty_paths
    )
    if overlapping_dirty_paths and (not same_slice or not overlapping_dirty_owned):
        findings.append(Finding("overlapping_dirty_state", "dirty state overlaps the proposed claim but belongs to another slice or owner"))
        return decision_report(
            "require_owner_resolution",
            "preserve the current checkout and resolve the overlapping path claim before writing",
            operation,
            assignment_id,
            worktree_id,
            snapshot,
            findings,
            improvements,
        )

    if not checkpoint_fresh:
        improvements.add("worktree.stale_checkpoint")
        findings.append(Finding("activation_checkpoint_required", "writer activation lacks a fresh worktree checkpoint"))
        return decision_report(
            "require_safe_checkpoint",
            "record the current HEAD, dirty digest, claims, lifecycle, and continuation before writing",
            operation,
            assignment_id,
            worktree_id,
            snapshot,
            findings,
            improvements,
        )

    if not dedicated_child and (long_running or cross_module):
        findings.append(Finding(
            "shared_writer_recovery_boundary",
            "long-running or cross-module work remains eligible only while its exact claim and checkpoint stay current",
        ))

    if same_worktree_writers and commit_expected:
        findings.append(Finding(
            "shared_git_state_deferred",
            "path-scoped writing may proceed, but staging, commit, HEAD, and ref mutation require a later exclusive lease",
        ))

    if same_worktree_writers:
        return decision_report(
            "allow_disjoint_writer",
            "activate the conflict-free scoped writer; do not mutate shared Git state or fan-in-only resources",
            operation,
            assignment_id,
            worktree_id,
            snapshot,
            findings,
            improvements,
        )

    return decision_report(
        "allow_current_writer",
        "activate the scoped writer within the accepted paths and checkpoint policy",
        operation,
        assignment_id,
        worktree_id,
        snapshot,
        findings,
        improvements,
    )


def _topology_findings(data: dict[str, Any]) -> list[Finding]:
    topology = require_object(data.get("topology"), "topology")
    root = require_string(topology.get("taskRootWorktreeId"), "topology.taskRootWorktreeId")
    requested = require_string(topology.get("requestedWorktreeId"), "topology.requestedWorktreeId")
    placement = require_enum(topology.get("placement"), "topology.placement", {"task_root", "delegated_child"})
    selector = require_object(topology.get("selector"), "topology.selector")
    selector_value = require_string(selector.get("value"), "topology.selector.value")
    resolved = require_string(selector.get("resolvedWorktreeId"), "topology.selector.resolvedWorktreeId")
    receipt = require_string(selector.get("workerStartReceiptWorktreeId"), "topology.selector.workerStartReceiptWorktreeId")
    findings: list[Finding] = []
    if not ((selector_value.startswith("id:") or selector_value.startswith("path:")) and selector_value.split(":", 1)[1]):
        findings.append(Finding("ambiguous_worktree_selector", "settlement requires a non-empty exact id: or path: selector"))
    if requested != resolved or requested != receipt:
        findings.append(Finding("worktree_selector_receipt_mismatch", "requested worktree, selector result, and receipt differ"))
    if placement == "task_root" and requested != root:
        findings.append(Finding("task_root_placement_mismatch", "task-root role is not placed in task root"))
    if placement == "delegated_child":
        child = require_object(topology.get("delegatedChild"), "topology.delegatedChild")
        for field in ("taskRootWorktreeId", "parentWorktreeId", "closedReasonCode", "parentCheckpointRef", "parentCheckpointHead", "parentCheckpointDigest", "selectedGitBaseRef", "selectedGitBaseCommit", "actualChildHead", "predecessor", "validatorId", "integrationOwnerId"):
            require_string(child.get(field), f"topology.delegatedChild.{field}")
        if child.get("taskRootWorktreeId") != root or child.get("parentWorktreeId") == requested:
            findings.append(Finding("orphan_delegated_child", "child lacks a valid direct-parent record"))
        depth = require_count(child.get("depth"), "topology.delegatedChild.depth")
        reason = require_string(child.get("closedReasonCode"), "topology.delegatedChild.closedReasonCode")
        if reason not in CHILD_REASON_CODES:
            findings.append(Finding("invalid_delegated_child_reason", "child reason is outside the closed exception set"))
        if depth > 2 or (depth == 2 and reason not in {"immutable_checkpoint_recovery", "broad_or_destructive_tooling"}):
            findings.append(Finding("delegated_child_depth_exceeded", "depth 2 requires recovery or containment reason; deeper children are denied"))
        require_commit(child.get("parentCheckpointHead"), "topology.delegatedChild.parentCheckpointHead")
        require_commit(child.get("selectedGitBaseCommit"), "topology.delegatedChild.selectedGitBaseCommit")
        require_commit(child.get("actualChildHead"), "topology.delegatedChild.actualChildHead")
        require_digest(child.get("parentCheckpointDigest"), "topology.delegatedChild.parentCheckpointDigest")
        require_paths(child.get("pathClaims"), "topology.delegatedChild.pathClaims")
        require_domains(child.get("domainClaims"), "topology.delegatedChild.domainClaims")
    children = topology.get("activeDelegatedChildren")
    descendants = topology.get("descendants")
    if not isinstance(children, list) or not isinstance(descendants, list):
        raise ValueError("topology children and descendants must be arrays")
    if len(children) > 3:
        findings.append(Finding("active_delegated_child_limit", "at most three delegated children may be active"))
    unsettled = [item for item in descendants if not isinstance(item, dict) or item.get("state") != "settled"]
    if unsettled and data.get("operation") in {"integrate", "retire", "abandon"}:
        findings.append(Finding("unresolved_descendant", "all descendants must settle leaf-to-direct-parent"))
    if data.get("operation") == "integrate":
        target = require_string(topology.get("integrationTargetWorktreeId"), "topology.integrationTargetWorktreeId")
        external_delivery = require_bool(topology.get("externalDelivery"), "topology.externalDelivery")
        if placement == "delegated_child":
            child = require_object(topology.get("delegatedChild"), "topology.delegatedChild")
            if topology.get("integrationKind") != "vertical" or target != child.get("parentWorktreeId") or external_delivery:
                findings.append(Finding("child_external_delivery_forbidden", "child integration must be vertical, direct-parent-only, and non-external"))
        elif unsettled:
            findings.append(Finding("non_leaf_integration_blocked", "root cannot horizontally integrate with unsettled descendants"))
        elif topology.get("integrationKind") != "horizontal":
            findings.append(Finding("root_horizontal_integration_required", "root-only external fan-in requires horizontal integration"))
    return findings


def evaluate(data: dict[str, Any], snapshot: GitSnapshot) -> Report:
    version = data.get("schemaVersion")
    if version == 1:
        report = _evaluate_v1(data, snapshot)
        return replace(report, findings=report.findings + (
            Finding("legacy_topology_unavailable", "v1 input cannot establish task-root topology readiness"),
            Finding("topology_migration_required", "supply v2 topology evidence before claiming root-only readiness"),
            Finding("legacy_generated_effects_unavailable", "v1 input cannot establish generated-output provenance"),
            Finding("generated_effects_migration_required", "supply v3 generated-effect evidence before changing refs or settling the worktree"),
        ))
    if version not in {2, 3, 4}:
        raise ValueError("schemaVersion must be 1, 2, 3, or 4")
    legacy = dict(data)
    legacy["schemaVersion"] = 1
    report = _evaluate_v1(legacy, snapshot)
    findings = _topology_findings(data)
    improvements = set(report.improvement_signals)
    if version == 2:
        findings.extend([
            Finding("legacy_generated_effects_unavailable", "v2 input cannot establish generated-output provenance"),
            Finding("generated_effects_migration_required", "supply v3 generated-effect evidence before changing refs or settling the worktree"),
        ])
    else:
        resources = require_object(data.get("resources"), "resources")
        effects = require_generated_effects(resources.get("generatedEffects"))
        effect_findings, effect_improvements = generated_effect_findings(effects, snapshot)
        findings.extend(effect_findings)
        improvements.update(effect_improvements)
        unsettled_effects = [effect for effect in effects if effect["state"] != "settled"]
        if data.get("operation") == "change_ref" and unsettled_effects:
            improvements.add("worktree.generated_output_provenance_gap")
            findings.append(Finding(
                "generated_output_ref_change_unsettled",
                "a branch, checkout, rebase, or reset would cross source refs while generated filesystem effects remain unsettled",
            ))
            if report.decision.startswith("allow"):
                return replace(
                    report,
                    decision="require_safe_checkpoint",
                    next_action="settle each generated effect according to its recorded remove, checkpoint, or commit policy before changing refs",
                    findings=report.findings + tuple(findings),
                    improvement_signals=tuple(sorted(improvements)),
                )
    if findings and report.decision.startswith("allow") and any(
        finding.code in {
            "ambiguous_worktree_selector",
            "worktree_selector_receipt_mismatch",
            "task_root_placement_mismatch",
            "orphan_delegated_child",
            "invalid_delegated_child_reason",
            "delegated_child_depth_exceeded",
            "active_delegated_child_limit",
            "unresolved_descendant",
            "child_external_delivery_forbidden",
            "non_leaf_integration_blocked",
            "root_horizontal_integration_required",
        }
        for finding in findings
    ):
        report = replace(report, decision="deny_topology")
    return replace(
        report,
        findings=report.findings + tuple(findings),
        improvement_signals=tuple(sorted(improvements)),
    )


def print_markdown(report: Report) -> None:
    print("# Worktree Settlement Report")
    print()
    print(f"- decision: `{report.decision}`")
    print(f"- operation: `{report.operation}`")
    print(f"- assignment_id: `{report.assignment_id}`")
    print(f"- worktree_id: `{report.worktree_id}`")
    print(f"- head: `{report.snapshot.head}`")
    print(f"- tree: `{report.snapshot.tree}`")
    print(f"- dirty_digest: `{report.snapshot.dirty_digest}`")
    print(f"- dirty_paths: `{len(report.snapshot.dirty_paths)}`")
    print(f"- next_action: {report.next_action}")
    print()
    print("## Findings")
    print()
    if report.findings:
        for finding in report.findings:
            print(f"- `{finding.code}`: {finding.message}")
    else:
        print("- none")
    print()
    print("## Improvement Signals")
    print()
    if report.improvement_signals:
        for signal in report.improvement_signals:
            print(f"- `{signal}`")
    else:
        print("- none")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo-root", default=".")
    parser.add_argument("--input", required=True)
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    args = parser.parse_args()

    data = json.loads(Path(args.input).read_text(encoding="utf-8"))
    report = evaluate(require_object(data, "input"), collect_snapshot(Path(args.repo_root)))
    if args.format == "json":
        print(json.dumps(asdict(report), indent=2, sort_keys=True))
    else:
        print_markdown(report)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
