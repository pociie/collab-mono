#!/usr/bin/env python3

from __future__ import annotations

import copy
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("check_artifact_plugin_lifecycle.py")
SPEC = importlib.util.spec_from_file_location("check_artifact_plugin_lifecycle", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC and SPEC.loader
SPEC.loader.exec_module(MODULE)


def valid_request() -> dict:
    record = {
        "kind": "artifact-plugin-operation-request/v1",
        "schemaVersion": 1,
        "requestId": "request:plugin:qualify-example",
        "operation": "qualify",
        "pluginsRootRef": "artifacts/plugins",
        "target": {
            "pluginId": "engineering/example",
            "packageRef": "artifacts/plugins/engineering/example",
            "expectedVersion": "1.0.0",
        },
        "constraints": {
            "maxCandidates": 5,
            "requiredCapabilityKinds": ["skill"],
            "requiredHostIds": ["codex"],
            "requirePackageLocalContracts": True,
            "allowSourceMutation": False,
        },
        "evidenceRefs": [],
        "workingMemoryBindingRef": ".collab/memory/example/plugin-lifecycle.json",
        "authorityEffect": "none",
    }
    record["requestDigest"] = MODULE.canonical_digest(record)
    return record


def valid_decision(request: dict, inventory_digest: str) -> dict:
    package = "artifacts/plugins/engineering/example"
    record = {
        "kind": "artifact-plugin-lifecycle-decision/v1",
        "schemaVersion": 1,
        "requestId": request["requestId"],
        "requestDigest": request["requestDigest"],
        "operation": "qualify",
        "target": {
            "pluginId": "engineering/example",
            "packageRef": package,
            "baseVersion": "1.0.0",
            "candidateVersion": "1.0.0",
        },
        "discovery": {
            "strategy": "front_matter_then_descriptor",
            "frontMatterRefs": [f"{package}/plugin.md"],
            "disclosedDescriptorRefs": [f"{package}/artifact-plugin.json"],
            "rejectedPackageRefs": [],
            "inventoryDigest": inventory_digest,
            "truncated": False,
        },
        "packageContract": {
            "manifestRefs": [f"{package}/.codex-plugin/plugin.json"],
            "descriptorRefs": [f"{package}/artifact-plugin.json"],
            "schemaRefs": [f"{package}/artifact-plugin.schema.json"],
            "rubricRefs": [f"{package}/plugin-use-rubric.json"],
            "lifecyclePolicyRefs": [f"{package}/plugin-operation-policy.md"],
            "checkerRefs": [f"{package}/scripts/check-artifact-plugin.cjs"],
            "capabilities": [
                {
                    "key": "engineering/example:skill:example-skill",
                    "pluginId": "engineering/example",
                    "kind": "skill",
                    "capabilityId": "example-skill",
                    "nativeRef": "artifacts/agent-loop/work/example/skill/example-skill/SKILL.md",
                    "nativeOwnerRef": "artifacts/agent-loop/work/example/loop.yaml",
                    "hostExposure": "exposed",
                }
            ],
        },
        "assessment": {
            "packageValidation": [
                {
                    "pluginId": "engineering/example",
                    "checkerRef": f"{package}/scripts/check-artifact-plugin.cjs",
                    "status": "pass",
                    "evidenceRefs": [],
                }
            ],
            "rubricResults": [
                {
                    "pluginId": "engineering/example",
                    "rubricRef": f"{package}/plugin-use-rubric.json",
                    "criterionId": "native_owner_closure",
                    "mandatory": True,
                    "status": "pass",
                    "evidenceRefs": [],
                }
            ],
            "collisionFindings": [
                {
                    "kind": "none",
                    "identities": [],
                    "blocking": False,
                    "disposition": "no_collision",
                    "evidenceRefs": [],
                }
            ],
            "lifecycleTransition": {
                "policyRef": f"{package}/plugin-operation-policy.md",
                "from": "candidate",
                "to": "qualified",
                "eligible": True,
                "reasonCodes": ["package_checks_passed"],
                "settlementEvidenceRefs": [],
                "rollbackRef": None,
            },
        },
        "runtimeBoundary": {
            "workingMemoryBindingRef": request["workingMemoryBindingRef"],
            "mutableNamespaceRoot": ".collab/memory",
            "immutableEvidenceRoot": ".collab/artifacts",
            "pluginLocalGenerated": "prohibited",
        },
        "disposition": "qualified",
        "ownerAction": {"required": False, "ownerRef": None, "action": "none"},
        "unresolved": [],
        "limitations": ["report-only validation does not grant lifecycle authority"],
        "authorityEffect": "none",
    }
    record["digest"] = MODULE.canonical_digest(record)
    return record


class ArtifactPluginLifecycleTest(unittest.TestCase):
    def test_current_example_is_valid(self):
        example_root = SCRIPT.parent.parent / "examples"
        request = json.loads(
            (example_root / "artifact-plugin-operation-request.example.json").read_text(
                encoding="utf-8"
            )
        )
        decision = json.loads(
            (example_root / "artifact-plugin-lifecycle-decision.example.json").read_text(
                encoding="utf-8"
            )
        )
        inventory, inventory_issues = MODULE.inventory_plugins(
            MODULE.REPOSITORY_ROOT / "artifacts" / "plugins"
        )
        self.assertEqual(inventory_issues, [])
        self.assertEqual(MODULE.check_request(request), [])
        self.assertEqual(
            MODULE.check_decision(
                decision, request, inventory, inventory_issues, MODULE.REPOSITORY_ROOT
            ),
            [],
        )

    def test_valid_request(self):
        self.assertEqual(MODULE.check_request(valid_request()), [])

    def test_discovery_allows_an_unbound_target(self):
        request = valid_request()
        request["operation"] = "discover"
        request["target"] = {"pluginId": None, "packageRef": None, "expectedVersion": None}
        request["requestDigest"] = MODULE.canonical_digest(request, "requestDigest")
        self.assertEqual(MODULE.check_request(request), [])

    def test_non_discovery_requires_exact_target(self):
        request = valid_request()
        request["target"]["packageRef"] = None
        request["requestDigest"] = MODULE.canonical_digest(request, "requestDigest")
        self.assertIn("request_target_required", MODULE.check_request(request))

    def test_mandatory_failure_cannot_qualify(self):
        request = valid_request()
        decision = valid_decision(request, "sha256:" + "1" * 64)
        decision["assessment"]["rubricResults"][0]["status"] = "fail"
        decision["digest"] = MODULE.canonical_digest(decision, "digest")
        issues = MODULE.check_decision(decision, request)
        self.assertIn("decision_false_qualification", issues)
        self.assertIn("decision_ineligible_transition", issues)

    def test_capability_identity_is_plugin_namespaced(self):
        request = valid_request()
        decision = valid_decision(request, "sha256:" + "2" * 64)
        decision["packageContract"]["capabilities"][0]["key"] = "skill:example-skill"
        decision["digest"] = MODULE.canonical_digest(decision, "digest")
        self.assertTrue(
            any(issue.startswith("decision_capability_key") for issue in MODULE.check_decision(decision, request))
        )

    def test_shared_native_ref_is_not_a_blocking_collision(self):
        request = valid_request()
        decision = valid_decision(request, "sha256:" + "4" * 64)
        decision["assessment"]["collisionFindings"] = [
            {
                "kind": "native_ref_shared",
                "identities": ["artifacts/agent-loop/work/example/loop.yaml"],
                "blocking": True,
                "disposition": "shared_reference",
                "evidenceRefs": [],
            }
        ]
        decision["assessment"]["lifecycleTransition"]["eligible"] = False
        decision["disposition"] = "hold"
        decision["digest"] = MODULE.canonical_digest(decision, "digest")
        self.assertIn(
            "decision_shared_native_ref_as_collision:0",
            MODULE.check_decision(decision, request),
        )

    def test_inventory_detects_host_name_collision_without_writing_catalog(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            plugins_root = root / "artifacts" / "plugins"
            for domain, plugin_id in (("one", "alpha"), ("two", "beta")):
                package = plugins_root / domain / plugin_id
                (package / ".codex-plugin").mkdir(parents=True)
                (package / "plugin.md").write_text(
                    f"---\nname: {plugin_id}\nversion: 1.0.0\n---\n", encoding="utf-8"
                )
                (package / ".codex-plugin" / "plugin.json").write_text(
                    json.dumps({"name": "shared-host-name", "version": "1.0.0"}), encoding="utf-8"
                )
                descriptor = {
                    "id": f"{domain}/{plugin_id}",
                    "version": "1.0.0",
                    "ownerRef": MODULE.MANAGEMENT_LOOP_REF,
                    "discovery": {"frontMatterRef": f"artifacts/plugins/{domain}/{plugin_id}/plugin.md"},
                    "capabilities": {"skills": [], "tools": [], "mcpServers": [], "apps": []},
                    "hostProjections": [
                        {
                            "host": "codex",
                            "manifestRef": f"artifacts/plugins/{domain}/{plugin_id}/.codex-plugin/plugin.json",
                        }
                    ],
                    "qualification": {
                        "rubricRef": f"artifacts/plugins/{domain}/{plugin_id}/plugin-use-rubric.json",
                        "operationPolicyRef": f"artifacts/plugins/{domain}/{plugin_id}/plugin-operation-policy.md",
                    },
                    "lifecycle": {
                        "policyRef": f"artifacts/plugins/{domain}/{plugin_id}/plugin-operation-policy.md"
                    },
                }
                (package / "artifact-plugin.json").write_text(json.dumps(descriptor), encoding="utf-8")
            inventory, issues = MODULE.inventory_plugins(plugins_root, root)
            self.assertEqual(len(inventory["packages"]), 2)
            self.assertTrue(any(issue.startswith("duplicate_host_package_name:") for issue in issues))
            self.assertFalse((plugins_root / "generated-plugin-catalog.json").exists())

    def test_changed_decision_invalidates_digest(self):
        request = valid_request()
        decision = valid_decision(request, "sha256:" + "3" * 64)
        decision["limitations"].append("changed")
        self.assertIn("decision_digest", MODULE.check_decision(decision, request))


if __name__ == "__main__":
    unittest.main()
