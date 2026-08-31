#!/usr/bin/env python3
"""Validate report-only component interoperability and rubric-RSI records."""

from __future__ import annotations

import argparse
import copy
import hashlib
import json
import re
import sys
from pathlib import Path
from typing import Any


PACKAGE = Path(__file__).resolve().parents[1]
REPO_ROOT = PACKAGE.parents[4]
CATALOG_REF = (
    "artifacts/agent-loop/assessment/engineering-evaluation/component-interoperability/"
    "vocabularies/component-interoperability-rubric-policy.json"
)
CATALOG_PATH = REPO_ROOT / CATALOG_REF

ASSESSMENT_FIELDS = {
    "kind", "schemaVersion", "assessmentId", "revision", "status", "authorityEffect",
    "subject", "catalogBinding", "componentAssessments", "relationAssessments",
    "perspectiveAssessments", "composition", "limitations", "nextActions", "integrity",
}
REVIEW_FIELDS = {
    "kind", "schemaVersion", "reviewId", "revision", "status", "authorityEffect",
    "subject", "catalogBinding", "baseline", "metaAssessment", "candidate", "replay",
    "disposition", "limitations", "nextActions", "integrity",
}
ANCHORS = {
    "not_applicable", "unavailable", "conflicting", "fails_mandatory",
    "partially_supported", "supported", "independently_verified",
}
FAVORABLE = {"supported", "independently_verified"}
CONTEXTUAL = {"not_applicable", "unavailable", "conflicting", "partially_supported"}
DISPOSITIONS = {"eligible_report_only", "require_context", "blocked"}
REPLAY_STATES = {"complete", "partial", "unavailable"}
SENSITIVE_KEYS = {
    "secret", "token", "password", "credential", "privatekey", "apikey", "promptbody",
    "transcript", "reasoning", "runtimehandle",
}
SCALAR_DECISION_KEYS = {
    "score", "totalscore", "weightedscore", "average", "weightedaverage", "ranking",
    "threshold", "cutoff",
}
ABSOLUTE_PATH = re.compile(r"(?:^|[\s:\"'])(?:/Users/|/home/|file://|[A-Za-z]:\\\\)")


def load_json(path: Path | str) -> Any:
    with Path(path).open("r", encoding="utf-8") as handle:
        return json.load(handle)


def canonical_bytes(value: Any) -> bytes:
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode(
        "utf-8"
    )


def digest_value(value: Any) -> str:
    candidate = copy.deepcopy(value)
    if isinstance(candidate, dict) and isinstance(candidate.get("integrity"), dict):
        candidate["integrity"].pop("digest", None)
    return "sha256:" + hashlib.sha256(canonical_bytes(candidate)).hexdigest()


def digest_file(path: Path) -> str:
    return "sha256:" + hashlib.sha256(path.read_bytes()).hexdigest()


def finding(code: str, message: str, field: str | None = None) -> dict[str, str]:
    result = {"code": code, "message": message}
    if field:
        result["field"] = field
    return result


def add(findings: list[dict[str, str]], condition: bool, code: str, message: str, field: str) -> None:
    if not condition:
        findings.append(finding(code, message, field))


def exact_fields(
    value: Any,
    expected: set[str],
    findings: list[dict[str, str]],
    field: str,
) -> bool:
    if not isinstance(value, dict):
        findings.append(finding("shape", "must be an object", field))
        return False
    actual = set(value)
    if actual != expected:
        findings.append(
            finding(
                "closed_shape",
                f"fields must equal {sorted(expected)}; got {sorted(actual)}",
                field,
            )
        )
        return False
    return True


