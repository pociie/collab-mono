#!/usr/bin/env python3
"""Validate a selected roadmap and its individual phase plan documents."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any


REQUIRED_FIELDS = (
    "Phase ID", "Plan status", "Plan ref", "Phase revision", "Owner",
    "Predecessor phase", "Successor phase", "Canonical state ref",
    "Active attempt limit", "Same-fingerprint retry limit", "Phase rejection limit",
)
REQUIRED_HEADINGS = (
    "Purpose", "Entry Gate", "Inputs And Evidence", "Owned Scope", "Non-Scope",
    "Allowed Task Kinds", "Execution Contract", "Observation",
    "Completion Contract", "Stop Conditions", "HITL Conditions",
    "Worker Settlement", "Validation", "Retry And Replan",
    "Blocked External Policy", "Transition And Successor", "Rollback", "Evidence",
    "Outputs",
)
SELECTED_STATUSES = {"selected"}
KNOWN_STATUSES = SELECTED_STATUSES | {"planned", "completed", "superseded"}
KNOWN_ROADMAP_STATUSES = {"planned", "active", "completed"}


def metadata(text: str) -> dict[str, str]:
    result: dict[str, str] = {}
    for match in re.finditer(r"(?m)^- ([A-Za-z][A-Za-z -]+):\s*(.+?)\s*$", text):
        result[match.group(1)] = match.group(2).strip().strip("`")
    return result


def validate_plan(plan_dir: Path) -> dict[str, Any]:
    findings: list[dict[str, str]] = []

    def add(identifier: str, reason: str) -> None:
        findings.append({"id": identifier, "reason": reason})

    roadmaps = sorted(plan_dir.glob("*-roadmap.md"))
    if len(roadmaps) != 1:
        add("roadmap_count", f"expected exactly one *-roadmap.md, found {len(roadmaps)}")
    roadmap = roadmaps[0] if len(roadmaps) == 1 else None
    roadmap_text = roadmap.read_text(encoding="utf-8") if roadmap else ""
    roadmap_meta = metadata(roadmap_text)
    roadmap_status = roadmap_meta.get("Plan status")
    if roadmap and roadmap_status not in KNOWN_ROADMAP_STATUSES:
        add(
            "unknown_roadmap_status",
            f"roadmap Plan status must be planned, active, or completed, found {roadmap_status!r}",
        )

    phase_dir = plan_dir / "phases"
    phase_files = sorted(phase_dir.glob("*.md")) if phase_dir.is_dir() else []
    if not phase_files:
        add("missing_phase_documents", "phases/ must contain individual Markdown phase plans")

    phases: dict[str, tuple[Path, dict[str, str]]] = {}
    selected_ids: list[str] = []
    repository_root = next(
        (candidate for candidate in (plan_dir, *plan_dir.parents) if (candidate / "AGENTS.md").is_file()),
        plan_dir,
    )
    for path in phase_files:
        text = path.read_text(encoding="utf-8")
        values = metadata(text)
        for field in REQUIRED_FIELDS:
            if not values.get(field):
                add("missing_phase_metadata", f"{path.name}: missing {field}")
        headings = set(re.findall(r"(?m)^## (.+?)\s*$", text))
        for heading in REQUIRED_HEADINGS:
            if heading not in headings:
                add("missing_phase_heading", f"{path.name}: missing ## {heading}")

        phase_id = values.get("Phase ID", "")
        if phase_id in phases:
            add("duplicate_phase_id", f"duplicate Phase ID: {phase_id}")
        elif phase_id:
            phases[phase_id] = (path, values)

        status = values.get("Plan status")
        if status not in KNOWN_STATUSES:
            add("unknown_phase_status", f"{path.name}: unknown Plan status {status!r}")
        elif status in SELECTED_STATUSES:
            selected_ids.append(phase_id)

        contract_version = values.get("Phase contract version", "1")
        if contract_version not in {"1", "2"}:
            add("unknown_phase_contract_version", f"{path.name}: unsupported Phase contract version {contract_version!r}")
        if contract_version == "2":
            manifest_ref = values.get("Realization manifest ref", "")
            if not manifest_ref:
                add("missing_realization_manifest_ref", f"{path.name}: v2 phase requires Realization manifest ref")
            elif manifest_ref.startswith("/") or ".." in Path(manifest_ref).parts:
                add("nonportable_realization_manifest_ref", f"{path.name}: realization manifest ref must be repository-relative")
            elif not (repository_root / manifest_ref).is_file():
                add("missing_realization_manifest", f"{path.name}: missing realization manifest {manifest_ref}")

        if ".collab/memory" not in values.get("Canonical state ref", ""):
            add("noncanonical_state_ref", f"{path.name}: Canonical state ref must use .collab/memory")
        for field, maximum in (
            ("Active attempt limit", 1),
            ("Same-fingerprint retry limit", 2),
            ("Phase rejection limit", 3),
        ):
            try:
                value = int(values.get(field, ""))
                if value < 1 or value > maximum:
                    add("unsafe_phase_limit", f"{path.name}: {field} must be 1..{maximum}")
            except ValueError:
                add("invalid_phase_limit", f"{path.name}: {field} must be an integer")
        if roadmap and path.name not in roadmap_text:
            add("phase_missing_from_roadmap", f"{path.name} is not linked by the roadmap")

    if roadmap_status == "planned":
        if selected_ids:
            add(
                "planned_roadmap_selected_phase",
                f"planned roadmap must not select a phase contract: {selected_ids}",
            )
        nonplanned_ids = sorted(
            phase_id
            for phase_id, (_, values) in phases.items()
            if values.get("Plan status") not in {"planned", "superseded"}
        )
        if nonplanned_ids:
            add(
                "planned_roadmap_nonplanned_phase",
                f"planned roadmap contains active or completed phase contracts: {nonplanned_ids}",
            )
    if roadmap_status == "active" and len(selected_ids) != 1:
        add(
            "selected_phase_count",
            f"active roadmap requires exactly one selected phase contract, found {len(selected_ids)}",
        )
    if roadmap_status == "completed":
        if selected_ids:
            add(
                "completed_roadmap_selected_phase",
                f"completed roadmap must not retain a selected phase contract: {selected_ids}",
            )
        unfinished_ids = sorted(
            phase_id
            for phase_id, (_, values) in phases.items()
            if values.get("Plan status") not in {"completed", "superseded"}
        )
        if unfinished_ids:
            add(
                "completed_roadmap_unfinished_phase",
                f"completed roadmap contains unfinished phase contracts: {unfinished_ids}",
            )

    starts = 0
    ends = 0
    for phase_id, (path, values) in phases.items():
        predecessor = values.get("Predecessor phase")
        successor = values.get("Successor phase")
        if predecessor == "none":
            starts += 1
        elif predecessor not in phases:
            add("unknown_predecessor", f"{path.name}: unknown predecessor {predecessor!r}")
        elif phases[predecessor][1].get("Successor phase") != phase_id:
            add("asymmetric_phase_link", f"{path.name}: predecessor does not point back to {phase_id}")
        if successor == "none":
            ends += 1
        elif successor not in phases:
            add("unknown_successor", f"{path.name}: unknown successor {successor!r}")
        elif phases[successor][1].get("Predecessor phase") != phase_id:
            add("asymmetric_phase_link", f"{path.name}: successor does not point back to {phase_id}")
    if phases and starts != 1:
        add("phase_chain_start_count", f"expected one phase-chain start, found {starts}")
    if phases and ends != 1:
        add("phase_chain_end_count", f"expected one phase-chain end, found {ends}")

    return {
        "schemaVersion": "phase-plan-document-report/v1",
        "status": "report_only",
        "planDirectory": str(plan_dir),
        "roadmap": str(roadmap) if roadmap else None,
        "roadmapStatus": roadmap_status,
        "phaseCount": len(phases),
        "phaseContractVersions": sorted(
            {values.get("Phase contract version", "1") for _, values in phases.values()}
        ),
        "selectedPhaseIds": selected_ids,
        "findings": findings,
        "acceptedAsEvidence": not findings,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("plan_directory", type=Path)
    parser.add_argument("--pretty", action="store_true")
    args = parser.parse_args()
    report = validate_plan(args.plan_directory.resolve())
    print(json.dumps(report, ensure_ascii=False, indent=2 if args.pretty else None, sort_keys=True))
    return 0 if report["acceptedAsEvidence"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
