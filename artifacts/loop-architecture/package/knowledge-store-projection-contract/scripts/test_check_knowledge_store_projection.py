#!/usr/bin/env python3

from __future__ import annotations

import copy
import importlib.util
import json
import unittest
from pathlib import Path


PACKAGE = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("store_checker", Path(__file__).with_name("check_knowledge_store_projection.py"))
assert SPEC and SPEC.loader
CHECKER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CHECKER)


def example(name: str) -> dict:
    return json.loads((PACKAGE / "examples" / name).read_text(encoding="utf-8"))


class KnowledgeStoreProjectionTest(unittest.TestCase):
    def setUp(self) -> None:
        self.catalog = example("knowledge-source-catalog.example.json")
        self.projection = example("knowledge-corpus-projection.example.json")
        self.sync = example("knowledge-corpus-sync-observation.example.json")

    def test_examples_are_valid(self) -> None:
        self.assertEqual([], CHECKER.check_catalog(self.catalog))
        self.assertEqual([], CHECKER.check_projection(self.projection, self.catalog))
        self.assertEqual([], CHECKER.check_sync(self.sync, self.catalog, self.projection))

    def test_missing_catalog_identity_is_rejected(self) -> None:
        candidate = copy.deepcopy(self.catalog)
        candidate.pop("catalogId")
        self.assertTrue(CHECKER.check_catalog(candidate))

    def test_current_context_rejects_historical_plan(self) -> None:
        candidate = copy.deepcopy(self.catalog)
        candidate["sources"][1]["admission"]["disposition"] = "admitted"
        self.assertTrue(any("historical plan" in finding for finding in CHECKER.check_catalog(candidate)))

    def test_projection_rejects_excluded_source(self) -> None:
        candidate = copy.deepcopy(self.projection)
        candidate["items"][0]["sourceId"] = "source:plan:historical-example"
        candidate["items"][0]["sourceDigest"] = self.catalog["sources"][1]["contentDigest"]
        self.assertTrue(any("not admitted" in finding for finding in CHECKER.check_projection(candidate, self.catalog)))

    def test_projection_rejects_provider_metadata(self) -> None:
        candidate = copy.deepcopy(self.projection)
        candidate["provider"] = "synthetic-provider"
        self.assertTrue(any("provider" in finding for finding in CHECKER.check_projection(candidate, self.catalog)))

    def test_all_record_kinds_reject_provider_private_nested_values(self) -> None:
        catalog = copy.deepcopy(self.catalog)
        catalog["sources"][0]["locator"] = "lightrag://private-workspace/index"
        self.assertTrue(any("adapter-private value" in finding for finding in CHECKER.check_catalog(catalog)))

        projection = copy.deepcopy(self.projection)
        projection["items"][0]["transformation"]["methodRef"] = (
            "method:lightrag:hybrid"
        )
        self.assertTrue(any("adapter-private value" in finding for finding in CHECKER.check_projection(projection, self.catalog)))

        sync = copy.deepcopy(self.sync)
        sync["projection"]["adapterReceiptRef"] = "receipt:lightrag:private-workspace:hybrid"
        self.assertTrue(CHECKER.check_sync(sync, self.catalog, self.projection))

    def test_all_record_kinds_reject_sensitive_and_posix_local_values(self) -> None:
        candidates = [
            ("catalog", "credential:synthetic"),
            ("projection", "raw-prompt:synthetic"),
            ("sync", "/home/example/private"),
        ]
        for kind, value in candidates:
            with self.subTest(kind=kind):
                if kind == "catalog":
                    candidate = copy.deepcopy(self.catalog)
                    candidate["sources"][0]["admission"]["reasonCodes"] = [value]
                    findings = CHECKER.check_catalog(candidate)
                elif kind == "projection":
                    candidate = copy.deepcopy(self.projection)
                    candidate["items"][0]["transformation"]["limitations"] = [value]
                    findings = CHECKER.check_projection(candidate, self.catalog)
                else:
                    candidate = copy.deepcopy(self.sync)
                    candidate["reasonCodes"] = [value]
                    findings = CHECKER.check_sync(candidate, self.catalog, self.projection)
                self.assertTrue(findings)

    def test_nested_reason_codes_and_limitations_reject_private_semantics(self) -> None:
        catalog = copy.deepcopy(self.catalog)
        catalog["sources"][0]["admission"]["reasonCodes"] = [
            "dense-query:tenant-workspace"
        ]
        self.assertTrue(
            any("adapter-private value" in finding for finding in CHECKER.check_catalog(catalog))
        )

        projection = copy.deepcopy(self.projection)
        projection["items"][0]["transformation"]["limitations"] = [
            "endpoint storage/index embedding-model"
        ]
        self.assertTrue(
            any(
                "adapter-private value" in finding
                for finding in CHECKER.check_projection(projection, self.catalog)
            )
        )

        sync = copy.deepcopy(self.sync)
        sync["reasonCodes"] = ["query-mode:hybrid"]
        self.assertTrue(
            any(
                "adapter-private value" in finding
                for finding in CHECKER.check_sync(sync, self.catalog, self.projection)
            )
        )

    def test_embedded_windows_unc_paths_and_secret_shapes_are_rejected(self) -> None:
        values = (
            r"stored at prefix=C:\Users\example\private",
            r"stored at prefix=\\server\share\private",
            "xoxb-1234567890-abcdefghijklmnopqrstuvwxyz",
        )
        for value in values:
            with self.subTest(value=value):
                candidate = copy.deepcopy(self.projection)
                candidate["items"][0]["transformation"]["limitations"] = [value]
                self.assertTrue(CHECKER.check_projection(candidate, self.catalog))

    def test_unknown_fields_are_rejected_before_semantics(self) -> None:
        candidate = copy.deepcopy(self.projection)
        candidate["items"][0]["note"] = "query-mode:dense"
        self.assertEqual(
            ["projection.items[0].note is not allowed"],
            CHECKER.check_projection(candidate, self.catalog),
        )

    def test_restricted_source_cannot_use_public_access(self) -> None:
        catalog = copy.deepcopy(self.catalog)
        catalog["sources"][0]["sensitivity"] = "restricted"
        findings = CHECKER.check_projection(self.projection, catalog)
        self.assertTrue(any("less restrictive" in finding for finding in findings))

    def test_tombstoned_source_cannot_retain_item(self) -> None:
        sync = copy.deepcopy(self.sync)
        source_ref = self.projection["items"][0]["sourceId"]
        sync["tombstoneSourceRefs"] = [source_ref]
        sync["projectionSynchronization"] = "rebuild_required"
        sync["recommendation"] = "rebuild_projection"
        findings = CHECKER.check_sync(sync, self.catalog, self.projection)
        self.assertTrue(any("cannot retain" in finding for finding in findings))

        projection = copy.deepcopy(self.projection)
        projection["items"][0]["deletionDisposition"] = "tombstone"
        self.assertEqual(CHECKER.check_sync(sync, self.catalog, projection), [])

    def test_tombstone_covers_every_item_for_the_source(self) -> None:
        projection = copy.deepcopy(self.projection)
        tombstoned_item = copy.deepcopy(projection["items"][0])
        tombstoned_item["itemId"] = "corpus-item:catalog-lifecycle-tombstone"
        tombstoned_item["deletionDisposition"] = "tombstone"
        projection["items"].append(tombstoned_item)

        sync = copy.deepcopy(self.sync)
        source_ref = projection["items"][0]["sourceId"]
        sync["tombstoneSourceRefs"] = [source_ref]
        sync["projectionSynchronization"] = "rebuild_required"
        sync["recommendation"] = "rebuild_projection"
        findings = CHECKER.check_sync(sync, self.catalog, projection)
        self.assertTrue(any("cannot retain" in finding for finding in findings))

        projection["items"][0]["deletionDisposition"] = "tombstone"
        self.assertEqual([], CHECKER.check_sync(sync, self.catalog, projection))

    def test_schema_validation_covers_catalog_projection_and_sync(self) -> None:
        catalog = copy.deepcopy(self.catalog)
        catalog["repository"]["provider"] = "synthetic"
        self.assertTrue(any("not allowed" in finding for finding in CHECKER.check_catalog(catalog)))

        projection = copy.deepcopy(self.projection)
        projection["items"][0].pop("accessClass")
        self.assertTrue(any("accessClass is required" in finding for finding in CHECKER.check_projection(projection, self.catalog)))

        sync = copy.deepcopy(self.sync)
        sync["catalog"]["workspace"] = "private"
        self.assertTrue(any("not allowed" in finding for finding in CHECKER.check_sync(sync, self.catalog, self.projection)))

    def test_sync_keeps_freshness_axes_separate(self) -> None:
        candidate = copy.deepcopy(self.sync)
        candidate["sourceFreshness"] = "stale"
        self.assertTrue(any("source freshness" in finding for finding in CHECKER.check_sync(candidate, self.catalog, self.projection)))


if __name__ == "__main__":
    unittest.main()
