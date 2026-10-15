#!/usr/bin/env python3
"""Validate the semantic minimum for an issue execution intake record."""

from __future__ import annotations

import argparse
from datetime import datetime
import json
import re
import sys
from pathlib import Path
from typing import Any


DIGEST = re.compile(r"^[0-9a-f]{64}$")
RFC3339_DATE_TIME = re.compile(
    r"^(?P<year>\d{4})-(?P<month>\d{2})-(?P<day>\d{2})[Tt]"
    r"(?P<hour>\d{2}):(?P<minute>\d{2}):(?P<second>\d{2})"
    r"(?:\.\d+)?(?:(?:[Zz])|(?:[+-](?P<offset_hour>\d{2}):(?P<offset_minute>\d{2})))$"
)
REQUIRED_EVENTS = {"worker_done", "escalation", "question"}
POST_COMPLETION_TRIGGERS = {
    "worker_done",
    "phase_accepted",
    "pr_opened",
    "pr_updated",
    "pr_merged",
    "post_merge_observed",
    "close_requested",
}
POST_COMPLETION_LANES = {
    "knowledge_publication",
    "work_item_reconciliation",
    "resource_settlement",
}
COMPLETION_AXES = {
    "dispatch",
    "candidate",
    "delivery",
    "post_merge",
    "knowledge",
    "work_item",
    "resources",
    "lifecycle",
}
SUPPORTED_SCHEMA_VERSIONS = {
    "issue-execution-intake/v1",
    "issue-execution-intake/v2",
}
READY_DECISIONS = {"execute_now", "ready", "ready_with_warnings"}
WRITABLE_PREFLIGHTS = {
    "allow_current_writer",
    "allow_disjoint_writer",
    "allow_isolated_child",
}
SCHEMA_PATH = Path(__file__).parents[1] / "schemas" / "issue-execution-intake.schema.json"


def _schema_type_matches(value: Any, expected: str) -> bool:
    checks = {
        "object": lambda item: isinstance(item, dict),
        "array": lambda item: isinstance(item, list),
        "string": lambda item: isinstance(item, str),
        "integer": lambda item: isinstance(item, int) and not isinstance(item, bool),
        "boolean": lambda item: isinstance(item, bool),
        "null": lambda item: item is None,
    }
    return expected in checks and checks[expected](value)


def _resolve_ref(root_schema: dict[str, Any], ref: str) -> dict[str, Any]:
    if not ref.startswith("#/"):
        raise ValueError(f"unsupported schema ref: {ref}")
    current: Any = root_schema
    for token in ref[2:].split("/"):
        current = current[token.replace("~1", "/").replace("~0", "~")]
    if not isinstance(current, dict):
        raise ValueError(f"schema ref does not resolve to an object: {ref}")
    return current


def _is_rfc3339_date_time(value: str) -> bool:
    match = RFC3339_DATE_TIME.fullmatch(value)
    if match is None:
        return False
    parts = {key: int(item) for key, item in match.groupdict().items() if item is not None}
    try:
        datetime(parts["year"], parts["month"], parts["day"])
    except ValueError:
        return False
    if parts["hour"] > 23 or parts["minute"] > 59 or parts["second"] > 60:
        return False
    if parts.get("offset_hour", 0) > 23 or parts.get("offset_minute", 0) > 59:
        return False
    return True


