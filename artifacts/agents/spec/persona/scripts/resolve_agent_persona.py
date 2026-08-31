#!/usr/bin/env python3
"""Resolve a task-narrowed Agent Persona without granting authority."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any


REQUIRED_DISCLAIMERS = {
    "authority",
    "permission",
    "expertise",
    "identity",
    "truth",
    "acceptance",
    "expanded_scope",
    "observed_human_preference",
}


def resolve(payload: dict[str, Any]) -> dict[str, Any]:
    persona = payload.get("profilePersona", {})
    task = payload.get("taskContext", {})
    agency = payload.get("effectiveAgency", {})
    narrowing = task.get("personaNarrowing", {})
    findings: list[str] = []

    for field in ("objectiveRef", "successEvidenceRefs", "protectedConstraintRefs"):
        if task.get(field) in (None, "", []):
            findings.append(f"missing_task_{field}")

    disclaimers = set(persona.get("mustNotImply", []))
    if REQUIRED_DISCLAIMERS - disclaimers:
        findings.append("persona_non_authority_boundary_incomplete")

    allowed_narrowing = set(persona.get("adaptation", {}).get("allowedTaskNarrowing", []))
    requested_narrowing = set(narrowing)
    if requested_narrowing - allowed_narrowing:
        findings.append("task_persona_narrowing_not_allowed")

    if requested_narrowing and not task.get("personaEvidenceRefs"):
        findings.append("persona_narrowing_evidence_missing")

    if agency.get("kind") != "effective-agent-subject-resolution/v2":
        findings.append("effective_subject_resolution_missing")
    elif agency.get("objectiveRef") != task.get("objectiveRef"):
        findings.append("persona_objective_subject_mismatch")

    if task.get("materialChange", False) and not task.get("materialChangeSignalRef"):
        findings.append("material_change_signal_missing")

    expression = dict(persona.get("expression", {}))
    field_map = {
        "communication_style": "communicationStyle",
        "collaboration_posture": "collaborationPosture",
    }
    for task_field, expression_field in field_map.items():
        if task_field in narrowing:
            expression[expression_field] = narrowing[task_field]

    hard = {
        "missing_task_objectiveRef",
        "missing_task_successEvidenceRefs",
        "missing_task_protectedConstraintRefs",
        "persona_non_authority_boundary_incomplete",
        "effective_subject_resolution_missing",
        "persona_objective_subject_mismatch",
    }
    disposition = "qualified"
    if hard.intersection(findings):
        disposition = "hold"
    elif findings:
        disposition = "require_context"

    return {
        "kind": "effective-agent-persona-resolution/v1",
        "personaId": persona.get("id"),
        "objectiveRef": task.get("objectiveRef"),
        "disposition": disposition,
        "expression": expression,
        "initiativePosture": persona.get("initiativeGuidance", {}).get("posture"),
        "focusConstraints": narrowing.get("focus_constraint", []),
        "reportingDetail": narrowing.get("reporting_detail"),
        "findings": sorted(set(findings)),
        "materialChangeSignalRequired": bool(task.get("materialChange", False)),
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
