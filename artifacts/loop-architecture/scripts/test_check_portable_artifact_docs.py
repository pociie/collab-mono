#!/usr/bin/env python3

from __future__ import annotations

import importlib.util
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("check_portable_artifact_docs.py")
SPEC = importlib.util.spec_from_file_location("portable_docs", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC.loader
SPEC.loader.exec_module(MODULE)


class PortableArtifactDocsTest(unittest.TestCase):
    def report_for(self, text: str):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "README.md").write_text(text, encoding="utf-8")
            return MODULE.validate(root)

    def test_repository_relative_command_is_portable(self) -> None:
        report = self.report_for("node artifacts/loop-architecture/scripts/check.js\n")
        self.assertTrue(report["acceptedAsEvidence"])

    def test_posix_personal_path_is_rejected(self) -> None:
        report = self.report_for("/Users/alice/project/node_modules\n")
        self.assertEqual(report["findings"][0]["id"], "machine_local_path")

    def test_linux_personal_path_is_rejected(self) -> None:
        report = self.report_for("/home/alice/project/node_modules\n")
        self.assertEqual(report["findings"][0]["id"], "machine_local_path")

    def test_windows_personal_path_is_rejected(self) -> None:
        report = self.report_for("C:\\Users\\alice\\project\\node_modules\n")
        self.assertEqual(report["findings"][0]["id"], "machine_local_path")

    def test_sanitized_example_path_is_allowed(self) -> None:
        report = self.report_for("/Users/example/project/node_modules\n")
        self.assertTrue(report["acceptedAsEvidence"])


if __name__ == "__main__":
    unittest.main()
