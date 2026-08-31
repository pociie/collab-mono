"""Deterministic reusable-artifact coverage resolution."""

MODES = {
    "communication",
    "investigation",
    "single_task",
    "loop",
    "orchestration",
    "session_control",
}


def _strings(value, name, allow_empty=True):
    if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
        raise ValueError(f"{name} must be an array of non-empty strings")
    if not allow_empty and not value:
        raise ValueError(f"{name} must not be empty")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must not contain duplicates")
    return set(value)


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    revision = payload.get("requestRevision")
    if not isinstance(revision, str) or not revision:
        raise ValueError("requestRevision must be a non-empty string")
    mode = payload.get("selectedMode")
    if mode not in MODES:
        raise ValueError("selectedMode must be a supported mode")
    allowed_fallbacks = sorted(_strings(payload.get("allowedFallbackKinds"), "allowedFallbackKinds"))

    raw_concerns = payload.get("concerns")
    if not isinstance(raw_concerns, list) or not raw_concerns:
        raise ValueError("concerns must be a non-empty array")
    concerns = {}
    for index, raw in enumerate(raw_concerns):
        if not isinstance(raw, dict):
            raise ValueError(f"concerns[{index}] must be an object")
        concern_id = raw.get("id")
        if not isinstance(concern_id, str) or not concern_id:
            raise ValueError(f"concerns[{index}].id must be a non-empty string")
        if concern_id in concerns:
            raise ValueError("concern ids must be unique")
        concerns[concern_id] = {
            "acceptedKinds": _strings(
                raw.get("acceptedArtifactKinds"),
                f"concerns[{index}].acceptedArtifactKinds",
                allow_empty=False,
            ),
            "requiredCapabilities": _strings(
                raw.get("requiredCapabilityIds"),
                f"concerns[{index}].requiredCapabilityIds",
            ),
        }

    raw_candidates = payload.get("candidates")
    if not isinstance(raw_candidates, list):
        raise ValueError("candidates must be an array")
    candidates = []
    refs = set()
    for index, raw in enumerate(raw_candidates):
        if not isinstance(raw, dict):
            raise ValueError(f"candidates[{index}] must be an object")
        artifact_ref = raw.get("artifactRef")
        if not isinstance(artifact_ref, str) or not artifact_ref:
            raise ValueError(f"candidates[{index}].artifactRef must be a non-empty string")
        if artifact_ref in refs:
            raise ValueError("candidate artifact refs must be unique")
        refs.add(artifact_ref)
        cost = raw.get("structuralCost")
        if not isinstance(cost, int) or isinstance(cost, bool) or cost < 0:
            raise ValueError(f"candidates[{index}].structuralCost must be a non-negative integer")
        declared = _strings(raw.get("coversConcernIds"), f"candidates[{index}].coversConcernIds")
        capabilities = _strings(raw.get("capabilityIds"), f"candidates[{index}].capabilityIds")
        compatible_modes = _strings(
            raw.get("compatibleModes"), f"candidates[{index}].compatibleModes", allow_empty=False
        )
        covered = set()
        for concern_id in declared.intersection(concerns):
            concern = concerns[concern_id]
            if raw.get("artifactKind") not in concern["acceptedKinds"]:
                continue
            if not concern["requiredCapabilities"].issubset(capabilities):
                continue
            covered.add(concern_id)
        candidates.append(
            {
                "artifactRef": artifact_ref,
                "artifactKind": raw.get("artifactKind"),
                "capabilityIds": sorted(capabilities),
                "compatibleModes": compatible_modes,
                "availability": raw.get("availability"),
                "qualification": raw.get("qualification"),
                "structuralCost": cost,
                "covered": covered,
            }
        )

    remaining = set(concerns)
    selected = []
    eligible = [
        candidate
        for candidate in candidates
        if candidate["availability"] == "available"
        and candidate["qualification"] == "qualified"
        and mode in candidate["compatibleModes"]
        and candidate["covered"]
    ]
    while remaining:
        ranked = sorted(
            (
                (-len(candidate["covered"].intersection(remaining)), candidate["structuralCost"], candidate["artifactRef"], candidate)
                for candidate in eligible
                if candidate["covered"].intersection(remaining)
            ),
            key=lambda item: item[:3],
        )
        if not ranked:
            break
        candidate = ranked[0][3]
        covered_now = sorted(candidate["covered"].intersection(remaining))
        selected.append(
            {
                "artifactRef": candidate["artifactRef"],
                "artifactKind": candidate["artifactKind"],
                "coveredConcernIds": covered_now,
                "capabilityIds": candidate["capabilityIds"],
            }
        )
        remaining.difference_update(covered_now)

    selected_refs = {candidate["artifactRef"] for candidate in selected}
    rejected = []
    for candidate in sorted(candidates, key=lambda item: item["artifactRef"]):
        if candidate["artifactRef"] in selected_refs:
            continue
        reasons = []
        if candidate["availability"] != "available":
            reasons.append("unavailable")
        if candidate["qualification"] != "qualified":
            reasons.append("unqualified")
        if mode not in candidate["compatibleModes"]:
            reasons.append("incompatible_mode")
        if not candidate["covered"]:
            reasons.append("no_required_coverage")
        if not reasons:
            reasons.append("not_selected_higher_structural_cost")
        rejected.append({"artifactRef": candidate["artifactRef"], "reasons": sorted(reasons)})

    gaps = [
        {
            "concernId": concern_id,
            "requiredCapabilityIds": sorted(concerns[concern_id]["requiredCapabilities"]),
            "allowedFallbackKinds": allowed_fallbacks,
        }
        for concern_id in sorted(remaining)
    ]
    status = "selected" if not remaining else ("require_context" if allowed_fallbacks else "hold")
    return {
        "kind": "artifact-reuse-resolution-decision/v1",
        "requestRevision": revision,
        "selectedMode": mode,
        "status": status,
        "selectedArtifacts": selected,
        "uncoveredConcernIds": sorted(remaining),
        "capabilityGaps": gaps,
        "rejectedCandidates": rejected,
        "authorityEffect": "none",
    }
