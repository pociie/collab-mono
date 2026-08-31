#!/usr/bin/env python3
"""Check reusable artifact operation requests and deterministic selection reports."""

from __future__ import annotations

import argparse
import importlib.util
import json
import re
import sys
from pathlib import Path
from typing import Any


SCRIPT_DIR = Path(__file__).resolve().parent
SELECTOR_PATH = SCRIPT_DIR / "select_reusable_artifact_candidates.py"
SPEC = importlib.util.spec_from_file_location("reusable_artifact_selector", SELECTOR_PATH)
assert SPEC and SPEC.loader
SELECTOR = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = SELECTOR
SPEC.loader.exec_module(SELECTOR)

DIGEST = re.compile(r"^[0-9a-f]{64}$")
ID = re.compile(r"^[a-z][a-z0-9_.:/-]+$")
BASE_CLASSES = {"workflow", "loop", "agent_profile", "agent_architecture", "skill", "hook", "contract_checker", "knowledge_reference", "dynamic_blueprint"}
SCOPES = {"framework", "team", "personal", "unresolved"}
REQUIRED_FACTS = {"owner", "scope", "consumer", "validation"}
PROHIBITED_KEYS = {"score", "scores", "weight", "weights", "weightedTotal", "rating", "average", "total"}


def privacy_findings(value: Any, path: str = "$") -> list[str]:
    findings: list[str] = []
    if isinstance(value, str) and (value.startswith(("/Users/", "/home/", "/root/", "file://")) or re.match(r"^[A-Za-z]:[\\/]", value)):
        findings.append(f"privacy_absolute_path:{path}")
    elif isinstance(value, dict):
        for key, item in value.items():
            if key in PROHIBITED_KEYS:
                findings.append(f"prohibited_scalar_ranking:{path}.{key}")
            findings.extend(privacy_findings(item, f"{path}.{key}"))
    elif isinstance(value, list):
        for index, item in enumerate(value):
            findings.extend(privacy_findings(item, f"{path}[{index}]"))
    return findings


def check_request(value: dict[str, Any]) -> list[str]:
    findings = privacy_findings(value)
    required = {
        "kind", "schemaVersion", "status", "authorityEffect", "acceptedAsEvidence",
        "requestId", "objective", "capabilities", "inventoryRef", "inventoryDigest",
        "allowedBaseClasses", "allowedScopes", "requiredFacts", "exactArtifactIds",
        "relationshipDepth", "maxCandidates", "contextBudget", "dataClassification",
        "effectIntent", "externalSearchAllowed", "constructionAllowed",
        "residualGapProven", "requestDigest",
    }
    if set(value) != required: findings.append("request_root_shape")
    if value.get("kind") != "reusable-artifact-operation-request/v1": findings.append("request_kind")
    if value.get("schemaVersion") != 1: findings.append("schema_version")
    if value.get("status") != "report_only": findings.append("status")
    if value.get("authorityEffect") != "none": findings.append("authority_effect")
    if value.get("acceptedAsEvidence") is not False: findings.append("accepted_as_evidence")
    if not ID.fullmatch(str(value.get("requestId", ""))): findings.append("request_id")
    if not isinstance(value.get("objective"), str) or not value.get("objective"): findings.append("objective")
    for field in ("capabilities", "allowedBaseClasses", "allowedScopes", "requiredFacts", "exactArtifactIds"):
        items = value.get(field)
        if not isinstance(items, list) or len(items) != len(set(items)): findings.append(f"{field}_shape")
    if not value.get("capabilities"): findings.append("capabilities_empty")
    if not set(value.get("allowedBaseClasses", [])).issubset(BASE_CLASSES): findings.append("base_class")
    if not set(value.get("allowedScopes", [])).issubset(SCOPES): findings.append("scope")
    if not set(value.get("requiredFacts", [])).issubset(REQUIRED_FACTS): findings.append("required_facts")
    if not all(ID.fullmatch(str(item)) for item in value.get("exactArtifactIds", [])): findings.append("exact_artifact_id")
    if value.get("relationshipDepth") not in {0, 1, 2}: findings.append("relationship_depth")
    if not isinstance(value.get("maxCandidates"), int) or not 1 <= value["maxCandidates"] <= 50: findings.append("max_candidates")
    budget = value.get("contextBudget")
    if not isinstance(budget, dict) or set(budget) != {"maxSourceMembers", "maxConsumerRefs", "maxValidationRefs"}: findings.append("context_budget_shape")
    elif not (1 <= budget["maxSourceMembers"] <= 50 and 0 <= budget["maxConsumerRefs"] <= 50 and 0 <= budget["maxValidationRefs"] <= 50): findings.append("context_budget")
    if not DIGEST.fullmatch(str(value.get("inventoryDigest", ""))): findings.append("inventory_digest")
    if not DIGEST.fullmatch(str(value.get("requestDigest", ""))): findings.append("request_digest_shape")
    elif value["requestDigest"] != SELECTOR.canonical_digest(value, "requestDigest"): findings.append("request_digest_mismatch")
    return sorted(set(findings))


