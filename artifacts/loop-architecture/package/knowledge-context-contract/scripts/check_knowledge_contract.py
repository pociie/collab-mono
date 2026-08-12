#!/usr/bin/env python3
"""Report-only checks for provider-neutral knowledge context and change records."""

from __future__ import annotations

import argparse
import copy
import hashlib
import json
import re
from datetime import date, datetime
from pathlib import Path
from typing import Any


CONTEXT_KIND = "knowledge-context/v1"
CONTEXT_V2_KIND = "knowledge-context/v2"
PROJECTION_KIND = "knowledge-projection/v1"
EXECUTION_CONTEXT_KIND = "execution-context/v1"
CHANGE_KIND = "knowledge-change-set/v1"
PACKAGE = Path(__file__).resolve().parents[1]
SHA = re.compile(r"^[0-9a-f]{40}$")
DIGEST = re.compile(r"^sha256:[0-9a-f]{64}$")
TERMINAL_HANDLE = re.compile(r"\bterm_[0-9a-f-]{12,}\b", re.IGNORECASE)
SENSITIVE_KEYS = {
    "rawprompt",
    "chainofthought",
    "privatereasoning",
    "privatedeliberation",
    "credential",
    "credentials",
    "secret",
    "token",
    "terminaltranscript",
    "unredactedoutput",
}

Finding = tuple[str, str]


def schema_for(kind: str) -> Path | None:
    return {
        CONTEXT_KIND: PACKAGE / "schemas" / "knowledge-context.schema.json",
        CONTEXT_V2_KIND: PACKAGE / "schemas" / "knowledge-context-v2.schema.json",
        PROJECTION_KIND: PACKAGE / "schemas" / "knowledge-projection.schema.json",
        EXECUTION_CONTEXT_KIND: PACKAGE / "schemas" / "execution-context.schema.json",
        CHANGE_KIND: PACKAGE / "schemas" / "knowledge-change-set.schema.json",
    }.get(kind)


def schema_findings(value: Any, schema: dict[str, Any], root: dict[str, Any] | None = None, pointer: str = "$") -> list[Finding]:
    """Validate the deterministic JSON Schema subset used by this package."""

    root = schema if root is None else root
    findings: list[Finding] = []
    if "$ref" in schema:
        ref = schema["$ref"]
        if not isinstance(ref, str) or not ref.startswith("#/"):
            return [("issue", f"{pointer}: unsupported schema reference {ref!r}")]
        resolved: Any = root
        for part in ref[2:].split("/"):
            resolved = object_of(resolved).get(part.replace("~1", "/").replace("~0", "~"))
        if not isinstance(resolved, dict):
            return [("issue", f"{pointer}: unresolved schema reference {ref}")]
        return schema_findings(value, resolved, root, pointer)

    if "anyOf" in schema:
        branches = list_of(schema["anyOf"])
        if not any(not schema_findings(value, object_of(branch), root, pointer) for branch in branches):
            findings.append(("issue", f"{pointer}: does not match any allowed schema branch"))
            return findings

    if "const" in schema and value != schema["const"]:
        findings.append(("issue", f"{pointer}: must equal {schema['const']!r}"))
    if "enum" in schema and value not in list_of(schema["enum"]):
        findings.append(("issue", f"{pointer}: value is outside the allowed vocabulary"))

    expected = schema.get("type")
    expected_types = expected if isinstance(expected, list) else [expected]
    type_checks = {
        "object": lambda: isinstance(value, dict),
        "array": lambda: isinstance(value, list),
        "string": lambda: isinstance(value, str),
        "integer": lambda: isinstance(value, int) and not isinstance(value, bool),
        "number": lambda: isinstance(value, (int, float)) and not isinstance(value, bool),
        "boolean": lambda: isinstance(value, bool),
        "null": lambda: value is None,
        None: lambda: True,
    }
    type_ok = any(type_checks.get(item, lambda: True)() for item in expected_types)
    if not type_ok:
        findings.append(("issue", f"{pointer}: must have type {expected}"))
        return findings

    if isinstance(value, dict):
        properties = object_of(schema.get("properties"))
        for required in strings_of(schema.get("required")):
            if required not in value:
                findings.append(("issue", f"{pointer}.{required}: required property is missing"))
        if schema.get("additionalProperties") is False:
            for key in sorted(set(value) - set(properties)):
                findings.append(("issue", f"{pointer}.{key}: additional property is not allowed"))
        for key in sorted(value):
            child = value[key]
            child_schema = properties.get(key)
            if isinstance(child_schema, dict):
                findings.extend(schema_findings(child, child_schema, root, f"{pointer}.{key}"))

    if isinstance(value, list):
        if isinstance(schema.get("minItems"), int) and len(value) < schema["minItems"]:
            findings.append(("issue", f"{pointer}: has fewer than {schema['minItems']} items"))
        if isinstance(schema.get("maxItems"), int) and len(value) > schema["maxItems"]:
            findings.append(("issue", f"{pointer}: has more than {schema['maxItems']} items"))
        if schema.get("uniqueItems"):
            serialized = [json.dumps(item, sort_keys=True, separators=(",", ":")) for item in value]
            if len(serialized) != len(set(serialized)):
                findings.append(("issue", f"{pointer}: items must be unique"))
        item_schema = schema.get("items")
        if isinstance(item_schema, dict):
            for index, child in enumerate(value):
                findings.extend(schema_findings(child, item_schema, root, f"{pointer}[{index}]"))

    if isinstance(value, str):
        if isinstance(schema.get("minLength"), int) and len(value) < schema["minLength"]:
            findings.append(("issue", f"{pointer}: is shorter than {schema['minLength']} characters"))
        if isinstance(schema.get("maxLength"), int) and len(value) > schema["maxLength"]:
            findings.append(("issue", f"{pointer}: is longer than {schema['maxLength']} characters"))
        pattern = schema.get("pattern")
        if isinstance(pattern, str) and not re.search(pattern, value):
            findings.append(("issue", f"{pointer}: does not match required pattern"))
        format_name = schema.get("format")
        try:
            if format_name == "date":
                date.fromisoformat(value)
            elif format_name == "date-time":
                datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:
            findings.append(("issue", f"{pointer}: is not a valid {format_name}"))

    if isinstance(value, (int, float)) and not isinstance(value, bool):
        if isinstance(schema.get("minimum"), (int, float)) and value < schema["minimum"]:
            findings.append(("issue", f"{pointer}: is below minimum {schema['minimum']}"))
        if isinstance(schema.get("maximum"), (int, float)) and value > schema["maximum"]:
            findings.append(("issue", f"{pointer}: exceeds maximum {schema['maximum']}"))
    return findings


def check_schema(packet: dict[str, Any]) -> list[Finding]:
    path = schema_for(str(packet.get("kind", "")))
    if path is None:
        return [("issue", f"unsupported record kind: {packet.get('kind')!r}")]
    return schema_findings(packet, load(path))


