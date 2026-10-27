#!/usr/bin/env python3
"""Deterministic tests for reusable artifact inventory generation and checking."""

from __future__ import annotations

import importlib.util
import json
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT_DIR = Path(__file__).resolve().parent


def load_module(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


GENERATOR = load_module("test_reusable_inventory_generator", SCRIPT_DIR / "generate_reusable_artifact_inventory.py")
CHECKER = load_module("test_reusable_inventory_checker", SCRIPT_DIR / "check_reusable_artifact_inventory.py")
REPO = SCRIPT_DIR.parents[5]


class ReusableArtifactInventoryTests(unittest.TestCase):
    def test_generation_is_deterministic_and_partitioned(self) -> None:
        first = GENERATOR.build_inventory(REPO)
        second = GENERATOR.build_inventory(REPO)
        self.assertEqual(first, second)
        members = [path for unit in first["units"] for path in unit["sourceMembers"]]
        unresolved = first["unresolvedSourceMembers"]
        self.assertEqual(len(members), len(set(members)))
        self.assertFalse(set(members).intersection(unresolved))
        self.assertEqual(first["sourceSnapshot"]["memberCount"], len(members) + len(unresolved))

    def test_disposable_generated_projections_are_excluded_from_source_snapshot(self) -> None:
        inventory = GENERATOR.build_inventory(REPO)
        excluded = inventory["sourceSnapshot"]["excludedGeneratedMembers"]
        self.assertEqual(list(GENERATOR.EXCLUDED_GENERATED_MEMBERS), excluded)
        source_members = {
            path
            for unit in inventory["units"]
            for path in unit["sourceMembers"]
        } | set(inventory["unresolvedSourceMembers"])
        self.assertTrue(excluded)
        self.assertTrue(set(excluded).isdisjoint(source_members))
        for required in (
            GENERATOR.INVENTORY_PATH.as_posix(),
            "artifacts/agent-loop/document/documentation-surface/"
            "vocabularies/documentation-surface-policy.json",
            "artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/"
            "examples/artifact-portfolio.current.snapshot.json",
            "artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/"
            "examples/artifact-semantic-consumer-graph.current.json",
        ):
            self.assertIn(required, excluded)

    def test_work_item_records_and_outputs_are_not_reusable_source_members(self) -> None:
        inventory = GENERATOR.build_inventory(REPO)
        source_members = {
            path
            for unit in inventory["units"]
            for path in unit["sourceMembers"]
        } | set(inventory["unresolvedSourceMembers"])
        for path in source_members:
            self.assertFalse(
                GENERATOR.WORK_ITEM_BINDING_SEGMENTS.intersection(Path(path).parts),
                path,
            )

    def test_routers_compatibility_paths_and_registry_projection_are_not_reusable_units(self) -> None:
        inventory = GENERATOR.build_inventory(REPO)
        excluded = set(inventory["sourceSnapshot"]["excludedNonReusableMembers"])
        self.assertIn("artifacts/loop-architecture/README.md", excluded)
        self.assertIn("artifacts/gates/hooks/README.md", excluded)
        self.assertIn("artifacts/workflows/spec/legacy-loop-phase-workflow-candidate.md", excluded)
        self.assertIn("artifacts/agents/spec/agent-role-profile-contract.md", excluded)
        self.assertNotIn("artifacts/agent-loop/assessment/engineering-evaluation/engineering-evaluation-governance.md", excluded)
        self.assertFalse((REPO / "artifacts/loop-architecture/hooks").exists())
        units = {unit["id"]: unit for unit in inventory["units"]}
        unit_ids = set(units)
        self.assertNotIn("governance:loop-architecture", unit_ids)
        self.assertNotIn("hook:readme", unit_ids)
        self.assertIn("hook:harness-pre-hook", unit_ids)
        self.assertNotIn("governance:core/engineering-evaluation-governance", unit_ids)
        self.assertIn("loop:agent-loop/assessment/engineering-evaluation", unit_ids)
        self.assertIn(
            "artifacts/agent-loop/assessment/engineering-evaluation/engineering-evaluation-governance.md",
            units["loop:agent-loop/assessment/engineering-evaluation"]["sourceMembers"],
        )
        self.assertIn("contract:reusable-agent-artifact-spec", unit_ids)

    def test_expected_anchor_families_are_discovered(self) -> None:
        inventory = GENERATOR.build_inventory(REPO)
        classes = inventory["summary"]["countsByBaseClass"]
        for required in (
            "workflow", "loop", "loop_architecture_component", "loop_architecture_composition",
            "agent_profile", "agent_architecture", "agent_swarm", "skill", "plugin", "hook", "gate",
            "contract_checker", "knowledge_reference",
        ):
            self.assertGreater(classes.get(required, 0), 0, required)

    def test_components_and_compositions_are_independent_high_level_units(self) -> None:
        inventory = GENERATOR.build_inventory(REPO)
        units = {unit["id"]: unit for unit in inventory["units"]}
        component = units["loop-architecture-component:execution-routing"]
        composition = units["loop-architecture-composition:default-ai-execution-control"]
        self.assertEqual("loop_architecture_component", component["baseResponsibilityClass"])
        self.assertEqual("owner:loop-architecture-routing", component["owner"]["value"])
        self.assertIn(
            "artifacts/loop-architecture/components/execution-routing/component.json",
            component["sourceMembers"],
        )
        self.assertNotIn(
            "artifacts/loop-architecture/components/agentic-architecture/component.json",
            component["sourceMembers"],
        )
        self.assertEqual("loop_architecture_composition", composition["baseResponsibilityClass"])
        self.assertEqual("owner:loop-architecture-composition", composition["owner"]["value"])
        self.assertIn(
            "artifacts/loop-architecture/compositions/default-ai-execution-control/composition.json",
            composition["sourceMembers"],
        )
        self.assertNotIn(
            "loop-architecture-composition:artifacts/agents/requirement-realization",
            units,
        )
        self.assertTrue(
            all(
                path.startswith("artifacts/loop-architecture/components/")
                for unit in units.values()
                if unit["baseResponsibilityClass"] == "loop_architecture_component"
                for path in unit["sourceMembers"]
            )
        )
        self.assertTrue(
            all(
                path.startswith("artifacts/loop-architecture/compositions/")
                for unit in units.values()
                if unit["baseResponsibilityClass"] == "loop_architecture_composition"
                for path in unit["sourceMembers"]
            )
        )

    def test_owner_discovery_uses_only_top_level_json_declarations(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            repo = Path(temporary)
            descriptor = repo / "artifacts/example/descriptor.json"
            nested = repo / "artifacts/example/nested.json"
            descriptor.parent.mkdir(parents=True)
            descriptor.write_text(
                json.dumps({
                    "ownerRef": "owner:outer",
                    "boundary": {"ownerRef": "owner:nested"},
                }),
                encoding="utf-8",
            )
            nested.write_text(
                json.dumps({"boundary": {"ownerRef": "owner:nested"}}),
                encoding="utf-8",
            )
            members = [
                "artifacts/example/descriptor.json",
                "artifacts/example/nested.json",
            ]
            self.assertEqual(
                {
                    "value": "owner:outer",
                    "evidenceClassification": "exact",
                    "evidenceRefs": ["artifacts/example/descriptor.json"],
                },
                GENERATOR.owner_for(repo, members),
            )
            self.assertEqual(
                {
                    "value": None,
                    "evidenceClassification": "unavailable",
                    "evidenceRefs": [],
                },
                GENERATOR.owner_for(repo, ["artifacts/example/nested.json"]),
            )

    def test_gate_hooks_have_native_descriptors_and_protocol_companions(self) -> None:
        inventory = GENERATOR.build_inventory(REPO)
        units = {unit["id"]: unit for unit in inventory["units"]}
        hook = units["hook:harness-pre-hook"]
        self.assertEqual("hook", hook["baseResponsibilityClass"])
        self.assertEqual("gate_hook", hook["specialization"])
        self.assertIn("artifacts/gates/hooks/harness-pre-hook/hook.json", hook["sourceMembers"])
        self.assertIn("artifacts/gates/hooks/harness-pre-hook/protocol.md", hook["sourceMembers"])
        self.assertNotIn("artifacts/loop-architecture/hooks/harness-pre-hook.md", hook["sourceMembers"])

    def test_workflow_gate_and_external_artifact_keep_distinct_responsibilities(self) -> None:
        inventory = GENERATOR.build_inventory(REPO)
        units = {unit["id"]: unit for unit in inventory["units"]}
        workflow = units["workflow:workflows/requirement-realization/functional-requirement-realization"]
        gate_spec = units["contract:reusable-gate-spec"]
        context_gate = units["gate:requirement-realization/requirement-admission"]
        swarm = units["agent-swarm:requirement-realization/functional-requirement-realization"]
        external = units["external:model-provider/openai-gpt-5-6"]
        self.assertEqual("workflow", workflow["baseResponsibilityClass"])
        self.assertEqual("contract_checker", gate_spec["baseResponsibilityClass"])
        self.assertIn(
            "artifacts/gates/spec/engineering-gate-governance.md",
            gate_spec["sourceMembers"],
        )
        self.assertEqual("gate", context_gate["baseResponsibilityClass"])
        self.assertEqual("gate_definition", context_gate["specialization"])
        self.assertIn(
            "artifacts/gates/requirement-realization/requirement-admission/gate.json",
            context_gate["sourceMembers"],
        )
        self.assertEqual("agent_swarm", swarm["baseResponsibilityClass"])
        self.assertEqual("knowledge_reference", external["baseResponsibilityClass"])
        self.assertEqual("external_capability_profile", external["specialization"])
        self.assertEqual("owner:agent-runtime:model-provider-catalog-adapter", external["owner"]["value"])
        plugin = units["plugin:engineering/harbor-artifact-improvement"]
        self.assertEqual("plugin", plugin["baseResponsibilityClass"])
        self.assertEqual("capability_plugin", plugin["specialization"])
        self.assertIn(
            "artifacts/plugins/engineering/harbor-artifact-improvement/artifact-plugin.json",
            plugin["sourceMembers"],
        )

    def test_framework_scope_is_exact_and_other_scope_is_not_inferred(self) -> None:
        inventory = GENERATOR.build_inventory(REPO)
        for unit in inventory["units"]:
            if all(path.startswith("artifacts/loop-architecture/") for path in unit["sourceMembers"]):
                self.assertEqual("framework", unit["scope"]["value"])
                self.assertEqual("exact", unit["scope"]["evidenceClassification"])
            else:
                self.assertEqual("unresolved", unit["scope"]["value"])

    def test_real_inventory_and_view_match_generation(self) -> None:
        inventory_path = REPO / GENERATOR.INVENTORY_PATH
        inventory = json.loads(inventory_path.read_text(encoding="utf-8"))
        self.assertEqual([], CHECKER.check_inventory(inventory, REPO, True))

    def test_checker_rejects_duplicate_member_owner_and_missing_target(self) -> None:
        inventory = GENERATOR.build_inventory(REPO)
        self.assertGreaterEqual(len(inventory["units"]), 2)
        duplicated = json.loads(json.dumps(inventory))
        duplicated["units"][1]["sourceMembers"].append(duplicated["units"][0]["sourceMembers"][0])
        duplicated["units"][1]["sourceMembers"].sort()
        self.assertIn("duplicate_member_owner", CHECKER.check_inventory(duplicated, REPO, False))
        missing = json.loads(json.dumps(inventory))
        missing["units"][0]["relationships"].append({
            "type": "depends_on",
            "targetKind": "inventory_unit",
            "target": "contract:missing",
            "targetDigest": "0" * 64,
            "evidenceClassification": "inferred",
            "evidenceRefs": [],
        })
        self.assertIn("relationship_target_missing", CHECKER.check_inventory(missing, REPO, False))

    def test_checker_rejects_specialization_base_mismatch(self) -> None:
        inventory = GENERATOR.build_inventory(REPO)
        mismatched = json.loads(json.dumps(inventory))
        mismatched["units"][0]["baseResponsibilityClass"] = "knowledge_reference"
        mismatched["units"][0]["specialization"] = "prompt_contract"
        self.assertIn("specialization_base_mismatch", CHECKER.check_inventory(mismatched, REPO, False))

    def test_retired_contract_is_absent_and_remaining_contract_is_not_misclassified(self) -> None:
        inventory = GENERATOR.build_inventory(REPO)
        units = {unit["id"]: unit for unit in inventory["units"]}
        self.assertNotIn("contract:workspace-memory-operation-contract", units)
        self.assertNotIn("contract:knowledge-context-assessment-contract", units)
        context_loop = units["loop:agent-loop/execution-preparation/context-resolution"]
        self.assertIsNone(context_loop["specialization"])
        self.assertIn(
            "artifacts/agent-loop/execution-preparation/context-resolution/"
            "knowledge-context-assessment/contract.md",
            context_loop["sourceMembers"],
        )

    def test_checker_rejects_privacy_negative_card(self) -> None:
        path = REPO / "artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/assessment/examples/reusable-artifact-responsibility-card.example.json"
        card = json.loads(path.read_text(encoding="utf-8"))
        negative = json.loads(json.dumps(card))
        negative["sourceMembers"] = ["/Users/example/private/prompt.txt"]
        findings = CHECKER.check_card(negative)
        self.assertTrue(any(item.startswith("privacy_absolute_path") for item in findings))
        self.assertIn("source_members", findings)

    def test_checker_rejects_stale_card_integrity(self) -> None:
        path = REPO / "artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/assessment/examples/reusable-artifact-responsibility-card.example.json"
        card = json.loads(path.read_text(encoding="utf-8"))
        card["purpose"] += " changed"
        self.assertIn("integrity_mismatch", CHECKER.check_card(card))

    def test_fixture_inventory_finds_unresolved_member(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            repo = Path(temporary)
            (repo / "artifacts/misc").mkdir(parents=True)
            (repo / "artifacts/misc/unknown.bin").write_bytes(b"unknown")
            inventory = GENERATOR.build_inventory(repo)
            self.assertEqual(["artifacts/misc/unknown.bin"], inventory["unresolvedSourceMembers"])


if __name__ == "__main__":
    unittest.main()
