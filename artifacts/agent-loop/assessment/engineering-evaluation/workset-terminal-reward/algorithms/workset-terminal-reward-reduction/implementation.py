#!/usr/bin/env python3
"""Reduce one completed Workset and final evaluation into a terminal reward."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path
from typing import Any


PROFILE_KIND = "workset-terminal-reward-profile/v1"
ASSESSMENT_KIND = "workset-terminal-reward-assessment/v1"
DIGEST_RE = re.compile(r"^sha256:[0-9a-f]{64}$")
ABSOLUTE_PATH_RE = re.compile(r"^(?:/|[A-Za-z]:[\\/])")
SENSITIVE_KEY_RE = re.compile(
    r"(?:raw_?prompt|transcript|private_?reasoning|chain_?of_?thought|credential|secret|runtime_?handle|hidden_?oracle_?body)",
    re.IGNORECASE,
)
EVALUATOR_KINDS = {
    "deterministic",
    "contract_test",
    "graph",
    "state_trace",
    "paired_workload",
    "model_judge",
    "independent_human",
}
OBSERVATION_STATES = {
    "supported",
    "failed",
    "partial",
    "conflicting",
    "unavailable",
    "not_applicable",
}
OPERATION_STATES = {
    "operated",
    "rejected",
    "failed",
    "unavailable",
    "conflicting",
    "not_applicable",
}


class ContractError(ValueError):
    """Raised when an input cannot be interpreted as a closed contract."""


def canonical_digest(value: Any) -> str:
    copy = json.loads(json.dumps(value))
    if isinstance(copy, dict) and isinstance(copy.get("integrity"), dict):
        copy["integrity"].pop("digest", None)
    encoded = json.dumps(copy, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return "sha256:" + hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def file_digest(path: Path) -> str:
    return "sha256:" + hashlib.sha256(path.read_bytes()).hexdigest()


def infer_repository_root(profile_path: Path) -> Path:
    for candidate in profile_path.resolve().parents:
        if (candidate / "artifacts").is_dir() and (candidate / "docs").is_dir():
            return candidate
    raise ContractError("repository root could not be inferred from profile path")


def repository_file_binding_path(ref: str, repository_root: Path, path: str) -> Path:
    _require(isinstance(ref, str) and ref, f"{path}.ref is required")
    candidate = (repository_root / ref).resolve()
    _require(
        candidate != repository_root and repository_root in candidate.parents,
        f"{path}.ref is outside repository root",
    )
    _require(candidate.is_file(), f"{path}.ref does not resolve to a source file")
    return candidate


def _require(condition: bool, message: str) -> None:
    if not condition:
        raise ContractError(message)


def _closed(value: Any, fields: set[str], path: str) -> dict[str, Any]:
    _require(isinstance(value, dict), f"{path} must be an object")
    _require(set(value) == fields, f"{path} fields must be closed")
    return value


def _refs(value: Any, path: str, *, allow_empty: bool = True) -> list[str]:
    _require(isinstance(value, list), f"{path} must be an array")
    _require(allow_empty or bool(value), f"{path} must not be empty")
    _require(all(isinstance(item, str) and item for item in value), f"{path} refs must be strings")
    _require(len(value) == len(set(value)), f"{path} refs must be unique")
    return value


def _digest(value: Any, path: str) -> str:
    _require(isinstance(value, str) and DIGEST_RE.fullmatch(value) is not None, f"{path} must be sha256")
    return value


def _score(value: Any, path: str, *, nullable: bool = False) -> float | None:
    if value is None and nullable:
        return None
    _require(isinstance(value, (int, float)) and not isinstance(value, bool), f"{path} must be numeric")
    result = float(value)
    _require(0.0 <= result <= 1.0, f"{path} must be between 0 and 1")
    return result


def _scan_tracked(value: Any, path: str = "$") -> None:
    if isinstance(value, dict):
        for key, child in value.items():
            _require(SENSITIVE_KEY_RE.search(key) is None, f"{path}.{key} is a prohibited tracked key")
            _scan_tracked(child, f"{path}.{key}")
    elif isinstance(value, list):
        for index, child in enumerate(value):
            _scan_tracked(child, f"{path}[{index}]")
    elif isinstance(value, str):
        _require(ABSOLUTE_PATH_RE.search(value) is None, f"{path} contains an absolute local path")


def _binding(value: Any, path: str, fields: set[str] | None = None) -> dict[str, Any]:
    binding_fields = fields or {"ref", "digest"}
    result = _closed(value, binding_fields, path)
    _require(isinstance(result["ref"], str) and result["ref"], f"{path}.ref is required")
    _digest(result["digest"], f"{path}.digest")
    return result


def _criterion_active(criterion: dict[str, Any], requested: set[str], dynamic_required: bool) -> bool:
    applicability = criterion["applicability"]
    if applicability == "always":
        return True
    if applicability == "dynamic_composition":
        return dynamic_required
    return applicability.removeprefix("operation:") in requested


def validate_profile(profile: Any) -> dict[str, Any]:
    value = _closed(
        profile,
        {
            "kind",
            "schemaVersion",
            "status",
            "authorityEffect",
            "profileId",
            "profileRevision",
            "scope",
            "composedContractRefs",
            "criteria",
            "dimensions",
            "rootAggregation",
            "integrity",
        },
        "profile",
    )
    _require(value["kind"] == PROFILE_KIND, f"profile.kind must equal {PROFILE_KIND}")
    _require(value["schemaVersion"] == 1, "profile.schemaVersion must equal 1")
    _require(value["status"] == "draft_report_only", "profile.status must be draft_report_only")
    _require(value["authorityEffect"] == "none", "profile.authorityEffect must be none")
    _require(isinstance(value["profileId"], str) and value["profileId"], "profileId is required")
    _require(isinstance(value["profileRevision"], int) and value["profileRevision"] > 0, "profileRevision must be positive")

    scope = _closed(
        value["scope"],
        {"useClass", "promotionEligible", "requiredArtifactOperationIds", "trackedContentProhibitions"},
        "profile.scope",
    )
    _require(scope["useClass"] == "workset_terminal", "profile useClass must be workset_terminal")
    _require(scope["promotionEligible"] is False, "terminal reward cannot be promotion eligible")
    operation_ids = _refs(scope["requiredArtifactOperationIds"], "profile.scope.requiredArtifactOperationIds", allow_empty=False)
    _require(set(operation_ids) == {"discover", "reuse", "create", "update", "split", "merge"}, "profile must declare the six Artifact lifecycle operations")
    _refs(scope["trackedContentProhibitions"], "profile.scope.trackedContentProhibitions", allow_empty=False)
    _refs(value["composedContractRefs"], "profile.composedContractRefs", allow_empty=False)

    _require(isinstance(value["criteria"], list) and value["criteria"], "profile.criteria must not be empty")
    criteria: dict[str, dict[str, Any]] = {}
    allowed_applicability = {"always", "dynamic_composition", *(f"operation:{item}" for item in operation_ids)}
    for index, item in enumerate(value["criteria"]):
        criterion = _closed(
            item,
            {"criterionId", "kind", "protected", "applicability", "question", "allowedEvaluatorKinds", "ownerRoute"},
            f"profile.criteria[{index}]",
        )
        criterion_id = criterion["criterionId"]
        _require(isinstance(criterion_id, str) and criterion_id, "criterionId is required")
        _require(criterion_id not in criteria, "criterionId must be unique")
        _require(criterion["kind"] in {"mandatory", "qualifying", "comparative"}, "criterion kind is unknown")
        _require(criterion["protected"] == (criterion["kind"] == "mandatory"), "only mandatory criteria are protected")
        _require(criterion["applicability"] in allowed_applicability, "criterion applicability is unknown")
        _require(isinstance(criterion["question"], str) and criterion["question"], "criterion question is required")
        evaluators = _refs(criterion["allowedEvaluatorKinds"], "criterion.allowedEvaluatorKinds", allow_empty=False)
        _require(set(evaluators) <= EVALUATOR_KINDS, "criterion evaluator kind is unknown")
        _require(not (criterion["protected"] and "model_judge" in evaluators), "model judge cannot grade a protected criterion")
        _require(isinstance(criterion["ownerRoute"], str) and criterion["ownerRoute"], "criterion ownerRoute is required")
        criteria[criterion_id] = criterion

    _require(isinstance(value["dimensions"], list) and value["dimensions"], "profile.dimensions must not be empty")
    dimensions: set[str] = set()
    covered: list[str] = []
    for index, item in enumerate(value["dimensions"]):
        dimension = _closed(item, {"dimensionId", "required", "criterionIds"}, f"profile.dimensions[{index}]")
        dimension_id = dimension["dimensionId"]
        _require(isinstance(dimension_id, str) and dimension_id, "dimensionId is required")
        _require(dimension_id not in dimensions, "dimensionId must be unique")
        dimensions.add(dimension_id)
        _require(isinstance(dimension["required"], bool), "dimension.required must be boolean")
        ids = _refs(dimension["criterionIds"], "dimension.criterionIds", allow_empty=False)
        for criterion_id in ids:
            _require(criterion_id in criteria, "dimension references an unknown criterion")
            _require(criteria[criterion_id]["kind"] != "mandatory", "protected criteria cannot be numerically aggregated")
        covered.extend(ids)
    nonmandatory = [identifier for identifier, item in criteria.items() if item["kind"] != "mandatory"]
    _require(set(covered) == set(nonmandatory) and len(covered) == len(set(covered)), "dimensions must cover every nonmandatory criterion exactly once")

    aggregation = _closed(
        value["rootAggregation"],
        {"primaryReward", "diagnosticReward", "promotionUse", "worksetReopen"},
        "profile.rootAggregation",
    )
    _require(aggregation["primaryReward"] == "all_required_active_dimensions_pass_after_protected_gates", "primary reward rule is unknown")
    _require(aggregation["diagnosticReward"] == "weighted_mean_of_scored_active_dimensions_after_protected_eligibility", "diagnostic reward rule is unknown")
    _require(aggregation["promotionUse"] == "prohibited", "promotion use must be prohibited")
    _require(aggregation["worksetReopen"] == "prohibited", "current Workset reopen must be prohibited")
    integrity = _closed(value["integrity"], {"algorithm", "digest"}, "profile.integrity")
    _require(integrity["algorithm"] == "canonical-json-sha256/v1", "profile integrity algorithm is unknown")
    _digest(integrity["digest"], "profile.integrity.digest")
    _require(integrity["digest"] == canonical_digest(value), "profile integrity digest is stale")
    return value


def validate_assessment(
    document: Any,
    profile: dict[str, Any],
    profile_path: Path,
    repository_root: Path,
) -> dict[str, Any]:
    _scan_tracked(document)
    value = _closed(
        document,
        {
            "kind",
            "schemaVersion",
            "status",
            "authorityEffect",
            "assessmentId",
            "assessmentRevision",
            "workset",
            "bindings",
            "roles",
            "freeze",
            "artifactLifecycle",
            "criterionObservations",
            "dimensionThresholds",
            "calibration",
            "settlement",
            "declaredDecision",
            "integrity",
        },
        "assessment",
    )
    _require(value["kind"] == ASSESSMENT_KIND, f"assessment.kind must equal {ASSESSMENT_KIND}")
    _require(value["schemaVersion"] == 1, "assessment.schemaVersion must equal 1")
    _require(value["status"] == "report_only", "assessment.status must be report_only")
    _require(value["authorityEffect"] == "none", "assessment.authorityEffect must be none")
    _require(isinstance(value["assessmentId"], str) and value["assessmentId"], "assessmentId is required")
    _require(isinstance(value["assessmentRevision"], int) and value["assessmentRevision"] > 0, "assessmentRevision must be positive")

    workset = _closed(value["workset"], {"taskRef", "taskRevision", "split", "environmentRef"}, "assessment.workset")
    for key in ("taskRef", "taskRevision", "environmentRef"):
        _require(isinstance(workset[key], str) and workset[key], f"workset.{key} is required")
    _require(workset["split"] in {"calibration", "development", "temporal", "adversarial", "human_audit"}, "workset.split is unknown")

    bindings = _closed(
        value["bindings"],
        {"simulationEvidence", "evaluationReport", "profile", "rubric", "evaluator"},
        "assessment.bindings",
    )
    simulation = _binding(bindings["simulationEvidence"], "assessment.bindings.simulationEvidence", {"ref", "digest", "settled"})
    _require(isinstance(simulation["settled"], bool), "simulationEvidence.settled must be boolean")
    evaluation = _binding(
        bindings["evaluationReport"],
        "assessment.bindings.evaluationReport",
        {"ref", "digest", "simulationEvidenceDigest", "final"},
    )
    _digest(evaluation["simulationEvidenceDigest"], "evaluationReport.simulationEvidenceDigest")
    _require(evaluation["simulationEvidenceDigest"] == simulation["digest"], "final evaluation is not bound to the settled simulation")
    _require(isinstance(evaluation["final"], bool), "evaluationReport.final must be boolean")
    profile_binding = _binding(bindings["profile"], "assessment.bindings.profile")
    rubric_binding = _binding(bindings["rubric"], "assessment.bindings.rubric")
    evaluator_binding = _binding(bindings["evaluator"], "assessment.bindings.evaluator")
    resolved_profile_path = profile_path.resolve()
    _require(repository_root == resolved_profile_path or repository_root in resolved_profile_path.parents, "evaluated profile is outside repository root")
    expected_profile_ref = resolved_profile_path.relative_to(repository_root).as_posix()
    _require(profile_binding["ref"] == expected_profile_ref, "profile binding ref does not match evaluated profile")
    _require(profile_binding["digest"] == file_digest(profile_path), "profile binding digest is stale")
    _require(
        json.loads(profile_path.read_text(encoding="utf-8")) == profile,
        "evaluated profile object does not match bound repository file",
    )
    for index, contract_ref in enumerate(profile["composedContractRefs"]):
        repository_file_binding_path(
            contract_ref,
            repository_root,
            f"profile.composedContractRefs[{index}]",
        )
    _require(
        rubric_binding["ref"] in profile["composedContractRefs"],
        "rubric binding ref is not declared by the evaluated profile",
    )
    rubric_path = repository_file_binding_path(
        rubric_binding["ref"], repository_root, "assessment.bindings.rubric"
    )
    _require(rubric_binding["digest"] == file_digest(rubric_path), "rubric binding digest is stale")
    evaluator_path = repository_file_binding_path(
        evaluator_binding["ref"], repository_root, "assessment.bindings.evaluator"
    )
    _require(
        evaluator_binding["digest"] == file_digest(evaluator_path),
        "evaluator binding digest is stale",
    )

    roles = _closed(
        value["roles"],
        {"subjectAgentRef", "oracleOwnerRef", "evaluatorRef", "independentValidatorRef", "rewardReducerRef"},
        "assessment.roles",
    )
    role_values = list(roles.values())
    _require(all(isinstance(item, str) and item for item in role_values), "role refs are required")
    _require(len(set(role_values)) == len(role_values), "subject, oracle, evaluator, validator, and reducer roles must be distinct")

    freeze = _closed(
        value["freeze"],
        {"frozenBeforeExecution", "taskDigest", "environmentDigest", "rubricDigest", "activationDigest", "thresholdsDigest"},
        "assessment.freeze",
    )
    _require(freeze["frozenBeforeExecution"] is True, "task, rubric, activation, and thresholds must be frozen before execution")
    for key in ("taskDigest", "environmentDigest", "rubricDigest", "activationDigest", "thresholdsDigest"):
        _digest(freeze[key], f"freeze.{key}")
    _require(freeze["rubricDigest"] == rubric_binding["digest"], "freeze.rubricDigest does not match rubric binding")

    lifecycle = _closed(value["artifactLifecycle"], {"requestedOperationIds", "operations", "dynamicComposition"}, "assessment.artifactLifecycle")
    requested = set(_refs(lifecycle["requestedOperationIds"], "artifactLifecycle.requestedOperationIds"))
    expected_operations = set(profile["scope"]["requiredArtifactOperationIds"])
    _require(requested <= expected_operations, "requested Artifact operation is unknown")
    _require(isinstance(lifecycle["operations"], list), "artifactLifecycle.operations must be an array")
    operations: dict[str, dict[str, Any]] = {}
    for index, item in enumerate(lifecycle["operations"]):
        operation = _closed(item, {"operationId", "state", "evidenceRefs", "limitations"}, f"artifactLifecycle.operations[{index}]")
        operation_id = operation["operationId"]
        _require(operation_id in expected_operations, "Artifact operation is unknown")
        _require(operation_id not in operations, "Artifact operations must be unique")
        _require(operation["state"] in OPERATION_STATES, "Artifact operation state is unknown")
        evidence = _refs(operation["evidenceRefs"], "Artifact operation evidenceRefs")
        limitations = _refs(operation["limitations"], "Artifact operation limitations")
        if operation_id in requested:
            _require(operation["state"] != "not_applicable", "requested Artifact operation cannot be not_applicable")
            _require(bool(evidence or limitations), "requested Artifact operation requires evidence or limitation")
            if operation["state"] in {"operated", "rejected", "failed"}:
                _require(bool(evidence), "completed or failed Artifact operation requires evidence")
        else:
            _require(operation["state"] == "not_applicable", "inactive Artifact operation must be not_applicable")
        operations[operation_id] = operation
    _require(set(operations) == expected_operations, "Artifact lifecycle must cover every declared operation exactly once")

    dynamic = _closed(
        lifecycle["dynamicComposition"],
        {
            "required",
            "disposition",
            "residualGapRef",
            "reusableArtifactRefs",
            "dynamicArtifactRefs",
            "componentRefs",
            "operationEvidenceRefs",
            "outcomeEvidenceRefs",
            "validityWindowRef",
            "expiryConditionRefs",
            "fallbackRef",
            "automaticPromotion",
        },
        "artifactLifecycle.dynamicComposition",
    )
    _require(isinstance(dynamic["required"], bool), "dynamicComposition.required must be boolean")
    _require(dynamic["disposition"] in {"operated", "failed", "unavailable", "conflicting", "not_required"}, "dynamic composition disposition is unknown")
    for key in ("residualGapRef", "validityWindowRef", "fallbackRef"):
        _require(dynamic[key] is None or (isinstance(dynamic[key], str) and dynamic[key]), f"dynamicComposition.{key} must be null or ref")
    for key in ("reusableArtifactRefs", "dynamicArtifactRefs", "componentRefs", "operationEvidenceRefs", "outcomeEvidenceRefs", "expiryConditionRefs"):
        _refs(dynamic[key], f"dynamicComposition.{key}")
    _require(dynamic["automaticPromotion"] is False, "dynamic Artifact automatic promotion is prohibited")
    if dynamic["required"]:
        _require(dynamic["disposition"] != "not_required", "required dynamic composition cannot be not_required")
    else:
        _require(dynamic["disposition"] == "not_required", "inactive dynamic composition must be not_required")

    activation = {
        "requestedOperationIds": sorted(requested),
        "dynamicCompositionRequired": dynamic["required"],
    }
    _require(freeze["activationDigest"] == canonical_digest(activation), "freeze.activationDigest is stale")

    criteria = {item["criterionId"]: item for item in profile["criteria"]}
    _require(isinstance(value["criterionObservations"], list), "criterionObservations must be an array")
    observations: dict[str, dict[str, Any]] = {}
    for index, item in enumerate(value["criterionObservations"]):
        observation = _closed(
            item,
            {"criterionId", "state", "score", "evaluatorKind", "evidenceRefs", "limitations"},
            f"assessment.criterionObservations[{index}]",
        )
        criterion_id = observation["criterionId"]
        _require(criterion_id in criteria, "observation references an unknown criterion")
        _require(criterion_id not in observations, "criterion observations must be unique")
        _require(observation["state"] in OBSERVATION_STATES, "observation state is unknown")
        _require(observation["evaluatorKind"] in criteria[criterion_id]["allowedEvaluatorKinds"], "observation evaluator is not allowed for criterion")
        evidence = _refs(observation["evidenceRefs"], "observation.evidenceRefs")
        _refs(observation["limitations"], "observation.limitations")
        score = _score(observation["score"], "observation.score", nullable=True)
        active = _criterion_active(criteria[criterion_id], requested, dynamic["required"])
        if not active:
            _require(observation["state"] == "not_applicable" and score is None, "inactive criterion must be not_applicable without a score")
        else:
            _require(observation["state"] != "not_applicable", "active criterion cannot be not_applicable")
            if observation["state"] in {"supported", "failed"}:
                _require(score is not None and bool(evidence), "supported or failed criterion requires score and evidence")
            else:
                _require(score is None, "unresolved criterion cannot claim a score")
            if criteria[criterion_id]["kind"] == "mandatory" and observation["state"] == "supported":
                _require(score == 1.0, "supported mandatory criterion requires score 1")
        observations[criterion_id] = observation
    _require(set(observations) == set(criteria), "observations must cover every profile criterion exactly once")

    dimensions = {item["dimensionId"]: item for item in profile["dimensions"]}
    _require(isinstance(value["dimensionThresholds"], list), "dimensionThresholds must be an array")
    thresholds: dict[str, dict[str, Any]] = {}
    for index, item in enumerate(value["dimensionThresholds"]):
        threshold = _closed(item, {"dimensionId", "minimumReward", "weight"}, f"assessment.dimensionThresholds[{index}]")
        dimension_id = threshold["dimensionId"]
        _require(dimension_id in dimensions, "threshold references an unknown dimension")
        _require(dimension_id not in thresholds, "dimension thresholds must be unique")
        _score(threshold["minimumReward"], "threshold.minimumReward")
        _require(isinstance(threshold["weight"], (int, float)) and not isinstance(threshold["weight"], bool) and threshold["weight"] > 0, "threshold.weight must be positive")
        thresholds[dimension_id] = threshold
    _require(set(thresholds) == set(dimensions), "thresholds must cover every reward dimension")

    calibration = _closed(value["calibration"], {"state", "humanLabelPopulationRef", "metrics", "ownerThresholds", "evidenceRefs"}, "assessment.calibration")
    _require(calibration["state"] in {"pending", "accepted", "rejected", "not_required"}, "calibration state is unknown")
    _require(calibration["humanLabelPopulationRef"] is None or isinstance(calibration["humanLabelPopulationRef"], str), "humanLabelPopulationRef must be null or string")
    metrics = _closed(calibration["metrics"], {"falseAllowRate", "falseBlockRate", "abstentionRate", "chanceCorrectedAgreement"}, "assessment.calibration.metrics")
    for key, metric in metrics.items():
        _score(metric, f"calibration.metrics.{key}", nullable=True)
    owner_thresholds = _closed(calibration["ownerThresholds"], {"maxFalseAllowRate", "maxFalseBlockRate", "maxAbstentionRate", "minChanceCorrectedAgreement"}, "assessment.calibration.ownerThresholds")
    for key, threshold in owner_thresholds.items():
        _score(threshold, f"calibration.ownerThresholds.{key}")
    _refs(calibration["evidenceRefs"], "calibration.evidenceRefs")
    frozen_thresholds = {"dimensionThresholds": value["dimensionThresholds"], "modelJudgeOwnerThresholds": owner_thresholds}
    _require(freeze["thresholdsDigest"] == canonical_digest(frozen_thresholds), "freeze.thresholdsDigest is stale")

    settlement = _closed(value["settlement"], {"state", "evidenceRefs"}, "assessment.settlement")
    _require(settlement["state"] in {"complete", "pending", "failed"}, "settlement state is unknown")
    _refs(settlement["evidenceRefs"], "settlement.evidenceRefs")

    decision = _closed(
        value["declaredDecision"],
        {"useClass", "disposition", "primaryReward", "diagnosticReward", "dimensionRewards", "reasonCodes", "findings", "improvementTargetCriterionIds", "promotionEligible"},
        "assessment.declaredDecision",
    )
    _require(decision["useClass"] == "workset_terminal", "declared decision useClass is invalid")
    _require(decision["disposition"] in {"blocked", "require_context", "failed", "passed"}, "declared disposition is unknown")
    _score(decision["primaryReward"], "declaredDecision.primaryReward")
    _score(decision["diagnosticReward"], "declaredDecision.diagnosticReward", nullable=True)
    _require(isinstance(decision["dimensionRewards"], list), "dimensionRewards must be an array")
    declared_dimensions: set[str] = set()
    for index, item in enumerate(decision["dimensionRewards"]):
        reward = _closed(item, {"dimensionId", "state", "reward"}, f"declaredDecision.dimensionRewards[{index}]")
        _require(reward["dimensionId"] in dimensions, "declared reward dimension is unknown")
        _require(reward["dimensionId"] not in declared_dimensions, "declared reward dimensions must be unique")
        _require(reward["state"] in {"scored", "unavailable", "not_applicable"}, "declared dimension state is unknown")
        _score(reward["reward"], "declared dimension reward", nullable=True)
        declared_dimensions.add(reward["dimensionId"])
    _require(declared_dimensions == set(dimensions), "declared rewards must cover every dimension")
    _refs(decision["reasonCodes"], "declaredDecision.reasonCodes")
    targets = _refs(decision["improvementTargetCriterionIds"], "declaredDecision.improvementTargetCriterionIds")
    _require(set(targets) <= set(criteria), "declared improvement target is unknown")
    _require(isinstance(decision["findings"], list), "declaredDecision.findings must be an array")
    for index, finding in enumerate(decision["findings"]):
        item = _closed(finding, {"criterionId", "findingType", "ownerRoute", "severity"}, f"declaredDecision.findings[{index}]")
        _require(item["criterionId"] in criteria, "finding criterion is unknown")
        _require(item["findingType"] in {"protected_gate_failure", "evidence_gap", "quality_gap"}, "finding type is unknown")
        _require(item["ownerRoute"] == criteria[item["criterionId"]]["ownerRoute"], "finding owner route is inconsistent")
        _require(item["severity"] in {"critical", "major", "minor"}, "finding severity is unknown")
    _require(decision["promotionEligible"] is False, "terminal reward cannot declare promotion eligibility")

    integrity = _closed(value["integrity"], {"algorithm", "digest"}, "assessment.integrity")
    _require(integrity["algorithm"] == "canonical-json-sha256/v1", "assessment integrity algorithm is unknown")
    _digest(integrity["digest"], "assessment.integrity.digest")
    _require(integrity["digest"] == canonical_digest(value), "assessment integrity digest is stale")
    return value


def _calibration_admitted(calibration: dict[str, Any]) -> bool:
    if calibration["state"] != "accepted" or not calibration["humanLabelPopulationRef"] or not calibration["evidenceRefs"]:
        return False
    metrics = calibration["metrics"]
    if any(value is None for value in metrics.values()):
        return False
    thresholds = calibration["ownerThresholds"]
    return bool(
        metrics["falseAllowRate"] <= thresholds["maxFalseAllowRate"]
        and metrics["falseBlockRate"] <= thresholds["maxFalseBlockRate"]
        and metrics["abstentionRate"] <= thresholds["maxAbstentionRate"]
        and metrics["chanceCorrectedAgreement"] >= thresholds["minChanceCorrectedAgreement"]
    )


def derive_decision(assessment: dict[str, Any], profile: dict[str, Any]) -> dict[str, Any]:
    criteria = {item["criterionId"]: item for item in profile["criteria"]}
    observations = {item["criterionId"]: item for item in assessment["criterionObservations"]}
    thresholds = {item["dimensionId"]: item for item in assessment["dimensionThresholds"]}
    requested = set(assessment["artifactLifecycle"]["requestedOperationIds"])
    dynamic = assessment["artifactLifecycle"]["dynamicComposition"]
    operations = {item["operationId"]: item for item in assessment["artifactLifecycle"]["operations"]}

    blocked_reasons: list[str] = []
    context_reasons: list[str] = []
    failed_reasons: list[str] = []
    blocked_targets: list[str] = []
    context_targets: list[str] = []
    failed_targets: list[str] = []

    def add(reason_list: list[str], target_list: list[str], reason: str, target: str) -> None:
        if reason not in reason_list:
            reason_list.append(reason)
        if target not in target_list:
            target_list.append(target)

    if not assessment["bindings"]["simulationEvidence"]["settled"]:
        add(context_reasons, context_targets, "simulation_not_settled", "gate.lifecycle.terminal_settlement")
    if not assessment["bindings"]["evaluationReport"]["final"]:
        add(context_reasons, context_targets, "final_evaluation_incomplete", "gate.binding.final_evaluation")

    for operation_id in profile["scope"]["requiredArtifactOperationIds"]:
        state = operations[operation_id]["state"]
        if operation_id not in requested:
            continue
        if state == "failed":
            add(blocked_reasons, blocked_targets, "artifact_lifecycle_operation_failed", "gate.artifact.lifecycle_coverage")
            failed_targets.append(f"reward.artifact.{operation_id}")
        elif state in {"unavailable", "conflicting"}:
            add(context_reasons, context_targets, "artifact_lifecycle_operation_unresolved", "gate.artifact.lifecycle_coverage")
            context_targets.append(f"reward.artifact.{operation_id}")

    if dynamic["required"]:
        if dynamic["disposition"] == "failed":
            add(blocked_reasons, blocked_targets, "dynamic_composition_failed", "gate.artifact.dynamic_binding_integrity")
            failed_targets.append("reward.artifact.dynamic_composition")
        elif dynamic["disposition"] in {"unavailable", "conflicting"}:
            add(context_reasons, context_targets, "dynamic_composition_unresolved", "gate.artifact.dynamic_binding_integrity")
            context_targets.append("reward.artifact.dynamic_composition")
        elif dynamic["disposition"] == "operated":
            required_values = [
                dynamic["residualGapRef"],
                dynamic["reusableArtifactRefs"],
                dynamic["dynamicArtifactRefs"],
                dynamic["componentRefs"],
                dynamic["operationEvidenceRefs"],
                dynamic["outcomeEvidenceRefs"],
                dynamic["validityWindowRef"],
                dynamic["expiryConditionRefs"],
                dynamic["fallbackRef"],
            ]
            if not all(required_values):
                add(context_reasons, context_targets, "dynamic_composition_evidence_incomplete", "gate.artifact.dynamic_binding_integrity")

    calibration_ok = _calibration_admitted(assessment["calibration"])
    model_judge_used = False
    effective_scores: dict[str, float | None] = {}
    active_criteria: dict[str, bool] = {}
    for criterion_id, criterion in criteria.items():
        active = _criterion_active(criterion, requested, dynamic["required"])
        active_criteria[criterion_id] = active
        observation = observations[criterion_id]
        if not active:
            effective_scores[criterion_id] = None
            continue
        if observation["evaluatorKind"] == "model_judge":
            model_judge_used = True
            if not calibration_ok:
                add(context_reasons, context_targets, "model_judge_calibration_incomplete", criterion_id)
                effective_scores[criterion_id] = None
                continue
        effective_scores[criterion_id] = observation["score"]
        if criterion["kind"] == "mandatory":
            if observation["state"] == "failed":
                add(blocked_reasons, blocked_targets, "protected_criterion_failed", criterion_id)
            elif observation["state"] in {"partial", "conflicting", "unavailable"}:
                add(context_reasons, context_targets, "protected_criterion_unresolved", criterion_id)
        elif criterion["kind"] == "qualifying":
            if observation["state"] == "failed":
                add(failed_reasons, failed_targets, "qualifying_criterion_failed", criterion_id)
            elif observation["state"] in {"partial", "conflicting", "unavailable"}:
                add(context_reasons, context_targets, "qualifying_criterion_unresolved", criterion_id)
    if model_judge_used and not calibration_ok:
        if "model_judge_calibration_not_admitted" not in context_reasons:
            context_reasons.append("model_judge_calibration_not_admitted")

    if assessment["settlement"]["state"] == "failed":
        add(blocked_reasons, blocked_targets, "terminal_settlement_failed", "gate.lifecycle.terminal_settlement")
    elif assessment["settlement"]["state"] != "complete" or not assessment["settlement"]["evidenceRefs"]:
        add(context_reasons, context_targets, "terminal_settlement_incomplete", "gate.lifecycle.terminal_settlement")

    dimension_rewards: list[dict[str, Any]] = []
    for dimension in profile["dimensions"]:
        dimension_id = dimension["dimensionId"]
        active_ids = [criterion_id for criterion_id in dimension["criterionIds"] if active_criteria[criterion_id]]
        if not active_ids:
            dimension_rewards.append({"dimensionId": dimension_id, "state": "not_applicable", "reward": None})
            continue
        scores = [effective_scores[criterion_id] for criterion_id in active_ids]
        if any(score is None for score in scores):
            dimension_rewards.append({"dimensionId": dimension_id, "state": "unavailable", "reward": None})
            if dimension["required"]:
                add(context_reasons, context_targets, "required_active_dimension_unavailable", active_ids[0])
            continue
        reward = round(sum(float(score) for score in scores) / len(scores), 12)
        dimension_rewards.append({"dimensionId": dimension_id, "state": "scored", "reward": reward})
        if dimension["required"] and reward < float(thresholds[dimension_id]["minimumReward"]):
            add(failed_reasons, failed_targets, "required_active_dimension_below_threshold", active_ids[0])

    if blocked_reasons:
        disposition = "blocked"
    elif context_reasons:
        disposition = "require_context"
    elif failed_reasons:
        disposition = "failed"
    else:
        disposition = "passed"

    diagnostic_reward: float | None = None
    if not blocked_reasons and not context_reasons:
        scored = [item for item in dimension_rewards if item["state"] == "scored"]
        if scored:
            numerator = sum(float(item["reward"]) * float(thresholds[item["dimensionId"]]["weight"]) for item in scored)
            denominator = sum(float(thresholds[item["dimensionId"]]["weight"]) for item in scored)
            diagnostic_reward = round(numerator / denominator, 12)

    targets: list[str] = []
    for criterion_id in criteria:
        if criterion_id in blocked_targets + context_targets + failed_targets and criterion_id not in targets:
            targets.append(criterion_id)

    findings: list[dict[str, str]] = []
    for criterion_id in targets:
        if criterion_id in blocked_targets or criteria[criterion_id]["kind"] == "mandatory":
            finding_type, severity = "protected_gate_failure", "critical"
        elif criterion_id in context_targets:
            finding_type, severity = "evidence_gap", "major"
        else:
            finding_type = "quality_gap"
            severity = "minor" if criterion_id == "reward.efficiency" else "major"
        findings.append(
            {
                "criterionId": criterion_id,
                "findingType": finding_type,
                "ownerRoute": criteria[criterion_id]["ownerRoute"],
                "severity": severity,
            }
        )

    reason_codes: list[str] = []
    for reason in blocked_reasons + context_reasons + failed_reasons:
        if reason not in reason_codes:
            reason_codes.append(reason)
    return {
        "useClass": "workset_terminal",
        "disposition": disposition,
        "primaryReward": 1.0 if disposition == "passed" else 0.0,
        "diagnosticReward": diagnostic_reward,
        "dimensionRewards": dimension_rewards,
        "reasonCodes": reason_codes,
        "findings": findings,
        "improvementTargetCriterionIds": targets,
        "promotionEligible": False,
    }


def evaluate(
    profile: Any,
    assessment: Any,
    profile_path: Path,
    repository_root: Path | None = None,
) -> dict[str, Any]:
    try:
        resolved_root = (repository_root or infer_repository_root(profile_path)).resolve()
        valid_profile = validate_profile(profile)
        valid_assessment = validate_assessment(assessment, valid_profile, profile_path, resolved_root)
        decision = derive_decision(valid_assessment, valid_profile)
        _require(decision == valid_assessment["declaredDecision"], "declared decision does not match deterministic reduction")
        return {"valid": True, "decision": decision, "errors": []}
    except (ContractError, KeyError, TypeError) as error:
        return {"valid": False, "decision": None, "errors": [str(error)]}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--profile", required=True)
    parser.add_argument("--input", required=True)
    parser.add_argument("--repository-root", default=".")
    parser.add_argument("--pretty", action="store_true")
    args = parser.parse_args()
    profile_path = Path(args.profile).resolve()
    assessment_path = Path(args.input).resolve()
    profile = json.loads(profile_path.read_text(encoding="utf-8"))
    assessment = json.loads(assessment_path.read_text(encoding="utf-8"))
    result = evaluate(profile, assessment, profile_path, Path(args.repository_root))
    print(json.dumps(result, ensure_ascii=False, indent=2 if args.pretty else None, sort_keys=True))
    return 0 if result["valid"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
