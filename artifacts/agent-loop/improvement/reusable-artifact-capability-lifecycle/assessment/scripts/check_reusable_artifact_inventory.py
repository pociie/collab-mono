#!/usr/bin/env python3
"""Check reusable artifact cards, inventory invariants, and generated parity."""

from __future__ import annotations

import argparse
import hashlib
import importlib.util
import json
import re
import sys
from pathlib import Path, PurePosixPath
from typing import Any


SCRIPT_DIR = Path(__file__).resolve().parent
GENERATOR_PATH = SCRIPT_DIR / "generate_reusable_artifact_inventory.py"
SPEC = importlib.util.spec_from_file_location("reusable_artifact_inventory_generator", GENERATOR_PATH)
assert SPEC and SPEC.loader
GENERATOR = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = GENERATOR
SPEC.loader.exec_module(GENERATOR)

BASE_CLASSES = {
    "workflow", "loop", "loop_architecture_component", "loop_architecture_composition",
    "agent_profile", "agent_architecture", "agent_swarm", "skill", "plugin", "hook", "gate",
    "contract_checker", "knowledge_reference", "dynamic_blueprint",
}
EVIDENCE = {"exact", "derived", "inferred", "conflicting", "unavailable"}
SCOPES = {"framework", "team", "personal", "unresolved"}
RELATIONSHIPS = {
    "defines", "consumes", "depends_on", "validates", "generates",
    "binds_capability", "observed_in", "migrates_from", "supersedes",
}
DIGEST = re.compile(r"^[0-9a-f]{64}$")
IDENTIFIER = re.compile(r"^[a-z][a-z0-9_.:/-]+$")
WINDOWS_ABSOLUTE = re.compile(r"^[A-Za-z]:[\\/]")


def canonical_digest_without_integrity_digest(value: dict[str, Any]) -> str:
    candidate = json.loads(json.dumps(value))
    candidate.get("integrity", {}).pop("digest", None)
    payload = json.dumps(candidate, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n"
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def prohibited_string(value: str) -> bool:
    return value.startswith(("/Users/", "/home/", "/root/", "file://")) or bool(WINDOWS_ABSOLUTE.match(value))


def scan_privacy(value: Any, path: str = "$") -> list[str]:
    findings: list[str] = []
    if isinstance(value, str) and prohibited_string(value):
        findings.append(f"privacy_absolute_path:{path}")
    elif isinstance(value, list):
        for index, item in enumerate(value):
            findings.extend(scan_privacy(item, f"{path}[{index}]"))
    elif isinstance(value, dict):
        for key, item in value.items():
            findings.extend(scan_privacy(item, f"{path}.{key}"))
    return findings


def is_canonical_path(path: Any) -> bool:
    if not isinstance(path, str) or not path or path.startswith("/") or "\\" in path:
        return False
    candidate = PurePosixPath(path)
    return ".." not in candidate.parts and candidate.as_posix() == path and not path.endswith("/")


def load_json(path: Path) -> dict[str, Any]:
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, dict):
        raise ValueError("root must be an object")
    return value


def check_catalogs(repo: Path) -> list[str]:
    findings: list[str] = []
    try:
        base = load_json(repo / GENERATOR.BASE_CATALOG)
        kinds = load_json(repo / GENERATOR.KIND_CATALOG)
        relationships = load_json(repo / GENERATOR.RELATIONSHIP_CATALOG)
    except (OSError, ValueError, json.JSONDecodeError) as error:
        return [f"catalog_input_error:{error}"]
    owned_base = {component.get("id") for component in base.get("components", []) if isinstance(component, dict)}
    declared_base = kinds.get("baseResponsibilityClasses")
    if not isinstance(declared_base, list) or set(declared_base) != owned_base or set(declared_base) != BASE_CLASSES:
        findings.append("base_catalog_drift")
    specializations = kinds.get("specializations")
    if not isinstance(specializations, list):
        findings.append("specializations_shape")
    else:
        ids = [item.get("id") for item in specializations if isinstance(item, dict)]
        if len(ids) != len(specializations) or len(ids) != len(set(ids)) or ids != sorted(ids):
            findings.append("specializations_unique_sorted")
        if any(item.get("baseResponsibilityClass") not in BASE_CLASSES for item in specializations if isinstance(item, dict)):
            findings.append("specialization_base_missing")
    relationship_values = relationships.get("relationships")
    if not isinstance(relationship_values, list):
        findings.append("relationship_catalog_shape")
    else:
        ids = [item.get("id") for item in relationship_values if isinstance(item, dict)]
        if len(ids) != len(relationship_values) or set(ids) != RELATIONSHIPS or ids != sorted(ids):
            findings.append("relationship_catalog_drift")
    if kinds.get("scopeValues") != ["framework", "team", "personal", "unresolved"]:
        findings.append("scope_catalog_drift")
    if set(kinds.get("evidenceClassifications", [])) != EVIDENCE:
        findings.append("evidence_catalog_drift")
    return sorted(set(findings))


