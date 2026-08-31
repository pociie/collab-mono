#!/usr/bin/env python3
"""Deterministic tests for Harbor Subject-operation pilot materialization."""

from __future__ import annotations

import json
from pathlib import Path
import shutil
import tempfile
import unittest

import materialize_pilot


REPO_ROOT = Path(__file__).resolve().parents[7]
ADAPTER = Path(__file__).with_name("subject_operation_agent.py")


class MaterializePilotTests(unittest.TestCase):
    def test_explicit_adapter_binding_changes_task_revision(self) -> None:
        with tempfile.TemporaryDirectory() as raw:
            root = Path(raw)
            candidate = root / "candidate_agent.py"
            shutil.copyfile(ADAPTER, candidate)
            candidate.write_text(
                candidate.read_text(encoding="utf-8") + "\n# changed candidate\n",
                encoding="utf-8",
            )
            baseline = materialize_pilot.materialize_case(
                REPO_ROOT,
                root / "baseline",
                materialize_pilot.CASES["architecture-only"],
                ADAPTER,
            )
            changed = materialize_pilot.materialize_case(
                REPO_ROOT,
                root / "changed",
                materialize_pilot.CASES["architecture-only"],
                candidate,
            )
            self.assertNotEqual(
                baseline["requestRevision"],
                changed["requestRevision"],
            )

    def test_swarm_workset_projects_operability_sources_with_digests(self) -> None:
        with tempfile.TemporaryDirectory() as raw:
            output = Path(raw)
            case = materialize_pilot.CASES["architecture-swarm"]
            materialize_pilot.materialize_case(
                REPO_ROOT,
                output,
                case,
                ADAPTER,
            )
            task = output / case["taskId"]
            workset = task / "environment/workset"
            source_manifest = json.loads(
                (workset / "source-manifest.json").read_text(encoding="utf-8")
            )
            members = {
                item["sourceRef"]: item for item in source_manifest["members"]
            }
            required = {
                "artifacts/loop-architecture/components/adaptive-execution-control/algorithms/topology-transition-and-work-reallocation/implementation.py",
                "artifacts/loop-architecture/components/adaptive-execution-control/algorithms/topology-transition-and-work-reallocation/schemas/input.schema.json",
                "artifacts/loop-architecture/components/adaptive-execution-control/algorithms/topology-transition-and-work-reallocation/schemas/output.schema.json",
                "artifacts/loop-architecture/components/adaptive-execution-control/algorithms/topology-transition-and-work-reallocation/tests/test_implementation.py",
                "artifacts/loop-architecture/components/adaptive-execution-control/algorithms/topology-transition-and-work-reallocation/evaluation/cases.json",
                "artifacts/loop-architecture/components/spec/tools/evaluate_component_algorithms.py",
                "artifacts/knowledge/sources/work-coordination-graph-algorithms.md",
            }
            self.assertTrue(required.issubset(members))
            for ref in required:
                projected = workset / "sources" / ref
                self.assertTrue(projected.is_file(), ref)
                self.assertEqual(
                    materialize_pilot.digest_bytes(projected.read_bytes()),
                    members[ref]["digest"],
                )

            expected = json.loads(
                (task / "tests/expected.json").read_text(encoding="utf-8")
            )
            self.assertEqual(expected["roleCount"], 5)
            self.assertEqual(expected["turnCount"], 6)
            verifier = (task / "tests/verify_subject_operation.py").read_text(
                encoding="utf-8"
            )
            self.assertIn("turnBindings", verifier)
            self.assertIn("distinctTurnSessions", verifier)
            self.assertIn("distinctTurnSettlements", verifier)


if __name__ == "__main__":
    unittest.main()
