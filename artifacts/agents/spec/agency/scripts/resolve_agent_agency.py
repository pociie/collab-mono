#!/usr/bin/env python3
"""Bind one Agent as an objective-bearing subject without granting authority."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any


REQUIRED_TASK_FIELDS = (
    "agentId",
    "objectiveRef",
    "outputContract",
    "successEvidenceRefs",
    "protectedConstraintRefs",
)


def resolve(payload: dict[str, Any]) -> dict[str, Any]:
    """Resolve subject identity and accountability, never execution structure.

    Workflow/Loop planning, capability resolution, topology, delegation operation,
    coordination, and adaptive control are intentionally absent. A composing
    architecture may bind them without changing this reusable subject contract.
    """

    profile = payload.get("profileAgency", {})
    task = payload.get("taskContext", {})
    findings: list[str] = []

    for field in REQUIRED_TASK_FIELDS:
        if task.get(field) in (None, "", []):
            findings.append(f"missing_task_{field}")

    if profile.get("kind") != "agent-agency-envelope/v2":
        findings.append("unsupported_agency_contract")

    profile_output = profile.get("accountability", {}).get("outputContract")
    if profile_output and task.get("outputContract") and profile_output != task.get("outputContract"):
        findings.append("output_contract_mismatch")

    objective_changed = bool(task.get("objectiveChanged", False))
    if objective_changed and not task.get("objectiveOwnerResolutionRef"):
        findings.append("objective_change_owner_resolution_missing")

    material_change = bool(task.get("materialChange", False))
    change_signal = task.get("materialChangeSignalRef")
    if material_change and not change_signal:
        findings.append("material_change_signal_missing")

    hard = {
        *(f"missing_task_{field}" for field in REQUIRED_TASK_FIELDS),
        "unsupported_agency_contract",
        "output_contract_mismatch",
        "objective_change_owner_resolution_missing",
    }
    disposition = "qualified"
    if hard.intersection(findings):
        disposition = "hold"
    elif findings:
        disposition = "require_context"

    return {
        "kind": "effective-agent-subject-resolution/v2",
        "objectiveRef": task.get("objectiveRef"),
        "subjectAgentId": task.get("agentId"),
        "disposition": disposition,
        "selfDirection": profile.get("selfDirection", {}),
        "outcomeAccountability": "retained_by_subject",
        "changeSignalRequired": material_change,
        "changeSignalRef": change_signal,
        "findings": sorted(set(findings)),
        "acceptanceAuthority": "external_owner_only",
        "authorityEffect": "none",
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path)
    args = parser.parse_args()
    result = resolve(json.loads(args.input.read_text(encoding="utf-8")))
    print(json.dumps(result, indent=2, sort_keys=True))
    return 0 if result["disposition"] == "qualified" else 1


if __name__ == "__main__":
    raise SystemExit(main())
