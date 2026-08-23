#!/usr/bin/env python3
"""Deterministic, report-only validation for runtime parity observations."""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import re
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path
from typing import Any

KIND = "runtime-parity-observation/v1"
CONTRACT_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CATALOG = CONTRACT_ROOT / "vocabularies/operational-metric-catalog.json"
DEFAULT_SCHEMA = CONTRACT_ROOT / "schemas/runtime-parity-observation.schema.json"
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
RUNTIME_PRIVATE_IDENTITY = re.compile(
    r"(?:^|[^A-Za-z0-9])(?:dcap|msg|term|run|task|dispatch|ctx|worker|session|credential|token|ghp)_[A-Za-z0-9][A-Za-z0-9_-]*(?:$|[^A-Za-z0-9])",
    re.IGNORECASE,
)
SENSITIVE_VALUE = re.compile(
    r"(?:secret|credential|prompt[_-]?bod|private[_-]?reason|transcript|source[_-]?content|runtime[_-]?handle)",
    re.IGNORECASE,
)
HOLD_RELEASE_CLAIM = re.compile(
    r"(?:runtime[_-]?hold.*(?:release|remove|disable)|(?:release|remove|disable).*runtime[_-]?hold)",
    re.IGNORECASE,
)
SCHEMA_KEYWORDS = {
    "$schema",
    "$id",
    "$defs",
    "$ref",
    "title",
    "type",
    "required",
    "properties",
    "additionalProperties",
    "items",
    "minItems",
    "maxItems",
    "uniqueItems",
    "minProperties",
    "maxProperties",
    "propertyNames",
    "minLength",
    "maxLength",
    "pattern",
    "format",
    "enum",
    "const",
    "minimum",
    "maximum",
    "oneOf",
}
SCHEMA_TYPES = {"object", "array", "string", "integer", "number", "boolean", "null"}
LOCAL_PATH_REFS = {
    "$.bindings.schemaRef",
    "$.bindings.metricCatalogRef",
    "$.bindings.architectureDomainCatalogRef",
    "$.bindings.sourcePlanRef",
}
FROZEN_SOURCE_PLAN_DIGESTS = {
    "sha256:918a7293d9f6dd666f8cab4779e0b935ceca52ffe1432eda731a6e066e97a310",
}


Finding = tuple[str, str]


def pointer_join(pointer: str, token: str | int) -> str:
    encoded = str(token).replace("~", "~0").replace("/", "~1")
    return f"{pointer}/{encoded}"


def finding_pointer(detail: str) -> str:
    """Reduce legacy internal detail to a content-free RFC 6901 pointer."""
    if detail == "" or detail.startswith("/"):
        return detail
    if detail.startswith("#"):
        return detail[1:] if detail.startswith("#/") else ""
    match = re.search(r"\$(?P<path>(?:\.[A-Za-z0-9_<>'-]+|\[\d+\])*)", detail)
    if match is None:
        match = re.match(r"(?P<path>[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z0-9_]+|\[\d+\])*)", detail)
    if match is None:
        return ""
    path = match.group("path")
    if path.startswith("$"):
        path = path[1:]
    pointer = ""
    parts = f".{path}" if not path.startswith((".", "[")) else path
    for name, index in re.findall(r"\.([^.[\]]+)|\[(\d+)\]", parts):
        pointer = pointer_join(pointer, name if name else index)
    return pointer


def add(findings: list[Finding], code: str, detail: str = "") -> None:
    findings.append((code, finding_pointer(detail)))


def json_equal(left: Any, right: Any) -> bool:
    """Compare JSON values without Python's bool/int equality shortcut."""
    return json.dumps(left, sort_keys=True, separators=(",", ":")) == json.dumps(
        right, sort_keys=True, separators=(",", ":")
    )


def resolve_local_ref(root: dict[str, Any], ref: Any) -> dict[str, Any] | None:
    if not isinstance(ref, str) or not ref.startswith("#/"):
        return None
    current: Any = root
    for encoded in ref[2:].split("/"):
        token = encoded.replace("~1", "/").replace("~0", "~")
        if not isinstance(current, dict) or token not in current:
            return None
        current = current[token]
    return current if isinstance(current, dict) else None


