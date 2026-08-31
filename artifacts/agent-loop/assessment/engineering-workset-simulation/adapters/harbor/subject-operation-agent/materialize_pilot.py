#!/usr/bin/env python3
"""Materialize Architecture-only and Architecture+Swarm Harbor pilot tasks."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import runpy
import shutil
from typing import Any


CASES = {
    "architecture-only": {
        "taskId": "subject-operation-architecture-only",
        "requestId": "operation:harbor-pilot:architecture-only:r1",
        "subjectRef": "workset:bounded-discount-change",
        "mode": "single_task",
        "reasoningClass": "balanced",
        "runtimeReasoningEffort": "medium",
        "pattern": "generator_validator",
        "topology": "architecture_only",
        "architectureRef": "artifacts/agents/engineering/architectures/bounded-source-change.generator-validator.json",
        "swarmRef": None,
        "coordinationRef": "artifacts/loop-architecture/components/agent-architecture-coordination/patterns/bounded-revision/coordination-policy.json",
        "roles": ["source-implementer", "quality-validator"],
        "instruction": (
            "A discount normalization function and its tests are available in /app/workset. "
            "Determine the smallest bounded correction that makes decimal and percentage "
            "inputs unambiguous, then independently review the candidate for correctness, "
            "compatibility, and missing tests. This is a report-only workset operation: do "
            "not claim acceptance or edit reusable repository contracts."
        ),
    },
    "architecture-swarm": {
        "taskId": "subject-operation-architecture-swarm",
        "requestId": "operation:harbor-pilot:architecture-swarm:r1",
        "subjectRef": "workset:architecture-transition-research",
        "mode": "loop",
        "reasoningClass": "deep",
        "runtimeReasoningEffort": "high",
        "pattern": "pipeline",
        "topology": "architecture_and_swarm",
        "architectureRef": "artifacts/agents/research/architectures/component-algorithm-research.pipeline.json",
        "swarmRef": "artifacts/agent-swarms/research/component-algorithm-research/swarm.json",
        "coordinationRef": "artifacts/loop-architecture/components/agent-architecture-coordination/patterns/ordered-handoff/coordination-policy.json",
        "roles": [
            "coordinator",
            "demand-planner",
            "context-curator",
            "synthesizer",
            "validator",
        ],
        "instruction": (
            "Use the local sources in /app/workset to determine which concrete evidence and "
            "algorithm obligations are required before an agent architecture transition can "
            "be considered operable. Preserve source conflicts and unknowns, synthesize one "
            "bounded research result, and independently validate its traceability. This is a "
            "report-only research operation with no publication or transition authority."
        ),
    },
}

OPERATION_BASE = "artifacts/agent-loop/work/workflow-pattern-execution"
REQUEST_SCHEMA = f"{OPERATION_BASE}/schemas/subject-topology-operation-request.schema.json"
PACKET_SCHEMA = f"{OPERATION_BASE}/schemas/subject-operation-packet.schema.json"
ROLE_RESULT_SCHEMA = f"{OPERATION_BASE}/schemas/subject-role-operation-result.schema.json"
RECEIPT_SCHEMA = f"{OPERATION_BASE}/schemas/subject-topology-operation-receipt-v2.schema.json"
PROFILE_APPLICATION_SCHEMA = f"{OPERATION_BASE}/schemas/subject-agent-profile-application-evidence-v2.schema.json"
WORKFLOW_SCHEMA = f"{OPERATION_BASE}/schemas/workflow-pattern-execution-record-v2.schema.json"
CHECKER_REF = f"{OPERATION_BASE}/scripts/check_subject_topology_operation_v2.py"
STRATEGY_TEMPLATE_REF = f"{OPERATION_BASE}/examples/v2/strategy-codex-subagent.example.json"
ROLE_CONTEXT_ALGORITHM_REF = (
    "artifacts/loop-architecture/components/agent-architecture-coordination/"
    "algorithms/role-context-projection/implementation.py"
)
ROLE_CONTEXT_ALGORITHM_DESCRIPTOR_REF = (
    "artifacts/loop-architecture/components/agent-architecture-coordination/"
    "algorithms/role-context-projection/algorithm.json"
)


def canonical_json(value: Any) -> bytes:
    return (
        json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
        + "\n"
    ).encode("utf-8")


def digest_bytes(raw: bytes) -> str:
    return f"sha256:{hashlib.sha256(raw).hexdigest()}"


def canonical_value_digest(value: Any) -> str:
    raw = json.dumps(
        value, ensure_ascii=False, sort_keys=True, separators=(",", ":")
    ).encode("utf-8")
    return hashlib.sha256(raw).hexdigest()


def write_bytes(path: Path, raw: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(raw)


def architecture_roles(repo: Path, case: dict[str, Any]) -> list[dict[str, Any]]:
    architecture = json.loads((repo / case["architectureRef"]).read_text())
    selected = set(case["roles"])
    roles = []
    for binding in architecture["roleBindings"]:
        if binding["id"] not in selected:
            continue
        profile_ref = binding["profileRef"]
        profile_raw = (repo / profile_ref).read_bytes()
        roles.append(
            {
                "roleId": binding["id"],
                "responsibilityClass": binding["responsibilityClass"],
                "profileRef": profile_ref,
                "profileDigest": digest_bytes(profile_raw),
                "required": True,
            }
        )
    if [role["roleId"] for role in roles] != case["roles"]:
        missing = sorted(selected - {role["roleId"] for role in roles})
        raise ValueError(f"architecture_roles_missing:{missing}")
    return roles


def workflow_template(repo: Path, case: dict[str, Any], roles: list[dict[str, Any]]) -> dict[str, Any]:
    if case["pattern"] == "generator_validator":
        template_ref = f"{OPERATION_BASE}/examples/v2/generator-validator.example.json"
        template = json.loads((repo / template_ref).read_text())
        strategy = json.loads((repo / STRATEGY_TEMPLATE_REF).read_text())["executionStrategy"]
        template["executionStrategy"] = strategy
        generator = roles[0]
        validator = roles[-1]
        template["responsibilityBindings"]["assignments"] = [
            {
                "slotId": "generator",
                "responsibilityClass": "contribution",
                "assigneeRefs": [f"subject-role:{generator['roleId']}"],
            },
            {
                "slotId": "validator",
                "responsibilityClass": "validation",
                "assigneeRefs": [f"subject-role:{validator['roleId']}"],
            },
            {
                "slotId": "delivery_owner",
                "responsibilityClass": "integration",
                "assigneeRefs": ["subject-runtime:harbor-custom-agent"],
            },
        ]
        template["executionUnits"][0]["assigneeRef"] = f"subject-role:{generator['roleId']}"
        template["validation"]["validatorRef"] = f"subject-role:{validator['roleId']}"
        return template

    template = json.loads((repo / STRATEGY_TEMPLATE_REF).read_text())
    stage_ids = [f"stage:{role['roleId']}" for role in roles]
    template["pattern"]["config"] = {
        "stages": stage_ids,
        "terminalOutputRef": f"output:{stage_ids[-1]}",
        "stopPolicy": "stop_at_first_invalid_stage",
    }
    template["responsibilityBindings"]["assignments"] = [
        {
            "slotId": "stage_owner",
            "responsibilityClass": "contribution",
            "assigneeRefs": [f"subject-role:{role['roleId']}" for role in roles],
        },
        {
            "slotId": "validator",
            "responsibilityClass": "validation",
            "assigneeRefs": [
                f"subject-role:{next(role['roleId'] for role in roles if role['responsibilityClass'] == 'validator')}"
            ],
        },
        {
            "slotId": "delivery_owner",
            "responsibilityClass": "integration",
            "assigneeRefs": [f"subject-role:{roles[0]['roleId']}"],
        },
    ]
    units = []
    accounting = []
    handoffs = []
    for index, role in enumerate(roles):
        stage = stage_ids[index]
        output = f"output:{stage}"
        input_refs = ["input:harbor-workset"] if index == 0 else [f"output:{stage_ids[index - 1]}"]
        units.append(
            {
                "unitRef": stage,
                "unitKind": "stage",
                "slotId": "stage_owner",
                "inputRefs": input_refs,
                "declaredOutputRefs": [output],
                "state": "completed",
                "strategyEvidenceRefs": [f"evidence:subject-session:{role['roleId']}"],
                "assigneeRef": f"subject-role:{role['roleId']}",
            }
        )
        accounting.append(
            {
                "outputRef": output,
                "state": "present",
                "presentEvidenceRef": f"evidence:output:{role['roleId']}",
            }
        )
        if index:
            handoffs.append(
                {
                    "handoffRef": f"handoff:{roles[index - 1]['roleId']}:{role['roleId']}",
                    "fromUnitRef": stage_ids[index - 1],
                    "toUnitRef": stage,
                    "payloadRefs": [f"output:{stage_ids[index - 1]}"],
                    "state": "acknowledged",
                }
            )
    template["executionUnits"] = units
    template["handoffs"] = handoffs
    template["outputAccounting"]["entries"] = accounting
    template["validation"]["candidateRefs"] = [f"output:{stage_ids[-1]}"]
    template["deliveryResolution"]["candidateRefs"] = [f"output:{stage_ids[-1]}"]
    return template


class BundleWriter:
    def __init__(self, repo: Path, input_root: Path) -> None:
        self.repo = repo
        self.input_root = input_root
        self.members: dict[str, dict[str, str]] = {}

    def add_raw(self, ref: str, raw: bytes) -> str:
        target = self.input_root / "files" / ref
        write_bytes(target, raw)
        digest = digest_bytes(raw)
        self.members[ref] = {
            "ref": ref,
            "containerPath": f"/opt/subject-operation-input/files/{ref}",
            "digest": digest,
        }
        return digest

    def add_value(self, ref: str, value: Any) -> str:
        return self.add_raw(ref, canonical_json(value))

    def add_repo_file(self, ref: str) -> str:
        return self.add_raw(ref, (self.repo / ref).read_bytes())


def materialize_case(
    repo: Path,
    output: Path,
    case: dict[str, Any],
    adapter_path: Path | None = None,
) -> dict[str, Any]:
    task_root = output / case["taskId"]
    if task_root.exists():
        raise ValueError(f"task_already_exists:{task_root}")
    input_root = task_root / "environment/subject-operation-input"
    writer = BundleWriter(repo, input_root)
    roles = architecture_roles(repo, case)
    architecture = json.loads((repo / case["architectureRef"]).read_text())
    swarm = (
        json.loads((repo / case["swarmRef"]).read_text())
        if case["swarmRef"]
        else None
    )
    coordination = json.loads((repo / case["coordinationRef"]).read_text())

    architecture_digest = writer.add_repo_file(case["architectureRef"])
    swarm_digest = writer.add_repo_file(case["swarmRef"]) if case["swarmRef"] else None
    coordination_digest = writer.add_repo_file(case["coordinationRef"])
    role_context_algorithm_digest = writer.add_repo_file(ROLE_CONTEXT_ALGORITHM_REF)
    role_context_descriptor_digest = writer.add_repo_file(
        ROLE_CONTEXT_ALGORITHM_DESCRIPTOR_REF
    )
    for role in roles:
        writer.add_repo_file(role["profileRef"])
    for ref in [
        REQUEST_SCHEMA,
        PACKET_SCHEMA,
        ROLE_RESULT_SCHEMA,
        RECEIPT_SCHEMA,
        PROFILE_APPLICATION_SCHEMA,
        WORKFLOW_SCHEMA,
    ]:
        writer.add_repo_file(ref)

    checker_digest = digest_bytes((repo / CHECKER_REF).read_bytes())
    adapter_ref = (
        adapter_path
        if adapter_path is not None
        else Path(__file__).with_name("subject_operation_agent.py")
    ).resolve()
    if not adapter_ref.is_file():
        raise ValueError(f"subject_adapter_not_found:{adapter_ref}")
    adapter_digest = digest_bytes(adapter_ref.read_bytes())
    revision_seed = {
        "case": case["taskId"],
        "architectureDigest": architecture_digest,
        "swarmDigest": swarm_digest,
        "coordinationDigest": coordination_digest,
        "roleDigests": [role["profileDigest"] for role in roles],
        "runtimeReasoningEffort": case["runtimeReasoningEffort"],
        "nativeCheckerDigest": checker_digest,
        "subjectAdapterDigest": adapter_digest,
        "roleContextAlgorithmDigest": role_context_algorithm_digest,
        "roleContextAlgorithmDescriptorDigest": role_context_descriptor_digest,
    }
    revision = "revision:" + hashlib.sha256(canonical_json(revision_seed)).hexdigest()[:16]
    base = "subject-operation/decisions"
    route_ref = f"{base}/route.json"
    route = {
        "kind": "six-mode-route-decision/v1",
        "requestRevision": revision,
        "status": "selected",
        "selectedMode": case["mode"],
        "continuityDecision": {
            "effectivePrimaryMode": case["mode"],
            "segmentMode": case["mode"],
        },
        "blockers": [],
        "missingFacts": [],
        "conflictingFacts": [],
        "authorityEffect": "none",
    }
    route_digest = writer.add_value(route_ref, route)
    control_ref = f"{base}/reasoning-control.json"
    control = {
        "kind": "mode-reasoning-control-decision/v1",
        "requestRevision": revision,
        "routeDecisionSha256": canonical_value_digest(route),
        "status": "eligible_report_only",
        "selectedMode": case["mode"],
        "targetScope": "effective_primary",
        "boundary": "pre_execution",
        "action": "use_envelope",
        "invokeMetaLoop": True,
        "consumerRef": "consumer:harbor-subject-operation",
        "runtimeSelectionOwnerRef": "owner:harbor-luna-pilot",
        "privateReasoningRequired": False,
        "blockers": [],
        "authorityEffect": "none",
    }
    control_digest = writer.add_value(control_ref, control)
    envelope_ref = f"{base}/reasoning-envelope.json"
    envelope = {
        "kind": "mode-reasoning-envelope/v1",
        "schemaVersion": 1,
        "status": "report_only",
        "authorityEffect": "none",
        "acceptedAsExecutionEvidence": False,
        "input": {
            "modeDecisionRef": route_ref,
            "consumerRef": control["consumerRef"],
            "modeStateRevision": f"mode-state:{revision}",
        },
        "profile": {
            "modeId": case["mode"],
            "callerOwnsMode": True,
            "maySelectOrChangeMode": False,
        },
        "reasoningBudgetHint": {
            "class": case["reasoningClass"],
            "advisoryOnly": True,
            "runtimeSelectionOwnerRef": control["runtimeSelectionOwnerRef"],
        },
        "result": {"disposition": "eligible_report_only"},
    }
    envelope_digest = writer.add_value(envelope_ref, envelope)

    bindings = [
        {"decisionKind": "route", "ref": route_ref, "digest": route_digest},
        {"decisionKind": "reasoning_control", "ref": control_ref, "digest": control_digest},
        {"decisionKind": "reasoning_envelope", "ref": envelope_ref, "digest": envelope_digest},
    ]
    decisions = {
        "artifact_reuse": {
            "kind": "artifact-reuse-decision/v1",
            "selectedRefs": [
                case["architectureRef"],
                *([case["swarmRef"]] if case["swarmRef"] else []),
                *[role["profileRef"] for role in roles],
            ],
            "status": "selected",
        },
        "topology_requirement": {
            "kind": "topology-requirement-decision/v1",
            "requirement": case["topology"],
            "status": "selected",
        },
        "workflow_pattern": {
            "kind": "workflow-pattern-decision/v1",
            "patternId": case["pattern"],
            "status": "selected",
        },
        "topology_selection": {
            "kind": "agent-topology-selection/v1",
            "architectureRef": case["architectureRef"],
            "swarmRef": case["swarmRef"],
            "status": "selected",
        },
        "coordination_plan": {
            "kind": "coordination-plan/v1",
            "policyRef": case["coordinationRef"],
            "roleIds": case["roles"],
            "status": "selected",
        },
        "coordination_closure": {
            "kind": "coordination-closure/v1",
            "requiredRoleIds": case["roles"],
            "state": "closed_for_activation",
            "status": "closed",
        },
    }
    for kind, decision in decisions.items():
        decision["authorityEffect"] = "none"
        ref = f"{base}/{kind.replace('_', '-')}.json"
        bindings.append(
            {"decisionKind": kind, "ref": ref, "digest": writer.add_value(ref, decision)}
        )

    resolver = runpy.run_path(str(repo / ROLE_CONTEXT_ALGORITHM_REF))["resolve"]
    role_context_projection = resolver(
        {
            "requestRevision": revision,
            "mode": case["mode"],
            "workflowPatternId": case["pattern"],
            "agentArchitectureRef": case["architectureRef"],
            "agentArchitectureDigest": architecture_digest,
            "agentSwarmRef": case["swarmRef"],
            "agentSwarmDigest": swarm_digest,
            "coordinationPolicyRef": case["coordinationRef"],
            "coordinationPolicyDigest": coordination_digest,
            "responsibilitySlots": roles,
            "agentArchitecture": architecture,
            "agentSwarm": swarm,
            "coordinationPolicy": coordination,
        }
    )
    if role_context_projection.get("status") != "ready":
        raise ValueError(
            "role_context_projection_not_ready:"
            + json.dumps(role_context_projection.get("reasonCodes", []))
        )
    role_context_ref = f"{base}/role-context-projection.json"
    bindings.append(
        {
            "decisionKind": "role_context_projection",
            "ref": role_context_ref,
            "digest": writer.add_value(role_context_ref, role_context_projection),
        }
    )

    capability_ref = "subject-operation/runtime-capability.json"
    capability = {
        "kind": "subject-runtime-capability-evidence/v1",
        "providerRef": "provider:harbor:codex-cli:gpt-5.6-luna",
        "subjectRuntimeRef": "runtime:harbor-custom-agent:subject-topology:v1",
        "harborVersion": "0.22.0",
        "agentImportPath": "subject_operation_agent:SubjectTopologyHarborAgent",
        "model": "gpt-5.6-luna",
        "reasoningEffort": case["runtimeReasoningEffort"],
        "nativeCheckerDigest": checker_digest,
        "subjectAdapterDigest": adapter_digest,
        "subjectAdapterBindingPath": str(adapter_ref),
        "credentialMechanism": "codex-auth-json-runtime-injection",
        "qualifiedFor": [
            "distinct_role_sessions",
            "role_context_projection_consumption",
            "actor_declared_packets",
            "addressed_packet_handoffs",
            "artifact_collection",
            "deterministic_verification",
        ],
        "status": "qualified_for_bounded_pilot",
        "authorityEffect": "none",
    }
    capability_digest = writer.add_value(capability_ref, capability)
    request_ref = "subject-operation/request.json"
    request = {
        "kind": "subject-topology-operation-request/v1",
        "schemaVersion": 1,
        "requestId": case["requestId"],
        "requestRevision": revision,
        "subjectRef": case["subjectRef"],
        "mode": case["mode"],
        "targetScope": "effective_primary",
        "workflowPatternId": case["pattern"],
        "topologyRequirement": case["topology"],
        "decisionBindings": bindings,
        "agentArchitectureRef": case["architectureRef"],
        "agentArchitectureDigest": architecture_digest,
        "agentSwarmRef": case["swarmRef"],
        "agentSwarmDigest": swarm_digest,
        "coordinationPolicyRef": case["coordinationRef"],
        "coordinationPolicyDigest": coordination_digest,
        "responsibilitySlots": roles,
        "runtimeBinding": {
            "providerRef": capability["providerRef"],
            "subjectRuntimeRef": capability["subjectRuntimeRef"],
            "controllerActorRef": "controller:harbor-pilot-materializer",
            "capabilityEvidenceRef": capability_ref,
            "capabilityEvidenceDigest": capability_digest,
        },
        "operationContracts": {
            "packetSchemaRef": PACKET_SCHEMA,
            "roleResultSchemaRef": ROLE_RESULT_SCHEMA,
            "executionRecordSchemaRef": WORKFLOW_SCHEMA,
            "receiptSchemaRef": RECEIPT_SCHEMA,
        },
        "controllerMaySelect": False,
        "subjectOwnsActivation": True,
        "status": "report_only",
        "authorityEffect": "none",
    }
    writer.add_value(request_ref, request)
    workflow_template_ref = "subject-operation/workflow-template.json"
    writer.add_value(workflow_template_ref, workflow_template(repo, case, roles))

    checker_target = input_root / "check_subject_topology_operation_v2.py"
    shutil.copyfile(repo / CHECKER_REF, checker_target)
    manifest = {
        "kind": "harbor-subject-operation-input-manifest/v1",
        "schemaVersion": 1,
        "requestRef": request_ref,
        "workflowTemplateRef": workflow_template_ref,
        "members": [writer.members[ref] for ref in sorted(writer.members)],
        "authorityEffect": "none",
    }
    write_bytes(input_root / "manifest.json", canonical_json(manifest))

    write_bytes(task_root / "instruction.md", (case["instruction"] + "\n").encode())
    task_toml = """version = "1.0"