def unique_ids(items: Any, key: str, findings: list[dict[str, str]], field: str) -> dict[str, Any]:
    if not isinstance(items, list):
        findings.append(finding("shape", "must be an array", field))
        return {}
    result: dict[str, Any] = {}
    for index, item in enumerate(items):
        if not isinstance(item, dict) or not isinstance(item.get(key), str) or not item.get(key):
            findings.append(finding("identity", f"{key} must be a non-empty string", f"{field}[{index}]"))
            continue
        identity = item[key]
        if identity in result:
            findings.append(finding("duplicate", f"duplicate {key}: {identity}", field))
        result[identity] = item
    return result


def walk_portability(value: Any, findings: list[dict[str, str]], field: str = "$") -> None:
    if isinstance(value, dict):
        for key, child in value.items():
            normalized = re.sub(r"[^A-Za-z0-9]", "", key).lower()
            if normalized in SENSITIVE_KEYS:
                findings.append(finding("sensitive_field", f"tracked field is prohibited: {key}", f"{field}.{key}"))
            if normalized in SCALAR_DECISION_KEYS:
                findings.append(finding("scalar_decision", f"scalar rubric decision field is prohibited: {key}", f"{field}.{key}"))
            walk_portability(child, findings, f"{field}.{key}")
    elif isinstance(value, list):
        for index, child in enumerate(value):
            walk_portability(child, findings, f"{field}[{index}]")
    elif isinstance(value, str) and ABSOLUTE_PATH.search(value):
        findings.append(finding("nonportable_ref", "absolute local path or file URI is prohibited", field))


def validate_binding(
    binding: Any,
    expected_ref: str,
    expected_digest: str,
    findings: list[dict[str, str]],
    field: str,
) -> None:
    if not exact_fields(binding, {"ref", "digest"}, findings, field):
        return
    add(findings, binding.get("ref") == expected_ref, "binding_ref", "binding ref mismatch", f"{field}.ref")
    add(findings, binding.get("digest") == expected_digest, "binding_digest", "binding digest mismatch", f"{field}.digest")


def validate_common(record: Any, expected_fields: set[str], findings: list[dict[str, str]]) -> bool:
    if not exact_fields(record, expected_fields, findings, "$"):
        return False
    add(findings, record.get("schemaVersion") == 1, "schema_version", "schemaVersion must equal 1", "schemaVersion")
    add(findings, record.get("status") == "report_only", "status", "status must equal report_only", "status")
    add(findings, record.get("authorityEffect") == "none", "authority", "authorityEffect must equal none", "authorityEffect")
    for name in ("limitations", "nextActions"):
        add(findings, isinstance(record.get(name), list) and bool(record.get(name)), "evidence_boundary", f"{name} must be non-empty", name)
    integrity = record.get("integrity")
    if exact_fields(integrity, {"algorithm", "digest"}, findings, "integrity"):
        add(findings, integrity.get("algorithm") == "sha256", "integrity_algorithm", "algorithm must equal sha256", "integrity.algorithm")
        add(findings, integrity.get("digest") == digest_value(record), "integrity_digest", "record integrity digest mismatch", "integrity.digest")
    walk_portability(record, findings)
    return True


def validate_result_evidence(
    result: dict[str, Any],
    anchor: str,
    findings: list[dict[str, str]],
    field: str,
) -> None:
    evidence = result.get("evidenceRefs")
    limitations = result.get("limitations")
    add(findings, isinstance(evidence, list), "evidence_shape", "evidenceRefs must be an array", f"{field}.evidenceRefs")
    add(findings, isinstance(limitations, list), "limitation_shape", "limitations must be an array", f"{field}.limitations")
    if anchor in FAVORABLE:
        add(findings, isinstance(evidence, list) and bool(evidence), "missing_evidence", "favorable anchor requires evidence", f"{field}.evidenceRefs")
    if anchor in CONTEXTUAL or anchor == "fails_mandatory":
        add(findings, isinstance(limitations, list) and bool(limitations), "missing_limitation", "non-favorable anchor requires a limitation", f"{field}.limitations")


