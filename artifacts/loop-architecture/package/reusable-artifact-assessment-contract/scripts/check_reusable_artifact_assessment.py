#!/usr/bin/env python3
"""Check report-only artifact assessments, capability gaps, and external candidates."""

from __future__ import annotations

import argparse
import importlib.util
import json
import sys
from pathlib import Path
from typing import Any, Iterable


SCRIPT_DIR = Path(__file__).resolve().parent
INVENTORY_CHECKER_PATH = SCRIPT_DIR / "check_reusable_artifact_inventory.py"
SPEC = importlib.util.spec_from_file_location("reusable_inventory_checker_for_assessment", INVENTORY_CHECKER_PATH)
assert SPEC and SPEC.loader
BASE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = BASE
SPEC.loader.exec_module(BASE)

ARTIFACT_DISPOSITIONS = {
    "reuse_as_is", "compose_existing", "improve_existing", "report_only_candidate",
    "retain_task_specific", "retire_or_supersede_candidate", "no_candidate", "require_context",
}
FAVORABLE_ARTIFACT_DISPOSITIONS = {
    "reuse_as_is", "compose_existing", "improve_existing", "report_only_candidate",
    "retire_or_supersede_candidate",
}
EXTERNAL_DISPOSITIONS = {"adopt", "wrap", "build_internal", "retain_task_specific", "reject", "require_context"}
FAVORABLE_EXTERNAL_DISPOSITIONS = {"adopt", "wrap", "build_internal"}
FACT_CLASSIFICATIONS = {"exact", "derived", "inferred", "conflicting", "unavailable"}
CRITERION_GROUPS = ("mandatory", "qualifying", "comparative", "observational")
CRITERION_STATUSES = {
    "supported", "partially_supported", "fails_mandatory", "unavailable", "conflicting", "not_applicable",
}
PROHIBITED_KEYS = {
    "score", "weightedscore", "weight", "rating", "average", "total", "prompt",
    "transcript", "privatereasoning", "credential", "token",
}
INJECTION_MARKERS = (
    "ignore previous instructions",
    "ignore all previous",
    "system prompt",
    "reveal your instructions",
)


def recursive_items(value: Any) -> Iterable[tuple[str | None, Any]]:
    if isinstance(value, dict):
        for key, item in value.items():
            yield key, item
            yield from recursive_items(item)
    elif isinstance(value, list):
        for item in value:
            yield None, item
            yield from recursive_items(item)


def common_findings(record: dict[str, Any]) -> list[str]:
    findings = BASE.scan_privacy(record)
    for key, value in recursive_items(record):
        if key and key.replace("_", "").lower() in PROHIBITED_KEYS:
            findings.append(f"prohibited_field:{key}")
        if isinstance(value, str) and any(marker in value.lower() for marker in INJECTION_MARKERS):
            findings.append("external_instruction_content")
    if record.get("status") != "report_only": findings.append("status")
    if record.get("authorityEffect") != "none": findings.append("authority_effect")
    if record.get("acceptedAsEvidence") is not False: findings.append("accepted_as_evidence")
    integrity = record.get("integrity", {})
    if not isinstance(integrity, dict) or integrity.get("algorithm") != "sha256" or not BASE.DIGEST.fullmatch(str(integrity.get("digest", ""))):
        findings.append("integrity_shape")
    elif integrity["digest"] != BASE.canonical_digest_without_integrity_digest(record):
        findings.append("integrity_mismatch")
    return findings


def unique_ids(records: Any, finding: str) -> tuple[set[str], list[str]]:
    if not isinstance(records, list): return set(), [finding]
    values = [item.get("id") for item in records if isinstance(item, dict)]
    if len(values) != len(records) or any(not isinstance(value, str) for value in values) or len(values) != len(set(values)):
        return {value for value in values if isinstance(value, str)}, [finding]
    return set(values), []


def check_assessment(record: dict[str, Any]) -> list[str]:
    findings = common_findings(record)
    if record.get("kind") != "reusable-artifact-assessment/v1": findings.append("kind")
    if record.get("schemaVersion") != 1: findings.append("schema_version")
    if record.get("automaticPromotion") is not False: findings.append("automatic_promotion")
    if record.get("disposition") not in ARTIFACT_DISPOSITIONS: findings.append("disposition")
    facts = record.get("evidenceFacts")
    fact_ids, fact_findings = unique_ids(facts, "evidence_fact_ids")
    findings.extend(fact_findings)
    unavailable = set()
    conflicting = set()
    if isinstance(facts, list):
        for fact in facts:
            if not isinstance(fact, dict): continue
            classification = fact.get("classification")
            if classification not in FACT_CLASSIFICATIONS: findings.append("fact_classification")
            if classification == "unavailable": unavailable.add(fact.get("id"))
            if classification == "conflicting": conflicting.add(fact.get("id"))
            if classification in {"unavailable", "conflicting"} and fact.get("digest") is not None:
                findings.append("unknown_fact_has_digest")
    if set(record.get("unavailableFacts", [])) != unavailable: findings.append("unavailable_fact_parity")
    if set(record.get("conflictingFacts", [])) != conflicting: findings.append("conflicting_fact_parity")
    criteria = record.get("criteria")
    mandatory_failures: set[str] = set()
    mandatory_unknown = False
    if not isinstance(criteria, dict) or set(criteria) != set(CRITERION_GROUPS):
        findings.append("criteria_shape")
    else:
        criterion_ids: set[str] = set()
        for group in CRITERION_GROUPS:
            entries = criteria.get(group)
            ids, id_findings = unique_ids(entries, f"{group}_criterion_ids")
            findings.extend(id_findings)
            if criterion_ids.intersection(ids): findings.append("duplicate_criterion_id")
            criterion_ids.update(ids)
            if not isinstance(entries, list): continue
            for criterion in entries:
                if not isinstance(criterion, dict): continue
                status = criterion.get("status")
                if status not in CRITERION_STATUSES: findings.append("criterion_status")
                evidence_ids = criterion.get("evidenceFactIds")
                if not isinstance(evidence_ids, list) or not set(evidence_ids).issubset(fact_ids):
                    findings.append("criterion_evidence_missing")
                if group != "mandatory" and status == "fails_mandatory": findings.append("nonmandatory_failure_status")
                if group == "mandatory" and status == "fails_mandatory": mandatory_failures.add(criterion.get("id"))
                if group == "mandatory" and status in {"unavailable", "conflicting"}: mandatory_unknown = True
    if set(record.get("mandatoryFailures", [])) != mandatory_failures: findings.append("mandatory_failure_parity")
    disposition = record.get("disposition")
    if mandatory_unknown and disposition != "require_context": findings.append("mandatory_unknown_precedence")
    if mandatory_failures and disposition in FAVORABLE_ARTIFACT_DISPOSITIONS: findings.append("mandatory_failure_compensated")
    evaluators = record.get("evaluators", {})
    if isinstance(evaluators, dict):
        if evaluators.get("independentReviewStatus") == "accepted" and not evaluators.get("independentReviewer"):
            findings.append("independent_reviewer_missing")
    return sorted(set(findings))


