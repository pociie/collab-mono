#!/usr/bin/env python3

from __future__ import annotations

import copy
import importlib.util
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("simulation_request_checker", ROOT / "scripts/check_simulation_request.py")
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
SPEC.loader.exec_module(MODULE)

DIGEST = "sha256:" + "a" * 64


def make_valid() -> dict:
    value = {
        "kind": "engineering-workset-simulation-request/v1",
        "schemaVersion": 1,
        "status": "frozen",
        "authorityEffect": "none",
        "objectiveRevision": "workset-evaluation/r1",
        "provider": {
            "class": "harbor",
            "adapterRef": "artifacts/agent-loop/assessment/engineering-workset-simulation/adapters/harbor",
            "qualificationRef": "memory:qualification:harbor-0.22.0",
            "version": "0.22.0",
            "digest": DIGEST,
        },
        "source": {
            "datasetRef": "harbor-hub:swe-bench/swe-bench-verified",
            "datasetRevision": "sha256:" + "b" * 64,
            "datasetDigest": "sha256:" + "c" * 64,
        },
        "license": {"qualificationRef": "source:license-review", "state": "qualified", "limitations": []},
        "population": {
            "selectionRule": "two predeclared tasks",
            "frozenBeforeOutcome": True,
            "tasks": [
                {"taskId": "django-15098", "providerTaskRef": "swe-bench/django__django-15098", "taskDigest": "sha256:" + "d" * 64}
            ],
        },
        "environment": {
            "hostPlatformRef": "platform:darwin-arm64",
            "targetPlatformRef": "platform:linux-amd64",
            "environmentDigest": "sha256:" + "e" * 64,
            "emulationPolicy": "qualified_emulation",
        },
        "verifier": {"oracleRequired": True, "verifierRef": "provider:swe-bench-verifier", "verifierDigest": "sha256:" + "f" * 64},
        "arms": [
            {
                "id": "baseline-low",
                "armType": "artifact_blind",
                "modelRef": "model:gpt-5.6-luna",
                "requestedReasoningEffort": "low",
                "allowedReasoningEfforts": ["low", "medium"],
                "reasoningProfileRef": "artifact:reasoning-profile:economy/v1",
                "instructionProfileRef": "memory:instruction:baseline-low",
                "artifactProjectionDigest": "sha256:" + "1" * 64,
            },
            {
                "id": "artifact-aware-low",
                "armType": "artifact_aware",
                "modelRef": "model:gpt-5.6-luna",
                "requestedReasoningEffort": "low",
                "allowedReasoningEfforts": ["low", "medium"],
                "reasoningProfileRef": "artifact:reasoning-profile:economy/v1",
                "instructionProfileRef": "memory:instruction:artifact-aware-low",
                "artifactProjectionDigest": "sha256:" + "1" * 64,
            },
        ],
        "budget": {"maxTrials": 2, "maxAttempts": 1, "maxConcurrent": 1},
        "privacy": {
            "runtimePrivateRootRef": ".collab/memory/workset-evaluation/r1",
            "workingMemoryBindingRef": "memory:workset-evaluation:r1:binding",
            "prohibitedContent": [
                "raw_prompt", "transcript", "private_reasoning", "credential",
                "secret", "runtime_handle", "hidden_oracle_body",
            ],
        },
        "digest": DIGEST,
    }
    value["digest"] = MODULE.canonical_digest(value)
    return value


class SimulationRequestTest(unittest.TestCase):
    def test_accepts_frozen_cross_platform_request(self):
        result = MODULE.validate(make_valid())
        self.assertEqual(result["taskCount"], 1)
        self.assertEqual(result["armCount"], 2)

    def test_rejects_mutable_latest_source_revision(self):
        value = make_valid()
        value["source"]["datasetRevision"] = "latest"
        value["digest"] = MODULE.canonical_digest(value)
        with self.assertRaisesRegex(ValueError, "datasetRevision must be sha256"):
            MODULE.validate(value)

    def test_rejects_implicit_cross_platform_execution(self):
        value = make_valid()
        value["environment"]["emulationPolicy"] = "native"
        value["digest"] = MODULE.canonical_digest(value)
        with self.assertRaisesRegex(ValueError, "qualified or prohibited"):
            MODULE.validate(value)

    def test_rejects_provider_task_ref_collision(self):
        value = make_valid()
        duplicate = copy.deepcopy(value["population"]["tasks"][0])
        duplicate["taskId"] = "second-task"
        duplicate["taskDigest"] = "sha256:" + "2" * 64
        value["population"]["tasks"].append(duplicate)
        value["budget"]["maxTrials"] = 4
        value["digest"] = MODULE.canonical_digest(value)
        with self.assertRaisesRegex(ValueError, "provider task refs must be unique"):
            MODULE.validate(value)

    def test_rejects_under_budgeted_task_arm_matrix(self):
        value = make_valid()
        value["budget"]["maxTrials"] = 1
        value["digest"] = MODULE.canonical_digest(value)
        with self.assertRaisesRegex(ValueError, "cannot cover"):
            MODULE.validate(value)

    def test_digest_detects_request_drift(self):
        value = make_valid()
        value["provider"]["version"] = "changed"
        with self.assertRaisesRegex(ValueError, "digest does not match"):
            MODULE.validate(value)


if __name__ == "__main__":
    unittest.main()
