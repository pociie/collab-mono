#!/usr/bin/env python3
"""Regression tests for phase transition record semantics."""

from __future__ import annotations

import copy
import unittest

from phase_transition_record_report import report


def record() -> dict:
    return {
        "schemaVersion": "phase-transition-record/v2",
        "transitionRef": "decision:phase-1-complete",
        "planRef": "docs/plan/example-roadmap.md",
        "planDigest": "sha256:plan0000001",
        "phaseId": "phase-1",
        "phaseRevision": 1,
        "phaseDocumentRef": "docs/plan/phases/phase-1.md",
        "phaseDocumentDigest": "sha256:phase000001",
        "fromState": "integrated",
        "toState": "completed",
        "expectedSnapshotDigest": "sha256:snapshot0001",
        "integrationDisposition": "accepted",
        "hitlDisposition": "not_required",
        "candidateCommit": "git:commit000001",
        "candidateTree": "git:tree00000001",
        "validationDecisionRef": "decision:validation-1",
        "integrationRecordRef": "decision:integration-1",
        "predecessorDecisionRefs": ["decision:phase-0"],
        "transitionOwnerRef": "run:owner",
        "decidedAt": "2026-08-10T12:10:00+09:00",
        "successorPhaseId": "phase-2",
        "successorPhaseDocumentRef": "docs/plan/phases/phase-2.md",
        "invalidationConditions": ["candidate tree changes", "plan digest changes"],
        "effects": {
            "phaseState": "completed",
            "successorActivation": "ready",
            "taskPolicy": "no_new_task",
        },
    }


class PhaseTransitionRecordReportTest(unittest.TestCase):
    def test_legacy_v1_record_remains_valid_evidence(self) -> None:
        value = record()
        value["schemaVersion"] = "phase-transition-record/v1"
        value.pop("hitlDisposition")
        self.assertTrue(report(value)["acceptedAsEvidence"])

    def test_completion_can_atomically_activate_successor(self) -> None:
        self.assertTrue(report(record())["acceptedAsEvidence"])

    def test_effect_must_match_target_state(self) -> None:
        value = record()
        value["effects"]["phaseState"] = "integrated"
        self.assertIn("effect_state_mismatch", {item["id"] for item in report(value)["findings"]})

    def test_successor_cannot_activate_before_completion(self) -> None:
        value = record()
        value["fromState"] = "accepted"
        value["toState"] = "integrated"
        value["effects"]["phaseState"] = "integrated"
        self.assertIn("early_successor_activation", {item["id"] for item in report(value)["findings"]})

    def test_candidate_binding_is_required(self) -> None:
        value = copy.deepcopy(record())
        del value["candidateTree"]
        self.assertIn("missing_candidate_binding", {item["id"] for item in report(value)["findings"]})

    def test_disallowed_transition_is_rejected(self) -> None:
        value = record()
        value["fromState"] = "completed"
        self.assertIn("disallowed_transition", {item["id"] for item in report(value)["findings"]})

    def test_completion_cannot_reopen_implementation_tasks(self) -> None:
        value = record()
        value["effects"]["taskPolicy"] = "implementation"
        self.assertIn(
            "completed_phase_task_policy",
            {item["id"] for item in report(value)["findings"]},
        )

    def test_non_default_hitl_disposition_requires_decision_ref(self) -> None:
        value = record()
        value["hitlDisposition"] = "approved"
        self.assertIn(
            "missing_hitl_decision",
            {item["id"] for item in report(value)["findings"]},
        )

    def test_replan_supersession_requires_approved_hitl(self) -> None:
        value = record()
        value["fromState"] = "replan_required"
        value["toState"] = "superseded"
        value["effects"] = {
            "phaseState": "superseded",
            "successorActivation": "none",
            "taskPolicy": "no_new_task",
        }
        value.pop("successorPhaseId")
        value.pop("successorPhaseDocumentRef")
        self.assertIn(
            "missing_replan_approval",
            {item["id"] for item in report(value)["findings"]},
        )


if __name__ == "__main__":
    unittest.main()
