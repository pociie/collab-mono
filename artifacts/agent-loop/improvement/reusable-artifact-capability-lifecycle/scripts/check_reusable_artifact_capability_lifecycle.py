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
PREFIXED_DIGEST = re.compile(r"^sha256:[0-9a-f]{64}$")
ID = re.compile(r"^[a-z][a-z0-9_.:/-]+$")
BASE_CLASSES = {
    "workflow", "loop", "loop_architecture_component", "loop_architecture_composition",
    "agent_profile", "agent_architecture", "agent_swarm", "skill", "plugin", "hook", "gate",
    "contract_checker", "knowledge_reference", "dynamic_blueprint",
}
SCOPES = {"framework", "team", "personal", "unresolved"}
REQUIRED_FACTS = {"owner", "scope", "consumer", "validation"}
REQUEST_RELATIONS = {
    "new_objective", "continue_objective", "explain_within_objective",
    "inspect_within_objective", "validate_current_outcome", "correct_prior_outcome",
    "refine_constraints", "change_execution_surface", "replace_objective", "control_session",
}
MODES = {"communication", "investigation", "single_task", "loop", "orchestration", "session_control"}
RESPONSIBILITY_CLASSES = {
    "orchestrator", "domain_lead", "builder", "validator", "integration_owner",
    "specialist", "qualification_issuer", "governance_steward",
}
LIFECYCLE_INTENTS = {
    "inspect", "reuse_as_is", "compose_existing", "improve_existing", "qualify_external",
    "wrap_external", "build_internal", "retain_task_specific", "retire_or_supersede_candidate",
}
RELATIONSHIPS = {
    "defines", "consumes", "depends_on", "validates", "generates",
    "binds_capability", "observed_in", "migrates_from", "supersedes",
}
MATERIAL_CHANGE_TRIGGERS = {
    "objective", "native_owner", "artifact_revision", "public_contract", "consumer",
    "effect", "route_or_topology", "lifecycle", "protected_constraint",
}
CORE_MATERIAL_CHANGE_TRIGGERS = {
    "objective", "native_owner", "artifact_revision", "public_contract", "effect", "route_or_topology",
}
DATA_CLASSIFICATIONS = {"public", "internal", "confidential", "restricted", "unavailable"}
EFFECT_INTENTS = {"none", "read", "local_write", "external_write", "destructive", "unavailable"}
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


def unique_strings(value: Any, *, non_empty: bool = False) -> bool:
    return (
        isinstance(value, list)
        and (not non_empty or bool(value))
        and all(isinstance(item, str) and item for item in value)
        and len(value) == len(set(value))
    )


