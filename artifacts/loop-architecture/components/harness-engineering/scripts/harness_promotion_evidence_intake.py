#!/usr/bin/env python3
"""Create and validate harness promotion evidence intake JSON.

This support tool does not authorize product code. It only helps record whether
a remaining candidate has enough evidence to open the next feature, patch,
support, hardening, or user-question packet.
"""

from __future__ import annotations

import argparse
import json
import shlex
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from check_harness_plan_packets import (
    DEFAULT_PLAN_DIR,
    markdown_code_values,
    markdown_table_rows,
    read,
    section_between_headings,
)
from harness_evidence_signal_policy import required_evidence_signals_for_command
from harness_next_action_report import (
    DECISION_OPTIONS_BY_CANDIDATE,
    P2_BEHAVIOR_TARGET_READINESS_BY_TARGET,
    build_next_action_report,
    parse_p2_behavior_target_handoffs,
    parse_priority_gate_status,
    strip_code,
)
from harness_priority_gate_policy import (
    SUPPORT_ACTIVATION_ENVIRONMENTS,
    SUPPORT_ENFORCEMENT_MODES,
    SupportEnforcementConfigurationError,
    SupportGateEvaluation,
    allowed_promotion_decisions,
    evaluate_support_gate,
    resolve_support_enforcement,
)


EVIDENCE_INTAKE_FILE = "harness-promotion-evidence-intake-slice.md"
CURRENT_STATE_FILE = "harness-loop-phase-module-current-state.md"
SUPPORT_SIMULATION_WARNING = (
    "This validation is a Harness support-lane simulation only. It does not "
    "itself select product work or evaluate or authorize runtime filesystem, "
    "tool, hook, grant, provider, network, or external-action behavior."
)
STRICT_ALLOWED_VALUE_FIELDS = frozenset({
    "selectedCandidate",
    "promotionDecision",
    "selectedArchitecturePattern",
    "typescriptHandoffTarget",
    "runtimeImpact",
    "publicSurfaceImpact",
})

MODULE_FEATURE_HANDOFF_TARGETS = frozenset({
    "conversation",
    "chat-gateway",
    "agent-runtime",
})

PERSPECTIVE_REVIEWERS = frozenset({
    "module_owner_reviewer",
    "business_flow_reviewer",
    "runtime_policy_reviewer",
    "artifact_resource_reviewer",
    "patch_evidence_reviewer",
    "test_scope_reviewer",
    "synthesis_reviewer",
})

NEXT_PACKET_KEYWORDS_BY_DECISION = {
    "open_module_feature_slice": ("feature slice",),
    "open_patch_evidence_task": ("patch", "scenario"),
    "open_lifecycle_hardening_proposal": ("hardening proposal", "lifecycle hardening"),
    "support_only": ("support",),
    "ask_user_for_decision": ("question",),
    "reject_or_defer": ("reject", "defer", "hardening proposal", "public contract gate", "lifecycle hardening"),
}

CONDITIONAL_EVIDENCE_NAMES = (
    "selectedAgentGrantBoundary",
    "chatGatewayArtifactTargetBoundary",
    "expectedBehaviorDecisionGate",
    "directDownstreamParityEvidence",
    "runtimePreparationOutputTarget",
    "lifecycleControlBoundary",
)

CANDIDATE_GUIDANCE = {
    "runtime_phase_requirement_consumption": {
        "followUpPacket": "runtime-phase-requirement-consumption-follow-up.md",
        "recommendedDecisionUntilEvidence": "ask_user_for_decision",
        "possiblePromotionDecision": "open_module_feature_slice",
        "allowedPromotionDecisions": [
            "open_module_feature_slice",
            "open_patch_evidence_task",
            "ask_user_for_decision",
            "reject_or_defer",
        ],
        "typescriptHandoffTarget": "agent-runtime",
        "moduleExecutionFlowBinding": "runtime preparation -> traceProjection",
        "currentEvidence": [
            "runtime preparation can preserve report-only phase requirements for trace projection",
            "runtime preparation trace can emit phase_requirement sections",
            "CLI harness evidence can summarize emitted phase requirement decisions and totals",
            "local trace-present fixture observes phaseRequirementTraceSummary.observedCount = 1 and validates as ask_user_for_decision",
            "phase requirement trace-present intake now preserves decisionClassification=runtime_output_gap_decision_required so trace observation is not treated as direct consumption permission",
            "dynamic workflow planning output now records tokenBudgetClass, conflictRule, synthesisOwner, workflowGenerationDecision, and runtimeBehaviorBoundary=planning_output_only",
        ],
        "requiredEvidence": [
            "accepted runtime output gap target beyond trace visibility",
            "current runtime preparation output that is insufficient",
            "phase requirement material that must appear in runtime preparation",
            "workflow planning continuation fields when the target is DynamicWorkflowPlan.architecture: qualitySpeedTokenTradeoff, tokenBudgetClass, parallelismLimit, aggregationRule, conflictRule, synthesisOwner, workflowGenerationDecision, runtimeBehaviorBoundary, and antiPatternGuardrails",
            "prompt-run/runtime scenario that fails or cannot be diagnosed today",
            "focused agent-runtime assertion tied to the changed artifact",
        ],
        "evidenceRunnerCommands": [
            "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/phase-requirement-promotion-intake.js --cli-evidence tmp/harness/runtime-phase-requirement/cli-evidence.json --output tmp/harness/runtime-phase-requirement/promotion-intake.json",
            "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/runtime-phase-requirement/promotion-intake.json --plan-dir docs/plan/harness --format json",
        ],
    },
    "artifact_component_promotion": {
        "followUpPacket": "artifact-component-promotion-follow-up.md",
        "recommendedDecisionUntilEvidence": "ask_user_for_decision",
        "possiblePromotionDecision": "open_module_feature_slice",
        "allowedPromotionDecisions": [
            "open_module_feature_slice",
            "open_patch_evidence_task",
            "ask_user_for_decision",
            "reject_or_defer",
        ],
        "typescriptHandoffTarget": "agent-runtime or chat-gateway",
        "moduleExecutionFlowBinding": (
            "artifact readiness, routing-context mediation, runtime preparation, "
            "planning-decision behavior, tool grant policy, hook loading boundary, "
            "or driver-facing diagnostics"
        ),
        "currentEvidence": [
            "approved artifact entries already influence prompt-run routing context",
            "approved artifact MCP servers already contribute runtime-artifact tool capability descriptors",
            "runtime manifest diagnostics and CLI evidence can summarize artifact policy keys and asset counts",
            "local artifact inventory currently observes skill package refs in personal front/design agent manifests",
            "skill_packages dynamic workflow/capability continuity is implemented: chat-gateway candidate projection and agent-runtime capability cards preserve optional skillRefs, mcpRefs, and assistantHookRefs",
            "count-only driver-facing diagnostics are implemented for prepared dynamic workflow capability cards without exposing refs or public payload fields",
            "canonical loop-skill planning evidence is implemented through DynamicWorkflowPlan.skillPackagePlanning as planning-only material",
            "structured runtime preparation policy input is implemented through PreparationPackageDecision.policyInputs for canonical loop-operation evidence",
            "review-required runtime preparation package decision is implemented for readiness_review_required canonical loop-operation policyInputs",
            "internal gateway artifact readiness is implemented through PromptRunRuntimeMaterialReadiness.artifactReadinessSummary and route collaboration preservation",
            "selected agent skillRefs already flow through runtime capability load planning into skillLoads and skill grant sources; grant changes must target that selected-agent capability/grant path",
            "artifact material-present intake now preserves decisionClassification=behavior_target_decision_required so material observation is not treated as behavior permission",
        ],
        "requiredEvidence": [
            "one named artifact material such as skill package, assistant hook, policy, MCP capability, or package ref",
            "CLI evidence with capturedEvidence.runtimeManifestSummary.artifactAssetSummary.skillPackageRefCount > 0 when --material skill_packages is selected",
            "runtime behavior target or new scenario beyond implemented dynamic workflow/capability continuity, count-only diagnostics, canonical loop-skill planning evidence, structured runtime preparation policy input, review-required package decision, and internal artifact-readiness summary",
            "consumer-chain proof that the selected material must survive beyond static resources or manifest diagnostics into the named TypeScript flow",
            "planning-decision proof if the target changes dynamic workflow decisions beyond preserving artifact refs or DynamicWorkflowPlan.skillPackagePlanning",
            "selected-agent capability/grant path, approval or denial behavior, and conflict rule when the target is tool grant policy",
            "chatGatewayArtifactTargetBoundary when the target is routing-context mediation or a new artifact-readiness scenario beyond the implemented internal summary",
            "driver diagnostic field, driver-facing/internal boundary, and public payload guardrail when the target is ref-valued or stronger driver-facing diagnostics beyond the implemented count-only summary",
            "hook evidence, timing boundary, and policy boundary when the target is hook loading boundary",
            "runtime preparation artifact plus advisory-vs-runtime policy decision when the target is runtime preparation behavior",
            "advisory-vs-runtime policy decision",
            "conflict rule with team settings, route expectations, or runtime policy",
            "focused TypeScript behavior test scope",
        ],
        "evidenceRunnerCommands": [
            "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/artifact-manifest-promotion-intake.js --cli-evidence tmp/harness/artifact-component/cli-evidence.json --material skill_packages --output tmp/harness/artifact-component/promotion-intake.json",
            "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/artifact-component/promotion-intake.json --plan-dir docs/plan/harness --format json",
        ],
    },
    "downstream_websocket_parity": {
        "followUpPacket": "downstream-websocket-parity-follow-up.md",
        "recommendedDecisionUntilEvidence": "open_patch_evidence_task",
        "possiblePromotionDecision": "open_patch_evidence_task",
        "allowedPromotionDecisions": [
            "open_patch_evidence_task",
            "ask_user_for_decision",
            "reject_or_defer",
        ],
        "typescriptHandoffTarget": "chat-gateway if drift is proven; otherwise not_applicable_support_only",
        "moduleExecutionFlowBinding": "socket ingress -> SubmitPrompt -> publication envelope",
        "currentEvidence": [
            "socket and CLI ingress share SubmitPrompt.send(client, request)",
            "CLI evidence can summarize event-envelope keys",
            "TypeScript helpers can capture socket-side evidence and compare stored CLI/socket event-envelope evidence through a runner",
            "live Codex comparison remains missing_capture_evidence when independent live runs produce count drift that cannot prove transport drift",
            "live-derived shared replay can validate the replay and intake path as patch_owned_drift only with a shared replay source signal and expected-behavior decision gate",
            "source-bound live-derived replay now preserves expectedBehaviorDecisionGate and defaults to defer_product_patch_until_direct_or_repeated_evidence",
        ],
        "requiredEvidence": [
            "provider/model/workspace socket scenario",
            "comparable CLI evidence for the same scenario",
            "event label and payload envelope comparison rule",
            "drift classification before product code",
            "directDownstreamParityEvidence: same scenario identity, direct same-run or repeated-stable CLI/socket evidence, and stored comparison classification before product parity work",
            "shared replay source signal only for classifier acceptance or more evidence capture, not product parity work",
            "expectedBehaviorDecisionGate with defer_product_patch_until_direct_or_repeated_evidence for source-bound replay before changing product behavior",
            "SubmitPromptRequest and public socket payload guardrails when a patch evidence task is opened",
            "regression handoff command or fixture",
        ],
        "evidenceRunnerCommands": [
            "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/prompt-run-event-envelope-evidence-comparator.js --cli-evidence tmp/harness/downstream-websocket-parity/cli-evidence.json --socket-evidence tmp/harness/downstream-websocket-parity/socket-evidence.json --output tmp/harness/downstream-websocket-parity/comparison.json --intake-output tmp/harness/downstream-websocket-parity/promotion-intake.json",
            "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/downstream-websocket-parity/promotion-intake.json --plan-dir docs/plan/harness --format json",
        ],
    },
    "a2a_runtime_behavior": {
        "followUpPacket": "a2a-runtime-behavior-hardening-follow-up.md",
        "recommendedDecisionUntilEvidence": "ask_user_for_decision",
        "possiblePromotionDecision": "open_module_feature_slice",
        "allowedPromotionDecisions": [
            "open_module_feature_slice",
            "open_lifecycle_hardening_proposal",
            "ask_user_for_decision",
            "reject_or_defer",
        ],
        "typescriptHandoffTarget": "agent-runtime",
        "moduleExecutionFlowBinding": (
            "collaboration policy selection -> lifecycle controlled runtime execution "
            "-> worker execution preflight -> bounded worker execution driver"
        ),
        "currentEvidence": [
            "agent-runtime can project report-only A2A eligibility, selected mode, and rejected reasons",
            "chat-gateway can project runtime policy interruption as internal waiting evidence",
            "CLI harness evidence can summarize runtime policy interruption and collaboration policy snapshot material",
            "local A2A probe currently records runtime_policy_interruption_not_observed and must reject_or_defer runtime hardening when repeated local-execution failure or insufficiency is absent",
            "local hardening-control triage leaves local_phase_execution as the only locally proven state until lifecycle controls are accepted",
            "A2A policy-present intake now preserves decisionClassification=lifecycle_hardening_decision_required so policy evidence is not treated as lifecycle permission",
            "tmp/harness/a2a-reviewer-runtime-execution-hardening/promotion-intake.json validates and is implemented by A2AReviewerRuntimeExecutionBoundaryPolicy",
            "tmp/harness/a2a-reviewer-worker-scheduler-hardening/promotion-intake.json validates and is implemented by A2AReviewerWorkerSchedulerPolicy with proposal-only slots and executionState=not_started",
            "tmp/harness/a2a-reviewer-worker-execution-preflight-hardening/promotion-intake.json validates and is implemented by A2AReviewerWorkerExecutionPreflightPolicy with preflight_ready_report_only at most",
            "tmp/harness/a2a-reviewer-worker-execution-driver-slice/promotion-intake.json validates and is implemented by A2AReviewerWorkerExecutionDriver with bounded local worker execution records and no external invocation",
        ],
        "requiredEvidence": [
            "lifecycleControlBoundary: repeated local-execution failure or insufficiency plus lifecycle owner/root, budget, aggregation, stop condition, rollback, and tool-boundary controls",
            "repeated local-execution failure or insufficiency scenario",
            "lifecycle owner/root for start, stop, resume, and rollback",
            "budget, worker cap, revision cap, and stop condition",
            "aggregation and synthesis rule",
            "tool-grant boundary",
            "new target beyond the implemented bounded local worker execution driver before product code reopens",
            "exact model/tool/MCP/hook invocation policy before enabling external invocation",
            "public-surface contract decision before exposing runtime worker state",
            "grant approval or denial behavior before widening any grant",
            "route ownership and raw-detail exposure decision before changing route or payload contracts",
            "rollback behavior and focused validation for the selected stronger runtime behavior",
            "accepted observation and regression handoff proving the stronger behavior improves the selected prompt-run/runtime flow",
            "scenario regression proving quality gain without bypassing controls",
        ],
        "evidenceRunnerCommands": [
            "node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/a2a-runtime-policy-hardening-intake.js --cli-evidence tmp/harness/a2a/cli-evidence.json --output tmp/harness/a2a/promotion-intake.json",
            "python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a/promotion-intake.json --plan-dir docs/plan/harness --format json",
        ],
    },
}


