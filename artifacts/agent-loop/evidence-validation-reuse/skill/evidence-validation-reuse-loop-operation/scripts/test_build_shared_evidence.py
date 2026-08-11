#!/usr/bin/env python3

from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from build_shared_evidence import EvidenceError, build


class BuildSharedEvidenceTest(unittest.TestCase):
    def write_json(self, path: Path, value: object) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(value), encoding="utf-8")

    def make_config(self, root: Path) -> Path:
        workspace = root / "workspace"
        workspace.mkdir()
        (workspace / "shared.md").write_text("shared-v1", encoding="utf-8")
        (workspace / "role.md").write_text("role-v1", encoding="utf-8")
        config = {
            "schemaVersion": "collab-evidence-source/v1",
            "workspaceRoot": "workspace",
            "sourceRevision": "rev-1",
            "planRevision": "plan-1",
            "sources": [
                {"id": "shared", "path": "shared.md", "kind": "plan", "shared": True},
                {"id": "role", "path": "role.md", "kind": "source", "shared": False},
            ],
            "decisions": [
                {
                    "id": "decision-1",
                    "revision": "1",
                    "status": "accepted",
                    "summary": "Use the role evidence.",
                    "evidenceIds": ["role"],
                }
            ],
            "roles": [
                {"id": "implementer", "evidenceIds": ["role"], "decisionIds": ["decision-1"]},
                {"id": "reviewer", "evidenceIds": [], "decisionIds": []},
            ],
            "validationScopeMap": {
                "schemaVersion": "collab-validation-scope-map/v1",
                "validations": [],
                "impactRules": [],
            },
        }
        path = root / "config.json"
        self.write_json(path, config)
        return path

    def test_builds_baseline_role_views_and_delta(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            config = self.make_config(root)
            first = root / "first"
            result = build(config, first, "run-1", None)
            self.assertEqual(result["evidenceCount"], 2)
            self.assertEqual(result["delta"]["added"], ["role", "shared"])

            reviewer = json.loads(
                (first / "_shared/evidence-views/reviewer.json").read_text(encoding="utf-8")
            )
            self.assertEqual([item["id"] for item in reviewer["evidence"]], ["shared"])
            implementer = json.loads(
                (first / "_shared/evidence-views/implementer.json").read_text(encoding="utf-8")
            )
            self.assertEqual([item["id"] for item in implementer["evidence"]], ["role", "shared"])

            (root / "workspace/role.md").write_text("role-v2", encoding="utf-8")
            second = root / "second"
            second_result = build(
                config,
                second,
                "run-2",
                first / "_shared/evidence-snapshot.json",
            )
            self.assertEqual(second_result["delta"]["changed"], ["role"])
            self.assertEqual(second_result["delta"]["unchanged"], ["shared"])

    def test_rejects_unknown_role_evidence(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            config_path = self.make_config(root)
            config = json.loads(config_path.read_text(encoding="utf-8"))
            config["roles"][0]["evidenceIds"] = ["missing"]
            self.write_json(config_path, config)
            with self.assertRaises(EvidenceError):
                build(config_path, root / "output", "run-1", None)

    def test_rejects_direct_runtime_memory_output(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            config = self.make_config(root)
            with self.assertRaises(EvidenceError):
                build(config, root / ".collab/memory/work", "run-1", None)

    def test_rejects_deprecated_session_output_alias(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            config = self.make_config(root)
            with self.assertRaises(EvidenceError):
                build(config, root / ".collab/session/work", "run-1", None)

    def test_rejects_tampered_previous_snapshot(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            config = self.make_config(root)
            first = root / "first"
            build(config, first, "run-1", None)
            snapshot_path = first / "_shared/evidence-snapshot.json"
            snapshot = json.loads(snapshot_path.read_text(encoding="utf-8"))
            snapshot["sourceRevision"] = "tampered"
            self.write_json(snapshot_path, snapshot)
            with self.assertRaises(EvidenceError):
                build(config, root / "second", "run-2", snapshot_path)

    def test_loads_external_scope_map_and_overrides_source_revision(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            config_path = self.make_config(root)
            config = json.loads(config_path.read_text(encoding="utf-8"))
            scope = config.pop("validationScopeMap")
            self.write_json(root / "workspace/scope.json", scope)
            config["validationScopeMapPath"] = "scope.json"
            self.write_json(config_path, config)
            output = root / "output"
            build(config_path, output, "run-1", None, "runtime-revision")
            snapshot = json.loads(
                (output / "_shared/evidence-snapshot.json").read_text(encoding="utf-8")
            )
            self.assertEqual(snapshot["sourceRevision"], "runtime-revision")
            self.assertTrue((output / "_shared/validation-scope-map.json").exists())


if __name__ == "__main__":
    unittest.main()
