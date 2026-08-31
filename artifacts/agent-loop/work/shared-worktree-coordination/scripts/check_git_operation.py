#!/usr/bin/env python3
"""Report Git operation readiness for loop work."""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from dataclasses import asdict, dataclass
from pathlib import Path

AGENT_LOOP_SPEC_SCRIPTS = Path(__file__).resolve().parents[3] / "spec" / "scripts"
sys.path.insert(0, str(AGENT_LOOP_SPEC_SCRIPTS))

from _loop_checks import Finding, exit_code, print_report


@dataclass(frozen=True)
class CommandResult:
    ok: bool
    stdout: str
    stderr: str


@dataclass(frozen=True)
class WorktreeEntry:
    path: str
    head: str | None
    branch: str | None
    inspectable: bool | None = None
    dirty_entry_count: int | None = None
    upstream: str | None = None
    branch_policy_ok: bool | None = None


@dataclass(frozen=True)
class DeliveryTargetReport:
    requested: bool
    complete: bool | None
    locally_consistent: bool | None
    base_repository: str | None
    base_remote: str | None
    base_remote_url: str | None
    expected_base_sha: str | None
    observed_base_sha: str | None
    base_matches_expected: bool | None
    push_remote: str | None
    push_remote_url: str | None
    head_repository: str | None
    head_branch: str | None
    pr_repository: str | None
    pr_base: str | None
    same_repository_delivery: bool | None
    provider_pr_check_required: bool


@dataclass(frozen=True)
class GitOperationReport:
    repository_root: str | None
    worktree_path: str
    current_branch: str | None
    current_head: str | None
    upstream: str | None
    upstream_behind: int | None
    upstream_ahead: int | None
    base_ref: str
    base_exists: bool
    base_is_ancestor: bool | None
    delivery_target: DeliveryTargetReport
    allowed_branch_prefixes: list[str]
    current_branch_policy_ok: bool | None
    target_branch_policy_ok: bool | None
    status_entries: list[str]
    worktrees: list[WorktreeEntry]
    inspected_all_worktrees: bool
    dirty_worktree_count: int | None
    worktree_without_upstream_count: int | None
    worktree_branch_policy_mismatch_count: int | None
    target_branch: str | None
    target_branch_checked_out_at: list[str]
    findings: list[Finding]


def run_git(args: list[str], cwd: Path) -> CommandResult:
    try:
        result = subprocess.run(
            ["git", *args],
            cwd=cwd,
            check=False,
            text=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )
    except OSError as error:
        return CommandResult(False, "", str(error))
    return CommandResult(result.returncode == 0, result.stdout.strip(), result.stderr.strip())


def parse_worktrees(text: str) -> list[WorktreeEntry]:
    entries: list[WorktreeEntry] = []
    current: dict[str, str] = {}

    def flush() -> None:
        if not current:
            return
        entries.append(
            WorktreeEntry(
                path=current.get("worktree", ""),
                head=current.get("HEAD"),
                branch=current.get("branch"),
            )
        )
        current.clear()

    for line in text.splitlines():
        if not line:
            flush()
            continue
        key, _, value = line.partition(" ")
        current[key] = value
    flush()
    return entries


def branch_ref(branch: str | None) -> str | None:
    if not branch:
        return None
    if branch.startswith("refs/heads/"):
        return branch
    return f"refs/heads/{branch}"


def is_allowed_work_branch(branch: str | None, allowed_prefixes: list[str]) -> bool | None:
    if not branch:
        return None
    if branch == "main":
        return False
    return any(branch.startswith(prefix) for prefix in allowed_prefixes)


def short_branch(branch: str | None) -> str | None:
    if not branch:
        return None
    return branch.removeprefix("refs/heads/")


def inspect_worktrees(
    entries: list[WorktreeEntry], allowed_prefixes: list[str]
) -> list[WorktreeEntry]:
    inspected: list[WorktreeEntry] = []
    for entry in entries:
        path = Path(entry.path)
        status_result = run_git(["status", "--porcelain=v1"], path)
        upstream_result = run_git(
            ["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"], path
        )
        branch = short_branch(entry.branch)
        inspected.append(
            WorktreeEntry(
                path=entry.path,
                head=entry.head,
                branch=entry.branch,
                inspectable=status_result.ok,
                dirty_entry_count=(
                    len(status_result.stdout.splitlines()) if status_result.ok and status_result.stdout else 0
                )
                if status_result.ok
                else None,
                upstream=upstream_result.stdout if upstream_result.ok else None,
                branch_policy_ok=(
                    is_allowed_work_branch(branch, allowed_prefixes)
                    if branch and branch != "main"
                    else None
                ),
            )
        )
    return inspected


