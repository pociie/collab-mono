#!/usr/bin/env python3
"""Focused tests for the workspace-memory manifest, collector, and archive safety."""

from __future__ import annotations

import copy
import importlib.util
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock


SCRIPT_DIR = Path(__file__).resolve().parent
PACKAGE_DIR = SCRIPT_DIR.parent


def load_module(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    if spec is None or spec.loader is None:
        raise RuntimeError("cannot load %s" % path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


CHECKER = load_module("workspace_memory_checker_test", SCRIPT_DIR / "check_workspace_memory_manifest.py")
COLLECTOR = load_module("workspace_memory_collector_test", SCRIPT_DIR / "collect_workspace_memory.py")
EXAMPLE = PACKAGE_DIR / "examples" / "workspace-memory-manifest.example.json"


class ManifestTests(unittest.TestCase):
    def example(self):
        return json.loads(EXAMPLE.read_text(encoding="utf-8"))

    def error_codes(self, manifest):
        return {item.code for item in CHECKER.validate_manifest(manifest) if item.severity == "error"}

    def test_example_is_valid(self):
        self.assertEqual([], CHECKER.validate_manifest(self.example()))

    def test_path_traversal_is_rejected(self):
        manifest = self.example()
        manifest["sources"][0]["memory"]["files"][0]["relativePath"] = "../session.json"
        self.assertIn("unsafe_relative_path", self.error_codes(manifest))

    def test_missing_divergent_collision_is_rejected(self):
        manifest = self.example()
        manifest["collisions"] = []
        manifest["summary"]["collisionCount"] = 0
        manifest["summary"]["divergentCollisionCount"] = 0
        self.assertIn("missing_collision", self.error_codes(manifest))

    def test_restricted_candidate_cannot_be_copied(self):
        manifest = self.example()
        manifest["capture"].update({
            "mode": "materialize",
            "materializationState": "materialized",
            "destinationClass": "local_ignored_archive",
            "destinationRelativePath": ".collab/archive/worktree-memory/example-2026-08-14",
        })
        file_record = manifest["sources"][0]["memory"]["files"][0]
        file_record["sensitivityFindings"] = ["restricted_secret_candidate"]
        file_record["materialization"] = {
            "status": "copied",
            "destinationRelativePath": ".collab/archive/worktree-memory/example-2026-08-14/sources/worktree-001/memory/sessions/example/current.json",
            "copiedSha256": file_record["sha256"],
        }
        manifest["summary"]["sensitiveMarkerCount"] = 2
        manifest["summary"]["restrictedCandidateCount"] = 1
        codes = self.error_codes(manifest)
        self.assertIn("restricted_content_copied", codes)
        self.assertIn("restricted_capture_materialized", codes)

    def test_raw_content_fields_are_rejected(self):
        manifest = self.example()
        manifest["findings"][0]["rawOutput"] = "not allowed"
        self.assertIn("raw_content_field", self.error_codes(manifest))


class CollectorTests(unittest.TestCase):
    def make_repo(self, root: Path) -> Path:
        repo = root / "repo"
        repo.mkdir()
        subprocess.run(["git", "init", "-q", str(repo)], check=True)
        subprocess.run(["git", "-C", str(repo), "config", "user.email", "test@example.invalid"], check=True)
        subprocess.run(["git", "-C", str(repo), "config", "user.name", "Workspace Memory Test"], check=True)
        (repo / "README.md").write_text("test\n", encoding="utf-8")
        subprocess.run(["git", "-C", str(repo), "add", "README.md"], check=True)
        subprocess.run(["git", "-C", str(repo), "commit", "-qm", "initial"], check=True)
        return repo

    def test_parse_worktrees_handles_detached(self):
        records = COLLECTOR.parse_worktrees(
            "worktree /tmp/a\nHEAD %s\nbranch refs/heads/main\n\nworktree /tmp/b\nHEAD %s\ndetached\n\n"
            % ("a" * 40, "b" * 40)
        )
        self.assertEqual("refs/heads/main", records[0]["branch"])
        self.assertIsNone(records[1]["branch"])

    def test_secret_scan_returns_codes_not_values(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "record.json"
            path.write_text('{"accessToken":"abcd1234"}', encoding="utf-8")
            findings = COLLECTOR.scan_sensitivity(path)
            self.assertIn("restricted_secret_candidate", findings)
            self.assertNotIn("abcd1234", json.dumps(findings))

    def test_raw_replayable_token_is_restricted_without_echo(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "record.md"
            path.write_text("authorization: Bearer abcdefghijklmnopqrstuvwxyz", encoding="utf-8")
            findings = COLLECTOR.scan_sensitivity(path)
            self.assertIn("restricted_secret_candidate", findings)
            self.assertNotIn("abcdefghijklmnopqrstuvwxyz", json.dumps(findings))

    def test_symlink_source_is_rejected(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            target = root / "target.json"
            target.write_text("{}", encoding="utf-8")
            memory = root / "memory"
            memory.mkdir()
            (memory / "linked.json").symlink_to(target)
            files, findings, _ = COLLECTOR.observe_memory_root(memory)
            self.assertEqual([], files)
            self.assertEqual("source_symlink_rejected", findings[0]["code"])

    def test_volatility_is_recorded(self):
        with tempfile.TemporaryDirectory() as temp:
            memory = Path(temp) / "memory"
            memory.mkdir()
            (memory / "record.json").write_text("{}", encoding="utf-8")
            with mock.patch.object(COLLECTOR, "hash_file", side_effect=["a" * 64, "b" * 64]):
                files, findings, _ = COLLECTOR.observe_memory_root(memory)
            self.assertEqual("volatile", files[0]["stability"])
            self.assertEqual("source_volatile", findings[0]["code"])

    def test_materialization_is_namespaced_and_non_overwriting(self):
        with tempfile.TemporaryDirectory() as temp:
            repo = self.make_repo(Path(temp))
            memory = repo / ".collab" / "memory"
            memory.mkdir(parents=True)
            (memory / "session.json").write_text('{"status":"active"}\n', encoding="utf-8")
            manifest, source_paths = COLLECTOR.collect_manifest(repo, "capture-safe", True)
            capture = COLLECTOR.materialize_manifest(repo, manifest, source_paths)
            copied = capture / "sources" / "worktree-001" / "memory" / "session.json"
            self.assertTrue(copied.is_file())
            self.assertFalse((repo / ".collab" / "memory" / "manifest.json").exists())
            manifest_again, paths_again = COLLECTOR.collect_manifest(repo, "capture-safe", True)
            with self.assertRaisesRegex(COLLECTOR.CollectionError, "already exists"):
                COLLECTOR.materialize_manifest(repo, manifest_again, paths_again)

    def test_restricted_candidate_blocks_before_capture_creation(self):
        with tempfile.TemporaryDirectory() as temp:
            repo = self.make_repo(Path(temp))
            memory = repo / ".collab" / "memory"
            memory.mkdir(parents=True)
            (memory / "secret.json").write_text('{"accessToken":"abcd1234"}\n', encoding="utf-8")
            manifest, source_paths = COLLECTOR.collect_manifest(repo, "capture-blocked", True)
            with self.assertRaisesRegex(COLLECTOR.CollectionError, "restricted secret"):
                COLLECTOR.materialize_manifest(repo, manifest, source_paths)
            self.assertFalse((repo / ".collab" / "archive" / "worktree-memory" / "capture-blocked").exists())


if __name__ == "__main__":
    unittest.main()
