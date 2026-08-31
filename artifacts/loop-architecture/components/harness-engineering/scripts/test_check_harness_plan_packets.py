#!/usr/bin/env python3
"""Focused tests for the harness plan packet checker."""

from __future__ import annotations

import sys
import tempfile
import textwrap
import unittest
from pathlib import Path


SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))

import check_harness_plan_packets as checker  # noqa: E402


class HarnessPlanPacketCheckerTest(unittest.TestCase):
    def test_accepts_synchronized_packet(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))

            findings = checker.check_plan_packets(plan_dir)

        self.assertEqual(findings, [])

    def test_reports_missing_current_state_feature_slice_id(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))
            current_state = plan_dir / "harness-loop-phase-module-current-state.md"
            current_state.write_text(
                current_state.read_text(encoding="utf-8").replace(
                    "`example_slice`",
                    "`different_slice`",
                    1,
                ),
                encoding="utf-8",
            )

            findings = checker.check_plan_packets(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "Queue State does not list featureSliceId `example_slice`" in finding.message
            for finding in findings
        ))

    def test_reports_pending_validation_status(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))
            packet = plan_dir / "example-slice.md"
            packet.write_text(
                packet.read_text(encoding="utf-8").replace(
                    "| Packet checker passes. | `check` | passed |",
                    "| Packet checker passes. | `check` | pending |",
                ),
                encoding="utf-8",
            )

            findings = checker.check_plan_packets(plan_dir)

        self.assertTrue(any(
            finding.severity == "warning"
            and "still contains a pending status" in finding.message
            for finding in findings
        ))

    def test_reports_missing_source_of_truth_field(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))
            packet = plan_dir / "example-slice.md"
            packet.write_text(
                packet.read_text(encoding="utf-8").replace(
                    "| `validationCommands` | `check` |\n",
                    "",
                ),
                encoding="utf-8",
            )

            findings = checker.check_plan_packets(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "Responsibility Packet missing field: validationCommands" in finding.message
            for finding in findings
        ))

    def test_reports_missing_changed_artifact_path(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))
            packet = plan_dir / "example-slice.md"
            packet.write_text(
                packet.read_text(encoding="utf-8").replace(
                    "| `artifacts/loop-architecture/components/harness-engineering/scripts/check_harness_plan_packets.py` | Existing checker script. |",
                    "| `artifacts/loop-architecture/components/harness-engineering/scripts/missing_checker.py` | Missing checker script. |",
                ),
                encoding="utf-8",
            )

            findings = checker.check_plan_packets(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "Changed Artifacts references missing artifact path: `artifacts/loop-architecture/components/harness-engineering/scripts/missing_checker.py`" in finding.message
            for finding in findings
        ))

    def test_accepts_legacy_agent_runtime_changed_artifact_path(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))
            packet = plan_dir / "example-slice.md"
            packet.write_text(
                packet.read_text(encoding="utf-8").replace(
                    "| `artifacts/loop-architecture/components/harness-engineering/scripts/check_harness_plan_packets.py` | Existing checker script. |",
                    "| `core-domain/agent-runtime/domain/runtime-preparation/preparation-policies.ts` | Legacy module root path. |",
                ),
                encoding="utf-8",
            )

            findings = checker.check_plan_packets(plan_dir)

        self.assertFalse(any(
            "core-domain/agent-runtime/domain/runtime-preparation/preparation-policies.ts" in finding.message
            for finding in findings
        ))

    def test_accepts_transient_harness_evidence_path(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))
            packet = plan_dir / "example-slice.md"
            packet.write_text(
                packet.read_text(encoding="utf-8").replace(
                    "| `artifacts/loop-architecture/components/harness-engineering/scripts/check_harness_plan_packets.py` | Existing checker script. |",
                    "| `tmp/harness/example/promotion-intake.json` | Historical execution evidence path. |",
                ),
                encoding="utf-8",
            )

            findings = checker.check_plan_packets(plan_dir)

        self.assertFalse(any(
            "tmp/harness/example/promotion-intake.json" in finding.message
            for finding in findings
        ))

    def test_reports_feature_plan_added_source_of_truth_field(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))
            feature_plan = plan_dir / "harness-loop-phase-module-feature-addition-plan.md"
            feature_plan.write_text(
                feature_plan.read_text(encoding="utf-8").replace(
                    "| `regressionHandoff` | Patch scenario. |",
                    "| `regressionHandoff` | Patch scenario. |\n"
                    "| `newRequiredEvidence` | Additional evidence required by the plan. |",
                ),
                encoding="utf-8",
            )

            findings = checker.check_plan_packets(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "Responsibility Packet missing field: newRequiredEvidence" in finding.message
            for finding in findings
        ))

    def test_reports_missing_feature_plan_queue_id_as_warning(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))
            feature_plan = plan_dir / "harness-loop-phase-module-feature-addition-plan.md"
            feature_plan.write_text(
                feature_plan.read_text(encoding="utf-8").replace(
                    "`example_slice`",
                    "`different_slice`",
                    1,
                ),
                encoding="utf-8",
            )

            findings = checker.check_plan_packets(plan_dir)

        self.assertTrue(any(
            finding.severity == "warning"
            and "Initial Feature Queue does not list featureSliceId `example_slice`" in finding.message
            for finding in findings
        ))

    def test_reports_missing_feature_plan_current_packet_as_warning(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))
            feature_plan = plan_dir / "harness-loop-phase-module-feature-addition-plan.md"
            feature_plan.write_text(
                feature_plan.read_text(encoding="utf-8").replace(
                    "- [Example Slice](./example-slice.md)\n",
                    "",
                ),
                encoding="utf-8",
            )

            findings = checker.check_plan_packets(plan_dir)

        self.assertTrue(any(
            finding.severity == "warning"
            and "Current packets does not reference packet: example-slice.md" in finding.message
            for finding in findings
        ))

    def test_reports_current_state_owner_mismatch(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))
            current_state = plan_dir / "harness-loop-phase-module-current-state.md"
            current_state.write_text(
                current_state.read_text(encoding="utf-8").replace(
                    "| `example_slice` | `harness-engineering` |",
                    "| `example_slice` | `chat-gateway` |",
                ),
                encoding="utf-8",
            )

            findings = checker.check_plan_packets(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "Queue State owner" in finding.message
            and "ownerModule `harness-engineering`" in finding.message
            for finding in findings
        ))

    def test_reports_missing_priority_gate_status_candidate(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))
            current_state = plan_dir / "harness-loop-phase-module-current-state.md"
            current_state.write_text(
                current_state.read_text(encoding="utf-8").replace(
                    "| P4 | `a2a_runtime_behavior` | `lifecycle_hardening_required` | repeated failure evidence. | Draft A2A hardening intake. |\n",
                    "",
                ),
                encoding="utf-8",
            )

            findings = checker.check_plan_packets(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "Priority Gate Status missing candidate `a2a_runtime_behavior`" in finding.message
            for finding in findings
        ))

    def test_reports_invalid_priority_gate_status(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))
            current_state = plan_dir / "harness-loop-phase-module-current-state.md"
            current_state.write_text(
                current_state.read_text(encoding="utf-8").replace(
                    "| P1 | `runtime_phase_requirement_consumption` | `evidence_gated` | runtime output gap evidence. | Draft phase requirement intake. |",
                    "| P1 | `runtime_phase_requirement_consumption` | `ready_for_product_code` | runtime output gap evidence. | Draft phase requirement intake. |",
                ),
                encoding="utf-8",
            )

            findings = checker.check_plan_packets(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "Priority Gate Status for `runtime_phase_requirement_consumption` must be one of" in finding.message
            for finding in findings
        ))

    def test_reports_stale_current_state_next_decision_order(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))
            current_state = plan_dir / "harness-loop-phase-module-current-state.md"
            current_state.write_text(
                current_state.read_text(encoding="utf-8").replace(
                    "Continue.",
                    "Ask the P1 output-target question before the P2 behavior-target question.",
                ),
                encoding="utf-8",
            )

            findings = checker.check_plan_packets(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "decisionGateSummary.nextDecision" in finding.message
            for finding in findings
        ))

    def test_reports_missing_repeat_correction_record_field(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))
            readme = plan_dir / "README.md"
            readme.write_text(
                readme.read_text(encoding="utf-8")
                + "\nThe same semantic state repeats for three loops.\n",
                encoding="utf-8",
            )

            findings = checker.check_plan_packets(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "repeat correction rule is documented" in finding.message
            and "`repeatCount`" in finding.message
            for finding in findings
        ))

    def test_accepts_repeat_correction_record_on_live_board(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))
            readme = plan_dir / "README.md"
            readme.write_text(
                readme.read_text(encoding="utf-8")
                + "\nThe same semantic state repeats for three loops.\n",
                encoding="utf-8",
            )
            current_state = plan_dir / "harness-loop-phase-module-current-state.md"
            current_state.write_text(
                current_state.read_text(encoding="utf-8")
                + """

                ## Repeat Correction

                | Field | Value |
                |---|---|
                | `repeatCount` | `3` |
                | `sameStateEvidence` | Same decision state. |
                | `wrongProblem` | Repeating a closed gate. |
                | `rootCause` | Completed work looked active. |
                | `planCorrection` | Select a new target or stop. |
                | `nextAllowedMove` | Ask one targeted question. |
                """,
                encoding="utf-8",
            )

            findings = checker.check_plan_packets(plan_dir)

        self.assertFalse(any(
            "repeat correction rule is documented" in finding.message
            for finding in findings
        ))

    def test_reports_missing_operational_entrypoint_command(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))
            readme = plan_dir / "README.md"
            readme.write_text(
                readme.read_text(encoding="utf-8").replace(
                    "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-runners --plan-dir docs/plan/harness --format json",
                    "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-runners",
                ),
                encoding="utf-8",
            )

            findings = checker.check_plan_packets(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "missing operational entrypoint command: harness_promotion_evidence_intake.py validate-runners --plan-dir docs/plan/harness" in finding.message
            for finding in findings
        ))

    def test_reports_missing_socket_evidence_operational_entrypoint(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))
            feature_plan = plan_dir / "harness-loop-phase-module-feature-addition-plan.md"
            feature_plan.write_text(
                feature_plan.read_text(encoding="utf-8").replace(
                    "node apps/components/generic-sub-domain/chat-gateway/dist/socket-evidence-cli.js --content \"<scenario prompt>\" --provider \"<provider-id>\" --model \"<model-id>\" --workspace \"<workspace path>\" --scenario \"<scenario-id>\" --patch-run-id \"<run-id>-socket\" --plan docs/plan/harness/downstream-websocket-parity-production-evidence-task.md --evidence-json tmp/harness/downstream-websocket-parity/socket-evidence.json --json\n",
                    "",
                ),
                encoding="utf-8",
            )

            findings = checker.check_plan_packets(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and finding.path.endswith("harness-loop-phase-module-feature-addition-plan.md")
            and "missing operational entrypoint command: apps/components/generic-sub-domain/chat-gateway/dist/socket-evidence-cli.js" in finding.message
            for finding in findings
        ))

    def test_reports_missing_operational_source_entrypoint(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            temp_root = Path(temp_dir)
            original_root = checker.ROOT
            original_sources = checker.OPERATIONAL_SOURCE_ENTRYPOINTS
            try:
                checker.ROOT = temp_root
                checker.OPERATIONAL_SOURCE_ENTRYPOINTS = (
                    temp_root / "apps" / "components" / "chat-gateway" / "socket-evidence-cli.ts",
                )
                findings = checker.check_operational_source_entrypoints()
            finally:
                checker.ROOT = original_root
                checker.OPERATIONAL_SOURCE_ENTRYPOINTS = original_sources

        self.assertTrue(any(
            finding.severity == "issue"
            and "missing operational source entrypoint" in finding.message
            and "socket-evidence-cli.ts" in finding.message
            for finding in findings
        ))

    def test_reports_missing_runner_evidence_signal_term(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))
            feature_plan = plan_dir / "harness-loop-phase-module-feature-addition-plan.md"
            feature_plan.write_text(
                feature_plan.read_text(encoding="utf-8").replace(
                    "| `artifact-manifest-promotion-intake.js` | `artifact material evidence signal:` and `runtime grant source evidence signal:` when `runtimeGrantSourceSummary` is present. |\n",
                    "",
                ),
                encoding="utf-8",
            )

            findings = checker.check_plan_packets(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and finding.path.endswith("harness-loop-phase-module-feature-addition-plan.md")
            and "missing runner evidence signal term: artifact material evidence signal:" in finding.message
            for finding in findings
        ))

    def test_reports_feature_plan_owner_mismatch_as_warning(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))
            feature_plan = plan_dir / "harness-loop-phase-module-feature-addition-plan.md"
            feature_plan.write_text(
                feature_plan.read_text(encoding="utf-8").replace(
                    "| `example_slice` | `harness-engineering` |",
                    "| `example_slice` | `chat-gateway` |",
                ),
                encoding="utf-8",
            )

            findings = checker.check_plan_packets(plan_dir)

        self.assertTrue(any(
            finding.severity == "warning"
            and "Initial Feature Queue owner" in finding.message
            and "ownerModule `harness-engineering`" in finding.message
            for finding in findings
        ))

    def test_reports_invalid_public_surface_impact(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))
            packet = plan_dir / "example-slice.md"
            packet.write_text(
                packet.read_text(encoding="utf-8").replace(
                    "| `publicSurfaceImpact` | `none` |",
                    "| `publicSurfaceImpact` | `socket_payload_change` |",
                ),
                encoding="utf-8",
            )

            findings = checker.check_plan_packets(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "field `publicSurfaceImpact` must be one of" in finding.message
            for finding in findings
        ))

    def test_reports_invalid_runtime_behavior_impact(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))
            packet = plan_dir / "example-slice.md"
            packet.write_text(
                packet.read_text(encoding="utf-8").replace(
                    "| `runtimeBehaviorImpact` | `none` |",
                    "| `runtimeBehaviorImpact` | `runtime_everything` |",
                ),
                encoding="utf-8",
            )

            findings = checker.check_plan_packets(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "field `runtimeBehaviorImpact` must be one of" in finding.message
            for finding in findings
        ))

    def test_reports_invalid_classification(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))
            packet = plan_dir / "example-slice.md"
            packet.write_text(
                packet.read_text(encoding="utf-8").replace(
                    "| `support_only` | selected |",
                    "| `experimental_runtime_patch` | selected |",
                ),
                encoding="utf-8",
            )

            findings = checker.check_plan_packets(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "Classification `experimental_runtime_patch` is not allowed" in finding.message
            for finding in findings
        ))

    def test_accepts_typescript_handoff_docs(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(plan_dir / "harness-promotion-evidence-intake-slice.md", PROMOTION_INTAKE)
            write(plan_dir / "harness-next-action-report-slice.md", NEXT_ACTION_REPORT)
            write(plan_dir / "harness-feature-evidence-discovery-pattern.md", DISCOVERY_PATTERN)

            findings = checker.check_typescript_handoff_docs(plan_dir)

        self.assertEqual(findings, [])

    def test_reports_missing_typescript_handoff_intake_field(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(
                plan_dir / "harness-promotion-evidence-intake-slice.md",
                PROMOTION_INTAKE.replace(
                    "| `moduleExecutionFlowBinding` | Existing flow. |\n",
                    "",
                ),
            )

            findings = checker.check_typescript_handoff_docs(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "Evidence Intake Fields missing TypeScript handoff field: moduleExecutionFlowBinding" in finding.message
            for finding in findings
        ))

    def test_accepts_conditional_evidence_docs(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(plan_dir / "harness-promotion-evidence-intake-slice.md", PROMOTION_INTAKE)
            write(plan_dir / "harness-loop-phase-module-current-state.md", CONDITIONAL_EVIDENCE_REFERENCES)
            write(plan_dir / "harness-loop-phase-module-feature-addition-plan.md", CONDITIONAL_EVIDENCE_REFERENCES)
            write(plan_dir / "harness-next-action-report-slice.md", CONDITIONAL_EVIDENCE_REFERENCES)
            write(plan_dir / "remaining-feature-promotion-decision-follow-up.md", CONDITIONAL_EVIDENCE_REFERENCES)
            write(plan_dir / "README.md", CONDITIONAL_EVIDENCE_REFERENCES)

            findings = checker.check_conditional_evidence_docs(plan_dir)

        self.assertEqual(findings, [])

    def test_reports_missing_conditional_evidence_name(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(
                plan_dir / "harness-promotion-evidence-intake-slice.md",
                PROMOTION_INTAKE.replace(
                    "| `directDownstreamParityEvidence` | P3 product parity. | `evidenceSearchPlan`. | Direct/repeated evidence. |\n",
                    "",
                ),
            )

            findings = checker.check_conditional_evidence_docs(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "Conditional Candidate Evidence missing required name: directDownstreamParityEvidence" in finding.message
            for finding in findings
        ))

    def test_reports_missing_conditional_evidence_reference(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(plan_dir / "harness-promotion-evidence-intake-slice.md", PROMOTION_INTAKE)
            write(
                plan_dir / "harness-loop-phase-module-current-state.md",
                CONDITIONAL_EVIDENCE_REFERENCES.replace("lifecycleControlBoundary", ""),
            )

            findings = checker.check_conditional_evidence_docs(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and finding.path.endswith("harness-loop-phase-module-current-state.md")
            and "document missing conditional evidence reference: lifecycleControlBoundary" in finding.message
            for finding in findings
        ))

    def test_reports_missing_next_action_conditional_evidence_reference(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(plan_dir / "harness-promotion-evidence-intake-slice.md", PROMOTION_INTAKE)
            write(
                plan_dir / "harness-next-action-report-slice.md",
                CONDITIONAL_EVIDENCE_REFERENCES.replace("directDownstreamParityEvidence", ""),
            )

            findings = checker.check_conditional_evidence_docs(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and finding.path.endswith("harness-next-action-report-slice.md")
            and "document missing conditional evidence reference: directDownstreamParityEvidence" in finding.message
            for finding in findings
        ))

    def test_reports_missing_next_action_typescript_handoff_guardrail(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(
                plan_dir / "harness-next-action-report-slice.md",
                NEXT_ACTION_REPORT.replace("TypeScript handoff target", "module target"),
            )

            findings = checker.check_typescript_handoff_docs(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "next action report slice missing TypeScript handoff guardrail term: TypeScript handoff target" in finding.message
            for finding in findings
        ))

    def test_reports_missing_next_action_decision_gate_summary(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(
                plan_dir / "harness-next-action-report-slice.md",
                NEXT_ACTION_REPORT.replace("decisionGateSummary", "gate summary"),
            )

            findings = checker.check_typescript_handoff_docs(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "next action report slice missing decision gate summary term: decisionGateSummary" in finding.message
            for finding in findings
        ))

    def test_reports_missing_next_action_product_code_allowed_summary(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(
                plan_dir / "harness-next-action-report-slice.md",
                NEXT_ACTION_REPORT.replace("productCodeAllowed", "product code status"),
            )

            findings = checker.check_typescript_handoff_docs(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "next action report slice missing decision gate summary term: productCodeAllowed" in finding.message
            for finding in findings
        ))

    def test_reports_missing_next_action_available_defer_decision_summary(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(
                plan_dir / "harness-next-action-report-slice.md",
                NEXT_ACTION_REPORT.replace("availableDeferDecision", "defer option"),
            )

            findings = checker.check_typescript_handoff_docs(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "next action report slice missing decision gate summary term: availableDeferDecision" in finding.message
            for finding in findings
        ))

    def test_accepts_split_p2_gateway_behavior_target_options(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(plan_dir / "harness-promotion-evidence-intake-slice.md", PROMOTION_INTAKE)
            write(plan_dir / "remaining-feature-promotion-decision-follow-up.md", REMAINING_PROMOTION_DECISION)
            write(plan_dir / "artifact-component-behavior-target-decision-follow-up.md", P2_BEHAVIOR_TARGET_DECISION)

            findings = checker.check_p2_behavior_target_options(plan_dir)

        self.assertEqual(findings, [])

    def test_reports_merged_p2_gateway_behavior_target_option(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(
                plan_dir / "harness-promotion-evidence-intake-slice.md",
                PROMOTION_INTAKE.replace(
                    "`artifact readiness`, `routing-context mediation`",
                    "`artifact readiness or routing-context mediation`",
                ),
            )

            findings = checker.check_p2_behavior_target_options(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "must list `artifact readiness` and `routing-context mediation` separately" in finding.message
            for finding in findings
        ))

    def test_reports_p2_options_missing_continuity_target(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(
                plan_dir / "harness-promotion-evidence-intake-slice.md",
                PROMOTION_INTAKE.replace(
                    "`keep implemented dynamic workflow/capability continuity`, ",
                    "",
                ),
            )

            findings = checker.check_p2_behavior_target_options(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "missing `keep implemented dynamic workflow/capability continuity`" in finding.message
            for finding in findings
        ))

    def test_reports_p2_decision_packet_missing_skill_package_question(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(
                plan_dir / "artifact-component-behavior-target-decision-follow-up.md",
                P2_BEHAVIOR_TARGET_DECISION.replace("`skill_packages`", "`artifact_policies`"),
            )

            findings = checker.check_p2_behavior_target_options(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "missing `skill_packages` in Decision Question" in finding.message
            for finding in findings
        ))

    def test_reports_p2_decision_packet_missing_split_gateway_target(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(
                plan_dir / "artifact-component-behavior-target-decision-follow-up.md",
                P2_BEHAVIOR_TARGET_DECISION.replace(
                    "`artifact readiness` | `implemented_internal_readiness_summary`",
                    "`artifact readiness or routing-context mediation` | `implemented_internal_readiness_summary`",
                ),
            )

            findings = checker.check_p2_behavior_target_options(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "must list `artifact readiness` and `routing-context mediation` separately" in finding.message
            for finding in findings
        ))

    def test_accepts_complete_p2_behavior_target_handoff_matrix(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(plan_dir / "artifact-component-behavior-target-evidence-task.md", ARTIFACT_BEHAVIOR_TARGET_TASK)

            findings = checker.check_p2_behavior_target_handoff_matrix(plan_dir)

        self.assertEqual(findings, [])

    def test_reports_missing_p2_behavior_target_handoff_matrix_option(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(
                plan_dir / "artifact-component-behavior-target-evidence-task.md",
                ARTIFACT_BEHAVIOR_TARGET_TASK.replace(
                    "| `tool grant policy` | `agent-runtime` | grant artifact | flow | evidence | validation |",
                    "",
                ),
            )

            findings = checker.check_p2_behavior_target_handoff_matrix(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "missing behavior target `tool grant policy`" in finding.message
            for finding in findings
        ))

    def test_reports_missing_discovery_output_typescript_handoff_field(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(
                plan_dir / "harness-feature-evidence-discovery-pattern.md",
                DISCOVERY_PATTERN.replace("typescriptTestScope:\n", ""),
            )

            findings = checker.check_typescript_handoff_docs(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "discovery output template missing TypeScript handoff field: typescriptTestScope" in finding.message
            for finding in findings
        ))

    def test_reports_missing_feature_plan_typescript_handoff_section(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(
                plan_dir / "harness-loop-phase-module-feature-addition-plan.md",
                FEATURE_PLAN.replace("## Support Tool To TypeScript Handoff", "## Support Tool Handoff"),
            )

            findings = checker.check_typescript_handoff_docs(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "feature addition plan missing TypeScript handoff term: Support Tool To TypeScript Handoff" in finding.message
            for finding in findings
        ))

    def test_reports_missing_current_state_typescript_handoff_guardrail(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(
                plan_dir / "harness-loop-phase-module-current-state.md",
                CURRENT_STATE.replace("Support-to-TypeScript handoff", "Support handoff"),
            )

            findings = checker.check_typescript_handoff_docs(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and "current state missing TypeScript handoff guardrail term: Support-to-TypeScript handoff" in finding.message
            for finding in findings
        ))

    def test_accepts_evidence_task_shape(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            path = Path(temp_dir) / "example-evidence-task.md"
            write(path, EVIDENCE_TASK)

            findings = checker.check_evidence_task_shape(path)

        self.assertEqual(findings, [])

    def test_reports_missing_evidence_task_field(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            path = Path(temp_dir) / "example-evidence-task.md"
            write(
                path,
                EVIDENCE_TASK.replace(
                    "| `moduleExecutionFlowBinding` | runtime preparation. |\n",
                    "",
                ),
            )

            findings = checker.check_evidence_task_shape(path)

        self.assertTrue(any(
            finding.severity == "issue"
            and "Evidence Task Packet missing field: moduleExecutionFlowBinding" in finding.message
            for finding in findings
        ))

    def test_reports_evidence_task_missing_closed_product_guardrail(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            path = Path(temp_dir) / "example-evidence-task.md"
            write(
                path,
                EVIDENCE_TASK.replace(
                    "Product code remains closed until evidence is accepted.",
                    "Continue after evidence is accepted.",
                ),
            )

            findings = checker.check_evidence_task_shape(path)

        self.assertTrue(any(
            finding.severity == "issue"
            and "Current Status must state that product code or product runtime code remains closed" in finding.message
            for finding in findings
        ))

    def test_reports_evidence_task_missing_from_indexes(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_valid_plan_dir(Path(temp_dir))
            write(plan_dir / "example-evidence-task.md", EVIDENCE_TASK)

            findings = checker.check_plan_packets(plan_dir)

        self.assertTrue(any(
            finding.severity == "issue"
            and finding.path.endswith("README.md")
            and "index does not reference evidence task: example-evidence-task.md" in finding.message
            for finding in findings
        ))


def write_valid_plan_dir(plan_dir: Path) -> Path:
    plan_dir.mkdir(parents=True, exist_ok=True)
    write(plan_dir / "example-slice.md", PACKET)
    write(plan_dir / "README.md", README)
    write(plan_dir / "harness-loop-phase-module-current-state.md", CURRENT_STATE)
    write(plan_dir / "harness-loop-phase-module-feature-addition-plan.md", FEATURE_PLAN)
    return plan_dir


def write(path: Path, content: str) -> None:
    path.write_text(textwrap.dedent(content).lstrip(), encoding="utf-8")


PACKET = """
    # Example Slice

    ## Purpose

    Example packet.

    ## Responsibility Packet

    | Field | Value |
    |---|---|
    | `featureSliceId` | `example_slice` |
    | `ownerModule` | `harness-engineering` |
    | `acceptedBaseline` | Example baseline |
    | `capabilityGap` | Example gap |
    | `contractChange` | Example checker change |
    | `nonOwnerRules` | Example non-owner rule |
    | `compatibilityPath` | Existing callers stay compatible |
    | `publicSurfaceImpact` | `none` |
    | `runtimeBehaviorImpact` | `none` |
    | `patchEvidenceDependency` | Not required |
    | `validationCommands` | `check` |
    | `regressionHandoff` | Not applicable |

    ## Classification

    | Classification | Decision |
    |---|---|
    | `support_only` | selected |

    ## Changed Artifacts

    | Artifact | Change |
    |---|---|
    | `artifacts/loop-architecture/components/harness-engineering/scripts/check_harness_plan_packets.py` | Existing checker script. |
    | Harness docs | Register this packet. |

    ## Validation Matrix

    | Requirement | Command | Status |
    |---|---|---|
    | Packet checker passes. | `check` | passed |

    ## Completion Audit

    | Audit Item | Evidence | Status |
    |---|---|---|
    | Owner module is named. | `harness-engineering` | satisfied |

    ## Next Action

    Keep this packet synchronized.
"""

README = """
    # Harness Plan Index

    | Document | Use |
    |---|---|
    | [Example Slice](./example-slice.md) | Example packet. |

    ## Operational Entry Points

    ```sh
    python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_next_action_report.py --plan-dir docs/plan/harness
    python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py guide all --plan-dir docs/plan/harness --format markdown
    python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-runners --plan-dir docs/plan/harness --format json
    node apps/components/generic-sub-domain/chat-gateway/dist/socket-evidence-cli.js --content "<scenario prompt>" --provider "<provider-id>" --model "<model-id>" --workspace "<workspace path>" --scenario "<scenario-id>" --patch-run-id "<run-id>-socket" --plan docs/plan/harness/downstream-websocket-parity-production-evidence-task.md --evidence-json tmp/harness/downstream-websocket-parity/socket-evidence.json --json
    ```

    ## Runner Evidence Signals

    | Runner | Required Signal |
    |---|---|
    | `phase-requirement-promotion-intake.js` | `phase requirement evidence signal:` |
    | `artifact-manifest-promotion-intake.js` | `artifact material evidence signal:` and `runtime grant source evidence signal:` when `runtimeGrantSourceSummary` is present. |
    | `prompt-run-event-envelope-evidence-comparator.js` | `event envelope comparison signal:` |
    | `a2a-runtime-policy-hardening-intake.js` | `a2a policy evidence signal:` and `lifecycleControlBoundary`. |
"""

CURRENT_STATE = """
    # Harness Loop Phase Module Current State

    ## Purpose

    Track current state.

    ## Current Guardrails

    | Guardrail | Decision |
    |---|---|
    | Report-only | Keep support checks advisory. |
    | Support-to-TypeScript handoff | Next feature work must target a TypeScript artifact or remain support/patch evidence. |

    ## Queue State

    | Slice | Owner | State | Current Packet | Remaining Risk |
    |---|---|---|---|---|
    | `example_slice` | `harness-engineering` | implemented support slice | [Example Slice](./example-slice.md) | None. |

    ## Parallel Workboard

    | Lane | May Proceed Now | Must Stop For |
    |---|---|---|
    | Support lane | Checker updates. | Runtime behavior. |

    ## Selected Next Work

    Select next target.

    ### Priority Gate Status

    | Priority | Candidate | Gate Status | Missing Evidence | Next Evidence Action |
    |---|---|---|---|---|
    | P1 | `runtime_phase_requirement_consumption` | `evidence_gated` | runtime output gap evidence. | Draft phase requirement intake. |
    | P2 | `artifact_component_promotion` | `evidence_gated` | named artifact material evidence. | Draft artifact intake. |
    | P3 | `downstream_websocket_parity` | `patch_evidence_required` | production-like socket evidence. | Compare websocket evidence. |
    | P4 | `a2a_runtime_behavior` | `lifecycle_hardening_required` | repeated failure evidence. | Draft A2A hardening intake. |

    ## Validation Evidence

    | Scope | Evidence |
    |---|---|
    | Checker | passed |

    ## Completion Audit

    | Audit Item | Current Evidence | Status |
    |---|---|---|
    | Owner module is named. | yes | satisfied |

    ## Next Action

    Continue.
"""

FEATURE_PLAN = """
    # Harness Loop Phase Module Feature Addition Plan

    ## Purpose
    Purpose.

    ## Inputs
    Inputs.

    ## Module Responsibility Contract
    Contract.

    ## Feature Addition Source Of Truth

    | Field | Required Meaning |
    |---|---|
    | `featureSliceId` | Stable id. |
    | `ownerModule` | Owner module. |
    | `acceptedBaseline` | Baseline. |
    | `capabilityGap` | Gap. |
    | `contractChange` | Change. |
    | `nonOwnerRules` | Non-owner rules. |
    | `compatibilityPath` | Compatibility. |
    | `publicSurfaceImpact` | `none`, `diagnostic_only`, or `public_contract_gate_required`. |
    | `runtimeBehaviorImpact` | `none`, `report_only`, `runtime_preparation`, `driver_behavior`, or `lifecycle_hardening`. |
    | `patchEvidenceDependency` | Patch evidence. |
    | `validationCommands` | Validation commands. |
    | `regressionHandoff` | Patch scenario. |

    ## Meaningful Feature Gate
    Gate.

    ## Classification Before Implementation

    | Classification | Meaning | Action |
    |---|---|---|
    | `module_feature_slice` | Feature. | Open slice. |
    | `projection_only` | Projection. | Add projection. |
    | `patch_owned_drift` | Drift. | Patch. |
    | `needs_patch_evidence` | Evidence. | Capture evidence. |
    | `public_contract_change` | Public. | Gate. |
    | `runtime_lifecycle_hardening` | Lifecycle. | Harden. |
    | `support_only` | Support. | Keep support. |
    | `out_of_scope` | Out of scope. | Reject. |

    ## Support Tool To TypeScript Handoff

    Support tools must hand off to a changed TypeScript artifact and an execution flow before feature implementation.

    ## Module Lane Packets
    Lanes.

    ## Conflict And Gate Matrix
    Conflicts.

    ## Validation Matrix
    Validation.

    ## Completion Audit
    Audit.

    ## Initial Feature Queue

    | Slice | Owner | Classification | Current Action |
    |---|---|---|---|
    | `example_slice` | `harness-engineering` | `support_only` | Current packet: [Example Slice](./example-slice.md). |

    ## Next Action
    Current packets:

    - [Example Slice](./example-slice.md)

    Selected next work:

    Next.

    Operational command sequence:

    ```sh
    python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_next_action_report.py --plan-dir docs/plan/harness
    python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py guide all --plan-dir docs/plan/harness --format markdown
    python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-runners --plan-dir docs/plan/harness --format json
    node apps/components/generic-sub-domain/chat-gateway/dist/socket-evidence-cli.js --content "<scenario prompt>" --provider "<provider-id>" --model "<model-id>" --workspace "<workspace path>" --scenario "<scenario-id>" --patch-run-id "<run-id>-socket" --plan docs/plan/harness/downstream-websocket-parity-production-evidence-task.md --evidence-json tmp/harness/downstream-websocket-parity/socket-evidence.json --json
    ```

    Runner evidence signals:

    | Runner | Required Signal |
    |---|---|
    | `phase-requirement-promotion-intake.js` | `phase requirement evidence signal:` |
    | `artifact-manifest-promotion-intake.js` | `artifact material evidence signal:` and `runtime grant source evidence signal:` when `runtimeGrantSourceSummary` is present. |
    | `prompt-run-event-envelope-evidence-comparator.js` | `event envelope comparison signal:` |
    | `a2a-runtime-policy-hardening-intake.js` | `a2a policy evidence signal:` and `lifecycleControlBoundary`. |
"""

PROMOTION_INTAKE = """
    # Harness Promotion Evidence Intake Slice

    ## Candidate Decision Options

    | Candidate | Decision Options To Choose Before Code |
    |---|---|
    | `artifact_component_promotion` | `keep implemented dynamic workflow/capability continuity`, `planning-decision behavior beyond continuity`, `runtime preparation behavior`, `tool grant policy`, `hook loading boundary`, `driver-facing diagnostics`, `artifact readiness`, `routing-context mediation`, or `keep manifest diagnostic/report-only`. |

    ## Evidence Intake Fields

    | Field | Purpose |
    |---|---|
    | `selectedCandidate` | Candidate. |
    | `typescriptHandoffTarget` | Target module. |
    | `moduleExecutionFlowBinding` | Existing flow. |
    | `typescriptTestScope` | Test scope. |

    ## TypeScript Handoff Requirement

    Feature slices must name a TypeScript module surface.

    ## Conditional Candidate Evidence

    | Conditional Evidence | Applies When | Where To Record | Required Meaning |
    |---|---|---|---|
    | `selectedAgentGrantBoundary` | P2 tool grant. | `evidenceSearchPlan`. | Selected-agent grant boundary. |
    | `chatGatewayArtifactTargetBoundary` | P2 gateway target. | `evidenceSearchPlan`. | Gateway artifact target boundary. |
    | `expectedBehaviorDecisionGate` | P3 source-bound replay. | `evidenceSearchPlan`. | Defer product parity. |
    | `directDownstreamParityEvidence` | P3 product parity. | `evidenceSearchPlan`. | Direct/repeated evidence. |
    | `runtimePreparationOutputTarget` | P1 direct consumption. | `evidenceSearchPlan`. | Runtime output target. |
    | `lifecycleControlBoundary` | P4 hardening. | `evidenceSearchPlan`. | Lifecycle controls. |
"""

REMAINING_PROMOTION_DECISION = """
    # Remaining Feature Promotion Decision Follow-Up

    ### P2 Fallback Question

    Choose exactly one: keep implemented dynamic workflow/capability continuity, planning-decision behavior beyond continuity, runtime preparation behavior, tool grant policy, hook loading boundary, driver-facing diagnostics, artifact readiness, routing-context mediation, or keep manifest diagnostic/report-only.
"""

P2_BEHAVIOR_TARGET_DECISION = """
    # Artifact Component Behavior Target Decision Follow-Up

    ## Purpose
    Purpose.

    ## Responsibility Packet

    | Field | Value |
    |---|---|
    | `featureSliceId` | `artifact_component_behavior_target_decision` |
    | `ownerModule` | `harness-plan-workflow` |
    | `acceptedBaseline` | baseline |
    | `capabilityGap` | gap |
    | `contractChange` | change |
    | `nonOwnerRules` | rules |
    | `compatibilityPath` | path |
    | `publicSurfaceImpact` | `none` |
    | `runtimeBehaviorImpact` | `none` |
    | `patchEvidenceDependency` | evidence |
    | `validationCommands` | validation |
    | `regressionHandoff` | handoff |

    ## Decision Question

    For `artifact_component_promotion`, choose exactly one behavior target for observed `skill_packages`.

    | Behavior Target | Current Readiness |
    |---|---|
    | `keep implemented dynamic workflow/capability continuity` | `implemented_report_only` |
    | `planning-decision behavior beyond continuity` | `requires_behavior_decision` |
    | `runtime preparation behavior` | `implemented_runtime_preparation_policy_input` |
    | `tool grant policy` | `requires_selected_agent_grant_decision` |
    | `hook loading boundary` | `requires_hook_evidence` |
    | `driver-facing diagnostics` | `requires_diagnostic_gap` |
    | `artifact readiness` | `implemented_internal_readiness_summary` |
    | `routing-context mediation` | `requires_gateway_route_boundary` |
    | `keep manifest diagnostic/report-only` | `report_only_safe_option` |

    ## Validation Matrix

    | Requirement | Command | Status |
    |---|---|---|
    | Test | `check` | passed, 2026-07-10 |

    ## Completion Audit

    | Audit Item | Evidence | Status |
    |---|---|---|
    | Test | evidence | satisfied |

    ## Next Action
    Next.
"""

ARTIFACT_BEHAVIOR_TARGET_TASK = """
    # Artifact Component Behavior Target Evidence Task

    ## Purpose
    Purpose.

    ## Target To TypeScript Handoff Matrix

    | Behavior Target | Owner | Candidate TypeScript Artifact | Execution Flow Binding | Evidence Still Needed | Validation Direction |
    |---|---|---|---|---|---|
    | `keep implemented dynamic workflow/capability continuity` | none | continuity slice | flow | evidence | validation |
    | `planning-decision behavior beyond continuity` | `agent-runtime` | planning artifact | flow | evidence | validation |
    | `runtime preparation behavior` | `agent-runtime` | preparation artifact | flow | evidence | validation |
    | `tool grant policy` | `agent-runtime` | grant artifact | flow | evidence | validation |
    | `hook loading boundary` | `agent-runtime` | hook artifact | flow | evidence | validation |
    | `driver-facing diagnostics` | `agent-runtime` | diagnostic artifact | flow | evidence | validation |
    | `artifact readiness` | `chat-gateway` | readiness artifact | flow | evidence | validation |
    | `routing-context mediation` | `chat-gateway` | route artifact | flow | evidence | validation |
    | `keep manifest diagnostic/report-only` | none | diagnostic slice | flow | evidence | validation |

    ## Behavior Target Checklist
    Checklist.
"""

CONDITIONAL_EVIDENCE_REFERENCES = """
    # Conditional Evidence Reference

    This document references `selectedAgentGrantBoundary`, `chatGatewayArtifactTargetBoundary`,
    `expectedBehaviorDecisionGate`, `directDownstreamParityEvidence`,
    `runtimePreparationOutputTarget`, and `lifecycleControlBoundary`.
"""

NEXT_ACTION_REPORT = """
    # Harness Next Action Report Slice

    ## Report Output Contract

    The report prints `decisionGateSummary` and a `Decision Gate Summary`.
    The summary includes `productCodeAllowed`, `availableDeferDecision`, and
    `open_module_feature_slice` gate status before lower-level evidence.

    ## Next Action

    A feature slice must name the changed TypeScript artifact, TypeScript handoff target, and execution flow binding.
"""

DISCOVERY_PATTERN = """
    # Harness Feature Evidence Discovery Pattern

    ## Output Template

    ```text
    featureCandidateId:
    typescriptHandoffTarget:
    moduleExecutionFlowBinding:
    typescriptTestScope:
    ```
"""

EVIDENCE_TASK = """
    # Example Evidence Task

    ## Purpose

    Open evidence before product code.

    ## Evidence Task Packet

    | Field | Value |
    |---|---|
    | `selectedCandidate` | `runtime_phase_requirement_consumption` |
    | `promotionDecision` | `open_patch_evidence_task` |
    | `ownerModule` | `harness-plan-workflow` |
    | `changedArtifact` | Evidence scenario. |
    | `typescriptHandoffTarget` | `agent-runtime` |
    | `moduleExecutionFlowBinding` | runtime preparation. |
    | `acceptanceScenario` | Scenario evidence exists. |
    | `runtimeImpact` | `none` |
    | `publicSurfaceImpact` | `none` |
    | `patchEvidencePlan` | Capture evidence and validate intake. |
    | `typescriptTestScope` | No product test until behavior changes. |
    | `validationCommands` | `check` |
    | `nextPacket` | Feature slice only after evidence. |

    ## Non-Owner Rules

    | Module | Must Not Do |
    |---|---|
    | `chat-gateway` | Must not open product behavior from evidence alone. |

    ## Current Status

    Product code remains closed until evidence is accepted.
"""


if __name__ == "__main__":
    unittest.main()