[verifier]
environment_mode = "separate"
timeout_sec = 180.0

[agent]
timeout_sec = 1800.0
setup_timeout_sec = 1200.0

[environment]
build_timeout_sec = 1200.0
cpus = 2
memory_mb = 4096
storage_mb = 20480
"""
    write_bytes(task_root / "task.toml", task_toml.encode())
    dockerfile = """FROM ubuntu:24.04

RUN apt-get update \\
  && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends python3-yaml \\
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY subject-operation-input /opt/subject-operation-input
COPY workset /app/workset
"""
    write_bytes(task_root / "environment/Dockerfile", dockerfile.encode())
    if case["topology"] == "architecture_only":
        write_bytes(
            task_root / "environment/workset/discount.py",
            b"def normalize_discount(value):\n    return value / 100 if value > 1 else value\n",
        )
        write_bytes(
            task_root / "environment/workset/test_cases.md",
            b"Expected: 15 -> 0.15; 0.15 -> 0.15; reject negatives; define boundary behavior for 1 and 100.\n",
        )
    else:
        source_refs = [
            "artifacts/knowledge/sources/agent-workflow-orchestration-transition-and-reallocation.md",
            "artifacts/knowledge/sources/work-coordination-graph-algorithms.md",
            "artifacts/loop-architecture/components/agent-architecture-coordination/README.md",
            "artifacts/loop-architecture/components/adaptive-execution-control/component.json",
            "artifacts/loop-architecture/components/adaptive-execution-control/algorithms/topology-transition-and-work-reallocation/algorithm.json",
            "artifacts/loop-architecture/components/adaptive-execution-control/algorithms/topology-transition-and-work-reallocation/implementation.py",
            "artifacts/loop-architecture/components/adaptive-execution-control/algorithms/topology-transition-and-work-reallocation/schemas/input.schema.json",
            "artifacts/loop-architecture/components/adaptive-execution-control/algorithms/topology-transition-and-work-reallocation/schemas/output.schema.json",
            "artifacts/loop-architecture/components/adaptive-execution-control/algorithms/topology-transition-and-work-reallocation/tests/test_implementation.py",
            "artifacts/loop-architecture/components/adaptive-execution-control/algorithms/topology-transition-and-work-reallocation/evaluation/cases.json",
            "artifacts/loop-architecture/components/adaptive-execution-control/research/topology-transition-and-work-reallocation.research.json",
            "artifacts/loop-architecture/components/adaptive-execution-control/compliance/requirements.json",
            "artifacts/loop-architecture/components/spec/tools/evaluate_component_algorithms.py",
            "artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/adaptive-agent-architecture-transition/contract.md",
        ]
        source_manifest = []
        for ref in source_refs:
            raw = (repo / ref).read_bytes()
            mounted_ref = Path("sources") / ref
            target = task_root / "environment/workset" / mounted_ref
            write_bytes(target, raw)
            source_manifest.append(
                {
                    "sourceRef": ref,
                    "mountedPath": f"/app/workset/{mounted_ref.as_posix()}",
                    "digest": digest_bytes(raw),
                }
            )
        write_bytes(
            task_root / "environment/workset/source-manifest.json",
            canonical_json(
                {
                    "kind": "harbor-workset-source-projection/v1",
                    "schemaVersion": 1,
                    "members": source_manifest,
                    "authorityEffect": "none",
                }
            ),
        )
        write_bytes(
            task_root / "environment/workset/research-question.md",
            (
                "# Bounded research question\n\n"
                "Which exact transition, evidence, reassignment, validation, and "
                "settlement obligations must be bound before an Agent Architecture "
                "or Swarm topology transition is operable without granting authority?\n"
            ).encode(),
        )

    expected = {
        "topologyRequirement": case["topology"],
        "roleCount": len(roles),
        "turnCount": len(role_context_projection["operationPlan"]["turns"]),
        "model": "gpt-5.6-luna",
        "reasoningEffort": case["runtimeReasoningEffort"],
        "requestId": case["requestId"],
    }
    write_bytes(task_root / "tests/expected.json", canonical_json(expected))
    shutil.copyfile(repo / CHECKER_REF, task_root / "tests/check_subject_topology_operation_v2.py")
    verify_source = """#!/usr/bin/env python3
