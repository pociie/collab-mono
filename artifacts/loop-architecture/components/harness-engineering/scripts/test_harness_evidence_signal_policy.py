#!/usr/bin/env python3
"""Focused tests for shared harness evidence signal policy."""

from __future__ import annotations

import unittest

import harness_evidence_signal_policy as policy


class HarnessEvidenceSignalPolicyTest(unittest.TestCase):
    def test_maps_known_runner_commands_to_required_signals(self) -> None:
        self.assertEqual(
            policy.required_evidence_signal_for_command(
                "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/phase-requirement-promotion-intake.js --output intake.json",
            ),
            "phase requirement evidence signal:",
        )
        self.assertEqual(
            policy.required_evidence_signal_for_command(
                "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/prompt-run-event-envelope-evidence-comparator.js --intake-output intake.json",
            ),
            "event envelope comparison signal:",
        )
        self.assertEqual(
            policy.required_evidence_signals_for_command(
                "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/a2a-runtime-policy-hardening-intake.js --output intake.json",
            ),
            ("a2a policy evidence signal:", "lifecycleControlBoundary"),
        )

    def test_ignores_non_runner_commands(self) -> None:
        self.assertIsNone(
            policy.required_evidence_signal_for_command(
                "python3 artifacts/loop-architecture/components/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict",
            ),
        )


if __name__ == "__main__":
    unittest.main()
