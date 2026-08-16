#!/usr/bin/env python3
"""Pure evaluator for ordered assurance authority and effect admission."""

from __future__ import annotations

from typing import Any


KIND = "assurance-authority-transition/v1"
REQUIRED_LENSES = {"safety", "architecture"}
QUALIFICATION_DECISIONS = {
    "ready_for_eligibility_issuance",
    "require_baseline_competence",
    "require_assignment_observation",
    "require_pair_independence",
    "invalid",
}
POLICY_DECISIONS = {"pending", "approved", "rejected", "expired"}
DELEGATION_STATES = {"absent", "current", "revoked", "expired", "unknown"}
ELIGIBILITY_DECISIONS = {"eligible", "eligible_with_limitations", "ineligible", "pending"}
REVIEW_DECISIONS = {"accepted", "accepted_with_limitations", "revise", "rejected", "pending"}
RISK_DECISIONS = {"pending", "accepted", "rejected", "expired"}
FRESHNESS = {"current", "stale", "unknown"}
EFFECT_KINDS = {"none", "integration", "activation"}


def _closed_report() -> dict[str, Any]:
    return {
        "valid": False,
        "decision": "invalid_authority_transition_packet",
        "findingCodes": ["invalid_authority_transition_packet"],
        "qualification": {"ready": False},
        "policyApproval": {"approved": False},
        "issuerDelegation": {"current": False},
        "reviewerEligibility": {"complete": False, "reviewerRefs": []},
        "independentReview": {"complete": False},
        "riskAcceptance": {"accepted": False},
        "effectAdmission": {"kind": "unknown", "ready": False},
        "authorityEffect": "none",
        "acceptedAsEvidence": False,
    }


def _exact(value: Any, fields: set[str], label: str) -> dict[str, Any]:
    if not isinstance(value, dict) or set(value) != fields:
        raise ValueError(f"{label} fields mismatch")
    return value


def _safe_id(value: Any, label: str) -> str:
    if not isinstance(value, str) or not value or len(value) > 256:
        raise ValueError(f"{label} must be a bounded id")
    allowed = set("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789._:/@#-")
    if not value[0].isalnum() or any(char not in allowed for char in value):
        raise ValueError(f"{label} contains unsafe characters")
    return value


def _optional_id(value: Any, label: str) -> str | None:
    return None if value is None else _safe_id(value, label)


def _hex(value: Any, label: str, minimum: int, maximum: int) -> str:
    if (
        not isinstance(value, str)
        or len(value) < minimum
        or len(value) > maximum
        or any(char not in "0123456789abcdef" for char in value)
    ):
        raise ValueError(f"{label} must be lowercase hexadecimal")
    return value


def _commit(value: Any, label: str) -> str:
    return _hex(value, label, 40, 64)


def _optional_commit(value: Any, label: str) -> str | None:
    return None if value is None else _commit(value, label)


def _digest(value: Any, label: str) -> str:
    return _hex(value, label, 64, 64)


def _optional_digest(value: Any, label: str) -> str | None:
    return None if value is None else _digest(value, label)


def _id_list(value: Any, label: str) -> list[str]:
    if not isinstance(value, list):
        raise ValueError(f"{label} must be an array")
    result = [_safe_id(item, label) for item in value]
    if len(result) != len(set(result)):
        raise ValueError(f"{label} must be unique")
    return sorted(result)


def _lens_list(value: Any, label: str) -> list[str]:
    result = _id_list(value, label)
    if any(item not in REQUIRED_LENSES for item in result):
        raise ValueError(f"{label} contains an unknown lens")
    return result


def _enum(value: Any, allowed: set[str], label: str) -> str:
    if value not in allowed:
        raise ValueError(f"{label} is unknown")
    return value


def _boolean(value: Any, label: str) -> bool:
    if not isinstance(value, bool):
        raise ValueError(f"{label} must be a boolean")
    return value