def repository_slug_ok(value: str) -> bool:
    owner, separator, repository = value.partition("/")
    return bool(owner and separator and repository and "/" not in repository)


def build_delivery_target_report(
    repo: Path | None,
    report_path: str,
    base_ref: str,
    current_branch: str | None,
    allowed_prefixes: list[str],
    findings: list[Finding],
    *,
    base_repository: str | None,
    base_remote: str | None,
    expected_base_sha: str | None,
    push_remote: str | None,
    head_repository: str | None,
    head_branch: str | None,
    pr_repository: str | None,
    pr_base: str | None,
) -> DeliveryTargetReport:
    values = {
        "base repository": base_repository,
        "base remote": base_remote,
        "expected base SHA": expected_base_sha,
        "push remote": push_remote,
        "head repository": head_repository,
        "head branch": head_branch,
        "PR repository": pr_repository,
        "PR base": pr_base,
    }
    requested = any(value is not None for value in values.values())
    if not requested:
        return DeliveryTargetReport(
            requested=False,
            complete=None,
            locally_consistent=None,
            base_repository=None,
            base_remote=None,
            base_remote_url=None,
            expected_base_sha=None,
            observed_base_sha=None,
            base_matches_expected=None,
            push_remote=None,
            push_remote_url=None,
            head_repository=None,
            head_branch=None,
            pr_repository=None,
            pr_base=None,
            same_repository_delivery=None,
            provider_pr_check_required=False,
        )

    missing = [name for name, value in values.items() if not value]
    for name in missing:
        findings.append(Finding("warning", report_path, f"delivery target is missing `{name}`"))

    complete = not missing
    base_remote_url: str | None = None
    push_remote_url: str | None = None
    observed_base_sha: str | None = None
    base_matches_expected: bool | None = None
    consistency_checks: list[bool] = []

    if repo and base_remote:
        result = run_git(["remote", "get-url", base_remote], repo)
        base_remote_url = result.stdout if result.ok else None
        consistency_checks.append(result.ok)
        if not result.ok:
            findings.append(Finding("warning", report_path, f"base remote `{base_remote}` is not configured"))
        remote_prefixes = (f"{base_remote}/", f"refs/remotes/{base_remote}/")
        ref_matches_remote = base_ref.startswith(remote_prefixes)
        consistency_checks.append(ref_matches_remote)
        if not ref_matches_remote:
            findings.append(
                Finding("warning", report_path, f"base ref `{base_ref}` is not namespaced by base remote `{base_remote}`")
            )

    if repo and push_remote:
        result = run_git(["remote", "get-url", push_remote], repo)
        push_remote_url = result.stdout if result.ok else None
        consistency_checks.append(result.ok)
        if not result.ok:
            findings.append(Finding("warning", report_path, f"push remote `{push_remote}` is not configured"))

    if repo:
        observed = run_git(["rev-parse", "--verify", f"{base_ref}^{{commit}}"], repo)
        observed_base_sha = observed.stdout if observed.ok else None
    if expected_base_sha:
        full_object_id = bool(re.fullmatch(r"[0-9a-fA-F]{40}|[0-9a-fA-F]{64}", expected_base_sha))
        consistency_checks.append(full_object_id)
        if not full_object_id:
            findings.append(Finding("warning", report_path, "expected base SHA must be a full Git object id"))
        base_matches_expected = bool(
            observed_base_sha and observed_base_sha.lower() == expected_base_sha.lower()
        )
        consistency_checks.append(base_matches_expected)
        if not base_matches_expected:
            findings.append(
                Finding(
                    "warning",
                    report_path,
                    f"observed base `{observed_base_sha or 'unknown'}` does not match frozen base `{expected_base_sha}`",
                )
            )

    for label, repository in (
        ("base repository", base_repository),
        ("head repository", head_repository),
        ("PR repository", pr_repository),
    ):
        if repository:
            valid = repository_slug_ok(repository)
            consistency_checks.append(valid)
            if not valid:
                findings.append(Finding("warning", report_path, f"{label} `{repository}` must use `owner/repository` form"))

    if base_repository and pr_repository:
        target_matches_base = base_repository == pr_repository
        consistency_checks.append(target_matches_base)
        if not target_matches_base:
            findings.append(
                Finding(
                    "warning",
                    report_path,
                    f"PR repository `{pr_repository}` does not match base repository `{base_repository}`",
                )
            )

    if head_branch:
        branch_policy_ok = is_allowed_work_branch(head_branch, allowed_prefixes)
        consistency_checks.append(branch_policy_ok is True)
        if branch_policy_ok is not True:
            findings.append(Finding("warning", report_path, f"head branch `{head_branch}` violates work branch policy"))
        if current_branch:
            matches_current = head_branch == current_branch
            consistency_checks.append(matches_current)
            if not matches_current:
                findings.append(
                    Finding("warning", report_path, f"head branch `{head_branch}` does not match current branch `{current_branch}`")
                )
        else:
            consistency_checks.append(False)
            findings.append(Finding("warning", report_path, "delivery head is detached; a named current branch is required"))

    locally_consistent = complete and all(consistency_checks) if consistency_checks else complete
    return DeliveryTargetReport(
        requested=True,
        complete=complete,
        locally_consistent=locally_consistent,
        base_repository=base_repository,
        base_remote=base_remote,
        base_remote_url=base_remote_url,
        expected_base_sha=expected_base_sha,
        observed_base_sha=observed_base_sha,
        base_matches_expected=base_matches_expected,
        push_remote=push_remote,
        push_remote_url=push_remote_url,
        head_repository=head_repository,
        head_branch=head_branch,
        pr_repository=pr_repository,
        pr_base=pr_base,
        same_repository_delivery=(
            len({base_repository, head_repository, pr_repository}) == 1
            if base_repository and head_repository and pr_repository
            else None
        ),
        provider_pr_check_required=True,
    )


