#!/usr/bin/env python3
"""Tests for the shared-worktree preflight checker."""

from __future__ import annotations

import importlib.util
import json
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("shared_worktree_preflight.py")
SCHEMA = SCRIPT.parent.parent / "schemas" / "shared-worktree-preflight.schema.json"
SPEC = importlib.util.spec_from_file_location("shared_worktree_preflight", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = MODULE
SPEC.loader.exec_module(MODULE)


def git(repo: Path, *args: str) -> None:
    subprocess.run(["git", *args], cwd=repo, check=True, capture_output=True, text=True)


CONTRACT_DIGEST = "a" * 64


def input_for(head: str, **overrides: object) -> dict[str, object]:
    value: dict[str, object] = {
        "schemaVersion": 5,
        "operation": "dispatch",
        "expectedHead": head,
        "repository": {
            "id": "repo-1",
            "integrationTargetRef": "refs/heads/integration",
            "observedIntegrationTargetHead": head,
        },
        "observedGoverningContracts": [
            {"id": "worktree-coordination", "digest": CONTRACT_DIGEST},
        ],
        "proposedAssignment": {
            "id": "writer-1",
            "access": "writer",
            "collaborationMode": "shared_single_writer",
            "executionSurface": "current_worktree",
            "worktreeId": "worktree-main",
            "readPaths": [],
            "writePaths": ["src/owned.ts"],
            "conflictDomains": ["source:owned"],
            "mutableResources": [],
            "generatedOutputGroups": [],
            "toolEffectClass": "path_scoped_write",
            "expectedIntegrationTargetHead": head,
            "governingContracts": [
                {"id": "worktree-coordination", "digest": CONTRACT_DIGEST},
            ],
            "integrationPredecessors": [],
            "generatedOutputs": [],
            "contributionState": "none",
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
        "topology": {
            "taskRootWorktreeId": "worktree-main",
            "requestedWorktreeId": "worktree-main",
            "placement": "task_root",
            "integrationKind": "horizontal",
            "integrationTargetWorktreeId": "worktree-main",
            "externalDelivery": False,
            "selector": {"value": "id:worktree-main", "resolvedWorktreeId": "worktree-main", "workerStartReceiptWorktreeId": "worktree-main"},
            "activeDelegatedChildren": [],
            "descendants": [],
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
        self.retained_ref = MODULE.run_git(self.repo, "symbolic-ref", "HEAD").strip()

    def tearDown(self) -> None:
        self.temp.cleanup()

    def make_contribution(self) -> str:
        (self.repo / "src" / "owned.ts").write_text("export const accepted = true;\n", encoding="utf-8")
        git(self.repo, "add", "src/owned.ts")
        git(self.repo, "commit", "-qm", "accepted contribution")
        contribution = MODULE.run_git(self.repo, "rev-parse", "HEAD").strip()
        git(self.repo, "switch", "--detach", "-q", self.baseline.head)
        return contribution

    def test_allows_clean_single_writer(self) -> None:
        report = MODULE.evaluate(input_for(self.baseline.head), self.baseline)
        self.assertEqual("allow_single_writer", report.decision)

    def test_schema_fences_exact_selector_and_descendant_shape(self) -> None:
        topology = json.loads(SCHEMA.read_text(encoding="utf-8"))["$defs"]["topology"]
        selector = topology["properties"]["selector"]["properties"]["value"]
        self.assertTrue(re.fullmatch(selector["pattern"], "id:worktree-1"))
        self.assertTrue(re.fullmatch(selector["pattern"], "path:/tmp/worktree"))
        self.assertIsNone(re.fullmatch(selector["pattern"], "current"))
        self.assertIsNone(re.fullmatch(selector["pattern"], "id:"))
        self.assertFalse(topology["properties"]["descendants"]["items"].get("additionalProperties", True))

    def test_legacy_input_is_compatible_but_not_topology_ready(self) -> None:
        data = input_for(self.baseline.head)
        data["schemaVersion"] = 2
        data.pop("topology")
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("allow_single_writer", report.decision)
        self.assertIn("legacy_topology_unavailable", [item.code for item in report.findings])

    def test_v3_is_compatible_but_cannot_prove_generated_outputs(self) -> None:
        data = input_for(self.baseline.head)
        data["schemaVersion"] = 3
        data["proposedAssignment"].pop("generatedOutputs")  # type: ignore[union-attr]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("allow_single_writer", report.decision)
        self.assertIn("legacy_generated_outputs_unavailable", [item.code for item in report.findings])

    def test_v4_accepts_reproducible_ignored_output_policy(self) -> None:
        data = input_for(self.baseline.head)
        data["proposedAssignment"]["generatedOutputs"] = [{  # type: ignore[index]
            "id": "prisma-client",
            "producerCommand": "npm run prisma:generate",
            "sourceRef": self.baseline.head,
            "pathRoots": ["generated/prisma"],
            "ignorePolicy": "ignored",
            "reproducibility": "reproducible",
            "settlementPolicy": "remove_before_ref_change",
            "evidenceRefs": ["package.json#scripts.prisma:generate"],
        }]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("allow_single_writer", report.decision)

    def test_v4_denies_unknown_generated_output_policy(self) -> None:
        data = input_for(self.baseline.head)
        data["proposedAssignment"]["generatedOutputs"] = [{  # type: ignore[index]
            "id": "unknown-generator",
            "producerCommand": "tool generate",
            "sourceRef": self.baseline.head,
            "pathRoots": ["generated/output"],
            "ignorePolicy": "unknown",
            "reproducibility": "unknown",
            "settlementPolicy": "unknown",
            "evidenceRefs": ["task:generator"],
        }]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_config", report.decision)
        self.assertIn("generated_output_policy_unknown", [item.code for item in report.findings])

    def test_denies_ambiguous_or_mismatched_root_placement(self) -> None:
        data = input_for(self.baseline.head)
        data["topology"]["selector"]["value"] = "current"  # type: ignore[index]
        data["topology"]["selector"]["workerStartReceiptWorktreeId"] = "other"  # type: ignore[index]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_topology", report.decision)

    def test_denies_orphan_child_but_allows_equal_checkpoint_base(self) -> None:
        data = input_for(self.baseline.head)
        data["topology"] = {"taskRootWorktreeId":"root", "requestedWorktreeId":"child", "placement":"delegated_child", "selector":{"value":"id:child","resolvedWorktreeId":"child","workerStartReceiptWorktreeId":"child"}, "activeDelegatedChildren":[], "descendants":[], "delegatedChild":{"taskRootWorktreeId":"root","parentWorktreeId":"child","depth":1,"closedReasonCode":"concurrent_writer_isolation","parentCheckpointRef":"cp","parentCheckpointHead":self.baseline.head,"parentCheckpointDigest":"a"*64,"selectedGitBaseRef":"refs/heads/main","selectedGitBaseCommit":self.baseline.head,"actualChildHead":self.baseline.head,"pathClaims":["src/owned.ts"],"domainClaims":["source:owned"],"predecessor":"none","validatorId":"reviewer","integrationOwnerId":"integrator"}}
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_topology", report.decision)

    def test_allows_exact_path_selector_and_equal_evidence(self) -> None:
        data = input_for(self.baseline.head)
        data["topology"]["selector"]["value"] = "path:/tmp/proven-task-root"  # type: ignore[index]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("allow_single_writer", report.decision)

    def test_accepts_depth_one_and_recovery_depth_two_but_rejects_invalid_reason_or_depth(self) -> None:
        data = input_for(self.baseline.head)
        child = {"taskRootWorktreeId":"root","parentWorktreeId":"root","depth":1,"closedReasonCode":"concurrent_writer_isolation","parentCheckpointRef":"cp","parentCheckpointHead":self.baseline.head,"parentCheckpointDigest":"a"*64,"selectedGitBaseRef":"refs/heads/main","selectedGitBaseCommit":self.baseline.head,"actualChildHead":self.baseline.head,"pathClaims":["src/owned.ts"],"domainClaims":["source:owned"],"predecessor":"none","validatorId":"reviewer","integrationOwnerId":"integrator"}
        data["topology"] = {"taskRootWorktreeId":"root","requestedWorktreeId":"child","placement":"delegated_child","integrationKind":"vertical","integrationTargetWorktreeId":"root","externalDelivery":False,"selector":{"value":"path:/tmp/child","resolvedWorktreeId":"child","workerStartReceiptWorktreeId":"child"},"activeDelegatedChildren":[],"descendants":[],"delegatedChild":child}
        self.assertEqual([], MODULE._topology_findings(data))
        child["depth"] = 2
        child["closedReasonCode"] = "immutable_checkpoint_recovery"
        self.assertEqual([], MODULE._topology_findings(data))
        child["closedReasonCode"] = "ordinary_commit"
        self.assertIn("invalid_delegated_child_reason", [item.code for item in MODULE._topology_findings(data)])
        child["depth"] = 3
        self.assertIn("delegated_child_depth_exceeded", [item.code for item in MODULE._topology_findings(data)])

    def test_blocks_child_delivery_and_unsettled_root_fanin(self) -> None:
        data = input_for(self.baseline.head, operation="integrate")
        data["proposedAssignment"]["collaborationMode"] = "scoped_integration"  # type: ignore[index]
        data["proposedAssignment"]["contributionState"] = "integration_ready"  # type: ignore[index]
        data["proposedAssignment"]["contributionCommit"] = self.baseline.head  # type: ignore[index]
        data["topology"]["descendants"] = [{"state":"active"}]  # type: ignore[index]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_config", report.decision)
        self.assertIn("non_leaf_integration_blocked", [item.code for item in report.findings])

    def test_blocks_child_external_delivery(self) -> None:
        data = input_for(self.baseline.head, operation="integrate")
        data["proposedAssignment"]["collaborationMode"] = "scoped_integration"  # type: ignore[index]
        data["proposedAssignment"]["contributionState"] = "integration_ready"  # type: ignore[index]
        data["proposedAssignment"]["contributionCommit"] = self.baseline.head  # type: ignore[index]
        data["topology"] = {"taskRootWorktreeId":"root", "requestedWorktreeId":"child", "placement":"delegated_child", "integrationKind":"vertical", "integrationTargetWorktreeId":"root", "externalDelivery":True, "selector":{"value":"id:child","resolvedWorktreeId":"child","workerStartReceiptWorktreeId":"child"}, "activeDelegatedChildren":[], "descendants":[], "delegatedChild":{"taskRootWorktreeId":"root","parentWorktreeId":"root","depth":1,"closedReasonCode":"concurrent_writer_isolation","parentCheckpointRef":"cp","parentCheckpointHead":"b"*40,"parentCheckpointDigest":"a"*64,"selectedGitBaseRef":"refs/heads/main","selectedGitBaseCommit":self.baseline.head,"actualChildHead":self.baseline.head,"pathClaims":["src/owned.ts"],"domainClaims":["source:owned"],"predecessor":"none","validatorId":"reviewer","integrationOwnerId":"integrator"}}
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_config", report.decision)
        self.assertIn("child_external_delivery_forbidden", [item.code for item in report.findings])

    def test_allows_leaf_child_vertical_direct_parent_integration(self) -> None:
        contribution = self.make_contribution()
        data = input_for(self.baseline.head, operation="integrate")
        proposed = data["proposedAssignment"]  # type: ignore[assignment]
        proposed.update({"collaborationMode":"scoped_integration", "contributionState":"integration_ready", "contributionCommit":contribution})
        data["topology"] = {"taskRootWorktreeId":"root", "requestedWorktreeId":"child", "placement":"delegated_child", "integrationKind":"vertical", "integrationTargetWorktreeId":"root", "externalDelivery":False, "selector":{"value":"path:/tmp/child","resolvedWorktreeId":"child","workerStartReceiptWorktreeId":"child"}, "activeDelegatedChildren":[], "descendants":[], "delegatedChild":{"taskRootWorktreeId":"root","parentWorktreeId":"root","depth":1,"closedReasonCode":"concurrent_writer_isolation","parentCheckpointRef":"cp","parentCheckpointHead":self.baseline.head,"parentCheckpointDigest":"a"*64,"selectedGitBaseRef":"refs/heads/main","selectedGitBaseCommit":self.baseline.head,"actualChildHead":contribution,"pathClaims":["src/owned.ts"],"domainClaims":["source:owned"],"predecessor":"none","validatorId":"reviewer","integrationOwnerId":"integrator"}}
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("allow_scoped_integration", report.decision)

    def test_topology_does_not_mask_existing_config_denial(self) -> None:
        data = input_for(self.baseline.head)
        data["proposedAssignment"]["collaborationMode"] = "shared_read_only"  # type: ignore[index]
        data["topology"]["selector"]["value"] = "active"  # type: ignore[index]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_config", report.decision)

    def test_requires_child_for_unrelated_dirty_checkout(self) -> None:
        (self.repo / "notes.md").write_text("dirty\n", encoding="utf-8")
        report = MODULE.evaluate(input_for(self.baseline.head), MODULE.collect_baseline(self.repo))
        self.assertEqual("require_isolated_child", report.decision)

    def test_denies_dirty_claim_overlap(self) -> None:
        (self.repo / "src" / "owned.ts").write_text("changed\n", encoding="utf-8")
        report = MODULE.evaluate(input_for(self.baseline.head), MODULE.collect_baseline(self.repo))
        self.assertEqual("deny_overlap", report.decision)

    def test_denies_active_writer_overlap(self) -> None:
        data = input_for(
            self.baseline.head,
            activeAssignments=[
                {
                    "id": "writer-2",
                    "access": "writer",
                    "repositoryId": "repo-1",
                    "integrationTargetRef": "refs/heads/other-target",
                    "worktreeId": "worktree-main",
                    "writePaths": ["src"],
                    "conflictDomains": ["source:owned"],
                }
            ]
        )
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_overlap", report.decision)

    def test_allows_disjoint_writers_in_same_worktree(self) -> None:
        data = input_for(
            self.baseline.head,
            activeAssignments=[
                {
                    "id": "writer-2",
                    "access": "writer",
                    "repositoryId": "repo-1",
                    "integrationTargetRef": "refs/heads/integration",
                    "worktreeId": "worktree-main",
                    "readPaths": [],
                    "writePaths": ["docs/other.md"],
                    "conflictDomains": ["docs:other"],
                    "mutableResources": [],
                    "generatedOutputGroups": [],
                    "toolEffectClass": "path_scoped_write",
                }
            ],
        )
        data["proposedAssignment"]["collaborationMode"] = "shared_disjoint_writers"  # type: ignore[index]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("allow_disjoint_writer", report.decision)

    def test_denies_disjoint_writer_with_read_write_overlap(self) -> None:
        data = input_for(
            self.baseline.head,
            activeAssignments=[
                {
                    "id": "writer-2",
                    "access": "writer",
                    "repositoryId": "repo-1",
                    "integrationTargetRef": "refs/heads/integration",
                    "worktreeId": "worktree-main",
                    "readPaths": ["src/owned.ts"],
                    "writePaths": ["docs/other.md"],
                    "conflictDomains": ["docs:other"],
                    "mutableResources": [],
                    "generatedOutputGroups": [],
                    "toolEffectClass": "path_scoped_write",
                }
            ],
        )
        data["proposedAssignment"]["collaborationMode"] = "shared_disjoint_writers"  # type: ignore[index]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_read_write_overlap", report.decision)

    def test_serializes_git_ref_effect_in_shared_worktree(self) -> None:
        data = input_for(self.baseline.head)
        proposed = data["proposedAssignment"]  # type: ignore[assignment]
        proposed["collaborationMode"] = "shared_disjoint_writers"  # type: ignore[index]
        proposed["toolEffectClass"] = "git_ref_write"  # type: ignore[index]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("require_shared_resource_serialization", report.decision)

    def test_serializes_new_writer_while_active_peer_holds_git_ref_effect(self) -> None:
        data = input_for(
            self.baseline.head,
            activeAssignments=[
                {
                    "id": "writer-2",
                    "access": "writer",
                    "repositoryId": "repo-1",
                    "integrationTargetRef": "refs/heads/other-target",
                    "worktreeId": "worktree-main",
                    "readPaths": [],
                    "writePaths": ["docs/other.md"],
                    "conflictDomains": ["docs:other"],
                    "mutableResources": [],
                    "generatedOutputGroups": [],
                    "toolEffectClass": "git_ref_write",
                }
            ],
        )
        data["proposedAssignment"]["collaborationMode"] = "shared_disjoint_writers"  # type: ignore[index]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("require_shared_resource_serialization", report.decision)

    def test_denies_lifecycle_divergence(self) -> None:
        data = input_for(self.baseline.head)
        data["runtime"]["unresolvedLifecycleEvents"] = 1  # type: ignore[index]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_lifecycle", report.decision)

    def test_routes_stale_full_baseline_to_child(self) -> None:
        data = input_for(self.baseline.head, expectedHead="0" * 40)
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("require_isolated_child", report.decision)

    def test_rejects_abbreviated_baseline(self) -> None:
        data = input_for(self.baseline.head, expectedHead=self.baseline.head[:7])
        with self.assertRaisesRegex(ValueError, "full lowercase hexadecimal"):
            MODULE.evaluate(data, self.baseline)

    def test_denies_review_backpressure(self) -> None:
        data = input_for(self.baseline.head)
        data["runtime"]["pendingReviews"] = 1  # type: ignore[index]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_backpressure", report.decision)

    def test_denies_exhausted_failure_fingerprint(self) -> None:
        data = input_for(self.baseline.head)
        data["proposedAssignment"]["retryCount"] = 2  # type: ignore[index]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_retry", report.decision)

    def test_requires_independent_acceptance_and_integration_gate(self) -> None:
        data = input_for(self.baseline.head)
        data["gates"]["nextPhaseDependsOn"] = ["accepted_revalidation"]  # type: ignore[index]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_config", report.decision)

    def test_routes_writer_to_new_child(self) -> None:
        data = input_for(self.baseline.head)
        proposed = data["proposedAssignment"]  # type: ignore[assignment]
        proposed["collaborationMode"] = "isolated_child_required"  # type: ignore[index]
        proposed["executionSurface"] = "new_child"  # type: ignore[index]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("require_isolated_child", report.decision)

    def test_allows_read_only_reviewer_on_dirty_checkout(self) -> None:
        (self.repo / "notes.md").write_text("dirty\n", encoding="utf-8")
        data = input_for(self.baseline.head)
        proposed = data["proposedAssignment"]  # type: ignore[assignment]
        proposed["access"] = "read_only"  # type: ignore[index]
        proposed["collaborationMode"] = "shared_read_only"  # type: ignore[index]
        proposed["writePaths"] = []  # type: ignore[index]
        proposed["conflictDomains"] = []  # type: ignore[index]
        proposed["toolEffectClass"] = "read_only"  # type: ignore[index]
        report = MODULE.evaluate(data, MODULE.collect_baseline(self.repo))
        self.assertEqual("allow_read_only", report.decision)

    def test_denies_cross_worktree_path_overlap_for_same_target(self) -> None:
        data = input_for(
            self.baseline.head,
            activeAssignments=[
                {
                    "id": "writer-2",
                    "access": "writer",
                    "repositoryId": "repo-1",
                    "integrationTargetRef": "refs/heads/integration",
                    "worktreeId": "worktree-child-2",
                    "writePaths": ["src/owned.ts"],
                    "conflictDomains": ["source:other"],
                }
            ],
        )
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_cross_worktree_overlap", report.decision)

    def test_denies_semantic_overlap_across_disjoint_worktrees(self) -> None:
        data = input_for(
            self.baseline.head,
            activeAssignments=[
                {
                    "id": "writer-2",
                    "access": "writer",
                    "repositoryId": "repo-1",
                    "integrationTargetRef": "refs/heads/integration",
                    "worktreeId": "worktree-child-2",
                    "writePaths": ["test/schema-fixture.ts"],
                    "conflictDomains": ["source:owned"],
                }
            ],
        )
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_semantic_overlap", report.decision)

    def test_denies_scope_overlap_across_integration_targets(self) -> None:
        data = input_for(
            self.baseline.head,
            activeAssignments=[
                {
                    "id": "writer-2",
                    "access": "writer",
                    "repositoryId": "repo-1",
                    "integrationTargetRef": "refs/heads/other",
                    "worktreeId": "worktree-child-2",
                    "writePaths": ["src/owned.ts"],
                    "conflictDomains": ["source:owned"],
                }
            ],
        )
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_cross_worktree_overlap", report.decision)

    def test_requires_active_predecessor_to_settle(self) -> None:
        data = input_for(
            self.baseline.head,
            activeAssignments=[
                {
                    "id": "writer-2",
                    "access": "writer",
                    "repositoryId": "repo-1",
                    "integrationTargetRef": "refs/heads/integration",
                    "worktreeId": "worktree-child-2",
                    "writePaths": ["src/owned.ts"],
                    "conflictDomains": ["source:owned"],
                }
            ],
        )
        data["proposedAssignment"]["integrationPredecessors"] = ["writer-2"]  # type: ignore[index]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("require_serialized_integration", report.decision)

    def test_fences_preserved_commit_when_governing_contract_drifts(self) -> None:
        data = input_for(self.baseline.head)
        data["operation"] = "review"
        proposed = data["proposedAssignment"]  # type: ignore[assignment]
        proposed["contributionState"] = "committed_unreviewed"  # type: ignore[index]
        proposed["contributionCommit"] = self.baseline.head  # type: ignore[index]
        proposed["retryCount"] = 2  # type: ignore[index]
        data["observedGoverningContracts"] = [
            {"id": "worktree-coordination", "digest": "b" * 64},
        ]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("fence_contract_drift", report.decision)
        self.assertTrue(any(finding.code == "governing_contract_digest_drift" for finding in report.findings))

    def test_requires_revalidation_when_integration_target_moves(self) -> None:
        data = input_for(self.baseline.head)
        data["proposedAssignment"]["expectedIntegrationTargetHead"] = "0" * 40  # type: ignore[index]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("require_revalidation", report.decision)

    def test_requires_commit_for_committed_contribution_state(self) -> None:
        data = input_for(self.baseline.head)
        data["proposedAssignment"]["contributionState"] = "committed_unreviewed"  # type: ignore[index]
        with self.assertRaisesRegex(ValueError, "contributionCommit"):
            MODULE.evaluate(data, self.baseline)

    def test_denies_operation_and_contribution_state_mismatch(self) -> None:
        data = input_for(self.baseline.head)
        data["operation"] = "integrate"
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_config", report.decision)

    def test_allows_scoped_integration_with_unrelated_dirty_paths(self) -> None:
        contribution = self.make_contribution()
        (self.repo / "notes.md").write_text("dirty\n", encoding="utf-8")
        data = input_for(self.baseline.head)
        data["operation"] = "integrate"
        proposed = data["proposedAssignment"]  # type: ignore[assignment]
        proposed["collaborationMode"] = "scoped_integration"  # type: ignore[index]
        proposed["contributionState"] = "integration_ready"  # type: ignore[index]
        proposed["contributionCommit"] = contribution  # type: ignore[index]
        report = MODULE.evaluate(data, MODULE.collect_baseline(self.repo))
        self.assertEqual("allow_scoped_integration", report.decision)

    def test_denies_scoped_integration_when_dirty_paths_overlap(self) -> None:
        contribution = self.make_contribution()
        (self.repo / "src" / "owned.ts").write_text("changed\n", encoding="utf-8")
        data = input_for(self.baseline.head)
        data["operation"] = "integrate"
        proposed = data["proposedAssignment"]  # type: ignore[assignment]
        proposed["collaborationMode"] = "scoped_integration"  # type: ignore[index]
        proposed["contributionState"] = "integration_ready"  # type: ignore[index]
        proposed["contributionCommit"] = contribution  # type: ignore[index]
        report = MODULE.evaluate(data, MODULE.collect_baseline(self.repo))
        self.assertEqual("deny_overlap", report.decision)

    def test_denies_scoped_integration_when_dirty_rename_source_overlaps(self) -> None:
        contribution = self.make_contribution()
        git(self.repo, "mv", "src/owned.ts", "src/renamed.ts")
        data = input_for(self.baseline.head)
        data["operation"] = "integrate"
        proposed = data["proposedAssignment"]  # type: ignore[assignment]
        proposed["collaborationMode"] = "scoped_integration"  # type: ignore[index]
        proposed["contributionState"] = "integration_ready"  # type: ignore[index]
        proposed["contributionCommit"] = contribution  # type: ignore[index]
        current = MODULE.collect_baseline(self.repo)
        self.assertEqual(("src/owned.ts", "src/renamed.ts"), current.dirty_paths)
        report = MODULE.evaluate(data, current)
        self.assertEqual("deny_overlap", report.decision)

    def test_denies_scoped_integration_mode_for_dispatch(self) -> None:
        data = input_for(self.baseline.head)
        data["proposedAssignment"]["collaborationMode"] = "scoped_integration"  # type: ignore[index]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_config", report.decision)

    def test_denies_scoped_integration_for_missing_commit(self) -> None:
        data = input_for(self.baseline.head)
        data["operation"] = "integrate"
        proposed = data["proposedAssignment"]  # type: ignore[assignment]
        proposed["collaborationMode"] = "scoped_integration"  # type: ignore[index]
        proposed["contributionState"] = "integration_ready"  # type: ignore[index]
        proposed["contributionCommit"] = "f" * 40  # type: ignore[index]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_config", report.decision)

    def test_denies_scoped_integration_when_commit_paths_are_underdeclared(self) -> None:
        contribution = self.make_contribution()
        data = input_for(self.baseline.head)
        data["operation"] = "integrate"
        proposed = data["proposedAssignment"]  # type: ignore[assignment]
        proposed["collaborationMode"] = "scoped_integration"  # type: ignore[index]
        proposed["writePaths"] = ["notes.md"]  # type: ignore[index]
        proposed["contributionState"] = "integration_ready"  # type: ignore[index]
        proposed["contributionCommit"] = contribution  # type: ignore[index]
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_config", report.decision)

    def test_allows_clean_settled_reachable_worktree_retirement(self) -> None:
        data = input_for(self.baseline.head)
        data["operation"] = "retire"
        proposed = data["proposedAssignment"]  # type: ignore[assignment]
        proposed["access"] = "read_only"  # type: ignore[index]
        proposed["collaborationMode"] = "shared_read_only"  # type: ignore[index]
        proposed["writePaths"] = []  # type: ignore[index]
        proposed["conflictDomains"] = []  # type: ignore[index]
        proposed["toolEffectClass"] = "read_only"  # type: ignore[index]
        proposed["contributionState"] = "integrated"  # type: ignore[index]
        proposed["contributionCommit"] = self.baseline.head  # type: ignore[index]
        proposed["retirement"] = {  # type: ignore[index]
            "lifecycleSettled": True,
            "retainedRef": self.retained_ref,
        }
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("allow_retirement", report.decision)

    def test_denies_dirty_worktree_retirement(self) -> None:
        (self.repo / "notes.md").write_text("dirty\n", encoding="utf-8")
        data = input_for(self.baseline.head)
        data["operation"] = "retire"
        proposed = data["proposedAssignment"]  # type: ignore[assignment]
        proposed["access"] = "read_only"  # type: ignore[index]
        proposed["collaborationMode"] = "shared_read_only"  # type: ignore[index]
        proposed["writePaths"] = []  # type: ignore[index]
        proposed["conflictDomains"] = []  # type: ignore[index]
        proposed["toolEffectClass"] = "read_only"  # type: ignore[index]
        proposed["contributionState"] = "superseded"  # type: ignore[index]
        proposed["contributionCommit"] = self.baseline.head  # type: ignore[index]
        proposed["retirement"] = {  # type: ignore[index]
            "lifecycleSettled": True,
            "retainedRef": self.retained_ref,
        }
        report = MODULE.evaluate(data, MODULE.collect_baseline(self.repo))
        self.assertEqual("deny_retirement", report.decision)

    def test_denies_active_writer_without_claims(self) -> None:
        data = input_for(
            self.baseline.head,
            activeAssignments=[
                {
                    "id": "writer-2",
                    "access": "writer",
                    "repositoryId": "repo-1",
                    "integrationTargetRef": "refs/heads/integration",
                    "worktreeId": "worktree-child-2",
                    "writePaths": [],
                    "conflictDomains": [],
                }
            ],
        )
        with self.assertRaisesRegex(ValueError, "writer must declare non-empty"):
            MODULE.evaluate(data, self.baseline)

    def test_denies_read_only_active_assignment_with_write_claims(self) -> None:
        data = input_for(
            self.baseline.head,
            activeAssignments=[
                {
                    "id": "reviewer-2",
                    "access": "read_only",
                    "repositoryId": "repo-1",
                    "integrationTargetRef": "refs/heads/integration",
                    "worktreeId": "worktree-child-2",
                    "writePaths": ["src/owned.ts"],
                    "conflictDomains": ["source:owned"],
                }
            ],
        )
        with self.assertRaisesRegex(ValueError, "read_only assignment must not declare"):
            MODULE.evaluate(data, self.baseline)

    def test_denies_retirement_for_nonexistent_contribution_commit(self) -> None:
        data = input_for(self.baseline.head)
        data["operation"] = "retire"
        proposed = data["proposedAssignment"]  # type: ignore[assignment]
        proposed["access"] = "read_only"  # type: ignore[index]
        proposed["collaborationMode"] = "shared_read_only"  # type: ignore[index]
        proposed["writePaths"] = []  # type: ignore[index]
        proposed["conflictDomains"] = []  # type: ignore[index]
        proposed["toolEffectClass"] = "read_only"  # type: ignore[index]
        proposed["contributionState"] = "superseded"  # type: ignore[index]
        proposed["contributionCommit"] = "f" * 40  # type: ignore[index]
        proposed["retirement"] = {  # type: ignore[index]
            "lifecycleSettled": True,
            "retainedRef": self.retained_ref,
        }
        report = MODULE.evaluate(data, self.baseline)
        self.assertEqual("deny_retirement", report.decision)
        self.assertTrue(any(finding.code == "retirement_commit_unreachable" for finding in report.findings))


if __name__ == "__main__":
    unittest.main()
