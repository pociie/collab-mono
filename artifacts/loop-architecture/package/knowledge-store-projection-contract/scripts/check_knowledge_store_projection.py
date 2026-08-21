#!/usr/bin/env python3
"""Validate provider-neutral knowledge catalog, corpus Projection, and sync records."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any


DIGEST = re.compile(r"^sha256:[0-9a-f]{64}$")
ABSOLUTE = re.compile(
    r"(?<![:A-Za-z0-9._-])/(?!/)(?:Users|home|root|private|tmp|var|etc|opt|Volumes)(?:/[^\s,;)\]}`'\"<>]*)?"
    r"|(?<![:A-Za-z0-9._-])/(?!/)(?:[A-Za-z0-9._~-]+/)+[A-Za-z0-9._~-]+"
    r"|(?<![A-Za-z0-9])[A-Za-z]:[\\/][^\s,;)\]}`'\"<>]*"
    r"|(?<![:\\/A-Za-z0-9])(?:\\\\|//)[^\\/\s]+[\\/][^\\/\s]+"
    r"|(?<![A-Za-z0-9._-])~[\\/][^\s,;)\]}`'\"<>]*"
)
FORBIDDEN_KEYS = {
    "provider", "endpoint", "workspace", "corpusworkspace", "querymode",
    "rawresponse", "score", "documentscore", "embeddingmodel", "prompt",
    "transcript", "reasoning", "terminalhandle", "runtimehandle", "credential",
    "secret", "apikey", "accesstoken",
}
SENSITIVE_VALUE = re.compile(
    r"\b(?:credential|secret|password|api[-_ ]?key|access[-_ ]?token|"
    r"auth[-_ ]?token|client[-_ ]?secret|bearer[-_ ]?token|raw[-_ ]?prompt|"
    r"transcript|private[-_ ]?reasoning|terminal[-_ ]?handle|runtime[-_ ]?handle)\b",
    re.IGNORECASE,
)
SECRET_SHAPE = re.compile(
    r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"
    r"|\bAKIA[0-9A-Z]{16}\b"
    r"|\bgh[pousr]_[A-Za-z0-9]{20,}\b"
    r"|\bxox[baprs]-[A-Za-z0-9-]{16,}\b"
    r"|\bsk-(?:proj-|test-)?[A-Za-z0-9_-]{16,}\b"
    r"|\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b"
)
MECHANISM_VALUE = re.compile(
    r"(?:^|[:/_= .-])(?:lightrag|query[-_ ]?(?:mode|strategy)|"
    r"(?:dense|sparse)[-_ ]?query|endpoint(?:[-_ ]?(?:url|uri|id))?|"
    r"tenant[-_ ]?workspace|storage(?:[-_ ]?(?:id|path|bucket))?|"
    r"index(?:[-_ ]?(?:id|name|path))?|corpus[-_ ]?workspace|"
    r"private[-_]?workspace|raw[-_]?response|document[-_]?score|embedding[-_]?model|"
    r"hybrid|provider[:/=][A-Za-z0-9._-]+)(?:$|[:/_= .-])",
    re.IGNORECASE,
)
PACKAGE = Path(__file__).resolve().parents[1]
SCHEMAS = {
    "catalog": json.loads((PACKAGE / "schemas" / "knowledge-source-catalog.schema.json").read_text(encoding="utf-8")),
    "projection": json.loads((PACKAGE / "schemas" / "knowledge-corpus-projection.schema.json").read_text(encoding="utf-8")),
    "sync": json.loads((PACKAGE / "schemas" / "knowledge-corpus-sync-observation.schema.json").read_text(encoding="utf-8")),
}


def require_keys(value: dict[str, Any], keys: set[str], label: str) -> list[str]:
    return [f"{label}.{key} is required" for key in sorted(keys - set(value))]


def load(path: Path) -> dict[str, Any]:
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, dict):
        raise ValueError(f"{path} must contain an object")
    return value


def normalized(value: str) -> str:
    return re.sub(r"[^a-z]", "", value.lower())


def inspect_portability(value: Any, pointer: str = "$", field: str = "") -> list[str]:
    findings: list[str] = []
    if isinstance(value, dict):
        for key, child in value.items():
            if normalized(key) in FORBIDDEN_KEYS:
                findings.append(f"provider, private, or sensitive field is forbidden: {pointer}.{key}")
            findings.extend(inspect_portability(child, f"{pointer}.{key}", key))
    elif isinstance(value, list):
        for index, child in enumerate(value):
            findings.extend(inspect_portability(child, f"{pointer}[{index}]", field))
    elif isinstance(value, str):
        if ABSOLUTE.search(value):
            findings.append(f"absolute local path is forbidden: {pointer}")
        if SENSITIVE_VALUE.search(value):
            findings.append(f"sensitive or runtime-private value is forbidden: {pointer}")
        if SECRET_SHAPE.search(value):
            findings.append(f"secret-shaped value is forbidden: {pointer}")
        portable_value = (
            value.lower()
            .replace("provider-neutral", "")
            .replace("workspace-memory", "")
            .replace("adapter-private", "")
        )
        if MECHANISM_VALUE.search(portable_value):
            findings.append(f"provider or adapter-private value is forbidden: {pointer}")
    return findings


def validate_schema(value: Any, schema: dict[str, Any], pointer: str = "$") -> list[str]:
    findings: list[str] = []
    expected_type = schema.get("type")
    type_matches = {
        "object": isinstance(value, dict),
        "array": isinstance(value, list),
        "string": isinstance(value, str),
        "boolean": isinstance(value, bool),
    }
    if expected_type in type_matches and not type_matches[expected_type]:
        return [f"{pointer} must be {expected_type}"]
    if "const" in schema and value != schema["const"]:
        findings.append(f"{pointer} must equal {schema['const']!r}")
    if "enum" in schema and value not in schema["enum"]:
        findings.append(f"{pointer} is not an allowed value")
    if isinstance(value, str):
        if len(value) < schema.get("minLength", 0):
            findings.append(f"{pointer} is shorter than minLength")
        if schema.get("pattern") and re.search(schema["pattern"], value) is None:
            findings.append(f"{pointer} does not match the required pattern")
    if isinstance(value, list):
        if len(value) < schema.get("minItems", 0):
            findings.append(f"{pointer} has fewer than minItems")
        if schema.get("uniqueItems"):
            identities = [json.dumps(item, sort_keys=True) for item in value]
            if len(identities) != len(set(identities)):
                findings.append(f"{pointer} must contain unique items")
        item_schema = schema.get("items")
        if isinstance(item_schema, dict):
            for index, item in enumerate(value):
                findings.extend(validate_schema(item, item_schema, f"{pointer}[{index}]"))
    if isinstance(value, dict):
        properties = schema.get("properties", {})
        for key in schema.get("required", []):
            if key not in value:
                findings.append(f"{pointer}.{key} is required")
        if schema.get("additionalProperties") is False:
            for key in sorted(set(value) - set(properties)):
                findings.append(f"{pointer}.{key} is not allowed")
        for key, child in value.items():
            child_schema = properties.get(key)
            if isinstance(child_schema, dict):
                findings.extend(validate_schema(child, child_schema, f"{pointer}.{key}"))
    return findings


def check_catalog(catalog: dict[str, Any]) -> list[str]:
    schema_findings = validate_schema(catalog, SCHEMAS["catalog"], "catalog")
    if schema_findings:
        return schema_findings
    findings = inspect_portability(catalog, "catalog")
    findings += require_keys(
        catalog,
        {"kind", "catalogId", "repository", "purpose", "admissionPolicyRef", "sources", "integrity", "authorityEffect"},
        "catalog",
    )
    if catalog.get("kind") != "knowledge-source-catalog/v1":
        findings.append("catalog kind must be knowledge-source-catalog/v1")
    if catalog.get("authorityEffect") != "none":
        findings.append("catalog authorityEffect must be none")
    sources = catalog.get("sources") if isinstance(catalog.get("sources"), list) else []
    source_ids: set[str] = set()
    knowledge_ids: set[str] = set()
    purpose = catalog.get("purpose")
    for index, source in enumerate(sources):
        if not isinstance(source, dict):
            findings.append(f"sources[{index}] must be an object")
            continue
        source_id = str(source.get("sourceId", ""))
        knowledge_id = str(source.get("knowledgeId", ""))
        if not source_id or source_id in source_ids:
            findings.append(f"sources[{index}] sourceId is missing or duplicate")
        if not knowledge_id or knowledge_id in knowledge_ids:
            findings.append(f"sources[{index}] knowledgeId is missing or duplicate")
        source_ids.add(source_id)
        knowledge_ids.add(knowledge_id)
        locator = str(source.get("locator", ""))
        if not locator or ABSOLUTE.search(locator):
            findings.append(f"sources[{index}] locator is not portable")
        if not DIGEST.fullmatch(str(source.get("contentDigest", ""))):
            findings.append(f"sources[{index}] contentDigest is invalid")
        source_class = source.get("sourceClass")
        admission = source.get("admission") if isinstance(source.get("admission"), dict) else {}
        disposition = admission.get("disposition")
        if source_class in {"generated_artifact", "runtime_private"} and disposition == "admitted":
            findings.append(f"sources[{index}] {source_class} must not be admitted")
        if source_class == "historical_plan" and disposition == "admitted" and purpose == "current_context":
            findings.append(f"sources[{index}] historical plan cannot satisfy current context by default")
        if source.get("sensitivity") == "unknown" and disposition == "admitted":
            findings.append(f"sources[{index}] unknown sensitivity must not be admitted")
    integrity = catalog.get("integrity") if isinstance(catalog.get("integrity"), dict) else {}
    if not DIGEST.fullmatch(str(integrity.get("catalogDigest", ""))):
        findings.append("catalog integrity.catalogDigest is invalid")
    return findings


def check_projection(projection: dict[str, Any], catalog: dict[str, Any]) -> list[str]:
    schema_findings = validate_schema(projection, SCHEMAS["projection"], "projection")
    if schema_findings:
        return schema_findings
    findings = inspect_portability(projection, "projection")
    findings += require_keys(
        projection,
        {"kind", "projectionId", "catalog", "admissionPolicyRef", "items", "excludedSourceRefs", "providerNeutral", "integrity", "authorityEffect"},
        "projection",
    )
    if projection.get("kind") != "knowledge-corpus-projection/v1":
        findings.append("projection kind must be knowledge-corpus-projection/v1")
    if projection.get("authorityEffect") != "none" or projection.get("providerNeutral") is not True:
        findings.append("projection must be provider-neutral with authorityEffect none")
    catalog_binding = projection.get("catalog") if isinstance(projection.get("catalog"), dict) else {}
    catalog_integrity = catalog.get("integrity") if isinstance(catalog.get("integrity"), dict) else {}
    if catalog_binding.get("catalogId") != catalog.get("catalogId"):
        findings.append("projection catalogId does not match catalog")
    if catalog_binding.get("catalogDigest") != catalog_integrity.get("catalogDigest"):
        findings.append("projection catalogDigest does not match catalog")
    sources = {
        source.get("sourceId"): source
        for source in catalog.get("sources", [])
        if isinstance(source, dict) and source.get("sourceId")
    }
    item_ids: set[str] = set()
    for index, item in enumerate(projection.get("items", [])):
        if not isinstance(item, dict):
            findings.append(f"items[{index}] must be an object")
            continue
        item_id = str(item.get("itemId", ""))
        if not item_id or item_id in item_ids:
            findings.append(f"items[{index}] itemId is missing or duplicate")
        item_ids.add(item_id)
        source = sources.get(item.get("sourceId"))
        if source is None:
            findings.append(f"items[{index}] sourceId is absent from catalog")
            continue
        admission = source.get("admission") if isinstance(source.get("admission"), dict) else {}
        if admission.get("disposition") != "admitted":
            findings.append(f"items[{index}] source is not admitted")
        if item.get("sourceDigest") != source.get("contentDigest"):
            findings.append(f"items[{index}] sourceDigest does not match catalog")
        sensitivity_rank = {"public": 0, "internal": 1, "restricted": 2}
        sensitivity = source.get("sensitivity")
        access_class = item.get("accessClass")
        if sensitivity in sensitivity_rank and access_class in sensitivity_rank:
            if sensitivity_rank[access_class] < sensitivity_rank[sensitivity]:
                findings.append(
                    f"items[{index}] accessClass is less restrictive than source sensitivity"
                )
        if source.get("lifecycleStatus") in {"superseded", "archived"} and item.get(
            "deletionDisposition"
        ) == "retain":
            findings.append(f"items[{index}] inactive source cannot retain a corpus item")
        transformation = item.get("transformation") if isinstance(item.get("transformation"), dict) else {}
        if transformation.get("lossy") and not transformation.get("limitations"):
            findings.append(f"items[{index}] lossy transformation requires limitations")
    return findings


def check_sync(sync: dict[str, Any], catalog: dict[str, Any], projection: dict[str, Any]) -> list[str]:
    schema_findings = validate_schema(sync, SCHEMAS["sync"], "sync")
    if schema_findings:
        return schema_findings
    findings = inspect_portability(sync, "sync")
    findings += require_keys(
        sync,
        {"kind", "observationId", "catalog", "projection", "sourceFreshness", "projectionSynchronization", "tombstoneSourceRefs", "missingSourceRefs", "recommendation", "reasonCodes", "authorityEffect"},
        "sync",
    )
    if sync.get("kind") != "knowledge-corpus-sync-observation/v1":
        findings.append("sync kind must be knowledge-corpus-sync-observation/v1")
    if sync.get("authorityEffect") != "none":
        findings.append("sync authorityEffect must be none")
    catalog_binding = sync.get("catalog") if isinstance(sync.get("catalog"), dict) else {}
    projection_binding = sync.get("projection") if isinstance(sync.get("projection"), dict) else {}
    if catalog_binding.get("catalogId") != catalog.get("catalogId"):
        findings.append("sync catalogId does not match catalog")
    catalog_integrity = catalog.get("integrity") if isinstance(catalog.get("integrity"), dict) else {}
    if catalog_binding.get("catalogDigest") != catalog_integrity.get("catalogDigest"):
        findings.append("sync catalogDigest does not match catalog")
    if projection_binding.get("projectionId") != projection.get("projectionId"):
        findings.append("sync projectionId does not match projection")
    projection_integrity = projection.get("integrity") if isinstance(projection.get("integrity"), dict) else {}
    if projection_binding.get("projectionDigest") != projection_integrity.get("projectionDigest"):
        findings.append("sync projectionDigest does not match projection")
    state = sync.get("projectionSynchronization")
    recommendation = sync.get("recommendation")
    if state in {"stale", "rebuild_required"} and recommendation == "use_current_projection":
        findings.append("stale or rebuild-required Projection cannot be recommended for current use")
    if sync.get("sourceFreshness") in {"stale", "unknown"} and recommendation == "use_current_projection":
        findings.append("stale or unknown source freshness cannot be hidden by Projection synchronization")
    if (sync.get("tombstoneSourceRefs") or sync.get("missingSourceRefs")) and recommendation == "use_current_projection":
        findings.append("tombstones or missing sources require rebuild, reclassification, or stop")
    catalog_source_ids = {
        source.get("sourceId") for source in catalog.get("sources", []) if isinstance(source, dict)
    }
    tombstones = set(sync.get("tombstoneSourceRefs") or [])
    unknown_tombstones = tombstones - catalog_source_ids
    if unknown_tombstones:
        findings.append("tombstoneSourceRefs must resolve to catalog sources")
    items_by_source: dict[str, list[dict[str, Any]]] = {}
    for item in projection.get("items", []):
        if isinstance(item, dict) and item.get("sourceId"):
            items_by_source.setdefault(str(item["sourceId"]), []).append(item)
    for source_ref in tombstones:
        if any(
            item.get("deletionDisposition") == "retain"
            for item in items_by_source.get(str(source_ref), [])
        ):
            findings.append(f"tombstoned source {source_ref} cannot retain a corpus item")
    for source_ref, items in items_by_source.items():
        if any(item.get("deletionDisposition") == "tombstone" for item in items) and source_ref not in tombstones:
            findings.append(
                f"tombstoned corpus item {source_ref} is absent from sync tombstones"
            )
    return findings


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--catalog", type=Path, required=True)
    parser.add_argument("--projection", type=Path, required=True)
    parser.add_argument("--sync", type=Path, required=True)
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()
    try:
        catalog = load(args.catalog)
        projection = load(args.projection)
        sync = load(args.sync)
        findings = check_catalog(catalog) + check_projection(projection, catalog) + check_sync(sync, catalog, projection)
    except (OSError, ValueError, json.JSONDecodeError) as error:
        findings = [str(error)]
    report = {
        "schemaVersion": "knowledge-store-projection-check-report/v1",
        "status": "report_only",
        "acceptedAsEvidence": not findings,
        "authorityEffect": "none",
        "findings": findings,
    }
    print(json.dumps(report, indent=2, ensure_ascii=False))
    return 1 if findings else 0


if __name__ == "__main__":
    raise SystemExit(main())
