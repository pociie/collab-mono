#!/usr/bin/env python3
"""Tests for the session-handoff work-history, checkpoint, and recovery policy."""

from __future__ import annotations

import importlib.util
import sys
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("check_work_history_contract.py")
SPEC = importlib.util.spec_from_file_location("session_handoff_work_history", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = MODULE
SPEC.loader.exec_module(MODULE)


class WorkHistoryContractTests(unittest.TestCase):
    def test_native_policy_contract_and_hook_are_consistent(self) -> None:
        self.assertEqual([], MODULE.check_contract())

    def test_native_owner_has_no_retired_package_dependency(self) -> None:
        self.assertNotIn("/package/", str(MODULE.POLICY))
        self.assertEqual("session-handoff-resume", MODULE.OWNER.name)


if __name__ == "__main__":
    unittest.main()
