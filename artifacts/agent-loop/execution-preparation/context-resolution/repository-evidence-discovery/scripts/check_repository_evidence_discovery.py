#!/usr/bin/env python3
"""Validate repository-evidence-discovery/v1 records."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path
from typing import Any


DIGEST = re.compile(r"^sha256:[a-f0-9]{64}$")
ID = re.compile(r"^[a-z][a-z0-9_.:/-]+$")
ABSOLUTE_PATH = re.compile(r"^(?:/|~|file:|[A-Za-z]:[\\/])")

CAPABILITY_CLASSES = {
    "owner_source_read",
    "file_inventory",
    "semantic_retrieval",
    "workspace_symbol",
    "definition",
    "references",
    "implementation",
    "call_hierarchy",
    "type_hierarchy",
    "structural_outline",
    "exact_literal_search",
    "source_range_read",
}
SYMBOL_NAVIGATION = {
    "workspace_symbol",
    "definition",
    "references",
    "implementation",
    "call_hierarchy",
    "type_hierarchy",
}
DIRECT_READS = {"owner_source_read"}
VERIFICATION = {"source_range_read"}
QUERY_FORMS = {"objective_question", "known_path", "known_symbol", "exact_literal", "none"}
MATCH_MODES = {"natural_language", "path", "symbol", "literal", "not_applicable"}
EXPECTED_OUTPUTS = {
    "candidate_sources",
    "candidate_symbols",
    "definitions",
    "reference_locations",
    "implementation_locations",
    "hierarchy_edges",
    "structural_outline",
    "literal_locations",
    "verified_source_range",
}
FAILURE_ACTIONS = {
    "continue_to_declared_fallback",
    "narrow_scope",
    "require_capability",
    "require_context",
    "hold_privacy",
    "stop",
}
FALLBACK_DISPOSITIONS = {
    "not_needed",
    "bounded_filesystem_discovery",
    "require_capability",
    "require_context",
    "privacy_hold",
}
STOP_CONDITIONS = {
    "scope_exhausted",
    "result_budget_exhausted",
    "round_budget_exhausted",
    "unchanged_failure_fingerprint",
    "required_capability_unavailable",
    "index_freshness_unknown",
    "privacy_unresolved",
    "source_revision_unresolved",
}


def canonical_digest(record: dict[str, Any]) -> str:
    candidate = json.loads(json.dumps(record))
    candidate.pop("digest", None)
    payload = json.dumps(candidate, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n"
    return "sha256:" + hashlib.sha256(payload.encode("utf-8")).hexdigest()


def unique_strings(value: Any, *, non_empty: bool = False) -> bool:
    return (
        isinstance(value, list)
        and (not non_empty or bool(value))
        and all(isinstance(item, str) and bool(item) for item in value)
        and len(value) == len(set(value))
    )


def scan_absolute_paths(value: Any, path: str = "$") -> list[str]:
    findings: list[str] = []
    if isinstance(value, str) and ABSOLUTE_PATH.search(value):
        findings.append(f"absolute_path_forbidden:{path}")
    elif isinstance(value, dict):
        for key, item in value.items():
            findings.extend(scan_absolute_paths(item, f"{path}.{key}"))
    elif isinstance(value, list):
        for index, item in enumerate(value):
            findings.extend(scan_absolute_paths(item, f"{path}[{index}]"))
    return findings


def check_record(record: dict[str, Any]) -> list[str]:
    findings = scan_absolute_paths(record)
    required = {
        "schema",
        "id",
        "revision",
        "lifecycleState",
        "request",
        "capabilities",
        "steps",
        "evidenceCandidates",
        "fallbackDisposition",
        "stopConditions",
        "limitations",
        "authorityEffect",
        "digest",
    }
    if set(record) != required:
        findings.append("record_shape")
    if record.get("schema") != "repository-evidence-discovery/v1":
        findings.append("schema")
    if not ID.fullmatch(str(record.get("id", ""))):
        findings.append("id")
    if not isinstance(record.get("revision"), int) or record.get("revision", 0) < 1:
        findings.append("revision")
    if record.get("lifecycleState") not in {"planned", "evidence_collected", "held", "not_required"}:
        findings.append("lifecycle_state")
    if record.get("authorityEffect") != "none":
        findings.append("authority_effect")
    if not DIGEST.fullmatch(str(record.get("digest", ""))):
        findings.append("digest_shape")
    elif record["digest"] != canonical_digest(record):
        findings.append("digest_mismatch")

    request = record.get("request")
    if not isinstance(request, dict):
        findings.append("request_shape")
        return sorted(set(findings))
    request_fields = {
        "objectiveRef",
        "objectiveRevision",
        "question",
        "intent",
        "knownPaths",
        "knownSymbols",
        "knownLiterals",
        "scope",
        "privacy",
    }
    if set(request) != request_fields:
        findings.append("request_shape")
    if not all(isinstance(request.get(field), str) and request[field] for field in ("objectiveRef", "objectiveRevision", "question")):
        findings.append("request_identity")
    intents = {
        "conceptual_discovery",
        "known_symbol_navigation",
        "relationship_trace",
        "structure_inspection",
        "exact_lookup",
    }
    intent = request.get("intent")
    if intent not in intents:
        findings.append("intent")
    for field in ("knownPaths", "knownSymbols", "knownLiterals"):
        if not unique_strings(request.get(field)):
            findings.append(f"{field}_shape")
    if intent in {"known_symbol_navigation", "relationship_trace"} and not request.get("knownSymbols"):
        findings.append("known_symbol_required")
    if intent == "structure_inspection" and not request.get("knownPaths"):
        findings.append("known_path_required")
    if intent == "exact_lookup" and not (request.get("knownPaths") or request.get("knownLiterals")):
        findings.append("exact_lookup_input_required")

    scope = request.get("scope")
    if not isinstance(scope, dict) or set(scope) != {
        "rootRefs", "includeKinds", "excludeRefs", "maxCandidates", "maxFiles", "maxRounds"
    }:
        findings.append("scope_shape")
    else:
        if not unique_strings(scope.get("rootRefs"), non_empty=True):
            findings.append("scope_roots")
        if not unique_strings(scope.get("includeKinds"), non_empty=True):
            findings.append("scope_include_kinds")
        if not unique_strings(scope.get("excludeRefs")):
            findings.append("scope_excludes")
        for field, lower, upper in (("maxCandidates", 1, 50), ("maxFiles", 1, 200), ("maxRounds", 1, 5)):
            value = scope.get(field)
            if not isinstance(value, int) or not lower <= value <= upper:
                findings.append(f"scope_{field}")

    privacy = request.get("privacy")
    if not isinstance(privacy, dict) or set(privacy) != {"classification", "externalTransmission", "decisionRef"}:
        findings.append("privacy_shape")
        external_transmission = "unresolved"
    else:
        external_transmission = privacy.get("externalTransmission")
        if privacy.get("classification") not in {"public", "internal", "confidential", "restricted"}:
            findings.append("privacy_classification")
        if external_transmission not in {"prohibited", "admitted", "not_required", "unresolved"}:
            findings.append("external_transmission")
        if not isinstance(privacy.get("decisionRef"), str) or not privacy["decisionRef"]:
            findings.append("privacy_decision_ref")

    capabilities = record.get("capabilities")
    if not isinstance(capabilities, list) or not capabilities:
        findings.append("capabilities_shape")
        capabilities = []
    capability_by_id: dict[str, dict[str, Any]] = {}
    available_classes: set[str] = set()
    for capability in capabilities:
        if not isinstance(capability, dict):
            findings.append("capability_shape")
            continue
        expected = {"id", "class", "status", "locality", "freshnessRef", "toolBindingRef", "limitations"}
        if set(capability) != expected:
            findings.append("capability_shape")
        capability_id = capability.get("id")
        if not ID.fullmatch(str(capability_id or "")):
            findings.append("capability_id")
            continue
        if capability_id in capability_by_id:
            findings.append("duplicate_capability_id")
        capability_by_id[capability_id] = capability
        capability_class = capability.get("class")
        if capability_class not in CAPABILITY_CLASSES:
            findings.append("capability_class")
        if capability.get("status") not in {"available", "degraded", "unavailable", "unknown"}:
            findings.append("capability_status")
        elif capability["status"] in {"available", "degraded"}:
            semantic_external_unadmitted = (
                capability_class == "semantic_retrieval"
                and capability.get("locality") in {"remote", "mixed"}
                and external_transmission != "admitted"
            )
            if not semantic_external_unadmitted:
                available_classes.add(str(capability_class))
        if capability.get("locality") not in {"local", "remote", "mixed", "unknown"}:
            findings.append("capability_locality")
        if not all(isinstance(capability.get(field), str) and capability[field] for field in ("freshnessRef", "toolBindingRef")):
            findings.append("capability_binding")
        if not unique_strings(capability.get("limitations")):
            findings.append("capability_limitations")

    steps = record.get("steps")
    if not isinstance(steps, list):
        findings.append("steps_shape")
        steps = []
    if record.get("lifecycleState") not in {"held", "not_required"} and not steps:
        findings.append("steps_required")
    step_by_id: dict[str, dict[str, Any]] = {}
    for step in steps:
        if not isinstance(step, dict):
            findings.append("step_shape")
            continue
        expected = {
            "id", "sequence", "capabilityRef", "capabilityClass", "queryForm", "matchMode",
            "query", "targetRefs", "maxResults", "dependsOn", "expectedOutput", "onFailure",
        }
        if set(step) != expected:
            findings.append("step_shape")
        step_id = step.get("id")
        if not ID.fullmatch(str(step_id or "")):
            findings.append("step_id")
            continue
        if step_id in step_by_id:
            findings.append("duplicate_step_id")
        step_by_id[step_id] = step
    sequences = [step.get("sequence") for step in steps if isinstance(step, dict)]
    if sequences != list(range(1, len(steps) + 1)):
        findings.append("step_sequence")

    known_literals = set(request.get("knownLiterals") or [])
    for step in steps:
        if not isinstance(step, dict) or step.get("id") not in step_by_id:
            continue
        capability = capability_by_id.get(str(step.get("capabilityRef")))
        if not capability:
            findings.append("step_capability_unresolved")
            continue
        if step.get("capabilityClass") != capability.get("class"):
            findings.append("step_capability_class_mismatch")
        if capability.get("status") not in {"available", "degraded"}:
            findings.append("step_capability_not_ready")
        if not unique_strings(step.get("targetRefs"), non_empty=True):
            findings.append("step_targets")
        if not unique_strings(step.get("dependsOn")):
            findings.append("step_dependencies")
        else:
            for dependency in step["dependsOn"]:
                predecessor = step_by_id.get(dependency)
                if not predecessor or predecessor.get("sequence", 0) >= step.get("sequence", 0):
                    findings.append("step_dependency_order")
        max_results = step.get("maxResults")
        max_candidates = scope.get("maxCandidates", 0) if isinstance(scope, dict) else 0
        if not isinstance(max_results, int) or max_results < 1 or max_results > max_candidates:
            findings.append("step_result_budget")
        capability_class = step.get("capabilityClass")
        query = step.get("query")
        if not isinstance(query, str):
            findings.append("step_query")
            query = ""
        if step.get("queryForm") not in QUERY_FORMS:
            findings.append("step_query_form")
        if step.get("matchMode") not in MATCH_MODES:
            findings.append("step_match_mode")
        if step.get("expectedOutput") not in EXPECTED_OUTPUTS:
            findings.append("step_expected_output")
        if step.get("onFailure") not in FAILURE_ACTIONS:
            findings.append("step_failure_action")
        if "|" in query:
            findings.append("broad_or_pattern_forbidden")
        if capability_class == "semantic_retrieval":
            if step.get("queryForm") != "objective_question" or step.get("matchMode") != "natural_language" or not query:
                findings.append("semantic_question_shape")
            if capability.get("locality") in {"remote", "mixed"} and external_transmission != "admitted":
                findings.append("semantic_external_transmission_not_admitted")
        if capability_class == "exact_literal_search":
            if step.get("queryForm") != "exact_literal" or step.get("matchMode") != "literal":
                findings.append("literal_search_shape")
            if query not in known_literals:
                findings.append("literal_not_declared")
        if capability_class in SYMBOL_NAVIGATION:
            if step.get("queryForm") != "known_symbol" or step.get("matchMode") != "symbol":
                findings.append("symbol_navigation_shape")
            if query not in set(request.get("knownSymbols") or []):
                findings.append("symbol_not_declared")

    discovery_steps = [
        step for step in steps
        if isinstance(step, dict) and step.get("capabilityClass") not in DIRECT_READS | VERIFICATION
    ]
    first_class = discovery_steps[0].get("capabilityClass") if discovery_steps else None
    if intent == "conceptual_discovery" and discovery_steps:
        if "semantic_retrieval" in available_classes and first_class != "semantic_retrieval":
            findings.append("conceptual_discovery_must_prefer_semantic")
        if "semantic_retrieval" not in available_classes and first_class not in {"file_inventory", "structural_outline"}:
            findings.append("conceptual_discovery_fallback_shape")
    if intent == "known_symbol_navigation" and first_class not in SYMBOL_NAVIGATION:
        findings.append("known_symbol_navigation_first_step")
    if intent == "relationship_trace" and first_class not in SYMBOL_NAVIGATION - {"workspace_symbol"}:
        findings.append("relationship_trace_first_step")
    if intent == "structure_inspection" and first_class != "structural_outline":
        findings.append("structure_inspection_first_step")
    if intent == "exact_lookup" and discovery_steps and first_class != "exact_literal_search":
        findings.append("exact_lookup_first_step")
    if intent == "conceptual_discovery" and sum(
        step.get("capabilityClass") == "exact_literal_search" for step in discovery_steps
    ) > 1:
        findings.append("speculative_literal_sequence_forbidden")

    candidates = record.get("evidenceCandidates")
    if not isinstance(candidates, list):
        findings.append("evidence_candidates_shape")
        candidates = []
    candidate_ids: set[str] = set()
    for candidate in candidates:
        if not isinstance(candidate, dict):
            findings.append("evidence_candidate_shape")
            continue
        expected = {
            "id", "stepRef", "sourceRef", "sourceRevisionRef", "rangeRef",
            "relevanceBasis", "verification", "disposition",
        }
        if set(candidate) != expected:
            findings.append("evidence_candidate_shape")
        candidate_id = candidate.get("id")
        if not ID.fullmatch(str(candidate_id or "")):
            findings.append("evidence_candidate_id")
        elif candidate_id in candidate_ids:
            findings.append("duplicate_evidence_candidate_id")
        else:
            candidate_ids.add(candidate_id)
        if candidate.get("stepRef") not in step_by_id:
            findings.append("evidence_step_unresolved")
        if candidate.get("verification") == "verified":
            if candidate.get("disposition") != "selected":
                findings.append("verified_candidate_must_be_selected")
            if not candidate.get("sourceRevisionRef") or not candidate.get("rangeRef"):
                findings.append("verified_candidate_requires_revision_and_range")
    if record.get("lifecycleState") == "evidence_collected" and not any(
        candidate.get("verification") == "verified" for candidate in candidates if isinstance(candidate, dict)
    ):
        findings.append("evidence_collected_requires_verified_candidate")

    if record.get("fallbackDisposition") not in FALLBACK_DISPOSITIONS:
        findings.append("fallback_disposition")
    if not unique_strings(record.get("stopConditions"), non_empty=True):
        findings.append("stop_conditions")
    elif not set(record["stopConditions"]).issubset(STOP_CONDITIONS):
        findings.append("stop_condition_value")
    if not unique_strings(record.get("limitations"), non_empty=True):
        findings.append("limitations")
    return sorted(set(findings))


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("record", type=Path)
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    record = json.loads(args.record.read_text(encoding="utf-8"))
    findings = check_record(record)
    if args.json:
        print(json.dumps({"valid": not findings, "findings": findings}, indent=2))
    elif findings:
        for finding in findings:
            print(f"ERROR {finding}")
    else:
        print("OK repository-evidence-discovery/v1")
    return 1 if findings else 0


if __name__ == "__main__":
    sys.exit(main())
