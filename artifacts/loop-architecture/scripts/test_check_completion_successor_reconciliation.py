#!/usr/bin/env python3
"""Regression tests for plan and completion/successor reconciliation."""

from __future__ import annotations

import importlib.util
import json
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("check_completion_successor_reconciliation.py")
SPEC = importlib.util.spec_from_file_location("completion_successor_reconciliation", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = MODULE
SPEC.loader.exec_module(MODULE)


class CompletionSuccessorReconciliationTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temporary = tempfile.TemporaryDirectory()
        self.plan_directory = Path(self.temporary.name)
        (self.plan_directory / "phases").mkdir()
        (self.plan_directory / "example-roadmap.md").write_text(
            """# Roadmap
- Plan status: `planned`

phase-50-calibration-manifest.json
phase-50-representative-calibration-run.json
performs a conformance audit only
successor-activation
generic_continue
""",
            encoding="utf-8",
        )
        (self.plan_directory / "phases/phase-50-calibration-validation-and-adoption.md").write_text(
            """# Phase 50
- Plan status: `planned`

The representative calibration run whose tracked state is `not_selected` remains dormant.
""",
            encoding="utf-8",
        )
        self.readiness = {
            "status": "implementation_complete",
            "operationState": {
                "completionLevel": "requested_scope_complete",
                "selectedSuccessor": "none",
                "remainingWorkRefs": [],
                "blockedSelectedWakeConditionRefs": [],
                "dormantSuccessorRefs": ["successor:review"],
                "excludedScopeRefs": ["scope:runtime-implementation"],
            },
            "successorOptions": [{"id": "successor:review"}],
        }
        self.run = {"status": "not_selected"}
        self.problem = """### P-ONE-001 — problem

- disposition: `implemented-report-only`.

### P-OPT-002 — runtime problem

- disposition: `pending-runtime-adoption`.
"""
        self.solution = """# Solution

- 전체 상태: `repository-implementation-candidate-v18-requested-scope-complete`
- selected successor: `none`
- remaining current-scope work: `none`

representative study
"""

    def tearDown(self) -> None:
        self.temporary.cleanup()

    def validate(self) -> dict[str, object]:
        return MODULE.validate(
            plan_directory=self.plan_directory,
            readiness=json.loads(json.dumps(self.readiness)),
            representative_run=json.loads(json.dumps(self.run)),
            problem_text=self.problem,
            solution_text=self.solution,
        )

    def test_accepts_closed_out_of_band_candidate(self) -> None:
        self.assertTrue(self.validate()["acceptedAsEvidence"])

    def test_rejects_dormant_successor_as_remaining_work(self) -> None:
        self.readiness["operationState"]["remainingWorkRefs"] = ["successor:review"]
        self.assertFalse(self.validate()["acceptedAsEvidence"])

    def test_rejects_implicit_collection_selection(self) -> None:
        self.run["status"] = "awaiting_collection_authorization"
        self.assertFalse(self.validate()["acceptedAsEvidence"])

    def test_accepts_explicit_collection_selection(self) -> None:
        self.readiness["operationState"]["selectedSuccessor"] = "representative_collection"
        self.readiness["operationState"]["remainingWorkRefs"] = ["work:collection-authorization"]
        self.readiness["operationState"]["dormantSuccessorRefs"] = []
        self.run["status"] = "awaiting_collection_authorization"
        self.solution = self.solution.replace(
            "selected successor: `none`", "selected successor: `representative_collection`"
        )
        self.assertTrue(self.validate()["acceptedAsEvidence"])

    def test_rejects_stale_planned_problem_disposition(self) -> None:
        self.problem = self.problem.replace("implemented-report-only", "planned")
        self.assertFalse(self.validate()["acceptedAsEvidence"])

    def test_rejects_fabricated_phase_execution(self) -> None:
        phase = self.plan_directory / "phases/phase-50-calibration-validation-and-adoption.md"
        phase.write_text(phase.read_text(encoding="utf-8").replace("planned", "selected"), encoding="utf-8")
        self.assertFalse(self.validate()["acceptedAsEvidence"])

    def test_rejects_missing_successor_activation_boundary(self) -> None:
        roadmap = self.plan_directory / "example-roadmap.md"
        roadmap.write_text(
            roadmap.read_text(encoding="utf-8").replace("successor-activation\n", ""),
            encoding="utf-8",
        )
        self.assertFalse(self.validate()["acceptedAsEvidence"])


if __name__ == "__main__":
    unittest.main()
