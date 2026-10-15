"""Pure deterministic qualification owned by agentic-architecture."""

import hashlib
import json


def _digest(value, name):
    if (
        not isinstance(value, str)
        or len(value) != 71
        or not value.startswith("sha256:")
        or any(char not in "0123456789abcdef" for char in value[7:])
    ):
        raise ValueError(f"{name} must be a sha256 digest")
    return value


def _sha256(value):
    canonical = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def _string_set(value, name):
    if not isinstance(value, list) or any(not isinstance(item, str) for item in value):
        raise ValueError(f"{name} must be an array of strings")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must not contain duplicates")
    return set(value)


def _candidate(candidate, index):
    if not isinstance(candidate, dict):
        raise ValueError(f"candidates[{index}] must be an object")
    required = (
        "patternId",
        "structuralCost",
        "compatibleModes",
        "activationEvidence",
        "disqualifiers",
        "coordinationPolicyRef",
    )
    missing = [field for field in required if field not in candidate]
    if missing:
        raise ValueError(f"candidates[{index}] missing required keys: {','.join(missing)}")
    if not isinstance(candidate["patternId"], str) or not candidate["patternId"]:
        raise ValueError(f"candidates[{index}].patternId must be a non-empty string")
    if not isinstance(candidate["structuralCost"], int) or candidate["structuralCost"] < 0:
        raise ValueError(f"candidates[{index}].structuralCost must be a non-negative integer")
    _string_set(candidate["compatibleModes"], f"candidates[{index}].compatibleModes")
    _string_set(candidate["activationEvidence"], f"candidates[{index}].activationEvidence")
    _string_set(candidate["disqualifiers"], f"candidates[{index}].disqualifiers")
    if not isinstance(candidate["coordinationPolicyRef"], str) or not candidate["coordinationPolicyRef"]:
        raise ValueError(f"candidates[{index}].coordinationPolicyRef must be a non-empty string")
    return candidate


def _qualification_bindings(payload, candidate_ids):
    raw = payload.get("qualifiedCandidateBindings", [])
    if not isinstance(raw, list):
        raise ValueError("qualifiedCandidateBindings must be an array")
    result = {}
    for index, binding in enumerate(raw):
        name = f"qualifiedCandidateBindings[{index}]"
        if not isinstance(binding, dict):
            raise ValueError(f"{name} must be an object")
        required = {"patternId", "bindingDigest", "evidenceRefs"}
        missing = sorted(required - set(binding))
        extra = sorted(set(binding) - required)
        if missing:
            raise ValueError(f"{name} missing required keys: {','.join(missing)}")
        if extra:
            raise ValueError(f"{name} has unknown keys: {','.join(extra)}")
        pattern_id = binding["patternId"]
        if not isinstance(pattern_id, str) or not pattern_id:
            raise ValueError(f"{name}.patternId must be a non-empty string")
        if pattern_id not in candidate_ids:
            raise ValueError(f"{name}.patternId must reference a candidate")
        if pattern_id in result:
            raise ValueError("qualifiedCandidateBindings patternId values must be unique")
        _digest(binding["bindingDigest"], f"{name}.bindingDigest")
        evidence_refs = binding["evidenceRefs"]
        if (
            not isinstance(evidence_refs, list)
            or not evidence_refs
            or any(not isinstance(item, str) or not item for item in evidence_refs)
            or len(evidence_refs) != len(set(evidence_refs))
        ):
            raise ValueError(f"{name}.evidenceRefs must be unique non-empty strings")
        result[pattern_id] = binding
    return result


