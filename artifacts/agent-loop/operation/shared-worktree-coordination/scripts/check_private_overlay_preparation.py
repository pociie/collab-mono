#!/usr/bin/env python3
"""Evaluate a closed, report-only private-overlay preparation packet."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import subprocess
import sys
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath
from typing import Any, Iterable


SCHEMA_VERSION = "private-overlay-preparation/v1"
WAKE_CONDITIONS = {
    "integration_capacity_available",
    "live_writer_generation_advanced",
    "owner_resolution_recorded",
    "path_lease_released",
    "review_capacity_available",
    "semantic_predecessor_settled",
    "target_or_contract_revalidated",
}
NON_BLOCKING_DECISIONS = {
    "compatible_v1_report_only",
    "correction_candidate",
    "fast_forward",
    "gc_settlement_candidate",
    "no_op",
    "preparation_candidate",
    "promotion_candidate",
    "review_matches_overlay",
    "three_way_rebase",
    "wait_registered",
    "wake_recheck_required",
}
TERMINAL_OVERLAY_STATES = {
    "conflicted",
    "expired",
    "no_op",
    "promoted",
    "rejected",
    "stale",
    "superseded",
}
ROOT_KEYS = {
    "authority",
    "bindings",
    "compatibility",
    "correction",
    "effects",
    "evidenceRefs",
    "gc",
    "operation",
    "overlay",
    "privacy",
    "promotion",
    "reobservation",
    "review",
    "schemaVersion",
    "subject",
    "wake",
}


class InputError(ValueError):
    """The input is not a closed private-overlay-preparation packet."""


class EvaluationError(RuntimeError):
    """The selected Git repository could not be evaluated deterministically."""


@dataclass(frozen=True)
class Finding:
    code: str
    message: str


@dataclass(frozen=True)
class TreeEntry:
    mode: str
    object_type: str
    object_id: str


@dataclass(frozen=True)
class Report:
    schema_version: str
    decision: str
    findings: tuple[Finding, ...]
    operation: str
    assignment_revision: str
    overlay_revision: int
    overlay_locator: str
    packet_digest: str
    authority_effect: str
    accepted_as_evidence: bool
    runtime_mutation_performed: bool
    disjoint_live_writers_enabled: bool
    next_action: str


def canonical_json(value: Any) -> str:
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def digest_json(value: Any) -> str:
    return hashlib.sha256(canonical_json(value).encode("utf-8")).hexdigest()


def require_object(value: Any, name: str, keys: set[str]) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise InputError(f"{name} must be an object")
    missing = sorted(keys - set(value))
    unexpected = sorted(set(value) - keys)
    if missing or unexpected:
        details: list[str] = []
        if missing:
            details.append("missing " + ", ".join(missing))
        if unexpected:
            details.append("unexpected " + ", ".join(unexpected))
        raise InputError(f"{name} has invalid fields: {'; '.join(details)}")
    return value


def require_string(value: Any, name: str) -> str:
    if not isinstance(value, str) or not value.strip() or value != value.strip():
        raise InputError(f"{name} must be a non-empty string without surrounding whitespace")
    return value


def require_nullable_string(value: Any, name: str) -> str | None:
    if value is None:
        return None
    return require_string(value, name)


def require_bool(value: Any, name: str) -> bool:
    if not isinstance(value, bool):
        raise InputError(f"{name} must be a boolean")
    return value


def require_int(value: Any, name: str, minimum: int = 0) -> int:
    if not isinstance(value, int) or isinstance(value, bool) or value < minimum:
        raise InputError(f"{name} must be an integer >= {minimum}")
    return value


def require_nullable_int(value: Any, name: str) -> int | None:
    if value is None:
        return None
    return require_int(value, name)


def require_enum(value: Any, name: str, allowed: set[str]) -> str:
    rendered = require_string(value, name)
    if rendered not in allowed:
        raise InputError(f"{name} must be one of: {', '.join(sorted(allowed))}")
    return rendered


def require_digest(value: Any, name: str) -> str:
    rendered = require_string(value, name)
    if not re.fullmatch(r"[0-9a-f]{64}", rendered):
        raise InputError(f"{name} must be a lowercase SHA-256 digest")
    return rendered


def require_nullable_digest(value: Any, name: str) -> str | None:
    if value is None:
        return None
    return require_digest(value, name)


def require_object_id(value: Any, name: str) -> str:
    rendered = require_string(value, name)
    if not re.fullmatch(r"(?:[0-9a-f]{40}|[0-9a-f]{64})", rendered):
        raise InputError(f"{name} must be a full 40- or 64-character lowercase Git object id")
    return rendered


def require_nullable_object_id(value: Any, name: str) -> str | None:
    if value is None:
        return None
    return require_object_id(value, name)


def normalize_path(value: Any, name: str) -> str:
    candidate = require_string(value, name)
    if "\\" in candidate:
        raise InputError(f"{name} must use canonical POSIX separators")
    if candidate.startswith("/") or re.match(r"^[A-Za-z]:/", candidate):
        raise InputError(f"{name} must be repository-relative")
    if any(token in candidate for token in "*?[]{}"):
        raise InputError(f"{name} must be exact, not a glob")
    if "//" in candidate:
        raise InputError(f"{name} must not contain duplicate separators")
    normalized = PurePosixPath(candidate)
    if "." in normalized.parts or ".." in normalized.parts:
        raise InputError(f"{name} must not contain dot segments")
    rendered = normalized.as_posix().removeprefix("./").rstrip("/")
    if not rendered or rendered == "." or rendered != candidate:
        raise InputError(f"{name} must be a canonical repository-relative path")
    return rendered


def require_strings(value: Any, name: str, *, non_empty: bool = False) -> list[str]:
    if not isinstance(value, list):
        raise InputError(f"{name} must be an array")
    rendered = [require_string(item, f"{name}[]") for item in value]
    if len(rendered) != len(set(rendered)):
        raise InputError(f"{name} must not contain duplicates")
    if non_empty and not rendered:
        raise InputError(f"{name} must not be empty")
    return rendered


def require_paths(value: Any, name: str, *, non_empty: bool = False) -> list[str]:
    if not isinstance(value, list):
        raise InputError(f"{name} must be an array")
    paths = [normalize_path(item, f"{name}[]") for item in value]
    if len(paths) != len(set(paths)):
        raise InputError(f"{name} must not contain duplicates")
    if non_empty and not paths:
        raise InputError(f"{name} must not be empty")
    return paths


def require_domain(value: Any, name: str) -> str:
    rendered = require_string(value, name)
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._:/-]*", rendered):
        raise InputError(f"{name} is not a canonical semantic-domain identity")
    return rendered


def require_domains(value: Any, name: str) -> list[str]:
    if not isinstance(value, list):
        raise InputError(f"{name} must be an array")
    domains = [require_domain(item, f"{name}[]") for item in value]
    if len(domains) != len(set(domains)):
        raise InputError(f"{name} must not contain duplicates")
    return domains


def require_timestamp(value: Any, name: str) -> str:
    rendered = require_string(value, name)
    try:
        parsed = datetime.fromisoformat(rendered.replace("Z", "+00:00"))
    except ValueError as error:
        raise InputError(f"{name} must be an RFC 3339 timestamp") from error
    if parsed.tzinfo is None:
        raise InputError(f"{name} must include a timezone")
    return rendered


def parse_timestamp(value: str) -> datetime:
    parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    return parsed.astimezone(timezone.utc)


def validate_structure(value: Any) -> dict[str, Any]:
    root = require_object(value, "input", ROOT_KEYS)
    if root["schemaVersion"] != SCHEMA_VERSION:
        raise InputError(f"schemaVersion must equal {SCHEMA_VERSION}")
    require_enum(
        root["operation"],
        "operation",
        {"compatibility", "correct", "gc", "prepare", "promote", "reobserve", "review", "wake"},
    )

    authority = require_object(
        root["authority"],
        "authority",
        {
            "acceptedAsEvidence",
            "authorityEffect",
            "controlStrength",
            "disjointLiveWritersEnabled",
            "runtimeAdapterAccepted",
        },
    )
    if authority["controlStrength"] != "report_only":
        raise InputError("authority.controlStrength must equal report_only")
    if authority["authorityEffect"] != "none":
        raise InputError("authority.authorityEffect must equal none")
    for field in ("acceptedAsEvidence", "disjointLiveWritersEnabled", "runtimeAdapterAccepted"):
        if authority[field] is not False:
            raise InputError(f"authority.{field} must equal false")

    subject = require_object(
        root["subject"],
        "subject",
        {
            "assignmentRevision",
            "baseCommit",
            "baseTree",
            "criteriaRevision",
            "objectiveRevision",
            "overlayRevision",
        },
    )
    require_string(subject["objectiveRevision"], "subject.objectiveRevision")
    require_string(subject["assignmentRevision"], "subject.assignmentRevision")
    require_int(subject["overlayRevision"], "subject.overlayRevision", 1)
    require_string(subject["criteriaRevision"], "subject.criteriaRevision")
    require_object_id(subject["baseCommit"], "subject.baseCommit")
    require_object_id(subject["baseTree"], "subject.baseTree")

    bindings = require_object(
        root["bindings"],
        "bindings",
        {
            "generatedOutputPolicies",
            "generatedOutputPolicyDigest",
            "governingContractSetDigest",
            "governingContracts",
            "pathBindingSetDigest",
            "pathBindings",
            "pathLeaseSetDigest",
            "pathLeases",
            "predecessorSetDigest",
            "predecessors",
            "readSet",
            "readSetDigest",
            "semanticDomainDigest",
            "semanticDomains",
            "writeSet",
            "writeSetDigest",
        },
    )
    path_bindings = bindings["pathBindings"]
    if not isinstance(path_bindings, list) or not path_bindings:
        raise InputError("bindings.pathBindings must be a non-empty array")
    seen_paths: set[str] = set()
    for index, raw_binding in enumerate(path_bindings):
        name = f"bindings.pathBindings[{index}]"
        binding = require_object(
            raw_binding,
            name,
            {"baseBlob", "baseMode", "baseState", "desiredBlob", "desiredMode", "desiredState", "path", "role"},
        )
        path = normalize_path(binding["path"], f"{name}.path")
        if path in seen_paths:
            raise InputError(f"bindings.pathBindings contains duplicate path: {path}")
        seen_paths.add(path)
        base_state = require_enum(binding["baseState"], f"{name}.baseState", {"absent", "blob"})
        desired_state = require_enum(binding["desiredState"], f"{name}.desiredState", {"absent", "blob"})
        require_enum(binding["role"], f"{name}.role", {"read", "read_write", "write"})
        base_blob = require_nullable_object_id(binding["baseBlob"], f"{name}.baseBlob")
        desired_blob = require_nullable_object_id(binding["desiredBlob"], f"{name}.desiredBlob")
        base_mode = require_nullable_string(binding["baseMode"], f"{name}.baseMode")
        desired_mode = require_nullable_string(binding["desiredMode"], f"{name}.desiredMode")
        for field_name, field_value in (("baseMode", base_mode), ("desiredMode", desired_mode)):
            if field_value is not None and field_value not in {"100644", "100755", "120000"}:
                raise InputError(f"{name}.{field_name} is not a supported Git file mode")
        if (base_state == "blob") != (base_blob is not None and base_mode is not None):
            raise InputError(f"{name} base blob and mode must exactly match baseState")
        if (desired_state == "blob") != (desired_blob is not None and desired_mode is not None):
            raise InputError(f"{name} desired blob and mode must exactly match desiredState")
    require_digest(bindings["pathBindingSetDigest"], "bindings.pathBindingSetDigest")
    require_paths(bindings["readSet"], "bindings.readSet", non_empty=True)
    require_digest(bindings["readSetDigest"], "bindings.readSetDigest")
    require_paths(bindings["writeSet"], "bindings.writeSet", non_empty=True)
    require_digest(bindings["writeSetDigest"], "bindings.writeSetDigest")
    require_domains(bindings["semanticDomains"], "bindings.semanticDomains")
    require_digest(bindings["semanticDomainDigest"], "bindings.semanticDomainDigest")

    contracts = bindings["governingContracts"]
    if not isinstance(contracts, list) or not contracts:
        raise InputError("bindings.governingContracts must be a non-empty array")
    contract_ids: set[str] = set()
    for index, raw_contract in enumerate(contracts):
        name = f"bindings.governingContracts[{index}]"
        contract = require_object(raw_contract, name, {"blob", "contentDigest", "id", "path"})
        contract_id = require_domain(contract["id"], f"{name}.id")
        if contract_id in contract_ids:
            raise InputError(f"bindings.governingContracts contains duplicate id: {contract_id}")
        contract_ids.add(contract_id)
        normalize_path(contract["path"], f"{name}.path")
        require_object_id(contract["blob"], f"{name}.blob")
        require_digest(contract["contentDigest"], f"{name}.contentDigest")
    require_digest(bindings["governingContractSetDigest"], "bindings.governingContractSetDigest")

    policies = bindings["generatedOutputPolicies"]
    if not isinstance(policies, list):
        raise InputError("bindings.generatedOutputPolicies must be an array")
    policy_ids: set[str] = set()
    for index, raw_policy in enumerate(policies):
        name = f"bindings.generatedOutputPolicies[{index}]"
        policy = require_object(
            raw_policy,
            name,
            {
                "evidenceRef",
                "id",
                "pathRoots",
                "producerCommandDigest",
                "reproducibility",
                "settlementPolicy",
                "sourceBase",
                "trackingRule",
            },
        )
        policy_id = require_domain(policy["id"], f"{name}.id")
        if policy_id in policy_ids:
            raise InputError(f"bindings.generatedOutputPolicies contains duplicate id: {policy_id}")
        policy_ids.add(policy_id)
        require_paths(policy["pathRoots"], f"{name}.pathRoots", non_empty=True)
        require_digest(policy["producerCommandDigest"], f"{name}.producerCommandDigest")
        require_object_id(policy["sourceBase"], f"{name}.sourceBase")
        require_enum(policy["reproducibility"], f"{name}.reproducibility", {"non_reproducible", "reproducible"})
        require_enum(policy["trackingRule"], f"{name}.trackingRule", {"private_only"})
        require_enum(policy["settlementPolicy"], f"{name}.settlementPolicy", {"remove", "retain_with_receipt"})
        require_string(policy["evidenceRef"], f"{name}.evidenceRef")
    require_digest(bindings["generatedOutputPolicyDigest"], "bindings.generatedOutputPolicyDigest")

    predecessors = bindings["predecessors"]
    if not isinstance(predecessors, list):
        raise InputError("bindings.predecessors must be an array")
    predecessor_ids: set[str] = set()
    for index, raw_predecessor in enumerate(predecessors):
        name = f"bindings.predecessors[{index}]"
        predecessor = require_object(raw_predecessor, name, {"evidenceDigest", "id", "state"})
        predecessor_id = require_domain(predecessor["id"], f"{name}.id")
        if predecessor_id in predecessor_ids:
            raise InputError(f"bindings.predecessors contains duplicate id: {predecessor_id}")
        predecessor_ids.add(predecessor_id)
        require_enum(predecessor["state"], f"{name}.state", {"changed", "settled", "unsettled", "unknown"})
        require_digest(predecessor["evidenceDigest"], f"{name}.evidenceDigest")
    require_digest(bindings["predecessorSetDigest"], "bindings.predecessorSetDigest")

    leases = bindings["pathLeases"]
    if not isinstance(leases, list):
        raise InputError("bindings.pathLeases must be an array")
    lease_ids: set[str] = set()
    for index, raw_lease in enumerate(leases):
        name = f"bindings.pathLeases[{index}]"
        lease = require_object(raw_lease, name, {"evidenceDigest", "id", "state", "writeSetDigest"})
        lease_id = require_domain(lease["id"], f"{name}.id")
        if lease_id in lease_ids:
            raise InputError(f"bindings.pathLeases contains duplicate id: {lease_id}")
        lease_ids.add(lease_id)
        require_enum(lease["state"], f"{name}.state", {"available", "expired", "held", "released", "unknown"})
        require_digest(lease["writeSetDigest"], f"{name}.writeSetDigest")
        require_digest(lease["evidenceDigest"], f"{name}.evidenceDigest")
    require_digest(bindings["pathLeaseSetDigest"], "bindings.pathLeaseSetDigest")

    overlay = require_object(
        root["overlay"],
        "overlay",
        {
            "createdAt",
            "digest",
            "expiresAt",
            "invalidation",
            "locator",
            "materialization",
            "maximumLifetimeSeconds",
            "observedAt",
            "observedDigest",
            "state",
        },
    )
    locator = require_string(overlay["locator"], "overlay.locator")
    if not re.fullmatch(r"overlay:[a-z0-9][a-z0-9._-]{7,127}", locator):
        raise InputError("overlay.locator must be a content-free opaque overlay reference")
    require_digest(overlay["digest"], "overlay.digest")
    require_digest(overlay["observedDigest"], "overlay.observedDigest")
    require_enum(
        overlay["state"],
        "overlay.state",
        {
            "awaiting_reobservation",
            "conflicted",
            "declared",
            "expired",
            "frozen",
            "gc_pending",
            "materializing",
            "no_op",
            "prepared",
            "promoted",
            "promotion_candidate",
            "rejected",
            "revalidated",
            "settled",
            "stale",
            "superseded",
        },
    )
    require_timestamp(overlay["createdAt"], "overlay.createdAt")
    require_timestamp(overlay["observedAt"], "overlay.observedAt")
    require_timestamp(overlay["expiresAt"], "overlay.expiresAt")
    require_int(overlay["maximumLifetimeSeconds"], "overlay.maximumLifetimeSeconds", 1)
    materialization = require_object(
        overlay["materialization"],
        "overlay.materialization",
        {
            "boundaryEvidenceComplete",
            "liveWorktreeAddressed",
            "mode",
            "privateIndex",
            "privateRootRef",
            "privateWritableObjectDirectory",
            "sharedObjectDatabaseReadOnly",
        },
    )
    require_enum(materialization["mode"], "overlay.materialization.mode", {"private_git_index", "private_scratch_tree"})
    private_root = require_string(materialization["privateRootRef"], "overlay.materialization.privateRootRef")
    if not re.fullmatch(r"private-root:[a-z0-9][a-z0-9._-]{7,127}", private_root):
        raise InputError("overlay.materialization.privateRootRef must be opaque and content-free")
    for field in (
        "boundaryEvidenceComplete",
        "liveWorktreeAddressed",
        "privateIndex",
        "privateWritableObjectDirectory",
        "sharedObjectDatabaseReadOnly",
    ):
        require_bool(materialization[field], f"overlay.materialization.{field}")
    invalidation = require_object(
        overlay["invalidation"],
        "overlay.invalidation",
        {
            "assignmentCurrent",
            "baseCurrent",
            "contractsCurrent",
            "criteriaCurrent",
            "leasesCurrent",
            "locatorResolvable",
            "objectiveSelected",
            "predecessorsCurrent",
            "unknownEffect",
        },
    )
    for field, field_value in invalidation.items():
        require_bool(field_value, f"overlay.invalidation.{field}")

    effects = require_object(
        root["effects"],
        "effects",
        {
            "declaredGeneratedOutputsPrivate",
            "head",
            "liveCheckout",
            "liveIndex",
            "refs",
            "sharedCaches",
            "sharedObjects",
            "undeclaredGeneratedOutputs",
        },
    )
    for field in ("head", "liveCheckout", "liveIndex", "refs", "sharedCaches", "sharedObjects"):
        require_enum(effects[field], f"effects.{field}", {"changed", "unchanged", "unknown"})
    require_enum(effects["undeclaredGeneratedOutputs"], "effects.undeclaredGeneratedOutputs", {"none", "present", "unknown"})
    require_bool(effects["declaredGeneratedOutputsPrivate"], "effects.declaredGeneratedOutputsPrivate")

    wake = require_object(root["wake"], "wake", {"events", "waiter"})
    waiter = wake["waiter"]
    if waiter is not None:
        waiter = require_object(
            waiter,
            "wake.waiter",
            {"assignmentRevision", "condition", "evidenceCursor", "key", "lastEventSequence", "registeredGeneration", "state", "subjectRef"},
        )
        require_string(waiter["key"], "wake.waiter.key")
        require_string(waiter["assignmentRevision"], "wake.waiter.assignmentRevision")
        require_enum(waiter["condition"], "wake.waiter.condition", WAKE_CONDITIONS)
        require_string(waiter["subjectRef"], "wake.waiter.subjectRef")
        require_string(waiter["evidenceCursor"], "wake.waiter.evidenceCursor")
        require_int(waiter["registeredGeneration"], "wake.waiter.registeredGeneration")
        require_int(waiter["lastEventSequence"], "wake.waiter.lastEventSequence")
        require_enum(waiter["state"], "wake.waiter.state", {"closed", "registered"})
    events = wake["events"]
    if not isinstance(events, list):
        raise InputError("wake.events must be an array")
    for index, raw_event in enumerate(events):
        name = f"wake.events[{index}]"
        event = require_object(raw_event, name, {"assignmentRevision", "condition", "evidenceCursor", "sequence", "subjectRef"})
        require_int(event["sequence"], f"{name}.sequence")
        require_enum(event["condition"], f"{name}.condition", WAKE_CONDITIONS)
        require_string(event["assignmentRevision"], f"{name}.assignmentRevision")
        require_string(event["subjectRef"], f"{name}.subjectRef")
        require_string(event["evidenceCursor"], f"{name}.evidenceCursor")

    reobservation = root["reobservation"]
    if reobservation is not None:
        reobservation = require_object(
            reobservation,
            "reobservation",
            {
                "activeWriterState",
                "ancestryProven",
                "contractConflict",
                "contractStates",
                "desiredPostImagesPresent",
                "dirtyOwnerState",
                "generatedEffectConflict",
                "integrationCapacityAvailable",
                "intendedBehaviorConflict",
                "interveningChangesDisjoint",
                "pathStates",
                "readWriteConflict",
                "renameDeleteConflict",
                "requiredObjectsPresent",
                "reviewCapacityAvailable",
                "semanticConflict",
                "targetCommit",
                "targetDirtyManifestDigest",
                "targetMatchesBase",
                "targetTree",
                "textualConflict",
                "uniqueThreeWayResult",
                "writerA",
            },
        )
        writer_a = require_object(
            reobservation["writerA"],
            "reobservation.writerA",
            {
                "assignmentRevision",
                "candidateDisposition",
                "changedContractIds",
                "changedGeneratedPolicyIds",
                "changedPaths",
                "changedSemanticDomains",
                "generation",
                "releaseDigest",
                "settled",
            },
        )
        require_string(writer_a["assignmentRevision"], "reobservation.writerA.assignmentRevision")
        require_int(writer_a["generation"], "reobservation.writerA.generation")
        require_enum(writer_a["candidateDisposition"], "reobservation.writerA.candidateDisposition", {"accepted", "integrated", "rejected", "superseded"})
        require_digest(writer_a["releaseDigest"], "reobservation.writerA.releaseDigest")
        require_bool(writer_a["settled"], "reobservation.writerA.settled")
        require_paths(writer_a["changedPaths"], "reobservation.writerA.changedPaths")
        require_domains(writer_a["changedSemanticDomains"], "reobservation.writerA.changedSemanticDomains")
        require_strings(writer_a["changedContractIds"], "reobservation.writerA.changedContractIds")
        require_strings(writer_a["changedGeneratedPolicyIds"], "reobservation.writerA.changedGeneratedPolicyIds")
        require_object_id(reobservation["targetCommit"], "reobservation.targetCommit")
        require_object_id(reobservation["targetTree"], "reobservation.targetTree")
        require_digest(reobservation["targetDirtyManifestDigest"], "reobservation.targetDirtyManifestDigest")
        require_enum(reobservation["activeWriterState"], "reobservation.activeWriterState", {"known", "unknown"})
        require_enum(reobservation["dirtyOwnerState"], "reobservation.dirtyOwnerState", {"known", "unknown"})
        path_states = reobservation["pathStates"]
        if not isinstance(path_states, list):
            raise InputError("reobservation.pathStates must be an array")
        seen_state_paths: set[str] = set()
        for index, raw_state in enumerate(path_states):
            name = f"reobservation.pathStates[{index}]"
            state = require_object(raw_state, name, {"blob", "mode", "path", "state"})
            path = normalize_path(state["path"], f"{name}.path")
            if path in seen_state_paths:
                raise InputError(f"reobservation.pathStates contains duplicate path: {path}")
            seen_state_paths.add(path)
            state_name = require_enum(state["state"], f"{name}.state", {"absent", "blob"})
            blob = require_nullable_object_id(state["blob"], f"{name}.blob")
            mode = require_nullable_string(state["mode"], f"{name}.mode")
            if mode is not None and mode not in {"100644", "100755", "120000"}:
                raise InputError(f"{name}.mode is not a supported Git file mode")
            if (state_name == "blob") != (blob is not None and mode is not None):
                raise InputError(f"{name} blob and mode must exactly match state")
        contract_states = reobservation["contractStates"]
        if not isinstance(contract_states, list):
            raise InputError("reobservation.contractStates must be an array")
        seen_contract_states: set[str] = set()
        for index, raw_state in enumerate(contract_states):
            name = f"reobservation.contractStates[{index}]"
            state = require_object(raw_state, name, {"blob", "contentDigest", "id", "path"})
            state_id = require_domain(state["id"], f"{name}.id")
            if state_id in seen_contract_states:
                raise InputError(f"reobservation.contractStates contains duplicate id: {state_id}")
            seen_contract_states.add(state_id)
            normalize_path(state["path"], f"{name}.path")
            require_object_id(state["blob"], f"{name}.blob")
            require_digest(state["contentDigest"], f"{name}.contentDigest")
        for field in (
            "ancestryProven",
            "contractConflict",
            "desiredPostImagesPresent",
            "generatedEffectConflict",
            "integrationCapacityAvailable",
            "intendedBehaviorConflict",
            "interveningChangesDisjoint",
            "readWriteConflict",
            "renameDeleteConflict",
            "requiredObjectsPresent",
            "reviewCapacityAvailable",
            "semanticConflict",
            "targetMatchesBase",
            "textualConflict",
            "uniqueThreeWayResult",
        ):
            require_bool(reobservation[field], f"reobservation.{field}")

    promotion = require_object(
        root["promotion"],
        "promotion",
        {
            "acquiredGeneration",
            "liveCandidateFreezeDigest",
            "liveMutationObserved",
            "newGenerationAcquired",
            "previousGeneration",
            "requested",
            "revalidatedUnderGeneration",
            "targetBindingsCurrent",
        },
    )
    for field in ("requested", "liveMutationObserved", "newGenerationAcquired", "revalidatedUnderGeneration", "targetBindingsCurrent"):
        require_bool(promotion[field], f"promotion.{field}")
    require_nullable_int(promotion["previousGeneration"], "promotion.previousGeneration")
    require_nullable_int(promotion["acquiredGeneration"], "promotion.acquiredGeneration")
    require_nullable_digest(promotion["liveCandidateFreezeDigest"], "promotion.liveCandidateFreezeDigest")

    review = require_object(
        root["review"],
        "review",
        {
            "authoredOrRepairedCandidate",
            "criteriaDigest",
            "currentCriteriaDigest",
            "currentSubjectDigest",
            "eligibility",
            "integrationOwnerId",
            "preparerId",
            "present",
            "readOnly",
            "reviewerId",
            "subjectDigest",
            "targetRevisionMatches",
        },
    )
    require_bool(review["present"], "review.present")
    require_nullable_string(review["reviewerId"], "review.reviewerId")
    require_string(review["preparerId"], "review.preparerId")
    require_string(review["integrationOwnerId"], "review.integrationOwnerId")
    require_bool(review["readOnly"], "review.readOnly")
    require_bool(review["authoredOrRepairedCandidate"], "review.authoredOrRepairedCandidate")
    require_nullable_digest(review["subjectDigest"], "review.subjectDigest")
    require_digest(review["currentSubjectDigest"], "review.currentSubjectDigest")
    require_digest(review["criteriaDigest"], "review.criteriaDigest")
    require_digest(review["currentCriteriaDigest"], "review.currentCriteriaDigest")
    require_bool(review["targetRevisionMatches"], "review.targetRevisionMatches")
    eligibility = require_object(
        review["eligibility"],
        "review.eligibility",
        {
            "authorizedMode",
            "capabilityDigest",
            "correlationDigest",
            "evidenceDigest",
            "policyDigest",
            "recordDigest",
        },
    )
    if eligibility["authorizedMode"] != "read_only":
        raise InputError("review.eligibility.authorizedMode must equal read_only")
    for field in ("capabilityDigest", "correlationDigest", "evidenceDigest", "policyDigest", "recordDigest"):
        require_digest(eligibility[field], f"review.eligibility.{field}")

    gc = require_object(
        root["gc"],
        "gc",
        {
            "locatorOwnerKnown",
            "outcome",
            "pendingLegalRetention",
            "pendingPromotion",
            "pendingRecovery",
            "pendingReview",
            "policyCurrent",
            "predecessorsSettled",
            "receiptDigest",
            "requested",
            "resources",
            "terminalState",
        },
    )
    for field in (
        "locatorOwnerKnown",
        "pendingLegalRetention",
        "pendingPromotion",
        "pendingRecovery",
        "pendingReview",
        "policyCurrent",
        "predecessorsSettled",
        "requested",
    ):
        require_bool(gc[field], f"gc.{field}")
    require_enum(gc["terminalState"], "gc.terminalState", TERMINAL_OVERLAY_STATES | {"not_terminal"})
    require_enum(gc["outcome"], "gc.outcome", {"deleted", "not_requested", "retained", "unknown"})
    require_nullable_digest(gc["receiptDigest"], "gc.receiptDigest")
    resources = require_object(
        gc["resources"],
        "gc.resources",
        {
            "generatedOutputs",
            "leaseReleased",
            "liveSurfacesUnchanged",
            "privateIndex",
            "privateObjects",
            "privateScratch",
            "processesSettled",
            "waiterReleased",
        },
    )
    for field in ("generatedOutputs", "privateIndex", "privateObjects", "privateScratch"):
        require_enum(resources[field], f"gc.resources.{field}", {"absent", "not_applicable", "retained", "unknown"})
    for field in ("leaseReleased", "liveSurfacesUnchanged", "processesSettled", "waiterReleased"):
        require_bool(resources[field], f"gc.resources.{field}")

    compatibility = require_object(
        root["compatibility"],
        "compatibility",
        {"generationBatonV1Present", "legacyClassification", "overlayEvidencePresent", "overlayEvidenceRequired"},
    )
    require_bool(compatibility["generationBatonV1Present"], "compatibility.generationBatonV1Present")
    require_bool(compatibility["overlayEvidenceRequired"], "compatibility.overlayEvidenceRequired")
    require_bool(compatibility["overlayEvidencePresent"], "compatibility.overlayEvidencePresent")
    require_enum(compatibility["legacyClassification"], "compatibility.legacyClassification", {"legacy_unfenced", "not_applicable"})

    correction = require_object(
        root["correction"],
        "correction",
        {
            "attempt",
            "criteriaUnchanged",
            "evaluatorRevision",
            "failedInvariant",
            "failedOperation",
            "failureFingerprint",
            "maximumCorrections",
            "originalCandidateImmutable",
            "priorFailureFingerprint",
            "rejectionCount",
        },
    )
    require_int(correction["attempt"], "correction.attempt")
    if correction["maximumCorrections"] != 1:
        raise InputError("correction.maximumCorrections must equal 1")
    require_int(correction["rejectionCount"], "correction.rejectionCount")
    require_nullable_digest(correction["failureFingerprint"], "correction.failureFingerprint")
    require_nullable_digest(correction["priorFailureFingerprint"], "correction.priorFailureFingerprint")
    require_string(correction["failedInvariant"], "correction.failedInvariant")
    require_enum(
        correction["failedOperation"],
        "correction.failedOperation",
        {"compatibility", "gc", "prepare", "promote", "reobserve", "review", "wake"},
    )
    if correction["evaluatorRevision"] != "private-overlay-evaluator/v1":
        raise InputError("correction.evaluatorRevision must equal private-overlay-evaluator/v1")
    require_bool(correction["criteriaUnchanged"], "correction.criteriaUnchanged")
    require_bool(correction["originalCandidateImmutable"], "correction.originalCandidateImmutable")

    privacy = require_object(
        root["privacy"],
        "privacy",
        {
            "containsAbsoluteLocalPath",
            "containsOverlayContent",
            "containsPromptOrTranscript",
            "containsRuntimeHandle",
            "containsSecret",
            "containsStorageMapping",
        },
    )
    for field, field_value in privacy.items():
        if field_value is not False:
            raise InputError(f"privacy.{field} must equal false")
    require_strings(root["evidenceRefs"], "evidenceRefs", non_empty=True)
    return root


def iter_strings(value: Any) -> Iterable[str]:
    if isinstance(value, str):
        yield value
    elif isinstance(value, list):
        for item in value:
            yield from iter_strings(item)
    elif isinstance(value, dict):
        for item in value.values():
            yield from iter_strings(item)


def privacy_violation(value: dict[str, Any]) -> str | None:
    patterns = (
        (r"^(?:/|[A-Za-z]:[/\\])", "absolute_local_path"),
        (r"(?i)\bfile:(?:/{1,3}|[A-Za-z]:[/\\])", "absolute_local_path"),
        (r"[A-Za-z]:[/\\](?:[^\s]+)", "absolute_local_path"),
        (r"\bterm_[A-Za-z0-9-]+\b", "runtime_handle"),
        (r"\b(?:ctx|dcap|dispatch|msg|run)_[A-Za-z0-9_-]+\b", "runtime_handle"),
        (r"(?i)\bprompt(?:\s*body)?\s*[:=]", "prompt_or_transcript"),
        (r"(?i)\b(?:terminal\s+)?transcript\s*[:=]", "prompt_or_transcript"),
        (r"(?i)\b(?:secret|credential|password|api[-_ ]?key|access[-_ ]?token|owner[-_ ]?token)\s*[:=]", "secret"),
        (r"(?i)\b(?:patch|source[-_ ]?content|overlay[-_ ]?content)\s*[:=]", "overlay_content"),
        (r"(?i)\b(?:storage[-_ ]?path|locator[-_ ]?mapping)\s*[:=]", "storage_mapping"),
    )
    for text in iter_strings(value):
        for pattern, code in patterns:
            if re.search(pattern, text):
                return code
    return None


def path_binding_material(bindings: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return [
        {
            "baseBlob": item["baseBlob"],
            "baseMode": item["baseMode"],
            "baseState": item["baseState"],
            "desiredBlob": item["desiredBlob"],
            "desiredMode": item["desiredMode"],
            "desiredState": item["desiredState"],
            "path": item["path"],
            "role": item["role"],
        }
        for item in sorted(bindings, key=lambda item: item["path"])
    ]


def contracts_material(contracts: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return [
        {"blob": item["blob"], "contentDigest": item["contentDigest"], "id": item["id"], "path": item["path"]}
        for item in sorted(contracts, key=lambda item: (item["id"], item["path"]))
    ]


def generated_policy_material(policies: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return [
        {
            "evidenceRef": item["evidenceRef"],
            "id": item["id"],
            "pathRoots": sorted(item["pathRoots"]),
            "producerCommandDigest": item["producerCommandDigest"],
            "reproducibility": item["reproducibility"],
            "settlementPolicy": item["settlementPolicy"],
            "sourceBase": item["sourceBase"],
            "trackingRule": item["trackingRule"],
        }
        for item in sorted(policies, key=lambda item: item["id"])
    ]


def predecessor_material(predecessors: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return [
        {"evidenceDigest": item["evidenceDigest"], "id": item["id"], "state": item["state"]}
        for item in sorted(predecessors, key=lambda item: item["id"])
    ]


def lease_material(leases: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return [
        {"evidenceDigest": item["evidenceDigest"], "id": item["id"], "state": item["state"], "writeSetDigest": item["writeSetDigest"]}
        for item in sorted(leases, key=lambda item: item["id"])
    ]


def subject_material(data: dict[str, Any]) -> dict[str, Any]:
    reobservation = data["reobservation"]
    target = None
    if reobservation is not None:
        target = {
            "contractStates": reobservation["contractStates"],
            "pathStates": reobservation["pathStates"],
            "targetCommit": reobservation["targetCommit"],
            "targetDirtyManifestDigest": reobservation["targetDirtyManifestDigest"],
            "targetTree": reobservation["targetTree"],
        }
    return {
        "assignmentRevision": data["subject"]["assignmentRevision"],
        "baseCommit": data["subject"]["baseCommit"],
        "baseTree": data["subject"]["baseTree"],
        "criteriaRevision": data["subject"]["criteriaRevision"],
        "generatedOutputPolicyDigest": data["bindings"]["generatedOutputPolicyDigest"],
        "governingContractSetDigest": data["bindings"]["governingContractSetDigest"],
        "objectiveRevision": data["subject"]["objectiveRevision"],
        "overlayDigest": data["overlay"]["digest"],
        "overlayLocator": data["overlay"]["locator"],
        "overlayRevision": data["subject"]["overlayRevision"],
        "overlayExpiry": data["overlay"]["expiresAt"],
        "materialization": data["overlay"]["materialization"],
        "effects": data["effects"],
        "pathBindingSetDigest": data["bindings"]["pathBindingSetDigest"],
        "pathLeaseSetDigest": data["bindings"]["pathLeaseSetDigest"],
        "predecessorSetDigest": data["bindings"]["predecessorSetDigest"],
        "readSetDigest": data["bindings"]["readSetDigest"],
        "semanticDomainDigest": data["bindings"]["semanticDomainDigest"],
        "target": target,
        "writeSetDigest": data["bindings"]["writeSetDigest"],
    }


def eligibility_material(data: dict[str, Any]) -> dict[str, Any]:
    review = data["review"]
    eligibility = review["eligibility"]
    return {
        "authoredOrRepairedCandidate": review["authoredOrRepairedCandidate"],
        "authorizedMode": eligibility["authorizedMode"],
        "capabilityDigest": eligibility["capabilityDigest"],
        "correlationDigest": eligibility["correlationDigest"],
        "evidenceDigest": eligibility["evidenceDigest"],
        "integrationOwnerId": review["integrationOwnerId"],
        "policyDigest": eligibility["policyDigest"],
        "preparerId": review["preparerId"],
        "readOnly": review["readOnly"],
        "reviewerId": review["reviewerId"],
    }


def correction_material(data: dict[str, Any]) -> dict[str, Any]:
    correction = data["correction"]
    return {
        "assignmentRevision": data["subject"]["assignmentRevision"],
        "baseCommit": data["subject"]["baseCommit"],
        "baseTree": data["subject"]["baseTree"],
        "criteriaRevision": data["subject"]["criteriaRevision"],
        "evaluatorRevision": correction["evaluatorRevision"],
        "failedInvariant": correction["failedInvariant"],
        "failedOperation": correction["failedOperation"],
        "governingContractSetDigest": data["bindings"]["governingContractSetDigest"],
        "operation": data["operation"],
        "overlayRevision": data["subject"]["overlayRevision"],
        "pathBindingSetDigest": data["bindings"]["pathBindingSetDigest"],
        "semanticDomainDigest": data["bindings"]["semanticDomainDigest"],
    }


def paths_overlap(left: str, right: str) -> bool:
    return left == right or left.startswith(f"{right}/") or right.startswith(f"{left}/")


def git(repo: Path, *args: str) -> subprocess.CompletedProcess[str]:
    try:
        return subprocess.run(["git", *args], cwd=repo, check=False, capture_output=True, text=True)
    except OSError as error:
        raise EvaluationError(f"cannot execute Git repository query: {error}") from error


def git_oid_length(repo: Path) -> int:
    result = git(repo, "rev-parse", "--show-object-format")
    if result.returncode != 0:
        raise EvaluationError("cannot determine the selected repository object format")
    object_format = result.stdout.strip()
    if object_format == "sha1":
        return 40
    if object_format == "sha256":
        return 64
    raise EvaluationError(f"unsupported repository object format: {object_format or 'unknown'}")


def git_object_type(repo: Path, object_id: str, oid_length: int) -> str | None:
    if len(object_id) != oid_length:
        return None
    try:
        result = subprocess.run(
            ["git", "cat-file", "--batch-check=%(objectname) %(objecttype)"],
            cwd=repo,
            check=False,
            capture_output=True,
            text=True,
            input=f"{object_id}\n",
        )
    except OSError as error:
        raise EvaluationError(f"cannot execute Git object-type query: {error}") from error
    if result.returncode != 0:
        raise EvaluationError("Git object-type query failed")
    rendered = result.stdout.rstrip("\n")
    if rendered == f"{object_id} missing":
        return None
    parts = rendered.split(" ")
    if len(parts) != 2 or parts[0] != object_id or parts[1] not in {"blob", "commit", "tag", "tree"}:
        raise EvaluationError("Git object-type query returned an unexpected result")
    return parts[1]


def git_tree(repo: Path, commit: str) -> str:
    result = git(repo, "rev-parse", "--verify", f"{commit}^{{tree}}")
    if result.returncode != 0:
        raise EvaluationError("validated commit did not resolve to a tree")
    return result.stdout.strip()


def git_is_ancestor(repo: Path, base: str, target: str) -> bool:
    result = git(repo, "merge-base", "--is-ancestor", base, target)
    if result.returncode not in {0, 1}:
        raise EvaluationError("Git ancestry query failed")
    return result.returncode == 0


def git_blob_content_digest(repo: Path, object_id: str) -> str:
    try:
        result = subprocess.run(
            ["git", "cat-file", "blob", object_id],
            cwd=repo,
            check=False,
            capture_output=True,
        )
    except OSError as error:
        raise EvaluationError(f"cannot execute Git blob query: {error}") from error
    if result.returncode != 0:
        raise EvaluationError("validated blob content could not be read")
    return hashlib.sha256(result.stdout).hexdigest()


def git_changed_paths(repo: Path, base: str, target: str) -> list[str]:
    result = git(repo, "diff", "--name-only", "--no-renames", f"{base}..{target}", "--")
    if result.returncode != 0:
        raise EvaluationError("Git changed-path query failed")
    return sorted(line for line in result.stdout.splitlines() if line)


def tree_entry(repo: Path, tree: str, path: str) -> TreeEntry | None:
    result = git(repo, "--literal-pathspecs", "ls-tree", "-z", tree, "--", path)
    if result.returncode != 0:
        raise EvaluationError("Git exact tree-entry query failed")
    if not result.stdout:
        return None
    records = result.stdout.removesuffix("\0").split("\0")
    if len(records) != 1:
        raise EvaluationError("Git exact tree-entry query returned multiple entries")
    first = records[0]
    if "\t" not in first:
        raise EvaluationError("Git exact tree-entry query returned malformed metadata")
    metadata, rendered_path = first.split("\t", 1)
    parts = metadata.split(" ")
    if len(parts) != 3 or rendered_path != path:
        raise EvaluationError("Git exact tree-entry query returned an unexpected path")
    mode, object_type, object_id = parts
    return TreeEntry(mode=mode, object_type=object_type, object_id=object_id)


def make_report(data: dict[str, Any], decision: str, findings: Iterable[Finding], next_action: str) -> Report:
    return Report(
        schema_version=SCHEMA_VERSION,
        decision=decision,
        findings=tuple(findings),
        operation=data["operation"],
        assignment_revision=data["subject"]["assignmentRevision"],
        overlay_revision=data["subject"]["overlayRevision"],
        overlay_locator=data["overlay"]["locator"],
        packet_digest=digest_json(data),
        authority_effect="none",
        accepted_as_evidence=False,
        runtime_mutation_performed=False,
        disjoint_live_writers_enabled=False,
        next_action=next_action,
    )


def denied(data: dict[str, Any], decision: str, code: str, message: str, next_action: str) -> Report:
    return make_report(data, decision, (Finding(code, message),), next_action)


def binding_finding(data: dict[str, Any]) -> Finding | None:
    bindings = data["bindings"]
    ordered_checks = (
        (bindings["pathBindings"], path_binding_material(bindings["pathBindings"]), "path_bindings_not_canonical"),
        (bindings["readSet"], sorted(bindings["readSet"]), "read_set_not_canonical"),
        (bindings["writeSet"], sorted(bindings["writeSet"]), "write_set_not_canonical"),
        (bindings["semanticDomains"], sorted(bindings["semanticDomains"]), "semantic_domains_not_canonical"),
        (bindings["governingContracts"], contracts_material(bindings["governingContracts"]), "governing_contracts_not_canonical"),
        (bindings["generatedOutputPolicies"], generated_policy_material(bindings["generatedOutputPolicies"]), "generated_policies_not_canonical"),
        (bindings["predecessors"], predecessor_material(bindings["predecessors"]), "predecessors_not_canonical"),
        (bindings["pathLeases"], lease_material(bindings["pathLeases"]), "path_leases_not_canonical"),
    )
    for actual, expected, code in ordered_checks:
        if actual != expected:
            return Finding(code, "a bound collection is not in canonical sorted order")

    expected_read = sorted(item["path"] for item in bindings["pathBindings"] if item["role"] in {"read", "read_write"})
    expected_write = sorted(item["path"] for item in bindings["pathBindings"] if item["role"] in {"write", "read_write"})
    if bindings["readSet"] != expected_read or bindings["writeSet"] != expected_write:
        return Finding("path_role_set_mismatch", "read/write sets do not exactly match path-binding roles")
    if any(contract["path"] not in bindings["readSet"] for contract in bindings["governingContracts"]):
        return Finding("governing_contract_not_read_bound", "every governing contract path must be an exact read dependency")
    if any(policy["sourceBase"] != data["subject"]["baseCommit"] for policy in bindings["generatedOutputPolicies"]):
        return Finding("generated_policy_base_mismatch", "generated-output policy source base does not match the overlay base")
    if any(lease["writeSetDigest"] != bindings["writeSetDigest"] for lease in bindings["pathLeases"]):
        return Finding("path_lease_scope_mismatch", "path-lease observation does not bind the exact overlay write set")
    digest_checks = (
        (bindings["pathBindingSetDigest"], digest_json(path_binding_material(bindings["pathBindings"])), "path_binding_digest_mismatch"),
        (bindings["readSetDigest"], digest_json(bindings["readSet"]), "read_set_digest_mismatch"),
        (bindings["writeSetDigest"], digest_json(bindings["writeSet"]), "write_set_digest_mismatch"),
        (bindings["semanticDomainDigest"], digest_json(bindings["semanticDomains"]), "semantic_domain_digest_mismatch"),
        (bindings["governingContractSetDigest"], digest_json(contracts_material(bindings["governingContracts"])), "governing_contract_digest_mismatch"),
        (bindings["generatedOutputPolicyDigest"], digest_json(generated_policy_material(bindings["generatedOutputPolicies"])), "generated_policy_digest_mismatch"),
        (bindings["predecessorSetDigest"], digest_json(predecessor_material(bindings["predecessors"])), "predecessor_set_digest_mismatch"),
        (bindings["pathLeaseSetDigest"], digest_json(lease_material(bindings["pathLeases"])), "path_lease_set_digest_mismatch"),
    )
    for actual, expected, code in digest_checks:
        if actual != expected:
            return Finding(code, "a canonical binding digest does not match its declared collection")
    return None


def object_role_finding(
    repo: Path,
    object_id: str,
    oid_length: int,
    *,
    role: str,
    expected_type: str,
) -> Finding | None:
    observed_type = git_object_type(repo, object_id, oid_length)
    if observed_type is None:
        return Finding(f"{role}_object_missing", f"the declared {role.replace('_', ' ')} object is missing")
    if observed_type != expected_type:
        return Finding(
            f"{role}_object_wrong_type",
            f"the declared {role.replace('_', ' ')} object is {observed_type}, not {expected_type}",
        )
    return None


def blob_entry_finding(
    repo: Path,
    tree: str,
    path: str,
    declared_blob: str,
    declared_mode: str | None,
    oid_length: int,
    *,
    role: str,
) -> Finding | None:
    object_issue = object_role_finding(
        repo,
        declared_blob,
        oid_length,
        role=role,
        expected_type="blob",
    )
    if object_issue:
        return object_issue
    observed = tree_entry(repo, tree, path)
    if observed is None:
        return Finding(f"{role}_tree_entry_missing", f"the exact declared {role.replace('_', ' ')} path is missing")
    if observed.object_type != "blob":
        return Finding(
            f"{role}_tree_entry_wrong_type",
            f"the exact declared {role.replace('_', ' ')} path is {observed.object_type}, not blob",
        )
    if observed.object_id != declared_blob or (declared_mode is not None and observed.mode != declared_mode):
        return Finding(
            f"{role}_tree_entry_mismatch",
            f"the exact declared {role.replace('_', ' ')} entry disagrees with its object id or mode",
        )
    return None


def base_finding(data: dict[str, Any], repo: Path, oid_length: int) -> Finding | None:
    subject = data["subject"]
    commit_issue = object_role_finding(
        repo,
        subject["baseCommit"],
        oid_length,
        role="base_commit",
        expected_type="commit",
    )
    if commit_issue:
        return commit_issue
    tree_issue = object_role_finding(
        repo,
        subject["baseTree"],
        oid_length,
        role="base_tree",
        expected_type="tree",
    )
    if tree_issue:
        return tree_issue
    observed_tree = git_tree(repo, subject["baseCommit"])
    if observed_tree != subject["baseTree"]:
        return Finding("base_commit_tree_mismatch", "the base commit does not resolve to the paired declared tree")
    for contract in data["bindings"]["governingContracts"]:
        entry_issue = blob_entry_finding(
            repo,
            subject["baseTree"],
            contract["path"],
            contract["blob"],
            None,
            oid_length,
            role="base_contract",
        )
        if entry_issue:
            return entry_issue
        if git_blob_content_digest(repo, contract["blob"]) != contract["contentDigest"]:
            return Finding("governing_contract_content_mismatch", f"{contract['id']} does not match the declared content digest")
    for binding in data["bindings"]["pathBindings"]:
        if binding["baseState"] == "absent":
            observed = tree_entry(repo, subject["baseTree"], binding["path"])
            if observed is not None:
                return Finding("base_absence_mismatch", f"{binding['path']} exists at the declared base")
            continue
        entry_issue = blob_entry_finding(
            repo,
            subject["baseTree"],
            binding["path"],
            binding["baseBlob"],
            binding["baseMode"],
            oid_length,
            role="base_path",
        )
        if entry_issue:
            return entry_issue
    return None


def effect_finding(data: dict[str, Any]) -> Finding | None:
    effects = data["effects"]
    for field in ("liveCheckout", "liveIndex", "head", "refs", "sharedObjects", "sharedCaches"):
        if effects[field] != "unchanged":
            return Finding("forbidden_surface_effect", f"{field} is {effects[field]} rather than unchanged")
    if effects["undeclaredGeneratedOutputs"] != "none":
        return Finding("undeclared_generated_output", "undeclared generated-output state is present or unknown")
    if data["bindings"]["generatedOutputPolicies"] and not effects["declaredGeneratedOutputsPrivate"]:
        return Finding("generated_output_not_private", "declared generated outputs are not proven private")
    return None


def materialization_finding(data: dict[str, Any]) -> Finding | None:
    materialization = data["overlay"]["materialization"]
    if not materialization["boundaryEvidenceComplete"]:
        return Finding("materialization_boundary_unknown", "private materialization boundary evidence is incomplete")
    if materialization["liveWorktreeAddressed"]:
        return Finding("live_worktree_addressed", "an overlay preparer cannot address the live worktree")
    if not materialization["sharedObjectDatabaseReadOnly"]:
        return Finding("shared_object_database_writable", "the shared Git object database is not proven read-only")
    if materialization["mode"] == "private_scratch_tree":
        if materialization["privateIndex"] or materialization["privateWritableObjectDirectory"]:
            return Finding("scratch_mode_boundary_mismatch", "scratch mode cannot claim a private Git index or object writer")
    elif not materialization["privateIndex"] or not materialization["privateWritableObjectDirectory"]:
        return Finding("private_index_boundary_incomplete", "private-index mode requires a private index and writable private object directory")
    return None


def lifecycle_finding(data: dict[str, Any]) -> Finding | None:
    overlay = data["overlay"]
    created = parse_timestamp(overlay["createdAt"])
    observed = parse_timestamp(overlay["observedAt"])
    expires = parse_timestamp(overlay["expiresAt"])
    if expires <= created or (expires - created).total_seconds() > overlay["maximumLifetimeSeconds"]:
        return Finding("expiry_binding_invalid", "expiry is not after creation within the declared maximum lifetime")
    if observed >= expires:
        return Finding("overlay_expired", "the overlay has reached its absolute expiry")
    invalidation = overlay["invalidation"]
    if not invalidation["objectiveSelected"]:
        return Finding("objective_withdrawn", "the selected objective is withdrawn or replaced")
    if invalidation["unknownEffect"]:
        return Finding("unknown_effect", "overlay preparation observed an unknown effect")
    for field in ("assignmentCurrent", "baseCurrent", "contractsCurrent", "criteriaCurrent", "leasesCurrent", "locatorResolvable", "predecessorsCurrent"):
        if not invalidation[field]:
            return Finding(f"{field}_stale", f"overlay invalidation evidence reports {field} as false")
    return None


def correction_finding(data: dict[str, Any]) -> Finding | None:
    correction = data["correction"]
    if correction["attempt"] > correction["maximumCorrections"] or correction["rejectionCount"] > 1:
        return Finding("correction_budget_exhausted", "a second correction or rejection is outside the bounded policy")
    if correction["attempt"] == 1:
        if not correction["criteriaUnchanged"] or not correction["originalCandidateImmutable"]:
            return Finding("correction_contract_changed", "a correction changed criteria or mutable predecessor evidence")
        current = correction["failureFingerprint"]
        prior = correction["priorFailureFingerprint"]
        if current != digest_json(correction_material(data)):
            return Finding("failure_fingerprint_mismatch", "the correction fingerprint does not bind the normalized failure material")
        if prior is None or current == prior:
            return Finding("repeated_failure_fingerprint", "the correction did not establish a changed failure fingerprint")
    elif correction["failureFingerprint"] is not None or correction["priorFailureFingerprint"] is not None or correction["rejectionCount"] != 0:
        return Finding("correction_state_incoherent", "a non-correction packet carries retry fingerprint or rejection state")
    return None


def review_finding(data: dict[str, Any]) -> Finding | None:
    review = data["review"]
    if not review["present"]:
        return Finding("review_missing", "promotion or review requires a supplied immutable review")
    reviewer = review["reviewerId"]
    if (
        reviewer is None
        or reviewer in {review["preparerId"], review["integrationOwnerId"]}
        or not review["readOnly"]
        or review["authoredOrRepairedCandidate"]
    ):
        return Finding("validator_not_independent", "validator must be distinct, read-only, and unable to author or repair the candidate")
    expected_subject = digest_json(subject_material(data))
    if review["currentSubjectDigest"] != expected_subject:
        return Finding("current_review_subject_mismatch", "the current immutable overlay subject digest is incorrect")
    expected_criteria = digest_json({"criteriaRevision": data["subject"]["criteriaRevision"]})
    if review["currentCriteriaDigest"] != expected_criteria:
        return Finding("current_review_criteria_mismatch", "the current criteria digest is incorrect")
    if review["eligibility"]["recordDigest"] != digest_json(eligibility_material(data)):
        return Finding("validator_eligibility_digest_mismatch", "validator eligibility does not bind identity, policy, capability, correlation, and read-only evidence")
    if (
        review["subjectDigest"] != review["currentSubjectDigest"]
        or review["criteriaDigest"] != review["currentCriteriaDigest"]
        or not review["targetRevisionMatches"]
    ):
        return Finding("review_stale", "review does not bind the current subject, criteria, or target revision")
    return None


def target_state_finding(data: dict[str, Any], repo: Path, oid_length: int) -> Finding | None:
    reobservation = data["reobservation"]
    if reobservation is None:
        return Finding("reobservation_missing", "A-settlement target re-observation is missing")
    commit_issue = object_role_finding(
        repo,
        reobservation["targetCommit"],
        oid_length,
        role="target_commit",
        expected_type="commit",
    )
    if commit_issue:
        return commit_issue
    tree_issue = object_role_finding(
        repo,
        reobservation["targetTree"],
        oid_length,
        role="target_tree",
        expected_type="tree",
    )
    if tree_issue:
        return tree_issue
    observed_tree = git_tree(repo, reobservation["targetCommit"])
    if observed_tree != reobservation["targetTree"]:
        return Finding("target_commit_tree_mismatch", "the target commit does not resolve to the paired declared tree")
    expected_paths = sorted(item["path"] for item in data["bindings"]["pathBindings"])
    if [item["path"] for item in reobservation["pathStates"]] != expected_paths:
        return Finding("target_path_state_set_mismatch", "target path states do not exactly cover the bound paths in canonical order")
    if [item["id"] for item in reobservation["contractStates"]] != sorted(item["id"] for item in data["bindings"]["governingContracts"]):
        return Finding("target_contract_state_set_mismatch", "target contract states do not exactly cover governing contracts")
    contracts = {item["id"]: item for item in data["bindings"]["governingContracts"]}
    for state in reobservation["contractStates"]:
        contract = contracts[state["id"]]
        if state["path"] != contract["path"]:
            return Finding("target_contract_path_mismatch", f"{state['id']} changed its governed path identity")
        entry_issue = blob_entry_finding(
            repo,
            reobservation["targetTree"],
            state["path"],
            state["blob"],
            None,
            oid_length,
            role="target_contract",
        )
        if entry_issue:
            return entry_issue
        if git_blob_content_digest(repo, state["blob"]) != state["contentDigest"]:
            return Finding("target_contract_content_mismatch", f"{state['id']} has an incorrect target content digest")
    for state in reobservation["pathStates"]:
        if state["state"] == "absent":
            observed = tree_entry(repo, reobservation["targetTree"], state["path"])
            if observed is not None:
                return Finding("target_path_state_mismatch", f"{state['path']} exists in the target tree")
            continue
        entry_issue = blob_entry_finding(
            repo,
            reobservation["targetTree"],
            state["path"],
            state["blob"],
            state["mode"],
            oid_length,
            role="target_path",
        )
        if entry_issue:
            return entry_issue
    computed_target_matches = (
        reobservation["targetCommit"] == data["subject"]["baseCommit"]
        and reobservation["targetTree"] == data["subject"]["baseTree"]
    )
    if reobservation["targetMatchesBase"] != computed_target_matches:
        return Finding("target_base_classification_mismatch", "targetMatchesBase does not match the exact commit/tree")
    computed_ancestry = git_is_ancestor(repo, data["subject"]["baseCommit"], reobservation["targetCommit"])
    if reobservation["ancestryProven"] != computed_ancestry:
        return Finding("target_ancestry_classification_mismatch", "ancestryProven does not match repository objects")
    observed_changes = git_changed_paths(repo, data["subject"]["baseCommit"], reobservation["targetCommit"])
    if reobservation["writerA"]["changedPaths"] != observed_changes:
        return Finding("writer_a_changed_paths_mismatch", "writer A changed paths do not exactly match base-to-target Git evidence")
    return None


def reobservation_classification_finding(data: dict[str, Any]) -> Finding | None:
    reobservation = data["reobservation"]
    assert reobservation is not None
    writer_a = reobservation["writerA"]
    bindings = data["bindings"]
    read_overlap = any(paths_overlap(changed, claimed) for changed in writer_a["changedPaths"] for claimed in bindings["readSet"])
    any_path_overlap = any(paths_overlap(changed, claimed) for changed in writer_a["changedPaths"] for claimed in bindings["writeSet"] + bindings["readSet"])
    semantic_overlap = bool(set(writer_a["changedSemanticDomains"]) & set(bindings["semanticDomains"]))
    contract_overlap = bool(set(writer_a["changedContractIds"]) & {item["id"] for item in bindings["governingContracts"]})
    generated_overlap = bool(set(writer_a["changedGeneratedPolicyIds"]) & {item["id"] for item in bindings["generatedOutputPolicies"]})
    declared = {
        "readWriteConflict": read_overlap,
        "semanticConflict": semantic_overlap,
        "contractConflict": contract_overlap,
        "generatedEffectConflict": generated_overlap,
    }
    for field, expected in declared.items():
        if reobservation[field] != expected:
            return Finding("conflict_classification_mismatch", f"{field} does not match the bound read/domain/contract/generated evidence")
    computed_disjoint = not (any_path_overlap or semantic_overlap or contract_overlap or generated_overlap)
    if reobservation["interveningChangesDisjoint"] != computed_disjoint:
        return Finding("disjoint_classification_mismatch", "interveningChangesDisjoint ignores or invents a bound change")
    states = {item["path"]: item for item in reobservation["pathStates"]}
    desired_present = all(
        (
            binding["desiredState"] == "absent"
            and states[binding["path"]]["state"] == "absent"
        )
        or (
            binding["desiredState"] == "blob"
            and states[binding["path"]]["state"] == "blob"
            and states[binding["path"]]["blob"] == binding["desiredBlob"]
            and states[binding["path"]]["mode"] == binding["desiredMode"]
        )
        for binding in bindings["pathBindings"]
        if binding["role"] in {"write", "read_write"}
    )
    if reobservation["desiredPostImagesPresent"] != desired_present:
        return Finding("desired_post_image_classification_mismatch", "desiredPostImagesPresent does not match exact target path states")
    return None


def evaluate_reobservation(data: dict[str, Any], repo: Path, oid_length: int) -> Report:
    reobservation = data["reobservation"]
    if reobservation is None:
        return denied(data, "stale", "reobservation_missing", "A-settlement re-observation is absent", "preserve the overlay and wait for canonical settlement evidence")
    if not reobservation["writerA"]["settled"]:
        return denied(data, "wait_registered", "writer_a_unsettled", "writer A has not supplied settlement and release evidence", "retain one deduplicated waiter; completion alone is not settlement")
    if reobservation["activeWriterState"] == "unknown" or reobservation["dirtyOwnerState"] == "unknown":
        return denied(data, "stale", "target_owner_unknown", "active writer or dirty owner state is unknown", "preserve the overlay and resolve ownership")
    target_finding = target_state_finding(data, repo, oid_length)
    if target_finding:
        return make_report(data, "stale", (target_finding,), "preserve the overlay; recapture exact target objects and path states")
    classification = reobservation_classification_finding(data)
    if classification:
        return make_report(data, "deny_binding", (classification,), "recompute the re-observation classification from canonical evidence")

    conflicts = any(
        reobservation[field]
        for field in (
            "contractConflict",
            "generatedEffectConflict",
            "intendedBehaviorConflict",
            "readWriteConflict",
            "renameDeleteConflict",
            "semanticConflict",
            "textualConflict",
        )
    )
    no_op_conflicts = any(
        reobservation[field]
        for field in (
            "contractConflict",
            "generatedEffectConflict",
            "intendedBehaviorConflict",
            "renameDeleteConflict",
            "semanticConflict",
            "textualConflict",
        )
    )
    if reobservation["desiredPostImagesPresent"] and not no_op_conflicts:
        return make_report(data, "no_op", (Finding("desired_state_present", "the target already contains every desired post-image"),), "acquire no generation; settle review, retention, and GC")
    if (
        reobservation["requiredObjectsPresent"]
        and reobservation["ancestryProven"]
        and (reobservation["targetMatchesBase"] or reobservation["interveningChangesDisjoint"])
        and not conflicts
    ):
        return make_report(data, "fast_forward", (Finding("private_rebind_required", "an unchanged private delta may be rebound to the current target"),), "create a new overlay revision/digest in private storage and run full validation")
    if not reobservation["requiredObjectsPresent"] or not reobservation["ancestryProven"]:
        return denied(data, "stale", "target_evidence_incomplete", "required objects or ancestry evidence is unavailable", "preserve the overlay and stop without merging")
    if reobservation["uniqueThreeWayResult"] and not conflicts:
        return make_report(data, "three_way_rebase", (Finding("new_overlay_revision_required", "a unique semantic-conflict-free three-way result is available"),), "materialize a new private overlay revision, recalculate all digests, and revalidate")
    if conflicts:
        return make_report(data, "conflict", (Finding("semantic_owner_escalation_required", "textual, read, semantic, contract, generated-effect, or intended behavior evidence conflicts"),), "freeze both inputs and escalate to the semantic and integration owners")
    return denied(data, "stale", "rebase_not_deterministic", "re-observation cannot select one deterministic disposition", "preserve the overlay and stop")


def evaluate_wake(data: dict[str, Any]) -> Report:
    waiter = data["wake"]["waiter"]
    events = data["wake"]["events"]
    if waiter is None or waiter["state"] != "registered":
        return denied(data, "wait_registered", "waiter_missing", "no open deduplicated waiter is supplied", "register one waiter for the exact assignment, subject, condition, generation, and cursor")
    sequences = [event["sequence"] for event in events]
    if sequences != sorted(sequences) or len(sequences) != len(set(sequences)):
        return denied(data, "wait_unchanged", "wake_event_order_invalid", "wake events are duplicate or out of order", "retain the waiter and await a strictly ordered event")
    fresh = [event for event in events if event["sequence"] > waiter["lastEventSequence"]]
    if not fresh:
        return denied(data, "wait_unchanged", "wake_event_duplicate", "no event advances the waiter's canonical sequence", "retain the waiter")
    event = fresh[0]
    if (
        event["condition"] != waiter["condition"]
        or event["assignmentRevision"] != waiter["assignmentRevision"]
        or event["subjectRef"] != waiter["subjectRef"]
        or event["evidenceCursor"] != waiter["evidenceCursor"]
    ):
        return denied(data, "wait_unchanged", "wake_event_unrelated", "the event does not match the exact waiter key", "retain the waiter without granting authority")
    return make_report(data, "wake_recheck_required", (Finding("wake_is_not_authority", "a matching event requests settlement and admission recomputation only"),), "rerun settlement and admission; do not write or promote from the wake")


def evaluate_promotion(data: dict[str, Any], repo: Path, oid_length: int) -> Report:
    promotion = data["promotion"]
    if not promotion["requested"]:
        return denied(data, "deny_promotion", "promotion_not_requested", "the packet does not contain a promotion request", "retain the report-only overlay")
    if data["overlay"]["state"] not in {"frozen", "promotion_candidate", "revalidated"}:
        return denied(data, "deny_promotion", "overlay_not_frozen", "promotion requires a frozen or revalidated overlay", "freeze and independently validate the exact private subject")
    reobservation = evaluate_reobservation(data, repo, oid_length)
    if reobservation.decision not in {"fast_forward", "three_way_rebase"}:
        return denied(data, "deny_promotion", "promotion_reobservation_ineligible", f"re-observation disposition {reobservation.decision} is not promotion-ready", "create and validate an eligible current overlay revision first")
    review_issue = review_finding(data)
    if review_issue:
        return make_report(data, "deny_promotion", (review_issue,), "obtain a distinct read-only review of the exact current overlay subject")
    if not promotion["newGenerationAcquired"] or promotion["previousGeneration"] is None or promotion["acquiredGeneration"] is None:
        return denied(data, "deny_promotion", "new_live_generation_required", "promotion lacks a newly acquired live-write generation", "rerun settlement/preflight and acquire exactly the next generation separately")
    if promotion["acquiredGeneration"] != promotion["previousGeneration"] + 1:
        return denied(data, "deny_promotion", "live_generation_not_next", "the acquired generation is not exactly previous + 1", "contain the attempt and reconcile generation continuity")
    if promotion["liveMutationObserved"]:
        return denied(data, "contain_generation", "premature_live_mutation", "live mutation occurred before promotion revalidation completed", "contain the generation and reconcile effects")
    if not promotion["targetBindingsCurrent"] or not promotion["revalidatedUnderGeneration"]:
        return denied(data, "contain_generation", "generation_revalidation_incomplete", "target bindings were not revalidated under the acquired generation", "stop before mutation and preserve the overlay")
    assert data["reobservation"] is not None
    if not data["reobservation"]["reviewCapacityAvailable"] or not data["reobservation"]["integrationCapacityAvailable"]:
        return denied(data, "contain_generation", "promotion_capacity_unavailable", "review or integration capacity is unavailable under the acquired generation", "release or contain the generation without mutation")
    if promotion["liveCandidateFreezeDigest"] is not None:
        return denied(data, "deny_promotion", "live_candidate_predeclared", "the report-only promotion request cannot predeclare a live candidate freeze", "materialize only after separate authority, then freeze a new immutable subject")
    return make_report(data, "promotion_candidate", (Finding("new_review_required_after_materialization", "any later live candidate is a distinct generation-baton subject"),), "return evidence to the integration owner; this evaluator performs no promotion")


def evaluate_gc(data: dict[str, Any]) -> Report:
    gc = data["gc"]
    if not gc["requested"]:
        return denied(data, "deny_gc", "gc_not_requested", "the packet does not request GC", "retain private evidence under current policy")
    if gc["terminalState"] not in TERMINAL_OVERLAY_STATES:
        return denied(data, "deny_gc", "overlay_not_terminal", "GC requires a terminal overlay state", "settle overlay disposition before GC")
    if gc["pendingReview"] or gc["pendingPromotion"] or gc["pendingRecovery"] or gc["pendingLegalRetention"]:
        return denied(data, "deny_gc", "gc_predecessor_open", "review, promotion, recovery, or legal retention remains open", "retain the overlay until every predecessor closes")
    if not gc["predecessorsSettled"] or not gc["locatorOwnerKnown"] or not gc["policyCurrent"]:
        return denied(data, "deny_gc", "gc_authority_unknown", "predecessor, locator owner, or policy evidence is not settled", "resolve ownership and policy without broad discovery or deletion")
    if gc["outcome"] == "unknown" or any(value == "unknown" for key, value in gc["resources"].items() if isinstance(value, str)):
        return denied(data, "gc_unknown", "gc_outcome_unknown", "private storage or resource disposition is unknown", "reconcile by opaque ownership evidence; do not scan or delete broad directories")
    resources = gc["resources"]
    if not all(resources[field] for field in ("leaseReleased", "liveSurfacesUnchanged", "processesSettled", "waiterReleased")):
        return denied(data, "deny_gc", "gc_settlement_incomplete", "waiter, lease, process, or live-surface settlement is incomplete", "complete settlement before recording GC")
    if gc["outcome"] == "deleted" and gc["receiptDigest"] is None:
        return denied(data, "deny_gc", "gc_receipt_missing", "a reported deletion lacks its opaque receipt digest", "supply the non-content GC receipt")
    return make_report(data, "gc_settlement_candidate", (Finding("gc_is_adapter_effect", "the supplied disposition may be recorded but no deletion is performed"),), "return the receipt to the settlement owner; this evaluator performs no GC")


def evaluate(value: Any, repo_root: Path | str = Path.cwd()) -> Report:
    data = validate_structure(value)
    repo = Path(repo_root)
    violation = privacy_violation(data)
    if violation:
        return denied(data, "deny_privacy", f"privacy_{violation}", f"tracked packet contains prohibited {violation.replace('_', ' ')} evidence", "remove private content and regenerate the packet")

    compatibility = data["compatibility"]
    if compatibility["overlayEvidenceRequired"] and not compatibility["overlayEvidencePresent"]:
        return denied(data, "overlay_unproven", "overlay_unproven", "generation-baton v1 evidence does not prove private-overlay preparation", "supply the complete overlay v1 evidence or remain on the serialized v1 path")
    if data["operation"] == "compatibility" and not compatibility["overlayEvidenceRequired"]:
        if compatibility["generationBatonV1Present"]:
            return make_report(data, "compatible_v1_report_only", (Finding("v1_not_overlay_proof", "generation-baton v1 remains readable only for its accepted serialized report-only use"),), "retain v1 semantics without migration or overlay authority")
        return denied(data, "legacy_unfenced", "legacy_unfenced", "legacy evidence lacks the accepted generation-baton boundary", "use read-only investigation or owner reconciliation")

    correction_issue = correction_finding(data)
    if correction_issue:
        return make_report(data, "stop_replan", (correction_issue,), "stop equivalent retries and return to the selected owner for replan")
    binding_issue = binding_finding(data)
    if binding_issue:
        return make_report(data, "deny_binding", (binding_issue,), "rebuild the exact canonical binding and all dependent digests")
    if data["overlay"]["digest"] != data["overlay"]["observedDigest"]:
        return denied(data, "deny_binding", "overlay_digest_mismatch", "declared and observed overlay SHA-256 digests differ", "preserve the locator and reconcile private content integrity")
    oid_length = git_oid_length(repo)
    base_issue = base_finding(data, repo, oid_length)
    if base_issue:
        return make_report(data, "stale", (base_issue,), "preserve the overlay record and rebind from an accepted exact base")
    if data["operation"] in {"prepare", "review"} and data["reobservation"] is not None:
        target_issue = target_state_finding(data, repo, oid_length)
        if target_issue:
            decision = "review_stale" if data["operation"] == "review" else "stale"
            return make_report(data, decision, (target_issue,), "recapture the exact repository target evidence")
    effect_issue = effect_finding(data)
    if effect_issue:
        return make_report(data, "contain_unknown_effect", (effect_issue,), "stop preparation and reconcile every forbidden or undeclared effect")
    materialization_issue = materialization_finding(data)
    if materialization_issue:
        return make_report(data, "deny_materialization", (materialization_issue,), "use verified assignment-private scratch or private-index/object materialization")
    lifecycle_issue = lifecycle_finding(data)
    if lifecycle_issue:
        decision = "contain_unknown_effect" if lifecycle_issue.code == "unknown_effect" else ("expired" if lifecycle_issue.code in {"overlay_expired", "objective_withdrawn"} else "stale")
        return make_report(data, decision, (lifecycle_issue,), "preserve immutable receipts and stop; expiry does not authorize deletion")

    operation = data["operation"]
    if operation == "wake":
        return evaluate_wake(data)
    if operation == "reobserve":
        return evaluate_reobservation(data, repo, oid_length)
    if operation == "promote":
        return evaluate_promotion(data, repo, oid_length)
    if operation == "review":
        issue = review_finding(data)
        if issue:
            stale_codes = {"current_review_criteria_mismatch", "current_review_subject_mismatch", "review_stale"}
            return make_report(data, "review_stale" if issue.code in stale_codes else "validator_ineligible", (issue,), "request a distinct read-only review of the exact immutable subject")
        return make_report(data, "review_matches_overlay", (Finding("review_has_no_authority_effect", "the exact review match is decision support only"),), "return the result to the separately authorized owner")
    if operation == "gc":
        return evaluate_gc(data)
    if operation == "correct":
        if data["correction"]["attempt"] != 1:
            return denied(data, "stop_replan", "correction_revision_missing", "correct operation requires the one bounded changed-fingerprint revision", "stop and replan")
        return make_report(data, "correction_candidate", (Finding("new_immutable_subject_required", "the bounded correction is a new overlay and review subject"),), "run the full validation ladder without amending the original candidate")
    return make_report(data, "preparation_candidate", (Finding("overlay_preparer_not_live_writer", "the preparer remains outside the physical checkout write baton"),), "freeze the private candidate and request independent read-only validation")


def report_dict(report: Report) -> dict[str, Any]:
    raw = asdict(report)
    return {
        "schemaVersion": raw["schema_version"],
        "decision": raw["decision"],
        "findings": raw["findings"],
        "operation": raw["operation"],
        "assignmentRevision": raw["assignment_revision"],
        "overlayRevision": raw["overlay_revision"],
        "overlayLocator": raw["overlay_locator"],
        "packetDigest": raw["packet_digest"],
        "authorityEffect": raw["authority_effect"],
        "acceptedAsEvidence": raw["accepted_as_evidence"],
        "runtimeMutationPerformed": raw["runtime_mutation_performed"],
        "disjointLiveWritersEnabled": raw["disjoint_live_writers_enabled"],
        "nextAction": raw["next_action"],
    }


def render_markdown(report: Report) -> str:
    lines = [
        "# Private-Overlay Preparation Report",
        "",
        f"- decision: `{report.decision}`",
        f"- operation: `{report.operation}`",
        f"- assignment revision: `{report.assignment_revision}`",
        f"- overlay revision: `{report.overlay_revision}`",
        f"- overlay locator: `{report.overlay_locator}`",
        f"- authority effect: `{report.authority_effect}`",
        f"- accepted as evidence: `{str(report.accepted_as_evidence).lower()}`",
        f"- runtime mutation performed: `{str(report.runtime_mutation_performed).lower()}`",
        f"- disjoint live writers enabled: `{str(report.disjoint_live_writers_enabled).lower()}`",
        f"- packet digest: `{report.packet_digest}`",
        "",
        "## Findings",
        "",
    ]
    if report.findings:
        lines.extend(f"- `{item.code}`: {item.message}" for item in report.findings)
    else:
        lines.append("- none")
    lines.extend(["", "## Next Action", "", report.next_action])
    return "\n".join(lines) + "\n"


def load_json(path: Path) -> Any:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise InputError(f"cannot read JSON input {path}: {error}") from error


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--repo-root", type=Path, default=Path.cwd())
    parser.add_argument("--format", choices=("json", "markdown"), default="json")
    args = parser.parse_args(argv)
    try:
        report = evaluate(load_json(args.input), args.repo_root)
    except InputError as error:
        print(f"private-overlay preparation input error: {error}", file=sys.stderr)
        return 1
    except EvaluationError as error:
        print(f"private-overlay preparation evaluation error: {error}", file=sys.stderr)
        return 2
    if args.format == "json":
        print(json.dumps(report_dict(report), indent=2, sort_keys=False))
    else:
        print(render_markdown(report), end="")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
