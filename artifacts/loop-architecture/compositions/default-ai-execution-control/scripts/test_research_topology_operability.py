#!/usr/bin/env python3
"""Composition-level proof for the injected research Architecture and Swarm.

This test deliberately crosses Component algorithm boundaries. Unit tests prove
each algorithm in isolation; this proof verifies that the default Composition
can pass one exact reusable fan-out/fan-in topology through qualification,
Swarm extraction, pair selection, coordination planning, bounded agreement,
closure, and Workflow frontier convergence without provider state.
"""

from __future__ import annotations

import importlib.util
import hashlib
import json
import unittest
from pathlib import Path


REPOSITORY = Path(__file__).resolve().parents[5]

PATTERN_REF = "artifacts/loop-architecture/components/agentic-architecture/patterns/fan-out-fan-in/workflow-pattern.json"
POLICY_REF = "artifacts/loop-architecture/components/agent-architecture-coordination/patterns/independent-fan-in/coordination-policy.json"
ARCHITECTURE_REF = "artifacts/agents/research/architectures/component-algorithm-research.pipeline.json"
SWARM_REF = "artifacts/agent-swarms/research/component-algorithm-research/swarm.json"
WORKFLOW_REF = "artifacts/workflows/loop-assurance/memory-backed-composition-operability/workflow.json"


def _load_json(ref: str):
    return json.loads((REPOSITORY / ref).read_text(encoding="utf-8"))


def _sha256(value) -> str:
    canonical = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def _load_resolver(ref: str):
    path = REPOSITORY / ref
    name = "resolver_" + path.parent.name.replace("-", "_")
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(module)
    return module.resolve


QUALIFY = _load_resolver(
    "artifacts/loop-architecture/components/agentic-architecture/algorithms/workflow-pattern-qualification/implementation.py"
)
EXTRACT = _load_resolver(
    "artifacts/loop-architecture/components/agent-execution-topology-selection/algorithms/reusable-agent-swarm-extraction/implementation.py"
)
SELECT = _load_resolver(
    "artifacts/loop-architecture/components/agent-execution-topology-selection/algorithms/agent-execution-topology-selection/implementation.py"
)
PLAN = _load_resolver(
    "artifacts/loop-architecture/components/agent-architecture-coordination/algorithms/coordination-plan-resolution/implementation.py"
)
AGREE = _load_resolver(
    "artifacts/loop-architecture/components/agent-architecture-coordination/algorithms/swarm-agreement-resolution/implementation.py"
)
CLOSE = _load_resolver(
    "artifacts/loop-architecture/components/agent-architecture-coordination/algorithms/coordination-closure/implementation.py"
)
FRONTIER = _load_resolver(
    "artifacts/loop-architecture/components/workflow-execution-coordination/algorithms/workflow-frontier-resolution/implementation.py"
)