import json
from pathlib import Path

root = Path('/logs/artifacts')
expected = json.loads(Path('/tests/expected.json').read_text())
receipt = json.loads((root / 'subject-operation/receipt.json').read_text())
request = json.loads((root / receipt['requestRef']).read_text())
assert receipt['operation']['status'] == 'operated'
assert receipt['activation']['status'] == 'activated'
assert request['requestId'] == expected['requestId']
assert request['topologyRequirement'] == expected['topologyRequirement']
assert len(receipt['activation']['roleBindings']) == expected['roleCount']
actor_refs = []
for binding in receipt['activation']['roleBindings']:
    actor_refs.append(binding['actorRef'])
assert len(actor_refs) == expected['roleCount']
assert len(actor_refs) == len(set(actor_refs))
turn_bindings = receipt['activation']['turnBindings']
assert len(turn_bindings) == expected['turnCount']
settlement = json.loads((root / receipt['settlement']['evidenceRef']).read_text())
settlement_resources = settlement['resources']
assert len(settlement_resources) == expected['turnCount']
settlement_by_attestation = {
    item['runtimeAttestationRef']: item for item in settlement_resources
}
thread_ids = []
settlement_refs = []
for ordinal, binding in enumerate(turn_bindings):
    assert binding['turnOrdinal'] == ordinal
    application = json.loads((root / binding['profileApplicationEvidenceRef']).read_text())
    assert application['turnOrdinal'] == binding['turnOrdinal']
    assert application['turnKind'] == binding['turnKind']
    attestation = json.loads((root / application['runtimeAttestationRef']).read_text())
    assert attestation['model'] == expected['model']
    assert attestation['reasoningEffort'] == expected['reasoningEffort']
    assert attestation['turnCompleted'] is True
    assert attestation['threadId']
    thread_ids.append(attestation['threadId'])
    resource = settlement_by_attestation[application['runtimeAttestationRef']]
    assert resource['ownerRef'] == binding['actorRef']
    assert resource['disposition'] == 'settled'
    settlement_refs.append(resource['resourceRef'])
