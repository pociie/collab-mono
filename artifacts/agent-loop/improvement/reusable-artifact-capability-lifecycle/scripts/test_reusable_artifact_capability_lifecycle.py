#!/usr/bin/env python3
"""Deterministic and adversarial tests for reusable artifact candidate selection."""

from __future__ import annotations

import importlib.util
import json
import sys
import unittest
from pathlib import Path


SCRIPT_DIR = Path(__file__).resolve().parent


def load(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


SELECTOR = load("test_reusable_artifact_selector", SCRIPT_DIR / "select_reusable_artifact_candidates.py")
CHECKER = load("test_reusable_artifact_capability_checker", SCRIPT_DIR / "check_reusable_artifact_capability_lifecycle.py")
PREPARER = load("test_reusable_artifact_request_preparer", SCRIPT_DIR / "prepare_reusable_artifact_operation_request.py")


def unit(identifier: str, base: str, source: str, relationships: list[dict] | None = None, scope: str = "framework") -> dict:
    return {
        "id": identifier,
        "baseResponsibilityClass": base,
        "specialization": None,
        "scope": {"value": scope, "evidenceClassification": "exact" if scope != "unresolved" else "unavailable", "evidenceRefs": []},
        "sourceMembers": [source],
        "sourceDigest": (identifier.encode().hex() + "0" * 64)[:64],
        "owner": {"value": "owner:test", "evidenceClassification": "exact", "evidenceRefs": []},
        "consumerRefs": ["artifacts/consumer.md"],
        "validationRefs": ["artifacts/test.py"],
        "relationships": relationships or [],
    }


def inventory(units: list[dict]) -> dict:
    return {"sourceSnapshot": {"digest": "a" * 64}, "units": units}


def request(**changes) -> dict:
    value = {
        "kind": "reusable-artifact-operation-request/v1", "schemaVersion": 1,
        "status": "report_only", "authorityEffect": "none", "acceptedAsEvidence": False,
        "requestId": "request:test", "objective": "memory lifecycle skill",
        "capabilities": ["memory", "lifecycle"], "inventoryRef": "artifacts/inventory.json",
        "inventoryDigest": "a" * 64, "allowedBaseClasses": ["skill", "contract_checker"],
        "allowedScopes": ["framework", "unresolved"], "requiredFacts": [],
        "exactArtifactIds": ["contract:memory"], "relationshipDepth": 1,
        "maxCandidates": 10,
        "contextBudget": {"maxSourceMembers": 3, "maxConsumerRefs": 2, "maxValidationRefs": 2},
        "dataClassification": "internal", "effectIntent": "none",
        "externalSearchAllowed": True, "constructionAllowed": True,
        "residualGapProven": False, "requestDigest": "",
    }
    value.update(changes)
    value["requestDigest"] = SELECTOR.canonical_digest(value, "requestDigest")
    return value


class ReusableArtifactCapabilityLifecycleTests(unittest.TestCase):
    def setUp(self) -> None:
        self.units = [
            unit("contract:memory", "contract_checker", "artifacts/memory/README.md", [{"targetKind": "inventory_unit", "target": "skill:memory"}]),
            unit("skill:memory", "skill", "artifacts/skills/memory/SKILL.md", [{"targetKind": "inventory_unit", "target": "contract:memory"}]),
            unit("skill:unrelated", "skill", "artifacts/skills/render/SKILL.md"),
        ]

    def test_direct_and_relationship_selection_is_deterministic(self) -> None:
        first = SELECTOR.select(request(), inventory(self.units))
        second = SELECTOR.select(request(), inventory(list(reversed(self.units))))
        self.assertEqual(first, second)
        self.assertEqual(["contract:memory", "skill:memory"], [item["artifactId"] for item in first["candidates"][:2]])
        self.assertEqual("compose_existing", first["disposition"])
        self.assertEqual([], CHECKER.check_report(first))

    def test_graph_cycle_and_depth_are_bounded(self) -> None:
        depth_zero = SELECTOR.select(request(relationshipDepth=0), inventory(self.units))
        self.assertNotIn("skill:memory", [item["artifactId"] for item in depth_zero["candidates"] if item["evidenceTier"] == "relationship"])
        depth_one = SELECTOR.select(request(relationshipDepth=1), inventory(self.units))
        self.assertEqual(1, next(item["graphDistance"] for item in depth_one["candidates"] if item["artifactId"] == "skill:memory"))

    def test_required_missing_fact_forces_context(self) -> None:
        units = json.loads(json.dumps(self.units))
        units[0]["owner"]["value"] = None
        report = SELECTOR.select(request(requiredFacts=["owner"]), inventory(units))
        self.assertIn("contract:memory:owner", report["unresolvedFacts"])
        self.assertEqual("require_context", report["disposition"])

    def test_stale_inventory_digest_is_rejected(self) -> None:
        with self.assertRaisesRegex(ValueError, "inventory_digest_mismatch"):
            SELECTOR.select(request(inventoryDigest="b" * 64), inventory(self.units))

    def test_preparer_binds_current_inventory_without_mutating_template(self) -> None:
        template = request(inventoryDigest="0" * 64)
        prepared = PREPARER.prepare(template, inventory(self.units))
        self.assertEqual("a" * 64, prepared["inventoryDigest"])
        self.assertEqual([], CHECKER.check_request(prepared))
        self.assertEqual("0" * 64, template["inventoryDigest"])

    def test_proven_gap_routes_to_qualification_before_construction(self) -> None:
        empty_request = request(exactArtifactIds=[], objective="capability absent", capabilities=["absent"], residualGapProven=True)
        report = SELECTOR.select(empty_request, inventory(self.units))
        self.assertEqual("qualify_external", report["disposition"])
        internal = request(exactArtifactIds=[], objective="capability absent", capabilities=["absent"], residualGapProven=True, externalSearchAllowed=False)
        self.assertEqual("build_internal", SELECTOR.select(internal, inventory(self.units))["disposition"])

    def test_effect_and_privacy_cannot_be_hidden_by_candidates(self) -> None:
        report = SELECTOR.select(request(effectIntent="external_write"), inventory(self.units))
        self.assertEqual("require_context", report["disposition"])
        private = request(inventoryRef="/Users/example/private/inventory.json")
        self.assertTrue(any(item.startswith("privacy_absolute_path") for item in CHECKER.check_request(private)))

    def test_scalar_ranking_fields_are_prohibited(self) -> None:
        report = SELECTOR.select(request(), inventory(self.units))
        report["score"] = 99
        findings = CHECKER.check_report(report)
        self.assertTrue(any(item.startswith("prohibited_scalar_ranking") for item in findings))


if __name__ == "__main__":
    unittest.main()
