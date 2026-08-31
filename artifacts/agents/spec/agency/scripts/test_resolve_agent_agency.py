#!/usr/bin/env python3

from __future__ import annotations

import importlib.util
import sys
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("resolve_agent_agency.py")
SPEC = importlib.util.spec_from_file_location("resolve_agent_agency", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = MODULE
SPEC.loader.exec_module(MODULE)


def payload() -> dict:
    return {
        "profileAgency": {
            "kind": "agent-agency-envelope/v2",
            "accountability": {"outputContract": "lane-settlement/v1"},
            "selfDirection": {
                "methodSelection": "agent_judgment_within_bound_objective_and_external_constraints",
                "initiativeExpression": "not_enumerated_by_agency_contract",
            },
        },
        "taskContext": {
            "agentId": "lane-1",
            "objectiveRef": "objective:1",
            "outputContract": "lane-settlement/v1",
            "successEvidenceRefs": ["criterion:1"],
            "protectedConstraintRefs": ["constraint:1"],
            "materialChange": False,
        },
    }


class ResolveAgentAgencyTests(unittest.TestCase):
    def test_preserves_self_direction_without_action_or_delegation_menu(self) -> None:
        result = MODULE.resolve(payload())
        self.assertEqual("qualified", result["disposition"])
        self.assertEqual("retained_by_subject", result["outcomeAccountability"])
        self.assertNotIn("allowedActions", result)
        self.assertNotIn("delegation", result)
        self.assertNotIn("pluginRefs", result)
        self.assertNotIn("structuralDecisionRefs", result)
        self.assertEqual("none", result["authorityEffect"])

    def test_material_change_requires_signal_not_agent_owned_replan(self) -> None:
        value = payload()
        value["taskContext"]["materialChange"] = True
        result = MODULE.resolve(value)
        self.assertEqual("require_context", result["disposition"])
        self.assertIn("material_change_signal_missing", result["findings"])

        value["taskContext"]["materialChangeSignalRef"] = "signal:material-change:1"
        result = MODULE.resolve(value)
        self.assertEqual("qualified", result["disposition"])
        self.assertTrue(result["changeSignalRequired"])

    def test_objective_change_requires_external_owner_resolution(self) -> None:
        value = payload()
        value["taskContext"]["objectiveChanged"] = True
        result = MODULE.resolve(value)
        self.assertEqual("hold", result["disposition"])
        self.assertIn("objective_change_owner_resolution_missing", result["findings"])


if __name__ == "__main__":
    unittest.main()
