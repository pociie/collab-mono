#!/usr/bin/env python3
"""Shared priority gate policy for harness planning support tools.

This module is support-lane policy only. It keeps report, intake validation,
and packet shape checks aligned without authorizing product code.
"""

from __future__ import annotations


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


def allowed_promotion_decisions(gate_status: str) -> tuple[str, ...]:
    return PROMOTION_DECISIONS_BY_GATE_STATUS.get(gate_status, ())
