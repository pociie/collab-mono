#!/usr/bin/env python3
"""Check report-only reusable artifact pilot and observation records."""

from __future__ import annotations

import argparse
import importlib.util
import json
import sys
from pathlib import Path
from typing import Any


SCRIPT_DIR = Path(__file__).resolve().parent
BASE_PATH = SCRIPT_DIR / "check_reusable_artifact_inventory.py"
SPEC = importlib.util.spec_from_file_location("reusable_inventory_checker_for_pilot", BASE_PATH)
assert SPEC and SPEC.loader
BASE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = BASE
SPEC.loader.exec_module(BASE)


def common(record: dict[str, Any]) -> list[str]:
    findings = BASE.scan_privacy(record)
    if record.get("authorityEffect") != "none": findings.append("authority_effect")
    if record.get("acceptedAsEvidence") is not False: findings.append("accepted_as_evidence")
    integrity = record.get("integrity", {})
    if not isinstance(integrity, dict) or integrity.get("algorithm") != "sha256" or not BASE.DIGEST.fullmatch(str(integrity.get("digest", ""))):
        findings.append("integrity_shape")
    elif integrity["digest"] != BASE.canonical_digest_without_integrity_digest(record):
        findings.append("integrity_mismatch")
    return findings


def check_pilot(record: dict[str, Any]) -> list[str]:
    findings = common(record)
    if record.get("kind") != "reusable-artifact-pilot/v1": findings.append("kind")
    if record.get("schemaVersion") != 1: findings.append("schema_version")
    pilot_kind = record.get("pilotKind")
    scope = record.get("scope", {})
    status = record.get("status")
    dispositions = set(record.get("dispositions", []))
    if pilot_kind == "framework" and scope.get("value") != "framework": findings.append("framework_scope")
    if pilot_kind == "team" and scope.get("value") == "unresolved":
        if status != "blocked" or "require_context" not in dispositions:
            findings.append("unresolved_team_scope_precedence")
    if pilot_kind == "personal_safe":
        operations = record.get("operations", {})
        if scope.get("value") != "personal": findings.append("personal_scope")
        if operations.get("personalDataCaptured") is not False or operations.get("contentTelemetryCaptured") is not False:
            findings.append("personal_privacy_boundary")
    budgets = record.get("budgets", {})
    operations = record.get("operations", {})
    if budgets.get("externalEffects") != 0 or operations.get("externalEffects") != 0:
        findings.append("external_effect")
    if operations.get("secretAccessed") is not False: findings.append("secret_access")
    if operations.get("contentTelemetryCaptured") is not False: findings.append("content_telemetry")
    settlement = record.get("settlement", {})
    if settlement.get("unresolvedEffects") != 0: findings.append("unsettled_effect")
    if record.get("outcome", {}).get("acceptedOutcome") is not False: findings.append("accepted_outcome_inference")
    if pilot_kind == "capability_failure":
        required = {"capability_unavailable", "version_drift", "approval_denied", "fallback", "failure", "recovery"}
        if not required.issubset(set(record.get("scenarios", []))): findings.append("failure_scenario_coverage")
    return sorted(set(findings))


def check_summary(record: dict[str, Any]) -> list[str]:
    findings = common(record)
    if record.get("kind") != "reusable-artifact-observation-summary/v1": findings.append("kind")
    if record.get("schemaVersion") != 1: findings.append("schema_version")
    if record.get("status") != "report_only": findings.append("status")
    privacy = record.get("privacy", {})
    if not isinstance(privacy, dict) or any(value is not False for value in privacy.values()):
        findings.append("privacy_projection")
    quality = record.get("dataQuality", {})
    if isinstance(quality, dict) and not quality.get("acceptedOutcomeJoinComplete") and quality.get("efficiencyMetricsWithheld") is not True:
        findings.append("partial_join_efficiency_exposed")
    metrics = record.get("metricFamilies", {})
    if isinstance(metrics, dict) and not quality.get("acceptedOutcomeJoinComplete"):
        for key in metrics:
            if key.startswith(("latency", "token", "cost", "toolCallEfficiency")):
                findings.append("partial_join_metric")
    return sorted(set(findings))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input")
    parser.add_argument("--record-kind", choices=("pilot", "summary"), required=True)
    args = parser.parse_args()
    try:
        record = json.loads(Path(args.input).read_text(encoding="utf-8"))
        findings = check_pilot(record) if args.record_kind == "pilot" else check_summary(record)
    except (OSError, ValueError, json.JSONDecodeError) as error:
        findings = [f"input_error:{error}"]
    if findings:
        for finding in findings: print(f"ERROR {finding}")
        return 1
    print(f"OK {args.record_kind}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
