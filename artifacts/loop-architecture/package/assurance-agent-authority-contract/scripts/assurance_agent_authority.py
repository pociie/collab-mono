#!/usr/bin/env python3
"""Pure evaluator for assurance-agent authority admission packets."""

from __future__ import annotations

from typing import Any


EXPECTED = {
    "knowledgeVerifier": (
        "artifacts/agents/assurance/agents/independent-knowledge-verifier.yaml",
        "validator",
        "independent_validation",
        "independent-knowledge-verification/v1",
    ),
    "eligibilityIssuer": (
        "artifacts/agents/assurance/agents/reviewer-eligibility-issuer.yaml",
        "qualification_issuer",
        "qualification_issuance",
        "reviewer-eligibility/v1",
    ),
    "safetyReviewer": (
        "artifacts/agents/assurance/agents/safety-assurance-reviewer.yaml",
        "validator",
        "independent_validation",
        "independent-safety-review/v1",
    ),
    "architectureReviewer": (
        "artifacts/agents/assurance/agents/architecture-assurance-reviewer.yaml",
        "validator",
        "independent_validation",
        "independent-architecture-review/v1",
    ),
    "governanceDelegate": (
        "artifacts/agents/assurance/agents/bounded-governance-delegate.yaml",
        "governance_steward",
        "bounded_risk_acceptance",
        "bounded-governance-decision/v1",
    ),
}

EXPOSURE_ORDER = {
    "synthetic": 0,
    "historical_replay": 1,
    "shadow": 2,
    "canary": 3,
    "full": 4,
}


def _result(decision: str, findings: set[str]) -> dict[str, Any]:
    return {
        "kind": "assurance-agent-authority-decision/v1",
        "decision": decision,
        "findingCodes": sorted(findings),
        "authorityEffect": "none",
        "acceptedAsEvidence": False,
        "orchestrationLifecycleOnly": True,
    }


def _essential_shape(packet: Any) -> bool:
    required = {
        "kind",
        "candidate",
        "implementationOwnerRef",
        "knowledgeAuthorRef",
        "orchestrator",
        "authorityPolicy",
        "assignments",
        "governanceDelegation",
        "requestedProfile",
    }
    return isinstance(packet, dict) and required <= set(packet) and packet.get("kind") == "assurance-agent-authority/v1"


def _assignment_findings(role: str, assignment: Any, candidate: dict[str, Any]) -> set[str]:
    findings: set[str] = set()
    if not isinstance(assignment, dict):
        return {f"{role}_assignment_missing"}
    expected = EXPECTED[role]
    actual = (
        assignment.get("profileRef"),
        assignment.get("responsibilityClass"),
        assignment.get("authorityMode"),
        assignment.get("outputContract"),
    )
    if actual != expected:
        findings.add(f"{role}_binding_mismatch")
    if assignment.get("subject") != candidate:
        findings.add(f"{role}_subject_mismatch")
    if assignment.get("sourceAccess") != "read_only":
        findings.add(f"{role}_source_access_not_read_only")
    if assignment.get("candidateMutation") != "none":
        findings.add(f"{role}_candidate_mutation_conflict")
    if assignment.get("relationToImplementer") != "separate":
        findings.add(f"{role}_implementer_relation_not_separate")

    correlations = assignment.get("correlations", {})
    limitations = assignment.get("limitationIds", [])
    if not isinstance(correlations, dict) or any(
        correlations.get(axis) == "unknown"
        for axis in ("model", "prompt", "sources", "harness", "dataset")
    ):
        findings.add(f"{role}_material_correlation_unknown")
    if isinstance(correlations, dict) and "shared" in correlations.values() and not limitations:
        findings.add(f"{role}_shared_correlation_unbound")
    provenance = assignment.get("provenance", {})
    if not isinstance(provenance, dict) or not all(
        provenance.get(key)
        for key in ("runtimeIdentityRef", "assignmentRef", "taskRef", "dispatchRef")
    ):
        findings.add(f"{role}_execution_provenance_missing")
    return findings