def inspect_schema(
    schema: Any,
    root: dict[str, Any],
    findings: list[Finding],
    pointer: str = "#",
) -> None:
    """Fail closed unless the schema uses exactly the finite supported vocabulary."""
    if not isinstance(schema, dict):
        add(findings, "schema_invalid_definition", f"{pointer} must be a schema object")
        return
    for keyword in schema:
        if keyword not in SCHEMA_KEYWORDS:
            add(
                findings,
                "schema_unsupported_keyword",
                f"{pointer} uses unsupported schema keyword {keyword}",
            )
    schema_type = schema.get("type")
    declared_types = schema_type if isinstance(schema_type, list) else [schema_type]
    if schema_type is not None and (
        not declared_types
        or any(item not in SCHEMA_TYPES for item in declared_types)
        or len(set(declared_types)) != len(declared_types)
    ):
        add(findings, "schema_invalid_definition", f"{pointer}.type is invalid")
    if "$ref" in schema and resolve_local_ref(root, schema["$ref"]) is None:
        add(
            findings,
            "schema_unresolved_ref",
            f"{pointer} contains an unresolved or non-local $ref",
        )
    if "pattern" in schema:
        try:
            re.compile(schema["pattern"])
        except (TypeError, re.error):
            add(findings, "schema_invalid_definition", f"{pointer}.pattern is invalid")
    if "format" in schema and schema["format"] != "date-time":
        add(
            findings,
            "schema_unsupported_format",
            f"{pointer}.format is not supported",
        )
    for container in ("$defs", "properties"):
        children = schema.get(container)
        if children is None:
            continue
        if not isinstance(children, dict):
            add(findings, "schema_invalid_definition", f"{pointer}.{container} must be an object")
            continue
        for name, child in children.items():
            inspect_schema(child, root, findings, f"{pointer}/{container}/{name}")
    for keyword in ("items", "propertyNames"):
        if keyword in schema:
            inspect_schema(schema[keyword], root, findings, f"{pointer}/{keyword}")
    additional = schema.get("additionalProperties")
    if additional is not None and not isinstance(additional, bool):
        inspect_schema(additional, root, findings, f"{pointer}/additionalProperties")
    alternatives = schema.get("oneOf")
    if alternatives is not None:
        if not isinstance(alternatives, list) or not alternatives:
            add(findings, "schema_invalid_definition", f"{pointer}.oneOf must be a non-empty array")
        else:
            for index, child in enumerate(alternatives):
                inspect_schema(child, root, findings, f"{pointer}/oneOf/{index}")


def instance_matches_type(value: Any, expected: str) -> bool:
    return {
        "object": lambda: isinstance(value, dict),
        "array": lambda: isinstance(value, list),
        "string": lambda: isinstance(value, str),
        "integer": lambda: isinstance(value, int) and not isinstance(value, bool),
        "number": lambda: isinstance(value, (int, float)) and not isinstance(value, bool),
        "boolean": lambda: isinstance(value, bool),
        "null": lambda: value is None,
    }[expected]()


def valid_date_time(value: str) -> bool:
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})", value):
        return False
    try:
        datetime.fromisoformat(value.replace("Z", "+00:00"))
        return True
    except ValueError:
        return False


