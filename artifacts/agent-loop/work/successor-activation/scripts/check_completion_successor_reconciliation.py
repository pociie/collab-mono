#!/usr/bin/env python3
"""Validate planned-roadmap history against a successor activation disposition."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any


def _metadata(text: str, field: str) -> str | None:
    match = re.search(rf"(?m)^- {re.escape(field)}:\s*`?([^`\n]+)`?\s*$", text)
    return match.group(1).strip() if match else None


def _problem_dispositions(text: str) -> dict[str, str | None]:
    headings = list(re.finditer(r"(?m)^### (P-[A-Z0-9-]+)\b", text))
    result: dict[str, str | None] = {}
    for index, heading in enumerate(headings):
        end = headings[index + 1].start() if index + 1 < len(headings) else len(text)
        section = text[heading.end() : end]
        disposition = re.search(r"(?m)^- disposition: `([^`]+)`", section)
        result[heading.group(1)] = disposition.group(1) if disposition else None
    return result


def validate(
    *,
    plan_directory: Path,
    readiness: dict[str, Any],
    representative_run: dict[str, Any],
    problem_text: str,
    solution_text: str,
) -> dict[str, Any]:
    findings: list[dict[str, str]] = []

    def add(identifier: str, reason: str) -> None:
        findings.append({"id": identifier, "reason": reason})

    operation = readiness.get("operationState", {})
    selected_successor = operation.get("selectedSuccessor")
    no_selected_successor = selected_successor == "none"
    if operation.get("completionLevel") != "requested_scope_complete":
        add(
            "COMPLETION-RECONCILIATION-STATE-001",
            "successor reconciliation requires the current requested scope to be complete",
        )

    remaining_or_blocked = bool(
        operation.get("remainingWorkRefs") or operation.get("blockedSelectedWakeConditionRefs")
    )
    if no_selected_successor and (
        readiness.get("status") != "implementation_complete" or remaining_or_blocked
    ):
        add(
            "COMPLETION-RECONCILIATION-STATE-002",
            "a closed no-successor objective cannot retain remaining work or blocked-selected conditions",
        )
    if not no_selected_successor and not remaining_or_blocked:
        add(
            "COMPLETION-RECONCILIATION-STATE-004",
            "an explicitly selected successor requires remaining work or a blocked-selected condition",
        )

    successor_ids = [item.get("id") for item in readiness.get("successorOptions", [])]
    dormant_ids = operation.get("dormantSuccessorRefs", [])
    if no_selected_successor and sorted(successor_ids) != sorted(dormant_ids):
        add(
            "COMPLETION-RECONCILIATION-STATE-003",
            "every declared successor must remain dormant when no successor is selected",
        )

    roadmaps = sorted(plan_directory.glob("*-roadmap.md"))
    if len(roadmaps) != 1:
        add(
            "COMPLETION-RECONCILIATION-PLAN-001",
            f"expected one roadmap, found {len(roadmaps)}",
        )
        roadmap_text = ""
    else:
        roadmap_text = roadmaps[0].read_text(encoding="utf-8")
        if _metadata(roadmap_text, "Plan status") != "planned":
            add(
                "COMPLETION-RECONCILIATION-PLAN-002",
                "an out-of-band implementation candidate must not fabricate an active or completed roadmap",
            )
        for required_fragment in (
            "phase-50-calibration-manifest.json",
            "phase-50-representative-calibration-run.json",
            "performs a conformance audit only",
            "successor-activation",
            "generic_continue",
        ):
            if required_fragment not in roadmap_text:
                add(
                    "COMPLETION-RECONCILIATION-PLAN-003",
                    f"roadmap is missing its current-operation rule: {required_fragment}",
                )

    phase_files = sorted((plan_directory / "phases").glob("*.md"))
    if not phase_files:
        add("COMPLETION-RECONCILIATION-PLAN-004", "phase plans are missing")
    for phase_file in phase_files:
        phase_text = phase_file.read_text(encoding="utf-8")
        if _metadata(phase_text, "Plan status") not in {"planned", "superseded"}:
            add(
                "COMPLETION-RECONCILIATION-PLAN-005",
                f"{phase_file.name} claims formal execution that the planned roadmap did not perform",
            )

    phase_50 = plan_directory / "phases/phase-50-calibration-validation-and-adoption.md"
    if phase_50.is_file():
        phase_50_text = phase_50.read_text(encoding="utf-8")
        if "tracked state is `not_selected`" not in phase_50_text:
            add(
                "COMPLETION-RECONCILIATION-RUN-001",
                "Phase 50 must preserve the dormant representative run as not_selected",
            )
        if "current tracked state is\n  `awaiting_collection_authorization`" in phase_50_text:
            add(
                "COMPLETION-RECONCILIATION-RUN-002",
                "Phase 50 contains the stale implicit collection-selection state",
            )

    run_status = representative_run.get("status")
    if selected_successor == "representative_collection" and run_status == "not_selected":
        add(
            "COMPLETION-RECONCILIATION-RUN-003",
            "a selected representative-collection successor must enter its bounded authorization lifecycle",
        )
    if selected_successor != "representative_collection" and run_status != "not_selected":
        add(
            "COMPLETION-RECONCILIATION-RUN-004",
            "an unselected representative successor must keep its run in not_selected state",
        )

    dispositions = _problem_dispositions(problem_text)
    if not dispositions:
        add("COMPLETION-RECONCILIATION-PROBLEM-001", "problem report has no issue dispositions")
    for problem_id, disposition in dispositions.items():
        if disposition is None:
            add(
                "COMPLETION-RECONCILIATION-PROBLEM-002",
                f"{problem_id} has no current disposition",
            )
        elif disposition == "planned":
            add(
                "COMPLETION-RECONCILIATION-PROBLEM-003",
                f"{problem_id} remains planned after requested-scope implementation completed",
            )
        elif (
            disposition == "pending-runtime-adoption"
            and selected_successor != "runtime_adoption"
            and not any("runtime" in ref for ref in operation.get("excludedScopeRefs", []))
        ):
            add(
                "COMPLETION-RECONCILIATION-PROBLEM-004",
                f"{problem_id} defers runtime evidence without an explicit runtime scope exclusion",
            )

    solution_fragments = [
        "requested-scope-complete`",
        f"- selected successor: `{selected_successor}`",
        "representative study",
    ]
    if no_selected_successor:
        solution_fragments.append("- remaining current-scope work: `none`")
    for fragment in solution_fragments:
        if fragment not in solution_text:
            add(
                "COMPLETION-RECONCILIATION-REPORT-001",
                f"solution ledger is missing current-state evidence: {fragment}",
            )

    return {
        "schemaVersion": "completion-successor-reconciliation-report/v1",
        "status": "report_only",
        "planDirectory": str(plan_directory),
        "completionLevel": operation.get("completionLevel"),
        "selectedSuccessor": operation.get("selectedSuccessor"),
        "phaseCount": len(phase_files),
        "problemCount": len(dispositions),
        "findings": findings,
        "acceptedAsEvidence": not findings,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--plan-directory", required=True, type=Path)
    parser.add_argument("--readiness", required=True, type=Path)
    parser.add_argument("--representative-run", required=True, type=Path)
    parser.add_argument("--problem-report", required=True, type=Path)
    parser.add_argument("--solution-report", required=True, type=Path)
    parser.add_argument("--pretty", action="store_true")
    args = parser.parse_args()
    report = validate(
        plan_directory=args.plan_directory.resolve(),
        readiness=json.loads(args.readiness.read_text(encoding="utf-8")),
        representative_run=json.loads(args.representative_run.read_text(encoding="utf-8")),
        problem_text=args.problem_report.read_text(encoding="utf-8"),
        solution_text=args.solution_report.read_text(encoding="utf-8"),
    )
    print(json.dumps(report, ensure_ascii=False, indent=2 if args.pretty else None, sort_keys=True))
    return 0 if report["acceptedAsEvidence"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