def computed_packet_digest(packet: dict[str, Any]) -> str:
    canonical = copy.deepcopy(packet)
    integrity = object_of(canonical.get("integrity"))
    for field in ("packetDigest", "projectionDigest", "contextDigest"):
        integrity.pop(field, None)
    encoded = json.dumps(canonical, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return f"sha256:{hashlib.sha256(encoded).hexdigest()}"


def normalized_key(value: str) -> str:
    return re.sub(r"[^a-z]", "", value.lower())


def walk_sensitive(value: Any, pointer: str = "$") -> list[str]:
    found: list[str] = []
    if isinstance(value, dict):
        for key, child in value.items():
            child_pointer = f"{pointer}.{key}"
            if normalized_key(key) in SENSITIVE_KEYS:
                found.append(child_pointer)
            found.extend(walk_sensitive(child, child_pointer))
    elif isinstance(value, list):
        for index, child in enumerate(value):
            found.extend(walk_sensitive(child, f"{pointer}[{index}]"))
    elif isinstance(value, str) and TERMINAL_HANDLE.search(value):
        found.append(pointer)
    return found


def portable_locator(value: Any) -> bool:
    if not isinstance(value, str) or not value:
        return False
    if value.startswith(("/", "~", "file://")) or re.match(r"^[A-Za-z]:[\\/]", value):
        return False
    return ".." not in Path(value.split("#", 1)[0]).parts


def object_of(value: Any) -> dict[str, Any]:
    return value if isinstance(value, dict) else {}


def list_of(value: Any) -> list[Any]:
    return value if isinstance(value, list) else []


def strings_of(value: Any) -> list[str]:
    return [item for item in list_of(value) if isinstance(item, str) and item]


def check_repository(packet: dict[str, Any], findings: list[Finding]) -> None:
    repository = object_of(packet.get("repository"))
    if not repository.get("id") or not repository.get("targetRef"):
        findings.append(("issue", "repository id and targetRef are required"))
    if not SHA.fullmatch(str(repository.get("targetHead", ""))):
        findings.append(("issue", "repository.targetHead must be a full lowercase Git SHA"))


def check_context_v1(packet: dict[str, Any]) -> list[Finding]:
    findings = check_schema(packet)
    if packet.get("kind") != CONTEXT_KIND:
        findings.append(("issue", f"kind must be {CONTEXT_KIND}"))
    check_repository(packet, findings)
    if packet.get("authorityEffect") != "none":
        findings.append(("issue", "authorityEffect must be none"))

    query = object_of(packet.get("query"))
    max_items = query.get("maxItems")
    if not isinstance(max_items, int) or isinstance(max_items, bool) or max_items < 1:
        findings.append(("issue", "query.maxItems must be an integer >= 1"))
        max_items = 0
    freshness_policy = query.get("freshnessPolicy")
    if freshness_policy not in {"exclude_stale", "include_marked_stale", "historical_only"}:
        findings.append(("issue", "query.freshnessPolicy is invalid"))

    catalog = object_of(packet.get("catalogSnapshot"))
    if not DIGEST.fullmatch(str(catalog.get("digest", ""))):
        findings.append(("issue", "catalogSnapshot.digest must be sha256:<64 lowercase hex>"))

    items = list_of(packet.get("items"))
    if max_items and len(items) > max_items:
        findings.append(("issue", "selected item count exceeds query.maxItems"))

    item_ids: list[str] = []
    for index, raw_item in enumerate(items):
        item = object_of(raw_item)
        item_id = item.get("knowledgeId")
        if not isinstance(item_id, str) or not item_id:
            findings.append(("issue", f"items[{index}].knowledgeId is required"))
            continue
        if item_id in item_ids:
            findings.append(("issue", f"duplicate knowledgeId: {item_id}"))
        item_ids.append(item_id)

        content = object_of(item.get("contentRef"))
        if not portable_locator(content.get("locator")):
            findings.append(("issue", f"{item_id} has a non-portable content locator"))
        if not DIGEST.fullmatch(str(content.get("digest", ""))):
            findings.append(("issue", f"{item_id} content digest is invalid"))

        freshness = object_of(item.get("freshness"))
        if freshness_policy == "exclude_stale" and freshness.get("state") == "stale":
            findings.append(("issue", f"{item_id} is stale under exclude_stale policy"))

        sources = list_of(item.get("sources"))
        source_ids = [source.get("sourceId") for source in sources if isinstance(source, dict)]
        if len(source_ids) != len(set(source_ids)):
            findings.append(("issue", f"{item_id} has duplicate source IDs"))
        for source_index, raw_source in enumerate(sources):
            source = object_of(raw_source)
            if not portable_locator(source.get("locator")):
                findings.append(("issue", f"{item_id} source {source_index} has a non-portable locator"))

        claim_ids: set[str] = set()
        for claim_index, raw_claim in enumerate(list_of(item.get("claims"))):
            claim = object_of(raw_claim)
            claim_id = claim.get("claimId")
            if not isinstance(claim_id, str) or not claim_id:
                findings.append(("issue", f"{item_id} claim {claim_index} lacks claimId"))
            elif claim_id in claim_ids:
                findings.append(("issue", f"{item_id} has duplicate claimId: {claim_id}"))
            else:
                claim_ids.add(claim_id)
            refs = strings_of(claim.get("sourceRefs"))
            if claim.get("kind") in {"fact", "observation"} and not refs:
                findings.append(("issue", f"{item_id}/{claim_id} requires a source reference"))
            missing = set(refs) - {str(source_id) for source_id in source_ids}
            if missing:
                findings.append(("issue", f"{item_id}/{claim_id} cites missing sources: {', '.join(sorted(missing))}"))

        if item.get("status") == "superseded":
            relationships = list_of(item.get("relationships"))
            if not any(object_of(rel).get("kind") == "superseded_by" for rel in relationships):
                findings.append(("warning", f"{item_id} is superseded without a superseded_by relationship"))

    composition = object_of(packet.get("composition"))
    selected = strings_of(composition.get("selectedIds"))
    if selected != item_ids:
        findings.append(("issue", "composition.selectedIds must match item order and identities"))
    if composition.get("totalItems") != len(items):
        findings.append(("issue", "composition.totalItems must equal the selected item count"))
    excluded_ids = {
        item.get("knowledgeId")
        for item in list_of(composition.get("excluded"))
        if isinstance(item, dict)
    }
    overlap = set(selected) & excluded_ids
    if overlap:
        findings.append(("issue", f"selected and excluded knowledge overlap: {', '.join(sorted(overlap))}"))

    for pointer in walk_sensitive(packet):
        findings.append(("issue", f"forbidden sensitive or runtime-private field/value: {pointer}"))
    return findings


def check_context_v2(packet: dict[str, Any]) -> list[Finding]:
    findings = check_schema(packet)
    if packet.get("kind") != CONTEXT_V2_KIND:
        findings.append(("issue", f"kind must be {CONTEXT_V2_KIND}"))
    check_repository(packet, findings)
    if packet.get("authorityEffect") != "none":
        findings.append(("issue", "authorityEffect must be none"))

    purpose = object_of(packet.get("purpose"))
    risk_class = purpose.get("riskClass")
    if risk_class not in {"low", "moderate", "high", "critical"}:
        findings.append(("issue", "purpose.riskClass is invalid"))

    query = object_of(packet.get("query"))
    budget = object_of(query.get("budget"))
    items = list_of(packet.get("items"))
    if isinstance(budget.get("maxItems"), int) and len(items) > budget["maxItems"]:
        findings.append(("issue", "selected item count exceeds query budget"))

    snapshots = list_of(packet.get("catalogSnapshots"))
    store_refs = [object_of(snapshot).get("storeRef") for snapshot in snapshots]
    if len(store_refs) != len(set(store_refs)):
        findings.append(("issue", "catalogSnapshots storeRef values must be unique"))
    for index, snapshot in enumerate(snapshots):
        digest = object_of(snapshot).get("digest")
        if not DIGEST.fullmatch(str(digest or "")):
            findings.append(("issue", f"catalogSnapshots[{index}].digest is invalid"))

    item_ids: list[str] = []
    item_store: dict[str, str] = {}
    claim_to_item: dict[str, str] = {}
    item_claims: dict[str, set[str]] = {}
    for index, raw_item in enumerate(items):
        item = object_of(raw_item)
        item_id = item.get("knowledgeId")
        if not isinstance(item_id, str) or not item_id:
            findings.append(("issue", f"items[{index}].knowledgeId is required"))
            continue
        if item_id in item_ids:
            findings.append(("issue", f"duplicate knowledgeId: {item_id}"))
        item_ids.append(item_id)
        item_store[item_id] = str(item.get("originStoreRef"))
        if item.get("originStoreRef") not in store_refs:
            findings.append(("issue", f"{item_id} references an unknown originStoreRef"))

        content = object_of(item.get("contentRef"))
        if not portable_locator(content.get("locator")):
            findings.append(("issue", f"{item_id} has a non-portable content locator"))
        if not DIGEST.fullmatch(str(content.get("digest", ""))):
            findings.append(("issue", f"{item_id} content digest is invalid"))
        freshness = object_of(item.get("freshness"))
        if query.get("freshnessPolicy") == "exclude_stale" and freshness.get("state") == "stale":
            findings.append(("issue", f"{item_id} is stale under exclude_stale policy"))

        sources = list_of(item.get("sources"))
        source_ids = [object_of(source).get("sourceId") for source in sources]
        if len(source_ids) != len(set(source_ids)):
            findings.append(("issue", f"{item_id} has duplicate source IDs"))
        for source_index, raw_source in enumerate(sources):
            source = object_of(raw_source)
            if not portable_locator(source.get("locator")):
                findings.append(("issue", f"{item_id} source {source_index} has a non-portable locator"))

        claim_ids: set[str] = set()
        for claim_index, raw_claim in enumerate(list_of(item.get("claims"))):
            claim = object_of(raw_claim)
            claim_id = claim.get("claimId")
            if not isinstance(claim_id, str) or not claim_id:
                findings.append(("issue", f"{item_id} claim {claim_index} lacks claimId"))
                continue
            if claim_id in claim_to_item:
                findings.append(("issue", f"duplicate packet claimId: {claim_id}"))
            claim_ids.add(claim_id)
            claim_to_item[claim_id] = item_id
            refs = strings_of(claim.get("sourceRefs"))
            if claim.get("kind") in {"fact", "observation"} and not refs:
                findings.append(("issue", f"{item_id}/{claim_id} requires a source reference"))
            missing = set(refs) - {str(source_id) for source_id in source_ids}
            if missing:
                findings.append(("issue", f"{item_id}/{claim_id} cites missing sources: {', '.join(sorted(missing))}"))
            applicability = object_of(claim.get("applicability"))
            if not strings_of(applicability.get("includes")):
                findings.append(("issue", f"{item_id}/{claim_id} requires an applicability include boundary"))
        item_claims[item_id] = claim_ids

    composition = object_of(packet.get("composition"))
    selected_items = strings_of(composition.get("selectedItemIds"))
    if selected_items != item_ids:
        findings.append(("issue", "composition.selectedItemIds must match item order and identities"))
    selected_claims = strings_of(composition.get("selectedClaimRefs"))
    missing_selected_claims = set(selected_claims) - set(claim_to_item)
    if missing_selected_claims:
        findings.append(("issue", f"composition selects unknown claims: {', '.join(sorted(missing_selected_claims))}"))
    if any(claim_to_item.get(claim) not in selected_items for claim in selected_claims):
        findings.append(("issue", "selected claims must belong to selected items"))

    usage = object_of(composition.get("budgetUsage"))
    budget_pairs = (("items", "maxItems"), ("tokens", "maxTokens"), ("bytes", "maxBytes"))
    for used_field, max_field in budget_pairs:
        used = usage.get(used_field)
        maximum = budget.get(max_field)
        if isinstance(used, int) and isinstance(maximum, int) and used > maximum:
            findings.append(("issue", f"composition budget {used_field} exceeds query.{max_field}"))
    if usage.get("items") != len(items):
        findings.append(("issue", "composition.budgetUsage.items must equal the selected item count"))
    if isinstance(usage.get("conflictTokens"), int) and isinstance(budget.get("reservedConflictTokens"), int):
        if usage["conflictTokens"] > budget["reservedConflictTokens"]:
            findings.append(("issue", "composition conflict token use exceeds the reserved budget"))

    excerpt_orders: list[int] = []
    excerpt_claims_all: list[str] = []
    excerpt_tokens = 0
    excerpt_bytes = 0
    for index, raw_excerpt in enumerate(list_of(composition.get("orderedExcerpts"))):
        excerpt = object_of(raw_excerpt)
        item_id = excerpt.get("itemId")
        if item_id not in selected_items:
            findings.append(("issue", f"orderedExcerpts[{index}] references an unselected item"))
        excerpt_claims = set(strings_of(excerpt.get("claimRefs")))
        excerpt_claims_all.extend(strings_of(excerpt.get("claimRefs")))
        if not excerpt_claims.issubset(item_claims.get(str(item_id), set())):
            findings.append(("issue", f"orderedExcerpts[{index}] references claims outside its item"))
        if isinstance(excerpt.get("tokenCount"), int) and isinstance(budget.get("maxPerItemTokens"), int):
            if excerpt["tokenCount"] > budget["maxPerItemTokens"]:
                findings.append(("issue", f"orderedExcerpts[{index}] exceeds maxPerItemTokens"))
            excerpt_tokens += excerpt["tokenCount"]
        if isinstance(excerpt.get("byteCount"), int):
            excerpt_bytes += excerpt["byteCount"]
        if isinstance(excerpt.get("order"), int):
            excerpt_orders.append(excerpt["order"])
    if excerpt_orders and sorted(excerpt_orders) != list(range(1, len(excerpt_orders) + 1)):
        findings.append(("issue", "orderedExcerpts order must be unique and contiguous from 1"))
    if excerpt_claims_all != selected_claims:
        findings.append(("issue", "orderedExcerpts claim order must exactly match composition.selectedClaimRefs"))
    if usage.get("tokens") != excerpt_tokens:
        findings.append(("issue", "composition.budgetUsage.tokens must equal ordered excerpt token counts"))
    if usage.get("bytes") != excerpt_bytes:
        findings.append(("issue", "composition.budgetUsage.bytes must equal ordered excerpt byte counts"))

    retrieval = object_of(packet.get("retrieval"))
    candidate_keys: set[tuple[str, str]] = set()
    selected_candidate_ids: set[str] = set()
    for index, raw_candidate in enumerate(list_of(retrieval.get("candidates"))):
        candidate = object_of(raw_candidate)
        key = (str(candidate.get("storeRef")), str(candidate.get("knowledgeId")))
        if key in candidate_keys:
            findings.append(("issue", f"retrieval candidate {index} duplicates {key[1]} in {key[0]}"))
        candidate_keys.add(key)
        if candidate.get("storeRef") not in store_refs:
            findings.append(("issue", f"retrieval candidate {index} references an unknown store"))
        if candidate.get("disposition") == "selected":
            selected_candidate_ids.add(str(candidate.get("knowledgeId")))
            candidate_id = str(candidate.get("knowledgeId"))
            if item_store.get(candidate_id) != candidate.get("storeRef"):
                findings.append(("issue", f"selected retrieval candidate {candidate_id} does not match its item origin store"))
    if selected_candidate_ids != set(selected_items):
        findings.append(("issue", "selected retrieval candidates must match selected item identities"))
    if retrieval.get("rankingAuthorityEffect") != "none":
        findings.append(("issue", "retrieval rankingAuthorityEffect must be none"))

    transformation_ids: set[str] = set()
    valid_transformation_inputs = set(claim_to_item) | set(item_ids)
    for index, raw_transformation in enumerate(list_of(packet.get("transformations"))):
        transformation = object_of(raw_transformation)
        transformation_id = transformation.get("transformationId")
        if transformation_id in transformation_ids:
            findings.append(("issue", f"duplicate transformationId: {transformation_id}"))
        transformation_ids.add(str(transformation_id))
        if not DIGEST.fullmatch(str(transformation.get("outputDigest", ""))):
            findings.append(("issue", f"transformations[{index}].outputDigest is invalid"))
        if transformation.get("lossy") is True and not strings_of(transformation.get("limitations")):
            findings.append(("issue", f"lossy transformation {transformation_id} requires limitations"))
        missing_inputs = set(strings_of(transformation.get("inputRefs"))) - valid_transformation_inputs
        if missing_inputs:
            findings.append(("issue", f"transformation {transformation_id} references unknown inputs: {', '.join(sorted(missing_inputs))}"))

    unresolved_material = False
    conflict_ids: set[str] = set()
    for index, raw_conflict in enumerate(list_of(packet.get("conflicts"))):
        conflict = object_of(raw_conflict)
        conflict_id = conflict.get("conflictId")
        if conflict_id in conflict_ids:
            findings.append(("issue", f"duplicate conflictId: {conflict_id}"))
        conflict_ids.add(str(conflict_id))
        missing = set(strings_of(conflict.get("claimRefs"))) - set(claim_to_item)
        if missing:
            findings.append(("issue", f"conflicts[{index}] references unknown claims: {', '.join(sorted(missing))}"))
        unresolved_material = unresolved_material or (conflict.get("material") is True and conflict.get("status") == "unresolved")
    if unresolved_material and composition.get("assuranceDecision") == "accepted":
        findings.append(("issue", "unresolved material conflicts cannot produce an accepted assurance decision"))

    evaluation_ids: set[str] = set()
    dimensions: set[str] = set()
    evaluation_results: list[str] = []
    for raw_evaluation in list_of(packet.get("evaluations")):
        evaluation = object_of(raw_evaluation)
        evaluation_id = str(evaluation.get("evaluationId"))
        if evaluation_id in evaluation_ids:
            findings.append(("issue", f"duplicate evaluationId: {evaluation_id}"))
        evaluation_ids.add(evaluation_id)
        dimensions.add(str(evaluation.get("dimension")))
        evaluation_results.append(str(evaluation.get("result")))
    required_dimensions = {"grounding", "budget"}
    if risk_class in {"high", "critical"}:
        required_dimensions |= {"safety", "privacy", "freshness"}
    missing_dimensions = required_dimensions - dimensions
    if missing_dimensions:
        findings.append(("issue", f"evaluations omit required dimensions: {', '.join(sorted(missing_dimensions))}"))

    safety = object_of(packet.get("safety"))
    if safety.get("toolAuthorityMode") != "application_owned":
        findings.append(("issue", "safety.toolAuthorityMode must be application_owned"))
    assurance = composition.get("assuranceDecision")
    injection = safety.get("injectionDisposition")
    if injection == "quarantined" and assurance != "quarantine":
        findings.append(("issue", "quarantined injection disposition requires a quarantined assurance decision"))
    if "fail" in evaluation_results and assurance != "quarantine":
        findings.append(("issue", "failed evaluation requires a quarantined assurance decision"))
    if assurance == "accepted" and ("limited" in evaluation_results or injection == "limited"):
        findings.append(("issue", "accepted assurance requires unqualified evaluation and injection results"))

    provenance = object_of(packet.get("provenance"))
    snapshot_digests = [str(object_of(snapshot).get("digest")) for snapshot in snapshots]
    if strings_of(provenance.get("inputDigests")) != snapshot_digests:
        findings.append(("issue", "provenance.inputDigests must match catalog snapshot digest order"))
    integrity = object_of(packet.get("integrity"))
    if not DIGEST.fullmatch(str(integrity.get("packetDigest", ""))):
        findings.append(("issue", "integrity.packetDigest is invalid"))
    elif integrity.get("packetDigest") != computed_packet_digest(packet):
        findings.append(("issue", "integrity.packetDigest does not match canonical packet content"))
    for pointer in walk_sensitive(packet):
        findings.append(("issue", f"forbidden sensitive or runtime-private field/value: {pointer}"))
    return findings


def has_derivation_cycle(graph: dict[str, set[str]]) -> bool:
    visited: set[str] = set()
    active: set[str] = set()

    def visit(node: str) -> bool:
        if node in active:
            return True
        if node in visited:
            return False
        visited.add(node)
        active.add(node)
        if any(visit(parent) for parent in graph.get(node, set()) if parent in graph):
            return True
        active.remove(node)
        return False

    return any(visit(node) for node in graph)


def check_projection(packet: dict[str, Any]) -> list[Finding]:
    findings = check_schema(packet)
    if packet.get("kind") != PROJECTION_KIND:
        findings.append(("issue", f"kind must be {PROJECTION_KIND}"))
    check_repository(packet, findings)
    if packet.get("authorityEffect") != "none":
        findings.append(("issue", "authorityEffect must be none"))

    snapshots = list_of(packet.get("sourceSnapshots"))
    store_refs = [str(object_of(snapshot).get("storeRef")) for snapshot in snapshots]
    if len(store_refs) != len(set(store_refs)):
        findings.append(("issue", "sourceSnapshots storeRef values must be unique"))
    snapshot_digests = [str(object_of(snapshot).get("digest")) for snapshot in snapshots]

    authority_policy = object_of(packet.get("authorityPolicy"))
    authority_policy_ref = authority_policy.get("policyRef")
    governing_scopes = set(strings_of(authority_policy.get("governingScopeRefs")))
    task_scopes = set(strings_of(object_of(packet.get("task")).get("scopeRefs")))
    if not governing_scopes & task_scopes:
        findings.append(("issue", "authorityPolicy.governingScopeRefs must overlap task.scopeRefs"))
    claim_by_id: dict[str, dict[str, Any]] = {}
    source_claim_ids: set[str] = set()
    for index, raw_claim in enumerate(list_of(packet.get("sourceClaims"))):
        claim = object_of(raw_claim)
        claim_id = str(claim.get("claimId"))
        if claim_id in claim_by_id:
            findings.append(("issue", f"duplicate Projection claimId: {claim_id}"))
        claim_by_id[claim_id] = claim
        source_claim_ids.add(claim_id)
        if claim.get("originStoreRef") not in store_refs:
            findings.append(("issue", f"sourceClaims[{index}] references an unknown originStoreRef"))
        if claim.get("authorityPolicyRef") != authority_policy_ref:
            findings.append(("issue", f"source claim {claim_id} does not bind the Projection authority policy"))
        if claim.get("epistemicKind") in {"fact", "observation"} and not strings_of(claim.get("sourceRefs")):
            findings.append(("issue", f"source claim {claim_id} requires sourceRefs"))

    derived_graph: dict[str, set[str]] = {}
    derived_claim_ids: set[str] = set()
    derived_claim_by_id: dict[str, dict[str, Any]] = {}
    raw_derived_claims = list_of(packet.get("derivedClaims"))
    for raw_claim in raw_derived_claims:
        claim = object_of(raw_claim)
        claim_id = str(claim.get("claimId"))
        if claim_id in claim_by_id:
            findings.append(("issue", f"duplicate Projection claimId: {claim_id}"))
        claim_by_id[claim_id] = claim
        derived_claim_ids.add(claim_id)
        derived_claim_by_id[claim_id] = claim
    all_claim_ids = set(claim_by_id)
    for index, raw_claim in enumerate(raw_derived_claims):
        claim = object_of(raw_claim)
        claim_id = str(claim.get("claimId"))
        inputs = set(strings_of(claim.get("derivedFromClaimRefs")))
        missing = inputs - all_claim_ids
        if missing:
            findings.append(("issue", f"derived claim {claim_id} references unknown inputs: {', '.join(sorted(missing))}"))
        if claim_id in inputs:
            findings.append(("issue", f"derived claim {claim_id} cannot derive from itself"))
        derived_graph[claim_id] = inputs & derived_claim_ids
        if claim.get("origin") != "derived" or claim.get("epistemicKind") != "inference":
            findings.append(("issue", f"derivedClaims[{index}] must remain a derived inference"))
        if claim.get("normativity") != "informative":
            findings.append(("issue", f"derived claim {claim_id} cannot create normative authority"))
        if claim.get("sourceAuthorityClass") != "not_applicable_derived" or claim.get("overrideability") != "allowed":
            findings.append(("issue", f"derived claim {claim_id} must not inherit source authority or override restrictions"))
        if claim.get("verificationState") == "accepted" and not claim.get("reviewerRef"):
            findings.append(("issue", f"accepted derived claim {claim_id} requires reviewerRef"))
    if has_derivation_cycle(derived_graph):
        findings.append(("issue", "derived claim graph must be acyclic"))

    non_overridable = set(strings_of(authority_policy.get("nonOverridableClaimRefs")))
    missing_non_overridable = non_overridable - all_claim_ids
    if missing_non_overridable:
        findings.append(("issue", f"authorityPolicy references unknown non-overridable claims: {', '.join(sorted(missing_non_overridable))}"))
    required_non_overridable = {
        claim_id
        for claim_id, claim in claim_by_id.items()
        if claim.get("normativity") == "normative"
        and claim.get("overrideability") == "prohibited"
        and "constraint" in strings_of(claim.get("knowledgeRoles"))
        and set(strings_of(object_of(claim.get("applicability")).get("includes"))) & governing_scopes
    }
    undeclared_non_overridable = required_non_overridable - non_overridable
    if undeclared_non_overridable:
        findings.append(
            (
                "issue",
                "applicable normative prohibited constraints must appear in "
                "authorityPolicy.nonOverridableClaimRefs: "
                + ", ".join(sorted(undeclared_non_overridable)),
            )
        )
    for claim_id in non_overridable & all_claim_ids:
        claim = claim_by_id[claim_id]
        if "constraint" not in strings_of(claim.get("knowledgeRoles")) or claim.get("overrideability") != "prohibited":
            findings.append(("issue", f"non-overridable claim {claim_id} must be a prohibited constraint"))
        applicable_scopes = set(strings_of(object_of(claim.get("applicability")).get("includes")))
        if not applicable_scopes & governing_scopes:
            findings.append(("issue", f"non-overridable claim {claim_id} must apply within the governing authority scope"))

    normalization_ids: set[str] = set()
    for raw_normalization in list_of(packet.get("normalizations")):
        normalization_id = str(object_of(raw_normalization).get("normalizationId"))
        if normalization_id in normalization_ids:
            findings.append(("issue", f"duplicate normalizationId: {normalization_id}"))
        normalization_ids.add(normalization_id)

    transformation_ids: set[str] = set()
    derivation_outputs: dict[str, int] = {}
    transformation_review_by_output: dict[str, str] = {}
    valid_inputs = all_claim_ids | normalization_ids
    for index, raw_transformation in enumerate(list_of(packet.get("transformations"))):
        transformation = object_of(raw_transformation)
        transformation_id = str(transformation.get("transformationId"))
        if transformation_id in transformation_ids:
            findings.append(("issue", f"duplicate transformationId: {transformation_id}"))
        transformation_ids.add(transformation_id)
        missing = set(strings_of(transformation.get("inputRefs"))) - valid_inputs
        if missing:
            findings.append(("issue", f"transformation {transformation_id} references unknown inputs: {', '.join(sorted(missing))}"))
        if transformation.get("outputRef") not in all_claim_ids | normalization_ids:
            findings.append(("issue", f"transformations[{index}] outputRef does not resolve in the Projection"))
        output_ref = str(transformation.get("outputRef"))
        transformation_review_by_output[output_ref] = str(transformation.get("reviewState"))
        if output_ref in derived_claim_by_id:
            derivation_outputs[output_ref] = derivation_outputs.get(output_ref, 0) + 1
            derived = derived_claim_by_id[output_ref]
            if transformation.get("kind") != "derivation" or transformation.get("semanticEffect") != "deriving":
                findings.append(("issue", f"transformation {transformation_id} must describe derived output as derivation/deriving"))
            if set(strings_of(transformation.get("inputRefs"))) != set(strings_of(derived.get("derivedFromClaimRefs"))):
                findings.append(("issue", f"transformation {transformation_id} inputs must match derived claim lineage"))
            if transformation.get("methodRef") != derived.get("methodRef"):
                findings.append(("issue", f"transformation {transformation_id} method must match derived claim method"))
        if transformation.get("lossy") is True and not strings_of(transformation.get("limitations")):
            findings.append(("issue", f"lossy transformation {transformation_id} requires limitations"))
    for claim_id in sorted(derived_claim_ids):
        if derivation_outputs.get(claim_id) != 1:
            findings.append(("issue", f"derived claim {claim_id} requires exactly one consistent derivation transformation"))

    unresolved_material = False
    conflict_ids: set[str] = set()
    for index, raw_conflict in enumerate(list_of(packet.get("conflicts"))):
        conflict = object_of(raw_conflict)
        conflict_id = str(conflict.get("conflictId"))
        if conflict_id in conflict_ids:
            findings.append(("issue", f"duplicate conflictId: {conflict_id}"))
        conflict_ids.add(conflict_id)
        missing = set(strings_of(conflict.get("claimRefs"))) - all_claim_ids
        if missing:
            findings.append(("issue", f"conflicts[{index}] references unknown claims: {', '.join(sorted(missing))}"))
        if conflict.get("policyRef") != authority_policy_ref:
            findings.append(("issue", f"conflict {conflict_id} does not bind the Projection authority policy"))
        unresolved_material = unresolved_material or (conflict.get("material") is True and conflict.get("status") == "unresolved")

    view = object_of(packet.get("view"))
    ordered_claims = strings_of(view.get("orderedClaimRefs"))
    missing_view = set(ordered_claims) - all_claim_ids
    if missing_view:
        findings.append(("issue", f"view references unknown claims: {', '.join(sorted(missing_view))}"))
    if view.get("phase") != object_of(packet.get("task")).get("phase"):
        findings.append(("issue", "view.phase must match task.phase"))
    role_sections = {
        "constraints": "constraint",
        "decisions": "decision",
        "procedures": "procedure",
        "interfaces": "interface",
        "risks": "risk",
        "exceptions": "exception",
        "assumptions": "assumption",
    }
    section_claims: set[str] = set(strings_of(view.get("facts")))
    for field, role in role_sections.items():
        for claim_id in strings_of(view.get(field)):
            section_claims.add(claim_id)
            if claim_id in claim_by_id and role not in strings_of(claim_by_id[claim_id].get("knowledgeRoles")):
                findings.append(("issue", f"view.{field} claim {claim_id} lacks the {role} role"))
    for claim_id in strings_of(view.get("facts")):
        if claim_id in claim_by_id and claim_by_id[claim_id].get("epistemicKind") != "fact":
            findings.append(("issue", f"view.facts claim {claim_id} is not epistemic fact"))
    if not section_claims.issubset(set(ordered_claims)):
        findings.append(("issue", "every view section claim must appear in orderedClaimRefs"))
    excluded_refs = {str(object_of(item).get("candidateRef")) for item in list_of(packet.get("exclusions"))}
    overlap = set(ordered_claims) & excluded_refs
    if overlap:
        findings.append(("issue", f"selected view and exclusions overlap: {', '.join(sorted(overlap))}"))
    undisposed_claims = all_claim_ids - set(ordered_claims) - excluded_refs
    if undisposed_claims:
        findings.append(
            (
                "issue",
                "every Projection claim must be selected in the phase view or explicitly excluded: "
                + ", ".join(sorted(undisposed_claims)),
            )
        )

    dimensions: set[str] = set()
    results: list[str] = []
    evaluation_ids: set[str] = set()
    for raw_evaluation in list_of(packet.get("evaluations")):
        evaluation = object_of(raw_evaluation)
        evaluation_id = str(evaluation.get("evaluationId"))
        if evaluation_id in evaluation_ids:
            findings.append(("issue", f"duplicate evaluationId: {evaluation_id}"))
        evaluation_ids.add(evaluation_id)
        dimensions.add(str(evaluation.get("dimension")))
        results.append(str(evaluation.get("result")))
    required_dimensions = {"applicability", "source_coverage"}
    if derived_claim_ids:
        required_dimensions.add("derivation_validity")
    if object_of(packet.get("task")).get("riskClass") in {"high", "critical"}:
        required_dimensions |= {"safety", "privacy", "freshness"}
    missing_dimensions = required_dimensions - dimensions
    if missing_dimensions:
        findings.append(("issue", f"evaluations omit required dimensions: {', '.join(sorted(missing_dimensions))}"))
    assurance = packet.get("assuranceDecision")
    if unresolved_material and assurance == "accepted":
        findings.append(("issue", "unresolved material conflicts cannot produce an accepted Projection"))
    selected_rejected = {
        claim_id
        for claim_id in ordered_claims
        if claim_id in derived_claim_by_id and derived_claim_by_id[claim_id].get("verificationState") == "rejected"
    }
    if selected_rejected and assurance != "quarantine":
        findings.append(("issue", f"rejected derived claims require a quarantined Projection: {', '.join(sorted(selected_rejected))}"))
    any_rejected_derived = {
        claim_id
        for claim_id, claim in derived_claim_by_id.items()
        if claim.get("verificationState") == "rejected"
    }
    if any_rejected_derived and assurance == "accepted":
        findings.append(("issue", "accepted Projection cannot contain rejected derived claims"))
    selected_unaccepted = {
        claim_id
        for claim_id in ordered_claims
        if claim_id in derived_claim_by_id and derived_claim_by_id[claim_id].get("verificationState") != "accepted"
    }
    if selected_unaccepted and assurance == "accepted":
        findings.append(("issue", "accepted Projection requires accepted verification for every selected derived claim"))
    selected_rejected_transformations = {
        claim_id
        for claim_id in ordered_claims
        if transformation_review_by_output.get(claim_id) == "rejected"
    }
    if selected_rejected_transformations and assurance != "quarantine":
        findings.append(("issue", "rejected transformations for selected claims require a quarantined Projection"))
    if assurance == "accepted" and any(
        transformation_review_by_output.get(claim_id) not in {None, "accepted"}
        for claim_id in ordered_claims
    ):
        findings.append(("issue", "accepted Projection requires accepted transformations for selected outputs"))
    if "fail" in results and assurance != "quarantine":
        findings.append(("issue", "failed evaluation requires a quarantined Projection"))
    if assurance == "accepted" and "limited" in results:
        findings.append(("issue", "accepted Projection requires unqualified evaluations"))

    if strings_of(object_of(packet.get("provenance")).get("inputDigests")) != snapshot_digests:
        findings.append(("issue", "provenance.inputDigests must match source snapshot digest order"))
    integrity = object_of(packet.get("integrity"))
    if not DIGEST.fullmatch(str(integrity.get("projectionDigest", ""))):
        findings.append(("issue", "integrity.projectionDigest is invalid"))
    elif integrity.get("projectionDigest") != computed_packet_digest(packet):
        findings.append(("issue", "integrity.projectionDigest does not match canonical Projection content"))
    for pointer in walk_sensitive(packet):
        findings.append(("issue", f"forbidden sensitive or runtime-private field/value: {pointer}"))
    return findings


def check_execution_context(packet: dict[str, Any], projection_record: dict[str, Any] | None = None) -> list[Finding]:
    findings = check_schema(packet)
    if packet.get("kind") != EXECUTION_CONTEXT_KIND:
        findings.append(("issue", f"kind must be {EXECUTION_CONTEXT_KIND}"))
    check_repository(packet, findings)
    if packet.get("authorityEffect") != "none":
        findings.append(("issue", "authorityEffect must be none"))

    projection = object_of(packet.get("projection"))
    available = strings_of(projection.get("availableClaimRefs"))
    selected = strings_of(packet.get("selectedClaimRefs"))
    unknown_selected = set(selected) - set(available)
    if unknown_selected:
        findings.append(("issue", f"execution context selects unknown Projection claims: {', '.join(sorted(unknown_selected))}"))
    if projection_record is None:
        findings.append(("issue", "execution context requires the bound Projection record for immutable cross-validation"))
    else:
        for severity, message in check_projection(projection_record):
            findings.append((severity, f"bound Projection is invalid: {message}"))
        if projection_record.get("kind") != PROJECTION_KIND:
            findings.append(("issue", "bound Projection record kind is invalid"))
        if projection.get("projectionId") != projection_record.get("projectionId"):
            findings.append(("issue", "execution context projectionId does not match the bound Projection record"))
        if projection.get("projectionRevisionRef") != projection_record.get("projectionRevisionRef"):
            findings.append(("issue", "execution context projectionRevisionRef does not match the bound Projection record"))
        projection_integrity = object_of(projection_record.get("integrity"))
        if projection.get("projectionDigest") != projection_integrity.get("projectionDigest"):
            findings.append(("issue", "execution context projectionDigest does not match the bound Projection record"))
        if object_of(packet.get("repository")) != object_of(projection_record.get("repository")):
            findings.append(("issue", "execution context repository does not match the bound Projection record"))
        if available != strings_of(object_of(projection_record.get("view")).get("orderedClaimRefs")):
            findings.append(("issue", "execution context availableClaimRefs must match the bound Projection view order"))
        expected_conflicts = [str(object_of(item).get("conflictId")) for item in list_of(projection_record.get("conflicts"))]
        if strings_of(projection.get("availableConflictRefs")) != expected_conflicts:
            findings.append(("issue", "execution context availableConflictRefs must match the bound Projection conflicts"))
        if strings_of(projection.get("availableUnknownRefs")) != strings_of(projection_record.get("unknowns")):
            findings.append(("issue", "execution context availableUnknownRefs must match the bound Projection unknowns"))
        if projection.get("assuranceDecision") != projection_record.get("assuranceDecision"):
            findings.append(("issue", "execution context Projection assurance does not match the bound Projection record"))
        if projection.get("riskClass") != object_of(projection_record.get("task")).get("riskClass"):
            findings.append(("issue", "execution context Projection riskClass does not match the bound Projection record"))
    omitted = [object_of(item) for item in list_of(packet.get("omissions"))]
    omitted_refs = [str(item.get("claimRef")) for item in omitted]
    if len(omitted_refs) != len(set(omitted_refs)):
        findings.append(("issue", "omissions claimRef values must be unique"))
    overlap = set(selected) & set(omitted_refs)
    if overlap:
        findings.append(("issue", f"selected and omitted claims overlap: {', '.join(sorted(overlap))}"))
    if set(selected) | set(omitted_refs) != set(available):
        findings.append(("issue", "selectedClaimRefs and omissions must partition projection.availableClaimRefs"))

    for field, available_field in (("conflictTreatments", "availableConflictRefs"), ("unknownTreatments", "availableUnknownRefs")):
        treatments = [object_of(item) for item in list_of(packet.get(field))]
        treatment_refs = [str(item.get("ref")) for item in treatments]
        expected_refs = strings_of(projection.get(available_field))
        if len(treatment_refs) != len(set(treatment_refs)):
            findings.append(("issue", f"{field} refs must be unique"))
        if set(treatment_refs) != set(expected_refs):
            findings.append(("issue", f"{field} must treat every available Projection ref exactly once"))
        if any(item.get("disposition") == "omitted" for item in treatments) and packet.get("assuranceDecision") == "accepted":
            findings.append(("issue", f"accepted execution context cannot omit {field}"))

    excerpt_ids: set[str] = set()
    excerpt_claims_by_id: dict[str, set[str]] = {}
    excerpt_claims: list[str] = []
    orders: list[int] = []
    tokens = 0
    byte_count = 0
    excerpts = list_of(packet.get("orderedExcerpts"))
    for index, raw_excerpt in enumerate(excerpts):
        excerpt = object_of(raw_excerpt)
        excerpt_id = str(excerpt.get("excerptId"))
        if excerpt_id in excerpt_ids:
            findings.append(("issue", f"duplicate excerptId: {excerpt_id}"))
        excerpt_ids.add(excerpt_id)
        current_excerpt_claims = strings_of(excerpt.get("claimRefs"))
        excerpt_claims_by_id[excerpt_id] = set(current_excerpt_claims)
        excerpt_claims.extend(current_excerpt_claims)
        if isinstance(excerpt.get("order"), int):
            orders.append(excerpt["order"])
        if isinstance(excerpt.get("tokenCount"), int):
            tokens += excerpt["tokenCount"]
        if isinstance(excerpt.get("byteCount"), int):
            byte_count += excerpt["byteCount"]
        missing = set(strings_of(excerpt.get("claimRefs"))) - set(selected)
        if missing:
            findings.append(("issue", f"orderedExcerpts[{index}] contains unselected claims: {', '.join(sorted(missing))}"))
    if orders and sorted(orders) != list(range(1, len(orders) + 1)):
        findings.append(("issue", "orderedExcerpts order must be unique and contiguous from 1"))
    if excerpt_claims != selected:
        findings.append(("issue", "orderedExcerpts claim order must exactly match selectedClaimRefs"))

    budget = object_of(packet.get("budget"))
    actual = {
        "usedClaims": len(selected),
        "usedExcerpts": len(excerpts),
        "usedTokens": tokens,
        "usedBytes": byte_count,
    }
    for used_field, value in actual.items():
        if budget.get(used_field) != value:
            findings.append(("issue", f"budget.{used_field} must equal measured context use"))
    for used_field, max_field in (("usedClaims", "maxClaims"), ("usedExcerpts", "maxExcerpts"), ("usedTokens", "maxTokens"), ("usedBytes", "maxBytes")):
        if isinstance(budget.get(used_field), int) and isinstance(budget.get(max_field), int) and budget[used_field] > budget[max_field]:
            findings.append(("issue", f"budget.{used_field} exceeds {max_field}"))

    transformation_ids: set[str] = set()
    compression_states: list[str] = []
    for index, raw_transformation in enumerate(list_of(packet.get("compressionTransformations"))):
        transformation = object_of(raw_transformation)
        transformation_id = str(transformation.get("transformationId"))
        if transformation_id in transformation_ids:
            findings.append(("issue", f"duplicate compression transformationId: {transformation_id}"))
        transformation_ids.add(transformation_id)
        compression_states.append(str(transformation.get("reviewState")))
        missing = set(strings_of(transformation.get("inputClaimRefs"))) - set(selected)
        if missing:
            findings.append(("issue", f"compression transformation {transformation_id} references unselected claims: {', '.join(sorted(missing))}"))
        output_excerpt_ref = str(transformation.get("outputExcerptRef"))
        if output_excerpt_ref not in excerpt_ids:
            findings.append(("issue", f"compressionTransformations[{index}] outputExcerptRef is unknown"))
        elif set(strings_of(transformation.get("inputClaimRefs"))) != excerpt_claims_by_id[output_excerpt_ref]:
            findings.append(
                (
                    "issue",
                    f"compression transformation {transformation_id} inputs must exactly match output excerpt claimRefs",
                )
            )
        if transformation.get("lossy") is True and not strings_of(transformation.get("limitations")):
            findings.append(("issue", f"lossy compression transformation {transformation_id} requires limitations"))

    validation_ids: set[str] = set()
    dimensions: set[str] = set()
    results: list[str] = []
    for raw_validation in list_of(packet.get("validations")):
        validation = object_of(raw_validation)
        validation_id = str(validation.get("validationId"))
        if validation_id in validation_ids:
            findings.append(("issue", f"duplicate validationId: {validation_id}"))
        validation_ids.add(validation_id)
        dimensions.add(str(validation.get("dimension")))
        results.append(str(validation.get("result")))
    required_dimensions = {"projection_binding", "budget", "safety"}
    if projection.get("riskClass") in {"high", "critical"}:
        required_dimensions.add("privacy")
    missing_dimensions = required_dimensions - dimensions
    if missing_dimensions:
        findings.append(("issue", f"validations omit required dimensions: {', '.join(sorted(missing_dimensions))}"))

    safety = object_of(packet.get("safety"))
    if safety.get("toolAuthorityMode") != "application_owned":
        findings.append(("issue", "safety.toolAuthorityMode must be application_owned"))
    assurance = packet.get("assuranceDecision")
    if safety.get("injectionDisposition") == "quarantined" and assurance != "quarantine":
        findings.append(("issue", "quarantined injection requires a quarantined execution context"))
    if "fail" in results and assurance != "quarantine":
        findings.append(("issue", "failed validation requires a quarantined execution context"))
    if assurance == "accepted" and ("limited" in results or any(item.get("material") is True for item in omitted)):
        findings.append(("issue", "accepted execution context cannot hide limited validation or material omission"))
    if projection.get("assuranceDecision") == "quarantine" and assurance != "quarantine":
        findings.append(("issue", "quarantined Projection requires a quarantined execution context"))
    if projection.get("assuranceDecision") != "accepted" and assurance == "accepted":
        findings.append(("issue", "execution context assurance cannot exceed the bound Projection assurance"))
    if "rejected" in compression_states and assurance != "quarantine":
        findings.append(("issue", "rejected compression transformation requires a quarantined execution context"))
    if assurance == "accepted" and any(state != "accepted" for state in compression_states):
        findings.append(("issue", "accepted execution context requires accepted compression transformations"))

    projection_digest = str(projection.get("projectionDigest"))
    if strings_of(object_of(packet.get("provenance")).get("inputDigests")) != [projection_digest]:
        findings.append(("issue", "provenance.inputDigests must contain only the bound Projection digest"))
    integrity = object_of(packet.get("integrity"))
    if not DIGEST.fullmatch(str(integrity.get("contextDigest", ""))):
        findings.append(("issue", "integrity.contextDigest is invalid"))
    elif integrity.get("contextDigest") != computed_packet_digest(packet):
        findings.append(("issue", "integrity.contextDigest does not match canonical execution context content"))
    for pointer in walk_sensitive(packet):
        findings.append(("issue", f"forbidden sensitive or runtime-private field/value: {pointer}"))
    return findings


def check_context(packet: dict[str, Any], projection_record: dict[str, Any] | None = None) -> list[Finding]:
    if packet.get("kind") == CONTEXT_V2_KIND:
        return check_context_v2(packet)
    if packet.get("kind") == PROJECTION_KIND:
        return check_projection(packet)
    if packet.get("kind") == EXECUTION_CONTEXT_KIND:
        return check_execution_context(packet, projection_record)
    return check_context_v1(packet)


def check_change_set(packet: dict[str, Any]) -> list[Finding]:
    findings = check_schema(packet)
    if packet.get("kind") != CHANGE_KIND:
        findings.append(("issue", f"kind must be {CHANGE_KIND}"))
    check_repository(packet, findings)
    if packet.get("authorityEffect") != "none":
        findings.append(("issue", "authorityEffect must be none"))

    catalog = object_of(packet.get("catalogBase"))
    if not DIGEST.fullmatch(str(catalog.get("digest", ""))):
        findings.append(("issue", "catalogBase.digest must be sha256:<64 lowercase hex>"))

    operations = list_of(packet.get("operations"))
    if not operations:
        findings.append(("issue", "at least one knowledge operation is required"))
    operation_ids: set[str] = set()
    locators: set[str] = set()
    authors: set[str] = set()
    for index, raw_operation in enumerate(operations):
        operation = object_of(raw_operation)
        operation_id = operation.get("operationId")
        if not isinstance(operation_id, str) or not operation_id:
            findings.append(("issue", f"operations[{index}].operationId is required"))
        elif operation_id in operation_ids:
            findings.append(("issue", f"duplicate operationId: {operation_id}"))
        else:
            operation_ids.add(operation_id)

        action = operation.get("action")
        target = object_of(operation.get("targetContentRef"))
        locator = target.get("locator")
        if not portable_locator(locator):
            findings.append(("issue", f"operations[{index}] has a non-portable target locator"))
        elif locator in locators:
            findings.append(("issue", f"duplicate target locator: {locator}"))
        else:
            locators.add(str(locator))
        expected = target.get("expectedDigest")
        if action == "add" and expected is not None:
            findings.append(("issue", f"operations[{index}] add must not have expectedDigest"))
        if action in {"update", "supersede", "archive"} and not DIGEST.fullmatch(str(expected or "")):
            findings.append(("issue", f"operations[{index}] {action} requires expectedDigest"))
        if not DIGEST.fullmatch(str(target.get("proposedDigest", ""))):
            findings.append(("issue", f"operations[{index}] proposedDigest is invalid"))
        replacement = operation.get("replacementKnowledgeId")
        if action == "supersede" and (not replacement or replacement == operation.get("knowledgeId")):
            findings.append(("issue", f"operations[{index}] supersede requires a distinct replacementKnowledgeId"))
        if action != "supersede" and replacement is not None:
            findings.append(("warning", f"operations[{index}] replacementKnowledgeId is ignored for {action}"))
        if not strings_of(operation.get("sourceRefs")):
            findings.append(("issue", f"operations[{index}] requires sourceRefs"))
        if not strings_of(operation.get("conflictDomains")):
            findings.append(("issue", f"operations[{index}] requires conflictDomains"))
        author = operation.get("authorAssignmentRef")
        if isinstance(author, str) and author:
            authors.add(author)
        else:
            findings.append(("issue", f"operations[{index}] requires authorAssignmentRef"))
        if not operation.get("worktreeRef"):
            findings.append(("issue", f"operations[{index}] requires worktreeRef"))

    publication = object_of(packet.get("publication"))
    state = publication.get("state")
    validator = publication.get("validatorRef")
    owner = publication.get("publicationOwnerRef")
    if state in {"validated", "claimed", "published"}:
        for field in ("targetClaimRef", "validatorRef", "publicationOwnerRef"):
            if not publication.get(field):
                findings.append(("issue", f"publication.{field} is required in {state} state"))
        if validator in authors:
            findings.append(("issue", "publication validator must differ from every author assignment"))
        if validator and owner and validator == owner:
            findings.append(("issue", "publication validator and publication owner must differ"))
    if state == "published" and not publication.get("receiptRef"):
        findings.append(("issue", "published change set requires publication.receiptRef"))

    for pointer in walk_sensitive(packet):
        findings.append(("issue", f"forbidden sensitive or runtime-private field/value: {pointer}"))
    return findings


def load(path: Path) -> dict[str, Any]:
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, dict):
        raise ValueError(f"{path} must contain a JSON object")
    return value


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--context", type=Path)
    parser.add_argument("--projection", type=Path)
    parser.add_argument("--change-set", type=Path)
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()
    if args.context is None and args.change_set is None:
        parser.error("at least one of --context or --change-set is required")

    findings: list[tuple[str, str, str]] = []
    try:
        projection_record = load(args.projection) if args.projection is not None else None
        if args.context is not None:
            findings.extend(
                ("context", severity, message)
                for severity, message in check_context(load(args.context), projection_record)
            )
        if args.change_set is not None:
            findings.extend(("change-set", severity, message) for severity, message in check_change_set(load(args.change_set)))
    except (OSError, ValueError, json.JSONDecodeError) as error:
        findings.append(("input", "issue", str(error)))

    if args.format == "json":
        print(json.dumps({"findings": [{"record": record, "severity": severity, "message": message} for record, severity, message in findings]}, indent=2))
    else:
        print("# Knowledge Contract Check")
        print("\n- ok" if not findings else "")
        for record, severity, message in findings:
            print(f"- {severity} [{record}]: {message}")

    issues = any(severity == "issue" for _, severity, _ in findings)
    warnings = any(severity == "warning" for _, severity, _ in findings)
    return 1 if issues or (args.strict and warnings) else 0


if __name__ == "__main__":
    raise SystemExit(main())
