#!/usr/bin/env python3
"""Resolve requirement meaning at user and inter-Agent semantic boundaries."""

from __future__ import annotations

from collections import defaultdict
import hashlib
import json
import re


CATEGORIES = {
    "objective",
    "outcome",
    "constraint",
    "non_goal",
    "quality",
    "acceptance",
    "evidence",
    "assumption",
    "unknown",
    "question",
}
MODALITIES = {"required", "preferred", "prohibited", "asserted", "unknown"}
SCOPES = {"current_request", "current_objective", "successor_handoff", "separate_workstream"}
OVERRIDEABILITY = {"allowed", "owner_only", "prohibited"}
BOUNDARIES = {
    "request_ingress",
    "subject_assignment",
    "subject_handoff",
    "subject_contribution",
    "aggregation_input",
    "material_change",
    "routing_reassessment",
    "final_response",
}
MAPPINGS = {
    "not_required",
    "identity",
    "published_language",
    "anti_corruption_translation",
    "explicit_mapping",
    "unresolved",
}
LOSS_CLASSES = {"none", "bounded", "material", "unknown"}
ACK_STATES = {"not_required", "pending", "acknowledged", "rejected"}
SUBJECT_KINDS = {"software_agent", "human_agent"}
ACK_BOUNDARIES = {
    "subject_assignment",
    "subject_handoff",
    "subject_contribution",
    "aggregation_input",
}
SHA256 = re.compile(r"^sha256:[0-9a-f]{64}$")


def _digest(value):
    encoded = json.dumps(
        value, ensure_ascii=False, sort_keys=True, separators=(",", ":")
    ).encode("utf-8")
    return "sha256:" + hashlib.sha256(encoded).hexdigest()


def _closed(value, fields, name, optional=()):
    if not isinstance(value, dict):
        raise ValueError(f"{name} must be an object")
    allowed = set(fields) | set(optional)
    if set(value) - allowed:
        raise ValueError(f"{name} contains unsupported fields")
    if not set(fields).issubset(value):
        raise ValueError(f"{name} is missing required fields")
    return value


def _text(value, name):
    if not isinstance(value, str) or not value or any(character.isspace() for character in value):
        raise ValueError(f"{name} must be a non-empty opaque token or ref")
    return value


def _nullable_text(value, name):
    if value is not None:
        _text(value, name)
    return value


def _strings(value, name):
    if not isinstance(value, list) or any(
        not isinstance(item, str) or not item or any(character.isspace() for character in item)
        for item in value
    ):
        raise ValueError(f"{name} must be an array of opaque non-empty refs")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must not contain duplicates")
    return value


def _identity(value, name):
    fields = {
        "boundedContextId",
        "vocabularyRef",
        "vocabularyRevision",
        "termId",
        "meaningRef",
    }
    identity = _closed(value, fields, name)
    for field in fields:
        _text(identity[field], f"{name}.{field}")
    return identity


def _language(value, name):
    fields = {
        "concernRef",
        "source",
        "target",
        "relationshipRef",
        "mappingKind",
        "lossClass",
        "requiredExcludedMeaningRefs",
        "preservedExcludedMeaningRefs",
        "meaningEvidenceRefs",
    }
    language = _closed(value, fields, name)
    _text(language["concernRef"], f"{name}.concernRef")
    _identity(language["source"], f"{name}.source")
    _identity(language["target"], f"{name}.target")
    _nullable_text(language["relationshipRef"], f"{name}.relationshipRef")
    if language["mappingKind"] not in MAPPINGS:
        raise ValueError(f"{name}.mappingKind is unsupported")
    if language["lossClass"] not in LOSS_CLASSES:
        raise ValueError(f"{name}.lossClass is unsupported")
    for field in (
        "requiredExcludedMeaningRefs",
        "preservedExcludedMeaningRefs",
        "meaningEvidenceRefs",
    ):
        _strings(language[field], f"{name}.{field}")
    return language


