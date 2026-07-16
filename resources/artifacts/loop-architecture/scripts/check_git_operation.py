#!/usr/bin/env python3
"""Report Git operation readiness for loop work."""

from __future__ import annotations

import argparse
import json
import subprocess
from dataclasses import asdict, dataclass
from pathlib import Path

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
    allowed_branch_prefixes: list[str]
    current_branch_policy_ok: bool | None
    target_branch_policy_ok: bool | None
    status_entries: list[str]
    worktrees: list[WorktreeEntry]
    target_branch: str | None
    target_branch_checked_out_at: list[str]
    findings: list[Finding]


def run_git(args: list[str], cwd: Path) -> CommandResult:
    result = subprocess.run(
        ["git", *args],
        cwd=cwd,
        check=False,
        text=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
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


def build_report(
    cwd: Path,
    base_ref: str,
    target_branch: str | None,
    allowed_branch_prefixes: list[str],
) -> GitOperationReport:
    findings: list[Finding] = []
    worktree_path = str(cwd.resolve())

    root_result = run_git(["rev-parse", "--show-toplevel"], cwd)
    if not root_result.ok:
        findings.append(Finding("issue", worktree_path, "not inside a Git repository"))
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
            allowed_branch_prefixes=allowed_branch_prefixes,
            current_branch_policy_ok=None,
            target_branch_policy_ok=None,
            status_entries=[],
            worktrees=[],
            target_branch=target_branch,
            target_branch_checked_out_at=[],
            findings=findings,
        )

    repository_root = root_result.stdout
    repo = Path(repository_root)

    current_branch_result = run_git(["branch", "--show-current"], repo)
    current_branch = current_branch_result.stdout or None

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
        allowed_branch_prefixes=allowed_branch_prefixes,
        current_branch_policy_ok=current_branch_policy_ok,
        target_branch_policy_ok=target_branch_policy_ok,
        status_entries=status_entries,
        worktrees=worktrees,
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
    if report.target_branch:
        print(f"- target_branch: `{report.target_branch}`")
        print(f"- target_branch_checked_out_at: `{len(report.target_branch_checked_out_at)}`")
    print()
    print_report("Git Operation Findings", report.findings)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", default="origin/main", help="Remote base ref used for loop work.")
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
    report = build_report(Path.cwd(), args.base, args.target_branch, allowed_branch_prefixes)
    if args.format == "json":
        print(json.dumps(asdict(report), indent=2, sort_keys=True))
    else:
        print_markdown(report)
    return exit_code(report.findings, args.strict)


if __name__ == "__main__":
    raise SystemExit(main())