def _validate_schema_value(
    value: Any,
    schema: dict[str, Any],
    root_schema: dict[str, Any],
    path: str,
) -> list[str]:
    if "$ref" in schema:
        return _validate_schema_value(value, _resolve_ref(root_schema, schema["$ref"]), root_schema, path)

    errors: list[str] = []
    expected_type = schema.get("type")
    if expected_type is not None:
        allowed = [expected_type] if isinstance(expected_type, str) else expected_type
        if not isinstance(allowed, list) or not any(_schema_type_matches(value, item) for item in allowed):
            return [f"{path} does not match schema type {allowed}"]

    if "const" in schema and value != schema["const"]:
        errors.append(f"{path} must equal {schema['const']!r}")
    if "enum" in schema and value not in schema["enum"]:
        errors.append(f"{path} is not in the allowed enum")

    if isinstance(value, dict):
        required = schema.get("required", [])
        for field in required:
            if field not in value:
                errors.append(f"{path}.{field} is required")
        properties = schema.get("properties", {})
        if schema.get("additionalProperties") is False:
            for field in value:
                if field not in properties:
                    errors.append(f"{path}.{field} is not allowed by the schema")
        for field, child_schema in properties.items():
            if field in value:
                errors.extend(_validate_schema_value(value[field], child_schema, root_schema, f"{path}.{field}"))

    if isinstance(value, list):
        minimum_items = schema.get("minItems")
        if isinstance(minimum_items, int) and len(value) < minimum_items:
            errors.append(f"{path} must contain at least {minimum_items} items")
        maximum_items = schema.get("maxItems")
        if isinstance(maximum_items, int) and len(value) > maximum_items:
            errors.append(f"{path} must contain at most {maximum_items} items")
        if schema.get("uniqueItems") is True:
            canonical = [json.dumps(item, sort_keys=True, separators=(",", ":")) for item in value]
            if len(canonical) != len(set(canonical)):
                errors.append(f"{path} items must be unique")
        item_schema = schema.get("items")
        if isinstance(item_schema, dict):
            for index, item in enumerate(value):
                errors.extend(_validate_schema_value(item, item_schema, root_schema, f"{path}[{index}]"))

    if isinstance(value, str):
        minimum_length = schema.get("minLength")
        if isinstance(minimum_length, int) and len(value) < minimum_length:
            errors.append(f"{path} must contain at least {minimum_length} characters")
        pattern = schema.get("pattern")
        if isinstance(pattern, str) and re.search(pattern, value) is None:
            errors.append(f"{path} does not match the schema pattern")
        if schema.get("format") == "date-time":
            if not _is_rfc3339_date_time(value):
                errors.append(f"{path} must be an RFC 3339 date-time with timezone")

    minimum = schema.get("minimum")
    if isinstance(minimum, int) and isinstance(value, int) and not isinstance(value, bool) and value < minimum:
        errors.append(f"{path} must be at least {minimum}")
    return errors


def validate_schema(record: Any) -> list[str]:
    schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
    return _validate_schema_value(record, schema, schema, "record")


def _mapping(value: Any, field: str, errors: list[str]) -> dict[str, Any]:
    if not isinstance(value, dict):
        errors.append(f"{field} must be an object")
        return {}
    return value


def _required(mapping: dict[str, Any], fields: list[str], prefix: str, errors: list[str]) -> None:
    for field in fields:
        if field not in mapping:
            errors.append(f"{prefix}.{field} is required")


def _digest(value: Any, field: str, errors: list[str]) -> None:
    if not isinstance(value, str) or DIGEST.fullmatch(value) is None:
        errors.append(f"{field} must be a lowercase sha256 digest")


def _validate_budget(
    mapping: dict[str, Any], budget_field: str, used_field: str, prefix: str, errors: list[str]
) -> None:
    budget = mapping.get(budget_field)
    used = mapping.get(used_field)
    if (
        isinstance(budget, int)
        and not isinstance(budget, bool)
        and isinstance(used, int)
        and not isinstance(used, bool)
        and used > budget
    ):
        errors.append(f"{prefix}.{used_field} cannot exceed {prefix}.{budget_field}")


