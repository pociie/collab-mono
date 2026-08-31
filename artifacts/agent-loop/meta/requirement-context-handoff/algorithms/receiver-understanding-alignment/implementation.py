#!/usr/bin/env python3
"""Compare sender-resolved meaning with the receiver's explicit projection."""

from __future__ import annotations

import hashlib
import json
import re


SHA256 = re.compile(r"^sha256:[0-9a-f]{64}$")
RESOLUTION_STATUSES = {"resolved", "await_acknowledgement"}
INTERPRETATION_DISPOSITIONS = {"understood", "qualified", "uncertain", "rejected"}
RUBRIC_REF = (
    "artifacts/agent-loop/meta/requirement-context-handoff/vocabularies/"
    "requirement-context-handoff-quality-rubric.json"
)


def _digest(value):
    encoded = json.dumps(
        value, ensure_ascii=False, sort_keys=True, separators=(",", ":")
    ).encode("utf-8")
    return "sha256:" + hashlib.sha256(encoded).hexdigest()


def _closed(value, fields, name):
    if not isinstance(value, dict):
        raise ValueError(f"{name} must be an object")
    expected = set(fields)
    actual = set(value)
    if actual != expected:
        missing = sorted(expected - actual)
        unexpected = sorted(actual - expected)
        details = []
        if missing:
            details.append("missing " + ", ".join(missing))
        if unexpected:
            details.append("unexpected " + ", ".join(unexpected))
        raise ValueError(f"{name} has invalid fields: {'; '.join(details)}")
    return value


def _ref(value, name, *, nullable=False):
    if nullable and value is None:
        return None
    if not isinstance(value, str) or not value or any(character.isspace() for character in value):
        suffix = " or null" if nullable else ""
        raise ValueError(f"{name} must be a non-empty opaque ref{suffix}")
    return value


def _sha256(value, name, *, nullable=False):
    if nullable and value is None:
        return None
    if not isinstance(value, str) or not SHA256.fullmatch(value):
        suffix = " or null" if nullable else ""
        raise ValueError(f"{name} must be a sha256 digest{suffix}")
    return value


def _refs(value, name, *, non_empty=False):
    if not isinstance(value, list) or any(
        not isinstance(item, str)
        or not item
        or any(character.isspace() for character in item)
        for item in value
    ):
        raise ValueError(f"{name} must be an array of opaque refs")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must contain unique refs")
    if non_empty and not value:
        raise ValueError(f"{name} must not be empty")
    return sorted(value)


def _resolution_statement(value, index):
    name = f"resolution.statements[{index}]"
    statement = _closed(
        value,
        {
            "statementId",
            "meaningRef",
            "boundedContextRef",
            "contextSliceRef",
            "required",
            "excludedMeaningRefs",
        },
        name,
    )
    for field in ("statementId", "meaningRef", "boundedContextRef", "contextSliceRef"):
        _ref(statement[field], f"{name}.{field}")
    if not isinstance(statement["required"], bool):
        raise ValueError(f"{name}.required must be boolean")
    return {
        **statement,
        "excludedMeaningRefs": _refs(
            statement["excludedMeaningRefs"], f"{name}.excludedMeaningRefs"
        ),
    }


def _interpretation(value, index):
    name = f"receiverProjection.interpretations[{index}]"
    item = _closed(
        value,
        {
            "statementId",
            "meaningRef",
            "boundedContextRef",
            "contextSliceRef",
            "disposition",
            "preservedExcludedMeaningRefs",
            "evidenceRefs",
        },
        name,
    )
    for field in ("statementId", "meaningRef", "boundedContextRef", "contextSliceRef"):
        _ref(item[field], f"{name}.{field}")
    if item["disposition"] not in INTERPRETATION_DISPOSITIONS:
        raise ValueError(f"{name}.disposition is unsupported")
    return {
        **item,
        "preservedExcludedMeaningRefs": _refs(
            item["preservedExcludedMeaningRefs"],
            f"{name}.preservedExcludedMeaningRefs",
        ),
        "evidenceRefs": _refs(item["evidenceRefs"], f"{name}.evidenceRefs"),
    }


