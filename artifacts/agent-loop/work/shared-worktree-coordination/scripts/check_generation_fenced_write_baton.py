#!/usr/bin/env python3
"""Evaluate a report-only generation-fenced physical write-baton packet."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from dataclasses import asdict, dataclass
from pathlib import Path, PurePosixPath
from typing import Any, Iterable


CURRENT_SOURCE = "generation_baton_v1"
WAKE_CONDITIONS = {
    "baton_generation_advanced",
    "semantic_predecessor_settled",
    "owner_resolution_recorded",
    "review_capacity_available",
    "integration_capacity_available",
    "parent_coordinator_settled",
    "target_or_contract_revalidated",
}
NON_BLOCKING_DECISIONS = {
    "candidate_frozen",
    "integration_candidate",
    "reconciliation_candidate",
    "review_matches_frozen_candidate",
    "wait_registered",
    "wake_recheck_required",
    "write_candidate",
}
ROOT_KEYS = {
    "schemaVersion",
    "operation",
    "authority",
    "physicalCheckout",
    "baton",
    "proposed",
    "governingContracts",
    "semanticPredecessors",
    "capacity",
    "reviewCriteria",
    "validatorEligibility",
    "candidate",
    "review",
    "waiter",
    "parent",
    "compatibility",
    "privacy",
    "evidenceRefs",
}


class InputError(ValueError):
    """The input is not a closed generation-baton packet."""


@dataclass(frozen=True)
class Finding:
    code: str
    message: str


@dataclass(frozen=True)
class Report:
    schema_version: str
    decision: str
    findings: tuple[Finding, ...]
    operation: str
    assignment_revision: str
    physical_checkout_identity: str
    current_generation: int
    requested_generation: int | None
    packet_digest: str
    authority_effect: str
    accepted_as_evidence: bool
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
    if not isinstance(value, str) or not value.strip():
        raise InputError(f"{name} must be a non-empty string")
    return value.strip()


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


def require_nullable_string(value: Any, name: str) -> str | None:
    if value is None:
        return None
    return require_string(value, name)


def require_digest(value: Any, name: str) -> str:
    digest = require_string(value, name)
    if not re.fullmatch(r"[0-9a-f]{64}", digest):
        raise InputError(f"{name} must be a lowercase SHA-256 digest")
    return digest


def require_nullable_digest(value: Any, name: str) -> str | None:
    if value is None:
        return None
    return require_digest(value, name)


def require_commit(value: Any, name: str) -> str:
    commit = require_string(value, name)
    if not re.fullmatch(r"[0-9a-f]{40,64}", commit):
        raise InputError(f"{name} must be a full lowercase commit or tree id")
    return commit


def require_strings(value: Any, name: str, *, non_empty: bool = False) -> list[str]:
    if not isinstance(value, list):
        raise InputError(f"{name} must be an array")
    rendered = [require_string(item, f"{name}[]") for item in value]
    if len(rendered) != len(set(rendered)):
        raise InputError(f"{name} must not contain duplicates")
    if non_empty and not rendered:
        raise InputError(f"{name} must not be empty")
    return rendered


def normalize_path(value: Any, name: str) -> str:
    candidate = require_string(value, name)
    if value != candidate:
        raise InputError(f"{name} must not contain surrounding whitespace")
    if "\\" in candidate:
        raise InputError(f"{name} must use canonical POSIX separators")
    if candidate.startswith("/") or re.match(r"^[A-Za-z]:/", candidate):
        raise InputError(f"{name} must be repository-relative")
    if any(token in candidate for token in "*?[]{}"):
        raise InputError(f"{name} must be exact, not a glob")
    normalized = PurePosixPath(candidate)
    if ".." in normalized.parts:
        raise InputError(f"{name} must not escape the repository")
    rendered = normalized.as_posix().removeprefix("./").rstrip("/")
    if not rendered or rendered == ".":
        raise InputError(f"{name} must not select the repository root")
    if candidate != rendered:
        raise InputError(f"{name} must be a canonical repository-relative path")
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


def validate_structure(data: Any) -> dict[str, Any]:
    root = require_object(data, "input", ROOT_KEYS)
    if root["schemaVersion"] != 1:
        raise InputError("schemaVersion must equal 1")
    operation = require_string(root["operation"], "operation")
    if operation not in {"acquire", "write", "freeze", "review", "wait", "wake", "integrate", "reconcile"}:
        raise InputError(f"unsupported operation: {operation}")

    authority = require_object(
        root["authority"],
        "authority",
        {"controlStrength", "authorityEffect", "acceptedAsEvidence"},
    )
    if authority["controlStrength"] != "report_only":
        raise InputError("authority.controlStrength must equal report_only")
    if authority["authorityEffect"] != "none":
        raise InputError("authority.authorityEffect must equal none")
    if authority["acceptedAsEvidence"] is not False:
        raise InputError("authority.acceptedAsEvidence must equal false")

    checkout = require_object(
        root["physicalCheckout"],
        "physicalCheckout",
        {
            "identity",
            "executionSurface",
            "observedHead",
            "observedTree",
            "dirtyManifestDigest",
            "activeWriterState",
            "dirtyOwnershipState",
            "activeWriters",
        },
    )
    require_string(checkout["identity"], "physicalCheckout.identity")
    if checkout["executionSurface"] not in {"task_root", "isolated_child"}:
        raise InputError("physicalCheckout.executionSurface is invalid")
    require_commit(checkout["observedHead"], "physicalCheckout.observedHead")
    require_commit(checkout["observedTree"], "physicalCheckout.observedTree")
    require_digest(checkout["dirtyManifestDigest"], "physicalCheckout.dirtyManifestDigest")
    for field in ("activeWriterState", "dirtyOwnershipState"):
        if checkout[field] not in {"known", "unknown"}:
            raise InputError(f"physicalCheckout.{field} is invalid")
    if not isinstance(checkout["activeWriters"], list):
        raise InputError("physicalCheckout.activeWriters must be an array")
    for index, writer_value in enumerate(checkout["activeWriters"]):
        writer = require_object(
            writer_value,
            f"physicalCheckout.activeWriters[{index}]",
            {"assignmentRevision", "generation", "scopeDigest"},
        )
        require_string(writer["assignmentRevision"], f"activeWriters[{index}].assignmentRevision")
        require_int(writer["generation"], f"activeWriters[{index}].generation")
        require_digest(writer["scopeDigest"], f"activeWriters[{index}].scopeDigest")

    baton = require_object(
        root["baton"],
        "baton",
        {
            "state",
            "generation",
            "holderAssignmentRevision",
            "scopeDigest",
            "baselineCommit",
            "baselineTree",
            "preflightDigest",
            "predecessorSetDigest",
        },
    )
    if baton["state"] not in {"available", "held", "frozen", "released", "contained"}:
        raise InputError("baton.state is invalid")
    require_int(baton["generation"], "baton.generation")
    require_nullable_string(baton["holderAssignmentRevision"], "baton.holderAssignmentRevision")
    require_nullable_digest(baton["scopeDigest"], "baton.scopeDigest")
    require_commit(baton["baselineCommit"], "baton.baselineCommit")
    require_commit(baton["baselineTree"], "baton.baselineTree")
    require_digest(baton["preflightDigest"], "baton.preflightDigest")
    require_digest(baton["predecessorSetDigest"], "baton.predecessorSetDigest")

    proposed = require_object(
        root["proposed"],
        "proposed",
        {"assignmentRevision", "expectedGeneration", "requestedGeneration", "scope", "cas"},
    )
    require_string(proposed["assignmentRevision"], "proposed.assignmentRevision")
    require_nullable_int(proposed["expectedGeneration"], "proposed.expectedGeneration")
    require_nullable_int(proposed["requestedGeneration"], "proposed.requestedGeneration")
    scope = require_object(
        proposed["scope"],
        "proposed.scope",
        {"writePaths", "semanticDomains", "baselineCommit", "baselineTree", "preflightDigest", "digest"},
    )
    require_paths(scope["writePaths"], "proposed.scope.writePaths", non_empty=True)
    require_strings(scope["semanticDomains"], "proposed.scope.semanticDomains", non_empty=True)
    require_commit(scope["baselineCommit"], "proposed.scope.baselineCommit")
    require_commit(scope["baselineTree"], "proposed.scope.baselineTree")
    require_digest(scope["preflightDigest"], "proposed.scope.preflightDigest")
    require_digest(scope["digest"], "proposed.scope.digest")
    if proposed["cas"] is not None:
        cas = require_object(
            proposed["cas"],
            "proposed.cas",
            {"contenders", "winnerAssignmentRevision", "receiptDigest"},
        )
        require_strings(cas["contenders"], "proposed.cas.contenders", non_empty=True)
        require_string(cas["winnerAssignmentRevision"], "proposed.cas.winnerAssignmentRevision")
        require_digest(cas["receiptDigest"], "proposed.cas.receiptDigest")

    if not isinstance(root["governingContracts"], list) or not root["governingContracts"]:
        raise InputError("governingContracts must be a non-empty array")
    contract_ids: list[str] = []
    for index, contract_value in enumerate(root["governingContracts"]):
        contract = require_object(
            contract_value,
            f"governingContracts[{index}]",
            {"id", "expectedDigest", "observedDigest"},
        )
        contract_ids.append(require_string(contract["id"], f"governingContracts[{index}].id"))
        require_digest(contract["expectedDigest"], f"governingContracts[{index}].expectedDigest")
        require_digest(contract["observedDigest"], f"governingContracts[{index}].observedDigest")
    if len(contract_ids) != len(set(contract_ids)):
        raise InputError("governingContracts ids must be unique")

    if not isinstance(root["semanticPredecessors"], list):
        raise InputError("semanticPredecessors must be an array")
    predecessor_ids: list[str] = []
    for index, predecessor_value in enumerate(root["semanticPredecessors"]):
        predecessor = require_object(
            predecessor_value,
            f"semanticPredecessors[{index}]",
            {"id", "state", "candidateDigest", "contractDigest"},
        )
        predecessor_ids.append(require_string(predecessor["id"], f"semanticPredecessors[{index}].id"))
        if predecessor["state"] not in {"settled", "unsettled", "changed", "superseded"}:
            raise InputError(f"semanticPredecessors[{index}].state is invalid")
        require_digest(predecessor["candidateDigest"], f"semanticPredecessors[{index}].candidateDigest")
        require_digest(predecessor["contractDigest"], f"semanticPredecessors[{index}].contractDigest")
    if len(predecessor_ids) != len(set(predecessor_ids)):
        raise InputError("semanticPredecessors ids must be unique")

    capacity = require_object(
        root["capacity"],
        "capacity",
        {
            "pendingReviews",
            "reviewCapacity",
            "pendingIntegrations",
            "integrationCapacity",
            "frozenCandidateDigestsAwaitingReview",
            "acceptedCandidateDigestsAwaitingIntegration",
        },
    )
    for field in ("pendingReviews", "reviewCapacity", "pendingIntegrations", "integrationCapacity"):
        require_int(capacity[field], f"capacity.{field}")
    for field in (
        "frozenCandidateDigestsAwaitingReview",
        "acceptedCandidateDigestsAwaitingIntegration",
    ):
        for item in require_strings(capacity[field], f"capacity.{field}"):
            require_digest(item, f"capacity.{field}[]")

    review_criteria = require_object(
        root["reviewCriteria"],
        "reviewCriteria",
        {"revision", "digest"},
    )
    require_string(review_criteria["revision"], "reviewCriteria.revision")
    require_digest(review_criteria["digest"], "reviewCriteria.digest")

    if root["validatorEligibility"] is not None:
        eligibility = require_object(
            root["validatorEligibility"],
            "validatorEligibility",
            {
                "reviewerId",
                "candidateAuthorAssignmentRevision",
                "subjectFreezeDigest",
                "criteriaRevision",
                "policyDigest",
                "capabilityEvidenceDigest",
                "independenceEvidenceDigest",
                "correlationEvidenceDigest",
                "authorizedMode",
                "decision",
                "digest",
            },
        )
        require_string(eligibility["reviewerId"], "validatorEligibility.reviewerId")
        require_string(
            eligibility["candidateAuthorAssignmentRevision"],
            "validatorEligibility.candidateAuthorAssignmentRevision",
        )
        require_string(eligibility["criteriaRevision"], "validatorEligibility.criteriaRevision")
        for field in (
            "subjectFreezeDigest",
            "policyDigest",
            "capabilityEvidenceDigest",
            "independenceEvidenceDigest",
            "correlationEvidenceDigest",
            "digest",
        ):
            require_digest(eligibility[field], f"validatorEligibility.{field}")
        if eligibility["authorizedMode"] != "read_only":
            raise InputError("validatorEligibility.authorizedMode must equal read_only")
        if eligibility["decision"] not in {"eligible", "ineligible", "unknown"}:
            raise InputError("validatorEligibility.decision is invalid")

    if root["candidate"] is not None:
        candidate = require_object(
            root["candidate"],
            "candidate",
            {
                "state",
                "freezeDigest",
                "commit",
                "tree",
                "parentCommit",
                "changedPaths",
                "changedPathsDigest",
                "semanticDomains",
                "governingContractsDigest",
                "assignmentRevision",
                "generation",
                "scopeDigest",
                "preflightDigest",
                "predecessorSetDigest",
                "validationReceiptDigests",
            },
        )
        if candidate["state"] != "frozen":
            raise InputError("candidate.state must equal frozen")
        for field in (
            "freezeDigest",
            "changedPathsDigest",
            "governingContractsDigest",
            "scopeDigest",
            "preflightDigest",
            "predecessorSetDigest",
        ):
            require_digest(candidate[field], f"candidate.{field}")
        for field in ("commit", "tree", "parentCommit"):
            require_commit(candidate[field], f"candidate.{field}")
        require_paths(candidate["changedPaths"], "candidate.changedPaths", non_empty=True)
        require_strings(candidate["semanticDomains"], "candidate.semanticDomains", non_empty=True)
        require_string(candidate["assignmentRevision"], "candidate.assignmentRevision")
        require_int(candidate["generation"], "candidate.generation")
        for item in require_strings(
            candidate["validationReceiptDigests"],
            "candidate.validationReceiptDigests",
            non_empty=True,
        ):
            require_digest(item, "candidate.validationReceiptDigests[]")

    if root["review"] is not None:
        review = require_object(
            root["review"],
            "review",
            {
                "reviewerId",
                "independent",
                "readOnly",
                "authoredCandidate",
                "validatorEligibilityDigest",
                "subjectFreezeDigest",
                "candidateCommit",
                "candidateTree",
                "assignmentRevision",
                "generation",
                "scopeDigest",
                "criteriaRevision",
                "criteriaDigest",
                "validationReceiptDigests",
                "decision",
            },
        )
        require_string(review["reviewerId"], "review.reviewerId")
        for field in ("independent", "readOnly", "authoredCandidate"):
            require_bool(review[field], f"review.{field}")
        for field in (
            "validatorEligibilityDigest",
            "subjectFreezeDigest",
            "scopeDigest",
            "criteriaDigest",
        ):
            require_digest(review[field], f"review.{field}")
        for field in ("candidateCommit", "candidateTree"):
            require_commit(review[field], f"review.{field}")
        require_string(review["assignmentRevision"], "review.assignmentRevision")
        require_int(review["generation"], "review.generation")
        require_string(review["criteriaRevision"], "review.criteriaRevision")
        for item in require_strings(
            review["validationReceiptDigests"],
            "review.validationReceiptDigests",
            non_empty=True,
        ):
            require_digest(item, "review.validationReceiptDigests[]")
        if review["decision"] not in {"pending", "accepted", "rejected"}:
            raise InputError("review.decision is invalid")

    waiter = require_object(
        root["waiter"],
        "waiter",
        {
            "state",
            "key",
            "assignmentRevision",
            "condition",
            "evidenceCursor",
            "registeredGeneration",
            "lastEventSequence",
            "seenEventIds",
            "observedEvent",
        },
    )
    if waiter["state"] not in {"none", "registered"}:
        raise InputError("waiter.state is invalid")
    require_nullable_digest(waiter["key"], "waiter.key")
    require_nullable_string(waiter["assignmentRevision"], "waiter.assignmentRevision")
    if waiter["condition"] is not None and waiter["condition"] not in WAKE_CONDITIONS:
        raise InputError("waiter.condition is invalid")
    require_nullable_string(waiter["evidenceCursor"], "waiter.evidenceCursor")
    require_nullable_int(waiter["registeredGeneration"], "waiter.registeredGeneration")
    require_int(waiter["lastEventSequence"], "waiter.lastEventSequence")
    require_strings(waiter["seenEventIds"], "waiter.seenEventIds")
    if waiter["observedEvent"] is not None:
        event = require_object(
            waiter["observedEvent"],
            "waiter.observedEvent",
            {"id", "kind", "assignmentRevision", "evidenceCursor", "sequence", "evidenceDigest"},
        )
        require_string(event["id"], "waiter.observedEvent.id")
        if event["kind"] not in WAKE_CONDITIONS:
            raise InputError("waiter.observedEvent.kind is invalid")
        require_string(event["assignmentRevision"], "waiter.observedEvent.assignmentRevision")
        require_string(event["evidenceCursor"], "waiter.observedEvent.evidenceCursor")
        require_int(event["sequence"], "waiter.observedEvent.sequence", minimum=1)
        require_digest(event["evidenceDigest"], "waiter.observedEvent.evidenceDigest")

    parent = require_object(
        root["parent"],
        "parent",
        {
            "coordinatorState",
            "expectedTargetCommit",
            "observedTargetCommit",
            "expectedTargetTree",
            "observedTargetTree",
            "expectedDirtyManifestDigest",
            "observedDirtyManifestDigest",
            "pathOrDomainOverlap",
            "driftPaths",
            "driftSemanticDomains",
            "driftGoverningContractIds",
            "settlementDigest",
        },
    )
    if parent["coordinatorState"] not in {"active", "settled", "unknown"}:
        raise InputError("parent.coordinatorState is invalid")
    for field in ("expectedTargetCommit", "observedTargetCommit", "expectedTargetTree", "observedTargetTree"):
        require_commit(parent[field], f"parent.{field}")
    for field in ("expectedDirtyManifestDigest", "observedDirtyManifestDigest"):
        require_digest(parent[field], f"parent.{field}")
    require_bool(parent["pathOrDomainOverlap"], "parent.pathOrDomainOverlap")
    require_paths(parent["driftPaths"], "parent.driftPaths")
    require_strings(parent["driftSemanticDomains"], "parent.driftSemanticDomains")
    require_strings(parent["driftGoverningContractIds"], "parent.driftGoverningContractIds")
    require_nullable_digest(parent["settlementDigest"], "parent.settlementDigest")

    compatibility = require_object(
        root["compatibility"],
        "compatibility",
        {"source", "generationEvidence", "candidateFreezeEvidence", "exactReviewEvidence", "eventWakeEvidence"},
    )
    if compatibility["source"] not in {
        CURRENT_SOURCE,
        "worktree_request_coordination_v1",
        "preflight_v4",
        "settlement_v3",
        "claim_registry_v1",
    }:
        raise InputError("compatibility.source is invalid")
    for field in ("generationEvidence", "candidateFreezeEvidence", "exactReviewEvidence", "eventWakeEvidence"):
        require_bool(compatibility[field], f"compatibility.{field}")

    privacy = require_object(
        root["privacy"],
        "privacy",
        {
            "containsPromptBody",
            "containsTranscript",
            "containsPrivateReasoning",
            "containsSecret",
            "containsRuntimeHandle",
            "containsTerminalIdentifier",
            "containsAbsoluteLocalPath",
        },
    )
    for field, value in privacy.items():
        if value is not False:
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
    sensitive_patterns = (
        (r"^(?:/|[A-Za-z]:[/\\])", "absolute_local_path"),
        (r"(?i)\bfile:(?:/{1,3}|[A-Za-z]:[/\\])", "absolute_local_path"),
        (
            r"(?:^|[\s:=('`\"])/(?:[A-Za-z0-9._-]+(?:/[A-Za-z0-9._-]+)*)",
            "absolute_local_path",
        ),
        (r"[A-Za-z]:[/\\](?:[^\s]+)", "absolute_local_path"),
        (r"\bterm_[A-Za-z0-9-]+\b", "terminal_identifier"),
        (r"\b(?:ctx|dcap|dispatch|msg|run)_[A-Za-z0-9_-]+\b", "runtime_handle"),
        (r"(?i)\bprompt(?:\s*body)?\s*[:=]", "prompt_body"),
        (r"(?i)\bprompt\s+body\b", "prompt_body"),
        (r"(?i)\b(?:terminal\s+)?transcript\s*[:=]", "transcript"),
        (r"(?i)\bterminal\s+transcript\b", "transcript"),
        (r"(?i)\bprivate\s+reasoning\b", "private_reasoning"),
        (
            r"(?i)\b(?:secret|credential|password|api[-_ ]?key|access[-_ ]?token|owner[-_ ]?token)\s*[:=]",
            "secret",
        ),
    )
    for text in iter_strings(value):
        for pattern, code in sensitive_patterns:
            if re.search(pattern, text):
                return code
    return None


def scope_material(scope: dict[str, Any]) -> dict[str, Any]:
    return {
        "writePaths": sorted(scope["writePaths"]),
        "semanticDomains": sorted(scope["semanticDomains"]),
        "baselineCommit": scope["baselineCommit"],
        "baselineTree": scope["baselineTree"],
        "preflightDigest": scope["preflightDigest"],
    }


def predecessor_material(predecessors: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return sorted(
        (
            {
                "id": item["id"],
                "state": item["state"],
                "candidateDigest": item["candidateDigest"],
                "contractDigest": item["contractDigest"],
            }
            for item in predecessors
        ),
        key=lambda item: item["id"],
    )


def contracts_material(contracts: list[dict[str, Any]]) -> list[dict[str, str]]:
    return sorted(
        ({"id": item["id"], "digest": item["expectedDigest"]} for item in contracts),
        key=lambda item: item["id"],
    )


def cas_material(data: dict[str, Any]) -> dict[str, Any]:
    cas = data["proposed"]["cas"]
    return {
        "physicalCheckoutIdentity": data["physicalCheckout"]["identity"],
        "currentGeneration": data["baton"]["generation"],
        "requestedGeneration": data["proposed"]["requestedGeneration"],
        "scopeDigest": data["proposed"]["scope"]["digest"],
        "contenders": sorted(cas["contenders"]),
        "winnerAssignmentRevision": cas["winnerAssignmentRevision"],
    }


def candidate_material(candidate: dict[str, Any]) -> dict[str, Any]:
    return {key: candidate[key] for key in candidate if key != "freezeDigest"}


def validator_eligibility_material(eligibility: dict[str, Any]) -> dict[str, Any]:
    return {key: eligibility[key] for key in eligibility if key != "digest"}


def waiter_material(waiter: dict[str, Any]) -> dict[str, Any]:
    return {
        "assignmentRevision": waiter["assignmentRevision"],
        "condition": waiter["condition"],
        "evidenceCursor": waiter["evidenceCursor"],
        "registeredGeneration": waiter["registeredGeneration"],
    }


def make_report(
    data: dict[str, Any],
    decision: str,
    findings: Iterable[Finding],
    next_action: str,
) -> Report:
    return Report(
        schema_version="generation-fenced-write-baton-report/v1",
        decision=decision,
        findings=tuple(sorted(findings, key=lambda item: (item.code, item.message))),
        operation=data["operation"],
        assignment_revision=data["proposed"]["assignmentRevision"],
        physical_checkout_identity=data["physicalCheckout"]["identity"],
        current_generation=data["baton"]["generation"],
        requested_generation=data["proposed"]["requestedGeneration"],
        packet_digest=digest_json(data),
        authority_effect="none",
        accepted_as_evidence=False,
        next_action=next_action,
    )


def denied(data: dict[str, Any], decision: str, code: str, message: str, next_action: str) -> Report:
    return make_report(data, decision, (Finding(code, message),), next_action)


def parent_drift(parent: dict[str, Any]) -> bool:
    return bool(
        parent["driftPaths"]
        or parent["driftSemanticDomains"]
        or parent["driftGoverningContractIds"]
        or any(
            parent[left] != parent[right]
            for left, right in (
                ("expectedTargetCommit", "observedTargetCommit"),
                ("expectedTargetTree", "observedTargetTree"),
                ("expectedDirtyManifestDigest", "observedDirtyManifestDigest"),
            )
        )
    )


def parent_overlap(data: dict[str, Any]) -> bool:
    parent = data["parent"]
    scope = data["proposed"]["scope"]
    contract_ids = {item["id"] for item in data["governingContracts"]}
    return bool(
        set(parent["driftPaths"]) & set(scope["writePaths"])
        or set(parent["driftSemanticDomains"]) & set(scope["semanticDomains"])
        or set(parent["driftGoverningContractIds"]) & contract_ids
    )


def validate_candidate(data: dict[str, Any]) -> Finding | None:
    candidate = data["candidate"]
    if candidate is None:
        return Finding("candidate_missing", "operation requires one immutable frozen candidate")
    proposed = data["proposed"]
    scope = proposed["scope"]
    baton = data["baton"]
    checkout = data["physicalCheckout"]
    bindings = {
        "assignmentRevision": proposed["assignmentRevision"],
        "generation": baton["generation"],
        "scopeDigest": scope["digest"],
        "preflightDigest": scope["preflightDigest"],
        "predecessorSetDigest": baton["predecessorSetDigest"],
        "parentCommit": scope["baselineCommit"],
        "commit": checkout["observedHead"],
        "tree": checkout["observedTree"],
    }
    for field, expected in bindings.items():
        if candidate[field] != expected:
            return Finding("candidate_binding_mismatch", f"candidate.{field} does not bind the exact packet subject")
    if sorted(candidate["changedPaths"]) != sorted(scope["writePaths"]):
        return Finding("candidate_path_mismatch", "candidate changed paths do not equal the claimed write paths")
    if candidate["changedPathsDigest"] != digest_json(sorted(candidate["changedPaths"])):
        return Finding("candidate_path_digest_mismatch", "candidate changed-path digest is stale")
    if sorted(candidate["semanticDomains"]) != sorted(scope["semanticDomains"]):
        return Finding("candidate_domain_mismatch", "candidate semantic domains do not equal the claimed domains")
    if candidate["governingContractsDigest"] != digest_json(contracts_material(data["governingContracts"])):
        return Finding("candidate_contract_digest_mismatch", "candidate governing-contract digest is stale")
    if candidate["freezeDigest"] != digest_json(candidate_material(candidate)):
        return Finding("candidate_freeze_digest_mismatch", "candidate freeze digest does not bind its immutable fields")
    return None


def validate_review(data: dict[str, Any]) -> Finding | None:
    candidate = data["candidate"]
    review = data["review"]
    eligibility = data["validatorEligibility"]
    if candidate is None or review is None or eligibility is None:
        return Finding(
            "review_subject_missing",
            "review requires a frozen candidate, closed validator eligibility, and exact review packet",
        )
    if eligibility["digest"] != digest_json(validator_eligibility_material(eligibility)):
        return Finding(
            "validator_eligibility_digest_mismatch",
            "validator eligibility digest does not bind its closed evidence",
        )
    eligibility_bindings = {
        "reviewerId": review["reviewerId"],
        "candidateAuthorAssignmentRevision": candidate["assignmentRevision"],
        "subjectFreezeDigest": candidate["freezeDigest"],
        "criteriaRevision": data["reviewCriteria"]["revision"],
    }
    for field, expected in eligibility_bindings.items():
        if eligibility[field] != expected:
            return Finding(
                "validator_eligibility_binding_mismatch",
                f"validatorEligibility.{field} does not bind the exact review subject",
            )
    if (
        eligibility["decision"] != "eligible"
        or eligibility["authorizedMode"] != "read_only"
        or eligibility["reviewerId"] == eligibility["candidateAuthorAssignmentRevision"]
    ):
        return Finding(
            "validator_not_eligible",
            "validator eligibility evidence does not establish a distinct read-only reviewer",
        )
    if (
        not review["independent"]
        or not review["readOnly"]
        or review["authoredCandidate"]
        or review["reviewerId"] == data["proposed"]["assignmentRevision"]
    ):
        return Finding(
            "reviewer_not_independent",
            "reviewer must be independent, read-only, and not a candidate author",
        )
    bindings = {
        "validatorEligibilityDigest": eligibility["digest"],
        "subjectFreezeDigest": candidate["freezeDigest"],
        "candidateCommit": candidate["commit"],
        "candidateTree": candidate["tree"],
        "assignmentRevision": candidate["assignmentRevision"],
        "generation": candidate["generation"],
        "scopeDigest": candidate["scopeDigest"],
        "validationReceiptDigests": candidate["validationReceiptDigests"],
        "criteriaRevision": data["reviewCriteria"]["revision"],
        "criteriaDigest": data["reviewCriteria"]["digest"],
    }
    for field, expected in bindings.items():
        if review[field] != expected:
            return Finding("review_binding_mismatch", f"review.{field} does not bind the frozen candidate")
    return None


def evaluate(value: Any) -> Report:
    data = validate_structure(value)
    violation = privacy_violation(data)
    if violation:
        return denied(
            data,
            "deny_privacy",
            f"privacy_{violation}",
            f"tracked packet contains prohibited {violation.replace('_', ' ')} evidence",
            "remove sensitive or runtime-private material and regenerate the packet",
        )

    compatibility = data["compatibility"]
    complete_compatibility = compatibility["source"] == CURRENT_SOURCE and all(
        compatibility[field]
        for field in ("generationEvidence", "candidateFreezeEvidence", "exactReviewEvidence", "eventWakeEvidence")
    )
    if not complete_compatibility:
        return denied(
            data,
            "legacy_unfenced",
            "legacy_unfenced",
            "legacy evidence remains readable but lacks the complete generation/freeze/review/wake proof",
            "use read-only investigation or explicit owner reconciliation; do not admit a writer",
        )

    contracts = data["governingContracts"]
    if any(item["expectedDigest"] != item["observedDigest"] for item in contracts):
        return denied(
            data,
            "fence_contract_drift",
            "governing_contract_drift",
            "an observed governing-contract digest differs from the expected digest",
            "preserve the candidate and revalidate against the accepted contract",
        )

    checkout = data["physicalCheckout"]
    parent = data["parent"]
    operation = data["operation"]
    informational: list[Finding] = []
    if parent["coordinatorState"] == "unknown":
        return denied(
            data,
            "require_owner_resolution",
            "parent_owner_unknown",
            "the direct parent coordinator ownership is unknown",
            "resolve the parent owner without mutating or consuming the parent Run",
        )
    drifted = parent_drift(parent)
    computed_parent_overlap = parent_overlap(data)
    if parent["pathOrDomainOverlap"] != computed_parent_overlap:
        return denied(
            data,
            "deny_binding",
            "parent_overlap_classification_mismatch",
            "declared parent overlap does not match exact path, domain, and contract evidence",
            "recompute parent drift classification from the closed packet",
        )
    if drifted and computed_parent_overlap:
        return denied(
            data,
            "fence_parent_drift",
            "parent_drift_overlap",
            "parent drift overlaps an owned path, semantic domain, or governing contract",
            "freeze the child candidate and replan from the accepted parent target",
        )
    if drifted:
        informational.append(
            Finding(
                "parent_drift_non_overlapping",
                "non-overlapping parent drift permits isolated candidate preparation only",
            )
        )
    if operation == "integrate" and (
        drifted or parent["coordinatorState"] != "settled" or parent["settlementDigest"] is None
    ):
        return denied(
            data,
            "fence_parent_drift",
            "parent_integration_predecessor_unsettled",
            "integration requires settled parent resources and exact revalidated target evidence",
            "wait for the parent owner to settle and revalidate before any rebase or integration",
        )

    if checkout["activeWriterState"] == "unknown" or checkout["dirtyOwnershipState"] == "unknown":
        return denied(
            data,
            "require_owner_resolution",
            "checkout_ownership_unknown",
            "active writer or dirty-path ownership is unknown",
            "resolve physical checkout ownership before mutation",
        )
    proposed = data["proposed"]
    scope = proposed["scope"]
    baton = data["baton"]
    expected_scope_digest = digest_json(scope_material(scope))
    if scope["digest"] != expected_scope_digest:
        return denied(
            data,
            "deny_binding",
            "scope_digest_mismatch",
            "scope digest does not bind exact paths, domains, baseline, and preflight",
            "regenerate the assignment scope from current evidence",
        )
    conflicting_scope_writers = [
        writer
        for writer in checkout["activeWriters"]
        if writer["assignmentRevision"] != proposed["assignmentRevision"]
        and writer["scopeDigest"] == scope["digest"]
    ]
    if conflicting_scope_writers:
        return denied(
            data,
            "require_owner_resolution",
            "duplicate_scope_writer",
            "another active writer presents the same scope digest",
            "reconcile the overlapping claim; distinct writers require distinct preflight-bound scopes",
        )
    expected_predecessor_digest = digest_json(predecessor_material(data["semanticPredecessors"]))
    binding_pairs = (
        (baton["baselineCommit"], scope["baselineCommit"], "baseline_commit_mismatch"),
        (baton["baselineTree"], scope["baselineTree"], "baseline_tree_mismatch"),
        (baton["preflightDigest"], scope["preflightDigest"], "preflight_digest_mismatch"),
        (baton["predecessorSetDigest"], expected_predecessor_digest, "predecessor_digest_mismatch"),
    )
    for observed, expected, code in binding_pairs:
        if observed != expected:
            return denied(
                data,
                "deny_binding",
                code,
                "baton binding does not match the exact assignment evidence",
                "regenerate the baton from the accepted baseline and predecessor set",
            )
    if baton["scopeDigest"] is not None and baton["scopeDigest"] != scope["digest"]:
        return denied(
            data,
            "deny_binding",
            "baton_scope_mismatch",
            "held baton scope differs from the proposed exact scope",
            "do not widen or replace a held scope in place",
        )
    if operation == "write" and data["candidate"] is not None:
        return denied(
            data,
            "deny_frozen_mutation",
            "post_freeze_mutation",
            "a frozen candidate cannot be amended under the same generation",
            "create a new assignment revision and generation for correction",
        )
    if operation in {"acquire", "write"} and (
        checkout["observedHead"] != scope["baselineCommit"]
        or checkout["observedTree"] != scope["baselineTree"]
    ):
        return denied(
            data,
            "deny_binding",
            "checkout_baseline_mismatch",
            "physical checkout HEAD/tree does not match the exact assignment baseline",
            "refresh settlement and preflight before mutation",
        )

    if operation not in {"wait", "wake"}:
        for predecessor in data["semanticPredecessors"]:
            if predecessor["state"] == "unsettled":
                return denied(
                    data,
                    "fence_predecessor",
                    "semantic_predecessor_unsettled",
                    "a semantic integration predecessor is not settled",
                    "register semantic_predecessor_settled and wait for canonical evidence",
                )
            if predecessor["state"] == "changed":
                return denied(
                    data,
                    "fence_predecessor",
                    "semantic_predecessor_changed",
                    "a semantic predecessor candidate or contract changed",
                    "preserve the candidate and revalidate the ordered contribution set",
                )

    expected_generation = proposed["expectedGeneration"]
    requested_generation = proposed["requestedGeneration"]
    current_generation = baton["generation"]
    if expected_generation is None:
        return denied(
            data,
            "deny_generation",
            "generation_missing",
            "write-capable operation lacks an expected generation",
            "reread the current baton generation before retry",
        )
    if expected_generation != current_generation:
        direction = "stale" if expected_generation < current_generation else "future"
        return denied(
            data,
            "deny_generation",
            f"generation_{direction}",
            f"expected generation is {direction} relative to the current baton",
            "wait for a canonical generation event and rerun full admission",
        )

    capacity = data["capacity"]
    if operation == "acquire":
        candidate = data["candidate"]
        review = data["review"]
        frozen_review_backlog = candidate is not None and (
            review is None or review["decision"] == "pending"
        )
        accepted_integration_backlog = (
            candidate is not None
            and review is not None
            and review["decision"] == "accepted"
        )
        if frozen_review_backlog:
            return denied(
                data,
                "deny_backpressure",
                "frozen_candidate_awaiting_review",
                "a same-checkout frozen candidate is awaiting exact independent review",
                "retain one blocked waiter until review capacity and exact review evidence settle",
            )
        if accepted_integration_backlog:
            return denied(
                data,
                "deny_backpressure",
                "accepted_integration_backlog",
                "a same-checkout accepted candidate is awaiting integration",
                "do not open another writer until the accepted candidate settles",
            )
        if (
            capacity["pendingReviews"] >= capacity["reviewCapacity"]
            or capacity["pendingIntegrations"] >= capacity["integrationCapacity"]
        ):
            return denied(
                data,
                "deny_backpressure",
                "review_or_integration_capacity_exhausted",
                "review or integration capacity is exhausted",
                "wait for capacity; unrelated backlog below capacity does not consume this scope baton",
            )
        if (
            capacity["frozenCandidateDigestsAwaitingReview"]
            or capacity["acceptedCandidateDigestsAwaitingIntegration"]
        ):
            informational.append(Finding(
                "unrelated_candidate_backlog_observed",
                "other immutable candidates are queued below declared review and integration capacity",
            ))
    if operation == "acquire" and (
        capacity["pendingReviews"] >= capacity["reviewCapacity"]
        or capacity["pendingIntegrations"] >= capacity["integrationCapacity"]
    ):
        return denied(
            data,
            "deny_backpressure",
            "review_or_integration_capacity_exhausted",
            "review or integration backlog is at declared capacity",
            "register the matching capacity wake condition instead of opening a writer",
        )
    if operation == "review" and capacity["pendingReviews"] >= capacity["reviewCapacity"]:
        return denied(
            data,
            "deny_backpressure",
            "review_capacity_exhausted",
            "independent review capacity is exhausted",
            "register review_capacity_available and retain the frozen candidate",
        )
    if operation == "integrate" and capacity["pendingIntegrations"] >= capacity["integrationCapacity"]:
        return denied(
            data,
            "deny_backpressure",
            "integration_capacity_exhausted",
            "integration capacity is exhausted",
            "register integration_capacity_available and retain the accepted candidate",
        )

    if operation == "acquire":
        if baton["state"] not in {"available", "released"} or baton["holderAssignmentRevision"] is not None:
            return denied(
                data,
                "wait_required",
                "baton_not_available",
                "another assignment owns or contains the current baton",
                "register baton_generation_advanced instead of polling",
            )
        if checkout["activeWriters"]:
            return denied(
                data,
                "wait_required",
                "physical_writer_present",
                "a current physical writer remains active",
                "wait for generation advance and ownership settlement",
            )
        if requested_generation != current_generation + 1:
            return denied(
                data,
                "deny_generation",
                "generation_not_monotonic",
                "acquisition must request exactly the next generation",
                "request current generation plus one after a fresh read",
            )
        cas = proposed["cas"]
        if cas is None:
            return denied(
                data,
                "deny_binding",
                "cas_receipt_missing",
                "acquisition lacks a bounded compare-and-swap receipt",
                "obtain one current atomic CAS observation",
            )
        if proposed["assignmentRevision"] not in cas["contenders"]:
            return denied(
                data,
                "deny_binding",
                "cas_contender_missing",
                "proposed assignment is not in the CAS contender set",
                "regenerate the exact acquisition observation",
            )
        if cas["winnerAssignmentRevision"] not in cas["contenders"]:
            return denied(
                data,
                "deny_binding",
                "cas_winner_invalid",
                "CAS winner is not a member of the exact contender set",
                "discard the malformed CAS observation",
            )
        if cas["receiptDigest"] != digest_json(cas_material(data)):
            return denied(
                data,
                "deny_binding",
                "cas_receipt_digest_mismatch",
                "CAS receipt does not bind checkout, generations, scope, contenders, and winner",
                "discard the stale CAS observation and obtain one current receipt",
            )
        if cas["winnerAssignmentRevision"] != proposed["assignmentRevision"]:
            return make_report(
                data,
                "wait_required",
                (*informational, Finding("cas_lost", "another contender won the next generation")),
                "register one deduplicated baton_generation_advanced waiter",
            )
        return make_report(
            data,
            "write_candidate",
            (*informational, Finding("cas_winner_observed", "packet observes one CAS winner for the next generation")),
            "materialize only the bounded candidate under the exact generation; no authority is granted",
        )

    if operation in {"write", "freeze"}:
        if requested_generation is not None:
            return denied(
                data,
                "deny_generation",
                "unexpected_generation_request",
                "held-baton operation must not allocate another generation",
                "use the current generation without transfer or supersession",
            )
        writers = checkout["activeWriters"]
        exact_writers = [
            writer
            for writer in writers
            if writer["assignmentRevision"] == proposed["assignmentRevision"]
            and writer["generation"] == current_generation
            and writer["scopeDigest"] == scope["digest"]
        ]
        exact_writer = len(exact_writers) == 1
        if (
            baton["state"] != "held"
            or baton["holderAssignmentRevision"] != proposed["assignmentRevision"]
            or not exact_writer
        ):
            return denied(
                data,
                "deny_binding",
                "writer_baton_binding_mismatch",
                "writer, assignment, generation, or scope does not match the held baton",
                "contain mutation and reconcile the current writer",
            )
        if operation == "write":
            return make_report(
                data,
                "write_candidate",
                informational,
                "write only the exact claimed scope and preserve report-only authority",
            )
        candidate_finding = validate_candidate(data)
        if candidate_finding:
            return make_report(
                data,
                "deny_binding",
                (*informational, candidate_finding),
                "regenerate the immutable freeze from exact commit, tree, scope, and evidence",
            )
        return make_report(
            data,
            "candidate_frozen",
            (*informational, Finding("candidate_exactly_frozen", "candidate freeze binds the exact immutable subject")),
            "release or transfer only through a new generation and request independent read-only review",
        )

    if operation in {"review", "integrate"}:
        subject_writers = [
            writer
            for writer in checkout["activeWriters"]
            if writer["assignmentRevision"] == proposed["assignmentRevision"]
            or writer["scopeDigest"] == scope["digest"]
        ]
        if subject_writers:
            return denied(
                data,
                "deny_review",
                "physical_writer_still_active",
                "exact review requires the subject writer and scope to be released",
                "settle the subject writer and freeze the immutable subject; unrelated scoped writers may continue",
            )
        if requested_generation is not None:
            return denied(
                data,
                "deny_generation",
                "unexpected_generation_request",
                "review and integration evaluation must not allocate a generation",
                "retain the frozen generation as immutable evidence",
            )
        if baton["state"] not in {"frozen", "released"}:
            return denied(
                data,
                "deny_binding",
                "candidate_baton_not_frozen",
                "review or integration requires a frozen or released writer baton",
                "freeze the exact candidate before read-only review",
            )
        candidate_finding = validate_candidate(data)
        if candidate_finding:
            return make_report(
                data,
                "deny_binding",
                (*informational, candidate_finding),
                "reject the stale candidate subject",
            )
        review_finding = validate_review(data)
        if review_finding:
            return make_report(
                data,
                "deny_review",
                (*informational, review_finding),
                "obtain a new exact read-only review",
            )
        if data["review"]["decision"] == "rejected":
            return denied(
                data,
                "review_rejected",
                "exact_review_rejected",
                "independent reviewer rejected the exact frozen subject",
                "apply the bounded correction policy with a new revision and generation",
            )
        if operation == "integrate" and data["review"]["decision"] != "accepted":
            return denied(
                data,
                "deny_review",
                "accepted_review_missing",
                "integration evaluation requires an accepted exact review",
                "retain the candidate until independent review settles",
            )
        decision = "integration_candidate" if operation == "integrate" else "review_matches_frozen_candidate"
        next_action = (
            "return the report to the separately authorized integration owner"
            if operation == "integrate"
            else "record the exact review as report-only evidence; do not self-accept"
        )
        return make_report(data, decision, informational, next_action)

    waiter = data["waiter"]
    if operation in {"wait", "wake"}:
        if waiter["state"] != "registered" or any(
            waiter[field] is None
            for field in ("key", "assignmentRevision", "condition", "evidenceCursor", "registeredGeneration")
        ):
            return denied(
                data,
                "deny_binding",
                "waiter_incomplete",
                "wait operation requires one complete deduplicated waiter",
                "register one waiter for the assignment revision and named condition",
            )
        if waiter["assignmentRevision"] != proposed["assignmentRevision"]:
            return denied(
                data,
                "deny_binding",
                "waiter_assignment_mismatch",
                "waiter belongs to a different assignment revision",
                "do not reuse a waiter across assignment revisions",
            )
        if waiter["key"] != digest_json(waiter_material(waiter)):
            return denied(
                data,
                "deny_binding",
                "waiter_key_mismatch",
                "waiter key does not bind the deduplication fields",
                "regenerate one canonical waiter",
            )
        if operation == "wait":
            if waiter["observedEvent"] is not None:
                return denied(
                    data,
                    "deny_binding",
                    "unexpected_wake_event",
                    "wait registration must not also claim a wake event",
                    "evaluate the event through a separate wake packet",
                )
            return make_report(
                data,
                "wait_registered",
                informational,
                "block without polling until one matching canonical event is observed",
            )
        event = waiter["observedEvent"]
        if event is None:
            return denied(
                data,
                "wait_unchanged",
                "wake_event_missing",
                "no canonical wake event was supplied",
                "continue waiting without polling",
            )
        if event["id"] in waiter["seenEventIds"]:
            return denied(
                data,
                "wait_unchanged",
                "wake_event_duplicate",
                "wake event was already observed",
                "retain the waiter without rerunning admission",
            )
        if event["sequence"] <= waiter["lastEventSequence"]:
            return denied(
                data,
                "wait_unchanged",
                "wake_event_out_of_order",
                "wake event sequence is not newer than the evidence cursor",
                "retain the waiter and await a newer canonical event",
            )
        if (
            event["kind"] != waiter["condition"]
            or event["assignmentRevision"] != waiter["assignmentRevision"]
            or event["evidenceCursor"] != waiter["evidenceCursor"]
        ):
            return denied(
                data,
                "wait_unchanged",
                "wake_event_unrelated",
                "wake event does not match the named condition, assignment, and cursor",
                "retain the waiter without activating a writer",
            )
        return make_report(
            data,
            "wake_recheck_required",
            (
                *informational,
                Finding(
                    "wake_is_not_authority",
                    "matching event requires full settlement and admission recomputation",
                ),
            ),
            "rerun settlement and admission; do not acquire or write from the wake alone",
        )

    return make_report(
        data,
        "reconciliation_candidate",
        informational,
        "return bounded evidence to the owner; no ownership or authority changes occur",
    )


def report_dict(report: Report) -> dict[str, Any]:
    raw = asdict(report)
    return {
        "schemaVersion": raw["schema_version"],
        "decision": raw["decision"],
        "findings": raw["findings"],
        "operation": raw["operation"],
        "assignmentRevision": raw["assignment_revision"],
        "physicalCheckoutIdentity": raw["physical_checkout_identity"],
        "currentGeneration": raw["current_generation"],
        "requestedGeneration": raw["requested_generation"],
        "packetDigest": raw["packet_digest"],
        "authorityEffect": raw["authority_effect"],
        "acceptedAsEvidence": raw["accepted_as_evidence"],
        "nextAction": raw["next_action"],
    }


def render_markdown(report: Report) -> str:
    lines = [
        "# Generation-Fenced Write Baton Report",
        "",
        f"- decision: `{report.decision}`",
        f"- operation: `{report.operation}`",
        f"- assignment revision: `{report.assignment_revision}`",
        f"- physical checkout: `{report.physical_checkout_identity}`",
        f"- current generation: `{report.current_generation}`",
        f"- authority effect: `{report.authority_effect}`",
        f"- accepted as evidence: `{str(report.accepted_as_evidence).lower()}`",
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
    parser.add_argument("--format", choices=("json", "markdown"), default="json")
    args = parser.parse_args(argv)
    try:
        report = evaluate(load_json(args.input))
    except InputError as error:
        print(f"generation-fenced write baton input error: {error}", file=sys.stderr)
        return 2
    if args.format == "json":
        print(json.dumps(report_dict(report), indent=2, sort_keys=False))
    else:
        print(render_markdown(report), end="")
    return 0 if report.decision in NON_BLOCKING_DECISIONS else 1


if __name__ == "__main__":
    raise SystemExit(main())