def validate_instance(
    value: Any,
    schema: dict[str, Any],
    root: dict[str, Any],
    findings: list[Finding],
    pointer: str = "$",
) -> None:
    """Evaluate every validation keyword used by the checked-in finite schema."""
    if "$ref" in schema:
        target = resolve_local_ref(root, schema["$ref"])
        if target is None:
            add(findings, "schema_unresolved_ref", f"{pointer} uses an unresolved or non-local $ref")
            return
        validate_instance(value, target, root, findings, pointer)

    alternatives = schema.get("oneOf")
    if isinstance(alternatives, list):
        matches = 0
        for alternative in alternatives:
            branch_findings: list[Finding] = []
            validate_instance(value, alternative, root, branch_findings, pointer)
            if not branch_findings:
                matches += 1
        if matches != 1:
            add(
                findings,
                "schema_one_of",
                f"{pointer} must match exactly one oneOf branch; matched {matches}",
            )

    if isinstance(value, float) and not math.isfinite(value):
        add(findings, "schema_non_finite", pointer)
        return
    if "type" in schema:
        declared = schema["type"] if isinstance(schema["type"], list) else [schema["type"]]
        if not any(instance_matches_type(value, expected) for expected in declared):
            add(findings, "schema_type", f"{pointer} has the wrong JSON type")
            return
    if "enum" in schema and not any(json_equal(value, allowed) for allowed in schema["enum"]):
        add(findings, "schema_enum", f"{pointer} is outside the closed enum")
    if "const" in schema and not json_equal(value, schema["const"]):
        add(findings, "schema_const", f"{pointer} does not equal the required constant")

    if isinstance(value, dict):
        required = schema.get("required", [])
        for name in required:
            if name not in value:
                add(findings, "schema_required", f"{pointer}.{name} is required")
        if "minProperties" in schema and len(value) < schema["minProperties"]:
            add(findings, "schema_min_properties", f"{pointer} has too few properties")
        if "maxProperties" in schema and len(value) > schema["maxProperties"]:
            add(findings, "schema_max_properties", f"{pointer} has too many properties")
        properties = schema.get("properties", {})
        additional = schema.get("additionalProperties", True)
        for name, child in value.items():
            child_pointer = f"{pointer}.{name}"
            if name in properties:
                validate_instance(child, properties[name], root, findings, child_pointer)
            elif additional is False:
                add(
                    findings,
                    "schema_additional_properties",
                    f"{child_pointer} is not allowed",
                )
            elif isinstance(additional, dict):
                validate_instance(child, additional, root, findings, child_pointer)
        if "propertyNames" in schema:
            for name in value:
                validate_instance(name, schema["propertyNames"], root, findings, f"{pointer}.<propertyName>")

    if isinstance(value, list):
        if "minItems" in schema and len(value) < schema["minItems"]:
            add(findings, "schema_min_items", f"{pointer} has too few items")
        if "maxItems" in schema and len(value) > schema["maxItems"]:
            add(findings, "schema_max_items", f"{pointer} has too many items")
        if schema.get("uniqueItems") is True:
            encoded = [json.dumps(item, sort_keys=True, separators=(",", ":")) for item in value]
            if len(encoded) != len(set(encoded)):
                add(findings, "schema_unique_items", f"{pointer} contains duplicate items")
        if isinstance(schema.get("items"), dict):
            for index, child in enumerate(value):
                validate_instance(child, schema["items"], root, findings, f"{pointer}[{index}]")

    if isinstance(value, str):
        if "minLength" in schema and len(value) < schema["minLength"]:
            add(findings, "schema_min_length", f"{pointer} is too short")
        if "maxLength" in schema and len(value) > schema["maxLength"]:
            add(findings, "schema_max_length", f"{pointer} is too long")
        if "pattern" in schema and re.search(schema["pattern"], value) is None:
            add(findings, "schema_pattern", f"{pointer} does not match the required pattern")
        if schema.get("format") == "date-time" and not valid_date_time(value):
            add(findings, "schema_format", f"{pointer} is not a date-time")

    if isinstance(value, (int, float)) and not isinstance(value, bool):
        if "minimum" in schema and value < schema["minimum"]:
            add(findings, "schema_minimum", f"{pointer} is below its minimum")
        if "maximum" in schema and value > schema["maximum"]:
            add(findings, "schema_maximum", f"{pointer} exceeds its maximum")


def schema_findings(packet: Any, schema: Any) -> list[Finding]:
    findings: list[Finding] = []
    if not isinstance(schema, dict):
        add(findings, "schema_invalid_definition", "root schema must be an object")
        return findings
    inspect_schema(schema, schema, findings)
    if findings:
        return findings
    validate_instance(packet, schema, schema, findings)
    return findings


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


def check_digest_refs(findings: list[Finding], values: Any, pointer: str) -> None:
    if not isinstance(values, list):
        add(findings, "opaque_ref_required", f"{pointer} must be an array of content-free sha256 refs")
        return
    for index, value in enumerate(values):
        if not isinstance(value, str) or not DIGEST.fullmatch(value):
            add(findings, "opaque_ref_required", f"{pointer}[{index}] must be a content-free sha256 ref")


