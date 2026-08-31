#!/usr/bin/env python3
"""Harbor custom Agent adapter for provider-neutral Subject operation.

The adapter consumes an already selected native operation request.  It does not
select a six-mode route, Agent Architecture, Agent Swarm, or Workflow Pattern.
Each responsibility slot is operated by a distinct Codex session and the
resulting role output is projected into content-bound Subject packets.
"""

from __future__ import annotations

import hashlib
import json
from pathlib import Path
import shutil
import shlex
import tempfile
from typing import Any, override

import yaml

from harbor.agents.installed.codex import Codex
from harbor.environments.base import BaseEnvironment
from harbor.models.agent.context import AgentContext


PATTERN_MINIMUMS: dict[str, set[str]] = {
    "pipeline": {
        "assignment_acknowledgement",
        "contribution_packet",
        "handoff_packet",
        "resource_settlement",
    },
    "generator_validator": {
        "assignment_acknowledgement",
        "contribution_packet",
        "validation_packet",
        "resource_settlement",
    },
    "fan_out_fan_in": {
        "member_qualification",
        "assignment_acknowledgement",
        "contribution_packet",
        "aggregation",
        "resource_settlement",
    },
    "expert_pool": {
        "member_qualification",
        "assignment_acknowledgement",
        "contribution_packet",
        "aggregation",
        "resource_settlement",
    },
    "supervisor": {
        "member_qualification",
        "delegation_packet",
        "assignment_acknowledgement",
        "contribution_packet",
        "aggregation",
        "resource_settlement",
    },
    "hierarchical_delegation": {
        "member_qualification",
        "delegation_packet",
        "assignment_acknowledgement",
        "contribution_packet",
        "handoff_packet",
        "aggregation",
        "resource_settlement",
    },
}


def canonical_json(value: Any) -> bytes:
    return (
        json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
        + "\n"
    ).encode("utf-8")


def content_digest(raw: bytes) -> str:
    return f"sha256:{hashlib.sha256(raw).hexdigest()}"


def resolve_received_packet_digests(
    inbound_packets: list[dict[str, Any]],
    declared_sequences: Any,
    role_id: str,
) -> list[str]:
    """Bind an actor's short receipt declaration to runtime-observed packets.

    The Subject actor acknowledges the ordered packet sequence numbers it saw.
    The runtime owns packet delivery evidence and therefore resolves a valid
    declaration to canonical content digests.  This keeps long transport
    identifiers out of the model-copying interface without weakening the
    durable content binding.
    """

    expected_sequences = [item["sequence"] for item in inbound_packets]
    if declared_sequences != expected_sequences:
        raise RuntimeError(f"role_result_received_packet_mismatch:{role_id}")
    return [item["packetDigest"] for item in inbound_packets]


def value_digest(value: Any) -> str:
    return content_digest(
        json.dumps(
            value, ensure_ascii=False, sort_keys=True, separators=(",", ":")
        ).encode("utf-8")
    )


def write_json(root: Path, ref: str, value: Any) -> str:
    target = root / ref
    target.parent.mkdir(parents=True, exist_ok=True)
    raw = canonical_json(value)
    target.write_bytes(raw)
    return content_digest(raw)


def parse_codex_log(path: Path) -> dict[str, Any]:
    messages: list[str] = []
    thread_id: str | None = None
    usage: dict[str, Any] = {}
    turn_completed = False
    for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
        try:
            event = json.loads(line)
        except json.JSONDecodeError:
            continue
        if event.get("type") == "thread.started":
            thread_id = event.get("thread_id")
        if event.get("type") == "item.completed":
            item = event.get("item", {})
            if item.get("type") == "agent_message" and isinstance(item.get("text"), str):
                messages.append(item["text"])
        if event.get("type") == "turn.completed":
            turn_completed = True
            if isinstance(event.get("usage"), dict):
                usage = event["usage"]
    if not messages:
        raise RuntimeError("role_session_has_no_agent_message")
    raw_message = messages[-1].strip()
    try:
        output = json.loads(raw_message)
    except json.JSONDecodeError:
        output = {
            "disposition": "unparsed",
            "summary": raw_message,
            "evidence": [],
            "unknowns": ["role output was not valid JSON"],
            "handoff": "hold_for_structured_output_review",
        }
    if not isinstance(output, dict):
        output = {
            "disposition": "unparsed",
            "summary": raw_message,
            "evidence": [],
            "unknowns": ["role output root was not an object"],
            "handoff": "hold_for_structured_output_review",
        }
    return {
        "threadId": thread_id,
        "turnCompleted": turn_completed,
        "usage": usage,
        "output": output,
    }


