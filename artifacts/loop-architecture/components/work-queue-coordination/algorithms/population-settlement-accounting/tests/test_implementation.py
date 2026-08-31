import copy
import importlib.util
import pathlib
import unittest


PATH = pathlib.Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("population_settlement_accounting", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
SHA = "a" * 64


def request():
    return {
        "queueId": "queue:hub",
        "queueRevision": "queue-r1",
        "eventCursor": 9,
        "eventHeadSha256": SHA,
        "populationPlanRef": "evidence:population-plan",
        "populationPlanSha256": "b" * 64,
        "populationItemIds": ["item-1", "item-2", "item-3"],
        "activeClaims": [],
        "terminalReceipts": [],
    }


def receipt(item="item-1", status="completed", suffix="1"):
    attempted = status != "held"
    return {
        "itemId": item,
        "laneId": f"lane-{suffix}",
        "claimWorkerRef": f"worker-{suffix}",
        "claimFrameworkRevision": "framework-r1",
        "terminalReceiptRef": f"evidence:terminal-{suffix}",
        "terminalReceiptSha256": suffix * 64,
        "itemTerminalStatus": status,
        "operationAttempted": attempted,
        "attemptState": "finished" if attempted else "admitted_not_started",
        "wakeConditionRef": None if attempted else f"evidence:wake-{suffix}",
        "wakeConditionSha256": None if attempted else ("f" * 64),
    }


class PopulationSettlementAccountingTests(unittest.TestCase):
    def test_unobserved_population_is_pending(self):
        decision = MODULE.resolve(request())
        self.assertEqual(decision["pendingItemIds"], ["item-1", "item-2", "item-3"])
        self.assertFalse(decision["populationComplete"])

    def test_one_receipt_settles_only_one_item(self):
        value = request()
        value["terminalReceipts"] = [receipt()]
        decision = MODULE.resolve(value)
        self.assertEqual(decision["terminalItemIds"], ["item-1"])
        self.assertEqual(decision["pendingItemIds"], ["item-2", "item-3"])

    def test_held_item_does_not_stop_other_pending_items(self):
        value = request()
        value["terminalReceipts"] = [receipt(status="held")]
        decision = MODULE.resolve(value)
        self.assertEqual(decision["terminalCounts"]["held"], 1)
        self.assertEqual(decision["pendingItemIds"], ["item-2", "item-3"])
        self.assertEqual(decision["nextAction"], "continue_claiming")
        self.assertEqual(decision["heldWithoutAttemptItemIds"], ["item-1"])

    def test_all_items_require_exact_receipts(self):
        value = request()
        value["terminalReceipts"] = [
            receipt("item-1", "completed", "1"),
            receipt("item-2", "held", "2"),
            receipt("item-3", "failed", "3"),
        ]
        decision = MODULE.resolve(value)
        self.assertTrue(decision["populationDispositionComplete"])
        self.assertFalse(decision["executionComplete"])
        self.assertFalse(decision["populationComplete"])
        self.assertEqual(decision["nextAction"], "await_reentry")

    def test_attempted_hold_can_complete_execution_accounting(self):
        value = request()
        held = receipt("item-2", "held", "2")
        held.update({
            "operationAttempted": True,
            "attemptState": "aborted",
        })
        value["terminalReceipts"] = [
            receipt("item-1", "completed", "1"),
            held,
            receipt("item-3", "failed", "3"),
        ]
        decision = MODULE.resolve(value)
        self.assertTrue(decision["populationDispositionComplete"])
        self.assertTrue(decision["executionComplete"])
        self.assertEqual(decision["nextAction"], "population_complete")

    def test_active_and_terminal_are_disjoint(self):
        value = request()
        value["activeClaims"] = [{
            "itemId": "item-1", "laneId": "lane-1",
            "claimWorkerRef": "worker-1", "claimFrameworkRevision": "framework-r1",
        }]
        value["terminalReceipts"] = [receipt()]
        with self.assertRaisesRegex(ValueError, "both active and terminal"):
            MODULE.resolve(value)

    def test_receipt_cannot_settle_outside_population(self):
        value = request()
        value["terminalReceipts"] = [receipt("item-9")]
        with self.assertRaisesRegex(ValueError, "outside population"):
            MODULE.resolve(value)

    def test_receipt_cannot_be_reused(self):
        value = request()
        second = receipt("item-2", "held", "2")
        second["terminalReceiptRef"] = "evidence:terminal-1"
        value["terminalReceipts"] = [receipt(), second]
        with self.assertRaisesRegex(ValueError, "terminal receipt ref must be unique"):
            MODULE.resolve(value)

    def test_order_does_not_change_result(self):
        value = request()
        value["terminalReceipts"] = [receipt("item-1", "completed", "1"), receipt("item-2", "held", "2")]
        candidate = copy.deepcopy(value)
        candidate["populationItemIds"].reverse()
        candidate["terminalReceipts"].reverse()
        self.assertEqual(MODULE.resolve(value), MODULE.resolve(candidate))


if __name__ == "__main__":
    unittest.main()