def check_card(card: dict[str, Any]) -> list[str]:
    findings = scan_privacy(card)
    required = {
        "kind", "schemaVersion", "status", "authorityEffect", "acceptedAsEvidence",
        "artifactId", "version", "baseResponsibilityClass", "specialization", "scope",
        "purpose", "expectedOutcome", "owner", "maintainer", "intendedConsumers", "owns",
        "mustNotOwn", "sourceMembers", "interfaces", "dependencies", "bindings", "lifecycle",
        "evidence", "integrity",
    }
    if set(card) != required:
        findings.append("card_root_shape")
    if card.get("kind") != "reusable-artifact-responsibility-card/v1": findings.append("card_kind")
    if card.get("schemaVersion") != 1: findings.append("card_schema_version")
    if card.get("authorityEffect") != "none": findings.append("authority_effect")
    if card.get("acceptedAsEvidence") is not False: findings.append("accepted_as_evidence")
    if not isinstance(card.get("artifactId"), str) or not IDENTIFIER.fullmatch(card["artifactId"]): findings.append("artifact_id")
    if card.get("baseResponsibilityClass") not in BASE_CLASSES: findings.append("base_class")
    scope = card.get("scope", {})
    if not isinstance(scope, dict) or scope.get("value") not in SCOPES or scope.get("evidenceClassification") not in EVIDENCE:
        findings.append("scope")
    members = card.get("sourceMembers")
    if not isinstance(members, list) or not members or len(members) != len(set(members)) or not all(is_canonical_path(path) for path in members):
        findings.append("source_members")
    evidence = card.get("evidence", {})
    if not isinstance(evidence, dict) or evidence.get("classification") not in EVIDENCE:
        findings.append("evidence")
    integrity = card.get("integrity", {})
    if not isinstance(integrity, dict) or integrity.get("algorithm") != "sha256" or not DIGEST.fullmatch(str(integrity.get("digest", ""))):
        findings.append("integrity_shape")
    elif integrity["digest"] != canonical_digest_without_integrity_digest(card):
        findings.append("integrity_mismatch")
    return sorted(set(findings))


