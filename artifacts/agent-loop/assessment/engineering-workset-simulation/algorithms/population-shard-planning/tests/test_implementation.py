import copy
import importlib.util
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("population_shard_planning", ROOT / "implementation.py")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def request():
    return {
        "kind": "engineering-workset-population-shard-plan-request/v1",
        "schemaVersion": 1,
        "requestRevision": "hub-r1",
        "populationRevision": "hub-inventory-r1",
        "itemIds": ["beta/two", "alpha/one", "gamma/three", "delta/four"],
        "shardIds": [f"population-shard-{index}" for index in range(5, 0, -1)],
        "algorithm": "sha256-prefix64-modulo-v1",
    }


class Tests(unittest.TestCase):
    def test_assigns_every_item_exactly_once(self):
        result = MODULE.resolve(request())
        self.assertEqual(result["itemCount"], 4)
        self.assertEqual(len(result["assignments"]), 4)
        self.assertEqual(sum(result["shardCounts"].values()), 4)
        self.assertEqual({item["itemId"] for item in result["assignments"]}, set(request()["itemIds"]))

    def test_input_order_does_not_change_assignment(self):
        first = MODULE.resolve(request())
        changed = request()
        changed["itemIds"].reverse()
        changed["shardIds"].reverse()
        self.assertEqual(first, MODULE.resolve(changed))

    def test_shard_has_no_semantic_effect(self):
        result = MODULE.resolve(request())
        self.assertEqual(result["routingEffect"], "none")
        self.assertEqual(result["topologySelectionEffect"], "none")
        self.assertEqual(result["authorityEffect"], "none")

    def test_rejects_duplicate_identity(self):
        value = request()
        value["itemIds"].append(value["itemIds"][0])
        with self.assertRaises(MODULE.ContractError):
            MODULE.resolve(value)

    def test_preserves_case_sensitive_provider_identity(self):
        value = request()
        value["itemIds"] = ["Enterprise-Bench/l1-l2-bench", "enterprise-bench/l1-l2-bench"]
        result = MODULE.resolve(value)
        assignments = {item["itemId"]: item["identityDigest"] for item in result["assignments"]}
        self.assertEqual(len(assignments), 2)
        self.assertNotEqual(
            assignments["Enterprise-Bench/l1-l2-bench"],
            assignments["enterprise-bench/l1-l2-bench"],
        )

    def test_rejects_implicit_identity_normalization(self):
        value = request()
        value["itemIds"] = [" alpha/one", "beta/two"]
        with self.assertRaises(MODULE.ContractError):
            MODULE.resolve(value)

        value = request()
        value["itemIds"] = ["caf\u0065\u0301/task", "beta/two"]
        with self.assertRaises(MODULE.ContractError):
            MODULE.resolve(value)

    def test_input_is_immutable(self):
        value = request()
        before = copy.deepcopy(value)
        MODULE.resolve(value)
        self.assertEqual(value, before)


if __name__ == "__main__":
    unittest.main()
