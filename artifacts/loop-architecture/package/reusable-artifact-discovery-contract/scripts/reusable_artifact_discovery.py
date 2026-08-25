#!/usr/bin/env python3
"""Pure deterministic reusable-artifact discovery and context selection."""

from __future__ import annotations

import hashlib
import json
import math
import re
from collections import Counter
from pathlib import Path
from typing import Any


CATALOG_KIND = "reusable-artifact-catalog/v1"
REQUEST_KIND = "reusable-artifact-discovery-request/v1"
KINDS = {"workflow", "loop", "agent", "skill", "hook", "contract", "knowledge", "tool"}
STATUSES = {"draft", "current", "deprecated", "archived"}
RISKS = {"low", "medium", "high", "critical"}
CODE = re.compile(r"^[a-z0-9][a-z0-9._:-]*$")
DIGEST = re.compile(r"^sha256:[0-9a-f]{64}$")
TOKEN = re.compile(r"[a-z0-9가-힣]+", re.IGNORECASE)


def canonical_digest(value: Any) -> str:
    encoded = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return "sha256:" + hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def tokenize(value: str) -> list[str]:
    return [token.lower() for token in TOKEN.findall(value)]


def document_tokens(artifact: dict[str, Any]) -> list[str]:
    return (
        tokenize(artifact["title"]) * 3
        + tokenize(artifact["summary"])
        + tokenize(" ".join(artifact["tags"])) * 2
        + tokenize(" ".join(artifact["capabilities"])) * 2
        + tokenize(artifact["artifactId"])
    )


def _require(condition: bool, message: str) -> None:
    if not condition:
        raise ValueError(message)


def _unique_codes(value: Any, name: str) -> list[str]:
    _require(isinstance(value, list), f"{name} must be an array")
    _require(all(isinstance(item, str) and CODE.fullmatch(item) for item in value), f"{name} contains an invalid code")
    _require(len(value) == len(set(value)), f"{name} must be unique")
    return list(value)


def validate_catalog(value: Any) -> dict[str, Any]:
    _require(isinstance(value, dict), "catalog must be an object")
    expected = {"kind", "schemaVersion", "catalogId", "revision", "artifacts", "authorityEffect"}
    _require(set(value) == expected, "catalog fields must be closed")
    _require(value["kind"] == CATALOG_KIND, f"catalog kind must equal {CATALOG_KIND}")
    _require(value["schemaVersion"] == 1, "catalog schemaVersion must equal 1")
    _require(value["authorityEffect"] == "none", "catalog authorityEffect must equal none")
    _require(isinstance(value["catalogId"], str) and value["catalogId"], "catalogId is required")
    _require(isinstance(value["revision"], str) and value["revision"], "catalog revision is required")
    _require(isinstance(value["artifacts"], list) and value["artifacts"], "catalog artifacts must not be empty")
    ids: set[str] = set()
    expected_artifact = {
        "artifactId", "title", "summary", "kind", "status", "ownerRef", "sourceRef",
        "sourceDigest", "tags", "capabilities", "dependencies", "costUnits",
        "supportedRiskClasses", "authorityEffect",
    }
    for index, item in enumerate(value["artifacts"]):
        _require(isinstance(item, dict) and set(item) == expected_artifact, f"artifacts[{index}] fields must be closed")
        artifact_id = item["artifactId"]
        _require(isinstance(artifact_id, str) and CODE.fullmatch(artifact_id), f"artifacts[{index}].artifactId is invalid")
        _require(artifact_id not in ids, "artifactId must be unique")
        ids.add(artifact_id)
        for field in ("title", "summary", "ownerRef", "sourceRef"):
            _require(isinstance(item[field], str) and item[field], f"artifacts[{index}].{field} is required")
        _require(item["sourceRef"].startswith("artifacts/") and ".." not in item["sourceRef"].split("/"), "sourceRef must remain under artifacts")
        _require(isinstance(item["sourceDigest"], str) and DIGEST.fullmatch(item["sourceDigest"]), "sourceDigest is invalid")
        _require(item["kind"] in KINDS, "artifact kind is unknown")
        _require(item["status"] in STATUSES, "artifact status is unknown")
        _unique_codes(item["tags"], f"artifacts[{index}].tags")
        _unique_codes(item["capabilities"], f"artifacts[{index}].capabilities")
        _unique_codes(item["dependencies"], f"artifacts[{index}].dependencies")
        _require(isinstance(item["costUnits"], int) and 1 <= item["costUnits"] <= 1000, "costUnits is invalid")
        risks = item["supportedRiskClasses"]
        _require(isinstance(risks, list) and risks and len(risks) == len(set(risks)) and set(risks) <= RISKS, "supportedRiskClasses is invalid")
        _require(item["authorityEffect"] == "none", "artifact authorityEffect must equal none")
    by_id = {item["artifactId"]: item for item in value["artifacts"]}
    for item in value["artifacts"]:
        for dependency in item["dependencies"]:
            _require(dependency in by_id, f"{item['artifactId']} has missing dependency {dependency}")
            _require(dependency != item["artifactId"], "artifact cannot depend on itself")

    visiting: set[str] = set()
    visited: set[str] = set()
    def visit(artifact_id: str) -> None:
        if artifact_id in visiting:
            raise ValueError(f"dependency cycle includes {artifact_id}")
        if artifact_id in visited:
            return
        visiting.add(artifact_id)
        for dependency in sorted(by_id[artifact_id]["dependencies"]):
            visit(dependency)
        visiting.remove(artifact_id)
        visited.add(artifact_id)
    for artifact_id in sorted(by_id):
        visit(artifact_id)
    return value


