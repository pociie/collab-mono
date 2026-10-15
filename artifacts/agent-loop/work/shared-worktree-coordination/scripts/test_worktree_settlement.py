#!/usr/bin/env python3
"""Tests for the report-only worktree settlement checker."""

from __future__ import annotations

import importlib.util
import json
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("worktree_settlement.py")
SCHEMA = SCRIPT.parent.parent / "schemas" / "worktree-settlement.schema.json"
SPEC = importlib.util.spec_from_file_location("worktree_settlement", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = MODULE
SPEC.loader.exec_module(MODULE)


def git(repo: Path, *args: str) -> None:
    subprocess.run(["git", *args], cwd=repo, check=True, capture_output=True, text=True)


def input_for(snapshot: object, **overrides: object) -> dict[str, object]:
    head = snapshot.head  # type: ignore[attr-defined]
    dirty_digest = snapshot.dirty_digest  # type: ignore[attr-defined]
    data: dict[str, object] = {
        "schemaVersion": 4,
        "operation": "assess_writer",
        "expectedHead": head,
        "expectedDirtyDigest": dirty_digest,
        "repository": {
            "id": "repo-1",
            "integrationTargetRef": "refs/heads/integration",
            "expectedTargetHead": head,
            "observedTargetHead": head,
        },
        "worktree": {
            "id": "worktree-1",
            "isDedicatedChild": True,
            "workspaceStatus": "in-progress",
            "commentState": "fresh",
        },
        "proposedAssignment": {
            "id": "writer-1",
            "sessionRef": "session-1",
            "access": "writer",
            "readPaths": [],
            "writePaths": ["src/owned.ts"],
            "conflictDomains": ["source:owned"],
            "mutableResources": [],
            "generatedOutputGroups": [],
            "toolEffectClass": "path_scoped_write",
            "sameAcceptedSlice": True,
            "longRunning": True,
            "crossModule": False,
            "commitExpected": True,
        },
        "dirtyOwnership": [],
        "activeAssignments": [],
        "checkpoint": {
            "state": "fresh",
            "ref": "checkpoint-1",
            "head": head,
            "dirtyDigest": dirty_digest,
        },
        "lifecycle": {
            "canonicalState": "active",
            "externalState": "active",
            "projectionState": "fresh",
            "unresolvedEvents": 0,
            "ownerResolved": True,
            "activeClaims": 0,
        },
        "contribution": {
            "state": "none",
            "commit": None,
            "reachable": False,
            "reviewAccepted": False,
            "integrated": False,
            "retainedRef": None,
        },
        "resources": {
            "externalEffectsState": "none",
            "activeTaskOwnedResources": 0,
            "activeTerminals": 0,
            "generatedEffects": [],
        },
        "approvals": {"abandon": False},
        "observations": [],
        "topology": {
            "taskRootWorktreeId": "worktree-1",
            "requestedWorktreeId": "worktree-1",
            "placement": "task_root",
            "integrationKind": "horizontal",
            "integrationTargetWorktreeId": "worktree-1",
            "externalDelivery": False,
            "selector": {"value": "id:worktree-1", "resolvedWorktreeId": "worktree-1", "workerStartReceiptWorktreeId": "worktree-1"},
            "activeDelegatedChildren": [],
            "descendants": [],
        },
    }
    data.update(overrides)
    return data


class WorktreeSettlementTests(unittest.TestCase):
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
        self.snapshot = MODULE.collect_snapshot(self.repo)

    def tearDown(self) -> None:
        self.temp.cleanup()

    def evaluate(self, data: dict[str, object], snapshot: object | None = None) -> object:
        return MODULE.evaluate(data, snapshot or MODULE.collect_snapshot(self.repo))

    def dirty_snapshot(self, path: str = "src/owned.ts") -> object:
        target = self.repo / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text("changed\n", encoding="utf-8")
        return MODULE.collect_snapshot(self.repo)

    def test_allows_verified_dedicated_child_writer(self) -> None:
        report = self.evaluate(input_for(self.snapshot), self.snapshot)
        self.assertEqual("allow_current_writer", report.decision)

    def test_schema_fences_exact_selector_and_descendant_shape(self) -> None:
        topology = json.loads(SCHEMA.read_text(encoding="utf-8"))["$defs"]["topology"]
        selector = topology["properties"]["selector"]["properties"]["value"]
        self.assertTrue(re.fullmatch(selector["pattern"], "id:worktree-1"))
        self.assertTrue(re.fullmatch(selector["pattern"], "path:/tmp/worktree"))
        self.assertIsNone(re.fullmatch(selector["pattern"], "name:worktree"))
        self.assertIsNone(re.fullmatch(selector["pattern"], "path:"))
        self.assertFalse(topology["properties"]["descendants"]["items"].get("additionalProperties", True))

    def test_legacy_input_is_compatible_but_not_topology_ready(self) -> None:
        data = input_for(self.snapshot)
        data["schemaVersion"] = 1
        data.pop("topology")
        report = self.evaluate(data, self.snapshot)
        self.assertEqual("allow_current_writer", report.decision)

    def test_v2_is_compatible_but_cannot_prove_generated_effects(self) -> None:
        data = input_for(self.snapshot)
        data["schemaVersion"] = 2
        data["resources"].pop("generatedEffects")  # type: ignore[union-attr]
        report = self.evaluate(data, self.snapshot)
        self.assertEqual("allow_current_writer", report.decision)
        self.assertIn("legacy_generated_effects_unavailable", [item.code for item in report.findings])

    def test_blocks_ref_change_until_generated_output_is_settled(self) -> None:
        data = input_for(self.snapshot, operation="change_ref")
        data["resources"]["generatedEffects"] = [{  # type: ignore[index]
            "id": "prisma-client",
            "producerAssignmentId": "writer-1",
            "producerCommand": "npm run prisma:generate",
            "sourceRef": self.snapshot.head,
            "pathRoots": ["generated/prisma"],
            "ignorePolicy": "ignored",
            "reproducibility": "reproducible",
            "settlementPolicy": "remove_before_ref_change",
            "state": "present",
            "evidenceRefs": ["package.json#scripts.prisma:generate"],
        }]
        report = self.evaluate(data, self.snapshot)
        self.assertEqual("require_safe_checkpoint", report.decision)
        self.assertIn("generated_output_ref_change_unsettled", [item.code for item in report.findings])

    def test_allows_ref_change_after_generated_output_settlement(self) -> None:
        data = input_for(self.snapshot, operation="change_ref")
        data["resources"]["generatedEffects"] = [{  # type: ignore[index]
            "id": "prisma-client",
            "producerAssignmentId": "writer-1",
            "producerCommand": "npm run prisma:generate",
            "sourceRef": self.snapshot.head,
            "pathRoots": ["generated/prisma"],
            "ignorePolicy": "ignored",
            "reproducibility": "reproducible",
            "settlementPolicy": "remove_before_ref_change",
            "state": "settled",
            "evidenceRefs": ["receipt:generated-output-removed"],
        }]
        report = self.evaluate(data, self.snapshot)
        self.assertEqual("allow_current_writer", report.decision)

    def test_ref_change_does_not_mask_existing_lifecycle_block(self) -> None:
        data = input_for(self.snapshot, operation="change_ref")
        data["lifecycle"]["unresolvedEvents"] = 1  # type: ignore[index]
        data["resources"]["generatedEffects"] = [{  # type: ignore[index]
            "id": "prisma-client",
            "producerAssignmentId": "writer-1",
            "producerCommand": "npm run prisma:generate",
            "sourceRef": self.snapshot.head,
            "pathRoots": ["generated/prisma"],
            "ignorePolicy": "ignored",
            "reproducibility": "reproducible",
            "settlementPolicy": "remove_before_ref_change",
            "state": "present",
            "evidenceRefs": ["package.json#scripts.prisma:generate"],
        }]
        report = self.evaluate(data, self.snapshot)
        self.assertEqual("require_lifecycle_reconciliation", report.decision)
        self.assertIn("generated_output_ref_change_unsettled", [item.code for item in report.findings])

    def test_reports_unknown_generated_output_provenance(self) -> None:
        data = input_for(self.snapshot)
        data["resources"]["generatedEffects"] = [{  # type: ignore[index]
            "id": "unknown-output",
            "producerAssignmentId": "writer-1",
            "producerCommand": "tool generate",
            "sourceRef": self.snapshot.head,
            "pathRoots": ["generated/output"],
            "ignorePolicy": "unknown",
            "reproducibility": "unknown",
            "settlementPolicy": "unknown",
            "state": "unknown",
            "evidenceRefs": ["observation:unclassified-output"],
        }]
        report = self.evaluate(data, self.snapshot)
        self.assertIn("worktree.generated_output_provenance_gap", report.improvement_signals)

    def test_blocks_ambiguous_selector_and_unsettled_descendant(self) -> None:
        data = input_for(self.snapshot)
        data["topology"]["selector"]["value"] = "active"  # type: ignore[index]
        data["topology"]["descendants"] = [{"state":"unknown"}]  # type: ignore[index]
        report = self.evaluate(data, self.snapshot)
        self.assertEqual("deny_topology", report.decision)

    def test_active_descendant_allows_dispatch_but_blocks_retirement(self) -> None:
        data = input_for(self.snapshot)
        data["topology"]["descendants"] = [{"state":"active"}]  # type: ignore[index]
        self.assertEqual("allow_current_writer", self.evaluate(data, self.snapshot).decision)
        data["operation"] = "retire"
        report = self.evaluate(data, self.snapshot)
        self.assertEqual("deny_retirement", report.decision)
        self.assertIn("unresolved_descendant", [item.code for item in report.findings])

    def test_allows_short_same_slice_dirty_current_checkout(self) -> None:
        snapshot = self.dirty_snapshot()
        data = input_for(snapshot)
        data["worktree"]["isDedicatedChild"] = False  # type: ignore[index]
        proposed = data["proposedAssignment"]  # type: ignore[assignment]
        proposed["longRunning"] = False  # type: ignore[index]
        proposed["commitExpected"] = False  # type: ignore[index]
        data["dirtyOwnership"] = [
            {"path": "src/owned.ts", "ownerAssignmentId": "writer-1"}
        ]
        report = self.evaluate(data, snapshot)
        self.assertEqual("allow_current_writer", report.decision)

    def test_allows_attributed_unrelated_dirty_work(self) -> None:
        snapshot = self.dirty_snapshot("notes.md")
        data = input_for(snapshot)
        data["dirtyOwnership"] = [
            {"path": "notes.md", "ownerAssignmentId": "writer-existing"}
        ]
        report = self.evaluate(data, snapshot)
        self.assertEqual("allow_current_writer", report.decision)

    def test_allows_disjoint_second_writer_in_current_worktree(self) -> None:
        data = input_for(self.snapshot)
        data["activeAssignments"] = [
            {
                "id": "writer-2",
                "sessionRef": "session-2",
                "worktreeId": "worktree-1",
                "access": "writer",
                "tracking": "tracked",
                "state": "active",
                "writePaths": ["docs/other.md"],
                "conflictDomains": ["docs:other"],
            }
        ]
        report = self.evaluate(data, self.snapshot)
        self.assertEqual("allow_disjoint_writer", report.decision)

    def test_serializes_integration_while_disjoint_writer_is_active(self) -> None:
        data = input_for(self.snapshot, operation="integrate")
        data["activeAssignments"] = [
            {
                "id": "writer-2",
                "sessionRef": "session-2",
                "worktreeId": "worktree-1",
                "access": "writer",
                "tracking": "tracked",
                "state": "active",
                "writePaths": ["docs/other.md"],
                "conflictDomains": ["docs:other"],
            }
        ]
        report = self.evaluate(data, self.snapshot)
        self.assertEqual("require_shared_resource_serialization", report.decision)

    def test_serializes_new_writer_while_active_peer_holds_git_ref_effect(self) -> None:
        data = input_for(self.snapshot)
        data["activeAssignments"] = [
            {
                "id": "writer-2",
                "sessionRef": "session-2",
                "worktreeId": "worktree-2",
                "access": "writer",
                "tracking": "tracked",
                "state": "active",
                "readPaths": [],
                "writePaths": ["docs/other.md"],
                "conflictDomains": ["docs:other"],
                "mutableResources": [],
                "generatedOutputGroups": [],
                "toolEffectClass": "git_ref_write",
            }
        ]
        report = self.evaluate(data, self.snapshot)
        self.assertEqual("require_shared_resource_serialization", report.decision)

    def test_long_running_task_root_writer_is_scope_admitted(self) -> None:
        data = input_for(self.snapshot)
        data["worktree"]["isDedicatedChild"] = False  # type: ignore[index]
        report = self.evaluate(data, self.snapshot)
        self.assertEqual("allow_current_writer", report.decision)
        self.assertIn("shared_writer_recovery_boundary", [item.code for item in report.findings])

    def test_requires_owner_resolution_for_overlapping_second_writer(self) -> None:
        data = input_for(self.snapshot)
        data["activeAssignments"] = [
            {
                "id": "writer-2",
                "sessionRef": "session-2",
                "worktreeId": "worktree-1",
                "access": "writer",
                "tracking": "tracked",
                "state": "active",
                "writePaths": ["src"],
                "conflictDomains": ["source:owned"],
            }
        ]
        report = self.evaluate(data, self.snapshot)
        self.assertEqual("require_owner_resolution", report.decision)

    def test_requires_owner_resolution_for_untracked_writer(self) -> None:
        data = input_for(self.snapshot)
        data["activeAssignments"] = [
            {
                "id": "writer-2",
                "sessionRef": None,
                "worktreeId": "worktree-1",
                "access": "writer",
                "tracking": "untracked",
                "state": "unknown",
                "writePaths": [],
                "conflictDomains": [],
            }
        ]
        report = self.evaluate(data, self.snapshot)
        self.assertEqual("require_owner_resolution", report.decision)
        self.assertIn("worktree.unknown_dirty_owner", report.improvement_signals)

    def test_requires_serial_predecessor_for_cross_worktree_semantic_conflict(self) -> None:
        data = input_for(self.snapshot)
        data["activeAssignments"] = [
            {
                "id": "writer-2",
                "sessionRef": "session-2",
                "worktreeId": "worktree-2",
                "access": "writer",
                "tracking": "tracked",
                "state": "active",
                "writePaths": ["tests/fixture.ts"],
                "conflictDomains": ["source:owned"],
            }
        ]
        report = self.evaluate(data, self.snapshot)
        self.assertEqual("require_serialized_predecessor", report.decision)

    def test_allows_read_only_audit_when_dirty_owner_is_unknown(self) -> None:
        snapshot = self.dirty_snapshot()
        data = input_for(snapshot)
        proposed = data["proposedAssignment"]  # type: ignore[assignment]
        proposed["access"] = "read_only"  # type: ignore[index]
        proposed["writePaths"] = []  # type: ignore[index]
        proposed["conflictDomains"] = []  # type: ignore[index]
        data["dirtyOwnership"] = [
            {"path": "src/owned.ts", "ownerAssignmentId": None}
        ]
        data["lifecycle"]["ownerResolved"] = False  # type: ignore[index]
        report = self.evaluate(data, snapshot)
        self.assertEqual("allow_read_only", report.decision)

    def test_requires_lifecycle_reconciliation_for_external_completion_gap(self) -> None:
        data = input_for(self.snapshot)
        data["lifecycle"]["externalState"] = "completed"  # type: ignore[index]
        report = self.evaluate(data, self.snapshot)
        self.assertEqual("require_lifecycle_reconciliation", report.decision)

    def test_requires_external_effect_reconciliation(self) -> None:
        data = input_for(self.snapshot)
        data["resources"]["externalEffectsState"] = "unknown"  # type: ignore[index]
        report = self.evaluate(data, self.snapshot)
        self.assertEqual("require_external_effect_reconciliation", report.decision)

    def test_requires_revalidation_when_target_head_changes(self) -> None:
        data = input_for(self.snapshot)
        data["repository"]["observedTargetHead"] = "0" * 40  # type: ignore[index]
        report = self.evaluate(data, self.snapshot)
        self.assertEqual("require_revalidation", report.decision)
        self.assertIn("worktree.target_drift", report.improvement_signals)

    def test_requires_revalidation_when_dirty_manifest_changes(self) -> None:
        data = input_for(self.snapshot)
        snapshot = self.dirty_snapshot()
        report = self.evaluate(data, snapshot)
        self.assertEqual("require_revalidation", report.decision)
        self.assertIn("worktree.stale_checkpoint", report.improvement_signals)

    def test_requires_safety_checkpoint_for_interrupted_dirty_work(self) -> None:
        snapshot = self.dirty_snapshot()
        data = input_for(snapshot, operation="settle_interruption")
        data["dirtyOwnership"] = [
            {"path": "src/owned.ts", "ownerAssignmentId": "writer-1"}
        ]
        data["checkpoint"] = {
            "state": "none",
            "ref": None,
            "head": None,
            "dirtyDigest": None,
        }
        report = self.evaluate(data, snapshot)
        self.assertEqual("require_safe_checkpoint", report.decision)

    def test_allows_recovery_planning_from_fresh_dirty_checkpoint(self) -> None:
        snapshot = self.dirty_snapshot()
        data = input_for(snapshot, operation="settle_interruption")
        data["dirtyOwnership"] = [
            {"path": "src/owned.ts", "ownerAssignmentId": "writer-1"}
        ]
        report = self.evaluate(data, snapshot)
        self.assertEqual("allow_recovery_planning", report.decision)

    def test_allows_read_only_review_of_orphaned_commit(self) -> None:
        data = input_for(self.snapshot, operation="settle_interruption")
        data["contribution"] = {
            "state": "orphaned_contribution",
            "commit": self.snapshot.head,
            "reachable": True,
            "reviewAccepted": False,
            "integrated": False,
            "retainedRef": "refs/heads/recovery",
        }
        report = self.evaluate(data, self.snapshot)
        self.assertEqual("allow_orphaned_commit_review", report.decision)

    def test_allows_retirement_only_after_full_settlement(self) -> None:
        data = input_for(self.snapshot, operation="retire")
        data["lifecycle"]["canonicalState"] = "completed"  # type: ignore[index]
        data["lifecycle"]["externalState"] = "completed"  # type: ignore[index]
        data["contribution"] = {
            "state": "integrated",
            "commit": self.snapshot.head,
            "reachable": True,
            "reviewAccepted": True,
            "integrated": True,
            "retainedRef": "refs/heads/integration",
        }
        report = self.evaluate(data, self.snapshot)
        self.assertEqual("allow_retirement", report.decision)

    def test_denies_retirement_with_active_terminal(self) -> None:
        data = input_for(self.snapshot, operation="retire")
        data["lifecycle"]["canonicalState"] = "completed"  # type: ignore[index]
        data["lifecycle"]["externalState"] = "completed"  # type: ignore[index]
        data["resources"]["activeTerminals"] = 1  # type: ignore[index]
        report = self.evaluate(data, self.snapshot)
        self.assertEqual("deny_retirement", report.decision)

    def test_preserves_approved_abandonment(self) -> None:
        snapshot = self.dirty_snapshot()
        data = input_for(snapshot, operation="abandon")
        data["dirtyOwnership"] = [
            {"path": "src/owned.ts", "ownerAssignmentId": "writer-1"}
        ]
        data["approvals"]["abandon"] = True  # type: ignore[index]
        report = self.evaluate(data, snapshot)
        self.assertEqual("preserve_and_abandon", report.decision)

    def test_reports_comment_drift_as_improvement_signal(self) -> None:
        data = input_for(self.snapshot)
        data["worktree"]["commentState"] = "stale"  # type: ignore[index]
        report = self.evaluate(data, self.snapshot)
        self.assertEqual("allow_current_writer", report.decision)
        self.assertIn("worktree.comment_git_state_drift", report.improvement_signals)

    def test_rejects_unknown_closed_vocabulary_value(self) -> None:
        data = input_for(self.snapshot)
        data["lifecycle"]["canonicalState"] = "done-ish"  # type: ignore[index]
        with self.assertRaisesRegex(ValueError, "lifecycle.canonicalState must be one of"):
            self.evaluate(data, self.snapshot)


if __name__ == "__main__":
    unittest.main()
