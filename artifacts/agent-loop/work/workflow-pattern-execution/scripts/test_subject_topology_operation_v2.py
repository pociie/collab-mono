#!/usr/bin/env python3
"""Tests for provider-neutral Subject topology operation evidence."""

import copy
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest


HERE = Path(__file__).resolve().parent
SPEC = importlib.util.spec_from_file_location("subject_operation_v2", HERE / "check_subject_topology_operation_v2.py")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def write_json(root, ref, value):
    path = root / ref
    path.parent.mkdir(parents=True, exist_ok=True)
    raw = (json.dumps(value, sort_keys=True, separators=(",", ":")) + "\n").encode()
    path.write_bytes(raw)
    return f"sha256:{hashlib.sha256(raw).hexdigest()}"


def build_valid(root):
    architecture_ref = "artifacts/agents/test/architecture.json"
    profile_ref = "artifacts/agents/test/profile.json"
    coordination_ref = "artifacts/loop-architecture/test/coordination.json"
    architecture_digest = write_json(root, architecture_ref, {"kind": "agent-architecture-profile/v1", "id": "test"})
    profile_digest = write_json(root, profile_ref, {
        "kind": "agent-profile/v1",
        "id": "worker",
        "role": {"model_cost_bounds": {"allowed_reasoning_efforts": ["medium", "high"]}},
    })
    coordination_digest = write_json(root, coordination_ref, {"kind": "architecture-pattern/v1", "id": "pipeline"})

    route_ref = ".collab/memory/run/route.json"
    route = {
        "kind": "six-mode-route-decision/v1",
        "requestRevision": "revision:1",
        "status": "selected",
        "selectedMode": "single_task",
        "continuityDecision": {
            "effectivePrimaryMode": "single_task",
            "segmentMode": "single_task",
        },
        "blockers": [],
        "missingFacts": [],
        "conflictingFacts": [],
        "authorityEffect": "none",
    }
    route_digest = write_json(root, route_ref, route)
    canonical_route_digest = hashlib.sha256(
        json.dumps(route, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()
    ).hexdigest()
    control_ref = ".collab/memory/run/reasoning_control.json"
    control = {
        "kind": "mode-reasoning-control-decision/v1",
        "requestRevision": "revision:1",
        "routeDecisionSha256": canonical_route_digest,
        "status": "eligible_report_only",
        "selectedMode": "single_task",
        "targetScope": "effective_primary",
        "boundary": "pre_execution",
        "action": "use_envelope",
        "invokeMetaLoop": False,
        "consumerRef": "consumer:subject-operation",
        "runtimeSelectionOwnerRef": "owner:runtime-model-cost",
        "privateReasoningRequired": False,
        "blockers": [],
        "authorityEffect": "none",
    }
    control_digest = write_json(root, control_ref, control)
    envelope_ref = ".collab/memory/run/reasoning_envelope.json"
    envelope = {
        "kind": "mode-reasoning-envelope/v1",
        "schemaVersion": 1,
        "status": "report_only",
        "authorityEffect": "none",
        "acceptedAsExecutionEvidence": False,
        "input": {
            "modeDecisionRef": route_ref,
            "consumerRef": "consumer:subject-operation",
            "modeStateRevision": "mode-state:1",
        },
        "profile": {
            "modeId": "single_task",
            "callerOwnsMode": True,
            "maySelectOrChangeMode": False,
        },
        "reasoningBudgetHint": {
            "class": "balanced",
            "advisoryOnly": True,
            "runtimeSelectionOwnerRef": "owner:runtime-model-cost",
        },
        "result": {"disposition": "eligible_report_only"},
    }
    envelope_digest = write_json(root, envelope_ref, envelope)
    decision_bindings = [
        {"decisionKind": "route", "ref": route_ref, "digest": route_digest},
        {"decisionKind": "reasoning_control", "ref": control_ref, "digest": control_digest},
        {"decisionKind": "reasoning_envelope", "ref": envelope_ref, "digest": envelope_digest},
    ]
    native_bindings = {}
    for kind in ["artifact_reuse", "topology_requirement", "workflow_pattern", "topology_selection", "coordination_plan", "coordination_closure"]:
        ref = f".collab/memory/run/{kind}.json"
        digest = write_json(root, ref, {"kind": kind, "status": "selected" if kind != "coordination_closure" else "closed"})
        native_bindings[kind] = {"ref": ref, "digest": digest}
        decision_bindings.append({"decisionKind": kind, "ref": ref, "digest": digest})
    scope_ref = ".collab/memory/run/subject-operation-scope.json"
    scope_binding = {
        "kind": "subject-operation-scope-binding-decision/v1",
        "requestRevision": "revision:1",
        "effectivePrimaryMode": "single_task",
        "segmentMode": "single_task",
        "targetScope": "effective_primary",
        "scopedMode": "single_task",
        "topologyRequirement": "architecture_only",
        "routeDecisionSha256": canonical_route_digest,
        "topologyRequirementDecisionSha256": "b" * 64,
        "topologySelectionDecisionSha256": "c" * 64,
        "status": "ready",
        "scopeBindings": [
            {
                "scopeKind": "coverage",
                "scopeId": None,
                "state": "not_present",
                "ref": None,
                "digest": None,
                "disposition": "coverage_stimulus_only",
                "countedAsSubjectOperation": False,
            },
            {
                "scopeKind": "ambient",
                "scopeId": None,
                "state": "not_present",
                "ref": None,
                "digest": None,
                "disposition": "context_only",
                "countedAsSubjectOperation": False,
            },
            {
                "scopeKind": "controller",
                "scopeId": "scope:controller",
                "state": "present",
                "ref": "context:controller",
                "digest": "sha256:" + "d" * 64,
                "disposition": "control_plane_only",
                "countedAsSubjectOperation": False,
            },
            {
                "scopeKind": "subject",
                "scopeId": "scope:subject",
                "state": "selected",
                "ref": native_bindings["topology_selection"]["ref"],
                "digest": native_bindings["topology_selection"]["digest"],
                "disposition": "eligible_report_only",
                "countedAsSubjectOperation": True,
            },
        ],
        "subjectOperation": {
            "disposition": "eligible_report_only",
            "scopeId": "scope:subject",
            "bindingRef": native_bindings["topology_selection"]["ref"],
            "bindingDigest": native_bindings["topology_selection"]["digest"],
            "workflowPatternId": "pipeline",
            "workflowPatternRef": "artifacts/loop-architecture/components/agentic-architecture/patterns/pipeline/workflow-pattern.json",
            "workflowPatternDigest": "sha256:" + "e" * 64,
            "agentArchitectureRef": architecture_ref,
            "agentArchitectureDigest": architecture_digest,
            "agentSwarmRef": None,
            "agentSwarmDigest": None,
            "coordinationPolicyRef": coordination_ref,
            "coordinationPolicyDigest": coordination_digest,
        },
        "excludedScopeKinds": ["ambient", "controller", "coverage"],
        "reasonCodes": ["non_subject_scopes_explicitly_excluded", "selected_subject_topology_content_bound"],
        "blockers": [],
        "authorityEffect": "none",
    }
    scope_digest = write_json(root, scope_ref, scope_binding)
    decision_bindings.append({
        "decisionKind": "subject_operation_scope",
        "ref": scope_ref,
        "digest": scope_digest,
    })
    role_context = {
        "roleId": "worker",
        "responsibilityClass": "builder",
        "profileRef": profile_ref,
        "profileDigest": profile_digest,
        "architecture": {
            "ref": architecture_ref,
            "digest": architecture_digest,
            "selectedRoleBinding": {"id": "worker"},
            "inboundEdges": [],
            "outboundEdges": [],
            "aggregation": {"ownerRoleId": "worker"},
        },
        "swarm": None,
        "coordination": {
            "ref": coordination_ref,
            "digest": coordination_digest,
            "communicationTopology": "ordered_handoff",
        },
        "communication": {
            "activeRoleIds": ["worker"],
            "omittedRoleIds": [],
            "inboundRoleIds": [],
            "outboundRoleIds": [],
            "aggregationOwnerRoleId": "worker",
            "requiredInboundContracts": [],
            "allowedOutboundContracts": [],
        },
    }
    role_context["contextDigest"] = "sha256:" + hashlib.sha256(
        json.dumps(role_context, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()
    ).hexdigest()
    projection_ref = ".collab/memory/run/role-context-projection.json"
    projection = {
        "kind": "role-context-projection-decision/v1",
        "requestRevision": "revision:1",
        "status": "ready",
        "mode": "single_task",
        "workflowPatternId": "pipeline",
        "agentArchitectureRef": architecture_ref,
        "agentArchitectureDigest": architecture_digest,
        "agentSwarmRef": None,
        "agentSwarmDigest": None,
        "coordinationPolicyRef": coordination_ref,
        "coordinationPolicyDigest": coordination_digest,
        "operationPlan": {
            "scheduling": "dependency_waves",
            "executionWaves": [["worker"]],
            "turns": [{
                "turnOrdinal": 0,
                "turnId": "turn:0:worker:operate",
                "waveOrdinal": 0,
                "roleId": "worker",
                "turnKind": "operate",
                "requiredActorEmissions": [
                    {"eventFamily": "contribution_packet", "toRoleId": "worker", "state": "completed"},
                    {"eventFamily": "handoff_packet", "toRoleId": None, "state": "acknowledged"},
                ],
                "runtimeObservationFamilies": ["assignment_acknowledgement", "resource_settlement"],
            }],
            "deliveryEdges": [],
            "omittedEdges": [],
            "feedbackEdges": [],
            "aggregateReplayRoleId": None,
        },
        "roleContexts": [role_context],
        "reasonCodes": [],
        "authorityEffect": "none",
    }
    projection_digest = write_json(root, projection_ref, projection)
    decision_bindings.append({
        "decisionKind": "role_context_projection",
        "ref": projection_ref,
        "digest": projection_digest,
    })
    capability_ref = ".collab/memory/run/capability.json"
    capability_digest = write_json(root, capability_ref, {
        "provider": "provider:test",
        "subjectRuntime": "runtime:test",
        "model": "gpt-test",
        "reasoningEffort": "medium",
        "qualified": True,
    })

    request_ref = ".collab/memory/run/request.json"
    request = {
        "kind": "subject-topology-operation-request/v1",
        "schemaVersion": 1,
        "requestId": "operation:test",
        "requestRevision": "revision:1",
        "subjectRef": "subject:test",
        "mode": "single_task",
        "targetScope": "effective_primary",
        "workflowPatternId": "pipeline",
        "topologyRequirement": "architecture_only",
        "decisionBindings": decision_bindings,
        "agentArchitectureRef": architecture_ref,
        "agentArchitectureDigest": architecture_digest,
        "agentSwarmRef": None,
        "agentSwarmDigest": None,
        "coordinationPolicyRef": coordination_ref,
        "coordinationPolicyDigest": coordination_digest,
        "responsibilitySlots": [{"roleId": "worker", "responsibilityClass": "builder", "profileRef": profile_ref, "profileDigest": profile_digest, "required": True}],
        "runtimeBinding": {"providerRef": "provider:test", "subjectRuntimeRef": "runtime:test", "controllerActorRef": "controller:test", "capabilityEvidenceRef": capability_ref, "capabilityEvidenceDigest": capability_digest},
        "operationContracts": {
            "packetSchemaRef": "artifacts/agent-loop/work/workflow-pattern-execution/schemas/subject-operation-packet.schema.json",
            "roleResultSchemaRef": "artifacts/agent-loop/work/workflow-pattern-execution/schemas/subject-role-operation-result.schema.json",
            "executionRecordSchemaRef": "artifacts/agent-loop/work/workflow-pattern-execution/schemas/workflow-pattern-execution-record-v2.schema.json",
            "receiptSchemaRef": "artifacts/agent-loop/work/workflow-pattern-execution/schemas/subject-topology-operation-receipt-v2.schema.json",
        },
        "controllerMaySelect": False,
        "subjectOwnsActivation": True,
        "status": "report_only",
        "authorityEffect": "none",
    }
    request_digest = write_json(root, request_ref, request)

    runtime_attestation_ref = ".collab/memory/run/runtime-attestation.json"
    runtime_attestation_digest = write_json(root, runtime_attestation_ref, {
        "issuer": "runtime:test",
        "provider": "provider:test",
        "actor": "subject-agent:worker-1",
        "actorRef": "subject-agent:worker-1",
        "roleId": "worker",
        "turnOrdinal": 0,
        "turnKind": "operate",
        "providerRef": "provider:test",
        "subjectRuntimeRef": "runtime:test",
        "model": "gpt-test",
        "reasoningEffort": "medium",
        "topologyCapsuleDigest": role_context["contextDigest"],
        "inputPacketDigests": [],
        "turnCompleted": True,
    })
    application_ref = ".collab/memory/run/profile-application.json"
    application = {
        "kind": "subject-agent-profile-application-evidence/v2",
        "schemaVersion": 2,
        "applicationId": "application:worker-1",
        "operationRequestRef": request_ref,
        "operationRequestDigest": request_digest,
        "actorRef": "subject-agent:worker-1",
        "roleId": "worker",
        "turnOrdinal": 0,
        "turnKind": "operate",
        "profileRef": profile_ref,
        "profileDigest": profile_digest,
        "responsibilityClass": "builder",
        "agentArchitectureRef": architecture_ref,
        "agentArchitectureDigest": architecture_digest,
        "agentSwarmRef": None,
        "agentSwarmDigest": None,
        "runtimeAttestationRef": runtime_attestation_ref,
        "runtimeAttestationDigest": runtime_attestation_digest,
        "actorClass": "subject_agent",
        "profileApplied": True,
        "benchmarkVerifier": False,
        "controllerActor": False,
        "authorityEffect": "none",
    }
    application_digest = write_json(root, application_ref, application)

    role_result_ref = ".collab/memory/run/role-result.json"
    role_result = {
        "kind": "subject-role-operation-result/v1",
        "schemaVersion": 1,
        "requestId": "operation:test",
        "requestRevision": "revision:1",
        "roleId": "worker",
        "turnOrdinal": 0,
        "turnKind": "operate",
        "disposition": "completed",
        "summary": "bounded worker result",
        "evidence": ["fixture:test"],
        "unknowns": [],
        "handoff": "ready",
        "receivedPacketDigests": [],
        "emissions": [
            {"eventFamily": "contribution_packet", "toRoleId": "worker", "state": "completed", "summary": "candidate"},
            {"eventFamily": "handoff_packet", "toRoleId": None, "state": "acknowledged", "summary": "terminal handoff"},
        ],
        "privateReasoningIncluded": False,
        "authorityEffect": "none",
    }
    role_result_digest = write_json(root, role_result_ref, role_result)
    packet_bindings = []
    packet_refs = []
    families = ["assignment_acknowledgement", "contribution_packet", "handoff_packet", "resource_settlement"]
    for sequence, family in enumerate(families):
        packet_ref = f".collab/memory/run/packet-{sequence}.json"
        actor_declared = family in {"contribution_packet", "handoff_packet"}
        emission_index = {"contribution_packet": 0, "handoff_packet": 1}.get(family)
        payload_ref = role_result_ref if actor_declared else (
            application_ref if family == "assignment_acknowledgement" else runtime_attestation_ref
        )
        payload_digest = role_result_digest if actor_declared else (
            application_digest if family == "assignment_acknowledgement" else runtime_attestation_digest
        )
        packet = {
            "kind": "subject-operation-packet/v1", "schemaVersion": 1,
            "packetId": f"packet:{sequence}", "requestId": "operation:test", "requestRevision": "revision:1",
            "sequence": sequence, "eventFamily": family,
            "fromActorRef": "subject-agent:worker-1", "fromRoleId": "worker",
            "toActorRef": None if family == "handoff_packet" else "subject-agent:worker-1",
            "toRoleId": None if family == "handoff_packet" else "worker",
            "payloadRef": payload_ref, "payloadDigest": payload_digest,
            "state": "settled" if family == "resource_settlement" else ("acknowledged" if family in {"assignment_acknowledgement", "handoff_packet"} else "completed"),
            "source": {
                "sourceClass": "actor_declaration" if actor_declared else "subject_runtime_observation",
                "roleResultRef": role_result_ref if actor_declared else None,
                "roleResultDigest": role_result_digest if actor_declared else None,
                "emissionIndex": emission_index,
            },
            "attestation": {"providerRef": "provider:test", "subjectRuntimeRef": "runtime:test", "issuerRef": "runtime:test", "issuerClass": "subject_runtime", "evidenceRef": runtime_attestation_ref, "evidenceDigest": runtime_attestation_digest},
            "producedBySubject": True, "controllerAuthored": False, "authorityEffect": "none",
        }
        packet_digest = write_json(root, packet_ref, packet)
        packet_bindings.append({"packetRef": packet_ref, "packetDigest": packet_digest})
        packet_refs.append(packet_ref)

    workflow_ref = ".collab/memory/run/workflow-record.json"
    workflow_digest = write_json(root, workflow_ref, {
        "kind": "workflow-pattern-execution-record/v2",
        "status": "report_only",
        "authorityEffect": "none",
        "recordRef": "record:test",
        "pattern": {"kernelId": "pipeline"},
        "objective": {"objectiveRevision": "revision:1"},
        "lifecycle": {
            "selected": {"state": "selected"},
            "activated": {"state": "activated"},
            "completed": {"state": "completed"},
        },
        "settlement": {"overall": "settled"},
    })
    settlement_ref = ".collab/memory/run/settlement.json"
    settlement_digest = write_json(root, settlement_ref, {
        "state": "settled",
        "resources": [{
            "resourceRef": "subject-turn:0:subject-agent:worker-1",
            "ownerRef": "subject-agent:worker-1",
            "disposition": "settled",
            "runtimeAttestationRef": runtime_attestation_ref,
        }],
    })
    receipt = {
        "kind": "subject-topology-operation-receipt/v2", "schemaVersion": 2, "receiptId": "receipt:test",
        "requestRef": request_ref, "requestDigest": request_digest,
        "activation": {
            "status": "activated",
            "roleBindings": [{"roleId": "worker", "actorRef": "subject-agent:worker-1", "profileRef": profile_ref, "profileApplicationEvidenceRef": application_ref, "profileApplicationEvidenceDigest": application_digest}],
            "turnBindings": [{"turnOrdinal": 0, "turnKind": "operate", "roleId": "worker", "actorRef": "subject-agent:worker-1", "profileApplicationEvidenceRef": application_ref, "profileApplicationEvidenceDigest": application_digest}],
        },
        "controller": {"actorRef": "controller:test", "countedAsSubjectOperation": False, "mayAuthorPackets": False},
        "packets": packet_bindings,
        "operation": {
            "status": "operated",
            "requiredEventFamilies": sorted(families),
            "observedEventFamilies": sorted(families),
            "packetDigests": sorted(item["packetDigest"] for item in packet_bindings),
            "roleResults": [{"turnOrdinal": 0, "turnKind": "operate", "roleId": "worker", "roleResultRef": role_result_ref, "roleResultDigest": role_result_digest}],
        },
        "workflowExecutionRecordRef": workflow_ref, "workflowExecutionRecordDigest": workflow_digest,
        "settlement": {"state": "settled", "unsettledResourceRefs": [], "evidenceRef": settlement_ref, "evidenceDigest": settlement_digest},
        "validation": {"validatorRef": "validator:independent", "independentFromActorRefs": ["subject-agent:worker-1"], "requestContentVerified": True, "decisionBindingsVerified": True, "profileApplicationsVerified": True, "roleResultsVerified": True, "packetsVerified": True, "runtimeAttestationsVerified": True},
        "status": "report_only", "authorityEffect": "none",
    }
    return receipt, {
        "requestRef": request_ref,
        "applicationRef": application_ref,
        "packetRefs": packet_refs,
        "routeRef": route_ref,
        "controlRef": control_ref,
        "envelopeRef": envelope_ref,
        "runtimeAttestationRef": runtime_attestation_ref,
        "roleResultRef": role_result_ref,
        "projectionRef": projection_ref,
        "scopeRef": scope_ref,
    }


class SubjectTopologyOperationV2Tests(unittest.TestCase):
    def _rewrite_role_result(self, root, receipt, refs, mutate):
        result = json.loads((root / refs["roleResultRef"]).read_text())
        mutate(result)
        result_digest = write_json(root, refs["roleResultRef"], result)
        receipt["operation"]["roleResults"][0]["roleResultDigest"] = result_digest
        for index in (1, 2):
            packet_ref = refs["packetRefs"][index]
            packet = json.loads((root / packet_ref).read_text())
            packet["payloadDigest"] = result_digest
            packet["source"]["roleResultDigest"] = result_digest
            receipt["packets"][index]["packetDigest"] = write_json(root, packet_ref, packet)
        receipt["operation"]["packetDigests"] = sorted(
            item["packetDigest"] for item in receipt["packets"]
        )

    def test_valid_content_bound_operation(self):
        with tempfile.TemporaryDirectory() as directory:
            receipt, _ = build_valid(Path(directory))
            self.assertEqual(MODULE.check(receipt, directory), [])

    def test_not_operated_receipt_preserves_selection_without_execution_evidence(self):
        with tempfile.TemporaryDirectory() as directory:
            receipt, _ = build_valid(Path(directory))
            receipt["activation"] = {
                "status": "not_activated", "roleBindings": [], "turnBindings": []
            }
            receipt["packets"] = []
            receipt["operation"].update({
                "status": "not_operated",
                "observedEventFamilies": [],
                "packetDigests": [],
                "roleResults": [],
            })
            receipt["workflowExecutionRecordRef"] = None
            receipt["workflowExecutionRecordDigest"] = None
            receipt["settlement"] = {
                "state": "not_started", "unsettledResourceRefs": [],
                "evidenceRef": None, "evidenceDigest": None,
            }
            receipt["validation"].update({
                "profileApplicationsVerified": False,
                "roleResultsVerified": False,
                "packetsVerified": False,
                "runtimeAttestationsVerified": False,
            })
            self.assertEqual(MODULE.check(receipt, directory), [])

    def test_not_operated_receipt_rejects_role_result_projection(self):
        with tempfile.TemporaryDirectory() as directory:
            receipt, _ = build_valid(Path(directory))
            receipt["operation"]["status"] = "not_operated"
            receipt["packets"] = []
            receipt["operation"]["observedEventFamilies"] = []
            receipt["operation"]["packetDigests"] = []
            findings = MODULE.check(receipt, directory)
            self.assertIn("not-operated claim cannot carry Subject role results", findings)

    def test_missing_subject_operation_scope_binding_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            receipt, refs = build_valid(root)
            request = json.loads((root / receipt["requestRef"]).read_text())
            request["decisionBindings"] = [
                binding
                for binding in request["decisionBindings"]
                if binding["decisionKind"] != "subject_operation_scope"
            ]
            receipt["requestDigest"] = write_json(root, receipt["requestRef"], request)
            findings = MODULE.check(receipt, directory)
            self.assertIn(
                "operation request is missing required native decision lineage",
                findings,
            )

    def test_controller_scope_cannot_count_as_subject_operation(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            receipt, refs = build_valid(root)
            scope_binding = json.loads((root / refs["scopeRef"]).read_text())
            scope_binding["scopeBindings"][2]["countedAsSubjectOperation"] = True
            scope_digest = write_json(root, refs["scopeRef"], scope_binding)
            request = json.loads((root / receipt["requestRef"]).read_text())
            for binding in request["decisionBindings"]:
                if binding["decisionKind"] == "subject_operation_scope":
                    binding["digest"] = scope_digest
            receipt["requestDigest"] = write_json(root, receipt["requestRef"], request)
            findings = MODULE.check(receipt, directory)
            self.assertIn(
                "Subject-operation scope binding is invalid or collapses non-Subject topology",
                findings,
            )

    def test_arbitrary_packet_digest_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            receipt, _ = build_valid(Path(directory))
            receipt["packets"][0]["packetDigest"] = "sha256:" + "f" * 64
            findings = MODULE.check(receipt, directory)
            self.assertIn("Subject packet digest does not match content", findings)

    def test_controller_cannot_impersonate_subject_actor(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            receipt, refs = build_valid(root)
            packet_path = root / refs["packetRefs"][0]
            packet = json.loads(packet_path.read_text())
            packet["fromActorRef"] = "controller:test"
            receipt["packets"][0]["packetDigest"] = write_json(root, refs["packetRefs"][0], packet)
            receipt["operation"]["packetDigests"] = sorted(item["packetDigest"] for item in receipt["packets"])
            findings = MODULE.check(receipt, directory)
            self.assertIn("Controller cannot produce a Subject packet", findings)

    def test_benchmark_verifier_cannot_be_profile_application(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            receipt, refs = build_valid(root)
            path = root / refs["applicationRef"]
            application = json.loads(path.read_text())
            application["benchmarkVerifier"] = True
            digest = write_json(root, refs["applicationRef"], application)
            receipt["activation"]["roleBindings"][0]["profileApplicationEvidenceDigest"] = digest
            findings = MODULE.check(receipt, directory)
            self.assertIn("profile application does not match the selected Subject role", findings)

    def test_operated_requires_complete_independent_validation(self):
        with tempfile.TemporaryDirectory() as directory:
            receipt, _ = build_valid(Path(directory))
            receipt["validation"]["packetsVerified"] = False
            findings = MODULE.check(receipt, directory)
            self.assertIn("operated claim lacks complete independent content validation", findings)

    def test_operated_requires_exact_native_lineage(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            receipt, refs = build_valid(root)
            request = json.loads((root / refs["requestRef"]).read_text())
            request["decisionBindings"] = [item for item in request["decisionBindings"] if item["decisionKind"] != "coordination_closure"]
            receipt["requestDigest"] = write_json(root, refs["requestRef"], request)
            findings = MODULE.check(receipt, directory)
            self.assertIn("operation request is missing required native decision lineage", findings)

    def test_reasoning_control_must_bind_exact_route_content(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            receipt, refs = build_valid(root)
            request = json.loads((root / refs["requestRef"]).read_text())
            control = json.loads((root / refs["controlRef"]).read_text())
            control["routeDecisionSha256"] = "f" * 64
            control_digest = write_json(root, refs["controlRef"], control)
            next(item for item in request["decisionBindings"] if item["decisionKind"] == "reasoning_control")["digest"] = control_digest
            receipt["requestDigest"] = write_json(root, refs["requestRef"], request)
            findings = MODULE.check(receipt, directory)
            self.assertIn("reasoning control does not bind the exact route decision content", findings)

    def test_reasoning_envelope_must_match_selected_mode(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            receipt, refs = build_valid(root)
            request = json.loads((root / refs["requestRef"]).read_text())
            envelope = json.loads((root / refs["envelopeRef"]).read_text())
            envelope["profile"]["modeId"] = "investigation"
            envelope_digest = write_json(root, refs["envelopeRef"], envelope)
            next(item for item in request["decisionBindings"] if item["decisionKind"] == "reasoning_envelope")["digest"] = envelope_digest
            receipt["requestDigest"] = write_json(root, refs["requestRef"], request)
            findings = MODULE.check(receipt, directory)
            self.assertIn("reasoning envelope is not eligible for the exact selected operation mode", findings)

    def test_runtime_reasoning_effort_must_obey_profile_bound(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            receipt, refs = build_valid(root)
            attestation = json.loads((root / refs["runtimeAttestationRef"]).read_text())
            attestation["reasoningEffort"] = "low"
            attestation_digest = write_json(root, refs["runtimeAttestationRef"], attestation)
            application_ref = receipt["activation"]["roleBindings"][0]["profileApplicationEvidenceRef"]
            application = json.loads((root / application_ref).read_text())
            application["runtimeAttestationDigest"] = attestation_digest
            application_digest = write_json(root, application_ref, application)
            receipt["activation"]["roleBindings"][0]["profileApplicationEvidenceDigest"] = application_digest
            findings = MODULE.check(receipt, directory)
            self.assertIn("profile runtime attestation reasoning effort does not match runtime capability", findings)
            self.assertIn("profile runtime attestation reasoning effort is outside the Agent Profile bounds", findings)

    def test_communication_packet_requires_actor_declaration(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            receipt, refs = build_valid(root)
            packet_ref = refs["packetRefs"][1]
            packet = json.loads((root / packet_ref).read_text())
            packet["source"] = {
                "sourceClass": "subject_runtime_observation",
                "roleResultRef": None,
                "roleResultDigest": None,
                "emissionIndex": None,
            }
            receipt["packets"][1]["packetDigest"] = write_json(root, packet_ref, packet)
            receipt["operation"]["packetDigests"] = sorted(
                item["packetDigest"] for item in receipt["packets"]
            )
            findings = MODULE.check(receipt, directory)
            self.assertIn("Subject communication packet lacks actor declaration", findings)

    def test_context_digest_must_bind_projected_content(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            receipt, refs = build_valid(root)
            request = json.loads((root / refs["requestRef"]).read_text())
            projection = json.loads((root / refs["projectionRef"]).read_text())
            projection["roleContexts"][0]["contextDigest"] = "sha256:" + "f" * 64
            projection_digest = write_json(root, refs["projectionRef"], projection)
            next(
                item
                for item in request["decisionBindings"]
                if item["decisionKind"] == "role_context_projection"
            )["digest"] = projection_digest
            receipt["requestDigest"] = write_json(root, refs["requestRef"], request)
            findings = MODULE.check(receipt, directory)
            self.assertIn("role context projection digest does not match content", findings)

    def test_addressed_handoff_requires_target_consumption(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            receipt, refs = build_valid(root)
            packet_ref = refs["packetRefs"][2]
            packet = json.loads((root / packet_ref).read_text())
            packet["toRoleId"] = "worker"
            packet["toActorRef"] = "subject-agent:worker-1"
            receipt["packets"][2]["packetDigest"] = write_json(root, packet_ref, packet)
            receipt["operation"]["packetDigests"] = sorted(
                item["packetDigest"] for item in receipt["packets"]
            )
            findings = MODULE.check(receipt, directory)
            self.assertIn(
                "addressed Subject handoff lacks target-role consumption evidence",
                findings,
            )

    def test_role_result_scalar_schema_failure_blocks_operated_reward(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            receipt, refs = build_valid(root)
            self._rewrite_role_result(root, receipt, refs, lambda result: result.update({"handoff": {"status": "ready"}}))
            findings = MODULE.check(receipt, directory)
            self.assertIn("Subject role result identity privacy or scalar fields are invalid", findings)

    def test_unpacketized_actor_emission_blocks_operated_reward(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            receipt, refs = build_valid(root)
            self._rewrite_role_result(
                root,
                receipt,
                refs,
                lambda result: result["emissions"].append({
                    "eventFamily": "dissent_packet", "toRoleId": None,
                    "state": "dissenting", "summary": "unpacketized dissent",
                }),
            )
            findings = MODULE.check(receipt, directory)
            self.assertIn("actor-declared Subject emission lacks exactly one content-bound packet", findings)

    def test_duplicate_settlement_resource_blocks_operated_reward(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            receipt, _ = build_valid(root)
            settlement_ref = receipt["settlement"]["evidenceRef"]
            settlement = json.loads((root / settlement_ref).read_text())
            settlement["resources"].append(copy.deepcopy(settlement["resources"][0]))
            receipt["settlement"]["evidenceDigest"] = write_json(root, settlement_ref, settlement)
            findings = MODULE.check(receipt, directory)
            self.assertIn("settlement resources must be unique and cover every operation turn", findings)


if __name__ == "__main__":
    unittest.main()