def _binding(value: Any, label: str) -> dict[str, str]:
    raw = _exact(
        value,
        {"candidateCommit", "candidateTree", "policyDigest", "evidenceBundleDigest"},
        label,
    )
    return {
        "candidateCommit": _commit(raw["candidateCommit"], f"{label}.candidateCommit"),
        "candidateTree": _commit(raw["candidateTree"], f"{label}.candidateTree"),
        "policyDigest": _digest(raw["policyDigest"], f"{label}.policyDigest"),
        "evidenceBundleDigest": _digest(raw["evidenceBundleDigest"], f"{label}.evidenceBundleDigest"),
    }


def _normalize(value: Any) -> dict[str, Any]:
    root_fields = {
        "kind",
        "implementationOwnerRef",
        "candidate",
        "qualification",
        "policyApproval",
        "issuerDelegation",
        "reviewerEligibility",
        "reviews",
        "riskAcceptance",
        "effectRequest",
    }
    root = _exact(value, root_fields, "packet")
    if root["kind"] != KIND:
        raise ValueError("packet kind is unknown")

    candidate_raw = _exact(
        root["candidate"],
        {
            "commit",
            "tree",
            "policyRef",
            "policyVersion",
            "policyDigest",
            "evidenceBundleDigest",
            "governingContractDigest",
        },
        "candidate",
    )
    candidate = {
        "commit": _commit(candidate_raw["commit"], "candidate.commit"),
        "tree": _commit(candidate_raw["tree"], "candidate.tree"),
        "policyRef": _safe_id(candidate_raw["policyRef"], "candidate.policyRef"),
        "policyVersion": _safe_id(candidate_raw["policyVersion"], "candidate.policyVersion"),
        "policyDigest": _digest(candidate_raw["policyDigest"], "candidate.policyDigest"),
        "evidenceBundleDigest": _digest(candidate_raw["evidenceBundleDigest"], "candidate.evidenceBundleDigest"),
        "governingContractDigest": _digest(candidate_raw["governingContractDigest"], "candidate.governingContractDigest"),
    }

    qualification_raw = _exact(
        root["qualification"],
        {"decision", "pairAdmissionRef", "pairAdmissionDigest", "evidenceRef"},
        "qualification",
    )
    qualification = {
        "decision": _enum(qualification_raw["decision"], QUALIFICATION_DECISIONS, "qualification.decision"),
        "pairAdmissionRef": _optional_id(qualification_raw["pairAdmissionRef"], "qualification.pairAdmissionRef"),
        "pairAdmissionDigest": _optional_digest(qualification_raw["pairAdmissionDigest"], "qualification.pairAdmissionDigest"),
        "evidenceRef": _optional_id(qualification_raw["evidenceRef"], "qualification.evidenceRef"),
    }

    policy_fields = {
        "decision",
        "ownerRef",
        "authorityBasisRef",
        "authorityBasisDigest",
        "trustRootRef",
        "policyRef",
        "policyVersion",
        "policyDigest",
        "permittedIssuerRefs",
        "permittedLenses",
        "redelegationPermitted",
        "scopeRef",
        "freshness",
        "receiptRef",
        "receiptDigest",
    }
    policy_raw = _exact(root["policyApproval"], policy_fields, "policyApproval")
    policy_approval = {
        "decision": _enum(policy_raw["decision"], POLICY_DECISIONS, "policyApproval.decision"),
        "ownerRef": _optional_id(policy_raw["ownerRef"], "policyApproval.ownerRef"),
        "authorityBasisRef": _optional_id(policy_raw["authorityBasisRef"], "policyApproval.authorityBasisRef"),
        "authorityBasisDigest": _optional_digest(policy_raw["authorityBasisDigest"], "policyApproval.authorityBasisDigest"),
        "trustRootRef": _optional_id(policy_raw["trustRootRef"], "policyApproval.trustRootRef"),
        "policyRef": _safe_id(policy_raw["policyRef"], "policyApproval.policyRef"),
        "policyVersion": _safe_id(policy_raw["policyVersion"], "policyApproval.policyVersion"),
        "policyDigest": _digest(policy_raw["policyDigest"], "policyApproval.policyDigest"),
        "permittedIssuerRefs": _id_list(policy_raw["permittedIssuerRefs"], "policyApproval.permittedIssuerRefs"),
        "permittedLenses": _lens_list(policy_raw["permittedLenses"], "policyApproval.permittedLenses"),
        "redelegationPermitted": _boolean(policy_raw["redelegationPermitted"], "policyApproval.redelegationPermitted"),
        "scopeRef": _safe_id(policy_raw["scopeRef"], "policyApproval.scopeRef"),
        "freshness": _enum(policy_raw["freshness"], FRESHNESS, "policyApproval.freshness"),
        "receiptRef": _optional_id(policy_raw["receiptRef"], "policyApproval.receiptRef"),
        "receiptDigest": _optional_digest(policy_raw["receiptDigest"], "policyApproval.receiptDigest"),
    }

    delegation_fields = {
        "status",
        "ownerRef",
        "issuerRef",
        "policyDigest",
        "candidateCommit",
        "scopeRef",
        "lenses",
        "redelegationPermitted",
        "receiptRef",
        "receiptDigest",
    }
    delegation_raw = _exact(root["issuerDelegation"], delegation_fields, "issuerDelegation")
    issuer_delegation = {
        "status": _enum(delegation_raw["status"], DELEGATION_STATES, "issuerDelegation.status"),
        "ownerRef": _optional_id(delegation_raw["ownerRef"], "issuerDelegation.ownerRef"),
        "issuerRef": _optional_id(delegation_raw["issuerRef"], "issuerDelegation.issuerRef"),
        "policyDigest": _optional_digest(delegation_raw["policyDigest"], "issuerDelegation.policyDigest"),
        "candidateCommit": _optional_commit(delegation_raw["candidateCommit"], "issuerDelegation.candidateCommit"),
        "scopeRef": _safe_id(delegation_raw["scopeRef"], "issuerDelegation.scopeRef"),
        "lenses": _lens_list(delegation_raw["lenses"], "issuerDelegation.lenses"),
        "redelegationPermitted": _boolean(delegation_raw["redelegationPermitted"], "issuerDelegation.redelegationPermitted"),
        "receiptRef": _optional_id(delegation_raw["receiptRef"], "issuerDelegation.receiptRef"),
        "receiptDigest": _optional_digest(delegation_raw["receiptDigest"], "issuerDelegation.receiptDigest"),
    }

    eligibility_raw = root["reviewerEligibility"]
    if not isinstance(eligibility_raw, list) or len(eligibility_raw) > 4:
        raise ValueError("reviewerEligibility must be a bounded array")
    eligibility_fields = {
        "lens",
        "reviewerRef",
        "issuerRef",
        "candidateCommit",
        "candidateTree",
        "policyDigest",
        "pairAdmissionDigest",
        "decision",
        "freshness",
        "limitationIds",
        "receiptRef",
        "receiptDigest",
    }
    eligibility = []
    for index, raw_value in enumerate(eligibility_raw):
        raw = _exact(raw_value, eligibility_fields, f"reviewerEligibility[{index}]")
        eligibility.append({
            "lens": _enum(raw["lens"], REQUIRED_LENSES, f"reviewerEligibility[{index}].lens"),
            "reviewerRef": _safe_id(raw["reviewerRef"], f"reviewerEligibility[{index}].reviewerRef"),
            "issuerRef": _safe_id(raw["issuerRef"], f"reviewerEligibility[{index}].issuerRef"),
            "candidateCommit": _commit(raw["candidateCommit"], f"reviewerEligibility[{index}].candidateCommit"),
            "candidateTree": _commit(raw["candidateTree"], f"reviewerEligibility[{index}].candidateTree"),
            "policyDigest": _digest(raw["policyDigest"], f"reviewerEligibility[{index}].policyDigest"),
            "pairAdmissionDigest": _digest(raw["pairAdmissionDigest"], f"reviewerEligibility[{index}].pairAdmissionDigest"),
            "decision": _enum(raw["decision"], ELIGIBILITY_DECISIONS, f"reviewerEligibility[{index}].decision"),
            "freshness": _enum(raw["freshness"], FRESHNESS, f"reviewerEligibility[{index}].freshness"),
            "limitationIds": _id_list(raw["limitationIds"], f"reviewerEligibility[{index}].limitationIds"),
            "receiptRef": _safe_id(raw["receiptRef"], f"reviewerEligibility[{index}].receiptRef"),
            "receiptDigest": _digest(raw["receiptDigest"], f"reviewerEligibility[{index}].receiptDigest"),
        })

    reviews_raw = root["reviews"]
    if not isinstance(reviews_raw, list) or len(reviews_raw) > 4:
        raise ValueError("reviews must be a bounded array")
    review_fields = {
        "lens",
        "reviewerRef",
        "eligibilityReceiptDigest",
        "binding",
        "decision",
        "methodIds",
        "scenarioIds",
        "findingIds",
        "limitationIds",
        "invalidationTriggerIds",
        "receiptRef",
        "receiptDigest",
    }
    reviews = []
    for index, raw_value in enumerate(reviews_raw):
        raw = _exact(raw_value, review_fields, f"reviews[{index}]")
        methods = _id_list(raw["methodIds"], f"reviews[{index}].methodIds")
        scenarios = _id_list(raw["scenarioIds"], f"reviews[{index}].scenarioIds")
        triggers = _id_list(raw["invalidationTriggerIds"], f"reviews[{index}].invalidationTriggerIds")
        if not methods or not scenarios or not triggers:
            raise ValueError("review methods, scenarios and invalidation triggers must be non-empty")
        reviews.append({
            "lens": _enum(raw["lens"], REQUIRED_LENSES, f"reviews[{index}].lens"),
            "reviewerRef": _safe_id(raw["reviewerRef"], f"reviews[{index}].reviewerRef"),
            "eligibilityReceiptDigest": _digest(raw["eligibilityReceiptDigest"], f"reviews[{index}].eligibilityReceiptDigest"),
            "binding": _binding(raw["binding"], f"reviews[{index}].binding"),
            "decision": _enum(raw["decision"], REVIEW_DECISIONS, f"reviews[{index}].decision"),
            "methodIds": methods,
            "scenarioIds": scenarios,
            "findingIds": _id_list(raw["findingIds"], f"reviews[{index}].findingIds"),
            "limitationIds": _id_list(raw["limitationIds"], f"reviews[{index}].limitationIds"),
            "invalidationTriggerIds": triggers,
            "receiptRef": _safe_id(raw["receiptRef"], f"reviews[{index}].receiptRef"),
            "receiptDigest": _digest(raw["receiptDigest"], f"reviews[{index}].receiptDigest"),
        })

    risk_fields = {
        "decision",
        "ownerRef",
        "authorityBasisRef",
        "authorityBasisDigest",
        "binding",
        "retainedLimitationIds",
        "residualRiskIds",
        "permittedEffects",
        "permittedScopeRefs",
        "expiryState",
        "receiptRef",
        "receiptDigest",
    }
    risk_raw = _exact(root["riskAcceptance"], risk_fields, "riskAcceptance")
    permitted_effects = _id_list(risk_raw["permittedEffects"], "riskAcceptance.permittedEffects")
    if any(item not in {"integration", "activation"} for item in permitted_effects):
        raise ValueError("riskAcceptance.permittedEffects contains an unknown effect")
    risk_acceptance = {
        "decision": _enum(risk_raw["decision"], RISK_DECISIONS, "riskAcceptance.decision"),
        "ownerRef": _optional_id(risk_raw["ownerRef"], "riskAcceptance.ownerRef"),
        "authorityBasisRef": _optional_id(risk_raw["authorityBasisRef"], "riskAcceptance.authorityBasisRef"),
        "authorityBasisDigest": _optional_digest(risk_raw["authorityBasisDigest"], "riskAcceptance.authorityBasisDigest"),
        "binding": _binding(risk_raw["binding"], "riskAcceptance.binding"),
        "retainedLimitationIds": _id_list(risk_raw["retainedLimitationIds"], "riskAcceptance.retainedLimitationIds"),
        "residualRiskIds": _id_list(risk_raw["residualRiskIds"], "riskAcceptance.residualRiskIds"),
        "permittedEffects": permitted_effects,
        "permittedScopeRefs": _id_list(risk_raw["permittedScopeRefs"], "riskAcceptance.permittedScopeRefs"),
        "expiryState": _enum(risk_raw["expiryState"], {"current", "expired", "unknown"}, "riskAcceptance.expiryState"),
        "receiptRef": _optional_id(risk_raw["receiptRef"], "riskAcceptance.receiptRef"),
        "receiptDigest": _optional_digest(risk_raw["receiptDigest"], "riskAcceptance.receiptDigest"),
    }

    effect_fields = {
        "kind",
        "ownerRef",
        "scopeRef",
        "targetRef",
        "expectedTargetCommit",
        "planRef",
        "planDigest",
        "capabilityEvidenceRef",
        "capabilityEvidenceDigest",
        "preStateObservationRef",
        "preStateObservationDigest",
        "rollbackPlanRef",
        "rollbackPlanDigest",
    }
    effect_raw = _exact(root["effectRequest"], effect_fields, "effectRequest")
    effect_request = {
        "kind": _enum(effect_raw["kind"], EFFECT_KINDS, "effectRequest.kind"),
        "ownerRef": _optional_id(effect_raw["ownerRef"], "effectRequest.ownerRef"),
        "scopeRef": _safe_id(effect_raw["scopeRef"], "effectRequest.scopeRef"),
        "targetRef": _optional_id(effect_raw["targetRef"], "effectRequest.targetRef"),
        "expectedTargetCommit": _optional_commit(effect_raw["expectedTargetCommit"], "effectRequest.expectedTargetCommit"),
        "planRef": _optional_id(effect_raw["planRef"], "effectRequest.planRef"),
        "planDigest": _optional_digest(effect_raw["planDigest"], "effectRequest.planDigest"),
        "capabilityEvidenceRef": _optional_id(effect_raw["capabilityEvidenceRef"], "effectRequest.capabilityEvidenceRef"),
        "capabilityEvidenceDigest": _optional_digest(effect_raw["capabilityEvidenceDigest"], "effectRequest.capabilityEvidenceDigest"),
        "preStateObservationRef": _optional_id(effect_raw["preStateObservationRef"], "effectRequest.preStateObservationRef"),
        "preStateObservationDigest": _optional_digest(effect_raw["preStateObservationDigest"], "effectRequest.preStateObservationDigest"),
        "rollbackPlanRef": _optional_id(effect_raw["rollbackPlanRef"], "effectRequest.rollbackPlanRef"),
        "rollbackPlanDigest": _optional_digest(effect_raw["rollbackPlanDigest"], "effectRequest.rollbackPlanDigest"),
    }

    return {
        "implementationOwnerRef": _safe_id(root["implementationOwnerRef"], "implementationOwnerRef"),
        "candidate": candidate,
        "qualification": qualification,
        "policyApproval": policy_approval,
        "issuerDelegation": issuer_delegation,
        "reviewerEligibility": eligibility,
        "reviews": reviews,
        "riskAcceptance": risk_acceptance,
        "effectRequest": effect_request,
    }