def _validate_v2_context_admission(
    root: dict[str, Any],
    execution: dict[str, Any],
    lane_plan: dict[str, Any],
    decision: Any,
    errors: list[str],
) -> None:
    admission = _mapping(root.get("contextAdmission"), "contextAdmission", errors)
    _required(
        admission,
        [
            "knowledgeProjection",
            "executionContext",
            "localExecutionEnvelope",
            "disclosure",
            "conflictResolution",
            "placement",
            "completionDelivery",
        ],
        "contextAdmission",
        errors,
    )

    projection = _mapping(
        admission.get("knowledgeProjection"),
        "contextAdmission.knowledgeProjection",
        errors,
    )
    context = _mapping(
        admission.get("executionContext"),
        "contextAdmission.executionContext",
        errors,
    )
    if context.get("projectionDigest") != projection.get("digest"):
        errors.append(
            "contextAdmission.executionContext.projectionDigest must match the admitted Knowledge Projection digest"
        )
    _validate_budget(
        context,
        "tokenBudget",
        "usedTokens",
        "contextAdmission.executionContext",
        errors,
    )
    _validate_budget(
        context,
        "byteBudget",
        "usedBytes",
        "contextAdmission.executionContext",
        errors,
    )
    if context.get("rawTranscriptRefs") not in ([], None):
        errors.append(
            "contextAdmission.executionContext.rawTranscriptRefs must be empty; use sanitized digest-bound evidence"
        )

    disclosure = _mapping(
        admission.get("disclosure"), "contextAdmission.disclosure", errors
    )
    _validate_budget(
        disclosure,
        "tokenBudget",
        "usedTokens",
        "contextAdmission.disclosure",
        errors,
    )
    _validate_budget(
        disclosure,
        "byteBudget",
        "usedBytes",
        "contextAdmission.disclosure",
        errors,
    )
    _validate_budget(
        disclosure,
        "conflictReserveTokens",
        "usedConflictReserveTokens",
        "contextAdmission.disclosure",
        errors,
    )
    if disclosure.get("rawTranscriptRefs") not in ([], None):
        errors.append(
            "contextAdmission.disclosure.rawTranscriptRefs must be empty; raw session logs are evidence sources, not delivery context"
        )

    conflict_resolution = _mapping(
        admission.get("conflictResolution"),
        "contextAdmission.conflictResolution",
        errors,
    )
    conflicts = conflict_resolution.get("conflicts", [])
    unknowns = conflict_resolution.get("unknowns", [])
    if isinstance(conflicts, list) and context.get("conflictCount") != len(conflicts):
        errors.append(
            "contextAdmission.executionContext.conflictCount must equal the conflict-resolution inventory"
        )
    if isinstance(unknowns, list) and context.get("unknownCount") != len(unknowns):
        errors.append(
            "contextAdmission.executionContext.unknownCount must equal the unknown-resolution inventory"
        )

    placement = _mapping(
        admission.get("placement"), "contextAdmission.placement", errors
    )
    completion = _mapping(
        admission.get("completionDelivery"),
        "contextAdmission.completionDelivery",
        errors,
    )
    if lane_plan.get("completionCapabilityRef") != completion.get(
        "capabilityReceiptRef"
    ):
        errors.append(
            "execution.lanePlan.completionCapabilityRef must match contextAdmission.completionDelivery.capabilityReceiptRef"
        )

    if decision != "execute_now":
        return

    if projection.get("assuranceDecision") not in {
        "accepted",
        "accepted_with_limitations",
    }:
        errors.append("execute_now requires an accepted Knowledge Projection")
    if context.get("assuranceDecision") not in {
        "accepted",
        "accepted_with_limitations",
    }:
        errors.append("execute_now requires an accepted Execution Context")
    if context.get("sufficiencyDecision") != "sufficient":
        errors.append("execute_now requires sufficient consumer Execution Context")
    if disclosure.get("sufficiencyDecision") != "sufficient":
        errors.append("execute_now requires a sufficient progressive-disclosure decision")
    required_levels = {"safety_header", "descriptor", "just_in_time_gate"}
    levels = disclosure.get("levels", [])
    if not isinstance(levels, list) or not required_levels.issubset(set(levels)):
        errors.append(
            "execute_now disclosure must include safety_header, descriptor, and just_in_time_gate"
        )

    if conflict_resolution.get("decision") != "admit":
        errors.append("execute_now requires contextAdmission.conflictResolution.decision=admit")
    if isinstance(conflicts, list):
        for index, conflict in enumerate(conflicts):
            if not isinstance(conflict, dict):
                continue
            if conflict.get("material") is True and conflict.get("disposition") not in {
                "resolved",
                "scope_narrowed",
            }:
                errors.append(
                    f"contextAdmission.conflictResolution.conflicts[{index}] has an unresolved material conflict"
                )
    if isinstance(unknowns, list):
        for index, unknown in enumerate(unknowns):
            if not isinstance(unknown, dict):
                continue
            if unknown.get("disposition") not in {
                "resolved",
                "retained_nonblocking",
            }:
                errors.append(
                    f"contextAdmission.conflictResolution.unknowns[{index}] blocks execute_now"
                )

    if placement.get("state") != "verified":
        errors.append("execute_now requires verified worktree placement")
    if placement.get("requestedWorktreeRef") != placement.get("observedWorktreeRef"):
        errors.append("requested and observed worktree refs must match before execute_now")
    if placement.get("expectedHead") != placement.get("actualHead"):
        errors.append("expected and actual worktree HEAD must match before execute_now")
    if placement.get("instructionBinding") != "verified":
        errors.append("execute_now requires verified Task instruction binding")
    if placement.get("baseVerifiedBeforeAgentStart") is not True:
        errors.append("execute_now requires base verification before the agent starts")

    if completion.get("state") != "verified":
        errors.append("execute_now requires a verified completion capability smoke")
    if completion.get("failureFingerprint") is not None:
        errors.append("execute_now cannot retain a completion-capability failure fingerprint")
    if completion.get("repeatedFailureCount") != 0:
        errors.append("execute_now requires zero repeated completion-capability failures")
    if completion.get("intentProduction") != "once":
        errors.append("completion intent must be produced once")
    if completion.get("deliverySemantics") != "at_least_once_until_acknowledged":
        errors.append("completion delivery must retry idempotently until acknowledged")
    if completion.get("applicationSemantics") != "exactly_once_idempotent":
        errors.append("completion application must be exactly-once and idempotent")
    if completion.get("acknowledgementRequired") is not True:
        errors.append("completion delivery requires an acknowledgement receipt")


