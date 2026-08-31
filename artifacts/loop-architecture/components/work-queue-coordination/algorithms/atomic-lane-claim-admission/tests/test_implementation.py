import copy
import importlib.util
import pathlib
import unittest


PATH = pathlib.Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("atomic_lane_claim_admission", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
SHA = "a" * 64


def proposal(number, **updates):
    value = {"proposalId":f"proposal-{number}","laneId":f"lane-{number}","workerId":f"worker-{number}","itemId":f"item-{number}","priority":10,"sequence":number,"expectedQueueRevision":"queue-r1","expectedEventCursor":7,"expectedEventHeadSha256":SHA}
    value.update(updates)
    return value


def request(**updates):
    value = {"queueId":"queue:hub","queueRevision":"queue-r1","eventCursor":7,"eventHeadSha256":SHA,"maxConcurrency":2,"activeClaims":[],"proposals":[proposal(1), proposal(2)]}
    value.update(updates)
    return value


class AtomicLaneClaimAdmissionTests(unittest.TestCase):
    def test_admits_with_exact_commit_precondition(self):
        decision = MODULE.resolve(request())
        self.assertEqual([item["proposalId"] for item in decision["admitted"]], ["proposal-1", "proposal-2"])
        self.assertEqual(decision["commitPrecondition"]["eventHeadSha256"], SHA)

    def test_order_invariant(self):
        value = request()
        other = copy.deepcopy(value)
        other["proposals"].reverse()
        self.assertEqual(MODULE.resolve(value), MODULE.resolve(other))

    def test_active_claim_reserves_capacity(self):
        active = [{"laneId":"lane-9","workerId":"worker-9","itemId":"item-9"}]
        decision = MODULE.resolve(request(activeClaims=active))
        self.assertEqual(len(decision["admitted"]), 1)
        self.assertEqual(decision["rejected"][0]["reasonCodes"], ["concurrency_capacity_exhausted"])

    def test_stale_head_is_rejected(self):
        value = request(proposals=[proposal(1, expectedEventHeadSha256="b" * 64)])
        self.assertEqual(MODULE.resolve(value)["rejected"][0]["reasonCodes"], ["stale_event_head"])

    def test_same_lane_proposals_do_not_double_admit(self):
        value = request(proposals=[proposal(1), proposal(2, laneId="lane-1")])
        decision = MODULE.resolve(value)
        self.assertEqual(len(decision["admitted"]), 1)
        self.assertIn("laneId_already_claimed", decision["rejected"][0]["reasonCodes"])

    def test_priority_precedes_sequence(self):
        value = request(maxConcurrency=1, proposals=[proposal(1), proposal(2, priority=20)])
        self.assertEqual(MODULE.resolve(value)["admitted"][0]["proposalId"], "proposal-2")

    def test_duplicate_active_lane_is_rejected(self):
        active = [{"laneId":"lane-1","workerId":"worker-1","itemId":"item-1"},{"laneId":"lane-1","workerId":"worker-2","itemId":"item-2"}]
        with self.assertRaisesRegex(ValueError, "active claims must have unique laneId"):
            MODULE.resolve(request(maxConcurrency=3, activeClaims=active))


if __name__ == "__main__":
    unittest.main()
