#!/usr/bin/env python3
"""Focused tests for shared harness priority gate policy."""

from __future__ import annotations

import unittest

import harness_priority_gate_policy as policy


class HarnessPriorityGatePolicyTest(unittest.TestCase):
    def test_gate_statuses_share_one_allowed_decision_policy(self) -> None:
        self.assertEqual(
            policy.allowed_promotion_decisions("evidence_gated"),
            (
                "open_patch_evidence_task",
                "ask_user_for_decision",
                "reject_or_defer",
            ),
        )
        self.assertNotIn(
            "open_module_feature_slice",
            policy.allowed_promotion_decisions("evidence_gated"),
        )
        self.assertEqual(
            policy.allowed_promotion_decisions("patch_owned_drift_ready"),
            (
                "open_patch_evidence_task",
                "ask_user_for_decision",
                "reject_or_defer",
            ),
        )
        self.assertNotIn(
            "open_module_feature_slice",
            policy.allowed_promotion_decisions("patch_owned_drift_ready"),
        )
        self.assertIn(
            "open_module_feature_slice",
            policy.allowed_promotion_decisions("ready_for_intake"),
        )
        self.assertEqual(
            policy.allowed_promotion_decisions("projection_ready"),
            (
                "open_module_feature_slice",
                "ask_user_for_decision",
                "reject_or_defer",
            ),
        )
        self.assertEqual(
            policy.ALLOWED_PRIORITY_GATE_STATUSES,
            tuple(policy.PROMOTION_DECISIONS_BY_GATE_STATUS),
        )

    def test_priority_gate_candidates_are_the_current_remaining_queue(self) -> None:
        self.assertEqual(
            policy.PRIORITY_GATE_CANDIDATES,
            (
                "runtime_phase_requirement_consumption",
                "artifact_component_promotion",
                "downstream_websocket_parity",
                "a2a_runtime_behavior",
            ),
        )


if __name__ == "__main__":
    unittest.main()
