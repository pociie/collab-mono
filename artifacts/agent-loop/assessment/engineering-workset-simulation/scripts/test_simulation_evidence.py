#!/usr/bin/env python3

import copy
import importlib.util
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("simulation_evidence_checker", ROOT / "scripts" / "check_simulation_evidence.py")
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
SPEC.loader.exec_module(MODULE)

DIGEST = "sha256:" + "a" * 64
TASK_DIGEST = "sha256:" + "b" * 64


def make_valid() -> dict:
    value = {
        "kind": "engineering-workset-simulation-evidence/v1",
        "schemaVersion": 1,
        "evidenceId": "simulation:test-run",
        "status": "passed",
        "authorityEffect": "none",
        "scope": {
            "objectiveRevision": "revision-1",
            "requestDigest": DIGEST,
            "providerClass": "harbor",
            "adapterRef": "artifacts/agent-loop/assessment/engineering-workset-simulation/adapters/harbor",
            "sourceRevision": "source-revision-1",
            "sourceDigest": DIGEST,
            "verifierDigest": DIGEST,
            "rubricRefs": ["artifact:rubric:engineering-workset/v1"],
        },
        "workingMemory": {
            "bindingRef": "memory:simulation/test-run/binding",
            "namespaceRef": ".collab/memory/simulation/test-run",
            "sessionCursor": "memory:simulation/test-run/cursor-1",
            "checkpointRefs": ["memory:simulation/test-run/checkpoint-1"],
            "retention": "retain through independent assessment and resource settlement",
            "invalidation": ["objective, population, provider, platform, verifier, rubric, or settlement change"],
            "digest": DIGEST,
        },
        "provider": {
            "qualificationRef": "memory:simulation/provider-qualification",
            "qualificationDigest": DIGEST,
            "state": "qualified",
            "limitations": [],
        },
        "population": {
            "selectionRule": "frozen complete population",
            "taskCount": 1,
            "taskDigests": [TASK_DIGEST],
            "exclusions": [],
        },
        "environment": {
            "platformRef": "platform:linux-amd64",
            "environmentDigest": DIGEST,
            "compatibilityState": "qualified",
            "limitations": [],
        },
        "oracle": {
            "state": "passed",
            "taskResults": [{
                "taskId": "task:one",
                "taskDigest": TASK_DIGEST,
                "status": "passed",
                "reward": 1,
                "evidenceRefs": ["memory:simulation/oracle/task-one"],
                "failureRefs": [],
            }],
        },
        "arms": [{
            "id": "arm:luna-medium",
            "modelRef": "model:gpt-5.6-luna",
            "requestedReasoningEffort": "medium",
            "allowedReasoningEfforts": ["low", "medium", "high"],
            "reasoningProfileRef": "artifact:reasoning-profile:balanced/v1",
            "instructionProfileRef": "artifact:instruction:artifact-guided/v1",
            "artifactProjectionDigest": DIGEST,
            "admitted": True,
        }],
        "trials": [{
            "trialId": "trial:one",
            "taskId": "task:one",
            "taskDigest": TASK_DIGEST,
            "armId": "arm:luna-medium",
            "state": "passed",
            "reasoningObservation": {
                "requestedEffort": "medium",
                "effectiveEffort": "medium",
                "status": "compatible",
                "evidenceRefs": ["memory:simulation/trials/trial-one/reasoning"],
                "limitationCodes": [],
            },
            "usage": {
                "status": "observed",
                "inputTokens": 1200,
                "cachedInputTokens": 800,
                "outputTokens": 300,
                "cost": {"currency": "USD", "value": 0.002},
                "elapsedMs": 1500,
                "evidenceRefs": ["memory:simulation/trials/trial-one/usage"],
                "limitationCodes": [],
            },
            "benchmarkOutcome": {"verifierState": "passed", "reward": 1},
            "artifactObservationRef": "memory:simulation/observations/trial-one",
            "evidenceRefs": ["memory:simulation/trials/trial-one"],
        }],
        "outcomes": {
            "benchmarkEligibility": True,
            "architectureInterpretationEligibility": True,
            "eligibleTrialIds": ["trial:one"],
            "disqualifications": [],
        },
        "failures": [],
        "privacy": {
            "metadataOnly": True,
            "prohibitedContentAbsent": True,
            "runtimePrivateRootRef": ".collab/memory/simulation/test-run",
            "contentEvidenceRefs": [],
        },
        "settlement": {
            "state": "complete",
            "resources": [{
                "resourceClass": "container",
                "resourceRefDigest": DIGEST,
                "state": "deleted",
                "evidenceRefs": ["memory:simulation/settlement/container"],
            }],
            "reconciliationRef": "memory:simulation/settlement/reconciliation",
        },
        "sourceRefs": ["source:public-workset/revision-1"],
        "createdAt": "2026-08-27T00:00:00Z",
        "digest": DIGEST,
    }
    value["digest"] = MODULE.compute_evidence_digest(value)
    return value


