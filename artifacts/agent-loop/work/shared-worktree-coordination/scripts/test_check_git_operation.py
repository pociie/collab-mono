#!/usr/bin/env python3
"""Tests for the shared-worktree Git operation Checker."""

from __future__ import annotations

import importlib.util
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))
SPEC = importlib.util.spec_from_file_location(
    "check_git_operation", SCRIPT_DIR / "check_git_operation.py"
)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = MODULE
SPEC.loader.exec_module(MODULE)


class GitOperationCheckTest(unittest.TestCase):
    def setUp(self) -> None:
        self.temporary_directory = tempfile.TemporaryDirectory()
        root = Path(self.temporary_directory.name)
        self.repository = root / "repository"
        self.base_remote = root / "base.git"
        self.push_remote = root / "fork.git"

        self.git("init", "--bare", str(self.base_remote), cwd=root)
        self.git("init", "--bare", str(self.push_remote), cwd=root)
        self.git("init", "-b", "main", str(self.repository), cwd=root)
        (self.repository / "README.md").write_text("test\n", encoding="utf-8")
        self.git("add", "README.md")
        self.git(
            "-c",
            "user.name=Loop Test",
            "-c",
            "user.email=loop@example.com",
            "commit",
            "-m",
            "initial",
        )
        self.git("remote", "add", "base", str(self.base_remote))
        self.git("remote", "add", "fork", str(self.push_remote))
        self.git("push", "base", "main")
        self.git("checkout", "-b", "docs/delivery-target")
        self.base_sha = self.git("rev-parse", "base/main").stdout.strip()

    def tearDown(self) -> None:
        self.temporary_directory.cleanup()

    def git(
        self, *args: str, cwd: Path | None = None
    ) -> subprocess.CompletedProcess[str]:
        return subprocess.run(
            ["git", *args],
            cwd=cwd or self.repository,
            check=True,
            text=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )

    def build_delivery_report(self, **overrides: object):
        arguments: dict[str, object] = {
            "base_repository": "target-owner/repository",
            "base_remote": "base",
            "expected_base_sha": self.base_sha,
            "push_remote": "fork",
            "head_repository": "fork-owner/repository",
            "head_branch": "docs/delivery-target",
            "pr_repository": "target-owner/repository",
            "pr_base": "main",
            "inspect_all_worktrees": True,
        }
        arguments.update(overrides)
        return MODULE.build_report(
            self.repository,
            "base/main",
            None,
            ["agent/", "docs/", "infra/", "fix/", "hotfix/"],
            **arguments,
        )

    def test_complete_cross_repository_delivery_contract(self) -> None:
        report = self.build_delivery_report()

        self.assertTrue(report.delivery_target.requested)
        self.assertTrue(report.delivery_target.complete)
        self.assertTrue(report.delivery_target.locally_consistent)
        self.assertTrue(report.delivery_target.base_matches_expected)
        self.assertFalse(report.delivery_target.same_repository_delivery)
        self.assertEqual(report.delivery_target.base_remote_url, str(self.base_remote))
        self.assertEqual(report.delivery_target.push_remote_url, str(self.push_remote))
        self.assertEqual(report.dirty_worktree_count, 0)
        self.assertEqual(report.worktree_branch_policy_mismatch_count, 0)

    def test_partial_delivery_contract_reports_every_missing_field(self) -> None:
        report = MODULE.build_report(
            self.repository,
            "base/main",
            None,
            ["docs/"],
            base_remote="base",
        )

        self.assertTrue(report.delivery_target.requested)
        self.assertFalse(report.delivery_target.complete)
        messages = [finding.message for finding in report.findings]
        self.assertIn("delivery target is missing `base repository`", messages)
        self.assertIn("delivery target is missing `expected base SHA`", messages)
        self.assertIn("delivery target is missing `push remote`", messages)
        self.assertIn("delivery target is missing `PR repository`", messages)

    def test_mismatched_base_and_head_are_not_locally_consistent(self) -> None:
        report = self.build_delivery_report(
            expected_base_sha="0" * 40,
            head_branch="docs/another-delivery",
        )

        self.assertFalse(report.delivery_target.base_matches_expected)
        self.assertFalse(report.delivery_target.locally_consistent)
        messages = [finding.message for finding in report.findings]
        self.assertTrue(any("does not match frozen base" in message for message in messages))
        self.assertTrue(any("does not match current branch" in message for message in messages))

    def test_legacy_preflight_does_not_require_delivery_fields(self) -> None:
        report = MODULE.build_report(
            self.repository,
            "base/main",
            None,
            ["docs/"],
        )

        self.assertFalse(report.delivery_target.requested)
        self.assertIsNone(report.delivery_target.complete)
        self.assertFalse(report.inspected_all_worktrees)


if __name__ == "__main__":
    unittest.main()