def check_request_v2(value: dict[str, Any], findings: list[str]) -> None:
    if value.get("requestRevision") is None or not ID.fullmatch(str(value.get("requestRevision", ""))):
        findings.append("request_revision")
    if value.get("requestRelation") not in REQUEST_RELATIONS:
        findings.append("request_relation")

    route = value.get("routeBinding")
    if not isinstance(route, dict) or set(route) != {"decisionRef", "decisionDigest", "effectiveMode"}:
        findings.append("route_binding_shape")
    else:
        if not isinstance(route.get("decisionRef"), str) or not route["decisionRef"]:
            findings.append("route_decision_ref")
        if not PREFIXED_DIGEST.fullmatch(str(route.get("decisionDigest", ""))):
            findings.append("route_decision_digest")
        if route.get("effectiveMode") not in MODES:
            findings.append("effective_mode")

    subject = value.get("subject")
    subject_fields = {
        "subjectRef", "agencyRef", "agencyDigest", "responsibilityClass", "outcomeContract",
        "outputContract", "decisionScopes", "nonAuthority",
    }
    if not isinstance(subject, dict) or set(subject) != subject_fields:
        findings.append("subject_shape")
    else:
        for field in ("subjectRef", "agencyRef", "outcomeContract", "outputContract"):
            if not isinstance(subject.get(field), str) or not subject[field]:
                findings.append(f"subject_{field}")
        if not PREFIXED_DIGEST.fullmatch(str(subject.get("agencyDigest", ""))):
            findings.append("agency_digest")
        if subject.get("responsibilityClass") not in RESPONSIBILITY_CLASSES:
            findings.append("responsibility_class")
        if not unique_strings(subject.get("decisionScopes"), non_empty=True):
            findings.append("decision_scopes")
        if not unique_strings(subject.get("nonAuthority"), non_empty=True):
            findings.append("non_authority")

    for field in ("successEvidenceRefs", "protectedConstraintRefs", "nonGoalRefs"):
        if not unique_strings(value.get(field), non_empty=True):
            findings.append(field)
    if value.get("lifecycleIntent") not in LIFECYCLE_INTENTS:
        findings.append("lifecycle_intent")

    scope = value.get("scopeControl")
    scope_fields = {
        "namedUnresolvedFacts", "allowedRelationshipTypes", "expansionRule",
        "adjacentFindingDisposition", "onBudgetExhaustion",
    }
    if not isinstance(scope, dict) or set(scope) != scope_fields:
        findings.append("scope_control_shape")
    else:
        if not unique_strings(scope.get("namedUnresolvedFacts")):
            findings.append("named_unresolved_facts")
        relationships = scope.get("allowedRelationshipTypes")
        if not unique_strings(relationships, non_empty=True) or not set(relationships or []).issubset(RELATIONSHIPS):
            findings.append("allowed_relationship_types")
        if scope.get("expansionRule") != "named_unresolved_fact_must_materially_change_routing_delivery_or_acceptance":
            findings.append("expansion_rule")
        if scope.get("adjacentFindingDisposition") != "report_only_follow_up":
            findings.append("adjacent_finding_disposition")
        if scope.get("onBudgetExhaustion") not in {"hold", "narrow_and_continue"}:
            findings.append("budget_exhaustion")

    change = value.get("changeControl")
    if not isinstance(change, dict) or set(change) != {"materialChangeTriggers", "onMaterialChange", "silentWideningAllowed"}:
        findings.append("change_control_shape")
    else:
        triggers = change.get("materialChangeTriggers")
        if (
            not unique_strings(triggers, non_empty=True)
            or not set(triggers or []).issubset(MATERIAL_CHANGE_TRIGGERS)
            or not CORE_MATERIAL_CHANGE_TRIGGERS.issubset(set(triggers or []))
        ):
            findings.append("material_change_triggers")
        if change.get("onMaterialChange") != "signal_and_return_to_structural_owner":
            findings.append("material_change_action")
        if change.get("silentWideningAllowed") is not False:
            findings.append("silent_widening")

    completion = value.get("completion")
    completion_fields = {
        "terminalEvidenceRefs", "validationRefs", "stopWhenSatisfied",
        "optionalImprovementDisposition", "decisionBasisRequired", "evidenceAndLimitationsRequired",
    }
    if not isinstance(completion, dict) or set(completion) != completion_fields:
        findings.append("completion_shape")
    else:
        for field in ("terminalEvidenceRefs", "validationRefs"):
            if not unique_strings(completion.get(field), non_empty=True):
                findings.append(f"completion_{field}")
        if completion.get("stopWhenSatisfied") is not True:
            findings.append("completion_stop")
        if completion.get("optionalImprovementDisposition") != "report_only_follow_up":
            findings.append("optional_improvement_disposition")
        if completion.get("decisionBasisRequired") is not True:
            findings.append("decision_basis")
        if completion.get("evidenceAndLimitationsRequired") is not True:
            findings.append("evidence_and_limitations")
    if not isinstance(value.get("lifecycleBudgetRef"), str) or not value["lifecycleBudgetRef"]:
        findings.append("lifecycle_budget_ref")


def check_request(value: dict[str, Any]) -> list[str]:
    findings = privacy_findings(value)
    required_v1 = {
        "kind", "schemaVersion", "status", "authorityEffect", "acceptedAsEvidence",
        "requestId", "objective", "capabilities", "inventoryRef", "inventoryDigest",
        "allowedBaseClasses", "allowedScopes", "requiredFacts", "exactArtifactIds",
        "relationshipDepth", "maxCandidates", "contextBudget", "dataClassification",
        "effectIntent", "externalSearchAllowed", "constructionAllowed",
        "residualGapProven", "requestDigest",
    }
    required_v2 = required_v1 | {
        "requestRevision", "requestRelation", "routeBinding", "subject", "successEvidenceRefs",
        "protectedConstraintRefs", "nonGoalRefs", "lifecycleIntent", "scopeControl", "changeControl",
        "completion", "lifecycleBudgetRef",
    }
    kind = value.get("kind")
    if kind == "reusable-artifact-operation-request/v1":
        required = required_v1
        expected_version = 1
    elif kind == "reusable-artifact-operation-request/v2":
        required = required_v2
        expected_version = 2
    else:
        required = required_v1
        expected_version = None
    if set(value) != required: findings.append("request_root_shape")
    if expected_version is None: findings.append("request_kind")
    if value.get("schemaVersion") != expected_version: findings.append("schema_version")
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
    if value.get("dataClassification") not in DATA_CLASSIFICATIONS: findings.append("data_classification")
    if value.get("effectIntent") not in EFFECT_INTENTS: findings.append("effect_intent")
    for field in ("externalSearchAllowed", "constructionAllowed", "residualGapProven"):
        if not isinstance(value.get(field), bool): findings.append(field)
    if expected_version == 2:
        check_request_v2(value, findings)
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