@dataclass(frozen=True)
class EvidenceIntakeSpec:
    fields: tuple[str, ...]
    allowed_values: dict[str, tuple[str, ...]]

    def to_dict(self) -> dict[str, Any]:
        return {
            "fields": list(self.fields),
            "allowedValues": {
                field: list(values)
                for field, values in self.allowed_values.items()
            },
        }

    def json(self) -> str:
        return json.dumps(self.to_dict(), ensure_ascii=False, indent=2)


@dataclass(frozen=True)
class CandidateGuidance:
    candidate: str
    follow_up_packet: str
    recommended_decision_until_evidence: str
    possible_promotion_decision: str
    allowed_promotion_decisions: tuple[str, ...]
    typescript_handoff_target: str
    module_execution_flow_binding: str
    gate_status: str
    missing_evidence: str
    next_evidence_action: str
    decision_options: tuple[str, ...]
    current_evidence: tuple[str, ...]
    required_evidence: tuple[str, ...]
    evidence_runner_commands: tuple[str, ...]
    p2_behavior_target_handoffs: tuple[dict[str, str], ...] = ()
    p2_behavior_target_readiness: tuple[dict[str, str], ...] = ()

    def to_dict(self) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "candidate": self.candidate,
            "followUpPacket": self.follow_up_packet,
            "recommendedDecisionUntilEvidence": self.recommended_decision_until_evidence,
            "possiblePromotionDecision": self.possible_promotion_decision,
            "allowedPromotionDecisions": list(self.allowed_promotion_decisions),
            "typescriptHandoffTarget": self.typescript_handoff_target,
            "moduleExecutionFlowBinding": self.module_execution_flow_binding,
            "gateStatus": self.gate_status,
            "missingEvidence": self.missing_evidence,
            "nextEvidenceAction": self.next_evidence_action,
            "decisionOptions": list(self.decision_options),
            "currentEvidence": list(self.current_evidence),
            "requiredEvidence": list(self.required_evidence),
            "evidenceRunnerCommands": list(self.evidence_runner_commands),
        }
        if self.p2_behavior_target_handoffs:
            payload["p2BehaviorTargetHandoffs"] = [
                dict(handoff)
                for handoff in self.p2_behavior_target_handoffs
            ]
        if self.p2_behavior_target_readiness:
            payload["p2BehaviorTargetReadiness"] = [
                dict(readiness)
                for readiness in self.p2_behavior_target_readiness
            ]
        return payload

    def json(self) -> str:
        return json.dumps(self.to_dict(), ensure_ascii=False, indent=2)

    def markdown(self) -> str:
        lines = [
            f"## Candidate: `{self.candidate}`",
            "",
            f"- `followUpPacket`: {self.follow_up_packet}",
            f"- `recommendedDecisionUntilEvidence`: {self.recommended_decision_until_evidence}",
            f"- `possiblePromotionDecision`: {self.possible_promotion_decision}",
            f"- `allowedPromotionDecisions`: {', '.join(self.allowed_promotion_decisions)}",
            f"- `typescriptHandoffTarget`: {self.typescript_handoff_target}",
            f"- `moduleExecutionFlowBinding`: {self.module_execution_flow_binding}",
            f"- `gateStatus`: {self.gate_status or 'not_recorded'}",
            f"- `missingEvidence`: {self.missing_evidence or 'not_recorded'}",
            f"- `nextEvidenceAction`: {self.next_evidence_action or 'not_recorded'}",
            "",
            "## Decision Options",
        ]
        for item in self.decision_options:
            lines.append(f"- {item}")
        lines.extend([
            "",
            "## Current Evidence",
        ])
        for item in self.current_evidence:
            lines.append(f"- {item}")
        lines.extend([
            "",
            "## Required Evidence",
        ])
        for item in self.required_evidence:
            lines.append(f"- {item}")
        if self.p2_behavior_target_handoffs:
            lines.extend([
                "",
                "## P2 Behavior Target Handoffs",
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
        if self.p2_behavior_target_readiness:
            lines.extend([
                "",
                "## P2 Behavior Target Readiness",
            ])
            for readiness in self.p2_behavior_target_readiness:
                lines.append(
                    f"- `{readiness.get('behaviorTarget', '')}`: "
                    f"{readiness.get('status', 'not recorded')}; "
                    f"missing {readiness.get('missingEvidence', 'not recorded')}; "
                    f"next {readiness.get('nextAction', 'not recorded')}",
                )
        lines.extend([
            "",
            "## Evidence Runner Commands",
        ])
        for item in self.evidence_runner_commands:
            lines.append(f"- `{item}`")
        return "\n".join(lines)


@dataclass(frozen=True)
class ValidationResult:
    issues: tuple[str, ...]
    warnings: tuple[str, ...] = ()
    support_evaluation: SupportGateEvaluation | None = None
    explicit_mode: bool = False
    enforcement_mode: str | None = None
    activation_environment: str | None = None
    requested_decision: str | None = None

    def ok(self) -> bool:
        return not self.issues

    def would_block(self) -> bool:
        return bool(
            self.support_evaluation
            and self.requested_decision
            and self.requested_decision
            not in self.support_evaluation.evaluated_decisions
            and self.requested_decision
            in self.support_evaluation.effective_decisions
        )

    def to_dict(self) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "ok": self.ok(),
            "issues": list(self.issues),
            "issueCount": len(self.issues),
        }
        if self.explicit_mode:
            evaluation = self.support_evaluation
            payload.update({
                "warnings": list(self.warnings),
                "warningCount": len(self.warnings),
                "enforcementMode": (
                    self.enforcement_mode
                    or (evaluation.enforcement_mode if evaluation else "enforced")
                ),
                "activationEnvironment": (
                    self.activation_environment
                    if self.activation_environment is not None
                    else (evaluation.activation_environment if evaluation else None)
                ),
                "evidenceState": (
                    evaluation.evidence_state
                    if evaluation
                    else None
                ),
                "evaluatedPromotionDecisions": (
                    list(evaluation.evaluated_decisions)
                    if evaluation
                    else []
                ),
                "effectivePromotionDecisions": (
                    list(evaluation.effective_decisions)
                    if evaluation
                    else []
                ),
                "wouldBlock": self.would_block(),
                "runtimeStatus": "runtime_not_evaluated",
                "supportSimulationWarning": SUPPORT_SIMULATION_WARNING,
            })
        return payload

    def json(self) -> str:
        return json.dumps(self.to_dict(), ensure_ascii=False, indent=2)

    def markdown(self) -> str:
        lines = [
            "# Harness Promotion Evidence Intake Validation",
            "",
            f"- issues: {len(self.issues)}",
            "",
        ]
        if self.explicit_mode:
            evaluation = self.support_evaluation
            lines[3:3] = [
                f"- warnings: {len(self.warnings)}",
                (
                    f"- enforcement mode: "
                    f"`{self.enforcement_mode or (evaluation.enforcement_mode if evaluation else 'enforced')}`"
                ),
                (
                    f"- activation environment: "
                    f"`{self.activation_environment or (evaluation.activation_environment if evaluation and evaluation.activation_environment else 'not_specified')}`"
                ),
                (
                    f"- evidence state: "
                    f"`{evaluation.evidence_state if evaluation else 'not_recorded'}`"
                ),
                (
                    "- evaluated promotion decisions: "
                    + (
                        ", ".join(evaluation.evaluated_decisions)
                        if evaluation and evaluation.evaluated_decisions
                        else "none"
                    )
                ),
                (
                    "- effective promotion decisions: "
                    + (
                        ", ".join(evaluation.effective_decisions)
                        if evaluation and evaluation.effective_decisions
                        else "none"
                    )
                ),
                f"- would block: {str(self.would_block()).lower()}",
                "- runtime status: `runtime_not_evaluated`",
                f"- warning: {SUPPORT_SIMULATION_WARNING}",
                "",
            ]
        if self.issues:
            lines.append("## Issues")
            for issue in self.issues:
                lines.append(f"- {issue}")
        if self.warnings:
            lines.extend(["", "## Warnings"])
            for warning in self.warnings:
                lines.append(f"- {warning}")
        return "\n".join(lines)


def read_intake_spec(plan_dir: Path) -> EvidenceIntakeSpec:
    text = read(plan_dir / EVIDENCE_INTAKE_FILE)
    fields: list[str] = []
    allowed_values: dict[str, tuple[str, ...]] = {}
    rows = markdown_table_rows(section_between_headings(text, "Evidence Intake Fields"))
    for row in rows:
        if len(row) < 2 or row[0].lower() == "field":
            continue
        field = strip_code(row[0])
        fields.append(field)
        values = tuple(sorted(markdown_code_values(row[1])))
        if values and field in STRICT_ALLOWED_VALUE_FIELDS:
            allowed_values[field] = values
    return EvidenceIntakeSpec(tuple(fields), allowed_values)


def build_template(
    plan_dir: Path,
    selected_candidate: str,
    *,
    include_helpers: bool = True,
    behavior_target: str | None = None,
) -> dict[str, Any]:
    spec = read_intake_spec(plan_dir)
    allowed_candidates = spec.allowed_values.get("selectedCandidate", ())
    if allowed_candidates and selected_candidate not in allowed_candidates:
        allowed = ", ".join(allowed_candidates)
        raise SystemExit(f"unknown selectedCandidate `{selected_candidate}`; expected one of: {allowed}")

    guidance = candidate_guidance(plan_dir, selected_candidate)
    template = {field: "" for field in spec.fields}
    template["selectedCandidate"] = selected_candidate
    template["localEvidenceRefs"] = []
    template["rejectedEvidence"] = []
    template["evidenceSearchPlan"] = []
    template["perspectiveFindings"] = []
    template["validationCommands"] = []
    template["nonOwnerRules"] = []
    if include_helpers:
        template["candidateGuidance"] = guidance.to_dict()
        checklist = candidate_decision_checklist(selected_candidate)
        if checklist:
            if guidance.p2_behavior_target_handoffs:
                checklist["behaviorTargetHandoffs"] = [
                    dict(handoff)
                    for handoff in guidance.p2_behavior_target_handoffs
                ]
                checklist["behaviorTargetReadiness"] = [
                    dict(readiness)
                    for readiness in guidance.p2_behavior_target_readiness
                ]
                if behavior_target:
                    checklist["selectedBehaviorTarget"] = behavior_target
                    checklist["selectedBehaviorTargetHandoff"] = p2_behavior_target_handoff_for(
                        guidance.p2_behavior_target_handoffs,
                        behavior_target,
                    )
                    checklist["selectedBehaviorTargetReadiness"] = p2_behavior_target_readiness_for(
                        guidance.p2_behavior_target_readiness,
                        behavior_target,
                    )
            elif behavior_target:
                raise SystemExit(
                    "--behavior-target is only supported for artifact_component_promotion helper-guided templates",
                )
            template["candidateDecisionChecklist"] = checklist
    elif behavior_target:
        raise SystemExit("--behavior-target requires helper-guided template output; remove --bare")
    return template


def p2_behavior_target_handoff_for(
    handoffs: tuple[dict[str, str], ...],
    behavior_target: str,
) -> dict[str, str]:
    for handoff in handoffs:
        if handoff.get("behaviorTarget") == behavior_target:
            return dict(handoff)
    allowed = ", ".join(f"`{handoff.get('behaviorTarget', '')}`" for handoff in handoffs)
    raise SystemExit(
        f"unknown P2 behavior target `{behavior_target}`; expected one of: {allowed}",
    )


def p2_behavior_target_readiness_for(
    readiness_rows: tuple[dict[str, str], ...],
    behavior_target: str,
) -> dict[str, str]:
    for readiness in readiness_rows:
        if readiness.get("behaviorTarget") == behavior_target:
            return dict(readiness)
    allowed = ", ".join(f"`{readiness.get('behaviorTarget', '')}`" for readiness in readiness_rows)
    raise SystemExit(
        f"unknown P2 behavior target `{behavior_target}`; expected one of: {allowed}",
    )


def p2_behavior_target_readiness_rows(
    handoffs: tuple[dict[str, str], ...],
) -> tuple[dict[str, str], ...]:
    rows: list[dict[str, str]] = []
    for handoff in handoffs:
        target = handoff.get("behaviorTarget", "")
        status, missing_evidence, next_action = P2_BEHAVIOR_TARGET_READINESS_BY_TARGET.get(
            target,
            (
                "requires_behavior_decision",
                "Missing target-specific evidence and owner alignment.",
                "Name owner, changed TypeScript artifact, execution flow, conflict rule, impact, scenario, and validation.",
            ),
        )
        rows.append({
            "behaviorTarget": target,
            "owner": handoff.get("owner", ""),
            "status": status,
            "missingEvidence": missing_evidence,
            "nextAction": next_action,
        })
    return tuple(rows)


def candidate_decision_checklist(selected_candidate: str) -> dict[str, Any]:
    if selected_candidate == "artifact_component_promotion":
        return {
            "selectedMaterial": "skill_packages",
            "alreadyImplemented": [
                "manifest diagnostic/report-only evidence",
                "dynamic workflow/capability ref continuity",
                "selected-agent grant-boundary CLI/intake summary",
                "count-only driver-facing diagnostics",
                "canonical loop-skill planning evidence through DynamicWorkflowPlan.skillPackagePlanning",
                "advisory runtime preparation readiness conditions",
                "structured runtime preparation policy input through PreparationPackageDecision.policyInputs",
                "review-required runtime preparation package decision for readiness_review_required policyInputs",
                "internal gateway artifact-readiness summary",
            ],
            "mustChooseExactlyOneBehaviorTarget": [
                "keep implemented dynamic workflow/capability continuity",
                "planning-decision behavior beyond continuity",
                "runtime preparation behavior",
                "tool grant policy",
                "hook loading boundary",
                "driver-facing diagnostics",
                "artifact readiness",
                "routing-context mediation",
                "keep manifest diagnostic/report-only",
            ],
            "requiredFieldsBeforeFeatureSlice": [
                "behaviorTarget",
                "ownerModule",
                "changedArtifact",
                "typescriptHandoffTarget",
                "moduleExecutionFlowBinding",
                "acceptanceScenario",
                "runtimeImpact",
                "publicSurfaceImpact",
                "conflictRule",
                "typescriptTestScope",
                "validationCommands",
            ],
            "toolGrantPolicyRequires": [
                "selectedAgentGrantBoundary",
                "approvalOrDenialBehavior",
                "conflictRuleAgainstTeamSettingsRouteExpectationsOrRuntimePolicy",
                "agentRuntimePolicyArtifact",
                "focusedAgentRuntimePolicyTest",
            ],
            "chatGatewayArtifactTargetRequires": [
                "chatGatewayArtifactTargetBoundary",
                "readiness gap plus consumer flow for artifact readiness",
                "routing context source plus projection consumer for routing-context mediation",
                "routeMeaningGuardrailKeepsConversationOwner",
            ],
            "otherTargetSpecificEvidenceRequires": [
                "planning decision change beyond preserving artifact refs",
                "runtime preparation artifact plus advisory-vs-runtime policy decision",
                "assistant hook evidence plus timing and policy boundary",
                "driver diagnostic field plus driver-facing/internal boundary and public payload guardrail",
            ],
            "stopConditions": [
                "do not reopen generic skill_packages material discovery",
                "do not treat dynamic workflow candidate refs as selected-agent grants",
                "do not treat runtimeGrantSourceSummary as grant approval",
                "do not open product behavior while toolGrantPolicyDecision is not_selected",
            ],
        }
    if selected_candidate == "runtime_phase_requirement_consumption":
        return {
            "alreadyImplemented": [
                "trace projection",
                "gateway handoff preservation",
                "CLI evidence summary",
                "promotion intake drafting",
                "output-gap decision classification",
                "dynamic workflow architecture planning evidence with token budget class, conflict rule, synthesis owner, workflow generation decision, and planning_output_only runtime boundary",
            ],
            "mustChooseRuntimePreparationOutputTarget": [
                "manifest assembly",
                "guardrail decision",
                "confidence decision",
                "handoff package",
                "driver-facing diagnostic",
                "lifecycle behavior",
                "A2A behavior",
                "keep implemented dynamic workflow planning evidence only",
            ],
            "dynamicWorkflowPlanningRequires": [
                "runtimePreparationOutputTarget",
                "selectedArchitecturePattern",
                "qualitySpeedTokenTradeoff",
                "tokenBudgetClass",
                "parallelismLimit",
                "aggregationRule",
                "conflictRule",
                "synthesisOwner",
                "workflowGenerationDecision",
                "runtimeBehaviorBoundary=planning_output_only",
                "antiPatternGuardrails",
                "changedAgentRuntimeArtifact",
                "focusedAgentRuntimePlanningTest",
            ],
            "stopConditions": [
                "do not reopen trace visibility",
                "do not treat phase trace presence as behavior approval",
                "do not change manifest, guardrail, tool, driver, lifecycle, or public behavior without separate evidence",
            ],
        }
    if selected_candidate == "downstream_websocket_parity":
        return {
            "alreadyImplemented": [
                "event-envelope comparison helper",
                "socket evidence capture helper",
                "stored evidence comparison runner",
                "source-bound replay classifier acceptance",
            ],
            "mustChooseEvidencePath": [
                "direct same-run CLI/socket capture",
                "repeated-stable live capture",
                "explicit public contract gate",
                "defer patch drift fix",
            ],
            "directProductParityRequires": [
                "directDownstreamParityEvidence",
                "sameScenarioIdentity",
                "directSameRunOrRepeatedStableEvidence",
                "storedComparisonClassification",
                "SubmitPromptRequestGuardrail",
                "publicSocketPayloadGuardrail",
            ],
            "sourceBoundReplayRequires": [
                "expectedBehaviorDecisionGate=defer_product_patch_until_direct_or_repeated_evidence",
                "decisionClassification=source_bound_replay_decision_required",
                "classifierAcceptanceOnlyUntilDirectOrRepeatedEvidence",
            ],
            "stopConditions": [
                "do not open product publication changes from source-bound replay alone",
                "do not change public socket payload without public contract gate",
            ],
        }
    if selected_candidate == "a2a_runtime_behavior":
        return {
            "alreadyImplemented": [
                "CLI runtime policy evidence summary",
                "hardening-intake drafting",
                "lifecycle hardening decision classification",
                "report-only runtime execution boundary policy",
                "proposal-only worker scheduler policy",
                "report-only worker execution preflight policy",
            ],
            "mustProvideBeforeHardening": [
                "lifecycleControlBoundary",
                "repeated local-execution failure or insufficiency",
                "lifecycle owner/root",
                "budget and worker cap",
                "aggregation and stop condition",
                "rollback behavior",
                "tool boundary",
                "focused regression evidence",
            ],
            "mustProvideBeforeRuntimeDriver": [
                "validated A2AReviewerWorkerExecutionPreflightPolicy intake",
                "concrete runtime worker execution driver/root",
                "exact model/tool/MCP/hook invocation policy",
                "public-surface contract decision",
                "rollback behavior",
                "aggregation behavior",
                "worker budget",
                "focused driver validation",
            ],
            "mustProvideBeforeStrongerRuntimeBehavior": [
                "new target beyond bounded local worker execution driver",
                "exact model/tool/MCP/hook invocation policy beyond disabled",
                "public-surface contract decision",
                "route ownership decision",
                "raw reviewer detail exposure decision",
                "grant approval or denial behavior",
                "focused validation for the selected stronger behavior",
            ],
            "stopConditions": [
                "do not open runtime A2A behavior without lifecycle hardening and worker execution preflight",
                "keep local_phase_execution when repeated local-execution failure or insufficiency is absent",
                "do not widen model/tool/MCP/hook grants or public payload from driver intake",
                "do not repeat the bounded local driver slice without a new stronger behavior target",
            ],
        }
    return {}


def candidate_guidance(plan_dir: Path, selected_candidate: str) -> CandidateGuidance:
    spec = read_intake_spec(plan_dir)
    allowed_candidates = spec.allowed_values.get("selectedCandidate", ())
    if allowed_candidates and selected_candidate not in allowed_candidates:
        allowed = ", ".join(allowed_candidates)
        raise SystemExit(f"unknown selectedCandidate `{selected_candidate}`; expected one of: {allowed}")
    guidance = CANDIDATE_GUIDANCE.get(selected_candidate)
    if not guidance:
        raise SystemExit(f"no candidate guidance registered for `{selected_candidate}`")
    gate_status = priority_gate_status_by_candidate(plan_dir).get(selected_candidate, {})
    gate_status_value = str(gate_status.get("gateStatus", ""))
    gate_allowed_decisions = allowed_promotion_decisions(gate_status_value)
    allowed_decisions = (
        gate_allowed_decisions
        if gate_allowed_decisions
        else tuple(str(item) for item in guidance["allowedPromotionDecisions"])
    )
    decision_options_by_candidate = {
        candidate: options
        for candidate, options in DECISION_OPTIONS_BY_CANDIDATE
    }
    p2_handoffs = (
        parse_p2_behavior_target_handoffs(plan_dir)
        if selected_candidate == "artifact_component_promotion"
        else ()
    )
    p2_readiness = p2_behavior_target_readiness_rows(p2_handoffs)
    return CandidateGuidance(
        candidate=selected_candidate,
        follow_up_packet=str(guidance["followUpPacket"]),
        recommended_decision_until_evidence=str(guidance["recommendedDecisionUntilEvidence"]),
        possible_promotion_decision=str(guidance["possiblePromotionDecision"]),
        allowed_promotion_decisions=allowed_decisions,
        typescript_handoff_target=str(guidance["typescriptHandoffTarget"]),
        module_execution_flow_binding=str(guidance["moduleExecutionFlowBinding"]),
        gate_status=gate_status_value,
        missing_evidence=str(gate_status.get("missingEvidence", "")),
        next_evidence_action=str(gate_status.get("nextEvidenceAction", "")),
        decision_options=tuple(decision_options_by_candidate.get(selected_candidate, ())),
        current_evidence=tuple(str(item) for item in guidance["currentEvidence"]),
        required_evidence=tuple(str(item) for item in guidance["requiredEvidence"]),
        evidence_runner_commands=tuple(str(item) for item in guidance["evidenceRunnerCommands"]),
        p2_behavior_target_handoffs=p2_handoffs,
        p2_behavior_target_readiness=p2_readiness,
    )


def priority_gate_status_by_candidate(plan_dir: Path) -> dict[str, dict[str, str]]:
    current_state_path = plan_dir / CURRENT_STATE_FILE
    if not current_state_path.exists():
        return {}
    statuses: dict[str, dict[str, str]] = {}
    for priority, candidate, gate_status, missing_evidence, next_action in parse_priority_gate_status(
        read(current_state_path),
    ):
        statuses[candidate] = {
            "priority": priority,
            "gateStatus": gate_status,
            "missingEvidence": missing_evidence,
            "nextEvidenceAction": next_action,
        }
    return statuses


def all_candidate_guidance(plan_dir: Path) -> tuple[CandidateGuidance, ...]:
    return tuple(
        candidate_guidance(plan_dir, candidate)
        for candidate in CANDIDATE_GUIDANCE
    )


def guidance_output(
    plan_dir: Path,
    selected_candidate: str,
    output_format: str,
) -> str:
    if selected_candidate == "all":
        guidance_items = all_candidate_guidance(plan_dir)
        if output_format == "json":
            return json.dumps(
                [item.to_dict() for item in guidance_items],
                ensure_ascii=False,
                indent=2,
            )
        lines = ["# Harness Promotion Candidate Guidance", ""]
        for index, item in enumerate(guidance_items):
            if index > 0:
                lines.append("")
            lines.append(item.markdown())
        return "\n".join(lines)

    guidance = candidate_guidance(plan_dir, selected_candidate)
    if output_format == "json":
        return guidance.json()
    return "\n".join(["# Harness Promotion Candidate Guidance", "", guidance.markdown()])


def validate_intake(
    plan_dir: Path,
    intake: dict[str, Any],
    enforcement_mode: str | None = None,
    activation_environment: str | None = None,
) -> ValidationResult:
    resolved_mode, resolved_environment, explicit_mode = resolve_support_enforcement(
        enforcement_mode,
        activation_environment,
    )
    spec = read_intake_spec(plan_dir)
    issues: list[str] = []
    warnings: list[str] = []
    for field in spec.fields:
        if field not in intake:
            issues.append(f"missing field `{field}`")
            continue
        if value_is_empty(intake[field]):
            issues.append(f"field `{field}` is empty")
            continue
        allowed = spec.allowed_values.get(field, ())
        if allowed and isinstance(intake[field], str) and intake[field] not in allowed:
            allowed_list = ", ".join(f"`{item}`" for item in allowed)
            issues.append(f"field `{field}` must be one of {allowed_list}")
    issues.extend(validate_next_packet_semantics(intake))
    issues.extend(validate_candidate_decision_semantics(intake))
    issues.extend(validate_template_helper_field_semantics(intake))
    issues.extend(validate_conditional_evidence_top_level_semantics(intake))
    priority_gate_issues = validate_priority_gate_decision_semantics(plan_dir, intake)
    if resolved_mode == "development_open":
        warnings.extend(priority_gate_issues)
    else:
        issues.extend(priority_gate_issues)
    issues.extend(validate_typescript_handoff_semantics(intake))
    issues.extend(validate_owner_handoff_semantics(intake))
    issues.extend(validate_impact_semantics(intake))
    issues.extend(validate_evidence_and_test_scope_semantics(intake))
    issues.extend(validate_evidence_refs_and_commands(intake))
    issues.extend(validate_evidence_runner_signal_semantics(intake))
    issues.extend(validate_phase_requirement_output_gap_semantics(intake))
    issues.extend(validate_artifact_consumer_chain_semantics(intake))
    issues.extend(validate_downstream_websocket_public_contract_semantics(intake))
    issues.extend(validate_a2a_lifecycle_hardening_semantics(intake))
    issues.extend(validate_a2a_cli_projection_feature_semantics(intake))
    issues.extend(validate_perspective_evidence_semantics(intake))
    selected_candidate = intake.get("selectedCandidate")
    gate_status = (
        priority_gate_status_by_candidate(plan_dir)
        .get(selected_candidate, {})
        .get("gateStatus")
        if isinstance(selected_candidate, str)
        else None
    )
    support_evaluation = (
        evaluate_support_gate(
            selected_candidate,
            gate_status,
            resolved_mode,
            resolved_environment,
        )
        if isinstance(selected_candidate, str) and isinstance(gate_status, str)
        else None
    )
    return ValidationResult(
        issues=tuple(issues),
        warnings=tuple(warnings),
        support_evaluation=support_evaluation,
        explicit_mode=explicit_mode,
        enforcement_mode=resolved_mode if explicit_mode else None,
        activation_environment=resolved_environment if explicit_mode else None,
        requested_decision=(
            intake.get("promotionDecision")
            if isinstance(intake.get("promotionDecision"), str)
            else None
        ),
    )


def validate_listed_drafts(plan_dir: Path, repo_root: Path | None = None) -> ValidationResult:
    root = repo_root if repo_root else plan_dir.resolve().parents[2]
    report = build_next_action_report(plan_dir)
    report_payload = report.to_dict()
    draft_groups = (
        "validatedAskDecisionDrafts",
        "validatedDeferDecisionDrafts",
        "validatedEvidenceDrafts",
    )
    issues: list[str] = []
    seen: set[str] = set()
    for group in draft_groups:
        for draft in report_payload.get(group, []):
            if not isinstance(draft, dict):
                continue
            draft_path = draft.get("intakeDraft")
            if not isinstance(draft_path, str) or not draft_path.strip():
                issues.append(f"{group} contains a draft without `intakeDraft`")
                continue
            if draft_path in seen:
                continue
            seen.add(draft_path)
            path = (root / draft_path).resolve()
            if not path.exists():
                issues.append(f"listed validated draft does not exist: {draft_path}")
                continue
            try:
                result = validate_intake(plan_dir, load_json(path))
            except (json.JSONDecodeError, SystemExit) as error:
                issues.append(f"listed validated draft cannot be loaded: {draft_path}: {error}")
                continue
            for issue in result.issues:
                issues.append(f"{draft_path}: {issue}")
    return ValidationResult(tuple(issues))


def validate_template_helper_field_semantics(intake: dict[str, Any]) -> list[str]:
    promotion_decision = intake.get("promotionDecision")
    if not isinstance(promotion_decision, str) or not promotion_decision:
        return []
    issues: list[str] = []
    for field in ("candidateGuidance", "candidateDecisionChecklist"):
        if field in intake:
            issues.append(
                f"template helper field `{field}` must be removed from finalized promotion intake drafts",
            )
    return issues


def validate_conditional_evidence_top_level_semantics(intake: dict[str, Any]) -> list[str]:
    promotion_decision = intake.get("promotionDecision")
    if not isinstance(promotion_decision, str) or not promotion_decision:
        return []
    issues: list[str] = []
    for field in CONDITIONAL_EVIDENCE_NAMES:
        if field in intake:
            issues.append(
                f"conditional evidence `{field}` must be recorded inside existing evidence fields, not as a top-level intake field",
            )
    return issues


def validate_guidance_runner_commands(plan_dir: Path, repo_root: Path) -> ValidationResult:
    issues: list[str] = []
    for guidance in all_candidate_guidance(plan_dir):
        commands = list(guidance.evidence_runner_commands)
        if len(commands) < 2:
            issues.append(
                f"candidate `{guidance.candidate}` must include a runner command and validation command",
            )
            continue
        runner_output: str | None = None
        for command in commands:
            tokens = split_command(command, guidance.candidate)
            if not tokens:
                continue
            if tokens[0] == "node":
                runner_output = validate_node_runner_command(repo_root, guidance.candidate, tokens, issues)
            elif tokens[0] == "python3":
                validate_python_validate_command(repo_root, guidance.candidate, tokens, runner_output, issues)
            else:
                issues.append(
                    f"candidate `{guidance.candidate}` evidence runner command must start with `node` or `python3`: {command}",
                )
    return ValidationResult(tuple(issues))


def split_command(command: str, candidate: str) -> list[str]:
    try:
        return shlex.split(command)
    except ValueError as error:
        raise SystemExit(f"candidate `{candidate}` has an invalid evidence runner command: {error}") from error


def validate_node_runner_command(
    repo_root: Path,
    candidate: str,
    tokens: list[str],
    issues: list[str],
) -> str | None:
    if len(tokens) < 2:
        issues.append(f"candidate `{candidate}` node command must include a runner path")
        return None
    runner_path = tokens[1]
    if not runner_path.endswith(".js"):
        issues.append(f"candidate `{candidate}` node runner must target a built `.js` file")
    source_path = source_path_for_dist_runner(repo_root, runner_path)
    if source_path is None:
        issues.append(
            f"candidate `{candidate}` node runner path must target apps/components/generic-sub-domain/chat-gateway/dist: {runner_path}",
        )
    elif not source_path.exists():
        issues.append(
            f"candidate `{candidate}` node runner source file does not exist: {source_path}",
        )
    else:
        source_text = read(source_path).lower()
        required_signals = required_evidence_signals_for_command(" ".join(tokens))
        for required_signal in required_signals:
            if required_signal.lower() in source_text:
                continue
            issues.append(
                f"candidate `{candidate}` node runner source file must preserve evidence signal `{required_signal}`: {source_path}",
            )
        issues.extend(validate_candidate_runner_source_guardrails(candidate, source_path, source_text))
    output_path = command_option(tokens, "--intake-output") or command_option(tokens, "--output")
    if not output_path:
        issues.append(
            f"candidate `{candidate}` node runner command must write `--output` or `--intake-output`",
        )
    return output_path


def validate_candidate_runner_source_guardrails(
    candidate: str,
    source_path: Path,
    source_text: str,
) -> list[str]:
    if candidate == "runtime_phase_requirement_consumption":
        issues: list[str] = []
        if "runtime output gap" not in source_text:
            issues.append(
                f"candidate `{candidate}` node runner source file must preserve runtime output gap guardrail: {source_path}",
            )
        return issues

    if candidate == "downstream_websocket_parity":
        issues: list[str] = []
        if "submitpromptrequest" not in source_text:
            issues.append(
                f"candidate `{candidate}` node runner source file must preserve SubmitPromptRequest guardrail: {source_path}",
            )
        if "public socket payload" not in source_text and "public payload" not in source_text:
            issues.append(
                f"candidate `{candidate}` node runner source file must preserve public socket payload guardrail: {source_path}",
            )
        return issues

    if candidate == "a2a_runtime_behavior":
        issues: list[str] = []
        for required in ("lifecycle", "budget", "aggregation", "stop", "rollback"):
            if required not in source_text:
                issues.append(
                    f"candidate `{candidate}` node runner source file must preserve {required} guardrail: {source_path}",
                )
        if "tool boundary" not in source_text and "tool grant" not in source_text:
            issues.append(
                f"candidate `{candidate}` node runner source file must preserve tool boundary guardrail: {source_path}",
            )
        return issues

    if candidate != "artifact_component_promotion":
        return []
    issues: list[str] = []
    if "consumer-chain" not in source_text and "consumer chain" not in source_text:
        issues.append(
            f"candidate `{candidate}` node runner source file must preserve consumer-chain proof guardrail: {source_path}",
        )
    if (
        "continuity" not in source_text
        and "beyond preserving artifact refs" not in source_text
        and "beyond continuity" not in source_text
    ):
        issues.append(
            f"candidate `{candidate}` node runner source file must preserve dynamic workflow/capability continuity guardrail: {source_path}",
        )
    return issues


def source_path_for_dist_runner(repo_root: Path, runner_path: str) -> Path | None:
    dist_prefix = "apps/components/generic-sub-domain/chat-gateway/dist/"
    source_prefix = "apps/components/generic-sub-domain/chat-gateway/"
    if not runner_path.startswith(dist_prefix):
        return None
    source_relative = f"{source_prefix}{runner_path[len(dist_prefix):]}"
    if source_relative.endswith(".js"):
        source_relative = f"{source_relative[:-3]}.ts"
    return repo_root / source_relative


def validate_python_validate_command(
    repo_root: Path,
    candidate: str,
    tokens: list[str],
    expected_output: str | None,
    issues: list[str],
) -> None:
    if len(tokens) < 4:
        issues.append(f"candidate `{candidate}` python validation command is incomplete")
        return
    script_path = repo_root / tokens[1]
    if not script_path.exists():
        issues.append(
            f"candidate `{candidate}` python validation script does not exist: {script_path}",
        )
    if tokens[2] != "validate":
        issues.append(
            f"candidate `{candidate}` python command must call `validate` after the script path",
        )
    validated_path = tokens[3]
    if expected_output and validated_path != expected_output:
        issues.append(
            f"candidate `{candidate}` validation command must validate runner output `{expected_output}`, got `{validated_path}`",
        )


def command_option(tokens: list[str], option: str) -> str | None:
    if option not in tokens:
        return None
    index = tokens.index(option)
    if index + 1 >= len(tokens):
        return None
    return tokens[index + 1]


def validate_candidate_decision_semantics(intake: dict[str, Any]) -> list[str]:
    selected_candidate = intake.get("selectedCandidate")
    promotion_decision = intake.get("promotionDecision")
    if not isinstance(selected_candidate, str) or not isinstance(promotion_decision, str):
        return []
    guidance = CANDIDATE_GUIDANCE.get(selected_candidate)
    if not guidance:
        return []
    allowed = tuple(str(item) for item in guidance["allowedPromotionDecisions"])
    if promotion_decision in allowed:
        return []
    allowed_list = ", ".join(f"`{item}`" for item in allowed)
    return [
        f"field `promotionDecision` must be one of {allowed_list} for selectedCandidate `{selected_candidate}`",
    ]


def validate_priority_gate_decision_semantics(plan_dir: Path, intake: dict[str, Any]) -> list[str]:
    selected_candidate = intake.get("selectedCandidate")
    promotion_decision = intake.get("promotionDecision")
    if not isinstance(selected_candidate, str) or not isinstance(promotion_decision, str):
        return []
    gate_status = priority_gate_status_by_candidate(plan_dir).get(selected_candidate, {}).get("gateStatus")
    if not gate_status:
        return []
    allowed = allowed_promotion_decisions(gate_status)
    if not allowed or promotion_decision in allowed:
        return []
    if is_completed_a2a_driver_feature_revalidation(plan_dir, intake):
        return []
    allowed_list = ", ".join(f"`{item}`" for item in allowed)
    return [
        f"field `promotionDecision` must be one of {allowed_list} while selectedCandidate `{selected_candidate}` is `{gate_status}` in Priority Gate Status",
    ]


def is_completed_a2a_driver_feature_revalidation(plan_dir: Path, intake: dict[str, Any]) -> bool:
    if (
        intake.get("selectedCandidate") != "a2a_runtime_behavior"
        or intake.get("promotionDecision") != "open_module_feature_slice"
    ):
        return False
    if intake.get("ownerModule") != "agent-runtime" or intake.get("typescriptHandoffTarget") != "agent-runtime":
        return False
    changed_artifact = normalized_text(intake.get("changedArtifact"))
    if (
        "core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-worker-execution-driver.ts"
        not in changed_artifact
    ):
        return False
    current_state = normalized_text(read(plan_dir / CURRENT_STATE_FILE))
    return (
        "tmp/harness/a2a-reviewer-worker-execution-driver-slice/promotion-intake.json"
        in current_state
        and "a2areviewerworkerexecutiondriver" in current_state
        and "completed_module_feature_slice" in current_state
    )


def validate_next_packet_semantics(intake: dict[str, Any]) -> list[str]:
    promotion_decision = intake.get("promotionDecision")
    next_packet = intake.get("nextPacket")
    if not isinstance(promotion_decision, str) or not isinstance(next_packet, str):
        return []
    keywords = NEXT_PACKET_KEYWORDS_BY_DECISION.get(promotion_decision, ())
    if not keywords:
        return []
    normalized_next_packet = next_packet.lower()
    if any(keyword in normalized_next_packet for keyword in keywords):
        return []
    expected = ", ".join(f"`{keyword}`" for keyword in keywords)
    return [
        f"field `nextPacket` should describe {expected} when `promotionDecision` is `{promotion_decision}`",
    ]


def validate_typescript_handoff_semantics(intake: dict[str, Any]) -> list[str]:
    promotion_decision = intake.get("promotionDecision")
    handoff_target = intake.get("typescriptHandoffTarget")
    if not isinstance(promotion_decision, str) or not isinstance(handoff_target, str):
        return []
    if promotion_decision == "open_module_feature_slice" and handoff_target not in MODULE_FEATURE_HANDOFF_TARGETS:
        expected = ", ".join(f"`{item}`" for item in sorted(MODULE_FEATURE_HANDOFF_TARGETS))
        return [
            f"field `typescriptHandoffTarget` must be one of {expected} when `promotionDecision` is `open_module_feature_slice`",
        ]
    if promotion_decision == "support_only" and handoff_target != "not_applicable_support_only":
        return [
            "field `typescriptHandoffTarget` must be `not_applicable_support_only` when `promotionDecision` is `support_only`",
        ]
    if promotion_decision == "open_lifecycle_hardening_proposal":
        issues: list[str] = []
        if handoff_target != "agent-runtime":
            issues.append(
                "field `typescriptHandoffTarget` must be `agent-runtime` when `promotionDecision` is `open_lifecycle_hardening_proposal`",
            )
        if intake.get("runtimeImpact") != "lifecycle_hardening":
            issues.append(
                "field `runtimeImpact` must be `lifecycle_hardening` when `promotionDecision` is `open_lifecycle_hardening_proposal`",
            )
        return issues
    return []


def validate_owner_handoff_semantics(intake: dict[str, Any]) -> list[str]:
    promotion_decision = intake.get("promotionDecision")
    owner_module = intake.get("ownerModule")
    handoff_target = intake.get("typescriptHandoffTarget")
    if not all(isinstance(value, str) for value in (promotion_decision, owner_module, handoff_target)):
        return []

    if promotion_decision == "open_module_feature_slice" and owner_module != handoff_target:
        return [
            "field `ownerModule` must match `typescriptHandoffTarget` when `promotionDecision` is `open_module_feature_slice`",
        ]
    if promotion_decision == "open_lifecycle_hardening_proposal" and owner_module != "agent-runtime":
        return [
            "field `ownerModule` must be `agent-runtime` when `promotionDecision` is `open_lifecycle_hardening_proposal`",
        ]
    return []


def validate_impact_semantics(intake: dict[str, Any]) -> list[str]:
    promotion_decision = intake.get("promotionDecision")
    runtime_impact = intake.get("runtimeImpact")
    public_surface_impact = intake.get("publicSurfaceImpact")
    if not isinstance(promotion_decision, str):
        return []

    issues: list[str] = []
    if promotion_decision == "open_module_feature_slice":
        if runtime_impact == "lifecycle_hardening":
            issues.append(
                "field `runtimeImpact` must not be `lifecycle_hardening` when `promotionDecision` is `open_module_feature_slice`",
            )
        if public_surface_impact == "public_contract_gate_required":
            issues.append(
                "field `publicSurfaceImpact` must not be `public_contract_gate_required` when `promotionDecision` is `open_module_feature_slice`",
            )
    if promotion_decision == "support_only":
        if runtime_impact != "none":
            issues.append(
                "field `runtimeImpact` must be `none` when `promotionDecision` is `support_only`",
            )
        if public_surface_impact != "none":
            issues.append(
                "field `publicSurfaceImpact` must be `none` when `promotionDecision` is `support_only`",
            )
    return issues


def validate_evidence_and_test_scope_semantics(intake: dict[str, Any]) -> list[str]:
    promotion_decision = intake.get("promotionDecision")
    if not isinstance(promotion_decision, str):
        return []

    issues: list[str] = []
    patch_evidence_plan = normalized_text(intake.get("patchEvidencePlan"))
    test_justification = normalized_text(intake.get("testJustification"))
    typescript_test_scope = normalized_text(intake.get("typescriptTestScope"))

    if promotion_decision == "open_patch_evidence_task" and is_not_required_text(patch_evidence_plan):
        issues.append(
            "field `patchEvidencePlan` must name a scenario command, fixture, or live capture when `promotionDecision` is `open_patch_evidence_task`",
        )
    if promotion_decision == "open_module_feature_slice":
        if is_no_product_test_text(test_justification):
            issues.append(
                "field `testJustification` must name changed behavior or proven regression when `promotionDecision` is `open_module_feature_slice`",
            )
        if is_no_product_test_text(typescript_test_scope):
            issues.append(
                "field `typescriptTestScope` must name focused TypeScript test scope when `promotionDecision` is `open_module_feature_slice`",
            )
    return issues


def validate_evidence_refs_and_commands(intake: dict[str, Any]) -> list[str]:
    promotion_decision = intake.get("promotionDecision")
    if promotion_decision not in {
        "open_module_feature_slice",
        "open_patch_evidence_task",
        "open_lifecycle_hardening_proposal",
    }:
        return []

    issues: list[str] = []
    evidence_refs = non_empty_items(intake.get("localEvidenceRefs"))
    validation_commands = non_empty_items(intake.get("validationCommands"))
    if not any(looks_like_evidence_ref(item) for item in evidence_refs):
        issues.append(
            "field `localEvidenceRefs` must include at least one concrete source path, packet doc, test file, scenario ref, or artifact ref before opening feature, patch, or hardening work",
        )
    if not any(looks_like_validation_command(item) for item in validation_commands):
        issues.append(
            "field `validationCommands` must include at least one executable validation command before opening feature, patch, or hardening work",
        )
    return issues


def validate_evidence_runner_signal_semantics(intake: dict[str, Any]) -> list[str]:
    validation_commands = non_empty_items(intake.get("validationCommands"))
    required_signals: tuple[str, ...] = ()
    for command in validation_commands:
        required_signals = required_evidence_signals_for_command(command)
        if required_signals:
            break
    if not required_signals:
        return []
    required_intake_signals = tuple(
        signal
        for index, signal in enumerate(required_signals)
        if index == 0 or not signal.endswith(" evidence signal:")
    )
    evidence_text = " ".join([
        normalized_text(intake.get("evidenceSearchPlan")),
        normalized_text(intake.get("perspectiveFindings")),
        normalized_text(intake.get("rejectedEvidence")),
    ])
    issues: list[str] = []
    for required_signal in required_intake_signals:
        if required_signal.lower() in evidence_text:
            continue
        issues.append(
            f"runner-generated intake must preserve `{required_signal}` in evidenceSearchPlan, perspectiveFindings, or rejectedEvidence",
        )
    return issues


def validate_phase_requirement_output_gap_semantics(intake: dict[str, Any]) -> list[str]:
    if intake.get("selectedCandidate") != "runtime_phase_requirement_consumption":
        return []
    promotion_decision = intake.get("promotionDecision")
    if promotion_decision not in {
        "ask_user_for_decision",
        "open_module_feature_slice",
    }:
        return []

    evidence_text = " ".join([
        normalized_text(intake.get("acceptanceScenario")),
        normalized_text(intake.get("evidenceSearchPlan")),
        normalized_text(intake.get("perspectiveFindings")),
        normalized_text(intake.get("rejectedEvidence")),
        normalized_text(intake.get("moduleExecutionFlowBinding")),
    ])
    issues: list[str] = []
    if "runtime output gap" not in evidence_text:
        issues.append(
            "runtime_phase_requirement_consumption intake must preserve runtime output gap before asking for direct consumption or opening a feature slice",
        )
    if "runtime preparation" not in evidence_text and "prepareruntimeexecution" not in evidence_text:
        issues.append(
            "runtime_phase_requirement_consumption intake must bind the gap to runtime preparation or PrepareRuntimeExecution before direct consumption",
        )
    if (
        promotion_decision == "open_module_feature_slice"
        and phase_workflow_planning_contract_required(evidence_text)
    ):
        required_terms = {
            "runtimePreparationOutputTarget": ("runtimepreparationoutputtarget", "runtime preparation output target"),
            "qualitySpeedTokenTradeoff": ("qualityspeedtokentradeoff", "quality/speed/token", "quality speed token"),
            "tokenBudgetClass": ("tokenbudgetclass", "token budget class"),
            "parallelismLimit": ("parallelismlimit", "parallelism limit", "parallelism cap"),
            "aggregationRule": ("aggregationrule", "aggregation rule"),
            "conflictRule": ("conflictrule", "conflict rule"),
            "synthesisOwner": ("synthesisowner", "synthesis owner"),
            "workflowGenerationDecision": ("workflowgenerationdecision", "workflow generation decision"),
            "runtimeBehaviorBoundary": ("runtimebehaviorboundary", "runtime behavior boundary", "planning_output_only"),
            "antiPatternGuardrails": ("antipatternguardrails", "anti-pattern guardrail", "guardrails"),
        }
        for field, terms in required_terms.items():
            if not any(term in evidence_text for term in terms):
                issues.append(
                    f"runtime_phase_requirement_consumption dynamic workflow planning feature slice must record `{field}` before opening implementation",
                )
    return issues


def phase_workflow_planning_contract_required(evidence_text: str) -> bool:
    return any(
        term in evidence_text
        for term in (
            "dynamicworkflowplan.architecture",
            "dynamic workflow plan",
            "dynamic workflow planning",
            "workflow planning",
            "architecture planning",
        )
    )


def validate_artifact_consumer_chain_semantics(intake: dict[str, Any]) -> list[str]:
    if intake.get("selectedCandidate") != "artifact_component_promotion":
        return []
    promotion_decision = intake.get("promotionDecision")
    if promotion_decision not in {
        "ask_user_for_decision",
        "open_module_feature_slice",
    }:
        return []

    evidence_text = " ".join([
        normalized_text(intake.get("evidenceSearchPlan")),
        normalized_text(intake.get("perspectiveFindings")),
        normalized_text(intake.get("rejectedEvidence")),
        normalized_text(intake.get("moduleExecutionFlowBinding")),
    ])
    issues: list[str] = []
    if "consumer-chain" not in evidence_text and "consumer chain" not in evidence_text:
        issues.append(
            "artifact_component_promotion intake must preserve consumer-chain proof before asking for behavior promotion or opening a feature slice",
        )
    continuity_acknowledged = (
        "continuity" in evidence_text
        or "artifact-skill-package-dynamic-workflow-continuity" in evidence_text
        or "beyond preserving artifact refs" in evidence_text
        or "beyond continuity" in evidence_text
        or "reject changing dynamic workflow" in evidence_text
    )
    if not continuity_acknowledged:
        issues.append(
            "artifact_component_promotion intake must acknowledge implemented dynamic workflow/capability continuity or identify behavior beyond continuity",
        )
    mentions_grant_target = (
        "tool grant" in evidence_text
        or "grant policy" in evidence_text
        or "grant-source" in evidence_text
        or "grant source" in evidence_text
    )
    selected_agent_boundary = (
        "selected-agent" in evidence_text
        or "selected agent" in evidence_text
        or "skillloads" in evidence_text
        or "capability/grant path" in evidence_text
    )
    if mentions_grant_target and not selected_agent_boundary:
        issues.append(
            "artifact_component_promotion intake that targets tool grants must bind the decision to the selected-agent capability/grant path",
        )
    if promotion_decision != "open_module_feature_slice":
        return issues

    feature_text = " ".join([
        evidence_text,
        normalized_text(intake.get("changedArtifact")),
        normalized_text(intake.get("acceptanceScenario")),
        normalized_text(intake.get("testJustification")),
        normalized_text(intake.get("nonOwnerRules")),
    ])
    if artifact_escalation_only_decision(feature_text):
        issues.append(
            "artifact_component_promotion escalation-only decision must not open a P2 module feature slice",
        )
    selected_behavior_targets = artifact_behavior_targets(feature_text)
    if artifact_report_only_or_continuity_decision(feature_text):
        issues.append(
            "artifact_component_promotion report-only or continuity-only decision must not open a module feature slice",
        )
    if not selected_behavior_targets:
        issues.append(
            "artifact_component_promotion feature slice must select exactly one behavior target beyond implemented diagnostics/continuity",
        )
    elif len(selected_behavior_targets) > 1:
        issues.append(
            "artifact_component_promotion feature slice must not mix multiple behavior targets in one slice",
        )
    if "conflict rule" not in feature_text and "conflictrule" not in feature_text:
        issues.append(
            "artifact_component_promotion feature slice must preserve a conflict rule against team settings, route expectations, or runtime policy",
        )

    owner_module = intake.get("ownerModule")
    handoff_target = intake.get("typescriptHandoffTarget")
    if len(selected_behavior_targets) == 1 and isinstance(owner_module, str) and isinstance(handoff_target, str):
        selected_target = selected_behavior_targets[0]
        expected_owner = artifact_behavior_target_owner(selected_target)
        if expected_owner and (owner_module != expected_owner or handoff_target != expected_owner):
            issues.append(
                f"artifact_component_promotion `{selected_target}` target must use `{expected_owner}` as ownerModule and typescriptHandoffTarget",
            )
        completed_reopen_issue = completed_artifact_behavior_target_reopen_issue(selected_target, feature_text)
        if completed_reopen_issue:
            issues.append(completed_reopen_issue)
        if selected_target == "planning-decision behavior" and not planning_decision_change_evidence(feature_text):
            issues.append(
                "artifact_component_promotion planning-decision behavior slice must name the planning decision that changes beyond preserving artifact refs",
            )
        if selected_target == "runtime preparation behavior" and not runtime_preparation_behavior_evidence(feature_text):
            issues.append(
                "artifact_component_promotion runtime preparation behavior slice must name the runtime preparation artifact plus advisory-vs-runtime policy decision",
            )
        if selected_target == "hook loading boundary" and not hook_loading_boundary_evidence(feature_text):
            issues.append(
                "artifact_component_promotion hook loading boundary slice must name assistant hook evidence plus timing and policy boundary",
            )
        if selected_target == "driver-facing diagnostics" and not driver_facing_diagnostics_evidence(feature_text):
            issues.append(
                "artifact_component_promotion driver-facing diagnostics slice must name the diagnostic field, driver-facing boundary, and public payload guardrail",
            )
        if selected_target == "artifact readiness" and not artifact_readiness_evidence(feature_text):
            issues.append(
                "artifact_component_promotion artifact readiness slice must name the readiness gap, readiness consumer flow, and conflict boundary",
            )
        if selected_target == "routing-context mediation" and not routing_context_mediation_evidence(feature_text):
            issues.append(
                "artifact_component_promotion routing-context mediation slice must name the routing context source, projection consumer, and route-meaning guardrail",
            )
    if mentions_grant_target and "approval" not in feature_text and "denial" not in feature_text:
        issues.append(
            "artifact_component_promotion tool grant policy slice must name approval or denial behavior",
        )
    return issues


def completed_artifact_behavior_target_reopen_issue(target: str, text: str) -> str | None:
    requirements = {
        "planning-decision behavior": (
            "artifact_component_promotion completed planning-decision behavior target must name a new planning scenario beyond DynamicWorkflowPlan.skillPackagePlanning",
            (
                "beyond dynamicworkflowplan.skillpackageplanning",
                "beyond dynamic workflow plan skillpackageplanning",
                "new planning scenario",
                "different planning gap",
                "stronger planning behavior",
            ),
        ),
        "runtime preparation behavior": (
            "artifact_component_promotion completed runtime preparation behavior target must name a new runtime preparation scenario beyond review-required package decisions",
            (
                "beyond review-required",
                "beyond review required",
                "permission decision",
                "approval or denial",
                "hard readiness policy",
            ),
        ),
        "driver-facing diagnostics": (
            "artifact_component_promotion completed driver-facing diagnostics target must name diagnostics beyond the implemented count-only summary",
            (
                "beyond count-only",
                "beyond count only",
                "ref-valued",
                "stronger driver-facing diagnostics",
                "grant diagnostic",
                "hook diagnostic",
                "policy diagnostic",
            ),
        ),
        "artifact readiness": (
            "artifact_component_promotion completed artifact readiness target must name a new readiness scenario beyond artifactReadinessSummary",
            (
                "beyond artifactreadinesssummary",
                "beyond artifact readiness summary",
                "new readiness gap",
                "new readiness scenario",
                "stronger readiness behavior",
            ),
        ),
        "tool grant policy": (
            "artifact_component_promotion completed tool grant policy target must name a new grant scenario beyond selected-agent grant narrowing",
            (
                "beyond selected-agent grant narrowing",
                "beyond selected agent grant narrowing",
                "new grant scenario",
                "stronger grant behavior",
                "grant escalation",
                "mcp grant behavior",
                "provider tool grant behavior",
            ),
        ),
    }
    requirement = requirements.get(target)
    if not requirement:
        return None
    message, terms = requirement
    if any(term in text for term in terms):
        return None
    return message


def artifact_behavior_targets(text: str) -> list[str]:
    targets: list[str] = []
    target_terms = (
        ("planning-decision behavior", ("planning-decision behavior", "planning decision behavior")),
        ("runtime preparation behavior", ("runtime preparation behavior", "runtime preparation policy")),
        ("tool grant policy", ("tool grant policy", "grant policy")),
        ("hook loading boundary", ("hook loading boundary", "hook loading")),
        ("driver-facing diagnostics", ("driver-facing diagnostic", "driver diagnostic")),
        ("artifact readiness", ("artifact readiness",)),
        ("routing-context mediation", ("routing-context mediation", "routing context projection")),
    )
    for target, terms in target_terms:
        if any(term in text for term in terms):
            targets.append(target)
    return targets


def artifact_report_only_or_continuity_decision(text: str) -> bool:
    return any(
        term in text
        for term in (
            "keep manifest diagnostic/report-only",
            "keep manifest diagnostic report-only",
            "keep manifest diagnostic",
            "keep implemented dynamic workflow/capability continuity",
            "keep implemented dynamic workflow continuity",
            "continuity-only",
            "continuity only",
        )
    )


def artifact_escalation_only_decision(text: str) -> bool:
    return any(
        term in text
        for term in (
            "lifecycle/a2a hardening evidence",
            "lifecycle a2a hardening evidence",
            "public payload gate",
        )
    )


def planning_decision_change_evidence(text: str) -> bool:
    return any(
        term in text
        for term in (
            "candidate selection",
            "agent selection",
            "workflow node",
            "workflow decision",
            "materialization decision",
            "planning policy",
            "planning rejection",
            "rejected option",
            "ranking",
            "prioritization",
            "decision changes beyond preserving artifact refs",
            "decision change beyond preserving artifact refs",
        )
    )


def hook_loading_boundary_evidence(text: str) -> bool:
    has_hook_evidence = any(
        term in text
        for term in (
            "assistant hook",
            "assistanthook",
            "assistant_hooks",
            "hook ref",
            "hook path",
            "hook trigger",
        )
    )
    has_timing_boundary = any(
        term in text
        for term in (
            "timing boundary",
            "when it runs",
            "before model",
            "after model",
            "pre-run",
            "post-run",
            "hook timing",
        )
    )
    has_policy_boundary = any(
        term in text
        for term in (
            "policy boundary",
            "hook policy",
            "unsafe execution",
            "approval",
            "denial",
            "sandbox",
            "allowlist",
        )
    )
    return has_hook_evidence and has_timing_boundary and has_policy_boundary


def runtime_preparation_behavior_evidence(text: str) -> bool:
    has_runtime_artifact = any(
        term in text
        for term in (
            "runtime preparation input",
            "prepareruntimeexecution",
            "runtime manifest",
            "manifest diagnostic",
            "runtime assembly",
            "runtime execution preparation",
            "structured policy input",
            "runtime preparation artifact",
        )
    )
    has_policy_decision = any(
        term in text
        for term in (
            "advisory-vs-runtime",
            "advisory vs runtime",
            "advisory/runtime",
            "structured policy input",
            "runtime policy decision",
            "policy decision",
        )
    )
    return has_runtime_artifact and has_policy_decision


def driver_facing_diagnostics_evidence(text: str) -> bool:
    has_diagnostic_field = any(
        term in text
        for term in (
            "driver diagnostic",
            "runtime diagnostic",
            "diagnostic field",
            "diagnostic sink",
            "trace section",
            "runtime manifest diagnostic",
            "manifest diagnostic",
        )
    )
    has_driver_boundary = any(
        term in text
        for term in (
            "driver-facing",
            "driver facing",
            "driver contract",
            "internal diagnostic",
            "driver-only",
            "driver only",
        )
    )
    has_public_payload_guardrail = any(
        term in text
        for term in (
            "public payload remains none",
            "publicsurfaceimpact none",
            "public surface impact none",
            "no public payload",
            "public contract unchanged",
            "internal only",
        )
    )
    return has_diagnostic_field and has_driver_boundary and has_public_payload_guardrail


def artifact_readiness_evidence(text: str) -> bool:
    has_readiness_gap = any(
        term in text
        for term in (
            "readiness gap",
            "readiness failure",
            "settlement gap",
            "missing readiness",
            "cannot determine readiness",
            "insufficient readiness",
        )
    )
    has_consumer_flow = any(
        term in text
        for term in (
            "prompt opening",
            "readiness handoff",
            "readiness collaborator",
            "prompt-run readiness",
            "artifact readiness consumer",
            "gateway readiness",
        )
    )
    has_conflict_boundary = any(
        term in text
        for term in (
            "conflict boundary",
            "conflict rule",
            "runtime policy wins",
            "route expectations win",
            "team settings win",
            "no runtime policy change",
            "no grant policy change",
        )
    )
    return has_readiness_gap and has_consumer_flow and has_conflict_boundary


def routing_context_mediation_evidence(text: str) -> bool:
    has_context_source = any(
        term in text
        for term in (
            "routing context source",
            "approved-bundle routing context",
            "approved bundle routing context",
            "routing descriptor",
            "route context",
            "routing context",
        )
    )
    has_projection_consumer = any(
        term in text
        for term in (
            "projection consumer",
            "route execution handoff",
            "route selection",
            "prompt-run route",
            "route collaboration",
            "chat-gateway projection",
        )
    )
    has_route_meaning_guardrail = any(
        term in text
        for term in (
            "route meaning guardrail",
            "conversation owns route meaning",
            "must not recalculate route meaning",
            "no route meaning recalculation",
            "projection-only",
            "projection only",
        )
    )
    return has_context_source and has_projection_consumer and has_route_meaning_guardrail


def artifact_behavior_target_owner(target: str) -> str | None:
    if target in {"artifact readiness", "routing-context mediation"}:
        return "chat-gateway"
    if target in {
        "planning-decision behavior",
        "runtime preparation behavior",
        "tool grant policy",
        "hook loading boundary",
        "driver-facing diagnostics",
    }:
        return "agent-runtime"
    return None


def validate_downstream_websocket_public_contract_semantics(intake: dict[str, Any]) -> list[str]:
    if intake.get("selectedCandidate") != "downstream_websocket_parity":
        return []
    promotion_decision = intake.get("promotionDecision")
    public_surface_impact = intake.get("publicSurfaceImpact")
    next_packet = normalized_text(intake.get("nextPacket"))
    evidence_text = " ".join([
        normalized_text(intake.get("evidenceSearchPlan")),
        normalized_text(intake.get("perspectiveFindings")),
        normalized_text(intake.get("rejectedEvidence")),
        normalized_text(intake.get("nonOwnerRules")),
        normalized_text(intake.get("patchEvidencePlan")),
        normalized_text(intake.get("expectedBehaviorDecisionGate")),
    ])

    issues: list[str] = []
    if public_surface_impact == "public_contract_gate_required":
        if promotion_decision != "reject_or_defer":
            issues.append(
                "downstream_websocket_parity intake with public_contract_gate_required must reject or defer until a public contract gate is opened",
            )
        if "public contract" not in next_packet and "public_contract_gate" not in next_packet:
            issues.append(
                "downstream_websocket_parity intake with public_contract_gate_required must route nextPacket to a public contract gate",
            )
    if promotion_decision == "open_patch_evidence_task" and public_surface_impact != "none":
        issues.append(
            "downstream_websocket_parity patch evidence tasks must keep publicSurfaceImpact as none",
        )
    if promotion_decision == "open_patch_evidence_task":
        if "submitpromptrequest" not in evidence_text and "prompt request" not in evidence_text:
            issues.append(
                "downstream_websocket_parity patch evidence must preserve SubmitPromptRequest or prompt request shape guardrail",
            )
        if "public socket payload" not in evidence_text and "public payload" not in evidence_text:
            issues.append(
                "downstream_websocket_parity patch evidence must preserve public socket payload guardrail",
            )
        source_bound_replay = (
            "expectedbehaviordecisionrequired=true" in evidence_text
            or "stored_event_envelope_summary" in evidence_text
        )
        if source_bound_replay and "defer_product_patch_until_direct_or_repeated_evidence" not in evidence_text:
            issues.append(
                "downstream_websocket_parity source-bound replay intake must preserve expectedBehaviorDecisionGate with defer_product_patch_until_direct_or_repeated_evidence before product patch work",
            )
        if not source_bound_replay:
            if not downstream_same_scenario_identity_evidence(evidence_text):
                issues.append(
                    "downstream_websocket_parity patch evidence must name same scenario identity for CLI/socket comparison",
                )
            if not downstream_direct_or_repeated_evidence(evidence_text):
                issues.append(
                    "downstream_websocket_parity patch evidence must name direct same-run or repeated-stable evidence before product parity work",
                )
        if not downstream_comparison_classification_evidence(evidence_text):
            issues.append(
                "downstream_websocket_parity patch evidence must preserve comparison classification before product parity work",
            )
    return issues


def downstream_same_scenario_identity_evidence(text: str) -> bool:
    return any(
        term in text
        for term in (
            "same scenario identity",
            "same scenario",
            "scenario identity",
            "same run id",
            "shared run id",
            "same provider/model/workspace",
        )
    )


def downstream_direct_or_repeated_evidence(text: str) -> bool:
    return any(
        term in text
        for term in (
            "direct same-run",
            "direct same run",
            "same-run",
            "same run",
            "repeated-stable",
            "repeated stable",
            "repeated live capture",
            "direct/repeated",
            "deterministic shared replay",
            "shared replay fixture",
            "local_cli_shared_replay",
            "shared-replay",
            "shared replay evidence",
        )
    )


def downstream_comparison_classification_evidence(text: str) -> bool:
    return any(
        term in text
        for term in (
            "classification=",
            "comparison classification",
            "patch_owned_drift",
            "missing_capture_evidence",
            "public_contract_gate_required",
            "no_drift",
            "out_of_scope",
        )
    )


def validate_a2a_lifecycle_hardening_semantics(intake: dict[str, Any]) -> list[str]:
    if intake.get("selectedCandidate") != "a2a_runtime_behavior":
        return []
    promotion_decision = intake.get("promotionDecision")
    if promotion_decision not in {
        "ask_user_for_decision",
        "open_lifecycle_hardening_proposal",
    }:
        return []

    evidence_text = " ".join([
        normalized_text(intake.get("acceptanceScenario")),
        normalized_text(intake.get("architectureRationale")),
        normalized_text(intake.get("evidenceSearchPlan")),
        normalized_text(intake.get("perspectiveFindings")),
        normalized_text(intake.get("rejectedEvidence")),
        normalized_text(intake.get("moduleExecutionFlowBinding")),
        normalized_text(intake.get("patchEvidencePlan")),
        normalized_text(intake.get("nonOwnerRules")),
        normalized_text(intake.get("nextPacket")),
    ])
    required_terms = {
        "lifecycle": "lifecycle owner/root",
        "budget": "budget controls",
        "aggregation": "aggregation rule",
        "stop": "stop condition",
        "rollback": "rollback path",
    }
    issues: list[str] = []
    for token, label in required_terms.items():
        if token not in evidence_text:
            issues.append(
                f"a2a_runtime_behavior intake must preserve {label} before asking for or opening lifecycle hardening",
            )
    if "tool boundary" not in evidence_text and "tool grant" not in evidence_text:
        issues.append(
            "a2a_runtime_behavior intake must preserve tool boundary before asking for or opening lifecycle hardening",
        )
    if (
        promotion_decision == "open_lifecycle_hardening_proposal"
        and not a2a_repeated_local_execution_failure_evidence(evidence_text)
    ):
        issues.append(
            "a2a_runtime_behavior lifecycle hardening proposal must preserve repeated local-execution failure evidence",
        )
    if (
        promotion_decision == "open_lifecycle_hardening_proposal"
        and a2a_plan_loop_composition_evidence(evidence_text)
        and not a2a_plan_loop_repeat_stop_evidence(evidence_text)
    ):
        issues.append(
            "a2a_runtime_behavior plan-loop hardening proposal must preserve repeat-stop or unchanged decision-state evidence",
        )
    return issues


def validate_a2a_cli_projection_feature_semantics(intake: dict[str, Any]) -> list[str]:
    if (
        intake.get("selectedCandidate") != "a2a_runtime_behavior"
        or intake.get("promotionDecision") != "open_module_feature_slice"
    ):
        return []

    owner_module = intake.get("ownerModule")
    handoff_target = intake.get("typescriptHandoffTarget")
    changed_artifact = normalized_text(intake.get("changedArtifact"))
    if (
        owner_module == "agent-runtime"
        and handoff_target == "agent-runtime"
        and "core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-worker-execution-driver.ts"
        in changed_artifact
    ):
        return validate_a2a_runtime_driver_feature_semantics(intake)

    issues: list[str] = []
    if owner_module != "chat-gateway":
        issues.append(
            "a2a_runtime_behavior CLI projection feature slice must use `chat-gateway` as ownerModule",
        )
    if handoff_target != "chat-gateway":
        issues.append(
            "a2a_runtime_behavior CLI projection feature slice must use `chat-gateway` as typescriptHandoffTarget",
        )
    if intake.get("runtimeImpact") != "none":
        issues.append(
            "a2a_runtime_behavior CLI projection feature slice must keep `runtimeImpact` as `none`",
        )
    if intake.get("publicSurfaceImpact") != "none":
        issues.append(
            "a2a_runtime_behavior CLI projection feature slice must keep `publicSurfaceImpact` as `none`",
        )

    if (
        "apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.ts"
        not in changed_artifact
    ):
        issues.append(
            "a2a_runtime_behavior CLI projection feature slice must target `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.ts`",
        )

    evidence_text = " ".join([
        normalized_text(intake.get("acceptanceScenario")),
        normalized_text(intake.get("architectureRationale")),
        normalized_text(intake.get("evidenceSearchPlan")),
        normalized_text(intake.get("perspectiveFindings")),
        normalized_text(intake.get("rejectedEvidence")),
        normalized_text(intake.get("moduleExecutionFlowBinding")),
        normalized_text(intake.get("patchEvidencePlan")),
        normalized_text(intake.get("nonOwnerRules")),
        normalized_text(intake.get("nextPacket")),
    ])
    required_terms = {
        "a2a_reviewer_lifecycle": "internal trace kind",
        "count-only": "count-only evidence boundary",
        "raw": "raw detail exclusion",
        "public payload": "public payload closure",
        "runtime a2a": "runtime A2A closure",
        "budget": "budget control preservation",
        "aggregation": "aggregation rule preservation",
        "rollback": "rollback preservation",
        "tool boundary": "tool boundary preservation",
    }
    for token, label in required_terms.items():
        if token not in evidence_text:
            issues.append(
                f"a2a_runtime_behavior CLI projection feature slice must preserve {label}",
            )
    return issues


def validate_a2a_runtime_driver_feature_semantics(intake: dict[str, Any]) -> list[str]:
    issues: list[str] = []
    if intake.get("runtimeImpact") != "driver_behavior":
        issues.append(
            "a2a_runtime_behavior runtime driver feature slice must set `runtimeImpact` to `driver_behavior`",
        )
    if intake.get("publicSurfaceImpact") != "none":
        issues.append(
            "a2a_runtime_behavior runtime driver feature slice must keep `publicSurfaceImpact` as `none`",
        )

    evidence_text = " ".join([
        normalized_text(intake.get("acceptanceScenario")),
        normalized_text(intake.get("architectureRationale")),
        normalized_text(intake.get("evidenceSearchPlan")),
        normalized_text(intake.get("perspectiveFindings")),
        normalized_text(intake.get("rejectedEvidence")),
        normalized_text(intake.get("moduleExecutionFlowBinding")),
        normalized_text(intake.get("patchEvidencePlan")),
        normalized_text(intake.get("nonOwnerRules")),
        normalized_text(intake.get("nextPacket")),
        normalized_text(intake.get("localEvidenceRefs")),
    ])
    required_terms = {
        "a2areviewerworkerexecutionpreflightpolicy": "validated worker execution preflight policy",
        "preflight_ready_report_only": "preflight-ready report-only state",
        "runtime worker execution driver": "concrete runtime worker execution driver/root",
        "model": "model invocation policy",
        "tool": "tool boundary",
        "mcp": "MCP boundary",
        "hook": "hook boundary",
        "rollback": "rollback behavior",
        "aggregation": "aggregation behavior",
        "worker budget": "worker budget",
    }
    for token, label in required_terms.items():
        if token not in evidence_text:
            issues.append(
                f"a2a_runtime_behavior runtime driver feature slice must preserve {label}",
            )
    if not a2a_repeated_local_execution_failure_evidence(evidence_text):
        issues.append(
            "a2a_runtime_behavior runtime driver feature slice must preserve repeated local-execution failure evidence",
        )
    if a2a_plan_loop_composition_evidence(evidence_text) and not a2a_plan_loop_repeat_stop_evidence(evidence_text):
        issues.append(
            "a2a_runtime_behavior runtime driver feature slice must preserve repeat-stop or unchanged decision-state evidence",
        )
    if "public payload" not in evidence_text and "publicsurfaceimpact none" not in evidence_text:
        issues.append(
            "a2a_runtime_behavior runtime driver feature slice must preserve public payload closure",
        )
    if "grant" not in evidence_text:
        issues.append(
            "a2a_runtime_behavior runtime driver feature slice must preserve grant boundary",
        )
    return issues


def a2a_repeated_local_execution_failure_evidence(text: str) -> bool:
    has_repeated = "repeated" in text or "repeat" in text
    has_local_execution = any(
        term in text
        for term in (
            "local execution",
            "local-execution",
            "local_phase_execution",
            "local phase execution",
        )
    )
    has_failure = any(
        term in text
        for term in (
            "failure",
            "failed",
            "fails",
            "insufficient",
            "cannot complete",
            "cannot satisfy",
            "blocked",
        )
    )
    return has_repeated and has_local_execution and has_failure


def a2a_plan_loop_composition_evidence(text: str) -> bool:
    return any(
        term in text
        for term in (
            "plan-loop composition",
            "plan loop composition",
            "composed harness",
            "harness plan loop",
            "docs/plan/harness",
        )
    )


def a2a_plan_loop_repeat_stop_evidence(text: str) -> bool:
    return any(
        term in text
        for term in (
            "repeat-stop",
            "repeatstop",
            "unchanged decision-state",
            "unchanged decision state",
            "stopafterunchangeddecisionstate=3",
            "three unchanged iterations",
            "3 unchanged iterations",
            "currentloopresult",
        )
    )


def looks_like_evidence_ref(value: str) -> bool:
    lowered = value.lower()
    return any(token in lowered for token in (
        "/",
        ".md",
        ".ts",
        ".json",
        ".py",
        "prompt://",
        "scenario:",
        "artifact:",
    ))


def looks_like_validation_command(value: str) -> bool:
    stripped = value.strip()
    return stripped.startswith((
        "npm ",
        "pnpm ",
        "yarn ",
        "python3 ",
        "node ",
        "npx ",
        "tsx ",
        "tsc ",
    ))


def normalized_text(value: Any) -> str:
    if isinstance(value, str):
        return value.strip().lower()
    if isinstance(value, list):
        return " ".join(normalized_text(item) for item in value if normalized_text(item))
    if isinstance(value, dict):
        return " ".join(
            f"{str(key).strip().lower()} {normalized_text(item)}"
            for key, item in value.items()
            if str(key).strip() or normalized_text(item)
        )
    return ""


def is_not_required_text(value: str) -> bool:
    return value in {"not_required", "not required", "not applicable", "n/a", "none"}


def is_no_product_test_text(value: str) -> bool:
    if is_not_required_text(value):
        return True
    return any(phrase in value for phrase in (
        "no product test",
        "no-test",
        "no test",
        "without product test",
    ))


def validate_perspective_evidence_semantics(intake: dict[str, Any]) -> list[str]:
    promotion_decision = intake.get("promotionDecision")
    if promotion_decision not in {
        "open_module_feature_slice",
        "open_lifecycle_hardening_proposal",
    }:
        return []

    findings = non_empty_items(intake.get("perspectiveFindings"))
    issues: list[str] = []
    if len(findings) < 3:
        issues.append(
            "field `perspectiveFindings` must include at least three non-empty findings before opening module feature or lifecycle hardening work",
        )
    reviewer_names = perspective_reviewer_names(findings)
    non_synthesis_reviewers = reviewer_names - {"synthesis_reviewer"}
    if len(non_synthesis_reviewers) < 3:
        issues.append(
            "field `perspectiveFindings` must include at least three distinct non-synthesis reviewer perspectives before opening module feature or lifecycle hardening work",
        )
    if not any("synthesis" in item.lower() for item in findings):
        issues.append(
            "field `perspectiveFindings` must include a synthesis finding before opening module feature or lifecycle hardening work",
        )
    return issues


def perspective_reviewer_names(findings: list[str]) -> set[str]:
    reviewers: set[str] = set()
    for finding in findings:
        normalized = finding.lower()
        for reviewer in PERSPECTIVE_REVIEWERS:
            if reviewer in normalized:
                reviewers.add(reviewer)
    return reviewers


def non_empty_items(value: Any) -> list[str]:
    if isinstance(value, list):
        items: list[str] = []
        for item in value:
            if isinstance(item, str) and item.strip():
                items.append(item.strip())
            elif isinstance(item, dict):
                text = json.dumps(item, ensure_ascii=False, sort_keys=True)
                if text.strip() and text != "{}":
                    items.append(text)
        return items
    if isinstance(value, str) and value.strip():
        return [value.strip()]
    return []


def value_is_empty(value: Any) -> bool:
    if value is None:
        return True
    if isinstance(value, str):
        return value.strip() == ""
    if isinstance(value, (list, tuple, dict, set)):
        return len(value) == 0
    return False


def load_json(path: Path) -> dict[str, Any]:
    value = json.loads(read(path))
    if not isinstance(value, dict):
        raise SystemExit("intake JSON must be an object")
    return value


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    command_parent = argparse.ArgumentParser(add_help=False)
    command_parent.add_argument(
        "--plan-dir",
        type=Path,
        default=DEFAULT_PLAN_DIR,
        help="Harness plan directory. Defaults to docs/plan/harness.",
    )
    command_parent.add_argument(
        "--enforcement-mode",
        choices=SUPPORT_ENFORCEMENT_MODES,
        help="Explicit support-only enforcement mode. Omit to preserve legacy strict output.",
    )
    command_parent.add_argument(
        "--activation-environment",
        choices=SUPPORT_ACTIVATION_ENVIRONMENTS,
        help="Explicit support activation environment; development_open requires local or test.",
    )
    subparsers = parser.add_subparsers(dest="command", required=True)

    subparsers.add_parser(
        "schema",
        parents=[command_parent],
        help="Print the intake field schema and strict allowed values.",
    )

    template_parser = subparsers.add_parser(
        "template",
        parents=[command_parent],
        help="Print a blank intake JSON template.",
    )
    template_parser.add_argument("selected_candidate", help="Remaining candidate id.")
    template_parser.add_argument(
        "--bare",
        action="store_true",
        help="Omit helper guidance fields so the output can be filled as a finalized intake draft.",
    )
    template_parser.add_argument(
        "--behavior-target",
        help="For artifact_component_promotion helper-guided templates, select one P2 behavior target and include its handoff row.",
    )

    guide_parser = subparsers.add_parser(
        "guide",
        parents=[command_parent],
        help="Print candidate-specific missing evidence guidance.",
    )
    guide_parser.add_argument("selected_candidate", help="Remaining candidate id.")
    guide_parser.add_argument(
        "--format",
        choices=("markdown", "json"),
        default="markdown",
        help="Guidance output format. Defaults to markdown.",
    )

    validate_runners_parser = subparsers.add_parser(
        "validate-runners",
        parents=[command_parent],
        help="Validate candidate evidence runner commands against local TypeScript source paths.",
    )
    validate_runners_parser.add_argument(
        "--repo-root",
        type=Path,
        help="Repository root. Defaults to the parent of docs/plan.",
    )
    validate_runners_parser.add_argument(
        "--format",
        choices=("markdown", "json"),
        default="markdown",
        help="Validation output format. Defaults to markdown.",
    )

    validate_listed_parser = subparsers.add_parser(
        "validate-listed-drafts",
        parents=[command_parent],
        help="Validate every intake draft listed as validated by the next-action report.",
    )
    validate_listed_parser.add_argument(
        "--repo-root",
        type=Path,
        help="Repository root. Defaults to the parent of docs/plan.",
    )
    validate_listed_parser.add_argument(
        "--format",
        choices=("markdown", "json"),
        default="markdown",
        help="Validation output format. Defaults to markdown.",
    )

    validate_parser = subparsers.add_parser(
        "validate",
        parents=[command_parent],
        help="Validate a filled intake JSON file.",
    )
    validate_parser.add_argument("intake_json", type=Path, help="Path to filled intake JSON.")
    validate_parser.add_argument(
        "--format",
        choices=("markdown", "json"),
        default="markdown",
        help="Validation output format. Defaults to markdown.",
    )

    args = parser.parse_args()

    if not args.plan_dir.exists():
        raise SystemExit(f"plan directory does not exist: {args.plan_dir}")
    try:
        _, _, explicit_mode = resolve_support_enforcement(
            args.enforcement_mode,
            args.activation_environment,
        )
    except SupportEnforcementConfigurationError as error:
        parser.error(str(error))
    if explicit_mode and args.command != "validate":
        parser.error(
            "`--enforcement-mode` and `--activation-environment` are supported "
            "only by the `validate` subcommand",
        )

    if args.command == "schema":
        print(read_intake_spec(args.plan_dir).json())
        return 0

    if args.command == "template":
        print(json.dumps(
            build_template(
                args.plan_dir,
                args.selected_candidate,
                include_helpers=not args.bare,
                behavior_target=args.behavior_target,
            ),
            ensure_ascii=False,
            indent=2,
        ))
        return 0

    if args.command == "guide":
        print(guidance_output(args.plan_dir, args.selected_candidate, args.format))
        return 0

    if args.command == "validate-runners":
        repo_root = args.repo_root if args.repo_root else args.plan_dir.resolve().parents[2]
        result = validate_guidance_runner_commands(args.plan_dir, repo_root)
        print(result.json() if args.format == "json" else result.markdown())
        return 0 if result.ok() else 1

    if args.command == "validate-listed-drafts":
        repo_root = args.repo_root if args.repo_root else args.plan_dir.resolve().parents[2]
        result = validate_listed_drafts(args.plan_dir, repo_root)
        print(result.json() if args.format == "json" else result.markdown())
        return 0 if result.ok() else 1

    result = validate_intake(
        args.plan_dir,
        load_json(args.intake_json),
        args.enforcement_mode,
        args.activation_environment,
    )
    print(result.json() if args.format == "json" else result.markdown())
    return 0 if result.ok() else 1


if __name__ == "__main__":
    raise SystemExit(main())
