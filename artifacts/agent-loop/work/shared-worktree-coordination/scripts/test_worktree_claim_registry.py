#!/usr/bin/env python3
"""Tests for the atomic cross-worktree claim registry."""

from __future__ import annotations

import hashlib
import json
import re
import subprocess
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("worktree_claim_registry.py")
CLAIM_SCHEMA = SCRIPT.parent.parent / "schemas" / "worktree-claim.schema.json"
RELEASE_SCHEMA = SCRIPT.parent.parent / "schemas" / "worktree-claim-release.schema.json"


class ClaimRegistryTest(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        subprocess.run(["git", "init", "-q", str(self.root)], check=True)
        self.git("config", "user.name", "Claim Test")
        self.git("config", "user.email", "claim@example.test")
        (self.root / "README.md").write_text("claim test\n", encoding="utf-8")
        self.git("add", "README.md")
        self.git("commit", "-q", "-m", "initial")
        self.head = self.git_output("rev-parse", "HEAD")
        self.branch = self.git_output("symbolic-ref", "--short", "HEAD")
        self.git("branch", "integration", self.head)
        (self.root / ".git" / "info" / "exclude").write_text(".collab/\n", encoding="utf-8")
        (self.root / ".collab" / "memory").mkdir(parents=True)

    def tearDown(self) -> None:
        self.temp.cleanup()

    def git(self, *args: str, cwd: Path | None = None) -> None:
        subprocess.run(["git", "-C", str(cwd or self.root), *args], check=True, capture_output=True, text=True)

    def git_output(self, *args: str, cwd: Path | None = None) -> str:
        return subprocess.run(
            ["git", "-C", str(cwd or self.root), *args],
            check=True,
            capture_output=True,
            text=True,
        ).stdout.strip()

    def make_candidate(self, assignment: str, path: str) -> str:
        self.git("switch", "-q", "-c", f"candidate-{assignment}")
        target = self.root / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(f"candidate {assignment}\n", encoding="utf-8")
        self.git("add", path)
        self.git("commit", "-q", "-m", f"candidate {assignment}")
        candidate = self.git_output("rev-parse", "HEAD")
        self.git("switch", "-q", self.branch)
        return candidate

    def preflight(
        self,
        assignment: str,
        path: str,
        *,
        role: str = "worker",
        domain: str = "domain:one",
        worktree: str | None = None,
        family: str = "worktree:root",
        target_ref: str = "refs/heads/integration",
        checkout_target: bool = True,
        collaboration_mode: str | None = None,
        tool_effect_class: str | None = None,
    ) -> Path:
        integration = role == "integration_owner"
        candidate = self.make_candidate(assignment, path) if integration else None
        if integration and checkout_target:
            self.git("switch", "-q", target_ref.removeprefix("refs/heads/"))
        worktree_id = worktree or family
        value = {
            "schemaVersion": 5,
            "operation": "integrate" if integration else "dispatch",
            "expectedHead": self.head,
            "repository": {
                "id": "caller-metadata-only",
                "integrationTargetRef": target_ref,
                "observedIntegrationTargetHead": self.git_output("rev-parse", f"{target_ref}^{{commit}}"),
            },
            "observedGoverningContracts": [{"id": "coordination", "digest": "a" * 64}],
            "proposedAssignment": {
                "id": assignment,
                "access": "writer",
                "collaborationMode": collaboration_mode or ("scoped_integration" if integration else "shared_single_writer"),
                "executionSurface": "current_worktree",
                "worktreeId": worktree_id,
                "readPaths": [],
                "writePaths": [path],
                "conflictDomains": [domain],
                "mutableResources": ["git:refs"] if integration else [],
                "generatedOutputGroups": [],
                "toolEffectClass": tool_effect_class or ("git_ref_write" if integration else "path_scoped_write"),
                "expectedIntegrationTargetHead": self.git_output("rev-parse", f"{target_ref}^{{commit}}"),
                "governingContracts": [{"id": "coordination", "digest": "a" * 64}],
                "integrationPredecessors": [],
                "generatedOutputs": [],
                "contributionState": "integration_ready" if integration else "none",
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
                "independentReviewerId": "reviewer",
                "integrationOwnerId": "integrator",
                "nextPhaseDependsOn": ["accepted_revalidation", "scoped_integration"],
            },
            "topology": {
                "taskRootWorktreeId": family,
                "requestedWorktreeId": worktree_id,
                "placement": "task_root",
                "integrationKind": "horizontal",
                "integrationTargetWorktreeId": family,
                "externalDelivery": False,
                "selector": {
                    "value": f"path:{self.root.resolve()}" if integration else f"id:{worktree_id}",
                    "resolvedWorktreeId": worktree_id,
                    "workerStartReceiptWorktreeId": worktree_id,
                },
                "activeDelegatedChildren": [],
                "descendants": [],
            },
        }
        if integration:
            value["proposedAssignment"]["contributionCommit"] = candidate
        target = self.root / ".collab" / "memory" / f"preflight-{assignment}.json"
        target.write_text(json.dumps(value), encoding="utf-8")
        return target

    def claim(
        self,
        assignment: str,
        path: str,
        *,
        role: str = "worker",
        domain: str = "domain:one",
        worktree: str | None = None,
        family: str = "worktree:root",
        target_ref: str = "refs/heads/integration",
        checkout_target: bool = True,
        collaboration_mode: str | None = None,
        tool_effect_class: str | None = None,
    ) -> Path:
        preflight = self.preflight(
            assignment,
            path,
            role=role,
            domain=domain,
            worktree=worktree,
            family=family,
            target_ref=target_ref,
            checkout_target=checkout_target,
            collaboration_mode=collaboration_mode,
            tool_effect_class=tool_effect_class,
        )
        value = {
            "schemaVersion": 2,
            "preflightRef": preflight.relative_to(self.root).as_posix(),
            "preflightDigest": hashlib.sha256(preflight.read_bytes()).hexdigest(),
            "role": role,
            "ownerToken": f"owner-token-{assignment}-123456",
        }
        target = self.root / ".collab" / "memory" / f"claim-{assignment}.json"
        target.write_text(json.dumps(value), encoding="utf-8")
        return target

    def settlement(
        self,
        assignment: str,
        path: str,
        *,
        domain: str = "domain:one",
        worktree: str | None = None,
        integrated: bool = False,
    ) -> Path:
        empty_digest = hashlib.sha256(b"").hexdigest()
        worktree_id = worktree or "worktree:root"
        value = {
            "schemaVersion": 3,
            "operation": "integrate",
            "expectedHead": self.git_output("rev-parse", "HEAD"),
            "expectedDirtyDigest": empty_digest,
            "repository": {
                "id": "metadata",
                "integrationTargetRef": "refs/heads/integration",
                "expectedTargetHead": self.git_output("rev-parse", "refs/heads/integration"),
                "observedTargetHead": self.git_output("rev-parse", "refs/heads/integration"),
            },
            "worktree": {
                "id": worktree_id,
                "isDedicatedChild": True,
                "workspaceStatus": "in-review",
                "commentState": "fresh",
            },
            "proposedAssignment": {
                "id": assignment,
                "sessionRef": f"session:{assignment}",
                "access": "writer",
                "writePaths": [path],
                "conflictDomains": [domain],
                "sameAcceptedSlice": True,
                "longRunning": False,
                "crossModule": False,
                "commitExpected": True,
            },
            "dirtyOwnership": [],
            "activeAssignments": [],
            "checkpoint": {
                "state": "fresh",
                "ref": f"checkpoint:{assignment}",
                "head": self.git_output("rev-parse", "HEAD"),
                "dirtyDigest": empty_digest,
            },
            "lifecycle": {
                "canonicalState": "active",
                "externalState": "active",
                "projectionState": "fresh",
                "unresolvedEvents": 0,
                "ownerResolved": True,
                "activeClaims": 1,
            },
            "contribution": {
                "state": "integrated" if integrated else "review_accepted",
                "commit": self.git_output("rev-parse", "HEAD"),
                "reachable": True,
                "reviewAccepted": True,
                "integrated": integrated,
                "retainedRef": f"refs/heads/{self.branch}",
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
                "taskRootWorktreeId": worktree_id,
                "requestedWorktreeId": worktree_id,
                "placement": "task_root",
                "integrationKind": "horizontal",
                "integrationTargetWorktreeId": worktree_id,
                "externalDelivery": False,
                "selector": {
                    "value": f"id:{worktree_id}",
                    "resolvedWorktreeId": worktree_id,
                    "workerStartReceiptWorktreeId": worktree_id,
                },
                "activeDelegatedChildren": [],
                "descendants": [],
            },
        }
        target = self.root / ".collab" / "memory" / f"settlement-{assignment}.json"
        target.write_text(json.dumps(value), encoding="utf-8")
        return target

    def release_input(self, assignment: str, settlement: Path) -> Path:
        value = {
            "schemaVersion": 2,
            "assignmentId": assignment,
            "ownerToken": f"owner-token-{assignment}-123456",
            "settlementInputRef": settlement.relative_to(self.root).as_posix(),
            "settlementInputDigest": hashlib.sha256(settlement.read_bytes()).hexdigest(),
        }
        target = self.root / ".collab" / "memory" / f"release-{assignment}.json"
        target.write_text(json.dumps(value), encoding="utf-8")
        return target

    def run_registry(self, *args: str, cwd: Path | None = None, check: bool = False) -> subprocess.CompletedProcess[str]:
        return subprocess.run(
            ["python3", str(SCRIPT), "--repo-root", str(cwd or self.root), "--format", "json", *args],
            text=True,
            capture_output=True,
            check=check,
        )

    def acquire(self, claim: Path) -> subprocess.CompletedProcess[str]:
        return self.run_registry("acquire", "--input", str(claim))

    def test_acquire_list_release_is_evidence_bound(self) -> None:
        claim = self.claim("alpha", "src/alpha.ts")
        acquired = self.acquire(claim)
        self.assertEqual(acquired.returncode, 0, acquired.stderr)
        self.assertEqual(json.loads(acquired.stdout)["decision"], "acquired")
        self.assertNotIn("ownerTokenDigest", json.loads(acquired.stdout)["claim"])
        self.assertEqual(len(json.loads(self.run_registry("list", check=True).stdout)["claims"]), 1)
        settlement = self.settlement("alpha", "src/alpha.ts")
        released = self.run_registry("release", "--input", str(self.release_input("alpha", settlement)))
        self.assertEqual(released.returncode, 0, released.stderr)
        self.assertEqual(json.loads(released.stdout)["settlementDecision"], "allow_current_writer")

    def test_same_common_dir_overlap_is_denied_even_when_family_and_target_differ(self) -> None:
        self.git("branch", "other-target", self.head)
        first = self.claim("first", "src/reference", domain="domain:first", family="family:first")
        second = self.claim(
            "second",
            "src/reference/index.ts",
            domain="domain:second",
            family="family:invented",
            target_ref="refs/heads/other-target",
        )
        self.assertEqual(self.acquire(first).returncode, 0)
        denied = self.acquire(second)
        self.assertEqual(denied.returncode, 2)
        self.assertEqual(json.loads(denied.stdout)["pathConflicts"], ["src/reference/index.ts"])

    def test_semantic_domain_overlap_is_denied(self) -> None:
        self.assertEqual(self.acquire(self.claim("first", "src/one.ts", domain="schema:account")).returncode, 0)
        denied = self.acquire(self.claim("second", "src/two.ts", domain="schema:account"))
        self.assertEqual(denied.returncode, 2)
        self.assertEqual(json.loads(denied.stdout)["domainConflicts"], ["schema:account"])

    def test_disjoint_scoped_claims_share_one_worktree(self) -> None:
        first = self.claim(
            "first",
            "src/one.ts",
            domain="domain:one",
            collaboration_mode="shared_disjoint_writers",
        )
        second = self.claim(
            "second",
            "docs/two.md",
            domain="domain:two",
            collaboration_mode="shared_disjoint_writers",
        )
        self.assertEqual(self.acquire(first).returncode, 0)
        self.assertEqual(self.acquire(second).returncode, 0)
        claims = json.loads(self.run_registry("list", check=True).stdout)["claims"]
        self.assertEqual([item["assignmentId"] for item in claims], ["first", "second"])

    def test_serialized_tool_effect_blocks_disjoint_atomic_claim(self) -> None:
        first = self.claim(
            "first",
            "src/one.ts",
            domain="domain:one",
            tool_effect_class="git_ref_write",
        )
        second = self.claim(
            "second",
            "docs/two.md",
            domain="domain:two",
            collaboration_mode="shared_disjoint_writers",
        )
        self.assertEqual(self.acquire(first).returncode, 0)
        denied = self.acquire(second)
        self.assertEqual(denied.returncode, 2)
        self.assertEqual(
            json.loads(denied.stdout)["decision"],
            "require_shared_resource_serialization",
        )

    def test_stale_or_invented_preflight_identity_is_denied(self) -> None:
        claim = self.claim("stale", "src/stale.ts")
        value = json.loads(claim.read_text(encoding="utf-8"))
        preflight = self.root / value["preflightRef"]
        packet = json.loads(preflight.read_text(encoding="utf-8"))
        packet["expectedHead"] = "0" * 40
        packet["repository"]["integrationTargetRef"] = "refs/heads/missing"
        preflight.write_text(json.dumps(packet), encoding="utf-8")
        value["preflightDigest"] = hashlib.sha256(preflight.read_bytes()).hexdigest()
        claim.write_text(json.dumps(value), encoding="utf-8")
        denied = self.acquire(claim)
        self.assertEqual(denied.returncode, 1)
        self.assertRegex(denied.stderr, "baseline|target")

    def test_preflight_digest_mismatch_is_denied(self) -> None:
        claim = self.claim("digest", "src/digest.ts")
        value = json.loads(claim.read_text(encoding="utf-8"))
        value["preflightDigest"] = "f" * 64
        claim.write_text(json.dumps(value), encoding="utf-8")
        denied = self.acquire(claim)
        self.assertEqual(denied.returncode, 1)
        self.assertIn("does not match preflightRef", denied.stderr)

    def test_worker_cannot_bypass_builtin_fan_in_policy(self) -> None:
        worker = self.claim("worker", "docs/reference/index.md", domain="catalog:reference")
        denied = self.acquire(worker)
        self.assertEqual(denied.returncode, 1)
        self.assertIn("fan-in-only paths require role=integration_owner", denied.stderr)
        bypass = self.run_registry(
            "acquire",
            "--input",
            str(worker),
            "--policy",
            str(self.root / "empty-policy.json"),
        )
        self.assertNotEqual(bypass.returncode, 0)

    def test_integration_owner_requires_scoped_integration_preflight(self) -> None:
        claim = self.claim("worker", "src/worker.ts")
        value = json.loads(claim.read_text(encoding="utf-8"))
        value["role"] = "integration_owner"
        claim.write_text(json.dumps(value), encoding="utf-8")
        denied = self.acquire(claim)
        self.assertEqual(denied.returncode, 1)
        self.assertIn("does not admit role integration_owner", denied.stderr)

    def test_integration_owner_rejects_same_commit_on_wrong_checked_out_branch(self) -> None:
        owner = self.claim(
            "wrong-checkout",
            "src/wrong-checkout.ts",
            role="integration_owner",
            worktree="worktree:target",
            family="worktree:target",
            checkout_target=False,
        )
        denied = self.acquire(owner)
        self.assertEqual(denied.returncode, 1)
        self.assertIn("does not match target refs/heads/integration", denied.stderr)

    def test_integration_release_requires_target_ref_to_reach_current_head(self) -> None:
        owner = self.claim(
            "wrong-release",
            "src/wrong-release.ts",
            role="integration_owner",
            worktree="worktree:target",
            family="worktree:target",
        )
        self.assertEqual(self.acquire(owner).returncode, 0)
        preflight_ref = json.loads(owner.read_text(encoding="utf-8"))["preflightRef"]
        candidate = json.loads((self.root / preflight_ref).read_text(encoding="utf-8"))["proposedAssignment"][
            "contributionCommit"
        ]
        self.git("switch", "-q", self.branch)
        self.git("cherry-pick", candidate)
        settlement = self.settlement(
            "wrong-release",
            "src/wrong-release.ts",
            worktree="worktree:target",
            integrated=True,
        )
        denied = self.run_registry(
            "release",
            "--input",
            str(self.release_input("wrong-release", settlement)),
        )
        self.assertEqual(denied.returncode, 1)
        self.assertIn("not running in the claimed target checkout", denied.stderr)
        self.assertEqual(self.git_output("rev-parse", "refs/heads/integration"), self.head)

    def test_integration_release_accepts_target_ref_at_settled_head(self) -> None:
        owner = self.claim(
            "integrated",
            "src/integrated.ts",
            role="integration_owner",
            worktree="worktree:target",
            family="worktree:target",
        )
        self.assertEqual(self.acquire(owner).returncode, 0)
        preflight_ref = json.loads(owner.read_text(encoding="utf-8"))["preflightRef"]
        candidate = json.loads((self.root / preflight_ref).read_text(encoding="utf-8"))["proposedAssignment"][
            "contributionCommit"
        ]
        self.git("cherry-pick", candidate)
        settlement = self.settlement(
            "integrated",
            "src/integrated.ts",
            worktree="worktree:target",
            integrated=True,
        )
        released = self.run_registry(
            "release",
            "--input",
            str(self.release_input("integrated", settlement)),
        )
        self.assertEqual(released.returncode, 0, released.stderr)
        self.assertEqual(self.git_output("rev-parse", "refs/heads/integration"), self.git_output("rev-parse", "HEAD"))

    def test_release_rejects_missing_or_forged_settlement(self) -> None:
        self.assertEqual(self.acquire(self.claim("alpha", "src/alpha.ts")).returncode, 0)
        release = self.root / ".collab" / "memory" / "forged-release.json"
        release.write_text(
            json.dumps(
                {
                    "schemaVersion": 2,
                    "assignmentId": "alpha",
                    "ownerToken": "owner-token-alpha-123456",
                    "settlementInputRef": "missing/settlement.json",
                    "settlementInputDigest": "f" * 64,
                }
            ),
            encoding="utf-8",
        )
        denied = self.run_registry("release", "--input", str(release))
        self.assertEqual(denied.returncode, 1)
        self.assertIn("cannot read evidence file", denied.stderr)
        self.assertEqual(len(json.loads(self.run_registry("list", check=True).stdout)["claims"]), 1)

    def test_release_rejects_owner_mismatch_and_unaccepted_contribution(self) -> None:
        self.assertEqual(self.acquire(self.claim("alpha", "src/alpha.ts")).returncode, 0)
        settlement = self.settlement("alpha", "src/alpha.ts")
        release = self.release_input("alpha", settlement)
        value = json.loads(release.read_text(encoding="utf-8"))
        value["ownerToken"] = "wrong-owner-token-123456"
        release.write_text(json.dumps(value), encoding="utf-8")
        denied = self.run_registry("release", "--input", str(release))
        self.assertEqual(json.loads(denied.stdout)["decision"], "deny_release_owner_mismatch")

        value["ownerToken"] = "owner-token-alpha-123456"
        packet = json.loads(settlement.read_text(encoding="utf-8"))
        packet["contribution"]["reviewAccepted"] = False
        settlement.write_text(json.dumps(packet), encoding="utf-8")
        value["settlementInputDigest"] = hashlib.sha256(settlement.read_bytes()).hexdigest()
        release.write_text(json.dumps(value), encoding="utf-8")
        invalid = self.run_registry("release", "--input", str(release))
        self.assertEqual(invalid.returncode, 1)
        self.assertIn("reviewed current commit", invalid.stderr)

    def test_settled_worker_releases_before_target_owner_acquires(self) -> None:
        worker = self.claim(
            "worker", "src/handoff.ts", worktree="worktree:child", family="worktree:child"
        )
        self.assertEqual(self.acquire(worker).returncode, 0)
        owner = self.claim(
            "integration",
            "src/handoff.ts",
            role="integration_owner",
            worktree="worktree:target",
            family="worktree:target",
        )
        self.assertEqual(self.acquire(owner).returncode, 2)
        settlement = self.settlement("worker", "src/handoff.ts", worktree="worktree:child")
        self.assertEqual(
            self.run_registry("release", "--input", str(self.release_input("worker", settlement))).returncode,
            0,
        )
        acquired = self.acquire(owner)
        self.assertEqual(acquired.returncode, 0, acquired.stderr)
        self.assertEqual(json.loads(acquired.stdout)["claim"]["worktreeId"], "worktree:target")

    def test_linked_worktree_reads_same_registry_ref(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            child = Path(directory)
            self.git("worktree", "add", "-q", "-b", "linked-child", str(child), "HEAD")
            self.assertEqual(self.acquire(self.claim("alpha", "src/alpha.ts")).returncode, 0)
            listed = self.run_registry("list", cwd=child, check=True)
            self.assertEqual(json.loads(listed.stdout)["claims"][0]["assignmentId"], "alpha")
            self.git("worktree", "remove", "--force", str(child))

    def test_concurrent_overlapping_acquire_has_one_winner(self) -> None:
        first = self.claim("first", "src/race.ts", domain="domain:first")
        second = self.claim("second", "src/race.ts", domain="domain:second")
        base = ["python3", str(SCRIPT), "--repo-root", str(self.root), "--format", "json", "acquire"]
        one = subprocess.Popen([*base, "--input", str(first)], text=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        two = subprocess.Popen([*base, "--input", str(second)], text=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        outputs = [one.communicate(timeout=10), two.communicate(timeout=10)]
        self.assertEqual(sorted([one.returncode, two.returncode]), [0, 2], outputs)
        self.assertEqual(len(json.loads(self.run_registry("list", check=True).stdout)["claims"]), 1)

    def test_first_acquire_uses_repository_hash_length(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            sha_root = Path(directory)
            initialized = subprocess.run(
                ["git", "init", "-q", "--object-format=sha256", str(sha_root)],
                text=True,
                capture_output=True,
                check=False,
            )
            if initialized.returncode != 0:
                self.skipTest("installed Git does not support SHA-256 repositories")
            subprocess.run(["git", "-C", str(sha_root), "config", "user.name", "Claim Test"], check=True)
            subprocess.run(["git", "-C", str(sha_root), "config", "user.email", "claim@example.test"], check=True)
            (sha_root / "README.md").write_text("sha256\n", encoding="utf-8")
            subprocess.run(["git", "-C", str(sha_root), "add", "README.md"], check=True)
            subprocess.run(["git", "-C", str(sha_root), "commit", "-q", "-m", "initial"], check=True)
            head = subprocess.run(
                ["git", "-C", str(sha_root), "rev-parse", "HEAD"],
                text=True,
                capture_output=True,
                check=True,
            ).stdout.strip()
            subprocess.run(["git", "-C", str(sha_root), "branch", "integration", head], check=True)
            (sha_root / ".git" / "info" / "exclude").write_text(".collab/\n", encoding="utf-8")
            (sha_root / ".collab" / "memory").mkdir(parents=True)
            sha_branch = subprocess.run(
                ["git", "-C", str(sha_root), "symbolic-ref", "--short", "HEAD"],
                text=True,
                capture_output=True,
                check=True,
            ).stdout.strip()
            old_root, old_head, old_branch = self.root, self.head, self.branch
            self.root, self.head, self.branch = sha_root, head, sha_branch
            try:
                acquired = self.acquire(self.claim("sha", "src/sha.ts"))
                self.assertEqual(acquired.returncode, 0, acquired.stderr)
                self.assertEqual(len(json.loads(acquired.stdout)["registryOid"]), 64)
            finally:
                self.root, self.head, self.branch = old_root, old_head, old_branch

    def test_schema_runtime_parity_for_version_digest_and_paths(self) -> None:
        claim_schema = json.loads(CLAIM_SCHEMA.read_text(encoding="utf-8"))
        release_schema = json.loads(RELEASE_SCHEMA.read_text(encoding="utf-8"))
        self.assertEqual(claim_schema["properties"]["schemaVersion"]["const"], 2)
        self.assertEqual(release_schema["properties"]["schemaVersion"]["const"], 2)
        digest_pattern = claim_schema["properties"]["preflightDigest"]["pattern"]
        self.assertIsNotNone(re.fullmatch(digest_pattern, "a" * 64))
        self.assertIsNone(re.fullmatch(digest_pattern, "a" * 40))
        path_pattern = claim_schema["properties"]["preflightRef"]["pattern"]
        self.assertIsNotNone(re.fullmatch(path_pattern, ".collab/memory/preflight.json"))
        for invalid in ["/tmp/preflight.json", "../preflight.json", "a/./b", "a//b", "C:\\temp\\p.json"]:
            self.assertIsNone(re.fullmatch(path_pattern, invalid), invalid)

        claim = self.claim("extra", "src/extra.ts")
        value = json.loads(claim.read_text(encoding="utf-8"))
        value["unexpected"] = True
        claim.write_text(json.dumps(value), encoding="utf-8")
        denied = self.acquire(claim)
        self.assertEqual(denied.returncode, 1)
        self.assertIn("unexpected unexpected", denied.stderr)


if __name__ == "__main__":
    unittest.main()