def _binding_matches(candidate: dict[str, str], binding: dict[str, str]) -> bool:
    return binding == {
        "candidateCommit": candidate["commit"],
        "candidateTree": candidate["tree"],
        "policyDigest": candidate["policyDigest"],
        "evidenceBundleDigest": candidate["evidenceBundleDigest"],
    }


def evaluate(value: Any) -> dict[str, Any]:
    try:
        packet = _normalize(value)
    except (KeyError, TypeError, ValueError):
        return _closed_report()

    findings: set[str] = set()
    candidate = packet["candidate"]
    implementation_owner = packet["implementationOwnerRef"]
    qualification = packet["qualification"]
    policy = packet["policyApproval"]
    delegation = packet["issuerDelegation"]

    qualification_ready = (
        qualification["decision"] == "ready_for_eligibility_issuance"
        and qualification["pairAdmissionRef"] is not None
        and qualification["pairAdmissionDigest"] is not None
        and qualification["evidenceRef"] is not None
    )
    if not qualification_ready:
        findings.add("reviewer_qualification_not_ready")

    if (
        policy["policyRef"] != candidate["policyRef"]
        or policy["policyVersion"] != candidate["policyVersion"]
        or policy["policyDigest"] != candidate["policyDigest"]
    ):
        findings.add("policy_approval_candidate_mismatch")
    if policy["ownerRef"] == implementation_owner:
        findings.add("policy_owner_is_implementation_owner")
    policy_receipt_complete = all(
        policy[field] is not None
        for field in (
            "ownerRef",
            "authorityBasisRef",
            "authorityBasisDigest",
            "trustRootRef",
            "receiptRef",
            "receiptDigest",
        )
    )
    policy_approved = (
        policy["decision"] == "approved"
        and policy["freshness"] == "current"
        and policy_receipt_complete
        and bool(policy["permittedIssuerRefs"])
        and REQUIRED_LENSES <= set(policy["permittedLenses"])
        and "policy_approval_candidate_mismatch" not in findings
        and "policy_owner_is_implementation_owner" not in findings
    )
    if not policy_approved:
        findings.add("external_policy_owner_approval_missing_or_invalid")

    delegation_receipt_complete = all(
        delegation[field] is not None
        for field in ("ownerRef", "issuerRef", "policyDigest", "candidateCommit", "receiptRef", "receiptDigest")
    )
    if delegation["ownerRef"] != policy["ownerRef"]:
        findings.add("delegation_owner_mismatch")
    if delegation["issuerRef"] not in policy["permittedIssuerRefs"]:
        findings.add("delegated_issuer_outside_policy")
    if delegation["policyDigest"] != candidate["policyDigest"]:
        findings.add("delegation_policy_mismatch")
    if delegation["candidateCommit"] != candidate["commit"]:
        findings.add("delegation_candidate_mismatch")
    if delegation["scopeRef"] != policy["scopeRef"]:
        findings.add("delegation_scope_widened_or_changed")
    if not set(delegation["lenses"]) <= set(policy["permittedLenses"]):
        findings.add("delegation_lens_widened")
    if not REQUIRED_LENSES <= set(delegation["lenses"]):
        findings.add("delegation_required_lenses_missing")
    if delegation["redelegationPermitted"] and not policy["redelegationPermitted"]:
        findings.add("delegation_redelegation_widened")
    if delegation["ownerRef"] is not None and delegation["ownerRef"] == delegation["issuerRef"]:
        findings.add("delegation_not_separated")
    if delegation["issuerRef"] == implementation_owner:
        findings.add("issuer_is_implementation_owner")
    delegation_gap_codes = {
        "delegation_owner_mismatch",
        "delegated_issuer_outside_policy",
        "delegation_policy_mismatch",
        "delegation_candidate_mismatch",
        "delegation_scope_widened_or_changed",
        "delegation_lens_widened",
        "delegation_required_lenses_missing",
        "delegation_redelegation_widened",
        "delegation_not_separated",
        "issuer_is_implementation_owner",
    }
    delegation_current = (
        policy_approved
        and delegation["status"] == "current"
        and delegation_receipt_complete
        and not bool(findings & delegation_gap_codes)
    )
    if not delegation_current:
        findings.add("owner_issuer_delegation_missing_or_invalid")

    eligibility_by_lens: dict[str, list[dict[str, Any]]] = {lens: [] for lens in REQUIRED_LENSES}
    eligibility_limitations: set[str] = set()
    for item in packet["reviewerEligibility"]:
        eligibility_by_lens[item["lens"]].append(item)
        eligibility_limitations.update(item["limitationIds"])
        if item["issuerRef"] != delegation["issuerRef"]:
            findings.add("eligibility_issuer_mismatch")
        if (
            item["candidateCommit"] != candidate["commit"]
            or item["candidateTree"] != candidate["tree"]
            or item["policyDigest"] != candidate["policyDigest"]
            or item["pairAdmissionDigest"] != qualification["pairAdmissionDigest"]
        ):
            findings.add("eligibility_candidate_or_pair_mismatch")
        if item["reviewerRef"] in {implementation_owner, delegation["issuerRef"]}:
            findings.add("eligibility_role_conflict")
        if item["freshness"] != "current" or item["decision"] not in {"eligible", "eligible_with_limitations"}:
            findings.add("eligibility_pending_stale_or_rejected")
        if item["decision"] == "eligible_with_limitations" and not item["limitationIds"]:
            findings.add("eligibility_limitation_missing")
    if any(len(items) != 1 for items in eligibility_by_lens.values()):
        findings.add("eligibility_required_lenses_incomplete")
    selected_eligibility = {
        lens: items[0] for lens, items in eligibility_by_lens.items() if len(items) == 1
    }
    reviewer_refs = sorted(item["reviewerRef"] for item in selected_eligibility.values())
    if len(reviewer_refs) != len(set(reviewer_refs)):
        findings.add("reviewers_not_distinct")
    eligibility_gap_codes = {
        "eligibility_issuer_mismatch",
        "eligibility_candidate_or_pair_mismatch",
        "eligibility_role_conflict",
        "eligibility_pending_stale_or_rejected",
        "eligibility_limitation_missing",
        "eligibility_required_lenses_incomplete",
        "reviewers_not_distinct",
    }
    eligibility_complete = (
        delegation_current
        and len(selected_eligibility) == 2
        and not bool(findings & eligibility_gap_codes)
    )

    reviews_by_lens: dict[str, list[dict[str, Any]]] = {lens: [] for lens in REQUIRED_LENSES}
    review_limitations: set[str] = set()
    review_rejected = False
    for item in packet["reviews"]:
        reviews_by_lens[item["lens"]].append(item)
        review_limitations.update(item["limitationIds"])
        eligibility = selected_eligibility.get(item["lens"])
        if (
            eligibility is None
            or item["reviewerRef"] != eligibility["reviewerRef"]
            or item["eligibilityReceiptDigest"] != eligibility["receiptDigest"]
        ):
            findings.add("review_eligibility_binding_mismatch")
        if not _binding_matches(candidate, item["binding"]):
            findings.add("review_candidate_mismatch")
        if item["decision"] in {"revise", "rejected"}:
            findings.add("independent_review_rejected")
            review_rejected = True
        elif item["decision"] == "pending":
            findings.add("independent_review_pending")
        if item["decision"] == "accepted_with_limitations" and not item["limitationIds"]:
            findings.add("review_limitation_missing")
    if any(len(items) != 1 for items in reviews_by_lens.values()):
        findings.add("independent_review_required_lenses_incomplete")
    review_gap_codes = {
        "review_eligibility_binding_mismatch",
        "review_candidate_mismatch",
        "independent_review_pending",
        "review_limitation_missing",
        "independent_review_required_lenses_incomplete",
    }
    review_complete = (
        eligibility_complete
        and not review_rejected
        and not bool(findings & review_gap_codes)
    )

    risk = packet["riskAcceptance"]
    if not _binding_matches(candidate, risk["binding"]):
        findings.add("risk_acceptance_candidate_mismatch")
    excluded_risk_owners = {implementation_owner, *reviewer_refs}
    if delegation["issuerRef"] is not None:
        excluded_risk_owners.add(delegation["issuerRef"])
    if risk["ownerRef"] in excluded_risk_owners:
        findings.add("risk_acceptance_role_conflict")
    required_limitations = eligibility_limitations | review_limitations
    if not required_limitations <= set(risk["retainedLimitationIds"]):
        findings.add("risk_acceptance_dropped_limitations")
    risk_receipt_complete = all(
        risk[field] is not None
        for field in ("ownerRef", "authorityBasisRef", "authorityBasisDigest", "receiptRef", "receiptDigest")
    )
    risk_gap_codes = {
        "risk_acceptance_candidate_mismatch",
        "risk_acceptance_role_conflict",
        "risk_acceptance_dropped_limitations",
    }
    risk_accepted = (
        review_complete
        and risk["decision"] == "accepted"
        and risk["expiryState"] == "current"
        and risk_receipt_complete
        and not bool(findings & risk_gap_codes)
    )
    if not risk_accepted:
        findings.add("governance_risk_acceptance_missing_or_invalid")

    effect = packet["effectRequest"]
    effect_ready = False
    effect_authorized = True
    if effect["kind"] != "none":
        if effect["kind"] not in risk["permittedEffects"] or effect["scopeRef"] not in risk["permittedScopeRefs"]:
            findings.add("requested_effect_outside_risk_envelope")
            effect_authorized = False
        excluded_effect_owners = {implementation_owner, *reviewer_refs}
        if delegation["issuerRef"] is not None:
            excluded_effect_owners.add(delegation["issuerRef"])
        if effect["ownerRef"] in excluded_effect_owners:
            findings.add("effect_owner_role_conflict")
            effect_authorized = False
        common_ready = all(
            effect[field] is not None for field in ("ownerRef", "targetRef", "planRef", "planDigest")
        )
        if effect["kind"] == "integration":
            effect_ready = common_ready and effect["expectedTargetCommit"] is not None
            if not effect_ready:
                findings.add("integration_admission_evidence_incomplete")
        else:
            activation_fields = (
                "capabilityEvidenceRef",
                "capabilityEvidenceDigest",
                "preStateObservationRef",
                "preStateObservationDigest",
                "rollbackPlanRef",
                "rollbackPlanDigest",
            )
            effect_ready = common_ready and all(effect[field] is not None for field in activation_fields)
            if not effect_ready:
                findings.add("activation_admission_evidence_incomplete")
    else:
        effect_ready = True

    if not qualification_ready:
        decision = "require_reviewer_qualification"
    elif not policy_approved:
        decision = "require_external_policy_owner_approval"
    elif not delegation_current:
        decision = "require_owner_issuer_delegation"
    elif not eligibility_complete:
        decision = "require_reviewer_eligibility"
    elif review_rejected:
        decision = "revise_candidate"
    elif not review_complete:
        decision = "require_independent_review_acceptance"
    elif not risk_accepted:
        decision = "require_governance_risk_acceptance"
    elif not effect_authorized:
        decision = "effect_not_authorized"
    elif not effect_ready:
        decision = (
            "require_integration_admission_evidence"
            if effect["kind"] == "integration"
            else "require_activation_admission_evidence"
        )
    elif effect["kind"] == "integration":
        decision = "ready_for_integration_decision"
    elif effect["kind"] == "activation":
        decision = "ready_for_activation_decision"
    else:
        decision = "authority_chain_ready"

    return {
        "valid": True,
        "decision": decision,
        "findingCodes": sorted(findings),
        "qualification": {"ready": qualification_ready},
        "policyApproval": {"approved": policy_approved, "ownerRef": policy["ownerRef"]},
        "issuerDelegation": {"current": delegation_current, "issuerRef": delegation["issuerRef"]},
        "reviewerEligibility": {"complete": eligibility_complete, "reviewerRefs": reviewer_refs},
        "independentReview": {"complete": review_complete, "rejected": review_rejected},
        "riskAcceptance": {"accepted": risk_accepted, "ownerRef": risk["ownerRef"]},
        "effectAdmission": {"kind": effect["kind"], "ready": effect_ready and effect_authorized and risk_accepted},
        "authorityEffect": "none",
        "acceptedAsEvidence": False,
    }