def derive_component_disposition(
    profile: dict[str, Any], results: dict[str, dict[str, Any]]
) -> str:
    contextual = False
    for criterion in profile["criteria"]:
        anchor = results.get(criterion["id"], {}).get("anchor")
        if anchor == "fails_mandatory":
            return "blocked"
        if anchor not in FAVORABLE:
            contextual = True
    return "require_context" if contextual else "eligible_report_only"


def validate_component(
    item: Any,
    index: int,
    profiles: dict[str, dict[str, Any]],
    findings: list[dict[str, str]],
) -> str:
    field = f"componentAssessments[{index}]"
    expected = {"componentId", "componentClass", "componentRef", "profileId", "criterionResults", "disposition"}
    if not exact_fields(item, expected, findings, field):
        return "blocked"
    profile = profiles.get(item.get("profileId"))
    if profile is None:
        findings.append(finding("component_profile", "unknown component profile", f"{field}.profileId"))
        return "blocked"
    add(findings, item.get("componentClass") == profile["componentClass"], "component_class", "componentClass does not match profile", f"{field}.componentClass")
    results = unique_ids(item.get("criterionResults"), "criterionId", findings, f"{field}.criterionResults")
    expected_criteria = {criterion["id"]: criterion for criterion in profile["criteria"]}
    add(findings, set(results) == set(expected_criteria), "criterion_coverage", "criterion results must exactly cover the component profile", f"{field}.criterionResults")
    for criterion_id, result in results.items():
        result_field = f"{field}.criterionResults[{criterion_id}]"
        if not exact_fields(result, {"criterionId", "kind", "anchor", "evidenceRefs", "limitations"}, findings, result_field):
            continue
        criterion = expected_criteria.get(criterion_id)
        if criterion:
            add(findings, result.get("kind") == criterion["kind"], "criterion_kind", "criterion kind mismatch", f"{result_field}.kind")
        add(findings, result.get("anchor") in ANCHORS, "anchor", "unknown rubric anchor", f"{result_field}.anchor")
        validate_result_evidence(result, result.get("anchor"), findings, result_field)
    derived = derive_component_disposition(profile, results)
    add(findings, item.get("disposition") == derived, "component_disposition", f"disposition must equal derived value {derived}", f"{field}.disposition")
    return derived


def derive_relation_disposition(
    exact_results: dict[str, dict[str, Any]], semantic_results: dict[str, dict[str, Any]]
) -> str:
    if any(result.get("state") == "fail" for result in exact_results.values()):
        return "blocked"
    if any(result.get("anchor") == "fails_mandatory" for result in semantic_results.values()):
        return "blocked"
    contextual = any(result.get("state") != "pass" for result in exact_results.values())
    contextual = contextual or any(result.get("anchor") not in FAVORABLE for result in semantic_results.values())
    return "require_context" if contextual else "eligible_report_only"


def scenario_classes(item: dict[str, Any]) -> set[str]:
    result = set()
    for ref in item.get("scenarioRefs", []):
        if isinstance(ref, str) and ":" in ref:
            result.add(ref.rsplit(":", 1)[-1])
    return result


