#!/usr/bin/env python3
"""Tests for the shared-worktree preflight checker."""

from __future__ import annotations

import importlib.util
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("shared_worktree_preflight.py")
SPEC = importlib.util.spec_from_file_location("shared_worktree_preflight", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = MODULE
SPEC.loader.exec_module(MODULE)


def git(repo: Path, *args: str) -> None:
    subprocess.run(["git", *args], cwd=repo, check=True, capture_output=True, text=True)


def input_for(**overrides: object) -> dict[str, object]:
    value: dict[str, object] = {
        "schemaVersion": 1,
        "proposedAssignment": {
            "id": "writer-1",
            "access": "writer",
            "collaborationMode": "shared_single_writer",
            "executionSurface": "current_worktree",
            "worktreeId": "worktree-main",
            "writePaths": ["src/owned.ts"],
            "retryFingerprint": None,
            "retryCount": 0,
            "retryLimit": 2,
        },
        "activeAssignments": [],
        "runtime": {
            "canonicalConsumerCount": 1,
            "unresolvedLifecycleEvents": 0,
            "pendingReviews": 0,
            "reviewCapacity": 1,
            "pendingIntegrations": 0,
            "integrationCapacity": 1,
        },
        "gates": {
            "independentReviewerId": "reviewer-1",
            "integrationOwnerId": "integrator-1",
            "nextPhaseDependsOn": ["accepted_revalidation", "scoped_integration"],
        },
    }
    value.update(overrides)
    return value


class PreflightTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory()
        self.repo = Path(self.temp.name)
        git(self.repo, "init", "-q")
        git(self.repo, "config", "user.email", "test@example.com")
        git(self.repo, "config", "user.name", "Test")
        (self.repo / "src").mkdir()
        (self.repo / "src" / "owned.ts").write_text("export {};\n", encoding="utf-8")
        git(self.repo, "add", "src/owned.ts")
        git(self.repo, "commit", "-qm", "initial")
        self.baseline = MODULE.collect_baseline(self.repo)

    def tearDown(self) -> None:
        self.temp.cleanup()

    def test_allows_clean_single_writer(self) -> None:
        report = MODULE.evaluate(input_for(), self.baseline)
        self.assertEqual("allow_single_writer", report.decision)

    def test_requires_child_for_unrelated_dirty_checkout(self) -> None:
        (self.repo / "notes.md").write_text("dirty\n", encoding="utf-8")
        report = MODULE.evaluate(input_for(), MODULE.collect_baseline(self.repo))
        self.assertEqual("require_isolated_child", report.decision)

    def test_denies_dirty_claim_overlap(self) -> None:
        (self.repo / "src" / "owned.ts").write_text("changed\n", encoding="utf-8")
        report = MODULE.evaluate(input_for(), MODULE.collect_baseline(self.repo))
        self.assertEqual("deny_overlap", report.decision)

    def test_denies_active_writer_overlap(self) -> None:
        data = input_for(
            activeAssignments=[
                {
                    "id": "writer-2",
                    "access": "writer",
                    "worktreeId": "worktree-main",
                    "writePaths": ["src"],
                }
            ]
        )
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_overlap", report.decision)

    def test_denies_lifecycle_divergence(self) -> None:
        data = input_for()
        data["runtime"]["unresolvedLifecycleEvents"] = 1  # type: ignore[index]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_lifecycle", report.decision)

    def test_routes_stale_full_baseline_to_child(self) -> None:
        data = input_for(expectedHead="0" * 40)
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("require_isolated_child", report.decision)

    def test_rejects_abbreviated_baseline(self) -> None:
        data = input_for(expectedHead=self.baseline.head[:7])
        with self.assertRaisesRegex(ValueError, "full lowercase hexadecimal"):
            MODULE.evaluate(data, self.baseline)

    def test_denies_review_backpressure(self) -> None:
        data = input_for()
        data["runtime"]["pendingReviews"] = 1  # type: ignore[index]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_backpressure", report.decision)

    def test_denies_exhausted_failure_fingerprint(self) -> None:
        data = input_for()
        data["proposedAssignment"]["retryCount"] = 2  # type: ignore[index]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_retry", report.decision)

    def test_requires_independent_acceptance_and_integration_gate(self) -> None:
        data = input_for()
        data["gates"]["nextPhaseDependsOn"] = ["accepted_revalidation"]  # type: ignore[index]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_config", report.decision)

    def test_routes_writer_to_new_child(self) -> None:
        data = input_for()
        proposed = data["proposedAssignment"]  # type: ignore[assignment]
        proposed["collaborationMode"] = "isolated_child_required"  # type: ignore[index]
        proposed["executionSurface"] = "new_child"  # type: ignore[index]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("require_isolated_child", report.decision)

    def test_allows_read_only_reviewer_on_dirty_checkout(self) -> None:
        (self.repo / "notes.md").write_text("dirty\n", encoding="utf-8")
        data = input_for()
        proposed = data["proposedAssignment"]  # type: ignore[assignment]
        proposed["access"] = "read_only"  # type: ignore[index]
        proposed["collaborationMode"] = "shared_read_only"  # type: ignore[index]
        proposed["writePaths"] = []  # type: ignore[index]
        report = MODULE.evaluate(data, MODULE.collect_baseline(self.repo))
        self.assertEqual("allow_read_only", report.decision)


if __name__ == "__main__":
    unittest.main()
