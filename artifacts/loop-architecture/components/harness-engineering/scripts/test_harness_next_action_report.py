#!/usr/bin/env python3
"""Focused tests for the harness next action report."""

from __future__ import annotations

import json
import sys
import tempfile
import textwrap
import unittest
from pathlib import Path


SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))

import harness_next_action_report as report  # noqa: E402


class HarnessNextActionReportTest(unittest.TestCase):
    def test_current_loop_result_ignores_later_subsection_tables(self) -> None:
        text = textwrap.dedent(
            """
            # Decision Packet

            ## Current Loop Result

            The semantic state is unchanged even if this prose changes.

            | Field | Value |
            |---|---|
            | `loopResult` | `accepted_safe_defer` |
            | `candidate` | P2 `artifact_component_promotion` |
            | `safeDeferDraft` | `tmp/harness/artifact-component-continuity-defer/promotion-intake.json` |

            ### Repeated No-Progress Diagnosis

            | Field | Value |
            |---|---|
            | `wrongProblem` | Reopening completed work. |
            | `rootCause` | Later diagnostic tables were parsed as loop result fields. |

            ### Runtime Preparation Target Audit

            | Proposed Work | Current Classification | Required Next Move |
            |---|---|---|
            | Runtime preparation records a condition. | Already implemented. | Do not reopen product code. |

            ## Validated Defer Decision Drafts

            | Priority | Intake Draft | Validated Decision | Current Meaning |
            |---|---|---|---|
            | P2 | `tmp/harness/artifact-component-continuity-defer/promotion-intake.json` | `reject_or_defer` | Keep closed. |
            """
        )

        self.assertEqual(report.parse_current_loop_result(text), {
            "loopResult": "accepted_safe_defer",
            "candidate": "P2 `artifact_component_promotion`",
            "safeDeferDraft": "tmp/harness/artifact-component-continuity-defer/promotion-intake.json",
        })

    def test_builds_next_action_report_from_current_state_and_decision_packet(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(plan_dir / "harness-loop-phase-module-current-state.md", CURRENT_STATE)
            write(plan_dir / "remaining-feature-promotion-decision-follow-up.md", DECISION_FOLLOW_UP)
            write(plan_dir / "harness-promotion-evidence-intake-slice.md", EVIDENCE_INTAKE)
            write(plan_dir / "runtime-phase-requirement-output-gap-evidence-task.md", EVIDENCE_TASK)
            write(plan_dir / "artifact-component-behavior-target-evidence-task.md", ARTIFACT_BEHAVIOR_TARGET_TASK)
            write(plan_dir / "chat-gateway-business-framework-plan-evidence-task.md", COMPLETED_EVIDENCE_TASK)
            write(
                plan_dir / "artifact-component-behavior-target-decision-follow-up.md",
                ARTIFACT_BEHAVIOR_TARGET_DECISION_FOLLOW_UP,
            )
            write(
                plan_dir / "a2a-cli-evidence-summary-decision-follow-up.md",
                CONSUMED_A2A_DECISION_FOLLOW_UP,
            )

            next_action = report.build_next_action_report(plan_dir)

        self.assertEqual(next_action.work_item["workItemId"], "select_remaining_feature_promotion_target")
        self.assertEqual(next_action.candidate_decisions, (
            (
                "runtime_phase_requirement_consumption",
                "Do not open code. Need scenario evidence.",
            ),
            (
                "a2a_runtime_behavior",
                "Need hardening proposal with lifecycle controls and tool boundary.",
            ),
        ))
        self.assertEqual(next_action.priority_order, (
            (
                "P1",
                "runtime_phase_requirement_consumption",
                "TypeScript feature evidence first",
                "Closest to runtime preparation.",
                "Concrete runtime preparation scenario.",
            ),
            (
                "P4",
                "a2a_runtime_behavior",
                "Lifecycle hardening only",
                "Highest lifecycle risk.",
                "Hardening proposal with repeated local-execution failure or insufficiency, lifecycle, budget, aggregation, stop condition, rollback, tool boundary, and regression evidence.",
            ),
        ))
        self.assertEqual(next_action.priority_gate_status, (
            (
                "P1",
                "runtime_phase_requirement_consumption",
                "evidence_gated",
                "Runtime output gap evidence.",
                "Move to P2 evidence unless a new P1 scenario names a different runtime output gap.",
            ),
            (
                "P4",
                "a2a_runtime_behavior",
                "lifecycle_hardening_required",
                "Repeated local-execution failure or insufficiency plus lifecycle, budget, aggregation, stop condition, rollback, and tool boundary evidence.",
                "Draft and validate A2A hardening intake.",
            ),
        ))
        self.assertEqual(next_action.validated_ask_decision_drafts, (
            (
                "P2",
                "tmp/harness/artifact-component-behavior-target-decision/promotion-intake.json",
                "ask_user_for_decision",
                "The active P2 behavior target decision remains current.",
            ),
        ))
        self.assertEqual(next_action.active_evidence_tasks, ())
        self.assertEqual(next_action.additional_considerations, (
            (
                "Existing TypeScript consumer",
                "Confirms the changed artifact will be consumed by a real execution flow.",
            ),
        ))
        self.assertEqual(next_action.decision_options[0], (
            "runtime_phase_requirement_consumption",
            (
                "manifest assembly gap",
                "guardrail decision gap",
                "confidence decision gap",
                "handoff package gap",
                "driver-facing diagnostic gap",
                "keep implemented dynamic workflow planning evidence",
                "keep report-only trace projection",
            ),
        ))
        self.assertEqual(next_action.decision_options[1], (
            "artifact_component_promotion",
            (
                "keep implemented dynamic workflow/capability continuity",
                "planning-decision behavior beyond continuity",
                "runtime preparation behavior",
                "tool grant policy",
                "hook loading boundary",
                "driver-facing diagnostics",
                "artifact readiness",
                "routing-context mediation",
                "lifecycle/A2A hardening evidence",
                "public payload gate",
                "keep manifest diagnostic/report-only",
            ),
        ))
        self.assertEqual(
            next_action.immediate_targeted_decisions[0]["title"],
            "P1 First Question",
        )
        self.assertIn(
            "runtime_phase_requirement_consumption",
            next_action.immediate_targeted_decisions[0]["question"],
        )
        self.assertIn(
            ("`ownerModule`", "`agent-runtime`"),
            next_action.immediate_targeted_decisions[0]["requirements"],
        )
        self.assertIn(
            (
                "`runtimePreparationOutputTarget`",
                "Required before any new P1 code: name the exact runtime preparation output that phase requirement material should affect, such as manifest assembly, guardrail decision, confidence decision, handoff package, driver-facing diagnostic, lifecycle behavior, A2A behavior, or keep implemented dynamic workflow planning evidence only.",
            ),
            next_action.immediate_targeted_decisions[0]["requirements"],
        )
        self.assertIn(
            (
                "`qualitySpeedTokenTradeoff`",
                "Required when workflow planning changes: explain why the selected architecture/topology is worth its quality, latency, parallelism, and token cost.",
            ),
            next_action.immediate_targeted_decisions[0]["requirements"],
        )
        self.assertIn(
            (
                "`tokenBudgetClass`",
                "Required when workflow planning changes: record `low`, `medium`, or `high` so bounded parallelism and review depth have an explicit cost class.",
            ),
            next_action.immediate_targeted_decisions[0]["requirements"],
        )
        self.assertIn(
            (
                "`conflictRule`",
                "Required when workflow planning changes: record what wins when phase evidence, module ownership, route expectation, or runtime policy disagrees.",
            ),
            next_action.immediate_targeted_decisions[0]["requirements"],
        )
        self.assertIn(
            (
                "`synthesisOwner`",
                "Required when workflow planning changes: name the owner that accepts, rejects, or narrows the workflow decision.",
            ),
            next_action.immediate_targeted_decisions[0]["requirements"],
        )
        self.assertIn(
            (
                "`runtimeBehaviorBoundary`",
                "Required when workflow planning changes: record `planning_output_only` unless a separate feature or hardening gate explicitly opens runtime behavior.",
            ),
            next_action.immediate_targeted_decisions[0]["requirements"],
        )
        self.assertEqual(
            next_action.immediate_targeted_decisions[1]["title"],
            "P2 Fallback Question",
        )
        self.assertIn(
            "skill_packages",
            next_action.immediate_targeted_decisions[1]["question"],
        )
        self.assertIn(
            (
                "`selectedAgentGrantBoundary`",
                "Required only when the selected target is `tool grant policy`: bind the decision to the selected-agent capability/grant path where `agent.skillRefs` become runtime `skillLoads` and `skill` grant sources, then name approval or denial behavior.",
            ),
            next_action.immediate_targeted_decisions[1]["requirements"],
        )
        self.assertIn(
            (
                "`chatGatewayArtifactTargetBoundary`",
                "Required when the selected target is `artifact readiness` or `routing-context mediation`: for readiness, name the readiness gap, consumer flow, and conflict boundary; for routing-context mediation, name the routing context source, projection consumer, and route-meaning guardrail that keeps `conversation` as route-meaning owner.",
            ),
            next_action.immediate_targeted_decisions[1]["requirements"],
        )
        self.assertEqual(next_action.targeted_questions, (
            (
                "Promotion target",
                "Which remaining capability should be promoted first?",
            ),
        ))
        self.assertEqual(next_action.evidence_intake_fields, (
            (
                "selectedCandidate",
                "The remaining candidate selected for evidence capture.",
            ),
            (
                "typescriptHandoffTarget",
                "The TypeScript module surface for a future feature slice.",
            ),
        ))
        self.assertEqual(next_action.conditional_candidate_evidence, (
            (
                "runtimePreparationOutputTarget",
                "`runtime_phase_requirement_consumption` asks which output phase requirement material should affect.",
                "`moduleExecutionFlowBinding`, `evidenceSearchPlan`, `perspectiveFindings`, or `nextPacket`.",
                "Name the exact runtime preparation output and keep manifest/guardrail/tool/driver/lifecycle changes closed unless separately accepted.",
            ),
            (
                "selectedAgentGrantBoundary",
                "`artifact_component_promotion` selects `tool grant policy`.",
                "`moduleExecutionFlowBinding`, `evidenceSearchPlan`, `perspectiveFindings`, `rejectedEvidence`, and `nonOwnerRules`.",
                "Bind the question to selected `agent.skillRefs` -> runtime `skillLoads` and `skill` grant sources.",
            ),
            (
                "chatGatewayArtifactTargetBoundary",
                "`artifact_component_promotion` selects `artifact readiness` or `routing-context mediation`.",
                "`changedArtifact`, `moduleExecutionFlowBinding`, `acceptanceScenario`, `evidenceSearchPlan`, `perspectiveFindings`, and `nonOwnerRules`.",
                "For artifact readiness, name the readiness gap, consumer flow, and conflict boundary. For routing-context mediation, name the routing context source, projection consumer, and route-meaning guardrail; `conversation` remains the route-meaning owner and public payload changes stay closed.",
            ),
            (
                "directDownstreamParityEvidence",
                "`downstream_websocket_parity` is considered for CLI capture parity, socket publication parity, or other product parity work.",
                "`evidenceSearchPlan`, `patchEvidencePlan`, `perspectiveFindings`, `localEvidenceRefs`, and `nextPacket`.",
                "Name same scenario identity, direct same-run or repeated-stable CLI/socket evidence, stored comparison classification, `SubmitPromptRequest` preservation, and public socket payload guardrail before product parity work.",
            ),
        ))
        self.assertEqual(
            next_action.p2_behavior_target_handoffs[0]["behaviorTarget"],
            "keep implemented dynamic workflow/capability continuity",
        )
        self.assertEqual(
            next_action.p2_behavior_target_handoffs[1]["behaviorTarget"],
            "planning-decision behavior beyond continuity",
        )
        self.assertEqual(
            next_action.p2_behavior_target_handoffs[1]["owner"],
            "agent-runtime",
        )
        self.assertIn(
            "dynamic-workflow-planning.ts",
            next_action.p2_behavior_target_handoffs[1]["candidateTypeScriptArtifact"],
        )
        self.assertIn("Harness Next Action Report", next_action.markdown())
        self.assertIn("Decision Gate Summary", next_action.markdown())
        self.assertIn("productCodeAllowed", next_action.markdown())
        self.assertIn("No priority gate currently allows open_module_feature_slice.", next_action.markdown())
        self.assertIn("Evidence Intake Fields", next_action.markdown())
        self.assertIn("Conditional Candidate Evidence", next_action.markdown())
        self.assertIn("P2 Behavior Target Handoffs", next_action.markdown())
        self.assertIn("planning-decision behavior beyond continuity", next_action.markdown())
        self.assertIn("runtime preparation behavior", next_action.markdown())
        self.assertIn("P2 Behavior Target Readiness", next_action.markdown())
        self.assertIn("implemented_report_only", next_action.markdown())
        self.assertIn("implemented_selected_agent_grant_narrowing", next_action.markdown())
        self.assertIn("requires_gateway_route_boundary", next_action.markdown())
        self.assertIn("Priority Order", next_action.markdown())
        self.assertIn("Priority Gate Status", next_action.markdown())
        self.assertIn("Validated Ask-Decision Drafts", next_action.markdown())
        self.assertNotIn("tmp/harness/runtime-phase-requirement-output-gap/promotion-intake.json", next_action.markdown())
        self.assertNotIn("tmp/harness/artifact-component-consumer-chain/promotion-intake.json", next_action.markdown())
        self.assertIn(
            "validate tmp/harness/artifact-component-behavior-target-decision/promotion-intake.json --plan-dir docs/plan/harness --format json",
            next_action.markdown(),
        )
        self.assertIn("Validated Defer Decision Drafts", next_action.markdown())
        self.assertIn("tmp/harness/artifact-component-continuity-defer/promotion-intake.json", next_action.markdown())
        self.assertIn("keep implemented dynamic workflow/capability continuity", next_action.markdown())
        self.assertIn("availableDeferDecision", next_action.markdown())
        self.assertIn("Validated Evidence Drafts", next_action.markdown())
        self.assertIn("tmp/harness/p3-shared-replay/out/promotion-intake.json", next_action.markdown())
        self.assertIn("decisionClassification = source_bound_replay_decision_required", next_action.markdown())
        self.assertIn("tmp/harness/a2a-policy-absent/promotion-intake.json", next_action.markdown())
        self.assertIn("decisionClassification = lifecycle_hardening_decision_required", next_action.markdown())
        self.assertIn(
            "validate tmp/harness/a2a-policy-present/promotion-intake.json --plan-dir docs/plan/harness --format json",
            next_action.markdown(),
        )
        self.assertIn("Active Evidence Tasks", next_action.markdown())
        self.assertIn("- no active evidence task documents found", next_action.markdown())
        self.assertNotIn("Runtime Phase Requirement Output Gap Evidence Task", next_action.markdown())
        self.assertNotIn("scenario: A scenario proves runtime output gap evidence.", next_action.markdown())
        self.assertNotIn("evidence plan: Capture CLI evidence and validate intake.", next_action.markdown())
        self.assertIn("Active Decision Packets", next_action.markdown())
        self.assertIn("Artifact Component Behavior Target Decision Follow-Up", next_action.markdown())
        self.assertIn("Should observed `skill_packages` affect one new behavior target or scenario", next_action.markdown())
        self.assertIn("choose exactly one target", next_action.markdown())
        self.assertIn("Runtime output gap evidence", next_action.markdown())
        self.assertIn("tool boundary", next_action.markdown())
        self.assertIn(
            "allowed: open_patch_evidence_task, ask_user_for_decision, reject_or_defer",
            next_action.markdown(),
        )
        self.assertIn(
            "allowed: open_lifecycle_hardening_proposal, ask_user_for_decision, reject_or_defer",
            next_action.markdown(),
        )
        self.assertIn("Additional Considerations", next_action.markdown())
        self.assertIn("Existing TypeScript consumer", next_action.markdown())
        self.assertIn("Decision Options", next_action.markdown())
        self.assertIn("manifest assembly gap", next_action.markdown())
        self.assertIn("keep implemented dynamic workflow/capability continuity", next_action.markdown())
        self.assertIn("artifact readiness, routing-context mediation", next_action.markdown())
        self.assertIn("keep local_phase_execution", next_action.markdown())
        self.assertIn("Immediate Targeted Decisions", next_action.markdown())
        self.assertIn("P1 First Question", next_action.markdown())
        self.assertIn("runtimePreparationOutputTarget", next_action.markdown())
        self.assertIn("qualitySpeedTokenTradeoff", next_action.markdown())
        self.assertIn("tokenBudgetClass", next_action.markdown())
        self.assertIn("conflictRule", next_action.markdown())
        self.assertIn("synthesisOwner", next_action.markdown())
        self.assertIn("workflowGenerationDecision", next_action.markdown())
        self.assertIn("runtimeBehaviorBoundary", next_action.markdown())
        self.assertIn("P2 Fallback Question", next_action.markdown())
        self.assertIn("selectedAgentGrantBoundary", next_action.markdown())
        self.assertIn("chatGatewayArtifactTargetBoundary", next_action.markdown())
        self.assertIn("directDownstreamParityEvidence", next_action.markdown())
        self.assertIn("record in `moduleExecutionFlowBinding`, `evidenceSearchPlan`", next_action.markdown())
        self.assertIn("agent-runtime", next_action.markdown())
        self.assertIn("skill_packages", next_action.markdown())
        self.assertIn("Guidance Commands", next_action.markdown())
        self.assertIn("Runner Evidence Signals", next_action.markdown())
        self.assertIn("phase requirement evidence signal:", next_action.markdown())
        self.assertIn("runtime grant source evidence signal:", next_action.markdown())
        self.assertIn("event envelope comparison signal:", next_action.markdown())
        self.assertIn("guide all --plan-dir docs/plan/harness", next_action.markdown())
        self.assertIn("schema --plan-dir docs/plan/harness", next_action.markdown())
        self.assertIn("template runtime_phase_requirement_consumption", next_action.markdown())
        self.assertIn("template artifact_component_promotion", next_action.markdown())
        self.assertIn("--behavior-target \"<target>\"", next_action.markdown())
        self.assertIn("template artifact_component_promotion --bare", next_action.markdown())
        self.assertIn("validate filled-intake.json", next_action.markdown())
        self.assertIn("validate-runners --plan-dir docs/plan/harness", next_action.markdown())
        self.assertIn("validate-listed-drafts --plan-dir docs/plan/harness", next_action.markdown())
        self.assertIn("npm --prefix apps/components/generic-sub-domain/chat-gateway run build", next_action.markdown())
        self.assertIn("npm --prefix apps/components/generic-sub-domain/chat-gateway run cli --", next_action.markdown())
        self.assertIn("runtime-phase-requirement-output-gap-evidence-task.md", next_action.markdown())
        self.assertIn("artifact-component-behavior-target-evidence-task.md", next_action.markdown())
        self.assertIn("downstream-websocket-parity-production-evidence-task.md", next_action.markdown())
        self.assertIn("a2a-runtime-lifecycle-hardening-evidence-task.md", next_action.markdown())
        self.assertIn("phase-requirement-promotion-intake.js", next_action.markdown())
        self.assertIn("artifact-manifest-promotion-intake.js", next_action.markdown())
        self.assertIn("socket-evidence-cli.js", next_action.markdown())
        self.assertIn("prompt-run-event-envelope-evidence-comparator.js", next_action.markdown())
        self.assertIn("--intake-output tmp/harness/downstream-websocket-parity/promotion-intake.json", next_action.markdown())
        self.assertIn("prompt-run-shared-replay-evidence.js", next_action.markdown())
        self.assertIn("--fixture tmp/harness/p3-shared-replay/fixture.json", next_action.markdown())
        self.assertIn("tmp/harness/p3-shared-replay/out/promotion-intake.json", next_action.markdown())
        self.assertIn("--cli-evidence tmp/harness/live-p3-codex-parity/cli-evidence.json", next_action.markdown())
        self.assertIn("--run-id shared-replay-from-live-p3-codex", next_action.markdown())
        self.assertIn("tmp/harness/p3-live-derived-shared-replay/out/promotion-intake.json", next_action.markdown())
        self.assertIn("a2a-runtime-policy-hardening-intake.js", next_action.markdown())
        self.assertIn("Do not open product code", next_action.markdown())
        self.assertIn("TypeScript handoff target", next_action.markdown())
        self.assertIn("Repeat-Stop Recommendation", next_action.markdown())
        self.assertIn("decisionStateFingerprint", next_action.markdown())
        self.assertIn("recommendedResult", next_action.markdown())
        self.assertIn("validated_existing_draft", next_action.markdown())
        self.assertIn("accepted_safe_defer", next_action.markdown())

        payload = next_action.to_dict()
        self.assertEqual(payload["workItem"], {
            "workItemId": "select_remaining_feature_promotion_target",
            "ownerModule": "harness-plan-workflow",
            "classification": "targeted_decision_after_evidence_discovery",
        })
        self.assertEqual(payload["decisionGateSummary"], {
            "productCodeAllowed": False,
            "reason": "No priority gate currently allows open_module_feature_slice.",
            "firstGate": {
                "priority": "P1",
                "candidate": "runtime_phase_requirement_consumption",
                "gateStatus": "evidence_gated",
                "allowedPromotionDecisions": [
                    "open_patch_evidence_task",
                    "ask_user_for_decision",
                    "reject_or_defer",
                ],
            },
            "nextDecision": {
                "title": "P2 Fallback Question",
                "question": "For `artifact_component_promotion`, should observed `skill_packages` affect one new behavior target or scenario beyond implemented dynamic workflow/capability continuity, count-only driver diagnostics, canonical loop-skill planning evidence, advisory runtime preparation readiness conditions, structured runtime preparation policy input, review-required package decision, and internal artifact-readiness summary?",
            },
            "availableDeferDecision": {
                "priority": "P2",
                "intakeDraft": "tmp/harness/artifact-component-continuity-defer/promotion-intake.json",
                "validatedDecision": "`reject_or_defer`; `behaviorTarget = keep implemented dynamic workflow/capability continuity`",
                "currentMeaning": "The current evidence supports keeping skill_packages at implemented dynamic workflow/capability continuity plus count-only diagnostics, canonical planning evidence, structured runtime preparation policy input, review-required package decision, and internal artifact readiness; broader behavior remains closed.",
                "validateCommand": (
                    "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py "
                    "validate tmp/harness/artifact-component-continuity-defer/promotion-intake.json "
                    "--plan-dir docs/plan/harness --format json"
                ),
            },
            "guardrail": report.GUARDRAIL,
        })
        self.assertIn("decisionStateFingerprint", payload)
        self.assertRegex(payload["decisionStateFingerprint"]["hash"], r"^[0-9a-f]{16}$")
        self.assertIn("p2BehaviorTargetReadiness", payload["decisionStateFingerprint"]["trackedFields"])
        self.assertIn("currentSafeDeferDecisions", payload["decisionStateFingerprint"]["trackedFields"])
        self.assertEqual(
            payload["decisionStateFingerprint"]["state"]["availableDeferDecision"]["intakeDraft"],
            "tmp/harness/artifact-component-continuity-defer/promotion-intake.json",
        )
        self.assertEqual(
            payload["decisionStateFingerprint"]["state"]["currentSafeDeferDecisions"][0]["intakeDraft"],
            "tmp/harness/artifact-component-continuity-defer/promotion-intake.json",
        )
        self.assertEqual(
            payload["decisionStateFingerprint"]["state"]["currentLoopResult"]["loopResult"],
            "accepted_safe_defer",
        )
        self.assertEqual(payload["currentLoopResult"], {
            "loopResult": "accepted_safe_defer",
            "candidate": "P2 `artifact_component_promotion`",
            "safeDeferDraft": "tmp/harness/artifact-component-continuity-defer/promotion-intake.json",
            "validatedDecision": "`reject_or_defer`; `behaviorTarget = keep implemented dynamic workflow/capability continuity`",
        })
        self.assertEqual(payload["currentLoopResult"]["safeDeferDraft"], "tmp/harness/artifact-component-continuity-defer/promotion-intake.json")
        self.assertEqual(payload["currentSafeDeferDecisions"], [
            {
                "priority": "P2",
                "intakeDraft": "tmp/harness/artifact-component-continuity-defer/promotion-intake.json",
                "validatedDecision": "`reject_or_defer`; `behaviorTarget = keep implemented dynamic workflow/capability continuity`",
                "currentMeaning": "The current evidence supports keeping skill_packages at implemented dynamic workflow/capability continuity plus count-only diagnostics, canonical planning evidence, structured runtime preparation policy input, review-required package decision, and internal artifact readiness; broader behavior remains closed.",
                "validateCommand": (
                    "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py "
                    "validate tmp/harness/artifact-component-continuity-defer/promotion-intake.json "
                    "--plan-dir docs/plan/harness --format json"
                ),
            },
        ])
        self.assertEqual(payload["repeatStopRecommendation"], {
            "stopBroadDiscovery": True,
            "recommendedResult": "validated_existing_draft",
            "reason": (
                "The safe defer decision is already recorded as the current loop result; "
                "do not accept it again or repeat broad discovery."
            ),
            "currentLoopResult": {
                "loopResult": "accepted_safe_defer",
                "candidate": "P2 `artifact_component_promotion`",
                "safeDeferDraft": "tmp/harness/artifact-component-continuity-defer/promotion-intake.json",
                "validatedDecision": "`reject_or_defer`; `behaviorTarget = keep implemented dynamic workflow/capability continuity`",
            },
            "fallbackResult": "asked_targeted_question",
            "fallbackQuestion": {
                "title": "P2 Fallback Question",
                "question": "For `artifact_component_promotion`, should observed `skill_packages` affect one new behavior target or scenario beyond implemented dynamic workflow/capability continuity, count-only driver diagnostics, canonical loop-skill planning evidence, advisory runtime preparation readiness conditions, structured runtime preparation policy input, review-required package decision, and internal artifact-readiness summary?",
            },
            "newEvidenceDeltaRequired": True,
        })
        self.assertEqual(
            json.loads(next_action.json())["candidateDecisions"][0]["candidate"],
            "runtime_phase_requirement_consumption",
        )
        self.assertFalse(json.loads(next_action.json())["decisionGateSummary"]["productCodeAllowed"])
        self.assertEqual(
            json.loads(next_action.json())["decisionGateSummary"]["availableDeferDecision"]["intakeDraft"],
            "tmp/harness/artifact-component-continuity-defer/promotion-intake.json",
        )
        self.assertEqual(
            json.loads(next_action.json())["priorityOrder"][0]["priority"],
            "P1",
        )
        self.assertIn(
            "tool boundary",
            json.loads(next_action.json())["priorityOrder"][1]["requiredBeforeWork"],
        )
        self.assertEqual(
            json.loads(next_action.json())["priorityGateStatus"][0]["gateStatus"],
            "evidence_gated",
        )
        self.assertEqual(
            json.loads(next_action.json())["priorityGateStatus"][1]["gateStatus"],
            "lifecycle_hardening_required",
        )
        self.assertEqual(
            json.loads(next_action.json())["validatedAskDecisionDrafts"][0],
            {
                "priority": "P2",
                "intakeDraft": "tmp/harness/artifact-component-behavior-target-decision/promotion-intake.json",
                "validatedDecision": "ask_user_for_decision",
                "currentMeaning": "The active P2 behavior target decision remains current.",
                "validateCommand": (
                    "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py "
                    "validate tmp/harness/artifact-component-behavior-target-decision/promotion-intake.json "
                    "--plan-dir docs/plan/harness --format json"
                ),
            },
        )
        self.assertEqual(len(json.loads(next_action.json())["validatedAskDecisionDrafts"]), 1)
        self.assertNotIn(
            "tmp/harness/artifact-component-consumer-chain/promotion-intake.json",
            {
                draft["intakeDraft"]
                for draft in json.loads(next_action.json())["validatedAskDecisionDrafts"]
            },
        )
        self.assertNotIn(
            "tmp/harness/runtime-phase-requirement-output-gap/promotion-intake.json",
            {
                draft["intakeDraft"]
                for draft in json.loads(next_action.json())["validatedAskDecisionDrafts"]
            },
        )
        self.assertNotIn(
            "tmp/harness/a2a-loop-composition-cli-evidence-summary/promotion-intake.json",
            {
                draft["intakeDraft"]
                for draft in json.loads(next_action.json())["validatedAskDecisionDrafts"]
            },
        )
        self.assertEqual(
            json.loads(next_action.json())["validatedDeferDecisionDrafts"][0]["intakeDraft"],
            "tmp/harness/artifact-component-continuity-defer/promotion-intake.json",
        )
        self.assertIn(
            "keep implemented dynamic workflow/capability continuity",
            json.loads(next_action.json())["validatedDeferDecisionDrafts"][0]["validatedDecision"],
        )
        self.assertIn(
            "artifact-component-continuity-defer/promotion-intake.json",
            json.loads(next_action.json())["validatedDeferDecisionDrafts"][0]["validateCommand"],
        )
        self.assertEqual(
            json.loads(next_action.json())["validatedEvidenceDrafts"][0],
            {
                "priority": "P3",
                "intakeDraft": "tmp/harness/p3-shared-replay/out/promotion-intake.json",
                "validatedDecision": "`open_patch_evidence_task`; `decisionClassification = patch_owned_drift`",
                "currentMeaning": "Deterministic shared replay proves the comparator and intake path can preserve a value-free drift signal, but it is fixture-owned evidence rather than direct product parity evidence.",
                "validateCommand": (
                    "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py "
                    "validate tmp/harness/p3-shared-replay/out/promotion-intake.json "
                    "--plan-dir docs/plan/harness --format json"
                ),
            },
        )
        self.assertEqual(
            json.loads(next_action.json())["validatedEvidenceDrafts"][3]["intakeDraft"],
            "tmp/harness/a2a-policy-present/promotion-intake.json",
        )
        self.assertIn(
            "lifecycle-hardening",
            json.loads(next_action.json())["validatedEvidenceDrafts"][3]["currentMeaning"],
        )
        self.assertIn(
            "tool boundary",
            json.loads(next_action.json())["priorityGateStatus"][1]["missingEvidence"],
        )
        self.assertEqual(json.loads(next_action.json())["activeEvidenceTasks"], [])
        self.assertEqual(
            json.loads(next_action.json())["activeDecisionPackets"][0]["featureSliceId"],
            "artifact_component_behavior_target_decision",
        )
        self.assertEqual(len(json.loads(next_action.json())["activeDecisionPackets"]), 1)
        self.assertEqual(
            json.loads(next_action.json())["activeDecisionPackets"][0]["currentDecisionState"]["selectedMaterial"],
            "`skill_packages`",
        )
        self.assertIn(
            "Should observed `skill_packages` affect one new behavior target or scenario",
            json.loads(next_action.json())["activeDecisionPackets"][0]["decisionQuestion"],
        )
        self.assertEqual(
            json.loads(next_action.json())["priorityGateStatus"][0]["allowedPromotionDecisions"],
            [
                "open_patch_evidence_task",
                "ask_user_for_decision",
                "reject_or_defer",
            ],
        )
        self.assertNotIn(
            "open_module_feature_slice",
            json.loads(next_action.json())["priorityGateStatus"][0]["allowedPromotionDecisions"],
        )
        self.assertEqual(
            json.loads(next_action.json())["additionalConsiderations"][0]["information"],
            "Existing TypeScript consumer",
        )

        self.assertEqual(
            json.loads(next_action.json())["decisionOptions"][0]["candidate"],
            "runtime_phase_requirement_consumption",
        )
        self.assertIn(
            "guardrail decision gap",
            json.loads(next_action.json())["decisionOptions"][0]["options"],
        )
        self.assertIn(
            "keep implemented dynamic workflow/capability continuity",
            json.loads(next_action.json())["decisionOptions"][1]["options"],
        )
        self.assertIn(
            "lifecycle/A2A hardening evidence",
            json.loads(next_action.json())["decisionOptions"][1]["options"],
        )
        self.assertIn(
            "public payload gate",
            json.loads(next_action.json())["decisionOptions"][1]["options"],
        )
        self.assertIn(
            "honor expectedBehaviorDecisionGate before product patch",
            json.loads(next_action.json())["decisionOptions"][2]["options"],
        )
        self.assertEqual(
            json.loads(next_action.json())["immediateTargetedDecisions"][0]["title"],
            "P1 First Question",
        )
        self.assertIn(
            "runtime_phase_requirement_consumption",
            json.loads(next_action.json())["immediateTargetedDecisions"][0]["question"],
        )
        self.assertEqual(
            json.loads(next_action.json())["immediateTargetedDecisions"][0]["requirements"][0],
            {
                "field": "`ownerModule`",
                "requirement": "`agent-runtime`",
            },
        )
        self.assertIn(
            {
                "field": "`runtimePreparationOutputTarget`",
                "requirement": "Required before any new P1 code: name the exact runtime preparation output that phase requirement material should affect, such as manifest assembly, guardrail decision, confidence decision, handoff package, driver-facing diagnostic, lifecycle behavior, A2A behavior, or keep implemented dynamic workflow planning evidence only.",
            },
            json.loads(next_action.json())["immediateTargetedDecisions"][0]["requirements"],
        )
        self.assertIn(
            {
                "field": "`tokenBudgetClass`",
                "requirement": "Required when workflow planning changes: record `low`, `medium`, or `high` so bounded parallelism and review depth have an explicit cost class.",
            },
            json.loads(next_action.json())["immediateTargetedDecisions"][0]["requirements"],
        )
        self.assertIn(
            {
                "field": "`runtimeBehaviorBoundary`",
                "requirement": "Required when workflow planning changes: record `planning_output_only` unless a separate feature or hardening gate explicitly opens runtime behavior.",
            },
            json.loads(next_action.json())["immediateTargetedDecisions"][0]["requirements"],
        )
        self.assertEqual(
            json.loads(next_action.json())["immediateTargetedDecisions"][1]["title"],
            "P2 Fallback Question",
        )
        self.assertIn(
            "skill_packages",
            json.loads(next_action.json())["immediateTargetedDecisions"][1]["question"],
        )
        self.assertIn(
            {
                "field": "`selectedAgentGrantBoundary`",
                "requirement": "Required only when the selected target is `tool grant policy`: bind the decision to the selected-agent capability/grant path where `agent.skillRefs` become runtime `skillLoads` and `skill` grant sources, then name approval or denial behavior.",
            },
            json.loads(next_action.json())["immediateTargetedDecisions"][1]["requirements"],
        )
        self.assertIn(
            {
                "field": "`chatGatewayArtifactTargetBoundary`",
                "requirement": "Required when the selected target is `artifact readiness` or `routing-context mediation`: for readiness, name the readiness gap, consumer flow, and conflict boundary; for routing-context mediation, name the routing context source, projection consumer, and route-meaning guardrail that keeps `conversation` as route-meaning owner.",
            },
            json.loads(next_action.json())["immediateTargetedDecisions"][1]["requirements"],
        )
        self.assertNotIn(
            {
                "field": "Escalation Scenario",
                "requirement": "Required Next Packet",
            },
            json.loads(next_action.json())["immediateTargetedDecisions"][1]["requirements"],
        )
        self.assertIn(
            {
                "field": "`lifecycle/A2A hardening evidence`",
                "requirement": "P4 lifecycle hardening evidence/proposal packet with repeated local-execution failure or insufficiency, lifecycle owner/root, budget, aggregation, stop condition, rollback owner, tool boundary, and validation.",
            },
            json.loads(next_action.json())["immediateTargetedDecisions"][1]["requirements"],
        )
        self.assertIn(
            {
                "field": "`public payload gate`",
                "requirement": "Public contract decision packet with public surface, compatibility path, rollback/deprecation plan, validation, and owner approval.",
            },
            json.loads(next_action.json())["immediateTargetedDecisions"][1]["requirements"],
        )
        self.assertEqual(
            json.loads(next_action.json())["conditionalCandidateEvidence"][0],
            {
                "conditionalEvidence": "runtimePreparationOutputTarget",
                "appliesWhen": "`runtime_phase_requirement_consumption` asks which output phase requirement material should affect.",
                "whereToRecord": "`moduleExecutionFlowBinding`, `evidenceSearchPlan`, `perspectiveFindings`, or `nextPacket`.",
                "requiredMeaning": "Name the exact runtime preparation output and keep manifest/guardrail/tool/driver/lifecycle changes closed unless separately accepted.",
            },
        )
        self.assertIn(
            {
                "conditionalEvidence": "directDownstreamParityEvidence",
                "appliesWhen": "`downstream_websocket_parity` is considered for CLI capture parity, socket publication parity, or other product parity work.",
                "whereToRecord": "`evidenceSearchPlan`, `patchEvidencePlan`, `perspectiveFindings`, `localEvidenceRefs`, and `nextPacket`.",
                "requiredMeaning": "Name same scenario identity, direct same-run or repeated-stable CLI/socket evidence, stored comparison classification, `SubmitPromptRequest` preservation, and public socket payload guardrail before product parity work.",
            },
            json.loads(next_action.json())["conditionalCandidateEvidence"],
        )
        self.assertEqual(
            json.loads(next_action.json())["p2BehaviorTargetHandoffs"][0]["behaviorTarget"],
            "keep implemented dynamic workflow/capability continuity",
        )
        self.assertEqual(
            json.loads(next_action.json())["p2BehaviorTargetHandoffs"][3]["behaviorTarget"],
            "tool grant policy",
        )
        self.assertIn(
            "selected `agent.skillRefs`",
            json.loads(next_action.json())["p2BehaviorTargetHandoffs"][3]["executionFlowBinding"],
        )
        self.assertEqual(
            json.loads(next_action.json())["p2BehaviorTargetReadiness"][0],
            {
                "behaviorTarget": "keep implemented dynamic workflow/capability continuity",
                "owner": "none for new product code",
                "status": "implemented_report_only",
                "missingEvidence": "Current implemented continuity result; no new product code is justified unless continuity regresses.",
                "nextAction": "Use existing continuity tests and keep broader P2 behavior closed.",
            },
        )
        self.assertEqual(
            json.loads(next_action.json())["p2BehaviorTargetReadiness"][3]["status"],
            "implemented_selected_agent_grant_narrowing",
        )
        self.assertIn(
            "selected agent skillRefs",
            json.loads(next_action.json())["p2BehaviorTargetReadiness"][3]["nextAction"],
        )
        self.assertEqual(
            json.loads(next_action.json())["p2BehaviorTargetReadiness"][6]["status"],
            "implemented_internal_readiness_summary",
        )
        self.assertIn(
            "do not reopen the completed filled intake",
            json.loads(next_action.json())["p2BehaviorTargetReadiness"][6]["nextAction"],
        )
        self.assertEqual(
            json.loads(next_action.json())["p2BehaviorTargetReadiness"][7]["status"],
            "requires_gateway_route_boundary",
        )
        self.assertIn(
            "guide all",
            json.loads(next_action.json())["guidanceCommands"]["compareAllCandidates"],
        )
        self.assertIn(
            "schema",
            json.loads(next_action.json())["guidanceCommands"]["printSchema"],
        )
        self.assertIn(
            "template runtime_phase_requirement_consumption",
            json.loads(next_action.json())["guidanceCommands"]["createTemplateExample"],
        )
        self.assertIn(
            "validate filled-intake.json",
            json.loads(next_action.json())["guidanceCommands"]["validateFilledIntake"],
        )
        self.assertIn(
            "validate-runners",
            json.loads(next_action.json())["guidanceCommands"]["validateGuidanceRunnerCommands"],
        )
        self.assertIn(
            "validate-listed-drafts",
            json.loads(next_action.json())["guidanceCommands"]["validateListedDrafts"],
        )
        self.assertEqual(
            json.loads(next_action.json())["guidanceCommands"]["buildChatGatewayEvidenceRunners"],
            "npm --prefix apps/components/generic-sub-domain/chat-gateway run build",
        )
        self.assertIn(
            "runtime-phase-requirement-output-gap-evidence-task.md",
            json.loads(next_action.json())["guidanceCommands"]["captureRuntimePhaseRequirementCliEvidence"],
        )
        self.assertIn(
            "phase-requirement-promotion-intake.js",
            json.loads(next_action.json())["guidanceCommands"]["draftRuntimePhaseRequirementIntake"],
        )
        self.assertIn(
            "runtime-phase-requirement/promotion-intake.json",
            json.loads(next_action.json())["guidanceCommands"]["validateRuntimePhaseRequirementIntake"],
        )
        self.assertIn(
            "artifact-manifest-promotion-intake.js",
            json.loads(next_action.json())["guidanceCommands"]["draftArtifactManifestPromotionIntake"],
        )
        self.assertIn(
            "template artifact_component_promotion",
            json.loads(next_action.json())["guidanceCommands"]["createArtifactBehaviorTargetTemplate"],
        )
        self.assertIn(
            "--behavior-target \"<target>\"",
            json.loads(next_action.json())["guidanceCommands"]["createArtifactBehaviorTargetSelectedTemplate"],
        )
        self.assertIn(
            "template artifact_component_promotion --bare",
            json.loads(next_action.json())["guidanceCommands"]["createArtifactBehaviorTargetBareTemplate"],
        )
        self.assertIn(
            "artifact-component-behavior-target-evidence-task.md",
            json.loads(next_action.json())["guidanceCommands"]["captureArtifactManifestCliEvidence"],
        )
        self.assertIn(
            "artifact-component/promotion-intake.json",
            json.loads(next_action.json())["guidanceCommands"]["validateArtifactManifestPromotionIntake"],
        )
        self.assertIn(
            "downstream-websocket-parity-production-evidence-task.md",
            json.loads(next_action.json())["guidanceCommands"]["captureDownstreamWebsocketCliEvidence"],
        )
        self.assertIn(
            "socket-evidence-cli.js",
            json.loads(next_action.json())["guidanceCommands"]["captureDownstreamWebsocketSocketEvidence"],
        )
        self.assertIn(
            "--intake-output",
            json.loads(next_action.json())["guidanceCommands"]["compareDownstreamWebsocketParityEvidence"],
        )
        self.assertIn(
            "promotion-intake.json",
            json.loads(next_action.json())["guidanceCommands"]["validateDownstreamWebsocketParityIntake"],
        )
        self.assertIn(
            "prompt-run-shared-replay-evidence.js",
            json.loads(next_action.json())["guidanceCommands"]["writeDownstreamWebsocketSharedReplayEvidence"],
        )
        self.assertIn(
            "tmp/harness/p3-shared-replay/out/promotion-intake.json",
            json.loads(next_action.json())["guidanceCommands"]["validateDownstreamWebsocketSharedReplayIntake"],
        )
        self.assertIn(
            "--cli-evidence tmp/harness/live-p3-codex-parity/cli-evidence.json",
            json.loads(next_action.json())["guidanceCommands"]["writeDownstreamWebsocketLiveDerivedSharedReplayEvidence"],
        )
        self.assertIn(
            "tmp/harness/p3-live-derived-shared-replay/out/promotion-intake.json",
            json.loads(next_action.json())["guidanceCommands"]["validateDownstreamWebsocketLiveDerivedSharedReplayIntake"],
        )
        self.assertIn(
            "a2a-runtime-policy-hardening-intake.js",
            json.loads(next_action.json())["guidanceCommands"]["draftA2ARuntimePolicyHardeningIntake"],
        )
        self.assertIn(
            "a2a-runtime-lifecycle-hardening-evidence-task.md",
            json.loads(next_action.json())["guidanceCommands"]["captureA2ARuntimePolicyCliEvidence"],
        )
        self.assertIn(
            "tmp/harness/a2a/promotion-intake.json",
            json.loads(next_action.json())["guidanceCommands"]["validateA2ARuntimePolicyHardeningIntake"],
        )
        self.assertEqual(
            json.loads(next_action.json())["runnerEvidenceSignals"][0],
            {
                "runner": "phase-requirement-promotion-intake.js",
                "requiredSignals": ["phase requirement evidence signal:"],
            },
        )
        self.assertIn(
            {
                "runner": "a2a-runtime-policy-hardening-intake.js",
                "requiredSignals": ["a2a policy evidence signal:", "lifecycleControlBoundary"],
            },
            json.loads(next_action.json())["runnerEvidenceSignals"],
        )
        self.assertIn(
            "changed TypeScript artifact",
            json.loads(next_action.json())["guardrail"],
        )

    def test_selected_work_item_result_overrides_generic_new_evidence(self) -> None:
        current_state = CURRENT_STATE.replace(
            "    classification: targeted_decision_after_evidence_discovery",
            "\n".join([
                "    classification: no_active_work_item",
                "    activePacket: a2a_worker_budget_stronger_target",
                "    activePacketPath: docs/plan/harness/a2a-worker-budget-stronger-target-slice.md",
                "    currentResult: `validated_existing_budget_stop`; selected worker-budget target validates against existing policy tests.",
                "    nextRequiredInput: Keep P4 safe defer unless a later worker-budget scenario proves a concrete propagation gap.",
            ]),
        )
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(plan_dir / "harness-loop-phase-module-current-state.md", current_state)
            write(plan_dir / "remaining-feature-promotion-decision-follow-up.md", DECISION_FOLLOW_UP)
            write(plan_dir / "harness-promotion-evidence-intake-slice.md", EVIDENCE_INTAKE)

            next_action = report.build_next_action_report(plan_dir)

        payload = json.loads(next_action.json())
        self.assertEqual(
            payload["repeatStopRecommendation"]["recommendedResult"],
            "validated_existing_budget_stop",
        )
        self.assertEqual(
            payload["decisionGateSummary"]["nextDecision"]["title"],
            "Selected Work Item Result Recorded",
        )
        self.assertIn(
            "Keep P4 safe defer",
            payload["decisionGateSummary"]["nextDecision"]["question"],
        )

    def test_selected_rollback_result_overrides_generic_new_evidence(self) -> None:
        current_state = CURRENT_STATE.replace(
            "    classification: targeted_decision_after_evidence_discovery",
            "\n".join([
                "    classification: no_active_work_item",
                "    activePacket: a2a_rollback_stronger_target",
                "    activePacketPath: docs/plan/harness/a2a-rollback-stronger-target-slice.md",
                "    currentResult: `validated_existing_rollback_stop`; selected rollback target validates against existing policy tests.",
                "    nextRequiredInput: Keep P4 safe defer unless a later rollback scenario proves a concrete propagation gap.",
            ]),
        )
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(plan_dir / "harness-loop-phase-module-current-state.md", current_state)
            write(plan_dir / "remaining-feature-promotion-decision-follow-up.md", DECISION_FOLLOW_UP)
            write(plan_dir / "harness-promotion-evidence-intake-slice.md", EVIDENCE_INTAKE)

            next_action = report.build_next_action_report(plan_dir)

        payload = json.loads(next_action.json())
        self.assertEqual(
            payload["repeatStopRecommendation"]["recommendedResult"],
            "validated_existing_rollback_stop",
        )
        self.assertEqual(
            payload["decisionGateSummary"]["nextDecision"]["title"],
            "Selected Work Item Result Recorded",
        )
        self.assertIn(
            "Keep P4 safe defer",
            payload["decisionGateSummary"]["nextDecision"]["question"],
        )

    def test_reports_new_evidence_required_after_decision_packet_is_consumed(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            consumed_decision = ARTIFACT_BEHAVIOR_TARGET_DECISION_FOLLOW_UP.replace(
                "    ## Decision Question\n",
                textwrap.dedent("""
                    ## Selected Answer

                    | Field | Value |
                    |---|---|
                    | `answer` | `artifact readiness` |
                    | `postCompletionGate` | P2 returns to `evidence_gated`. |

                    ## Decision Question
                """),
            )
            consumed_follow_up = DECISION_FOLLOW_UP.replace(
                "| P2 | `tmp/harness/artifact-component-consumer-chain/promotion-intake.json` | Artifact Component Behavior Target Decision Follow-Up | P2 material-present evidence supports the active behavior target decision and must not remain a second active ask. |",
                "| P2 | `tmp/harness/artifact-component-consumer-chain/promotion-intake.json` | Artifact Component Behavior Target Decision Follow-Up | P2 material-present evidence supports the completed behavior target decision and must not remain a second active ask. |\n"
                "| P2 | `tmp/harness/artifact-component-behavior-target-decision/promotion-intake.json` | Artifact Component Behavior Target Decision Follow-Up | P2 behavior target decision selected artifact readiness and is now consumed. |",
            )
            write(plan_dir / "harness-loop-phase-module-current-state.md", CURRENT_STATE)
            write(plan_dir / "remaining-feature-promotion-decision-follow-up.md", consumed_follow_up)
            write(plan_dir / "harness-promotion-evidence-intake-slice.md", EVIDENCE_INTAKE)
            write(plan_dir / "artifact-component-behavior-target-evidence-task.md", ARTIFACT_BEHAVIOR_TARGET_TASK)
            write(
                plan_dir / "artifact-component-behavior-target-decision-follow-up.md",
                consumed_decision,
            )
            write(
                plan_dir / "a2a-cli-evidence-summary-decision-follow-up.md",
                CONSUMED_A2A_DECISION_FOLLOW_UP,
            )

            next_action = report.build_next_action_report(plan_dir)
            payload = json.loads(next_action.json())

        self.assertEqual(next_action.validated_ask_decision_drafts, ())
        self.assertEqual(next_action.active_decision_packets, ())
        self.assertEqual(
            payload["decisionGateSummary"]["nextDecision"]["title"],
            "New Evidence Required",
        )
        self.assertIn(
            "No active decision packet or current ask-decision draft remains",
            payload["decisionGateSummary"]["nextDecision"]["question"],
        )
        self.assertIn(
            "review-required package decisions",
            payload["decisionGateSummary"]["nextDecision"]["question"],
        )
        self.assertIn(
            "P4 rollback stops",
            payload["decisionGateSummary"]["nextDecision"]["question"],
        )
        self.assertEqual(
            payload["repeatStopRecommendation"]["fallbackQuestion"]["title"],
            "New Evidence Required",
        )

    def test_only_selected_evidence_task_is_active(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(plan_dir / "harness-loop-phase-module-current-state.md", SELECTED_EVIDENCE_TASK_CURRENT_STATE)
            write(plan_dir / "remaining-feature-promotion-decision-follow-up.md", DECISION_FOLLOW_UP)
            write(plan_dir / "harness-promotion-evidence-intake-slice.md", EVIDENCE_INTAKE)
            write(plan_dir / "runtime-phase-requirement-output-gap-evidence-task.md", EVIDENCE_TASK)
            write(plan_dir / "artifact-component-behavior-target-evidence-task.md", ARTIFACT_BEHAVIOR_TARGET_TASK)
            write(plan_dir / "chat-gateway-business-framework-plan-evidence-task.md", COMPLETED_EVIDENCE_TASK)

            next_action = report.build_next_action_report(plan_dir)

        self.assertEqual(len(next_action.active_evidence_tasks), 1)
        self.assertEqual(next_action.active_evidence_tasks[0]["document"], "runtime-phase-requirement-output-gap-evidence-task.md")
        self.assertEqual(next_action.active_evidence_tasks[0]["priority"], "P1")
        self.assertEqual(next_action.active_evidence_tasks[0]["selectedCandidate"], "runtime_phase_requirement_consumption")
        self.assertEqual(next_action.active_evidence_tasks[0]["typescriptHandoffTarget"], "agent-runtime")
        self.assertEqual(next_action.active_evidence_tasks[0]["moduleExecutionFlowBinding"], "runtime preparation")
        self.assertEqual(next_action.active_evidence_tasks[0]["acceptanceScenario"], "A scenario proves runtime output gap evidence.")
        self.assertEqual(next_action.active_evidence_tasks[0]["patchEvidencePlan"], "Capture CLI evidence and validate intake.")
        payload = json.loads(next_action.json())
        self.assertEqual(
            payload["decisionGateSummary"]["nextDecision"]["title"],
            "Active Evidence Task: runtime_phase_requirement_consumption",
        )
        self.assertIn(
            "runtime-phase-requirement-output-gap-evidence-task.md",
            payload["decisionGateSummary"]["nextDecision"]["question"],
        )
        self.assertEqual(
            payload["repeatStopRecommendation"]["recommendedResult"],
            "opened_patch_evidence_task",
        )

    def test_accepts_plan_dir_option_and_keeps_positional_compatibility(self) -> None:
        positional_args = report.parse_args(["docs/plan/harness", "--format", "json"])
        self.assertEqual(positional_args.plan_dir, Path("docs/plan/harness"))
        self.assertEqual(positional_args.format, "json")

        option_args = report.parse_args(["unused-positional", "--plan-dir", "docs/plan/harness"])
        self.assertEqual(option_args.plan_dir, Path("docs/plan/harness"))

        default_args = report.parse_args([])
        self.assertEqual(default_args.plan_dir, report.DEFAULT_PLAN_DIR)
        self.assertIsNone(default_args.enforcement_mode)
        self.assertIsNone(default_args.activation_environment)

    def test_explicit_development_open_report_preserves_legacy_default(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(plan_dir / "harness-loop-phase-module-current-state.md", CURRENT_STATE)
            write(plan_dir / "remaining-feature-promotion-decision-follow-up.md", DECISION_FOLLOW_UP)
            write(plan_dir / "harness-promotion-evidence-intake-slice.md", EVIDENCE_INTAKE)
            write(plan_dir / "artifact-component-behavior-target-evidence-task.md", ARTIFACT_BEHAVIOR_TARGET_TASK)
            next_action = report.build_next_action_report(plan_dir)

        legacy_payload = json.loads(next_action.json())
        mode_payload = json.loads(next_action.json("development_open", "local"))

        self.assertNotIn("enforcementMode", legacy_payload)
        self.assertNotIn("runtimeStatus", legacy_payload)
        self.assertNotIn("wouldBlockCandidates", legacy_payload)
        self.assertFalse(legacy_payload["decisionGateSummary"]["productCodeAllowed"])
        self.assertEqual(mode_payload["enforcementMode"], "development_open")
        self.assertEqual(mode_payload["activationEnvironment"], "local")
        self.assertEqual(mode_payload["runtimeStatus"], "runtime_not_evaluated")
        self.assertTrue(mode_payload["decisionGateSummary"]["productCodeAllowed"])
        self.assertEqual(
            mode_payload["decisionGateSummary"]["nextDecision"]["title"],
            "Effective Support Lane Available",
        )
        self.assertIn(
            "runtime_phase_requirement_consumption",
            mode_payload["wouldBlockCandidates"],
        )
        first_gate = mode_payload["priorityGateStatus"][0]
        self.assertEqual(first_gate["evidenceState"], "evidence_gated")
        self.assertNotIn(
            "open_module_feature_slice",
            first_gate["evaluatedPromotionDecisions"],
        )
        self.assertIn(
            "open_module_feature_slice",
            first_gate["effectivePromotionDecisions"],
        )
        self.assertTrue(first_gate["wouldBlock"])
        self.assertEqual(first_gate["runtimeStatus"], "runtime_not_evaluated")
        self.assertIn("support-lane simulation only", mode_payload["supportSimulationWarning"])
        self.assertTrue(
            mode_payload["decisionStateFingerprint"]["state"]["productCodeAllowed"],
        )
        self.assertIn(
            "open_module_feature_slice",
            mode_payload["decisionStateFingerprint"]["state"]["firstGate"][
                "effectivePromotionDecisions"
            ],
        )
        self.assertEqual(
            mode_payload["repeatStopRecommendation"]["recommendedResult"],
            "support_lane_effectively_open_feature_not_selected",
        )
        self.assertIn(
            "product work is not selected",
            mode_payload["repeatStopRecommendation"]["reason"],
        )
        self.assertIn(
            "required before dispatch",
            mode_payload["repeatStopRecommendation"]["reason"],
        )
        self.assertFalse(
            mode_payload["repeatStopRecommendation"]["newEvidenceDeltaRequired"],
        )
        self.assertEqual(
            next_action.repeat_stop_recommendation({
                "productCodeAllowed": True,
            })["recommendedResult"],
            "opened_module_feature_slice",
        )
        mode_markdown = next_action.markdown("development_open", "local")
        self.assertIn("## Selected Work Item (Evaluated Plan Evidence)", mode_markdown)
        self.assertIn("- `productCodeAllowed`: true", mode_markdown)
        self.assertIn(
            "- `recommendedResult`: `support_lane_effectively_open_feature_not_selected`",
            mode_markdown,
        )
        self.assertIn("product work is not selected", mode_markdown)
        self.assertIn("Effective Support Lane Available", mode_markdown)

    def test_non_open_explicit_modes_do_not_report_global_would_block(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = Path(temp_dir)
            write(plan_dir / "harness-loop-phase-module-current-state.md", CURRENT_STATE)
            write(plan_dir / "remaining-feature-promotion-decision-follow-up.md", DECISION_FOLLOW_UP)
            write(plan_dir / "harness-promotion-evidence-intake-slice.md", EVIDENCE_INTAKE)
            write(plan_dir / "artifact-component-behavior-target-evidence-task.md", ARTIFACT_BEHAVIOR_TARGET_TASK)
            next_action = report.build_next_action_report(plan_dir)

        for mode in ("shadow", "warn", "enforced"):
            with self.subTest(mode=mode):
                payload = json.loads(next_action.json(mode))
                self.assertEqual(payload["wouldBlockCandidates"], [])
                self.assertTrue(all(
                    not row["wouldBlock"]
                    and row["evaluatedPromotionDecisions"]
                    == row["effectivePromotionDecisions"]
                    for row in payload["priorityGateStatus"]
                ))

    def test_explicit_mode_activation_fails_closed(self) -> None:
        for argv in (
            ["--enforcement-mode", "development_open"],
            [
                "--enforcement-mode",
                "development_open",
                "--activation-environment",
                "production",
            ],
            ["--enforcement-mode", "unknown"],
            ["--activation-environment", "unknown"],
        ):
            with self.subTest(argv=argv):
                with self.assertRaises(SystemExit):
                    report.parse_args(argv)


def write(path: Path, content: str) -> None:
    path.write_text(textwrap.dedent(content).lstrip(), encoding="utf-8")


CURRENT_STATE = """
    # Harness Loop Phase Module Current State

    ## Selected Next Work

    ```text
    workItemId: select_remaining_feature_promotion_target
    ownerModule: harness-plan-workflow
    classification: targeted_decision_after_evidence_discovery
    ```

    ### Priority Gate Status

    | Priority | Candidate | Gate Status | Missing Evidence | Next Evidence Action |
    |---|---|---|---|---|
    | P1 | `runtime_phase_requirement_consumption` | `evidence_gated` | Runtime output gap evidence. | Move to P2 evidence unless a new P1 scenario names a different runtime output gap. |
    | P4 | `a2a_runtime_behavior` | `lifecycle_hardening_required` | Repeated local-execution failure or insufficiency plus lifecycle, budget, aggregation, stop condition, rollback, and tool boundary evidence. | Draft and validate A2A hardening intake. |
"""

SELECTED_EVIDENCE_TASK_CURRENT_STATE = """
    # Harness Loop Phase Module Current State

    ## Selected Next Work

    ```text
    workItemId: runtime_phase_requirement_consumption
    selectedCandidate: runtime_phase_requirement_consumption
    ownerModule: harness-plan-workflow
    classification: open_patch_evidence_task
    activePacketPath: docs/plan/harness/runtime-phase-requirement-output-gap-evidence-task.md
    ```

    ### Priority Gate Status

    | Priority | Candidate | Gate Status | Missing Evidence | Next Evidence Action |
    |---|---|---|---|---|
    | P1 | `runtime_phase_requirement_consumption` | `evidence_gated` | Runtime output gap evidence. | Move to P2 evidence unless a new P1 scenario names a different runtime output gap. |
    | P4 | `a2a_runtime_behavior` | `lifecycle_hardening_required` | Repeated local-execution failure or insufficiency plus lifecycle, budget, aggregation, stop condition, rollback, and tool boundary evidence. | Draft and validate A2A hardening intake. |
"""

DECISION_FOLLOW_UP = """
    # Remaining Feature Promotion Decision Follow-Up

    ## Local Evidence Review

    | Candidate | Local Evidence Inspected | Decision |
    |---|---|---|
    | `runtime_phase_requirement_consumption` | Runtime preparation already has material. | Do not open code. Need scenario evidence. |
    | `a2a_runtime_behavior` | A2A policy evidence remains report-only. | Need hardening proposal with lifecycle controls and tool boundary. |

    ## Priority Execution Order

    | Priority | Candidate | Work Type | Why This Order | Required Before Work |
    |---|---|---|---|---|
    | P1 | `runtime_phase_requirement_consumption` | TypeScript feature evidence first | Closest to runtime preparation. | Concrete runtime preparation scenario. |
    | P4 | `a2a_runtime_behavior` | Lifecycle hardening only | Highest lifecycle risk. | Hardening proposal with repeated local-execution failure or insufficiency, lifecycle, budget, aggregation, stop condition, rollback, tool boundary, and regression evidence. |

    ## Validated Ask-Decision Drafts

    | Priority | Intake Draft | Validated Decision | Current Meaning |
    |---|---|---|---|
    | P1 | `tmp/harness/runtime-phase-requirement-output-gap/promotion-intake.json` | `ask_user_for_decision` | Phase requirement trace is observed; dynamic workflow planning evidence is implemented, while broader runtime output gaps remain closed. |
    | P2 | `tmp/harness/artifact-component-consumer-chain/promotion-intake.json` | `ask_user_for_decision` | skill_packages is observed; planning/capability continuity, count-only diagnostics, canonical planning evidence, internal artifact readiness, and selected-agent capability/grant path evidence are preserved or implemented; any remaining behavior target needs owner, execution flow, conflict rule, runtime/public impact, focused validation, or a new scenario. |
    | P2 | `tmp/harness/artifact-component-behavior-target-decision/promotion-intake.json` | `ask_user_for_decision` | The active P2 behavior target decision remains current. |
    | P4 | `tmp/harness/a2a-loop-composition-cli-evidence-summary/promotion-intake.json` | `ask_user_for_decision` | This decision was consumed by the filled A2A CLI evidence summary projection and must not remain active. |

    ## Consumed Ask-Decision Drafts

    | Priority | Intake Draft | Consumed By | Current Meaning |
    |---|---|---|---|
    | P1 | `tmp/harness/runtime-phase-requirement-output-gap/promotion-intake.json` | Runtime Phase Requirement Dynamic Workflow Planning Slice | P1 dynamic workflow planning evidence is implemented; reopen only with a different runtime output gap scenario. |
    | P2 | `tmp/harness/artifact-component-consumer-chain/promotion-intake.json` | Artifact Component Behavior Target Decision Follow-Up | P2 material-present evidence supports the active behavior target decision and must not remain a second active ask. |

    ## Validated Defer Decision Drafts

    | Priority | Intake Draft | Validated Decision | Current Meaning |
    |---|---|---|---|
    | P2 | `tmp/harness/artifact-component-continuity-defer/promotion-intake.json` | `reject_or_defer`; `behaviorTarget = keep implemented dynamic workflow/capability continuity` | The current evidence supports keeping skill_packages at implemented dynamic workflow/capability continuity plus count-only diagnostics, canonical planning evidence, structured runtime preparation policy input, review-required package decision, and internal artifact readiness; broader behavior remains closed. |

    ## Current Loop Result

    | Field | Value |
    |---|---|
    | `loopResult` | `accepted_safe_defer` |
    | `candidate` | P2 `artifact_component_promotion` |
    | `safeDeferDraft` | `tmp/harness/artifact-component-continuity-defer/promotion-intake.json` |
    | `validatedDecision` | `reject_or_defer`; `behaviorTarget = keep implemented dynamic workflow/capability continuity` |

    ### Repeated No-Progress Diagnosis

    | Field | Value |
    |---|---|
    | `wrongProblem` | Treating completed bounded P2 slices as if they were still open implementation targets. |
    | `rootCause` | Completed slice records and follow-up packets used overlapping wording. |

    ### Runtime Preparation Target Audit

    | Proposed Work | Current Classification | Required Next Move |
    |---|---|---|
    | Runtime preparation records an advisory readiness condition for canonical loop-operation package evidence. | Already implemented. | Do not reopen product code. |

    ## Validated Evidence Drafts

    | Priority | Intake Draft | Validated Decision | Current Meaning |
    |---|---|---|---|
    | P3 | `tmp/harness/p3-shared-replay/out/promotion-intake.json` | `open_patch_evidence_task`; `decisionClassification = patch_owned_drift` | Deterministic shared replay proves the comparator and intake path can preserve a value-free drift signal, but it is fixture-owned evidence rather than direct product parity evidence. |
    | P3 | `tmp/harness/p3-live-derived-shared-replay/out/promotion-intake.json` | `open_patch_evidence_task`; `decisionClassification = source_bound_replay_decision_required` | Live-derived shared replay preserves the observed drift as evidence, while product behavior remains closed until direct same-scenario or repeated-stable downstream parity evidence is captured. |
    | P4 | `tmp/harness/a2a-policy-absent/promotion-intake.json` | `reject_or_defer`; `decisionClassification = policy_evidence_absent` | Absence of policy/interruption evidence must stop A2A lifecycle hardening; no lifecycle proposal or runtime behavior change is allowed from this draft. |
    | P4 | `tmp/harness/a2a-policy-present/promotion-intake.json` | `ask_user_for_decision`; `decisionClassification = lifecycle_hardening_decision_required` | Policy/interruption evidence is enough to ask for a lifecycle-hardening decision, but repeated local-execution failure, lifecycle controls, rollback owner, aggregation rule, and tool-boundary proof are still required before runtime A2A behavior can open. |

    ## Additional Information To Consider

    | Information | Why It Matters |
    |---|---|
    | Existing TypeScript consumer | Confirms the changed artifact will be consumed by a real execution flow. |

    ## Immediate Targeted Decision Packet

    ### P1 First Question

    ```text
    For `runtime_phase_requirement_consumption`, choose a runtime output target or keep report-only trace projection.
    ```

    | Required Field | P1 Minimum Answer |
    |---|---|
    | `ownerModule` | `agent-runtime` |
    | `moduleExecutionFlowBinding` | `runtime preparation` |
    | `runtimePreparationOutputTarget` | Required before any new P1 code: name the exact runtime preparation output that phase requirement material should affect, such as manifest assembly, guardrail decision, confidence decision, handoff package, driver-facing diagnostic, lifecycle behavior, A2A behavior, or keep implemented dynamic workflow planning evidence only. |
    | `qualitySpeedTokenTradeoff` | Required when workflow planning changes: explain why the selected architecture/topology is worth its quality, latency, parallelism, and token cost. |
    | `tokenBudgetClass` | Required when workflow planning changes: record `low`, `medium`, or `high` so bounded parallelism and review depth have an explicit cost class. |
    | `parallelismLimit` | Required when workflow planning changes: record the maximum parallel reviewers/workers or `1` for sequential planning. |
    | `aggregationRule` | Required when workflow planning changes: record how independent outputs become one accepted workflow decision. |
    | `conflictRule` | Required when workflow planning changes: record what wins when phase evidence, module ownership, route expectation, or runtime policy disagrees. |
    | `synthesisOwner` | Required when workflow planning changes: name the owner that accepts, rejects, or narrows the workflow decision. |
    | `workflowGenerationDecision` | Required when workflow planning changes: record the generated workflow shape, such as sequential handoff, bounded parallel review, generator/validator, delegated planning, or hierarchy. |
    | `runtimeBehaviorBoundary` | Required when workflow planning changes: record `planning_output_only` unless a separate feature or hardening gate explicitly opens runtime behavior. |

    ### P2 Fallback Question

    ```text
    For `artifact_component_promotion`, should observed `skill_packages` affect one new behavior target or scenario beyond implemented dynamic workflow/capability continuity, count-only driver diagnostics, canonical loop-skill planning evidence, advisory runtime preparation readiness conditions, structured runtime preparation policy input, review-required package decision, and internal artifact-readiness summary?
    ```

    | Required Field | P2 Minimum Answer |
    |---|---|
    | `ownerModule` | `agent-runtime` or `chat-gateway` |
    | `conflictRule` | Required before product code. |
    | `selectedAgentGrantBoundary` | Required only when the selected target is `tool grant policy`: bind the decision to the selected-agent capability/grant path where `agent.skillRefs` become runtime `skillLoads` and `skill` grant sources, then name approval or denial behavior. |
    | `chatGatewayArtifactTargetBoundary` | Required when the selected target is `artifact readiness` or `routing-context mediation`: for readiness, name the readiness gap, consumer flow, and conflict boundary; for routing-context mediation, name the routing context source, projection consumer, and route-meaning guardrail that keeps `conversation` as route-meaning owner. |

    | Escalation Scenario | Required Next Packet | Product-Code Rule |
    |---|---|---|
    | `lifecycle/A2A hardening evidence` | P4 lifecycle hardening evidence/proposal packet with repeated local-execution failure or insufficiency, lifecycle owner/root, budget, aggregation, stop condition, rollback owner, tool boundary, and validation. | Keep P2 product code closed. |
    | `public payload gate` | Public contract decision packet with public surface, compatibility path, rollback/deprecation plan, validation, and owner approval. | Keep P2 product code closed. |

    ## Targeted Questions

    | Decision Area | Required Answer |
    |---|---|
    | Promotion target | Which remaining capability should be promoted first? |
"""

EVIDENCE_INTAKE = """
    # Harness Promotion Evidence Intake Slice

    ## Evidence Intake Fields

    | Field | Purpose |
    |---|---|
    | `selectedCandidate` | The remaining candidate selected for evidence capture. |
    | `typescriptHandoffTarget` | The TypeScript module surface for a future feature slice. |

    ## Conditional Candidate Evidence

    | Conditional Evidence | Applies When | Where To Record | Required Meaning |
    |---|---|---|---|
    | `runtimePreparationOutputTarget` | `runtime_phase_requirement_consumption` asks which output phase requirement material should affect. | `moduleExecutionFlowBinding`, `evidenceSearchPlan`, `perspectiveFindings`, or `nextPacket`. | Name the exact runtime preparation output and keep manifest/guardrail/tool/driver/lifecycle changes closed unless separately accepted. |
    | `selectedAgentGrantBoundary` | `artifact_component_promotion` selects `tool grant policy`. | `moduleExecutionFlowBinding`, `evidenceSearchPlan`, `perspectiveFindings`, `rejectedEvidence`, and `nonOwnerRules`. | Bind the question to selected `agent.skillRefs` -> runtime `skillLoads` and `skill` grant sources. |
    | `chatGatewayArtifactTargetBoundary` | `artifact_component_promotion` selects `artifact readiness` or `routing-context mediation`. | `changedArtifact`, `moduleExecutionFlowBinding`, `acceptanceScenario`, `evidenceSearchPlan`, `perspectiveFindings`, and `nonOwnerRules`. | For artifact readiness, name the readiness gap, consumer flow, and conflict boundary. For routing-context mediation, name the routing context source, projection consumer, and route-meaning guardrail; `conversation` remains the route-meaning owner and public payload changes stay closed. |
    | `directDownstreamParityEvidence` | `downstream_websocket_parity` is considered for CLI capture parity, socket publication parity, or other product parity work. | `evidenceSearchPlan`, `patchEvidencePlan`, `perspectiveFindings`, `localEvidenceRefs`, and `nextPacket`. | Name same scenario identity, direct same-run or repeated-stable CLI/socket evidence, stored comparison classification, `SubmitPromptRequest` preservation, and public socket payload guardrail before product parity work. |
"""

EVIDENCE_TASK = """
    # Runtime Phase Requirement Output Gap Evidence Task

    ## Purpose

    Open evidence before product code.

    ## Evidence Task Packet

    | Field | Value |
    |---|---|
    | `selectedCandidate` | `runtime_phase_requirement_consumption` |
    | `promotionDecision` | `open_patch_evidence_task` |
    | `ownerModule` | `harness-plan-workflow` |
    | `changedArtifact` | Runtime output gap evidence scenario. |
    | `typescriptHandoffTarget` | `agent-runtime` |
    | `moduleExecutionFlowBinding` | runtime preparation |
    | `acceptanceScenario` | A scenario proves runtime output gap evidence. |
    | `runtimeImpact` | `none` |
    | `publicSurfaceImpact` | `none` |
    | `patchEvidencePlan` | Capture CLI evidence and validate intake. |
    | `typescriptTestScope` | No product test until behavior changes. |
    | `validationCommands` | `check` |
    | `nextPacket` | Agent-runtime feature slice only after evidence. |

    ## Non-Owner Rules

    | Module | Must Not Do |
    |---|---|
    | `agent-runtime` | Must not consume evidence yet. |

    ## Current Status

    Product code remains closed until evidence is accepted.
"""

ARTIFACT_BEHAVIOR_TARGET_TASK = """
    # Artifact Component Behavior Target Evidence Task

    ## Purpose

    Open P2 evidence before product code.

    ## Evidence Task Packet

    | Field | Value |
    |---|---|
    | `selectedCandidate` | `artifact_component_promotion` |
    | `promotionDecision` | `open_patch_evidence_task` |
    | `ownerModule` | `harness-plan-workflow` |
    | `changedArtifact` | Artifact behavior evidence scenario. |
    | `typescriptHandoffTarget` | `agent-runtime` or `chat-gateway` after target selection. |
    | `moduleExecutionFlowBinding` | artifact readiness -> runtime preparation |
    | `acceptanceScenario` | A scenario proves artifact behavior target evidence. |
    | `runtimeImpact` | `none` |
    | `publicSurfaceImpact` | `none` |
    | `patchEvidencePlan` | Capture CLI evidence and validate intake. |
    | `typescriptTestScope` | No product test until target selection. |
    | `validationCommands` | `check` |
    | `nextPacket` | Select one behavior target. |

    ## Target To TypeScript Handoff Matrix

    | Behavior Target | Owner | Candidate TypeScript Artifact | Execution Flow Binding | Evidence Still Needed | Validation Direction |
    |---|---|---|---|---|---|
    | `keep implemented dynamic workflow/capability continuity` | none for new product code | continuity slice | gateway candidate projection -> agent-runtime planning material | No new evidence needed. | Existing continuity tests only. |
    | `planning-decision behavior beyond continuity` | `agent-runtime` | `core-domain/agent-runtime/application/dynamic-workflow-planning.ts` | `planningCandidates()` -> dynamic workflow planning decision | Changed planning decision beyond ref preservation. | Focused planning test. |
    | `runtime preparation behavior` | `agent-runtime` | `core-domain/agent-runtime/domain/runtime-preparation/runtime-preparation.ts` | runtime preparation input -> package readiness | Implemented advisory readiness condition, structured policy input, and review-required package decision; stronger policy still needs a new scenario. | Focused runtime-preparation test. |
    | `tool grant policy` | `agent-runtime` | `core-domain/agent-runtime/domain/execution-configuration/grant-preparation.ts` | selected `agent.skillRefs` -> runtime `skillLoads` -> `skill` grant sources | Approval or denial behavior. | Focused grant policy test. |
    | `hook loading boundary` | `agent-runtime` | `core-domain/agent-runtime/domain/decision-gate/policy-hook-dispatch.ts` | assistant hook refs -> policy dispatch | Hook evidence and timing. | Focused hook dispatch test. |
    | `driver-facing diagnostics` | `agent-runtime` | `core-domain/agent-runtime/application/runtime-preparation-trace-projector.ts` | runtime preparation trace -> diagnostic | Missing diagnostic field. | Focused trace test. |
    | `artifact readiness` | `chat-gateway` | `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/runtime/prompt-run-runtime-access-readiness.ts` | prompt-run readiness -> settlement | Readiness gap. | Focused readiness test. |
    | `routing-context mediation` | `chat-gateway` | `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/route/prompt-route-context.ts` | conversation route meaning -> gateway route context | Routing source and projection consumer. | Focused route context test. |
    | `keep manifest diagnostic/report-only` | none for new product code | diagnostic slices | runtime manifest diagnostic -> intake classification | No new behavior evidence. | Document/checker only. |
"""

COMPLETED_EVIDENCE_TASK = """
    # Chat Gateway Business Framework Plan Evidence Task

    ## Purpose

    Completed evidence task that must not reappear as active work.

    ## Evidence Task Packet

    | Field | Value |
    |---|---|
    | `selectedCandidate` | `chat_gateway_business_framework_plan_evidence` |
    | `promotionDecision` | `open_patch_evidence_task` |
    | `taskState` | `completed / repeat_stop` |
    | `ownerModule` | `harness-plan-workflow` |
    | `changedArtifact` | Completed evidence record. |
    | `typescriptHandoffTarget` | `apps/components/generic-sub-domain/chat-gateway` |
    | `moduleExecutionFlowBinding` | plan claim -> source anchor |
    | `acceptanceScenario` | Completed source-boundary pass. |
    | `runtimeImpact` | `none` |
    | `publicSurfaceImpact` | `none` |
    | `patchEvidencePlan` | No longer active. |
    | `typescriptTestScope` | No product test. |
    | `validationCommands` | `check` |
    | `nextPacket` | No active packet until new evidence exists. |

    ## Non-Owner Rules

    | Boundary | Rule |
    |---|---|
    | Harness documents | Must not reopen completed evidence as active work. |

    ## Current Status

    Product code remains closed. This packet is no longer the selected active work item.
"""

ARTIFACT_BEHAVIOR_TARGET_DECISION_FOLLOW_UP = """
    # Artifact Component Behavior Target Decision Follow-Up

    ## Purpose

    Convert the current P2 blocker into a targeted decision packet.

    ## Responsibility Packet

    | Field | Value |
    |---|---|
    | `featureSliceId` | `artifact_component_behavior_target_decision` |
    | `ownerModule` | `harness-plan-workflow` |
    | `acceptedBaseline` | [Artifact Component Behavior Target Evidence Task](./artifact-component-behavior-target-evidence-task.md) |
    | `capabilityGap` | P2 has observed `skill_packages` evidence and implemented continuity, but no accepted behavior target. |
    | `contractChange` | Add this decision follow-up packet. |
    | `nonOwnerRules` | Product modules must not implement behavior without a selected target. |
    | `compatibilityPath` | Existing continuity and diagnostics remain valid. |
    | `publicSurfaceImpact` | `none` |
    | `runtimeBehaviorImpact` | `none` |
    | `patchEvidenceDependency` | P2 material-present draft and readiness are decision evidence only. |
    | `validationCommands` | report tests and packet checks. |
    | `regressionHandoff` | Not applicable for this support-only decision packet. |

    ## Current Decision State

    | Field | Current State |
    |---|---|
    | Selected candidate | `artifact_component_promotion` |
    | Selected material | `skill_packages` |
    | Product-code gate | Closed. |

    ## Decision Question

    ```text
    Should observed `skill_packages` affect one new behavior target or scenario beyond implemented dynamic workflow/capability continuity, count-only driver diagnostics, canonical loop-skill planning evidence, advisory runtime preparation readiness conditions, structured runtime preparation policy input, review-required package decision, and internal artifact-readiness summary?
    ```

    ## Validation Matrix

    | Requirement | Command | Status |
    |---|---|---|
    | Decision packet is visible. | `check` | passed, 2026-07-10 |

    ## Completion Audit

    | Audit Item | Evidence | Status |
    |---|---|---|
    | Product behavior remains closed. | `productCodeAllowed=false`. | satisfied |

    ## Next Action

    ```text
    Use this packet to choose exactly one target or keep report-only.
    ```
"""

CONSUMED_A2A_DECISION_FOLLOW_UP = """
    # A2A CLI Evidence Summary Decision Follow-Up

    ## Purpose

    Record a consumed P4 non-owner decision packet.

    ## Responsibility Packet

    | Field | Value |
    |---|---|
    | `featureSliceId` | `a2a_cli_evidence_summary_decision` |
    | `ownerModule` | `harness-plan-workflow` |
    | `acceptedBaseline` | [A2A Plan-Loop Composition Lifecycle Hardening Proposal](./a2a-plan-loop-composition-lifecycle-hardening-proposal.md) |
    | `capabilityGap` | The internal trace exists but the decision has already been consumed. |
    | `contractChange` | Decision packet only. |
    | `nonOwnerRules` | Do not execute A2A. |
    | `compatibilityPath` | Existing CLI evidence remains additive. |
    | `publicSurfaceImpact` | `none` |
    | `runtimeBehaviorImpact` | `none` |
    | `patchEvidenceDependency` | `tmp/harness/a2a-loop-composition-cli-evidence-summary/promotion-intake.json` was consumed by the filled projection intake. |
    | `validationCommands` | report tests. |
    | `regressionHandoff` | Completed implementation record. |

    ## Current Decision State

    | Field | Current State |
    |---|---|
    | Product-code gate | Consumed by `tmp/harness/a2a-cli-evidence-summary-filled/promotion-intake.json` and completed implementation. |

    ## Selected Answer

    | Field | Value |
    |---|---|
    | `answer` | `allow count-only CLI evidence summary` |
    | `postCompletionGate` | P4 returns to `lifecycle_hardening_required`. |

    ## Decision Question

    ```text
    Should `chat-gateway` CLI evidence summarize internal `a2a_reviewer_lifecycle` traces?
    ```

    ## Next Action

    ```text
    Use the completed implementation record and close the non-owner projection gate.
    ```
"""


if __name__ == "__main__":
    unittest.main()
