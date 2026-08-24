#!/usr/bin/env python3
"""Check deterministic invariants of prompt-how-context/v1."""

from __future__ import annotations

import argparse
import copy
import hashlib
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
FACET_CATALOG = ROOT / "vocabularies/how-context-facet-catalog.json"
METRIC_CATALOG = ROOT / "vocabularies/how-context-metric-catalog.json"
RUBRIC_CATALOG = ROOT / "vocabularies/ephemeral-how-rubric.json"

FACETS = {
    "situation",
    "background",
    "target",
    "constraints",
    "considerations",
    "execution_expectation",
    "evidence",
    "avoidance",
}
MATERIAL = {"critical", "high", "medium"}
UNRESOLVED_COVERAGE = {"partial", "missing", "conflicting"}
OPEN_GAP_STATES = {"open", "selected", "retained", "blocked"}
PROTECTED_KINDS = {"mandatory", "qualifying"}
BLOCKING_ANCHORS = {"unavailable", "conflicting", "fails_mandatory"}
READY_DISPOSITIONS = {"ready", "ready_with_disclosed_assumption"}
ROUTE_TO_TERMINAL = {
    "user_context_required": "needs_user_context",
    "project_context_required": "needs_project_context",
    "external_context_required": "needs_external_context",
}
CHANGE_RANK = {"high": 0, "medium": 1, "low": 2, "none": 3}
BURDEN_RANK = {"low": 0, "medium": 1, "high": 2}
FORBIDDEN_KEYS = {
    "rawprompt",
    "prompttext",
    "promptbody",
    "rawquestion",
    "questiontext",
    "messages",
    "transcript",
    "chainofthought",
    "privatereasoning",
    "reasoningtrace",
    "credential",
    "credentials",
    "secret",
    "accesstoken",
    "approvaltoken",
    "runtimehandle",
    "identitywideprofile",
}
REQUIRED_TOP_LEVEL = {
    "kind",
    "schemaVersion",
    "recordId",
    "revision",
    "status",
    "authorityEffect",
    "input",
    "modeBinding",
    "facets",
    "gaps",
    "clarification",
    "assumptions",
    "rubric",
    "projection",
    "observations",
    "terminal",
    "integrity",
}


def load_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def normalized_key(key: str) -> str:
    return re.sub(r"[^a-z]", "", key.lower())


def forbidden_fields(value: Any, pointer: str = "$") -> list[str]:
    found: list[str] = []
    if isinstance(value, dict):
        for key, child in value.items():
            if normalized_key(key) in FORBIDDEN_KEYS:
                found.append(f"{pointer}.{key}")
            found.extend(forbidden_fields(child, f"{pointer}.{key}"))
    elif isinstance(value, list):
        for index, child in enumerate(value):
            found.extend(forbidden_fields(child, f"{pointer}[{index}]"))
    elif isinstance(value, str):
        if re.search(r"(?:^|\s)/(?:Users|home)/[^\s]+", value):
            found.append(pointer)
        if re.search(r"\b(?:gh[pousr]_|sk-[A-Za-z0-9_-]{12,})", value):
            found.append(pointer)
    return found


def canonical_digest(value: dict[str, Any]) -> str:
    candidate = copy.deepcopy(value)
    integrity = candidate.get("integrity")
    if isinstance(integrity, dict):
        integrity.pop("digest", None)
    encoded = json.dumps(
        candidate,
        ensure_ascii=False,
        sort_keys=True,
        separators=(",", ":"),
    ).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


def parse_time(value: Any, label: str, issues: list[str]) -> datetime | None:
    if not isinstance(value, str):
        issues.append(f"{label} must be an ISO date-time")
        return None
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        if parsed.tzinfo is None:
            raise ValueError("timezone required")
        return parsed.astimezone(timezone.utc)
    except ValueError:
        issues.append(f"{label} must be an ISO date-time with timezone")
        return None


def question_rank(candidate: dict[str, Any]) -> tuple[int, int, int, int, int]:
    route_rank = {
        "user_context_required": 0,
        "project_context_required": 0,
        "external_context_required": 0,
        "assumption_permitted": 1,
    }
    return (
        0 if candidate.get("mandatoryBoundary") else 1,
        CHANGE_RANK.get(str(candidate.get("expectedApproachChange")), 9),
        CHANGE_RANK.get(str(candidate.get("expectedSuccessChange")), 9),
        route_rank.get(str(candidate.get("authoritativeRoute")), 9),
        BURDEN_RANK.get(str(candidate.get("burden")), 9),
    )


