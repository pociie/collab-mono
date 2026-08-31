#!/usr/bin/env python3
"""Tests for the Harbor-adapter Artifact-aware observation checker."""

from __future__ import annotations

import importlib.util
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("check_artifact_aware_trial_observation.py")
SPEC = importlib.util.spec_from_file_location("check_artifact_aware_trial_observation", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def valid_observation() -> dict[str, object]:
    return {
        "kind": "artifact-aware-harbor-trial-observation/v2",
        "route": {
            "status": "selected",
            "selectedMode": "single_task",
            "reasonSummary": "One bounded solver output.",
        },
        "topology": {"selected": "single_agent", "reasonSummary": "No independent work warrants a swarm."},
        "consideredArtifacts": [{
            "sourceRef": "artifacts/agents/engineering/agents/bounded-source-implementer.yaml",
            "disposition": "selected",
            "reasonSummary": "The task is a bounded source implementation.",
        }],
        "workflowSummary": ["Inspect requirements.", "Implement solver.", "Run validation."],
        "validationSummary": ["The hidden verifier remains authoritative."],
        "authorityEffect": "none",
    }


def valid_v3_observation() -> dict[str, object]:
    return {
        "kind": "artifact-aware-harbor-trial-observation/v3",
        "route": {
            "status": "selected",
            "initialMode": "single_task",
            "effectiveMode": "single_task",
            "reasonSummary": "One bounded source change with independent validation obligations.",
            "transitionDecisionDigest": None,
        },
        "subjectExecutionShape": {
            "currentRequirement": "none",
            "effectiveRequirement": "architecture_only",
            "architectureRef": "artifacts/agents/requirement-realization/architectures/requirement-realization.pipeline.json",
            "swarmRef": None,
            "reasonSummary": "Stable implementer and validator responsibilities are required without dynamic membership.",
            "transitionDecisionDigest": "sha256:" + "1" * 64,
        },
        "responsibilities": [
            {
                "responsibilityClass": "domain_lead",
                "ownerFamily": "agent",
                "disposition": "required",
                "sourceRef": "artifacts/agents/engineering/agents/bounded-source-implementer.yaml",
                "reasonSummary": "The bounded source implementer owns the change.",
            },
            {
                "responsibilityClass": "validator",
                "ownerFamily": "agent",
                "disposition": "required",
                "sourceRef": "artifacts/agents/engineering/agents/quality-reviewer.yaml",
                "reasonSummary": "Validation remains separate from implementation ownership.",
            },
        ],
        "consideredArtifacts": [
            {
                "sourceRef": "artifacts/agents/engineering/agents/bounded-source-implementer.yaml",
                "disposition": "selected",
                "reasonSummary": "The task is a bounded source implementation.",
            },
            {
                "sourceRef": "artifacts/agents/engineering/agents/quality-reviewer.yaml",
                "disposition": "selected",
                "reasonSummary": "The task has an independent validation obligation.",
            },
        ],
        "workflowSummary": ["Inspect requirements.", "Implement the change.", "Run focused and regression validation."],
        "validationSummary": ["The separate hidden verifier remains authoritative."],
        "authorityEffect": "none",
    }


def valid_v4_observation(*, operated: bool = True) -> dict[str, object]:
    value = valid_v3_observation()
    value["kind"] = "artifact-aware-harbor-trial-observation/v4"
    value["reasoningControl"] = {
        "status": "compliant",
        "requestedEffort": "medium",
        "effectiveEffort": "medium",
        "allowedEfforts": ["medium", "high"],
        "sourceRefs": [
            "artifacts/agents/engineering/agents/bounded-source-implementer.yaml",
            "artifacts/agents/engineering/agents/quality-reviewer.yaml",
        ],
        "reasonSummary": "The configured effort is inside both selected Agent profiles' envelopes.",
    }
    event_digest = "sha256:" + "2" * 64
    responsibility_digest = "sha256:" + "3" * 64
    value["subjectExecutionShape"]["architectureOperation"] = {  # type: ignore[index]
        "status": "operated" if operated else "not_operated",
        "eventDigests": [event_digest] if operated else [],
        "reasonSummary": "The implementer and validator operations are trajectory-evidenced." if operated else "Only the static Architecture descriptor was selected.",
    }
    value["subjectExecutionShape"]["swarmOperation"] = {  # type: ignore[index]
        "status": "not_required",
        "eventDigests": [],
        "reasonSummary": "No Agent Swarm was selected for this bounded task.",
    }
    for item in value["responsibilities"]:  # type: ignore[union-attr]
        item["operationStatus"] = "operated" if operated else "not_operated"
        item["operationEvidenceDigests"] = [responsibility_digest] if operated else []
    return value


class CheckArtifactAwareTrialObservationTest(unittest.TestCase):
    def test_accepts_structurally_valid_observation(self) -> None:
        self.assertEqual(MODULE.check(valid_observation()), [])

    def test_rejects_no_selected_artifact(self) -> None:
        value = valid_observation()
        value["consideredArtifacts"][0]["disposition"] = "rejected"  # type: ignore[index]
        self.assertIn("selected_artifact_required", MODULE.check(value))

    def test_rejects_authority_claim(self) -> None:
        value = valid_observation()
        value["authorityEffect"] = "accept"
        self.assertIn("authority_effect_must_be_none", MODULE.check(value))

    def test_rejects_duplicate_artifact_refs(self) -> None:
        value = valid_observation()
        value["consideredArtifacts"].append(dict(value["consideredArtifacts"][0]))  # type: ignore[union-attr,index]
        self.assertIn("considered_artifact_ref_invalid:1", MODULE.check(value))

    def test_accepts_session_control_as_the_sixth_mode(self) -> None:
        value = valid_observation()
        value["route"] = {
            "status": "selected",
            "selectedMode": "session_control",
            "reasonSummary": "The request changes session state only.",
        }
        self.assertEqual(MODULE.check(value), [])

    def test_preserves_require_context_as_status_not_mode(self) -> None:
        value = valid_observation()
        value["route"] = {
            "status": "require_context",
            "selectedMode": None,
            "reasonSummary": "A mandatory chronology fact is missing.",
        }
        self.assertEqual(MODULE.check(value), [])

    def test_rejects_require_context_as_selected_mode(self) -> None:
        value = valid_observation()
        value["route"] = {
            "status": "selected",
            "selectedMode": "require_context",
            "reasonSummary": "Invalidly represented disposition.",
        }
        self.assertIn("route_selected_mode_invalid", MODULE.check(value))

    def test_rejects_mode_when_route_is_unresolved(self) -> None:
        value = valid_observation()
        value["route"] = {
            "status": "require_context",
            "selectedMode": "single_task",
            "reasonSummary": "The route is not selected.",
        }
        self.assertIn("route_unresolved_mode_must_be_null", MODULE.check(value))

    def test_accepts_responsibility_separated_v3_observation(self) -> None:
        self.assertEqual(MODULE.check(valid_v3_observation()), [])

    def test_v3_requires_validator_for_material_execution(self) -> None:
        value = valid_v3_observation()
        value["responsibilities"] = value["responsibilities"][:1]  # type: ignore[index]
        self.assertIn("validator_responsibility_required", MODULE.check(value))

    def test_v3_rejects_swarm_ref_for_architecture_only(self) -> None:
        value = valid_v3_observation()
        value["subjectExecutionShape"]["swarmRef"] = "artifacts/agent-swarms/example/swarm.json"  # type: ignore[index]
        self.assertIn("architecture_only_refs_invalid", MODULE.check(value))

    def test_v3_requires_orchestration_for_swarm_investigation(self) -> None:
        value = valid_v3_observation()
        value["route"]["initialMode"] = "investigation"  # type: ignore[index]
        value["route"]["effectiveMode"] = "investigation"  # type: ignore[index]
        value["subjectExecutionShape"] = {  # type: ignore[index]
            "currentRequirement": "architecture_and_swarm",
            "effectiveRequirement": "architecture_and_swarm",
            "architectureRef": "artifacts/agents/research/architectures/component-algorithm-research.pipeline.json",
            "swarmRef": "artifacts/agent-swarms/research/component-algorithm-research/swarm.json",
            "reasonSummary": "Invalid direct investigation Swarm selection.",
            "transitionDecisionDigest": None,
        }
        self.assertIn("investigation_swarm_requires_orchestration_promotion", MODULE.check(value))

    def test_v3_rejects_private_runtime_fields(self) -> None:
        value = valid_v3_observation()
        value["responsibilities"][0]["privateReasoning"] = "hidden"  # type: ignore[index]
        self.assertIn("private_or_runtime_content_forbidden", MODULE.check(value))

    def test_accepts_operation_evidenced_v4_observation(self) -> None:
        value = valid_v4_observation()
        self.assertEqual(MODULE.check(value), [])
        self.assertEqual(MODULE.operation_disposition(value), "complete")

    def test_accepts_selected_but_not_operated_v4_as_negative_evidence(self) -> None:
        value = valid_v4_observation(operated=False)
        self.assertEqual(MODULE.check(value), [])
        self.assertEqual(MODULE.operation_disposition(value), "incomplete")

    def test_v4_rejects_operation_claim_without_event_digest(self) -> None:
        value = valid_v4_observation()
        value["subjectExecutionShape"]["architectureOperation"]["eventDigests"] = []  # type: ignore[index]
        self.assertIn("architecture_operation_operation_evidence_required", MODULE.check(value))

    def test_v4_rejects_architecture_operation_when_validator_did_not_operate(self) -> None:
        value = valid_v4_observation()
        value["responsibilities"][1]["operationStatus"] = "not_operated"  # type: ignore[index]
        value["responsibilities"][1]["operationEvidenceDigests"] = []  # type: ignore[index]
        self.assertIn(
            "architecture_operated_requires_all_required_responsibilities_operated",
            MODULE.check(value),
        )

    def test_v4_rejects_operation_evidence_for_not_operated_responsibility(self) -> None:
        value = valid_v4_observation(operated=False)
        value["responsibilities"][0]["operationEvidenceDigests"] = ["sha256:" + "4" * 64]  # type: ignore[index]
        self.assertIn("responsibility_non_operation_evidence_forbidden:0", MODULE.check(value))

    def test_v4_accepts_explicit_reasoning_promotion(self) -> None:
        value = valid_v4_observation(operated=False)
        value["reasoningControl"].update({  # type: ignore[union-attr]
            "status": "promoted",
            "requestedEffort": "low",
            "effectiveEffort": "medium",
        })
        self.assertEqual(MODULE.check(value), [])

    def test_v4_rejects_compliant_effort_outside_agent_envelope(self) -> None:
        value = valid_v4_observation(operated=False)
        value["reasoningControl"].update({  # type: ignore[union-attr]
            "requestedEffort": "low",
            "effectiveEffort": "low",
        })
        self.assertIn("reasoning_effective_effort_outside_allowed_envelope", MODULE.check(value))


if __name__ == "__main__":
    unittest.main()