class SimulationEvidenceTest(unittest.TestCase):
    def test_qualified_evidence_passes(self):
        result = MODULE.validate(make_valid())
        self.assertTrue(result["benchmarkEligibility"])
        self.assertTrue(result["architectureInterpretationEligibility"])

    def test_oracle_failure_blocks_model_arms(self):
        value = make_valid()
        value["oracle"]["state"] = "failed"
        value["oracle"]["taskResults"][0]["status"] = "failed"
        with self.assertRaisesRegex(ValueError, "cannot be admitted"):
            MODULE.validate(value)

    def test_platform_failure_can_be_retained_without_model_trials(self):
        value = make_valid()
        value["status"] = "failed"
        value["environment"]["compatibilityState"] = "failed"
        value["environment"]["limitations"] = ["required image is unavailable on the current host architecture"]
        value["oracle"] = {"state": "not_run", "taskResults": []}
        value["arms"][0]["admitted"] = False
        value["trials"] = []
        value["outcomes"] = {
            "benchmarkEligibility": False,
            "architectureInterpretationEligibility": False,
            "eligibleTrialIds": [],
            "disqualifications": ["platform qualification failed"],
        }
        value["failures"] = [{
            "id": "failure:platform-image",
            "class": "platform",
            "code": "platform:image-unavailable",
            "subjectRef": "platform:darwin-arm64",
            "evidenceRefs": ["memory:simulation/platform/image-resolution"],
            "blocking": True,
            "eligibilityImpact": "both",
        }]
        value["digest"] = MODULE.compute_evidence_digest(value)
        result = MODULE.validate(value)
        self.assertEqual(result["failureClasses"], ["platform"])
        self.assertFalse(result["benchmarkEligibility"])

    def test_benchmark_reward_does_not_make_architecture_evidence_eligible(self):
        value = make_valid()
        value["trials"][0]["artifactObservationRef"] = None
        value["outcomes"]["architectureInterpretationEligibility"] = True
        value["digest"] = MODULE.compute_evidence_digest(value)
        with self.assertRaisesRegex(ValueError, "Artifact observations"):
            MODULE.validate(value)

    def test_held_resource_blocks_eligibility(self):
        value = make_valid()
        value["status"] = "held"
        value["settlement"]["state"] = "held"
        value["settlement"]["resources"][0]["state"] = "held"
        value["outcomes"] = {
            "benchmarkEligibility": False,
            "architectureInterpretationEligibility": False,
            "eligibleTrialIds": [],
            "disqualifications": ["provider resource remains unsettled"],
        }
        value["failures"] = [{
            "id": "failure:settlement",
            "class": "settlement",
            "code": "settlement:resource-held",
            "subjectRef": "resource:provider-job",
            "evidenceRefs": ["memory:simulation/settlement/job"],
            "blocking": True,
            "eligibilityImpact": "both",
        }]
        value["digest"] = MODULE.compute_evidence_digest(value)
        result = MODULE.validate(value)
        self.assertEqual(result["status"], "held")

    def test_blocking_license_failure_prohibits_an_admitted_arm(self):
        value = make_valid()
        value["failures"] = [{
            "id": "failure:license",
            "class": "license",
            "code": "license:unresolved",
            "subjectRef": "source:public-workset/revision-1",
            "evidenceRefs": ["memory:simulation/license-review"],
            "blocking": True,
            "eligibilityImpact": "both",
        }]
        value["outcomes"]["benchmarkEligibility"] = False
        value["outcomes"]["architectureInterpretationEligibility"] = False
        value["outcomes"]["eligibleTrialIds"] = []
        value["outcomes"]["disqualifications"] = ["source license is unresolved"]
        value["status"] = "failed"
        value["digest"] = MODULE.compute_evidence_digest(value)
        with self.assertRaisesRegex(ValueError, "prohibits admitted model trials"):
            MODULE.validate(value)

    def test_artifact_gap_does_not_invalidate_benchmark_evidence(self):
        value = make_valid()
        value["status"] = "failed"
        value["failures"] = [{
            "id": "failure:artifact-selection",
            "class": "artifact",
            "code": "artifact:selection-gap",
            "subjectRef": "artifact:selection:trial-one",
            "evidenceRefs": ["memory:simulation/observations/trial-one"],
            "blocking": True,
            "eligibilityImpact": "architecture",
        }]
        value["outcomes"]["architectureInterpretationEligibility"] = False
        value["outcomes"]["disqualifications"] = ["Artifact-aware architecture evidence is incomplete"]
        value["digest"] = MODULE.compute_evidence_digest(value)
        result = MODULE.validate(value)
        self.assertTrue(result["benchmarkEligibility"])
        self.assertFalse(result["architectureInterpretationEligibility"])

    def test_unverified_reasoning_requires_explicit_limitation(self):
        value = make_valid()
        value["trials"][0]["reasoningObservation"] = {
            "requestedEffort": "medium",
            "effectiveEffort": None,
            "status": "unverified",
            "evidenceRefs": [],
            "limitationCodes": [],
        }
        value["digest"] = MODULE.compute_evidence_digest(value)
        with self.assertRaisesRegex(ValueError, "requires a limitation code"):
            MODULE.validate(value)

    def test_unavailable_usage_requires_null_values_and_limitation(self):
        value = make_valid()
        value["trials"][0]["usage"] = {
            "status": "unavailable",
            "inputTokens": None,
            "cachedInputTokens": None,
            "outputTokens": None,
            "cost": {"currency": None, "value": None},
            "elapsedMs": None,
            "evidenceRefs": [],
            "limitationCodes": ["provider_usage_not_reported"],
        }
        value["digest"] = MODULE.compute_evidence_digest(value)
        result = MODULE.validate(value)
        self.assertTrue(result["benchmarkEligibility"])

    def test_prohibited_prompt_is_rejected(self):
        value = make_valid()
        value["promptBody"] = "private"
        with self.assertRaisesRegex(ValueError, "prohibited portable evidence key"):
            MODULE.validate(value)

    def test_case_preserving_provider_ref_is_separate_from_portable_evidence_id(self):
        value = make_valid()
        value["sourceRefs"] = ["source:harbor/Owner/CaseSensitive-Task"]
        value["digest"] = MODULE.compute_evidence_digest(value)
        result = MODULE.validate(value)
        self.assertTrue(result["benchmarkEligibility"])

        value["evidenceId"] = "simulation:Owner/CaseSensitive-Task"
        value["digest"] = MODULE.compute_evidence_digest(value)
        with self.assertRaisesRegex(ValueError, "evidenceId is invalid"):
            MODULE.validate(value)

    def test_memory_namespace_drift_is_rejected(self):
        value = make_valid()
        value["workingMemory"]["namespaceRef"] = ".collab/memory/simulation/another-run"
        value["digest"] = MODULE.compute_evidence_digest(value)
        with self.assertRaisesRegex(ValueError, "working-memory namespace"):
            MODULE.validate(value)

    def test_digest_detects_tampering(self):
        value = make_valid()
        value["provider"]["limitations"].append("changed after publication")
        with self.assertRaisesRegex(ValueError, "canonical evidence envelope"):
            MODULE.validate(value)


if __name__ == "__main__":
    unittest.main()