def check_catalogs(issues: list[str]) -> tuple[set[str], dict[str, str]]:
    facets = load_json(FACET_CATALOG)
    metrics = load_json(METRIC_CATALOG)
    rubric = load_json(RUBRIC_CATALOG)

    catalog_facets = [item.get("id") for item in facets.get("facets", [])]
    if set(catalog_facets) != FACETS or len(catalog_facets) != len(FACETS):
        issues.append("facet catalog must define the exact eight facets once")

    metric_ids = {str(item.get("id")) for item in metrics.get("metrics", [])}
    if len(metric_ids) != len(metrics.get("metrics", [])) or len(metric_ids) < 10:
        issues.append("metric catalog ids must be unique and cover the operating families")
    if metrics.get("unknownIsZero") is not False or metrics.get("universalThresholds") is not False:
        issues.append("metric catalog must preserve unknown and forbid universal thresholds")

    criteria = rubric.get("criteria", [])
    criterion_kinds = {str(item.get("id")): str(item.get("kind")) for item in criteria}
    if len(criterion_kinds) != len(criteria):
        issues.append("ephemeral rubric criterion ids must be unique")
    if rubric.get("aggregateScoreAllowed") is not False:
        issues.append("ephemeral rubric may not allow an aggregate score")
    return metric_ids, criterion_kinds