def build_report(
    cwd: Path,
    base_ref: str,
    target_branch: str | None,
    allowed_branch_prefixes: list[str],
    *,
    base_repository: str | None = None,
    base_remote: str | None = None,
    expected_base_sha: str | None = None,
    push_remote: str | None = None,
    head_repository: str | None = None,
    head_branch: str | None = None,
    pr_repository: str | None = None,
    pr_base: str | None = None,
    inspect_all_worktrees: bool = False,
) -> GitOperationReport:
    findings: list[Finding] = []
    worktree_path = str(cwd.resolve())

    root_result = run_git(["rev-parse", "--show-toplevel"], cwd)
    if not root_result.ok:
        findings.append(Finding("issue", worktree_path, "not inside a Git repository"))
        delivery_target = build_delivery_target_report(
            None,
            worktree_path,
            base_ref,
            None,
            allowed_branch_prefixes,
            findings,
            base_repository=base_repository,
            base_remote=base_remote,
            expected_base_sha=expected_base_sha,
            push_remote=push_remote,
            head_repository=head_repository,
            head_branch=head_branch,
            pr_repository=pr_repository,
            pr_base=pr_base,
        )
        return GitOperationReport(
            repository_root=None,
            worktree_path=worktree_path,
            current_branch=None,
            current_head=None,
            upstream=None,
            upstream_behind=None,
            upstream_ahead=None,
            base_ref=base_ref,
            base_exists=False,
            base_is_ancestor=None,
            delivery_target=delivery_target,
            allowed_branch_prefixes=allowed_branch_prefixes,
            current_branch_policy_ok=None,
            target_branch_policy_ok=None,
            status_entries=[],
            worktrees=[],
            inspected_all_worktrees=inspect_all_worktrees,
            dirty_worktree_count=None,
            worktree_without_upstream_count=None,
            worktree_branch_policy_mismatch_count=None,
            target_branch=target_branch,
            target_branch_checked_out_at=[],
            findings=findings,
        )

    repository_root = root_result.stdout
    repo = Path(repository_root)

    current_branch_result = run_git(["branch", "--show-current"], repo)
    current_branch = current_branch_result.stdout or None

    delivery_target = build_delivery_target_report(
        repo,
        repository_root,
        base_ref,
        current_branch,
        allowed_branch_prefixes,
        findings,
        base_repository=base_repository,
        base_remote=base_remote,
        expected_base_sha=expected_base_sha,
        push_remote=push_remote,
        head_repository=head_repository,
        head_branch=head_branch,
        pr_repository=pr_repository,
        pr_base=pr_base,
    )

    current_branch_policy_ok = is_allowed_work_branch(current_branch, allowed_branch_prefixes)
    if current_branch == "main":
        findings.append(
            Finding(
                "warning",
                repository_root,
                "current branch is `main`; loop implementation work should use a pull-request branch",
            )
        )
    elif current_branch_policy_ok is False:
        findings.append(
            Finding(
                "warning",
                repository_root,
                f"current branch `{current_branch}` does not match allowed work branch prefixes: "
                + ", ".join(f"`{item}`" for item in allowed_branch_prefixes),
            )
        )

    head_result = run_git(["rev-parse", "--short", "HEAD"], repo)
    current_head = head_result.stdout if head_result.ok else None

    status_result = run_git(["status", "--short"], repo)
    status_entries = status_result.stdout.splitlines() if status_result.stdout else []
    if status_entries:
        findings.append(
            Finding(
                "warning",
                repository_root,
                f"dirty checkout has {len(status_entries)} status entries; avoid mixing unrelated changes",
            )
        )

    base_result = run_git(["rev-parse", "--verify", "--quiet", f"{base_ref}^{{commit}}"], repo)
    base_exists = base_result.ok
    base_is_ancestor: bool | None = None
    if not base_exists:
        findings.append(Finding("warning", repository_root, f"base ref `{base_ref}` is not available locally"))
    else:
        ancestor_result = run_git(["merge-base", "--is-ancestor", base_ref, "HEAD"], repo)
        base_is_ancestor = ancestor_result.ok
        if not base_is_ancestor:
            findings.append(Finding("warning", repository_root, f"HEAD does not contain `{base_ref}`"))

    upstream_result = run_git(["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"], repo)
    upstream = upstream_result.stdout if upstream_result.ok else None
    upstream_behind: int | None = None
    upstream_ahead: int | None = None
    if upstream:
        counts_result = run_git(["rev-list", "--left-right", "--count", f"{upstream}...HEAD"], repo)
        if counts_result.ok:
            behind_text, _, ahead_text = counts_result.stdout.partition("\t")
            if not ahead_text:
                behind_text, _, ahead_text = counts_result.stdout.partition(" ")
            try:
                upstream_behind = int(behind_text)
                upstream_ahead = int(ahead_text)
            except ValueError:
                findings.append(Finding("warning", repository_root, "could not parse upstream ahead/behind counts"))
    elif current_branch:
        findings.append(Finding("warning", repository_root, f"branch `{current_branch}` has no upstream"))

    worktrees_result = run_git(["worktree", "list", "--porcelain"], repo)
    worktrees = parse_worktrees(worktrees_result.stdout) if worktrees_result.ok else []
    dirty_worktree_count: int | None = None
    worktree_without_upstream_count: int | None = None
    worktree_branch_policy_mismatch_count: int | None = None
    if inspect_all_worktrees:
        worktrees = inspect_worktrees(worktrees, allowed_branch_prefixes)
        dirty_worktree_count = sum(
            1 for item in worktrees if item.dirty_entry_count is not None and item.dirty_entry_count > 0
        )
        worktree_without_upstream_count = sum(
            1
            for item in worktrees
            if short_branch(item.branch) not in (None, "main") and item.upstream is None
        )
        worktree_branch_policy_mismatch_count = sum(
            1 for item in worktrees if item.branch_policy_ok is False
        )
        if dirty_worktree_count:
            findings.append(
                Finding(
                    "warning",
                    repository_root,
                    f"repository has {dirty_worktree_count} dirty worktree(s); settle ownership before cross-worktree integration",
                )
            )
        if worktree_without_upstream_count:
            findings.append(
                Finding(
                    "warning",
                    repository_root,
                    f"repository has {worktree_without_upstream_count} non-main worktree branch(es) without upstream",
                )
            )
        if worktree_branch_policy_mismatch_count:
            findings.append(
                Finding(
                    "warning",
                    repository_root,
                    f"repository has {worktree_branch_policy_mismatch_count} worktree branch(es) outside allowed prefixes",
                )
            )
    target_ref = branch_ref(target_branch)
    target_branch_policy_ok = is_allowed_work_branch(target_branch, allowed_branch_prefixes)
    if target_branch and target_branch_policy_ok is False:
        findings.append(
            Finding(
                "warning",
                repository_root,
                f"target branch `{target_branch}` does not match allowed work branch prefixes: "
                + ", ".join(f"`{item}`" for item in allowed_branch_prefixes),
            )
        )
    target_branch_checked_out_at = [
        item.path for item in worktrees if target_ref and item.branch == target_ref
    ]
    if target_branch_checked_out_at:
        findings.append(
            Finding(
                "warning",
                repository_root,
                f"target branch `{target_branch}` is already checked out in {len(target_branch_checked_out_at)} worktree(s)",
            )
        )

    return GitOperationReport(
        repository_root=repository_root,
        worktree_path=worktree_path,
        current_branch=current_branch,
        current_head=current_head,
        upstream=upstream,
        upstream_behind=upstream_behind,
        upstream_ahead=upstream_ahead,
        base_ref=base_ref,
        base_exists=base_exists,
        base_is_ancestor=base_is_ancestor,
        delivery_target=delivery_target,
        allowed_branch_prefixes=allowed_branch_prefixes,
        current_branch_policy_ok=current_branch_policy_ok,
        target_branch_policy_ok=target_branch_policy_ok,
        status_entries=status_entries,
        worktrees=worktrees,
        inspected_all_worktrees=inspect_all_worktrees,
        dirty_worktree_count=dirty_worktree_count,
        worktree_without_upstream_count=worktree_without_upstream_count,
        worktree_branch_policy_mismatch_count=worktree_branch_policy_mismatch_count,
        target_branch=target_branch,
        target_branch_checked_out_at=target_branch_checked_out_at,
        findings=findings,
    )