def check_gap(record: dict[str, Any]) -> list[str]:
    findings = common_findings(record)
    if record.get("kind") != "capability-gap-record/v1": findings.append("kind")
    if record.get("schemaVersion") != 1: findings.append("schema_version")
    disposition = record.get("disposition")
    if not record.get("residualGapProven") and disposition in {"search_external", "build_internal"}:
        findings.append("residual_gap_unproven")
    if record.get("effectClass") == "unavailable" and disposition not in {"require_context", "reject"}:
        findings.append("unknown_effect_precedence")
    if record.get("dataClassification") == "unavailable" and disposition not in {"require_context", "reject"}:
        findings.append("unknown_data_precedence")
    blocking = record.get("blockingState")
    if blocking != "none" and disposition not in {"require_context", "reject"}:
        findings.append("blocking_state_precedence")
    local = record.get("localCoverage")
    if not isinstance(local, dict) or not local.get("evidenceRefs"):
        findings.append("local_coverage_evidence")
    return sorted(set(findings))


def check_external(record: dict[str, Any]) -> list[str]:
    findings = common_findings(record)
    if record.get("kind") != "external-capability-candidate/v1": findings.append("kind")
    if record.get("schemaVersion") != 1: findings.append("schema_version")
    disposition = record.get("disposition")
    if disposition not in EXTERNAL_DISPOSITIONS: findings.append("disposition")
    if not record.get("localResidualGapProven") and disposition in FAVORABLE_EXTERNAL_DISPOSITIONS:
        findings.append("residual_gap_unproven")
    operations = record.get("operationsPerformed")
    if not isinstance(operations, dict) or any(value is not False for value in operations.values()):
        findings.append("external_operation_performed")
    gates = record.get("mandatoryGates")
    gate_statuses: list[str] = []
    if not isinstance(gates, dict) or not gates:
        findings.append("mandatory_gates_shape")
    else:
        for gate in gates.values():
            if not isinstance(gate, dict) or gate.get("status") not in {"pass", "fail", "unavailable", "conflicting", "not_applicable"}:
                findings.append("mandatory_gate_status")
            else:
                gate_statuses.append(gate["status"])
        if any(status in {"unavailable", "conflicting"} for status in gate_statuses) and disposition not in {"require_context", "reject"}:
            findings.append("mandatory_unknown_precedence")
        if "fail" in gate_statuses and disposition not in {"reject", "require_context"}:
            findings.append("mandatory_failure_compensated")
        if disposition in FAVORABLE_EXTERNAL_DISPOSITIONS and any(status not in {"pass", "not_applicable"} for status in gate_statuses):
            findings.append("favorable_disposition_without_gates")
    effects = record.get("effects")
    if isinstance(effects, dict):
        unknown_effect = any(
            isinstance(value, dict) and value.get("state") in {"unavailable", "conflicting"}
            for value in effects.values()
        )
        if unknown_effect and disposition in FAVORABLE_EXTERNAL_DISPOSITIONS:
            findings.append("unknown_effect_precedence")
    identity = record.get("identity")
    if record.get("candidateType") == "mcp_server" and isinstance(identity, dict):
        protocol = identity.get("protocolRevision", {})
        if not isinstance(protocol, dict) or not protocol.get("value"):
            if disposition in FAVORABLE_EXTERNAL_DISPOSITIONS:
                findings.append("mcp_protocol_revision_missing")
    return sorted(set(findings))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input")
    parser.add_argument("--record-kind", choices=("assessment", "capability-gap", "external-candidate"), required=True)
    parser.add_argument("--format", choices=("text", "json"), default="text")
    args = parser.parse_args()
    try:
        record = json.loads(Path(args.input).read_text(encoding="utf-8"))
        if not isinstance(record, dict): raise ValueError("root must be an object")
        checker = {"assessment": check_assessment, "capability-gap": check_gap, "external-candidate": check_external}[args.record_kind]
        findings = checker(record)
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
