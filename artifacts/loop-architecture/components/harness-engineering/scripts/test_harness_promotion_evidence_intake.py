#!/usr/bin/env python3
"""Focused tests for harness promotion evidence intake."""

from __future__ import annotations

import io
import json
import sys
import tempfile
import textwrap
import unittest
from contextlib import redirect_stderr
from pathlib import Path
from unittest.mock import patch


SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))

import harness_promotion_evidence_intake as intake  # noqa: E402


class HarnessPromotionEvidenceIntakeTest(unittest.TestCase):
    def test_builds_template_for_allowed_candidate(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))

            template = intake.build_template(plan_dir, "runtime_phase_requirement_consumption")

        self.assertEqual(template["selectedCandidate"], "runtime_phase_requirement_consumption")
        self.assertIn("promotionDecision", template)
        self.assertEqual(template["localEvidenceRefs"], [])
        self.assertEqual(
            template["candidateGuidance"]["candidate"],
            "runtime_phase_requirement_consumption",
        )
        self.assertEqual(
            template["candidateGuidance"]["possiblePromotionDecision"],
            "open_module_feature_slice",
        )
        self.assertNotIn(
            "open_module_feature_slice",
            template["candidateGuidance"]["allowedPromotionDecisions"],
        )
        self.assertIn(
            "ask_user_for_decision",
            template["candidateGuidance"]["allowedPromotionDecisions"],
        )
        self.assertEqual(template["candidateGuidance"]["gateStatus"], "evidence_gated")
        self.assertIn("Runtime output gap", template["candidateGuidance"]["missingEvidence"])
        self.assertIn("requiredEvidence", template["candidateGuidance"])
        self.assertIn("evidenceRunnerCommands", template["candidateGuidance"])
        self.assertIn("decisionOptions", template["candidateGuidance"])
        self.assertIn(
            "manifest assembly gap",
            template["candidateGuidance"]["decisionOptions"],
        )
        self.assertIn(
            "keep report-only trace projection",
            template["candidateGuidance"]["decisionOptions"],
        )
        self.assertTrue(any(
            "phase-requirement-promotion-intake.js" in command
            for command in template["candidateGuidance"]["evidenceRunnerCommands"]
        ))
        self.assertIn(
            "tokenBudgetClass",
            template["candidateDecisionChecklist"]["dynamicWorkflowPlanningRequires"],
        )
        self.assertIn(
            "runtimeBehaviorBoundary=planning_output_only",
            template["candidateDecisionChecklist"]["dynamicWorkflowPlanningRequires"],
        )

    def test_generated_template_still_requires_filled_evidence(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            template = intake.build_template(plan_dir, "downstream_websocket_parity")

            result = intake.validate_intake(plan_dir, template)

        self.assertFalse(result.ok())
        self.assertIn("field `promotionDecision` is empty", result.issues)
        self.assertEqual(
            template["candidateGuidance"]["recommendedDecisionUntilEvidence"],
            "open_patch_evidence_task",
        )
        self.assertIn(
            "directDownstreamParityEvidence",
            template["candidateDecisionChecklist"]["directProductParityRequires"],
        )
        self.assertIn(
            "expectedBehaviorDecisionGate=defer_product_patch_until_direct_or_repeated_evidence",
            template["candidateDecisionChecklist"]["sourceBoundReplayRequires"],
        )

    def test_artifact_template_includes_behavior_target_decision_checklist(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))

            template = intake.build_template(plan_dir, "artifact_component_promotion")

        self.assertEqual(template["candidateGuidance"]["gateStatus"], "evidence_gated")
        self.assertNotIn(
            "open_module_feature_slice",
            template["candidateGuidance"]["allowedPromotionDecisions"],
        )
        checklist = template["candidateDecisionChecklist"]
        self.assertEqual(checklist["selectedMaterial"], "skill_packages")
        self.assertIn(
            "count-only driver-facing diagnostics",
            checklist["alreadyImplemented"],
        )
        self.assertIn(
            "canonical loop-skill planning evidence through DynamicWorkflowPlan.skillPackagePlanning",
            checklist["alreadyImplemented"],
        )
        self.assertIn(
            "advisory runtime preparation readiness conditions",
            checklist["alreadyImplemented"],
        )
        self.assertIn(
            "structured runtime preparation policy input through PreparationPackageDecision.policyInputs",
            checklist["alreadyImplemented"],
        )
        self.assertIn(
            "review-required runtime preparation package decision for readiness_review_required policyInputs",
            checklist["alreadyImplemented"],
        )
        self.assertIn(
            "internal gateway artifact-readiness summary",
            checklist["alreadyImplemented"],
        )
        self.assertIn(
            "keep implemented dynamic workflow/capability continuity",
            checklist["mustChooseExactlyOneBehaviorTarget"],
        )
        self.assertIn(
            "lifecycle/A2A hardening evidence",
            template["candidateGuidance"]["decisionOptions"],
        )
        self.assertIn(
            "public payload gate",
            template["candidateGuidance"]["decisionOptions"],
        )
        self.assertNotIn(
            "lifecycle/A2A hardening evidence",
            checklist["mustChooseExactlyOneBehaviorTarget"],
        )
        self.assertNotIn(
            "public payload gate",
            checklist["mustChooseExactlyOneBehaviorTarget"],
        )
        self.assertIn(
            "tool grant policy",
            checklist["mustChooseExactlyOneBehaviorTarget"],
        )
        self.assertIn(
            "selectedAgentGrantBoundary",
            checklist["toolGrantPolicyRequires"],
        )
        self.assertIn(
            "chatGatewayArtifactTargetBoundary",
            checklist["chatGatewayArtifactTargetRequires"],
        )
        self.assertIn(
            "driver diagnostic field plus driver-facing/internal boundary and public payload guardrail",
            checklist["otherTargetSpecificEvidenceRequires"],
        )
        self.assertIn(
            "do not treat runtimeGrantSourceSummary as grant approval",
            checklist["stopConditions"],
        )
        self.assertIn(
            "do not open product behavior while toolGrantPolicyDecision is not_selected",
            checklist["stopConditions"],
        )
        self.assertIn("p2BehaviorTargetHandoffs", template["candidateGuidance"])
        self.assertIn("p2BehaviorTargetReadiness", template["candidateGuidance"])
        self.assertEqual(
            template["candidateGuidance"]["p2BehaviorTargetHandoffs"][0]["behaviorTarget"],
            "keep implemented dynamic workflow/capability continuity",
        )
        self.assertEqual(
            template["candidateGuidance"]["p2BehaviorTargetReadiness"][0]["status"],
            "implemented_report_only",
        )
        self.assertEqual(
            template["candidateGuidance"]["p2BehaviorTargetReadiness"][3]["status"],
            "implemented_selected_agent_grant_narrowing",
        )
        self.assertEqual(
            checklist["behaviorTargetHandoffs"][3]["behaviorTarget"],
            "tool grant policy",
        )
        self.assertEqual(
            checklist["behaviorTargetReadiness"][3]["behaviorTarget"],
            "tool grant policy",
        )
        self.assertIn(
            "selected-agent boundary",
            checklist["behaviorTargetReadiness"][3]["missingEvidence"],
        )
        self.assertIn(
            "selected `agent.skillRefs`",
            checklist["behaviorTargetHandoffs"][3]["executionFlowBinding"],
        )

    def test_artifact_template_can_select_one_behavior_target_handoff(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))

            template = intake.build_template(
                plan_dir,
                "artifact_component_promotion",
                behavior_target="tool grant policy",
            )

        checklist = template["candidateDecisionChecklist"]
        self.assertEqual(checklist["selectedBehaviorTarget"], "tool grant policy")
        self.assertEqual(
            checklist["selectedBehaviorTargetHandoff"]["owner"],
            "agent-runtime",
        )
        self.assertIn(
            "selected `agent.skillRefs`",
            checklist["selectedBehaviorTargetHandoff"]["executionFlowBinding"],
        )
        self.assertIn(
            "approval",
            checklist["selectedBehaviorTargetHandoff"]["evidenceStillNeeded"].lower(),
        )
        self.assertEqual(
            checklist["selectedBehaviorTargetReadiness"]["status"],
            "implemented_selected_agent_grant_narrowing",
        )
        self.assertIn(
            "selected agent skillRefs",
            checklist["selectedBehaviorTargetReadiness"]["nextAction"],
        )

    def test_artifact_template_rejects_unknown_behavior_target(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))

            with self.assertRaises(SystemExit):
                intake.build_template(
                    plan_dir,
                    "artifact_component_promotion",
                    behavior_target="merged readiness and routing target",
                )

    def test_behavior_target_requires_helper_guided_template(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))

            with self.assertRaises(SystemExit):
                intake.build_template(
                    plan_dir,
                    "artifact_component_promotion",
                    include_helpers=False,
                    behavior_target="tool grant policy",
                )

    def test_bare_template_omits_helper_fields_for_finalized_draft(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))

            template = intake.build_template(
                plan_dir,
                "artifact_component_promotion",
                include_helpers=False,
            )
            result = intake.validate_intake(plan_dir, template)

        self.assertNotIn("candidateGuidance", template)
        self.assertNotIn("candidateDecisionChecklist", template)
        self.assertFalse(result.ok())
        self.assertIn("field `promotionDecision` is empty", result.issues)
        self.assertFalse(any("template helper field" in issue for issue in result.issues))

    def test_a2a_template_includes_failure_or_insufficiency_hardening_checklist(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))

            template = intake.build_template(plan_dir, "a2a_runtime_behavior")

        checklist = template["candidateDecisionChecklist"]
        self.assertIn(
            "lifecycleControlBoundary",
            checklist["mustProvideBeforeHardening"],
        )
        self.assertIn(
            "repeated local-execution failure or insufficiency",
            checklist["mustProvideBeforeHardening"],
        )
        self.assertIn(
            "keep local_phase_execution when repeated local-execution failure or insufficiency is absent",
            checklist["stopConditions"],
        )

    def test_conditional_evidence_names_are_visible_in_candidate_guidance_or_checklists(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            evidence_intake_text = intake.read(plan_dir / intake.EVIDENCE_INTAKE_FILE)

            conditional_names = {
                intake.strip_code(row[0])
                for row in intake.markdown_table_rows(
                    intake.section_between_headings(
                        evidence_intake_text,
                        "Conditional Candidate Evidence",
                    ),
                )
                if row and row[0].lower() != "conditional evidence"
            }
            candidate_surfaces = {
                "runtime_phase_requirement_consumption": json.dumps(
                    intake.build_template(plan_dir, "runtime_phase_requirement_consumption"),
                ),
                "artifact_component_promotion": json.dumps(
                    intake.build_template(plan_dir, "artifact_component_promotion"),
                ),
                "downstream_websocket_parity": json.dumps(
                    intake.build_template(plan_dir, "downstream_websocket_parity"),
                ),
                "a2a_runtime_behavior": json.dumps(
                    intake.build_template(plan_dir, "a2a_runtime_behavior"),
                ),
            }

        self.assertIn("runtimePreparationOutputTarget", conditional_names)
        self.assertIn("selectedAgentGrantBoundary", conditional_names)
        self.assertIn("chatGatewayArtifactTargetBoundary", conditional_names)
        self.assertIn("expectedBehaviorDecisionGate", conditional_names)
        self.assertIn("directDownstreamParityEvidence", conditional_names)
        self.assertIn("lifecycleControlBoundary", conditional_names)
        self.assertIn(
            "runtimePreparationOutputTarget",
            candidate_surfaces["runtime_phase_requirement_consumption"],
        )
        self.assertIn(
            "selectedAgentGrantBoundary",
            candidate_surfaces["artifact_component_promotion"],
        )
        self.assertIn(
            "chatGatewayArtifactTargetBoundary",
            candidate_surfaces["artifact_component_promotion"],
        )
        self.assertIn(
            "expectedBehaviorDecisionGate",
            candidate_surfaces["downstream_websocket_parity"],
        )
        self.assertIn(
            "directDownstreamParityEvidence",
            candidate_surfaces["downstream_websocket_parity"],
        )
        self.assertIn(
            "lifecycleControlBoundary",
            candidate_surfaces["a2a_runtime_behavior"],
        )

    def test_rejects_finalized_intake_with_template_helper_fields(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["candidateGuidance"] = {"candidate": "runtime_phase_requirement_consumption"}
            filled["candidateDecisionChecklist"] = {"stopConditions": []}

            result = intake.validate_intake(plan_dir, filled)

        self.assertFalse(result.ok())
        self.assertIn(
            "template helper field `candidateGuidance` must be removed from finalized promotion intake drafts",
            result.issues,
        )
        self.assertIn(
            "template helper field `candidateDecisionChecklist` must be removed from finalized promotion intake drafts",
            result.issues,
        )

    def test_rejects_conditional_evidence_as_top_level_field(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["selectedCandidate"] = "downstream_websocket_parity"
            filled["promotionDecision"] = "open_patch_evidence_task"
            filled["ownerModule"] = "chat-gateway"
            filled["changedArtifact"] = "chat-gateway CLI/socket event-envelope parity regression"
            filled["typescriptHandoffTarget"] = "chat-gateway"
            filled["moduleExecutionFlowBinding"] = "socket ingress -> SubmitPrompt -> publication envelope"
            filled["runtimeImpact"] = "none"
            filled["nextPacket"] = "patch scenario packet for downstream websocket parity drift"
            filled["patchEvidencePlan"] = "capture production-like CLI/socket evidence and compare event envelopes"
            filled["directDownstreamParityEvidence"] = {
                "scenarioIdentity": "same provider/model/workspace and shared run id",
            }
            filled["evidenceSearchPlan"] = [
                "event envelope comparison signal: status=drift_detected; classification=patch_owned_drift",
                "same scenario identity: same provider/model/workspace and shared run id",
                "direct same-run CLI/socket capture before product parity work",
                "preserve SubmitPromptRequest and public socket payload shape while collecting patch evidence",
            ]

            result = intake.validate_intake(plan_dir, filled)

        self.assertFalse(result.ok())
        self.assertIn(
            "conditional evidence `directDownstreamParityEvidence` must be recorded inside existing evidence fields, not as a top-level intake field",
            result.issues,
        )

    def test_reads_schema_from_intake_document(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))

            spec = intake.read_intake_spec(plan_dir)

        self.assertIn("selectedCandidate", spec.fields)
        self.assertIn("runtime_phase_requirement_consumption", spec.allowed_values["selectedCandidate"])
        self.assertIn("open_patch_evidence_task", spec.allowed_values["promotionDecision"])
        self.assertIn("open_lifecycle_hardening_proposal", spec.allowed_values["promotionDecision"])
        self.assertEqual(
            json.loads(spec.json())["allowedValues"]["publicSurfaceImpact"],
            ["diagnostic_only", "none", "public_contract_gate_required"],
        )

    def test_reports_missing_and_empty_fields(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))

            result = intake.validate_intake(plan_dir, {
                "selectedCandidate": "runtime_phase_requirement_consumption",
                "promotionDecision": "",
            })

        self.assertFalse(result.ok())
        self.assertIn("field `promotionDecision` is empty", result.issues)
        self.assertIn("missing field `ownerModule`", result.issues)
        self.assertFalse(json.loads(result.json())["ok"])

    def test_builds_candidate_guidance(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))

            guidance = intake.candidate_guidance(plan_dir, "a2a_runtime_behavior")

        self.assertEqual(guidance.to_dict()["followUpPacket"], "a2a-runtime-behavior-hardening-follow-up.md")
        self.assertEqual(guidance.to_dict()["possiblePromotionDecision"], "open_module_feature_slice")
        self.assertEqual(
            guidance.to_dict()["allowedPromotionDecisions"],
            [
                "open_lifecycle_hardening_proposal",
                "ask_user_for_decision",
                "reject_or_defer",
            ],
        )
        self.assertIn("currentEvidence", guidance.to_dict())
        self.assertEqual(guidance.to_dict()["gateStatus"], "lifecycle_hardening_required")
        self.assertIn("repeated local-execution failure", guidance.to_dict()["missingEvidence"])
        self.assertTrue(
            any(
                "decisionClassification=lifecycle_hardening_decision_required" in item
                for item in guidance.to_dict()["currentEvidence"]
            ),
        )
        self.assertIn("evidenceRunnerCommands", guidance.to_dict())
        self.assertIn("decisionOptions", guidance.to_dict())
        self.assertIn("define lifecycle owner/root", guidance.to_dict()["decisionOptions"])
        self.assertIn(
            "select stronger model/tool/MCP/hook/public/grant behavior after bounded driver",
            guidance.to_dict()["decisionOptions"],
        )
        self.assertIn(
            "keep bounded local worker execution driver",
            guidance.to_dict()["decisionOptions"],
        )
        self.assertIn("CLI harness evidence", guidance.markdown())
        self.assertIn("lifecycle_hardening_required", guidance.markdown())
        self.assertIn("## Decision Options", guidance.markdown())
        self.assertIn("a2a-runtime-policy-hardening-intake.js", guidance.markdown())
        self.assertIn("lifecycle", guidance.markdown())
        self.assertIn("agent-runtime", guidance.json())

    def test_artifact_guidance_requires_consumer_chain_survival_evidence(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))

            guidance = intake.candidate_guidance(plan_dir, "artifact_component_promotion")

        required = guidance.to_dict()["requiredEvidence"]
        current = guidance.to_dict()["currentEvidence"]
        decision_options = guidance.to_dict()["decisionOptions"]
        flow_binding = guidance.to_dict()["moduleExecutionFlowBinding"]
        self.assertTrue(any("consumer-chain proof" in item for item in required))
        self.assertTrue(any("count-only diagnostics" in item for item in required))
        self.assertTrue(any("internal artifact-readiness summary" in item for item in required))
        self.assertTrue(any("planning-decision proof" in item for item in required))
        self.assertTrue(any("selected-agent capability/grant path" in item for item in required))
        self.assertIn("planning-decision behavior", flow_binding)
        self.assertIn("tool grant policy", flow_binding)
        self.assertIn("hook loading boundary", flow_binding)
        self.assertIn("routing-context mediation", flow_binding)
        self.assertTrue(any("continuity is implemented" in item for item in current))
        self.assertTrue(any("count-only driver-facing diagnostics are implemented" in item for item in current))
        self.assertTrue(any("canonical loop-skill planning evidence is implemented" in item for item in current))
        self.assertTrue(any("internal gateway artifact readiness is implemented" in item for item in current))
        self.assertTrue(any("selected agent skillRefs" in item for item in current))
        self.assertTrue(any("decisionClassification=behavior_target_decision_required" in item for item in current))
        self.assertIn("keep implemented dynamic workflow/capability continuity", decision_options)
        self.assertIn("planning-decision behavior beyond continuity", decision_options)
        self.assertIn("artifact readiness", decision_options)
        self.assertIn("routing-context mediation", decision_options)
        self.assertNotIn("artifact readiness or routing-context mediation", decision_options)
        self.assertIn("keep manifest diagnostic/report-only", decision_options)
        self.assertIn("p2BehaviorTargetHandoffs", guidance.to_dict())
        self.assertIn("p2BehaviorTargetReadiness", guidance.to_dict())
        self.assertEqual(
            guidance.to_dict()["p2BehaviorTargetHandoffs"][3]["behaviorTarget"],
            "tool grant policy",
        )
        self.assertEqual(
            guidance.to_dict()["p2BehaviorTargetReadiness"][3]["status"],
            "implemented_selected_agent_grant_narrowing",
        )
        self.assertIn("P2 Behavior Target Handoffs", guidance.markdown())
        self.assertIn("P2 Behavior Target Readiness", guidance.markdown())
        self.assertIn("runtime preparation behavior", guidance.markdown())
        self.assertIn("requires_gateway_route_boundary", guidance.markdown())
        self.assertIn("selected `agent.skillRefs`", guidance.markdown())

    def test_phase_requirement_guidance_records_trace_present_but_still_requires_output_gap(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))

            guidance = intake.candidate_guidance(plan_dir, "runtime_phase_requirement_consumption")

        required = guidance.to_dict()["requiredEvidence"]
        current = guidance.to_dict()["currentEvidence"]
        decision_options = guidance.to_dict()["decisionOptions"]
        self.assertTrue(any("phaseRequirementTraceSummary.observedCount = 1" in item for item in current))
        self.assertTrue(any("decisionClassification=runtime_output_gap_decision_required" in item for item in current))
        self.assertTrue(any("tokenBudgetClass" in item for item in current))
        self.assertTrue(any("runtime output gap target" in item for item in required))
        self.assertTrue(any("workflow planning continuation fields" in item for item in required))
        self.assertIn("guardrail decision gap", decision_options)
        self.assertIn("keep report-only trace projection", decision_options)

    def test_downstream_guidance_records_local_triage_without_opening_drift_fix(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))

            guidance = intake.candidate_guidance(plan_dir, "downstream_websocket_parity")

        required = guidance.to_dict()["requiredEvidence"]
        current = guidance.to_dict()["currentEvidence"]
        decision_options = guidance.to_dict()["decisionOptions"]
        self.assertTrue(any("missing_capture_evidence" in item for item in current))
        self.assertTrue(any("shared replay source signal" in item for item in current))
        self.assertTrue(any("expected-behavior decision gate" in item for item in current))
        self.assertTrue(any("defer_product_patch_until_direct_or_repeated_evidence" in item for item in current))
        self.assertTrue(any("directDownstreamParityEvidence" in item for item in required))
        self.assertTrue(any("same scenario identity" in item for item in required))
        self.assertTrue(any("expectedBehaviorDecisionGate" in item for item in required))
        self.assertTrue(any("SubmitPromptRequest" in item for item in required))
        self.assertIn("honor expectedBehaviorDecisionGate before product patch", decision_options)
        self.assertIn("defer patch drift fix", decision_options)

    def test_a2a_guidance_records_local_phase_execution_as_only_proven_state(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))

            guidance = intake.candidate_guidance(plan_dir, "a2a_runtime_behavior")

        required = guidance.to_dict()["requiredEvidence"]
        current = guidance.to_dict()["currentEvidence"]
        decision_options = guidance.to_dict()["decisionOptions"]
        self.assertTrue(any("runtime_policy_interruption_not_observed" in item for item in current))
        self.assertTrue(any("local_phase_execution as the only locally proven state" in item for item in current))
        self.assertTrue(any("repeated local-execution failure or insufficiency scenario" in item for item in required))
        self.assertTrue(any("lifecycle owner/root" in item for item in required))
        self.assertTrue(any("tool-grant boundary" in item for item in required))
        self.assertIn("collect repeated local-execution failure or insufficiency evidence", decision_options)
        self.assertIn("keep local_phase_execution", decision_options)

    def test_prints_all_candidate_guidance(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))

            guidance_items = intake.all_candidate_guidance(plan_dir)
            json_output = intake.guidance_output(plan_dir, "all", "json")
            markdown_output = intake.guidance_output(plan_dir, "all", "markdown")

        self.assertEqual(
            [item.candidate for item in guidance_items],
            [
                "runtime_phase_requirement_consumption",
                "artifact_component_promotion",
                "downstream_websocket_parity",
                "a2a_runtime_behavior",
            ],
        )
        self.assertEqual(len(json.loads(json_output)), 4)
        self.assertIn("## Candidate: `runtime_phase_requirement_consumption`", markdown_output)
        self.assertIn("## Candidate: `a2a_runtime_behavior`", markdown_output)
        self.assertIn("gateStatus", markdown_output)
        self.assertIn("Decision Options", markdown_output)
        self.assertIn("keep implemented dynamic workflow/capability continuity", json_output)
        self.assertIn("patch_evidence_required", json_output)
        self.assertIn("artifact-manifest-promotion-intake.js", markdown_output)
        self.assertIn("P2 Behavior Target Handoffs", markdown_output)
        self.assertIn("tool grant policy", markdown_output)
        self.assertIn("capturedEvidence.runtimeManifestSummary.artifactAssetSummary.skillPackageRefCount > 0", markdown_output)
        self.assertIn("consumer-chain proof", markdown_output)
        self.assertIn("planning-decision proof", markdown_output)
        self.assertIn("prompt-run-event-envelope-evidence-comparator.js", json_output)

    def test_rejects_unknown_candidate_guidance(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))

            with self.assertRaises(SystemExit):
                intake.candidate_guidance(plan_dir, "unknown_candidate")

    def test_reports_invalid_allowed_values(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["runtimeImpact"] = "runtime_everything"

            result = intake.validate_intake(plan_dir, filled)

        self.assertFalse(result.ok())
        self.assertTrue(any("field `runtimeImpact` must be one of" in issue for issue in result.issues))

    def test_reports_next_packet_that_does_not_match_promotion_decision(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["promotionDecision"] = "open_patch_evidence_task"
            filled["nextPacket"] = "agent-runtime feature slice"

            result = intake.validate_intake(plan_dir, filled)

        self.assertFalse(result.ok())
        self.assertTrue(any("field `nextPacket` should describe" in issue for issue in result.issues))

    def test_reports_patch_task_without_patch_evidence_plan(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["promotionDecision"] = "open_patch_evidence_task"
            filled["patchEvidencePlan"] = "not_required"
            filled["nextPacket"] = "patch scenario packet"

            result = intake.validate_intake(plan_dir, filled)

        self.assertFalse(result.ok())
        self.assertIn(
            "field `patchEvidencePlan` must name a scenario command, fixture, or live capture when `promotionDecision` is `open_patch_evidence_task`",
            result.issues,
        )

    def test_reports_actionable_intake_without_concrete_refs_or_commands(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["promotionDecision"] = "open_patch_evidence_task"
            filled["localEvidenceRefs"] = ["test"]
            filled["validationCommands"] = ["test"]
            filled["nextPacket"] = "patch scenario packet"

            result = intake.validate_intake(plan_dir, filled)

        self.assertFalse(result.ok())
        self.assertIn(
            "field `localEvidenceRefs` must include at least one concrete source path, packet doc, test file, scenario ref, or artifact ref before opening feature, patch, or hardening work",
            result.issues,
        )
        self.assertIn(
            "field `validationCommands` must include at least one executable validation command before opening feature, patch, or hardening work",
            result.issues,
        )

    def test_reports_feature_slice_without_typescript_handoff_target(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["promotionDecision"] = "open_module_feature_slice"
            filled["typescriptHandoffTarget"] = "not_applicable_support_only"
            filled["nextPacket"] = "agent-runtime feature slice"

            result = intake.validate_intake(plan_dir, filled)

        self.assertFalse(result.ok())
        self.assertTrue(any("field `typescriptHandoffTarget` must be one of" in issue for issue in result.issues))

    def test_reports_feature_slice_when_owner_and_handoff_target_differ(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["promotionDecision"] = "open_module_feature_slice"
            filled["ownerModule"] = "chat-gateway"
            filled["typescriptHandoffTarget"] = "agent-runtime"
            filled["nextPacket"] = "agent-runtime feature slice"
            filled["perspectiveFindings"] = [
                "module_owner_reviewer selected chat-gateway",
                "runtime_policy_reviewer selected agent-runtime",
                "test_scope_reviewer found split ownership",
                "synthesis_reviewer rejected split ownership",
            ]

            result = intake.validate_intake(plan_dir, filled)

        self.assertFalse(result.ok())
        self.assertIn(
            "field `ownerModule` must match `typescriptHandoffTarget` when `promotionDecision` is `open_module_feature_slice`",
            result.issues,
        )

    def test_reports_feature_slice_without_product_test_scope(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["promotionDecision"] = "open_module_feature_slice"
            filled["nextPacket"] = "agent-runtime feature slice"
            filled["typescriptTestScope"] = "no product test until scenario evidence selects changed behavior"
            filled["testJustification"] = "not_required"
            filled["perspectiveFindings"] = [
                "module_owner_reviewer selected agent-runtime",
                "runtime_policy_reviewer accepted runtime preparation impact",
                "test_scope_reviewer rejected test scope",
                "synthesis_reviewer rejected feature slice",
            ]

            result = intake.validate_intake(plan_dir, filled)

        self.assertFalse(result.ok())
        self.assertIn(
            "field `testJustification` must name changed behavior or proven regression when `promotionDecision` is `open_module_feature_slice`",
            result.issues,
        )
        self.assertIn(
            "field `typescriptTestScope` must name focused TypeScript test scope when `promotionDecision` is `open_module_feature_slice`",
            result.issues,
        )

    def test_reports_candidate_decision_mismatch(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["selectedCandidate"] = "downstream_websocket_parity"
            filled["promotionDecision"] = "open_module_feature_slice"
            filled["nextPacket"] = "chat-gateway feature slice"
            filled["perspectiveFindings"] = [
                "module_owner_reviewer selected chat-gateway",
                "patch_evidence_reviewer found no production-like socket capture",
                "test_scope_reviewer rejected product tests",
                "synthesis_reviewer rejected feature work before patch evidence",
            ]

            result = intake.validate_intake(plan_dir, filled)

        self.assertFalse(result.ok())
        self.assertIn(
            "field `promotionDecision` must be one of `open_patch_evidence_task`, `ask_user_for_decision`, `reject_or_defer` for selectedCandidate `downstream_websocket_parity`",
            result.issues,
        )

    def test_reports_a2a_feature_slice_mismatch(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["selectedCandidate"] = "a2a_runtime_behavior"
            filled["promotionDecision"] = "open_module_feature_slice"
            filled["nextPacket"] = "agent-runtime feature slice"
            filled["perspectiveFindings"] = [
                "module_owner_reviewer selected agent-runtime",
                "runtime_policy_reviewer requires lifecycle hardening",
                "business_flow_reviewer lacks repeated local execution failure",
                "synthesis_reviewer rejected normal feature work",
            ]

            result = intake.validate_intake(plan_dir, filled)

        self.assertFalse(result.ok())
        self.assertIn(
            "field `promotionDecision` must be one of `open_lifecycle_hardening_proposal`, `ask_user_for_decision`, `reject_or_defer` while selectedCandidate `a2a_runtime_behavior` is `lifecycle_hardening_required` in Priority Gate Status",
            result.issues,
        )
        self.assertIn(
            "a2a_runtime_behavior CLI projection feature slice must use `chat-gateway` as ownerModule",
            result.issues,
        )
        self.assertIn(
            "a2a_runtime_behavior CLI projection feature slice must target `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.ts`",
            result.issues,
        )

    def test_reports_open_feature_slice_while_priority_gate_is_evidence_gated(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["selectedCandidate"] = "artifact_component_promotion"
            filled["promotionDecision"] = "open_module_feature_slice"
            filled["ownerModule"] = "agent-runtime"
            filled["typescriptHandoffTarget"] = "agent-runtime"
            filled["nextPacket"] = "agent-runtime feature slice"
            filled["perspectiveFindings"] = [
                "module_owner_reviewer selected agent-runtime",
                "artifact_resource_reviewer found artifact material",
                "runtime_policy_reviewer accepted runtime preparation impact",
                "synthesis_reviewer accepted feature slice",
            ]

            result = intake.validate_intake(plan_dir, filled)

        self.assertFalse(result.ok())
        self.assertIn(
            "field `promotionDecision` must be one of `open_patch_evidence_task`, `ask_user_for_decision`, `reject_or_defer` while selectedCandidate `artifact_component_promotion` is `evidence_gated` in Priority Gate Status",
            result.issues,
        )

    def test_accepts_artifact_patch_evidence_task_while_priority_gate_is_evidence_gated(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["selectedCandidate"] = "artifact_component_promotion"
            filled["promotionDecision"] = "open_patch_evidence_task"
            filled["ownerModule"] = "harness-plan-workflow"
            filled["changedArtifact"] = "artifact material behavior target patch evidence scenario"
            filled["typescriptHandoffTarget"] = "agent-runtime"
            filled["moduleExecutionFlowBinding"] = "artifact readiness -> runtime preparation"
            filled["patchEvidencePlan"] = "capture CLI artifact manifest evidence, select one material, run artifact-manifest-promotion-intake.js, and validate the generated intake"
            filled["nextPacket"] = "patch scenario packet for artifact component promotion evidence"
            filled["typescriptTestScope"] = "no product test until selected material changes TypeScript behavior"
            filled["testJustification"] = "not_required_until_behavior_change"
            filled["validationCommands"] = [
                "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/artifact-manifest-promotion-intake.js --cli-evidence cli.json --material artifact_policies --output intake.json",
                "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate intake.json --plan-dir docs/plan/harness --format json",
            ]
            filled["evidenceSearchPlan"] = [
                "inspect generated artifact manifest CLI evidence",
                "artifact material evidence signal: material=artifact_policies; observed=true; evidence=policyKeyCount=1",
            ]
            filled["localEvidenceRefs"] = [
                "docs/plan/harness/artifact-component-promotion-follow-up.md",
                "docs/plan/harness/artifact-manifest-promotion-intake-slice.md",
            ]

            result = intake.validate_intake(plan_dir, filled)

        self.assertTrue(result.ok(), result.issues)

    def test_accepts_feature_slice_when_priority_gate_is_ready_for_intake(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            current_state = plan_dir / "harness-loop-phase-module-current-state.md"
            current_state.write_text(
                current_state.read_text(encoding="utf-8").replace(
                    "| P1 | `runtime_phase_requirement_consumption` | `evidence_gated` | Runtime output gap evidence. | Draft and validate phase requirement intake. |",
                    "| P1 | `runtime_phase_requirement_consumption` | `ready_for_intake` | Runtime output gap evidence is captured. | Open focused agent-runtime feature slice. |",
                ),
                encoding="utf-8",
            )
            filled = filled_intake()
            filled["promotionDecision"] = "open_module_feature_slice"
            filled["changedArtifact"] = "core-domain/agent-runtime/application/ports/inbound/prepare-runtime-execution.ts"
            filled["acceptanceScenario"] = "runtime preparation has a runtime output gap that requires accepted phase requirement evidence"
            filled["evidenceSearchPlan"] = [
                "inspect runtime output gap in runtime preparation",
                "inspect PrepareRuntimeExecution feature slice evidence",
            ]
            filled["perspectiveFindings"] = [
                "module_owner_reviewer selected agent-runtime runtime preparation input",
                "business_flow_reviewer confirmed the prompt-run/runtime scenario",
                "runtime_policy_reviewer accepted runtime_preparation impact",
                "synthesis_reviewer accepted the feature slice",
            ]
            filled["typescriptTestScope"] = "core-domain/agent-runtime/test/prepare-runtime-execution-materials.test.ts"
            filled["runtimeImpact"] = "runtime_preparation"
            filled["testJustification"] = "changed runtime preparation behavior is selected by accepted phase requirement evidence"
            filled["validationCommands"] = [
                "npm --prefix core-domain/agent-runtime test -- prepare-runtime-execution-materials.test.ts",
            ]
            filled["nextPacket"] = "agent-runtime feature slice"

            result = intake.validate_intake(plan_dir, filled)

        self.assertTrue(result.ok(), result.markdown())

    def test_rejects_p1_dynamic_workflow_feature_slice_missing_continuation_fields(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_p1_ready_for_intake(plan_dir)
            filled = p1_dynamic_workflow_feature_intake()
            filled["evidenceSearchPlan"] = [
                "inspect runtime output gap in runtime preparation",
                "target DynamicWorkflowPlan.architecture for dynamic workflow planning",
                "phase requirement evidence signal: observedCount=1; phaseIds=review; decisions=review_required:1; totals=findingCount:1",
            ]
            filled["perspectiveFindings"] = [
                "module_owner_reviewer selected agent-runtime DynamicWorkflowPlan.architecture",
                "business_flow_reviewer confirmed the prompt-run/runtime workflow planning scenario",
                "runtime_policy_reviewer accepted runtime_preparation impact",
                "test_scope_reviewer selected dynamic-workflow-planning-policy.test.ts",
                "synthesis_reviewer accepted the feature slice",
            ]

            result = intake.validate_intake(plan_dir, filled)

        self.assertFalse(result.ok())
        self.assertIn(
            "runtime_phase_requirement_consumption dynamic workflow planning feature slice must record `tokenBudgetClass` before opening implementation",
            result.issues,
        )
        self.assertIn(
            "runtime_phase_requirement_consumption dynamic workflow planning feature slice must record `conflictRule` before opening implementation",
            result.issues,
        )
        self.assertIn(
            "runtime_phase_requirement_consumption dynamic workflow planning feature slice must record `synthesisOwner` before opening implementation",
            result.issues,
        )
        self.assertIn(
            "runtime_phase_requirement_consumption dynamic workflow planning feature slice must record `runtimeBehaviorBoundary` before opening implementation",
            result.issues,
        )

    def test_accepts_p1_dynamic_workflow_feature_slice_with_continuation_fields(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_p1_ready_for_intake(plan_dir)
            filled = p1_dynamic_workflow_feature_intake()

            result = intake.validate_intake(plan_dir, filled)

        self.assertTrue(result.ok(), result.markdown())

    def test_development_open_downgrades_only_live_gate_mismatch(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = p1_dynamic_workflow_feature_intake()

            result = intake.validate_intake(
                plan_dir,
                filled,
                "development_open",
                "test",
            )

        self.assertTrue(result.ok(), result.markdown())
        self.assertEqual(len(result.warnings), 1)
        self.assertIn("Priority Gate Status", result.warnings[0])
        payload = json.loads(result.json())
        self.assertEqual(payload["enforcementMode"], "development_open")
        self.assertEqual(payload["activationEnvironment"], "test")
        self.assertEqual(payload["evidenceState"], "evidence_gated")
        self.assertNotIn(
            "open_module_feature_slice",
            payload["evaluatedPromotionDecisions"],
        )
        self.assertIn(
            "open_module_feature_slice",
            payload["effectivePromotionDecisions"],
        )
        self.assertTrue(payload["wouldBlock"])
        self.assertEqual(payload["runtimeStatus"], "runtime_not_evaluated")
        self.assertIn("support-lane simulation only", payload["supportSimulationWarning"])

    def test_development_open_would_block_is_requested_decision_specific(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            already_allowed = (
                ("open_patch_evidence_task", "patch scenario packet"),
                ("ask_user_for_decision", "targeted question packet"),
                ("reject_or_defer", "safe defer packet"),
            )
            for promotion_decision, next_packet in already_allowed:
                with self.subTest(promotion_decision=promotion_decision):
                    filled = filled_intake()
                    filled["promotionDecision"] = promotion_decision
                    filled["nextPacket"] = next_packet
                    result = intake.validate_intake(
                        plan_dir,
                        filled,
                        "development_open",
                        "local",
                    )
                    self.assertFalse(json.loads(result.json())["wouldBlock"])

    def test_development_open_preserves_candidate_static_negative_cases(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            p3_feature = filled_intake()
            p3_feature["selectedCandidate"] = "downstream_websocket_parity"
            p3_feature["promotionDecision"] = "open_module_feature_slice"
            p3_feature["nextPacket"] = "chat-gateway feature slice"
            p4_patch = filled_intake()
            p4_patch["selectedCandidate"] = "a2a_runtime_behavior"
            p4_patch["promotionDecision"] = "open_patch_evidence_task"

            p3_result = intake.validate_intake(
                plan_dir,
                p3_feature,
                "development_open",
                "local",
            )
            p4_result = intake.validate_intake(
                plan_dir,
                p4_patch,
                "development_open",
                "local",
            )

        self.assertFalse(p3_result.ok())
        self.assertTrue(any(
            "field `promotionDecision` must be one of `open_patch_evidence_task`"
            in issue
            for issue in p3_result.issues
        ))
        self.assertNotIn(
            "open_module_feature_slice",
            json.loads(p3_result.json())["effectivePromotionDecisions"],
        )
        self.assertFalse(json.loads(p3_result.json())["wouldBlock"])
        self.assertFalse(p4_result.ok())
        self.assertTrue(any(
            "field `promotionDecision` must be one of `open_module_feature_slice`, "
            "`open_lifecycle_hardening_proposal`"
            in issue
            for issue in p4_result.issues
        ))
        self.assertNotIn(
            "open_patch_evidence_task",
            json.loads(p4_result.json())["effectivePromotionDecisions"],
        )
        self.assertFalse(json.loads(p4_result.json())["wouldBlock"])

    def test_development_open_activation_fails_closed(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            for activation_environment in (None, "production"):
                with self.subTest(activation_environment=activation_environment):
                    with self.assertRaises(
                        intake.SupportEnforcementConfigurationError,
                    ):
                        intake.validate_intake(
                            plan_dir,
                            filled_intake(),
                            "development_open",
                            activation_environment,
                        )
            with self.assertRaises(intake.SupportEnforcementConfigurationError):
                intake.validate_intake(
                    plan_dir,
                    filled_intake(),
                    "unknown",
                    "local",
                )

    def test_non_open_modes_preserve_effective_decisions_without_would_block(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            for mode in ("shadow", "warn", "enforced"):
                with self.subTest(mode=mode):
                    result = intake.validate_intake(
                        plan_dir,
                        p1_dynamic_workflow_feature_intake(),
                        mode,
                    )
                    payload = json.loads(result.json())
                    self.assertFalse(payload["wouldBlock"])
                    self.assertEqual(
                        payload["evaluatedPromotionDecisions"],
                        payload["effectivePromotionDecisions"],
                    )

    def test_enforcement_flags_are_rejected_by_non_validate_subcommands(self) -> None:
        command_args = (
            ["schema"],
            ["template", "runtime_phase_requirement_consumption"],
            ["guide", "all"],
            ["validate-runners"],
            ["validate-listed-drafts"],
        )
        for args in command_args:
            with self.subTest(command=args[0]):
                stderr = io.StringIO()
                with (
                    patch.object(
                        sys,
                        "argv",
                        [
                            "harness_promotion_evidence_intake.py",
                            *args,
                            "--enforcement-mode",
                            "enforced",
                        ],
                    ),
                    redirect_stderr(stderr),
                    self.assertRaises(SystemExit) as raised,
                ):
                    intake.main()
                self.assertEqual(raised.exception.code, 2)
                self.assertIn(
                    "supported only by the `validate` subcommand",
                    stderr.getvalue(),
                )

    def test_reports_feature_slice_without_three_perspectives_and_synthesis(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["promotionDecision"] = "open_module_feature_slice"
            filled["nextPacket"] = "agent-runtime feature slice"
            filled["perspectiveFindings"] = [
                "module_owner_reviewer selected the runtime preparation artifact",
                "runtime_policy_reviewer accepted report-only impact",
            ]

            result = intake.validate_intake(plan_dir, filled)

        self.assertFalse(result.ok())
        self.assertIn(
            "field `perspectiveFindings` must include at least three non-empty findings before opening module feature or lifecycle hardening work",
            result.issues,
        )
        self.assertIn(
            "field `perspectiveFindings` must include a synthesis finding before opening module feature or lifecycle hardening work",
            result.issues,
        )

    def test_reports_feature_slice_without_distinct_reviewer_perspectives(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["promotionDecision"] = "open_module_feature_slice"
            filled["nextPacket"] = "agent-runtime feature slice"
            filled["perspectiveFindings"] = [
                "runtime_policy_reviewer selected runtime preparation impact",
                "runtime_policy_reviewer named report-only boundary",
                "runtime_policy_reviewer rejected lifecycle hardening",
                "synthesis_reviewer accepted the feature slice",
            ]

            result = intake.validate_intake(plan_dir, filled)

        self.assertFalse(result.ok())
        self.assertIn(
            "field `perspectiveFindings` must include at least three distinct non-synthesis reviewer perspectives before opening module feature or lifecycle hardening work",
            result.issues,
        )

    def test_reports_feature_slice_with_lifecycle_or_public_contract_impact(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["promotionDecision"] = "open_module_feature_slice"
            filled["nextPacket"] = "agent-runtime feature slice"
            filled["runtimeImpact"] = "lifecycle_hardening"
            filled["publicSurfaceImpact"] = "public_contract_gate_required"
            filled["perspectiveFindings"] = [
                "module_owner_reviewer selected agent-runtime",
                "runtime_policy_reviewer detected lifecycle impact",
                "test_scope_reviewer named focused test scope",
                "synthesis_reviewer rejected normal feature gate",
            ]

            result = intake.validate_intake(plan_dir, filled)

        self.assertFalse(result.ok())
        self.assertIn(
            "field `runtimeImpact` must not be `lifecycle_hardening` when `promotionDecision` is `open_module_feature_slice`",
            result.issues,
        )
        self.assertIn(
            "field `publicSurfaceImpact` must not be `public_contract_gate_required` when `promotionDecision` is `open_module_feature_slice`",
            result.issues,
        )

    def test_reports_support_only_with_module_handoff_target(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["promotionDecision"] = "support_only"
            filled["typescriptHandoffTarget"] = "agent-runtime"
            filled["nextPacket"] = "support packet"

            result = intake.validate_intake(plan_dir, filled)

        self.assertFalse(result.ok())
        self.assertIn(
            "field `typescriptHandoffTarget` must be `not_applicable_support_only` when `promotionDecision` is `support_only`",
            result.issues,
        )

    def test_reports_support_only_with_runtime_or_public_impact(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["promotionDecision"] = "support_only"
            filled["typescriptHandoffTarget"] = "not_applicable_support_only"
            filled["runtimeImpact"] = "report_only"
            filled["publicSurfaceImpact"] = "diagnostic_only"
            filled["nextPacket"] = "support packet"

            result = intake.validate_intake(plan_dir, filled)

        self.assertFalse(result.ok())
        self.assertIn(
            "field `runtimeImpact` must be `none` when `promotionDecision` is `support_only`",
            result.issues,
        )
        self.assertIn(
            "field `publicSurfaceImpact` must be `none` when `promotionDecision` is `support_only`",
            result.issues,
        )

    def test_reports_hardening_proposal_without_agent_runtime_lifecycle_handoff(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["selectedCandidate"] = "a2a_runtime_behavior"
            filled["promotionDecision"] = "open_lifecycle_hardening_proposal"
            filled["ownerModule"] = "chat-gateway"
            filled["typescriptHandoffTarget"] = "chat-gateway"
            filled["runtimeImpact"] = "report_only"
            filled["nextPacket"] = "lifecycle hardening proposal"

            result = intake.validate_intake(plan_dir, filled)

        self.assertFalse(result.ok())
        self.assertIn(
            "field `typescriptHandoffTarget` must be `agent-runtime` when `promotionDecision` is `open_lifecycle_hardening_proposal`",
            result.issues,
        )
        self.assertIn(
            "field `runtimeImpact` must be `lifecycle_hardening` when `promotionDecision` is `open_lifecycle_hardening_proposal`",
            result.issues,
        )
        self.assertIn(
            "field `ownerModule` must be `agent-runtime` when `promotionDecision` is `open_lifecycle_hardening_proposal`",
            result.issues,
        )

    def test_accepts_hardening_proposal_intake(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["selectedCandidate"] = "a2a_runtime_behavior"
            filled["promotionDecision"] = "open_lifecycle_hardening_proposal"
            filled["ownerModule"] = "agent-runtime"
            filled["changedArtifact"] = "A2A lifecycle hardening proposal"
            filled["acceptanceScenario"] = (
                "repeated local execution failure requires lifecycle owner/root, budget controls, "
                "aggregation rule, stop condition, rollback path, and tool boundary before bounded A2A delegation"
            )
            filled["perspectiveFindings"] = [
                "module_owner_reviewer selected agent-runtime lifecycle ownership",
                "runtime_policy_reviewer requires bounded A2A controls",
                "business_flow_reviewer confirmed repeated local execution failure",
                "synthesis_reviewer accepted lifecycle hardening proposal",
            ]
            filled["typescriptHandoffTarget"] = "agent-runtime"
            filled["moduleExecutionFlowBinding"] = (
                "collaboration policy selection -> agent-runtime lifecycle owner/root with budget, "
                "aggregation, stop condition, rollback, and tool boundary"
            )
            filled["runtimeImpact"] = "lifecycle_hardening"
            filled["nextPacket"] = "A2A lifecycle hardening proposal"

            result = intake.validate_intake(plan_dir, filled)

        self.assertTrue(result.ok(), result.markdown())

    def test_accepts_a2a_cli_projection_feature_when_projection_gate_is_ready(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_a2a_projection_ready(plan_dir)
            filled = filled_intake()
            filled["selectedCandidate"] = "a2a_runtime_behavior"
            filled["promotionDecision"] = "open_module_feature_slice"
            filled["ownerModule"] = "chat-gateway"
            filled["changedArtifact"] = "apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.ts"
            filled["acceptanceScenario"] = (
                "a2a_reviewer_lifecycle trace emits count-only CLI evidence for repeated local execution diagnosis; "
                "raw lifecycle detail, public payload, runtime A2A execution, budget leaks, aggregation leaks, rollback mutation, "
                "and tool boundary changes remain closed"
            )
            filled["evidenceSearchPlan"] = [
                "inspect a2a_reviewer_lifecycle trace",
                "count-only summary preserves budget, aggregation, rollback, and tool boundary",
                "raw detail and public payload remain closed",
            ]
            filled["perspectiveFindings"] = [
                "module_owner_reviewer selected chat-gateway CLI evidence",
                "runtime_policy_reviewer rejected runtime A2A execution",
                "business_flow_reviewer accepted count-only repeated local execution diagnostics",
                "test_scope_reviewer selected chat-prompt-cli-runner.test.ts",
                "synthesis_reviewer accepted feature slice",
            ]
            filled["typescriptHandoffTarget"] = "chat-gateway"
            filled["moduleExecutionFlowBinding"] = (
                "agent-runtime report-only a2a_reviewer_lifecycle trace -> "
                "chat-gateway CLI evidence count-only summary"
            )
            filled["typescriptTestScope"] = "apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.test.ts"
            filled["runtimeImpact"] = "none"
            filled["publicSurfaceImpact"] = "none"
            filled["patchEvidencePlan"] = (
                "not_required; count-only a2a_reviewer_lifecycle summary preserves budget, "
                "aggregation, rollback, raw detail exclusion, runtime A2A closure, public payload closure, and tool boundary"
            )
            filled["testJustification"] = "changed CLI evidence summary behavior is selected"
            filled["validationCommands"] = [
                "npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-cli-runner.test.ts",
            ]
            filled["nonOwnerRules"] = [
                "chat-gateway must not execute runtime A2A or widen public payload",
                "agent-runtime remains lifecycle owner and tool boundary authority",
            ]
            filled["nextPacket"] = "chat-gateway feature slice"

            result = intake.validate_intake(plan_dir, filled)

        self.assertTrue(result.ok(), result.markdown())

    def test_accepts_a2a_runtime_driver_feature_when_preflight_gate_is_ready(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_a2a_runtime_driver_ready(plan_dir)
            filled = filled_intake()
            filled["selectedCandidate"] = "a2a_runtime_behavior"
            filled["promotionDecision"] = "open_module_feature_slice"
            filled["ownerModule"] = "agent-runtime"
            filled["changedArtifact"] = (
                "core-domain/agent-runtime/domain/runtime-collaboration/"
                "a2a-reviewer-worker-execution-driver.ts"
            )
            filled["acceptanceScenario"] = (
                "repeated local_phase_execution failure in plan-loop composition reaches "
                "stopAfterUnchangedDecisionState=3; after A2AReviewerWorkerExecutionPreflightPolicy "
                "returns preflight_ready_report_only, a concrete runtime worker execution driver/root "
                "must run bounded reviewer workers without public payload changes or grant widening"
            )
            filled["evidenceSearchPlan"] = [
                "inspect A2AReviewerWorkerExecutionPreflightPolicy and preflight_ready_report_only",
                "inspect scheduler slots and worker budget before runtime worker execution driver work",
                "preserve model, tool, MCP, hook, rollback, aggregation, public payload, and grant boundaries",
            ]
            filled["perspectiveFindings"] = [
                "module_owner_reviewer selected agent-runtime runtime worker execution driver",
                "runtime_policy_reviewer required exact model/tool/MCP/hook invocation policy and grant boundary",
                "business_flow_reviewer accepted repeated local_phase_execution failure with stopAfterUnchangedDecisionState=3",
                "test_scope_reviewer selected a2a-reviewer-worker-execution-driver-policy.test.ts",
                "synthesis_reviewer accepted bounded feature slice after preflight",
            ]
            filled["typescriptHandoffTarget"] = "agent-runtime"
            filled["moduleExecutionFlowBinding"] = (
                "plan-loop composition -> A2AReviewerWorkerExecutionPreflightPolicy "
                "preflight_ready_report_only -> concrete runtime worker execution driver -> "
                "bounded aggregation -> rollback to local_phase_execution"
            )
            filled["typescriptTestScope"] = (
                "core-domain/agent-runtime/test/a2a-reviewer-worker-execution-driver-policy.test.ts"
            )
            filled["runtimeImpact"] = "driver_behavior"
            filled["publicSurfaceImpact"] = "none"
            filled["patchEvidencePlan"] = (
                "not_required; driver feature slice preserves preflight, repeated local execution failure, "
                "worker budget, aggregation, rollback, model/tool/MCP/hook invocation policy, public payload closure, "
                "and grant boundary"
            )
            filled["testJustification"] = "changed driver behavior is selected after validated preflight"
            filled["localEvidenceRefs"] = [
                "tmp/harness/a2a-reviewer-worker-execution-preflight-hardening/promotion-intake.json",
                "core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-worker-execution-preflight-policy.ts",
                "docs/plan/harness/harness-loop-phase-module-current-state.md",
            ]
            filled["validationCommands"] = [
                "npm --prefix core-domain/agent-runtime test -- a2a-reviewer-worker-execution-driver-policy.test.ts",
            ]
            filled["nonOwnerRules"] = [
                "chat-gateway must not expose public payload or raw reviewer detail",
                "conversation must not take route ownership",
                "agent-runtime driver must not widen model/tool/MCP/hook grants",
            ]
            filled["nextPacket"] = "agent-runtime feature slice for bounded runtime worker execution driver"

            result = intake.validate_intake(plan_dir, filled)

        self.assertTrue(result.ok(), result.markdown())

    def test_accepts_completed_a2a_runtime_driver_revalidation_after_gate_closes(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_a2a_driver_completed(plan_dir)
            filled = a2a_runtime_driver_feature_intake()

            result = intake.validate_intake(plan_dir, filled)

        self.assertTrue(result.ok(), result.markdown())

    def test_rejects_new_a2a_runtime_driver_feature_after_gate_closes(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_a2a_driver_completed(plan_dir)
            filled = a2a_runtime_driver_feature_intake()
            filled["changedArtifact"] = (
                "core-domain/agent-runtime/domain/runtime-collaboration/"
                "a2a-reviewer-worker-external-invocation-driver.ts"
            )

            result = intake.validate_intake(plan_dir, filled)

        self.assertFalse(result.ok())
        self.assertIn(
            "field `promotionDecision` must be one of `open_lifecycle_hardening_proposal`, `ask_user_for_decision`, `reject_or_defer` while selectedCandidate `a2a_runtime_behavior` is `lifecycle_hardening_required` in Priority Gate Status",
            result.issues,
        )

    def test_accepts_filled_intake(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))

            result = intake.validate_intake(plan_dir, filled_intake())

        self.assertTrue(result.ok(), result.markdown())
        self.assertEqual(json.loads(result.json()), {
            "ok": True,
            "issues": [],
            "issueCount": 0,
        })

    def test_accepts_gate_compatible_runner_style_drafts(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))

            drafts = [
                runner_style_intake(
                    selected_candidate="runtime_phase_requirement_consumption",
                    promotion_decision="ask_user_for_decision",
                    owner_module="harness-plan-workflow",
                    changed_artifact="phase requirement runtime behavior target selection",
                    handoff_target="agent-runtime",
                    runtime_impact="report_only",
                    next_packet="targeted question for runtime phase requirement consumption behavior target",
                    evidence_search_plan=[
                        "inspect runner evidence JSON",
                        "phase requirement evidence signal: observedCount=1; phaseIds=review; decisions=review_required:1; totals=findingCount:1",
                        "preserve runtime output gap before direct runtime preparation consumption",
                    ],
                    validation_commands=[
                        "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/phase-requirement-promotion-intake.js --cli-evidence cli.json --output intake.json",
                    ],
                ),
                runner_style_intake(
                    selected_candidate="artifact_component_promotion",
                    promotion_decision="ask_user_for_decision",
                    owner_module="harness-plan-workflow",
                    changed_artifact="artifact_policies behavior target selection",
                    handoff_target="agent-runtime",
                    runtime_impact="report_only",
                    next_packet="targeted question for artifact component promotion behavior target",
                    evidence_search_plan=[
                        "inspect runner evidence JSON",
                        "artifact material evidence signal: material=artifact_policies; observed=true; evidence=policyKeyCount=1",
                        "preserve consumer-chain proof before opening behavior promotion",
                    ],
                    rejected_evidence=[
                        "Do not reopen artifact ref continuity; require planning-decision evidence before behavior beyond continuity.",
                    ],
                    validation_commands=[
                        "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/artifact-manifest-promotion-intake.js --cli-evidence cli.json --material artifact_policies --output intake.json",
                    ],
                ),
                runner_style_intake(
                    selected_candidate="downstream_websocket_parity",
                    promotion_decision="open_patch_evidence_task",
                    owner_module="chat-gateway",
                    changed_artifact="chat-gateway CLI/socket event-envelope parity regression",
                    handoff_target="chat-gateway",
                    runtime_impact="none",
                    next_packet="patch scenario packet for downstream websocket parity drift",
                    patch_evidence_plan="capture production-like CLI/socket evidence and compare event envelopes",
                    evidence_search_plan=[
                        "inspect runner evidence JSON",
                        "event envelope comparison signal: status=drift_detected; classification=patch_owned_drift",
                        "same scenario identity: same provider/model/workspace and shared run id",
                        "direct same-run CLI/socket capture before product parity work",
                        "preserve SubmitPromptRequest and public socket payload shape while collecting patch evidence",
                    ],
                    validation_commands=[
                        "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/prompt-run-event-envelope-evidence-comparator.js --cli-evidence cli.json --socket-evidence socket.json --intake-output intake.json",
                    ],
                ),
                runner_style_intake(
                    selected_candidate="a2a_runtime_behavior",
                    promotion_decision="ask_user_for_decision",
                    owner_module="harness-plan-workflow",
                    changed_artifact="A2A lifecycle hardening target selection",
                    handoff_target="agent-runtime",
                    runtime_impact="report_only",
                    next_packet="targeted question for A2A lifecycle hardening decision",
                    evidence_search_plan=[
                        "inspect runner evidence JSON",
                        "a2a policy evidence signal: observed=true; interruptionProjectionCount=1",
                        "lifecycleControlBoundary: decision_required; runtimePermission=not_selected",
                        "preserve lifecycle, budget, aggregation, stop condition, rollback, and tool boundary before A2A hardening",
                    ],
                    rejected_evidence=[
                        "Do not open runtime A2A behavior without lifecycle, budget, aggregation, stop, rollback, tool boundary, and regression evidence.",
                    ],
                    validation_commands=[
                        "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/a2a-runtime-policy-hardening-intake.js --cli-evidence cli.json --output intake.json",
                    ],
                ),
            ]

            results = [intake.validate_intake(plan_dir, draft) for draft in drafts]

        for result in results:
            self.assertTrue(result.ok(), result.markdown())

    def test_rejects_runner_generated_intake_without_evidence_signal(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            draft = runner_style_intake(
                selected_candidate="artifact_component_promotion",
                promotion_decision="ask_user_for_decision",
                owner_module="harness-plan-workflow",
                changed_artifact="artifact_policies behavior target selection",
                handoff_target="agent-runtime",
                runtime_impact="report_only",
                next_packet="targeted question for artifact component promotion behavior target",
                validation_commands=[
                    "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/artifact-manifest-promotion-intake.js --cli-evidence cli.json --material artifact_policies --output intake.json",
                ],
            )

            result = intake.validate_intake(plan_dir, draft)

        self.assertFalse(result.ok())
        self.assertIn(
            "runner-generated intake must preserve `artifact material evidence signal:` in evidenceSearchPlan, perspectiveFindings, or rejectedEvidence",
            result.issues,
        )

    def test_rejects_phase_requirement_question_without_runtime_output_gap(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            draft = runner_style_intake(
                selected_candidate="runtime_phase_requirement_consumption",
                promotion_decision="ask_user_for_decision",
                owner_module="harness-plan-workflow",
                changed_artifact="phase requirement runtime behavior target selection",
                handoff_target="agent-runtime",
                runtime_impact="report_only",
                next_packet="targeted question for runtime phase requirement consumption behavior target",
                evidence_search_plan=[
                    "inspect runner evidence JSON",
                    "phase requirement evidence signal: observedCount=1; phaseIds=review; decisions=review_required:1; totals=findingCount:1",
                ],
                validation_commands=[
                    "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/phase-requirement-promotion-intake.js --cli-evidence cli.json --output intake.json",
                ],
            )

            result = intake.validate_intake(plan_dir, draft)

        self.assertFalse(result.ok())
        self.assertIn(
            "runtime_phase_requirement_consumption intake must preserve runtime output gap before asking for direct consumption or opening a feature slice",
            result.issues,
        )

    def test_rejects_artifact_promotion_question_without_consumer_chain_proof(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            draft = runner_style_intake(
                selected_candidate="artifact_component_promotion",
                promotion_decision="ask_user_for_decision",
                owner_module="harness-plan-workflow",
                changed_artifact="artifact_policies behavior target selection",
                handoff_target="agent-runtime",
                runtime_impact="report_only",
                next_packet="targeted question for artifact component promotion behavior target",
                evidence_search_plan=[
                    "inspect runner evidence JSON",
                    "artifact material evidence signal: material=artifact_policies; observed=true; evidence=policyKeyCount=1",
                ],
                validation_commands=[
                    "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/artifact-manifest-promotion-intake.js --cli-evidence cli.json --material artifact_policies --output intake.json",
                ],
            )

            result = intake.validate_intake(plan_dir, draft)

        self.assertFalse(result.ok())
        self.assertIn(
            "artifact_component_promotion intake must preserve consumer-chain proof before asking for behavior promotion or opening a feature slice",
            result.issues,
        )
        self.assertIn(
            "artifact_component_promotion intake must acknowledge implemented dynamic workflow/capability continuity or identify behavior beyond continuity",
            result.issues,
        )

    def test_rejects_artifact_tool_grant_question_without_selected_agent_boundary(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            draft = runner_style_intake(
                selected_candidate="artifact_component_promotion",
                promotion_decision="ask_user_for_decision",
                owner_module="harness-plan-workflow",
                changed_artifact="skill_packages tool grant policy target selection",
                handoff_target="agent-runtime",
                runtime_impact="report_only",
                next_packet="targeted question for artifact component promotion behavior target",
                evidence_search_plan=[
                    "inspect runner evidence JSON",
                    "artifact material evidence signal: material=skill_packages; observed=true; evidence=skillPackageRefCount=1",
                    "preserve consumer-chain proof before opening behavior promotion",
                    "ask whether skill_packages should change tool grant policy beyond continuity",
                ],
                rejected_evidence=[
                    "Do not reopen artifact ref continuity; require planning-decision evidence before behavior beyond continuity.",
                ],
                validation_commands=[
                    "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/artifact-manifest-promotion-intake.js --cli-evidence cli.json --material skill_packages --output intake.json",
                ],
            )

            result = intake.validate_intake(plan_dir, draft)

        self.assertFalse(result.ok())
        self.assertIn(
            "artifact_component_promotion intake that targets tool grants must bind the decision to the selected-agent capability/grant path",
            result.issues,
        )

    def test_accepts_artifact_tool_grant_question_with_selected_agent_boundary(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            draft = runner_style_intake(
                selected_candidate="artifact_component_promotion",
                promotion_decision="ask_user_for_decision",
                owner_module="harness-plan-workflow",
                changed_artifact="skill_packages selected-agent tool grant policy target selection",
                handoff_target="agent-runtime",
                runtime_impact="report_only",
                next_packet="targeted question for artifact component promotion behavior target",
                evidence_search_plan=[
                    "inspect runner evidence JSON",
                    "artifact material evidence signal: material=skill_packages; observed=true; evidence=skillPackageRefCount=1",
                    "preserve consumer-chain proof before opening behavior promotion",
                    "ask whether skill_packages should change tool grant policy beyond continuity",
                    "bind grant decision to selected-agent capability/grant path and existing skillLoads evidence",
                ],
                rejected_evidence=[
                    "Do not reopen artifact ref continuity; require planning-decision evidence before behavior beyond continuity.",
                ],
                validation_commands=[
                    "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/artifact-manifest-promotion-intake.js --cli-evidence cli.json --material skill_packages --output intake.json",
                ],
            )

            result = intake.validate_intake(plan_dir, draft)

        self.assertTrue(result.ok(), result.markdown())

    def test_rejects_artifact_feature_slice_without_behavior_target_and_conflict_rule(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_artifact_gate_ready(plan_dir)
            draft = runner_style_intake(
                selected_candidate="artifact_component_promotion",
                promotion_decision="open_module_feature_slice",
                owner_module="agent-runtime",
                changed_artifact="core-domain/agent-runtime/runtime-artifact-policy.ts",
                handoff_target="agent-runtime",
                runtime_impact="runtime_preparation",
                next_packet="agent-runtime feature slice",
                patch_evidence_plan="not_required after accepted material-present intake",
                evidence_search_plan=[
                    "artifact material evidence signal: material=skill_packages; observed=true; evidence=skillPackageRefCount=1",
                    "preserve consumer-chain proof before opening behavior promotion",
                    "acknowledge implemented dynamic workflow/capability continuity",
                ],
                validation_commands=[
                    "npm --prefix core-domain/agent-runtime test -- runtime-artifact-policy.test.ts",
                ],
            )
            draft["typescriptTestScope"] = "core-domain/agent-runtime/test/runtime-artifact-policy.test.ts"
            draft["testJustification"] = "changed artifact promotion behavior is selected"

            result = intake.validate_intake(plan_dir, draft)

        self.assertFalse(result.ok())
        self.assertIn(
            "artifact_component_promotion feature slice must select exactly one behavior target beyond implemented diagnostics/continuity",
            result.issues,
        )
        self.assertIn(
            "artifact_component_promotion feature slice must preserve a conflict rule against team settings, route expectations, or runtime policy",
            result.issues,
        )

    def test_rejects_artifact_report_only_decision_as_feature_slice(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_artifact_gate_ready(plan_dir)
            draft = runner_style_intake(
                selected_candidate="artifact_component_promotion",
                promotion_decision="open_module_feature_slice",
                owner_module="agent-runtime",
                changed_artifact="skill_packages keep manifest diagnostic/report-only",
                handoff_target="agent-runtime",
                runtime_impact="report_only",
                next_packet="agent-runtime feature slice",
                patch_evidence_plan="not_required because report-only behavior is intentionally kept",
                evidence_search_plan=[
                    "artifact material evidence signal: material=skill_packages; observed=true; evidence=skillPackageRefCount=1",
                    "preserve consumer-chain proof before opening behavior promotion",
                    "acknowledge implemented dynamic workflow/capability continuity",
                    "keep manifest diagnostic/report-only",
                    "conflict rule: runtime policy wins over artifact package hints",
                ],
                validation_commands=[
                    "npm --prefix core-domain/agent-runtime test -- runtime-artifact-policy.test.ts",
                ],
            )
            draft["typescriptTestScope"] = "core-domain/agent-runtime/test/runtime-artifact-policy.test.ts"
            draft["testJustification"] = "report-only decision should not add product behavior"

            result = intake.validate_intake(plan_dir, draft)

        self.assertFalse(result.ok())
        self.assertIn(
            "artifact_component_promotion report-only or continuity-only decision must not open a module feature slice",
            result.issues,
        )

    def test_rejects_artifact_lifecycle_escalation_as_p2_feature_slice(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_artifact_gate_ready(plan_dir)
            draft = runner_style_intake(
                selected_candidate="artifact_component_promotion",
                promotion_decision="open_module_feature_slice",
                owner_module="agent-runtime",
                changed_artifact="skill_packages lifecycle/A2A hardening evidence",
                handoff_target="agent-runtime",
                runtime_impact="lifecycle_hardening",
                next_packet="agent-runtime feature slice",
                patch_evidence_plan="not_required because lifecycle evidence was incorrectly treated as a P2 feature",
                evidence_search_plan=[
                    "artifact material evidence signal: material=skill_packages; observed=true; evidence=skillPackageRefCount=1",
                    "preserve consumer-chain proof before opening behavior promotion",
                    "acknowledge implemented dynamic workflow/capability continuity",
                    "lifecycle/A2A hardening evidence",
                    "conflict rule: lifecycle hardening must use the P4 gate",
                ],
                validation_commands=[
                    "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate intake.json --plan-dir docs/plan/harness --format json",
                ],
            )
            draft["typescriptTestScope"] = "core-domain/agent-runtime/test/a2a-lifecycle-hardening.test.ts"
            draft["testJustification"] = "lifecycle/A2A hardening evidence must route to a hardening proposal"

            result = intake.validate_intake(plan_dir, draft)

        self.assertFalse(result.ok())
        self.assertIn(
            "artifact_component_promotion escalation-only decision must not open a P2 module feature slice",
            result.issues,
        )
        self.assertIn(
            "field `runtimeImpact` must not be `lifecycle_hardening` when `promotionDecision` is `open_module_feature_slice`",
            result.issues,
        )

    def test_rejects_artifact_public_payload_gate_as_p2_feature_slice(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_artifact_gate_ready(plan_dir)
            draft = runner_style_intake(
                selected_candidate="artifact_component_promotion",
                promotion_decision="open_module_feature_slice",
                owner_module="chat-gateway",
                changed_artifact="skill_packages public payload gate",
                handoff_target="chat-gateway",
                runtime_impact="runtime_preparation",
                next_packet="chat-gateway feature slice",
                patch_evidence_plan="not_required because public payload was incorrectly treated as a P2 feature",
                evidence_search_plan=[
                    "artifact material evidence signal: material=skill_packages; observed=true; evidence=skillPackageRefCount=1",
                    "preserve consumer-chain proof before opening behavior promotion",
                    "acknowledge implemented dynamic workflow/capability continuity",
                    "public payload gate",
                    "conflict rule: public contract changes must use a public contract gate",
                ],
                validation_commands=[
                    "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate intake.json --plan-dir docs/plan/harness --format json",
                ],
            )
            draft["publicSurfaceImpact"] = "public_contract_gate_required"
            draft["typescriptTestScope"] = "apps/components/generic-sub-domain/chat-gateway/test/public-payload-contract.test.ts"
            draft["testJustification"] = "public payload gate must route to a public contract decision"

            result = intake.validate_intake(plan_dir, draft)

        self.assertFalse(result.ok())
        self.assertIn(
            "artifact_component_promotion escalation-only decision must not open a P2 module feature slice",
            result.issues,
        )
        self.assertIn(
            "field `publicSurfaceImpact` must not be `public_contract_gate_required` when `promotionDecision` is `open_module_feature_slice`",
            result.issues,
        )

    def test_rejects_artifact_feature_slice_with_wrong_owner_for_routing_context(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_artifact_gate_ready(plan_dir)
            draft = runner_style_intake(
                selected_candidate="artifact_component_promotion",
                promotion_decision="open_module_feature_slice",
                owner_module="agent-runtime",
                changed_artifact="skill_packages routing context projection",
                handoff_target="agent-runtime",
                runtime_impact="runtime_preparation",
                next_packet="agent-runtime feature slice",
                patch_evidence_plan="not_required after accepted material-present intake",
                evidence_search_plan=[
                    "artifact material evidence signal: material=skill_packages; observed=true; evidence=skillPackageRefCount=1",
                    "preserve consumer-chain proof before opening behavior promotion",
                    "route selection needs routing context projection beyond continuity",
                    "conflict rule: route expectations win over artifact package hints",
                ],
                validation_commands=[
                    "npm --prefix apps/components/generic-sub-domain/chat-gateway test -- routing-context-projection.test.ts",
                ],
            )
            draft["typescriptTestScope"] = "apps/components/generic-sub-domain/chat-gateway/test/routing-context-projection.test.ts"
            draft["testJustification"] = "changed routing context projection behavior is selected"

            result = intake.validate_intake(plan_dir, draft)

        self.assertFalse(result.ok())
        self.assertIn(
            "artifact_component_promotion `routing-context mediation` target must use `chat-gateway` as ownerModule and typescriptHandoffTarget",
            result.issues,
        )

    def test_rejects_artifact_readiness_feature_without_readiness_gap_and_consumer_flow(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_artifact_gate_ready(plan_dir)
            draft = runner_style_intake(
                selected_candidate="artifact_component_promotion",
                promotion_decision="open_module_feature_slice",
                owner_module="chat-gateway",
                changed_artifact="skill_packages artifact readiness",
                handoff_target="chat-gateway",
                runtime_impact="runtime_preparation",
                next_packet="chat-gateway feature slice",
                patch_evidence_plan="not_required after accepted material-present intake",
                evidence_search_plan=[
                    "artifact material evidence signal: material=skill_packages; observed=true; evidence=skillPackageRefCount=1",
                    "preserve consumer-chain proof before opening behavior promotion",
                    "artifact readiness beyond continuity",
                    "conflict rule: runtime policy wins over artifact package hints",
                ],
                validation_commands=[
                    "npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-opening-readiness.test.ts",
                ],
            )
            draft["typescriptTestScope"] = "apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.test.ts"
            draft["testJustification"] = "changed artifact readiness behavior is selected"
            draft["perspectiveFindings"] = [
                "module_owner_reviewer selected chat-gateway artifact readiness",
                "business_flow_reviewer confirmed artifact readiness beyond continuity",
                "runtime_policy_reviewer accepted runtime_preparation impact with conflict rule",
                "test_scope_reviewer selected prompt-run-opening-readiness.test.ts",
                "synthesis_reviewer accepted the feature slice",
            ]

            result = intake.validate_intake(plan_dir, draft)

        self.assertFalse(result.ok())
        self.assertIn(
            "artifact_component_promotion artifact readiness slice must name the readiness gap, readiness consumer flow, and conflict boundary",
            result.issues,
        )

    def test_accepts_artifact_readiness_feature_with_readiness_gap_and_consumer_flow(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_artifact_gate_ready(plan_dir)
            draft = runner_style_intake(
                selected_candidate="artifact_component_promotion",
                promotion_decision="open_module_feature_slice",
                owner_module="chat-gateway",
                changed_artifact="skill_packages artifact readiness",
                handoff_target="chat-gateway",
                runtime_impact="runtime_preparation",
                next_packet="chat-gateway feature slice",
                patch_evidence_plan="not_required after accepted material-present intake",
                evidence_search_plan=[
                    "artifact material evidence signal: material=skill_packages; observed=true; evidence=skillPackageRefCount=1",
                    "preserve consumer-chain proof before opening behavior promotion",
                    "artifact readiness beyond continuity",
                    "new readiness gap beyond artifactReadinessSummary",
                    "readiness gap: approved artifact entry lacks prompt-run readiness settlement",
                    "readiness consumer flow: prompt opening readiness handoff",
                    "conflict rule: runtime policy wins; no runtime policy change",
                ],
                validation_commands=[
                    "npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-opening-readiness.test.ts",
                ],
            )
            draft["typescriptTestScope"] = "apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.test.ts"
            draft["testJustification"] = "changed prompt-run readiness handoff behavior is selected"
            draft["perspectiveFindings"] = [
                "module_owner_reviewer selected chat-gateway prompt-run readiness handoff",
                "business_flow_reviewer confirmed readiness gap beyond continuity",
                "runtime_policy_reviewer accepted runtime_preparation impact with conflict boundary",
                "test_scope_reviewer selected prompt-run-opening-readiness.test.ts",
                "synthesis_reviewer accepted the feature slice",
            ]

            result = intake.validate_intake(plan_dir, draft)

        self.assertTrue(result.ok(), result.markdown())

    def test_rejects_artifact_routing_context_feature_without_source_consumer_and_guardrail(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_artifact_gate_ready(plan_dir)
            draft = runner_style_intake(
                selected_candidate="artifact_component_promotion",
                promotion_decision="open_module_feature_slice",
                owner_module="chat-gateway",
                changed_artifact="skill_packages routing-context mediation",
                handoff_target="chat-gateway",
                runtime_impact="runtime_preparation",
                next_packet="chat-gateway feature slice",
                patch_evidence_plan="not_required after accepted material-present intake",
                evidence_search_plan=[
                    "artifact material evidence signal: material=skill_packages; observed=true; evidence=skillPackageRefCount=1",
                    "preserve consumer-chain proof before opening behavior promotion",
                    "routing-context mediation beyond continuity",
                    "conflict rule: route expectations win over artifact package hints",
                ],
                validation_commands=[
                    "npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-route-workflow-expectation.test.ts",
                ],
            )
            draft["typescriptTestScope"] = "apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.test.ts"
            draft["testJustification"] = "changed routing-context mediation behavior is selected"
            draft["perspectiveFindings"] = [
                "module_owner_reviewer selected chat-gateway routing-context mediation",
                "business_flow_reviewer confirmed routing context beyond continuity",
                "runtime_policy_reviewer accepted runtime_preparation impact with conflict rule",
                "test_scope_reviewer selected prompt-run-route-workflow-expectation.test.ts",
                "synthesis_reviewer accepted the feature slice",
            ]

            result = intake.validate_intake(plan_dir, draft)

        self.assertFalse(result.ok())
        self.assertIn(
            "artifact_component_promotion routing-context mediation slice must name the routing context source, projection consumer, and route-meaning guardrail",
            result.issues,
        )

    def test_accepts_artifact_routing_context_feature_with_source_consumer_and_guardrail(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_artifact_gate_ready(plan_dir)
            draft = runner_style_intake(
                selected_candidate="artifact_component_promotion",
                promotion_decision="open_module_feature_slice",
                owner_module="chat-gateway",
                changed_artifact="skill_packages routing-context mediation",
                handoff_target="chat-gateway",
                runtime_impact="runtime_preparation",
                next_packet="chat-gateway feature slice",
                patch_evidence_plan="not_required after accepted material-present intake",
                evidence_search_plan=[
                    "artifact material evidence signal: material=skill_packages; observed=true; evidence=skillPackageRefCount=1",
                    "preserve consumer-chain proof before opening behavior promotion",
                    "routing-context mediation beyond continuity",
                    "routing context source: approved-bundle routing context descriptor",
                    "projection consumer: route execution handoff for prompt-run route collaboration",
                    "route meaning guardrail: conversation owns route meaning and chat-gateway projection-only",
                    "conflict rule: route expectations win over artifact package hints",
                ],
                validation_commands=[
                    "npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-route-workflow-expectation.test.ts",
                ],
            )
            draft["typescriptTestScope"] = "apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.test.ts"
            draft["testJustification"] = "changed route execution handoff projection behavior is selected"
            draft["perspectiveFindings"] = [
                "module_owner_reviewer selected chat-gateway route execution handoff projection",
                "business_flow_reviewer confirmed routing context projection beyond continuity",
                "runtime_policy_reviewer accepted runtime_preparation impact with route meaning guardrail",
                "test_scope_reviewer selected prompt-run-route-workflow-expectation.test.ts",
                "synthesis_reviewer accepted the feature slice",
            ]

            result = intake.validate_intake(plan_dir, draft)

        self.assertTrue(result.ok(), result.markdown())

    def test_rejects_artifact_planning_decision_feature_without_changed_planning_decision(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_artifact_gate_ready(plan_dir)
            draft = runner_style_intake(
                selected_candidate="artifact_component_promotion",
                promotion_decision="open_module_feature_slice",
                owner_module="agent-runtime",
                changed_artifact="skill_packages planning-decision behavior",
                handoff_target="agent-runtime",
                runtime_impact="runtime_preparation",
                next_packet="agent-runtime feature slice",
                patch_evidence_plan="not_required after accepted material-present intake",
                evidence_search_plan=[
                    "artifact material evidence signal: material=skill_packages; observed=true; evidence=skillPackageRefCount=1",
                    "preserve consumer-chain proof before opening behavior promotion",
                    "planning-decision behavior beyond continuity",
                    "conflict rule: runtime policy wins over artifact package hints",
                ],
                validation_commands=[
                    "npm --prefix core-domain/agent-runtime test -- dynamic-workflow-planning-policy.test.ts",
                ],
            )
            draft["typescriptTestScope"] = "core-domain/agent-runtime/domain/workflow-declaration/dynamic-workflow-planning-policy.test.ts"
            draft["testJustification"] = "changed planning-decision behavior is selected"

            result = intake.validate_intake(plan_dir, draft)

        self.assertFalse(result.ok())
        self.assertIn(
            "artifact_component_promotion planning-decision behavior slice must name the planning decision that changes beyond preserving artifact refs",
            result.issues,
        )

    def test_accepts_artifact_planning_decision_feature_with_changed_planning_policy(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_artifact_gate_ready(plan_dir)
            draft = runner_style_intake(
                selected_candidate="artifact_component_promotion",
                promotion_decision="open_module_feature_slice",
                owner_module="agent-runtime",
                changed_artifact="skill_packages dynamic workflow planning policy candidate selection",
                handoff_target="agent-runtime",
                runtime_impact="runtime_preparation",
                next_packet="agent-runtime feature slice",
                patch_evidence_plan="not_required after accepted material-present intake",
                evidence_search_plan=[
                    "artifact material evidence signal: material=skill_packages; observed=true; evidence=skillPackageRefCount=1",
                    "preserve consumer-chain proof before opening behavior promotion",
                    "planning-decision behavior beyond continuity",
                    "new planning scenario beyond DynamicWorkflowPlan.skillPackagePlanning",
                    "candidate selection decision changes beyond preserving artifact refs",
                    "conflict rule: runtime policy wins over artifact package hints",
                ],
                validation_commands=[
                    "npm --prefix core-domain/agent-runtime test -- dynamic-workflow-planning-policy.test.ts",
                ],
            )
            draft["typescriptTestScope"] = "core-domain/agent-runtime/domain/workflow-declaration/dynamic-workflow-planning-policy.test.ts"
            draft["testJustification"] = "changed planning policy candidate selection is selected"
            draft["perspectiveFindings"] = [
                "module_owner_reviewer selected agent-runtime dynamic workflow planning policy",
                "business_flow_reviewer confirmed candidate selection behavior beyond continuity",
                "runtime_policy_reviewer accepted runtime_preparation impact with conflict rule",
                "test_scope_reviewer selected dynamic-workflow-planning-policy.test.ts",
                "synthesis_reviewer accepted the feature slice",
            ]

            result = intake.validate_intake(plan_dir, draft)

        self.assertTrue(result.ok(), result.markdown())

    def test_rejects_artifact_hook_loading_feature_without_hook_timing_policy_boundary(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_artifact_gate_ready(plan_dir)
            draft = runner_style_intake(
                selected_candidate="artifact_component_promotion",
                promotion_decision="open_module_feature_slice",
                owner_module="agent-runtime",
                changed_artifact="assistant_hooks hook loading boundary",
                handoff_target="agent-runtime",
                runtime_impact="runtime_preparation",
                next_packet="agent-runtime feature slice",
                patch_evidence_plan="not_required after accepted assistant hook material intake",
                evidence_search_plan=[
                    "artifact material evidence signal: material=assistant_hooks; observed=true; evidence=assistantHookPathCount=1",
                    "preserve consumer-chain proof before opening behavior promotion",
                    "hook loading boundary beyond continuity",
                    "conflict rule: runtime policy wins over artifact hook hints",
                ],
                validation_commands=[
                    "npm --prefix core-domain/agent-runtime test -- runtime-hook-loading-boundary.test.ts",
                ],
            )
            draft["typescriptTestScope"] = "core-domain/agent-runtime/test/runtime-hook-loading-boundary.test.ts"
            draft["testJustification"] = "changed hook loading boundary behavior is selected"
            draft["perspectiveFindings"] = [
                "module_owner_reviewer selected agent-runtime hook loading boundary",
                "business_flow_reviewer confirmed assistant hook behavior beyond continuity",
                "runtime_policy_reviewer accepted runtime_preparation impact with conflict rule",
                "test_scope_reviewer selected runtime-hook-loading-boundary.test.ts",
                "synthesis_reviewer accepted the feature slice",
            ]

            result = intake.validate_intake(plan_dir, draft)

        self.assertFalse(result.ok())
        self.assertIn(
            "artifact_component_promotion hook loading boundary slice must name assistant hook evidence plus timing and policy boundary",
            result.issues,
        )

    def test_accepts_artifact_hook_loading_feature_with_hook_timing_policy_boundary(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_artifact_gate_ready(plan_dir)
            draft = runner_style_intake(
                selected_candidate="artifact_component_promotion",
                promotion_decision="open_module_feature_slice",
                owner_module="agent-runtime",
                changed_artifact="assistant_hooks hook loading boundary",
                handoff_target="agent-runtime",
                runtime_impact="runtime_preparation",
                next_packet="agent-runtime feature slice",
                patch_evidence_plan="not_required after accepted assistant hook material intake",
                evidence_search_plan=[
                    "artifact material evidence signal: material=assistant_hooks; observed=true; evidence=assistantHookPathCount=1",
                    "preserve consumer-chain proof before opening behavior promotion",
                    "assistant hook ref and hook path are observed",
                    "hook loading boundary beyond continuity",
                    "hook timing: pre-run before model execution",
                    "hook policy boundary: allowlist approval prevents unsafe execution",
                    "conflict rule: runtime policy wins over artifact hook hints",
                ],
                validation_commands=[
                    "npm --prefix core-domain/agent-runtime test -- runtime-hook-loading-boundary.test.ts",
                ],
            )
            draft["typescriptTestScope"] = "core-domain/agent-runtime/test/runtime-hook-loading-boundary.test.ts"
            draft["testJustification"] = "changed hook loading boundary behavior is selected"
            draft["perspectiveFindings"] = [
                "module_owner_reviewer selected agent-runtime hook loading boundary",
                "business_flow_reviewer confirmed assistant hook behavior beyond continuity",
                "runtime_policy_reviewer accepted runtime_preparation impact with hook policy boundary",
                "test_scope_reviewer selected runtime-hook-loading-boundary.test.ts",
                "synthesis_reviewer accepted the feature slice",
            ]

            result = intake.validate_intake(plan_dir, draft)

        self.assertTrue(result.ok(), result.markdown())

    def test_rejects_artifact_runtime_preparation_feature_without_policy_decision(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_artifact_gate_ready(plan_dir)
            draft = runner_style_intake(
                selected_candidate="artifact_component_promotion",
                promotion_decision="open_module_feature_slice",
                owner_module="agent-runtime",
                changed_artifact="skill_packages runtime preparation behavior",
                handoff_target="agent-runtime",
                runtime_impact="runtime_preparation",
                next_packet="agent-runtime feature slice",
                patch_evidence_plan="not_required after accepted material-present intake",
                evidence_search_plan=[
                    "artifact material evidence signal: material=skill_packages; observed=true; evidence=skillPackageRefCount=1",
                    "preserve consumer-chain proof before opening behavior promotion",
                    "runtime preparation behavior beyond continuity",
                    "conflict rule: runtime policy wins over artifact package hints",
                ],
                validation_commands=[
                    "npm --prefix core-domain/agent-runtime test -- prepare-runtime-execution-materials.test.ts",
                ],
            )
            draft["typescriptTestScope"] = "core-domain/agent-runtime/test/prepare-runtime-execution-materials.test.ts"
            draft["testJustification"] = "changed runtime preparation behavior is selected"
            draft["perspectiveFindings"] = [
                "module_owner_reviewer selected agent-runtime runtime preparation behavior",
                "business_flow_reviewer confirmed runtime preparation behavior beyond continuity",
                "runtime_policy_reviewer accepted runtime_preparation impact with conflict rule",
                "test_scope_reviewer selected prepare-runtime-execution-materials.test.ts",
                "synthesis_reviewer accepted the feature slice",
            ]

            result = intake.validate_intake(plan_dir, draft)

        self.assertFalse(result.ok())
        self.assertIn(
            "artifact_component_promotion runtime preparation behavior slice must name the runtime preparation artifact plus advisory-vs-runtime policy decision",
            result.issues,
        )

    def test_accepts_artifact_runtime_preparation_feature_with_policy_decision(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_artifact_gate_ready(plan_dir)
            draft = runner_style_intake(
                selected_candidate="artifact_component_promotion",
                promotion_decision="open_module_feature_slice",
                owner_module="agent-runtime",
                changed_artifact="skill_packages runtime preparation behavior",
                handoff_target="agent-runtime",
                runtime_impact="runtime_preparation",
                next_packet="agent-runtime feature slice",
                patch_evidence_plan="not_required after accepted material-present intake",
                evidence_search_plan=[
                    "artifact material evidence signal: material=skill_packages; observed=true; evidence=skillPackageRefCount=1",
                    "preserve consumer-chain proof before opening behavior promotion",
                    "runtime preparation behavior beyond continuity",
                    "stronger runtime preparation policy beyond advisory readiness conditions",
                    "hard readiness policy beyond review-required package decision",
                    "runtime preparation artifact: DefaultPreparationPackagePolicy consumes readiness_review_required policyInputs",
                    "advisory-vs-runtime policy decision: runtime policy wins over artifact package hints",
                    "conflict rule: runtime policy wins over artifact package hints",
                ],
                validation_commands=[
                    "npm --prefix core-domain/agent-runtime test -- prepare-runtime-execution-materials.test.ts",
                ],
            )
            draft["typescriptTestScope"] = "core-domain/agent-runtime/test/prepare-runtime-execution-materials.test.ts"
            draft["testJustification"] = "changed runtime preparation hard readiness policy behavior is selected"
            draft["perspectiveFindings"] = [
                "module_owner_reviewer selected agent-runtime runtime preparation input",
                "business_flow_reviewer confirmed runtime preparation behavior beyond continuity",
                "runtime_policy_reviewer accepted advisory-vs-runtime policy decision",
                "test_scope_reviewer selected prepare-runtime-execution-materials.test.ts",
                "synthesis_reviewer accepted the feature slice",
            ]

            result = intake.validate_intake(plan_dir, draft)

        self.assertTrue(result.ok(), result.markdown())

    def test_rejects_artifact_driver_diagnostics_feature_without_boundary_and_public_guardrail(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_artifact_gate_ready(plan_dir)
            draft = runner_style_intake(
                selected_candidate="artifact_component_promotion",
                promotion_decision="open_module_feature_slice",
                owner_module="agent-runtime",
                changed_artifact="skill_packages driver-facing diagnostics",
                handoff_target="agent-runtime",
                runtime_impact="driver_behavior",
                next_packet="agent-runtime feature slice",
                patch_evidence_plan="not_required after accepted material-present intake",
                evidence_search_plan=[
                    "artifact material evidence signal: material=skill_packages; observed=true; evidence=skillPackageRefCount=1",
                    "preserve consumer-chain proof before opening behavior promotion",
                    "driver-facing diagnostics beyond continuity",
                    "conflict rule: runtime policy wins over artifact package hints",
                ],
                validation_commands=[
                    "npm --prefix core-domain/agent-runtime test -- runtime-artifact-diagnostics.test.ts",
                ],
            )
            draft["typescriptTestScope"] = "core-domain/agent-runtime/test/runtime-artifact-diagnostics.test.ts"
            draft["testJustification"] = "changed driver-facing diagnostics behavior is selected"
            draft["perspectiveFindings"] = [
                "module_owner_reviewer selected agent-runtime driver-facing diagnostics",
                "business_flow_reviewer confirmed driver diagnostics beyond continuity",
                "runtime_policy_reviewer accepted driver_behavior impact with conflict rule",
                "test_scope_reviewer selected runtime-artifact-diagnostics.test.ts",
                "synthesis_reviewer accepted the feature slice",
            ]

            result = intake.validate_intake(plan_dir, draft)

        self.assertFalse(result.ok())
        self.assertIn(
            "artifact_component_promotion driver-facing diagnostics slice must name the diagnostic field, driver-facing boundary, and public payload guardrail",
            result.issues,
        )

    def test_rejects_completed_driver_diagnostics_target_without_new_diagnostic_scenario(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_artifact_gate_ready(plan_dir)
            draft = runner_style_intake(
                selected_candidate="artifact_component_promotion",
                promotion_decision="open_module_feature_slice",
                owner_module="agent-runtime",
                changed_artifact="skill_packages driver-facing diagnostics",
                handoff_target="agent-runtime",
                runtime_impact="driver_behavior",
                next_packet="agent-runtime feature slice",
                patch_evidence_plan="not_required after accepted material-present intake",
                evidence_search_plan=[
                    "artifact material evidence signal: material=skill_packages; observed=true; evidence=skillPackageRefCount=1",
                    "preserve consumer-chain proof before opening behavior promotion",
                    "driver-facing diagnostics beyond continuity",
                    "runtime manifest diagnostic field: artifactAssetSummary.skillPackageRefCount",
                    "driver-facing boundary: internal diagnostic for driver contract only",
                    "public payload remains none and publicSurfaceImpact none",
                    "conflict rule: runtime policy wins over artifact package hints",
                ],
                validation_commands=[
                    "npm --prefix core-domain/agent-runtime test -- runtime-artifact-diagnostics.test.ts",
                ],
            )
            draft["typescriptTestScope"] = "core-domain/agent-runtime/test/runtime-artifact-diagnostics.test.ts"
            draft["testJustification"] = "changed internal driver diagnostic field behavior is selected"
            draft["perspectiveFindings"] = [
                "module_owner_reviewer selected agent-runtime runtime manifest diagnostic field",
                "business_flow_reviewer confirmed driver-facing diagnostics beyond continuity",
                "runtime_policy_reviewer accepted driver_behavior impact with public payload guardrail",
                "test_scope_reviewer selected runtime-artifact-diagnostics.test.ts",
                "synthesis_reviewer accepted the feature slice",
            ]

            result = intake.validate_intake(plan_dir, draft)

        self.assertFalse(result.ok())
        self.assertIn(
            "artifact_component_promotion completed driver-facing diagnostics target must name diagnostics beyond the implemented count-only summary",
            result.issues,
        )

    def test_accepts_artifact_driver_diagnostics_feature_with_boundary_and_public_guardrail(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_artifact_gate_ready(plan_dir)
            draft = runner_style_intake(
                selected_candidate="artifact_component_promotion",
                promotion_decision="open_module_feature_slice",
                owner_module="agent-runtime",
                changed_artifact="skill_packages driver-facing diagnostics",
                handoff_target="agent-runtime",
                runtime_impact="driver_behavior",
                next_packet="agent-runtime feature slice",
                patch_evidence_plan="not_required after accepted material-present intake",
                evidence_search_plan=[
                    "artifact material evidence signal: material=skill_packages; observed=true; evidence=skillPackageRefCount=1",
                    "preserve consumer-chain proof before opening behavior promotion",
                    "driver-facing diagnostics beyond continuity",
                    "ref-valued diagnostic beyond count-only summary",
                    "runtime manifest diagnostic field: artifactAssetSummary.skillPackageRefCount",
                    "driver-facing boundary: internal diagnostic for driver contract only",
                    "public payload remains none and publicSurfaceImpact none",
                    "conflict rule: runtime policy wins over artifact package hints",
                ],
                validation_commands=[
                    "npm --prefix core-domain/agent-runtime test -- runtime-artifact-diagnostics.test.ts",
                ],
            )
            draft["typescriptTestScope"] = "core-domain/agent-runtime/test/runtime-artifact-diagnostics.test.ts"
            draft["testJustification"] = "changed internal driver diagnostic field behavior is selected"
            draft["perspectiveFindings"] = [
                "module_owner_reviewer selected agent-runtime runtime manifest diagnostic field",
                "business_flow_reviewer confirmed driver-facing diagnostics beyond continuity",
                "runtime_policy_reviewer accepted driver_behavior impact with public payload guardrail",
                "test_scope_reviewer selected runtime-artifact-diagnostics.test.ts",
                "synthesis_reviewer accepted the feature slice",
            ]

            result = intake.validate_intake(plan_dir, draft)

        self.assertTrue(result.ok(), result.markdown())

    def test_rejects_artifact_tool_grant_feature_slice_without_approval_or_denial(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            mark_artifact_gate_ready(plan_dir)
            draft = runner_style_intake(
                selected_candidate="artifact_component_promotion",
                promotion_decision="open_module_feature_slice",
                owner_module="agent-runtime",
                changed_artifact="skill_packages selected-agent tool grant policy",
                handoff_target="agent-runtime",
                runtime_impact="runtime_preparation",
                next_packet="agent-runtime feature slice",
                patch_evidence_plan="not_required after accepted material-present intake",
                evidence_search_plan=[
                    "artifact material evidence signal: material=skill_packages; observed=true; evidence=skillPackageRefCount=1",
                    "preserve consumer-chain proof before opening behavior promotion",
                    "tool grant policy target beyond continuity",
                    "bind grant decision to selected-agent capability/grant path and existing skillLoads evidence",
                    "conflict rule: runtime policy wins over artifact package hints",
                ],
                validation_commands=[
                    "npm --prefix core-domain/agent-runtime test -- runtime-tool-grant-policy.test.ts",
                ],
            )
            draft["typescriptTestScope"] = "core-domain/agent-runtime/test/runtime-tool-grant-policy.test.ts"
            draft["testJustification"] = "changed tool grant policy behavior is selected"

            result = intake.validate_intake(plan_dir, draft)

        self.assertFalse(result.ok())
        self.assertIn(
            "artifact_component_promotion tool grant policy slice must name approval or denial behavior",
            result.issues,
        )

    def test_rejects_downstream_patch_evidence_with_public_contract_impact(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            draft = runner_style_intake(
                selected_candidate="downstream_websocket_parity",
                promotion_decision="open_patch_evidence_task",
                owner_module="chat-gateway",
                changed_artifact="chat-gateway CLI/socket event-envelope parity regression",
                handoff_target="chat-gateway",
                runtime_impact="none",
                next_packet="patch scenario packet for downstream websocket parity drift",
                patch_evidence_plan="capture production-like CLI/socket evidence and compare event envelopes",
                evidence_search_plan=[
                    "inspect runner evidence JSON",
                    "event envelope comparison signal: status=drift_detected; classification=patch_owned_drift",
                    "preserve SubmitPromptRequest and public socket payload shape while collecting patch evidence",
                ],
                validation_commands=[
                    "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/prompt-run-event-envelope-evidence-comparator.js --cli-evidence cli.json --socket-evidence socket.json --intake-output intake.json",
                ],
            )
            draft["publicSurfaceImpact"] = "public_contract_gate_required"

            result = intake.validate_intake(plan_dir, draft)

        self.assertFalse(result.ok())
        self.assertIn(
            "downstream_websocket_parity intake with public_contract_gate_required must reject or defer until a public contract gate is opened",
            result.issues,
        )
        self.assertIn(
            "downstream_websocket_parity patch evidence tasks must keep publicSurfaceImpact as none",
            result.issues,
        )

    def test_rejects_downstream_patch_evidence_without_public_payload_guardrails(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            draft = runner_style_intake(
                selected_candidate="downstream_websocket_parity",
                promotion_decision="open_patch_evidence_task",
                owner_module="chat-gateway",
                changed_artifact="chat-gateway CLI/socket event-envelope parity regression",
                handoff_target="chat-gateway",
                runtime_impact="none",
                next_packet="patch scenario packet for downstream websocket parity drift",
                patch_evidence_plan="capture production-like CLI/socket evidence and compare event envelopes",
                evidence_search_plan=[
                    "inspect runner evidence JSON",
                    "event envelope comparison signal: status=drift_detected; classification=patch_owned_drift",
                ],
                validation_commands=[
                    "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/prompt-run-event-envelope-evidence-comparator.js --cli-evidence cli.json --socket-evidence socket.json --intake-output intake.json",
                ],
            )

            result = intake.validate_intake(plan_dir, draft)

        self.assertFalse(result.ok())
        self.assertIn(
            "downstream_websocket_parity patch evidence must preserve SubmitPromptRequest or prompt request shape guardrail",
            result.issues,
        )
        self.assertIn(
            "downstream_websocket_parity patch evidence must preserve public socket payload guardrail",
            result.issues,
        )

    def test_rejects_source_bound_downstream_replay_without_expected_behavior_gate(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            draft = runner_style_intake(
                selected_candidate="downstream_websocket_parity",
                promotion_decision="open_patch_evidence_task",
                owner_module="chat-gateway",
                changed_artifact="chat-gateway CLI/socket event-envelope parity regression",
                handoff_target="chat-gateway",
                runtime_impact="none",
                next_packet="patch scenario packet for downstream websocket parity drift",
                patch_evidence_plan="use source-bound shared replay evidence before selecting product behavior",
                evidence_search_plan=[
                    "inspect runner evidence JSON",
                    "event envelope comparison signal: status=drift_detected; classification=patch_owned_drift",
                    "shared replay source signal: kind=stored_event_envelope_summary; expectedBehaviorDecisionRequired=true",
                    "preserve SubmitPromptRequest and public socket payload shape while collecting patch evidence",
                ],
                validation_commands=[
                    "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/prompt-run-event-envelope-evidence-comparator.js --cli-evidence cli.json --socket-evidence socket.json --intake-output intake.json",
                ],
            )

            result = intake.validate_intake(plan_dir, draft)

        self.assertFalse(result.ok())
        self.assertIn(
            "downstream_websocket_parity source-bound replay intake must preserve expectedBehaviorDecisionGate with defer_product_patch_until_direct_or_repeated_evidence before product patch work",
            result.issues,
        )

    def test_rejects_downstream_direct_patch_evidence_without_same_scenario_and_direct_repeated_proof(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            draft = runner_style_intake(
                selected_candidate="downstream_websocket_parity",
                promotion_decision="open_patch_evidence_task",
                owner_module="chat-gateway",
                changed_artifact="chat-gateway CLI/socket event-envelope parity regression",
                handoff_target="chat-gateway",
                runtime_impact="none",
                next_packet="patch scenario packet for downstream websocket parity drift",
                patch_evidence_plan="capture production-like CLI/socket evidence and compare event envelopes",
                evidence_search_plan=[
                    "inspect runner evidence JSON",
                    "event envelope comparison signal: status=drift_detected; classification=patch_owned_drift",
                    "preserve SubmitPromptRequest and public socket payload shape while collecting patch evidence",
                ],
                validation_commands=[
                    "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/prompt-run-event-envelope-evidence-comparator.js --cli-evidence cli.json --socket-evidence socket.json --intake-output intake.json",
                ],
            )

            result = intake.validate_intake(plan_dir, draft)

        self.assertFalse(result.ok())
        self.assertIn(
            "downstream_websocket_parity patch evidence must name same scenario identity for CLI/socket comparison",
            result.issues,
        )
        self.assertIn(
            "downstream_websocket_parity patch evidence must name direct same-run or repeated-stable evidence before product parity work",
            result.issues,
        )

    def test_accepts_downstream_direct_patch_evidence_with_same_scenario_and_direct_repeated_proof(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            draft = runner_style_intake(
                selected_candidate="downstream_websocket_parity",
                promotion_decision="open_patch_evidence_task",
                owner_module="chat-gateway",
                changed_artifact="chat-gateway CLI/socket event-envelope parity regression",
                handoff_target="chat-gateway",
                runtime_impact="none",
                next_packet="patch scenario packet for downstream websocket parity drift",
                patch_evidence_plan="capture production-like CLI/socket evidence and compare event envelopes",
                evidence_search_plan=[
                    "inspect runner evidence JSON",
                    "event envelope comparison signal: status=drift_detected; classification=patch_owned_drift",
                    "same scenario identity: same provider/model/workspace and shared run id",
                    "direct same-run CLI/socket capture before product parity work",
                    "preserve SubmitPromptRequest and public socket payload shape while collecting patch evidence",
                ],
                validation_commands=[
                    "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/prompt-run-event-envelope-evidence-comparator.js --cli-evidence cli.json --socket-evidence socket.json --intake-output intake.json",
                ],
            )

            result = intake.validate_intake(plan_dir, draft)

        self.assertTrue(result.ok(), result.markdown())

    def test_accepts_source_bound_downstream_replay_with_expected_behavior_gate(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            draft = runner_style_intake(
                selected_candidate="downstream_websocket_parity",
                promotion_decision="open_patch_evidence_task",
                owner_module="chat-gateway",
                changed_artifact="chat-gateway CLI/socket event-envelope parity regression",
                handoff_target="chat-gateway",
                runtime_impact="none",
                next_packet="patch scenario packet for downstream websocket parity drift",
                patch_evidence_plan="use source-bound shared replay evidence before selecting product behavior",
                evidence_search_plan=[
                    "inspect runner evidence JSON",
                    "event envelope comparison signal: status=drift_detected; classification=patch_owned_drift",
                    "shared replay source signal: kind=stored_event_envelope_summary; expectedBehaviorDecisionRequired=true",
                    "expectedBehaviorDecisionGate: defer_product_patch_until_direct_or_repeated_evidence",
                    "preserve SubmitPromptRequest and public socket payload shape while collecting patch evidence",
                ],
                validation_commands=[
                    "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/prompt-run-event-envelope-evidence-comparator.js --cli-evidence cli.json --socket-evidence socket.json --intake-output intake.json",
                ],
            )

            result = intake.validate_intake(plan_dir, draft)

        self.assertTrue(result.ok(), result.issues)

    def test_rejects_a2a_question_without_lifecycle_hardening_controls(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            draft = runner_style_intake(
                selected_candidate="a2a_runtime_behavior",
                promotion_decision="ask_user_for_decision",
                owner_module="harness-plan-workflow",
                changed_artifact="A2A lifecycle hardening target selection",
                handoff_target="agent-runtime",
                runtime_impact="report_only",
                next_packet="targeted question for A2A lifecycle hardening decision",
                evidence_search_plan=[
                    "inspect runner evidence JSON",
                    "a2a policy evidence signal: observed=true; interruptionProjectionCount=1",
                ],
                validation_commands=[
                    "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/a2a-runtime-policy-hardening-intake.js --cli-evidence cli.json --output intake.json",
                ],
            )

            result = intake.validate_intake(plan_dir, draft)

        self.assertFalse(result.ok())
        self.assertIn(
            "a2a_runtime_behavior intake must preserve budget controls before asking for or opening lifecycle hardening",
            result.issues,
        )
        self.assertIn(
            "a2a_runtime_behavior intake must preserve tool boundary before asking for or opening lifecycle hardening",
            result.issues,
        )

    def test_rejects_a2a_hardening_proposal_without_repeated_failure(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["selectedCandidate"] = "a2a_runtime_behavior"
            filled["promotionDecision"] = "open_lifecycle_hardening_proposal"
            filled["ownerModule"] = "agent-runtime"
            filled["changedArtifact"] = "A2A lifecycle hardening proposal"
            filled["acceptanceScenario"] = (
                "lifecycle owner/root, budget controls, aggregation rule, stop condition, "
                "rollback path, and tool boundary are selected for bounded A2A delegation"
            )
            filled["perspectiveFindings"] = [
                "module_owner_reviewer selected agent-runtime lifecycle ownership",
                "runtime_policy_reviewer requires bounded A2A controls",
                "business_flow_reviewer confirmed local execution pressure",
                "synthesis_reviewer accepted lifecycle hardening proposal",
            ]
            filled["typescriptHandoffTarget"] = "agent-runtime"
            filled["moduleExecutionFlowBinding"] = (
                "collaboration policy selection -> agent-runtime lifecycle owner/root with budget, "
                "aggregation, stop condition, rollback, and tool boundary"
            )
            filled["runtimeImpact"] = "lifecycle_hardening"
            filled["nextPacket"] = "A2A lifecycle hardening proposal"

            result = intake.validate_intake(plan_dir, filled)

        self.assertFalse(result.ok())
        self.assertIn(
            "a2a_runtime_behavior lifecycle hardening proposal must preserve repeated local-execution failure evidence",
            result.issues,
        )

    def test_rejects_a2a_hardening_proposal_with_repeated_controls_but_no_local_execution_failure(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["selectedCandidate"] = "a2a_runtime_behavior"
            filled["promotionDecision"] = "open_lifecycle_hardening_proposal"
            filled["ownerModule"] = "agent-runtime"
            filled["changedArtifact"] = "A2A lifecycle hardening proposal"
            filled["acceptanceScenario"] = (
                "repeated lifecycle review selects lifecycle owner/root, budget controls, "
                "aggregation rule, stop condition, rollback path, and tool boundary for bounded A2A delegation"
            )
            filled["perspectiveFindings"] = [
                "module_owner_reviewer selected agent-runtime lifecycle ownership",
                "runtime_policy_reviewer requires bounded A2A controls",
                "business_flow_reviewer confirmed repeated lifecycle review",
                "synthesis_reviewer accepted lifecycle hardening proposal",
            ]
            filled["typescriptHandoffTarget"] = "agent-runtime"
            filled["moduleExecutionFlowBinding"] = (
                "collaboration policy selection -> agent-runtime lifecycle owner/root with budget, "
                "aggregation, stop condition, rollback, and tool boundary"
            )
            filled["runtimeImpact"] = "lifecycle_hardening"
            filled["nextPacket"] = "A2A lifecycle hardening proposal"

            result = intake.validate_intake(plan_dir, filled)

        self.assertFalse(result.ok())
        self.assertIn(
            "a2a_runtime_behavior lifecycle hardening proposal must preserve repeated local-execution failure evidence",
            result.issues,
        )

    def test_rejects_plan_loop_hardening_without_repeat_stop_evidence(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["selectedCandidate"] = "a2a_runtime_behavior"
            filled["promotionDecision"] = "open_lifecycle_hardening_proposal"
            filled["ownerModule"] = "agent-runtime"
            filled["changedArtifact"] = "A2A plan-loop composition lifecycle hardening proposal"
            filled["acceptanceScenario"] = (
                "Repeated local execution failure: docs/plan/harness packets under "
                "plan-loop composition repeatedly reopen broad discovery before a bounded decision."
            )
            filled["architectureRationale"] = (
                "Plan-loop composition needs bounded reviewer collaboration with lifecycle owner/root, "
                "budget controls, aggregation rule, stop condition, rollback path, and tool boundary."
            )
            filled["perspectiveFindings"] = [
                "business_flow_reviewer confirmed repeated local execution failure in composed harness plan loops",
                "module_owner_reviewer selected agent-runtime lifecycle ownership",
                "runtime_policy_reviewer requires budget, aggregation, stop, rollback, and tool boundary",
                "synthesis_reviewer accepted lifecycle hardening proposal",
            ]
            filled["typescriptHandoffTarget"] = "agent-runtime"
            filled["moduleExecutionFlowBinding"] = (
                "plan-loop composition request -> lifecycle owner/root -> bounded A2A reviewers "
                "with budget, aggregation, stop condition, rollback, and tool boundary"
            )
            filled["runtimeImpact"] = "lifecycle_hardening"
            filled["patchEvidencePlan"] = (
                "Open an agent-runtime lifecycle hardening proposal with worker cap, budget, "
                "aggregation, stop condition, rollback to local_phase_execution, and tool boundary."
            )
            filled["nextPacket"] = "A2A plan-loop composition lifecycle hardening proposal"

            result = intake.validate_intake(plan_dir, filled)

        self.assertFalse(result.ok())
        self.assertIn(
            "a2a_runtime_behavior plan-loop hardening proposal must preserve repeat-stop or unchanged decision-state evidence",
            result.issues,
        )

    def test_accepts_plan_loop_hardening_with_repeat_stop_evidence(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            plan_dir = write_plan_dir(Path(temp_dir))
            filled = filled_intake()
            filled["selectedCandidate"] = "a2a_runtime_behavior"
            filled["promotionDecision"] = "open_lifecycle_hardening_proposal"
            filled["ownerModule"] = "agent-runtime"
            filled["changedArtifact"] = "A2A plan-loop composition lifecycle hardening proposal"
            filled["acceptanceScenario"] = (
                "Repeated local execution failure: docs/plan/harness packets under "
                "plan-loop composition repeatedly reopen broad discovery before a bounded decision."
            )
            filled["architectureRationale"] = (
                "Plan-loop composition needs bounded reviewer collaboration with lifecycle owner/root, "
                "budget controls, aggregation rule, stop condition, rollback path, and tool boundary."
            )
            filled["evidenceSearchPlan"] = [
                "Inspect harness-next-action report repeat-stop recommendation.",
                "Inspect unchanged decision-state fingerprint over three unchanged iterations.",
                "Inspect docs/plan/harness/current loop state and completed packet records.",
            ]
            filled["perspectiveFindings"] = [
                "business_flow_reviewer confirmed repeated local execution failure in composed harness plan loops",
                "module_owner_reviewer selected agent-runtime lifecycle ownership",
                "runtime_policy_reviewer requires budget, aggregation, stop, rollback, and tool boundary",
                "budget_reviewer selected stopAfterUnchangedDecisionState=3",
                "synthesis_reviewer accepted lifecycle hardening proposal",
            ]
            filled["typescriptHandoffTarget"] = "agent-runtime"
            filled["moduleExecutionFlowBinding"] = (
                "plan-loop composition request -> lifecycle owner/root -> bounded A2A reviewers "
                "with budget, aggregation, stop condition, rollback, and tool boundary"
            )
            filled["runtimeImpact"] = "lifecycle_hardening"
            filled["patchEvidencePlan"] = (
                "Open an agent-runtime lifecycle hardening proposal with worker cap, budget, "
                "aggregation, stop condition, rollback to local_phase_execution, tool boundary, "
                "and repeat-stop evidence from the unchanged decision-state fingerprint."
            )
            filled["nextPacket"] = "A2A plan-loop composition lifecycle hardening proposal"

            result = intake.validate_intake(plan_dir, filled)

        self.assertTrue(result.ok(), result.markdown())

    def test_validates_candidate_guidance_runner_commands_against_source_paths(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            repo_root = Path(temp_dir)
            plan_dir = write_plan_dir(repo_root / "resources" / "plan" / "harness")
            write_runner_sources(repo_root)

            result = intake.validate_guidance_runner_commands(plan_dir, repo_root)

        self.assertTrue(result.ok(), result.markdown())

    def test_reports_stale_candidate_guidance_runner_source_path(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            repo_root = Path(temp_dir)
            plan_dir = write_plan_dir(repo_root / "resources" / "plan" / "harness")
            write_runner_sources(repo_root)
            (
                repo_root
                / "apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/a2a-runtime-policy-hardening-intake.ts"
            ).unlink()

            result = intake.validate_guidance_runner_commands(plan_dir, repo_root)

        self.assertFalse(result.ok())
        self.assertTrue(any(
            "a2a_runtime_behavior" in issue
            and "a2a-runtime-policy-hardening-intake.ts" in issue
            for issue in result.issues
        ))

    def test_reports_runner_source_without_required_evidence_signal(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            repo_root = Path(temp_dir)
            plan_dir = write_plan_dir(repo_root / "resources" / "plan" / "harness")
            write_runner_sources(repo_root)
            (
                repo_root
                / "apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/artifact-manifest-promotion-intake.ts"
            ).write_text("export {};\n", encoding="utf-8")

            result = intake.validate_guidance_runner_commands(plan_dir, repo_root)

        self.assertFalse(result.ok())
        self.assertTrue(any(
            "artifact_component_promotion" in issue
            and "artifact material evidence signal:" in issue
            for issue in result.issues
        ))
        self.assertTrue(any(
            "artifact_component_promotion" in issue
            and "runtime grant source evidence signal:" in issue
            for issue in result.issues
        ))

    def test_reports_artifact_runner_source_without_grant_source_evidence_signal(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            repo_root = Path(temp_dir)
            plan_dir = write_plan_dir(repo_root / "resources" / "plan" / "harness")
            write_runner_sources(repo_root)
            (
                repo_root
                / "apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/artifact-manifest-promotion-intake.ts"
            ).write_text(
                "export const signal = 'artifact material evidence signal:';\n"
                "export const guardrail = 'consumer-chain proof dynamic workflow/capability continuity beyond continuity';\n",
                encoding="utf-8",
            )

            result = intake.validate_guidance_runner_commands(plan_dir, repo_root)

        self.assertFalse(result.ok())
        self.assertTrue(any(
            "artifact_component_promotion" in issue
            and "runtime grant source evidence signal:" in issue
            for issue in result.issues
        ))

    def test_reports_artifact_runner_source_without_consumer_chain_guardrail(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            repo_root = Path(temp_dir)
            plan_dir = write_plan_dir(repo_root / "resources" / "plan" / "harness")
            write_runner_sources(repo_root)
            (
                repo_root
                / "apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/artifact-manifest-promotion-intake.ts"
            ).write_text(
                "export const signal = 'artifact material evidence signal:';\n"
                "export const grantSignal = 'runtime grant source evidence signal:';\n",
                encoding="utf-8",
            )

            result = intake.validate_guidance_runner_commands(plan_dir, repo_root)

        self.assertFalse(result.ok())
        self.assertTrue(any(
            "artifact_component_promotion" in issue
            and "consumer-chain proof guardrail" in issue
            for issue in result.issues
        ))
        self.assertTrue(any(
            "artifact_component_promotion" in issue
            and "dynamic workflow/capability continuity guardrail" in issue
            for issue in result.issues
        ))

    def test_reports_phase_runner_source_without_runtime_output_gap_guardrail(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            repo_root = Path(temp_dir)
            plan_dir = write_plan_dir(repo_root / "resources" / "plan" / "harness")
            write_runner_sources(repo_root)
            (
                repo_root
                / "apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/phase-requirement-promotion-intake.ts"
            ).write_text(
                "export const signal = 'phase requirement evidence signal:';\n",
                encoding="utf-8",
            )

            result = intake.validate_guidance_runner_commands(plan_dir, repo_root)

        self.assertFalse(result.ok())
        self.assertTrue(any(
            "runtime_phase_requirement_consumption" in issue
            and "runtime output gap guardrail" in issue
            for issue in result.issues
        ))

    def test_reports_downstream_runner_source_without_public_payload_guardrails(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            repo_root = Path(temp_dir)
            plan_dir = write_plan_dir(repo_root / "resources" / "plan" / "harness")
            write_runner_sources(repo_root)
            (
                repo_root
                / "apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/prompt-run-event-envelope-evidence-comparator.ts"
            ).write_text(
                "export const signal = 'event envelope comparison signal:';\n",
                encoding="utf-8",
            )

            result = intake.validate_guidance_runner_commands(plan_dir, repo_root)

        self.assertFalse(result.ok())
        self.assertTrue(any(
            "downstream_websocket_parity" in issue
            and "SubmitPromptRequest guardrail" in issue
            for issue in result.issues
        ))
        self.assertTrue(any(
            "downstream_websocket_parity" in issue
            and "public socket payload guardrail" in issue
            for issue in result.issues
        ))

    def test_reports_a2a_runner_source_without_lifecycle_hardening_guardrails(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            repo_root = Path(temp_dir)
            plan_dir = write_plan_dir(repo_root / "resources" / "plan" / "harness")
            write_runner_sources(repo_root)
            (
                repo_root
                / "apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/a2a-runtime-policy-hardening-intake.ts"
            ).write_text(
                "export const signal = 'a2a policy evidence signal:';\n"
                "export const boundary = 'lifecycleControlBoundary';\n",
                encoding="utf-8",
            )

            result = intake.validate_guidance_runner_commands(plan_dir, repo_root)

        self.assertFalse(result.ok())
        self.assertTrue(any(
            "a2a_runtime_behavior" in issue
            and "budget guardrail" in issue
            for issue in result.issues
        ))
        self.assertTrue(any(
            "a2a_runtime_behavior" in issue
            and "tool boundary guardrail" in issue
            for issue in result.issues
        ))

    def test_validates_listed_drafts_from_next_action_report(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            repo_root = Path(temp_dir)
            plan_dir = write_plan_dir(repo_root / "resources" / "plan" / "harness")
            draft_path = repo_root / "tmp/harness/listed/promotion-intake.json"
            draft_path.parent.mkdir(parents=True, exist_ok=True)
            draft_path.write_text(json.dumps(filled_intake(), indent=2), encoding="utf-8")
            write_decision_follow_up_with_validated_evidence(
                plan_dir,
                "tmp/harness/listed/promotion-intake.json",
            )

            result = intake.validate_listed_drafts(plan_dir, repo_root)

        self.assertTrue(result.ok(), result.markdown())

    def test_reports_missing_listed_validated_draft(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            repo_root = Path(temp_dir)
            plan_dir = write_plan_dir(repo_root / "resources" / "plan" / "harness")
            write_decision_follow_up_with_validated_evidence(
                plan_dir,
                "tmp/harness/missing/promotion-intake.json",
            )

            result = intake.validate_listed_drafts(plan_dir, repo_root)

        self.assertFalse(result.ok())
        self.assertIn(
            "listed validated draft does not exist: tmp/harness/missing/promotion-intake.json",
            result.issues,
        )


def write_plan_dir(plan_dir: Path) -> Path:
    plan_dir.mkdir(parents=True, exist_ok=True)
    (plan_dir / "harness-promotion-evidence-intake-slice.md").write_text(
        textwrap.dedent(EVIDENCE_INTAKE).lstrip(),
        encoding="utf-8",
    )
    (plan_dir / "harness-loop-phase-module-current-state.md").write_text(
        textwrap.dedent(CURRENT_STATE).lstrip(),
        encoding="utf-8",
    )
    (plan_dir / "artifact-component-behavior-target-evidence-task.md").write_text(
        textwrap.dedent(ARTIFACT_BEHAVIOR_TARGET_TASK).lstrip(),
        encoding="utf-8",
    )
    return plan_dir


def write_decision_follow_up_with_validated_evidence(plan_dir: Path, intake_draft: str) -> None:
    (plan_dir / "remaining-feature-promotion-decision-follow-up.md").write_text(
        textwrap.dedent(f"""
        # Remaining Feature Promotion Decision Follow-Up

        ## Local Evidence Review

        | Candidate | Local Evidence Inspected | Decision |
        |---|---|---|
        | `runtime_phase_requirement_consumption` | Runtime preparation evidence. | Keep patch evidence gated. |

        ## Priority Execution Order

        | Priority | Candidate | Work Type | Why This Order | Required Before Work |
        |---|---|---|---|---|
        | P1 | `runtime_phase_requirement_consumption` | Patch evidence. | First gate. | Scenario evidence. |

        ## Validated Ask-Decision Drafts

        | Priority | Intake Draft | Validated Decision | Current Meaning |
        |---|---|---|---|

        ## Validated Defer Decision Drafts

        | Priority | Intake Draft | Validated Decision | Current Meaning |
        |---|---|---|---|

        ## Validated Evidence Drafts

        | Priority | Intake Draft | Validated Decision | Current Meaning |
        |---|---|---|---|
        | P1 | `{intake_draft}` | `open_patch_evidence_task` | Listed draft must remain current-valid. |

        ## Current Loop Result

        | Field | Value |
        |---|---|
        | `loopResult` | `test_fixture` |

        ## Additional Information To Consider

        | Information | Why It Matters |
        |---|---|

        ## Immediate Targeted Decision Packet

        ### P1 Question

        ```text
        Keep patch evidence gated.
        ```

        | Required Field | P1 Minimum Answer |
        |---|---|

        ## Targeted Questions

        | Decision Area | Required Answer |
        |---|---|
        """).lstrip(),
        encoding="utf-8",
    )


def mark_artifact_gate_ready(plan_dir: Path) -> None:
    current_state = plan_dir / "harness-loop-phase-module-current-state.md"
    current_state.write_text(
        current_state.read_text(encoding="utf-8").replace(
            "| P2 | `artifact_component_promotion` | `evidence_gated` | Named artifact material plus broader behavior target beyond implemented continuity. | Draft and validate artifact intake. |",
            "| P2 | `artifact_component_promotion` | `ready_for_intake` | Artifact behavior target evidence is captured. | Open focused module-owned feature slice. |",
        ),
        encoding="utf-8",
    )


def mark_p1_ready_for_intake(plan_dir: Path) -> None:
    current_state = plan_dir / "harness-loop-phase-module-current-state.md"
    current_state.write_text(
        current_state.read_text(encoding="utf-8").replace(
            "| P1 | `runtime_phase_requirement_consumption` | `evidence_gated` | Runtime output gap evidence. | Draft and validate phase requirement intake. |",
            "| P1 | `runtime_phase_requirement_consumption` | `ready_for_intake` | Runtime output gap evidence is captured. | Open focused agent-runtime feature slice. |",
        ),
        encoding="utf-8",
    )


def mark_a2a_projection_ready(plan_dir: Path) -> None:
    current_state = plan_dir / "harness-loop-phase-module-current-state.md"
    current_state.write_text(
        current_state.read_text(encoding="utf-8").replace(
            "| P4 | `a2a_runtime_behavior` | `lifecycle_hardening_required` | repeated local-execution failure and lifecycle controls. | Draft and validate A2A hardening intake. |",
            "| P4 | `a2a_runtime_behavior` | `projection_ready` | Count-only a2a_reviewer_lifecycle CLI projection is selected. | Open focused chat-gateway projection slice. |",
        ),
        encoding="utf-8",
    )


def mark_a2a_runtime_driver_ready(plan_dir: Path) -> None:
    current_state = plan_dir / "harness-loop-phase-module-current-state.md"
    current_state.write_text(
        current_state.read_text(encoding="utf-8").replace(
            "| P4 | `a2a_runtime_behavior` | `lifecycle_hardening_required` | repeated local-execution failure and lifecycle controls. | Draft and validate A2A hardening intake. |",
            "| P4 | `a2a_runtime_behavior` | `ready_for_intake` | Worker execution preflight validates and runtime driver/root is selected. | Open focused agent-runtime driver feature slice. |",
        ),
        encoding="utf-8",
    )


def mark_a2a_driver_completed(plan_dir: Path) -> None:
    current_state = plan_dir / "harness-loop-phase-module-current-state.md"
    current_state.write_text(
        current_state.read_text(encoding="utf-8").replace(
            "| P4 | `a2a_runtime_behavior` | `lifecycle_hardening_required` | repeated local-execution failure and lifecycle controls. | Draft and validate A2A hardening intake. |",
            (
                "| P4 | `a2a_runtime_behavior` | `lifecycle_hardening_required` | "
                "`tmp/harness/a2a-reviewer-worker-execution-driver-slice/promotion-intake.json` validates "
                "and is implemented by `A2AReviewerWorkerExecutionDriver`. "
                "classification: completed_module_feature_slice. | "
                "Keep bounded local driver and require a new filled intake for stronger runtime behavior. |"
            ),
        ),
        encoding="utf-8",
    )


def a2a_runtime_driver_feature_intake() -> dict[str, object]:
    filled = filled_intake()
    filled["selectedCandidate"] = "a2a_runtime_behavior"
    filled["promotionDecision"] = "open_module_feature_slice"
    filled["ownerModule"] = "agent-runtime"
    filled["changedArtifact"] = (
        "core-domain/agent-runtime/domain/runtime-collaboration/"
        "a2a-reviewer-worker-execution-driver.ts"
    )
    filled["acceptanceScenario"] = (
        "repeated local_phase_execution failure in plan-loop composition reaches "
        "stopAfterUnchangedDecisionState=3; after A2AReviewerWorkerExecutionPreflightPolicy "
        "returns preflight_ready_report_only, a concrete runtime worker execution driver/root "
        "must run bounded reviewer workers without public payload changes or grant widening"
    )
    filled["evidenceSearchPlan"] = [
        "inspect A2AReviewerWorkerExecutionPreflightPolicy and preflight_ready_report_only",
        "inspect scheduler slots and worker budget before runtime worker execution driver work",
        "preserve model, tool, MCP, hook, rollback, aggregation, public payload, and grant boundaries",
    ]
    filled["perspectiveFindings"] = [
        "module_owner_reviewer selected agent-runtime runtime worker execution driver",
        "runtime_policy_reviewer required exact model/tool/MCP/hook invocation policy and grant boundary",
        "business_flow_reviewer accepted repeated local_phase_execution failure with stopAfterUnchangedDecisionState=3",
        "test_scope_reviewer selected a2a-reviewer-worker-execution-driver-policy.test.ts",
        "synthesis_reviewer accepted bounded feature slice after preflight",
    ]
    filled["typescriptHandoffTarget"] = "agent-runtime"
    filled["moduleExecutionFlowBinding"] = (
        "plan-loop composition -> A2AReviewerWorkerExecutionPreflightPolicy "
        "preflight_ready_report_only -> concrete runtime worker execution driver -> "
        "bounded aggregation -> rollback to local_phase_execution"
    )
    filled["typescriptTestScope"] = (
        "core-domain/agent-runtime/test/a2a-reviewer-worker-execution-driver-policy.test.ts"
    )
    filled["runtimeImpact"] = "driver_behavior"
    filled["publicSurfaceImpact"] = "none"
    filled["patchEvidencePlan"] = (
        "not_required; driver feature slice preserves preflight, repeated local execution failure, "
        "worker budget, aggregation, rollback, model/tool/MCP/hook invocation policy, public payload closure, "
        "and grant boundary"
    )
    filled["testJustification"] = "changed driver behavior is selected after validated preflight"
    filled["localEvidenceRefs"] = [
        "tmp/harness/a2a-reviewer-worker-execution-preflight-hardening/promotion-intake.json",
        "core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-worker-execution-preflight-policy.ts",
        "docs/plan/harness/harness-loop-phase-module-current-state.md",
    ]
    filled["validationCommands"] = [
        "npm --prefix core-domain/agent-runtime test -- a2a-reviewer-worker-execution-driver-policy.test.ts",
    ]
    filled["nonOwnerRules"] = [
        "chat-gateway must not expose public payload or raw reviewer detail",
        "conversation must not take route ownership",
        "agent-runtime driver must not widen model/tool/MCP/hook grants",
    ]
    filled["nextPacket"] = "agent-runtime feature slice for bounded runtime worker execution driver"
    return filled


def p1_dynamic_workflow_feature_intake() -> dict[str, object]:
    filled = filled_intake()
    filled["promotionDecision"] = "open_module_feature_slice"
    filled["changedArtifact"] = "core-domain/agent-runtime/domain/workflow-declaration/dynamic-workflow-plan.ts"
    filled["acceptanceScenario"] = (
        "runtime preparation has a runtime output gap where DynamicWorkflowPlan.architecture "
        "must carry phase workflow planning continuation fields"
    )
    filled["evidenceSearchPlan"] = [
        "inspect runtime output gap in runtime preparation",
        "runtimePreparationOutputTarget: DynamicWorkflowPlan.architecture",
        "target DynamicWorkflowPlan.architecture for dynamic workflow planning",
        "phase requirement evidence signal: observedCount=1; phaseIds=review; decisions=review_required:1; totals=findingCount:1",
        "qualitySpeedTokenTradeoff explains quality/speed/token trade-off",
        "tokenBudgetClass=medium",
        "parallelismLimit=2",
        "aggregationRule=synthesize independent reviewer outputs",
        "conflictRule=synthesis owner resolves reviewer disagreements",
        "synthesisOwner=phase_synthesis_owner",
        "workflowGenerationDecision=generate bounded parallel reviewer steps followed by synthesis",
        "runtimeBehaviorBoundary=planning_output_only",
        "antiPatternGuardrails=evidence_laundering_guardrail,parallelism_cap_required",
    ]
    filled["perspectiveFindings"] = [
        "module_owner_reviewer selected agent-runtime DynamicWorkflowPlan.architecture",
        "business_flow_reviewer confirmed the prompt-run/runtime workflow planning scenario",
        "runtime_policy_reviewer accepted runtime_preparation impact with planning_output_only boundary",
        "test_scope_reviewer selected dynamic-workflow-planning-policy.test.ts",
        "synthesis_reviewer accepted the feature slice",
    ]
    filled["typescriptTestScope"] = (
        "core-domain/agent-runtime/domain/workflow-declaration/dynamic-workflow-planning-policy.test.ts"
    )
    filled["runtimeImpact"] = "runtime_preparation"
    filled["testJustification"] = "changed DynamicWorkflowPlan.architecture continuation fields are selected by accepted phase requirement evidence"
    filled["validationCommands"] = [
        "npm --prefix core-domain/agent-runtime test -- dynamic-workflow-planning-policy.test.ts plan-dynamic-workflow-phase-requirement.test.ts",
    ]
    filled["nextPacket"] = "agent-runtime feature slice"
    return filled


def write_runner_sources(repo_root: Path) -> None:
    source_dir = repo_root / "apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli"
    source_dir.mkdir(parents=True, exist_ok=True)
    for filename, signals in (
        ("phase-requirement-promotion-intake.ts", ("phase requirement evidence signal:",)),
        (
            "artifact-manifest-promotion-intake.ts",
            ("artifact material evidence signal:", "runtime grant source evidence signal:"),
        ),
        ("prompt-run-event-envelope-evidence-comparator.ts", ("event envelope comparison signal:",)),
        (
            "a2a-runtime-policy-hardening-intake.ts",
            ("a2a policy evidence signal:", "lifecycleControlBoundary"),
        ),
    ):
        guardrail = ""
        if filename == "phase-requirement-promotion-intake.ts":
            guardrail = "export const guardrail = 'runtime output gap';\n"
        if filename == "artifact-manifest-promotion-intake.ts":
            guardrail = "export const guardrail = 'consumer-chain proof dynamic workflow/capability continuity beyond continuity';\n"
        if filename == "prompt-run-event-envelope-evidence-comparator.ts":
            guardrail = "export const guardrail = 'SubmitPromptRequest public socket payload';\n"
        if filename == "a2a-runtime-policy-hardening-intake.ts":
            guardrail = "export const guardrail = 'lifecycle budget aggregation stop rollback tool boundary';\n"
        signal_lines = "\n".join(
            f"export const signal{index} = '{signal}';"
            for index, signal in enumerate(signals)
        )
        (source_dir / filename).write_text(
            f"{signal_lines}\n{guardrail}",
            encoding="utf-8",
        )
    script_dir = repo_root / "artifacts/loop-architecture/components/harness-engineering/scripts"
    script_dir.mkdir(parents=True, exist_ok=True)
    (script_dir / "harness_promotion_evidence_intake.py").write_text("#!/usr/bin/env python3\n", encoding="utf-8")


def filled_intake() -> dict[str, object]:
    return {
        "selectedCandidate": "runtime_phase_requirement_consumption",
        "promotionDecision": "open_patch_evidence_task",
        "selectedArchitecturePattern": "fan_out_fan_in",
        "architectureRationale": "independent owner, runtime, patch, and validation review is required",
        "ownerModule": "agent-runtime",
        "changedArtifact": "runtime preparation scenario fixture",
        "acceptanceScenario": "runtime preparation lacks phase requirement evidence",
        "evidenceSearchPlan": ["inspect runtime preparation input and phase requirement snapshot"],
        "perspectiveFindings": ["module owner and runtime policy require patch evidence first"],
        "typescriptHandoffTarget": "agent-runtime",
        "moduleExecutionFlowBinding": "runtime preparation",
        "typescriptTestScope": "no product test until scenario evidence selects changed behavior",
        "localEvidenceRefs": ["core-domain/agent-runtime/application/ports/inbound/prepare-runtime-execution.ts"],
        "rejectedEvidence": ["boundary-only test"],
        "runtimeImpact": "report_only",
        "publicSurfaceImpact": "none",
        "patchEvidencePlan": "capture scenario fixture",
        "testJustification": "proven regression or changed artifact required before product test",
        "validationCommands": ["python3 artifacts/loop-architecture/components/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict"],
        "nonOwnerRules": ["chat-gateway must not invent phase requirement consumption"],
        "nextPacket": "patch scenario packet",
    }


def runner_style_intake(
    *,
    selected_candidate: str,
    promotion_decision: str,
    owner_module: str,
    changed_artifact: str,
    handoff_target: str,
    runtime_impact: str,
    next_packet: str,
    patch_evidence_plan: str = "not_required until behavior target is selected",
    evidence_search_plan: list[str] | None = None,
    rejected_evidence: list[str] | None = None,
    validation_commands: list[str] | None = None,
) -> dict[str, object]:
    return {
        "selectedCandidate": selected_candidate,
        "promotionDecision": promotion_decision,
        "selectedArchitecturePattern": "generator_validator",
        "architectureRationale": "TypeScript evidence runner generated this draft for validator review.",
        "ownerModule": owner_module,
        "changedArtifact": changed_artifact,
        "acceptanceScenario": "runner evidence selects a target question, patch task, or defer decision",
        "evidenceSearchPlan": evidence_search_plan or ["inspect runner evidence JSON", "inspect follow-up packet"],
        "perspectiveFindings": [
            "module_owner_reviewer selected the owner boundary",
            "test_scope_reviewer kept product tests tied to selected behavior",
            "synthesis_reviewer generated validator-ready intake",
        ],
        "typescriptHandoffTarget": handoff_target,
        "moduleExecutionFlowBinding": "runner evidence -> promotion intake validation",
        "typescriptTestScope": "no product test until changed behavior or proven regression is selected",
        "localEvidenceRefs": ["docs/plan/harness/harness-promotion-evidence-intake-slice.md"],
        "rejectedEvidence": rejected_evidence or ["do not treat runner evidence presence as product behavior permission"],
        "runtimeImpact": runtime_impact,
        "publicSurfaceImpact": "none",
        "patchEvidencePlan": patch_evidence_plan,
        "testJustification": "No product test is justified until selected behavior or proven regression exists.",
        "validationCommands": validation_commands or [
            "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate intake.json --plan-dir docs/plan/harness --format json",
        ],
        "nonOwnerRules": ["support tooling must not authorize product behavior"],
        "nextPacket": next_packet,
    }


EVIDENCE_INTAKE = """
    # Harness Promotion Evidence Intake Slice

    ## Evidence Intake Fields

    | Field | Purpose |
    |---|---|
    | `selectedCandidate` | One of `runtime_phase_requirement_consumption`, `artifact_component_promotion`, `downstream_websocket_parity`, or `a2a_runtime_behavior`. |
    | `promotionDecision` | `open_module_feature_slice`, `open_patch_evidence_task`, `open_lifecycle_hardening_proposal`, `support_only`, `ask_user_for_decision`, or `reject_or_defer`. |
    | `selectedArchitecturePattern` | `fan_out_fan_in`, `pipeline`, `supervisor`, `hierarchical_delegation`, or `generator_validator`. |
    | `architectureRationale` | Why the selected pattern fits. |
    | `ownerModule` | The single module that owns the next changed artifact, or `harness-plan-workflow` for another decision packet. |
    | `changedArtifact` | Type, read model, port, projection, policy, compatibility input, script, patch scenario, or artifact package to change. |
    | `acceptanceScenario` | Concrete scenario. |
    | `evidenceSearchPlan` | Source surfaces to inspect. |
    | `perspectiveFindings` | Perspective findings. |
    | `typescriptHandoffTarget` | `conversation`, `chat-gateway`, `agent-runtime`, or `not_applicable_support_only`. |
    | `moduleExecutionFlowBinding` | Existing execution flow where the TypeScript artifact is consumed. |
    | `typescriptTestScope` | Focused TypeScript tests or no-test reason. |
    | `localEvidenceRefs` | Source files or packet docs. |
    | `rejectedEvidence` | Evidence that must not drive implementation. |
    | `runtimeImpact` | `none`, `report_only`, `runtime_preparation`, `driver_behavior`, or `lifecycle_hardening`. |
    | `publicSurfaceImpact` | `none`, `diagnostic_only`, or `public_contract_gate_required`. |
    | `patchEvidencePlan` | Scenario command, fixture, live capture, or explicit `not_required` decision. |
    | `testJustification` | Changed behavior or proven regression. |
    | `validationCommands` | Focused commands. |
    | `nonOwnerRules` | What adjacent modules must not implement. |
    | `nextPacket` | Feature slice, patch scenario, hardening proposal, support packet, or targeted user question. |

    ## Conditional Candidate Evidence

    | Conditional Evidence | Applies When | Where To Record | Required Meaning |
    |---|---|---|---|
    | `selectedAgentGrantBoundary` | `artifact_component_promotion` selects `tool grant policy`. | `moduleExecutionFlowBinding`, `evidenceSearchPlan`, `perspectiveFindings`, `rejectedEvidence`, and `nonOwnerRules`. | Bind the question to the selected-agent capability/grant path. |
    | `chatGatewayArtifactTargetBoundary` | `artifact_component_promotion` selects `artifact readiness` or `routing-context mediation`. | `changedArtifact`, `moduleExecutionFlowBinding`, `acceptanceScenario`, `evidenceSearchPlan`, `perspectiveFindings`, and `nonOwnerRules`. | Name readiness/routing context boundary and route-meaning guardrail. |
    | `expectedBehaviorDecisionGate` | `downstream_websocket_parity` uses source-bound replay. | `evidenceSearchPlan`, `perspectiveFindings`, `patchEvidencePlan`, or `nextPacket`. | Preserve defer gate before product parity work. |
    | `directDownstreamParityEvidence` | `downstream_websocket_parity` is considered for product parity work. | `evidenceSearchPlan`, `patchEvidencePlan`, `perspectiveFindings`, `localEvidenceRefs`, and `nextPacket`. | Name same scenario identity and direct/repeated evidence. |
    | `runtimePreparationOutputTarget` | `runtime_phase_requirement_consumption` asks which output phase requirement material should affect. | `moduleExecutionFlowBinding`, `evidenceSearchPlan`, `perspectiveFindings`, or `nextPacket`. | Name the exact runtime preparation output. |
    | `lifecycleControlBoundary` | `a2a_runtime_behavior` asks for lifecycle hardening. | `architectureRationale`, `perspectiveFindings`, `nonOwnerRules`, or `nextPacket`. | Preserve lifecycle controls before hardening. |
"""

CURRENT_STATE = """
    # Harness Loop Phase Module Current State

    ## Selected Next Work

    ### Priority Gate Status

    | Priority | Candidate | Gate Status | Missing Evidence | Next Evidence Action |
    |---|---|---|---|---|
    | P1 | `runtime_phase_requirement_consumption` | `evidence_gated` | Runtime output gap evidence. | Draft and validate phase requirement intake. |
    | P2 | `artifact_component_promotion` | `evidence_gated` | Named artifact material plus broader behavior target beyond implemented continuity. | Draft and validate artifact intake. |
    | P3 | `downstream_websocket_parity` | `patch_evidence_required` | Production-like socket and CLI evidence. | Compare websocket parity evidence. |
    | P4 | `a2a_runtime_behavior` | `lifecycle_hardening_required` | repeated local-execution failure and lifecycle controls. | Draft and validate A2A hardening intake. |
"""

ARTIFACT_BEHAVIOR_TARGET_TASK = """
    # Artifact Component Behavior Target Evidence Task

    ## Purpose

    Purpose.

    ## Target To TypeScript Handoff Matrix

    | Behavior Target | Owner | Candidate TypeScript Artifact | Execution Flow Binding | Evidence Still Needed | Validation Direction |
    |---|---|---|---|---|---|
    | `keep implemented dynamic workflow/capability continuity` | none for new product code | continuity slice | gateway candidate projection -> agent-runtime planning material | No new evidence needed. | Existing continuity tests only. |
    | `planning-decision behavior beyond continuity` | `agent-runtime` | `core-domain/agent-runtime/application/dynamic-workflow-planning.ts` | `planningCandidates()` -> dynamic workflow planning decision | Changed planning decision beyond ref preservation. | Focused planning test. |
    | `runtime preparation behavior` | `agent-runtime` | `core-domain/agent-runtime/domain/runtime-preparation/runtime-preparation.ts` | runtime preparation input -> package readiness | Advisory-vs-runtime policy decision. | Focused runtime-preparation test. |
    | `tool grant policy` | `agent-runtime` | `core-domain/agent-runtime/domain/execution-configuration/grant-preparation.ts` | selected `agent.skillRefs` -> runtime `skillLoads` -> `skill` grant sources | Approval or denial behavior. | Focused grant policy test. |
    | `hook loading boundary` | `agent-runtime` | `core-domain/agent-runtime/domain/decision-gate/policy-hook-dispatch.ts` | assistant hook refs -> policy dispatch | Hook evidence and timing. | Focused hook dispatch test. |
    | `driver-facing diagnostics` | `agent-runtime` | `core-domain/agent-runtime/application/runtime-preparation-trace-projector.ts` | runtime preparation trace -> diagnostic | Missing diagnostic field. | Focused trace test. |
    | `artifact readiness` | `chat-gateway` | `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/runtime/prompt-run-runtime-access-readiness.ts` | prompt-run readiness -> settlement | Readiness gap. | Focused readiness test. |
    | `routing-context mediation` | `chat-gateway` | `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/route/prompt-route-context.ts` | conversation route meaning -> gateway route context | Routing source and projection consumer. | Focused route context test. |
    | `keep manifest diagnostic/report-only` | none for new product code | diagnostic slices | runtime manifest diagnostic -> intake classification | No new behavior evidence. | Document/checker only. |
"""


if __name__ == "__main__":
    unittest.main()
