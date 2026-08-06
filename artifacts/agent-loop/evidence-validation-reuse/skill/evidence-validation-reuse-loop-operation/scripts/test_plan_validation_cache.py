#!/usr/bin/env python3

from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from plan_validation_cache import ValidationError, plan


NOW = "2026-08-06T00:00:00Z"


class PlanValidationCacheTest(unittest.TestCase):
    def make_scope(self, root: Path) -> tuple[Path, Path]:
        workspace = root / "workspace"
        (workspace / "src").mkdir(parents=True)
        (workspace / "src/unit.txt").write_text("unit", encoding="utf-8")
        (workspace / "src/integration.txt").write_text("integration", encoding="utf-8")
        scope = {
            "schemaVersion": "collab-validation-scope-map/v1",
            "validations": [
                {
                    "id": "unit",
                    "command": "run unit",
                    "inputPatterns": ["src/unit.txt"],
                    "configPatterns": [],
                    "dependsOn": [],
                    "environmentFingerprint": {"runtime": "test"},
                    "cachePolicy": {
                        "mode": "content_addressed",
                        "hermetic": True,
                        "maxAgeSeconds": 3600,
                    },
                },
                {
                    "id": "integration",
                    "command": "run integration",
                    "inputPatterns": ["src/integration.txt"],
                    "configPatterns": [],
                    "dependsOn": ["unit"],
                    "environmentFingerprint": {"runtime": "test"},
                    "cachePolicy": {"mode": "content_addressed", "hermetic": True},
                },
            ],
            "impactRules": [
                {"pathPattern": "src/unit.txt", "validationIds": ["unit"]},
                {"pathPattern": "src/integration.txt", "validationIds": ["integration"]},
            ],
        }
        scope_path = root / "scope.json"
        scope_path.write_text(json.dumps(scope), encoding="utf-8")
        return workspace, scope_path

    def test_propagates_impact_to_dependents(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            workspace, scope = self.make_scope(root)
            result = plan(
                scope,
                workspace,
                root / "cache",
                ["src/unit.txt"],
                root / "plan.json",
                "rev-1",
                NOW,
            )
            self.assertEqual(
                [entry["validationId"] for entry in result["entries"]],
                ["unit", "integration"],
            )
            integration = result["entries"][1]
            self.assertEqual(integration["directChangedPaths"], [])
            self.assertEqual(integration["impactSourceValidationIds"], ["unit"])
            self.assertEqual(result["summary"]["execute"], 2)

    def test_rejects_cycles_and_secret_like_fingerprint_keys(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            workspace, scope_path = self.make_scope(root)
            scope = json.loads(scope_path.read_text(encoding="utf-8"))
            scope["validations"][0]["dependsOn"] = ["integration"]
            scope_path.write_text(json.dumps(scope), encoding="utf-8")
            with self.assertRaises(ValidationError):
                plan(scope_path, workspace, root / "cache", [], root / "plan.json", "rev", NOW)

            scope["validations"][0]["dependsOn"] = []
            scope["validations"][0]["environmentFingerprint"] = {"apiKey": "redacted"}
            scope_path.write_text(json.dumps(scope), encoding="utf-8")
            with self.assertRaises(ValidationError):
                plan(scope_path, workspace, root / "cache", [], root / "plan.json", "rev", NOW)


if __name__ == "__main__":
    unittest.main()
