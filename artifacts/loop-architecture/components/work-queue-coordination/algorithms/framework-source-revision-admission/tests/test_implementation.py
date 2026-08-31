import copy
import importlib.util
import pathlib
import unittest


PATH = pathlib.Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("framework_source_revision_admission", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
SHA_A = "a" * 64
SHA_B = "b" * 64


def request(**updates):
    value = {
        "kind": "framework-source-revision-admission-request/v1",
        "schemaVersion": 1,
        "queueId": "queue:hub",
        "queueRevision": "queue-r1",
        "eventCursor": 9,
        "eventHeadSha256": "c" * 64,
        "laneId": "population-shard-1",
        "itemId": "item-1",
        "claimState": "unclaimed",
        "externalExecutionState": "not_started",
        "claimFrameworkRevision": None,
        "currentFrameworkRevision": "framework-r2",
        "expectedSourceSetSha256": SHA_A,
        "observedSourceSetSha256": SHA_A,
    }
    value.update(updates)
    return value


class FrameworkSourceRevisionAdmissionTests(unittest.TestCase):
    def test_matching_unclaimed_item_can_dispatch(self):
        decision = MODULE.resolve(request())
        self.assertEqual(decision["status"], "ready")
        self.assertTrue(decision["dispatchAllowed"])

    def test_matching_active_claim_continues(self):
        decision = MODULE.resolve(request(
            claimState="active",
            externalExecutionState="running",
            claimFrameworkRevision="framework-r2",
        ))
        self.assertEqual(decision["nextAction"], "continue_current")
        self.assertEqual(decision["currentClaimEvidenceDisposition"], "admissible")

    def test_drift_before_claim_requires_refresh(self):
        decision = MODULE.resolve(request(observedSourceSetSha256=SHA_B))
        self.assertEqual(decision["status"], "refresh_required")
        self.assertFalse(decision["dispatchAllowed"])

    def test_drift_while_external_execution_runs_settles_first(self):
        decision = MODULE.resolve(request(
            claimState="active",
            externalExecutionState="running",
            claimFrameworkRevision="framework-r1",
            observedSourceSetSha256=SHA_B,
        ))
        self.assertEqual(decision["status"], "settle_then_retry")
        self.assertEqual(decision["nextAction"], "observe_external_settlement")

    def test_drift_after_external_settlement_retries(self):
        decision = MODULE.resolve(request(
            claimState="active",
            externalExecutionState="terminal_settled",
            claimFrameworkRevision="framework-r1",
            observedSourceSetSha256=SHA_B,
        ))
        self.assertEqual(decision["status"], "retry_required")
        self.assertEqual(decision["currentClaimEvidenceDisposition"], "inadmissible")

    def test_order_does_not_change_result(self):
        original = request()
        reordered = dict(reversed(list(original.items())))
        self.assertEqual(MODULE.resolve(original), MODULE.resolve(reordered))

    def test_running_without_active_claim_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "running external execution requires an active claim"):
            MODULE.resolve(request(externalExecutionState="running"))

    def test_active_claim_requires_framework_revision(self):
        with self.assertRaisesRegex(ValueError, "claimFrameworkRevision must be portable"):
            MODULE.resolve(request(claimState="active"))

    def test_input_is_not_mutated(self):
        value = request()
        original = copy.deepcopy(value)
        MODULE.resolve(value)
        self.assertEqual(value, original)


if __name__ == "__main__":
    unittest.main()