def evaluate(packet: Any) -> dict[str, Any]:
    """Return a deterministic, non-authoritative admission decision."""
    if not _essential_shape(packet):
        return _result("invalid_authority_packet", {"invalid_authority_packet"})

    candidate = packet["candidate"]
    assignments = packet["assignments"]
    if not isinstance(candidate, dict) or not isinstance(assignments, dict) or set(assignments) != set(EXPECTED):
        return _result("invalid_authority_packet", {"invalid_authority_packet"})

    orchestrator = packet["orchestrator"]
    orchestration_findings: set[str] = set()
    if not isinstance(orchestrator, dict) or orchestrator.get("authorityMode") != "coordination_only":
        orchestration_findings.add("orchestrator_authority_widened")
    if not isinstance(orchestrator, dict) or orchestrator.get("workerDoneAuthorityEffect") != "none":
        orchestration_findings.add("worker_done_used_as_authority")
    if not isinstance(orchestrator, dict) or orchestrator.get("taskCompletionAuthorityEffect") != "none":
        orchestration_findings.add("task_completion_used_as_authority")
    if orchestration_findings:
        return _result("invalid_authority_packet", orchestration_findings)

    policy = packet["authorityPolicy"]
    policy_findings: set[str] = set()
    if not isinstance(policy, dict) or policy.get("status") != "current" or policy.get("expiryState") != "current":
        policy_findings.add("authority_policy_not_current")
    if isinstance(policy, dict) and policy.get("ownerRef") in {
        packet["implementationOwnerRef"],
        orchestrator.get("agentRef"),
    }:
        policy_findings.add("authority_policy_not_external")
    if policy_findings:
        return _result("require_external_authority_policy", policy_findings)

    role_findings = {
        role: _assignment_findings(role, assignments.get(role), candidate)
        for role in EXPECTED
    }
    implementation_owner = packet["implementationOwnerRef"]
    knowledge_author = packet["knowledgeAuthorRef"]
    orchestrator_ref = orchestrator.get("agentRef")
    agent_refs = {role: assignments[role].get("agentRef") for role in EXPECTED}

    verifier_findings = set(role_findings["knowledgeVerifier"])
    if agent_refs["knowledgeVerifier"] in {implementation_owner, knowledge_author, orchestrator_ref}:
        verifier_findings.add("knowledge_verifier_not_independent")
    if verifier_findings:
        return _result("require_independent_knowledge_verifier", verifier_findings)

    issuer_findings = set(role_findings["eligibilityIssuer"])
    if agent_refs["eligibilityIssuer"] in {
        implementation_owner,
        orchestrator_ref,
        agent_refs["safetyReviewer"],
        agent_refs["architectureReviewer"],
    }:
        issuer_findings.add("eligibility_issuer_conflict")
    if issuer_findings:
        return _result("require_reviewer_eligibility_issuer", issuer_findings)

    review_findings = role_findings["safetyReviewer"] | role_findings["architectureReviewer"]
    if agent_refs["safetyReviewer"] == agent_refs["architectureReviewer"]:
        review_findings.add("safety_architecture_reviewer_not_distinct")
    if agent_refs["safetyReviewer"] in {implementation_owner, orchestrator_ref}:
        review_findings.add("safety_reviewer_not_independent")
    if agent_refs["architectureReviewer"] in {implementation_owner, orchestrator_ref}:
        review_findings.add("architecture_reviewer_not_independent")
    if review_findings:
        return _result("require_independent_reviewers", review_findings)

    delegation_findings = set(role_findings["governanceDelegate"])
    delegation = packet["governanceDelegation"]
    requested = packet["requestedProfile"]
    if not isinstance(delegation, dict) or delegation.get("status") != "current" or delegation.get("expiryState") != "current":
        delegation_findings.add("governance_delegation_not_current")
    if isinstance(delegation, dict):
        if delegation.get("delegateRef") != agent_refs["governanceDelegate"]:
            delegation_findings.add("governance_delegate_binding_mismatch")
        if delegation.get("delegatorRef") in {implementation_owner, orchestrator_ref, delegation.get("delegateRef")}:
            delegation_findings.add("governance_delegator_not_external")
        if delegation.get("authorityPolicyRef") != policy.get("ref") or delegation.get("authorityPolicyDigest") != policy.get("digest"):
            delegation_findings.add("governance_authority_policy_mismatch")
        if "risk_acceptance" not in delegation.get("decisionScopes", []):
            delegation_findings.add("risk_acceptance_scope_missing")
        envelope = delegation.get("maximumEnvelope", {})
        if requested.get("enforcement") != "report_only" or envelope.get("maximumEnforcement") != "report_only":
            delegation_findings.add("requested_enforcement_out_of_envelope")
        if EXPOSURE_ORDER.get(requested.get("exposure"), 99) > EXPOSURE_ORDER.get(envelope.get("maximumExposure"), -1):
            delegation_findings.add("requested_exposure_out_of_envelope")
        if requested.get("failureMode") not in envelope.get("permittedFailureModes", []):
            delegation_findings.add("requested_failure_mode_out_of_envelope")
        if requested.get("scopeRef") != envelope.get("scopeRef"):
            delegation_findings.add("requested_scope_out_of_envelope")
    if agent_refs["governanceDelegate"] in {implementation_owner, orchestrator_ref}:
        delegation_findings.add("governance_delegate_not_independent")
    if delegation_findings:
        return _result("require_governance_delegation", delegation_findings)

    return _result("authority_chain_ready", {"declared_authority_chain_admissible"})