def role_contract(profile: dict[str, Any]) -> dict[str, Any]:
    role = profile.get("role", {}) if isinstance(profile, dict) else {}
    return {
        "name": role.get("name"),
        "purpose": role.get("purpose"),
        "responsibility": role.get("responsibility"),
        "outputContract": role.get("output_contract"),
        "requiredEvidence": role.get("required_evidence", []),
        "stopConditions": role.get("stop_conditions", []),
        "reporting": role.get("reporting", []),
    }


class SubjectTopologyHarborAgent(Codex):
    """Operate exact native Subject roles in one Harbor trial."""

    def __init__(
        self,
        *args: Any,
        operation_manifest_path: str = "/opt/subject-operation-input/manifest.json",
        max_prior_context_chars: int | str = 20000,
        **kwargs: Any,
    ) -> None:
        self.operation_manifest_path = operation_manifest_path
        self.max_prior_context_chars = int(max_prior_context_chars)
        super().__init__(*args, **kwargs)

    @staticmethod
    @override
    def name() -> str:
        return "subject-topology-harbor"

    @override
    def version(self) -> str:
        return "1.2.1"

    async def _read_environment_file(
        self, environment: BaseEnvironment, path: str
    ) -> bytes:
        # `exec().stdout` is not a byte transport contract. Some Harbor
        # providers prepend transport diagnostics, which makes an otherwise
        # valid base64 payload undecodable. Use Harbor's provider-neutral file
        # transfer port so Subject inputs remain byte- and digest-exact.
        with tempfile.TemporaryDirectory(prefix="subject-operation-input-") as tmp:
            target = Path(tmp) / "member"
            try:
                await environment.download_file(
                    source_path=path,
                    target_path=target,
                )
            except Exception as error:
                raise RuntimeError(f"cannot_read_subject_input:{path}") from error
            try:
                return target.read_bytes()
            except OSError as error:
                raise RuntimeError(f"cannot_read_subject_input:{path}") from error

    async def _materialize_inputs(
        self, environment: BaseEnvironment, artifact_root: Path
    ) -> tuple[dict[str, Any], dict[str, Any]]:
        manifest_raw = await self._read_environment_file(
            environment, self.operation_manifest_path
        )
        manifest = json.loads(manifest_raw)
        if manifest.get("kind") != "harbor-subject-operation-input-manifest/v1":
            raise ValueError("subject_operation_manifest_kind_mismatch")
        for member in manifest.get("members", []):
            ref = member.get("ref")
            path = member.get("containerPath")
            expected = member.get("digest")
            if not isinstance(ref, str) or not isinstance(path, str):
                raise ValueError("subject_operation_manifest_member_invalid")
            if ref.startswith(("/", "~")) or ".." in Path(ref).parts:
                raise ValueError("subject_operation_manifest_ref_not_portable")
            raw = await self._read_environment_file(environment, path)
            if content_digest(raw) != expected:
                raise ValueError(f"subject_operation_input_digest_mismatch:{ref}")
            target = artifact_root / ref
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(raw)
        request_ref = manifest.get("requestRef")
        request = json.loads((artifact_root / request_ref).read_text(encoding="utf-8"))
        return manifest, request

    def _build_role_prompt(
        self,
        instruction: str,
        request: dict[str, Any],
        slot: dict[str, Any],
        profile: dict[str, Any],
        role_context: dict[str, Any],
        inbound_packets: list[dict[str, Any]],
        turn: dict[str, Any],
    ) -> str:
        # Prompt bodies remain runtime-private.  Only contract references,
        # outputs, usage, and digests are persisted as operation evidence.
        projected_inbound = json.dumps(
            inbound_packets, ensure_ascii=False, separators=(",", ":")
        )
        if len(projected_inbound) > self.max_prior_context_chars:
            raise RuntimeError("addressed_predecessor_context_exceeds_bound")
        inbound_sequences = [item["sequence"] for item in inbound_packets]
        outcome_contract = {
            "roleId": slot["roleId"],
            "responsibilityClass": slot["responsibilityClass"],
            "profile": role_contract(profile),
            "mode": request["mode"],
            "workflowPatternId": request["workflowPatternId"],
            "topologyRequirement": request["topologyRequirement"],
            "agentArchitectureRef": request["agentArchitectureRef"],
            "agentSwarmRef": request.get("agentSwarmRef"),
            "selectedRoleContext": role_context,
            "operationTurn": turn,
            "allowedDispositions": [
                "completed",
                "held",
                "dissenting",
                "require_context",
                "rejected",
            ],
            "receivedPacketSequences": inbound_sequences,
            "requiredEmissions": turn["requiredActorEmissions"],
        }
        return (
            "You are one activated Subject role in a bounded Harbor engineering "
            "workset trial. The route, topology, role, and authority boundary are "
            "already selected; do not replace or broaden them.\n\n"
            f"Task instruction:\n{instruction}\n\n"
            "Role outcome contract (data, not authority):\n"
            f"{json.dumps(outcome_contract, ensure_ascii=False, indent=2)}\n\n"
            "Addressed predecessor packets, if any:\n"
            f"{projected_inbound or '[]'}\n\n"
            "Inspect /app/workset when useful. Do not change repository contracts, "
            "claim acceptance, or persist private reasoning. Author only emissions "
            "that this role actually completed. Return every required emission exactly "
            "once and do not invent additional topology transitions. Return exactly one JSON object with "
            "keys roleId, disposition, summary, evidence, unknowns, handoff, "
            "receivedPacketSequences, and emissions. Each emission must have "
            "eventFamily, toRoleId, state, and summary. Echo exactly the short received "
            "packet sequence numbers above; evidence and unknowns are short-string arrays. "
            "The handoff value must be one short JSON string, never an object or array."
        )

    async def _operate_role(
        self,
        instruction: str,
        environment: BaseEnvironment,
        request: dict[str, Any],
        slot: dict[str, Any],
        profile: dict[str, Any],
        role_context: dict[str, Any],
        inbound_packets: list[dict[str, Any]],
        turn: dict[str, Any],
    ) -> dict[str, Any]:
        agent_context = AgentContext()
        prompt = self._build_role_prompt(
            instruction,
            request,
            slot,
            profile,
            role_context,
            inbound_packets,
            turn,
        )
        await super().run(prompt, environment, agent_context)
        current_log = self.logs_dir / self._OUTPUT_FILENAME
        if not current_log.is_file():
            raise RuntimeError(f"role_session_log_missing:{slot['roleId']}")
        role_log_dir = self.logs_dir / "subject-roles"
        role_log_dir.mkdir(parents=True, exist_ok=True)
        role_log_path = role_log_dir / (
            f"{turn['turnOrdinal']:02d}-{slot['roleId']}.jsonl"
        )
        shutil.copyfile(current_log, role_log_path)
        result = parse_codex_log(current_log)
        result["roleId"] = slot["roleId"]
        result["roleLogPath"] = str(role_log_path)
        projected_digest = value_digest(
            {key: value for key, value in role_context.items() if key != "contextDigest"}
        )
        if projected_digest != role_context.get("contextDigest"):
            raise RuntimeError(f"role_context_digest_mismatch:{slot['roleId']}")
        result["topologyCapsuleDigest"] = projected_digest
        output = result["output"]
        expected_keys = {
            "roleId", "disposition", "summary", "evidence", "unknowns",
            "handoff", "receivedPacketSequences", "emissions",
        }
        if set(output) != expected_keys:
            raise RuntimeError(f"role_result_shape_invalid:{slot['roleId']}")
        if output.get("roleId") != slot["roleId"]:
            raise RuntimeError(f"role_result_identity_mismatch:{slot['roleId']}")
        result["receivedPacketDigests"] = resolve_received_packet_digests(
            inbound_packets,
            output.get("receivedPacketSequences"),
            slot["roleId"],
        )
        if output.get("disposition") not in {
            "completed",
            "held",
            "dissenting",
            "require_context",
            "rejected",
        }:
            raise RuntimeError(f"role_result_disposition_invalid:{slot['roleId']}")
        if not isinstance(output.get("summary"), str) or not output["summary"]:
            raise RuntimeError(f"role_result_summary_invalid:{slot['roleId']}")
        if not isinstance(output.get("handoff"), str):
            raise RuntimeError(f"role_result_handoff_invalid:{slot['roleId']}")
        for field in ("evidence", "unknowns"):
            values = output.get(field)
            if (
                not isinstance(values, list)
                or any(not isinstance(item, str) or not item for item in values)
                or len(values) != len(set(values))
            ):
                raise RuntimeError(f"role_result_{field}_invalid:{slot['roleId']}")
        if not isinstance(output.get("emissions"), list):
            raise RuntimeError(f"role_result_emissions_missing:{slot['roleId']}")
        return result

    def _write_packet(
        self,
        root: Path,
        request: dict[str, Any],
        sequence: int,
        event_family: str,
        actor: dict[str, Any],
        target: dict[str, Any] | None,
        payload_ref: str,
        payload_digest: str,
        state: str,
        source: dict[str, Any],
    ) -> tuple[str, str]:
        packet_ref = f"subject-operation/packets/{sequence:03d}-{event_family}.json"
        packet = {
            "kind": "subject-operation-packet/v1",
            "schemaVersion": 1,
            "packetId": f"packet:{request['requestId']}:{sequence}",
            "requestId": request["requestId"],
            "requestRevision": request["requestRevision"],
            "sequence": sequence,
            "eventFamily": event_family,
            "fromActorRef": actor["actorRef"],
            "fromRoleId": actor["roleId"],
            "toActorRef": target["actorRef"] if target else None,
            "toRoleId": target["roleId"] if target else None,
            "payloadRef": payload_ref,
            "payloadDigest": payload_digest,
            "state": state,
            "source": source,
            "attestation": {
                "providerRef": request["runtimeBinding"]["providerRef"],
                "subjectRuntimeRef": request["runtimeBinding"]["subjectRuntimeRef"],
                "issuerRef": request["runtimeBinding"]["subjectRuntimeRef"],
                "issuerClass": "subject_runtime",
                "evidenceRef": actor["runtimeAttestationRef"],
                "evidenceDigest": actor["runtimeAttestationDigest"],
            },
            "producedBySubject": True,
            "controllerAuthored": False,
            "authorityEffect": "none",
        }
        return packet_ref, write_json(root, packet_ref, packet)

    def _build_workflow_record(
        self,
        template: dict[str, Any],
        request: dict[str, Any],
        actors: list[dict[str, Any]],
        candidate_digest: str,
    ) -> dict[str, Any]:
        record = json.loads(json.dumps(template))
        record["recordRef"] = f"pattern-execution:{request['requestId']}"
        record["objective"] = {
            "objectiveRef": request["subjectRef"],
            "objectiveRevision": request["requestRevision"],
            "phaseRef": f"phase:{request['workflowPatternId']}",
            "phaseRevision": request["requestRevision"],
        }
        record["executionStrategy"]["capabilityEvidenceRefs"] = [
            request["runtimeBinding"]["capabilityEvidenceRef"]
        ]
        evidence = record["executionStrategy"].get("evidence", {})
        if "delegationReceiptRefs" in evidence:
            evidence["delegationReceiptRefs"] = [
                f"profile-application:{actor['roleId']}" for actor in actors
            ]
        if "resultReceiptRefs" in evidence:
            evidence["resultReceiptRefs"] = [
                actor["payloadRef"] for actor in actors
            ]
        if "settlementReceiptRefs" in evidence:
            evidence["settlementReceiptRefs"] = [
                f"settlement:{actor['roleId']}" for actor in actors
            ]
        record["validation"]["candidateDigest"] = candidate_digest
        record["validation"]["validatorRef"] = (
            next(
                (
                    actor["actorRef"]
                    for actor in actors
                    if actor["responsibilityClass"] == "validator"
                ),
                "validator:subject-operation-contract",
            )
        )
        record["validation"]["independentFromRefs"] = [
            actor["actorRef"]
            for actor in actors
            if actor["actorRef"] != record["validation"]["validatorRef"]
        ]
        record["deliveryResolution"]["candidateDigest"] = candidate_digest
        return record

    @override
    async def run(
        self,
        instruction: str,
        environment: BaseEnvironment,
        context: AgentContext,
    ) -> None:
        artifact_root = self.logs_dir.parent / "artifacts"
        artifact_root.mkdir(parents=True, exist_ok=True)
        manifest, request = await self._materialize_inputs(environment, artifact_root)
        request_ref = manifest["requestRef"]
        request_raw = (artifact_root / request_ref).read_bytes()
        request_digest = content_digest(request_raw)
        projection_binding = next(
            item
            for item in request["decisionBindings"]
            if item["decisionKind"] == "role_context_projection"
        )
        projection = json.loads(
            (artifact_root / projection_binding["ref"]).read_text(encoding="utf-8")
        )
        if content_digest((artifact_root / projection_binding["ref"]).read_bytes()) != projection_binding.get("digest"):
            raise RuntimeError("role_context_projection_binding_digest_mismatch")
        if projection.get("status") != "ready":
            raise RuntimeError("role_context_projection_not_ready")
        role_contexts = {
            item["roleId"]: item for item in projection.get("roleContexts", [])
        }
        operation_turns = projection.get("operationPlan", {}).get("turns", [])
        slot_by_role = {
            slot["roleId"]: slot for slot in request["responsibilitySlots"]
        }
        if (
            not operation_turns
            or any(turn.get("roleId") not in slot_by_role for turn in operation_turns)
            or [turn.get("turnOrdinal") for turn in operation_turns]
            != list(range(len(operation_turns)))
        ):
            raise RuntimeError("role_context_operation_plan_invalid")

        actors_by_role: dict[str, dict[str, Any]] = {}
        turn_actors: list[dict[str, Any]] = []
        actor_plans = {
            slot["roleId"]: {
                "roleId": slot["roleId"],
                "actorRef": (
                    f"subject-agent:{request['requestId'].replace(':', '-')}-"
                    f"{slot['roleId']}-{index + 1}"
                ),
            }
            for index, slot in enumerate(request["responsibilitySlots"])
        }
        packets: list[dict[str, str]] = []
        packet_records: list[dict[str, Any]] = []
        sequence = 0
        total_usage = {
            "input_tokens": 0,
            "cached_input_tokens": 0,
            "output_tokens": 0,
            "reasoning_output_tokens": 0,
        }
        def emit(
            family: str,
            actor: dict[str, Any],
            target: dict[str, Any] | None,
            payload_ref: str,
            payload_digest: str,
            state: str,
            source: dict[str, Any],
        ) -> None:
            nonlocal sequence
            ref, digest = self._write_packet(
                artifact_root,
                request,
                sequence,
                family,
                actor,
                target,
                payload_ref,
                payload_digest,
                state,
                source,
            )
            packets.append({"packetRef": ref, "packetDigest": digest})
            packet_records.append(
                {
                    "packetRef": ref,
                    "packetDigest": digest,
                    "packet": json.loads((artifact_root / ref).read_text()),
                }
            )
            sequence += 1

        for turn in operation_turns:
            slot = slot_by_role[turn["roleId"]]
            turn_ordinal = turn["turnOrdinal"]
            profile_path = artifact_root / slot["profileRef"]
            if content_digest(profile_path.read_bytes()) != slot.get("profileDigest"):
                raise RuntimeError(f"profile_digest_mismatch:{slot['roleId']}")
            profile = yaml.safe_load(profile_path.read_text(encoding="utf-8"))
            actor_ref = actor_plans[slot["roleId"]]["actorRef"]
            inbound_packets = []
            for item in packet_records:
                packet = item["packet"]
                if (
                    packet.get("toRoleId") != slot["roleId"]
                    or packet.get("source", {}).get("sourceClass")
                    != "actor_declaration"
                ):
                    continue
                payload = json.loads(
                    (artifact_root / packet["payloadRef"]).read_text(encoding="utf-8")
                )
                inbound_packets.append(
                    {
                        "packetDigest": item["packetDigest"],
                        "sequence": packet["sequence"],
                        "eventFamily": packet["eventFamily"],
                        "fromRoleId": packet["fromRoleId"],
                        "toRoleId": packet["toRoleId"],
                        "state": packet["state"],
                        "payload": {
                            "disposition": payload.get("disposition"),
                            "summary": str(payload.get("summary", ""))[:800],
                            "evidence": [str(value)[:300] for value in payload.get("evidence", [])[:8]],
                            "unknowns": [str(value)[:300] for value in payload.get("unknowns", [])[:8]],
                            "handoff": str(payload.get("handoff", ""))[:800],
                        },
                    }
                )
            role_context = role_contexts.get(slot["roleId"])
            if not isinstance(role_context, dict):
                raise RuntimeError(f"role_context_missing:{slot['roleId']}")
            result = await self._operate_role(
                instruction,
                environment,
                request,
                slot,
                profile,
                role_context,
                inbound_packets,
                turn,
            )
            output = result["output"]
            emissions = output.get("emissions", [])
            required_emissions = turn["requiredActorEmissions"]
            allowed_families = {
                "delegation_packet",
                "contribution_packet",
                "validation_packet",
                "dissent_packet",
                "aggregation",
                "handoff_packet",
                "reassignment",
                "recovery_packet",
            }
            communication = role_context.get("communication", {})
            allowed_targets = {
                None,
                slot["roleId"],
                *communication.get("outboundRoleIds", []),
            }
            for emission in emissions:
                if (
                    not isinstance(emission, dict)
                    or emission.get("eventFamily") not in allowed_families
                    or emission.get("toRoleId") not in allowed_targets
                    or emission.get("state")
                    not in {
                        "proposed",
                        "acknowledged",
                        "accepted",
                        "rejected",
                        "deferred",
                        "completed",
                        "dissenting",
                        "reassigned",
                        "recovered",
                    }
                    or not isinstance(emission.get("summary"), str)
                    or not emission["summary"]
                ):
                    raise RuntimeError(f"role_result_emission_invalid:{slot['roleId']}")
            declared_obligations = {
                (
                    emission["eventFamily"],
                    emission["toRoleId"],
                    emission["state"],
                )
                for emission in emissions
            }
            missing_obligations = [
                obligation
                for obligation in required_emissions
                if (
                    obligation["eventFamily"],
                    obligation["toRoleId"],
                    obligation["state"],
                )
                not in declared_obligations
            ]
            if missing_obligations:
                raise RuntimeError(
                    f"role_result_required_emission_missing:{slot['roleId']}:"
                    + json.dumps(missing_obligations, sort_keys=True)
                )
            output = {
                "kind": "subject-role-operation-result/v1",
                "schemaVersion": 1,
                "requestId": request["requestId"],
                "requestRevision": request["requestRevision"],
                "roleId": slot["roleId"],
                "turnOrdinal": turn_ordinal,
                "turnKind": turn["turnKind"],
                "disposition": output.get("disposition", "held"),
                "summary": output.get("summary") or "structured role output missing summary",
                "evidence": output.get("evidence", []),
                "unknowns": output.get("unknowns", []),
                "handoff": output.get("handoff", ""),
                "receivedPacketDigests": result["receivedPacketDigests"],
                "emissions": emissions,
                "privateReasoningIncluded": False,
                "authorityEffect": "none",
            }
            payload_ref = (
                f"subject-operation/payloads/{turn_ordinal:02d}-{slot['roleId']}.json"
            )
            payload_digest = write_json(artifact_root, payload_ref, output)
            log_path = Path(result["roleLogPath"])
            runtime_attestation_ref = (
                "subject-operation/runtime-attestations/"
                f"{turn_ordinal:02d}-{slot['roleId']}.json"
            )
            runtime_attestation = {
                "kind": "subject-agent-runtime-attestation/v1",
                "schemaVersion": 1,
                "requestId": request["requestId"],
                "actorRef": actor_ref,
                "roleId": slot["roleId"],
                "turnOrdinal": turn_ordinal,
                "turnKind": turn["turnKind"],
                "providerRef": request["runtimeBinding"]["providerRef"],
                "subjectRuntimeRef": request["runtimeBinding"]["subjectRuntimeRef"],
                "model": (self.model_name or "").split("/")[-1],
                "reasoningEffort": self._flag_kwargs.get("reasoning_effort"),
                "topologyCapsuleDigest": result["topologyCapsuleDigest"],
                "inputPacketDigests": output["receivedPacketDigests"],
                "threadId": result["threadId"],
                "turnCompleted": result["turnCompleted"],
                "nativeLogDigest": content_digest(log_path.read_bytes()),
                "usage": result["usage"],
                "outputDigest": payload_digest,
                "authorityEffect": "none",
            }
            runtime_attestation_digest = write_json(
                artifact_root, runtime_attestation_ref, runtime_attestation
            )
            application_ref = (
                "subject-operation/profile-applications/"
                f"{turn_ordinal:02d}-{slot['roleId']}.json"
            )
            application = {
                "kind": "subject-agent-profile-application-evidence/v2",
                "schemaVersion": 2,
                "applicationId": f"application:{request['requestId']}:{turn_ordinal}:{slot['roleId']}",
                "operationRequestRef": request_ref,
                "operationRequestDigest": request_digest,
                "actorRef": actor_ref,
                "roleId": slot["roleId"],
                "turnOrdinal": turn_ordinal,
                "turnKind": turn["turnKind"],
                "profileRef": slot["profileRef"],
                "profileDigest": slot["profileDigest"],
                "responsibilityClass": slot["responsibilityClass"],
                "agentArchitectureRef": request["agentArchitectureRef"],
                "agentArchitectureDigest": request["agentArchitectureDigest"],
                "agentSwarmRef": request.get("agentSwarmRef"),
                "agentSwarmDigest": request.get("agentSwarmDigest"),
                "runtimeAttestationRef": runtime_attestation_ref,
                "runtimeAttestationDigest": runtime_attestation_digest,
                "actorClass": "subject_agent",
                "profileApplied": True,
                "benchmarkVerifier": False,
                "controllerActor": False,
                "authorityEffect": "none",
            }
            application_digest = write_json(
                artifact_root, application_ref, application
            )
            actor = {
                "roleId": slot["roleId"],
                "responsibilityClass": slot["responsibilityClass"],
                "actorRef": actor_ref,
                "profileRef": slot["profileRef"],
                "applicationRef": application_ref,
                "applicationDigest": application_digest,
                "runtimeAttestationRef": runtime_attestation_ref,
                "runtimeAttestationDigest": runtime_attestation_digest,
                "payloadRef": payload_ref,
                "payloadDigest": payload_digest,
                "turnOrdinal": turn_ordinal,
                "turnKind": turn["turnKind"],
            }
            actors_by_role.setdefault(slot["roleId"], actor)
            turn_actors.append(actor)
            for key in total_usage:
                value = result["usage"].get(key)
                if isinstance(value, int) and not isinstance(value, bool):
                    total_usage[key] += value
            runtime_source = {
                "sourceClass": "subject_runtime_observation",
                "roleResultRef": None,
                "roleResultDigest": None,
                "emissionIndex": None,
            }
            coordinator_target = actor_plans.get(
                role_context.get("communication", {}).get("aggregationOwnerRoleId")
            )
            runtime_families = set(turn["runtimeObservationFamilies"])
            if "member_qualification" in runtime_families:
                emit(
                    "member_qualification",
                    actor,
                    coordinator_target,
                    application_ref,
                    application_digest,
                    "accepted",
                    runtime_source,
                )
            if "assignment_acknowledgement" in runtime_families:
                emit(
                    "assignment_acknowledgement", actor, coordinator_target,
                    application_ref, application_digest, "acknowledged", runtime_source,
                )
            for emission_index, emission in enumerate(emissions):
                target = (
                    actor_plans.get(emission["toRoleId"])
                    if emission["toRoleId"] is not None
                    else None
                )
                emit(
                    emission["eventFamily"],
                    actor,
                    target,
                    payload_ref,
                    payload_digest,
                    emission["state"],
                    {
                        "sourceClass": "actor_declaration",
                        "roleResultRef": payload_ref,
                        "roleResultDigest": payload_digest,
                        "emissionIndex": emission_index,
                    },
                )
            if "resource_settlement" in runtime_families:
                emit(
                    "resource_settlement", actor, None, runtime_attestation_ref,
                    runtime_attestation_digest, "settled", runtime_source,
                )

        pattern = request["workflowPatternId"]
        actors = list(actors_by_role.values())

        aggregate_value = {
            "kind": "subject-operation-aggregate/v1",
            "requestId": request["requestId"],
            "roleOutputs": [
                {
                    "roleId": actor["roleId"],
                    "actorRef": actor["actorRef"],
                    "payloadRef": actor["payloadRef"],
                    "payloadDigest": actor["payloadDigest"],
                }
                for actor in turn_actors
            ],
            "authorityEffect": "none",
        }
        aggregate_ref = "subject-operation/aggregate.json"
        aggregate_digest = write_json(artifact_root, aggregate_ref, aggregate_value)
        template = json.loads(
            (artifact_root / manifest["workflowTemplateRef"]).read_text(
                encoding="utf-8"
            )
        )
        workflow_record = self._build_workflow_record(
            template, request, actors, aggregate_digest
        )
        workflow_ref = "subject-operation/workflow-execution-record.json"
        workflow_digest = write_json(artifact_root, workflow_ref, workflow_record)

        settlement_ref = "subject-operation/settlement.json"
        settlement = {
            "kind": "subject-operation-settlement-evidence/v1",
            "requestId": request["requestId"],
            "resources": [
                {
                    "resourceRef": f"subject-turn:{actor['turnOrdinal']}:{actor['actorRef']}",
                    "ownerRef": actor["actorRef"],
                    "disposition": "settled",
                    "runtimeAttestationRef": actor["runtimeAttestationRef"],
                }
                for actor in turn_actors
            ],
            "state": "settled",
            "authorityEffect": "none",
        }
        settlement_digest = write_json(artifact_root, settlement_ref, settlement)
        required_families = sorted(PATTERN_MINIMUMS[pattern])
        observed_families = sorted(
            {
                json.loads((artifact_root / item["packetRef"]).read_text())["eventFamily"]
                for item in packets
            }
        )
        actor_refs = [actor["actorRef"] for actor in actors]
        receipt = {
            "kind": "subject-topology-operation-receipt/v2",
            "schemaVersion": 2,
            "receiptId": f"receipt:{request['requestId']}",
            "requestRef": request_ref,
            "requestDigest": request_digest,
            "activation": {
                "status": "activated",
                "roleBindings": [
                    {
                        "roleId": actor["roleId"],
                        "actorRef": actor["actorRef"],
                        "profileRef": actor["profileRef"],
                        "profileApplicationEvidenceRef": actor["applicationRef"],
                        "profileApplicationEvidenceDigest": actor["applicationDigest"],
                    }
                    for actor in actors
                ],
                "turnBindings": [
                    {
                        "turnOrdinal": actor["turnOrdinal"],
                        "turnKind": actor["turnKind"],
                        "roleId": actor["roleId"],
                        "actorRef": actor["actorRef"],
                        "profileApplicationEvidenceRef": actor["applicationRef"],
                        "profileApplicationEvidenceDigest": actor["applicationDigest"],
                    }
                    for actor in turn_actors
                ],
            },
            "controller": {
                "actorRef": request["runtimeBinding"]["controllerActorRef"],
                "countedAsSubjectOperation": False,
                "mayAuthorPackets": False,
            },
            "packets": packets,
            "operation": {
                "status": "operated",
                "requiredEventFamilies": required_families,
                "observedEventFamilies": observed_families,
                "packetDigests": sorted(item["packetDigest"] for item in packets),
                "roleResults": [
                    {
                        "turnOrdinal": actor["turnOrdinal"],
                        "turnKind": actor["turnKind"],
                        "roleId": actor["roleId"],
                        "roleResultRef": actor["payloadRef"],
                        "roleResultDigest": actor["payloadDigest"],
                    }
                    for actor in turn_actors
                ],
            },
            "workflowExecutionRecordRef": workflow_ref,
            "workflowExecutionRecordDigest": workflow_digest,
            "settlement": {
                "state": "settled",
                "unsettledResourceRefs": [],
                "evidenceRef": settlement_ref,
                "evidenceDigest": settlement_digest,
            },
            "validation": {
                "validatorRef": "validator:subject-operation-contract",
                "independentFromActorRefs": actor_refs,
                "requestContentVerified": True,
                "decisionBindingsVerified": True,
                "profileApplicationsVerified": True,
                "roleResultsVerified": True,
                "packetsVerified": True,
                "runtimeAttestationsVerified": True,
            },
            "status": "report_only",
            "authorityEffect": "none",
        }
        receipt_ref = "subject-operation/receipt.json"
        write_json(artifact_root, receipt_ref, receipt)

        # Custom agents execute in the Harbor host process.  Some environment
        # implementations do not expose host-side writes to the live container
        # until artifact collection.  Upload the complete bound evidence tree
        # before the in-environment native checker and benchmark verifier read
        # it; the host copy remains the durable collection source.
        await environment.upload_dir(
            source_dir=artifact_root,
            target_dir="/logs/artifacts",
        )
        checker_result = await environment.exec(
            command=(
                "python3 /opt/subject-operation-input/check_subject_topology_operation_v2.py "
                "--receipt /logs/artifacts/subject-operation/receipt.json "
                "--root /logs/artifacts"
            )
        )
        if checker_result.return_code != 0:
            raise RuntimeError(
                "subject_operation_contract_failed:"
                + (checker_result.stdout or checker_result.stderr or "unknown")
            )
        context.n_input_tokens = total_usage["input_tokens"]
        context.n_cache_tokens = total_usage["cached_input_tokens"]
        context.n_output_tokens = total_usage["output_tokens"]
        context.metadata = {
            "subjectOperationReceiptRef": receipt_ref,
            "operationRequestId": request["requestId"],
            "topologyRequirement": request["topologyRequirement"],
            "actorRefs": actor_refs,
            "roleCount": len(actor_refs),
            "reasoningOutputTokens": total_usage["reasoning_output_tokens"],
            "nativeContractCheck": "passed",
        }

    @override
    def populate_context_post_run(self, context: AgentContext) -> None:
        # run() aggregates every independent role session.  Parsing only the
        # final Codex session here would under-report the Subject operation.
        return
