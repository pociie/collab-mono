import copy
import importlib.util
import pathlib
import unittest


PATH = pathlib.Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("persistent_work_queue_frontier", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
SHA = "a" * 64


def lane(number, state="idle", revision="framework-r1", current=None):
    return {
        "laneId": f"lane-{number}",
        "workerId": f"worker-{number}",
        "state": state,
        "loadedFrameworkRevision": revision,
        "currentItemId": current,
    }


def item(number, lane_number=None, sequence=1, **updates):
    lane_number = number if lane_number is None else lane_number
    value = {
        "itemId": f"item-{number}",
        "laneId": f"lane-{lane_number}",
        "sequence": sequence,
        "priority": 10,
        "status": "pending",
        "qualification": "eligible",
        "requiredFrameworkRevision": "framework-r1",
        "predecessorItemIds": [],
        "workRef": f"workset:item-{number}",
        "claimWorkerId": None,
        "claimFrameworkRevision": None,
        "settled": False,
        "operationAttempted": False,
        "attemptState": "not_started",
        "wakeConditionRef": None,
        "wakeConditionSha256": None,
    }
    value.update(updates)
    if "operationAttempted" not in updates and "attemptState" not in updates:
        if value["status"] == "claimed":
            value["attemptState"] = "admitted_not_started"
        elif value["status"] == "completed":
            value["operationAttempted"] = True
            value["attemptState"] = "finished"
        elif value["status"] == "failed":
            value["operationAttempted"] = True
            value["attemptState"] = "aborted"
        elif value["status"] == "held":
            value["attemptState"] = "admitted_not_started"
            value["wakeConditionRef"] = "evidence:wake"
            value["wakeConditionSha256"] = "b" * 64
    return value


def snapshot(lanes=None, items=None, **updates):
    value = {
        "queueId": "queue:harbor-hub",
        "queueRevision": "queue-r1",
        "eventCursor": 7,
        "eventHeadSha256": SHA,
        "frameworkRevision": "framework-r1",
        "intakeClosed": False,
        "maxConcurrency": 12,
        "lanes": lanes if lanes is not None else [lane(number) for number in range(1, 6)],
        "items": items if items is not None else [item(number) for number in range(1, 6)],
    }
    value.update(updates)
    if "resourceObservation" not in updates:
        active = sorted(entry["itemId"] for entry in value["items"] if entry["status"] == "claimed")
        running = sorted(entry["itemId"] for entry in value["items"] if entry["attemptState"] == "running")
        value["resourceObservation"] = {
            "queueRevision": value["queueRevision"],
            "eventCursor": value["eventCursor"],
            "eventHeadSha256": value["eventHeadSha256"],
            "activeItemIds": active,
            "runningItemIds": running,
        }
    return value


class PersistentWorkQueueFrontierTests(unittest.TestCase):
    def test_dispatches_all_five_lanes_under_twelve_ceiling(self):
        decision = MODULE.resolve(snapshot())
        self.assertEqual(decision["status"], "running")
        self.assertEqual([entry["itemId"] for entry in decision["dispatches"]], [f"item-{n}" for n in range(1, 6)])
        self.assertEqual(decision["maxConcurrency"], 12)

    def test_result_is_order_invariant(self):
        request = snapshot()
        reversed_request = copy.deepcopy(request)
        reversed_request["lanes"].reverse()
        reversed_request["items"].reverse()
        self.assertEqual(MODULE.resolve(request), MODULE.resolve(reversed_request))

    def test_settled_lane_advances_without_waiting_for_active_lane(self):
        lanes = [lane(1), lane(2, "working", current="item-2")]
        items = [
            item(1, status="completed", settled=True),
            item(2, status="claimed", claimWorkerId="worker-2", claimFrameworkRevision="framework-r1"),
            item(3, lane_number=1, sequence=2),
        ]
        decision = MODULE.resolve(snapshot(lanes, items, maxConcurrency=2))
        self.assertEqual(decision["activeItemIds"], ["item-2"])
        self.assertEqual([entry["itemId"] for entry in decision["dispatches"]], ["item-3"])

    def test_revision_refresh_waits_for_safe_lane_boundary(self):
        lanes = [
            lane(1, revision="framework-r0"),
            lane(2, "working", revision="framework-r0", current="item-2"),
        ]
        items = [
            item(1),
            item(
                2,
                status="claimed",
                requiredFrameworkRevision="framework-r0",
                claimWorkerId="worker-2",
                claimFrameworkRevision="framework-r0",
            ),
        ]
        decision = MODULE.resolve(snapshot(lanes, items, maxConcurrency=2))
        self.assertEqual(decision["status"], "running")
        self.assertEqual(decision["dispatches"], [])
        self.assertEqual(
            [entry["action"] for entry in decision["revisionActions"]],
            ["refresh_before_next", "finish_current_then_refresh"],
        )

    def test_qualification_and_dependency_fail_closed(self):
        items = [
            item(1, status="failed", settled=True),
            item(2, qualification="unknown"),
            item(3, predecessorItemIds=["item-1"]),
        ]
        decision = MODULE.resolve(snapshot([lane(1), lane(2), lane(3)], items, intakeClosed=True))
        self.assertEqual(decision["status"], "held")
        self.assertEqual([entry["itemId"] for entry in decision["heldItems"]], ["item-2", "item-3"])

    def test_closed_terminal_queue_converges(self):
        decision = MODULE.resolve(
            snapshot([lane(1)], [item(1, status="completed", settled=True)], intakeClosed=True)
        )
        self.assertEqual(decision["status"], "converged")
        self.assertTrue(decision["populationDispositionComplete"])
        self.assertTrue(decision["executionComplete"])

    def test_held_without_attempt_is_disposition_complete_but_not_converged(self):
        decision = MODULE.resolve(
            snapshot([lane(1)], [item(1, status="held", settled=True)], intakeClosed=True)
        )
        self.assertEqual(decision["status"], "held")
        self.assertTrue(decision["populationDispositionComplete"])
        self.assertFalse(decision["executionComplete"])
        self.assertEqual(decision["heldItems"][0]["wakeConditionRef"], "evidence:wake")

    def test_stale_resource_observation_is_rejected(self):
        lanes = [lane(1, "working", current="item-1")]
        items = [item(1, status="claimed", claimWorkerId="worker-1", claimFrameworkRevision="framework-r1")]
        value = snapshot(lanes, items)
        value["resourceObservation"]["activeItemIds"] = []
        with self.assertRaisesRegex(ValueError, "resourceObservation is stale"):
            MODULE.resolve(value)

    def test_open_empty_queue_awaits_intake(self):
        decision = MODULE.resolve(snapshot([lane(1)], []))
        self.assertEqual(decision["status"], "awaiting_intake")

    def test_active_claims_over_capacity_are_rejected(self):
        lanes = [lane(1, "working", current="item-1"), lane(2, "working", current="item-2")]
        items = [
            item(1, status="claimed", claimWorkerId="worker-1", claimFrameworkRevision="framework-r1"),
            item(2, status="claimed", claimWorkerId="worker-2", claimFrameworkRevision="framework-r1"),
        ]
        with self.assertRaisesRegex(ValueError, "active claims exceed maxConcurrency"):
            MODULE.resolve(snapshot(lanes, items, maxConcurrency=1))

    def test_claim_revision_mismatch_is_rejected(self):
        lanes = [lane(1, "working", current="item-1")]
        items = [item(1, status="claimed", claimWorkerId="worker-1", claimFrameworkRevision="framework-r0")]
        with self.assertRaisesRegex(ValueError, "lane current item must match its exact active claim"):
            MODULE.resolve(snapshot(lanes, items))

    def test_cyclic_dependency_is_rejected(self):
        items = [item(1, predecessorItemIds=["item-2"]), item(2, predecessorItemIds=["item-1"])]
        with self.assertRaisesRegex(ValueError, "item dependency graph must be acyclic"):
            MODULE.resolve(snapshot([lane(1), lane(2)], items))


if __name__ == "__main__":
    unittest.main()
