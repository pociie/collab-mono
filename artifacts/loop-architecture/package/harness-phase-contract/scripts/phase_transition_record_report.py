#!/usr/bin/env python3
"""Validate phase transition record semantics as report-only evidence."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any


ALLOWED_TRANSITIONS = {
    ("planned", "ready"),
    ("ready", "executing"),
    ("executing", "candidate"),
    ("executing", "blocked_external"),
    ("executing", "replan_required"),
    ("candidate", "validating"),
    ("validating", "accepted"),
    ("validating", "executing"),
    ("validating", "blocked_external"),
    ("validating", "replan_required"),
    ("accepted", "integrated"),
    ("accepted", "completed"),
    ("accepted", "replan_required"),
    ("integrated", "completed"),
    ("blocked_external", "ready"),
    ("blocked_external", "executing"),
    ("blocked_external", "replan_required"),
    ("replan_required", "superseded"),
}
CANDIDATE_STATES = {"candidate", "validating", "accepted", "integrated", "completed"}
REQUIRED_FIELDS = (
    "schemaVersion", "transitionRef", "planRef", "planDigest", "phaseId",
    "phaseRevision", "phaseDocumentRef", "phaseDocumentDigest", "fromState",
    "toState", "expectedSnapshotDigest", "integrationDisposition", "predecessorDecisionRefs",
    "transitionOwnerRef", "decidedAt", "invalidationConditions", "effects",
)


def load_document(source: str) -> dict[str, Any]:
    if source == "-":
        value = json.load(sys.stdin)
    else:
        with Path(source).open(encoding="utf-8") as handle:
            value = json.load(handle)
    if not isinstance(value, dict):
        raise ValueError("transition record must be a JSON object")
    return value


def report(record: dict[str, Any]) -> dict[str, Any]:
    findings: list[dict[str, str]] = []

    def add(identifier: str, reason: str) -> None:
        findings.append({"id": identifier, "reason": reason})

    for field in REQUIRED_FIELDS:
        if record.get(field) in (None, "", []):
            add("missing_transition_field", f"missing required field: {field}")
    schema_version = record.get("schemaVersion")
    if schema_version not in {"phase-transition-record/v1", "phase-transition-record/v2"}:
        add("unknown_schema_version", "schemaVersion must be phase-transition-record/v1 or v2")
    if schema_version == "phase-transition-record/v2" and not record.get("hitlDisposition"):
        add("missing_transition_field", "missing required field: hitlDisposition")

    from_state = record.get("fromState")
    to_state = record.get("toState")
    if (from_state, to_state) not in ALLOWED_TRANSITIONS:
        add("disallowed_transition", f"transition is not allowed: {from_state} -> {to_state}")

    effects = record.get("effects") if isinstance(record.get("effects"), dict) else {}
    if effects.get("phaseState") != to_state:
        add("effect_state_mismatch", "effects.phaseState must equal toState")

    if {from_state, to_state} & CANDIDATE_STATES:
        if not record.get("candidateCommit") or not record.get("candidateTree"):
            add("missing_candidate_binding", "candidate-bearing transition requires commit and tree")
    if to_state in {"accepted", "integrated", "completed"} and not record.get("validationDecisionRef"):
        add("missing_validation_decision", f"transition to {to_state} requires validationDecisionRef")
    integration = record.get("integrationDisposition")
    if to_state == "integrated" or from_state == "integrated":
        if integration != "accepted" or not record.get("integrationRecordRef"):
            add("missing_integration_record", f"{from_state} -> {to_state} requires accepted integration evidence")
    if from_state == "accepted" and to_state == "completed" and integration != "not_required":
        add("invalid_integration_disposition", "accepted -> completed requires integrationDisposition not_required")
    if to_state == "completed" and effects.get("taskPolicy") != "no_new_task":
        add("completed_phase_task_policy", "completion transition must close predecessor Task creation")

    hitl = record.get("hitlDisposition")
    hitl_ref = record.get("hitlDecisionRef")
    if schema_version == "phase-transition-record/v2" and hitl in {"pending", "approved", "rejected"} and not hitl_ref:
        add("missing_hitl_decision", f"hitlDisposition {hitl} requires hitlDecisionRef")
    if hitl == "not_required" and hitl_ref:
        add("unexpected_hitl_decision", "hitlDecisionRef requires a non-default hitlDisposition")
    if schema_version == "phase-transition-record/v2" and from_state == "replan_required" and to_state == "superseded" and hitl != "approved":
        add("missing_replan_approval", "superseding a replan-required revision requires approved HITL")

    successor_activation = effects.get("successorActivation")
    successor_id = record.get("successorPhaseId")
    successor_ref = record.get("successorPhaseDocumentRef")
    if successor_activation == "ready":
        if to_state != "completed":
            add("early_successor_activation", "successor may become ready only in a completion transition")
        if not successor_id or not successor_ref:
            add("missing_successor_binding", "ready successor activation requires id and document ref")
    elif successor_id or successor_ref:
        add("inactive_successor_binding", "successor binding requires effects.successorActivation ready")

    invalidations = record.get("invalidationConditions")
    if not isinstance(invalidations, list) or not invalidations or any(not item for item in invalidations):
        add("missing_invalidation_condition", "at least one invalidation condition is required")
    if not isinstance(record.get("predecessorDecisionRefs"), list):
        add("invalid_predecessor_refs", "predecessorDecisionRefs must be an array")

    return {
        "schemaVersion": "phase-transition-record-report/v1",
        "status": "report_only",
        "transitionRef": record.get("transitionRef"),
        "expectedSnapshotDigest": record.get("expectedSnapshotDigest"),
        "findings": findings,
        "acceptedAsEvidence": not findings,
        "recommendedNextAction": (
            "Use the record as advisory transition evidence after independent schema validation."
            if not findings
            else "Correct the record; do not advance phase state or activate a successor."
        ),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("record", help="Transition record JSON path, or - for stdin.")
    parser.add_argument("--pretty", action="store_true")
    args = parser.parse_args()
    try:
        result = report(load_document(args.record))
    except (OSError, ValueError, json.JSONDecodeError) as error:
        print(json.dumps({"status": "error", "error": str(error)}), file=sys.stderr)
        return 2
    print(json.dumps(result, ensure_ascii=False, indent=2 if args.pretty else None, sort_keys=True))
    return 0 if result["acceptedAsEvidence"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
