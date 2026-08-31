#!/usr/bin/env python3
"""Validate provider-neutral harness PreHook/PostHook bindings."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any


BOUNDARIES = {
    "context_composition",
    "provider_mutation",
    "execution_activation",
    "tool_invocation",
    "validation",
    "integration",
    "phase_transition",
    "session_close",
}
OUTCOMES = {"continue", "hold", "stop", "request_hitl", "record_only"}
FAILURE_POLICIES = {"continue_with_warning", "hold", "stop"}
AUTHORITY_MODES = {"report_only", "advisory", "enforced"}
EXECUTION_MODES = {"synchronous", "asynchronous"}
SIDE_EFFECT_POLICIES = {"none", "bounded_declared"}


def load_document(path: str) -> dict[str, Any]:
    with Path(path).open(encoding="utf-8") as handle:
        value = json.load(handle)
    if not isinstance(value, dict):
        raise ValueError("hook set must be a JSON object")
    return value


def report(document: dict[str, Any], project_root: Path) -> dict[str, Any]:
    findings: list[dict[str, str]] = []

    def add(identifier: str, reason: str) -> None:
        findings.append({"id": identifier, "reason": reason})

    for field in (
        "schemaVersion",
        "hookSetId",
        "owner",
        "projectRef",
        "contractRef",
        "status",
        "defaultFailurePolicy",
        "bindings",
    ):
        if document.get(field) in (None, "", []):
            add("missing_hook_set_field", f"missing required field: {field}")

    if document.get("schemaVersion") != "harness-hook-set/v1":
        add("unknown_schema_version", "schemaVersion must be harness-hook-set/v1")

    status = document.get("status")
    if status not in {"report_only", "enforced"}:
        add("invalid_hook_set_status", "status must be report_only or enforced")
    if document.get("defaultFailurePolicy") not in FAILURE_POLICIES:
        add("invalid_default_failure_policy", "defaultFailurePolicy is not supported")
    if status == "enforced":
        for field in ("promotionDecisionRef", "authorityRef", "rollbackRef"):
            if not document.get(field):
                add("missing_enforcement_evidence", f"enforced hook set requires {field}")

    for ref_field in ("projectRef", "contractRef"):
        ref = document.get(ref_field)
        if isinstance(ref, str) and not _is_external_or_symbolic(ref):
            if not (project_root / ref).exists():
                add("missing_local_ref", f"{ref_field} does not exist: {ref}")

    bindings = document.get("bindings")
    if not isinstance(bindings, list):
        add("invalid_bindings", "bindings must be an array")
        bindings = []

    ids: dict[str, dict[str, Any]] = {}
    orders: set[tuple[str, str, int]] = set()
    timings: set[str] = set()
    for index, binding in enumerate(bindings):
        if not isinstance(binding, dict):
            add("invalid_binding", f"binding {index} must be an object")
            continue
        identifier = binding.get("id")
        if not isinstance(identifier, str) or not identifier:
            add("missing_binding_field", f"binding {index} missing id")
            continue
        if identifier in ids:
            add("duplicate_binding_id", f"duplicate binding id: {identifier}")
        ids[identifier] = binding

        required = (
            "timing",
            "boundary",
            "trigger",
            "hookRef",
            "owner",
            "authorityMode",
            "executionMode",
            "order",
            "inputContractRefs",
            "outputContract",
            "allowedOutcomes",
            "failurePolicy",
            "timeoutSeconds",
            "sideEffectPolicy",
            "idempotencyKeyFields",
            "receiptType",
        )
        for field in required:
            if binding.get(field) in (None, "", []):
                add("missing_binding_field", f"{identifier} missing {field}")

        timing = binding.get("timing")
        boundary = binding.get("boundary")
        if timing not in {"pre", "post"}:
            add("invalid_timing", f"{identifier} timing must be pre or post")
        else:
            timings.add(timing)
        if boundary not in BOUNDARIES:
            add("invalid_boundary", f"{identifier} boundary is not supported")
        order = binding.get("order")
        if not isinstance(order, int) or order < 0:
            add("invalid_order", f"{identifier} order must be a non-negative integer")
        elif timing in {"pre", "post"} and boundary in BOUNDARIES:
            order_key = (timing, boundary, order)
            if order_key in orders:
                add("duplicate_order", f"duplicate order in {timing}/{boundary}: {order}")
            orders.add(order_key)

        outcomes = binding.get("allowedOutcomes")
        if not isinstance(outcomes, list) or not outcomes or any(o not in OUTCOMES for o in outcomes):
            add("invalid_outcomes", f"{identifier} has invalid allowedOutcomes")
        if binding.get("failurePolicy") not in FAILURE_POLICIES:
            add("invalid_failure_policy", f"{identifier} has invalid failurePolicy")
        if binding.get("authorityMode") not in AUTHORITY_MODES:
            add("invalid_authority_mode", f"{identifier} has invalid authorityMode")
        if binding.get("executionMode") not in EXECUTION_MODES:
            add("invalid_execution_mode", f"{identifier} has invalid executionMode")
        if binding.get("sideEffectPolicy") not in SIDE_EFFECT_POLICIES:
            add("invalid_side_effect_policy", f"{identifier} has invalid sideEffectPolicy")
        timeout = binding.get("timeoutSeconds")
        if not isinstance(timeout, int) or not 1 <= timeout <= 600:
            add("invalid_timeout", f"{identifier} timeoutSeconds must be 1..600")

        if status == "report_only":
            if binding.get("authorityMode") != "report_only":
                add("report_only_authority_drift", f"{identifier} must remain report_only")
            if binding.get("sideEffectPolicy") != "none":
                add("report_only_side_effect", f"{identifier} cannot declare side effects")

        for text_field in ("trigger", "hookRef", "owner", "outputContract", "receiptType"):
            value = binding.get(text_field)
            if not isinstance(value, str) or not value.strip():
                add("invalid_binding_text", f"{identifier} {text_field} must be a string")
        if binding.get("receiptType") != "harness-hook-receipt/v1":
            add("invalid_receipt_type", f"{identifier} must use harness-hook-receipt/v1")

        hook_ref = binding.get("hookRef")
        if isinstance(hook_ref, str) and not _is_external_or_symbolic(hook_ref):
            if not (project_root / hook_ref).exists():
                add("missing_local_ref", f"{identifier} hookRef does not exist: {hook_ref}")

        output = str(binding.get("outputContract", "")).lower()
        if timing == "pre" and "rollback" in output:
            add("prehook_rollback_claim", f"{identifier} PreHook cannot claim rollback")
        if timing == "post" and any(token in output for token in ("prevent", "rewrite_input")):
            add("posthook_prevention_claim", f"{identifier} PostHook cannot prevent or rewrite input")

        for list_field in ("inputContractRefs", "idempotencyKeyFields"):
            value = binding.get(list_field)
            if not isinstance(value, list) or not value or any(not isinstance(v, str) or not v for v in value):
                add("invalid_binding_list", f"{identifier} {list_field} must contain strings")
            elif len(value) != len(set(value)):
                add("duplicate_binding_list_value", f"{identifier} {list_field} must be unique")

    if timings != {"pre", "post"}:
        add("missing_timing_role", "hook set must contain at least one PreHook and one PostHook")

    for identifier, binding in ids.items():
        pair_ref = binding.get("pairRef")
        if not pair_ref:
            continue
        if not isinstance(pair_ref, str):
            add("invalid_pair", f"{identifier} pairRef must be a string")
            continue
        pair = ids.get(pair_ref)
        if pair is None:
            add("missing_pair", f"{identifier} pairRef does not exist: {pair_ref}")
            continue
        if pair.get("pairRef") != identifier:
            add("asymmetric_pair", f"{identifier} and {pair_ref} must pair symmetrically")
        if pair.get("timing") == binding.get("timing"):
            add("same_timing_pair", f"{identifier} pair must use opposite timing")
        if pair.get("boundary") != binding.get("boundary"):
            add("cross_boundary_pair", f"{identifier} pair must use the same boundary")

    return {
        "schemaVersion": "harness-hook-set-report/v1",
        "status": "report_only",
        "hookSetId": document.get("hookSetId"),
        "bindingCount": len(bindings),
        "findings": findings,
        "acceptedAsEvidence": not findings,
    }


def _is_external_or_symbolic(ref: str) -> bool:
    return ref.startswith(("http://", "https://", "urn:", "decision:", "receipt:"))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("hook_set")
    parser.add_argument("--project-root", default=".")
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()
    try:
        result = report(load_document(args.hook_set), Path(args.project_root).resolve())
    except (OSError, ValueError, json.JSONDecodeError) as error:
        print(json.dumps({"status": "error", "error": str(error)}), file=sys.stderr)
        return 2
    print(json.dumps(result, ensure_ascii=False, indent=2, sort_keys=True))
    return 0 if result["acceptedAsEvidence"] or not args.strict else 1


if __name__ == "__main__":
    raise SystemExit(main())