def verify_catalog_sources(catalog_value: Any, repository_root: Path) -> None:
    """Verify source containment, existence, and byte digest at the trust edge."""
    catalog = validate_catalog(catalog_value)
    root = repository_root.resolve()
    for artifact in catalog["artifacts"]:
        source = (root / artifact["sourceRef"]).resolve()
        try:
            source.relative_to(root)
        except ValueError as error:
            raise ValueError(f"{artifact['artifactId']} source escapes repository root") from error
        if not source.is_file():
            raise ValueError(f"{artifact['artifactId']} source does not exist")
        actual = "sha256:" + hashlib.sha256(source.read_bytes()).hexdigest()
        if actual != artifact["sourceDigest"]:
            raise ValueError(
                f"{artifact['artifactId']} source digest mismatch: expected "
                f"{artifact['sourceDigest']}, observed {actual}"
            )


def validate_request(value: Any) -> dict[str, Any]:
    _require(isinstance(value, dict), "request must be an object")
    expected = {
        "kind", "schemaVersion", "requestId", "purposeRef", "query",
        "requiredCapabilities", "optionalCapabilities", "allowedKinds",
        "allowedStatuses", "riskClass", "maxItems", "budgetUnits",
        "diversityLambda", "rrfK", "authorityEffect",
    }
    _require(set(value) == expected, "request fields must be closed")
    _require(value["kind"] == REQUEST_KIND, f"request kind must equal {REQUEST_KIND}")
    _require(value["schemaVersion"] == 1, "request schemaVersion must equal 1")
    _require(value["authorityEffect"] == "none", "request authorityEffect must equal none")
    for field in ("requestId", "purposeRef", "query"):
        _require(isinstance(value[field], str) and value[field], f"{field} is required")
    _unique_codes(value["requiredCapabilities"], "requiredCapabilities")
    _unique_codes(value["optionalCapabilities"], "optionalCapabilities")
    _require(not set(value["requiredCapabilities"]) & set(value["optionalCapabilities"]), "required and optional capabilities must be disjoint")
    _require(isinstance(value["allowedKinds"], list) and value["allowedKinds"] and len(value["allowedKinds"]) == len(set(value["allowedKinds"])) and set(value["allowedKinds"]) <= KINDS, "allowedKinds is invalid")
    _require(isinstance(value["allowedStatuses"], list) and value["allowedStatuses"] and len(value["allowedStatuses"]) == len(set(value["allowedStatuses"])) and set(value["allowedStatuses"]) <= STATUSES, "allowedStatuses is invalid")
    _require(value["riskClass"] in RISKS, "riskClass is unknown")
    _require(isinstance(value["maxItems"], int) and 1 <= value["maxItems"] <= 1000, "maxItems is invalid")
    _require(isinstance(value["budgetUnits"], int) and 1 <= value["budgetUnits"] <= 100000, "budgetUnits is invalid")
    _require(isinstance(value["diversityLambda"], (int, float)) and 0 <= value["diversityLambda"] <= 1, "diversityLambda is invalid")
    _require(isinstance(value["rrfK"], int) and 1 <= value["rrfK"] <= 1000, "rrfK is invalid")
    return value


