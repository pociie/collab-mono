#!/usr/bin/env python3
"""Regression tests for team-work admission decisions."""

from __future__ import annotations

import importlib.util
import json
import sys
import tempfile
import unittest
from copy import deepcopy
from pathlib import Path

PACKAGE = Path(__file__).resolve().parents[1]
ROOT = Path(__file__).resolve().parents[6]
SCRIPT = PACKAGE / "scripts" / "team_work_admission.py"
REGISTRY = ROOT / "config" / "github" / "team-responsibility-registry.json"
READY = PACKAGE / "examples" / "explicit-ready.example.json"
REQUESTER = PACKAGE / "examples" / "requester-owned.example.json"
SPEC = importlib.util.spec_from_file_location("team_work_admission", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = MODULE
SPEC.loader.exec_module(MODULE)


def load(path: Path) -> dict[str, object]:
    return json.loads(path.read_text(encoding="utf-8"))


class TeamWorkAdmissionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.registry = load(REGISTRY)

    def test_exact_explicit_command_admits_ready_work(self) -> None:
        result = MODULE.evaluate(load(READY), self.registry)
        self.assertEqual("automatic_routing", result["assignmentMode"])
        self.assertEqual("execute_now", result["decision"])
        self.assertEqual("platform-engineering", result["primaryTeam"])
        self.assertTrue(result["executionHandoff"]["requiresManualStart"])
        self.assertFalse(result["authority"]["webhookExecution"])

    def test_codex_explicit_skill_alias_is_equivalent(self) -> None:
        value = load(READY)
        value["invocation"]["command"] = "$task-assignment"
        result = MODULE.evaluate(value, self.registry)
        self.assertEqual("execute_now", result["decision"])
        self.assertTrue(result["authority"]["automaticRouting"])

    def test_non_exact_or_implicit_invocation_stays_requester_owned(self) -> None:
        for command, explicit in (
            ("/task-assignment now", True),
            ("task-assignment", True),
            ("/task-assignment", False),
        ):
            with self.subTest(command=command, explicit=explicit):
                value = load(REQUESTER)
                value["invocation"] = {"command": command, "explicit": explicit}
                result = MODULE.evaluate(value, self.registry)
                self.assertEqual("requester_owned", result["decision"])
                self.assertFalse(result["authority"]["automaticRouting"])
                self.assertEqual("domain-workspace", result["primaryTeam"])

    def test_requester_owned_policy_assigns_every_compatible_role_to_requester(
        self,
    ) -> None:
        result = MODULE.evaluate(load(REQUESTER), self.registry)
        assignments = {item["role"]: item for item in result["roleAssignments"]}
        self.assertEqual("judangs", assignments["Domain Steward"]["assignee"])
        self.assertEqual("judangs", assignments["Delivery DRI"]["assignee"])
        self.assertEqual("judangs", assignments["Contributor"]["assignee"])
        self.assertNotIn("Review Partner", assignments)

    def test_independent_review_vacancy_creates_local_gap_issue(self) -> None:
        value = load(READY)
        value["workItem"]["workCategory"] = "implement_and_migrate"
        result = MODULE.evaluate(value, self.registry)
        self.assertEqual("create_gap_issue", result["decision"])
        self.assertIn("role:Review Partner:vacant", result["missingRequirements"])
        self.assertTrue(
            result["issueDraft"]["providerCreationRequiresHumanConfirmation"]
        )
        self.assertFalse(result["authority"]["automaticGitHubIssueCreation"])

    def test_author_cannot_be_the_review_partner(self) -> None:
        value = load(READY)
        value["workItem"]["workCategory"] = "implement_and_migrate"
        value["availability"]["roleCandidates"] = {
            "Review Partner": [
                {
                    "login": "judangs",
                    "teams": ["platform-engineering"],
                    "available": True,
                }
            ]
        }
        result = MODULE.evaluate(value, self.registry)
        review = next(
            item
            for item in result["roleAssignments"]
            if item["role"] == "Review Partner"
        )
        self.assertIsNone(review["assignee"])
        self.assertEqual("vacant", review["state"])

    def test_available_independent_reviewer_and_capacity_admit_work(self) -> None:
        value = load(READY)
        value["workItem"]["workCategory"] = "implement_and_migrate"
        value["availability"]["roleCandidates"] = {
            "Review Partner": [
                {"login": "reviewer", "teams": ["domain-evidence"], "available": True}
            ]
        }
        value["capacity"]["reviewSlots"] = 1
        result = MODULE.evaluate(value, self.registry)
        self.assertEqual("execute_now", result["decision"])

    def test_worker_or_iteration_capacity_gap_creates_issue_draft(self) -> None:
        value = load(READY)
        value["capacity"]["workerSlots"] = 0
        value["schedule"]["estimate"] = 6
        value["schedule"]["committedEstimate"] = 4
        value["schedule"]["iterationCapacity"] = 8
        result = MODULE.evaluate(value, self.registry)
        self.assertEqual("create_gap_issue", result["decision"])
        self.assertIn("capacity:workerSlots", result["missingRequirements"])
        self.assertIn("capacity:iteration_estimate", result["missingRequirements"])
        self.assertEqual("over_capacity", result["schedule"]["health"])

    def test_ambiguous_cue_routing_asks_human(self) -> None:
        value = load(READY)
        value["workItem"].pop("requestedTeam")
        value["workItem"][
            "objective"
        ] = "Coordinate a repository workflow and collaboration policy"
        result = MODULE.evaluate(value, self.registry)
        self.assertEqual("ask_human", result["decision"])
        self.assertIsNone(result["primaryTeam"])

    def test_missing_estimate_holds_explicit_iteration(self) -> None:
        value = load(READY)
        value["schedule"]["estimate"] = None
        result = MODULE.evaluate(value, self.registry)
        self.assertEqual("ask_human", result["decision"])
        self.assertEqual("needs_estimate", result["schedule"]["health"])

    def test_output_is_deterministic_and_writes_only_requested_local_files(
        self,
    ) -> None:
        value = load(READY)
        first = MODULE.evaluate(deepcopy(value), self.registry)
        second = MODULE.evaluate(deepcopy(value), self.registry)
        self.assertEqual(first, second)
        with tempfile.TemporaryDirectory() as temporary:
            target = Path(temporary)
            MODULE.write_outputs(first, target)
            self.assertEqual(
                {"decision.json", "execution-handoff.json"},
                {path.name for path in target.iterdir()},
            )

        gap = load(PACKAGE / "examples" / "explicit-review-gap.example.json")
        gap_result = MODULE.evaluate(gap, self.registry)
        with tempfile.TemporaryDirectory() as temporary:
            target = Path(temporary)
            MODULE.write_outputs(gap_result, target)
            self.assertEqual(
                {"decision.json", "staffing-gap-issue.md"},
                {path.name for path in target.iterdir()},
            )

    def test_contract_schemas_and_examples_parse(self) -> None:
        for path in (PACKAGE / "schemas").glob("*.json"):
            self.assertIsInstance(load(path), dict)
        for path in (PACKAGE / "examples").glob("*.json"):
            MODULE.validate_input(load(path))

        decision_schema = load(
            PACKAGE / "schemas" / "team-work-admission-decision.schema.json"
        )
        decision = MODULE.evaluate(load(READY), self.registry)
        self.assertEqual(
            set(decision_schema["required"]),
            set(decision_schema["required"]) & set(decision),
        )


if __name__ == "__main__":
    unittest.main()
