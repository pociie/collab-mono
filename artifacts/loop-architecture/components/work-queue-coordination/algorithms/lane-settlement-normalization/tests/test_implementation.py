import copy
import importlib.util
import pathlib
import unittest


PATH = pathlib.Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("lane_settlement_normalization", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
SHA = "a" * 64


def request(**updates):
    value = {
        "queueId": "queue:hub",
        "queueRevision": "queue-r1",
        "eventCursor": 9,
        "eventHeadSha256": SHA,
        "frameworkRevision": "framework-r1",
        "lane": {
            "laneId": "lane-1", "laneWorkerRef": "worker:luna-1",
            "loadedFrameworkRevision": "framework-r1", "currentItemId": "item-1",
        },
        "claim": {
            "itemId": "item-1", "laneId": "lane-1",
            "claimWorkerRef": "worker:luna-1", "claimFrameworkRevision": "framework-r1",
        },
        "observation": {
            "resultState": "completed",
            "terminalReceiptRef": "evidence:workset-terminal-receipt",
            "terminalReceiptSha256": "b" * 64,
            "resourceSettlement": "complete",
            "settlementEvidenceRefs": ["evidence:settlement"],
            "operationAttempt": {
                "attempted": True,
                "state": "finished",
                "operationRef": "evidence:harbor-operation",
                "operationSha256": "c" * 64,
                "wakeConditionRef": None,
                "wakeConditionSha256": None,
            },
        },
    }
    value.update(updates)
    return value


class LaneSettlementNormalizationTests(unittest.TestCase):
    def test_complete_receipt_releases_lane(self):
        decision = MODULE.resolve(request())
        self.assertEqual(decision["status"], "normalized")
        self.assertEqual(decision["nextAction"], "claim_next")
        self.assertTrue(decision["successorEligible"])

    def test_order_does_not_change_result(self):
        original = request()
        reversed_observation = dict(reversed(list(original["observation"].items())))
        candidate = copy.deepcopy(original)
        candidate["observation"] = reversed_observation
        self.assertEqual(MODULE.resolve(original), MODULE.resolve(candidate))

    def test_stale_lane_refreshes_before_next(self):
        value = request(frameworkRevision="framework-r2")
        decision = MODULE.resolve(value)
        self.assertEqual(decision["nextAction"], "refresh_before_next")
        self.assertFalse(decision["successorEligible"])

    def test_require_context_becomes_terminal_hold(self):
        value = request()
        value["observation"]["resultState"] = "require_context"
        value["observation"]["operationAttempt"]["wakeConditionRef"] = "evidence:wake"
        value["observation"]["operationAttempt"]["wakeConditionSha256"] = "d" * 64
        self.assertEqual(MODULE.resolve(value)["itemTerminalStatus"], "held")

    def test_no_attempt_hold_preserves_wake_without_claiming_execution(self):
        value = request()
        value["observation"]["resultState"] = "held"
        value["observation"]["operationAttempt"] = {
            "attempted": False,
            "state": "admitted_not_started",
            "operationRef": "evidence:admission",
            "operationSha256": "c" * 64,
            "wakeConditionRef": "evidence:wake",
            "wakeConditionSha256": "d" * 64,
        }
        decision = MODULE.resolve(value)
        self.assertTrue(decision["dispositionComplete"])
        self.assertFalse(decision["executionCompleted"])
        self.assertIn("operation_not_attempted", decision["diagnosticCodes"])

    def test_failed_result_rejects_admitted_not_started_attempt(self):
        value = request()
        value["observation"]["resultState"] = "failed"
        value["observation"]["operationAttempt"] = {
            "attempted": False,
            "state": "admitted_not_started",
            "operationRef": "evidence:admission",
            "operationSha256": "c" * 64,
            "wakeConditionRef": "evidence:wake",
            "wakeConditionSha256": "d" * 64,
        }
        with self.assertRaisesRegex(
            ValueError, "failed result requires a terminal operation attempt"
        ):
            MODULE.resolve(value)

    def test_running_operation_cannot_be_terminally_settled(self):
        value = request()
        value["observation"]["operationAttempt"]["state"] = "running"
        with self.assertRaisesRegex(ValueError, "running operation cannot be terminally settled"):
            MODULE.resolve(value)

    def test_unsettled_resource_keeps_lane_settling(self):
        value = request()
        value["observation"]["resourceSettlement"] = "held"
        value["observation"]["settlementEvidenceRefs"] = []
        decision = MODULE.resolve(value)
        self.assertEqual(decision["nextAction"], "settle_resources")
        self.assertEqual(decision["laneNextState"], "settling")

    def test_claim_identity_mismatch_is_rejected(self):
        value = request()
        value["claim"]["itemId"] = "item-2"
        with self.assertRaisesRegex(ValueError, "lane and claim identities must match"):
            MODULE.resolve(value)

    def test_terminal_receipt_digest_is_required(self):
        value = request()
        value["observation"]["terminalReceiptSha256"] = "invalid"
        with self.assertRaisesRegex(ValueError, "terminalReceiptSha256 is invalid"):
            MODULE.resolve(value)


if __name__ == "__main__":
    unittest.main()
