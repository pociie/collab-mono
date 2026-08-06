#!/usr/bin/env python3
"""Shared priority gate policy for harness planning support tools.

This module is support-lane policy only. It keeps report, intake validation,
and packet shape checks aligned without authorizing product code.
"""

from __future__ import annotations

from dataclasses import dataclass


PRIORITY_GATE_CANDIDATES = (
    "runtime_phase_requirement_consumption",
    "artifact_component_promotion",
    "downstream_websocket_parity",
    "a2a_runtime_behavior",
)

PROMOTION_DECISIONS_BY_GATE_STATUS = {
    "evidence_gated": (
        "open_patch_evidence_task",
        "ask_user_for_decision",
        "reject_or_defer",
    ),
    "patch_evidence_required": (
        "open_patch_evidence_task",
        "ask_user_for_decision",
        "reject_or_defer",
    ),
    "patch_owned_drift_ready": (
        "open_patch_evidence_task",
        "ask_user_for_decision",
        "reject_or_defer",
    ),
    "lifecycle_hardening_required": (
        "open_lifecycle_hardening_proposal",
        "ask_user_for_decision",
        "reject_or_defer",
    ),
    "projection_ready": (
        "open_module_feature_slice",
        "ask_user_for_decision",
        "reject_or_defer",
    ),
    "ready_for_intake": (
        "open_module_feature_slice",
        "open_patch_evidence_task",
        "open_lifecycle_hardening_proposal",
        "ask_user_for_decision",
        "reject_or_defer",
    ),
}

ALLOWED_PRIORITY_GATE_STATUSES = tuple(PROMOTION_DECISIONS_BY_GATE_STATUS)

PROMOTION_DECISIONS_BY_CANDIDATE = {
    "runtime_phase_requirement_consumption": (
        "open_module_feature_slice",
        "open_patch_evidence_task",
        "ask_user_for_decision",
        "reject_or_defer",
    ),
    "artifact_component_promotion": (
        "open_module_feature_slice",
        "open_patch_evidence_task",
        "ask_user_for_decision",
        "reject_or_defer",
    ),
    "downstream_websocket_parity": (
        "open_patch_evidence_task",
        "ask_user_for_decision",
        "reject_or_defer",
    ),
    "a2a_runtime_behavior": (
        "open_module_feature_slice",
        "open_lifecycle_hardening_proposal",
        "ask_user_for_decision",
        "reject_or_defer",
    ),
}

SUPPORT_ENFORCEMENT_MODES = (
    "development_open",
    "shadow",
    "warn",
    "enforced",
)

SUPPORT_ACTIVATION_ENVIRONMENTS = (
    "local",
    "test",
    "production",
)

RUNTIME_NOT_EVALUATED = "runtime_not_evaluated"


class SupportEnforcementConfigurationError(ValueError):
    """Raised when an explicit support-only enforcement context is invalid."""


@dataclass(frozen=True)
class SupportGateEvaluation:
    candidate: str
    evidence_state: str
    enforcement_mode: str
    activation_environment: str | None
    evaluated_decisions: tuple[str, ...]
    effective_decisions: tuple[str, ...]
    would_block: bool
    runtime_status: str = RUNTIME_NOT_EVALUATED

    def to_dict(self) -> dict[str, object]:
        return {
            "candidate": self.candidate,
            "evidenceState": self.evidence_state,
            "enforcementMode": self.enforcement_mode,
            "activationEnvironment": self.activation_environment,
            "evaluatedPromotionDecisions": list(self.evaluated_decisions),
            "effectivePromotionDecisions": list(self.effective_decisions),
            "wouldBlock": self.would_block,
            "runtimeStatus": self.runtime_status,
        }


def allowed_promotion_decisions(gate_status: str) -> tuple[str, ...]:
    return PROMOTION_DECISIONS_BY_GATE_STATUS.get(gate_status, ())


def candidate_static_promotion_decisions(candidate: str) -> tuple[str, ...]:
    return PROMOTION_DECISIONS_BY_CANDIDATE.get(candidate, ())


def resolve_support_enforcement(
    enforcement_mode: str | None = None,
    activation_environment: str | None = None,
) -> tuple[str, str | None, bool]:
    explicit = enforcement_mode is not None or activation_environment is not None
    resolved_mode = enforcement_mode or "enforced"
    if resolved_mode not in SUPPORT_ENFORCEMENT_MODES:
        expected = ", ".join(SUPPORT_ENFORCEMENT_MODES)
        raise SupportEnforcementConfigurationError(
            f"unknown support enforcement mode `{resolved_mode}`; expected one of: {expected}",
        )
    if (
        activation_environment is not None
        and activation_environment not in SUPPORT_ACTIVATION_ENVIRONMENTS
    ):
        expected = ", ".join(SUPPORT_ACTIVATION_ENVIRONMENTS)
        raise SupportEnforcementConfigurationError(
            "unknown support activation environment "
            f"`{activation_environment}`; expected one of: {expected}",
        )
    if resolved_mode == "development_open" and activation_environment not in {"local", "test"}:
        raise SupportEnforcementConfigurationError(
            "support enforcement mode `development_open` requires "
            "`--activation-environment local` or `--activation-environment test`; "
            "missing or production activation fails closed",
        )
    return resolved_mode, activation_environment, explicit


def evaluate_support_gate(
    candidate: str,
    evidence_state: str,
    enforcement_mode: str = "enforced",
    activation_environment: str | None = None,
) -> SupportGateEvaluation:
    resolved_mode, resolved_environment, _ = resolve_support_enforcement(
        enforcement_mode,
        activation_environment,
    )
    evaluated_decisions = allowed_promotion_decisions(evidence_state)
    candidate_decisions = candidate_static_promotion_decisions(candidate)
    effective_decisions = (
        candidate_decisions
        if (
            resolved_mode == "development_open"
            and candidate_decisions
            and evidence_state in ALLOWED_PRIORITY_GATE_STATUSES
        )
        else evaluated_decisions
    )
    would_block = effective_decisions != evaluated_decisions
    return SupportGateEvaluation(
        candidate=candidate,
        evidence_state=evidence_state,
        enforcement_mode=resolved_mode,
        activation_environment=resolved_environment,
        evaluated_decisions=evaluated_decisions,
        effective_decisions=effective_decisions,
        would_block=would_block,
    )