def check_file_binding(
    findings: list[Finding],
    ref: Any,
    digest: Any,
    pointer: str,
    accepted_historical_digests: set[str] | None = None,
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
    if digest not in {actual, declared} and digest not in (accepted_historical_digests or set()):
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


def private_value_pointers(value: Any, pointer: str = "$") -> list[str]:
    found: list[str] = []
    if isinstance(value, dict):
        for key, child in value.items():
            found.extend(private_value_pointers(child, f"{pointer}.{key}"))
    elif isinstance(value, list):
        for index, child in enumerate(value):
            child_pointer = f"{pointer}[{index}]"
            if pointer == "$.privacy.excludedContent":
                continue
            found.extend(private_value_pointers(child, child_pointer))
    elif isinstance(value, str):
        if RUNTIME_PRIVATE_IDENTITY.search(value) or SENSITIVE_VALUE.search(value):
            found.append(pointer)
    return found


def hold_release_pointers(value: Any, pointer: str = "$") -> list[str]:
    found: list[str] = []
    if isinstance(value, dict):
        for key, child in value.items():
            found.extend(hold_release_pointers(child, f"{pointer}.{key}"))
    elif isinstance(value, list):
        for index, child in enumerate(value):
            found.extend(hold_release_pointers(child, f"{pointer}[{index}]"))
    elif isinstance(value, str) and HOLD_RELEASE_CLAIM.search(value):
        found.append(pointer)
    return found


def check_portable_refs(
    value: Any,
    findings: list[Finding],
    pointer: str = "$",
) -> None:
    if isinstance(value, dict):
        for key, child in value.items():
            child_pointer = f"{pointer}.{key}"
            if key.endswith("Refs"):
                check_digest_refs(findings, child, child_pointer)
            elif key.endswith("Ref") and child_pointer not in LOCAL_PATH_REFS:
                if child is not None and (not isinstance(child, str) or not DIGEST.fullmatch(child)):
                    add(findings, "opaque_ref_required", f"{child_pointer} must be a content-free sha256 ref or allowed null")
            elif key == "adapterRevision":
                if child is not None and (not isinstance(child, str) or not DIGEST.fullmatch(child)):
                    add(findings, "opaque_ref_required", f"{child_pointer} must be a content-free sha256 revision or allowed null")
            check_portable_refs(child, findings, child_pointer)
    elif isinstance(value, list):
        for index, child in enumerate(value):
            check_portable_refs(child, findings, f"{pointer}[{index}]")


def exact_members(
    findings: list[Finding],
    actual: list[Any],
    expected: tuple[Any, ...] | set[Any],
    code: str,
    label: str,
) -> None:
    counts = Counter(actual)
    expected_set = set(expected)
    if len(actual) != len(expected_set) or set(actual) != expected_set or any(count != 1 for count in counts.values()):
        add(findings, code, f"{label} must contain exactly one row for each required member")


def check_catalog(catalog: dict[str, Any], findings: list[Finding]) -> None:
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
    domain_catalog: dict[str, Any], findings: list[Finding]
) -> None:
    catalog_domains = [item.get("id") for item in object_list(domain_catalog.get("domains"))]
    catalog_edges = [
        (item.get("from"), item.get("relation"), item.get("to"))
        for item in object_list(domain_catalog.get("crossDomainEdges"))
    ]
    exact_members(findings, catalog_domains, DOMAINS, "source_domain_catalog", "architecture catalog domains")
    exact_members(findings, catalog_edges, EDGES, "source_edge_catalog", "architecture catalog edges")