def _normalize(payload):
    request = _closed(
        payload,
        {"kind", "resolution", "receiverProjection", "expectedActionRefs", "coordination"},
        "request",
    )
    if request["kind"] != "receiver-understanding-alignment-request/v1":
        raise ValueError("request.kind is unsupported")

    resolution = _closed(
        request["resolution"],
        {
            "decisionRef",
            "decisionDigest",
            "status",
            "sourceSubjectRef",
            "targetSubjectRef",
            "statements",
        },
        "resolution",
    )
    _ref(resolution["decisionRef"], "resolution.decisionRef")
    _sha256(resolution["decisionDigest"], "resolution.decisionDigest")
    if resolution["status"] not in RESOLUTION_STATUSES:
        raise ValueError("resolution.status must be resolved or await_acknowledgement")
    _ref(resolution["sourceSubjectRef"], "resolution.sourceSubjectRef")
    _ref(resolution["targetSubjectRef"], "resolution.targetSubjectRef")
    if not isinstance(resolution["statements"], list) or not resolution["statements"]:
        raise ValueError("resolution.statements must not be empty")
    statements = [
        _resolution_statement(value, index)
        for index, value in enumerate(resolution["statements"])
    ]
    statement_ids = [item["statementId"] for item in statements]
    if len(statement_ids) != len(set(statement_ids)):
        raise ValueError("resolution.statements must contain unique statementId values")
    statements.sort(key=lambda item: item["statementId"])

    projection = _closed(
        request["receiverProjection"],
        {
            "projectionRef",
            "resolutionDigest",
            "receiverSubjectRef",
            "producerEvidenceRef",
            "interpretations",
            "introducedMeaningRefs",
            "intendedActionRefs",
        },
        "receiverProjection",
    )
    _ref(projection["projectionRef"], "receiverProjection.projectionRef")
    _sha256(projection["resolutionDigest"], "receiverProjection.resolutionDigest")
    _ref(projection["receiverSubjectRef"], "receiverProjection.receiverSubjectRef")
    _ref(projection["producerEvidenceRef"], "receiverProjection.producerEvidenceRef")
    if projection["resolutionDigest"] != resolution["decisionDigest"]:
        raise ValueError("receiver projection must bind the exact resolution digest")
    if projection["receiverSubjectRef"] != resolution["targetSubjectRef"]:
        raise ValueError("receiver projection must be produced for the exact target subject")
    if not isinstance(projection["interpretations"], list):
        raise ValueError("receiverProjection.interpretations must be an array")
    interpretations = [
        _interpretation(value, index)
        for index, value in enumerate(projection["interpretations"])
    ]
    interpreted_ids = [item["statementId"] for item in interpretations]
    if len(interpreted_ids) != len(set(interpreted_ids)):
        raise ValueError("receiverProjection.interpretations must contain unique statementId values")
    interpretations.sort(key=lambda item: item["statementId"])

    coordination = _closed(
        request["coordination"],
        {
            "round",
            "maximumRounds",
            "maximumSameFingerprintRounds",
            "previousAlignmentDigest",
            "previousUnresolvedFingerprint",
            "sameFingerprintCount",
            "clarificationResponseRef",
        },
        "coordination",
    )
    for field in ("round", "maximumRounds", "maximumSameFingerprintRounds", "sameFingerprintCount"):
        if (
            not isinstance(coordination[field], int)
            or isinstance(coordination[field], bool)
            or coordination[field] < 0
        ):
            raise ValueError(f"coordination.{field} must be a non-negative integer")
    if coordination["round"] < 1:
        raise ValueError("coordination.round must be at least 1")
    if coordination["maximumRounds"] < 1:
        raise ValueError("coordination.maximumRounds must be at least 1")
    if coordination["maximumSameFingerprintRounds"] < 1:
        raise ValueError("coordination.maximumSameFingerprintRounds must be at least 1")
    if coordination["round"] > coordination["maximumRounds"]:
        raise ValueError("coordination.round cannot exceed maximumRounds")
    _sha256(
        coordination["previousAlignmentDigest"],
        "coordination.previousAlignmentDigest",
        nullable=True,
    )
    _sha256(
        coordination["previousUnresolvedFingerprint"],
        "coordination.previousUnresolvedFingerprint",
        nullable=True,
    )
    _ref(
        coordination["clarificationResponseRef"],
        "coordination.clarificationResponseRef",
        nullable=True,
    )
    if coordination["round"] == 1 and any(
        coordination[field] is not None
        for field in (
            "previousAlignmentDigest",
            "previousUnresolvedFingerprint",
            "clarificationResponseRef",
        )
    ):
        raise ValueError("the first coordination round cannot claim prior coordination evidence")
    if coordination["round"] > 1 and coordination["previousAlignmentDigest"] is None:
        raise ValueError("later coordination rounds require previousAlignmentDigest")

    return {
        "resolution": {**resolution, "statements": statements},
        "receiverProjection": {
            **projection,
            "interpretations": interpretations,
            "introducedMeaningRefs": _refs(
                projection["introducedMeaningRefs"],
                "receiverProjection.introducedMeaningRefs",
            ),
            "intendedActionRefs": _refs(
                projection["intendedActionRefs"],
                "receiverProjection.intendedActionRefs",
            ),
        },
        "expectedActionRefs": _refs(
            request["expectedActionRefs"], "expectedActionRefs", non_empty=True
        ),
        "coordination": dict(coordination),
    }