def _work_pattern_context(payload, revision, mode, signals):
    decision = payload.get("workPatternContextDecision")
    if not isinstance(decision, dict):
        raise ValueError("workPatternContextDecision must be an object")
    if decision.get("kind") != "work-pattern-context-decision/v1":
        raise ValueError("workPatternContextDecision kind is unsupported")
    if decision.get("requestRevision") != revision or decision.get("selectedMode") != mode:
        raise ValueError("workPatternContextDecision does not match the route")
    if decision.get("status") != "selected" or decision.get("blockers") != []:
        raise ValueError("workPatternContextDecision must be selected without blockers")
    if decision.get("authorityEffect") != "none":
        raise ValueError("workPatternContextDecision must have no authority effect")
    work_requirements = decision.get("workRequirements")
    if not isinstance(work_requirements, dict):
        raise ValueError("workPatternContextDecision.workRequirements must be an object")
    context_signals = _string_set(
        work_requirements.get("workflowSignals"),
        "workPatternContextDecision.workRequirements.workflowSignals",
    )
    if context_signals != signals:
        raise ValueError("signals must exactly match the Work Pattern Context decision")
    return decision


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    revision = payload.get("routeRevision")
    mode = payload.get("selectedMode")
    if not isinstance(revision, str) or not revision:
        raise ValueError("routeRevision must be a non-empty string")
    if not isinstance(mode, str) or not mode:
        raise ValueError("selectedMode must be a non-empty string")
    signals = _string_set(payload.get("signals"), "signals")
    constraints = _string_set(payload.get("constraints"), "constraints")
    work_pattern_context = _work_pattern_context(payload, revision, mode, signals)
    candidates = payload.get("candidates")
    if not isinstance(candidates, list) or not candidates:
        raise ValueError("candidates must be a non-empty array")
    normalized = [_candidate(candidate, index) for index, candidate in enumerate(candidates)]
    ids = [candidate["patternId"] for candidate in normalized]
    if len(ids) != len(set(ids)):
        raise ValueError("candidate patternId values must be unique")
    qualification_bindings = _qualification_bindings(payload, set(ids))

    eligible = []
    rejected = []
    for candidate in sorted(normalized, key=lambda item: (item["structuralCost"], item["patternId"])):
        reasons = []
        if mode not in candidate["compatibleModes"]:
            reasons.append("mode_incompatible")
        missing = sorted(set(candidate["activationEvidence"]) - signals)
        qualification = qualification_bindings.get(candidate["patternId"])
        if missing and qualification is None:
            reasons.extend(f"missing_evidence:{item}" for item in missing)
        triggered = sorted(set(candidate["disqualifiers"]) & constraints)
        reasons.extend(f"disqualified:{item}" for item in triggered)
        if reasons:
            rejected.append({"patternId": candidate["patternId"], "reasonCodes": reasons})
        else:
            eligible.append(
                {
                    **candidate,
                    "evidenceBasis": (
                        "observed_signals"
                        if not missing
                        else "qualified_candidate_binding"
                    ),
                    "qualificationBindingDigest": (
                        qualification["bindingDigest"] if missing else None
                    ),
                }
            )

    minimum_cost_candidates = []
    if eligible:
        minimum_cost = eligible[0]["structuralCost"]
        minimum_cost_candidates = [
            candidate for candidate in eligible if candidate["structuralCost"] == minimum_cost
        ]
    selected = minimum_cost_candidates[0] if len(minimum_cost_candidates) == 1 else None
    if selected:
        decision_reason_codes = ["unique_minimum_structural_cost"]
    elif minimum_cost_candidates:
        decision_reason_codes = ["ambiguous_minimum_structural_cost"]
    else:
        decision_reason_codes = ["no_eligible_pattern"]
    return {
        "kind": "agentic-architecture-decision/v1",
        "routeRevision": revision,
        "workPatternContextDecisionSha256": _sha256(work_pattern_context),
        "status": "selected" if selected else "hold",
        "selectedPatternId": selected["patternId"] if selected else None,
        "selectedCoordinationPolicyRef": selected["coordinationPolicyRef"] if selected else None,
        "selectedEvidenceBasis": selected["evidenceBasis"] if selected else None,
        "selectedQualificationBindingDigest": selected["qualificationBindingDigest"] if selected else None,
        "eligiblePatternIds": [candidate["patternId"] for candidate in eligible],
        "rejectedPatterns": rejected,
        "decisionReasonCodes": decision_reason_codes,
        "tieBreak": "structural_cost_then_require_context",
        "authorityEffect": "none",
    }
