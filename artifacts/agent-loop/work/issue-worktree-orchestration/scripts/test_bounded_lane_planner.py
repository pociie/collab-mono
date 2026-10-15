#!/usr/bin/env python3

from __future__ import annotations

from copy import deepcopy
import importlib.util
import json
from pathlib import Path
import unittest


ROOT = Path(__file__).parents[1]
SPEC = importlib.util.spec_from_file_location("bounded_lane_planner", Path(__file__).with_name("bounded_lane_planner.py"))
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def fixture() -> dict:
    return json.loads((ROOT / "examples" / "reporting-phase1-bounded-lanes.example.json").read_text(encoding="utf-8"))


class BoundedLanePlannerTests(unittest.TestCase):
    def test_reporting_components_form_one_bounded_parallel_wave(self) -> None:
        result = MODULE.evaluate(fixture())

        self.assertEqual(result["decision"], "execute_bounded_parallel")
        self.assertEqual(len(result["waves"]), 1)
        self.assertEqual(len(result["componentCoverage"]), 3)
        self.assertEqual(result["effectiveCapacity"]["parallelWriters"], 2)
        lanes = {lane["laneId"]: lane for lane in result["lanes"]}
        self.assertEqual(lanes["lane:reporting-contract-review"]["worktreePlacement"], "task_root")
        self.assertEqual(lanes["lane:reporting-persistence"]["worktreePlacement"], "task_root")
        self.assertEqual(lanes["lane:reporting-runtime"]["worktreePlacement"], "task_root")
        validator = lanes["lane:independent-validator"]
        self.assertEqual(set(validator["dependsOn"]), {item["laneId"] for item in result["componentCoverage"]})
        self.assertEqual(lanes["lane:integration-owner"]["dependsOn"], ["lane:independent-validator"])

    def test_component_count_above_capacity_is_batched_into_waves(self) -> None:
        record = fixture()
        template = deepcopy(record["components"][2])
        record["components"] = []
        for index in range(4):
            component = deepcopy(template)
            component["id"] = f"runtime-component-{index + 1}"
            component["sourcePaths"] = [f"apps/runtime/component-{index + 1}"]
            component["semanticDomains"] = [f"runtime-component-{index + 1}"]
            component["sharedContractRefs"] = []
            component["estimatedContextTokens"] = 4000
            record["components"].append(component)
        record["sharedContracts"] = []
        record["capacity"].update({"workerSlots": 2, "writerSlots": 2, "reviewSlots": 2, "integrationSlots": 2, "maxLanes": 6})
        record["worktreePolicy"]["isolatedChildSlots"] = 2

        result = MODULE.evaluate(record)

        self.assertEqual([len(wave["laneIds"]) for wave in result["waves"]], [2, 2])
        self.assertTrue(all(lane["worktreePlacement"] == "task_root" for lane in result["lanes"] if lane["kind"] == "writer"))

    def test_policy_can_still_require_isolated_writer_surfaces(self) -> None:
        record = fixture()
        record["worktreePolicy"]["allowDisjointWriters"] = False

        result = MODULE.evaluate(record)

        writers = [lane for lane in result["lanes"] if lane["kind"] == "writer"]
        self.assertTrue(all(lane["worktreePlacement"] == "isolated_child" for lane in writers))

    def test_semantic_conflict_serializes_otherwise_independent_writers(self) -> None:
        record = fixture()
        record["components"] = record["components"][1:]
        record["components"][1]["semanticDomains"] = deepcopy(record["components"][0]["semanticDomains"])

        result = MODULE.evaluate(record)

        self.assertEqual(result["decision"], "execute_serial")
        self.assertEqual(len(result["waves"]), 2)
        self.assertEqual(result["conflictEdges"][0]["reasons"], ["semantic_domain_overlap"])

    def test_unfrozen_shared_contract_routes_one_hitl_packet(self) -> None:
        record = fixture()
        record["sharedContracts"][0].update({"state": "hitl_required", "decisionRef": None})

        result = MODULE.evaluate(record)

        self.assertEqual(result["decision"], "ask_human")
        self.assertEqual(result["hitlRequests"], ["freeze_shared_contract:contract:report-event-journal"])
        self.assertEqual(result["lanes"], [])

    def test_total_context_budget_fails_closed(self) -> None:
        record = fixture()
        record["capacity"]["maxTotalContextTokens"] = 10000

        result = MODULE.evaluate(record)

        self.assertEqual(result["decision"], "ask_human")
        self.assertIn("total_context_budget_exceeded", result["reasonCodes"])

    def test_failed_worker_done_capability_changes_to_coordinator_fallback(self) -> None:
        record = fixture()
        record["completionCapability"].update(
            {
                "state": "failed",
                "receiptRef": None,
                "failureFingerprint": "ORCA_DISPATCH_CAPABILITY_INVALID_ON_WORKER_DONE",
                "repeatedFailureCount": 2,
                "fallback": "coordinator_only",
            }
        )

        result = MODULE.evaluate(record)

        self.assertEqual(result["decision"], "execute_coordinator_only")
        self.assertEqual(result["lanes"], [])
        self.assertTrue(all(item["disposition"] == "coordinator_only" for item in result["componentCoverage"]))

    def test_unknown_dependency_is_contract_error(self) -> None:
        record = fixture()
        record["components"][0]["dependsOn"] = ["missing-component"]

        with self.assertRaisesRegex(MODULE.PlanError, "unknown component"):
            MODULE.evaluate(record)

    def test_dependency_cycle_is_contract_error(self) -> None:
        record = fixture()
        record["components"][0]["dependsOn"] = ["reporting-runtime"]
        record["components"][2]["dependsOn"] = ["reporting-contract-review"]

        with self.assertRaisesRegex(MODULE.PlanError, "dependency cycle"):
            MODULE.evaluate(record)

    def test_unsettled_task_root_blocks_writer_dispatch(self) -> None:
        record = fixture()
        record["worktreePolicy"]["taskRootState"] = "unsettled"

        result = MODULE.evaluate(record)

        self.assertEqual(result["decision"], "blocked")
        self.assertIn("task_root_not_settled", result["reasonCodes"])


if __name__ == "__main__":
    unittest.main()