def check(value: dict[str, Any]) -> list[str]:
    issues: list[str] = []
    metric_ids, criterion_kinds = check_catalogs(issues)

    missing = sorted(REQUIRED_TOP_LEVEL - set(value))
    extra = sorted(set(value) - REQUIRED_TOP_LEVEL)
    if missing:
        issues.append(f"missing top-level fields: {', '.join(missing)}")
    if extra:
        issues.append(f"unknown top-level fields: {', '.join(extra)}")
    if value.get("kind") != "prompt-how-context/v1":
        issues.append("kind must be prompt-how-context/v1")
    if value.get("schemaVersion") != 1:
        issues.append("schemaVersion must be 1")
    if value.get("status") != "report_only" or value.get("authorityEffect") != "none":
        issues.append("How-context records are report_only with authorityEffect none")

    mode = value.get("modeBinding") if isinstance(value.get("modeBinding"), dict) else {}
    if mode.get("selectionOwnedByCaller") is not True or mode.get("mayChangeMode") is not False:
        issues.append("How-context must consume caller mode and may not select or change it")

    facet_rows = value.get("facets") if isinstance(value.get("facets"), list) else []
    facet_by_id: dict[str, dict[str, Any]] = {}
    for row in facet_rows:
        if not isinstance(row, dict):
            issues.append("facet entries must be objects")
            continue
        facet_id = str(row.get("facetId"))
        if facet_id in facet_by_id:
            issues.append(f"duplicate facet: {facet_id}")
        facet_by_id[facet_id] = row
        observations = row.get("sourceObservations") if isinstance(row.get("sourceObservations"), list) else []
        coverage = row.get("coverage")
        if coverage == "supported" and not observations:
            issues.append(f"supported facet {facet_id} requires source observations")
        if coverage == "supported" and observations and all(
            isinstance(item, dict) and item.get("sourceClass") == "model_hypothesis"
            for item in observations
        ):
            issues.append(f"model hypothesis cannot be the sole support for facet {facet_id}")
        for observation in observations:
            if not isinstance(observation, dict):
                issues.append(f"facet {facet_id} has a non-object observation")
                continue
            if observation.get("sourceClass") == "model_hypothesis" and observation.get("userSpecific") is True:
                issues.append(f"model hypothesis cannot assert user-specific context in facet {facet_id}")
        if coverage == "not_applicable" and row.get("applicability") != "not_applicable":
            issues.append(f"facet {facet_id} not_applicable coverage requires matching applicability")
        if row.get("applicability") == "not_applicable" and row.get("contextNeed") != "none":
            issues.append(f"facet {facet_id} not_applicable may not request context")
        if coverage in UNRESOLVED_COVERAGE and row.get("materiality") in MATERIAL and row.get("contextNeed") == "none":
            issues.append(f"material unresolved facet {facet_id} requires a typed context need")

    if set(facet_by_id) != FACETS or len(facet_rows) != len(FACETS):
        missing_facets = sorted(FACETS - set(facet_by_id))
        extra_facets = sorted(set(facet_by_id) - FACETS)
        issues.append(f"record must contain the exact eight facets; missing={missing_facets} extra={extra_facets}")

    gaps = value.get("gaps") if isinstance(value.get("gaps"), list) else []
    gap_by_id: dict[str, dict[str, Any]] = {}
    for gap in gaps:
        if not isinstance(gap, dict):
            issues.append("gap entries must be objects")
            continue
        gap_id = str(gap.get("gapId"))
        if gap_id in gap_by_id:
            issues.append(f"duplicate gap: {gap_id}")
        gap_by_id[gap_id] = gap
        facet = facet_by_id.get(str(gap.get("facetId")))
        if not facet:
            issues.append(f"gap {gap_id} references an unknown facet")
            continue
        if gap.get("route") != facet.get("contextNeed"):
            issues.append(f"gap {gap_id} route must match facet contextNeed")
        branch_refs = gap.get("branchSignatureRefs") if isinstance(gap.get("branchSignatureRefs"), list) else []
        if gap.get("plausibleBranchCount") != len(branch_refs):
            issues.append(f"gap {gap_id} branch count must match opaque signature refs")
        if gap.get("materiality") in MATERIAL and len(branch_refs) < 2:
            issues.append(f"material gap {gap_id} requires at least two divergent approach signatures")
        if gap.get("status") in OPEN_GAP_STATES and not gap.get("decisionImpacts"):
            issues.append(f"open gap {gap_id} requires decision impacts")

    for facet_id, facet in facet_by_id.items():
        needs_gap = (
            facet.get("coverage") in UNRESOLVED_COVERAGE
            and facet.get("materiality") in MATERIAL
        )
        matching = [gap for gap in gaps if isinstance(gap, dict) and gap.get("facetId") == facet_id and gap.get("status") != "superseded"]
        if needs_gap and not matching:
            issues.append(f"material unresolved facet {facet_id} requires a non-superseded gap")

    clarification = value.get("clarification") if isinstance(value.get("clarification"), dict) else {}
    candidates = clarification.get("questionCandidates") if isinstance(clarification.get("questionCandidates"), list) else []
    selected = [item for item in candidates if isinstance(item, dict) and item.get("selected") is True]
    selected_refs = {str(item.get("questionRef")) for item in selected}
    declared_selected = set(clarification.get("selectedQuestionRefs", [])) if isinstance(clarification.get("selectedQuestionRefs"), list) else set()
    if selected_refs != declared_selected:
        issues.append("selectedQuestionRefs must exactly match selected candidate flags")
    max_questions = clarification.get("maxQuestionsPerRound")
    if not isinstance(max_questions, int) or not 1 <= max_questions <= 3:
        issues.append("maxQuestionsPerRound must be between one and three")
    elif len(selected) > max_questions:
        issues.append("selected questions exceed maxQuestionsPerRound")

    candidates_by_gap: dict[str, list[dict[str, Any]]] = {}
    for candidate in candidates:
        if not isinstance(candidate, dict):
            issues.append("question candidates must be objects")
            continue
        gap_ref = str(candidate.get("gapRef"))
        candidates_by_gap.setdefault(gap_ref, []).append(candidate)
        gap = gap_by_id.get(gap_ref)
        if not gap:
            issues.append(f"question candidate references unknown gap {gap_ref}")
        elif candidate.get("authoritativeRoute") != gap.get("route"):
            issues.append(f"question {candidate.get('questionRef')} route must match its gap")
        if candidate.get("selected") and candidate.get("leadingRisk") == "high":
            issues.append(f"selected question {candidate.get('questionRef')} has high leading risk")

    for gap_ref, group in candidates_by_gap.items():
        chosen = [candidate for candidate in group if candidate.get("selected")]
        if len(chosen) > 1:
            issues.append(f"gap {gap_ref} may select at most one question")
        if chosen:
            best = min(question_rank(candidate) for candidate in group)
            if question_rank(chosen[0]) != best:
                issues.append(f"gap {gap_ref} did not select the lexicographically best question")

    for gap_id, gap in gap_by_id.items():
        candidate_refs = set(gap.get("questionCandidateRefs", [])) if isinstance(gap.get("questionCandidateRefs"), list) else set()
        actual_refs = {str(candidate.get("questionRef")) for candidate in candidates_by_gap.get(gap_id, [])}
        if candidate_refs != actual_refs:
            issues.append(f"gap {gap_id} questionCandidateRefs do not match clarification candidates")
        selected_ref = gap.get("selectedQuestionRef")
        if selected_ref is not None and selected_ref not in selected_refs:
            issues.append(f"gap {gap_id} selectedQuestionRef is not selected")

    assumptions = value.get("assumptions") if isinstance(value.get("assumptions"), list) else []
    assumption_by_ref: dict[str, dict[str, Any]] = {}
    for assumption in assumptions:
        if not isinstance(assumption, dict):
            issues.append("assumptions must be objects")
            continue
        ref = str(assumption.get("assumptionRef"))
        assumption_by_ref[ref] = assumption
        if assumption.get("sourceClass") != "model_hypothesis":
            issues.append(f"assumption {ref} must remain a model_hypothesis")
        if assumption.get("userSpecific") is True:
            issues.append(f"assumption {ref} may not infer user-specific context")

    rubric = value.get("rubric") if isinstance(value.get("rubric"), dict) else {}
    if rubric.get("aggregateScoreAllowed") is not False:
        issues.append("rubric aggregate scores are forbidden")
    created = parse_time(rubric.get("createdAt"), "rubric.createdAt", issues)
    expires = parse_time(rubric.get("expiresAt"), "rubric.expiresAt", issues)
    if created and expires:
        ttl_hours = (expires - created).total_seconds() / 3600
        if ttl_hours <= 0 or ttl_hours > 168:
            issues.append("ephemeral rubric expiry must be after creation and within 168 hours")
    criteria = rubric.get("criteria") if isinstance(rubric.get("criteria"), list) else []
    observed_criteria: dict[str, dict[str, Any]] = {}
    for criterion in criteria:
        if not isinstance(criterion, dict):
            issues.append("rubric criteria must be objects")
            continue
        criterion_id = str(criterion.get("criterionId"))
        if criterion_id in observed_criteria:
            issues.append(f"duplicate rubric criterion: {criterion_id}")
        observed_criteria[criterion_id] = criterion
        expected_kind = criterion_kinds.get(criterion_id)
        if expected_kind is None:
            issues.append(f"unknown rubric criterion: {criterion_id}")
        elif criterion.get("kind") != expected_kind:
            issues.append(f"criterion {criterion_id} kind must match vocabulary")
        if criterion.get("anchor") in BLOCKING_ANCHORS and criterion.get("nextActionRef") is None:
            issues.append(f"blocking criterion {criterion_id} requires nextActionRef")
    if set(observed_criteria) != set(criterion_kinds):
        issues.append("rubric must retain every vocabulary criterion exactly once")

    projection = value.get("projection") if isinstance(value.get("projection"), dict) else {}
    for field in ("promptBodyStored", "privateReasoningStored", "transcriptStored"):
        if projection.get(field) is not False:
            issues.append(f"projection.{field} must be false")

    observations = value.get("observations") if isinstance(value.get("observations"), dict) else {}
    records = observations.get("metricRecords") if isinstance(observations.get("metricRecords"), list) else []
    record_ids: set[str] = set()
    for record in records:
        if not isinstance(record, dict):
            issues.append("metric records must be objects")
            continue
        metric_id = str(record.get("metricId"))
        if metric_id in record_ids:
            issues.append(f"duplicate metric record: {metric_id}")
        record_ids.add(metric_id)
        if metric_id not in metric_ids:
            issues.append(f"unknown metric id: {metric_id}")
        state = record.get("state")
        if state == "observed":
            if record.get("value") is None or record.get("populationRef") is None or record.get("windowRef") is None:
                issues.append(f"observed metric {metric_id} requires value, population, and window")
            if record.get("unit") == "ratio" and record.get("denominator") is None:
                issues.append(f"observed ratio {metric_id} requires a denominator")
        elif state == "unavailable" and any(record.get(field) is not None for field in ("value", "numerator", "denominator")):
            issues.append(f"unavailable metric {metric_id} must preserve null observations")
        limitations = record.get("limitationRefs")
        if not isinstance(limitations, list) or not limitations:
            issues.append(f"metric {metric_id} requires limitation refs")
    if record_ids != metric_ids:
        issues.append("observations must retain every metric catalog id exactly once")

    outcome_join = observations.get("acceptedOutcomeJoin") if isinstance(observations.get("acceptedOutcomeJoin"), dict) else {}
    if outcome_join.get("state") == "complete" and outcome_join.get("outcomeRef") is None:
        issues.append("complete accepted-outcome join requires outcomeRef")

    terminal = value.get("terminal") if isinstance(value.get("terminal"), dict) else {}
    disposition = terminal.get("disposition")
    unresolved_refs = set(terminal.get("unresolvedGapRefs", [])) if isinstance(terminal.get("unresolvedGapRefs"), list) else set()
    actual_unresolved = {gap_id for gap_id, gap in gap_by_id.items() if gap.get("status") in OPEN_GAP_STATES}
    if unresolved_refs != actual_unresolved:
        issues.append("terminal unresolvedGapRefs must exactly match open gap states")

    blocking_criteria = [
        item for item in observed_criteria.values()
        if item.get("kind") in PROTECTED_KINDS and item.get("anchor") in BLOCKING_ANCHORS
    ]
    material_open = [
        gap for gap in gap_by_id.values()
        if gap.get("materiality") in MATERIAL and gap.get("status") in OPEN_GAP_STATES
    ]
    if disposition in READY_DISPOSITIONS and (blocking_criteria or material_open):
        issues.append("ready disposition cannot hide protected rubric failures or material open gaps")

    for route, expected_terminal in ROUTE_TO_TERMINAL.items():
        if disposition == expected_terminal:
            matching = [gap for gap in material_open if gap.get("route") == route]
            if not matching:
                issues.append(f"{expected_terminal} requires a matching unresolved material gap")

    terminal_assumptions = set(terminal.get("assumptionRefs", [])) if isinstance(terminal.get("assumptionRefs"), list) else set()
    if disposition == "ready_with_disclosed_assumption":
        if not terminal_assumptions:
            issues.append("ready_with_disclosed_assumption requires assumption refs")
        for ref in terminal_assumptions:
            assumption = assumption_by_ref.get(ref)
            if not assumption:
                issues.append(f"terminal references unknown assumption {ref}")
            elif assumption.get("disposition") != "disclosed_accepted" or assumption.get("disclosed") is not True or assumption.get("reversible") is not True:
                issues.append(f"ready assumption {ref} must be disclosed, accepted, and reversible")
    elif terminal_assumptions:
        issues.append("terminal assumptionRefs require ready_with_disclosed_assumption")

    if disposition in {"needs_user_context", "needs_project_context", "needs_external_context", "bounded_incomplete"}:
        if terminal.get("nextOwnerRef") is None or terminal.get("nextActionRef") is None:
            issues.append(f"{disposition} requires next owner and action refs")

    prohibited = forbidden_fields(value)
    if prohibited:
        issues.append("forbidden content-bearing or non-portable fields: " + ", ".join(sorted(prohibited)))

    integrity = value.get("integrity") if isinstance(value.get("integrity"), dict) else {}
    if integrity.get("algorithm") != "sha256":
        issues.append("integrity algorithm must be sha256")
    observed_digest = str(integrity.get("digest", ""))
    expected_digest = "sha256:" + canonical_digest(value)
    if observed_digest != expected_digest:
        issues.append(f"integrity.digest mismatch: expected {expected_digest}")
    return issues


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--pretty", action="store_true")
    parser.add_argument("--print-digest", action="store_true")
    args = parser.parse_args()

    value = load_json(args.input)
    if args.print_digest:
        print("sha256:" + canonical_digest(value))
        return 0
    issues = check(value)
    report = {
        "kind": "prompt-how-context-check-report/v1",
        "input": args.input.as_posix(),
        "status": "pass" if not issues else "fail",
        "authorityEffect": "none",
        "issues": issues,
    }
    print(json.dumps(report, ensure_ascii=False, indent=2 if args.pretty else None, sort_keys=True))
    return 0 if not issues else 1


if __name__ == "__main__":
    raise SystemExit(main())