def resolve(payload):
    request = _normalize(payload)
    resolution = request["resolution"]
    projection = request["receiverProjection"]
    coordination = request["coordination"]
    expected = {item["statementId"]: item for item in resolution["statements"]}
    interpreted = {item["statementId"]: item for item in projection["interpretations"]}

    missing = sorted(set(expected) - set(interpreted))
    introduced_statements = sorted(set(interpreted) - set(expected))
    changed_meaning = []
    wrong_context = []
    wrong_slice = []
    missing_exclusions = []
    uncertain = []
    rejected = []
    qualified = []

    for statement_id in sorted(set(expected) & set(interpreted)):
        source = expected[statement_id]
        receiver = interpreted[statement_id]
        if receiver["meaningRef"] != source["meaningRef"]:
            changed_meaning.append(statement_id)
        if receiver["boundedContextRef"] != source["boundedContextRef"]:
            wrong_context.append(statement_id)
        if receiver["contextSliceRef"] != source["contextSliceRef"]:
            wrong_slice.append(statement_id)
        excluded = sorted(
            set(source["excludedMeaningRefs"])
            - set(receiver["preservedExcludedMeaningRefs"])
        )
        if excluded:
            missing_exclusions.append(
                {"statementId": statement_id, "meaningRefs": excluded}
            )
        if receiver["disposition"] == "uncertain":
            uncertain.append(statement_id)
        elif receiver["disposition"] == "rejected":
            rejected.append(statement_id)
        elif receiver["disposition"] == "qualified":
            qualified.append(statement_id)

    required_missing = sorted(
        statement_id for statement_id in missing if expected[statement_id]["required"]
    )
    optional_missing = sorted(set(missing) - set(required_missing))
    missing_actions = sorted(
        set(request["expectedActionRefs"]) - set(projection["intendedActionRefs"])
    )
    unexpected_actions = sorted(
        set(projection["intendedActionRefs"]) - set(request["expectedActionRefs"])
    )

    material_conflict = bool(
        introduced_statements
        or projection["introducedMeaningRefs"]
        or changed_meaning
        or wrong_context
        or wrong_slice
        or missing_exclusions
    )
    needs_clarification = bool(
        required_missing
        or optional_missing
        or uncertain
        or missing_actions
        or unexpected_actions
    )

    fingerprint_input = {
        "missingStatementIds": missing,
        "introducedStatementIds": introduced_statements,
        "introducedMeaningRefs": projection["introducedMeaningRefs"],
        "changedMeaningStatementIds": changed_meaning,
        "wrongBoundedContextStatementIds": wrong_context,
        "wrongContextSliceStatementIds": wrong_slice,
        "missingExcludedMeanings": missing_exclusions,
        "uncertainStatementIds": uncertain,
        "rejectedStatementIds": rejected,
        "missingActionRefs": missing_actions,
        "unexpectedActionRefs": unexpected_actions,
    }
    unresolved = material_conflict or needs_clarification or bool(rejected)
    unresolved_fingerprint = _digest(fingerprint_input) if unresolved else None
    unchanged_count = 0
    if unresolved_fingerprint is not None:
        unchanged_count = (
            coordination["sameFingerprintCount"] + 1
            if unresolved_fingerprint == coordination["previousUnresolvedFingerprint"]
            else 0
        )
    exhausted = unresolved and (
        coordination["round"] >= coordination["maximumRounds"]
        or unchanged_count >= coordination["maximumSameFingerprintRounds"]
    )

    if rejected:
        status = "rejected"
        disposition = "return_to_source_or_meaning_owner"
    elif exhausted:
        status = "round_limit_reached"
        disposition = "stop_handoff"
    elif material_conflict:
        status = "conflict"
        disposition = "return_to_source_or_meaning_owner"
    elif needs_clarification:
        status = "clarification_required"
        disposition = "request_clarification"
    elif qualified:
        status = "aligned_with_qualifications"
        disposition = "allow_semantic_consumption"
    else:
        status = "aligned"
        disposition = "allow_semantic_consumption"

    reason_codes = []
    reason_codes.extend(f"missing_statement:{item}" for item in missing)
    reason_codes.extend(f"introduced_statement:{item}" for item in introduced_statements)
    reason_codes.extend(f"introduced_meaning:{item}" for item in projection["introducedMeaningRefs"])
    reason_codes.extend(f"meaning_changed:{item}" for item in changed_meaning)
    reason_codes.extend(f"bounded_context_changed:{item}" for item in wrong_context)
    reason_codes.extend(f"context_slice_changed:{item}" for item in wrong_slice)
    reason_codes.extend(
        f"excluded_meaning_missing:{item['statementId']}:{meaning_ref}"
        for item in missing_exclusions
        for meaning_ref in item["meaningRefs"]
    )
    reason_codes.extend(f"receiver_uncertain:{item}" for item in uncertain)
    reason_codes.extend(f"receiver_rejected:{item}" for item in rejected)
    reason_codes.extend(f"expected_action_missing:{item}" for item in missing_actions)
    reason_codes.extend(f"unexpected_action:{item}" for item in unexpected_actions)
    if exhausted:
        reason_codes.append("semantic_coordination_round_limit_reached")
    if not reason_codes:
        reason_codes.append(
            "receiver_meaning_aligned_with_qualifications"
            if qualified
            else "receiver_meaning_aligned"
        )

    result = {
        "kind": "receiver-understanding-alignment-decision/v1",
        "schemaVersion": 1,
        "resolutionRef": resolution["decisionRef"],
        "resolutionDigest": resolution["decisionDigest"],
        "receiverProjectionRef": projection["projectionRef"],
        "receiverSubjectRef": projection["receiverSubjectRef"],
        "status": status,
        "disposition": disposition,
        "semanticConsumptionReady": disposition == "allow_semantic_consumption",
        "findings": {
            **fingerprint_input,
            "qualifiedStatementIds": sorted(qualified),
            "optionalMissingStatementIds": optional_missing,
        },
        "coordination": {
            "round": coordination["round"],
            "maximumRounds": coordination["maximumRounds"],
            "unresolvedFingerprint": unresolved_fingerprint,
            "unchangedFingerprintCount": unchanged_count,
            "clarificationRequired": disposition == "request_clarification",
            "nextRound": (
                coordination["round"] + 1
                if disposition == "request_clarification"
                else None
            ),
        },
        "rubricRef": RUBRIC_REF,
        "rubricStage": "receiver_understanding_alignment",
        "reasonCodes": sorted(set(reason_codes)),
        "rawMessageStored": False,
        "privateReasoningStored": False,
        "authorityEffect": "none",
    }
    result["decisionDigest"] = _digest(result)
    return result


if __name__ == "__main__":
    raise SystemExit("Import resolve(payload); no standalone runtime effect is provided.")
