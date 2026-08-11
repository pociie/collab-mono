#!/usr/bin/env python3
"""Report-only checks for provider-neutral knowledge context and change records."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any


CONTEXT_KIND = "knowledge-context/v1"
CHANGE_KIND = "knowledge-change-set/v1"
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


def check_context(packet: dict[str, Any]) -> list[Finding]:
    findings: list[Finding] = []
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


def check_change_set(packet: dict[str, Any]) -> list[Finding]:
    findings: list[Finding] = []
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
    parser.add_argument("--change-set", type=Path)
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()
    if args.context is None and args.change_set is None:
        parser.error("at least one of --context or --change-set is required")

    findings: list[tuple[str, str, str]] = []
    try:
        if args.context is not None:
            findings.extend(("context", severity, message) for severity, message in check_context(load(args.context)))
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