def validate_relation(
    item: Any,
    index: int,
    profiles: dict[str, dict[str, Any]],
    components: dict[str, dict[str, Any]],
    findings: list[dict[str, str]],
) -> tuple[str, bool]:
    field = f"relationAssessments[{index}]"
    expected = {
        "edgeId", "producerComponentId", "consumerComponentId", "relationType", "profileId",
        "exactInvariantResults", "semanticCriterionResults", "scenarioRefs", "disposition",
    }
    if not exact_fields(item, expected, findings, field):
        return "blocked", False
    profile = profiles.get(item.get("profileId"))
    if profile is None:
        findings.append(finding("relation_profile", "unknown relation profile", f"{field}.profileId"))
        return "blocked", False
    producer = components.get(item.get("producerComponentId"))
    consumer = components.get(item.get("consumerComponentId"))
    add(findings, producer is not None, "producer", "producer component does not exist", f"{field}.producerComponentId")
    add(findings, consumer is not None, "consumer", "consumer component does not exist", f"{field}.consumerComponentId")
    if producer:
        add(findings, producer.get("componentClass") in profile["producerClasses"], "producer_class", "producer class is incompatible with relation profile", f"{field}.producerComponentId")
    if consumer:
        add(findings, consumer.get("componentClass") in profile["consumerClasses"], "consumer_class", "consumer class is incompatible with relation profile", f"{field}.consumerComponentId")
    add(findings, item.get("relationType") == profile["relationType"], "relation_type", "relationType does not match profile", f"{field}.relationType")

    exact_results = unique_ids(item.get("exactInvariantResults"), "criterionId", findings, f"{field}.exactInvariantResults")
    add(findings, set(exact_results) == set(profile["exactInvariants"]), "exact_coverage", "exact invariant results must cover the profile", f"{field}.exactInvariantResults")
    for criterion_id, result in exact_results.items():
        result_field = f"{field}.exactInvariantResults[{criterion_id}]"
        if not exact_fields(result, {"criterionId", "state", "evidenceRefs", "limitations"}, findings, result_field):
            continue
        state = result.get("state")
        add(findings, state in {"pass", "fail", "unavailable"}, "exact_state", "unknown exact state", f"{result_field}.state")
        if state == "pass":
            add(findings, bool(result.get("evidenceRefs")), "missing_evidence", "passing invariant requires evidence", f"{result_field}.evidenceRefs")
        else:
            add(findings, bool(result.get("limitations")), "missing_limitation", "failed or unavailable invariant requires limitation", f"{result_field}.limitations")

    semantic_results = unique_ids(item.get("semanticCriterionResults"), "criterionId", findings, f"{field}.semanticCriterionResults")
    add(findings, set(semantic_results) == set(profile["semanticCriteria"]), "semantic_coverage", "semantic results must cover the relation profile", f"{field}.semanticCriterionResults")
    for criterion_id, result in semantic_results.items():
        result_field = f"{field}.semanticCriterionResults[{criterion_id}]"
        if not exact_fields(result, {"criterionId", "anchor", "evidenceRefs", "limitations"}, findings, result_field):
            continue
        add(findings, result.get("anchor") in ANCHORS, "anchor", "unknown rubric anchor", f"{result_field}.anchor")
        validate_result_evidence(result, result.get("anchor"), findings, result_field)

    scenarios = scenario_classes(item)
    covered = set(profile["scenarioClasses"]) <= scenarios
    add(findings, covered, "scenario_coverage", "scenarioRefs must cover every profile scenario class", f"{field}.scenarioRefs")
    derived = derive_relation_disposition(exact_results, semantic_results)
    add(findings, item.get("disposition") == derived, "relation_disposition", f"disposition must equal derived value {derived}", f"{field}.disposition")
    return derived, covered


def derive_perspective_status(component_states: list[str], edge_states: list[str]) -> str:
    states = component_states + edge_states
    if not states:
        return "unavailable"
    if "blocked" in states:
        return "conflicting"
    if "require_context" in states:
        return "partial"
    return "supported"


