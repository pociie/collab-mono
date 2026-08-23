#!/usr/bin/env python3
"""Deterministic, report-only validation for runtime parity observations."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path
from typing import Any

KIND = "runtime-parity-observation/v1"
CONTRACT_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CATALOG = CONTRACT_ROOT / "vocabularies/operational-metric-catalog.json"
DEFAULT_DOMAIN_CATALOG = (
    CONTRACT_ROOT.parent
    / "architecture-domain-research-contract/vocabularies/architecture-domain-catalog.json"
)
REPO_ROOT = CONTRACT_ROOT.parents[3]
DIGEST = re.compile(r"^sha256:[a-f0-9]{64}$")
GIT_OBJECT = re.compile(r"^[a-f0-9]{40}$")
MODES = (
    "communication",
    "single_task",
    "iteration",
    "parallel_execution",
    "complex_task",
    "long_time_orchestration",
)
DOMAINS = (
    "architecture_language_and_boundaries",
    "knowledge_context_and_evidence",
    "routing_and_pattern_selection",
    "workflow_loop_and_dynamic_composition",
    "agent_responsibility_and_instruction_quality",
    "authority_admission_and_assurance",
    "runtime_capability_tools_and_environment",
    "work_coordination_and_phase_control",
    "execution_handoff_synthesis_and_review",
    "runtime_state_lifecycle_and_recovery",
    "worktree_source_control_and_delivery",
    "artifact_memory_privacy_and_retention",
    "quality_gates_evaluation_and_promotion",
    "observability_feedback_and_improvement",
)
EDGES = (
    ("architecture_language_and_boundaries", "constrains", "knowledge_context_and_evidence"),
    ("knowledge_context_and_evidence", "informs", "routing_and_pattern_selection"),
    ("routing_and_pattern_selection", "selects_candidate", "workflow_loop_and_dynamic_composition"),
    ("workflow_loop_and_dynamic_composition", "binds", "agent_responsibility_and_instruction_quality"),
    ("authority_admission_and_assurance", "gates", "runtime_capability_tools_and_environment"),
    ("work_coordination_and_phase_control", "orders", "execution_handoff_synthesis_and_review"),
    ("runtime_capability_tools_and_environment", "enables", "execution_handoff_synthesis_and_review"),
    ("execution_handoff_synthesis_and_review", "produces_evidence", "runtime_state_lifecycle_and_recovery"),
    ("worktree_source_control_and_delivery", "isolates", "execution_handoff_synthesis_and_review"),
    ("artifact_memory_privacy_and_retention", "constrains", "knowledge_context_and_evidence"),
    ("quality_gates_evaluation_and_promotion", "validates", "workflow_loop_and_dynamic_composition"),
    ("runtime_state_lifecycle_and_recovery", "observed_by", "observability_feedback_and_improvement"),
    ("observability_feedback_and_improvement", "feeds", "quality_gates_evaluation_and_promotion"),
)
JOINS = (
    "assessment_mode",
    "mode_context",
    "context_rule_materialization",
    "rule_effective_route",
    "effective_route_provider_write",
    "provider_write_readback",
    "provider_readback_output",
    "output_validation",
    "validation_acceptance",
    "acceptance_handoff",
    "handoff_delivery",
    "delivery_settlement",
)
LIVE_FACTS = {
    "real_ingress": "real_ingress_unavailable",
    "agent_runtime": "agent_runtime_unavailable",
    "chat_gateway": "chat_gateway_unavailable",
    "provider_write": "provider_write_unavailable",
    "provider_readback": "provider_readback_unavailable",
    "runtime_ledger": "runtime_ledger_unavailable",
    "effective_route": "effective_route_unavailable",
    "adjacent_plan_state": "adjacent_plan_state_unavailable",
    "runtime_hold_disposition": "runtime_hold_disposition_unavailable",
}
COMPOSED_KINDS = {
    "phase_55_tool_qualification",
    "workflow_pattern_observation",
    "operational_observation",
    "architecture_domain_catalog",
}
PARITY_RESULTS = {"exact", "mismatch", "unavailable"}
JOIN_RESULTS = {"exact", "partial", "missing", "unavailable"}
FAILURE_CODES = {
    "attribute_budget_overflow",
    "attribute_value_budget_overflow",
    "series_budget_overflow",
    "dropped_critical_join",
}
REQUIRED_TOP_LEVEL = {
    "kind",
    "observationId",
    "observedAt",
    "scope",
    "bindings",
    "composedEvidence",
    "modeRequirements",
    "domainParity",
    "edgeParity",
    "joinInventory",
    "attribution",
    "liveFacts",
    "providerEvidence",
    "metricObservations",
    "dataQualityFailures",
    "comparableLoad",
    "limitations",
    "stopFindings",
    "handoffRefs",
    "privacy",
    "authorityEffect",
}
PRIVACY_EXCLUSIONS = {
    "prompt_bodies",
    "transcripts",
    "private_reasoning",
    "credentials",
    "secrets",
    "source_contents",
    "runtime_handles",
}
SENSITIVE_KEYS = {
    "chainofthought",
    "credential",
    "email",
    "environmentdump",
    "hiddenreasoning",
    "privatedeliberation",
    "promptbody",
    "rawprompt",
    "secret",
    "sourcecontent",
    "terminalhandle",
    "terminaltranscript",
    "tokenvalue",
    "transcript",
}
HIGH_CARDINALITY_VALUE = re.compile(
    r"(?:^|[-_:/.])(run|task|dispatch|worktree|commit|candidate|output|receipt|user|worker|branch|transcript)(?:[-_:/.]|$)",
    re.IGNORECASE,
)


def add(findings: list[tuple[str, str, str]], code: str, message: str) -> None:
    findings.append(("issue", code, message))


def normalized_key(value: str) -> str:
    return re.sub(r"[^a-z]", "", value.lower())


def parse_time(value: Any) -> datetime | None:
    if not isinstance(value, str):
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None


def object_list(value: Any) -> list[dict[str, Any]]:
    return [item for item in value if isinstance(item, dict)] if isinstance(value, list) else []


def check_digest_refs(findings: list[tuple[str, str, str]], values: Any, pointer: str) -> None:
    if not isinstance(values, list):
        add(findings, "opaque_ref_required", f"{pointer} must be an array of content-free sha256 refs")
        return
    for index, value in enumerate(values):
        if not isinstance(value, str) or not DIGEST.fullmatch(value):
            add(findings, "opaque_ref_required", f"{pointer}[{index}] must be a content-free sha256 ref")


def check_file_binding(
    findings: list[tuple[str, str, str]], ref: Any, digest: Any, pointer: str
) -> None:
    if not isinstance(ref, str) or ref.startswith("/") or ".." in Path(ref).parts:
        add(findings, "binding_ref", f"{pointer}.ref must be a repository-relative path")
        return
    path = REPO_ROOT / ref
    if not path.is_file():
        add(findings, "binding_ref", f"{pointer}.ref does not resolve to a file")
        return
    actual = "sha256:" + hashlib.sha256(path.read_bytes()).hexdigest()
    declared = None
    if path.suffix == ".json":
        try:
            content = json.loads(path.read_text(encoding="utf-8"))
            integrity = content.get("integrity") if isinstance(content, dict) else None
            declared = integrity.get("digest") if isinstance(integrity, dict) else None
        except (OSError, json.JSONDecodeError):
            declared = None
    if digest not in {actual, declared}:
        add(findings, "binding_digest_mismatch", f"{pointer}.digest does not match its referenced file")


def sensitive_pointers(value: Any, pointer: str = "$") -> list[str]:
    found: list[str] = []
    if isinstance(value, dict):
        for key, child in value.items():
            if normalized_key(str(key)) in SENSITIVE_KEYS:
                found.append(f"{pointer}.{key}")
            found.extend(sensitive_pointers(child, f"{pointer}.{key}"))
    elif isinstance(value, list):
        for index, child in enumerate(value):
            found.extend(sensitive_pointers(child, f"{pointer}[{index}]"))
    return found


def exact_members(
    findings: list[tuple[str, str, str]],
    actual: list[Any],
    expected: tuple[Any, ...] | set[Any],
    code: str,
    label: str,
) -> None:
    counts = Counter(actual)
    expected_set = set(expected)
    if len(actual) != len(expected_set) or set(actual) != expected_set or any(count != 1 for count in counts.values()):
        add(findings, code, f"{label} must contain exactly one row for each required member")


def check_catalog(catalog: dict[str, Any], findings: list[tuple[str, str, str]]) -> None:
    if catalog.get("kind") != "operational-metric-catalog/v1":
        add(findings, "metric_catalog", "metric catalog kind must be operational-metric-catalog/v1")
    policy = catalog.get("dimensionPolicy") if isinstance(catalog.get("dimensionPolicy"), dict) else {}
    allowed = set(policy.get("allowed", []))
    forbidden = set(policy.get("forbidden", []))
    closed = policy.get("closedValues") if isinstance(policy.get("closedValues"), dict) else {}
    if policy.get("maxDimensionsPerObservation") != 6:
        add(findings, "metric_catalog", "metric catalog attribute maximum must be six")
    if policy.get("maxValuesPerDimension") != 16:
        add(findings, "metric_catalog", "metric catalog value maximum must be 16")
    if policy.get("maxSeriesPerWorkloadCell") != 256:
        add(findings, "metric_catalog", "metric catalog series maximum must be 256")
    if allowed.intersection(forbidden) or set(closed) != allowed:
        add(findings, "metric_catalog", "metric attribute names require disjoint closed vocabularies")
    for name, values in closed.items():
        if (
            not isinstance(values, list)
            or not values
            or len(values) > 16
            or not all(isinstance(value, str) for value in values)
            or len(set(values)) != len(values)
        ):
            add(findings, "metric_catalog", f"metric attribute {name} must catalog 1..16 unique values")


def check_domain_catalog(
    domain_catalog: dict[str, Any], findings: list[tuple[str, str, str]]
) -> None:
    catalog_domains = [item.get("id") for item in object_list(domain_catalog.get("domains"))]
    catalog_edges = [
        (item.get("from"), item.get("relation"), item.get("to"))
        for item in object_list(domain_catalog.get("crossDomainEdges"))
    ]
    exact_members(findings, catalog_domains, DOMAINS, "source_domain_catalog", "architecture catalog domains")
    exact_members(findings, catalog_edges, EDGES, "source_edge_catalog", "architecture catalog edges")


def check(packet: dict[str, Any], catalog: dict[str, Any], domain_catalog: dict[str, Any]) -> list[tuple[str, str, str]]:
    findings: list[tuple[str, str, str]] = []
    check_catalog(catalog, findings)
    check_domain_catalog(domain_catalog, findings)

    missing_top_level = sorted(REQUIRED_TOP_LEVEL - set(packet))
    if missing_top_level:
        add(findings, "schema_required", f"missing required top-level fields: {missing_top_level}")

    if packet.get("kind") != KIND:
        add(findings, "kind", f"kind must be {KIND}")
    if packet.get("authorityEffect") != "none":
        add(findings, "authority_effect", "authorityEffect must be none")
    scope = packet.get("scope") if isinstance(packet.get("scope"), dict) else {}
    if scope.get("phaseRevision") != 3:
        add(findings, "phase_revision", "scope.phaseRevision must be 3")
    window = scope.get("observationWindow") if isinstance(scope.get("observationWindow"), dict) else {}
    started_at = parse_time(window.get("startedAt"))
    ended_at = parse_time(window.get("endedAt"))
    observed_at = parse_time(packet.get("observedAt"))
    if not started_at or not ended_at or not observed_at or not (started_at <= ended_at <= observed_at):
        add(findings, "observation_window", "observation window must satisfy startedAt <= endedAt <= observedAt")
    for field in ("objectiveRevision", "workloadFingerprint"):
        if not isinstance(scope.get(field), str) or not DIGEST.fullmatch(scope[field]):
            add(findings, "opaque_ref_required", f"scope.{field} must be a content-free sha256 ref")

    bindings = packet.get("bindings") if isinstance(packet.get("bindings"), dict) else {}
    for field in (
        "schemaDigest",
        "metricCatalogDigest",
        "architectureDomainCatalogDigest",
        "sourcePlanDigest",
        "candidateDocumentDigest",
    ):
        if not isinstance(bindings.get(field), str) or not DIGEST.fullmatch(bindings[field]):
            add(findings, "binding_digest", f"bindings.{field} must be sha256")
    for field in ("candidateCommit", "candidateTree"):
        if not isinstance(bindings.get(field), str) or not GIT_OBJECT.fullmatch(bindings[field]):
            add(findings, "binding_git_object", f"bindings.{field} must be a 40-character git object")
    for ref_field, digest_field in (
        ("schemaRef", "schemaDigest"),
        ("metricCatalogRef", "metricCatalogDigest"),
        ("architectureDomainCatalogRef", "architectureDomainCatalogDigest"),
        ("sourcePlanRef", "sourcePlanDigest"),
    ):
        check_file_binding(
            findings,
            bindings.get(ref_field),
            bindings.get(digest_field),
            f"bindings.{ref_field}",
        )

    composed = object_list(packet.get("composedEvidence"))
    exact_members(
        findings,
        [item.get("kind") for item in composed],
        COMPOSED_KINDS,
        "composition_completeness",
        "composed evidence kinds",
    )
    for index, item in enumerate(composed):
        if not isinstance(item.get("digest"), str) or not DIGEST.fullmatch(item["digest"]):
            add(findings, "composition_digest", f"composedEvidence[{index}].digest must be sha256")
        check_file_binding(
            findings,
            item.get("ref"),
            item.get("digest"),
            f"composedEvidence[{index}]",
        )

    modes = object_list(packet.get("modeRequirements"))
    exact_members(findings, [item.get("modeId") for item in modes], MODES, "mode_completeness", "mode rows")
    for index, row in enumerate(modes):
        if row.get("result") not in PARITY_RESULTS:
            add(findings, "mode_result", f"modeRequirements[{index}] has invalid result")
        check_digest_refs(findings, row.get("evidenceRefs"), f"modeRequirements[{index}].evidenceRefs")

    domains = object_list(packet.get("domainParity"))
    exact_members(findings, [item.get("domainId") for item in domains], DOMAINS, "domain_completeness", "domain rows")
    for index, row in enumerate(domains):
        result = row.get("result")
        if result not in PARITY_RESULTS:
            add(findings, "domain_result", f"domainParity[{index}] has invalid result")
        for field in ("providedContractRefs", "consumedContractRefs", "evidenceRefs"):
            check_digest_refs(findings, row.get(field), f"domainParity[{index}].{field}")
        observation_fields = (
            "observedConsumer",
            "applicationDecisionRef",
            "outputRef",
            "validationRef",
            "acceptanceRef",
        )
        if result == "exact" and any(not row.get(field) for field in observation_fields):
            add(findings, "domain_exact_chain", f"domainParity[{index}] exact result requires the full consumer-to-acceptance chain")
        if result == "unavailable" and all(row.get(field) for field in observation_fields):
            add(findings, "domain_unavailable", f"domainParity[{index}] unavailable result must retain an unavailable field")

    edges = object_list(packet.get("edgeParity"))
    actual_edges = [(item.get("from"), item.get("relation"), item.get("to")) for item in edges]
    exact_members(findings, actual_edges, EDGES, "edge_completeness", "edge rows")
    for index, row in enumerate(edges):
        result = row.get("result")
        if result not in PARITY_RESULTS:
            add(findings, "edge_result", f"edgeParity[{index}] has invalid result")
        for field in ("providedContractRefs", "consumedContractRefs", "evidenceRefs"):
            check_digest_refs(findings, row.get(field), f"edgeParity[{index}].{field}")
        missing = row.get("missingJoins") if isinstance(row.get("missingJoins"), list) else []
        if result == "exact" and (not row.get("translationOwner") or not row.get("adapterRevision") or missing):
            add(findings, "edge_exact_chain", f"edgeParity[{index}] exact result requires owner, adapter revision, and no missing joins")
        if (not row.get("translationOwner") or not row.get("adapterRevision")) and result != "unavailable":
            add(findings, "edge_unavailable", f"edgeParity[{index}] missing owner or adapter revision must be unavailable")

    joins = object_list(packet.get("joinInventory"))
    exact_members(findings, [item.get("joinId") for item in joins], JOINS, "join_completeness", "join rows")
    weak_critical = False
    for index, row in enumerate(joins):
        result = row.get("result")
        if result not in JOIN_RESULTS:
            add(findings, "join_result", f"joinInventory[{index}] has invalid result")
        required = row.get("required") if isinstance(row.get("required"), list) else []
        observed = row.get("observed") if isinstance(row.get("observed"), list) else []
        missing = row.get("missing") if isinstance(row.get("missing"), list) else []
        if not required:
            add(findings, "join_inventory", f"joinInventory[{index}].required must not be empty")
        if result == "exact" and (missing or set(observed) != set(required)):
            add(findings, "join_inventory", f"joinInventory[{index}] exact result must observe every required join")
        if result in {"partial", "missing", "unavailable"} and not missing:
            add(findings, "join_inventory", f"joinInventory[{index}] weak result must name missing joins")
        if row.get("critical") is True and result != "exact":
            weak_critical = True
        check_digest_refs(findings, row.get("evidenceRefs"), f"joinInventory[{index}].evidenceRefs")

    attribution = packet.get("attribution") if isinstance(packet.get("attribution"), dict) else {}
    for name in ("causal", "acceptedOutcome", "efficiency"):
        item = attribution.get(name) if isinstance(attribution.get(name), dict) else {}
        if item.get("result") not in {"available", "unavailable"}:
            add(findings, "attribution_result", f"attribution.{name}.result is invalid")
        check_digest_refs(findings, item.get("evidenceRefs"), f"attribution.{name}.evidenceRefs")
        if weak_critical and item.get("result") != "unavailable":
            add(findings, "critical_join_attribution", f"attribution.{name} must be unavailable after a weak critical join")

    live_facts = object_list(packet.get("liveFacts"))
    exact_members(findings, [item.get("surface") for item in live_facts], set(LIVE_FACTS), "live_fact_completeness", "live fact rows")
    for index, row in enumerate(live_facts):
        surface = row.get("surface")
        result = row.get("result")
        allowed_results = {"exact", LIVE_FACTS.get(surface)}
        if result not in allowed_results:
            add(findings, "live_fact_unavailable_type", f"liveFacts[{index}] requires exact or its typed unavailable result")
        check_digest_refs(findings, row.get("evidenceRefs"), f"liveFacts[{index}].evidenceRefs")

    provider = packet.get("providerEvidence") if isinstance(packet.get("providerEvidence"), dict) else {}
    provider_result = provider.get("result")
    if provider_result == "exact":
        digest_fields = (
            "adapterRevision",
            "stableEventIdentity",
            "writeRequestDigest",
            "writeReceiptRef",
            "writeReceiptDigest",
            "readbackRequestDigest",
            "readbackReceiptRef",
            "readbackReceiptDigest",
            "storedEventIdentity",
        )
        for field in digest_fields:
            if not isinstance(provider.get(field), str) or not DIGEST.fullmatch(provider[field]):
                add(findings, "provider_exact_chain", f"providerEvidence.{field} must be sha256 for an exact chain")
        if provider.get("stableEventIdentity") != provider.get("storedEventIdentity"):
            add(findings, "provider_readback_mismatch", "provider write and readback event identities must match")
        if provider.get("retryIdempotencyResult") != "exact":
            add(findings, "provider_readback_mismatch", "provider exact chain requires exact retry/idempotency")
    elif provider_result not in {"provider_write_unavailable", "provider_readback_unavailable"}:
        add(findings, "provider_unavailable_type", "provider evidence requires exact write/readback or a typed unavailable result")
    else:
        check_digest_refs(findings, provider.get("evidenceRefs"), "providerEvidence.evidenceRefs")

    policy = catalog.get("dimensionPolicy") if isinstance(catalog.get("dimensionPolicy"), dict) else {}
    allowed_attributes = set(policy.get("allowed", []))
    forbidden_attributes = set(policy.get("forbidden", []))
    closed_values = policy.get("closedValues") if isinstance(policy.get("closedValues"), dict) else {}
    metric_ids = {item.get("id") for item in object_list(catalog.get("metrics"))}
    series_by_cell: dict[str, set[str]] = defaultdict(set)
    values_by_cell_attribute: dict[tuple[str, str], set[str]] = defaultdict(set)
    failure_rows = object_list(packet.get("dataQualityFailures"))
    observed_failure_codes = {item.get("code") for item in failure_rows}
    for index, row in enumerate(failure_rows):
        check_digest_refs(
            findings,
            row.get("evidenceRefs"),
            f"dataQualityFailures[{index}].evidenceRefs",
        )
    for index, row in enumerate(object_list(packet.get("metricObservations"))):
        if row.get("metricId") not in metric_ids:
            add(findings, "metric_catalog", f"metricObservations[{index}] uses unknown metricId")
        cell = row.get("workloadCellRef")
        series = row.get("seriesRef")
        if not isinstance(cell, str) or not DIGEST.fullmatch(cell) or not isinstance(series, str) or not DIGEST.fullmatch(series):
            add(findings, "opaque_ref_required", f"metricObservations[{index}] workload and series refs must be sha256")
        else:
            series_by_cell[cell].add(series)
        attributes = row.get("attributes") if isinstance(row.get("attributes"), dict) else {}
        if len(attributes) > 6:
            add(findings, "attribute_budget_overflow", f"metricObservations[{index}] exceeds six attributes")
        for name, value in attributes.items():
            if name in forbidden_attributes or name not in allowed_attributes:
                add(findings, "high_cardinality_identity", f"metricObservations[{index}] uses forbidden or unknown attribute {name}")
            if not isinstance(value, str) or value not in closed_values.get(name, []):
                add(findings, "attribute_value_budget_overflow", f"metricObservations[{index}] uses uncataloged value for {name}")
            if isinstance(value, str) and (
                DIGEST.fullmatch(value)
                or GIT_OBJECT.fullmatch(value)
                or (value not in closed_values.get(name, []) and HIGH_CARDINALITY_VALUE.search(value))
            ):
                add(findings, "high_cardinality_identity", f"metricObservations[{index}] contains a high-cardinality identity value")
            if isinstance(cell, str) and isinstance(value, str):
                values_by_cell_attribute[(cell, name)].add(value)
        if row.get("quality") == "unavailable" and row.get("value") is not None:
            add(findings, "metric_unavailable_value", f"metricObservations[{index}] unavailable value must be null")
        check_digest_refs(findings, row.get("evidenceRefs"), f"metricObservations[{index}].evidenceRefs")
    if any(len(series) > 256 for series in series_by_cell.values()):
        add(findings, "series_budget_overflow", "a workload cell exceeds 256 distinct metric series")
    if any(len(values) > 16 for values in values_by_cell_attribute.values()):
        add(findings, "attribute_value_budget_overflow", "a workload cell attribute exceeds 16 distinct values")
    for code in observed_failure_codes - FAILURE_CODES:
        add(findings, "data_quality_failure_type", f"unknown data quality failure code: {code}")

    comparable = packet.get("comparableLoad") if isinstance(packet.get("comparableLoad"), dict) else {}
    baseline = comparable.get("baseline") if isinstance(comparable.get("baseline"), dict) else {}
    candidate = comparable.get("candidate") if isinstance(comparable.get("candidate"), dict) else {}
    comparable_fields = (
        "workloadFingerprint",
        "requestCount",
        "observationWindow",
        "samplingPolicyRef",
        "sourcePopulationRef",
    )
    is_comparable = all(baseline.get(field) == candidate.get(field) for field in comparable_fields)
    if comparable.get("comparisonResult") == "exact" and not is_comparable:
        add(findings, "comparable_load_mismatch", "exact comparable-load result requires identical workload population inputs")
    if not is_comparable and comparable.get("claim") != "unavailable":
        add(findings, "comparable_load_claim", "non-comparable workload cells cannot support a claim")
    required_load_fields = (
        "metricPayloadBytes",
        "traceEvidencePayloadBytes",
        "exporterCpuMs",
        "peakRssBytes",
        "writeLatencyMs",
        "readbackLatencyMs",
        "operatorQueryCount",
        "operatorQueryStepCount",
        "operatorQueryElapsedMs",
        "observedSeries",
        "attributeCount",
        "maximumValuesPerAttribute",
        "requiredJoinCount",
        "observedJoinCount",
        "missingJoinCount",
        "overflowCount",
        "droppedCriticalJoinCount",
    )
    for role, cell in (("baseline", baseline), ("candidate", candidate)):
        missing_fields = [field for field in required_load_fields if field not in cell]
        if missing_fields:
            add(findings, "comparable_load_payload", f"{role} is missing telemetry burden fields: {missing_fields}")
        for latency_name in ("writeLatencyMs", "readbackLatencyMs"):
            latency = cell.get(latency_name) if isinstance(cell.get(latency_name), dict) else {}
            if latency.get("result") == "exact":
                distribution = latency.get("distribution") if isinstance(latency.get("distribution"), dict) else {}
                values = [distribution.get(name) for name in ("minimum", "p50", "p95", "maximum")]
                if not all(isinstance(value, (int, float)) for value in values) or values != sorted(values):
                    add(findings, "comparable_load_payload", f"{role}.{latency_name} distribution is invalid")
            elif latency.get("result") not in {"provider_write_unavailable", "provider_readback_unavailable"}:
                add(findings, "comparable_load_payload", f"{role}.{latency_name} requires exact distribution or typed unavailable")
    dropped = "dropped_critical_join" in observed_failure_codes or candidate.get("droppedCriticalJoinCount", 0) > 0
    semantic_loss = any(candidate.get(field, 0) > 0 for field in ("missingJoinCount", "overflowCount", "droppedCriticalJoinCount"))
    if dropped:
        for name in ("causal", "acceptedOutcome", "efficiency"):
            if isinstance(attribution.get(name), dict) and attribution[name].get("result") != "unavailable":
                add(findings, "dropped_critical_join", f"attribution.{name} must be unavailable after dropped_critical_join")
    if semantic_loss and comparable.get("claim") != "unavailable":
        add(findings, "comparable_load_claim", "missing joins or overflow forbid a parity or improvement claim")

    privacy = packet.get("privacy") if isinstance(packet.get("privacy"), dict) else {}
    if privacy.get("containsSensitiveData") is not False:
        add(findings, "privacy", "privacy.containsSensitiveData must be false")
    if privacy.get("highCardinalityRefsExternalized") is not True:
        add(findings, "privacy", "privacy.highCardinalityRefsExternalized must be true")
    if set(privacy.get("excludedContent", [])) != PRIVACY_EXCLUSIONS:
        add(findings, "privacy", "privacy.excludedContent must enumerate every required exclusion")
    for pointer in sensitive_pointers(packet):
        add(findings, "privacy", f"forbidden sensitive field: {pointer}")
    return findings


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--catalog", type=Path, default=DEFAULT_CATALOG)
    parser.add_argument("--domain-catalog", type=Path, default=DEFAULT_DOMAIN_CATALOG)
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()
    try:
        packet = json.loads(args.input.read_text(encoding="utf-8"))
        catalog = json.loads(args.catalog.read_text(encoding="utf-8"))
        domain_catalog = json.loads(args.domain_catalog.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        print(json.dumps({"issues": [str(error)]}) if args.format == "json" else f"- issue: {error}")
        return 1
    findings = check(
        packet if isinstance(packet, dict) else {},
        catalog if isinstance(catalog, dict) else {},
        domain_catalog if isinstance(domain_catalog, dict) else {},
    )
    if args.format == "json":
        print(
            json.dumps(
                {
                    "findings": [
                        {"severity": severity, "code": code, "message": message}
                        for severity, code, message in findings
                    ]
                },
                indent=2,
            )
        )
    else:
        print("# Runtime Parity Observation Check")
        print("\n- ok" if not findings else "")
        for severity, code, message in findings:
            print(f"- {severity} [{code}]: {message}")
    issues = any(severity == "issue" for severity, _, _ in findings)
    warnings = any(severity == "warning" for severity, _, _ in findings)
    return 1 if issues or (args.strict and warnings) else 0


if __name__ == "__main__":
    raise SystemExit(main())