def run_proof():
    pattern = _load_json(PATTERN_REF)
    policy_descriptor = _load_json(POLICY_REF)
    architecture = _load_json(ARCHITECTURE_REF)
    swarm = _load_json(SWARM_REF)
    workflow = _load_json(WORKFLOW_REF)
    revision = "composition-operability-proof/v1"

    workflow_pattern = pattern["workflow"]
    qualification = QUALIFY(
        {
            "routeRevision": revision,
            "selectedMode": "orchestration",
            "workPatternContextDecision": {
                "kind": "work-pattern-context-decision/v1",
                "requestRevision": revision,
                "selectedMode": "orchestration",
                "status": "selected",
                "workRequirements": {
                    "workflowSignals": workflow_pattern["activationEvidence"]
                },
                "blockers": [],
                "authorityEffect": "none",
            },
            "signals": workflow_pattern["activationEvidence"],
            "constraints": [],
            "candidates": [
                {
                    "patternId": workflow_pattern["patternId"],
                    "structuralCost": 2,
                    "compatibleModes": ["single_task", "loop", "orchestration"],
                    "activationEvidence": workflow_pattern["activationEvidence"],
                    "disqualifiers": workflow_pattern["disqualifiers"],
                    "coordinationPolicyRef": workflow_pattern["coordinationPolicyRef"],
                }
            ],
        }
    )

    responsibility_classes = sorted(
        {binding["responsibilityClass"] for binding in architecture["roleBindings"]}
    )
    observed_signals = sorted(
        set(architecture["selection"]["requiredSignals"])
        | set(swarm["topologyCompatibility"]["requiredSignals"])
    )
    projected_architecture = dict(architecture)
    projected_architecture["artifactRef"] = ARCHITECTURE_REF
    extraction = EXTRACT(
        {
            "requestRevision": revision,
            "selectedMode": "orchestration",
            "topologyRequirement": "architecture_and_swarm",
            "workflowPatternId": qualification["selectedPatternId"],
            "requiredResponsibilityClasses": responsibility_classes,
            "observedSignals": observed_signals,
            "constraints": [],
            "artifacts": [
                {
                    "artifactRef": SWARM_REF,
                    "swarm": swarm,
                    "architecture": projected_architecture,
                    "availability": "available",
                    "qualification": "qualified",
                    "qualificationEvidenceRefs": [
                        "composition-proof:architecture-schema",
                        "composition-proof:swarm-schema",
                    ],
                }
            ],
        }
    )

    compatibility = swarm["topologyCompatibility"]
    architecture_candidate = {
        "artifactRef": ARCHITECTURE_REF,
        "architectureId": architecture["id"],
        "primaryPattern": architecture["primaryPattern"],
        "nestedPatterns": architecture["nestedPatterns"],
        "responsibilityClasses": responsibility_classes,
        "requiredSignals": architecture["selection"]["requiredSignals"],
        "disqualifiers": architecture["selection"]["disqualifiers"],
        "compatibleModes": compatibility["compatibleModes"],
        "availability": "available",
        "structuralCost": compatibility["structuralCost"],
    }
    selection = SELECT(
        {
            "requestRevision": revision,
            "selectedMode": "orchestration",
            "targetScope": "effective_primary",
            "topologyRequirement": "architecture_and_swarm",
            "topologyRequirementDecision": {
                "kind": "execution-topology-requirement-decision/v1",
                "requestRevision": revision,
                "selectedMode": "orchestration",
                "targetScope": "effective_primary",
                "status": "selected",
                "topologyRequirement": "architecture_and_swarm",
                "routeDecisionSha256": "a" * 64,
                "requiredCapabilityClasses": [
                    "agent_architecture_operation",
                    "agent_swarm_operation",
                ],
                "reasonCodes": ["dynamic_role_population"],
                "blockers": [],
                "authorityEffect": "none",
            },
            "agenticArchitectureDecision": qualification,
            "workflowPatternId": qualification["selectedPatternId"],
            "coordinationPolicyRef": qualification["selectedCoordinationPolicyRef"],
            "requiredResponsibilityClasses": responsibility_classes,
            "observedSignals": observed_signals,
            "constraints": [],
            "operationQualification": {
                "kind": "subject-topology-operation-capability-qualification/v1",
                "requestRevision": revision,
                "adapterRef": "adapter:composition-proof-native-subject-operation",
                "adapterSha256": "c" * 64,
                "qualifiedTopologyBindings": [
                    {
                        "agentArchitectureRef": ARCHITECTURE_REF,
                        "agentSwarmRef": SWARM_REF,
                        "workflowPatternId": qualification["selectedPatternId"],
                        "coordinationPolicyRef": qualification[
                            "selectedCoordinationPolicyRef"
                        ],
                        "compatibleModes": ["orchestration"],
                        "evidenceRefs": [
                            "composition-proof:native-subject-operation-capability"
                        ],
                    }
                ],
                "authorityEffect": "none",
            },
            "architectureCandidates": [architecture_candidate],
            "swarmCandidates": extraction["swarmCandidates"],
        }
    )

    selected_role_ids = [binding["id"] for binding in architecture["roleBindings"]]
    coordination = policy_descriptor["coordination"]
    plan = PLAN(
        {
            "requestRevision": revision,
            "workflowPatternId": qualification["selectedPatternId"],
            "coordinationPolicy": {
                "artifactRef": POLICY_REF,
                "patternId": coordination["patternId"],
                "closureConditions": coordination["closureConditions"],
                "settlementRequirements": coordination["settlementRequirements"],
            },
            "topologyBinding": {
                "agentArchitectureRef": selection["selectedAgentArchitectureRef"],
                "agentSwarmRef": selection["selectedAgentSwarmRef"],
                "swarmAgentArchitectureRef": swarm["agentArchitectureRef"],
                "aggregationOwnerRoleId": architecture["aggregation"]["ownerRoleId"],
            },
            "topologySelectionDecision": selection,
            "workShape": {"independentLaneCount": 3, "sharedMutableOutput": False},
            "limits": {"maxConcurrency": 2, "maxRounds": 2, "maxDepth": 1},
            "participants": [
                {
                    "roleId": binding["id"],
                    "selected": True,
                    "qualified": True,
                    "available": True,
                    "parentRoleId": binding["parentRoleId"],
                    "responsibilityClasses": [binding["responsibilityClass"]],
                }
                for binding in architecture["roleBindings"]
            ],
            "signals": ["independent_partitions"],
        }
    )

    selected_swarm_binding = next(
        binding
        for binding in compatibility["workflowPatternBindings"]
        if binding["patternId"] == qualification["selectedPatternId"]
        and binding["coordinationPolicyRef"] == qualification["selectedCoordinationPolicyRef"]
    )
    agreement_policy = selected_swarm_binding["agreementPolicy"]
    normalized_agreement_policy = dict(agreement_policy)
    for field in ("participantRoleIds", "requiredRoleIds", "vetoRoleIds"):
        normalized_agreement_policy[field] = sorted(normalized_agreement_policy[field])
    agreement = AGREE(
        {
            "requestRevision": revision,
            "binding": {
                "agentSwarmRef": selection["selectedAgentSwarmRef"],
                "workflowPatternId": qualification["selectedPatternId"],
                "coordinationPolicyRef": qualification["selectedCoordinationPolicyRef"],
                "patternAgreementMechanism": coordination["agreementMechanism"],
                "agreementPolicySha256": selection["selectedAgreementPolicySha256"],
            },
            "agreementPolicy": agreement_policy,
            "activeRoleIds": selected_role_ids,
            "participants": [
                {
                    "roleId": role_id,
                    "decision": "approve",
                    "evidenceRefs": [f"composition-proof:decision:{role_id}"],
                    "timedOut": False,
                    "dissent": None,
                }
                for role_id in selected_role_ids
            ],
            "round": {"ordinal": 1, "maximumRounds": 2, "repeatedFingerprint": False},
        }
    )
    assert selection["selectedAgreementPolicySha256"] == _sha256(
        normalized_agreement_policy
    )

    closure = CLOSE(
        {
            "coordinationRevision": revision,
            "topologyBinding": {
                "workflowPatternId": qualification["selectedPatternId"],
                "coordinationPolicyRef": qualification["selectedCoordinationPolicyRef"],
                "selectedAgentArchitectureRef": selection["selectedAgentArchitectureRef"],
                "selectedAgentSwarmRef": selection["selectedAgentSwarmRef"],
                "swarmAgentArchitectureRef": swarm["agentArchitectureRef"],
                "swarmWorkflowPatternBindings": [
                    {
                        "patternId": binding["patternId"],
                        "compatibleModes": binding["compatibleModes"],
                        "coordinationPolicyRef": binding["coordinationPolicyRef"],
                    }
                    for binding in compatibility["workflowPatternBindings"]
                ],
                "targetScope": selection["targetScope"],
                "routeDecisionSha256": selection["routeDecisionSha256"],
                "topologySelectionDecisionSha256": _sha256(selection),
            },
            "coordinationPlanDecision": plan,
            "policy": {
                "requiredParticipantIds": selected_role_ids,
                "terminalPacketStates": ["completed", "held"],
                "settledStates": ["settled", "retained"],
                "timeoutAction": "hold",
                "agreement": {
                    "mechanism": agreement["agreementMechanism"],
                    "minimumApprovals": agreement_policy["minimumApprovals"],
                    "ownerDecisionRecorded": agreement["status"] == "agreed",
                    "mediationDecisionRecorded": False,
                    "revisionDisposition": "none",
                },
            },
            "participants": [
                {
                    "participantId": role_id,
                    "deliveryAcknowledged": True,
                    "packetState": "completed",
                    "settlementState": "settled",
                    "agreementDecision": "advise",
                    "timedOut": False,
                    "dissent": None,
                }
                for role_id in selected_role_ids
            ],
        }
    )

    frontier = FRONTIER(
        {
            "workflowRef": WORKFLOW_REF,
            "workflowRevision": workflow["revision"],
            "nodes": [
                {"id": "working-memory", "predecessorIds": [], "required": True},
                {
                    "id": "composition-operability-evidence",
                    "predecessorIds": ["working-memory"],
                    "required": True,
                },
            ],
            "entryNodeIds": workflow["entryNodeIds"],
            "terminalNodeIds": workflow["terminalNodeIds"],
            "joins": [
                {
                    "nodeId": "composition-operability-evidence",
                    "policy": "all_required",
                    "requiredPredecessorIds": ["working-memory"],
                }
            ],
            "observations": [
                {"nodeId": "working-memory", "state": "completed", "outputReady": True, "settled": True},
                {
                    "nodeId": "composition-operability-evidence",
                    "state": "completed",
                    "outputReady": True,
                    "settled": True,
                },
            ],
            "topologyBindings": [
                {
                    "nodeId": "working-memory",
                    "status": "not_required",
                    "topologyRequirement": "none",
                    "targetScope": "effective_primary",
                    "routeDecisionSha256": selection["routeDecisionSha256"],
                    "topologyRequirementDecisionSha256": selection["topologyRequirementDecisionSha256"],
                    "topologySelectionDecisionSha256": None,
                    "coordinationPlanDecisionSha256": None,
                    "operationState": "not_required",
                    "operationQualificationEvidenceRefs": [],
                },
                {
                    "nodeId": "composition-operability-evidence",
                    "status": "ready",
                    "topologyRequirement": "architecture_and_swarm",
                    "targetScope": selection["targetScope"],
                    "routeDecisionSha256": selection["routeDecisionSha256"],
                    "topologyRequirementDecisionSha256": selection["topologyRequirementDecisionSha256"],
                    "topologySelectionDecisionSha256": _sha256(selection),
                    "coordinationPlanDecisionSha256": _sha256(plan),
                    "operationState": "qualified",
                    "operationQualificationEvidenceRefs": [
                        f"composition-proof:swarm-agreement:{_sha256(agreement)}",
                        f"composition-proof:coordination-closure:{_sha256(closure)}"
                    ],
                },
            ],
        }
    )
    return {
        "qualification": qualification,
        "extraction": extraction,
        "selection": selection,
        "plan": plan,
        "agreement": agreement,
        "closure": closure,
        "frontier": frontier,
    }


class ResearchTopologyOperabilityTest(unittest.TestCase):
    def test_injected_research_topology_closes_end_to_end(self):
        proof = run_proof()
        self.assertEqual(proof["qualification"]["status"], "selected")
        self.assertEqual(proof["qualification"]["selectedPatternId"], "fan_out_fan_in")
        self.assertEqual(proof["extraction"]["status"], "ready")
        self.assertEqual(proof["selection"]["status"], "selected")
        self.assertEqual(proof["selection"]["selectedAgentArchitectureRef"], ARCHITECTURE_REF)
        self.assertEqual(proof["selection"]["selectedAgentSwarmRef"], SWARM_REF)
        self.assertEqual(proof["plan"]["status"], "ready")
        self.assertEqual(proof["agreement"]["status"], "agreed")
        self.assertTrue(proof["agreement"]["agreementSatisfied"])
        self.assertEqual(proof["closure"]["status"], "closed")
        self.assertTrue(proof["closure"]["topologyBindingValidated"])
        self.assertEqual(proof["frontier"]["status"], "converged")


if __name__ == "__main__":
    unittest.main()
