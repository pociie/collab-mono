#!/usr/bin/env python3
"""Validate typed subject topology operation evidence without controller collapse."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path


PATTERN_MINIMUMS = {
    "pipeline": {"assignment_acknowledgement", "contribution_packet", "handoff_packet", "resource_settlement"},
    "generator_validator": {"assignment_acknowledgement", "contribution_packet", "validation_packet", "resource_settlement"},
    "fan_out_fan_in": {"member_qualification", "assignment_acknowledgement", "contribution_packet", "aggregation", "resource_settlement"},
    "expert_pool": {"member_qualification", "assignment_acknowledgement", "contribution_packet", "aggregation", "resource_settlement"},
    "supervisor": {"member_qualification", "delegation_packet", "assignment_acknowledgement", "contribution_packet", "aggregation", "resource_settlement"},
    "hierarchical_delegation": {"member_qualification", "delegation_packet", "assignment_acknowledgement", "contribution_packet", "handoff_packet", "aggregation", "resource_settlement"},
}


PROFILE_APPLICATION_FIELDS = {
    "kind", "schemaVersion", "applicationId", "actorRef", "roleId",
    "profileRef", "responsibilityClass", "agentArchitectureRef",
    "runtimeOperationRef", "runtimeOperationDigest", "actorClass",
    "profileApplied", "benchmarkVerifier", "authorityEffect",
}


def check(record, profile_application_records=None):
    findings = []
    profile_application_records = profile_application_records or {}
    subject = record.get("subject", {})
    controller = record.get("controller", {})
    events = record.get("events", [])
    operation = record.get("operation", {})
    settlement = record.get("settlement", {})
    pattern = subject.get("workflowPatternId")
    expected = PATTERN_MINIMUMS.get(pattern)
    required = set(operation.get("requiredEventFamilies", []))
    observed = {item.get("eventFamily") for item in events if isinstance(item, dict)}
    reported_observed = set(operation.get("observedEventFamilies", []))
    event_digests = [item.get("eventDigest") for item in events if isinstance(item, dict)]
    role_bindings = subject.get("roleBindings", [])
    role_map = {}
    actor_refs = set()
    if not isinstance(role_bindings, list):
        findings.append("subject role bindings are invalid")
        role_bindings = []
    for binding in role_bindings:
        if not isinstance(binding, dict):
            findings.append("subject role binding is invalid")
            continue
        role_id = binding.get("roleId")
        actor_ref = binding.get("actorRef")
        profile_ref = binding.get("profileRef")
        profile_application_ref = binding.get("profileApplicationEvidenceRef")
        profile_application_digest = binding.get("profileApplicationEvidenceDigest")
        if (
            not isinstance(role_id, str)
            or not role_id
            or role_id in role_map
            or not isinstance(actor_ref, str)
            or not actor_ref.startswith("subject-agent:")
            or actor_ref in actor_refs
            or not isinstance(profile_ref, str)
            or not profile_ref.startswith("artifacts/agents/")
            or not isinstance(profile_application_ref, str)
            or not profile_application_ref.startswith((".collab/memory/", "artifacts/"))
            or not isinstance(profile_application_digest, str)
            or not profile_application_digest.startswith("sha256:")
            or len(profile_application_digest) != 71
        ):
            findings.append("subject role binding identity is invalid or duplicated")
            continue
        role_map[role_id] = binding
        actor_refs.add(actor_ref)
        evidence = profile_application_records.get(profile_application_ref)
        if not isinstance(evidence, dict) or set(evidence) != PROFILE_APPLICATION_FIELDS:
            findings.append("subject role profile application evidence is missing or invalid")
            continue
        expected_values = {
            "kind": "subject-agent-profile-application-evidence/v1",
            "schemaVersion": 1,
            "actorRef": actor_ref,
            "roleId": role_id,
            "profileRef": profile_ref,
            "responsibilityClass": binding.get("responsibilityClass"),
            "agentArchitectureRef": subject.get("agentArchitectureRef"),
            "actorClass": "subject_agent",
            "profileApplied": True,
            "benchmarkVerifier": False,
            "authorityEffect": "none",
        }
        if any(evidence.get(key) != value for key, value in expected_values.items()):
            findings.append("subject role profile application evidence does not match the operated Agent binding")
        runtime_digest = evidence.get("runtimeOperationDigest")
        if (
            not isinstance(evidence.get("applicationId"), str)
            or not evidence.get("applicationId")
            or not isinstance(evidence.get("runtimeOperationRef"), str)
            or not evidence.get("runtimeOperationRef").startswith("agent-runtime:")
            or not isinstance(runtime_digest, str)
            or not runtime_digest.startswith("sha256:")
            or len(runtime_digest) != 71
        ):
            findings.append("subject role profile application runtime evidence is invalid")

    if record.get("kind") != "subject-topology-operation-receipt/v1" or record.get("authorityEffect") != "none":
        findings.append("receipt kind or authority effect is invalid")
    if expected is None or required != expected:
        findings.append("required event families do not match the Workflow pattern minimum")
    if reported_observed != observed:
        findings.append("reported observed event families do not match events")
    if operation.get("eventDigests") != sorted(event_digests) or len(event_digests) != len(set(event_digests)):
        findings.append("operation event digest projection is incomplete duplicated or unstable")
    if controller.get("countedAsSubjectOperation") is not False:
        findings.append("controller events cannot count as subject operation")
    if controller.get("agentArchitectureRef") in {subject.get("agentArchitectureRef"), subject.get("agentSwarmRef")}:
        findings.append("controller and subject topology identities are collapsed")
    if subject.get("agentSwarmRef") is None and subject.get("agentSwarmDigest") is not None:
        findings.append("absent subject Swarm cannot carry a digest")
    status = operation.get("status")
    if status in {"partially_operated", "operated"} and not role_map:
        findings.append("operated subject topology requires exact role actor profile bindings")
    for event in events:
        if not isinstance(event, dict):
            continue
        role_id = event.get("roleId")
        binding = role_map.get(role_id)
        if binding is None or binding.get("actorRef") != event.get("actorRef"):
            findings.append("subject event actor is not bound to the reported role and Agent profile")
    if pattern == "generator_validator" and events:
        contributors = {
            event.get("actorRef")
            for event in events
            if isinstance(event, dict) and event.get("eventFamily") == "contribution_packet"
        }
        validators = {
            event.get("actorRef")
            for event in events
            if isinstance(event, dict) and event.get("eventFamily") == "validation_packet"
        }
        if not contributors or not validators or contributors & validators:
            findings.append("generator and validator operation actors must be distinct")
    complete = expected is not None and expected.issubset(observed) and settlement.get("state") == "settled" and not settlement.get("unsettledResourceRefs")
    if status == "operated" and not complete:
        findings.append("operated claim lacks complete typed event and settlement evidence")
    if status == "partially_operated" and (not events or complete):
        findings.append("partial operation claim is inconsistent")
    if status == "not_operated" and events:
        findings.append("not-operated claim cannot carry subject events")
    return findings


def load_profile_application_records(record, root):
    root = Path(root).resolve()
    application_records = {}
    findings = []
    for binding in record.get("subject", {}).get("roleBindings", []):
        if not isinstance(binding, dict):
            continue
        ref = binding.get("profileApplicationEvidenceRef")
        expected_digest = binding.get("profileApplicationEvidenceDigest")
        if not isinstance(ref, str):
            continue
        candidate = (root / ref).resolve()
        if root not in candidate.parents or not candidate.is_file():
            findings.append("subject role profile application evidence ref is unresolved or non-portable")
            continue
        raw = candidate.read_bytes()
        observed_digest = f"sha256:{hashlib.sha256(raw).hexdigest()}"
        if observed_digest != expected_digest:
            findings.append("subject role profile application evidence digest does not match content")
            continue
        try:
            application_records[ref] = json.loads(raw)
        except (UnicodeDecodeError, json.JSONDecodeError):
            findings.append("subject role profile application evidence is not valid JSON")
    return application_records, findings


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("receipt")
    args = parser.parse_args()
    receipt_path = Path(args.receipt)
    record = json.loads(receipt_path.read_text(encoding="utf-8"))
    application_records, findings = load_profile_application_records(record, Path.cwd())
    findings.extend(check(record, application_records))
    if findings:
        print("\n".join(findings))
        return 1
    print("Subject topology operation receipt check passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
