#!/usr/bin/env python3
"""Pure shadow, recovery, independent-review and governance readiness checker."""

from __future__ import annotations

from typing import Any

from work_coordination_graph import HEX_40_64, HEX_64, SAFE_ID, digest


KIND = "work-coordination-promotion-review/v1"
REPORT_KIND = "work-coordination-promotion-review-report/v1"
REVISION = "work-coordination-promotion-review/v1"
CONTROL_STRENGTHS = (
    "report_only",
    "shadow_observation",
    "operator_advisory",
    "cooperative_gate",
    "hard_gate",
)
REQUIRED_REVIEW_LENSES = {"safety", "architecture"}
REVIEW_DECISIONS = {"accepted", "accepted_with_limitations", "revise", "rejected", "pending"}
GOVERNANCE_DECISIONS = {"pending", "accepted", "rejected", "expired"}


def _safe_id(value: Any, name: str) -> str:
    if not isinstance(value, str) or not SAFE_ID.fullmatch(value):
        raise ValueError(f"{name} must be a safe non-empty id")
    return value


def _digest(value: Any, name: str) -> str:
    if not isinstance(value, str) or not HEX_64.fullmatch(value):
        raise ValueError(f"{name} must be a sha256 digest")
    return value


def _commit(value: Any, name: str) -> str:
    if not isinstance(value, str) or not HEX_40_64.fullmatch(value):
        raise ValueError(f"{name} must be a commit/tree id")
    return value


def _id_set(value: Any, name: str, *, nonempty: bool = False) -> list[str]:
    if not isinstance(value, list) or not all(isinstance(item, str) for item in value):
        raise ValueError(f"{name} must be an array of ids")
    result = [_safe_id(item, name) for item in value]
    if len(result) != len(set(result)) or (nonempty and not result):
        raise ValueError(f"{name} must be a unique{' non-empty' if nonempty else ''} id set")
    return sorted(result)


def _pairs(value: Any, name: str) -> list[list[str]]:
    if not isinstance(value, list):
        raise ValueError(f"{name} must be an array")
    result: list[list[str]] = []
    seen: set[tuple[str, str]] = set()
    for index, pair in enumerate(value):
        if not isinstance(pair, list) or len(pair) != 2:
            raise ValueError(f"{name}[{index}] must be a pair")
        left = _safe_id(pair[0], f"{name}[{index}][0]")
        right = _safe_id(pair[1], f"{name}[{index}][1]")
        if left == right:
            raise ValueError(f"{name}[{index}] must not be a self-pair")
        ordered = tuple(sorted((left, right)))
        if ordered in seen:
            raise ValueError(f"{name} contains duplicate pairs")
        seen.add(ordered)
        result.append(list(ordered))
    return sorted(result)


