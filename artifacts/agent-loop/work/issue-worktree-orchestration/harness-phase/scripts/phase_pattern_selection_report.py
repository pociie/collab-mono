#!/usr/bin/env python3
"""Generate a report-only harness phase pattern selection report.

This script is intentionally advisory. It reads a phase candidate JSON file and
the canonical pattern vocabulary, then prints a JSON report with a recommended
primary pattern, nested patterns, reasons, and findings.

It must not be used as a hard gate unless the harness loop package is hardened
through the documented lifecycle process.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[5]
DEFAULT_VOCABULARY = ROOT / "artifacts" / "loop-architecture" / "package" / "harness-phase-contract" / "vocabularies" / "phase-pattern-selection-vocabulary.json"

PATTERNS = (
    "pipeline",
    "fan_out_fan_in",
    "expert_pool",
    "generator_validator",
    "supervisor",
    "hierarchical_delegation",
)


def load_json(path: Path) -> dict[str, Any]:
    with path.open(encoding="utf-8") as file:
        data = json.load(file)
    if not isinstance(data, dict):
        raise ValueError(f"expected object JSON: {path}")
    return data


def as_list(data: dict[str, Any], key: str) -> list[Any]:
    value = data.get(key, [])
    return value if isinstance(value, list) else []


def non_empty(data: dict[str, Any], key: str) -> bool:
    value = data.get(key)
    if isinstance(value, str):
        return bool(value.strip())
    if isinstance(value, list):
        return len(value) > 0
    return value is not None


def score_patterns(candidate: dict[str, Any]) -> dict[str, int]:
    scores = dict.fromkeys(PATTERNS, 0)
    input_kinds = {str(item) for item in as_list(candidate, "inputEvidenceKinds")}
    output_kinds = {str(item) for item in as_list(candidate, "outputContractKinds")}
    communication = {str(item) for item in as_list(candidate, "communicationMethods")}
    validation = {str(item) for item in as_list(candidate, "validationMethods")}
    roles = {str(item) for item in as_list(candidate, "agentRoles")}
    role_count = int(candidate.get("agentRoleCount") or len(roles))

    if non_empty(candidate, "orderedDependencies") or "previous_phase_output" in input_kinds:
        scores["pipeline"] += 4
    if {"gate", "readiness", "review"} & output_kinds:
        scores["pipeline"] += 1

    if role_count >= 2 and ({"aggregation", "quorum", "veto", "synthesis"} & communication):
        scores["fan_out_fan_in"] += 4
    if {"review", "quality", "risk", "security"} & output_kinds:
        scores["fan_out_fan_in"] += 1

    if {"routing", "route", "selection"} & output_kinds or "route_mediation" in communication:
        scores["expert_pool"] += 4
    if {"router", "specialist"} & roles:
        scores["expert_pool"] += 2

    if {"rubric", "schema", "test", "policy"} & set(str(item) for item in validation):
        scores["generator_validator"] += 3
    if {"generator", "validator", "evaluator", "optimizer"} & roles:
        scores["generator_validator"] += 3

    if {"delegation", "worker_output", "dynamic_assignment"} & communication:
        scores["supervisor"] += 4
    if {"supervisor", "worker", "synthesis_agent"} & roles:
        scores["supervisor"] += 2

    if {"coordinator", "domain_lead", "team_lead"} & roles:
        scores["hierarchical_delegation"] += 4
    if role_count >= 6:
        scores["hierarchical_delegation"] += 2

    return scores


def recommended_patterns(scores: dict[str, int]) -> tuple[str, list[str], str]:
    ranked = sorted(scores.items(), key=lambda item: (-item[1], item[0]))
    primary, primary_score = ranked[0]
    nested = [pattern for pattern, score in ranked[1:] if score > 0 and primary_score - score <= 2]
    if primary_score >= 5:
        confidence = "high"
    elif primary_score >= 3:
        confidence = "medium"
    else:
        confidence = "low"
    return primary, nested, confidence


def findings(candidate: dict[str, Any], primary: str) -> list[dict[str, str]]:
    result: list[dict[str, str]] = []
    roles = as_list(candidate, "agentRoles")
    role_count = int(candidate.get("agentRoleCount") or len(roles))
    communication = {str(item) for item in as_list(candidate, "communicationMethods")}
    validation = {str(item) for item in as_list(candidate, "validationMethods")}
    interruption = as_list(candidate, "interruptionKinds")
    observation = as_list(candidate, "observationKinds")
    owner_notes = " ".join(str(item).lower() for item in as_list(candidate, "ownershipNotes"))

    if role_count > 5 and primary != "hierarchical_delegation":
        result.append(finding("agent_inflation", "Agent count is high without a hierarchical primary pattern."))

    if role_count > 1 and len(set(str(role) for role in roles)) <= 1:
        result.append(finding("fake_specialization", "Multiple agent roles appear to share the same role name."))

    if primary in {"supervisor", "generator_validator", "hierarchical_delegation"}:
        has_budget = non_empty(candidate, "budget") or "budget" in communication or "maximum_iteration" in validation
        if not has_budget:
            result.append(finding("unbounded_orchestration", "Selected pattern needs a budget, cap, or stop condition."))

    if primary == "fan_out_fan_in" and not ({"aggregation", "quorum", "veto", "synthesis"} & communication):
        result.append(finding("missing_aggregation_policy", "Fan-out/Fan-in needs an aggregation policy."))

    if not interruption:
        result.append(finding("missing_interruption_policy", "No structured interruption kinds were provided."))

    if not observation:
        result.append(finding("missing_observation_policy", "No observation kinds were provided."))

    if "unclear" in owner_notes or "multiple owner" in owner_notes:
        result.append(finding("boundary_owner_unclear", "Ownership notes indicate an unclear boundary."))

    if "public contract" in owner_notes or "socket payload" in owner_notes:
        result.append(finding("public_contract_risk", "Ownership notes mention public contract or socket payload risk."))

    if "hard gate" in owner_notes:
        result.append(finding("hard_gate_too_early", "Ownership notes mention hard gate behavior."))

    if "hidden memory" in owner_notes:
        result.append(finding("hidden_memory_dependency", "Ownership notes mention hidden memory dependency."))

    if mentions_unowned_technology(owner_notes):
        result.append(finding("technology_leak", "Ownership notes mention concrete technology detail."))

    return result


def finding(identifier: str, reason: str) -> dict[str, str]:
    return {"id": identifier, "reason": reason}


def mentions_unowned_technology(owner_notes: str) -> bool:
    if not any(term in owner_notes for term in ("sdk", "socket", "filesystem", "storage", "nestjs")):
        return False
    return not any(
        phrase in owner_notes
        for phrase in (
            "outside domain",
            "stay outside",
            "stays outside",
            "outside the domain",
            "not owned",
        )
    )


def reason_for(primary: str, scores: dict[str, int]) -> list[str]:
    reasons = [f"{primary} received the highest heuristic score ({scores[primary]})."]
    if scores[primary] == 0:
        reasons.append("No strong pattern signal was found; treat this report as low-confidence evidence.")
    return reasons


def report(candidate: dict[str, Any], vocabulary: dict[str, Any]) -> dict[str, Any]:
    scores = score_patterns(candidate)
    primary, nested, confidence = recommended_patterns(scores)
    return {
        "phaseId": candidate.get("phaseId", "unknown"),
        "phaseName": candidate.get("phaseName", "Unknown Phase"),
        "status": vocabulary.get("status", "report_only"),
        "recommendedPrimaryPattern": primary,
        "nestedPatterns": nested,
        "confidence": confidence,
        "reasons": reason_for(primary, scores),
        "findings": findings(candidate, primary),
        "scorecard": scores,
        "recommendedNextAction": "Use this report as advisory evidence for phase contract review; do not treat it as a hard gate.",
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidate", type=Path, help="Phase candidate JSON input.")
    parser.add_argument(
        "--vocabulary",
        type=Path,
        default=DEFAULT_VOCABULARY,
        help="Pattern vocabulary JSON. Defaults to artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-pattern-selection-vocabulary.json.",
    )
    parser.add_argument("--pretty", action="store_true", help="Pretty-print the report JSON.")
    args = parser.parse_args()

    candidate = load_json(args.candidate)
    vocabulary = load_json(args.vocabulary)
    output = report(candidate, vocabulary)
    print(json.dumps(output, ensure_ascii=False, indent=2 if args.pretty else None))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
