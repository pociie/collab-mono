#!/usr/bin/env python3

from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from plan_validation_cache import plan
from record_validation_receipt import ReceiptError, record


NOW = "2026-08-06T00:00:00Z"


class RecordValidationReceiptTest(unittest.TestCase):
    def prepare(self, root: Path) -> tuple[Path, Path, Path]:
        workspace = root / "workspace"
        workspace.mkdir()
        (workspace / "input.txt").write_text("value", encoding="utf-8")
        scope = {
            "schemaVersion": "collab-validation-scope-map/v1",
            "validations": [
                {
                    "id": "check",
                    "command": "run check",
                    "inputPatterns": ["input.txt"],
                    "configPatterns": [],
                    "dependsOn": [],
                    "environmentFingerprint": {"runtime": "test"},
                    "cachePolicy": {"mode": "content_addressed", "hermetic": True},
                }
            ],
            "impactRules": [{"pathPattern": "input.txt", "validationIds": ["check"]}],
        }
        scope_path = root / "scope.json"
        scope_path.write_text(json.dumps(scope), encoding="utf-8")
        plan_path = root / "plan.json"
        cache = root / "cache"
        plan(scope_path, workspace, cache, ["input.txt"], plan_path, "rev-1", NOW)
        return workspace, scope_path, plan_path

    def test_passing_receipt_becomes_exact_cache_hit(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            workspace, scope, plan_path = self.prepare(root)
            recorded = record(plan_path, root / "cache", "check", "passed", 12, NOW, "ok")
            self.assertTrue(recorded["cacheEligible"])
            second = plan(
                scope,
                workspace,
                root / "cache",
                ["input.txt"],
                root / "second-plan.json",
                "rev-2",
                "2026-08-06T00:10:00Z",
            )
            self.assertEqual(second["entries"][0]["action"], "reuse")
            self.assertEqual(second["entries"][0]["reason"], "exact-passing-receipt")

    def test_failed_receipt_is_diagnostic_and_never_a_hit(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            workspace, scope, plan_path = self.prepare(root)
            recorded = record(plan_path, root / "cache", "check", "failed", 12, NOW, "failed")
            self.assertFalse(recorded["cacheEligible"])
            self.assertIn(".failed.json", recorded["receiptPath"])
            second = plan(
                scope,
                workspace,
                root / "cache",
                ["input.txt"],
                root / "second-plan.json",
                "rev-1",
                NOW,
            )
            self.assertEqual(second["entries"][0]["action"], "execute")

    def test_receipts_are_immutable(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            _, _, plan_path = self.prepare(root)
            record(plan_path, root / "cache", "check", "passed", 12, NOW, "ok")
            with self.assertRaises(ReceiptError):
                record(plan_path, root / "cache", "check", "passed", 13, NOW, "different")

    def test_rejects_tampered_plan_or_wrong_cache_root(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            _, _, plan_path = self.prepare(root)
            with self.assertRaises(ReceiptError):
                record(plan_path, root / "other-cache", "check", "passed", 12, NOW, "ok")
            payload = json.loads(plan_path.read_text(encoding="utf-8"))
            payload["entries"][0]["command"] = "different command"
            plan_path.write_text(json.dumps(payload), encoding="utf-8")
            with self.assertRaises(ReceiptError):
                record(plan_path, root / "cache", "check", "passed", 12, NOW, "ok")

    def test_passing_non_cacheable_validation_is_diagnostic_only(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            _, _, plan_path = self.prepare(root)
            payload = json.loads(plan_path.read_text(encoding="utf-8"))
            payload["entries"][0]["cachePolicy"] = {"mode": "never", "hermetic": False}
            material = {key: value for key, value in payload.items() if key != "planHash"}
            import hashlib

            payload["planHash"] = hashlib.sha256(
                json.dumps(
                    material,
                    ensure_ascii=False,
                    sort_keys=True,
                    separators=(",", ":"),
                ).encode("utf-8")
            ).hexdigest()
            plan_path.write_text(json.dumps(payload), encoding="utf-8")
            recorded = record(
                plan_path,
                root / "cache",
                "check",
                "passed",
                12,
                NOW,
                "passed but not cacheable",
            )
            self.assertFalse(recorded["cacheEligible"])
            self.assertIn(".passed.json", recorded["receiptPath"])


if __name__ == "__main__":
    unittest.main()