def bm25_scores(artifacts: list[dict[str, Any]], query_tokens: list[str]) -> dict[str, float]:
    if not artifacts or not query_tokens:
        return {item["artifactId"]: 0.0 for item in artifacts}
    documents = {item["artifactId"]: document_tokens(item) for item in artifacts}
    average_length = sum(len(tokens) for tokens in documents.values()) / len(documents)
    document_frequency = Counter()
    for tokens in documents.values():
        document_frequency.update(set(tokens))
    scores: dict[str, float] = {}
    for artifact_id, tokens in documents.items():
        frequencies = Counter(tokens)
        score = 0.0
        for term in query_tokens:
            frequency = frequencies[term]
            if not frequency:
                continue
            df = document_frequency[term]
            inverse = math.log(1 + (len(documents) - df + 0.5) / (df + 0.5))
            denominator = frequency + 1.2 * (1 - 0.75 + 0.75 * len(tokens) / average_length)
            score += inverse * frequency * 2.2 / denominator
        scores[artifact_id] = score
    return scores


def ranked_ids(scores: dict[str, float], *, positive_only: bool = True) -> list[str]:
    return [
        artifact_id
        for artifact_id, score in sorted(scores.items(), key=lambda pair: (-pair[1], pair[0]))
        if not positive_only or score > 0
    ]


def dependency_order(artifact_id: str, by_id: dict[str, dict[str, Any]]) -> list[str]:
    result: list[str] = []
    seen: set[str] = set()
    def visit(current: str) -> None:
        if current in seen:
            return
        seen.add(current)
        for dependency in sorted(by_id[current]["dependencies"]):
            visit(dependency)
        result.append(current)
    visit(artifact_id)
    return result


def jaccard(left: set[str], right: set[str]) -> float:
    union = left | right
    return len(left & right) / len(union) if union else 0.0


