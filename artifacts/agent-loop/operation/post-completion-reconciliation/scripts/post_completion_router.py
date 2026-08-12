#!/usr/bin/env python3
"""Deterministic report-only post-completion lane router."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any


REF = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._:/#@-]{0,255}$")
TRIGGERS = {
    "worker_done",
    "phase_accepted",
    "pr_opened",
    "pr_updated",
    "pr_merged",
    "post_merge_observed",
    "close_requested",
}
GATES = {
    "merge",
    "product_direction",
    "public_contract",
    "production_release",
    "destructive_cleanup",
    "legal_hold",
    "canonical_recovery",
}


def require_object(value: Any, name: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError(f"{name} must be an object")
    return value


def require_fields(value: dict[str, Any], name: str, expected: set[str]) -> None:
    if set(value) != expected:
        raise ValueError(f"{name} fields must be exactly {sorted(expected)}")


def require_enum(value: Any, name: str, allowed: set[str]) -> str:
    if not isinstance(value, str) or value not in allowed:
        raise ValueError(f"{name} must be one of {sorted(allowed)}")
    return value


def require_ref(value: Any, name: str, nullable: bool = False) -> str | None:
    if value is None and nullable:
        return None
    if not isinstance(value, str) or not REF.fullmatch(value):
        raise ValueError(f"{name} must be an opaque portable ref")
    return value


def require_bool(value: Any, name: str) -> bool:
    if not isinstance(value, bool):
        raise ValueError(f"{name} must be boolean")
    return value


def require_count(value: Any, name: str) -> int:
    if not isinstance(value, int) or isinstance(value, bool) or value < 0:
        raise ValueError(f"{name} must be a non-negative integer")
    return value


def parse_snapshot(value: Any) -> dict[str, Any]:
    data = require_object(value, "snapshot")
    expected = {
        "schemaVersion",
        "snapshotRef",
        "observedAt",
        "objectiveRef",
        "planRevision",
        "trigger",
        "axes",
        "pendingHumanGates",
    }
    if set(data) != expected:
        raise ValueError(f"snapshot fields must be exactly {sorted(expected)}")
    if data["schemaVersion"] != "post-completion-snapshot/v1":
        raise ValueError("unsupported schemaVersion")
    require_ref(data["snapshotRef"], "snapshotRef")
    require_ref(data["objectiveRef"], "objectiveRef")
    observed_at = data["observedAt"]
    if not isinstance(observed_at, str) or "T" not in observed_at or not observed_at.endswith("Z"):
        raise ValueError("observedAt must be a UTC date-time")
    revision = data["planRevision"]
    if not isinstance(revision, int) or isinstance(revision, bool) or revision < 1:
        raise ValueError("planRevision must be a positive integer")
    require_enum(data["trigger"], "trigger", TRIGGERS)

    axes = require_object(data["axes"], "axes")
    required_axes = {
        "dispatch",
        "candidate",
        "delivery",
        "postMerge",
        "knowledge",
        "workItem",
        "resources",
        "lifecycle",
    }
    if set(axes) != required_axes:
        raise ValueError(f"axes fields must be exactly {sorted(required_axes)}")

    dispatch = require_object(axes["dispatch"], "axes.dispatch")
    require_fields(dispatch, "axes.dispatch", {"state", "resourceDisposition"})
    require_enum(dispatch.get("state"), "axes.dispatch.state", {"pending", "settled", "diverged"})
    require_enum(
        dispatch.get("resourceDisposition"),
        "axes.dispatch.resourceDisposition",
        {"pending", "released", "retained", "transferred", "not_applicable"},
    )

    candidate = require_object(axes["candidate"], "axes.candidate")
    require_fields(candidate, "axes.candidate", {"state", "commitRef", "validationRef"})
    candidate_state = require_enum(
        candidate.get("state"),
        "axes.candidate.state",
        {"unmaterialized", "rejected", "accepted", "invalidated"},
    )
    commit_ref = require_ref(candidate.get("commitRef"), "axes.candidate.commitRef", True)
    validation_ref = require_ref(candidate.get("validationRef"), "axes.candidate.validationRef", True)
    if candidate_state == "accepted" and (commit_ref is None or validation_ref is None):
        raise ValueError("accepted candidate requires commitRef and validationRef")

    delivery = require_object(axes["delivery"], "axes.delivery")
    require_fields(
        delivery,
        "axes.delivery",
        {"state", "prRef", "checksState", "reviewState", "targetReachability"},
    )
    delivery_state = require_enum(
        delivery.get("state"),
        "axes.delivery.state",
        {"not_started", "draft_pr", "in_review", "changes_requested", "merge_ready", "merged", "blocked"},
    )
    pr_ref = require_ref(delivery.get("prRef"), "axes.delivery.prRef", True)
    require_enum(
        delivery.get("checksState"),
        "axes.delivery.checksState",
        {"not_required", "unknown", "pending", "passed", "failed", "unavailable"},
    )
    require_enum(
        delivery.get("reviewState"),
        "axes.delivery.reviewState",
        {"not_required", "unknown", "pending", "approved", "changes_requested"},
    )
    require_enum(
        delivery.get("targetReachability"),
        "axes.delivery.targetReachability",
        {"unknown", "reachable", "not_reachable"},
    )
    if delivery_state not in {"not_started", "blocked"} and pr_ref is None:
        raise ValueError("published or merged delivery requires prRef")

    post_merge = require_object(axes["postMerge"], "axes.postMerge")
    require_fields(post_merge, "axes.postMerge", {"required", "state", "evidenceRef"})
    post_merge_required = require_bool(post_merge.get("required"), "axes.postMerge.required")
    post_merge_state = require_enum(
        post_merge.get("state"),
        "axes.postMerge.state",
        {"not_required", "pending", "passed", "failed", "unavailable"},
    )
    post_merge_ref = require_ref(post_merge.get("evidenceRef"), "axes.postMerge.evidenceRef", True)
    if post_merge_required and post_merge_state == "not_required":
        raise ValueError("required postMerge axis cannot be not_required")
    if post_merge_state == "passed" and post_merge_ref is None:
        raise ValueError("passed postMerge axis requires evidenceRef")

    knowledge = require_object(axes["knowledge"], "axes.knowledge")
    require_fields(knowledge, "axes.knowledge", {"required", "state", "changeSetRef"})
    knowledge_required = require_bool(knowledge.get("required"), "axes.knowledge.required")
    knowledge_state = require_enum(
        knowledge.get("state"),
        "axes.knowledge.state",
        {"not_required", "pending", "validated", "published", "blocked"},
    )
    knowledge_ref = require_ref(knowledge.get("changeSetRef"), "axes.knowledge.changeSetRef", True)
    if knowledge_required and knowledge_state == "not_required":
        raise ValueError("required knowledge axis cannot be not_required")
    if knowledge_state in {"validated", "published"} and knowledge_ref is None:
        raise ValueError(f"{knowledge_state} knowledge axis requires changeSetRef")

    work_item = require_object(axes["workItem"], "axes.workItem")
    require_fields(
        work_item,
        "axes.workItem",
        {"state", "closureDisposition", "unresolvedRequiredChildren"},
    )
    work_item_state = require_enum(work_item.get("state"), "axes.workItem.state", {"pending", "reconciled", "blocked"})
    closure_disposition = require_enum(
        work_item.get("closureDisposition"),
        "axes.workItem.closureDisposition",
        {"unknown", "kept_open", "closed", "successor_created"},
    )
    unresolved_children = require_count(work_item.get("unresolvedRequiredChildren"), "axes.workItem.unresolvedRequiredChildren")
    if work_item_state == "reconciled" and (closure_disposition == "unknown" or unresolved_children > 0):
        raise ValueError("reconciled workItem requires a terminal closureDisposition and no unresolved required children")

    resources = require_object(axes["resources"], "axes.resources")
    require_fields(
        resources,
        "axes.resources",
        {"state", "activeWorkers", "unsettledClaims", "unsettledEffects"},
    )
    require_enum(resources.get("state"), "axes.resources.state", {"pending", "settled", "blocked"})
    for field in ("activeWorkers", "unsettledClaims", "unsettledEffects"):
        require_count(resources.get(field), f"axes.resources.{field}")

    lifecycle = require_object(axes["lifecycle"], "axes.lifecycle")
    require_fields(
        lifecycle,
        "axes.lifecycle",
        {"canonicalState", "projectionState", "closeCheckpointRef", "finalReportRef"},
    )
    require_enum(
        lifecycle.get("canonicalState"),
        "axes.lifecycle.canonicalState",
        {"active", "closing", "completed", "archived", "unknown"},
    )
    require_enum(
        lifecycle.get("projectionState"),
        "axes.lifecycle.projectionState",
        {"fresh", "stale", "diverged", "unknown"},
    )
    require_ref(lifecycle.get("closeCheckpointRef"), "axes.lifecycle.closeCheckpointRef", True)
    require_ref(lifecycle.get("finalReportRef"), "axes.lifecycle.finalReportRef", True)

    gates = data["pendingHumanGates"]
    if not isinstance(gates, list):
        raise ValueError("pendingHumanGates must be an array")
    seen: set[tuple[str, str]] = set()
    for index, gate_value in enumerate(gates):
        gate = require_object(gate_value, f"pendingHumanGates[{index}]")
        if set(gate) != {"kind", "gateRef"}:
            raise ValueError("each human gate must contain kind and gateRef only")
        kind = require_enum(gate["kind"], f"pendingHumanGates[{index}].kind", GATES)
        gate_ref = require_ref(gate["gateRef"], f"pendingHumanGates[{index}].gateRef")
        key = (kind, gate_ref or "")
        if key in seen:
            raise ValueError("pendingHumanGates must be unique")
        seen.add(key)
    return data


def report(
    snapshot: dict[str, Any],
    decision: str,
    reasons: list[str],
    active: list[str],
    blocked: list[str],
    next_action: str,
    *,
    can_close: bool = False,
    terminal: bool = False,
    gates: list[str] | None = None,
) -> dict[str, Any]:
    return {
        "schemaVersion": "post-completion-decision/v1",
        "snapshotRef": snapshot["snapshotRef"],
        "decision": decision,
        "reasonCodes": sorted(set(reasons)),
        "activeLanes": active,
        "blockedLanes": blocked,
        "requiredHumanGates": sorted(set(gates or [])),
        "nextActionCode": next_action,
        "authorityEffect": "none",
        "canCloseSession": can_close,
        "terminal": terminal,
    }


def evaluate(value: Any) -> dict[str, Any]:
    snapshot = parse_snapshot(value)
    axes = snapshot["axes"]
    dispatch = axes["dispatch"]
    candidate = axes["candidate"]
    delivery = axes["delivery"]
    post_merge = axes["postMerge"]
    knowledge = axes["knowledge"]
    work_item = axes["workItem"]
    resources = axes["resources"]
    lifecycle = axes["lifecycle"]
    gates = sorted({gate["kind"] for gate in snapshot["pendingHumanGates"]})

    # INV-PC-001: canonical divergence invalidates every downstream projection,
    # so recovery has precedence over an otherwise accepted candidate or PR.
    if dispatch["state"] == "diverged" or lifecycle["projectionState"] in {"stale", "diverged", "unknown"}:
        required = sorted(set(gates + ["canonical_recovery"]))
        return report(
            snapshot,
            "reconcile_lifecycle",
            ["canonical_projection_or_dispatch_divergence"],
            ["lifecycle_reconciliation"],
            ["candidate_validation", "pr_delivery", "session_close"],
            "obtain_canonical_recovery_decision",
            gates=required,
        )

    close_refs_present = lifecycle["closeCheckpointRef"] is not None and lifecycle["finalReportRef"] is not None
    if lifecycle["canonicalState"] in {"completed", "archived"} and not close_refs_present:
        required = sorted(set(gates + ["canonical_recovery"]))
        return report(
            snapshot,
            "reconcile_lifecycle",
            ["canonical_close_missing_required_refs"],
            ["lifecycle_reconciliation"],
            ["session_close"],
            "reconcile_close_checkpoint_and_final_report",
            gates=required,
        )

    if dispatch["state"] != "settled" or dispatch["resourceDisposition"] == "pending":
        return report(
            snapshot,
            "settle_execution",
            ["dispatch_or_worker_disposition_pending"],
            ["completion_intake"],
            ["candidate_validation"],
            "settle_exact_dispatch_and_worker",
            gates=gates,
        )

    if candidate["state"] == "unmaterialized":
        return report(snapshot, "validate_candidate", ["candidate_not_materialized"], ["candidate_validation"], ["pr_delivery"], "materialize_and_validate_candidate", gates=gates)
    if candidate["state"] in {"rejected", "invalidated"}:
        return report(snapshot, "correct_candidate", [f"candidate_{candidate['state']}"], ["candidate_validation"], ["pr_delivery"], "route_bounded_correction", gates=gates)

    # INV-PC-003: technical readiness cannot consume or bypass a human gate.
    if gates:
        return report(
            snapshot,
            "require_hitl",
            ["pending_human_decision"],
            [],
            ["pr_delivery", "merge_decision", "session_close"],
            "resolve_digest_bound_human_gate",
            gates=gates,
        )

    state = delivery["state"]
    checks = delivery["checksState"]
    review = delivery["reviewState"]
    if state == "merged" and (checks == "failed" or review == "changes_requested"):
        return report(
            snapshot,
            "reconcile_delivery_state",
            ["merged_delivery_conflicts_with_review_or_checks"],
            ["pr_review"],
            ["post_merge_verification", "session_close"],
            "refresh_provider_delivery_facts",
            gates=gates,
        )
    if state == "not_started":
        return report(snapshot, "route_delivery", ["accepted_candidate_not_published"], ["pr_delivery"], [], "publish_or_update_single_pr", gates=gates)
    if state == "blocked":
        return report(snapshot, "require_hitl", ["delivery_blocked"], [], ["pr_delivery", "session_close"], "resolve_delivery_owner_or_provider_block", gates=gates)
    if state == "changes_requested" or checks == "failed" or review == "changes_requested":
        return report(snapshot, "correct_candidate", ["review_or_check_rejected_candidate"], ["candidate_validation", "pr_review"], ["merge_decision"], "apply_bounded_review_correction", gates=gates)
    if state in {"draft_pr", "in_review"}:
        if checks in {"passed", "not_required"} and review == "approved":
            return report(snapshot, "reconcile_delivery_state", ["provider_state_lags_merge_readiness"], ["pr_review"], ["merge_decision"], "refresh_provider_merge_readiness", gates=gates)
        return report(snapshot, "await_review_events", ["review_or_checks_pending"], ["pr_review"], ["merge_decision"], "wait_for_review_check_or_question_event", gates=gates)
    if state == "merge_ready":
        if checks not in {"passed", "not_required"} or review not in {"approved", "not_required"}:
            return report(
                snapshot,
                "reconcile_delivery_state",
                ["merge_readiness_missing_review_or_checks"],
                ["pr_review"],
                ["merge_decision"],
                "refresh_provider_merge_readiness",
                gates=gates,
            )
        # INV-PC-004: provider readiness is evidence, never merge authority.
        required = sorted(set(gates + ["merge"]))
        return report(snapshot, "require_hitl", ["merge_requires_human_decision"], ["merge_decision"], ["post_merge_verification"], "obtain_digest_bound_merge_decision", gates=required)

    # INV-PC-005: merged provider state must be joined to the declared target.
    if delivery["targetReachability"] != "reachable":
        return report(snapshot, "verify_post_merge", ["merged_candidate_not_proven_on_target"], ["post_merge_verification"], ["knowledge_publication", "work_item_reconciliation", "resource_settlement"], "verify_target_reachability", gates=gates)
    if post_merge["required"] and post_merge["state"] in {"pending", "unavailable"}:
        return report(snapshot, "verify_post_merge", ["post_merge_verification_pending"], ["post_merge_verification"], ["knowledge_publication", "work_item_reconciliation", "resource_settlement"], "run_or_observe_post_merge_verification", gates=gates)
    if post_merge["required"] and post_merge["state"] == "failed":
        return report(snapshot, "recover_post_merge", ["post_merge_verification_failed"], ["post_merge_verification", "work_item_reconciliation"], ["session_close"], "record_recovery_or_follow_up_owner", gates=gates)

    # INV-PC-006: follow-up lanes may fan out, but close waits for all of them.
    active: list[str] = []
    blocked: list[str] = []
    if knowledge["required"] and knowledge["state"] != "published":
        (blocked if knowledge["state"] == "blocked" else active).append("knowledge_publication")
    if work_item["state"] != "reconciled" or work_item["unresolvedRequiredChildren"] > 0:
        (blocked if work_item["state"] == "blocked" else active).append("work_item_reconciliation")
    resource_counts = resources["activeWorkers"] + resources["unsettledClaims"] + resources["unsettledEffects"]
    if resources["state"] != "settled" or resource_counts > 0:
        (blocked if resources["state"] == "blocked" else active).append("resource_settlement")
    if active or blocked:
        reasons = ["required_follow_up_lanes_pending"]
        if blocked:
            reasons.append("follow_up_lane_blocked")
        return report(snapshot, "run_follow_up_lanes", reasons, active, blocked + ["session_close"], "run_distinct_owner_follow_up_lanes", gates=gates)

    if lifecycle["canonicalState"] in {"completed", "archived"} and close_refs_present:
        return report(snapshot, "completed", ["all_completion_axes_converged"], [], [], "no_further_action", can_close=True, terminal=True, gates=gates)
    return report(snapshot, "close_session", ["follow_up_lanes_settled_close_pending"], ["session_close"], [], "append_close_checkpoint_and_final_report", can_close=True, gates=gates)


def render_markdown(result: dict[str, Any]) -> str:
    active = ", ".join(result["activeLanes"]) or "none"
    blocked = ", ".join(result["blockedLanes"]) or "none"
    gates = ", ".join(result["requiredHumanGates"]) or "none"
    reasons = ", ".join(result["reasonCodes"])
    return "\n".join(
        [
            "# Post-Completion Reconciliation Decision",
            "",
            f"- Snapshot: `{result['snapshotRef']}`",
            f"- Decision: `{result['decision']}`",
            f"- Reasons: `{reasons}`",
            f"- Active lanes: `{active}`",
            f"- Blocked lanes: `{blocked}`",
            f"- Human gates: `{gates}`",
            f"- Next action: `{result['nextActionCode']}`",
            f"- Can close session: `{str(result['canCloseSession']).lower()}`",
            f"- Terminal: `{str(result['terminal']).lower()}`",
            "- Authority effect: `none`",
        ]
    )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--format", choices=("json", "markdown"), default="json")
    args = parser.parse_args()
    result = evaluate(json.loads(args.input.read_text(encoding="utf-8")))
    if args.format == "json":
        print(json.dumps(result, indent=2, sort_keys=True))
    else:
        print(render_markdown(result))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
