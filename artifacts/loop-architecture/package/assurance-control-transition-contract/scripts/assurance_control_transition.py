#!/usr/bin/env python3
"""Pure assurance and control-transition packet evaluator."""

from __future__ import annotations

from typing import Any


KIND_V1 = "assurance-control-transition/v1"
KIND_V2 = "assurance-control-transition/v2"
KINDS = {KIND_V1, KIND_V2}
REQUIRED_LENSES = {"safety", "architecture"}
ENFORCEMENT_ORDER = {
    "report_only": 0,
    "warning": 1,
    "strict_local_gate": 2,
    "hard_workflow_gate": 3,
}
EXPOSURE_ORDER = {
    "synthetic": 0,
    "historical_replay": 1,
    "shadow": 2,
    "canary": 3,
    "full": 4,
}
FAILURE_MODES = {"fail_open", "defer_to_human", "fail_closed"}
ELIGIBILITY_DECISIONS = {"eligible", "eligible_with_limitations", "ineligible", "pending"}
REVIEW_DECISIONS = {"accepted", "accepted_with_limitations", "revise", "rejected", "pending"}
KNOWLEDGE_DECISIONS = {"accepted", "accepted_with_limitations", "revise", "quarantine", "pending"}
GOVERNANCE_DECISIONS = {"pending", "accepted", "rejected", "expired"}
ACTIVATION_STATES = {"not_selected", "requested", "installed", "observed", "rolled_back"}
CORRELATION_VALUES = {"distinct", "shared", "unknown", "not_applicable"}
DISQUALIFIER_CODES = {
    "candidate_author",
    "candidate_mutator",
    "implementation_owner",
    "self_eligibility",
    "unresolved_conflict_of_interest",
    "stale_candidate",
    "stale_policy",
    "unknown_material_correlation",
    "missing_competence",
    "missing_authority_source",
}


def _closed_report() -> dict[str, Any]:
    return {
        "valid": False,
        "decision": "invalid_assurance_packet",
        "findingCodes": ["invalid_assurance_packet"],
        "knowledgeVerification": {"complete": False, "verifierRef": None},
        "independentReview": {
            "complete": False,
            "eligibleLenses": [],
            "reviewerRefs": [],
            "disclosedCorrelationCount": 0,
        },
        "governance": {"accepted": False, "envelopePermitsRequested": False},
        "activation": {"state": "unknown", "converged": False},
        "authorityEffect": "none",
        "acceptedAsEvidence": False,
    }


def _exact_fields(value: Any, expected: set[str], label: str) -> dict[str, Any]:
    if not isinstance(value, dict) or set(value) != expected:
        raise ValueError(f"{label} fields mismatch")
    return value


def _safe_id(value: Any, label: str) -> str:
    if not isinstance(value, str) or not value or len(value) > 256:
        raise ValueError(f"{label} must be a bounded id")
    allowed = set("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789._:/@#-")
    if not value[0].isalnum() or any(char not in allowed for char in value):
        raise ValueError(f"{label} contains unsafe characters")
    return value


def _hex(value: Any, label: str, minimum: int, maximum: int) -> str:
    if (
        not isinstance(value, str)
        or len(value) < minimum
        or len(value) > maximum
        or any(char not in "0123456789abcdef" for char in value)
    ):
        raise ValueError(f"{label} must be lowercase hexadecimal")
    return value


def _digest(value: Any, label: str) -> str:
    return _hex(value, label, 64, 64)


def _commit(value: Any, label: str) -> str:
    return _hex(value, label, 40, 64)


def _id_set(value: Any, label: str, *, nonempty: bool = False) -> list[str]:
    if not isinstance(value, list) or (nonempty and not value):
        raise ValueError(f"{label} must be an id array")
    normalized = [_safe_id(item, label) for item in value]
    if len(normalized) != len(set(normalized)):
        raise ValueError(f"{label} must be unique")
    return sorted(normalized)


