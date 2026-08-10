#!/usr/bin/env python3
"""Regression tests for individual phase plan document validation."""

from __future__ import annotations

import tempfile
import unittest
from pathlib import Path

from check_phase_plan_documents import validate_plan


ROOT = Path(__file__).resolve().parents[5]
SELECTED_PLAN = ROOT / "docs" / "plan" / "harness" / "phase-transition-stabilization"


class PhasePlanDocumentsTest(unittest.TestCase):
    def test_selected_plan_is_consistent(self) -> None:
        report = validate_plan(SELECTED_PLAN)
        self.assertTrue(report["acceptedAsEvidence"], report["findings"])
        self.assertEqual(len(report["selectedPhaseIds"]), 1)
        self.assertIn(
            report["selectedPhaseIds"][0],
            {
                "phase-0-current-state-reconciliation",
                "phase-1-phase-contract-and-checker",
                "phase-2-workflow-publication",
                "phase-3-shadow-adoption",
            },
        )
        self.assertEqual(report["phaseCount"], 4)

    def test_competing_selected_phases_are_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            target = Path(temporary)
            (target / "phases").mkdir()
            roadmap = "# Roadmap\n\n- Plan status: `active`\n\nphase-a.md\nphase-b.md\n"
            (target / "sample-roadmap.md").write_text(roadmap, encoding="utf-8")
            for phase_id, predecessor, successor in (
                ("phase-a", "none", "phase-b"),
                ("phase-b", "phase-a", "none"),
            ):
                fields = {
                    "Phase ID": phase_id,
                    "Plan status": "selected",
                    "Plan ref": "sample-roadmap.md",
                    "Phase revision": "1",
                    "Owner": "owner",
                    "Predecessor phase": predecessor,
                    "Successor phase": successor,
                    "Canonical state ref": f".collab/memory/{phase_id}/",
                    "Active attempt limit": "1",
                    "Same-fingerprint retry limit": "2",
                    "Phase rejection limit": "3",
                }
                text = f"# {phase_id}\n\n" + "".join(
                    f"- {key}: `{value}`\n" for key, value in fields.items()
                ) + "\n" + "\n\n".join(
                    f"## {heading}\n\nBounded contract." for heading in (
                        "Purpose", "Entry Gate", "Inputs And Evidence", "Owned Scope",
                        "Non-Scope", "Allowed Task Kinds", "Execution Contract",
                        "Observation", "Completion Contract", "Stop Conditions",
                        "HITL Conditions", "Worker Settlement", "Validation",
                        "Retry And Replan", "Blocked External Policy",
                        "Transition And Successor", "Rollback", "Evidence", "Outputs",
                    )
                )
                (target / "phases" / f"{phase_id}.md").write_text(text, encoding="utf-8")
            report = validate_plan(target)
            self.assertFalse(report["acceptedAsEvidence"])
            self.assertIn("selected_phase_count", {item["id"] for item in report["findings"]})

    def test_missing_operational_heading_is_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            target = Path(temporary)
            (target / "phases").mkdir()
            (target / "sample-roadmap.md").write_text(
                "# Roadmap\n\n- Plan status: `active`\n\nphase-a.md\n",
                encoding="utf-8",
            )
            source = (SELECTED_PLAN / "phases" / "phase-2-workflow-publication.md").read_text(
                encoding="utf-8"
            )
            source = source.replace("## HITL Conditions\n", "## Missing HITL Conditions\n")
            source = source.replace(
                "phase-1-phase-contract-and-checker", "none"
            ).replace("phase-3-shadow-adoption", "none")
            (target / "phases" / "phase-a.md").write_text(
                source.replace("phase-2-workflow-publication", "phase-a"),
                encoding="utf-8",
            )
            report = validate_plan(target)
            self.assertFalse(report["acceptedAsEvidence"])
            self.assertIn("missing_phase_heading", {item["id"] for item in report["findings"]})


if __name__ == "__main__":
    unittest.main()
