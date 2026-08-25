#!/usr/bin/env python3
"""Evaluate algorithm-introduction evidence without producing runtime effects."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
from typing import Any


KIND = "algorithm-mechanism-assessment-set/v1"
LEVELS = {"low": 0, "medium": 1, "high": 2, "critical": 3}
EFFECTS = {"none", "read_only", "local_mutation", "external_mutation"}
REQUIRED_FIXTURES = {"typical", "edge", "negative", "adversarial"}
GATE_NAMES = {
    "authoritySeparated",
    "typedInputs",
    "invariantsDefined",
    "failureStatesDefined",
    "recoveryDefined",
    "observabilityDefined",
    "privacyBoundaryDefined",
    "oracleAvailable",
    "safeAbstentionDefined",
}
DIMENSION_NAMES = {
    "repetition",
    "scale",
    "constraintComplexity",
    "concurrency",
    "statefulness",
    "errorImpact",
    "latencyPressure",
    "auditNeed",
    "semanticUncertainty",
    "driftRate",
}


def canonical_digest(value: Any) -> str:
    encoded = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return "sha256:" + hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def _require(condition: bool, message: str) -> None:
    if not condition:
        raise ValueError(message)


def validate(value: Any) -> dict[str, Any]:
    _require(isinstance(value, dict), "assessment set must be an object")
    expected = {"kind", "schemaVersion", "assessmentSetId", "sourceRevision", "assessments", "authorityEffect"}
    _require(set(value) == expected, "assessment set fields must be closed")
    _require(value["kind"] == KIND, f"kind must equal {KIND}")
    _require(value["schemaVersion"] == 1, "schemaVersion must equal 1")
    _require(value["authorityEffect"] == "none", "authorityEffect must equal none")
    _require(isinstance(value["assessmentSetId"], str) and value["assessmentSetId"], "assessmentSetId is required")
    _require(isinstance(value["sourceRevision"], str) and value["sourceRevision"], "sourceRevision is required")
    _require(isinstance(value["assessments"], list) and value["assessments"], "assessments must not be empty")

    ids: set[str] = set()
    for index, item in enumerate(value["assessments"]):
        _require(isinstance(item, dict), f"assessments[{index}] must be an object")
        expected_item = {
            "assessmentId", "functionalRequirementRef", "ownerRef", "effectClass",
            "authorityDecisionIncluded", "gates", "dimensions", "algorithmFacts",
            "evaluationPlan", "evidenceRefs",
        }
        _require(set(item) == expected_item, f"assessments[{index}] fields must be closed")
        for field in ("assessmentId", "functionalRequirementRef", "ownerRef"):
            _require(isinstance(item[field], str) and item[field], f"assessments[{index}].{field} is required")
        _require(item["assessmentId"] not in ids, "assessmentId must be unique")
        ids.add(item["assessmentId"])
        _require(item["effectClass"] in EFFECTS, "effectClass is unknown")
        _require(isinstance(item["authorityDecisionIncluded"], bool), "authorityDecisionIncluded must be boolean")
        _require(isinstance(item["gates"], dict) and set(item["gates"]) == GATE_NAMES, "gates must use the closed vocabulary")
        _require(all(isinstance(flag, bool) for flag in item["gates"].values()), "gate values must be boolean")
        _require(isinstance(item["dimensions"], dict) and set(item["dimensions"]) == DIMENSION_NAMES, "dimensions must use the closed vocabulary")
        _require(all(level in LEVELS for level in item["dimensions"].values()), "dimension level is unknown")
        facts = item["algorithmFacts"]
        _require(isinstance(facts, dict) and set(facts) == {"objectiveFunctionDefined", "exactAlgorithmFeasible", "modelAssistedAllowed"}, "algorithmFacts fields must be closed")
        _require(all(isinstance(flag, bool) for flag in facts.values()), "algorithmFacts values must be boolean")
        plan = item["evaluationPlan"]
        _require(isinstance(plan, dict) and set(plan) == {"fixtureClasses", "metricIds", "shadowRequired", "independentReviewState"}, "evaluationPlan fields must be closed")
        _require(isinstance(plan["fixtureClasses"], list) and len(plan["fixtureClasses"]) == len(set(plan["fixtureClasses"])), "fixtureClasses must be unique")
        _require(set(plan["fixtureClasses"]) <= {"typical", "edge", "negative", "adversarial", "recovery", "metamorphic"}, "fixture class is unknown")
        _require(isinstance(plan["metricIds"], list) and all(isinstance(metric, str) and metric for metric in plan["metricIds"]), "metricIds must be strings")
        _require(len(plan["metricIds"]) == len(set(plan["metricIds"])), "metricIds must be unique")
        _require(isinstance(plan["shadowRequired"], bool), "shadowRequired must be boolean")
        _require(plan["independentReviewState"] in {"unavailable", "planned", "complete"}, "independentReviewState is unknown")
        _require(isinstance(item["evidenceRefs"], list) and item["evidenceRefs"], "evidenceRefs must not be empty")
        _require(len(item["evidenceRefs"]) == len(set(item["evidenceRefs"])), "evidenceRefs must be unique")
    return value


def evaluate_assessment(item: dict[str, Any]) -> dict[str, Any]:
    gates = item["gates"]
    dimensions = item["dimensions"]
    facts = item["algorithmFacts"]
    plan = item["evaluationPlan"]
    blockers: list[str] = []
    limitations: list[str] = []

    mandatory = {
        "authoritySeparated": "authority_boundary_missing",
        "typedInputs": "typed_input_missing",
        "invariantsDefined": "invariants_missing",
        "failureStatesDefined": "failure_states_missing",
        "observabilityDefined": "observability_missing",
        "privacyBoundaryDefined": "privacy_boundary_missing",
    }
    blockers.extend(code for name, code in mandatory.items() if not gates[name])

    stateful_or_mutating = (
        item["effectClass"] in {"local_mutation", "external_mutation"}
        or LEVELS[dimensions["concurrency"]] >= LEVELS["high"]
        or LEVELS[dimensions["statefulness"]] >= LEVELS["high"]
    )
    if stateful_or_mutating and not gates["recoveryDefined"]:
        blockers.append("recovery_missing")
    if not gates["oracleAvailable"]:
        blockers.append("evaluation_oracle_missing")
    if LEVELS[dimensions["semanticUncertainty"]] >= LEVELS["high"] and not gates["safeAbstentionDefined"]:
        blockers.append("safe_abstention_missing")

    control = "deterministic_state_machine" if stateful_or_mutating else "none"
    if item["authorityDecisionIncluded"]:
        selection = "human_decision_support"
        limitations.append("authority_or_risk_decision_remains_human_owned")
    elif LEVELS[dimensions["semanticUncertainty"]] >= LEVELS["high"]:
        selection = "model_assisted" if facts["modelAssistedAllowed"] else "human_decision_support"
        if selection == "human_decision_support":
            limitations.append("semantic_uncertainty_exceeds_allowed_automation")
    elif LEVELS[dimensions["constraintComplexity"]] >= LEVELS["high"]:
        if facts["exactAlgorithmFeasible"]:
            selection = "exact_algorithm"
        elif facts["objectiveFunctionDefined"]:
            selection = "deterministic_heuristic"
        else:
            selection = "checklist"
            blockers.append("optimization_objective_missing")
    elif max(LEVELS[dimensions["repetition"]], LEVELS[dimensions["scale"]]) >= LEVELS["high"]:
        selection = "deterministic_rule"
    else:
        selection = "checklist"

    missing_fixtures = sorted(REQUIRED_FIXTURES - set(plan["fixtureClasses"]))
    if missing_fixtures:
        limitations.append("missing_fixture_classes:" + ",".join(missing_fixtures))
    if not plan["metricIds"]:
        limitations.append("evaluation_metrics_missing")
    if selection in {"deterministic_heuristic", "model_assisted"} and not plan["shadowRequired"]:
        limitations.append("shadow_evaluation_required")
    if plan["independentReviewState"] != "complete":
        limitations.append("independent_review_not_complete")

    if blockers:
        disposition = "contract_first"
    elif selection == "human_decision_support":
        disposition = "human_owned_evidence"
    elif missing_fixtures or not plan["metricIds"] or (
        selection in {"deterministic_heuristic", "model_assisted"} and not plan["shadowRequired"]
    ):
        disposition = "evaluation_first"
    else:
        disposition = "eligible_report_only"

    return {
        "assessmentId": item["assessmentId"],
        "functionalRequirementRef": item["functionalRequirementRef"],
        "ownerRef": item["ownerRef"],
        "controlMechanism": control,
        "selectionMechanism": selection,
        "disposition": disposition,
        "blockerCodes": sorted(set(blockers)),
        "limitations": sorted(set(limitations)),
        "metricIds": sorted(plan["metricIds"]),
        "evidenceRefs": sorted(item["evidenceRefs"]),
        "authorityEffect": "none",
    }


def evaluate(value: Any) -> dict[str, Any]:
    try:
        root = validate(value)
    except (TypeError, ValueError) as error:
        result = {
            "kind": "algorithm-mechanism-assessment-report/v1",
            "valid": False,
            "inputDigest": canonical_digest(value),
            "findingCodes": ["invalid_assessment_set"],
            "findings": [str(error)],
            "results": [],
            "authorityEffect": "none",
        }
        result["reportDigest"] = canonical_digest(result)
        return result

    results = [evaluate_assessment(item) for item in root["assessments"]]
    result = {
        "kind": "algorithm-mechanism-assessment-report/v1",
        "valid": True,
        "assessmentSetId": root["assessmentSetId"],
        "sourceRevision": root["sourceRevision"],
        "inputDigest": canonical_digest(root),
        "algorithmRevision": "non-compensatory-mechanism-selection/v1",
        "findingCodes": [],
        "findings": [],
        "results": results,
        "authorityEffect": "none",
    }
    result["reportDigest"] = canonical_digest(result)
    return result


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True)
    parser.add_argument("--pretty", action="store_true")
    args = parser.parse_args()
    value = json.loads(Path(args.input).read_text(encoding="utf-8"))
    result = evaluate(value)
    print(json.dumps(result, ensure_ascii=False, indent=2 if args.pretty else None, sort_keys=True))
    return 0 if result["valid"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
