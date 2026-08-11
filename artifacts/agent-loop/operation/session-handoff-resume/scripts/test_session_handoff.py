#!/usr/bin/env python3
"""Behavior tests for the session handoff semantic checker."""

from __future__ import annotations

import copy
import importlib.util
import sys
import unittest
from datetime import datetime, timezone
from pathlib import Path


SCRIPT = Path(__file__).with_name("check_session_handoff.py")
SPEC = importlib.util.spec_from_file_location("check_session_handoff", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = MODULE
SPEC.loader.exec_module(MODULE)

DIGEST_A = "sha256:" + "a" * 64
DIGEST_B = "sha256:" + "b" * 64
NOW = datetime(2026, 8, 10, 6, 30, tzinfo=timezone.utc)


def ready_records() -> tuple[dict[str, object], dict[str, object], dict[str, object]]:
    capsule: dict[str, object] = {
        "schemaVersion": 1,
        "handoffId": "handoff-1",
        "handoffMode": "full_ownership_transfer",
        "state": "offered",
        "purpose": "Continue the bounded implementation in a new session",
        "source": {
            "sessionRef": "session-source",
            "runRef": "run-source",
            "recoveryEpoch": 3,
            "coordinatorRef": "coordinator-source",
            "workspaceRef": "workspace-1",
            "sourceRevision": "commit-abc",
        },
        "targetIntent": {
            "requiresDistinctSession": True,
            "providerIndependent": True,
            "workspaceRef": "workspace-1",
            "targetConstraintRefs": ["constraint-bounded-write-set"],
        },
        "checkpoint": {
            "checkpointRef": "checkpoint-7",
            "canonicalEventOffset": 44,
            "sessionRevision": 9,
            "projectionRevision": 9,
            "stateDigest": DIGEST_A,
            "continuationRef": "continuation-7",
        },
        "work": {
            "settledTaskRefs": ["task-done"],
            "settledOutputRefs": ["output-done"],
            "validationRefs": ["validation-done"],
            "pendingAttempts": [
                {
                    "taskRef": "task-retry",
                    "attemptRef": "attempt-old",
                    "outcomeState": "failed_retryable",
                }
            ],
            "blockerRefs": [],
            "nextActions": ["Revalidate and continue the bounded task"],
            "stopConditions": ["Stop on claim or digest drift"],
        },
        "ownershipClaims": [
            {
                "claimRef": "claim-1",
                "resourceRef": "path:owned/file.ts",
                "disposition": "target_reacquire",
                "expectedDigest": DIGEST_B,
            }
        ],
        "contentEvidenceRefs": [
            {
                "kind": "raw_prompt",
                "availability": "captured",
                "contentRef": "managed-content:prompt-1",
                "contentDigest": DIGEST_A,
                "classification": "restricted",
                "accessPolicyRef": "access:session-owner",
                "retentionPolicyRef": "retention:project",
            },
            {
                "kind": "provider_exposed_chain_of_thought",
                "availability": "not_exposed",
                "classification": "restricted",
                "accessPolicyRef": "access:session-owner",
                "retentionPolicyRef": "retention:availability-only",
            },
        ],
        "externalControlPlaneRefs": [
            {"system": "orca", "kind": "run", "ref": "run-source", "authoritative": False}
        ],
        "humanGateRefs": ["gate-approval"],
        "executionRefs": ["mode:bounded"],
        "budgetRefs": ["budget:remaining"],
        "freshness": {
            "sealedAt": "2026-08-10T06:00:00Z",
            "expiresAt": "2026-08-10T07:00:00Z",
            "preconditionDigest": DIGEST_B,
        },
    }
    capsule_digest = MODULE.canonical_digest(capsule)
    acceptance: dict[str, object] = {
        "schemaVersion": 1,
        "handoffId": "handoff-1",
        "capsuleDigest": capsule_digest,
        "state": "accepted",
        "target": {
            "sessionRef": "session-target",
            "runRef": "run-target",
            "recoveryEpoch": 4,
            "coordinatorRef": "coordinator-target",
            "workspaceRef": "workspace-1",
        },
        "observed": {
            "checkpointRef": "checkpoint-7",
            "canonicalEventOffset": 44,
            "sessionRevision": 9,
            "projectionRevision": 9,
            "stateDigest": DIGEST_A,
            "sourceRevision": "commit-abc",
            "preconditionDigest": DIGEST_B,
        },
        "acceptedClaimRefs": ["claim-1"],
        "resolvedHumanGateRefs": ["gate-approval"],
        "rejectionCodes": [],
        "recordedAt": "2026-08-10T06:10:00Z",
    }
    checks = [
        {"code": code, "status": "passed", "evidenceRefs": [f"evidence:{code}"]}
        for code in MODULE.REQUIRED_CHECKS
    ]
    operations = [
        {
            "sequence": index,
            "kind": kind,
            "status": "passed",
            "receiptRefs": [f"receipt:{kind}"],
        }
        for index, kind in enumerate(MODULE.REQUIRED_OPERATIONS, start=1)
    ]
    plan: dict[str, object] = {
        "schemaVersion": 1,
        "planId": "resume-plan-1",
        "handoffId": "handoff-1",
        "capsuleDigest": capsule_digest,
        "state": "ready",
        "targetSessionRef": "session-target",
        "targetRunRef": "run-target",
        "targetRecoveryEpoch": 4,
        "readinessChecks": checks,
        "operations": operations,
        "retryAttempts": [
            {
                "taskRef": "task-retry",
                "retryOfAttemptRef": "attempt-old",
                "targetAttemptRef": "attempt-new",
            }
        ],
        "unresolvedHumanGateRefs": [],
        "expiresAt": "2026-08-10T06:55:00Z",
    }
    return capsule, acceptance, plan


class SessionHandoffCheckerTest(unittest.TestCase):
    def evaluate(self, records: tuple[dict[str, object], dict[str, object], dict[str, object]]):
        return MODULE.evaluate(*records, evaluated_at=NOW)

    def test_accepts_exact_fresh_transfer_with_successor_lineage(self) -> None:
        self.assertEqual(self.evaluate(ready_records()).decision, "ready_to_resume")

    def test_rejects_capsule_tampering_after_acceptance(self) -> None:
        capsule, acceptance, plan = ready_records()
        capsule["purpose"] = "tampered"
        self.assertEqual(self.evaluate((capsule, acceptance, plan)).decision, "blocked_acceptance")

    def test_requires_distinct_target_session(self) -> None:
        capsule, acceptance, plan = ready_records()
        acceptance["target"]["sessionRef"] = "session-source"  # type: ignore[index]
        plan["targetSessionRef"] = "session-source"
        self.assertEqual(self.evaluate((capsule, acceptance, plan)).decision, "blocked_acceptance")

    def test_rejects_partial_claim_acceptance(self) -> None:
        capsule, acceptance, plan = ready_records()
        acceptance["acceptedClaimRefs"] = []
        self.assertEqual(self.evaluate((capsule, acceptance, plan)).decision, "blocked_ownership")

    def test_rejects_unresolved_human_gate(self) -> None:
        capsule, acceptance, plan = ready_records()
        acceptance["resolvedHumanGateRefs"] = []
        plan["unresolvedHumanGateRefs"] = ["gate-approval"]
        self.assertEqual(self.evaluate((capsule, acceptance, plan)).decision, "blocked_plan")

    def test_rejects_retry_of_settled_task(self) -> None:
        capsule, acceptance, plan = ready_records()
        capsule["work"]["settledTaskRefs"] = ["task-done", "task-retry"]  # type: ignore[index]
        digest = MODULE.canonical_digest(capsule)
        acceptance["capsuleDigest"] = digest
        plan["capsuleDigest"] = digest
        self.assertEqual(self.evaluate((capsule, acceptance, plan)).decision, "blocked_retry")

    def test_rejects_missing_operation_receipt(self) -> None:
        capsule, acceptance, plan = ready_records()
        plan["operations"][3]["receiptRefs"] = []  # type: ignore[index]
        self.assertEqual(self.evaluate((capsule, acceptance, plan)).decision, "blocked_lifecycle")

    def test_captured_reasoning_requires_managed_ref(self) -> None:
        capsule, acceptance, plan = ready_records()
        del capsule["contentEvidenceRefs"][0]["contentRef"]  # type: ignore[index]
        digest = MODULE.canonical_digest(capsule)
        acceptance["capsuleDigest"] = digest
        plan["capsuleDigest"] = digest
        self.assertEqual(self.evaluate((capsule, acceptance, plan)).decision, "blocked_evidence")

    def test_unexposed_reasoning_cannot_claim_content(self) -> None:
        capsule, acceptance, plan = ready_records()
        capsule["contentEvidenceRefs"][1]["contentRef"] = "fabricated"  # type: ignore[index]
        capsule["contentEvidenceRefs"][1]["contentDigest"] = DIGEST_A  # type: ignore[index]
        digest = MODULE.canonical_digest(capsule)
        acceptance["capsuleDigest"] = digest
        plan["capsuleDigest"] = digest
        self.assertEqual(self.evaluate((capsule, acceptance, plan)).decision, "blocked_evidence")

    def test_expired_capsule_blocks_resume(self) -> None:
        records = ready_records()
        later = datetime(2026, 8, 10, 7, 1, tzinfo=timezone.utc)
        self.assertEqual(MODULE.evaluate(*records, evaluated_at=later).decision, "blocked_freshness")

    def test_evaluation_does_not_mutate_records(self) -> None:
        records = ready_records()
        before = copy.deepcopy(records)
        self.evaluate(records)
        self.assertEqual(records, before)


if __name__ == "__main__":
    unittest.main()
