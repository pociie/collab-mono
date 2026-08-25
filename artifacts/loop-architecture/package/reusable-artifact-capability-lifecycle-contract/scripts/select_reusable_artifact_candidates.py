#!/usr/bin/env python3
"""Select report-only reusable artifact candidates with deterministic evidence tiers."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from collections import deque
from pathlib import Path
from typing import Any


INVENTORY_PATH = Path("artifacts/loop-architecture/registry/reusable-artifact-inventory.json")
ALGORITHM_ID = "deterministic-evidence-tier-selection/v1"
TOKEN = re.compile(r"[a-z0-9]+")
STOP_WORDS = {
    "a", "an", "and", "artifact", "artifacts", "for", "from", "in", "of",
    "or", "the", "to", "with",
}
TIER_ORDER = {"direct": 0, "relationship": 1, "lexical": 2}


def canonical_digest(value: dict[str, Any], digest_field: str) -> str:
    candidate = json.loads(json.dumps(value))
    candidate.pop(digest_field, None)
    payload = json.dumps(candidate, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n"
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def load_object(path: Path) -> dict[str, Any]:
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, dict):
        raise ValueError(f"{path}: root must be an object")
    return value


def terms(values: list[str]) -> set[str]:
    result: set[str] = set()
    for value in values:
        result.update(token for token in TOKEN.findall(value.lower()) if len(token) > 1 and token not in STOP_WORDS)
    return result


def unit_terms(unit: dict[str, Any]) -> set[str]:
    values = [str(unit.get("id", "")), str(unit.get("baseResponsibilityClass", "")), str(unit.get("specialization") or "")]
    for field in ("sourceMembers", "consumerRefs", "validationRefs"):
        values.extend(str(item) for item in unit.get(field, []) if isinstance(item, str))
    return terms(values)


def graph_distances(units: list[dict[str, Any]], seeds: set[str], max_depth: int) -> dict[str, int]:
    adjacency: dict[str, set[str]] = {str(unit["id"]): set() for unit in units}
    for unit in units:
        source = str(unit["id"])
        for relation in unit.get("relationships", []):
            if not isinstance(relation, dict) or relation.get("targetKind") != "inventory_unit":
                continue
            target = relation.get("target")
            if isinstance(target, str) and target in adjacency:
                adjacency[source].add(target)
                adjacency[target].add(source)
    distances: dict[str, int] = {seed: 0 for seed in sorted(seeds) if seed in adjacency}
    queue = deque(sorted(distances))
    while queue:
        current = queue.popleft()
        distance = distances[current]
        if distance >= max_depth:
            continue
        for neighbor in sorted(adjacency[current]):
            if neighbor in distances:
                continue
            distances[neighbor] = distance + 1
            queue.append(neighbor)
    return distances


def unresolved_for(unit: dict[str, Any], required_facts: set[str]) -> list[str]:
    unresolved: list[str] = []
    if "owner" in required_facts and not unit.get("owner", {}).get("value"):
        unresolved.append("owner")
    scope = unit.get("scope", {})
    if "scope" in required_facts and scope.get("evidenceClassification") != "exact":
        unresolved.append("scope")
    if "consumer" in required_facts and not unit.get("consumerRefs"):
        unresolved.append("consumer")
    if "validation" in required_facts and not unit.get("validationRefs"):
        unresolved.append("validation")
    return sorted(unresolved)


def bounded(values: Any, maximum: int) -> list[str]:
    if not isinstance(values, list):
        return []
    return sorted({value for value in values if isinstance(value, str)})[:maximum]


def select(request: dict[str, Any], inventory: dict[str, Any]) -> dict[str, Any]:
    actual_digest = inventory.get("sourceSnapshot", {}).get("digest")
    if request.get("inventoryDigest") != actual_digest:
        raise ValueError("inventory_digest_mismatch")
    if request.get("requestDigest") != canonical_digest(request, "requestDigest"):
        raise ValueError("request_digest_mismatch")

    units = [unit for unit in inventory.get("units", []) if isinstance(unit, dict) and isinstance(unit.get("id"), str)]
    units.sort(key=lambda unit: (unit["id"], str(unit.get("sourceDigest", ""))))
    ids = {unit["id"] for unit in units}
    exact_ids = set(request.get("exactArtifactIds", []))
    allowed_classes = set(request.get("allowedBaseClasses", []))
    allowed_scopes = set(request.get("allowedScopes", []))
    required_facts = set(request.get("requiredFacts", []))
    query_terms = terms([str(request.get("objective", "")), *[str(value) for value in request.get("capabilities", [])]])
    distances = graph_distances(units, exact_ids, int(request.get("relationshipDepth", 0)))
    budget = request.get("contextBudget", {})

    candidates: list[dict[str, Any]] = []
    rejected: list[dict[str, str]] = []
    for unit in units:
        unit_id = unit["id"]
        if unit.get("baseResponsibilityClass") not in allowed_classes:
            if unit_id in exact_ids:
                rejected.append({"artifactId": unit_id, "reason": "base_class_not_allowed"})
            continue
        scope = unit.get("scope", {}).get("value")
        if scope not in allowed_scopes:
            if unit_id in exact_ids:
                rejected.append({"artifactId": unit_id, "reason": "scope_not_allowed"})
            continue
        matched = sorted(query_terms.intersection(unit_terms(unit)))
        if unit_id in exact_ids:
            tier, distance = "direct", 0
        elif unit_id in distances:
            tier, distance = "relationship", distances[unit_id]
        elif matched:
            tier, distance = "lexical", None
        else:
            continue
        candidates.append({
            "artifactId": unit_id,
            "baseResponsibilityClass": unit.get("baseResponsibilityClass"),
            "specialization": unit.get("specialization"),
            "scope": scope,
            "sourceDigest": unit.get("sourceDigest"),
            "evidenceTier": tier,
            "graphDistance": distance,
            "matchedTerms": matched,
            "sourceMembers": bounded(unit.get("sourceMembers"), int(budget.get("maxSourceMembers", 1))),
            "consumerRefs": bounded(unit.get("consumerRefs"), int(budget.get("maxConsumerRefs", 0))),
            "validationRefs": bounded(unit.get("validationRefs"), int(budget.get("maxValidationRefs", 0))),
            "unresolvedFacts": unresolved_for(unit, required_facts),
        })

    for missing in sorted(exact_ids - ids):
        rejected.append({"artifactId": missing, "reason": "exact_artifact_missing"})

    candidates.sort(key=lambda item: (
        TIER_ORDER[item["evidenceTier"]],
        item["graphDistance"] if item["graphDistance"] is not None else 99,
        -len(item["matchedTerms"]),
        item["artifactId"],
        item["sourceDigest"],
    ))
    candidates = candidates[: int(request.get("maxCandidates", 1))]
    rejected.sort(key=lambda item: (item["artifactId"], item["reason"]))

    unresolved = sorted({
        *(f"{candidate['artifactId']}:{fact}" for candidate in candidates for fact in candidate["unresolvedFacts"]),
        *(f"{item['artifactId']}:{item['reason']}" for item in rejected if item["reason"] == "exact_artifact_missing"),
    })
    if request.get("effectIntent") not in {"none", "read"}:
        unresolved.append("effect_admission_requires_separate_binding")
        unresolved.sort()

    if unresolved:
        disposition = "require_context"
    elif candidates:
        disposition = "reuse_as_is" if len(candidates) == 1 and candidates[0]["evidenceTier"] == "direct" else (
            "compose_existing" if len(candidates) > 1 else "improve_existing"
        )
    elif not request.get("residualGapProven"):
        disposition = "require_context"
    elif request.get("externalSearchAllowed"):
        disposition = "qualify_external"
    elif request.get("constructionAllowed"):
        disposition = "build_internal"
    else:
        disposition = "retain_task_specific"

    evidence_refs = [request.get("inventoryRef", str(INVENTORY_PATH))]
    mandatory_result = "unavailable" if unresolved else "pass"
    report: dict[str, Any] = {
        "kind": "reusable-artifact-selection-report/v1",
        "schemaVersion": 1,
        "status": "report_only",
        "authorityEffect": "none",
        "acceptedAsEvidence": False,
        "requestId": request["requestId"],
        "requestDigest": request["requestDigest"],
        "inventoryDigest": actual_digest,
        "algorithm": {
            "id": ALGORITHM_ID,
            "relationshipDepth": request["relationshipDepth"],
            "maxCandidates": request["maxCandidates"],
        },
        "candidates": candidates,
        "rejected": rejected,
        "unresolvedFacts": unresolved,
        "residualGap": "No locally selected candidate closes the requested capability." if not candidates else "Local candidates require owner validation before any operating reuse.",
        "disposition": disposition,
        "rubric": {
            "mandatory": [
                {"criterion": "inventory_identity_and_digest", "result": "pass", "evidenceRefs": evidence_refs},
                {"criterion": "authority_privacy_scope_effect_required_facts", "result": mandatory_result, "evidenceRefs": evidence_refs},
            ],
            "qualifying": [
                {"criterion": "candidate_capability_and_consumer_fit", "result": "observed" if candidates else "unavailable", "evidenceRefs": evidence_refs}
            ],
            "comparative": [
                {"criterion": "evidence_tier_graph_distance_and_composition_burden", "result": "observed" if candidates else "unavailable", "evidenceRefs": evidence_refs}
            ],
            "observational": [
                {"criterion": f"selected_candidates:{len(candidates)}", "result": "observed", "evidenceRefs": evidence_refs},
                {"criterion": f"unresolved_facts:{len(unresolved)}", "result": "observed", "evidenceRefs": evidence_refs},
            ],
        },
        "protectedConstraints": [
            "selection_grants_no_authority_acceptance_or_promotion",
            "missing_and_conflicting_facts_are_preserved",
            "external_qualification_precedes_binding_execution_and_acceptance",
            "prompt_memory_secret_and_runtime_private_content_are_not_tracked",
        ],
        "reportDigest": "",
    }
    report["reportDigest"] = canonical_digest(report, "reportDigest")
    return report


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("request")
    parser.add_argument("--repo-root", default=".")
    parser.add_argument("--inventory", default=str(INVENTORY_PATH))
    parser.add_argument("--compact", action="store_true")
    args = parser.parse_args()
    repo = Path(args.repo_root).resolve()
    request_path = Path(args.request)
    inventory_path = Path(args.inventory)
    if not request_path.is_absolute():
        request_path = repo / request_path
    if not inventory_path.is_absolute():
        inventory_path = repo / inventory_path
    try:
        report = select(load_object(request_path), load_object(inventory_path))
    except (OSError, ValueError, json.JSONDecodeError) as error:
        print(json.dumps({"valid": False, "finding": str(error), "authorityEffect": "none"}, indent=2))
        return 1
    print(json.dumps(report, ensure_ascii=False, sort_keys=args.compact, indent=None if args.compact else 2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
