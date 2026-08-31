#!/usr/bin/env python3
"""Derive constrained textual-evaluation descent decisions without effects."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import statistics
from pathlib import PurePosixPath
from typing import Any


ROUND_KIND = "evaluation-guided-improvement-round/v1"
DECISION_KIND = "evaluation-guided-improvement-decision/v1"
DIGEST_RE = re.compile(r"^sha256:[0-9a-f]{64}$")
ABSOLUTE_PATH_RE = re.compile(r"^(?:/|[A-Za-z]:[\\/])")
SENSITIVE_KEY_RE = re.compile(
    r"(?:raw_?prompt|prompt_?body|critique_?body|transcript|private_?reasoning|"
    r"chain_?of_?thought|credential|secret|runtime_?handle|hidden_?oracle_?body)",
    re.IGNORECASE,
)
CONTROL_KINDS = {
    "prompt_instruction_group",
    "routing_fact_or_threshold",
    "reasoning_effort_policy",
    "workflow_transition_or_stop",
    "agent_architecture_topology",
    "swarm_coordination_policy",
    "artifact_discovery_or_composition",
    "evaluation_criterion_or_threshold",
}
INTENT_CLASSES = {"required", "prohibited", "negotiable", "unknown", "conflicting"}
MATERIALITIES = {"protected", "qualifying", "preference"}
RESOLUTIONS = {"active", "require_context", "preserve_unaffected"}
PROTECTED_STATES = {"supported", "failed", "unavailable", "conflicting"}
OPERATIONS = {"propose_shadow_step", "review_frozen_holdout"}
PRODUCT_RUNTIME_ROOTS = (
    "apps/components/core-domain/agent-runtime/",
    "apps/components/generic-sub-domain/chat-gateway/",
)


class ContractError(ValueError):
    """Raised when the input does not satisfy the closed contract."""


def canonical_digest(value: Any) -> str:
    copy = json.loads(json.dumps(value))
    if isinstance(copy, dict) and isinstance(copy.get("integrity"), dict):
        copy["integrity"].pop("digest", None)
    encoded = json.dumps(copy, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return "sha256:" + hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def _require(condition: bool, message: str) -> None:
    if not condition:
        raise ContractError(message)


def _closed(value: Any, fields: set[str], label: str) -> dict[str, Any]:
    _require(isinstance(value, dict), f"{label} must be an object")
    actual = set(value)
    _require(actual == fields, f"{label} fields differ: missing={sorted(fields - actual)} extra={sorted(actual - fields)}")
    return value


def _refs(value: Any, label: str, *, allow_empty: bool = True) -> list[str]:
    _require(isinstance(value, list), f"{label} must be an array")
    if not allow_empty:
        _require(bool(value), f"{label} must not be empty")
    _require(all(isinstance(item, str) and len(item) >= 3 for item in value), f"{label} contains an invalid ref")
    _require(len(value) == len(set(value)), f"{label} must be unique")
    return value


def _strings(value: Any, label: str, *, minimum: int = 0) -> list[str]:
    _require(isinstance(value, list), f"{label} must be an array")
    _require(len(value) >= minimum, f"{label} requires at least {minimum} values")
    _require(all(isinstance(item, str) and item for item in value), f"{label} contains an invalid value")
    _require(len(value) == len(set(value)), f"{label} must be unique")
    return value


def _digest(value: Any, label: str) -> str:
    _require(isinstance(value, str) and DIGEST_RE.fullmatch(value) is not None, f"{label} must be a sha256 digest")
    return value


def _score(value: Any, label: str) -> float:
    _require(isinstance(value, (int, float)) and not isinstance(value, bool), f"{label} must be numeric")
    result = float(value)
    _require(0.0 <= result <= 1.0, f"{label} must be in [0, 1]")
    return result


def _round(value: float) -> float:
    return round(value + 0.0, 6)


def _scan_private(value: Any, path: str = "$", key: str = "") -> None:
    if key and SENSITIVE_KEY_RE.search(key):
        raise ContractError(f"prohibited private-content field at {path}")
    if isinstance(value, str):
        _require(not ABSOLUTE_PATH_RE.match(value), f"absolute local path is prohibited at {path}")
    elif isinstance(value, list):
        for index, item in enumerate(value):
            _scan_private(item, f"{path}[{index}]")
    elif isinstance(value, dict):
        for child_key, child in value.items():
            _scan_private(child, f"{path}.{child_key}", child_key)


def _repository_ref(value: str, label: str) -> str:
    _require(not ABSOLUTE_PATH_RE.match(value), f"{label} must be repository-relative")
    path = PurePosixPath(value)
    _require(".." not in path.parts and "." not in path.parts, f"{label} must not traverse the repository")
    return value


def _validate_bound_ref(value: Any, label: str) -> dict[str, str]:
    item = _closed(value, {"ref", "digest"}, label)
    _require(isinstance(item["ref"], str) and item["ref"], f"{label}.ref is required")
    _digest(item["digest"], f"{label}.digest")
    return item


def _validate_protected(value: Any, label: str) -> dict[str, str]:
    item = _closed(value, {"criterionId", "state", "evidenceRefs"}, label)
    _require(isinstance(item["criterionId"], str) and item["criterionId"], f"{label}.criterionId is required")
    _require(item["state"] in PROTECTED_STATES, f"{label}.state is unknown")
    refs = _refs(item["evidenceRefs"], f"{label}.evidenceRefs")
    if item["state"] in {"supported", "failed"}:
        _require(bool(refs), f"{label}.evidenceRefs are required for supported or failed state")
    return item


def _validate_observations(
    value: Any,
    label: str,
    required_dimensions: list[str],
) -> dict[str, dict[str, Any]]:
    _require(isinstance(value, list) and value, f"{label} must be a non-empty array")
    result: dict[str, dict[str, Any]] = {}
    expected_dimensions = set(required_dimensions)
    for index, raw in enumerate(value):
        item = _closed(raw, {"taskId", "domainFamily", "dimensionScores", "evidenceRefs"}, f"{label}[{index}]")
        task_id = item["taskId"]
        _require(isinstance(task_id, str) and task_id, f"{label}[{index}].taskId is required")
        _require(task_id not in result, f"{label}.taskId must be unique")
        _require(isinstance(item["domainFamily"], str) and item["domainFamily"], f"{label}[{index}].domainFamily is required")
        _require(isinstance(item["dimensionScores"], dict), f"{label}[{index}].dimensionScores must be an object")
        _require(set(item["dimensionScores"]) == expected_dimensions, f"{label}[{index}] must cover every required dimension exactly once")
        for dimension_id, score in item["dimensionScores"].items():
            _score(score, f"{label}[{index}].dimensionScores.{dimension_id}")
        _refs(item["evidenceRefs"], f"{label}[{index}].evidenceRefs", allow_empty=False)
        result[task_id] = item
    return result


def _validate_evaluation(
    value: Any,
    label: str,
    required_dimensions: list[str],
    *,
    candidate: bool,
) -> dict[str, Any]:
    fields = {"candidateId", "candidateRevision", "protectedCriteria", "taskObservations", "structuralCost"}
    if candidate:
        fields |= {"gradientRefs", "changedRefs", "changes"}
    item = _closed(value, fields, label)
    for key in ("candidateId", "candidateRevision"):
        _require(isinstance(item[key], str) and item[key], f"{label}.{key} is required")
    _require(isinstance(item["protectedCriteria"], list) and item["protectedCriteria"], f"{label}.protectedCriteria must not be empty")
    protected: dict[str, dict[str, Any]] = {}
    for index, raw in enumerate(item["protectedCriteria"]):
        criterion = _validate_protected(raw, f"{label}.protectedCriteria[{index}]")
        criterion_id = criterion["criterionId"]
        _require(criterion_id not in protected, f"{label}.protectedCriteria must be unique")
        protected[criterion_id] = criterion
    observations = _validate_observations(item["taskObservations"], f"{label}.taskObservations", required_dimensions)
    _require(isinstance(item["structuralCost"], (int, float)) and not isinstance(item["structuralCost"], bool), f"{label}.structuralCost must be numeric")
    _require(float(item["structuralCost"]) >= 0.0, f"{label}.structuralCost must be non-negative")
    item["_protected"] = protected
    item["_observations"] = observations
    return item


def validate_round(document: Any) -> dict[str, Any]:
    _scan_private(document)
    fields = {
        "kind",
        "schemaVersion",
        "status",
        "authorityEffect",
        "roundId",
        "operation",
        "bindings",
        "roles",
        "intentCriteria",
        "targetDimensionIds",
        "controlSpace",
        "textualGradients",
        "policy",
        "iteration",
        "baseline",
        "candidates",
        "holdoutBoundary",
        "declaredDecision",
        "integrity",
    }
    value = _closed(document, fields, "round")
    _require(value["kind"] == ROUND_KIND, f"round.kind must equal {ROUND_KIND}")
    _require(value["schemaVersion"] == 1, "round.schemaVersion must equal 1")
    _require(value["status"] == "report_only", "round.status must be report_only")
    _require(value["authorityEffect"] == "none", "round.authorityEffect must be none")
    _require(isinstance(value["roundId"], str) and value["roundId"], "roundId is required")
    _require(value["operation"] in OPERATIONS, "round.operation is unknown")

    integrity = _closed(value["integrity"], {"algorithm", "digest"}, "integrity")
    _require(integrity["algorithm"] == "canonical-json-sha256/v1", "integrity algorithm is unknown")
    _digest(integrity["digest"], "integrity.digest")
    _require(integrity["digest"] == canonical_digest(value), "integrity digest is stale")

    bindings = _closed(value["bindings"], {"intentProfile", "rewardProfile", "evaluator", "taskPopulation"}, "round.bindings")
    for key in sorted(bindings):
        _validate_bound_ref(bindings[key], f"round.bindings.{key}")

    roles = _closed(
        value["roles"],
        {"candidateAuthorRef", "critiqueOwnerRef", "evaluatorRef", "independentValidatorRef", "decisionOwnerRef", "effectOwnerRef"},
        "round.roles",
    )
    role_values = list(roles.values())
    _require(all(isinstance(item, str) and item for item in role_values), "all role refs are required")
    _require(len(set(role_values)) == len(role_values), "candidate, critique, evaluator, validator, decision, and effect roles must be distinct")

    _require(isinstance(value["intentCriteria"], list) and value["intentCriteria"], "intentCriteria must not be empty")
    intents: dict[str, dict[str, Any]] = {}
    for index, raw in enumerate(value["intentCriteria"]):
        item = _closed(
            raw,
            {"criterionId", "classification", "materiality", "resolution", "sourceRef", "sourceDigest", "dimensionIds"},
            f"intentCriteria[{index}]",
        )
        criterion_id = item["criterionId"]
        _require(isinstance(criterion_id, str) and criterion_id, "intent criterion id is required")
        _require(criterion_id not in intents, "intent criterion ids must be unique")
        _require(item["classification"] in INTENT_CLASSES, "intent classification is unknown")
        _require(item["materiality"] in MATERIALITIES, "intent materiality is unknown")
        _require(item["resolution"] in RESOLUTIONS, "intent resolution is unknown")
        _require(isinstance(item["sourceRef"], str) and item["sourceRef"], "intent sourceRef is required")
        _digest(item["sourceDigest"], "intent sourceDigest")
        _refs(item["dimensionIds"], "intent dimensionIds", allow_empty=False)
        if item["classification"] in {"required", "prohibited"}:
            _require(item["materiality"] == "protected" and item["resolution"] == "active", "required and prohibited intent must be protected and active")
        if item["classification"] in {"unknown", "conflicting"}:
            _require(item["resolution"] != "active", "unknown or conflicting intent cannot be active")
        intents[criterion_id] = item

    target_dimensions = _refs(value["targetDimensionIds"], "targetDimensionIds", allow_empty=False)
    policy = _closed(
        value["policy"],
        {
            "comparisonSplit",
            "requiredDimensionIds",
            "dimensionPolicies",
            "targetSatisfaction",
            "minimumPairedTasks",
            "minimumDistinctDomains",
            "beamWidth",
            "maximumRounds",
            "patienceRounds",
            "holdoutUse",
        },
        "policy",
    )
    required_dimensions = _refs(policy["requiredDimensionIds"], "policy.requiredDimensionIds", allow_empty=False)
    _require(set(target_dimensions) <= set(required_dimensions), "target dimensions must be required dimensions")
    for intent in intents.values():
        _require(set(intent["dimensionIds"]) <= set(required_dimensions), "intent references a non-required dimension")
    _require(policy["comparisonSplit"] in {"development", "holdout"}, "policy.comparisonSplit is unknown")
    _require(
        policy["targetSatisfaction"] in {"any_target_dimension", "all_target_dimensions"},
        "policy.targetSatisfaction is unknown",
    )
    _require(isinstance(policy["dimensionPolicies"], list), "policy.dimensionPolicies must be an array")
    dimension_policies: dict[str, dict[str, Any]] = {}
    for index, raw in enumerate(policy["dimensionPolicies"]):
        item = _closed(
            raw,
            {
                "dimensionId",
                "role",
                "minimumMedianGain",
                "minimumImprovedTaskFraction",
                "maximumMedianRegression",
                "maximumTaskRegression",
            },
            f"policy.dimensionPolicies[{index}]",
        )
        dimension_id = item["dimensionId"]
        _require(dimension_id in required_dimensions, "dimension policy references a non-required dimension")
        _require(dimension_id not in dimension_policies, "dimension policy ids must be unique")
        _require(item["role"] in {"target", "guard"}, "dimension policy role is unknown")
        minimum_gain = _score(item["minimumMedianGain"], "dimension policy minimumMedianGain")
        minimum_fraction = _score(
            item["minimumImprovedTaskFraction"],
            "dimension policy minimumImprovedTaskFraction",
        )
        _score(item["maximumMedianRegression"], "dimension policy maximumMedianRegression")
        _score(item["maximumTaskRegression"], "dimension policy maximumTaskRegression")
        if item["role"] == "target":
            _require(minimum_gain > 0.0 and minimum_fraction > 0.0, "target dimension requires positive gain and improvement coverage")
        else:
            _require(minimum_gain == 0.0 and minimum_fraction == 0.0, "guard dimension cannot require a target gain")
        dimension_policies[dimension_id] = item
    _require(set(dimension_policies) == set(required_dimensions), "dimension policies must cover every required dimension exactly once")
    _require(
        {dimension_id for dimension_id, item in dimension_policies.items() if item["role"] == "target"}
        == set(target_dimensions),
        "targetDimensionIds must match target dimension policies",
    )
    _require(isinstance(policy["minimumPairedTasks"], int) and policy["minimumPairedTasks"] >= 2, "minimumPairedTasks must be at least two")
    _require(isinstance(policy["minimumDistinctDomains"], int) and policy["minimumDistinctDomains"] >= 1, "minimumDistinctDomains must be positive")
    _require(isinstance(policy["beamWidth"], int) and 1 <= policy["beamWidth"] <= 20, "beamWidth is out of range")
    _require(isinstance(policy["maximumRounds"], int) and 1 <= policy["maximumRounds"] <= 100, "maximumRounds is out of range")
    _require(isinstance(policy["patienceRounds"], int) and 1 <= policy["patienceRounds"] <= 20, "patienceRounds is out of range")
    _require(policy["holdoutUse"] == "selection_prohibited_final_review_only", "holdoutUse must preserve final-review-only isolation")

    iteration = _closed(
        value["iteration"],
        {
            "roundNumber",
            "consecutiveNoMeaningfulRounds",
            "currentFailureFingerprint",
            "previousFailureFingerprint",
            "materialChangeSincePrevious",
        },
        "iteration",
    )
    _require(isinstance(iteration["roundNumber"], int) and iteration["roundNumber"] >= 1, "iteration.roundNumber must be positive")
    _require(iteration["roundNumber"] <= policy["maximumRounds"], "iteration.roundNumber exceeds maximumRounds")
    _require(
        isinstance(iteration["consecutiveNoMeaningfulRounds"], int)
        and 0 <= iteration["consecutiveNoMeaningfulRounds"] < iteration["roundNumber"],
        "iteration.consecutiveNoMeaningfulRounds is out of range",
    )
    _digest(iteration["currentFailureFingerprint"], "iteration.currentFailureFingerprint")
    if iteration["previousFailureFingerprint"] is None:
        _require(iteration["roundNumber"] == 1, "only the first round may omit previousFailureFingerprint")
    else:
        _digest(iteration["previousFailureFingerprint"], "iteration.previousFailureFingerprint")
        _require(iteration["roundNumber"] > 1, "a first round cannot declare previousFailureFingerprint")
    _require(
        isinstance(iteration["materialChangeSincePrevious"], bool),
        "iteration.materialChangeSincePrevious must be boolean",
    )

    _require(isinstance(value["controlSpace"], list) and value["controlSpace"], "controlSpace must not be empty")
    controls: dict[str, dict[str, Any]] = {}
    for index, raw in enumerate(value["controlSpace"]):
        item = _closed(raw, {"controlId", "controlKind", "ownerRef", "targetRef", "allowedValues", "intentCriterionIds", "mutationEffect"}, f"controlSpace[{index}]")
        control_id = item["controlId"]
        _require(isinstance(control_id, str) and control_id, "controlId is required")
        _require(control_id not in controls, "controlId must be unique")
        _require(item["controlKind"] in CONTROL_KINDS, "controlKind is unknown")
        _require(isinstance(item["ownerRef"], str) and item["ownerRef"], "control ownerRef is required")
        target_ref = _repository_ref(item["targetRef"], "control targetRef")
        _require(target_ref.startswith("artifacts/"), "control targetRef must remain under artifacts/")
        _require(not target_ref.startswith(PRODUCT_RUNTIME_ROOTS), "product-runtime control target is prohibited")
        allowed = _strings(item["allowedValues"], "control allowedValues", minimum=2)
        intent_ids = _refs(item["intentCriterionIds"], "control intentCriterionIds", allow_empty=False)
        _require(set(intent_ids) <= set(intents), "control references an unknown intent criterion")
        _require(item["mutationEffect"] == "proposal_only", "control mutationEffect must be proposal_only")
        controls[control_id] = item

    _require(isinstance(value["textualGradients"], list), "textualGradients must be an array")
    gradients: dict[str, dict[str, Any]] = {}
    for index, raw in enumerate(value["textualGradients"]):
        item = _closed(
            raw,
            {"gradientId", "targetDimensionId", "critiqueRef", "evidenceRefs", "taskIds", "proposedControlIds", "sourceKind", "contentStored"},
            f"textualGradients[{index}]",
        )
        gradient_id = item["gradientId"]
        _require(isinstance(gradient_id, str) and gradient_id, "gradientId is required")
        _require(gradient_id not in gradients, "gradientId must be unique")
        _require(item["targetDimensionId"] in target_dimensions, "gradient must target a declared intent dimension")
        _require(isinstance(item["critiqueRef"], str) and item["critiqueRef"], "critiqueRef is required")
        _refs(item["evidenceRefs"], "gradient evidenceRefs", allow_empty=False)
        _refs(item["taskIds"], "gradient taskIds", allow_empty=False)
        proposed_controls = _refs(item["proposedControlIds"], "gradient proposedControlIds", allow_empty=False)
        _require(set(proposed_controls) <= set(controls), "gradient proposes an unknown control")
        _require(item["sourceKind"] in {"model_assisted", "independent_human"}, "gradient sourceKind is unknown")
        _require(item["contentStored"] is False, "textual gradient content must remain outside tracked input")
        gradients[gradient_id] = item

    baseline = _validate_evaluation(value["baseline"], "baseline", required_dimensions, candidate=False)
    _require(all(item["state"] == "supported" for item in baseline["_protected"].values()), "baseline protected criteria must all be supported")
    baseline_task_ids = set(baseline["_observations"])
    _require(len(baseline_task_ids) >= policy["minimumPairedTasks"], "baseline has fewer tasks than minimumPairedTasks")

    _require(isinstance(value["candidates"], list) and value["candidates"], "candidates must not be empty")
    if value["operation"] == "propose_shadow_step":
        _require(len(value["candidates"]) >= 2, "propose_shadow_step requires at least two candidates")
        _require(policy["comparisonSplit"] == "development", "propose_shadow_step must use development split")
    else:
        _require(len(value["candidates"]) == 1, "review_frozen_holdout requires exactly one candidate")
        _require(policy["comparisonSplit"] == "holdout", "review_frozen_holdout must use holdout split")

    candidates: list[dict[str, Any]] = []
    candidate_ids: set[str] = set()
    for index, raw in enumerate(value["candidates"]):
        candidate = _validate_evaluation(raw, f"candidates[{index}]", required_dimensions, candidate=True)
        candidate_id = candidate["candidateId"]
        _require(candidate_id not in candidate_ids and candidate_id != baseline["candidateId"], "candidateId must be unique and differ from baseline")
        candidate_ids.add(candidate_id)
        gradient_refs = _refs(candidate["gradientRefs"], f"candidates[{index}].gradientRefs")
        if value["operation"] == "propose_shadow_step":
            _require(bool(gradient_refs), "development candidate requires at least one textual gradient ref")
        _require(set(gradient_refs) <= set(gradients), "candidate references an unknown textual gradient")
        changed_refs = _refs(candidate["changedRefs"], f"candidates[{index}].changedRefs", allow_empty=False)
        for changed_index, changed_ref in enumerate(changed_refs):
            checked = _repository_ref(changed_ref, f"candidates[{index}].changedRefs[{changed_index}]")
            _require(checked.startswith("artifacts/"), "candidate changedRefs must remain under artifacts/")
            _require(not checked.startswith(PRODUCT_RUNTIME_ROOTS), "candidate changes a prohibited product-runtime root")
        _require(isinstance(candidate["changes"], list) and candidate["changes"], "candidate changes must not be empty")
        changed_control_ids: set[str] = set()
        gradient_control_ids = {
            control_id
            for gradient_ref in gradient_refs
            for control_id in gradients[gradient_ref]["proposedControlIds"]
        }
        for change_index, raw_change in enumerate(candidate["changes"]):
            change = _closed(raw_change, {"controlId", "fromValue", "toValue"}, f"candidates[{index}].changes[{change_index}]")
            control_id = change["controlId"]
            _require(control_id in controls, "candidate change references an unknown control")
            _require(control_id not in changed_control_ids, "candidate changes the same control more than once")
            changed_control_ids.add(control_id)
            allowed = controls[control_id]["allowedValues"]
            _require(change["fromValue"] in allowed and change["toValue"] in allowed, "candidate change value is outside the allowed control domain")
            _require(change["fromValue"] != change["toValue"], "candidate change must change the control value")
            if value["operation"] == "propose_shadow_step":
                _require(control_id in gradient_control_ids, "candidate change is not proposed by its textual gradient")
        _require(set(candidate["_protected"]) == set(baseline["_protected"]), "candidate protected criteria differ from baseline")
        _require(set(candidate["_observations"]) == baseline_task_ids, "candidate task population differs from baseline")
        for task_id in sorted(baseline_task_ids):
            _require(
                candidate["_observations"][task_id]["domainFamily"] == baseline["_observations"][task_id]["domainFamily"],
                "candidate task domain differs from baseline",
            )
        candidates.append(candidate)

    holdout = _closed(
        value["holdoutBoundary"],
        {"populationRef", "populationDigest", "observedForThisRound", "candidateFrozenBeforeObservation", "frozenCandidateId", "independentEvidenceRefs"},
        "holdoutBoundary",
    )
    _require(isinstance(holdout["populationRef"], str) and holdout["populationRef"], "holdout populationRef is required")
    _digest(holdout["populationDigest"], "holdout populationDigest")
    _require(isinstance(holdout["observedForThisRound"], bool), "holdout observedForThisRound must be boolean")
    _require(isinstance(holdout["candidateFrozenBeforeObservation"], bool), "holdout candidateFrozenBeforeObservation must be boolean")
    independent_refs = _refs(holdout["independentEvidenceRefs"], "holdout independentEvidenceRefs")
    if value["operation"] == "propose_shadow_step":
        _require(holdout["observedForThisRound"] is False, "development proposal must not observe holdout")
        _require(holdout["candidateFrozenBeforeObservation"] is False, "development proposal has no frozen holdout candidate")
        _require(holdout["frozenCandidateId"] is None, "development proposal frozenCandidateId must be null")
        _require(not independent_refs, "development proposal cannot claim holdout evidence")
    else:
        _require(holdout["observedForThisRound"] is True, "holdout review must observe holdout")
        _require(holdout["candidateFrozenBeforeObservation"] is True, "holdout candidate must be frozen before observation")
        _require(holdout["frozenCandidateId"] == candidates[0]["candidateId"], "frozenCandidateId must match the only reviewed candidate")
        _require(bool(independent_refs), "holdout review requires independent evidence")

    value["_intents"] = intents
    value["_controls"] = controls
    value["_gradients"] = gradients
    value["_baseline"] = baseline
    value["_candidates"] = candidates
    value["_dimensionPolicies"] = dimension_policies
    return value


def _paired_evidence(
    baseline: dict[str, Any],
    candidate: dict[str, Any],
    dimension_id: str,
    policy: dict[str, Any],
    dimension_policy: dict[str, Any],
    target_dimensions: set[str],
) -> dict[str, Any]:
    task_ids = sorted(baseline["_observations"])
    deltas = [
        float(candidate["_observations"][task_id]["dimensionScores"][dimension_id])
        - float(baseline["_observations"][task_id]["dimensionScores"][dimension_id])
        for task_id in task_ids
    ]
    median_delta = float(statistics.median(deltas))
    improved_fraction = sum(1 for delta in deltas if delta > 0.0) / len(deltas)
    domains = {baseline["_observations"][task_id]["domainFamily"] for task_id in task_ids}
    rounded_median = _round(median_delta)
    rounded_fraction = _round(improved_fraction)
    meaningful = (
        dimension_id in target_dimensions
        and len(task_ids) >= policy["minimumPairedTasks"]
        and len(domains) >= policy["minimumDistinctDomains"]
        and rounded_median >= float(dimension_policy["minimumMedianGain"])
        and rounded_fraction >= float(dimension_policy["minimumImprovedTaskFraction"])
    )
    return {
        "candidateId": candidate["candidateId"],
        "dimensionId": dimension_id,
        "pairedTaskCount": len(task_ids),
        "distinctDomainCount": len(domains),
        "medianDelta": rounded_median,
        "improvedTaskFraction": rounded_fraction,
        "worstTaskDelta": _round(min(deltas)),
        "meaningfulTarget": meaningful,
    }


def _dominates(
    left_id: str,
    right_id: str,
    evidence_by_candidate: dict[str, dict[str, dict[str, Any]]],
    cost_by_candidate: dict[str, float],
    dimensions: list[str],
) -> bool:
    left = [evidence_by_candidate[left_id][dimension]["medianDelta"] for dimension in dimensions]
    right = [evidence_by_candidate[right_id][dimension]["medianDelta"] for dimension in dimensions]
    at_least = all(left_value >= right_value for left_value, right_value in zip(left, right))
    strictly = any(left_value > right_value for left_value, right_value in zip(left, right))
    cost_at_least = cost_by_candidate[left_id] <= cost_by_candidate[right_id]
    cost_strict = cost_by_candidate[left_id] < cost_by_candidate[right_id]
    return at_least and cost_at_least and (strictly or cost_strict)


def derive_decision(value: dict[str, Any]) -> dict[str, Any]:
    intents = value["_intents"]
    controls = value["_controls"]
    baseline = value["_baseline"]
    candidates = value["_candidates"]
    policy = value["policy"]
    dimension_policies = value["_dimensionPolicies"]
    required_dimensions = policy["requiredDimensionIds"]
    target_dimensions = set(value["targetDimensionIds"])
    iteration = value["iteration"]

    protected_intents = sorted(
        criterion_id
        for criterion_id, item in intents.items()
        if item["classification"] in {"required", "prohibited"}
    )
    negotiable_intents = sorted(
        criterion_id
        for criterion_id, item in intents.items()
        if item["classification"] == "negotiable"
    )
    unresolved_intents = {
        criterion_id
        for criterion_id, item in intents.items()
        if item["classification"] in {"unknown", "conflicting"}
    }
    affected_unresolved: set[str] = set()
    findings: list[dict[str, Any]] = []
    dimension_evidence: list[dict[str, Any]] = []
    evidence_by_candidate: dict[str, dict[str, dict[str, Any]]] = {}
    cost_by_candidate: dict[str, float] = {}
    meaningful_ids: list[str] = []
    eligible_ids: list[str] = []

    for candidate in candidates:
        candidate_id = candidate["candidateId"]
        reasons: set[str] = set()
        candidate_control_ids = {change["controlId"] for change in candidate["changes"]}
        candidate_intent_ids = {
            intent_id
            for control_id in candidate_control_ids
            for intent_id in controls[control_id]["intentCriterionIds"]
        }
        candidate_unresolved = candidate_intent_ids & unresolved_intents
        if candidate_unresolved:
            affected_unresolved |= candidate_unresolved
            reasons.add("unresolved_intent_affected")
        protected_states = {item["state"] for item in candidate["_protected"].values()}
        if "failed" in protected_states:
            reasons.add("protected_criterion_failed")
        if protected_states & {"unavailable", "conflicting"}:
            reasons.add("protected_evidence_unresolved")

        evidence_by_candidate[candidate_id] = {}
        for dimension_id in required_dimensions:
            dimension_policy = dimension_policies[dimension_id]
            evidence = _paired_evidence(
                baseline,
                candidate,
                dimension_id,
                policy,
                dimension_policy,
                target_dimensions,
            )
            evidence_by_candidate[candidate_id][dimension_id] = evidence
            dimension_evidence.append(evidence)
            if evidence["medianDelta"] < -float(dimension_policy["maximumMedianRegression"]):
                reasons.add("required_dimension_regression")
            if evidence["worstTaskDelta"] < -float(dimension_policy["maximumTaskRegression"]):
                reasons.add("task_level_regression")

        eligible = not reasons
        if eligible:
            eligible_ids.append(candidate_id)
        target_results = [
            evidence_by_candidate[candidate_id][dimension_id]["meaningfulTarget"]
            for dimension_id in target_dimensions
        ]
        if policy["targetSatisfaction"] == "all_target_dimensions":
            target_satisfied = all(target_results)
        else:
            target_satisfied = any(target_results)
        meaningful = eligible and target_satisfied
        if eligible and not meaningful:
            reasons.add("minimum_useful_effect_not_met")
        if meaningful:
            meaningful_ids.append(candidate_id)
        cost_by_candidate[candidate_id] = float(candidate["structuralCost"])
        findings.append(
            {
                "candidateId": candidate_id,
                "eligible": eligible,
                "meaningful": meaningful,
                "reasonCodes": sorted(reasons),
            }
        )

    pareto_ids = sorted(
        candidate_id
        for candidate_id in meaningful_ids
        if not any(
            other_id != candidate_id
            and _dominates(other_id, candidate_id, evidence_by_candidate, cost_by_candidate, required_dimensions)
            for other_id in meaningful_ids
        )
    )

    def beam_key(candidate_id: str) -> tuple[Any, ...]:
        target = [evidence_by_candidate[candidate_id][dimension_id] for dimension_id in sorted(target_dimensions)]
        meaningful_count = sum(1 for item in target if item["meaningfulTarget"])
        minimum_target_gain = min(item["medianDelta"] for item in target)
        minimum_coverage = min(item["improvedTaskFraction"] for item in target)
        return (-meaningful_count, -minimum_target_gain, -minimum_coverage, cost_by_candidate[candidate_id], candidate_id)

    beam_ids = sorted(pareto_ids, key=beam_key)[: policy["beamWidth"]]
    selected_id = beam_ids[0] if beam_ids else None

    reason_codes: set[str] = set()
    unchanged_failure = (
        iteration["previousFailureFingerprint"] is not None
        and iteration["previousFailureFingerprint"]
        == iteration["currentFailureFingerprint"]
        and not iteration["materialChangeSincePrevious"]
    )
    if affected_unresolved:
        disposition = "require_context"
        next_action = "request_intent_context"
        reason_codes.add("affected_intent_is_unknown_or_conflicting")
        selected_id = None
        beam_ids = []
    elif unchanged_failure:
        disposition = "no_meaningful_descent"
        next_action = "stop_and_replan"
        reason_codes.add("unchanged_failure_fingerprint")
        selected_id = None
        beam_ids = []
    elif meaningful_ids:
        if value["operation"] == "review_frozen_holdout":
            disposition = "meaningful_holdout_gain_report_only"
            next_action = "route_report_to_independent_owner"
            reason_codes.add("frozen_holdout_minimum_useful_effect_met")
        else:
            disposition = "shadow_candidate_proposed"
            next_action = "run_shadow_development_evaluation"
            reason_codes.add("development_minimum_useful_effect_met")
    elif candidates and all(
        "protected_criterion_failed" in item["reasonCodes"] for item in findings
    ):
        disposition = "blocked"
        next_action = "repair_protected_failure"
        reason_codes.add("all_candidates_fail_protected_criteria")
    elif any("protected_evidence_unresolved" in item["reasonCodes"] for item in findings):
        disposition = "require_context"
        next_action = "request_intent_context"
        reason_codes.add("protected_evidence_unresolved")
    elif (
        iteration["roundNumber"] >= policy["maximumRounds"]
        or iteration["consecutiveNoMeaningfulRounds"] + 1 >= policy["patienceRounds"]
    ):
        disposition = "no_meaningful_descent"
        next_action = "stop_and_replan"
        reason_codes.add("iteration_budget_or_patience_exhausted")
    else:
        disposition = "no_meaningful_descent"
        next_action = "revise_gradient_or_candidate_space"
        reason_codes.add("minimum_useful_effect_or_regression_policy_not_met")

    owner_targets: list[str] = []
    if selected_id is not None:
        selected = next(item for item in candidates if item["candidateId"] == selected_id)
        owner_targets = sorted(
            {
                controls[change["controlId"]]["ownerRef"]
                for change in selected["changes"]
            }
        )

    return {
        "kind": DECISION_KIND,
        "disposition": disposition,
        "reasonCodes": sorted(reason_codes),
        "intentCoverage": {
            "protectedCriterionIds": protected_intents,
            "negotiableCriterionIds": negotiable_intents,
            "unresolvedCriterionIds": sorted(unresolved_intents),
            "affectedUnresolvedCriterionIds": sorted(affected_unresolved),
        },
        "candidateFindings": sorted(findings, key=lambda item: item["candidateId"]),
        "dimensionEvidence": sorted(
            dimension_evidence,
            key=lambda item: (item["candidateId"], item["dimensionId"]),
        ),
        "eligibleCandidateIds": sorted(eligible_ids),
        "paretoCandidateIds": pareto_ids,
        "beamCandidateIds": beam_ids,
        "selectedCandidateId": selected_id,
        "nativeOwnerTargetRefs": owner_targets,
        "nextAction": next_action,
        "authorityEffect": "none",
    }


def evaluate(document: Any) -> dict[str, Any]:
    try:
        value = validate_round(json.loads(json.dumps(document)))
        decision = derive_decision(value)
        _require(document["declaredDecision"] == decision, "declaredDecision differs from derived decision")
        return {"valid": True, "errors": [], "decision": decision}
    except (ContractError, KeyError, TypeError, ValueError) as error:
        return {"valid": False, "errors": [str(error)], "decision": None}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True)
    parser.add_argument("--pretty", action="store_true")
    args = parser.parse_args()
    with open(args.input, encoding="utf-8") as handle:
        document = json.load(handle)
    result = evaluate(document)
    print(json.dumps(result, ensure_ascii=False, indent=2 if args.pretty else None, sort_keys=True))
    return 0 if result["valid"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