def print_markdown(report: GitOperationReport) -> None:
    print("# Git Operation Check")
    print()
    print(f"- repository_root: `{report.repository_root or 'none'}`")
    print(f"- worktree_path: `{report.worktree_path}`")
    print(f"- current_branch: `{report.current_branch or 'detached'}`")
    print(f"- current_head: `{report.current_head or 'unknown'}`")
    print(f"- upstream: `{report.upstream or 'none'}`")
    print(f"- upstream_behind: `{report.upstream_behind if report.upstream_behind is not None else 'unknown'}`")
    print(f"- upstream_ahead: `{report.upstream_ahead if report.upstream_ahead is not None else 'unknown'}`")
    print(f"- base_ref: `{report.base_ref}`")
    print(f"- base_exists: `{str(report.base_exists).lower()}`")
    print(
        f"- base_is_ancestor: `{str(report.base_is_ancestor).lower() if report.base_is_ancestor is not None else 'unknown'}`"
    )
    print(f"- delivery_target_requested: `{str(report.delivery_target.requested).lower()}`")
    if report.delivery_target.requested:
        print(f"- delivery_target_complete: `{str(report.delivery_target.complete).lower()}`")
        print(
            f"- delivery_target_locally_consistent: `{str(report.delivery_target.locally_consistent).lower()}`"
        )
        print(f"- base_repository: `{report.delivery_target.base_repository or 'none'}`")
        print(f"- base_remote: `{report.delivery_target.base_remote or 'none'}`")
        print(f"- base_remote_url: `{report.delivery_target.base_remote_url or 'none'}`")
        print(f"- expected_base_sha: `{report.delivery_target.expected_base_sha or 'none'}`")
        print(f"- observed_base_sha: `{report.delivery_target.observed_base_sha or 'unknown'}`")
        print(
            f"- base_matches_expected: `{str(report.delivery_target.base_matches_expected).lower() if report.delivery_target.base_matches_expected is not None else 'unknown'}`"
        )
        print(f"- push_remote: `{report.delivery_target.push_remote or 'none'}`")
        print(f"- push_remote_url: `{report.delivery_target.push_remote_url or 'none'}`")
        print(f"- head_repository: `{report.delivery_target.head_repository or 'none'}`")
        print(f"- head_branch: `{report.delivery_target.head_branch or 'none'}`")
        print(f"- pr_repository: `{report.delivery_target.pr_repository or 'none'}`")
        print(f"- pr_base: `{report.delivery_target.pr_base or 'none'}`")
        print(
            f"- same_repository_delivery: `{str(report.delivery_target.same_repository_delivery).lower() if report.delivery_target.same_repository_delivery is not None else 'unknown'}`"
        )
        print("- provider_pr_check_required: `true`")
    print(f"- allowed_branch_prefixes: `{', '.join(report.allowed_branch_prefixes)}`")
    print(
        f"- current_branch_policy_ok: `{str(report.current_branch_policy_ok).lower() if report.current_branch_policy_ok is not None else 'unknown'}`"
    )
    if report.target_branch:
        print(
            f"- target_branch_policy_ok: `{str(report.target_branch_policy_ok).lower() if report.target_branch_policy_ok is not None else 'unknown'}`"
        )
    print(f"- dirty_status_entries: `{len(report.status_entries)}`")
    print(f"- worktree_count: `{len(report.worktrees)}`")
    print(f"- inspected_all_worktrees: `{str(report.inspected_all_worktrees).lower()}`")
    if report.inspected_all_worktrees:
        print(f"- dirty_worktree_count: `{report.dirty_worktree_count}`")
        print(f"- worktree_without_upstream_count: `{report.worktree_without_upstream_count}`")
        print(
            f"- worktree_branch_policy_mismatch_count: `{report.worktree_branch_policy_mismatch_count}`"
        )
    if report.target_branch:
        print(f"- target_branch: `{report.target_branch}`")
        print(f"- target_branch_checked_out_at: `{len(report.target_branch_checked_out_at)}`")
    print()
    print_report("Git Operation Findings", report.findings)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", default="origin/main", help="Remote base ref used for loop work.")
    parser.add_argument("--base-repository", help="Base repository in owner/repository form.")
    parser.add_argument("--base-remote", help="Remote name that owns the selected base ref.")
    parser.add_argument("--expected-base-sha", help="Frozen full commit id expected for the selected base ref.")
    parser.add_argument("--push-remote", help="Writable remote that will receive the head branch.")
    parser.add_argument("--head-repository", help="Head repository in owner/repository form.")
    parser.add_argument("--head-branch", help="Head branch that will be pushed and proposed.")
    parser.add_argument("--pr-repository", help="Pull-request target repository in owner/repository form.")
    parser.add_argument("--pr-base", help="Pull-request target base branch.")
    parser.add_argument(
        "--all-worktrees",
        action="store_true",
        help="Inspect dirty, upstream, and branch-policy state for every registered worktree.",
    )
    parser.add_argument("--target-branch", help="Optional branch name intended for the next worktree.")
    parser.add_argument(
        "--allowed-branch-prefix",
        action="append",
        dest="allowed_branch_prefixes",
        default=None,
        help="Allowed work branch prefix. May be passed multiple times.",
    )
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    parser.add_argument("--strict", action="store_true", help="Exit non-zero on warnings as well as issues.")
    args = parser.parse_args()

    allowed_branch_prefixes = args.allowed_branch_prefixes or [
        "agent/",
        "docs/",
        "infra/",
        "fix/",
        "hotfix/",
    ]
    report = build_report(
        Path.cwd(),
        args.base,
        args.target_branch,
        allowed_branch_prefixes,
        base_repository=args.base_repository,
        base_remote=args.base_remote,
        expected_base_sha=args.expected_base_sha,
        push_remote=args.push_remote,
        head_repository=args.head_repository,
        head_branch=args.head_branch,
        pr_repository=args.pr_repository,
        pr_base=args.pr_base,
        inspect_all_worktrees=args.all_worktrees,
    )
    if args.format == "json":
        print(json.dumps(asdict(report), indent=2, sort_keys=True))
    else:
        print_markdown(report)
    return exit_code(report.findings, args.strict)


if __name__ == "__main__":
    raise SystemExit(main())