def discover(catalog_value: Any, request_value: Any) -> dict[str, Any]:
    try:
        catalog = validate_catalog(catalog_value)
        request = validate_request(request_value)
    except (TypeError, ValueError) as error:
        report = {
            "kind": "reusable-artifact-discovery-report/v1",
            "valid": False,
            "catalogDigest": canonical_digest(catalog_value),
            "requestDigest": canonical_digest(request_value),
            "findingCodes": ["invalid_input"],
            "findings": [str(error)],
            "authorityEffect": "none",
        }
        report["reportDigest"] = canonical_digest(report)
        return report

    all_by_id = {item["artifactId"]: item for item in catalog["artifacts"]}
    admitted: list[dict[str, Any]] = []
    rejected: list[dict[str, Any]] = []
    for item in sorted(catalog["artifacts"], key=lambda artifact: artifact["artifactId"]):
        reasons: list[str] = []
        if item["kind"] not in request["allowedKinds"]:
            reasons.append("kind_not_allowed")
        if item["status"] not in request["allowedStatuses"]:
            reasons.append("status_not_allowed")
        if request["riskClass"] not in item["supportedRiskClasses"]:
            reasons.append("risk_not_supported")
        if reasons:
            rejected.append({"artifactId": item["artifactId"], "reasonCodes": reasons})
        else:
            admitted.append(item)
    admitted_by_id = {item["artifactId"]: item for item in admitted}

    query = request["query"] + " " + " ".join(request["requiredCapabilities"] + request["optionalCapabilities"])
    query_tokens = tokenize(query)
    lexical_scores = bm25_scores(admitted, query_tokens)
    exact_scores: dict[str, float] = {}
    coverage_scores: dict[str, float] = {}
    query_token_set = set(query_tokens)
    required = set(request["requiredCapabilities"])
    optional = set(request["optionalCapabilities"])
    for item in admitted:
        searchable_codes = set(item["tags"] + item["capabilities"] + [item["artifactId"]])
        exact_scores[item["artifactId"]] = float(sum(1 for code in searchable_codes if set(tokenize(code)) <= query_token_set))
        coverage_scores[item["artifactId"]] = float(len(required & set(item["capabilities"])))

    rank_lists = [ranked_ids(exact_scores), ranked_ids(lexical_scores), ranked_ids(coverage_scores)]
    fused_scores = {item["artifactId"]: 0.0 for item in admitted}
    for ranking in rank_lists:
        for position, artifact_id in enumerate(ranking, start=1):
            fused_scores[artifact_id] += 1.0 / (request["rrfK"] + position)
    max_fused = max(fused_scores.values(), default=0.0)
    normalized_relevance = {
        artifact_id: (score / max_fused if max_fused else 0.0)
        for artifact_id, score in fused_scores.items()
    }

    selected: list[str] = []
    selected_reasons: dict[str, set[str]] = {}
    budget_used = 0
    covered: set[str] = set()

    def candidate_closure(artifact_id: str) -> tuple[list[str], str | None]:
        order = dependency_order(artifact_id, all_by_id)
        for dependency_id in order:
            if dependency_id not in admitted_by_id:
                return [], f"inadmissible_dependency:{dependency_id}"
        return [item for item in order if item not in selected], None

    while required - covered:
        candidates: list[tuple[float, float, str, list[str], set[str]]] = []
        for artifact_id in sorted(admitted_by_id):
            if artifact_id in selected:
                continue
            closure, error = candidate_closure(artifact_id)
            if error or not closure:
                continue
            if len(selected) + len(closure) > request["maxItems"]:
                continue
            cost = sum(admitted_by_id[item]["costUnits"] for item in closure)
            if budget_used + cost > request["budgetUnits"]:
                continue
            capabilities = set().union(*(set(admitted_by_id[item]["capabilities"]) for item in closure))
            new_required = (required - covered) & capabilities
            if not new_required:
                continue
            new_optional = (optional - covered) & capabilities
            benefit = 100 * len(new_required) + 10 * len(new_optional) + normalized_relevance[artifact_id]
            candidates.append((benefit / cost, normalized_relevance[artifact_id], artifact_id, closure, capabilities))
        if not candidates:
            break
        _, _, root_id, closure, capabilities = sorted(candidates, key=lambda row: (-row[0], -row[1], row[2]))[0]
        for artifact_id in closure:
            selected.append(artifact_id)
            selected_reasons.setdefault(artifact_id, set()).add("dependency" if artifact_id != root_id else "required_capability_coverage")
            budget_used += admitted_by_id[artifact_id]["costUnits"]
        covered |= capabilities

    token_sets = {item["artifactId"]: set(document_tokens(item)) for item in admitted}
    # Required capability failure is an abstention boundary. Lexical similarity
    # must not decorate an incomplete answer with unrelated context.
    while not (required - covered) and len(selected) < request["maxItems"]:
        candidates: list[tuple[float, float, str, list[str], set[str]]] = []
        for artifact_id in sorted(admitted_by_id):
            if artifact_id in selected:
                continue
            closure, error = candidate_closure(artifact_id)
            if error or not closure or len(selected) + len(closure) > request["maxItems"]:
                continue
            cost = sum(admitted_by_id[item]["costUnits"] for item in closure)
            if budget_used + cost > request["budgetUnits"]:
                continue
            relevance = normalized_relevance[artifact_id]
            new_optional = (optional - covered) & set().union(*(set(admitted_by_id[item]["capabilities"]) for item in closure))
            if relevance <= 0 and not new_optional:
                continue
            similarity = max((jaccard(token_sets[artifact_id], token_sets[item]) for item in selected), default=0.0)
            mmr = request["diversityLambda"] * relevance - (1 - request["diversityLambda"]) * similarity
            candidates.append((mmr, relevance, artifact_id, closure, new_optional))
        if not candidates:
            break
        mmr, relevance, root_id, closure, new_optional = sorted(candidates, key=lambda row: (-row[0], -row[1], row[2]))[0]
        if mmr < 0 and not new_optional:
            break
        for artifact_id in closure:
            selected.append(artifact_id)
            selected_reasons.setdefault(artifact_id, set()).add("dependency" if artifact_id != root_id else "diversity_relevance_fill")
            budget_used += admitted_by_id[artifact_id]["costUnits"]
            covered |= set(admitted_by_id[artifact_id]["capabilities"])

    selected_set = set(selected)
    dependency_complete = all(set(admitted_by_id[item]["dependencies"]) <= selected_set for item in selected)
    missing_required = sorted(required - covered)
    missing_optional = sorted(optional - covered)
    ranked = sorted(admitted_by_id, key=lambda artifact_id: (-fused_scores[artifact_id], artifact_id))
    report = {
        "kind": "reusable-artifact-discovery-report/v1",
        "valid": True,
        "catalogId": catalog["catalogId"],
        "catalogRevision": catalog["revision"],
        "catalogDigest": canonical_digest(catalog),
        "requestId": request["requestId"],
        "requestDigest": canonical_digest(request),
        "algorithmRevision": "hard-filter-bm25-rrf-greedy-cover-mmr-dependency-closure/v1",
        "findingCodes": [],
        "findings": [],
        "admittedArtifactIds": sorted(admitted_by_id),
        "rejectedArtifacts": rejected,
        "rankedCandidates": [
            {
                "artifactId": artifact_id,
                "fusedScore": round(fused_scores[artifact_id], 12),
                "lexicalScore": round(lexical_scores[artifact_id], 12),
                "requiredCapabilityCount": int(coverage_scores[artifact_id]),
            }
            for artifact_id in ranked
        ],
        "selectedArtifacts": [
            {
                "artifactId": artifact_id,
                "sourceRef": admitted_by_id[artifact_id]["sourceRef"],
                "sourceDigest": admitted_by_id[artifact_id]["sourceDigest"],
                "reasonCodes": sorted(selected_reasons[artifact_id]),
                "costUnits": admitted_by_id[artifact_id]["costUnits"],
            }
            for artifact_id in selected
        ],
        "coverage": {
            "required": sorted(required),
            "coveredRequired": sorted(required & covered),
            "missingRequired": missing_required,
            "optional": sorted(optional),
            "coveredOptional": sorted(optional & covered),
            "missingOptional": missing_optional,
        },
        "budget": {
            "maxItems": request["maxItems"],
            "selectedItems": len(selected),
            "budgetUnits": request["budgetUnits"],
            "usedUnits": budget_used,
        },
        "dependencyClosureComplete": dependency_complete,
        "disposition": "complete" if not missing_required and dependency_complete else "partial",
        "limitations": [
            "ranking_does_not_establish_truth_applicability_authority_or_acceptance",
            "catalog_is_curated_and_not_a_live_filesystem_inventory",
            "semantic_retrieval_and_live_runtime_materialization_are_not_performed",
            "unresolved_required_capability_stops_relevance_and_diversity_fill",
        ],
        "authorityEffect": "none",
    }
    report["reportDigest"] = canonical_digest(report)
    return report