def validate(record: Any) -> list[str]:
    errors = validate_schema(record)
    if errors:
        return errors
    root = _mapping(record, "record", errors)
    _required(
        root,
        ["schemaVersion", "issueRef", "objective", "observedAt", "knowledge", "reuseInventory", "plan", "preflight", "execution", "decision"],
        "record",
        errors,
    )
    schema_version = root.get("schemaVersion")
    if schema_version not in SUPPORTED_SCHEMA_VERSIONS:
        errors.append(
            "schemaVersion must be issue-execution-intake/v1 or issue-execution-intake/v2"
        )
    if not isinstance(root.get("issueRef"), str) or not root.get("issueRef"):
        errors.append("issueRef must be non-empty")
    if not isinstance(root.get("objective"), str) or not root.get("objective"):
        errors.append("objective must be non-empty")

    knowledge = _mapping(root.get("knowledge"), "knowledge", errors)
    _required(knowledge, ["catalogDigest", "packetRef", "packetDigest", "selectedIds", "excludedIds", "unknowns"], "knowledge", errors)
    _digest(knowledge.get("catalogDigest"), "knowledge.catalogDigest", errors)
    _digest(knowledge.get("packetDigest"), "knowledge.packetDigest", errors)
    if not isinstance(knowledge.get("selectedIds"), list) or not knowledge.get("selectedIds"):
        errors.append("knowledge.selectedIds must contain at least one selected knowledge id")

    inventory = _mapping(root.get("reuseInventory"), "reuseInventory", errors)
    _required(inventory, ["selectedLoopRef", "coordinatorProfileRef", "candidateLoopRefs", "candidateAgentRefs", "selectionReason"], "reuseInventory", errors)
    if not isinstance(inventory.get("candidateLoopRefs"), list) or not inventory.get("candidateLoopRefs"):
        errors.append("reuseInventory.candidateLoopRefs must not be empty")
    if not isinstance(inventory.get("candidateAgentRefs"), list) or not inventory.get("candidateAgentRefs"):
        errors.append("reuseInventory.candidateAgentRefs must not be empty")

    plan = _mapping(root.get("plan"), "plan", errors)
    _required(plan, ["phaseRef", "planDigest", "readinessRef", "readinessDecision"], "plan", errors)
    _digest(plan.get("planDigest"), "plan.planDigest", errors)

    preflight = _mapping(root.get("preflight"), "preflight", errors)
    _required(preflight, ["worktreeSettlementRef", "sharedWorktreePreflightRef", "toolCapabilityRef", "decision"], "preflight", errors)

    execution = _mapping(root.get("execution"), "execution", errors)
    _required(execution, ["surface", "lanes", "lanePlan", "validationLadder", "supervision", "postCompletion"], "execution", errors)
    lane_plan = _mapping(execution.get("lanePlan"), "execution.lanePlan", errors)
    _required(
        lane_plan,
        [
            "inputRef",
            "inputDigest",
            "decisionRef",
            "decisionDigest",
            "decision",
            "componentCount",
            "coveredComponentCount",
            "completionCapabilityRef",
            "fallback",
        ],
        "execution.lanePlan",
        errors,
    )
    _digest(lane_plan.get("inputDigest"), "execution.lanePlan.inputDigest", errors)
    _digest(lane_plan.get("decisionDigest"), "execution.lanePlan.decisionDigest", errors)
    if lane_plan.get("componentCount") != lane_plan.get("coveredComponentCount"):
        errors.append("execution.lanePlan must cover every declared component exactly once")
    ladder = execution.get("validationLadder")
    if not isinstance(ladder, list) or len(ladder) < 2:
        errors.append("execution.validationLadder must contain focused and integration boundaries")
    supervision = _mapping(execution.get("supervision"), "execution.supervision", errors)
    _required(supervision, ["completionSignal", "eventTypes", "acknowledgeDeliveries", "timeoutDisposition", "terminalStateRole", "noProgressCheckpointLimit", "inspectorPolicy", "instructionRevision"], "execution.supervision", errors)
    if supervision.get("completionSignal") != "orchestration_events":
        errors.append("completion must use orchestration_events, never terminal idle or output polling")
    events = supervision.get("eventTypes")
    if not isinstance(events, list) or set(events) != REQUIRED_EVENTS:
        errors.append("eventTypes must contain worker_done, escalation, and question exactly once")
    if supervision.get("acknowledgeDeliveries") is not True:
        errors.append("acknowledgeDeliveries must be true")
    if supervision.get("timeoutDisposition") != "checkpoint":
        errors.append("timeoutDisposition must be checkpoint")
    if supervision.get("terminalStateRole") != "liveness_only":
        errors.append("terminalStateRole must be liveness_only")
    limit = supervision.get("noProgressCheckpointLimit")
    if not isinstance(limit, int) or isinstance(limit, bool) or limit < 2:
        errors.append("noProgressCheckpointLimit must be an integer of at least 2")
    inspector = _mapping(supervision.get("inspectorPolicy"), "execution.supervision.inspectorPolicy", errors)
    _required(inspector, ["mode", "profileRef", "activationSignals", "timeoutAloneActivates", "maxActivePerRun", "minimumRepeatedCheckpoints", "interventionOwner"], "execution.supervision.inspectorPolicy", errors)
    if inspector.get("mode") != "conditional_report_only":
        errors.append("inspectorPolicy.mode must be conditional_report_only")
    if set(inspector.get("activationSignals", [])) != {"repeated_no_progress_fingerprint", "lifecycle_divergence"}:
        errors.append("inspector activation requires repeated no-progress and lifecycle-divergence signals exactly once")
    if inspector.get("timeoutAloneActivates") is not False:
        errors.append("a timeout alone must not activate an inspector")
    if inspector.get("maxActivePerRun") != 1:
        errors.append("maxActivePerRun must equal 1")
    minimum_repeated = inspector.get("minimumRepeatedCheckpoints")
    if not isinstance(minimum_repeated, int) or isinstance(minimum_repeated, bool) or minimum_repeated < 2:
        errors.append("minimumRepeatedCheckpoints must be an integer of at least 2")
    if isinstance(limit, int) and isinstance(minimum_repeated, int) and minimum_repeated > limit:
        errors.append("minimumRepeatedCheckpoints cannot exceed noProgressCheckpointLimit")

    revision = _mapping(supervision.get("instructionRevision"), "execution.supervision.instructionRevision", errors)
    _required(revision, ["envelopeRef", "target", "requireDeliveryReceipt", "requireAcknowledgementReceipt", "holdScope"], "execution.supervision.instructionRevision", errors)
    if revision.get("target") != "exact_dispatch":
        errors.append("instruction revision must target the exact dispatch")
    if revision.get("requireDeliveryReceipt") is not True or revision.get("requireAcknowledgementReceipt") is not True:
        errors.append("instruction revision requires separate delivery and acknowledgement receipts")
    if revision.get("holdScope") != "dependent_fan_in_only":
        errors.append("instruction revision may hold dependent fan-in only")

    post_completion = _mapping(execution.get("postCompletion"), "execution.postCompletion", errors)
    _required(
        post_completion,
        [
            "mode",
            "loopRef",
            "snapshotSchemaRef",
            "decisionSchemaRef",
            "triggers",
            "parallelFollowUpLanes",
            "finalFanIn",
            "requireProviderRereadBeforeMutation",
            "completionAxes",
        ],
        "execution.postCompletion",
        errors,
    )
    if post_completion.get("mode") != "always_after_completion_or_delivery_event":
        errors.append("postCompletion.mode must be always_after_completion_or_delivery_event")
    if set(post_completion.get("triggers", [])) != POST_COMPLETION_TRIGGERS:
        errors.append("postCompletion.triggers must contain every configured completion and delivery event exactly once")
    if set(post_completion.get("parallelFollowUpLanes", [])) != POST_COMPLETION_LANES:
        errors.append("postCompletion.parallelFollowUpLanes must contain the three distinct-owner follow-up lanes exactly once")
    if post_completion.get("finalFanIn") != "session_close":
        errors.append("postCompletion.finalFanIn must be session_close")
    if post_completion.get("requireProviderRereadBeforeMutation") is not True:
        errors.append("postCompletion requires a provider re-read before mutation")
    if set(post_completion.get("completionAxes", [])) != COMPLETION_AXES:
        errors.append("postCompletion.completionAxes must keep all eight completion axes separate")

    decision = root.get("decision")
    if decision not in {"execute_now", "ask_human", "blocked"}:
        errors.append("decision must be execute_now, ask_human, or blocked")
    if decision == "execute_now":
        if plan.get("readinessDecision") not in READY_DECISIONS:
            errors.append("execute_now requires an accepted readiness decision")
        if preflight.get("decision") not in WRITABLE_PREFLIGHTS:
            errors.append("execute_now requires a writable preflight decision")
        if root.get("hitl") not in (None, {}):
            errors.append("execute_now must not retain an active HITL request")
        lane_decision = lane_plan.get("decision")
        if execution.get("surface") == "local_coordinator_only":
            if lane_decision != "execute_coordinator_only":
                errors.append("local_coordinator_only requires execute_coordinator_only lane plan")
        elif lane_decision not in {"execute_bounded_parallel", "execute_serial"}:
            errors.append("orchestrated execute_now requires an executable bounded lane plan")
    if decision == "ask_human":
        hitl = _mapping(root.get("hitl"), "hitl", errors)
        _required(hitl, ["owner", "question", "resumeCondition"], "hitl", errors)

    if schema_version == "issue-execution-intake/v2":
        _validate_v2_context_admission(root, execution, lane_plan, decision, errors)

    return errors


