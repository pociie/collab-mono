#!/usr/bin/env python3

import copy
import importlib.util
import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location(
    "composition_operability_checker", ROOT / "scripts" / "check_composition_operability_evidence.py"
)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
SPEC.loader.exec_module(MODULE)


class CompositionOperabilityEvidenceTest(unittest.TestCase):
    def setUp(self):
        self.valid = json.loads(
            (ROOT / "examples" / "orca-parallel-operation.example.json").read_text(encoding="utf-8")
        )

    def test_valid_parallel_operation_passes(self):
        result = MODULE.validate(copy.deepcopy(self.valid))
        self.assertTrue(result["valid"])
        self.assertEqual(result["rootReward"], 1)
        self.assertEqual(result["contributorCount"], 3)

    def test_generator_validator_operation_is_representable(self):
        candidate = copy.deepcopy(self.valid)
        candidate["topology"].update(
            {
                "workflowPatternRef": "artifacts/loop-architecture/components/agentic-architecture/patterns/generator-validator/workflow-pattern.json",
                "workflowPatternId": "generator_validator",
                "coordinationPolicyRef": "artifacts/loop-architecture/components/agent-architecture-coordination/patterns/bounded-revision/coordination-policy.json",
                "agentArchitectureRef": "artifacts/agents/requirement-realization/architectures/requirement-realization.pipeline.json",
                "agentSwarmRef": "artifacts/agent-swarms/requirement-realization/functional-requirement-realization/swarm.json",
            }
        )
        candidate["digest"] = MODULE.compute_evidence_digest(candidate)
        result = MODULE.validate(candidate)
        self.assertTrue(result["valid"])
        self.assertEqual(result["rootReward"], 1)

    def test_unknown_workflow_pattern_is_rejected(self):
        candidate = copy.deepcopy(self.valid)
        candidate["topology"]["workflowPatternId"] = "custom_unbounded_pattern"
        candidate["digest"] = MODULE.compute_evidence_digest(candidate)
        with self.assertRaisesRegex(ValueError, "reusable Workflow Pattern"):
            MODULE.validate(candidate)

    def test_mandatory_failure_cannot_be_compensated(self):
        candidate = copy.deepcopy(self.valid)
        candidate["evaluation"]["dimensions"][3]["status"] = "fail"
        candidate["evaluation"]["failureClasses"] = ["ARTIFACT_COMPOSITION_GAP"]
        with self.assertRaisesRegex(ValueError, "non-compensatory"):
            MODULE.validate(candidate)

    def test_held_settlement_forces_zero_reward(self):
        candidate = copy.deepcopy(self.valid)
        candidate["contributors"][0]["settlementState"] = "held"
        candidate["settlement"]["state"] = "held"
        candidate["status"] = "held"
        candidate["evaluation"]["rootReward"] = 0
        candidate["evaluation"]["dimensions"][-1]["status"] = "fail"
        candidate["evaluation"]["failureClasses"] = ["RESOURCE_SETTLEMENT_GAP"]
        candidate["digest"] = MODULE.compute_evidence_digest(candidate)
        result = MODULE.validate(candidate)
        self.assertEqual(result["rootReward"], 0)

    def test_canonical_digest_detects_metadata_tampering(self):
        candidate = copy.deepcopy(self.valid)
        candidate["sourceRefs"].append("harbor:job:unbound-result")
        with self.assertRaisesRegex(ValueError, "canonical evidence envelope"):
            MODULE.validate(candidate)

    def test_unknown_metadata_key_is_rejected(self):
        candidate = copy.deepcopy(self.valid)
        candidate["unscopedObservation"] = "opaque"
        with self.assertRaisesRegex(ValueError, "unknown keys"):
            MODULE.validate(candidate)

    def test_absolute_local_path_is_rejected(self):
        candidate = copy.deepcopy(self.valid)
        candidate["sourceRefs"][0] = "/Users/example/private/run.json"
        with self.assertRaisesRegex(ValueError, "absolute local path"):
            MODULE.validate(candidate)

    def test_prompt_body_field_is_rejected(self):
        candidate = copy.deepcopy(self.valid)
        candidate["promptBody"] = "private"
        with self.assertRaisesRegex(ValueError, "prohibited tracked evidence key"):
            MODULE.validate(candidate)

    def test_duplicate_dispatch_is_rejected(self):
        candidate = copy.deepcopy(self.valid)
        candidate["contributors"][1]["dispatchRef"] = candidate["contributors"][0]["dispatchRef"]
        with self.assertRaisesRegex(ValueError, "must be unique"):
            MODULE.validate(candidate)


if __name__ == "__main__":
    unittest.main()
