#!/usr/bin/env python3

import copy
import importlib.util
import json
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("check_workflow_pattern_observation.py")
SPEC = importlib.util.spec_from_file_location("workflow_pattern_observation", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
ROOT = Path(__file__).resolve().parents[1]
EXAMPLE = ROOT / "examples/workflow-pattern-observation.example.json"


class WorkflowPatternObservationTest(unittest.TestCase):
    def packet(self):
        return json.loads(EXAMPLE.read_text(encoding="utf-8"))

    def messages(self, packet):
        return [message for _, message in MODULE.check(packet)]

    def execution(self, packet):
        return packet["patternExecutions"][0]

    def test_example_is_clean(self):
        self.assertEqual([], MODULE.check(self.packet()))

    def test_dynamic_pattern_bindings_can_be_valid(self):
        bindings = {
            "expert_pool": {
                "candidates": [
                    {"candidateRef": "candidate:a", "capabilityRef": "capability:a"},
                    {"candidateRef": "candidate:b", "capabilityRef": "capability:b"},
                ],
                "selectedCandidateRef": "candidate:a",
                "rejectedCandidateRefs": ["candidate:b"],
                "routeReasonCodes": ["capability_match"],
            },
            "supervisor": {
                "dynamicAssignment": True,
                "workerCap": 2,
                "assignmentRefs": ["assignment:a", "assignment:b"],
                "interruptionPolicyRef": "policy:interrupt",
                "aggregationRef": "artifact:aggregation",
                "finalOwnerRef": "owner:integration",
            },
            "hierarchical_delegation": {
                "levels": [
                    {
                        "level": 1,
                        "ownerRef": "owner:root",
                        "boundaryRefs": ["boundary:root"],
                        "synthesisRef": "artifact:root-synthesis",
                    },
                    {
                        "level": 2,
                        "ownerRef": "owner:area",
                        "boundaryRefs": ["boundary:area"],
                        "synthesisRef": "artifact:area-synthesis",
                    },
                ],
                "escalationRef": "policy:escalation",
                "finalSynthesisRef": "artifact:final-synthesis",
            },
        }
        for pattern, binding in bindings.items():
            with self.subTest(pattern=pattern):
                packet = self.packet()
                execution = self.execution(packet)
                execution["primaryPattern"] = pattern
                execution["nestedPatterns"] = []
                execution["bindings"] = {pattern: copy.deepcopy(binding)}
                self.assertEqual([], MODULE.check(packet))

    def test_completion_requires_activation(self):
        packet = self.packet()
        self.execution(packet)["states"]["activation"] = "not_activated"
        self.assertTrue(any("completed pattern must be activated" in item for item in self.messages(packet)))

    def test_acceptance_requires_validation_evidence(self):
        packet = self.packet()
        self.execution(packet)["contracts"]["validationRefs"] = []
        self.assertTrue(any("accepted outcome requires validationRefs" in item for item in self.messages(packet)))

    def test_rejected_completion_delivery_requires_reconciliation(self):
        packet = self.packet()
        handoff = self.execution(packet)["handoffs"][0]
        handoff["sendOutcome"] = "rejected"
        handoff["reconciliationOutcome"] = "not_reconciled"
        self.assertTrue(any("cannot support completion" in item for item in self.messages(packet)))

    def test_convergence_requires_terminal_projection(self):
        packet = self.packet()
        self.execution(packet)["projections"]["worktree"]["stateClass"] = "nonterminal"
        self.assertTrue(any("terminal worktree projection" in item for item in self.messages(packet)))

    def test_exact_usage_requires_full_join_chain(self):
        packet = self.packet()
        usage = self.execution(packet)["usage"]
        usage["attributionState"] = "exact"
        usage["totalTokens"] = 100
        usage["attributableTokens"] = 100
        self.assertTrue(any("exact usage attribution requires exact joins" in item for item in self.messages(packet)))

    def test_partial_usage_rejects_attributable_tokens(self):
        packet = self.packet()
        self.execution(packet)["usage"]["attributableTokens"] = 100
        self.assertTrue(any("must not emit attributableTokens" in item for item in self.messages(packet)))

    def test_exact_research_provenance_join_is_accepted(self):
        packet = self.packet()
        execution = self.execution(packet)
        research = {
            "researchPacketRef": "research-packet:artifact-domain:r1",
            "researchPacketDigest": "sha256:" + "1" * 64,
            "workApplicationRef": "work-application:artifact-domain:r1",
            "workApplicationDigest": "sha256:" + "2" * 64,
            "workflowProjectionRef": "workflow-projection:artifact-domain:r1",
            "workflowProjectionDigest": "sha256:" + "3" * 64,
            "workflowCandidateRef": "workflow-candidate:artifact-domain:r1",
            "workflowCandidateDigest": "sha256:" + "4" * 64,
            "researchJoin": {
                "status": "exact",
                "matchedCount": 1,
                "eligibleCount": 1,
                "sourceRefs": ["join:research-workflow:r1"],
            },
        }
        execution["researchProvenance"] = research
        execution["selection"]["evidenceRefs"].extend(
            [
                research["researchPacketRef"],
                research["workApplicationRef"],
                research["workflowProjectionRef"],
            ]
        )
        self.assertEqual([], MODULE.check(packet))

    def test_accepted_research_outcome_rejects_partial_join(self):
        packet = self.packet()
        execution = self.execution(packet)
        execution["researchProvenance"] = {
            "researchPacketRef": "research-packet:artifact-domain:r1",
            "researchPacketDigest": "sha256:" + "1" * 64,
            "workApplicationRef": "work-application:artifact-domain:r1",
            "workApplicationDigest": "sha256:" + "2" * 64,
            "workflowProjectionRef": "workflow-projection:artifact-domain:r1",
            "workflowProjectionDigest": "sha256:" + "3" * 64,
            "workflowCandidateRef": "workflow-candidate:artifact-domain:r1",
            "workflowCandidateDigest": "sha256:" + "4" * 64,
            "researchJoin": {
                "status": "partial",
                "matchedCount": 0,
                "eligibleCount": 1,
                "sourceRefs": ["join-gap:research-workflow:r1"],
            },
        }
        execution["selection"]["evidenceRefs"].extend(
            [
                "research-packet:artifact-domain:r1",
                "work-application:artifact-domain:r1",
                "workflow-projection:artifact-domain:r1",
            ]
        )
        self.assertTrue(
            any("accepted research-derived outcome requires exact research join" in item for item in self.messages(packet))
        )

    def test_research_provenance_must_be_selection_evidence(self):
        packet = self.packet()
        execution = self.execution(packet)
        execution["researchProvenance"] = {
            "researchPacketRef": "research-packet:artifact-domain:r1",
            "researchPacketDigest": "sha256:" + "1" * 64,
            "workApplicationRef": "work-application:artifact-domain:r1",
            "workApplicationDigest": "sha256:" + "2" * 64,
            "workflowProjectionRef": "workflow-projection:artifact-domain:r1",
            "workflowProjectionDigest": "sha256:" + "3" * 64,
            "workflowCandidateRef": "workflow-candidate:artifact-domain:r1",
            "workflowCandidateDigest": "sha256:" + "4" * 64,
            "researchJoin": {
                "status": "exact",
                "matchedCount": 1,
                "eligibleCount": 1,
                "sourceRefs": ["join:research-workflow:r1"],
            },
        }
        self.assertTrue(any("missing research provenance refs" in item for item in self.messages(packet)))

    def test_incomplete_research_provenance_is_rejected_without_checker_failure(self):
        packet = self.packet()
        self.execution(packet)["researchProvenance"] = {
            "researchPacketRef": "research-packet:artifact-domain:r1",
            "researchPacketDigest": "not-a-digest",
        }
        messages = self.messages(packet)
        self.assertTrue(any("workApplicationRef is required" in item for item in messages))
        self.assertTrue(any("must be a canonical SHA-256 digest" in item for item in messages))
        self.assertTrue(any("researchJoin must be an object" in item for item in messages))

    def test_pipeline_requires_output_to_input_edge(self):
        packet = self.packet()
        stages = self.execution(packet)["bindings"]["pipeline"]["stages"]
        stages[1]["inputRefs"] = ["artifact:unrelated"]
        self.assertTrue(any("must consume a previous-stage output" in item for item in self.messages(packet)))

    def test_expert_pool_requires_candidates_and_rejections(self):
        packet = self.packet()
        execution = self.execution(packet)
        execution["primaryPattern"] = "expert_pool"
        execution["nestedPatterns"] = []
        execution["bindings"] = {
            "expert_pool": {
                "candidates": [
                    {"candidateRef": "candidate:a", "capabilityRef": "capability:a"},
                    {"candidateRef": "candidate:b", "capabilityRef": "capability:b"},
                ],
                "selectedCandidateRef": "candidate:a",
                "rejectedCandidateRefs": [],
                "routeReasonCodes": ["capability_match"],
            }
        }
        self.assertTrue(any("every non-selected candidate" in item for item in self.messages(packet)))

    def test_supervisor_requires_dynamic_assignment(self):
        packet = self.packet()
        execution = self.execution(packet)
        execution["primaryPattern"] = "supervisor"
        execution["nestedPatterns"] = []
        execution["bindings"] = {
            "supervisor": {
                "dynamicAssignment": False,
                "workerCap": 2,
                "assignmentRefs": ["assignment:a"],
                "interruptionPolicyRef": "policy:interrupt",
                "aggregationRef": "artifact:aggregation",
                "finalOwnerRef": "owner:integration",
            }
        }
        self.assertTrue(any("dynamicAssignment must be true" in item for item in self.messages(packet)))

    def test_hierarchy_requires_local_synthesis(self):
        packet = self.packet()
        execution = self.execution(packet)
        execution["primaryPattern"] = "hierarchical_delegation"
        execution["nestedPatterns"] = []
        execution["bindings"] = {
            "hierarchical_delegation": {
                "levels": [
                    {
                        "level": 1,
                        "ownerRef": "owner:root",
                        "boundaryRefs": ["boundary:root"],
                        "synthesisRef": "artifact:root-synthesis",
                    },
                    {
                        "level": 2,
                        "ownerRef": "owner:area",
                        "boundaryRefs": ["boundary:area"],
                    },
                ],
                "escalationRef": "policy:escalation",
                "finalSynthesisRef": "artifact:final-synthesis",
            }
        }
        self.assertTrue(any("synthesisRef is required" in item for item in self.messages(packet)))

    def test_sensitive_content_is_rejected(self):
        packet = self.packet()
        packet["rawPrompt"] = "not allowed"
        self.assertTrue(any("forbidden sensitive field" in item for item in self.messages(packet)))

    def test_duplicate_primary_and_nested_pattern_is_rejected(self):
        packet = self.packet()
        self.execution(packet)["nestedPatterns"].append("pipeline")
        self.assertTrue(any("primary must not be nested" in item for item in self.messages(packet)))


if __name__ == "__main__":
    unittest.main()