def check(
    packet: dict[str, Any],
    catalog: dict[str, Any],
    domain_catalog: dict[str, Any],
    schema: dict[str, Any] | None = None,
) -> list[Finding]:
    if schema is None:
        try:
            loaded_schema = json.loads(DEFAULT_SCHEMA.read_text(encoding="utf-8"))
            schema = loaded_schema if isinstance(loaded_schema, dict) else {}
        except (OSError, json.JSONDecodeError) as error:
            return [("schema_load", "")]
    findings = schema_findings(packet, schema)
    if findings:
        return findings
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
    if scope.get("phaseRevision") != 4:
        add(findings, "phase_revision", "scope.phaseRevision must be 4")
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
            FROZEN_SOURCE_PLAN_DIGESTS if ref_field == "sourcePlanRef" else None,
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
    derived_required_count = 0
    derived_observed_count = 0
    derived_missing_count = 0
    critical_join_ids: set[str] = set()
    for index, row in enumerate(joins):
        result = row.get("result")
        if result not in JOIN_RESULTS:
            add(findings, "join_result", f"joinInventory[{index}] has invalid result")
        required = row.get("required") if isinstance(row.get("required"), list) else []
        observed = row.get("observed") if isinstance(row.get("observed"), list) else []
        missing = row.get("missing") if isinstance(row.get("missing"), list) else []
        required_set = set(required)
        observed_set = set(observed)
        missing_set = set(missing)
        derived_required_count += len(required_set)
        derived_observed_count += len(observed_set)
        derived_missing_count += len(missing_set)
        if not required:
            add(findings, "join_inventory", f"joinInventory[{index}].required must not be empty")
        if observed_set.intersection(missing_set) or observed_set.union(missing_set) != required_set:
            add(findings, "join_inventory_contradiction", f"joinInventory[{index}] observed and missing must partition required")
        if result == "exact" and (missing or observed_set != required_set):
            add(findings, "join_inventory", f"joinInventory[{index}] exact result must observe every required join")
        if result == "partial" and (not observed or not missing):
            add(findings, "join_inventory", f"joinInventory[{index}] partial result requires observed and missing joins")
        if result in {"missing", "unavailable"} and (observed or missing_set != required_set):
            add(findings, "join_inventory", f"joinInventory[{index}] missing or unavailable result must name every join as missing")
        if row.get("critical") is True:
            if isinstance(row.get("joinId"), str):
                critical_join_ids.add(row["joinId"])
            if result != "exact":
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
    live_by_surface = {
        item.get("surface"): item for item in live_facts if isinstance(item.get("surface"), str)
    }
    for index, row in enumerate(live_facts):
        surface = row.get("surface")
        result = row.get("result")
        allowed_results = {"exact", LIVE_FACTS.get(surface)}
        if result not in allowed_results:
            add(findings, "live_fact_unavailable_type", f"liveFacts[{index}] requires exact or its typed unavailable result")
        check_digest_refs(findings, row.get("evidenceRefs"), f"liveFacts[{index}].evidenceRefs")
        if result == "exact":
            if row.get("evidenceClass") != "owner_supplied_immutable" or not row.get("evidenceRefs"):
                add(findings, "live_fact_owner_evidence", f"liveFacts[{index}] exact result requires owner-supplied immutable evidence")
            if surface in {"provider_write", "provider_readback"}:
                for field in ("adapterRevision", "eventIdentity"):
                    if not isinstance(row.get(field), str) or not DIGEST.fullmatch(row[field]):
                        add(findings, "provider_live_fact", f"liveFacts[{index}].{field} must be sha256 for exact provider facts")
        else:
            if row.get("evidenceClass") != "typed_unavailable":
                add(findings, "live_fact_owner_evidence", f"liveFacts[{index}] unavailable result requires typed_unavailable evidence class")
            if row.get("adapterRevision") is not None or row.get("eventIdentity") is not None:
                add(findings, "live_fact_unavailable_type", f"liveFacts[{index}] unavailable result cannot assert provider identity")

    provider = packet.get("providerEvidence") if isinstance(packet.get("providerEvidence"), dict) else {}
    provider_result = provider.get("result")
    live_write = live_by_surface.get("provider_write", {})
    live_readback = live_by_surface.get("provider_readback", {})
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
        if live_write.get("result") != "exact" or live_readback.get("result") != "exact":
            add(findings, "provider_live_fact_contradiction", "provider exact chain requires exact live write and readback facts")
        elif (
            live_write.get("adapterRevision") != provider.get("adapterRevision")
            or live_readback.get("adapterRevision") != provider.get("adapterRevision")
            or live_write.get("eventIdentity") != provider.get("stableEventIdentity")
            or live_readback.get("eventIdentity") != provider.get("storedEventIdentity")
        ):
            add(findings, "provider_live_fact_contradiction", "provider and live facts must agree on adapter revision and event identity")
    elif provider_result not in {"provider_write_unavailable", "provider_readback_unavailable"}:
        add(findings, "provider_unavailable_type", "provider evidence requires exact write/readback or a typed unavailable result")
    else:
        check_digest_refs(findings, provider.get("evidenceRefs"), "providerEvidence.evidenceRefs")
        expected_write = "provider_write_unavailable" if provider_result == "provider_write_unavailable" else "exact"
        if live_write.get("result") != expected_write or live_readback.get("result") != "provider_readback_unavailable":
            add(findings, "provider_live_fact_contradiction", "typed provider unavailability must agree with live write and readback facts")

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
        "criticalJoinIds",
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
        declared_counts = (
            cell.get("requiredJoinCount"),
            cell.get("observedJoinCount"),
            cell.get("missingJoinCount"),
        )
        derived_counts = (
            derived_required_count,
            derived_observed_count,
            derived_missing_count,
        )
        if declared_counts != derived_counts:
            add(findings, "derived_join_count_mismatch", f"{role} join counts must equal the join inventory derivation")
        declared_critical = cell.get("criticalJoinIds")
        if (
            not isinstance(declared_critical, list)
            or len(declared_critical) != len(critical_join_ids)
            or set(declared_critical) != critical_join_ids
        ):
            add(findings, "critical_join_identity_mismatch", f"{role} must preserve the derived critical join identities")
    dropped = "dropped_critical_join" in observed_failure_codes or candidate.get("droppedCriticalJoinCount", 0) > 0
    semantic_loss = any(candidate.get(field, 0) > 0 for field in ("missingJoinCount", "overflowCount", "droppedCriticalJoinCount"))
    if dropped:
        for name in ("causal", "acceptedOutcome", "efficiency"):
            if isinstance(attribution.get(name), dict) and attribution[name].get("result") != "unavailable":
                add(findings, "dropped_critical_join", f"attribution.{name} must be unavailable after dropped_critical_join")
    if semantic_loss and comparable.get("claim") != "unavailable":
        add(findings, "comparable_load_claim", "missing joins or overflow forbid a parity or improvement claim")
    if weak_critical and comparable.get("claim") != "unavailable":
        add(findings, "critical_join_claim", "every non-exact critical join forces the comparable-load claim unavailable")

    privacy = packet.get("privacy") if isinstance(packet.get("privacy"), dict) else {}
    if privacy.get("containsSensitiveData") is not False:
        add(findings, "privacy", "privacy.containsSensitiveData must be false")
    if privacy.get("highCardinalityRefsExternalized") is not True:
        add(findings, "privacy", "privacy.highCardinalityRefsExternalized must be true")
    if set(privacy.get("excludedContent", [])) != PRIVACY_EXCLUSIONS:
        add(findings, "privacy", "privacy.excludedContent must enumerate every required exclusion")
    for pointer in sensitive_pointers(packet):
        add(findings, "privacy", pointer)
    for pointer in private_value_pointers(packet):
        add(findings, "privacy", pointer)
    stop_findings = packet.get("stopFindings") if isinstance(packet.get("stopFindings"), list) else []
    if stop_findings.count("runtime_hold_preserved") != 1:
        add(findings, "runtime_hold_preservation", "stopFindings must contain runtime_hold_preserved exactly once")
    for pointer in hold_release_pointers(packet):
        add(findings, "runtime_hold_preservation", pointer)
    check_portable_refs(packet, findings)
    return findings


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--catalog", type=Path, default=DEFAULT_CATALOG)
    parser.add_argument("--domain-catalog", type=Path, default=DEFAULT_DOMAIN_CATALOG)
    parser.add_argument("--schema", type=Path, default=DEFAULT_SCHEMA)
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()
    try:
        packet = json.loads(args.input.read_text(encoding="utf-8"))
        catalog = json.loads(args.catalog.read_text(encoding="utf-8"))
        domain_catalog = json.loads(args.domain_catalog.read_text(encoding="utf-8"))
        schema = json.loads(args.schema.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        finding = {"kind": "input_load", "pointer": ""}
        print(json.dumps({"findings": [finding]}, indent=2) if args.format == "json" else "- [input_load] ")
        return 1
    findings = check(
        packet if isinstance(packet, dict) else {},
        catalog if isinstance(catalog, dict) else {},
        domain_catalog if isinstance(domain_catalog, dict) else {},
        schema if isinstance(schema, dict) else {},
    )
    if args.format == "json":
        print(
            json.dumps(
                {
                    "findings": [
                        {"kind": kind, "pointer": pointer}
                        for kind, pointer in findings
                    ]
                },
                indent=2,
            )
        )
    else:
        print("# Runtime Parity Observation Check")
        print("\n- ok" if not findings else "")
        for kind, pointer in findings:
            print(f"- [{kind}] {pointer}")
    return 1 if findings else 0


if __name__ == "__main__":
    raise SystemExit(main())
