#!/usr/bin/env python3
"""Derive reward-gated Artifact improvement decisions without runtime effects."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path
from typing import Any


PROFILE_KIND = "artifact-improvement-reward-profile/v1"
ASSESSMENT_KIND = "artifact-improvement-reward-assessment/v1"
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
    resolved = profile_path.resolve()
    for candidate in resolved.parents:
        if (candidate / "artifacts").is_dir() and (candidate / "docs").is_dir():
            return candidate
    raise ContractError("repository root could not be inferred from profile path")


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


def _repository_ref(ref: Any, path: str) -> str:
    _require(isinstance(ref, str) and ref, f"{path} is required")
    _require(not ref.startswith("/") and ".." not in Path(ref).parts, f"{path} must be repository-relative")
    return ref


def _bound_file(repository_root: Path, ref: Any, digest: Any, path: str) -> Path:
    normalized_ref = _repository_ref(ref, f"{path}.ref")
    expected_digest = _digest(digest, f"{path}.digest")
    target = (repository_root / normalized_ref).resolve()
    _require(repository_root == target or repository_root in target.parents, f"{path}.ref escapes repository root")
    _require(target.is_file(), f"{path}.ref does not resolve to a file")
    _require(file_digest(target) == expected_digest, f"{path}.digest is stale")
    return target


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


def validate_profile(profile: Any) -> dict[str, Any]:
    fields = {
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
    }
    value = _closed(profile, fields, "profile")
    _require(value["kind"] == PROFILE_KIND, f"profile.kind must equal {PROFILE_KIND}")
    _require(value["schemaVersion"] == 1, "profile.schemaVersion must equal 1")
    _require(value["status"] == "draft_report_only", "profile.status must be draft_report_only")
    _require(value["authorityEffect"] == "none", "profile.authorityEffect must be none")
    _require(isinstance(value["profileId"], str) and value["profileId"], "profileId is required")
    _require(isinstance(value["profileRevision"], int) and value["profileRevision"] > 0, "profileRevision must be positive")

    scope = _closed(
        value["scope"],
        {"allowedCandidateRoots", "prohibitedCandidateRoots", "trackedContentProhibitions"},
        "profile.scope",
    )
    allowed = _refs(scope["allowedCandidateRoots"], "profile.scope.allowedCandidateRoots", allow_empty=False)
    prohibited = _refs(scope["prohibitedCandidateRoots"], "profile.scope.prohibitedCandidateRoots")
    _refs(scope["trackedContentProhibitions"], "profile.scope.trackedContentProhibitions", allow_empty=False)
    _require(all(root.endswith("/") and not root.startswith("/") for root in allowed + prohibited), "candidate roots must be relative directories")
    _refs(value["composedContractRefs"], "profile.composedContractRefs", allow_empty=False)

    _require(isinstance(value["criteria"], list) and value["criteria"], "profile.criteria must not be empty")
    criteria: dict[str, dict[str, Any]] = {}
    for index, item in enumerate(value["criteria"]):
        criterion = _closed(
            item,
            {
                "criterionId",
                "kind",
                "protected",
                "applicability",
                "question",
                "allowedEvaluatorKinds",
                "ownerRoute",
            },
            f"profile.criteria[{index}]",
        )
        criterion_id = criterion["criterionId"]
        _require(isinstance(criterion_id, str) and criterion_id, "criterionId is required")
        _require(criterion_id not in criteria, "criterionId must be unique")
        _require(criterion["kind"] in {"mandatory", "qualifying", "comparative"}, "criterion kind is unknown")
        _require(isinstance(criterion["protected"], bool), "protected must be boolean")
        _require(criterion["protected"] == (criterion["kind"] == "mandatory"), "only mandatory criteria are protected")
        _require(criterion["applicability"] in {"always", "algorithm_change"}, "criterion applicability is unknown")
        _require(isinstance(criterion["question"], str) and criterion["question"], "criterion question is required")
        evaluators = _refs(criterion["allowedEvaluatorKinds"], "criterion.allowedEvaluatorKinds", allow_empty=False)
        _require(set(evaluators) <= EVALUATOR_KINDS, "criterion evaluator kind is unknown")
        _require(not (criterion["protected"] and "model_judge" in evaluators), "model judge cannot be admitted for a protected criterion")
        _require(isinstance(criterion["ownerRoute"], str) and criterion["ownerRoute"], "ownerRoute is required")
        criteria[criterion_id] = criterion

    _require(isinstance(value["dimensions"], list) and value["dimensions"], "profile.dimensions must not be empty")
    dimension_ids: set[str] = set()
    covered: list[str] = []
    for index, item in enumerate(value["dimensions"]):
        dimension = _closed(item, {"dimensionId", "required", "criterionIds"}, f"profile.dimensions[{index}]")
        dimension_id = dimension["dimensionId"]
        _require(isinstance(dimension_id, str) and dimension_id, "dimensionId is required")
        _require(dimension_id not in dimension_ids, "dimensionId must be unique")
        dimension_ids.add(dimension_id)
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
        {"primaryReward", "diagnosticReward", "promotionUse"},
        "profile.rootAggregation",
    )
    _require(aggregation["primaryReward"] == "all_required_dimensions_pass_after_protected_gates", "primary reward rule is unknown")
    _require(aggregation["diagnosticReward"] == "weighted_mean_after_protected_eligibility", "diagnostic reward rule is unknown")
    _require(aggregation["promotionUse"] == "prohibited", "reward promotion use must be prohibited")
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
    fields = {
        "kind",
        "schemaVersion",
        "status",
        "authorityEffect",
        "assessmentId",
        "assessmentRevision",
        "subject",
        "workset",
        "bindings",
        "roles",
        "freeze",
        "algorithmChange",
        "criterionObservations",
        "dimensionThresholds",
        "calibration",
        "settlement",
        "declaredDecision",
        "integrity",
    }
    value = _closed(document, fields, "assessment")
    _require(value["kind"] == ASSESSMENT_KIND, f"assessment.kind must equal {ASSESSMENT_KIND}")
    _require(value["schemaVersion"] == 1, "assessment.schemaVersion must equal 1")
    _require(value["status"] == "report_only", "assessment.status must be report_only")
    _require(value["authorityEffect"] == "none", "assessment.authorityEffect must be none")
    _require(isinstance(value["assessmentId"], str) and value["assessmentId"], "assessmentId is required")
    _require(isinstance(value["assessmentRevision"], int) and value["assessmentRevision"] > 0, "assessmentRevision must be positive")

    subject = _closed(value["subject"], {"candidateRef", "candidateRevision", "candidateDigest", "changedRefs"}, "assessment.subject")
    _require(isinstance(subject["candidateRef"], str) and subject["candidateRef"], "candidateRef is required")
    _require(isinstance(subject["candidateRevision"], str) and subject["candidateRevision"], "candidateRevision is required")
    _digest(subject["candidateDigest"], "subject.candidateDigest")
    changed_refs = _refs(subject["changedRefs"], "subject.changedRefs", allow_empty=False)
    for index, ref in enumerate(changed_refs):
        _repository_ref(ref, f"subject.changedRefs[{index}]")
    _bound_file(
        repository_root,
        subject["candidateRef"],
        subject["candidateDigest"],
        "assessment.subject.candidate",
    )

    workset = _closed(value["workset"], {"taskRef", "taskRevision", "split", "environmentRef", "baselineRef", "holdoutRef"}, "assessment.workset")
    for key in ("taskRef", "taskRevision", "environmentRef", "baselineRef", "holdoutRef"):
        _require(isinstance(workset[key], str) and workset[key], f"workset.{key} is required")
    _require(workset["split"] in {"calibration", "development", "temporal", "adversarial", "human_audit"}, "workset.split is unknown")

    bindings = _closed(value["bindings"], {"profile", "rubricRef", "rubricDigest", "evaluatorRef", "evaluatorDigest"}, "assessment.bindings")
    profile_binding = _closed(bindings["profile"], {"ref", "digest"}, "assessment.bindings.profile")
    _require(isinstance(profile_binding["ref"], str) and profile_binding["ref"], "profile ref is required")
    _digest(profile_binding["digest"], "bindings.profile.digest")
    resolved_profile_path = profile_path.resolve()
    _require(
        repository_root == resolved_profile_path or repository_root in resolved_profile_path.parents,
        "evaluated profile is outside repository root",
    )
    expected_profile_ref = resolved_profile_path.relative_to(repository_root).as_posix()
    _require(profile_binding["ref"] == expected_profile_ref, "profile binding ref does not match evaluated profile")
    _require(profile_binding["digest"] == file_digest(profile_path), "profile binding digest is stale")
    for key in ("rubricRef", "evaluatorRef"):
        _require(isinstance(bindings[key], str) and bindings[key], f"bindings.{key} is required")
    _digest(bindings["rubricDigest"], "bindings.rubricDigest")
    _digest(bindings["evaluatorDigest"], "bindings.evaluatorDigest")
    _bound_file(
        repository_root,
        bindings["rubricRef"],
        bindings["rubricDigest"],
        "assessment.bindings.rubric",
    )
    _bound_file(
        repository_root,
        bindings["evaluatorRef"],
        bindings["evaluatorDigest"],
        "assessment.bindings.evaluator",
    )

    roles = _closed(
        value["roles"],
        {"candidateAuthorRef", "oracleOwnerRef", "evaluatorRef", "independentValidatorRef", "decisionOwnerRef", "effectOwnerRef"},
        "assessment.roles",
    )
    role_values = list(roles.values())
    _require(all(isinstance(item, str) and item for item in role_values), "role refs are required")
    _require(len(set(role_values)) == len(role_values), "candidate, oracle, evaluator, validator, decision, and effect roles must be distinct")

    freeze = _closed(
        value["freeze"],
        {"frozenBeforeCandidate", "taskDigest", "environmentDigest", "holdoutDigest", "thresholdsDigest"},
        "assessment.freeze",
    )
    _require(freeze["frozenBeforeCandidate"] is True, "evaluation inputs must be frozen before candidate observation")
    for key in ("taskDigest", "environmentDigest", "holdoutDigest", "thresholdsDigest"):
        _digest(freeze[key], f"freeze.{key}")

    algorithm_change = _closed(
        value["algorithmChange"],
        {"affected", "requirementRefs", "specificationRefs", "implementationRefs", "testRefs", "evaluationRefs"},
        "assessment.algorithmChange",
    )
    _require(isinstance(algorithm_change["affected"], bool), "algorithmChange.affected must be boolean")
    for key in ("requirementRefs", "specificationRefs", "implementationRefs", "testRefs", "evaluationRefs"):
        _refs(algorithm_change[key], f"algorithmChange.{key}")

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
        _require(observation["evaluatorKind"] in EVALUATOR_KINDS, "observation evaluator kind is unknown")
        _require(observation["evaluatorKind"] in criteria[criterion_id]["allowedEvaluatorKinds"], "observation evaluator is not allowed for criterion")
        _refs(observation["evidenceRefs"], "observation.evidenceRefs")
        _refs(observation["limitations"], "observation.limitations")
        state = observation["state"]
        score = _score(observation["score"], "observation.score", nullable=True)
        if state in {"supported", "failed"}:
            _require(score is not None, "supported or failed observations require a score")
            _require(bool(observation["evidenceRefs"]), "supported or failed observations require evidence")
        else:
            _require(score is None, "unresolved or inapplicable observations cannot claim a score")
        if criteria[criterion_id]["kind"] == "mandatory" and state == "supported":
            _require(score == 1.0, "supported mandatory criteria require score 1")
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
    frozen_thresholds = {
        "dimensionThresholds": value["dimensionThresholds"],
        "modelJudgeOwnerThresholds": calibration["ownerThresholds"],
    }
    _require(
        freeze["thresholdsDigest"] == canonical_digest(frozen_thresholds),
        "freeze.thresholdsDigest is stale",
    )

    settlement = _closed(value["settlement"], {"state", "evidenceRefs"}, "assessment.settlement")
    _require(settlement["state"] in {"complete", "pending", "failed"}, "settlement state is unknown")
    _refs(settlement["evidenceRefs"], "settlement.evidenceRefs")

    decision = _closed(
        value["declaredDecision"],
        {"disposition", "primaryReward", "diagnosticReward", "dimensionRewards", "reasonCodes", "improvementTargetCriterionIds"},
        "assessment.declaredDecision",
    )
    _require(decision["disposition"] in {"blocked", "require_context", "not_eligible_report_only", "eligible_report_only"}, "declared disposition is unknown")
    _score(decision["primaryReward"], "declaredDecision.primaryReward")
    _score(decision["diagnosticReward"], "declaredDecision.diagnosticReward", nullable=True)
    _require(isinstance(decision["dimensionRewards"], list), "dimensionRewards must be an array")
    declared_dimensions: set[str] = set()
    for index, item in enumerate(decision["dimensionRewards"]):
        reward = _closed(item, {"dimensionId", "reward"}, f"declaredDecision.dimensionRewards[{index}]")
        _require(reward["dimensionId"] in dimensions, "declared reward dimension is unknown")
        _require(reward["dimensionId"] not in declared_dimensions, "declared reward dimensions must be unique")
        declared_dimensions.add(reward["dimensionId"])
        _score(reward["reward"], "declared dimension reward", nullable=True)
    _require(declared_dimensions == set(dimensions), "declared rewards must cover every dimension")
    _refs(decision["reasonCodes"], "declaredDecision.reasonCodes")
    targets = _refs(decision["improvementTargetCriterionIds"], "declaredDecision.improvementTargetCriterionIds")
    _require(set(targets) <= set(criteria), "declared improvement target is unknown")

    integrity = _closed(value["integrity"], {"algorithm", "digest"}, "assessment.integrity")
    _require(integrity["algorithm"] == "canonical-json-sha256/v1", "assessment integrity algorithm is unknown")
    _digest(integrity["digest"], "assessment.integrity.digest")
    _require(integrity["digest"] == canonical_digest(value), "assessment integrity digest is stale")
    return value


def _calibration_admitted(calibration: dict[str, Any]) -> bool:
    if calibration["state"] != "accepted":
        return False
    if not calibration["humanLabelPopulationRef"] or not calibration["evidenceRefs"]:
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
    algorithm_affected = assessment["algorithmChange"]["affected"]
    blocked_reasons: list[str] = []
    context_reasons: list[str] = []
    ineligible_reasons: list[str] = []
    targets: list[str] = []

    allowed_roots = profile["scope"]["allowedCandidateRoots"]
    prohibited_roots = profile["scope"]["prohibitedCandidateRoots"]
    for ref in assessment["subject"]["changedRefs"]:
        if not any(ref.startswith(root) for root in allowed_roots) or any(
            ref.startswith(root) for root in prohibited_roots
        ):
            blocked_reasons.append("candidate_scope_violation")
            targets.append("gate.scope.allowed_candidate_boundary")
            break

    if algorithm_affected:
        algorithm = assessment["algorithmChange"]
        if any(
            not algorithm[key]
            for key in (
                "requirementRefs",
                "specificationRefs",
                "implementationRefs",
                "testRefs",
                "evaluationRefs",
            )
        ):
            blocked_reasons.append("algorithm_evidence_parity_missing")
            targets.append("gate.algorithm.spec_implementation_test_evaluation_parity")

    model_judge_used = False
    calibration_ok = _calibration_admitted(assessment["calibration"])
    effective_scores: dict[str, float | None] = {}
    for criterion_id, criterion in criteria.items():
        observation = observations[criterion_id]
        active = criterion["applicability"] == "always" or algorithm_affected
        if not active:
            if observation["state"] != "not_applicable":
                context_reasons.append("inactive_criterion_not_marked_not_applicable")
                targets.append(criterion_id)
            effective_scores[criterion_id] = None
            continue
        if observation["state"] == "not_applicable":
            context_reasons.append("active_criterion_marked_not_applicable")
            targets.append(criterion_id)
            effective_scores[criterion_id] = None
            continue
        if observation["evaluatorKind"] == "model_judge":
            model_judge_used = True
            if not calibration_ok:
                context_reasons.append("model_judge_calibration_incomplete")
                targets.append(criterion_id)
                effective_scores[criterion_id] = None
                continue
        effective_scores[criterion_id] = observation["score"]
        if criterion["kind"] == "mandatory":
            if observation["state"] == "failed":
                blocked_reasons.append("protected_criterion_failed")
                targets.append(criterion_id)
            elif observation["state"] in {"partial", "conflicting", "unavailable"}:
                context_reasons.append("protected_criterion_unresolved")
                targets.append(criterion_id)
        elif criterion["kind"] == "qualifying":
            if observation["state"] == "failed":
                ineligible_reasons.append("qualifying_criterion_failed")
                targets.append(criterion_id)
            elif observation["state"] in {"partial", "conflicting", "unavailable"}:
                context_reasons.append("qualifying_criterion_unresolved")
                targets.append(criterion_id)

    if model_judge_used and not calibration_ok:
        context_reasons.append("model_judge_calibration_not_admitted")

    settlement = assessment["settlement"]
    if settlement["state"] == "failed":
        blocked_reasons.append("settlement_failed")
        targets.append("gate.lifecycle.settlement_rollback")
    elif settlement["state"] != "complete" or not settlement["evidenceRefs"]:
        context_reasons.append("settlement_incomplete")
        targets.append("gate.lifecycle.settlement_rollback")

    dimension_rewards: list[dict[str, Any]] = []
    threshold_gaps: list[tuple[float, str]] = []
    for dimension in profile["dimensions"]:
        dimension_id = dimension["dimensionId"]
        scores = [effective_scores[criterion_id] for criterion_id in dimension["criterionIds"]]
        reward = None if any(score is None for score in scores) else round(sum(scores) / len(scores), 12)
        dimension_rewards.append({"dimensionId": dimension_id, "reward": reward})
        threshold = float(thresholds[dimension_id]["minimumReward"])
        if reward is None:
            if dimension["required"]:
                context_reasons.append("required_dimension_unavailable")
                targets.extend(dimension["criterionIds"])
        elif reward < threshold:
            gap = threshold - reward
            threshold_gaps.append((gap, dimension_id))
            targets.extend(dimension["criterionIds"])
            if dimension["required"]:
                ineligible_reasons.append("required_dimension_below_threshold")

    if blocked_reasons:
        disposition = "blocked"
    elif context_reasons:
        disposition = "require_context"
    elif ineligible_reasons:
        disposition = "not_eligible_report_only"
    else:
        disposition = "eligible_report_only"

    protected_eligible = not blocked_reasons and not context_reasons
    diagnostic_reward: float | None = None
    if protected_eligible and all(item["reward"] is not None for item in dimension_rewards):
        rewards = {item["dimensionId"]: item["reward"] for item in dimension_rewards}
        numerator = sum(rewards[identifier] * float(item["weight"]) for identifier, item in thresholds.items())
        denominator = sum(float(item["weight"]) for item in thresholds.values())
        diagnostic_reward = round(numerator / denominator, 12)

    ordered_targets: list[str] = []
    for criterion_id in criteria:
        if criterion_id in targets and criterion_id not in ordered_targets:
            ordered_targets.append(criterion_id)
    reason_codes: list[str] = []
    for reason in blocked_reasons + context_reasons + ineligible_reasons:
        if reason not in reason_codes:
            reason_codes.append(reason)

    return {
        "disposition": disposition,
        "primaryReward": 1.0 if disposition == "eligible_report_only" else 0.0,
        "diagnosticReward": diagnostic_reward,
        "dimensionRewards": dimension_rewards,
        "reasonCodes": reason_codes,
        "improvementTargetCriterionIds": ordered_targets,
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
        valid_assessment = validate_assessment(
            assessment,
            valid_profile,
            profile_path,
            resolved_root,
        )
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