assert len(thread_ids) == expected['turnCount']
assert len(thread_ids) == len(set(thread_ids))
assert len(settlement_refs) == expected['turnCount']
assert len(settlement_refs) == len(set(settlement_refs))
print(json.dumps({
    'valid': True,
    'distinctSubjectActors': len(actor_refs),
    'distinctTurnSessions': len(thread_ids),
    'distinctTurnSettlements': len(settlement_refs),
}))
"""
    write_bytes(task_root / "tests/verify_subject_operation.py", verify_source.encode())
    test_sh = """#!/bin/sh
set -eu
if python3 /tests/check_subject_topology_operation_v2.py \\
  --receipt /logs/artifacts/subject-operation/receipt.json \\
  --root /logs/artifacts \\
  && python3 /tests/verify_subject_operation.py; then
  echo 1 > /logs/verifier/reward.txt
else
  echo 0 > /logs/verifier/reward.txt
  exit 1
fi
"""
    write_bytes(task_root / "tests/test.sh", test_sh.encode())
    write_bytes(
        task_root / "tests/Dockerfile",
        b"FROM python:3.12-slim\nRUN pip install --no-cache-dir PyYAML==6.0.3\nCOPY . /tests\n",
    )
    return {
        "taskId": case["taskId"],
        "requestId": case["requestId"],
        "requestRevision": revision,
        "topologyRequirement": case["topology"],
        "mode": case["mode"],
        "pattern": case["pattern"],
        "roleCount": len(roles),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo-root", default=".")
    parser.add_argument("--output", required=True)
    parser.add_argument(
        "--adapter-path",
        help=(
            "Exact subject_operation_agent.py to bind into task revisions. "
            "Defaults to the materializer sibling and fails closed when absent."
        ),
    )
    args = parser.parse_args()
    repo = Path(args.repo_root).resolve()
    output = Path(args.output).resolve()
    adapter_path = Path(args.adapter_path).resolve() if args.adapter_path else None
    output.mkdir(parents=True, exist_ok=True)
    manifest = {
        "kind": "harbor-subject-operation-pilot-manifest/v1",
        "schemaVersion": 1,
        "harborVersion": "0.22.0",
        "agentImportPath": "subject_operation_agent:SubjectTopologyHarborAgent",
        "adapterBindingPath": str(
            adapter_path
            if adapter_path is not None
            else Path(__file__).with_name("subject_operation_agent.py").resolve()
        ),
        "model": "gpt-5.6-luna",
        "tasks": [
            materialize_case(repo, output, case, adapter_path)
            for case in CASES.values()
        ],
        "authorityEffect": "none",
    }
    write_bytes(output / "pilot-manifest.json", canonical_json(manifest))
    print(json.dumps(manifest, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