def _statement(value, name):
    required = {
        "id",
        "category",
        "modality",
        "scope",
        "sourceOrdinal",
        "overrideability",
        "blocking",
        "supersedes",
        "conflictsWith",
        "language",
    }
    statement = _closed(value, required, name, optional={"ownerResolutionRef"})
    _text(statement["id"], f"{name}.id")
    if statement["category"] not in CATEGORIES:
        raise ValueError(f"{name}.category is unsupported")
    if statement["modality"] not in MODALITIES:
        raise ValueError(f"{name}.modality is unsupported")
    if statement["scope"] not in SCOPES:
        raise ValueError(f"{name}.scope is unsupported")
    if statement["overrideability"] not in OVERRIDEABILITY:
        raise ValueError(f"{name}.overrideability is unsupported")
    if not isinstance(statement["sourceOrdinal"], int) or isinstance(
        statement["sourceOrdinal"], bool
    ) or statement["sourceOrdinal"] < 0:
        raise ValueError(f"{name}.sourceOrdinal must be a non-negative integer")
    if not isinstance(statement["blocking"], bool):
        raise ValueError(f"{name}.blocking must be boolean")
    _strings(statement["supersedes"], f"{name}.supersedes")
    _strings(statement["conflictsWith"], f"{name}.conflictsWith")
    _language(statement["language"], f"{name}.language")
    if "ownerResolutionRef" in statement:
        _text(statement["ownerResolutionRef"], f"{name}.ownerResolutionRef")
    return statement


def _indexed(values, name):
    if not isinstance(values, list):
        raise ValueError(f"{name} must be an array")
    result = {}
    for index, value in enumerate(values):
        statement = _statement(value, f"{name}[{index}]")
        if statement["id"] in result:
            raise ValueError("statement ids must be unique")
        result[statement["id"]] = statement
    return result


def _semantic_coordinate(statement):
    language = statement["language"]
    target = language["target"]
    return (
        language["concernRef"],
        target["boundedContextId"],
        target["vocabularyRef"],
        target["vocabularyRevision"],
        target["meaningRef"],
    )


def _language_findings(statement):
    language = statement["language"]
    source = language["source"]
    target = language["target"]
    same_context = source["boundedContextId"] == target["boundedContextId"]
    findings = []

    if same_context:
        if language["mappingKind"] not in {"not_required", "identity"}:
            findings.append("same_context_translation_kind_invalid")
        if language["relationshipRef"] is not None:
            findings.append("same_context_relationship_must_be_absent")
        if any(source[field] != target[field] for field in source):
            findings.append("same_context_semantic_identity_changed")
    else:
        if language["relationshipRef"] is None:
            findings.append("cross_context_relationship_missing")
        if language["mappingKind"] in {"not_required", "identity", "unresolved"}:
            findings.append("cross_context_translation_unresolved")
        if not language["meaningEvidenceRefs"]:
            findings.append("cross_context_meaning_evidence_missing")

    missing_exclusions = sorted(
        set(language["requiredExcludedMeaningRefs"])
        - set(language["preservedExcludedMeaningRefs"])
    )
    if missing_exclusions:
        findings.append("excluded_meaning_not_preserved")
    if language["lossClass"] in {"material", "unknown"}:
        findings.append("semantic_loss_unresolved")
    return findings


