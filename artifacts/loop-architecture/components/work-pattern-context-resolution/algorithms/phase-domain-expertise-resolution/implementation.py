"""Resolve phase questions, contributions, expert roles, and output coverage."""

import hashlib
import json


MODES = {"loop", "orchestration"}


def _sha256(value):
    canonical = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def _strings(value, name, *, nonempty=False):
    if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
        raise ValueError(f"{name} must be an array of non-empty strings")
    if nonempty and not value:
        raise ValueError(f"{name} must not be empty")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must not contain duplicates")
    return set(value)


def _indexed(records, key, name):
    if not isinstance(records, list):
        raise ValueError(f"{name} must be an array")
    result = {}
    for record in records:
        if not isinstance(record, dict):
            raise ValueError(f"{name} entries must be objects")
        identity = record.get(key)
        if not isinstance(identity, str) or not identity:
            raise ValueError(f"{name}.{key} must be a non-empty string")
        if identity in result:
            raise ValueError(f"{name} must not contain duplicate {key}")
        result[identity] = record
    return result


def _cycle_nodes(contributions):
    graph = {
        contribution_id: set(record.get("dependencyIds", []))
        for contribution_id, record in contributions.items()
    }
    visiting = set()
    visited = set()
    cycle = set()

    def visit(node):
        if node in visiting:
            cycle.add(node)
            return
        if node in visited:
            return
        visiting.add(node)
        for dependency in graph.get(node, set()):
            visit(dependency)
            if dependency in cycle:
                cycle.add(node)
        visiting.remove(node)
        visited.add(node)

    for node in graph:
        visit(node)
    return cycle


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    revision = payload.get("requestRevision")
    if not isinstance(revision, str) or not revision:
        raise ValueError("requestRevision must be a non-empty string")
    mode = payload.get("selectedMode")
    if mode not in MODES:
        raise ValueError("selectedMode must be loop or orchestration")
    admission = payload.get("planAdmissionDecision")
    if not isinstance(admission, dict) or admission.get("kind") != "execution-plan-admission-decision/v1":
        raise ValueError("planAdmissionDecision kind is unsupported")
    if admission.get("requestRevision") != revision or admission.get("selectedMode") != mode:
        raise ValueError("plan admission revision and mode must match")
    if admission.get("authorityEffect") != "none":
        raise ValueError("plan admission must be authority-neutral")

    concerns = _indexed(payload.get("domainConcerns"), "concernId", "domainConcerns")
    contributions = _indexed(payload.get("contributions"), "contributionId", "contributions")
    roles = _indexed(payload.get("expertRoles"), "roleId", "expertRoles")
    aggregation = payload.get("aggregation")
    if not isinstance(aggregation, dict):
        raise ValueError("aggregation must be an object")
    if not concerns:
        raise ValueError("domainConcerns must not be empty")
    if not contributions:
        raise ValueError("contributions must not be empty")
    if not roles:
        raise ValueError("expertRoles must not be empty")

    blockers = []
    reasons = ["domain_questions_contributions_and_expert_contracts_compared"]
    if admission.get("status") != "ready":
        blockers.append("plan_admission_not_ready")
    if admission.get("planRef") is None or admission.get("phaseRef") is None:
        blockers.append("plan_or_phase_binding_missing")
    if mode == "orchestration" and len(contributions) < 2:
        blockers.append("orchestration_requires_multiple_material_contributions")

    all_questions = set()
    normalized_concerns = []
    for concern_id, concern in sorted(concerns.items()):
        questions = _strings(concern.get("questionIds"), f"domainConcerns.{concern_id}.questionIds", nonempty=True)
        evidence = _strings(concern.get("evidenceRefs"), f"domainConcerns.{concern_id}.evidenceRefs", nonempty=True)
        abstraction = _strings(
            concern.get("abstractionLevels"),
            f"domainConcerns.{concern_id}.abstractionLevels",
            nonempty=True,
        )
        all_questions.update(questions)
        if concern.get("freshnessStatus") != "current":
            blockers.append(f"concern_evidence_not_current:{concern_id}")
        if concern.get("sourceConflict") == "unresolved":
            blockers.append(f"concern_source_conflict_unresolved:{concern_id}")
        contribution_ids = sorted(
            contribution_id
            for contribution_id, contribution in contributions.items()
            if concern_id in contribution.get("concernIds", [])
        )
        expert_role_ids = sorted(
            role_id for role_id, role in roles.items() if concern_id in role.get("concernIds", [])
        )
        normalized_concerns.append(
            {
                "concernId": concern_id,
                "consumerDecisionRef": concern.get("consumerDecisionRef"),
                "questionIds": sorted(questions),
                "contributionIds": contribution_ids,
                "expertRoleIds": expert_role_ids,
                "evidenceRefs": sorted(evidence),
                "abstractionLevels": sorted(abstraction),
            }
        )

    question_contribution_coverage = set()
    contribution_bindings = []
    for contribution_id, contribution in sorted(contributions.items()):
        concern_ids = _strings(
            contribution.get("concernIds"),
            f"contributions.{contribution_id}.concernIds",
            nonempty=True,
        )
        question_ids = _strings(
            contribution.get("questionIds"),
            f"contributions.{contribution_id}.questionIds",
            nonempty=True,
        )
        dependency_ids = _strings(
            contribution.get("dependencyIds"),
            f"contributions.{contribution_id}.dependencyIds",
        )
        artifact_kinds = _strings(
            contribution.get("expectedArtifactKinds"),
            f"contributions.{contribution_id}.expectedArtifactKinds",
            nonempty=True,
        )
        owner_role_id = contribution.get("ownerRoleId")
        validator_role_id = contribution.get("validatorRoleId")
        if not concern_ids <= set(concerns):
            blockers.append(f"contribution_has_unknown_concern:{contribution_id}")
        if not question_ids <= all_questions:
            blockers.append(f"contribution_has_unknown_question:{contribution_id}")
        if not dependency_ids <= set(contributions):
            blockers.append(f"contribution_has_unknown_dependency:{contribution_id}")
        if contribution_id in dependency_ids:
            blockers.append(f"contribution_self_dependency:{contribution_id}")
        if owner_role_id not in roles:
            blockers.append(f"contribution_owner_role_missing:{contribution_id}")
        if contribution.get("independentValidationRequired"):
            if validator_role_id not in roles or validator_role_id == owner_role_id:
                blockers.append(f"independent_validator_missing:{contribution_id}")
        elif validator_role_id is not None and validator_role_id not in roles:
            blockers.append(f"validator_role_unknown:{contribution_id}")
        question_contribution_coverage.update(question_ids)
        contribution_bindings.append(
            {
                "contributionId": contribution_id,
                "concernIds": sorted(concern_ids),
                "questionIds": sorted(question_ids),
                "dependencyIds": sorted(dependency_ids),
                "ownerRoleId": owner_role_id,
                "validatorRoleId": validator_role_id,
                "expectedArtifactKinds": sorted(artifact_kinds),
                "independentValidationRequired": contribution.get("independentValidationRequired"),
            }
        )

    for contribution_id in sorted(_cycle_nodes(contributions)):
        blockers.append(f"contribution_dependency_cycle:{contribution_id}")

    role_question_coverage = set()
    role_contribution_coverage = set()
    normalized_roles = []
    for role_id, role in sorted(roles.items()):
        concern_ids = _strings(role.get("concernIds"), f"expertRoles.{role_id}.concernIds", nonempty=True)
        question_ids = _strings(role.get("questionIds"), f"expertRoles.{role_id}.questionIds")
        contribution_ids = _strings(
            role.get("contributionIds"),
            f"expertRoles.{role_id}.contributionIds",
        )
        capability_evidence = _strings(
            role.get("capabilityEvidenceRefs"),
            f"expertRoles.{role_id}.capabilityEvidenceRefs",
        )
        output_contracts = _strings(
            role.get("outputContractRefs"),
            f"expertRoles.{role_id}.outputContractRefs",
        )
        non_responsibilities = _strings(
            role.get("nonResponsibilityRefs"),
            f"expertRoles.{role_id}.nonResponsibilityRefs",
        )
        if not question_ids:
            blockers.append(f"expert_role_question_contract_missing:{role_id}")
        if not capability_evidence:
            blockers.append(f"expert_role_capability_evidence_missing:{role_id}")
        if not output_contracts:
            blockers.append(f"expert_role_output_contract_missing:{role_id}")
        if not non_responsibilities:
            blockers.append(f"expert_role_non_responsibility_missing:{role_id}")
        if not concern_ids <= set(concerns):
            blockers.append(f"expert_role_has_unknown_concern:{role_id}")
        if not question_ids <= all_questions:
            blockers.append(f"expert_role_has_unknown_question:{role_id}")
        if not contribution_ids <= set(contributions):
            blockers.append(f"expert_role_has_unknown_contribution:{role_id}")
        for contribution_id in contribution_ids:
            if contributions[contribution_id].get("ownerRoleId") != role_id:
                blockers.append(f"expert_role_not_contribution_owner:{role_id}:{contribution_id}")
        role_question_coverage.update(question_ids)
        role_contribution_coverage.update(contribution_ids)
        normalized_roles.append(
            {
                "roleId": role_id,
                "responsibilityClass": role.get("responsibilityClass"),
                "concernIds": sorted(concern_ids),
                "questionIds": sorted(question_ids),
                "contributionIds": sorted(contribution_ids),
                "capabilityEvidenceRefs": sorted(capability_evidence),
                "outputContractRefs": sorted(output_contracts),
                "nonResponsibilityRefs": sorted(non_responsibilities),
            }
        )

    for question_id in sorted(all_questions - question_contribution_coverage):
        blockers.append(f"question_without_material_contribution:{question_id}")
    for question_id in sorted(all_questions - role_question_coverage):
        blockers.append(f"question_without_expert_role:{question_id}")
    for contribution_id in sorted(set(contributions) - role_contribution_coverage):
        blockers.append(f"contribution_without_expert_owner:{contribution_id}")

    aggregation_required = aggregation.get("required")
    aggregator_role_id = aggregation.get("aggregatorRoleId")
    if not isinstance(aggregation_required, bool):
        raise ValueError("aggregation.required must be boolean")
    if mode == "orchestration" and not aggregation_required:
        blockers.append("orchestration_aggregation_required")
    if aggregation_required and aggregator_role_id not in roles:
        blockers.append("aggregator_role_missing")
    if not isinstance(aggregation.get("outputContractRef"), str) or not aggregation.get("outputContractRef"):
        blockers.append("aggregation_output_contract_missing")
    _strings(aggregation.get("evidenceRefs"), "aggregation.evidenceRefs", nonempty=True)

    normalized = {
        "domainConcerns": normalized_concerns,
        "contributionBindings": contribution_bindings,
        "expertRoles": normalized_roles,
        "aggregation": {
            "required": aggregation_required,
            "aggregatorRoleId": aggregator_role_id,
            "outputContractRef": aggregation.get("outputContractRef"),
            "evidenceRefs": sorted(aggregation.get("evidenceRefs")),
        },
    }
    if mode == "orchestration":
        reasons.append("orchestration_requires_complete_multi_contribution_expert_coverage")
    if not blockers:
        reasons.append("question_contribution_role_and_output_coverage_complete")

    return {
        "kind": "phase-domain-expertise-decision/v1",
        "requestRevision": revision,
        "selectedMode": mode,
        "planAdmissionSha256": _sha256(admission),
        "planRef": admission.get("planRef"),
        "planDigest": admission.get("planDigest"),
        "phaseRef": admission.get("phaseRef"),
        "phaseDigest": admission.get("phaseDigest"),
        "status": "hold" if blockers else "ready",
        "phaseDomainExpertiseSha256": _sha256(normalized),
        "concernCoverage": normalized_concerns,
        "contributionBindings": contribution_bindings,
        "expertRoleBindings": normalized_roles,
        "aggregatorRoleId": aggregator_role_id,
        "reasonCodes": sorted(reasons),
        "blockers": sorted(set(blockers)),
        "authorityEffect": "none",
    }
