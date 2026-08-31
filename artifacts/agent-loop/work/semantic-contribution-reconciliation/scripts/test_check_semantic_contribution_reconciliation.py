#!/usr/bin/env python3
"""Tests for the semantic-contribution-reconciliation Loop Checker."""

from __future__ import annotations

import copy
import unittest
from pathlib import Path

from check_semantic_contribution_reconciliation import check_packet


SHA_A = "a" * 40
SHA_B = "b" * 40


def ready_packet() -> dict[str, object]:
    return {
        "kind": "semantic-contribution-reconciliation/v1",
        "recordId": "reconciliation:test",
        "revision": 1,
        "repository": {"id": "repo:test", "baseCommit": SHA_A, "targetBranch": "main"},
        "integration": {
            "branch": "agent/test",
            "candidateCommit": SHA_B,
            "ownerRef": "owner:test",
            "pullRequestRef": "pr:test",
        },
        "discovery": {
            "scope": "lineage_and_related_work",
            "worktreeRefs": ["worktree:active"],
            "relatedWorktreeRefs": ["worktree:related"],
            "evidenceRefs": ["evidence:inventory"],
        },
        "operatingContext": {
            "terminologyRef": "path:artifacts/knowledge/governance/ubiquitous-language-governance.md",
            "workItemRefs": ["issue:1"],
            "objectiveRef": "objective:test",
            "objectiveRevision": 1,
            "planRef": "path:artifacts/agent-loop/meta/agent-coordination-policy/distributed-work-coordination-governance.md",
            "changeImpactRefs": ["impact:test"],
            "coordinationReceiptRefs": ["receipt:test"],
            "agentProfileRefs": ["path:artifacts/agents/agent-operation/agents/semantic-integration-reviewer.yaml"],
            "toolAdapterRefs": ["path:artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/examples/orchestration-adapter.example.json"],
            "extensionRefs": [],
            "sourceAttributionRefs": ["issue:1"],
        },
        "contributions": [
            {
                "id": "contribution:test",
                "problem": "Preserve an observable safety property.",
                "source": {
                    "worktreeRef": "worktree:source",
                    "workspaceParentRef": None,
                    "gitBaseCommit": SHA_A,
                    "branch": "agent/source",
                    "commits": [SHA_A],
                    "retainedRef": "refs/heads/agent/source",
                    "changedPaths": ["src/example.ts"],
                    "semanticDomains": ["example.safety"],
                },
                "governingRefs": ["issue:1"],
                "disposition": "ported_semantically",
                "reasonCodes": ["current_architecture_requires_semantic_port"],
                "invariants": [
                    {
                        "id": "INV-TEST-001",
                        "kind": "safety",
                        "statement": "The safety property remains observable.",
                        "evidence": [{"class": "observed", "ref": "commit:" + SHA_A}],
                        "targetState": "ported",
                        "targetRefs": ["path:artifacts/loop-architecture/README.md#Source Control And Delivery"],
                        "validationRefs": [
                            "test:artifacts/agent-loop/work/semantic-contribution-reconciliation/scripts/test_check_semantic_contribution_reconciliation.py#accepts-ready"
                        ],
                    }
                ],
                "targetCommits": [SHA_B],
                "differences": ["Current API retained."],
                "residualRiskRefs": [],
            }
        ],
        "readiness": {
            "state": "ready",
            "validationRefs": ["validation:test"],
            "residualRiskRefs": [],
        },
    }


def codes(packet: dict[str, object]) -> set[str]:
    return {
        finding.message.split("]", 1)[0].removeprefix("[")
        for finding in check_packet(packet, Path("packet.json"))
    }


class SemanticContributionReconciliationTest(unittest.TestCase):
    def test_accepts_ready_semantic_port(self) -> None:
        self.assertEqual(check_packet(ready_packet(), Path("packet.json")), [])

    def test_rejects_bare_skip(self) -> None:
        packet = ready_packet()
        packet["contributions"][0]["reasonCodes"] = ["skip"]  # type: ignore[index]
        self.assertIn("disposition.skip_forbidden", codes(packet))

    def test_stronger_claim_requires_observed_validated_mapping(self) -> None:
        packet = ready_packet()
        contribution = packet["contributions"][0]  # type: ignore[index]
        contribution["disposition"] = "absorbed_by_stronger_implementation"
        invariant = contribution["invariants"][0]
        invariant["targetState"] = "preserved"
        invariant["evidence"] = [{"class": "inferred", "ref": "comparison:test"}]
        invariant["validationRefs"] = []

        found = codes(packet)
        self.assertTrue(
            {"stronger.state", "stronger.observed_evidence", "validation.ref_missing"}.issubset(found)
        )

    def test_ready_rejects_partial_mapping(self) -> None:
        packet = ready_packet()
        contribution = packet["contributions"][0]  # type: ignore[index]
        contribution["disposition"] = "partially_ported"
        invariant = contribution["invariants"][0]
        invariant["targetState"] = "unresolved"
        invariant["targetRefs"] = []
        invariant["validationRefs"] = []
        self.assertIn("readiness.unresolved", codes(packet))

    def test_requires_replacement_decision_and_follow_up_authority(self) -> None:
        base = ready_packet()
        expected = {
            "superseded_with_replacement": "disposition.replacement_missing",
            "rejected_by_decision": "disposition.decision_missing",
            "deferred_with_owner": "disposition.owner_missing",
        }
        for disposition, code in expected.items():
            with self.subTest(disposition=disposition):
                packet = copy.deepcopy(base)
                contribution = packet["contributions"][0]  # type: ignore[index]
                contribution["disposition"] = disposition
                contribution["targetCommits"] = []
                self.assertIn(code, codes(packet))

    def test_rejects_sensitive_trace_fields(self) -> None:
        packet = ready_packet()
        packet["rawPrompt"] = "do not retain"  # type: ignore[typeddict-unknown-key]
        self.assertIn("privacy.sensitive_key", codes(packet))

    def test_reports_missing_repository_target(self) -> None:
        packet = ready_packet()
        contribution = packet["contributions"][0]  # type: ignore[index]
        invariant = contribution["invariants"][0]
        invariant["targetRefs"] = ["path:missing/example.ts#symbol"]
        self.assertIn("target.path_missing", codes(packet))


if __name__ == "__main__":
    unittest.main()
