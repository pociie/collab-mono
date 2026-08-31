#!/usr/bin/env python3
"""Tests for deterministic Artifact-aware Harbor-adapter materialization."""

from __future__ import annotations

import importlib.util
import json
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("materialize_harbor_artifact_workset.py")
SPEC = importlib.util.spec_from_file_location("materialize_harbor_artifact_workset", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class MaterializeHarborArtifactWorksetTest(unittest.TestCase):
    def setUp(self) -> None:
        self.temporary = tempfile.TemporaryDirectory()
        self.repo = Path(self.temporary.name)
        source = self.repo / ".collab/memory/source"
        for task_id in ("task-a", "task-b"):
            task = source / task_id
            (task / "environment").mkdir(parents=True)
            (task / "instruction.md").write_text(f"Solve {task_id}.\n", encoding="utf-8")
            (task / "task.toml").write_text('version = "1.0"\n', encoding="utf-8")
            (task / "environment/Dockerfile").write_text("FROM python:3.11-slim\n", encoding="utf-8")
        artifact = self.repo / "artifacts/agents/engineering/agent.yaml"
        artifact.parent.mkdir(parents=True)
        artifact.write_text("id: bounded-source-implementer\n", encoding="utf-8")

    def tearDown(self) -> None:
        self.temporary.cleanup()

    def request(self, output: str) -> dict[str, object]:
        return {
            "kind": MODULE.KIND,
            "requestId": "request-1",
            "sourceWorksetRef": ".collab/memory/source",
            "outputWorksetRef": output,
            "sourceRevision": "abc123",
            "licenseQualificationRef": ".collab/memory/license.json",
            "taskIds": ["task-b", "task-a"],
            "projectionRefs": ["artifacts/agents/engineering/agent.yaml"],
        }

    def test_repeated_materializations_are_digest_identical(self) -> None:
        first = MODULE.materialize(self.repo, self.request(".collab/memory/output-a"))
        second = MODULE.materialize(self.repo, self.request(".collab/memory/output-b"))
        self.assertEqual(first["sourceWorksetDigest"], second["sourceWorksetDigest"])
        self.assertEqual(first["projectionDigest"], second["projectionDigest"])
        self.assertEqual(first["derivedWorksetDigest"], second["derivedWorksetDigest"])
        self.assertEqual(first["tasks"], second["tasks"])
        dockerfile = self.repo / ".collab/memory/output-a/task-a/environment/Dockerfile"
        self.assertIn("COPY collab-artifacts /opt/collab-artifacts", dockerfile.read_text(encoding="utf-8"))
        projected = self.repo / ".collab/memory/output-a/task-a/environment/collab-artifacts/artifacts/agents/engineering/agent.yaml"
        self.assertEqual(projected.read_text(encoding="utf-8"), "id: bounded-source-implementer\n")

    def test_rejects_non_artifact_projection(self) -> None:
        outside = self.repo / "docs/private.md"
        outside.parent.mkdir(parents=True)
        outside.write_text("private\n", encoding="utf-8")
        request = self.request(".collab/memory/output")
        request["projectionRefs"] = ["docs/private.md"]
        with self.assertRaisesRegex(ValueError, "projection_ref_not_artifact"):
            MODULE.materialize(self.repo, request)

    def test_rejects_non_private_output(self) -> None:
        with self.assertRaisesRegex(ValueError, "output_ref_not_runtime_private"):
            MODULE.materialize(self.repo, self.request("generated/output"))

    def test_failed_materialization_removes_partial_output(self) -> None:
        request = self.request(".collab/memory/output")
        request["taskIds"] = ["task-a", "missing"]
        with self.assertRaisesRegex(ValueError, "task_missing:missing"):
            MODULE.materialize(self.repo, request)
        self.assertFalse((self.repo / ".collab/memory/output").exists())


if __name__ == "__main__":
    unittest.main()