def validate_architecture_assessment(record: Any, catalog: dict[str, Any]) -> dict[str, Any]:
    findings: list[dict[str, str]] = []
    if not validate_common(record, ASSESSMENT_FIELDS, findings):
        return make_report("unknown", findings, "blocked")
    add(findings, record.get("kind") == "component-interoperability-assessment/v1", "kind", "unexpected assessment kind", "kind")
    validate_binding(record.get("catalogBinding"), CATALOG_REF, digest_file(CATALOG_PATH), findings, "catalogBinding")

    subject = record.get("subject")
    subject_fields = {"architectureRef", "architectureRevision", "architectureDigest", "objectiveRef", "executionMode"}
    if exact_fields(subject, subject_fields, findings, "subject"):
        ref = subject.get("architectureRef")
        path = REPO_ROOT / ref if isinstance(ref, str) else None
        add(findings, bool(path and path.is_file()), "architecture_ref", "architectureRef must identify an existing repository file", "subject.architectureRef")
        if path and path.is_file():
            add(findings, subject.get("architectureDigest") == digest_file(path), "architecture_digest", "architecture digest mismatch", "subject.architectureDigest")
        add(findings, subject.get("executionMode") in {"communication", "investigation", "single_task", "loop", "orchestration", "session_control"}, "execution_mode", "unknown execution mode", "subject.executionMode")

    component_profiles = {item["profileId"]: item for item in catalog["componentProfiles"]}
    relation_profiles = {item["profileId"]: item for item in catalog["relationProfiles"]}
    components = unique_ids(record.get("componentAssessments"), "componentId", findings, "componentAssessments")
    component_states: dict[str, str] = {}
    for index, item in enumerate(record.get("componentAssessments", [])):
        component_states[item.get("componentId", f"invalid:{index}")] = validate_component(item, index, component_profiles, findings)

    edges = unique_ids(record.get("relationAssessments"), "edgeId", findings, "relationAssessments")
    edge_states: dict[str, str] = {}
    scenario_coverage: dict[str, bool] = {}
    for index, item in enumerate(record.get("relationAssessments", [])):
        state, covered = validate_relation(item, index, relation_profiles, components, findings)
        edge_id = item.get("edgeId", f"invalid:{index}")
        edge_states[edge_id] = state
        scenario_coverage[edge_id] = covered

    perspective_ids = {item["id"] for item in catalog["perspectives"]}
    perspectives = unique_ids(record.get("perspectiveAssessments"), "perspectiveId", findings, "perspectiveAssessments")
    add(findings, set(perspectives) == perspective_ids, "perspective_coverage", "perspectives must exactly cover the catalog", "perspectiveAssessments")
    for perspective_id, item in perspectives.items():
        field = f"perspectiveAssessments[{perspective_id}]"
        expected = {"perspectiveId", "status", "componentIds", "edgeIds", "evidenceRefs", "limitations"}
        if not exact_fields(item, expected, findings, field):
            continue
        component_ids = item.get("componentIds", [])
        edge_ids = item.get("edgeIds", [])
        add(findings, isinstance(component_ids, list) and set(component_ids) <= set(components), "perspective_component", "perspective references an unknown component", f"{field}.componentIds")
        add(findings, isinstance(edge_ids, list) and set(edge_ids) <= set(edges), "perspective_edge", "perspective references an unknown edge", f"{field}.edgeIds")
        derived = derive_perspective_status(
            [component_states.get(identity, "blocked") for identity in component_ids if identity in components],
            [edge_states.get(identity, "blocked") for identity in edge_ids if identity in edges],
        )
        add(findings, item.get("status") == derived, "perspective_status", f"status must equal derived value {derived}", f"{field}.status")
        if derived == "supported":
            add(findings, bool(item.get("evidenceRefs")), "perspective_evidence", "supported perspective requires evidence", f"{field}.evidenceRefs")
        else:
            add(findings, bool(item.get("limitations")), "perspective_limitation", "non-supported perspective requires limitation", f"{field}.limitations")

    composition = record.get("composition")
    composition_fields = {
        "requiredComponentIds", "requiredEdgeIds", "allMandatoryComponentsEligible",
        "allMandatoryEdgesEligible", "requiredScenariosCovered", "acceptedOutcomeJoin", "disposition",
    }
    derived_composition = "blocked"
    if exact_fields(composition, composition_fields, findings, "composition"):
        required_components = set(composition.get("requiredComponentIds", []))
        required_edges = set(composition.get("requiredEdgeIds", []))
        add(findings, required_components == set(components), "composition_components", "requiredComponentIds must equal assessed components", "composition.requiredComponentIds")
        add(findings, required_edges == set(edges), "composition_edges", "requiredEdgeIds must equal assessed edges", "composition.requiredEdgeIds")
        all_components = bool(required_components) and all(component_states.get(identity) == "eligible_report_only" for identity in required_components)
        all_edges = bool(required_edges) and all(edge_states.get(identity) == "eligible_report_only" for identity in required_edges)
        all_scenarios = bool(required_edges) and all(scenario_coverage.get(identity, False) for identity in required_edges)
        add(findings, composition.get("allMandatoryComponentsEligible") is all_components, "composition_component_gate", "component gate does not match derived state", "composition.allMandatoryComponentsEligible")
        add(findings, composition.get("allMandatoryEdgesEligible") is all_edges, "composition_edge_gate", "edge gate does not match derived state", "composition.allMandatoryEdgesEligible")
        add(findings, composition.get("requiredScenariosCovered") is all_scenarios, "composition_scenario_gate", "scenario gate does not match derived state", "composition.requiredScenariosCovered")
        accepted_join = composition.get("acceptedOutcomeJoin")
        add(findings, accepted_join in REPLAY_STATES, "accepted_outcome", "unknown acceptedOutcomeJoin", "composition.acceptedOutcomeJoin")
        if "blocked" in component_states.values() or "blocked" in edge_states.values():
            derived_composition = "blocked"
        elif all_components and all_edges and all_scenarios and accepted_join == "complete":
            derived_composition = "eligible_report_only"
        else:
            derived_composition = "require_context"
        add(findings, composition.get("disposition") == derived_composition, "composition_disposition", f"disposition must equal derived value {derived_composition}", "composition.disposition")

    return make_report(record.get("assessmentId", "unknown"), findings, derived_composition)


