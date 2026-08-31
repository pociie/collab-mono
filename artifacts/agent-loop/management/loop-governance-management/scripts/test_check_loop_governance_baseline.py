#!/usr/bin/env python3

from __future__ import annotations

import copy
import importlib.util
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("check_loop_governance_baseline.py")
SPEC = importlib.util.spec_from_file_location("check_loop_governance_baseline", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC and SPEC.loader
SPEC.loader.exec_module(MODULE)


def valid_record():
    record = {
        "kind": "loop-governance-baseline/v1",
        "schemaVersion": 1,
        "authorityEffect": "none",
        "targetScope": "explicit_refs",
        "targetLoopRefs": ["artifacts/agent-loop/work/example/loop.yaml"],
        "ruleBindings": [
            {
                "id": "rule:loop-source-conformance",
                "ownerRef": "artifacts/agent-loop/management/loop-governance-management/policy/loop-governance-management.policy.json",
                "applicability": "applicable",
                "controlStrength": "report_only",
                "checkerRefs": ["artifacts/agent-loop/spec/scripts/check_agent_loops.cjs"],
                "hookRefs": ["artifacts/gates/hooks/harness-pre-hook/hook.json"],
                "failureDisposition": "hold",
                "invalidationTriggers": ["target_revision_change"],
            }
        ],
        "unresolved": [],
    }
    record["digest"] = MODULE.canonical_digest(record)
    return record


class BaselineTest(unittest.TestCase):
    def test_valid_baseline(self):
        self.assertEqual(MODULE.check(valid_record()), [])

    def test_duplicate_rule_is_rejected(self):
        record = valid_record()
        record["ruleBindings"].append(copy.deepcopy(record["ruleBindings"][0]))
        record["digest"] = MODULE.canonical_digest(record)
        self.assertIn("duplicate_rule_id", MODULE.check(record))

    def test_non_hook_boundary_is_rejected(self):
        record = valid_record()
        record["ruleBindings"][0]["hookRefs"] = ["artifacts/agent-loop/management/loop-governance-management/governance.md"]
        record["digest"] = MODULE.canonical_digest(record)
        self.assertTrue(any(issue.endswith("hook_boundary") for issue in MODULE.check(record)))

    def test_changed_record_invalidates_digest(self):
        record = valid_record()
        record["targetLoopRefs"].append("artifacts/agent-loop/work/other/loop.yaml")
        self.assertIn("digest", MODULE.check(record))


if __name__ == "__main__":
    unittest.main()