def check_inventory(inventory: dict[str, Any], repo: Path, check_parity: bool) -> list[str]:
    findings = scan_privacy(inventory) + check_catalogs(repo)
    try:
        kind_catalog = load_json(repo / GENERATOR.KIND_CATALOG)
        specialization_bases = {
            item["id"]: item["baseResponsibilityClass"]
            for item in kind_catalog.get("specializations", [])
            if isinstance(item, dict) and isinstance(item.get("id"), str)
        }
    except (OSError, ValueError, json.JSONDecodeError, KeyError):
        specialization_bases = {}
    if inventory.get("kind") != "reusable-artifact-inventory/v1": findings.append("inventory_kind")
    if inventory.get("schemaVersion") != 1: findings.append("inventory_schema_version")
    if inventory.get("status") != "report_only": findings.append("inventory_status")
    if inventory.get("authorityEffect") != "none": findings.append("authority_effect")
    if inventory.get("acceptedAsEvidence") is not False: findings.append("accepted_as_evidence")
    units = inventory.get("units")
    if not isinstance(units, list):
        return sorted(set(findings + ["units_shape"]))
    ids = [unit.get("id") for unit in units if isinstance(unit, dict)]
    if len(ids) != len(units) or len(ids) != len(set(ids)) or ids != sorted(ids): findings.append("unit_ids_unique_sorted")
    id_set = set(ids)
    member_owner: dict[str, str] = {}
    for unit in units:
        if not isinstance(unit, dict):
            findings.append("unit_shape")
            continue
        unit_id = unit.get("id")
        if not isinstance(unit_id, str) or not IDENTIFIER.fullmatch(unit_id): findings.append("unit_id")
        if unit.get("baseResponsibilityClass") not in BASE_CLASSES: findings.append("base_class")
        specialization = unit.get("specialization")
        if specialization is not None:
            if specialization not in specialization_bases:
                findings.append("specialization_missing")
            elif specialization_bases[specialization] != unit.get("baseResponsibilityClass"):
                findings.append("specialization_base_mismatch")
        scope = unit.get("scope", {})
        if not isinstance(scope, dict) or scope.get("value") not in SCOPES or scope.get("evidenceClassification") not in EVIDENCE:
            findings.append("scope")
        members = unit.get("sourceMembers")
        if not isinstance(members, list) or not members or members != sorted(set(members)):
            findings.append("unit_members_sorted_unique")
            continue
        for path in members:
            if not is_canonical_path(path): findings.append("noncanonical_path")
            if path in member_owner: findings.append("duplicate_member_owner")
            member_owner[path] = str(unit_id)
        digest = unit.get("sourceDigest")
        if not isinstance(digest, str) or not DIGEST.fullmatch(digest): findings.append("source_digest")
        relationships = unit.get("relationships")
        if not isinstance(relationships, list):
            findings.append("relationships_shape")
        else:
            for relation in relationships:
                if not isinstance(relation, dict) or relation.get("type") not in RELATIONSHIPS:
                    findings.append("relationship_type")
                    continue
                if relation.get("targetKind") == "inventory_unit" and relation.get("target") not in id_set:
                    findings.append("relationship_target_missing")
                if relation.get("targetKind") == "inventory_unit" and not DIGEST.fullmatch(str(relation.get("targetDigest", ""))):
                    findings.append("relationship_target_digest")
    unresolved = inventory.get("unresolvedSourceMembers")
    if not isinstance(unresolved, list) or unresolved != sorted(set(unresolved)):
        findings.append("unresolved_members_sorted_unique")
        unresolved = []
    overlap = set(member_owner).intersection(unresolved)
    if overlap: findings.append("classified_unresolved_overlap")
    snapshot = inventory.get("sourceSnapshot", {})
    if not isinstance(snapshot, dict) or snapshot.get("memberCount") != len(member_owner) + len(unresolved):
        findings.append("source_member_count")
    elif not isinstance(snapshot.get("excludedNonReusableMembers"), list):
        findings.append("excluded_non_reusable_members")
    else:
        excluded_non_reusable = snapshot["excludedNonReusableMembers"]
        if excluded_non_reusable != sorted(set(excluded_non_reusable)):
            findings.append("excluded_non_reusable_members_sorted_unique")
        if set(excluded_non_reusable).intersection(member_owner) or set(excluded_non_reusable).intersection(unresolved):
            findings.append("excluded_non_reusable_overlap")
    summary = inventory.get("summary", {})
    if not isinstance(summary, dict) or summary.get("unitCount") != len(units) or summary.get("classifiedMemberCount") != len(member_owner) or summary.get("unresolvedMemberCount") != len(unresolved):
        findings.append("summary_counts")
    if check_parity:
        expected = GENERATOR.build_inventory(repo)
        if inventory != expected: findings.append("inventory_generation_drift")
        view_path = repo / GENERATOR.VIEW_PATH
        if not view_path.exists() or view_path.read_text(encoding="utf-8") != GENERATOR.render_markdown(expected):
            findings.append("generated_view_drift")
    return sorted(set(findings))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", nargs="?", default=str(GENERATOR.INVENTORY_PATH))
    parser.add_argument("--repo-root", default=".")
    parser.add_argument("--record-kind", choices=("inventory", "responsibility-card"), default="inventory")
    parser.add_argument("--no-parity", action="store_true")
    parser.add_argument("--format", choices=("text", "json"), default="text")
    args = parser.parse_args()
    repo = Path(args.repo_root).resolve()
    path = Path(args.input)
    if not path.is_absolute(): path = repo / path
    try:
        record = load_json(path)
        findings = check_card(record) if args.record_kind == "responsibility-card" else check_inventory(record, repo, not args.no_parity)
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