def replay_status(replay: dict[str, Any]) -> str:
    states = [
        replay.get("historicalLabelCorpus"), replay.get("temporalHoldout"),
        replay.get("componentFamilyHoldout"), replay.get("relationFailureHoldout"),
    ]
    if all(state == "complete" for state in states):
        return "complete"
    if all(state == "unavailable" for state in states):
        return "unavailable"
    return "partial"


def derive_review_disposition(
    meta: dict[str, dict[str, Any]], baseline: dict[str, Any], replay: dict[str, Any],
    candidate: dict[str, Any], roles_distinct: bool,
) -> str:
    if any(item.get("anchor") == "fails_mandatory" for item in meta.values()):
        return "blocked"
    material_operation = candidate.get("operation") not in {"retain"}
    required_change_evidence = not material_operation or bool(candidate.get("migrationRef") and candidate.get("rollbackRef"))
    eligible = (
        bool(meta)
        and all(item.get("anchor") in FAVORABLE for item in meta.values())
        and baseline.get("acceptedOutcomeJoin") == "complete"
        and baseline.get("independentlyLabeled") is True
        and replay_status(replay) == "complete"
        and roles_distinct
        and required_change_evidence
    )
    return "eligible_report_only" if eligible else "require_context"


def validate_rsi_review(record: Any, catalog: dict[str, Any]) -> dict[str, Any]:
    findings: list[dict[str, str]] = []
    if not validate_common(record, REVIEW_FIELDS, findings):
        return make_report("unknown", findings, "blocked")
    add(findings, record.get("kind") == "rubric-rsi-review/v1", "kind", "unexpected RSI review kind", "kind")
    catalog_digest = digest_file(CATALOG_PATH)
    validate_binding(record.get("catalogBinding"), CATALOG_REF, catalog_digest, findings, "catalogBinding")

    subject = record.get("subject")
    if exact_fields(subject, {"rubricDefinition", "rubricProfiles", "consumerPopulationRef"}, findings, "subject"):
        validate_binding(subject.get("rubricDefinition"), CATALOG_REF, catalog_digest, findings, "subject.rubricDefinition")
        profiles = subject.get("rubricProfiles")
        add(findings, isinstance(profiles, list) and bool(profiles), "rubric_profiles", "rubricProfiles must not be empty", "subject.rubricProfiles")
        for index, binding in enumerate(profiles or []):
            validate_binding(binding, CATALOG_REF, catalog_digest, findings, f"subject.rubricProfiles[{index}]")

    baseline = record.get("baseline")
    baseline_fields = {"populationRef", "windowRef", "acceptedOutcomeJoin", "independentlyLabeled", "metrics"}
    if exact_fields(baseline, baseline_fields, findings, "baseline"):
        add(findings, baseline.get("acceptedOutcomeJoin") in REPLAY_STATES, "baseline_join", "unknown acceptedOutcomeJoin", "baseline.acceptedOutcomeJoin")
        metrics = unique_ids(baseline.get("metrics"), "metricId", findings, "baseline.metrics")
        for metric_id, metric in metrics.items():
            field = f"baseline.metrics[{metric_id}]"
            if not exact_fields(metric, {"metricId", "status", "value", "unit", "evidenceRefs"}, findings, field):
                continue
            status = metric.get("status")
            add(findings, status in {"observed", "partial", "unavailable"}, "metric_status", "unknown metric status", f"{field}.status")
            if status == "observed":
                add(findings, isinstance(metric.get("value"), (int, float)) and not isinstance(metric.get("value"), bool), "metric_value", "observed metric requires numeric value", f"{field}.value")
                add(findings, bool(metric.get("evidenceRefs")), "metric_evidence", "observed metric requires evidence", f"{field}.evidenceRefs")
            elif status == "unavailable":
                add(findings, metric.get("value") is None, "metric_value", "unavailable metric value must be null", f"{field}.value")

    meta = unique_ids(record.get("metaAssessment"), "criterionId", findings, "metaAssessment")
    add(findings, set(meta) == set(catalog["metaCriteria"]), "meta_coverage", "metaAssessment must exactly cover catalog metaCriteria", "metaAssessment")
    for criterion_id, result in meta.items():
        field = f"metaAssessment[{criterion_id}]"
        if not exact_fields(result, {"criterionId", "anchor", "evidenceRefs", "limitations"}, findings, field):
            continue
        add(findings, result.get("anchor") in ANCHORS, "anchor", "unknown rubric anchor", f"{field}.anchor")
        validate_result_evidence(result, result.get("anchor"), findings, field)

    candidate = record.get("candidate")
    candidate_fields = {
        "operation", "targetRefs", "proposedRefs", "evidenceRefs", "migrationRef", "rollbackRef",
        "candidateAuthorRef", "independentValidatorRef", "decisionOwnerRef", "effectOwnerRef",
    }
    roles_distinct = False
    if exact_fields(candidate, candidate_fields, findings, "candidate"):
        operation = candidate.get("operation")
        add(findings, operation in catalog["rsiOperations"], "operation", "unknown RSI operation", "candidate.operation")
        add(findings, bool(candidate.get("evidenceRefs")), "candidate_evidence", "candidate evidence must not be empty", "candidate.evidenceRefs")
        role_fields = ["candidateAuthorRef", "independentValidatorRef", "decisionOwnerRef", "effectOwnerRef"]
        roles = [candidate.get(name) for name in role_fields]
        roles_distinct = len(roles) == len(set(roles)) and all(isinstance(value, str) and value for value in roles)
        add(findings, roles_distinct, "role_separation", "candidate author, independent validator, decision owner and effect owner must be distinct", "candidate")
        if operation != "retain":
            add(findings, bool(candidate.get("migrationRef")), "migration", "material RSI operation requires migration evidence", "candidate.migrationRef")
            add(findings, bool(candidate.get("rollbackRef")), "rollback", "material RSI operation requires rollback evidence", "candidate.rollbackRef")
        if operation == "create":
            add(findings, bool(candidate.get("proposedRefs")), "proposed_ref", "create requires a proposed artifact", "candidate.proposedRefs")
        elif operation in {"improve", "split", "merge", "retire", "remove"}:
            add(findings, bool(candidate.get("targetRefs")), "target_ref", f"{operation} requires a target", "candidate.targetRefs")

    replay = record.get("replay")
    replay_fields = {"historicalLabelCorpus", "temporalHoldout", "componentFamilyHoldout", "relationFailureHoldout", "status"}
    if exact_fields(replay, replay_fields, findings, "replay"):
        for name in replay_fields - {"status"}:
            add(findings, replay.get(name) in REPLAY_STATES, "replay_state", "unknown replay state", f"replay.{name}")
        derived_replay = replay_status(replay)
        add(findings, replay.get("status") == derived_replay, "replay_status", f"replay status must equal derived value {derived_replay}", "replay.status")

    disposition = record.get("disposition")
    derived = derive_review_disposition(meta, baseline or {}, replay or {}, candidate or {}, roles_distinct)
    if exact_fields(disposition, {"decision", "reasonCodes"}, findings, "disposition"):
        add(findings, disposition.get("decision") in DISPOSITIONS, "review_disposition", "unknown disposition", "disposition.decision")
        add(findings, disposition.get("decision") == derived, "review_disposition", f"decision must equal derived value {derived}", "disposition.decision")
        add(findings, isinstance(disposition.get("reasonCodes"), list) and bool(disposition.get("reasonCodes")), "reason_codes", "reasonCodes must be non-empty", "disposition.reasonCodes")

    return make_report(record.get("reviewId", "unknown"), findings, derived)


