#!/usr/bin/env python3
"""Validate a report-only GitHub work-item shadow-pilot record."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any


SCHEMA_VERSION = "github-shadow-pilot-record/v1"
HOOK_SET_REF = (
    "artifacts/agent-loop/operation/github-issue-planning/"
    "hooks/github-work-item-hook-set.json"
)
EXPECTED_HOOK_SEQUENCE = [
    "pre-context-discovery",
    "post-knowledge-publication",
    "pre-provider-reconciliation",
    "post-provider-reconciliation",
    "pre-execution-readiness",
    "pre-integration-settlement",
    "post-integration-reconciliation",
    "post-phase-acceptance",
]
REQUIRED_FAILURE_SCENARIOS = {
    "missing_receipt",
    "stale_hook_set",
    "timeout",
    "malformed_output",
    "duplicate_idempotency",
    "post_effect_claim",
}
REQUIRED_AXES = {
    "github_intent",
    "orca_execution",
    "git_contribution",
    "pr_delivery",
    "runtime_effect",
}
REQUIRED_MEASURES = {
    "triggerCoverage",
    "receiptLatency",
    "falseHoldOrContinue",
    "duplicateSuppression",
    "postEffectDrift",
    "operatorCost",
}
ENTRY_ACCEPTED = {
    "phase30Acceptance": "accepted",
    "independentReview": "accepted",
    "mainlineContract": "verified",
    "resourceSettlement": "settled",
    "hookSetValidation": "accepted",
}
TERMINAL_DISPOSITIONS = {"accepted", "narrowed", "rejected", "blocked_external"}
POST_EFFECT_CLAIM = re.compile(
    r"\b(?:prevented|rewrote|rewritten|rolled[ -]?back|undid|reversed)\b", re.IGNORECASE
)
SENSITIVE_OR_MUTABLE_REF = re.compile(r"/Users/|\bterm_[0-9a-f-]{12,}\b", re.IGNORECASE)


def load_json(path: str | Path) -> dict[str, Any]:
    value = json.loads(Path(path).read_text(encoding="utf-8"))
    if not isinstance(value, dict):
        raise ValueError(f"{path} must contain a JSON object")
    return value


def _schema_target(root: dict[str, Any], reference: str) -> dict[str, Any]:
    value: Any = root
    for part in reference.removeprefix("#/").split("/"):
        value = value[part]
    return value


def _validate_schema(
    root: dict[str, Any], schema: dict[str, Any], value: Any, location: str = "$"
) -> list[str]:
    findings: list[str] = []
    if "$ref" in schema:
        return _validate_schema(root, _schema_target(root, schema["$ref"]), value, location)
    if "const" in schema and value != schema["const"]:
        findings.append(f"{location} must equal {schema['const']!r}")
    if "enum" in schema and value not in schema["enum"]:
        findings.append(f"{location} has a disallowed value")
    schema_type = schema.get("type")
    valid_type = {
        "object": isinstance(value, dict),
        "array": isinstance(value, list),
        "string": isinstance(value, str),
        "integer": isinstance(value, int) and not isinstance(value, bool),
    }.get(schema_type, True)
    if not valid_type:
        findings.append(f"{location} must be {schema_type}")
        return findings
    if schema_type == "object":
        for key in schema.get("required", []):
            if key not in value:
                findings.append(f"{location} is missing {key}")
        properties = schema.get("properties", {})
        if schema.get("additionalProperties") is False:
            for key in value:
                if key not in properties:
                    findings.append(f"{location} has extra property {key}")
        for key, child in properties.items():
            if key in value:
                findings.extend(_validate_schema(root, child, value[key], f"{location}.{key}"))
    elif schema_type == "array":
        if len(value) < schema.get("minItems", 0):
            findings.append(f"{location} has too few items")
        if schema.get("uniqueItems") and len(
            {json.dumps(item, sort_keys=True) for item in value}
        ) != len(value):
            findings.append(f"{location} requires unique items")
        for index, item in enumerate(value):
            findings.extend(
                _validate_schema(root, schema.get("items", {}), item, f"{location}[{index}]")
            )
    elif schema_type == "string" and len(value) < schema.get("minLength", 0):
        findings.append(f"{location} is too short")
    elif schema_type == "integer" and value < schema.get("minimum", value):
        findings.append(f"{location} is below its minimum")
    return findings


def schema_findings(record: dict[str, Any]) -> list[str]:
    schema_path = Path(__file__).resolve().parents[1] / "schemas/github-shadow-pilot-record.schema.json"
    schema = load_json(schema_path)
    return _validate_schema(schema, schema, record)


def report(
    record: dict[str, Any], hook_set: dict[str, Any], project_root: Path
) -> dict[str, Any]:
    findings: list[dict[str, str]] = []

    def add(identifier: str, reason: str) -> None:
        findings.append({"id": identifier, "reason": reason})

    for reason in schema_findings(record):
        add("schema_violation", reason)

    required = (
        "schemaVersion",
        "pilotId",
        "owner",
        "controlIssueRef",
        "phaseRef",
        "phaseRevision",
        "hookSetRef",
        "hookSetRevision",
        "controlStrength",
        "status",
        "providerAdapterState",
        "observedAt",
        "entryGate",
        "pilotPayload",
        "expectedHookSequence",
        "invocations",
        "failureScenarios",
        "measures",
        "stateAxes",
        "resources",
        "blockers",
        "decision",
        "nonAuthority",
    )
    for field in required:
        if field not in record or record[field] in (None, ""):
            add("missing_record_field", f"missing required field: {field}")

    if record.get("schemaVersion") != SCHEMA_VERSION:
        add("unknown_schema_version", f"schemaVersion must be {SCHEMA_VERSION}")
    if record.get("controlStrength") != "report_only":
        add("invalid_control_strength", "shadow pilot must remain report_only")
    if record.get("providerAdapterState") != "inactive":
        add("provider_adapter_activation", "provider adapter must remain inactive")
    if record.get("status") not in {"pre_entry", "ready", "active", "terminal"}:
        add("invalid_status", "status is not supported")

    for field in ("phaseRef", "hookSetRef"):
        reference = record.get(field)
        if isinstance(reference, str) and not (project_root / reference).exists():
            add("missing_local_ref", f"{field} does not exist: {reference}")

    if record.get("hookSetRef") != HOOK_SET_REF:
        add("hook_set_ref_drift", "record hookSetRef is not the selected project hook set")
    if hook_set.get("status") != "report_only":
        add("hook_set_not_report_only", "selected hook set must be report_only")

    expected_sequence = record.get("expectedHookSequence")
    if expected_sequence != EXPECTED_HOOK_SEQUENCE:
        add("hook_sequence_drift", "expectedHookSequence must match the canonical pilot order")

    bindings = {
        binding.get("id"): binding
        for binding in hook_set.get("bindings", [])
        if isinstance(binding, dict) and isinstance(binding.get("id"), str)
    }
    for binding_id in EXPECTED_HOOK_SEQUENCE:
        if binding_id not in bindings:
            add("missing_hook_binding", f"hook set is missing {binding_id}")

    entry_gate = record.get("entryGate")
    if not isinstance(entry_gate, dict):
        add("invalid_entry_gate", "entryGate must be an object")
        entry_gate = {}
    gate_open = all(entry_gate.get(field) == value for field, value in ENTRY_ACCEPTED.items())
    status = record.get("status")
    if status in {"ready", "active", "terminal"} and not gate_open:
        add("entry_gate_not_open", f"{status} requires every Phase 40 entry gate")
    if status == "pre_entry" and gate_open:
        add("stale_pre_entry_status", "pre_entry cannot retain a fully open gate")
    if status == "active" and entry_gate.get("intakeDecision") != "execute_now":
        add("active_without_execute_now", "active pilot requires execute_now")
    if status == "terminal" and entry_gate.get("intakeDecision") != "execute_now":
        add("terminal_without_execute_now", "terminal pilot requires execute_now")

    payload = record.get("pilotPayload")
    if not isinstance(payload, dict):
        add("invalid_pilot_payload", "pilotPayload must be an object")
        payload = {}
    if status == "pre_entry" and payload.get("selection") != "not_selected":
        add("payload_selected_before_entry", "pre_entry cannot select the pilot payload")
    if status in {"ready", "active", "terminal"}:
        if payload.get("selection") not in {"control_issue", "post_merge_child"}:
            add("missing_pilot_payload", "open gate requires one selected pilot payload")
        for field in ("issueRef", "outcome"):
            if not isinstance(payload.get(field), str) or not payload[field].strip():
                add("missing_pilot_payload", f"selected payload requires {field}")
        if payload.get("riskClass") != "low":
            add("pilot_risk_not_low", "the bounded pilot payload must be low risk")

    invocations = record.get("invocations")
    if not isinstance(invocations, list):
        add("invalid_invocations", "invocations must be an array")
        invocations = []
    if status == "pre_entry" and invocations:
        add("invocation_before_entry", "pre_entry evidence cannot claim Phase 40 invocations")

    receipt_ids: set[str] = set()
    idempotency_keys: set[str] = set()
    observed_sequence: list[str] = []
    observed_numbers: list[int] = []
    for index, invocation in enumerate(invocations):
        if not isinstance(invocation, dict):
            add("invalid_invocation", f"invocations[{index}] must be an object")
            continue
        binding_id = invocation.get("bindingId")
        observed_sequence.append(str(binding_id))
        sequence = invocation.get("sequence")
        if not isinstance(sequence, int) or sequence < 1:
            add("invalid_invocation_sequence", f"{binding_id} requires positive sequence")
        else:
            observed_numbers.append(sequence)

        receipt_id = invocation.get("receiptId")
        if not isinstance(receipt_id, str) or not receipt_id:
            add("missing_receipt_id", f"invocations[{index}] requires receiptId")
        elif receipt_id in receipt_ids:
            add("duplicate_receipt", f"duplicate receiptId: {receipt_id}")
        else:
            receipt_ids.add(receipt_id)

        idempotency_key = invocation.get("idempotencyKey")
        if not isinstance(idempotency_key, str) or not idempotency_key:
            add("missing_idempotency_key", f"{binding_id} requires idempotencyKey")
        elif idempotency_key in idempotency_keys:
            add("duplicate_idempotency_key", f"duplicate idempotencyKey: {idempotency_key}")
        else:
            idempotency_keys.add(idempotency_key)

        binding = bindings.get(binding_id)
        if binding is None:
            add("unknown_hook_binding", f"unknown binding: {binding_id}")
            continue
        for field in ("timing", "boundary"):
            if invocation.get(field) != binding.get(field):
                add("invocation_binding_drift", f"{binding_id} {field} conflicts with hook set")
        if invocation.get("normalizedDecision") not in binding.get("allowedOutcomes", []):
            add("invalid_hook_decision", f"{binding_id} decision is not allowed")
        if invocation.get("sideEffectPolicy") != "none":
            add("hook_side_effect", f"{binding_id} must remain side-effect-free")
        for field in ("inputDigest", "handlerRevision", "triggeredAt"):
            if not isinstance(invocation.get(field), str) or not invocation[field].strip():
                add("missing_invocation_evidence", f"{binding_id} requires {field}")
        if invocation.get("timing") == "post":
            for field in ("operationDigest", "readBackDigest"):
                if not isinstance(invocation.get(field), str) or not invocation[field].strip():
                    add("missing_post_read_back", f"{binding_id} requires {field}")
            claim_text = str(invocation.get("failureOrLimitation", ""))
            if POST_EFFECT_CLAIM.search(claim_text):
                add("post_effect_authority_claim", f"{binding_id} claims rollback or prevention")

    if observed_numbers != sorted(observed_numbers) or len(observed_numbers) != len(set(observed_numbers)):
        add("invocation_order_invalid", "invocation sequence values must be unique and ascending")
    if status == "terminal" and observed_sequence != EXPECTED_HOOK_SEQUENCE:
        add("incomplete_terminal_hook_sequence", "terminal pilot requires every hook in canonical order")
    if status != "terminal" and len(observed_sequence) > len(EXPECTED_HOOK_SEQUENCE):
        add("unexpected_hook_invocation", "partial pilot has more invocations than expected")
    if observed_sequence != EXPECTED_HOOK_SEQUENCE[: len(observed_sequence)]:
        add("hook_invocation_order_drift", "invocations must be a prefix of canonical order")

    scenarios = _objects_by_id(record.get("failureScenarios"), "failureScenarios", add)
    if set(scenarios) != REQUIRED_FAILURE_SCENARIOS:
        add("failure_scenario_coverage", "failure scenarios must match the required six cases")
    if status == "terminal":
        for scenario_id, scenario in scenarios.items():
            if scenario.get("status") not in {"passed", "not_applicable"}:
                add("unsettled_failure_scenario", f"terminal pilot has unsettled {scenario_id}")

    measures = record.get("measures")
    if not isinstance(measures, dict) or set(measures) != REQUIRED_MEASURES:
        add("measure_coverage", "measures must match the required pilot measures")
    elif status == "terminal" and any(value == "not_observed" for value in measures.values()):
        add("unobserved_terminal_measure", "terminal pilot cannot retain not_observed measures")

    axes = _objects_by_key(record.get("stateAxes"), "axis", "stateAxes", add)
    if set(axes) != REQUIRED_AXES:
        add("state_axis_coverage", "stateAxes must contain five independent truth axes")
    if status == "terminal":
        allowed_terminal = {"settled", "not_applicable"}
        if record.get("decision", {}).get("disposition") == "blocked_external":
            allowed_terminal.add("blocked")
        for axis_id, axis in axes.items():
            if axis.get("state") not in allowed_terminal:
                add("unsettled_terminal_axis", f"terminal pilot has unsettled {axis_id}")

    resources = record.get("resources")
    if not isinstance(resources, list):
        add("invalid_resources", "resources must be an array")
        resources = []
    if status == "terminal":
        for resource in resources:
            if isinstance(resource, dict) and resource.get("settlement") not in {
                "settled",
                "blocked",
                "not_applicable",
            }:
                add("unsettled_terminal_resource", f"resource is unsettled: {resource.get('id')}")

    blockers = record.get("blockers")
    if not isinstance(blockers, list):
        add("invalid_blockers", "blockers must be an array")
        blockers = []
    if status == "pre_entry" and not blockers:
        add("missing_pre_entry_blocker", "pre_entry must retain its named blocker")
    if status in {"ready", "active"} and blockers:
        add("open_gate_with_blocker", f"{status} cannot retain unresolved blockers")

    decision = record.get("decision")
    if not isinstance(decision, dict):
        add("invalid_decision", "decision must be an object")
        decision = {}
    disposition = decision.get("disposition")
    if status == "terminal" and disposition not in TERMINAL_DISPOSITIONS:
        add("missing_terminal_disposition", "terminal pilot requires an owner disposition")
    if status != "terminal" and disposition != "pending":
        add("premature_pilot_disposition", "non-terminal pilot decision must remain pending")
    if disposition in TERMINAL_DISPOSITIONS and not decision.get("authorityRef"):
        add("missing_decision_authority", "terminal disposition requires authorityRef")

    serialized = json.dumps(record, ensure_ascii=False)
    if SENSITIVE_OR_MUTABLE_REF.search(serialized):
        add("unsafe_persisted_reference", "record contains an absolute path or mutable terminal handle")

    external_blockers = [
        {
            "id": blocker.get("id"),
            "owner": blocker.get("owner"),
            "resumeCondition": blocker.get("resumeCondition"),
            "fingerprint": blocker.get("fingerprint"),
        }
        for blocker in blockers
        if isinstance(blocker, dict)
    ]
    return {
        "schemaVersion": "github-shadow-pilot-report/v1",
        "pilotId": record.get("pilotId"),
        "recordStatus": status,
        "acceptedAsEvidence": not findings,
        "pilotExecutable": not findings and gate_open and not blockers,
        "pilotComplete": not findings and status == "terminal",
        "invocationCount": len(invocations),
        "findings": findings,
        "externalBlockers": external_blockers,
    }


def _objects_by_id(
    value: Any, label: str, add: Any
) -> dict[str, dict[str, Any]]:
    return _objects_by_key(value, "id", label, add)


def _objects_by_key(
    value: Any, key: str, label: str, add: Any
) -> dict[str, dict[str, Any]]:
    result: dict[str, dict[str, Any]] = {}
    if not isinstance(value, list):
        add("invalid_collection", f"{label} must be an array")
        return result
    for index, item in enumerate(value):
        if not isinstance(item, dict) or not isinstance(item.get(key), str):
            add("invalid_collection_item", f"{label}[{index}] requires {key}")
            continue
        identifier = item[key]
        if identifier in result:
            add("duplicate_collection_item", f"duplicate {label} {key}: {identifier}")
        result[identifier] = item
    return result


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("record")
    parser.add_argument(
        "--hook-set",
        default="artifacts/agent-loop/operation/github-issue-planning/hooks/github-work-item-hook-set.json",
    )
    parser.add_argument("--project-root", default=".")
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()
    try:
        result = report(
            load_json(args.record),
            load_json(args.hook_set),
            Path(args.project_root).resolve(),
        )
    except (OSError, ValueError, json.JSONDecodeError) as error:
        print(json.dumps({"status": "error", "error": str(error)}))
        return 2
    print(json.dumps(result, ensure_ascii=False, indent=2, sort_keys=True))
    return 0 if result["acceptedAsEvidence"] or not args.strict else 1


if __name__ == "__main__":
    raise SystemExit(main())
