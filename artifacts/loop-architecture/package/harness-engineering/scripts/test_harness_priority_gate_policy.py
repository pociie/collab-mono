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

    def test_development_open_preserves_evidence_and_candidate_static_semantics(self) -> None:
        evaluation = policy.evaluate_support_gate(
            "runtime_phase_requirement_consumption",
            "evidence_gated",
            "development_open",
            "local",
        )

        self.assertEqual(evaluation.evidence_state, "evidence_gated")
        self.assertNotIn("open_module_feature_slice", evaluation.evaluated_decisions)
        self.assertIn("open_module_feature_slice", evaluation.effective_decisions)
        self.assertTrue(evaluation.would_block)
        self.assertEqual(evaluation.runtime_status, "runtime_not_evaluated")
        self.assertNotIn(
            "open_module_feature_slice",
            policy.evaluate_support_gate(
                "downstream_websocket_parity",
                "patch_evidence_required",
                "development_open",
                "test",
            ).effective_decisions,
        )
        self.assertNotIn(
            "open_patch_evidence_task",
            policy.evaluate_support_gate(
                "a2a_runtime_behavior",
                "lifecycle_hardening_required",
                "development_open",
                "test",
            ).effective_decisions,
        )
        self.assertEqual(
            policy.evaluate_support_gate(
                "runtime_phase_requirement_consumption",
                "unknown_evidence_state",
                "development_open",
                "local",
            ).effective_decisions,
            (),
        )

    def test_non_open_modes_preserve_evaluated_decisions(self) -> None:
        for mode in ("shadow", "warn", "enforced"):
            with self.subTest(mode=mode):
                evaluation = policy.evaluate_support_gate(
                    "runtime_phase_requirement_consumption",
                    "evidence_gated",
                    mode,
                )
                self.assertEqual(
                    evaluation.effective_decisions,
                    evaluation.evaluated_decisions,
                )
                self.assertFalse(evaluation.would_block)

    def test_development_open_activation_fails_closed(self) -> None:
        for activation_environment in (None, "production"):
            with self.subTest(activation_environment=activation_environment):
                with self.assertRaises(policy.SupportEnforcementConfigurationError):
                    policy.evaluate_support_gate(
                        "runtime_phase_requirement_consumption",
                        "evidence_gated",
                        "development_open",
                        activation_environment,
                    )
        with self.assertRaises(policy.SupportEnforcementConfigurationError):
            policy.resolve_support_enforcement("unknown", "local")
        with self.assertRaises(policy.SupportEnforcementConfigurationError):
            policy.resolve_support_enforcement("enforced", "unknown")


if __name__ == "__main__":
    unittest.main()
