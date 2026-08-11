#!/usr/bin/env python3
"""Tests for GitHub work-item graph validation."""

from __future__ import annotations

import copy
import importlib.util
import json
import sys
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("check_github_work_item_graph.py")
EXAMPLE = SCRIPT.parent.parent / "examples" / "github-work-item-graph-example.json"
SPEC = importlib.util.spec_from_file_location("check_github_work_item_graph", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = MODULE
SPEC.loader.exec_module(MODULE)


def packet() -> dict[str, object]:
    return json.loads(EXAMPLE.read_text(encoding="utf-8"))


class GitHubWorkItemGraphTests(unittest.TestCase):
    def test_accepts_example(self) -> None:
        self.assertEqual([], MODULE.validate(packet()))

    def test_rejects_missing_dependency(self) -> None:
        value = packet()
        value["items"][1]["dependsOn"] = ["#999"]  # type: ignore[index]
        codes = {finding.code for finding in MODULE.validate(value)}
        self.assertIn("dependency_missing", codes)

    def test_rejects_dependency_cycle(self) -> None:
        value = packet()
        value["items"][0]["dependsOn"] = ["#101"]  # type: ignore[index]
        value["items"][1]["dependsOn"] = ["#100"]  # type: ignore[index]
        codes = {finding.code for finding in MODULE.validate(value)}
        self.assertIn("dependsOn_cycle", codes)

    def test_rejects_active_blocked_item(self) -> None:
        value = packet()
        value["items"][1]["blockers"] = ["gate:pending"]  # type: ignore[index]
        codes = {finding.code for finding in MODULE.validate(value)}
        self.assertIn("active_with_blockers", codes)

    def test_requires_independent_slice_validator(self) -> None:
        value = packet()
        value["items"][1]["owners"]["validator"] = "writer-1"  # type: ignore[index]
        codes = {finding.code for finding in MODULE.validate(value)}
        self.assertIn("validator_not_independent", codes)

    def test_separates_candidate_from_integration(self) -> None:
        value = packet()
        item = value["items"][1]  # type: ignore[index]
        item["workState"] = "integrated"
        item["contributionState"] = "candidate_accepted"
        codes = {finding.code for finding in MODULE.validate(value)}
        self.assertIn("integration_evidence_missing", codes)

    def test_requires_gate_for_approved_effect(self) -> None:
        value = packet()
        item = value["items"][1]  # type: ignore[index]
        item["effects"]["schema"] = "approved"
        codes = {finding.code for finding in MODULE.validate(value)}
        self.assertIn("effect_without_gate", codes)

    def test_requires_receipt_for_performed_effect(self) -> None:
        value = packet()
        item = value["items"][1]  # type: ignore[index]
        item["effects"]["sourceControl"] = "performed"
        item["gates"] = [{"ref": "gate_fanin", "status": "approved"}]
        codes = {finding.code for finding in MODULE.validate(value)}
        self.assertIn("effect_receipt_missing", codes)

    def test_rejects_closed_active_item(self) -> None:
        value = copy.deepcopy(packet())
        value["items"][1]["githubState"] = "closed"  # type: ignore[index]
        codes = {finding.code for finding in MODULE.validate(value)}
        self.assertIn("closed_nonterminal", codes)


if __name__ == "__main__":
    unittest.main()