def resolve(payload):
    request = _closed(
        payload,
        {
            "kind",
            "schemaVersion",
            "requestRevision",
            "source",
            "boundary",
            "statements",
            "priorStatements",
        },
        "request",
    )
    if request["kind"] != "requirement-context-resolution-request/v1":
        raise ValueError("request kind is unsupported")
    if request["schemaVersion"] != 1:
        raise ValueError("schemaVersion is unsupported")
    revision = _text(request["requestRevision"], "requestRevision")

    source = _closed(
        request["source"],
        {"kind", "messageRef", "messageDigest"},
        "source",
    )
    if source["kind"] not in {"user", *SUBJECT_KINDS}:
        raise ValueError("source.kind must be user, software_agent, or human_agent")
    _text(source["messageRef"], "source.messageRef")
    if not isinstance(source["messageDigest"], str) or not SHA256.fullmatch(
        source["messageDigest"]
    ):
        raise ValueError("source.messageDigest must be a sha256 digest")

    boundary = _closed(
        request["boundary"],
        {
            "id",
            "kind",
            "sourceSubjectRef",
            "targetSubjectRef",
            "targetKind",
            "predecessorResolutionRef",
            "predecessorResolutionDigest",
            "receiverAcknowledgement",
        },
        "boundary",
    )
    _text(boundary["id"], "boundary.id")
    if boundary["kind"] not in BOUNDARIES:
        raise ValueError("boundary.kind is unsupported")
    _nullable_text(boundary["sourceSubjectRef"], "boundary.sourceSubjectRef")
    _text(boundary["targetSubjectRef"], "boundary.targetSubjectRef")
    if boundary["targetKind"] not in {"user", *SUBJECT_KINDS}:
        raise ValueError("boundary.targetKind must be user, software_agent, or human_agent")
    _nullable_text(boundary["predecessorResolutionRef"], "boundary.predecessorResolutionRef")
    predecessor_digest = boundary["predecessorResolutionDigest"]
    if predecessor_digest is not None and (
        not isinstance(predecessor_digest, str) or not SHA256.fullmatch(predecessor_digest)
    ):
        raise ValueError("boundary.predecessorResolutionDigest must be null or sha256")
    if (boundary["predecessorResolutionRef"] is None) != (predecessor_digest is None):
        raise ValueError("predecessor resolution ref and digest must be supplied together")
    if boundary["receiverAcknowledgement"] not in ACK_STATES:
        raise ValueError("boundary.receiverAcknowledgement is unsupported")
    if boundary["kind"] == "request_ingress" and source["kind"] != "user":
        raise ValueError("request_ingress requires a user source")
    if boundary["kind"] in ACK_BOUNDARIES and (
        source["kind"] not in SUBJECT_KINDS or boundary["targetKind"] not in SUBJECT_KINDS
    ):
        raise ValueError("Subject communication requires software_agent or human_agent parties")
    if boundary["kind"] == "final_response" and (
        source["kind"] not in SUBJECT_KINDS or boundary["targetKind"] != "user"
    ):
        raise ValueError("final_response requires an Agent source and user target")

    current = _indexed(request["statements"], "statements")
    prior = _indexed(request["priorStatements"], "priorStatements")
    if not current:
        raise ValueError("statements must not be empty")
    if set(current) & set(prior):
        raise ValueError("current and prior statement ids must be distinct")

    reason_codes = []
    superseded = set()
    supersession_ledger = []
    for statement in sorted(current.values(), key=lambda item: (item["sourceOrdinal"], item["id"])):
        for target_id in statement["supersedes"]:
            target = prior.get(target_id)
            status = "applied"
            reason = "explicit_correction"
            if target is None:
                status, reason = "unresolved", "superseded_statement_missing"
            elif target["overrideability"] == "prohibited":
                status, reason = "rejected", "target_is_non_overridable"
            elif target["overrideability"] == "owner_only" and not statement.get(
                "ownerResolutionRef"
            ):
                status, reason = "unresolved", "owner_resolution_required"
            elif statement["language"]["concernRef"] != target["language"]["concernRef"]:
                status, reason = "rejected", "correction_crosses_concern_boundary"
            else:
                superseded.add(target_id)
            if status != "applied":
                reason_codes.append(f"{reason}:{target_id}")
            supersession_ledger.append(
                {
                    "statementId": statement["id"],
                    "targetStatementId": target_id,
                    "status": status,
                    "reason": reason,
                }
            )

    active = {
        **{key: value for key, value in prior.items() if key not in superseded},
        **current,
    }
    active_ids = set(active)

    language_findings = []
    for statement in active.values():
        for finding in _language_findings(statement):
            language_findings.append(
                {"statementId": statement["id"], "reason": finding}
            )
            reason_codes.append(f"{finding}:{statement['id']}")

    conflict_pairs = {}
    for statement in active.values():
        for target_id in statement["conflictsWith"]:
            if target_id in active_ids:
                pair = tuple(sorted((statement["id"], target_id)))
                conflict_pairs[pair] = "declared_conflict"

    by_coordinate = defaultdict(list)
    for statement in active.values():
        by_coordinate[_semantic_coordinate(statement)].append(statement)
    for statements in by_coordinate.values():
        required = [item for item in statements if item["modality"] == "required"]
        prohibited = [item for item in statements if item["modality"] == "prohibited"]
        for left in required:
            for right in prohibited:
                pair = tuple(sorted((left["id"], right["id"])))
                conflict_pairs[pair] = "same_semantic_coordinate_conflict"

    conflicts = [
        {"statementIds": list(pair), "reason": reason}
        for pair, reason in sorted(conflict_pairs.items())
    ]
    reason_codes.extend(
        f"active_conflict:{left}:{right}" for left, right in sorted(conflict_pairs)
    )

    current_scope = {"current_request", "current_objective"}
    objectives = sorted(
        item["id"]
        for item in active.values()
        if item["category"] == "objective"
        and item["scope"] in current_scope
        and item["modality"] in {"required", "asserted"}
    )
    outcomes = sorted(
        item["id"]
        for item in active.values()
        if item["category"] == "outcome"
        and item["scope"] in current_scope
        and item["modality"] in {"required", "preferred", "asserted"}
    )
    missing = []
    if not objectives:
        missing.append("objective")
    elif len(objectives) > 1:
        reason_codes.append("multiple_outer_objectives_require_decomposition")
    if not outcomes:
        missing.append("outcome")
    reason_codes.extend(f"missing_requirement_class:{item}" for item in missing)

    unknowns = sorted(
        item["id"]
        for item in active.values()
        if item["category"] == "unknown" or item["modality"] == "unknown"
    )
    questions = sorted(
        item["id"] for item in active.values() if item["category"] == "question"
    )
    blocking = sorted(
        item["id"]
        for item in active.values()
        if item["blocking"]
        and (item["category"] in {"unknown", "question"} or item["modality"] == "unknown")
    )
    reason_codes.extend(f"blocking_unknown:{item}" for item in blocking)

    ack_required = boundary["kind"] in ACK_BOUNDARIES
    acknowledgement = boundary["receiverAcknowledgement"]
    if ack_required and acknowledgement == "not_required":
        reason_codes.append("receiver_acknowledgement_contract_missing")
    elif ack_required and acknowledgement == "rejected":
        reason_codes.append("receiver_rejected_semantic_context")

    slices = defaultdict(list)
    statement_index = []
    for item in sorted(active.values(), key=lambda value: (value["sourceOrdinal"], value["id"])):
        language = item["language"]
        target = language["target"]
        slice_key = (
            language["concernRef"],
            target["boundedContextId"],
            target["vocabularyRef"],
            target["vocabularyRevision"],
        )
        slices[slice_key].append(item["id"])
        statement_index.append(
            {
                "id": item["id"],
                "category": item["category"],
                "modality": item["modality"],
                "scope": item["scope"],
                "concernRef": language["concernRef"],
                "sourceOrdinal": item["sourceOrdinal"],
                "sourceBoundedContextId": language["source"]["boundedContextId"],
                "targetBoundedContextId": target["boundedContextId"],
                "targetMeaningRef": target["meaningRef"],
                "mappingKind": language["mappingKind"],
                "lossClass": language["lossClass"],
            }
        )

    term_uses = defaultdict(set)
    for item in active.values():
        source_identity = item["language"]["source"]
        term_uses[source_identity["termId"]].add(
            (source_identity["boundedContextId"], source_identity["meaningRef"])
        )
    mixing_risks = [
        {"termId": term_id, "semanticIdentityCount": len(identities)}
        for term_id, identities in sorted(term_uses.items())
        if len(identities) > 1
    ]

    reason_codes = sorted(set(reason_codes))
    if ack_required and acknowledgement == "pending" and not reason_codes:
        status = "await_acknowledgement"
    elif reason_codes:
        status = "require_context"
    else:
        status = "resolved"

    result = {
        "kind": "requirement-context-resolution-decision/v1",
        "schemaVersion": 1,
        "requestRevision": revision,
        "source": {
            "kind": source["kind"],
            "messageRef": source["messageRef"],
            "messageDigest": source["messageDigest"],
        },
        "boundary": {
            "id": boundary["id"],
            "kind": boundary["kind"],
            "sourceSubjectRef": boundary["sourceSubjectRef"],
            "targetSubjectRef": boundary["targetSubjectRef"],
            "targetKind": boundary["targetKind"],
            "predecessorResolutionRef": boundary["predecessorResolutionRef"],
            "predecessorResolutionDigest": predecessor_digest,
            "receiverAcknowledgementRequired": ack_required,
            "receiverAcknowledgement": acknowledgement,
        },
        "status": status,
        "objectiveStatementId": objectives[0] if len(objectives) == 1 else None,
        "outcomeStatementIds": outcomes,
        "statementIndex": statement_index,
        "contextSlices": [
            {
                "concernRef": key[0],
                "boundedContextId": key[1],
                "vocabularyRef": key[2],
                "vocabularyRevision": key[3],
                "statementIds": sorted(ids),
            }
            for key, ids in sorted(slices.items())
        ],
        "supersessionLedger": sorted(
            supersession_ledger,
            key=lambda item: (item["statementId"], item["targetStatementId"]),
        ),
        "conflicts": conflicts,
        "languageFindings": sorted(
            language_findings, key=lambda item: (item["statementId"], item["reason"])
        ),
        "languageMixingRisks": mixing_risks,
        "unknownStatementIds": unknowns,
        "clarificationQuestionIds": questions,
        "readiness": {
            "consumerReady": status == "resolved",
            "missingRequirementClasses": missing,
            "blockingStatementIds": blocking,
            "reasonCodes": reason_codes or ["requirement_context_resolved"],
        },
        "rawMessageStored": False,
        "privateReasoningStored": False,
        "authorityEffect": "none",
    }
    result["decisionDigest"] = _digest(result)
    return result


if __name__ == "__main__":
    raise SystemExit("Import resolve(payload); no standalone runtime effect is provided.")
