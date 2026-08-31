import copy
import importlib.util
import unittest
from pathlib import Path


PATH = Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("external_execution_lifecycle", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def request(**overrides):
    value = {
        "kind": "external-execution-lifecycle-request/v1",
        "schemaVersion": 1,
        "executionRef": "runtime:execution:a",
        "executionRevision": "revision-a",
        "attemptDigest": "sha256:" + "a" * 64,
        "launcherState": "not_started",
        "commandStarted": False,
        "providerChildState": "not_observed",
        "providerChildIdentityDigest": None,
        "providerResultDigest": None,
        "adoptionState": "not_required",
        "adoptionEvidenceDigest": None,
        "settlementState": "not_observed",
        "settlementEvidenceDigest": None,
        "deadlineState": "within_budget",
        "failureClass": None,
        "authorityEffect": "none",
    }
    value.update(overrides)
    return value


class ExternalExecutionLifecycleTests(unittest.TestCase):
    def test_submitted_child_blocks_lane_advancement_until_adopted(self):
        result = MODULE.resolve(request(
            launcherState="exited_zero",
            commandStarted=True,
            providerChildState="submitted",
            providerChildIdentityDigest="sha256:" + "b" * 64,
            adoptionState="pending",
        ))
        self.assertEqual(result["status"], "awaiting_adoption")
        self.assertFalse(result["advanceAllowed"])
        self.assertFalse(result["retryAllowed"])

    def test_acknowledged_running_child_is_monitored(self):
        result = MODULE.resolve(request(
            launcherState="exited_nonzero",
            commandStarted=True,
            providerChildState="running",
            providerChildIdentityDigest="sha256:" + "b" * 64,
            adoptionState="acknowledged",
            adoptionEvidenceDigest="sha256:" + "c" * 64,
        ))
        self.assertEqual(result["status"], "monitoring")
        self.assertEqual(result["executionOwnership"], "provider_child")

    def test_terminal_result_requires_settlement(self):
        result = MODULE.resolve(request(
            launcherState="exited_zero",
            commandStarted=True,
            providerChildState="terminal_success",
            providerChildIdentityDigest="sha256:" + "b" * 64,
            providerResultDigest="sha256:" + "d" * 64,
            adoptionState="acknowledged",
            adoptionEvidenceDigest="sha256:" + "c" * 64,
            settlementState="pending",
        ))
        self.assertEqual(result["status"], "terminal_ready")
        self.assertFalse(result["advanceAllowed"])

    def test_settled_terminal_result_allows_advancement(self):
        result = MODULE.resolve(request(
            launcherState="exited_zero",
            commandStarted=True,
            providerChildState="terminal_success",
            providerChildIdentityDigest="sha256:" + "b" * 64,
            providerResultDigest="sha256:" + "d" * 64,
            adoptionState="acknowledged",
            adoptionEvidenceDigest="sha256:" + "c" * 64,
            settlementState="settled",
            settlementEvidenceDigest="sha256:" + "e" * 64,
        ))
        self.assertTrue(result["advanceAllowed"])
        self.assertEqual(result["executionOwnership"], "settled")

    def test_no_child_launch_failure_is_retryable(self):
        result = MODULE.resolve(request(
            launcherState="exited_nonzero",
            commandStarted=True,
            failureClass="launch_transport_failed",
        ))
        self.assertEqual(result["status"], "retryable_failure")
        self.assertTrue(result["retryAllowed"])

    def test_provider_capability_hold_precedes_launch(self):
        result = MODULE.resolve(request(failureClass="provider_capability_missing"))
        self.assertEqual(result["status"], "hold")
        self.assertEqual(result["nextAction"], "await_changed_capability")
        self.assertFalse(result["retryAllowed"])

    def test_observed_child_requires_identity(self):
        with self.assertRaisesRegex(ValueError, "provider child identity presence is inconsistent"):
            MODULE.resolve(request(
                launcherState="running",
                commandStarted=True,
                providerChildState="submitted",
                adoptionState="pending",
            ))

    def test_input_is_not_mutated(self):
        value = request()
        frozen = copy.deepcopy(value)
        MODULE.resolve(value)
        self.assertEqual(value, frozen)


if __name__ == "__main__":
    unittest.main()