def check_report(value: dict[str, Any]) -> list[str]:
    findings = privacy_findings(value)
    required = {
        "kind", "schemaVersion", "status", "authorityEffect", "acceptedAsEvidence",
        "requestId", "requestDigest", "inventoryDigest", "algorithm", "candidates",
        "rejected", "unresolvedFacts", "residualGap", "disposition", "rubric",
        "protectedConstraints", "reportDigest",
    }
    if set(value) != required: findings.append("report_root_shape")
    if value.get("kind") != "reusable-artifact-selection-report/v1": findings.append("report_kind")
    if value.get("status") != "report_only": findings.append("status")
    if value.get("authorityEffect") != "none": findings.append("authority_effect")
    if value.get("acceptedAsEvidence") is not False: findings.append("accepted_as_evidence")
    if value.get("algorithm", {}).get("id") != SELECTOR.ALGORITHM_ID: findings.append("algorithm")
    candidates = value.get("candidates")
    if not isinstance(candidates, list): findings.append("candidates_shape")
    else:
        keys = []
        for candidate in candidates:
            if not isinstance(candidate, dict): findings.append("candidate_shape"); continue
            tier = candidate.get("evidenceTier")
            if tier not in SELECTOR.TIER_ORDER: findings.append("candidate_tier"); continue
            keys.append((SELECTOR.TIER_ORDER[tier], candidate.get("graphDistance") if candidate.get("graphDistance") is not None else 99, -len(candidate.get("matchedTerms", [])), candidate.get("artifactId"), candidate.get("sourceDigest")))
        if keys != sorted(keys): findings.append("candidate_order")
        ids = [candidate.get("artifactId") for candidate in candidates if isinstance(candidate, dict)]
        if len(ids) != len(set(ids)): findings.append("candidate_duplicate")
    rubric = value.get("rubric")
    if not isinstance(rubric, dict) or set(rubric) != {"mandatory", "qualifying", "comparative", "observational"}: findings.append("rubric_layers")
    if not DIGEST.fullmatch(str(value.get("reportDigest", ""))): findings.append("report_digest_shape")
    elif value["reportDigest"] != SELECTOR.canonical_digest(value, "reportDigest"): findings.append("report_digest_mismatch")
    return sorted(set(findings))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input")
    parser.add_argument("--record-kind", choices=("request", "report"), required=True)
    parser.add_argument("--format", choices=("text", "json"), default="text")
    args = parser.parse_args()
    try:
        value = json.loads(Path(args.input).read_text(encoding="utf-8"))
        findings = check_request(value) if args.record_kind == "request" else check_report(value)
    except (OSError, ValueError, json.JSONDecodeError) as error:
        findings = [f"input_error:{error}"]
    result = {"valid": not findings, "findings": findings, "authorityEffect": "none", "acceptedAsEvidence": False}
    if args.format == "json": print(json.dumps(result, indent=2))
    elif findings:
        for finding in findings: print(f"ERROR {finding}")
    else: print(f"OK {args.record_kind}")
    return 0 if not findings else 1


if __name__ == "__main__":
    raise SystemExit(main())
