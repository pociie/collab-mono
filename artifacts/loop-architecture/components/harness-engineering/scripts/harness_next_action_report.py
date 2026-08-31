#!/usr/bin/env python3
"""Print the next harness feature-promotion action from planning docs.

This report is support tooling only. It summarizes plan documents and does not
authorize product code, tests, runtime behavior, or public contract changes.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from dataclasses import dataclass
from pathlib import Path

from check_harness_plan_packets import (
    DEFAULT_PLAN_DIR,
    evidence_task_files,
    evidence_task_packet_fields,
    markdown_table_rows,
    packet_files,
    read,
    responsibility_packet_fields,
    section_between_headings,
)
from harness_evidence_signal_policy import EVIDENCE_SIGNALS_BY_RUNNER
from harness_priority_gate_policy import (
    SUPPORT_ACTIVATION_ENVIRONMENTS,
    SUPPORT_ENFORCEMENT_MODES,
    SupportEnforcementConfigurationError,
    SupportGateEvaluation,
    allowed_promotion_decisions,
    evaluate_support_gate,
    resolve_support_enforcement,
)


CURRENT_STATE_FILE = "harness-loop-phase-module-current-state.md"
DECISION_FOLLOW_UP_FILE = "remaining-feature-promotion-decision-follow-up.md"
EVIDENCE_INTAKE_FILE = "harness-promotion-evidence-intake-slice.md"
ARTIFACT_BEHAVIOR_TARGET_TASK_FILE = "artifact-component-behavior-target-evidence-task.md"
GUARDRAIL = (
    "Fast feature development mode may open product code only when the live board marks "
    "one candidate as ready_for_intake or projection_ready. Do not open product code or product tests outside those gates "
    "until one selected option names owner, changed TypeScript artifact, TypeScript handoff "
    "target, execution flow binding, acceptance scenario, runtime/public impact, and validation."
)
SUPPORT_SIMULATION_WARNING = (
    "This is a Harness support-lane simulation only. It does not itself select "
    "product work or evaluate or authorize runtime filesystem, tool, hook, "
    "grant, provider, network, or external-action behavior."
)
GUIDANCE_COMMAND = (
    "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py "
    "guide all --plan-dir docs/plan/harness --format markdown"
)
SCHEMA_COMMAND = (
    "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py "
    "schema --plan-dir docs/plan/harness"
)
TEMPLATE_COMMAND = (
    "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py "
    "template runtime_phase_requirement_consumption --plan-dir docs/plan/harness"
)
ARTIFACT_BEHAVIOR_TARGET_TEMPLATE_COMMAND = (
    "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py "
    "template artifact_component_promotion --plan-dir docs/plan/harness"
)
ARTIFACT_BEHAVIOR_TARGET_SELECTED_TEMPLATE_COMMAND = (
    "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py "
    "template artifact_component_promotion --behavior-target \"<target>\" "
    "--plan-dir docs/plan/harness"
)
ARTIFACT_BEHAVIOR_TARGET_BARE_TEMPLATE_COMMAND = (
    "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py "
    "template artifact_component_promotion --bare --plan-dir docs/plan/harness"
)
VALIDATE_COMMAND = (
    "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py "
    "validate filled-intake.json --plan-dir docs/plan/harness --format json"
)
VALIDATE_RUNNERS_COMMAND = (
    "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py "
    "validate-runners --plan-dir docs/plan/harness --format json"
)
VALIDATE_LISTED_DRAFTS_COMMAND = (
    "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py "
    "validate-listed-drafts --plan-dir docs/plan/harness --format json"
)
BUILD_CHAT_GATEWAY_COMMAND = "npm --prefix apps/components/generic-sub-domain/chat-gateway run build"
RUNTIME_PHASE_REQUIREMENT_INTAKE_COMMAND = (
    "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/"
    "phase-requirement-promotion-intake.js "
    "--cli-evidence tmp/harness/runtime-phase-requirement/cli-evidence.json "
    "--output tmp/harness/runtime-phase-requirement/promotion-intake.json"
)
RUNTIME_PHASE_REQUIREMENT_VALIDATE_COMMAND = (
    "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py "
    "validate tmp/harness/runtime-phase-requirement/promotion-intake.json "
    "--plan-dir docs/plan/harness --format json"
)
RUNTIME_PHASE_REQUIREMENT_CLI_CAPTURE_COMMAND = (
    "npm --prefix apps/components/generic-sub-domain/chat-gateway run cli -- "
    "--content \"<scenario prompt>\" "
    "--provider \"<provider-id>\" "
    "--model \"<model-id>\" "
    "--workspace \"<workspace path>\" "
    "--scenario \"<scenario-id>\" "
    "--patch-run-id \"<run-id>\" "
    "--plan docs/plan/harness/runtime-phase-requirement-output-gap-evidence-task.md "
    "--evidence-json tmp/harness/runtime-phase-requirement/cli-evidence.json "
    "--json"
)
ARTIFACT_MANIFEST_PROMOTION_INTAKE_COMMAND = (
    "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/"
    "artifact-manifest-promotion-intake.js "
    "--cli-evidence tmp/harness/artifact-component/cli-evidence.json "
    "--material skill_packages "
    "--output tmp/harness/artifact-component/promotion-intake.json"
)
ARTIFACT_MANIFEST_PROMOTION_VALIDATE_COMMAND = (
    "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py "
    "validate tmp/harness/artifact-component/promotion-intake.json "
    "--plan-dir docs/plan/harness --format json"
)
ARTIFACT_MANIFEST_CLI_CAPTURE_COMMAND = (
    "npm --prefix apps/components/generic-sub-domain/chat-gateway run cli -- "
    "--content \"<scenario prompt>\" "
    "--provider \"<provider-id>\" "
    "--model \"<model-id>\" "
    "--workspace \"<workspace path with approved artifact material>\" "
    "--scenario \"<scenario-id>\" "
    "--patch-run-id \"<run-id>\" "
    "--plan docs/plan/harness/artifact-component-behavior-target-evidence-task.md "
    "--evidence-json tmp/harness/artifact-component/cli-evidence.json "
    "--json"
)
DOWNSTREAM_WEBSOCKET_PARITY_COMPARE_COMMAND = (
    "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/"
    "prompt-run-event-envelope-evidence-comparator.js "
    "--cli-evidence tmp/harness/downstream-websocket-parity/cli-evidence.json "
    "--socket-evidence tmp/harness/downstream-websocket-parity/socket-evidence.json "
    "--output tmp/harness/downstream-websocket-parity/comparison.json "
    "--intake-output tmp/harness/downstream-websocket-parity/promotion-intake.json"
)
DOWNSTREAM_WEBSOCKET_PARITY_SHARED_REPLAY_COMMAND = (
    "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/"
    "prompt-run-shared-replay-evidence.js "
    "--fixture tmp/harness/p3-shared-replay/fixture.json "
    "--output-dir tmp/harness/p3-shared-replay/out"
)
DOWNSTREAM_WEBSOCKET_PARITY_LIVE_DERIVED_SHARED_REPLAY_COMMAND = (
    "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/"
    "prompt-run-shared-replay-evidence.js "
    "--cli-evidence tmp/harness/live-p3-codex-parity/cli-evidence.json "
    "--socket-evidence tmp/harness/live-p3-codex-parity/socket-evidence.json "
    "--run-id shared-replay-from-live-p3-codex "
    "--output-dir tmp/harness/p3-live-derived-shared-replay/out"
)
DOWNSTREAM_WEBSOCKET_PARITY_SHARED_REPLAY_VALIDATE_COMMAND = (
    "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py "
    "validate tmp/harness/p3-shared-replay/out/promotion-intake.json "
    "--plan-dir docs/plan/harness --format json"
)
DOWNSTREAM_WEBSOCKET_PARITY_LIVE_DERIVED_SHARED_REPLAY_VALIDATE_COMMAND = (
    "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py "
    "validate tmp/harness/p3-live-derived-shared-replay/out/promotion-intake.json "
    "--plan-dir docs/plan/harness --format json"
)
DOWNSTREAM_WEBSOCKET_PARITY_SOCKET_CAPTURE_COMMAND = (
    "node apps/components/generic-sub-domain/chat-gateway/dist/socket-evidence-cli.js "
    "--content \"<scenario prompt>\" "
    "--provider \"<provider-id>\" "
    "--model \"<model-id>\" "
    "--workspace \"<workspace path>\" "
    "--scenario \"<scenario-id>\" "
    "--patch-run-id \"<run-id>-socket\" "
    "--plan docs/plan/harness/downstream-websocket-parity-production-evidence-task.md "
    "--evidence-json tmp/harness/downstream-websocket-parity/socket-evidence.json "
    "--json"
)
DOWNSTREAM_WEBSOCKET_PARITY_CLI_CAPTURE_COMMAND = (
    "npm --prefix apps/components/generic-sub-domain/chat-gateway run cli -- "
    "--content \"<scenario prompt>\" "
    "--provider \"<provider-id>\" "
    "--model \"<model-id>\" "
    "--workspace \"<workspace path>\" "
    "--scenario \"<scenario-id>\" "
    "--patch-run-id \"<run-id>-cli\" "
    "--plan docs/plan/harness/downstream-websocket-parity-production-evidence-task.md "
    "--evidence-json tmp/harness/downstream-websocket-parity/cli-evidence.json "
    "--json"
)
DOWNSTREAM_WEBSOCKET_PARITY_VALIDATE_COMMAND = (
    "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py "
    "validate tmp/harness/downstream-websocket-parity/promotion-intake.json "
    "--plan-dir docs/plan/harness --format json"
)
A2A_RUNTIME_POLICY_HARDENING_INTAKE_COMMAND = (
    "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/"
    "a2a-runtime-policy-hardening-intake.js "
    "--cli-evidence tmp/harness/a2a/cli-evidence.json "
    "--output tmp/harness/a2a/promotion-intake.json"
)
A2A_RUNTIME_POLICY_HARDENING_VALIDATE_COMMAND = (
    "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py "
    "validate tmp/harness/a2a/promotion-intake.json "
    "--plan-dir docs/plan/harness --format json"
)
A2A_RUNTIME_POLICY_CLI_CAPTURE_COMMAND = (
    "npm --prefix apps/components/generic-sub-domain/chat-gateway run cli -- "
    "--content \"<scenario prompt>\" "
    "--provider \"<provider-id>\" "
    "--model \"<model-id>\" "
    "--workspace \"<workspace path>\" "
    "--scenario \"<scenario-id>\" "
    "--patch-run-id \"<run-id>\" "
    "--plan docs/plan/harness/a2a-runtime-lifecycle-hardening-evidence-task.md "
    "--evidence-json tmp/harness/a2a/cli-evidence.json "
    "--json"
)

DECISION_OPTIONS_BY_CANDIDATE: tuple[tuple[str, tuple[str, ...]], ...] = (
    (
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
    ),
    (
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
    ),
    (
        "downstream_websocket_parity",
        (
            "honor expectedBehaviorDecisionGate before product patch",
            "capture superseding production-like CLI/socket evidence",
            "repeat stable live capture",
            "defer patch drift fix",
        ),
    ),
    (
        "a2a_runtime_behavior",
        (
            "collect repeated local-execution failure or insufficiency evidence",
            "define lifecycle owner/root",
            "define budget/aggregation/stop/rollback/tool-boundary controls",
            "select stronger model/tool/MCP/hook/public/grant behavior after bounded driver",
            "keep bounded local worker execution driver",
            "keep local_phase_execution",
        ),
    ),
)

P2_BEHAVIOR_TARGET_READINESS_BY_TARGET: dict[str, tuple[str, str, str]] = {
    "keep implemented dynamic workflow/capability continuity": (
        "implemented_report_only",
        "Current implemented continuity result; no new product code is justified unless continuity regresses.",
        "Use existing continuity tests and keep broader P2 behavior closed.",
    ),
    "planning-decision behavior beyond continuity": (
        "implemented_planning_only",
        "Canonical loop-architecture skill packages now influence dynamic workflow planning through DynamicWorkflowPlan.skillPackagePlanning.",
        "Use existing planning tests and keep broader P2 behavior closed unless a new scenario selects a different target.",
    ),
    "runtime preparation behavior": (
        "implemented_runtime_preparation_review_required",
        "RuntimePackageReadiness preserves advisory skill package readiness conditions, PreparationPackageDecision preserves canonical loop-operation package evidence as structured policyInputs, and readiness_review_required policyInputs now produce review-required package decisions.",
        "Use existing runtime-preparation tests; open a new runtime preparation target only for stronger behavior beyond review-required package decisions.",
    ),
    "tool grant policy": (
        "implemented_selected_agent_grant_narrowing",
        "selected-agent boundary is implemented: selected-agent skillRefs now narrow skill grant preparation through Artifact Selected-Agent Grant Policy Slice; stronger grant behavior still needs a new scenario.",
        "Use existing execution-configuration tests for selected agent skillRefs grant narrowing; open a new tool grant target only for behavior beyond selected-agent skill grant narrowing.",
    ),
    "hook loading boundary": (
        "requires_hook_evidence",
        "Missing assistant hook evidence, load timing, default decision, policy boundary, and rollback.",
        "Capture actual assistant hook material before proposing hook loading behavior.",
    ),
    "driver-facing diagnostics": (
        "implemented_count_only",
        "Count-only internal driver diagnostics are implemented; ref-valued, grant, hook, policy, lifecycle, or public diagnostics still require a new target decision.",
        "Use existing driver/gateway handoff tests for count-only diagnostics; open a new target only for stronger diagnostic behavior.",
    ),
    "artifact readiness": (
        "implemented_internal_readiness_summary",
        "Internal gateway artifact-readiness summary is implemented for the selected skill_packages scenario; stronger readiness behavior still needs a new target-specific scenario.",
        "Use existing readiness summary tests and do not reopen the completed filled intake without a new readiness gap, consumer flow, conflict rule, acceptance scenario, and validation.",
    ),
    "routing-context mediation": (
        "requires_gateway_route_boundary",
        "Missing routing context source, projection consumer, and route-meaning guardrail.",
        "Keep conversation as route-meaning owner and public payload changes closed.",
    ),
    "keep manifest diagnostic/report-only": (
        "report_only_safe_option",
        "Safe diagnostic-only result when no behavior target is selected.",
        "Use document/checker/validator tests only; do not add product tests unless diagnostics change.",
    ),
}


@dataclass(frozen=True)
class NextActionReport:
    work_item: dict[str, str]
    candidate_decisions: tuple[tuple[str, str], ...]
    priority_order: tuple[tuple[str, str, str, str, str], ...]
    priority_gate_status: tuple[tuple[str, str, str, str, str], ...]
    validated_ask_decision_drafts: tuple[tuple[str, str, str, str], ...]
    validated_defer_decision_drafts: tuple[tuple[str, str, str, str], ...]
    validated_evidence_drafts: tuple[tuple[str, str, str, str], ...]
    current_loop_result: dict[str, str]
    active_evidence_tasks: tuple[dict[str, str], ...]
    active_decision_packets: tuple[dict[str, object], ...]
    additional_considerations: tuple[tuple[str, str], ...]
    decision_options: tuple[tuple[str, tuple[str, ...]], ...]
    immediate_targeted_decisions: tuple[dict[str, object], ...]
    targeted_questions: tuple[tuple[str, str], ...]
    evidence_intake_fields: tuple[tuple[str, str], ...]
    conditional_candidate_evidence: tuple[tuple[str, str, str, str], ...]
    p2_behavior_target_handoffs: tuple[dict[str, str], ...]

    def support_gate_evaluations(
        self,
        enforcement_mode: str,
        activation_environment: str | None,
    ) -> tuple[SupportGateEvaluation, ...]:
        return tuple(
            evaluate_support_gate(
                candidate,
                gate_status,
                enforcement_mode,
                activation_environment,
            )
            for _, candidate, gate_status, _, _ in self.priority_gate_status
        )

    def mode_aware_decision_gate_summary(
        self,
        enforcement_mode: str,
        activation_environment: str | None,
    ) -> dict[str, object]:
        summary = self.decision_gate_summary()
        evaluations = self.support_gate_evaluations(
            enforcement_mode,
            activation_environment,
        )
        feature_allowed = any(
            "open_module_feature_slice" in evaluation.effective_decisions
            for evaluation in evaluations
        )
        summary["productCodeAllowed"] = feature_allowed
        summary["reason"] = (
            "At least one priority gate effectively allows open_module_feature_slice "
            "in this support enforcement evaluation."
            if feature_allowed
            else "No priority gate effectively allows open_module_feature_slice "
            "in this support enforcement evaluation."
        )
        summary["guardrail"] = (
            "Effective decisions remain bounded by candidate-static promotion lanes "
            "and every intake safety/owner validator. "
            + SUPPORT_SIMULATION_WARNING
        )
        if feature_allowed:
            summary["nextDecision"] = {
                "title": "Effective Support Lane Available",
                "question": (
                    "Select one candidate-static promotion lane and validate its full "
                    "owner, artifact, flow, scenario, impact, safety, and test packet; "
                    "this support result is not runtime authority."
                ),
            }
        if evaluations:
            first_gate = dict(summary.get("firstGate", {}))
            first_evaluation = evaluations[0]
            first_gate.update({
                "evidenceState": first_evaluation.evidence_state,
                "enforcementMode": first_evaluation.enforcement_mode,
                "activationEnvironment": first_evaluation.activation_environment,
                "evaluatedPromotionDecisions": list(first_evaluation.evaluated_decisions),
                "effectivePromotionDecisions": list(first_evaluation.effective_decisions),
                "wouldBlock": first_evaluation.would_block,
                "runtimeStatus": first_evaluation.runtime_status,
            })
            summary["firstGate"] = first_gate
        return summary

    def p2_behavior_target_readiness(self) -> tuple[dict[str, str], ...]:
        readiness: list[dict[str, str]] = []
        for handoff in self.p2_behavior_target_handoffs:
            target = handoff.get("behaviorTarget", "")
            status, missing, next_action = P2_BEHAVIOR_TARGET_READINESS_BY_TARGET.get(
                target,
                (
                    "requires_behavior_decision",
                    "Missing target-specific evidence and owner alignment.",
                    "Name owner, changed TypeScript artifact, execution flow, conflict rule, impact, scenario, and validation.",
                ),
            )
            readiness.append({
                "behaviorTarget": target,
                "owner": handoff.get("owner", ""),
                "status": status,
                "missingEvidence": missing,
                "nextAction": next_action,
            })
        return tuple(readiness)

    def decision_gate_summary(self) -> dict[str, object]:
        feature_allowed = any(
            "open_module_feature_slice" in allowed_promotion_decisions(gate_status)
            for _, _, gate_status, _, _ in self.priority_gate_status
        )
        first_gate = self.priority_gate_status[0] if self.priority_gate_status else None
        first_decision = self.next_immediate_decision()
        next_decision_title = str(first_decision.get("title", "not recorded"))
        next_decision_question = str(first_decision.get("question", "not recorded"))

        return {
            "productCodeAllowed": feature_allowed,
            "reason": (
                "At least one priority gate allows open_module_feature_slice."
                if feature_allowed
                else "No priority gate currently allows open_module_feature_slice."
            ),
            "firstGate": (
                {
                    "priority": first_gate[0],
                    "candidate": first_gate[1],
                    "gateStatus": first_gate[2],
                    "allowedPromotionDecisions": list(allowed_promotion_decisions(first_gate[2])),
                }
                if first_gate
                else {}
            ),
            "nextDecision": {
                "title": next_decision_title,
                "question": next_decision_question,
            },
            "availableDeferDecision": self.available_defer_decision(),
            "guardrail": GUARDRAIL,
        }

    def needs_new_evidence_delta_before_next_decision(self) -> bool:
        return (
            not self.validated_ask_decision_drafts
            and not self.active_decision_packets
            and not self.active_evidence_tasks
        )

    def new_evidence_required_decision(self) -> dict[str, str]:
        return {
            "title": "New Evidence Required",
            "question": (
                "No active decision packet or current ask-decision draft remains. "
                "Select a different P2 target or new scenario, choose a concrete P3/P4 evidence lane, "
                "or keep the validated safe defer; do not reopen completed P2 artifact-readiness, "
                "planning, diagnostics, runtime-preparation condition, runtime-preparation policy input, "
                "review-required package decisions, selected-agent grant narrowing, continuity work, P4 worker-budget "
                "stops, or P4 rollback stops without a new filled intake."
            ),
        }

    def active_evidence_task_decision(self) -> dict[str, str]:
        if not self.active_evidence_tasks:
            return {}
        task = self.active_evidence_tasks[0]
        title = f"Active Evidence Task: {task.get('selectedCandidate', 'not recorded')}"
        product_code_status = (
            "A gate-compatible feature slice is currently allowed; continue only with the named owner, artifact, flow, scenario, impact, and validation."
            if any(
                "open_module_feature_slice" in allowed_promotion_decisions(gate_status)
                for _, _, gate_status, _, _ in self.priority_gate_status
            )
            else "Product code remains closed until the generated intake validates a gate-compatible next packet."
        )
        question = (
            f"Continue `{task.get('document', 'not recorded')}` as patch evidence. "
            f"Acceptance scenario: {task.get('acceptanceScenario', 'not recorded')} "
            f"Patch evidence plan: {task.get('patchEvidencePlan', 'not recorded')} "
            f"{product_code_status}"
        )
        return {"title": title, "question": question}

    def available_defer_decision(self) -> dict[str, str]:
        if not self.validated_defer_decision_drafts:
            return {}
        priority, intake_draft, validated_decision, current_meaning = self.validated_defer_decision_drafts[0]
        return {
            "priority": priority,
            "intakeDraft": intake_draft,
            "validatedDecision": validated_decision,
            "currentMeaning": current_meaning,
            "validateCommand": validated_draft_validate_command(intake_draft),
        }

    def current_safe_defer_decisions(self) -> tuple[dict[str, str], ...]:
        return tuple(
            {
                "priority": priority,
                "intakeDraft": intake_draft,
                "validatedDecision": validated_decision,
                "currentMeaning": current_meaning,
                "validateCommand": validated_draft_validate_command(intake_draft),
            }
            for priority, intake_draft, validated_decision, current_meaning
            in self.validated_defer_decision_drafts
        )

    def decision_state_fingerprint(
        self,
        summary: dict[str, object] | None = None,
    ) -> dict[str, object]:
        effective_summary = summary if summary is not None else self.decision_gate_summary()
        tracked_state = {
            "productCodeAllowed": effective_summary.get("productCodeAllowed", False),
            "firstGate": effective_summary.get("firstGate", {}),
            "nextDecision": effective_summary.get("nextDecision", {}),
            "availableDeferDecision": effective_summary.get("availableDeferDecision", {}),
            "currentSafeDeferDecisions": [
                dict(decision)
                for decision in self.current_safe_defer_decisions()
            ],
            "p2BehaviorTargetReadiness": [dict(row) for row in self.p2_behavior_target_readiness()],
            "validatedAskDecisionDrafts": [
                {
                    "priority": priority,
                    "intakeDraft": intake_draft,
                    "validatedDecision": validated_decision,
                }
                for priority, intake_draft, validated_decision, _ in self.validated_ask_decision_drafts
            ],
            "validatedDeferDecisionDrafts": [
                {
                    "priority": priority,
                    "intakeDraft": intake_draft,
                    "validatedDecision": validated_decision,
                }
                for priority, intake_draft, validated_decision, _ in self.validated_defer_decision_drafts
            ],
            "currentLoopResult": dict(self.current_loop_result),
            "activeDecisionPackets": [
                {
                    "document": str(packet.get("document", "")),
                    "featureSliceId": str(packet.get("featureSliceId", "")),
                    "decisionQuestion": str(packet.get("decisionQuestion", "")),
                    "nextAction": str(packet.get("nextAction", "")),
                }
                for packet in self.active_decision_packets
            ],
        }
        encoded = json.dumps(tracked_state, sort_keys=True, ensure_ascii=True).encode("utf-8")
        return {
            "hash": hashlib.sha256(encoded).hexdigest()[:16],
            "trackedFields": tuple(tracked_state.keys()),
            "state": tracked_state,
        }

    def repeat_stop_recommendation(
        self,
        summary: dict[str, object] | None = None,
        mode_aware: bool = False,
    ) -> dict[str, object]:
        effective_summary = summary if summary is not None else self.decision_gate_summary()
        product_code_allowed = bool(effective_summary.get("productCodeAllowed", False))
        defer_decision = effective_summary.get("availableDeferDecision", {})
        next_decision = effective_summary.get("nextDecision", {})
        loop_result = self.current_loop_result
        selected_work_item_result = self.selected_work_item_result()

        if product_code_allowed:
            return {
                "stopBroadDiscovery": True,
                "recommendedResult": (
                    "support_lane_effectively_open_feature_not_selected"
                    if mode_aware
                    else "opened_module_feature_slice"
                ),
                "reason": (
                    "Candidate-static support lanes are available, but product work is "
                    "not selected. An explicit campaign capability or named feature "
                    "selection remains required before dispatch."
                    if mode_aware
                    else "A priority gate allows product code; continue only with the "
                    "named owner, artifact, flow, scenario, impact, conflict rule, "
                    "and validation."
                ),
                "newEvidenceDeltaRequired": False,
            }

        if selected_work_item_result:
            return {
                "stopBroadDiscovery": True,
                "recommendedResult": selected_work_item_result["result"],
                "reason": selected_work_item_result["reason"],
                "workItem": dict(self.work_item),
                "fallbackResult": "accepted_safe_defer",
                "newEvidenceDeltaRequired": False,
            }

        if self.active_evidence_tasks:
            return {
                "stopBroadDiscovery": True,
                "recommendedResult": "opened_patch_evidence_task",
                "reason": "A concrete evidence task is selected; continue the named patch evidence workflow instead of repeating broad discovery or reopening completed P2 work.",
                "activeEvidenceTask": dict(self.active_evidence_tasks[0]),
                "fallbackResult": "asked_targeted_question",
                "fallbackQuestion": next_decision,
                "newEvidenceDeltaRequired": False,
            }

        if (
            loop_result.get("loopResult") == "accepted_safe_defer"
            and isinstance(defer_decision, dict)
            and defer_decision
            and loop_result.get("safeDeferDraft") == defer_decision.get("intakeDraft")
        ):
            return {
                "stopBroadDiscovery": True,
                "recommendedResult": "validated_existing_draft",
                "reason": "The safe defer decision is already recorded as the current loop result; do not accept it again or repeat broad discovery.",
                "currentLoopResult": dict(loop_result),
                "fallbackResult": "asked_targeted_question",
                "fallbackQuestion": next_decision,
                "newEvidenceDeltaRequired": True,
            }

        if isinstance(defer_decision, dict) and defer_decision:
            return {
                "stopBroadDiscovery": True,
                "recommendedResult": "accepted_safe_defer",
                "reason": "Product code is closed and a validator-accepted safe defer decision is available for the active gate.",
                "safeDeferDraft": defer_decision.get("intakeDraft", ""),
                "fallbackResult": "asked_targeted_question",
                "fallbackQuestion": next_decision,
                "newEvidenceDeltaRequired": True,
            }

        if next_decision:
            return {
                "stopBroadDiscovery": True,
                "recommendedResult": "asked_targeted_question",
                "reason": "Product code is closed and the next decision must be answered before another implementation or broad audit.",
                "fallbackQuestion": next_decision,
                "newEvidenceDeltaRequired": True,
            }

        return {
            "stopBroadDiscovery": True,
            "recommendedResult": "rejected_repeated_no_progress",
            "reason": "No product gate, defer draft, or targeted decision changed the state; do not repeat broad discovery.",
            "newEvidenceDeltaRequired": True,
        }

    def next_immediate_decision(self) -> dict[str, object]:
        selected_work_item_result = self.selected_work_item_result()
        if selected_work_item_result:
            return {
                "title": "Selected Work Item Result Recorded",
                "question": selected_work_item_result["question"],
            }

        if self.needs_new_evidence_delta_before_next_decision():
            return self.new_evidence_required_decision()

        if self.active_evidence_tasks:
            return self.active_evidence_task_decision()

        if not self.immediate_targeted_decisions:
            return {}

        first_gate = self.priority_gate_status[0] if self.priority_gate_status else None
        if first_gate:
            _, candidate, _, _, next_action = first_gate
            if (
                candidate == "runtime_phase_requirement_consumption"
                and re.search(r"\b(move|continue)\s+to\s+P2\b", next_action, re.IGNORECASE)
            ):
                for decision in self.immediate_targeted_decisions:
                    if str(decision.get("title", "")).startswith("P2"):
                        return decision

        return self.immediate_targeted_decisions[0]

    def selected_work_item_result(self) -> dict[str, str]:
        current_result = strip_code(self.work_item.get("currentResult", ""))
        selected_results = {
            "validated_existing_rollback_stop": (
                "The live board records the selected P4 rollback target as validated by existing "
                "lifecycle/boundary/driver/synthesis policy tests; do not repeat broad A2A discovery.",
                "Keep P4 safe defer unless a later scenario proves a concrete rollback propagation gap.",
            ),
            "validated_existing_budget_stop": (
                "The live board records the selected P4 worker-budget target as validated by "
                "existing scheduler/driver/synthesis policy tests; do not repeat broad A2A discovery.",
                "Keep P4 safe defer unless a later scenario proves a concrete worker-budget propagation gap.",
            ),
        }
        for result, (reason, fallback_question) in selected_results.items():
            if result in current_result:
                return {
                    "result": result,
                    "reason": reason,
                    "question": self.work_item.get("nextRequiredInput", fallback_question),
                }
        return {}

    def to_dict(self) -> dict[str, object]:
        return {
            "workItem": dict(self.work_item),
            "decisionGateSummary": self.decision_gate_summary(),
            "decisionStateFingerprint": self.decision_state_fingerprint(),
            "repeatStopRecommendation": self.repeat_stop_recommendation(),
            "currentLoopResult": dict(self.current_loop_result),
            "currentSafeDeferDecisions": [
                dict(decision)
                for decision in self.current_safe_defer_decisions()
            ],
            "candidateDecisions": [
                {
                    "candidate": candidate,
                    "decision": decision,
                }
                for candidate, decision in self.candidate_decisions
            ],
            "priorityOrder": [
                {
                    "priority": priority,
                    "candidate": candidate,
                    "workType": work_type,
                    "whyThisOrder": why,
                    "requiredBeforeWork": required,
                }
                for priority, candidate, work_type, why, required in self.priority_order
            ],
            "priorityGateStatus": [
                {
                    "priority": priority,
                    "candidate": candidate,
                    "gateStatus": gate_status,
                    "missingEvidence": missing_evidence,
                    "nextEvidenceAction": next_action,
                    "allowedPromotionDecisions": list(allowed_promotion_decisions(gate_status)),
                }
                for priority, candidate, gate_status, missing_evidence, next_action in self.priority_gate_status
            ],
            "validatedAskDecisionDrafts": [
                {
                    "priority": priority,
                    "intakeDraft": intake_draft,
                    "validatedDecision": validated_decision,
                    "currentMeaning": current_meaning,
                    "validateCommand": validated_draft_validate_command(intake_draft),
                }
                for priority, intake_draft, validated_decision, current_meaning in self.validated_ask_decision_drafts
            ],
            "validatedDeferDecisionDrafts": [
                {
                    "priority": priority,
                    "intakeDraft": intake_draft,
                    "validatedDecision": validated_decision,
                    "currentMeaning": current_meaning,
                    "validateCommand": validated_draft_validate_command(intake_draft),
                }
                for priority, intake_draft, validated_decision, current_meaning in self.validated_defer_decision_drafts
            ],
            "validatedEvidenceDrafts": [
                {
                    "priority": priority,
                    "intakeDraft": intake_draft,
                    "validatedDecision": validated_decision,
                    "currentMeaning": current_meaning,
                    "validateCommand": validated_draft_validate_command(intake_draft),
                }
                for priority, intake_draft, validated_decision, current_meaning in self.validated_evidence_drafts
            ],
            "activeEvidenceTasks": [
                dict(task)
                for task in self.active_evidence_tasks
            ],
            "activeDecisionPackets": [
                dict(packet)
                for packet in self.active_decision_packets
            ],
            "additionalConsiderations": [
                {
                    "information": information,
                    "whyItMatters": why,
                }
                for information, why in self.additional_considerations
            ],
            "decisionOptions": [
                {
                    "candidate": candidate,
                    "options": list(options),
                }
                for candidate, options in self.decision_options
            ],
            "immediateTargetedDecisions": [
                {
                    "title": str(decision.get("title", "")),
                    "question": str(decision.get("question", "")),
                    "requirements": [
                        {
                            "field": field,
                            "requirement": requirement,
                        }
                        for field, requirement in decision.get("requirements", ())
                    ],
                }
                for decision in self.immediate_targeted_decisions
            ],
            "targetedQuestions": [
                {
                    "decisionArea": area,
                    "requiredAnswer": question,
                }
                for area, question in self.targeted_questions
            ],
            "evidenceIntakeFields": [
                {
                    "field": field,
                    "purpose": purpose,
                }
                for field, purpose in self.evidence_intake_fields
            ],
            "conditionalCandidateEvidence": [
                {
                    "conditionalEvidence": evidence,
                    "appliesWhen": applies_when,
                    "whereToRecord": where_to_record,
                    "requiredMeaning": required_meaning,
                }
                for evidence, applies_when, where_to_record, required_meaning in self.conditional_candidate_evidence
            ],
            "p2BehaviorTargetHandoffs": [
                dict(handoff)
                for handoff in self.p2_behavior_target_handoffs
            ],
            "p2BehaviorTargetReadiness": [
                dict(readiness)
                for readiness in self.p2_behavior_target_readiness()
            ],
            "guidanceCommands": {
                "compareAllCandidates": GUIDANCE_COMMAND,
                "printSchema": SCHEMA_COMMAND,
                "createTemplateExample": TEMPLATE_COMMAND,
                "createArtifactBehaviorTargetTemplate": ARTIFACT_BEHAVIOR_TARGET_TEMPLATE_COMMAND,
                "createArtifactBehaviorTargetSelectedTemplate": ARTIFACT_BEHAVIOR_TARGET_SELECTED_TEMPLATE_COMMAND,
                "createArtifactBehaviorTargetBareTemplate": ARTIFACT_BEHAVIOR_TARGET_BARE_TEMPLATE_COMMAND,
                "validateFilledIntake": VALIDATE_COMMAND,
                "validateGuidanceRunnerCommands": VALIDATE_RUNNERS_COMMAND,
                "validateListedDrafts": VALIDATE_LISTED_DRAFTS_COMMAND,
                "buildChatGatewayEvidenceRunners": BUILD_CHAT_GATEWAY_COMMAND,
                "captureRuntimePhaseRequirementCliEvidence": RUNTIME_PHASE_REQUIREMENT_CLI_CAPTURE_COMMAND,
                "draftRuntimePhaseRequirementIntake": RUNTIME_PHASE_REQUIREMENT_INTAKE_COMMAND,
                "validateRuntimePhaseRequirementIntake": RUNTIME_PHASE_REQUIREMENT_VALIDATE_COMMAND,
                "captureArtifactManifestCliEvidence": ARTIFACT_MANIFEST_CLI_CAPTURE_COMMAND,
                "draftArtifactManifestPromotionIntake": ARTIFACT_MANIFEST_PROMOTION_INTAKE_COMMAND,
                "validateArtifactManifestPromotionIntake": ARTIFACT_MANIFEST_PROMOTION_VALIDATE_COMMAND,
                "captureDownstreamWebsocketCliEvidence": DOWNSTREAM_WEBSOCKET_PARITY_CLI_CAPTURE_COMMAND,
                "captureDownstreamWebsocketSocketEvidence": DOWNSTREAM_WEBSOCKET_PARITY_SOCKET_CAPTURE_COMMAND,
                "compareDownstreamWebsocketParityEvidence": DOWNSTREAM_WEBSOCKET_PARITY_COMPARE_COMMAND,
                "validateDownstreamWebsocketParityIntake": DOWNSTREAM_WEBSOCKET_PARITY_VALIDATE_COMMAND,
                "writeDownstreamWebsocketSharedReplayEvidence": DOWNSTREAM_WEBSOCKET_PARITY_SHARED_REPLAY_COMMAND,
                "validateDownstreamWebsocketSharedReplayIntake": DOWNSTREAM_WEBSOCKET_PARITY_SHARED_REPLAY_VALIDATE_COMMAND,
                "writeDownstreamWebsocketLiveDerivedSharedReplayEvidence": DOWNSTREAM_WEBSOCKET_PARITY_LIVE_DERIVED_SHARED_REPLAY_COMMAND,
                "validateDownstreamWebsocketLiveDerivedSharedReplayIntake": DOWNSTREAM_WEBSOCKET_PARITY_LIVE_DERIVED_SHARED_REPLAY_VALIDATE_COMMAND,
                "captureA2ARuntimePolicyCliEvidence": A2A_RUNTIME_POLICY_CLI_CAPTURE_COMMAND,
                "draftA2ARuntimePolicyHardeningIntake": A2A_RUNTIME_POLICY_HARDENING_INTAKE_COMMAND,
                "validateA2ARuntimePolicyHardeningIntake": A2A_RUNTIME_POLICY_HARDENING_VALIDATE_COMMAND,
            },
            "runnerEvidenceSignals": [
                {
                    "runner": runner,
                    "requiredSignals": list(signals),
                }
                for runner, signals in EVIDENCE_SIGNALS_BY_RUNNER.items()
            ],
            "guardrail": GUARDRAIL,
        }

    def mode_aware_dict(
        self,
        enforcement_mode: str,
        activation_environment: str | None,
    ) -> dict[str, object]:
        evaluations = self.support_gate_evaluations(
            enforcement_mode,
            activation_environment,
        )
        payload = self.to_dict()
        payload["enforcementMode"] = enforcement_mode
        payload["activationEnvironment"] = activation_environment
        payload["runtimeStatus"] = "runtime_not_evaluated"
        payload["supportSimulationWarning"] = SUPPORT_SIMULATION_WARNING
        payload["wouldBlockCandidates"] = [
            evaluation.candidate
            for evaluation in evaluations
            if evaluation.would_block
        ]
        mode_summary = self.mode_aware_decision_gate_summary(
            enforcement_mode,
            activation_environment,
        )
        payload["decisionGateSummary"] = mode_summary
        payload["decisionStateFingerprint"] = self.decision_state_fingerprint(
            mode_summary,
        )
        payload["repeatStopRecommendation"] = self.repeat_stop_recommendation(
            mode_summary,
            mode_aware=True,
        )
        payload["priorityGateStatus"] = [
            {
                **legacy_row,
                **evaluation.to_dict(),
            }
            for legacy_row, evaluation in zip(
                payload["priorityGateStatus"],
                evaluations,
            )
        ]
        return payload

    def json(
        self,
        enforcement_mode: str | None = None,
        activation_environment: str | None = None,
    ) -> str:
        resolved_mode, resolved_environment, explicit = resolve_support_enforcement(
            enforcement_mode,
            activation_environment,
        )
        payload = (
            self.mode_aware_dict(resolved_mode, resolved_environment)
            if explicit
            else self.to_dict()
        )
        return json.dumps(payload, ensure_ascii=False, indent=2)

    def markdown(
        self,
        enforcement_mode: str | None = None,
        activation_environment: str | None = None,
    ) -> str:
        resolved_mode, resolved_environment, explicit = resolve_support_enforcement(
            enforcement_mode,
            activation_environment,
        )
        lines = [
            "# Harness Next Action Report",
            "",
            "This report is derived from harness planning documents and is report-only.",
            "",
            (
                "## Selected Work Item (Evaluated Plan Evidence)"
                if explicit
                else "## Selected Work Item"
            ),
            "",
        ]
        if explicit:
            evaluations = self.support_gate_evaluations(
                resolved_mode,
                resolved_environment,
            )
            lines[4:4] = [
                "## Support Enforcement Evaluation",
                "",
                f"- `enforcementMode`: `{resolved_mode}`",
                f"- `activationEnvironment`: `{resolved_environment or 'not_specified'}`",
                "- `runtimeStatus`: `runtime_not_evaluated`",
                (
                    "- `wouldBlockCandidates`: "
                    + (
                        ", ".join(
                            f"`{evaluation.candidate}`"
                            for evaluation in evaluations
                            if evaluation.would_block
                        )
                        or "none"
                    )
                ),
                f"- warning: {SUPPORT_SIMULATION_WARNING}",
                "",
            ]
        if self.work_item:
            for key, value in self.work_item.items():
                lines.append(f"- `{key}`: {value}")
        else:
            lines.append("- no selected work item found")

        summary = (
            self.mode_aware_decision_gate_summary(
                resolved_mode,
                resolved_environment,
            )
            if explicit
            else self.decision_gate_summary()
        )
        fingerprint = self.decision_state_fingerprint(summary if explicit else None)
        repeat_stop = self.repeat_stop_recommendation(
            summary if explicit else None,
            mode_aware=explicit,
        )
        first_gate = summary.get("firstGate", {})
        next_decision = summary.get("nextDecision", {})
        defer_decision = summary.get("availableDeferDecision", {})
        allowed_moves = (
            first_gate.get(
                (
                    "effectivePromotionDecisions"
                    if explicit
                    else "allowedPromotionDecisions"
                ),
                [],
            )
            if isinstance(first_gate, dict)
            else []
        )
        allowed_text = ", ".join(str(move) for move in allowed_moves) or "not recorded"

        lines.extend([
            "",
            "## Decision Gate Summary",
            "",
            f"- `productCodeAllowed`: {str(summary.get('productCodeAllowed', False)).lower()}",
            f"- `reason`: {summary.get('reason', 'not recorded')}",
            (
                f"- `firstGate`: `{first_gate.get('priority', 'not recorded')}` "
                f"`{first_gate.get('candidate', 'not recorded')}` "
                f"{first_gate.get('gateStatus', 'not recorded')}; "
                f"allowed: {allowed_text}"
            ),
            (
                f"- `nextDecision`: {next_decision.get('title', 'not recorded')}: "
                f"{next_decision.get('question', 'not recorded')}"
            ),
            (
                f"- `availableDeferDecision`: `{defer_decision.get('priority', 'not recorded')}` "
                f"`{defer_decision.get('intakeDraft', 'not recorded')}`; "
                f"decision: {defer_decision.get('validatedDecision', 'not recorded')}"
                if isinstance(defer_decision, dict) and defer_decision
                else "- `availableDeferDecision`: not recorded"
            ),
            f"- `guardrail`: {summary.get('guardrail', GUARDRAIL)}",
        ])

        lines.extend([
            "",
            "## Repeat-Stop Recommendation",
            "",
            f"- `decisionStateFingerprint`: `{fingerprint.get('hash', 'not recorded')}`",
            f"- `stopBroadDiscovery`: {str(repeat_stop.get('stopBroadDiscovery', True)).lower()}",
            f"- `recommendedResult`: `{repeat_stop.get('recommendedResult', 'not recorded')}`",
            f"- `reason`: {repeat_stop.get('reason', 'not recorded')}",
            f"- `newEvidenceDeltaRequired`: {str(repeat_stop.get('newEvidenceDeltaRequired', True)).lower()}",
        ])
        safe_defer_draft = repeat_stop.get("safeDeferDraft", "")
        if safe_defer_draft:
            lines.append(f"- `safeDeferDraft`: `{safe_defer_draft}`")
        current_result = repeat_stop.get("currentLoopResult", {})
        if isinstance(current_result, dict) and current_result:
            lines.append(
                f"- `currentLoopResult`: `{current_result.get('loopResult', 'not recorded')}` "
                f"for `{current_result.get('safeDeferDraft', 'not recorded')}`",
            )

        safe_defer_decisions = self.current_safe_defer_decisions()
        lines.extend([
            "",
            "## Current Safe Defer Decisions",
            "",
        ])
        for decision in safe_defer_decisions:
            lines.append(
                f"- `{decision.get('priority', '?')}`: `{decision.get('intakeDraft', '')}`; "
                f"decision: {decision.get('validatedDecision', '')}; "
                f"meaning: {decision.get('currentMeaning', '')}; "
                f"validate: `{decision.get('validateCommand', '')}`",
            )
        if not safe_defer_decisions:
            lines.append("- no current safe defer decisions found")

        lines.extend([
            "",
            "## Candidate Decisions",
            "",
        ])
        for candidate, decision in self.candidate_decisions:
            lines.append(f"- `{candidate}`: {decision}")
        if not self.candidate_decisions:
            lines.append("- no candidate decisions found")

        lines.extend([
            "",
            "## Priority Order",
            "",
        ])
        for priority, candidate, work_type, why, required in self.priority_order:
            lines.append(f"- `{priority}` `{candidate}`: {work_type}; {why}; required: {required}")
        if not self.priority_order:
            lines.append("- no priority order found")

        lines.extend([
            "",
            "## Priority Gate Status",
            "",
        ])
        for priority, candidate, gate_status, missing_evidence, next_action in self.priority_gate_status:
            if explicit:
                evaluation = evaluate_support_gate(
                    candidate,
                    gate_status,
                    resolved_mode,
                    resolved_environment,
                )
                allowed = ", ".join(evaluation.effective_decisions) or "not recorded"
                evaluation_suffix = (
                    f"; evaluated: {', '.join(evaluation.evaluated_decisions) or 'not recorded'}; "
                    f"wouldBlock: {str(evaluation.would_block).lower()}; "
                    f"runtime: {evaluation.runtime_status}"
                )
            else:
                allowed = ", ".join(allowed_promotion_decisions(gate_status)) or "not recorded"
                evaluation_suffix = ""
            lines.append(
                f"- `{priority}` `{candidate}`: {gate_status}; "
                f"missing: {missing_evidence}; next: {next_action}; allowed: {allowed}"
                f"{evaluation_suffix}",
            )
        if not self.priority_gate_status:
            lines.append("- no priority gate status found")

        lines.extend([
            "",
            "## Validated Ask-Decision Drafts",
            "",
        ])
        for priority, intake_draft, validated_decision, current_meaning in self.validated_ask_decision_drafts:
            validate_command = validated_draft_validate_command(intake_draft)
            lines.append(
                f"- `{priority}`: `{intake_draft}`; "
                f"decision: {validated_decision}; meaning: {current_meaning}; "
                f"validate: `{validate_command}`",
            )
        if not self.validated_ask_decision_drafts:
            lines.append("- no validated ask-decision drafts found")

        lines.extend([
            "",
            "## Validated Defer Decision Drafts",
            "",
        ])
        for priority, intake_draft, validated_decision, current_meaning in self.validated_defer_decision_drafts:
            validate_command = validated_draft_validate_command(intake_draft)
            lines.append(
                f"- `{priority}`: `{intake_draft}`; "
                f"decision: {validated_decision}; meaning: {current_meaning}; "
                f"validate: `{validate_command}`",
            )
        if not self.validated_defer_decision_drafts:
            lines.append("- no validated defer decision drafts found")

        lines.extend([
            "",
            "## Validated Evidence Drafts",
            "",
        ])
        for priority, intake_draft, validated_decision, current_meaning in self.validated_evidence_drafts:
            validate_command = validated_draft_validate_command(intake_draft)
            lines.append(
                f"- `{priority}`: `{intake_draft}`; "
                f"decision: {validated_decision}; meaning: {current_meaning}; "
                f"validate: `{validate_command}`",
            )
        if not self.validated_evidence_drafts:
            lines.append("- no validated evidence drafts found")

        lines.extend([
            "",
            "## Active Evidence Tasks",
            "",
        ])
        for task in self.active_evidence_tasks:
            lines.append(
                f"- `{task.get('priority', '?')}` `{task.get('selectedCandidate', 'unknown')}`: "
                f"[{task.get('title', task.get('document', 'evidence task'))}](./{task.get('document', '')}); "
                f"decision: {task.get('promotionDecision', 'unknown')}; "
                f"handoff: {task.get('typescriptHandoffTarget', 'unknown')}; "
                f"flow: {task.get('moduleExecutionFlowBinding', 'unknown')}; "
                f"scenario: {task.get('acceptanceScenario', 'unknown')}; "
                f"evidence plan: {task.get('patchEvidencePlan', 'unknown')}",
            )
        if not self.active_evidence_tasks:
            lines.append("- no active evidence task documents found")

        lines.extend([
            "",
            "## Active Decision Packets",
            "",
        ])
        for packet in self.active_decision_packets:
            lines.append(
                f"- `{packet.get('featureSliceId', 'unknown')}`: "
                f"[{packet.get('title', packet.get('document', 'decision packet'))}](./{packet.get('document', '')}); "
                f"owner: {packet.get('ownerModule', 'unknown')}; "
                f"question: {packet.get('decisionQuestion', 'unknown')}; "
                f"next: {packet.get('nextAction', 'unknown')}",
            )
        if not self.active_decision_packets:
            lines.append("- no active decision packets found")

        lines.extend([
            "",
            "## Additional Considerations",
            "",
        ])
        for information, why in self.additional_considerations:
            lines.append(f"- `{information}`: {why}")
        if not self.additional_considerations:
            lines.append("- no additional considerations found")

        lines.extend([
            "",
            "## Decision Options",
            "",
        ])
        for candidate, options in self.decision_options:
            lines.append(f"- `{candidate}`: {', '.join(options)}")
        if not self.decision_options:
            lines.append("- no decision options found")

        lines.extend([
            "",
            "## Immediate Targeted Decisions",
            "",
        ])
        for decision in self.immediate_targeted_decisions:
            title = str(decision.get("title", ""))
            question = str(decision.get("question", ""))
            lines.append(f"- `{title}`: {question}")
            requirements = decision.get("requirements", ())
            if requirements:
                requirement_text = "; ".join(
                    f"{field}: {requirement}"
                    for field, requirement in requirements
                )
                lines.append(f"  - required: {requirement_text}")
        if not self.immediate_targeted_decisions:
            lines.append("- no immediate targeted decisions found")

        lines.extend([
            "",
            "## Targeted Questions",
            "",
        ])
        for area, question in self.targeted_questions:
            lines.append(f"- `{area}`: {question}")
        if not self.targeted_questions:
            lines.append("- no targeted questions found")

        lines.extend([
            "",
            "## Evidence Intake Fields",
            "",
        ])
        for field, purpose in self.evidence_intake_fields:
            lines.append(f"- `{field}`: {purpose}")
        if not self.evidence_intake_fields:
            lines.append("- no evidence intake fields found")

        lines.extend([
            "",
            "## Conditional Candidate Evidence",
            "",
        ])
        for evidence, applies_when, where_to_record, required_meaning in self.conditional_candidate_evidence:
            lines.append(
                f"- `{evidence}`: applies when {applies_when}; "
                f"record in {where_to_record}; required: {required_meaning}",
            )
        if not self.conditional_candidate_evidence:
            lines.append("- no conditional candidate evidence found")

        lines.extend([
            "",
            "## P2 Behavior Target Handoffs",
            "",
        ])
        for handoff in self.p2_behavior_target_handoffs:
            lines.append(
                f"- `{handoff.get('behaviorTarget', '')}`: "
                f"owner {handoff.get('owner', 'not recorded')}; "
                f"artifact {handoff.get('candidateTypeScriptArtifact', 'not recorded')}; "
                f"flow {handoff.get('executionFlowBinding', 'not recorded')}; "
                f"evidence {handoff.get('evidenceStillNeeded', 'not recorded')}; "
                f"validation {handoff.get('validationDirection', 'not recorded')}",
            )
        if not self.p2_behavior_target_handoffs:
            lines.append("- no P2 behavior target handoff matrix found")

        lines.extend([
            "",
            "## P2 Behavior Target Readiness",
            "",
        ])
        for readiness in self.p2_behavior_target_readiness():
            lines.append(
                f"- `{readiness.get('behaviorTarget', '')}`: "
                f"{readiness.get('status', '')}; "
                f"missing: {readiness.get('missingEvidence', '')}; "
                f"next: {readiness.get('nextAction', '')}",
            )
        if not self.p2_behavior_target_handoffs:
            lines.append("- no P2 behavior target readiness found")

        lines.extend([
            "",
            "## Runner Evidence Signals",
            "",
            "Runner-generated intake drafts must preserve the matching value-free signal:",
            "",
        ])
        for runner, signals in EVIDENCE_SIGNALS_BY_RUNNER.items():
            formatted_signals = ", ".join(f"`{signal}`" for signal in signals)
            lines.append(f"- `{runner}`: {formatted_signals}")

        lines.extend([
            "",
            "## Guidance Commands",
            "",
            "Compare all remaining candidates before choosing a target:",
            "",
            f"```sh\n{GUIDANCE_COMMAND}\n```",
            "",
            "Print the intake schema:",
            "",
            f"```sh\n{SCHEMA_COMMAND}\n```",
            "",
            "Create a candidate intake template, replacing the candidate id when needed:",
            "",
            f"```sh\n{TEMPLATE_COMMAND}\n```",
            "",
            "Create the current P2 behavior-target template:",
            "",
            f"```sh\n{ARTIFACT_BEHAVIOR_TARGET_TEMPLATE_COMMAND}\n```",
            "",
            "Create a helper-guided P2 template pinned to one selected behavior target:",
            "",
            f"```sh\n{ARTIFACT_BEHAVIOR_TARGET_SELECTED_TEMPLATE_COMMAND}\n```",
            "",
            "Create a finalized P2 behavior-target draft shell without helper fields:",
            "",
            f"```sh\n{ARTIFACT_BEHAVIOR_TARGET_BARE_TEMPLATE_COMMAND}\n```",
            "",
            "Validate a filled intake before opening feature, patch, or hardening work:",
            "",
            f"```sh\n{VALIDATE_COMMAND}\n```",
            "",
            "Validate that guidance runner commands still point at local TypeScript sources and matching intake outputs:",
            "",
            f"```sh\n{VALIDATE_RUNNERS_COMMAND}\n```",
            "",
            "Validate that every draft listed as validated by the next-action report still exists and passes the current intake validator:",
            "",
            f"```sh\n{VALIDATE_LISTED_DRAFTS_COMMAND}\n```",
            "",
            "When runtime phase requirement is selected, capture CLI evidence, then draft and validate the P1 intake:",
            "",
            f"```sh\n{BUILD_CHAT_GATEWAY_COMMAND}\n{RUNTIME_PHASE_REQUIREMENT_CLI_CAPTURE_COMMAND}\n{RUNTIME_PHASE_REQUIREMENT_INTAKE_COMMAND}\n{RUNTIME_PHASE_REQUIREMENT_VALIDATE_COMMAND}\n```",
            "",
            "When artifact manifest promotion is selected, capture CLI evidence for the selected material, then draft and validate the P2 intake:",
            "",
            f"```sh\n{BUILD_CHAT_GATEWAY_COMMAND}\n{ARTIFACT_MANIFEST_CLI_CAPTURE_COMMAND}\n{ARTIFACT_MANIFEST_PROMOTION_INTAKE_COMMAND}\n{ARTIFACT_MANIFEST_PROMOTION_VALIDATE_COMMAND}\n```",
            "",
            "When downstream websocket parity is selected, capture CLI and socket evidence for the same scenario, then compare stored evidence and write a validator-ready intake draft:",
            "",
            f"```sh\n{BUILD_CHAT_GATEWAY_COMMAND}\n{DOWNSTREAM_WEBSOCKET_PARITY_CLI_CAPTURE_COMMAND}\n{DOWNSTREAM_WEBSOCKET_PARITY_SOCKET_CAPTURE_COMMAND}\n{DOWNSTREAM_WEBSOCKET_PARITY_COMPARE_COMMAND}\n{DOWNSTREAM_WEBSOCKET_PARITY_VALIDATE_COMMAND}\n```",
            "",
            "When a deterministic downstream websocket replay is selected, write shared replay evidence, then validate the generated P3 intake:",
            "",
            f"```sh\n{BUILD_CHAT_GATEWAY_COMMAND}\n{DOWNSTREAM_WEBSOCKET_PARITY_SHARED_REPLAY_COMMAND}\n{DOWNSTREAM_WEBSOCKET_PARITY_SHARED_REPLAY_VALIDATE_COMMAND}\n```",
            "",
            "When live CLI/socket evidence should be replayed under one shared run id, derive value-free shared replay evidence and validate the generated P3 intake:",
            "",
            f"```sh\n{BUILD_CHAT_GATEWAY_COMMAND}\n{DOWNSTREAM_WEBSOCKET_PARITY_LIVE_DERIVED_SHARED_REPLAY_COMMAND}\n{DOWNSTREAM_WEBSOCKET_PARITY_LIVE_DERIVED_SHARED_REPLAY_VALIDATE_COMMAND}\n```",
            "",
            "When A2A runtime policy evidence is selected, capture CLI evidence, then draft and validate the P4 hardening ask/defer intake:",
            "",
            f"```sh\n{BUILD_CHAT_GATEWAY_COMMAND}\n{A2A_RUNTIME_POLICY_CLI_CAPTURE_COMMAND}\n{A2A_RUNTIME_POLICY_HARDENING_INTAKE_COMMAND}\n{A2A_RUNTIME_POLICY_HARDENING_VALIDATE_COMMAND}\n```",
        ])

        lines.extend([
            "",
            "## Guardrail",
            "",
            GUARDRAIL,
        ])
        return "\n".join(lines)


def parse_key_value_code_block(section: str) -> dict[str, str]:
    match = re.search(r"```text\s*([\s\S]*?)```", section)
    if not match:
        return {}
    pairs: dict[str, str] = {}
    for line in match.group(1).splitlines():
        if ":" not in line:
            continue
        key, value = line.split(":", 1)
        pairs[key.strip()] = value.strip()
    return pairs


def parse_candidate_decisions(text: str) -> tuple[tuple[str, str], ...]:
    rows = markdown_table_rows(section_between_headings(text, "Local Evidence Review"))
    decisions: list[tuple[str, str]] = []
    for row in rows:
        if len(row) < 3 or row[0].lower() == "candidate":
            continue
        candidate = strip_code(row[0])
        decisions.append((candidate, row[2]))
    return tuple(decisions)


def parse_priority_order(text: str) -> tuple[tuple[str, str, str, str, str], ...]:
    rows = markdown_table_rows(section_between_headings(text, "Priority Execution Order"))
    priorities: list[tuple[str, str, str, str, str]] = []
    for row in rows:
        if len(row) < 5 or row[0].lower() == "priority":
            continue
        priorities.append((row[0], strip_code(row[1]), row[2], row[3], row[4]))
    return tuple(priorities)


def parse_priority_gate_status(text: str) -> tuple[tuple[str, str, str, str, str], ...]:
    rows = markdown_table_rows(section_between_subheadings(text, "Priority Gate Status"))
    statuses: list[tuple[str, str, str, str, str]] = []
    for row in rows:
        if len(row) < 5 or row[0].lower() == "priority":
            continue
        statuses.append((row[0], strip_code(row[1]), strip_code(row[2]), row[3], row[4]))
    return tuple(statuses)


def parse_validated_ask_decision_drafts(
    text: str,
    consumed_intake_drafts: frozenset[str] = frozenset(),
) -> tuple[tuple[str, str, str, str], ...]:
    rows = markdown_table_rows(section_between_headings(text, "Validated Ask-Decision Drafts"))
    drafts: list[tuple[str, str, str, str]] = []
    for row in rows:
        if len(row) < 4 or row[0].lower() == "priority":
            continue
        intake_draft = strip_code(row[1])
        if intake_draft in consumed_intake_drafts:
            continue
        drafts.append((row[0], intake_draft, strip_code(row[2]), row[3]))
    return tuple(drafts)


def parse_consumed_ask_decision_drafts(text: str) -> frozenset[str]:
    rows = markdown_table_rows(section_between_headings(text, "Consumed Ask-Decision Drafts"))
    drafts: set[str] = set()
    for row in rows:
        if len(row) < 2 or row[0].lower() == "priority":
            continue
        drafts.add(strip_code(row[1]))
    return frozenset(drafts)


def parse_validated_defer_decision_drafts(text: str) -> tuple[tuple[str, str, str, str], ...]:
    rows = markdown_table_rows(section_between_headings(text, "Validated Defer Decision Drafts"))
    drafts: list[tuple[str, str, str, str]] = []
    for row in rows:
        if len(row) < 4 or row[0].lower() == "priority":
            continue
        drafts.append((row[0], strip_code(row[1]), row[2], row[3]))
    return tuple(drafts)


def parse_validated_evidence_drafts(text: str) -> tuple[tuple[str, str, str, str], ...]:
    rows = markdown_table_rows(section_between_headings(text, "Validated Evidence Drafts"))
    drafts: list[tuple[str, str, str, str]] = []
    for row in rows:
        if len(row) < 4 or row[0].lower() == "priority":
            continue
        drafts.append((row[0], strip_code(row[1]), strip_code(row[2]), row[3]))
    return tuple(drafts)


def parse_current_loop_result(text: str) -> dict[str, str]:
    section = section_between_headings(text, "Current Loop Result")
    table_match = re.search(r"((?:^\|.*\|\s*$\n?)+)", section, re.MULTILINE)
    rows = markdown_table_rows(table_match.group(1) if table_match else "")
    result: dict[str, str] = {}
    for row in rows:
        if len(row) < 2 or row[0].lower() == "field":
            continue
        key = camel_case_key(strip_code(row[0]))
        if not key:
            continue
        result[key] = strip_code(row[1])
    return result


def validated_draft_validate_command(intake_draft: str) -> str:
    return (
        "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py "
        f"validate {intake_draft} --plan-dir docs/plan/harness --format json"
    )


def parse_additional_considerations(text: str) -> tuple[tuple[str, str], ...]:
    rows = markdown_table_rows(section_between_headings(text, "Additional Information To Consider"))
    considerations: list[tuple[str, str]] = []
    for row in rows:
        if len(row) < 2 or row[0].lower() == "information":
            continue
        considerations.append((row[0], row[1]))
    return tuple(considerations)


def parse_targeted_questions(text: str) -> tuple[tuple[str, str], ...]:
    rows = markdown_table_rows(section_between_headings(text, "Targeted Questions"))
    questions: list[tuple[str, str]] = []
    for row in rows:
        if len(row) < 2 or row[0].lower() == "decision area":
            continue
        questions.append((row[0], row[1]))
    return tuple(questions)


def parse_immediate_targeted_decisions(text: str) -> tuple[dict[str, object], ...]:
    section = section_between_headings(text, "Immediate Targeted Decision Packet")
    decisions: list[dict[str, object]] = []
    for match in re.finditer(r"^### (.+?)\s*$([\s\S]*?)(?=^### |\Z)", section, re.MULTILINE):
        title = match.group(1).strip()
        body = match.group(2)
        question = first_code_block_text(body) or first_non_table_paragraph(body)
        requirements = tuple(
            (row[0], row[1])
            for row in markdown_table_rows(body)
            if len(row) >= 2 and row[0].lower() not in {
                "required field",
                "candidate",
                "escalation scenario",
            }
        )
        decisions.append({
            "title": title,
            "question": question,
            "requirements": requirements,
        })
    return tuple(decisions)


def first_code_block_text(text: str) -> str:
    match = re.search(r"```text\s*([\s\S]*?)```", text)
    if not match:
        return ""
    return " ".join(line.strip() for line in match.group(1).splitlines() if line.strip())


def first_non_table_paragraph(text: str) -> str:
    lines: list[str] = []
    for line in text.splitlines():
        stripped = line.strip()
        if not stripped:
            if lines:
                break
            continue
        if stripped.startswith("|") or stripped.startswith("```"):
            if lines:
                break
            continue
        lines.append(stripped)
    return " ".join(lines)


def parse_evidence_intake_fields(text: str) -> tuple[tuple[str, str], ...]:
    rows = markdown_table_rows(section_between_headings(text, "Evidence Intake Fields"))
    fields: list[tuple[str, str]] = []
    for row in rows:
        if len(row) < 2 or row[0].lower() == "field":
            continue
        fields.append((strip_code(row[0]), row[1]))
    return tuple(fields)


def parse_conditional_candidate_evidence(text: str) -> tuple[tuple[str, str, str, str], ...]:
    rows = markdown_table_rows(section_between_headings(text, "Conditional Candidate Evidence"))
    conditional_evidence: list[tuple[str, str, str, str]] = []
    for row in rows:
        if len(row) < 4 or row[0].lower() == "conditional evidence":
            continue
        conditional_evidence.append((strip_code(row[0]), row[1], row[2], row[3]))
    return tuple(conditional_evidence)


def parse_p2_behavior_target_handoffs(plan_dir: Path) -> tuple[dict[str, str], ...]:
    task_path = plan_dir / ARTIFACT_BEHAVIOR_TARGET_TASK_FILE
    if not task_path.exists():
        return ()

    section = section_between_headings(read(task_path), "Target To TypeScript Handoff Matrix")
    handoffs: list[dict[str, str]] = []
    for row in markdown_table_rows(section):
        if len(row) < 6 or row[0].lower() == "behavior target":
            continue
        handoffs.append({
            "behaviorTarget": strip_code(row[0]),
            "owner": strip_code(row[1]),
            "candidateTypeScriptArtifact": row[2],
            "executionFlowBinding": row[3],
            "evidenceStillNeeded": row[4],
            "validationDirection": row[5],
        })
    return tuple(handoffs)


def parse_active_evidence_tasks(
    plan_dir: Path,
    priority_gate_status: tuple[tuple[str, str, str, str, str], ...],
    work_item: dict[str, str],
) -> tuple[dict[str, str], ...]:
    priorities_by_candidate = {
        candidate: priority
        for priority, candidate, _gate_status, _missing_evidence, _next_action in priority_gate_status
    }
    priority_order = {
        candidate: index
        for index, (_priority, candidate, _gate_status, _missing_evidence, _next_action) in enumerate(priority_gate_status)
    }
    active_selected_candidate = strip_code(work_item.get("selectedCandidate", ""))
    active_work_item_id = strip_code(work_item.get("workItemId", ""))
    active_packet_name = Path(strip_code(work_item.get("activePacketPath", ""))).name
    tasks: list[dict[str, str]] = []
    for path in evidence_task_files(plan_dir):
        text = read(path)
        fields = evidence_task_packet_fields(text)
        task_state = strip_code(fields.get("taskState", ""))
        if task_state in {"completed", "repeat_stop", "completed / repeat_stop"}:
            continue
        if "no longer the selected active work item" in text:
            continue
        title = first_markdown_heading(text) or path.stem
        selected_candidate = strip_code(fields.get("selectedCandidate", ""))
        if (
            selected_candidate != active_selected_candidate
            and selected_candidate != active_work_item_id
            and path.name != active_packet_name
        ):
            continue
        tasks.append({
            "document": path.name,
            "title": title,
            "priority": priorities_by_candidate.get(selected_candidate, ""),
            "selectedCandidate": selected_candidate,
            "promotionDecision": strip_code(fields.get("promotionDecision", "")),
            "ownerModule": strip_code(fields.get("ownerModule", "")),
            "changedArtifact": fields.get("changedArtifact", ""),
            "typescriptHandoffTarget": strip_code(fields.get("typescriptHandoffTarget", "")),
            "moduleExecutionFlowBinding": fields.get("moduleExecutionFlowBinding", ""),
            "acceptanceScenario": fields.get("acceptanceScenario", ""),
            "patchEvidencePlan": fields.get("patchEvidencePlan", ""),
            "runtimeImpact": strip_code(fields.get("runtimeImpact", "")),
            "publicSurfaceImpact": strip_code(fields.get("publicSurfaceImpact", "")),
            "nextPacket": fields.get("nextPacket", ""),
        })
    return tuple(sorted(
        tasks,
        key=lambda task: (
            priority_order.get(task.get("selectedCandidate", ""), len(priority_order)),
            task.get("document", ""),
        ),
    ))


def parse_active_decision_packets(plan_dir: Path) -> tuple[dict[str, object], ...]:
    packets: list[dict[str, object]] = []
    for path in packet_files(plan_dir):
        text = read(path)
        if not section_between_headings(text, "Decision Question"):
            continue
        if is_consumed_decision_packet(text):
            continue
        fields = responsibility_packet_fields(text)
        title = first_markdown_heading(text) or path.stem
        decision_question = first_code_block_text(section_between_headings(text, "Decision Question"))
        current_state = decision_state_table(text)
        packets.append({
            "document": path.name,
            "title": title,
            "featureSliceId": strip_code(fields.get("featureSliceId", "")),
            "ownerModule": strip_code(fields.get("ownerModule", "")),
            "capabilityGap": fields.get("capabilityGap", ""),
            "contractChange": fields.get("contractChange", ""),
            "decisionQuestion": decision_question or first_non_table_paragraph(
                section_between_headings(text, "Decision Question"),
            ),
            "currentDecisionState": current_state,
            "nextAction": first_code_block_text(section_between_headings(text, "Next Action"))
            or first_non_table_paragraph(section_between_headings(text, "Next Action")),
        })
    return tuple(sorted(
        packets,
        key=lambda packet: (
            0 if "artifact_component" in str(packet.get("featureSliceId", "")) else 1,
            str(packet.get("document", "")),
        ),
    ))


def is_consumed_decision_packet(text: str) -> bool:
    selected_answer = section_between_headings(text, "Selected Answer")
    if not selected_answer:
        return False
    normalized = selected_answer.lower()
    return "postcompletiongate" in normalized or "post completion gate" in normalized


def consumed_decision_intake_drafts(plan_dir: Path) -> frozenset[str]:
    drafts: set[str] = set()
    for path in packet_files(plan_dir):
        text = read(path)
        if not is_consumed_decision_packet(text):
            continue
        for match in re.finditer(r"`?(tmp/harness/[^`|\s]+/promotion-intake\.json)`?", text):
            drafts.add(match.group(1))
    return frozenset(drafts)


def decision_state_table(text: str) -> dict[str, str]:
    rows = markdown_table_rows(section_between_headings(text, "Current Decision State"))
    state: dict[str, str] = {}
    for row in rows:
        if len(row) < 2 or row[0].lower() == "field":
            continue
        key = camel_case_key(row[0])
        if not key:
            continue
        state[key] = row[1]
    return state


def camel_case_key(value: str) -> str:
    parts = [
        part
        for part in re.split(r"[^a-zA-Z0-9]+", value.strip())
        if part
    ]
    if not parts:
        return ""
    first, *rest = parts
    return first[:1].lower() + first[1:] + "".join(part[:1].upper() + part[1:] for part in rest)


def first_markdown_heading(text: str) -> str | None:
    for line in text.splitlines():
        if line.startswith("# "):
            return line.strip("# ").strip()
    return None


def strip_code(value: str) -> str:
    match = re.fullmatch(r"`([^`]+)`", value.strip())
    return match.group(1) if match else value.strip()


def section_between_subheadings(text: str, heading: str) -> str:
    match = re.search(
        rf"^### {re.escape(heading)}\s*$([\s\S]*?)(?=^### |^## |\Z)",
        text,
        re.MULTILINE,
    )
    return match.group(1) if match else ""


def build_next_action_report(plan_dir: Path) -> NextActionReport:
    current_state = read(plan_dir / CURRENT_STATE_FILE)
    decision_follow_up = read(plan_dir / DECISION_FOLLOW_UP_FILE)
    evidence_intake = read(plan_dir / EVIDENCE_INTAKE_FILE) if (plan_dir / EVIDENCE_INTAKE_FILE).exists() else ""
    priority_gate_status = parse_priority_gate_status(current_state)
    work_item = parse_key_value_code_block(section_between_headings(current_state, "Selected Next Work"))
    consumed_intake_drafts = (
        consumed_decision_intake_drafts(plan_dir)
        | parse_consumed_ask_decision_drafts(decision_follow_up)
    )
    return NextActionReport(
        work_item=work_item,
        candidate_decisions=parse_candidate_decisions(decision_follow_up),
        priority_order=parse_priority_order(decision_follow_up),
        priority_gate_status=priority_gate_status,
        validated_ask_decision_drafts=parse_validated_ask_decision_drafts(
            decision_follow_up,
            consumed_intake_drafts,
        ),
        validated_defer_decision_drafts=parse_validated_defer_decision_drafts(decision_follow_up),
        validated_evidence_drafts=parse_validated_evidence_drafts(decision_follow_up),
        current_loop_result=parse_current_loop_result(decision_follow_up),
        active_evidence_tasks=parse_active_evidence_tasks(plan_dir, priority_gate_status, work_item),
        active_decision_packets=parse_active_decision_packets(plan_dir),
        additional_considerations=parse_additional_considerations(decision_follow_up),
        decision_options=DECISION_OPTIONS_BY_CANDIDATE,
        immediate_targeted_decisions=parse_immediate_targeted_decisions(decision_follow_up),
        targeted_questions=parse_targeted_questions(decision_follow_up),
        evidence_intake_fields=parse_evidence_intake_fields(evidence_intake),
        conditional_candidate_evidence=parse_conditional_candidate_evidence(evidence_intake),
        p2_behavior_target_handoffs=parse_p2_behavior_target_handoffs(plan_dir),
    )


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "plan_dir",
        nargs="?",
        type=Path,
        help="Harness plan directory. Defaults to docs/plan/harness.",
    )
    parser.add_argument(
        "--plan-dir",
        dest="plan_dir_option",
        type=Path,
        help="Harness plan directory. Overrides the optional positional path.",
    )
    parser.add_argument(
        "--format",
        choices=("markdown", "json"),
        default="markdown",
        help="Output format. Defaults to markdown.",
    )
    parser.add_argument(
        "--enforcement-mode",
        choices=SUPPORT_ENFORCEMENT_MODES,
        help="Explicit support-only enforcement mode. Omit to preserve legacy strict output.",
    )
    parser.add_argument(
        "--activation-environment",
        choices=SUPPORT_ACTIVATION_ENVIRONMENTS,
        help="Explicit support activation environment; development_open requires local or test.",
    )
    args = parser.parse_args(argv)
    args.plan_dir = args.plan_dir_option or args.plan_dir or DEFAULT_PLAN_DIR
    delattr(args, "plan_dir_option")
    try:
        resolve_support_enforcement(
            args.enforcement_mode,
            args.activation_environment,
        )
    except SupportEnforcementConfigurationError as error:
        parser.error(str(error))
    return args


def main() -> int:
    args = parse_args()
    if not args.plan_dir.exists():
        raise SystemExit(f"plan directory does not exist: {args.plan_dir}")

    report = build_next_action_report(args.plan_dir)
    print(
        report.json(args.enforcement_mode, args.activation_environment)
        if args.format == "json"
        else report.markdown(args.enforcement_mode, args.activation_environment),
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