def normalize_packet(value: Any) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError("promotion packet must be an object")
    required = {
        "kind",
        "implementationOwnerRef",
        "candidate",
        "requestedControlStrength",
        "recovery",
        "shadowCases",
        "independentReviews",
        "governanceAcceptance",
    }
    if set(value) != required or value.get("kind") != KIND:
        raise ValueError("promotion packet fields or kind mismatch")

    candidate = value["candidate"]
    candidate_fields = {
        "commit",
        "tree",
        "graphContractDigest",
        "adapterReportDigest",
        "algorithmRevision",
    }
    if not isinstance(candidate, dict) or set(candidate) != candidate_fields:
        raise ValueError("candidate fields mismatch")
    normalized_candidate = {
        "commit": _commit(candidate["commit"], "candidate.commit"),
        "tree": _commit(candidate["tree"], "candidate.tree"),
        "graphContractDigest": _digest(candidate["graphContractDigest"], "candidate.graphContractDigest"),
        "adapterReportDigest": _digest(candidate["adapterReportDigest"], "candidate.adapterReportDigest"),
        "algorithmRevision": _safe_id(candidate["algorithmRevision"], "candidate.algorithmRevision"),
    }
    requested = value["requestedControlStrength"]
    if requested not in CONTROL_STRENGTHS:
        raise ValueError("requestedControlStrength is unknown")

    recovery = value["recovery"]
    recovery_fields = {
        "runbookRef",
        "requiredScenarioIds",
        "passedScenarioIds",
        "failedScenarioIds",
        "drillDigest",
    }
    if not isinstance(recovery, dict) or set(recovery) != recovery_fields:
        raise ValueError("recovery fields mismatch")
    normalized_recovery = {
        "runbookRef": _safe_id(recovery["runbookRef"], "recovery.runbookRef"),
        "requiredScenarioIds": _id_set(
            recovery["requiredScenarioIds"], "recovery.requiredScenarioIds", nonempty=True
        ),
        "passedScenarioIds": _id_set(recovery["passedScenarioIds"], "recovery.passedScenarioIds"),
        "failedScenarioIds": _id_set(recovery["failedScenarioIds"], "recovery.failedScenarioIds"),
        "drillDigest": _digest(recovery["drillDigest"], "recovery.drillDigest"),
    }

    raw_cases = value["shadowCases"]
    if not isinstance(raw_cases, list) or not raw_cases:
        raise ValueError("shadowCases must be non-empty")
    shadow_cases: list[dict[str, Any]] = []
    case_ids: set[str] = set()
    case_fields = {
        "id",
        "labelStatus",
        "predictedConflictPairs",
        "observedConflictPairs",
        "predictedComplete",
        "observedComplete",
        "sourceRef",
    }
    for index, raw in enumerate(raw_cases):
        if not isinstance(raw, dict) or set(raw) != case_fields:
            raise ValueError(f"shadowCases[{index}] fields mismatch")
        case_id = _safe_id(raw["id"], f"shadowCases[{index}].id")
        if case_id in case_ids:
            raise ValueError("duplicate shadow case id")
        case_ids.add(case_id)
        if raw["labelStatus"] not in {"reviewed", "unknown"}:
            raise ValueError("shadow label status is unknown")
        if not isinstance(raw["predictedComplete"], bool):
            raise ValueError("predictedComplete must be boolean")
        if raw["observedComplete"] is not None and not isinstance(raw["observedComplete"], bool):
            raise ValueError("observedComplete must be boolean or null")
        shadow_cases.append(
            {
                "id": case_id,
                "labelStatus": raw["labelStatus"],
                "predictedConflictPairs": _pairs(
                    raw["predictedConflictPairs"], f"shadowCases[{index}].predictedConflictPairs"
                ),
                "observedConflictPairs": _pairs(
                    raw["observedConflictPairs"], f"shadowCases[{index}].observedConflictPairs"
                ),
                "predictedComplete": raw["predictedComplete"],
                "observedComplete": raw["observedComplete"],
                "sourceRef": _safe_id(raw["sourceRef"], f"shadowCases[{index}].sourceRef"),
            }
        )

    raw_reviews = value["independentReviews"]
    if not isinstance(raw_reviews, list):
        raise ValueError("independentReviews must be an array")
    reviews: list[dict[str, Any]] = []
    review_fields = {
        "lens",
        "reviewerRef",
        "relationship",
        "candidateCommit",
        "candidateTree",
        "decision",
        "findingIds",
        "evidenceRef",
    }
    for index, raw in enumerate(raw_reviews):
        if not isinstance(raw, dict) or set(raw) != review_fields:
            raise ValueError(f"independentReviews[{index}] fields mismatch")
        if raw["lens"] not in REQUIRED_REVIEW_LENSES:
            raise ValueError("review lens is unknown")
        if raw["relationship"] not in {"independent", "implementation_owner"}:
            raise ValueError("review relationship is unknown")
        if raw["decision"] not in REVIEW_DECISIONS:
            raise ValueError("review decision is unknown")
        reviews.append(
            {
                "lens": raw["lens"],
                "reviewerRef": _safe_id(raw["reviewerRef"], f"independentReviews[{index}].reviewerRef"),
                "relationship": raw["relationship"],
                "candidateCommit": _commit(raw["candidateCommit"], f"independentReviews[{index}].candidateCommit"),
                "candidateTree": _commit(raw["candidateTree"], f"independentReviews[{index}].candidateTree"),
                "decision": raw["decision"],
                "findingIds": _id_set(raw["findingIds"], f"independentReviews[{index}].findingIds"),
                "evidenceRef": _safe_id(raw["evidenceRef"], f"independentReviews[{index}].evidenceRef"),
            }
        )

    governance = value["governanceAcceptance"]
    governance_fields = {
        "decision",
        "ownerRef",
        "evidenceRef",
        "candidateCommit",
        "candidateTree",
        "acceptedControlStrength",
        "limitationIds",
        "rollbackTriggerIds",
        "reviewTriggerIds",
    }
    if not isinstance(governance, dict) or set(governance) != governance_fields:
        raise ValueError("governanceAcceptance fields mismatch")
    if governance["decision"] not in GOVERNANCE_DECISIONS:
        raise ValueError("governance decision is unknown")
    accepted_strength = governance["acceptedControlStrength"]
    if accepted_strength is not None and accepted_strength not in CONTROL_STRENGTHS:
        raise ValueError("acceptedControlStrength is unknown")
    normalized_governance = {
        "decision": governance["decision"],
        "ownerRef": _safe_id(governance["ownerRef"], "governanceAcceptance.ownerRef"),
        "evidenceRef": _safe_id(governance["evidenceRef"], "governanceAcceptance.evidenceRef"),
        "candidateCommit": _commit(governance["candidateCommit"], "governanceAcceptance.candidateCommit"),
        "candidateTree": _commit(governance["candidateTree"], "governanceAcceptance.candidateTree"),
        "acceptedControlStrength": accepted_strength,
        "limitationIds": _id_set(governance["limitationIds"], "governanceAcceptance.limitationIds"),
        "rollbackTriggerIds": _id_set(
            governance["rollbackTriggerIds"], "governanceAcceptance.rollbackTriggerIds", nonempty=True
        ),
        "reviewTriggerIds": _id_set(
            governance["reviewTriggerIds"], "governanceAcceptance.reviewTriggerIds", nonempty=True
        ),
    }
    return {
        "kind": KIND,
        "implementationOwnerRef": _safe_id(value["implementationOwnerRef"], "implementationOwnerRef"),
        "candidate": normalized_candidate,
        "requestedControlStrength": requested,
        "recovery": normalized_recovery,
        "shadowCases": sorted(shadow_cases, key=lambda item: item["id"]),
        "independentReviews": sorted(reviews, key=lambda item: (item["lens"], item["reviewerRef"])),
        "governanceAcceptance": normalized_governance,
    }