def _binding(value: Any, label: str) -> dict[str, str]:
    raw = _exact_fields(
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


def _profile(value: Any, label: str) -> dict[str, str]:
    raw = _exact_fields(value, {"enforcement", "exposure", "failureMode", "scopeRef"}, label)
    if raw["enforcement"] not in ENFORCEMENT_ORDER:
        raise ValueError(f"{label}.enforcement is unknown")
    if raw["exposure"] not in EXPOSURE_ORDER:
        raise ValueError(f"{label}.exposure is unknown")
    if raw["failureMode"] not in FAILURE_MODES:
        raise ValueError(f"{label}.failureMode is unknown")
    return {
        "enforcement": raw["enforcement"],
        "exposure": raw["exposure"],
        "failureMode": raw["failureMode"],
        "scopeRef": _safe_id(raw["scopeRef"], f"{label}.scopeRef"),
    }


def _optional_profile(value: Any, label: str) -> dict[str, str] | None:
    return None if value is None else _profile(value, label)


def _optional_id(value: Any, label: str) -> str | None:
    return None if value is None else _safe_id(value, label)


def _binding_matches(candidate: dict[str, str], binding: dict[str, str]) -> bool:
    return binding == {
        "candidateCommit": candidate["commit"],
        "candidateTree": candidate["tree"],
        "policyDigest": candidate["policyDigest"],
        "evidenceBundleDigest": candidate["evidenceBundleDigest"],
    }


def _normalize_packet(value: Any) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError("packet must be an object")
    kind = value.get("kind")
    if kind not in KINDS:
        raise ValueError("packet kind is unknown")
    root_fields = {
        "kind",
        "implementationOwnerRef",
        "candidate",
        "requestedProfile",
        "reviewerEligibility",
        "reviews",
        "governance",
        "activation",
    }
    if kind == KIND_V2:
        root_fields.add("knowledgeVerification")
    root = _exact_fields(value, root_fields, "packet")

    candidate_raw = _exact_fields(
        root["candidate"],
        {
            "commit",
            "tree",
            "policyDigest",
            "evidenceBundleDigest",
            "governingContractDigest",
            "algorithmRevision",
            "adapterRevision",
        },
        "candidate",
    )
    candidate = {
        "commit": _commit(candidate_raw["commit"], "candidate.commit"),
        "tree": _commit(candidate_raw["tree"], "candidate.tree"),
        "policyDigest": _digest(candidate_raw["policyDigest"], "candidate.policyDigest"),
        "evidenceBundleDigest": _digest(candidate_raw["evidenceBundleDigest"], "candidate.evidenceBundleDigest"),
        "governingContractDigest": _digest(candidate_raw["governingContractDigest"], "candidate.governingContractDigest"),
        "algorithmRevision": _safe_id(candidate_raw["algorithmRevision"], "candidate.algorithmRevision"),
        "adapterRevision": _safe_id(candidate_raw["adapterRevision"], "candidate.adapterRevision"),
    }

    knowledge_verification = None
    if kind == KIND_V2:
        knowledge_fields = {
            "verificationId",
            "knowledgeId",
            "authorRef",
            "verifierRef",
            "binding",
            "contentDigest",
            "sourceSetDigest",
            "verificationPolicyDigest",
            "decision",
            "relationshipEvidence",
            "correlations",
            "verifiedClaimIds",
            "verifiedSourceRefs",
            "qualificationEvidenceRefs",
            "limitationIds",
            "invalidationTriggerIds",
            "evidenceRef",
        }
        raw = _exact_fields(root["knowledgeVerification"], knowledge_fields, "knowledgeVerification")
        if raw["decision"] not in KNOWLEDGE_DECISIONS:
            raise ValueError("knowledge verification decision is unknown")
        relation_fields = {
            "authorship",
            "candidateMutation",
            "organizationalRelation",
            "authorityRelation",
            "conflictOfInterest",
            "incentiveRelation",
        }
        relation_values = {
            "authorship": {"none", "contributor", "unknown"},
            "candidateMutation": {"none", "mutator", "unknown"},
            "organizationalRelation": {"separate", "same_reporting_line", "unknown", "not_applicable"},
            "authorityRelation": {"separate", "shared", "unknown"},
            "conflictOfInterest": {"clear", "disclosed", "unknown"},
            "incentiveRelation": {"separate", "shared", "unknown", "not_applicable"},
        }
        relations_raw = _exact_fields(raw["relationshipEvidence"], relation_fields, "knowledgeVerification.relationshipEvidence")
        relations: dict[str, str] = {}
        for field, allowed in relation_values.items():
            if relations_raw[field] not in allowed:
                raise ValueError("knowledge verification relationship value is unknown")
            relations[field] = relations_raw[field]
        correlation_fields = {"model", "prompt", "sources", "harness", "dataset"}
        correlations_raw = _exact_fields(raw["correlations"], correlation_fields, "knowledgeVerification.correlations")
        correlations: dict[str, str] = {}
        for field in sorted(correlation_fields):
            if correlations_raw[field] not in CORRELATION_VALUES:
                raise ValueError("knowledge verification correlation is unknown")
            correlations[field] = correlations_raw[field]
        knowledge_verification = {
            "verificationId": _safe_id(raw["verificationId"], "knowledgeVerification.verificationId"),
            "knowledgeId": _safe_id(raw["knowledgeId"], "knowledgeVerification.knowledgeId"),
            "authorRef": _safe_id(raw["authorRef"], "knowledgeVerification.authorRef"),
            "verifierRef": _safe_id(raw["verifierRef"], "knowledgeVerification.verifierRef"),
            "binding": _binding(raw["binding"], "knowledgeVerification.binding"),
            "contentDigest": _digest(raw["contentDigest"], "knowledgeVerification.contentDigest"),
            "sourceSetDigest": _digest(raw["sourceSetDigest"], "knowledgeVerification.sourceSetDigest"),
            "verificationPolicyDigest": _digest(raw["verificationPolicyDigest"], "knowledgeVerification.verificationPolicyDigest"),
            "decision": raw["decision"],
            "relationshipEvidence": relations,
            "correlations": correlations,
            "verifiedClaimIds": _id_set(raw["verifiedClaimIds"], "knowledgeVerification.verifiedClaimIds", nonempty=True),
            "verifiedSourceRefs": _id_set(raw["verifiedSourceRefs"], "knowledgeVerification.verifiedSourceRefs", nonempty=True),
            "qualificationEvidenceRefs": _id_set(raw["qualificationEvidenceRefs"], "knowledgeVerification.qualificationEvidenceRefs", nonempty=True),
            "limitationIds": _id_set(raw["limitationIds"], "knowledgeVerification.limitationIds"),
            "invalidationTriggerIds": _id_set(raw["invalidationTriggerIds"], "knowledgeVerification.invalidationTriggerIds", nonempty=True),
            "evidenceRef": _safe_id(raw["evidenceRef"], "knowledgeVerification.evidenceRef"),
        }

    eligibility_items = root["reviewerEligibility"]
    if not isinstance(eligibility_items, list):
        raise ValueError("reviewerEligibility must be an array")
    eligibility: list[dict[str, Any]] = []
    eligibility_ids: set[str] = set()
    eligibility_fields = {
        "eligibilityId",
        "reviewerRef",
        "issuerRef",
        "authoritySourceRef",
        "authorityStatus",
        "lens",
        "binding",
        "decision",
        "disqualifierCodes",
        "relationshipEvidence",
        "correlations",
        "competenceEvidenceRefs",
        "limitationIds",
        "recusalTriggerIds",
        "evidenceRef",
    }
    relation_fields = {
        "authorship",
        "candidateMutation",
        "organizationalRelation",
        "authorityRelation",
        "conflictOfInterest",
        "incentiveRelation",
    }
    relation_values = {
        "authorship": {"none", "contributor", "unknown"},
        "candidateMutation": {"none", "mutator", "unknown"},
        "organizationalRelation": {"separate", "same_reporting_line", "unknown", "not_applicable"},
        "authorityRelation": {"separate", "shared", "unknown"},
        "conflictOfInterest": {"clear", "disclosed", "unknown"},
        "incentiveRelation": {"separate", "shared", "unknown", "not_applicable"},
    }
    correlation_fields = {"model", "prompt", "sources", "harness", "dataset"}
    for index, raw_value in enumerate(eligibility_items):
        raw = _exact_fields(raw_value, eligibility_fields, f"reviewerEligibility[{index}]")
        eligibility_id = _safe_id(raw["eligibilityId"], f"reviewerEligibility[{index}].eligibilityId")
        if eligibility_id in eligibility_ids:
            raise ValueError("duplicate eligibility id")
        eligibility_ids.add(eligibility_id)
        if raw["lens"] not in {"safety", "architecture", "operations", "privacy_security"}:
            raise ValueError("eligibility lens is unknown")
        if raw["authorityStatus"] not in {"current", "stale", "unknown"}:
            raise ValueError("eligibility authority status is unknown")
        if raw["decision"] not in ELIGIBILITY_DECISIONS:
            raise ValueError("eligibility decision is unknown")
        disqualifiers = _id_set(raw["disqualifierCodes"], f"reviewerEligibility[{index}].disqualifierCodes")
        if any(item not in DISQUALIFIER_CODES for item in disqualifiers):
            raise ValueError("eligibility disqualifier is unknown")
        relations_raw = _exact_fields(raw["relationshipEvidence"], relation_fields, f"reviewerEligibility[{index}].relationshipEvidence")
        relations: dict[str, str] = {}
        for field, allowed in relation_values.items():
            if relations_raw[field] not in allowed:
                raise ValueError("eligibility relationship value is unknown")
            relations[field] = relations_raw[field]
        correlations_raw = _exact_fields(raw["correlations"], correlation_fields, f"reviewerEligibility[{index}].correlations")
        correlations: dict[str, str] = {}
        for field in sorted(correlation_fields):
            if correlations_raw[field] not in CORRELATION_VALUES:
                raise ValueError("eligibility correlation is unknown")
            correlations[field] = correlations_raw[field]
        eligibility.append(
            {
                "eligibilityId": eligibility_id,
                "reviewerRef": _safe_id(raw["reviewerRef"], f"reviewerEligibility[{index}].reviewerRef"),
                "issuerRef": _safe_id(raw["issuerRef"], f"reviewerEligibility[{index}].issuerRef"),
                "authoritySourceRef": _safe_id(raw["authoritySourceRef"], f"reviewerEligibility[{index}].authoritySourceRef"),
                "authorityStatus": raw["authorityStatus"],
                "lens": raw["lens"],
                "binding": _binding(raw["binding"], f"reviewerEligibility[{index}].binding"),
                "decision": raw["decision"],
                "disqualifierCodes": disqualifiers,
                "relationshipEvidence": relations,
                "correlations": correlations,
                "competenceEvidenceRefs": _id_set(raw["competenceEvidenceRefs"], f"reviewerEligibility[{index}].competenceEvidenceRefs", nonempty=True),
                "limitationIds": _id_set(raw["limitationIds"], f"reviewerEligibility[{index}].limitationIds"),
                "recusalTriggerIds": _id_set(raw["recusalTriggerIds"], f"reviewerEligibility[{index}].recusalTriggerIds", nonempty=True),
                "evidenceRef": _safe_id(raw["evidenceRef"], f"reviewerEligibility[{index}].evidenceRef"),
            }
        )

    review_items = root["reviews"]
    if not isinstance(review_items, list):
        raise ValueError("reviews must be an array")
    reviews: list[dict[str, Any]] = []
    review_ids: set[str] = set()
    review_fields = {
        "reviewId",
        "eligibilityId",
        "reviewerRef",
        "lens",
        "binding",
        "decision",
        "findingIds",
        "limitationIds",
        "invalidationTriggerIds",
        "evidenceRef",
    }
    for index, raw_value in enumerate(review_items):
        raw = _exact_fields(raw_value, review_fields, f"reviews[{index}]")
        review_id = _safe_id(raw["reviewId"], f"reviews[{index}].reviewId")
        if review_id in review_ids:
            raise ValueError("duplicate review id")
        review_ids.add(review_id)
        if raw["lens"] not in {"safety", "architecture", "operations", "privacy_security"}:
            raise ValueError("review lens is unknown")
        if raw["decision"] not in REVIEW_DECISIONS:
            raise ValueError("review decision is unknown")
        reviews.append(
            {
                "reviewId": review_id,
                "eligibilityId": _safe_id(raw["eligibilityId"], f"reviews[{index}].eligibilityId"),
                "reviewerRef": _safe_id(raw["reviewerRef"], f"reviews[{index}].reviewerRef"),
                "lens": raw["lens"],
                "binding": _binding(raw["binding"], f"reviews[{index}].binding"),
                "decision": raw["decision"],
                "findingIds": _id_set(raw["findingIds"], f"reviews[{index}].findingIds"),
                "limitationIds": _id_set(raw["limitationIds"], f"reviews[{index}].limitationIds"),
                "invalidationTriggerIds": _id_set(raw["invalidationTriggerIds"], f"reviews[{index}].invalidationTriggerIds", nonempty=True),
                "evidenceRef": _safe_id(raw["evidenceRef"], f"reviews[{index}].evidenceRef"),
            }
        )

    governance_raw = _exact_fields(
        root["governance"],
        {
            "decision",
            "ownerRef",
            "authoritySourceRef",
            "authorityStatus",
            "binding",
            "permittedEnvelope",
            "retainedLimitationIds",
            "residualRiskIds",
            "rollbackTriggerIds",
            "reviewTriggerIds",
            "expiryState",
            "evidenceRef",
        },
        "governance",
    )
    if governance_raw["decision"] not in GOVERNANCE_DECISIONS:
        raise ValueError("governance decision is unknown")
    if governance_raw["authorityStatus"] not in {"current", "stale", "unknown"}:
        raise ValueError("governance authority status is unknown")
    if governance_raw["expiryState"] not in {"current", "expired", "unknown"}:
        raise ValueError("governance expiry state is unknown")
    envelope_raw = governance_raw["permittedEnvelope"]
    envelope = None
    if envelope_raw is not None:
        raw = _exact_fields(envelope_raw, {"maximumEnforcement", "maximumExposure", "permittedFailureModes", "scopeRef"}, "governance.permittedEnvelope")
        if raw["maximumEnforcement"] not in ENFORCEMENT_ORDER or raw["maximumExposure"] not in EXPOSURE_ORDER:
            raise ValueError("governance envelope is unknown")
        failure_modes = _id_set(raw["permittedFailureModes"], "governance.permittedEnvelope.permittedFailureModes", nonempty=True)
        if any(item not in FAILURE_MODES for item in failure_modes):
            raise ValueError("governance failure mode is unknown")
        envelope = {
            "maximumEnforcement": raw["maximumEnforcement"],
            "maximumExposure": raw["maximumExposure"],
            "permittedFailureModes": failure_modes,
            "scopeRef": _safe_id(raw["scopeRef"], "governance.permittedEnvelope.scopeRef"),
        }
    governance = {
        "decision": governance_raw["decision"],
        "ownerRef": _safe_id(governance_raw["ownerRef"], "governance.ownerRef"),
        "authoritySourceRef": _safe_id(governance_raw["authoritySourceRef"], "governance.authoritySourceRef"),
        "authorityStatus": governance_raw["authorityStatus"],
        "binding": _binding(governance_raw["binding"], "governance.binding"),
        "permittedEnvelope": envelope,
        "retainedLimitationIds": _id_set(governance_raw["retainedLimitationIds"], "governance.retainedLimitationIds"),
        "residualRiskIds": _id_set(governance_raw["residualRiskIds"], "governance.residualRiskIds"),
        "rollbackTriggerIds": _id_set(governance_raw["rollbackTriggerIds"], "governance.rollbackTriggerIds", nonempty=True),
        "reviewTriggerIds": _id_set(governance_raw["reviewTriggerIds"], "governance.reviewTriggerIds", nonempty=True),
        "expiryState": governance_raw["expiryState"],
        "evidenceRef": _safe_id(governance_raw["evidenceRef"], "governance.evidenceRef"),
    }

    activation_fields = {
            "state",
            "operatorRef",
            "governanceDecisionRef",
            "binding",
            "desiredProfile",
            "installedProfile",
            "observedProfile",
            "adapterRevision",
            "convergence",
            "rollbackPlanRef",
            "observationRef",
    }
    if kind == KIND_V2:
        activation_fields.update(
            {
                "planRef",
                "observerRef",
                "adapterCapabilityEvidenceRef",
                "installationReceiptRef",
                "observationFreshness",
            }
        )
    activation_raw = _exact_fields(root["activation"], activation_fields, "activation")
    if activation_raw["state"] not in ACTIVATION_STATES:
        raise ValueError("activation state is unknown")
    if activation_raw["convergence"] not in {"not_applicable", "unknown", "converged", "diverged"}:
        raise ValueError("activation convergence is unknown")
    observation_freshness = activation_raw.get("observationFreshness", "not_applicable")
    if observation_freshness not in {"not_applicable", "current", "stale", "unknown"}:
        raise ValueError("activation observation freshness is unknown")
    activation = {
        "state": activation_raw["state"],
        "operatorRef": _optional_id(activation_raw["operatorRef"], "activation.operatorRef"),
        "governanceDecisionRef": _optional_id(activation_raw["governanceDecisionRef"], "activation.governanceDecisionRef"),
        "binding": _binding(activation_raw["binding"], "activation.binding"),
        "desiredProfile": _optional_profile(activation_raw["desiredProfile"], "activation.desiredProfile"),
        "installedProfile": _optional_profile(activation_raw["installedProfile"], "activation.installedProfile"),
        "observedProfile": _optional_profile(activation_raw["observedProfile"], "activation.observedProfile"),
        "adapterRevision": _optional_id(activation_raw["adapterRevision"], "activation.adapterRevision"),
        "convergence": activation_raw["convergence"],
        "rollbackPlanRef": _optional_id(activation_raw["rollbackPlanRef"], "activation.rollbackPlanRef"),
        "observationRef": _optional_id(activation_raw["observationRef"], "activation.observationRef"),
        "planRef": _optional_id(activation_raw.get("planRef"), "activation.planRef"),
        "observerRef": _optional_id(activation_raw.get("observerRef"), "activation.observerRef"),
        "adapterCapabilityEvidenceRef": _optional_id(
            activation_raw.get("adapterCapabilityEvidenceRef"),
            "activation.adapterCapabilityEvidenceRef",
        ),
        "installationReceiptRef": _optional_id(
            activation_raw.get("installationReceiptRef"),
            "activation.installationReceiptRef",
        ),
        "observationFreshness": observation_freshness,
    }
    return {
        "kind": kind,
        "implementationOwnerRef": _safe_id(root["implementationOwnerRef"], "implementationOwnerRef"),
        "candidate": candidate,
        "knowledgeVerification": knowledge_verification,
        "requestedProfile": _profile(root["requestedProfile"], "requestedProfile"),
        "reviewerEligibility": sorted(eligibility, key=lambda item: (item["lens"], item["reviewerRef"])),
        "reviews": sorted(reviews, key=lambda item: (item["lens"], item["reviewerRef"])),
        "governance": governance,
        "activation": activation,
    }


def _profile_permitted(profile: dict[str, str], envelope: dict[str, Any] | None) -> bool:
    if envelope is None:
        return False
    return (
        ENFORCEMENT_ORDER[profile["enforcement"]] <= ENFORCEMENT_ORDER[envelope["maximumEnforcement"]]
        and EXPOSURE_ORDER[profile["exposure"]] <= EXPOSURE_ORDER[envelope["maximumExposure"]]
        and profile["failureMode"] in envelope["permittedFailureModes"]
        and profile["scopeRef"] == envelope["scopeRef"]
    )


def evaluate(value: Any) -> dict[str, Any]:
    try:
        packet = _normalize_packet(value)
    except (TypeError, ValueError):
        return _closed_report()

    candidate = packet["candidate"]
    implementation_owner = packet["implementationOwnerRef"]
    findings: set[str] = set()
    knowledge = packet["knowledgeVerification"]
    knowledge_rejected = False
    knowledge_complete = False
    knowledge_limitations: set[str] = set()
    if knowledge is None:
        findings.add("independent_knowledge_verification_missing")
    else:
        if not _binding_matches(candidate, knowledge["binding"]):
            findings.add("knowledge_verification_candidate_mismatch")
        if knowledge["verifierRef"] in {implementation_owner, knowledge["authorRef"]}:
            findings.add("knowledge_verifier_not_independent")
        relations = knowledge["relationshipEvidence"]
        if (
            relations["authorship"] != "none"
            or relations["candidateMutation"] != "none"
            or relations["organizationalRelation"] not in {"separate", "not_applicable"}
            or relations["authorityRelation"] != "separate"
            or relations["conflictOfInterest"] != "clear"
            or relations["incentiveRelation"] not in {"separate", "not_applicable"}
        ):
            findings.add("knowledge_verifier_independence_unproven")
        correlations = knowledge["correlations"]
        if "unknown" in correlations.values():
            findings.add("knowledge_material_correlation_unknown")
        shared_count = sum(1 for status in correlations.values() if status == "shared")
        if shared_count and not knowledge["limitationIds"]:
            findings.add("knowledge_correlation_limitation_unbound")
        if knowledge["decision"] in {"revise", "quarantine"}:
            findings.add("independent_knowledge_verification_rejected")
            knowledge_rejected = True
        elif knowledge["decision"] == "pending":
            findings.add("independent_knowledge_verification_pending")
        if knowledge["decision"] == "accepted_with_limitations" and not knowledge["limitationIds"]:
            findings.add("knowledge_verification_limitation_missing")
        knowledge_limitations.update(knowledge["limitationIds"])

    knowledge_gap_codes = {
        "independent_knowledge_verification_missing",
        "knowledge_verification_candidate_mismatch",
        "knowledge_verifier_not_independent",
        "knowledge_verifier_independence_unproven",
        "knowledge_material_correlation_unknown",
        "knowledge_correlation_limitation_unbound",
        "independent_knowledge_verification_pending",
        "knowledge_verification_limitation_missing",
    }
    knowledge_complete = not knowledge_rejected and not bool(findings & knowledge_gap_codes)

    by_lens: dict[str, list[dict[str, Any]]] = {lens: [] for lens in REQUIRED_LENSES}
    correlation_count = 0
    for item in packet["reviewerEligibility"]:
        if item["lens"] in by_lens:
            by_lens[item["lens"]].append(item)
        if not _binding_matches(candidate, item["binding"]):
            findings.add("reviewer_eligibility_candidate_mismatch")
        if item["reviewerRef"] == implementation_owner:
            findings.add("reviewer_is_implementation_owner")
        if item["issuerRef"] in {implementation_owner, item["reviewerRef"]}:
            findings.add("reviewer_eligibility_issuer_not_independent")
        if item["authorityStatus"] != "current":
            findings.add("reviewer_eligibility_authority_not_current")
        if item["disqualifierCodes"]:
            findings.add("reviewer_disqualifier_present")
        relations = item["relationshipEvidence"]
        if (
            relations["authorship"] != "none"
            or relations["candidateMutation"] != "none"
            or relations["organizationalRelation"] not in {"separate", "not_applicable"}
            or relations["authorityRelation"] != "separate"
            or relations["conflictOfInterest"] != "clear"
            or relations["incentiveRelation"] not in {"separate", "not_applicable"}
        ):
            findings.add("reviewer_relationship_independence_unproven")
        correlations = item["correlations"]
        if "unknown" in correlations.values():
            findings.add("reviewer_material_correlation_unknown")
        shared_count = sum(1 for status in correlations.values() if status == "shared")
        correlation_count += shared_count
        if shared_count and not item["limitationIds"]:
            findings.add("reviewer_correlation_limitation_unbound")
        if item["decision"] not in {"eligible", "eligible_with_limitations"}:
            findings.add("reviewer_eligibility_pending_or_rejected")
        if item["decision"] == "eligible_with_limitations" and not item["limitationIds"]:
            findings.add("reviewer_eligibility_limitation_missing")

    if any(len(items) != 1 for items in by_lens.values()):
        findings.add("reviewer_eligibility_lens_incomplete")
    selected_eligibility = [items[0] for items in by_lens.values() if len(items) == 1]
    reviewer_refs = [item["reviewerRef"] for item in selected_eligibility]
    if len(reviewer_refs) != len(set(reviewer_refs)):
        findings.add("required_reviewers_not_distinct")
    eligibility_by_id = {item["eligibilityId"]: item for item in packet["reviewerEligibility"]}

    reviews_by_lens: dict[str, list[dict[str, Any]]] = {lens: [] for lens in REQUIRED_LENSES}
    retained_limitations: set[str] = set(knowledge_limitations)
    review_rejected = False
    for item in packet["reviews"]:
        if item["lens"] in reviews_by_lens:
            reviews_by_lens[item["lens"]].append(item)
        eligibility = eligibility_by_id.get(item["eligibilityId"])
        if (
            eligibility is None
            or eligibility["reviewerRef"] != item["reviewerRef"]
            or eligibility["lens"] != item["lens"]
        ):
            findings.add("review_eligibility_binding_mismatch")
        if not _binding_matches(candidate, item["binding"]):
            findings.add("review_candidate_mismatch")
        if item["decision"] in {"revise", "rejected"}:
            findings.add("independent_review_rejected")
            review_rejected = True
        if item["decision"] == "pending":
            findings.add("independent_review_pending")
        if item["decision"] == "accepted_with_limitations" and not item["limitationIds"]:
            findings.add("review_limitation_missing")
        retained_limitations.update(item["limitationIds"])
        if eligibility is not None:
            retained_limitations.update(eligibility["limitationIds"])
    if any(len(items) != 1 for items in reviews_by_lens.values()):
        findings.add("independent_review_lens_incomplete")

    review_gap_codes = {
        "reviewer_eligibility_candidate_mismatch",
        "reviewer_is_implementation_owner",
        "reviewer_eligibility_issuer_not_independent",
        "reviewer_eligibility_authority_not_current",
        "reviewer_disqualifier_present",
        "reviewer_relationship_independence_unproven",
        "reviewer_material_correlation_unknown",
        "reviewer_correlation_limitation_unbound",
        "reviewer_eligibility_pending_or_rejected",
        "reviewer_eligibility_limitation_missing",
        "reviewer_eligibility_lens_incomplete",
        "required_reviewers_not_distinct",
        "review_eligibility_binding_mismatch",
        "review_candidate_mismatch",
        "independent_review_pending",
        "review_limitation_missing",
        "independent_review_lens_incomplete",
    }
    review_complete = not review_rejected and not bool(findings & review_gap_codes)

    governance = packet["governance"]
    governance_binding_matches = _binding_matches(candidate, governance["binding"])
    if not governance_binding_matches:
        findings.add("governance_candidate_mismatch")
    if governance["ownerRef"] == implementation_owner:
        findings.add("governance_self_approval")
    if governance["authorityStatus"] != "current":
        findings.add("governance_authority_not_current")
    if governance["expiryState"] != "current":
        findings.add("governance_expiry_not_current")
    if governance["decision"] == "accepted" and governance["permittedEnvelope"] is None:
        findings.add("governance_envelope_missing")
    if governance["decision"] == "accepted" and not retained_limitations.issubset(set(governance["retainedLimitationIds"])):
        findings.add("accepted_assurance_limitations_unbound")
    envelope_permits = _profile_permitted(packet["requestedProfile"], governance["permittedEnvelope"])
    if governance["decision"] == "accepted" and not envelope_permits:
        findings.add("requested_profile_not_permitted")

    activation = packet["activation"]
    if not _binding_matches(candidate, activation["binding"]):
        findings.add("activation_candidate_mismatch")
    state = activation["state"]
    if state == "not_selected":
        optional_activation_fields = [
            "operatorRef",
            "governanceDecisionRef",
            "desiredProfile",
            "installedProfile",
            "observedProfile",
            "adapterRevision",
            "rollbackPlanRef",
            "observationRef",
        ]
        if packet["kind"] == KIND_V2:
            optional_activation_fields.extend(
                [
                    "planRef",
                    "observerRef",
                    "adapterCapabilityEvidenceRef",
                    "installationReceiptRef",
                ]
            )
        if any(
            activation[field] is not None
            for field in optional_activation_fields
        ) or activation["convergence"] != "not_applicable" or activation["observationFreshness"] != "not_applicable":
            findings.add("activation_state_inconsistent")
    else:
        if governance["decision"] != "accepted":
            findings.add("activation_without_governance_acceptance")
        if any(
            activation[field] is None
            for field in ("operatorRef", "governanceDecisionRef", "desiredProfile", "adapterRevision", "rollbackPlanRef")
        ):
            findings.add("activation_required_evidence_missing")
        if packet["kind"] == KIND_V2 and any(
            activation[field] is None
            for field in ("planRef", "adapterCapabilityEvidenceRef")
        ):
            findings.add("activation_plan_or_capability_missing")
        if activation["desiredProfile"] != packet["requestedProfile"]:
            findings.add("activation_desired_profile_mismatch")
        if activation["adapterRevision"] != candidate["adapterRevision"]:
            findings.add("activation_adapter_mismatch")
        if activation["desiredProfile"] is not None and not _profile_permitted(activation["desiredProfile"], governance["permittedEnvelope"]):
            findings.add("activation_profile_not_permitted")
        if state == "requested":
            if (
                activation["installedProfile"] is not None
                or activation["observedProfile"] is not None
                or activation["installationReceiptRef"] is not None
                or activation["observerRef"] is not None
                or activation["observationRef"] is not None
                or activation["observationFreshness"] != "not_applicable"
                or activation["convergence"] != "unknown"
            ):
                findings.add("activation_state_inconsistent")
        elif state == "installed":
            if (
                activation["installedProfile"] is None
                or (packet["kind"] == KIND_V2 and activation["installationReceiptRef"] is None)
                or activation["observedProfile"] is not None
                or activation["observerRef"] is not None
                or activation["observationRef"] is not None
                or activation["observationFreshness"] != "not_applicable"
                or activation["convergence"] != "unknown"
            ):
                findings.add("activation_state_inconsistent")
            elif activation["installedProfile"] != activation["desiredProfile"]:
                findings.add("activation_installed_state_diverged")
        elif state == "observed":
            if (
                activation["installedProfile"] is None
                or activation["observedProfile"] is None
                or activation["observationRef"] is None
                or (
                    packet["kind"] == KIND_V2
                    and (
                        activation["installationReceiptRef"] is None
                        or activation["observerRef"] is None
                    )
                )
            ):
                findings.add("activation_required_evidence_missing")
            if packet["kind"] == KIND_V2:
                if activation["observerRef"] == activation["operatorRef"]:
                    findings.add("activation_observer_not_independent")
                if activation["installationReceiptRef"] == activation["observationRef"]:
                    findings.add("activation_installation_observation_receipt_reused")
                if activation["observationFreshness"] != "current":
                    findings.add("activation_observation_not_current")
            if activation["convergence"] != "converged":
                findings.add("activation_operational_state_not_converged")
            if activation["installedProfile"] != activation["desiredProfile"]:
                findings.add("activation_installed_state_diverged")
            if activation["observedProfile"] != activation["desiredProfile"]:
                findings.add("activation_observed_state_diverged")
        elif state == "rolled_back":
            if activation["observationRef"] is None or activation["convergence"] != "converged":
                findings.add("rollback_evidence_not_converged")
            if packet["kind"] == KIND_V2 and activation["observationFreshness"] != "current":
                findings.add("activation_observation_not_current")

    governance_gap_codes = {
        "governance_candidate_mismatch",
        "governance_self_approval",
        "governance_authority_not_current",
        "governance_expiry_not_current",
        "governance_envelope_missing",
        "accepted_assurance_limitations_unbound",
    }
    activation_permission_codes = {
        "requested_profile_not_permitted",
        "activation_profile_not_permitted",
        "activation_without_governance_acceptance",
    }
    activation_reconciliation_codes = {
        "activation_candidate_mismatch",
        "activation_state_inconsistent",
        "activation_required_evidence_missing",
        "activation_plan_or_capability_missing",
        "activation_desired_profile_mismatch",
        "activation_adapter_mismatch",
        "activation_installed_state_diverged",
        "activation_operational_state_not_converged",
        "activation_observed_state_diverged",
        "activation_observer_not_independent",
        "activation_installation_observation_receipt_reused",
        "activation_observation_not_current",
        "rollback_evidence_not_converged",
    }

    if knowledge_rejected:
        decision = "revise_knowledge"
    elif not knowledge_complete:
        decision = "require_independent_knowledge_verification"
    elif review_rejected:
        decision = "revise_candidate"
    elif not review_complete:
        decision = "require_independent_review"
    elif findings & governance_gap_codes:
        decision = "require_governance_revalidation"
    elif governance["decision"] == "pending":
        decision = "ready_for_governance_acceptance"
    elif governance["decision"] in {"rejected", "expired"}:
        decision = "governance_not_accepted"
    elif findings & activation_permission_codes:
        decision = "control_profile_not_permitted"
    elif state == "not_selected":
        decision = "ready_for_activation_plan"
    elif findings & activation_reconciliation_codes:
        decision = "activation_reconciliation_required"
    elif state == "rolled_back":
        decision = "rollback_observed"
    elif state == "observed":
        decision = "control_profile_observed"
    else:
        decision = "activation_observation_pending"

    return {
        "valid": True,
        "decision": decision,
        "findingCodes": sorted(findings),
        "knowledgeVerification": {
            "complete": knowledge_complete,
            "verifierRef": None if knowledge is None else knowledge["verifierRef"],
        },
        "independentReview": {
            "complete": review_complete,
            "eligibleLenses": sorted(item["lens"] for item in selected_eligibility),
            "reviewerRefs": sorted(reviewer_refs),
            "disclosedCorrelationCount": correlation_count,
        },
        "governance": {
            "accepted": governance["decision"] == "accepted" and not bool(findings & governance_gap_codes),
            "envelopePermitsRequested": envelope_permits,
        },
        "activation": {
            "state": state,
            "converged": state in {"observed", "rolled_back"} and not bool(findings & activation_reconciliation_codes),
        },
        "authorityEffect": "none",
        "acceptedAsEvidence": False,
    }
