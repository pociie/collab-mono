#!/usr/bin/env python3
"""Report whether a proposed repository assignment may use a shared worktree."""

from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
from dataclasses import asdict, dataclass, replace
from pathlib import Path, PurePosixPath
from typing import Any


BLOCKING_DECISIONS = {
    "deny_backpressure",
    "deny_config",
    "deny_cross_worktree_overlap",
    "deny_lifecycle",
    "deny_overlap",
    "deny_read_write_overlap",
    "deny_resource_overlap",
    "deny_retirement",
    "deny_retry",
    "deny_semantic_overlap",
    "fence_contract_drift",
    "require_revalidation",
    "require_shared_resource_serialization",
    "require_serialized_integration",
}
REQUIRED_DEPENDENCIES = {"accepted_revalidation", "scoped_integration"}
ALLOWED_MODES = {
    "isolated_child_required",
    "shared_read_only",
    "shared_single_writer",
    "shared_disjoint_writers",
    "scoped_integration",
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
CONTRIBUTION_STATES = {
    "none",
    "working",
    "committed_unreviewed",
    "fenced_contract_drift",
    "rebased_or_reworked",
    "review_accepted",
    "integration_ready",
    "integrated",
    "superseded",
    "orphaned_contribution",
}
COMMITTED_CONTRIBUTION_STATES = CONTRIBUTION_STATES - {"none", "working"}
OPERATION_STATES = {
    "dispatch": {"none"},
    "resume": {"working", "fenced_contract_drift", "rebased_or_reworked"},
    "review": {"committed_unreviewed", "rebased_or_reworked"},
    "integrate": {"integration_ready"},
    "retire": {"integrated", "superseded", "orphaned_contribution"},
}
CHILD_REASON_CODES = {
    "concurrent_writer_isolation",
    "different_accepted_git_base",
    "broad_or_destructive_tooling",
    "immutable_checkpoint_recovery",
    "long_running_availability",
    "serialized_semantic_conflict",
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
class AssignmentClaim:
    assignment_id: str
    access: str
    repository_id: str
    integration_target_ref: str
    worktree_id: str
    read_paths: tuple[str, ...]
    write_paths: tuple[str, ...]
    conflict_domains: tuple[str, ...]
    mutable_resources: tuple[str, ...]
    generated_output_groups: tuple[str, ...]
    tool_effect_class: str


@dataclass(frozen=True)
class Report:
    decision: str
    findings: tuple[Finding, ...]
    baseline: GitBaseline
    assignment_id: str
    collaboration_mode: str
    execution_surface: str
    operation: str
    repository_id: str
    integration_target_ref: str
    contribution_state: str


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


def git_succeeds(repo: Path, *args: str) -> bool:
    result = subprocess.run(
        ["git", *args],
        cwd=repo,
        check=False,
        capture_output=True,
        text=True,
    )
    return result.returncode == 0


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
    status = run_git(root, "status", "--porcelain=v1", "-z", "--untracked-files=all")
    dirty_paths: list[str] = []
    records = status.split("\0")
    index = 0
    while index < len(records):
        record = records[index]
        index += 1
        if len(record) < 4:
            continue
        dirty_paths.append(normalize_path(record[3:]))
        if record[0] in "RC" or record[1] in "RC":
            if index >= len(records) or not records[index]:
                raise ValueError("git status returned an incomplete rename or copy record")
            dirty_paths.append(normalize_path(records[index]))
            index += 1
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


def require_commit_id(value: Any, name: str) -> str:
    commit_id = require_nonempty_string(value, name)
    invalid_character = any(character not in "0123456789abcdef" for character in commit_id)
    if len(commit_id) < 40 or len(commit_id) > 64 or invalid_character:
        raise ValueError(f"{name} must be a full lowercase hexadecimal commit id")
    return commit_id


def require_digest(value: Any, name: str) -> str:
    digest = require_nonempty_string(value, name)
    if len(digest) != 64 or any(character not in "0123456789abcdef" for character in digest):
        raise ValueError(f"{name} must be a lowercase sha256 digest")
    return digest


def require_strings(value: Any, name: str) -> tuple[str, ...]:
    if not isinstance(value, list):
        raise ValueError(f"{name} must be an array")
    return tuple(sorted({require_nonempty_string(item, name) for item in value}))


def require_conflict_domains(value: Any, name: str) -> tuple[str, ...]:
    domains = require_strings(value, name)
    allowed_characters = set("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789._:/-")
    for domain in domains:
        invalid_character = any(character not in allowed_characters for character in domain)
        if not domain[0].isalnum() or invalid_character:
            raise ValueError(f"{name} contains invalid semantic conflict domain: {domain}")
    return domains


def require_contracts(value: Any, name: str) -> dict[str, str]:
    if not isinstance(value, list) or not value:
        raise ValueError(f"{name} must be a non-empty array")
    contracts: dict[str, str] = {}
    for index, raw_contract in enumerate(value):
        contract = require_object(raw_contract, f"{name}[{index}]")
        contract_id = require_nonempty_string(contract.get("id"), f"{name}[{index}].id")
        if contract_id in contracts:
            raise ValueError(f"{name} contains duplicate contract id: {contract_id}")
        contracts[contract_id] = require_digest(contract.get("digest"), f"{name}[{index}].digest")
    return dict(sorted(contracts.items()))


def require_paths(value: Any, name: str) -> tuple[str, ...]:
    if not isinstance(value, list):
        raise ValueError(f"{name} must be an array")
    return tuple(sorted({normalize_path(require_nonempty_string(item, name)) for item in value}))


def require_closed_value(value: Any, name: str, allowed: set[str]) -> str:
    result = require_nonempty_string(value, name)
    if result not in allowed:
        raise ValueError(f"{name} must be one of: {', '.join(sorted(allowed))}")
    return result


def generated_output_findings(data: dict[str, Any], baseline: GitBaseline) -> list[Finding]:
    proposed = require_object(data.get("proposedAssignment"), "proposedAssignment")
    raw_outputs = proposed.get("generatedOutputs")
    if not isinstance(raw_outputs, list):
        raise ValueError("proposedAssignment.generatedOutputs must be an array")
    access = require_nonempty_string(proposed.get("access"), "proposedAssignment.access")
    write_paths = require_paths(proposed.get("writePaths"), "proposedAssignment.writePaths")
    findings: list[Finding] = []
    seen: set[str] = set()
    if access == "read_only" and raw_outputs:
        findings.append(Finding("read_only_generated_output", "read-only assignments cannot declare generated filesystem effects"))
    for index, raw_output in enumerate(raw_outputs):
        name = f"proposedAssignment.generatedOutputs[{index}]"
        output = require_object(raw_output, name)
        output_id = require_nonempty_string(output.get("id"), f"{name}.id")
        if output_id in seen:
            raise ValueError(f"duplicate generated output id: {output_id}")
        seen.add(output_id)
        require_nonempty_string(output.get("producerCommand"), f"{name}.producerCommand")
        source_ref = require_commit_id(output.get("sourceRef"), f"{name}.sourceRef")
        path_roots = require_paths(output.get("pathRoots"), f"{name}.pathRoots")
        if not path_roots:
            raise ValueError(f"{name}.pathRoots must be non-empty")
        ignore_policy = require_closed_value(
            output.get("ignorePolicy"),
            f"{name}.ignorePolicy",
            {"ignored", "tracked", "unknown"},
        )
        reproducibility = require_closed_value(
            output.get("reproducibility"),
            f"{name}.reproducibility",
            {"reproducible", "non_reproducible", "unknown"},
        )
        settlement_policy = require_closed_value(
            output.get("settlementPolicy"),
            f"{name}.settlementPolicy",
            {"remove_before_ref_change", "retain_with_checkpoint", "commit_as_source", "unknown"},
        )
        evidence_refs = require_strings(output.get("evidenceRefs"), f"{name}.evidenceRefs")
        if not evidence_refs:
            raise ValueError(f"{name}.evidenceRefs must be non-empty")
        if source_ref != baseline.head:
            findings.append(Finding("generated_output_source_drift", f"generated output {output_id} is bound to a different source ref"))
        if "unknown" in {ignore_policy, reproducibility, settlement_policy}:
            findings.append(Finding("generated_output_policy_unknown", f"generated output {output_id} lacks a complete provenance or settlement policy"))
        if settlement_policy == "commit_as_source":
            if ignore_policy != "tracked" or not all(
                any(paths_overlap(path_root, write_path) for write_path in write_paths)
                for path_root in path_roots
            ):
                findings.append(Finding("generated_source_claim_missing", f"generated source {output_id} must be tracked and included in the declared write set"))
        elif ignore_policy == "tracked":
            findings.append(Finding("generated_output_policy_conflict", f"generated output {output_id} is tracked but has no commit-as-source policy"))
    return findings


def require_assignment_claim(value: Any, name: str) -> AssignmentClaim:
    assignment = require_object(value, name)
    access = require_nonempty_string(assignment.get("access"), f"{name}.access")
    if access not in {"read_only", "writer"}:
        raise ValueError(f"{name}.access must be read_only or writer")
    claim = AssignmentClaim(
        assignment_id=require_nonempty_string(assignment.get("id"), f"{name}.id"),
        access=access,
        repository_id=require_nonempty_string(
            assignment.get("repositoryId"),
            f"{name}.repositoryId",
        ),
        integration_target_ref=require_nonempty_string(
            assignment.get("integrationTargetRef"),
            f"{name}.integrationTargetRef",
        ),
        worktree_id=require_nonempty_string(
            assignment.get("worktreeId"),
            f"{name}.worktreeId",
        ),
        read_paths=require_paths(assignment.get("readPaths", []), f"{name}.readPaths"),
        write_paths=require_paths(assignment.get("writePaths"), f"{name}.writePaths"),
        conflict_domains=require_conflict_domains(
            assignment.get("conflictDomains"),
            f"{name}.conflictDomains",
        ),
        mutable_resources=require_strings(
            assignment.get("mutableResources", []),
            f"{name}.mutableResources",
        ),
        generated_output_groups=require_strings(
            assignment.get("generatedOutputGroups", []),
            f"{name}.generatedOutputGroups",
        ),
        tool_effect_class=require_closed_value(
            assignment.get("toolEffectClass", "path_scoped_write" if access == "writer" else "read_only"),
            f"{name}.toolEffectClass",
            TOOL_EFFECT_CLASSES,
        ),
    )
    if claim.access == "writer" and (not claim.write_paths or not claim.conflict_domains):
        raise ValueError(f"{name} writer must declare non-empty write paths and conflict domains")
    if claim.access == "read_only" and (
        claim.write_paths
        or claim.conflict_domains
        or claim.mutable_resources
        or claim.generated_output_groups
        or claim.tool_effect_class != "read_only"
    ):
        raise ValueError(f"{name} read_only assignment must not declare write claims")
    return claim


def require_retained_ref(value: Any, name: str, repo: Path) -> str:
    retained_ref = require_nonempty_string(value, name)
    allowed_prefixes = ("refs/heads/", "refs/tags/", "refs/remotes/")
    if not retained_ref.startswith(allowed_prefixes):
        raise ValueError(f"{name} must be a full retained branch, tag, or remote ref")
    run_git(repo, "check-ref-format", retained_ref)
    return retained_ref


def load_input(path: str) -> dict[str, Any]:
    if path == "-":
        value = json.load(sys.stdin)
    else:
        with Path(path).open(encoding="utf-8") as handle:
            value = json.load(handle)
    return require_object(value, "input")


def add(findings: list[Finding], code: str, message: str) -> None:
    findings.append(Finding(code, message))


def _evaluate_v2(data: dict[str, Any], baseline: GitBaseline) -> Report:
    if data.get("schemaVersion") != 2:
        raise ValueError("schemaVersion must equal 2")

    operation = require_nonempty_string(data.get("operation"), "operation")
    if operation not in OPERATION_STATES:
        raise ValueError("operation must be dispatch, resume, review, integrate, or retire")
    expected_head = require_commit_id(data.get("expectedHead"), "expectedHead")
    repository = require_object(data.get("repository"), "repository")
    repository_id = require_nonempty_string(repository.get("id"), "repository.id")
    integration_target_ref = require_nonempty_string(
        repository.get("integrationTargetRef"), "repository.integrationTargetRef"
    )
    observed_target_head = require_commit_id(
        repository.get("observedIntegrationTargetHead"), "repository.observedIntegrationTargetHead"
    )
    observed_contracts = require_contracts(
        data.get("observedGoverningContracts"),
        "observedGoverningContracts",
    )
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
    read_paths = require_paths(proposed.get("readPaths", []), "proposedAssignment.readPaths")
    conflict_domains = require_conflict_domains(
        proposed.get("conflictDomains"),
        "proposedAssignment.conflictDomains",
    )
    mutable_resources = require_strings(
        proposed.get("mutableResources", []),
        "proposedAssignment.mutableResources",
    )
    generated_output_groups = require_strings(
        proposed.get("generatedOutputGroups", []),
        "proposedAssignment.generatedOutputGroups",
    )
    tool_effect_class = require_closed_value(
        proposed.get("toolEffectClass", "path_scoped_write" if access == "writer" else "read_only"),
        "proposedAssignment.toolEffectClass",
        TOOL_EFFECT_CLASSES,
    )
    expected_target_head = require_commit_id(
        proposed.get("expectedIntegrationTargetHead"), "proposedAssignment.expectedIntegrationTargetHead"
    )
    expected_contracts = require_contracts(
        proposed.get("governingContracts"),
        "proposedAssignment.governingContracts",
    )
    integration_predecessors = set(
        require_strings(proposed.get("integrationPredecessors"), "proposedAssignment.integrationPredecessors")
    )
    contribution_state = require_nonempty_string(
        proposed.get("contributionState"), "proposedAssignment.contributionState"
    )
    if contribution_state not in CONTRIBUTION_STATES:
        raise ValueError(f"unsupported contribution state: {contribution_state}")
    contribution_commit = proposed.get("contributionCommit")
    if contribution_state in COMMITTED_CONTRIBUTION_STATES:
        contribution_commit = require_commit_id(
            contribution_commit,
            "proposedAssignment.contributionCommit",
        )
    elif contribution_commit is not None:
        raise ValueError("proposedAssignment.contributionCommit requires a committed contribution state")
    retry_count = require_count(proposed.get("retryCount"), "proposedAssignment.retryCount")
    retry_limit = require_count(proposed.get("retryLimit"), "proposedAssignment.retryLimit", minimum=1)
    if retry_limit > 2:
        raise ValueError("proposedAssignment.retryLimit must be <= 2")

    findings: list[Finding] = []
    decisions: set[str] = set()

    if (operation == "integrate") != (mode == "scoped_integration"):
        add(
            findings,
            "scoped_integration_mode_mismatch",
            "integrate operation and scoped_integration mode must be selected together",
        )
        decisions.add("deny_config")

    if contribution_state not in OPERATION_STATES[operation]:
        allowed_states = ", ".join(sorted(OPERATION_STATES[operation]))
        add(
            findings,
            "operation_contribution_state_mismatch",
            f"{operation} requires contribution state: {allowed_states}",
        )
        decisions.add("deny_config")

    if operation == "integrate" and contribution_state == "integration_ready":
        repo_root = Path(baseline.repo_root)
        contribution_exists = git_succeeds(
            repo_root,
            "cat-file",
            "-e",
            f"{contribution_commit}^{{commit}}",
        )
        if not contribution_exists:
            add(findings, "integration_commit_missing", "accepted contribution commit does not exist locally")
            decisions.add("deny_config")
        else:
            commit_lineage = run_git(repo_root, "rev-list", "--parents", "-n", "1", str(contribution_commit)).split()
            if len(commit_lineage) != 2:
                add(findings, "integration_commit_shape", "scoped integration requires one non-merge commit")
                decisions.add("deny_config")
            elif commit_lineage[1] != expected_target_head:
                add(
                    findings,
                    "integration_commit_base_drift",
                    f"contribution parent {commit_lineage[1]} does not match expected target {expected_target_head}",
                )
                decisions.add("require_revalidation")

            contribution_paths = tuple(
                sorted(
                    filter(
                        None,
                        run_git(
                            repo_root,
                            "diff-tree",
                            "--root",
                            "--no-commit-id",
                            "--name-only",
                            "-z",
                            "-r",
                            str(contribution_commit),
                        ).split("\0"),
                    )
                )
            )
            if contribution_paths != tuple(sorted(write_paths)):
                add(
                    findings,
                    "integration_commit_path_mismatch",
                    "accepted contribution paths do not exactly match the declared integration paths",
                )
                decisions.add("deny_config")

    if operation == "retire":
        retirement = require_object(proposed.get("retirement"), "proposedAssignment.retirement")
        lifecycle_settled = retirement.get("lifecycleSettled")
        if not isinstance(lifecycle_settled, bool):
            raise ValueError("proposedAssignment.retirement.lifecycleSettled must be a boolean")
        retained_ref = require_retained_ref(
            retirement.get("retainedRef"),
            "proposedAssignment.retirement.retainedRef",
            Path(baseline.repo_root),
        )
        if baseline.dirty_paths:
            add(findings, "retirement_dirty_worktree", "worktree must be clean before retirement")
            decisions.add("deny_retirement")
        if not lifecycle_settled:
            add(findings, "retirement_lifecycle_unsettled", "terminal lifecycle must settle before retirement")
            decisions.add("deny_retirement")
        contribution_exists = git_succeeds(
            Path(baseline.repo_root),
            "cat-file",
            "-e",
            f"{contribution_commit}^{{commit}}",
        )
        contribution_reachable = contribution_exists and git_succeeds(
            Path(baseline.repo_root),
            "merge-base",
            "--is-ancestor",
            str(contribution_commit),
            retained_ref,
        )
        if not contribution_reachable:
            add(
                findings,
                "retirement_commit_unreachable",
                f"contribution commit is not reachable from {retained_ref}",
            )
            decisions.add("deny_retirement")
        if not {"deny_retirement", "deny_config"} & decisions:
            add(findings, "retirement_allowed", "worktree is clean and contribution evidence is retained")
            decisions.add("allow_retirement")

    if baseline.head != expected_head:
        add(findings, "stale_baseline_head", f"expected {expected_head}, observed {baseline.head}")
        decisions.add("require_isolated_child")

    if observed_target_head != expected_target_head:
        add(
            findings,
            "integration_target_head_drift",
            f"expected {expected_target_head}, observed {observed_target_head}",
        )
        decisions.add("require_revalidation")

    if observed_contracts != expected_contracts:
        changed_contracts = sorted(set(observed_contracts) | set(expected_contracts))
        add(
            findings,
            "governing_contract_digest_drift",
            f"governing contract set or digest changed: {', '.join(changed_contracts)}",
        )
        decisions.add("fence_contract_drift")

    if access == "read_only":
        if (
            write_paths
            or conflict_domains
            or mutable_resources
            or generated_output_groups
            or tool_effect_class != "read_only"
        ):
            add(findings, "read_only_has_write_claims", "read-only assignment declares write claims")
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
        if not conflict_domains:
            add(findings, "writer_without_conflict_domains", "writer must declare semantic conflict domains")
            decisions.add("deny_config")
        if mode == "shared_read_only":
            add(findings, "writer_mode_mismatch", "writer cannot use shared_read_only")
            decisions.add("deny_config")

        if mode == "shared_disjoint_writers" and tool_effect_class in SERIALIZED_TOOL_EFFECT_CLASSES:
            add(
                findings,
                "shared_resource_effect_requires_serialization",
                f"{tool_effect_class} mutates worktree-global Git or workspace state",
            )
            decisions.add("require_shared_resource_serialization")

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
            other = require_assignment_claim(raw_assignment, f"activeAssignments[{index}]")
            if (
                other.assignment_id == assignment_id
                or other.access == "read_only"
                or other.repository_id != repository_id
            ):
                continue
            if other.tool_effect_class in SERIALIZED_TOOL_EFFECT_CLASSES:
                add(
                    findings,
                    "active_shared_resource_effect",
                    f"assignment {other.assignment_id} holds serialized {other.tool_effect_class}",
                )
                decisions.add("require_shared_resource_serialization")
            collisions = sorted(
                {
                    left
                    for left in write_paths
                    for right in other.write_paths
                    if paths_overlap(left, right)
                }
            )
            read_write_collisions = sorted(
                {
                    path
                    for path in write_paths
                    for other_read in other.read_paths
                    if paths_overlap(path, other_read)
                }
                | {
                    other_write
                    for read_path in read_paths
                    for other_write in other.write_paths
                    if paths_overlap(read_path, other_write)
                }
            )
            domain_collisions = sorted(set(conflict_domains) & set(other.conflict_domains))
            resource_collisions = sorted(set(mutable_resources) & set(other.mutable_resources))
            generated_collisions = sorted(
                set(generated_output_groups) & set(other.generated_output_groups)
            )
            if not (
                collisions
                or read_write_collisions
                or domain_collisions
                or resource_collisions
                or generated_collisions
            ):
                continue
            if other.assignment_id in integration_predecessors:
                add(
                    findings,
                    "integration_predecessor_still_active",
                    f"predecessor {other.assignment_id} still owns the target lane",
                )
                decisions.add("require_serialized_integration")
            elif collisions and other.worktree_id == worktree_id:
                add(
                    findings,
                    "active_write_claim_overlap",
                    f"assignment {other.assignment_id} overlaps: {', '.join(collisions)}",
                )
                decisions.add("deny_overlap")
            elif read_write_collisions:
                add(
                    findings,
                    "active_read_write_claim_overlap",
                    f"assignment {other.assignment_id} has read/write overlap: {', '.join(read_write_collisions)}",
                )
                decisions.add("deny_read_write_overlap")
            elif resource_collisions or generated_collisions:
                resources = sorted(set(resource_collisions) | set(generated_collisions))
                add(
                    findings,
                    "active_mutable_resource_overlap",
                    f"assignment {other.assignment_id} owns shared resources: {', '.join(resources)}",
                )
                decisions.add("deny_resource_overlap")
            elif collisions:
                add(
                    findings,
                    "cross_worktree_write_claim_overlap",
                    f"assignment {other.assignment_id} in {other.worktree_id} overlaps: {', '.join(collisions)}",
                )
                decisions.add("deny_cross_worktree_overlap")
            else:
                add(
                    findings,
                    "semantic_conflict_domain_overlap",
                    f"assignment {other.assignment_id} owns: {', '.join(domain_collisions)}",
                )
                decisions.add("deny_semantic_overlap")

        if execution_surface == "current_worktree":
            dirty_collisions = sorted(
                {claimed for claimed in write_paths for dirty in baseline.dirty_paths if paths_overlap(claimed, dirty)}
            )
            if dirty_collisions:
                add(findings, "dirty_write_path_overlap", f"dirty paths overlap claims: {', '.join(dirty_collisions)}")
                decisions.add("deny_overlap")
            else:
                dirty_read_collisions = sorted(
                    {
                        claimed
                        for claimed in read_paths
                        for dirty in baseline.dirty_paths
                        if paths_overlap(claimed, dirty)
                    }
                )
                if dirty_read_collisions:
                    add(
                        findings,
                        "dirty_read_path_overlap",
                        f"dirty paths overlap declared reads: {', '.join(dirty_read_collisions)}",
                    )
                    decisions.add("deny_read_write_overlap")
            if operation == "integrate" and mode == "scoped_integration" and not dirty_collisions:
                add(
                    findings,
                    "scoped_integration_ready",
                    "accepted integration paths do not overlap target dirty paths",
                )
                decisions.add("allow_scoped_integration")
            elif baseline.dirty_paths and mode not in {"isolated_child_required", "shared_disjoint_writers"}:
                add(findings, "unrelated_dirty_checkout", f"checkout has {len(baseline.dirty_paths)} dirty path(s)")
                decisions.add("require_isolated_child")
            elif baseline.dirty_paths and mode == "shared_disjoint_writers":
                add(
                    findings,
                    "attributed_disjoint_dirty_state",
                    "unrelated dirty paths may coexist only while settlement and claim ownership remain current",
                )

        if execution_surface == "new_child":
            add(findings, "new_child_selected", "create and bind a child worktree before dispatch")
            decisions.add("require_isolated_child")
        elif mode == "scoped_integration" and not baseline.dirty_paths:
            add(findings, "scoped_integration_ready", "clean target is ready for scoped integration")
            decisions.add("allow_scoped_integration")
        elif mode == "isolated_child_required" and not baseline.dirty_paths:
            add(findings, "isolated_child_ready", "current checkout is a clean isolated assignment surface")
            decisions.add("allow_isolated_writer")
        elif mode == "shared_single_writer" and not baseline.dirty_paths:
            same_worktree_writer_count = sum(
                1
                for item in active
                if isinstance(item, dict)
                and item.get("access") == "writer"
                and item.get("worktreeId") == worktree_id
                and item.get("id") != assignment_id
            )
            if same_worktree_writer_count:
                add(
                    findings,
                    "single_writer_mode_has_peer",
                    "select shared_disjoint_writers or serialize the existing scoped writer",
                )
                decisions.add("deny_config")
            else:
                add(findings, "single_writer_ready", "clean checkout is eligible for one bounded writer")
                decisions.add("allow_single_writer")
        elif mode == "shared_disjoint_writers":
            add(
                findings,
                "disjoint_writer_ready",
                "exact conflict-free claims and scoped effects permit another writer in this checkout",
            )
            decisions.add("allow_disjoint_writer")

    priority = [
        "fence_contract_drift",
        "deny_retry",
        "deny_lifecycle",
        "deny_overlap",
        "deny_read_write_overlap",
        "deny_resource_overlap",
        "deny_retirement",
        "deny_cross_worktree_overlap",
        "deny_semantic_overlap",
        "require_serialized_integration",
        "deny_backpressure",
        "deny_config",
        "require_revalidation",
        "require_shared_resource_serialization",
        "require_isolated_child",
        "allow_isolated_writer",
        "allow_disjoint_writer",
        "allow_single_writer",
        "allow_retirement",
        "allow_scoped_integration",
        "allow_read_only",
    ]
    decision = next((item for item in priority if item in decisions), "deny_config")
    return Report(
        decision,
        tuple(findings),
        baseline,
        assignment_id,
        mode,
        execution_surface,
        operation,
        repository_id,
        integration_target_ref,
        contribution_state,
    )


def _topology_findings(data: dict[str, Any]) -> list[Finding]:
    """Validate the v3 task-root-first record without trusting Orca lineage."""
    topology = require_object(data.get("topology"), "topology")
    root = require_nonempty_string(topology.get("taskRootWorktreeId"), "topology.taskRootWorktreeId")
    requested = require_nonempty_string(topology.get("requestedWorktreeId"), "topology.requestedWorktreeId")
    placement = require_nonempty_string(topology.get("placement"), "topology.placement")
    selector = require_object(topology.get("selector"), "topology.selector")
    selector_value = require_nonempty_string(selector.get("value"), "topology.selector.value")
    resolved = require_nonempty_string(selector.get("resolvedWorktreeId"), "topology.selector.resolvedWorktreeId")
    receipt = require_nonempty_string(selector.get("workerStartReceiptWorktreeId"), "topology.selector.workerStartReceiptWorktreeId")
    findings: list[Finding] = []
    if not ((selector_value.startswith("id:") or selector_value.startswith("path:")) and selector_value.split(":", 1)[1]):
        findings.append(Finding("ambiguous_worktree_selector", "v3 requires a non-empty exact id: or path: worktree selector"))
    if resolved != requested or receipt != requested:
        findings.append(Finding("worktree_selector_receipt_mismatch", "selector resolution and worker-start receipt must equal requested worktree"))
    if placement == "task_root":
        if requested != root:
            findings.append(Finding("task_root_placement_mismatch", "task-root roles must execute in taskRootWorktreeId"))
    elif placement == "delegated_child":
        child = require_object(topology.get("delegatedChild"), "topology.delegatedChild")
        required = ("taskRootWorktreeId", "parentWorktreeId", "depth", "closedReasonCode", "parentCheckpointRef", "parentCheckpointHead", "parentCheckpointDigest", "selectedGitBaseRef", "selectedGitBaseCommit", "actualChildHead", "pathClaims", "domainClaims", "predecessor", "validatorId", "integrationOwnerId")
        for field in required:
            if field not in child:
                raise ValueError(f"topology.delegatedChild.{field} is required")
        if child["taskRootWorktreeId"] != root or child["parentWorktreeId"] == requested:
            findings.append(Finding("orphan_delegated_child", "child must name its task root and a distinct direct parent"))
        depth = require_count(child["depth"], "topology.delegatedChild.depth", minimum=1)
        reason = require_nonempty_string(child["closedReasonCode"], "topology.delegatedChild.closedReasonCode")
        if reason not in CHILD_REASON_CODES:
            findings.append(Finding("invalid_delegated_child_reason", "child reason is outside the closed exception set"))
        if depth > 2 or (depth == 2 and reason not in {"immutable_checkpoint_recovery", "broad_or_destructive_tooling"}):
            findings.append(Finding("delegated_child_depth_exceeded", "depth 2 requires recovery or containment reason; deeper children are denied"))
        for field in ("parentCheckpointHead", "selectedGitBaseCommit", "actualChildHead"):
            require_commit_id(child[field], f"topology.delegatedChild.{field}")
        require_digest(child["parentCheckpointDigest"], "topology.delegatedChild.parentCheckpointDigest")
        require_paths(child["pathClaims"], "topology.delegatedChild.pathClaims")
        require_conflict_domains(child["domainClaims"], "topology.delegatedChild.domainClaims")
        for field in ("closedReasonCode", "parentCheckpointRef", "selectedGitBaseRef", "predecessor", "validatorId", "integrationOwnerId"):
            require_nonempty_string(child[field], f"topology.delegatedChild.{field}")
    else:
        raise ValueError("topology.placement must be task_root or delegated_child")
    active_children = topology.get("activeDelegatedChildren")
    if not isinstance(active_children, list):
        raise ValueError("topology.activeDelegatedChildren must be an array")
    if len(active_children) > 3:
        findings.append(Finding("active_delegated_child_limit", "a task root may have at most three active delegated children"))
    descendants = topology.get("descendants")
    if not isinstance(descendants, list):
        raise ValueError("topology.descendants must be an array")
    unsettled = [item for item in descendants if not isinstance(item, dict) or item.get("state") != "settled"]
    if unsettled and data.get("operation") in {"integrate", "retire", "abandon"}:
        findings.append(Finding("unresolved_descendant", "parent/root action is blocked until every descendant settles leaf-to-parent"))
    if data.get("operation") == "integrate":
        target = require_nonempty_string(topology.get("integrationTargetWorktreeId"), "topology.integrationTargetWorktreeId")
        external_delivery = topology.get("externalDelivery")
        if not isinstance(external_delivery, bool):
            raise ValueError("topology.externalDelivery must be a boolean")
        if placement == "delegated_child":
            child = require_object(topology.get("delegatedChild"), "topology.delegatedChild")
            if topology.get("integrationKind") != "vertical" or target != child.get("parentWorktreeId") or external_delivery:
                findings.append(Finding("child_external_delivery_forbidden", "child integration must be vertical, direct-parent-only, and non-external"))
        elif unsettled:
            findings.append(Finding("non_leaf_integration_blocked", "root horizontal integration requires all descendants settled"))
        elif topology.get("integrationKind") != "horizontal":
            findings.append(Finding("root_horizontal_integration_required", "only task root may perform horizontal integration"))
    return findings


def evaluate(data: dict[str, Any], baseline: GitBaseline) -> Report:
    version = data.get("schemaVersion")
    if version == 2:
        report = _evaluate_v2(data, baseline)
        return replace(report, findings=report.findings + (Finding("legacy_topology_unavailable", "v2 input is compatible but cannot claim task-root topology readiness"), Finding("topology_migration_required", "supply v3 topology evidence before claiming root-only readiness")))
    if version not in {3, 4, 5}:
        raise ValueError("schemaVersion must equal 2, 3, 4, or 5")
    legacy_data = dict(data)
    legacy_data["schemaVersion"] = 2
    report = _evaluate_v2(legacy_data, baseline)
    findings = _topology_findings(data)
    if version == 3:
        findings.extend([
            Finding("legacy_generated_outputs_unavailable", "v3 input cannot prove which commands may create ignored or untracked outputs"),
            Finding("generated_outputs_migration_required", "supply v4 generated-output provenance before dispatching filesystem-producing validation"),
        ])
    else:
        findings.extend(generated_output_findings(data, baseline))
    if findings and report.decision.startswith("allow"):
        decision = "deny_topology" if any(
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
        ) else ("deny_config" if version in {4, 5} else report.decision)
        return replace(report, decision=decision, findings=report.findings + tuple(findings))
    return replace(report, findings=report.findings + tuple(findings))


def print_markdown(report: Report) -> None:
    print("# Shared Worktree Preflight")
    print()
    print(f"- decision: `{report.decision}`")
    print(f"- assignment: `{report.assignment_id}`")
    print(f"- collaboration_mode: `{report.collaboration_mode}`")
    print(f"- execution_surface: `{report.execution_surface}`")
    print(f"- operation: `{report.operation}`")
    print(f"- repository_id: `{report.repository_id}`")
    print(f"- integration_target: `{report.integration_target_ref}`")
    print(f"- contribution_state: `{report.contribution_state}`")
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
    return 1 if report.decision in BLOCKING_DECISIONS else 0


if __name__ == "__main__":
    raise SystemExit(main())