def review(value: Any) -> dict[str, Any]:
    try:
        packet = normalize_packet(value)
    except (TypeError, ValueError):
        return _closed_report()

    candidate = packet["candidate"]
    findings: set[str] = set()
    false_negative_pairs: list[dict[str, Any]] = []
    false_completion_case_ids: list[str] = []
    false_positive_pairs: list[dict[str, Any]] = []
    unknown_case_ids: list[str] = []
    for case in packet["shadowCases"]:
        predicted = {tuple(pair) for pair in case["predictedConflictPairs"]}
        observed = {tuple(pair) for pair in case["observedConflictPairs"]}
        for pair in sorted(observed - predicted):
            false_negative_pairs.append({"caseId": case["id"], "pair": list(pair)})
        for pair in sorted(predicted - observed):
            false_positive_pairs.append({"caseId": case["id"], "pair": list(pair)})
        if case["labelStatus"] != "reviewed" or case["observedComplete"] is None:
            unknown_case_ids.append(case["id"])
        elif case["predictedComplete"] and not case["observedComplete"]:
            false_completion_case_ids.append(case["id"])
    if false_negative_pairs:
        findings.add("shadow_conflict_false_negative")
    if false_completion_case_ids:
        findings.add("shadow_false_completion")
    if unknown_case_ids:
        findings.add("shadow_label_unknown")

    recovery = packet["recovery"]
    required = set(recovery["requiredScenarioIds"])
    passed = set(recovery["passedScenarioIds"])
    failed = set(recovery["failedScenarioIds"])
    missing_recovery = sorted(required - passed - failed)
    failed_required = sorted(required & failed)
    if missing_recovery:
        findings.add("recovery_scenario_missing")
    if failed_required:
        findings.add("recovery_scenario_failed")

    reviews = packet["independentReviews"]
    by_lens: dict[str, list[dict[str, Any]]] = {lens: [] for lens in REQUIRED_REVIEW_LENSES}
    for item in reviews:
        by_lens[item["lens"]].append(item)
    if any(len(items) != 1 for items in by_lens.values()):
        findings.add("independent_review_lens_incomplete")
    selected_reviews = [items[0] for items in by_lens.values() if len(items) == 1]
    reviewer_refs = [item["reviewerRef"] for item in selected_reviews]
    if (
        len(reviewer_refs) != len(set(reviewer_refs))
        or packet["implementationOwnerRef"] in reviewer_refs
        or any(item["relationship"] != "independent" for item in selected_reviews)
    ):
        findings.add("reviewer_independence_unproven")
    if any(
        item["candidateCommit"] != candidate["commit"] or item["candidateTree"] != candidate["tree"]
        for item in selected_reviews
    ):
        findings.add("review_candidate_mismatch")
    review_decisions = {item["decision"] for item in selected_reviews}
    if review_decisions & {"revise", "rejected"}:
        findings.add("independent_review_rejected")
    if len(selected_reviews) < 2 or "pending" in review_decisions:
        findings.add("independent_review_pending")

    governance = packet["governanceAcceptance"]
    governance_candidate_matches = (
        governance["candidateCommit"] == candidate["commit"]
        and governance["candidateTree"] == candidate["tree"]
    )
    if not governance_candidate_matches:
        findings.add("governance_candidate_mismatch")
    if governance["ownerRef"] == packet["implementationOwnerRef"]:
        findings.add("governance_owner_authority_unproven")
    limited_review = any(item["decision"] == "accepted_with_limitations" for item in selected_reviews)
    if limited_review and governance["decision"] == "accepted" and not governance["limitationIds"]:
        findings.add("accepted_review_limitations_unbound")

    hard_revision = {
        "shadow_conflict_false_negative",
        "shadow_false_completion",
        "recovery_scenario_failed",
        "independent_review_rejected",
    }
    evidence_gaps = {"shadow_label_unknown", "recovery_scenario_missing"}
    review_gaps = {
        "independent_review_lens_incomplete",
        "reviewer_independence_unproven",
        "review_candidate_mismatch",
        "independent_review_pending",
    }
    if findings & hard_revision:
        decision = "revise_candidate"
    elif findings & evidence_gaps:
        decision = "require_evidence"
    elif findings & review_gaps:
        decision = "require_independent_review"
    elif "governance_candidate_mismatch" in findings or "governance_owner_authority_unproven" in findings:
        decision = "require_governance_revalidation"
    elif governance["decision"] == "pending":
        decision = "ready_for_governance_acceptance"
    elif governance["decision"] in {"rejected", "expired"}:
        decision = "governance_not_accepted"
    elif "accepted_review_limitations_unbound" in findings:
        decision = "control_strength_not_accepted"
    elif governance["acceptedControlStrength"] is None:
        decision = "control_strength_not_accepted"
    elif CONTROL_STRENGTHS.index(governance["acceptedControlStrength"]) < CONTROL_STRENGTHS.index(
        packet["requestedControlStrength"]
    ):
        decision = "control_strength_not_accepted"
    else:
        decision = "accepted_for_requested_control_strength"

    result = {
        "kind": REPORT_KIND,
        "revision": REVISION,
        "decision": decision,
        "valid": decision in {"ready_for_governance_acceptance", "accepted_for_requested_control_strength"},
        "candidateDigest": digest(candidate),
        "sourcePacketDigest": digest(packet),
        "shadow": {
            "caseCount": len(packet["shadowCases"]),
            "falseNegativeConflictPairs": false_negative_pairs,
            "falseCompletionCaseIds": sorted(false_completion_case_ids),
            "conservativeFalsePositivePairs": false_positive_pairs,
            "unknownCaseIds": sorted(unknown_case_ids),
        },
        "recovery": {
            "requiredScenarioIds": sorted(required),
            "missingScenarioIds": missing_recovery,
            "failedScenarioIds": failed_required,
            "complete": not missing_recovery and not failed_required,
        },
        "independentReview": {
            "requiredLenses": sorted(REQUIRED_REVIEW_LENSES),
            "reviewerRefs": sorted(reviewer_refs),
            "complete": not bool(
                findings & (review_gaps | {"independent_review_rejected"})
            ),
        },
        "governance": {
            "decision": governance["decision"],
            "requestedControlStrength": packet["requestedControlStrength"],
            "acceptedControlStrength": governance["acceptedControlStrength"],
        },
        "findingCodes": sorted(findings),
        "authorityEffect": "none",
        "acceptedAsEvidence": False,
    }
    result["reviewReportDigest"] = digest(result)
    return result


def _closed_report() -> dict[str, Any]:
    result = {
        "kind": REPORT_KIND,
        "revision": REVISION,
        "decision": "invalid_review_packet",
        "valid": False,
        "candidateDigest": None,
        "sourcePacketDigest": digest({"kind": KIND, "structuralStatus": "invalid"}),
        "shadow": {
            "caseCount": 0,
            "falseNegativeConflictPairs": [],
            "falseCompletionCaseIds": [],
            "conservativeFalsePositivePairs": [],
            "unknownCaseIds": [],
        },
        "recovery": {
            "requiredScenarioIds": [],
            "missingScenarioIds": [],
            "failedScenarioIds": [],
            "complete": False,
        },
        "independentReview": {
            "requiredLenses": sorted(REQUIRED_REVIEW_LENSES),
            "reviewerRefs": [],
            "complete": False,
        },
        "governance": {
            "decision": "unknown",
            "requestedControlStrength": None,
            "acceptedControlStrength": None,
        },
        "findingCodes": ["invalid_review_packet"],
        "authorityEffect": "none",
        "acceptedAsEvidence": False,
    }
    result["reviewReportDigest"] = digest(result)
    return result