def _render(record: dict[str, Any], errors: list[str], output_format: str) -> str:
    result = {
        "valid": not errors,
        "schemaVersion": record.get("schemaVersion"),
        "issueRef": record.get("issueRef"),
        "decision": record.get("decision"),
        "errors": errors,
    }
    if output_format == "json":
        return json.dumps(result, ensure_ascii=False, indent=2)
    lines = ["# Issue Execution Intake Check", "", f"- Valid: {'yes' if not errors else 'no'}", f"- Issue: {record.get('issueRef', 'unknown')}", f"- Decision: {record.get('decision', 'unknown')}"]
    if errors:
        lines.extend(["", "## Findings", ""] + [f"- {error}" for error in errors])
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True)
    parser.add_argument("--format", choices=("json", "markdown"), default="json")
    args = parser.parse_args()
    try:
        raw = sys.stdin.read() if args.input == "-" else Path(args.input).read_text(encoding="utf-8")
        record = json.loads(raw)
    except (OSError, json.JSONDecodeError) as error:
        print(json.dumps({"valid": False, "errors": [str(error)]}, indent=2))
        return 2
    errors = validate(record)
    print(_render(record if isinstance(record, dict) else {}, errors, args.format))
    return 0 if not errors else 1


if __name__ == "__main__":
    raise SystemExit(main())
