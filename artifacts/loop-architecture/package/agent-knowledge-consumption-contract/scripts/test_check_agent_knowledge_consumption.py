#!/usr/bin/env python3
"""Focused tests for agent knowledge-consumption receipt validation."""

from __future__ import annotations

import copy
import importlib.util
import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location(
    "checker", ROOT / "scripts" / "check_agent_knowledge_consumption.py"
)
assert SPEC and SPEC.loader
CHECKER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CHECKER)
EXAMPLE = json.loads(
    (ROOT / "examples" / "agent-knowledge-consumption-receipt.example.json").read_text(
        encoding="utf-8"
    )
)


class ConsumptionReceiptTests(unittest.TestCase):
    def test_example_is_valid(self) -> None:
        self.assertEqual(CHECKER.check(EXAMPLE), [])

    def test_missing_source_identity_is_rejected(self) -> None:
        candidate = copy.deepcopy(EXAMPLE)
        candidate.pop("sourceRef")
        self.assertTrue(CHECKER.check(candidate))

    def test_provider_mechanism_is_rejected(self) -> None:
        candidate = copy.deepcopy(EXAMPLE)
        candidate["provider"] = "named-provider"
        self.assertTrue(CHECKER.check(candidate))

    def test_provider_private_source_ref_value_is_rejected(self) -> None:
        candidate = copy.deepcopy(EXAMPLE)
        candidate["sourceRef"] = "lightrag://private-workspace/index"
        self.assertTrue(any("adapter-private value" in finding for finding in CHECKER.check(candidate)))

    def test_sensitive_and_posix_local_values_are_rejected_recursively(self) -> None:
        for value in ("credential:synthetic", "terminal-handle:runtime-1", "/home/example/private"):
            with self.subTest(value=value):
                candidate = copy.deepcopy(EXAMPLE)
                candidate["limitations"] = [value]
                self.assertTrue(CHECKER.check(candidate))

    def test_nested_limitations_reject_private_semantics_paths_and_secret_shapes(self) -> None:
        values = (
            "query-mode:dense",
            "tenant-workspace:private",
            "storage/index",
            "embedding-model:private",
            r"stored at prefix=C:\Users\example\private",
            r"stored at prefix=\\server\share\private",
            "ghp_abcdefghijklmnopqrstuvwxyz1234567890",
        )
        for value in values:
            with self.subTest(value=value):
                candidate = copy.deepcopy(EXAMPLE)
                candidate["limitations"] = [value]
                self.assertTrue(CHECKER.check(candidate))

    def test_unknown_fields_are_rejected_before_semantics(self) -> None:
        candidate = copy.deepcopy(EXAMPLE)
        candidate["freshness"]["note"] = "query-mode:dense"
        findings = CHECKER.check(candidate)
        self.assertEqual(["$.freshness.note is not allowed"], findings)

    def test_delivery_requires_execution_context(self) -> None:
        candidate = copy.deepcopy(EXAMPLE)
        candidate.pop("executionContextBinding")
        self.assertTrue(CHECKER.check(candidate))

    def test_runtime_memory_full_content_is_rejected(self) -> None:
        candidate = copy.deepcopy(EXAMPLE)
        candidate["channel"] = "runtime_memory"
        candidate["disclosure"] = "full_content"
        self.assertTrue(CHECKER.check(candidate))

    def test_selected_plan_requires_explicit_purpose(self) -> None:
        candidate = copy.deepcopy(EXAMPLE)
        candidate["channel"] = "selected_plan"
        self.assertTrue(CHECKER.check(candidate))

    def test_accepted_requires_separate_acceptance_ref(self) -> None:
        candidate = copy.deepcopy(EXAMPLE)
        candidate["consumptionState"] = "accepted"
        self.assertTrue(CHECKER.check(candidate))

    def test_accepted_requires_exact_acceptance_binding(self) -> None:
        candidate = copy.deepcopy(EXAMPLE)
        candidate["consumptionState"] = "accepted"
        candidate["evidenceRefs"] = ["acceptance:invented-no-subject-no-digest-no-owner"]
        self.assertTrue(any("exact acceptanceBinding" in finding for finding in CHECKER.check(candidate)))

        candidate["acceptanceBinding"] = {
            "subjectRef": "output:project-knowledge-doc-change:example",
            "subjectDigest": "sha256:" + "d" * 64,
            "decisionRef": "assurance-decision:project-knowledge-doc-change:example",
            "decisionDigest": "sha256:" + "e" * 64,
            "deciderRef": "assurance-owner:documentation-engineering",
            "eligibilitySourceRef": "owner-source:documentation-assurance/v1",
            "authorityPolicyRef": "policy:documentation-assurance/v1",
            "authorityPolicyDigest": "sha256:" + "f" * 64,
        }
        self.assertEqual(CHECKER.check(candidate), [])

    def test_runtime_memory_requires_source_namespaced_projection_provenance(self) -> None:
        candidate = copy.deepcopy(EXAMPLE)
        candidate["channel"] = "runtime_memory"
        candidate["sourceNamespace"] = "shared"
        candidate["sourceRef"] = "memory:peer"
        self.assertTrue(any("source-namespaced" in finding for finding in CHECKER.check(candidate)))

        candidate["sourceNamespace"] = "workspace-memory:source-a"
        candidate["sourceRef"] = "workspace-memory:source-a:projection:example"
        candidate["sourceDigest"] = "sha256:" + "f" * 64
        candidate["projectionBinding"] = {
            "recordRef": "workspace-memory:source-a:projection:example",
            "digest": "sha256:" + "f" * 64,
        }
        candidate["workspaceMemoryBinding"] = {
            "sourceNamespace": "workspace-memory:source-a",
            "projectionRef": "workspace-memory:source-a:projection:example",
            "projectionDigest": "sha256:" + "f" * 64,
        }
        self.assertEqual(CHECKER.check(candidate), [])

    def test_runtime_memory_bindings_must_match_exact_subject_and_digest(self) -> None:
        candidate = copy.deepcopy(EXAMPLE)
        candidate["channel"] = "runtime_memory"
        candidate["sourceNamespace"] = "workspace-memory:source-a"
        candidate["sourceRef"] = "workspace-memory:source-a:projection:example"
        candidate["sourceDigest"] = "sha256:" + "d" * 64
        candidate["projectionBinding"] = {
            "recordRef": candidate["sourceRef"],
            "digest": candidate["sourceDigest"],
        }
        candidate["workspaceMemoryBinding"] = {
            "sourceNamespace": candidate["sourceNamespace"],
            "projectionRef": candidate["sourceRef"],
            "projectionDigest": candidate["sourceDigest"],
        }
        self.assertEqual([], CHECKER.check(candidate))

        for binding, field, value in (
            ("workspaceMemoryBinding", "sourceNamespace", "workspace-memory:source-b"),
            (
                "workspaceMemoryBinding",
                "projectionRef",
                "workspace-memory:source-a:projection:other",
            ),
            ("workspaceMemoryBinding", "projectionDigest", "sha256:" + "e" * 64),
            (
                "projectionBinding",
                "recordRef",
                "workspace-memory:source-a:projection:other",
            ),
            ("projectionBinding", "digest", "sha256:" + "e" * 64),
        ):
            with self.subTest(binding=binding, field=field):
                mismatch = copy.deepcopy(candidate)
                mismatch[binding][field] = value
                self.assertTrue(CHECKER.check(mismatch))


if __name__ == "__main__":
    unittest.main()