def make_report(subject_id: str, findings: list[dict[str, str]], disposition: str) -> dict[str, Any]:
    return {
        "kind": "component-interoperability-rubric-check/v1",
        "subjectId": subject_id,
        "valid": not findings,
        "disposition": disposition,
        "authorityEffect": "none",
        "findings": findings,
    }


def validate(record: Any, catalog: dict[str, Any] | None = None) -> dict[str, Any]:
    resolved_catalog = catalog if catalog is not None else load_json(CATALOG_PATH)
    kind = record.get("kind") if isinstance(record, dict) else None
    if kind == "component-interoperability-assessment/v1":
        return validate_architecture_assessment(record, resolved_catalog)
    if kind == "rubric-rsi-review/v1":
        return validate_rsi_review(record, resolved_catalog)
    return make_report("unknown", [finding("kind", "unsupported or missing record kind", "kind")], "blocked")


def render_markdown(report: dict[str, Any]) -> str:
    lines = [
        "# Component Interoperability Rubric Check",
        "",
        f"- Subject: `{report['subjectId']}`",
        f"- Valid: `{str(report['valid']).lower()}`",
        f"- Disposition: `{report['disposition']}`",
        "- Authority effect: `none`",
        "",
        "## Findings",
        "",
    ]
    if not report["findings"]:
        lines.append("No deterministic findings.")
    else:
        for item in report["findings"]:
            suffix = f" (`{item['field']}`)" if item.get("field") else ""
            lines.append(f"- `{item['code']}`: {item['message']}{suffix}")
    return "\n".join(lines) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("record", type=Path)
    parser.add_argument("--catalog", type=Path, default=CATALOG_PATH)
    parser.add_argument("--format", choices=("json", "markdown"), default="json")
    args = parser.parse_args()
    try:
        record = load_json(args.record)
        catalog = load_json(args.catalog)
        report = validate(record, catalog)
    except (OSError, json.JSONDecodeError, KeyError, TypeError) as error:
        report = make_report(str(args.record), [finding("load", str(error))], "blocked")
    if args.format == "markdown":
        sys.stdout.write(render_markdown(report))
    else:
        json.dump(report, sys.stdout, ensure_ascii=False, indent=2)
        sys.stdout.write("\n")
    return 0 if report["valid"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
