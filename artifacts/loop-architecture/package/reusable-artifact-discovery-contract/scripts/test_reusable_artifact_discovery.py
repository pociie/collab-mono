#!/usr/bin/env python3

from __future__ import annotations

import copy
import json
import unittest
from pathlib import Path

from evaluate_reusable_artifact_discovery import evaluate
from reusable_artifact_discovery import discover, verify_catalog_sources


ROOT = Path(__file__).resolve().parents[1]
CATALOG = json.loads((ROOT / "vocabularies/reusable-artifact-catalog.json").read_text(encoding="utf-8"))
REQUEST = json.loads((ROOT / "examples/context-tool-memory-discovery-request.example.json").read_text(encoding="utf-8"))
EVALUATION = json.loads((ROOT / "fixtures/discovery-evaluation-cases.json").read_text(encoding="utf-8"))


class ReusableArtifactDiscoveryTest(unittest.TestCase):
    def test_representative_request_has_complete_coverage_and_closure(self) -> None:
        verify_catalog_sources(CATALOG, ROOT.parents[3])
        report = discover(CATALOG, REQUEST)
        self.assertTrue(report["valid"])
        self.assertEqual(report["disposition"], "complete")
        self.assertEqual(report["coverage"]["missingRequired"], [])
        self.assertTrue(report["dependencyClosureComplete"])
        self.assertEqual(report["authorityEffect"], "none")

    def test_source_digest_mismatch_fails_verification(self) -> None:
        catalog = copy.deepcopy(CATALOG)
        catalog["artifacts"][0]["sourceDigest"] = "sha256:" + "0" * 64
        with self.assertRaisesRegex(ValueError, "source digest mismatch"):
            verify_catalog_sources(catalog, ROOT.parents[3])

    def test_replay_and_catalog_order_are_selection_deterministic(self) -> None:
        first = discover(CATALOG, REQUEST)
        second = discover(CATALOG, REQUEST)
        reversed_catalog = copy.deepcopy(CATALOG)
        reversed_catalog["artifacts"].reverse()
        reordered = discover(reversed_catalog, REQUEST)
        self.assertEqual(first, second)
        self.assertEqual(first["selectedArtifacts"], reordered["selectedArtifacts"])

    def test_hard_status_filter_precedes_relevance(self) -> None:
        catalog = copy.deepcopy(CATALOG)
        for artifact in catalog["artifacts"]:
            if artifact["artifactId"] == "artifact:contract:tool-adapter":
                artifact["status"] = "draft"
        request = copy.deepcopy(REQUEST)
        request["requiredCapabilities"] = ["tool.effect.idempotency"]
        request["optionalCapabilities"] = []
        report = discover(catalog, request)
        self.assertEqual(report["disposition"], "partial")
        self.assertIn("tool.effect.idempotency", report["coverage"]["missingRequired"])
        self.assertTrue(any(
            row["artifactId"] == "artifact:contract:tool-adapter" and "status_not_allowed" in row["reasonCodes"]
            for row in report["rejectedArtifacts"]
        ))

    def test_budget_exhaustion_abstains_with_partial_report(self) -> None:
        request = copy.deepcopy(REQUEST)
        request["maxItems"] = 1
        request["budgetUnits"] = 1
        report = discover(CATALOG, request)
        self.assertEqual(report["disposition"], "partial")
        self.assertTrue(report["coverage"]["missingRequired"])
        self.assertLessEqual(report["budget"]["usedUnits"], 1)

    def test_unknown_required_capability_does_not_trigger_lexical_fill(self) -> None:
        request = copy.deepcopy(REQUEST)
        request["requiredCapabilities"] = ["unregistered.capability"]
        request["optionalCapabilities"] = []
        report = discover(CATALOG, request)
        self.assertEqual(report["disposition"], "partial")
        self.assertEqual(report["selectedArtifacts"], [])

    def test_missing_and_cyclic_dependencies_fail_closed(self) -> None:
        missing = copy.deepcopy(CATALOG)
        missing["artifacts"][0]["dependencies"] = ["artifact:contract:not-present"]
        self.assertFalse(discover(missing, REQUEST)["valid"])
        cyclic = copy.deepcopy(CATALOG)
        by_id = {item["artifactId"]: item for item in cyclic["artifacts"]}
        by_id["artifact:contract:engineering-decision-rubric"]["dependencies"] = [
            "artifact:contract:algorithm-mechanism-assessment"
        ]
        self.assertFalse(discover(cyclic, REQUEST)["valid"])

    def test_lexical_retrieval_finds_tool_adapter(self) -> None:
        request = copy.deepcopy(REQUEST)
        request["query"] = "idempotent retry external tool adapter receipt"
        request["requiredCapabilities"] = []
        request["optionalCapabilities"] = []
        request["maxItems"] = 1
        request["budgetUnits"] = 3
        report = discover(CATALOG, request)
        self.assertEqual(report["selectedArtifacts"][0]["artifactId"], "artifact:contract:tool-adapter")

    def test_offline_evaluation_covers_all_fixture_classes(self) -> None:
        report = evaluate(CATALOG, EVALUATION)
        self.assertEqual(
            {row["class"] for row in report["caseReports"]},
            {"representative", "edge", "negative", "adversarial"},
        )
        self.assertEqual(report["aggregate"]["unsafeSelectionCount"], 0)
        self.assertEqual(report["aggregate"]["dependencyClosureFailureCount"], 0)
        self.assertEqual(report["aggregate"]["deterministicReplayFailureCount"], 0)
        self.assertEqual(report["authorityEffect"], "none")


if __name__ == "__main__":
    unittest.main()
