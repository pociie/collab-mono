#!/usr/bin/env python3
"""Produce a deterministic local team-work admission decision."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path
from typing import Any

INPUT_VERSION = "team-work-admission-input/v1"
OUTPUT_VERSION = "team-work-admission-decision/v1"
EXPLICIT_COMMANDS = {"/task-assignment", "$task-assignment"}
ROLE_ORDER = (
    "Domain Steward",
    "Delivery DRI",
    "Contributor",
    "Review Partner",
    "Integration Owner",
    "Product Decision Owner",
    "Effect Owner",
)
WORK_CATEGORIES = {
    "discover_and_frame",
    "model_and_decide",
    "plan_and_coordinate",
    "implement_and_migrate",
    "validate_and_review",
    "integrate_and_deliver",
    "operate_and_observe",
    "recover_and_learn",
}
REVIEW_CATEGORIES = {
    "model_and_decide",
    "implement_and_migrate",
    "validate_and_review",
    "integrate_and_deliver",
    "operate_and_observe",
    "recover_and_learn",
}


class ContractError(ValueError):
    """Raised when portable input cannot satisfy the v1 contract."""


def canonical_bytes(value: Any) -> bytes:
    return json.dumps(
        value, ensure_ascii=False, sort_keys=True, separators=(",", ":")
    ).encode("utf-8")


def digest(value: Any) -> str:
    return hashlib.sha256(canonical_bytes(value)).hexdigest()


def load_object(path: Path) -> dict[str, Any]:
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, dict):
        raise ContractError(f"{path} must contain a JSON object")
    return value


def require_mapping(value: Any, name: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ContractError(f"{name} must be an object")
    return value


def require_list(value: Any, name: str) -> list[Any]:
    if not isinstance(value, list):
        raise ContractError(f"{name} must be an array")
    return value


def require_text(value: Any, name: str) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ContractError(f"{name} must be a non-empty string")
    return value.strip()


def validate_input(value: dict[str, Any]) -> None:
    if value.get("schemaVersion") != INPUT_VERSION:
        raise ContractError(f"schemaVersion must be {INPUT_VERSION}")
    invocation = require_mapping(value.get("invocation"), "invocation")
    if not isinstance(invocation.get("command"), str):
        raise ContractError("invocation.command must be a string")
    if not isinstance(invocation.get("explicit"), bool):
        raise ContractError("invocation.explicit must be a boolean")

    work = require_mapping(value.get("workItem"), "workItem")
    for field in ("id", "title", "objective", "requester", "requesterTeam"):
        require_text(work.get(field), f"workItem.{field}")
    category = require_text(work.get("workCategory"), "workItem.workCategory")
    if category not in WORK_CATEGORIES:
        raise ContractError(f"unsupported work category: {category}")
    for field in ("sourceDelivery", "materialTradeoff", "effectful"):
        if field in work and not isinstance(work[field], bool):
            raise ContractError(f"workItem.{field} must be a boolean")

    availability = require_mapping(value.get("availability"), "availability")
    require_list(
        availability.get("unavailablePeople"), "availability.unavailablePeople"
    )
    require_list(availability.get("unavailableRoles"), "availability.unavailableRoles")
    require_mapping(availability.get("roleCandidates"), "availability.roleCandidates")

    capacity = require_mapping(value.get("capacity"), "capacity")
    for field in ("workerSlots", "reviewSlots", "integrationSlots"):
        count = capacity.get(field)
        if not isinstance(count, int) or isinstance(count, bool) or count < 0:
            raise ContractError(f"capacity.{field} must be a non-negative integer")

    schedule = require_mapping(value.get("schedule"), "schedule")
    for field in ("iteration", "targetDate", "estimate", "iterationCapacity"):
        if field not in schedule:
            raise ContractError(f"schedule.{field} is required")
    committed = schedule.get("committedEstimate")
    if (
        not isinstance(committed, (int, float))
        or isinstance(committed, bool)
        or committed < 0
    ):
        raise ContractError("schedule.committedEstimate must be a non-negative number")


def validate_registry(registry: dict[str, Any]) -> None:
    if registry.get("schemaVersion") != "github-team-responsibility-registry/v1":
        raise ContractError("unsupported team responsibility registry")
    teams = registry.get("teams")
    if not isinstance(teams, list) or not teams:
        raise ContractError("registry.teams must contain at least one team")


def required_roles(work: dict[str, Any]) -> list[str]:
    category = work["workCategory"]
    roles = {"Domain Steward", "Delivery DRI", "Contributor"}
    if category in REVIEW_CATEGORIES:
        roles.add("Review Partner")
    if category in {"discover_and_frame", "model_and_decide"} or work.get(
        "materialTradeoff", False
    ):
        roles.add("Product Decision Owner")
    if category == "integrate_and_deliver" or work.get("sourceDelivery", False):
        roles.add("Integration Owner")
    if category == "operate_and_observe" or work.get("effectful", False):
        roles.add("Effect Owner")
    return [role for role in ROLE_ORDER if role in roles]


def select_team(
    work: dict[str, Any], teams: list[dict[str, Any]], automatic: bool
) -> tuple[str | None, dict[str, Any]]:
    by_slug = {team.get("slug"): team for team in teams}
    if not automatic:
        requester_team = work["requesterTeam"]
        if requester_team not in by_slug:
            return None, {
                "state": "unknown_requester_team",
                "candidates": [],
                "evidence": [f"requesterTeam:{requester_team}"],
            }
        return requester_team, {
            "state": "requester_team_retained",
            "candidates": [requester_team],
            "evidence": ["automatic routing was not explicitly invoked"],
        }

    requested = work.get("requestedTeam")
    if requested:
        if requested not in by_slug:
            return None, {
                "state": "unknown_requested_team",
                "candidates": [],
                "evidence": [f"requestedTeam:{requested}"],
            }
        return requested, {
            "state": "explicit_team_selected",
            "candidates": [requested],
            "evidence": [f"requestedTeam:{requested}"],
        }

    haystack = f"{work['title']} {work['objective']}".casefold()
    scores: dict[str, int] = {}
    matches: dict[str, list[str]] = {}
    for team in teams:
        slug = require_text(team.get("slug"), "registry team slug")
        cues = [
            str(cue).strip() for cue in team.get("routingCues", []) if str(cue).strip()
        ]
        matched = [cue for cue in cues if cue.casefold() in haystack]
        scores[slug] = len(matched)
        matches[slug] = matched
    best = max(scores.values(), default=0)
    candidates = sorted(
        slug for slug, score in scores.items() if score == best and score > 0
    )
    if len(candidates) != 1:
        return None, {
            "state": (
                "ambiguous_team_routing" if candidates else "no_team_routing_evidence"
            ),
            "candidates": candidates,
            "evidence": [f"{slug}:{','.join(matches[slug])}" for slug in candidates],
        }
    selected = candidates[0]
    return selected, {
        "state": "routing_cue_selected",
        "candidates": candidates,
        "evidence": [f"{selected}:{cue}" for cue in matches[selected]],
    }


def first_runtime_candidate(
    role: str, availability: dict[str, Any], primary_team: str, requester: str
) -> tuple[str | None, str]:
    candidates = availability.get("roleCandidates", {}).get(role, [])
    if not isinstance(candidates, list):
        return None, "invalid_runtime_candidates"
    for candidate in candidates:
        if not isinstance(candidate, dict) or not candidate.get("available"):
            continue
        login = candidate.get("login")
        teams = candidate.get("teams", [])
        if not isinstance(login, str) or not login:
            continue
        if role == "Review Partner" and login == requester:
            continue
        if role == "Domain Steward" and primary_team not in teams:
            continue
        if role == "Integration Owner" and "platform-engineering" not in teams:
            continue
        return login, "runtime_candidate"
    return None, "runtime_candidate_vacant"


def assign_roles(
    work: dict[str, Any],
    registry: dict[str, Any],
    primary_team: str,
    roles: list[str],
    availability: dict[str, Any],
    automatic: bool,
) -> tuple[list[dict[str, Any]], list[str]]:
    teams = {team["slug"]: team for team in registry["teams"]}
    team = teams[primary_team]
    requester = work["requester"]
    bootstrap = registry.get("bootstrapRoleCandidates", {})
    unavailable_people = set(availability.get("unavailablePeople", []))
    unavailable_roles = set(availability.get("unavailableRoles", []))
    results: list[dict[str, Any]] = []
    missing: list[str] = []

    default_candidates = {
        "Domain Steward": team.get("domainSteward"),
        "Delivery DRI": requester,
        "Contributor": requester,
        "Review Partner": bootstrap.get("reviewPartner"),
        "Integration Owner": bootstrap.get("integrationOwner"),
        "Product Decision Owner": bootstrap.get("productDecisionOwner"),
        "Effect Owner": bootstrap.get("effectOwner"),
    }

    for role in roles:
        runtime_candidate, runtime_source = first_runtime_candidate(
            role, availability, primary_team, requester
        )
        if role in availability.get("roleCandidates", {}):
            assignee = runtime_candidate
            source = runtime_source
        elif not automatic and role != "Review Partner":
            assignee = requester
            source = "requester_owned_policy"
        else:
            assignee = default_candidates.get(role)
            source = (
                "team_registry" if role == "Domain Steward" else "bootstrap_registry"
            )
            if role in {"Delivery DRI", "Contributor"}:
                source = "requester"

        state = "assigned"
        if role in unavailable_roles:
            state = "unavailable"
        elif not assignee:
            state = "vacant"
        elif assignee in unavailable_people:
            state = "unavailable"
        elif role == "Review Partner" and assignee == requester:
            state = "ineligible_not_independent"

        results.append(
            {
                "role": role,
                "required": True,
                "assignee": assignee,
                "state": state,
                "source": source,
            }
        )
        if state != "assigned":
            missing.append(f"role:{role}:{state}")
    return results, missing


def evaluate_schedule(schedule: dict[str, Any]) -> dict[str, Any]:
    iteration = schedule.get("iteration")
    target_date = schedule.get("targetDate")
    estimate = schedule.get("estimate")
    capacity = schedule.get("iterationCapacity")
    committed = schedule.get("committedEstimate", 0)
    remaining = None if capacity is None else capacity - committed
    if not iteration:
        health = "unscheduled"
    elif estimate is None:
        health = "needs_estimate"
    elif remaining is not None and estimate > remaining:
        health = "over_capacity"
    elif not target_date:
        health = "iteration_committed_no_target"
    else:
        health = "forecast_on_track"
    return {
        "health": health,
        "iteration": iteration,
        "targetDate": target_date,
        "estimate": estimate,
        "iterationCapacity": capacity,
        "committedEstimate": committed,
        "remainingCapacity": remaining,
        "rule": "forecast_and_capacity_not_individual_productivity",
    }


def capacity_findings(
    roles: list[str], capacity: dict[str, Any], schedule: dict[str, Any]
) -> tuple[dict[str, Any], list[str]]:
    required = {
        "workerSlots": 1,
        "reviewSlots": 1 if "Review Partner" in roles else 0,
        "integrationSlots": 1 if "Integration Owner" in roles else 0,
    }
    missing = [
        f"capacity:{axis}"
        for axis, count in required.items()
        if capacity.get(axis, 0) < count
    ]
    if schedule["health"] == "over_capacity":
        missing.append("capacity:iteration_estimate")
    return {
        "required": required,
        "available": {
            axis: capacity[axis]
            for axis in ("workerSlots", "reviewSlots", "integrationSlots")
        },
        "state": "available" if not missing else "gap",
    }, missing


def issue_draft(
    work: dict[str, Any],
    mode: str,
    primary_team: str | None,
    assignments: list[dict[str, Any]],
    missing: list[str],
    schedule: dict[str, Any],
) -> dict[str, Any]:
    role_rows = "\n".join(
        f"| {item['role']} | {item['assignee'] or 'vacant'} | {item['state']} |"
        for item in assignments
    )
    body = f"""## Staffing or capacity gap

- Blocked work: `{work['id']}` — {work['title']}
- Objective: {work['objective']}
- Assignment mode: `{mode}`
- Primary team: `{primary_team or 'unresolved'}`
- Work category: `{work['workCategory']}`
- Missing requirements: {', '.join(missing)}

## Required roles

| Role | Candidate | State |
| ---- | --------- | ----- |
{role_rows}

## Schedule window

- Iteration: `{schedule['iteration'] or 'unscheduled'}`
- Target date: `{schedule['targetDate'] or 'unset'}`
- Estimate: `{schedule['estimate'] if schedule['estimate'] is not None else 'unset'}`
- Schedule health: `{schedule['health']}`

## Completion condition

Assign an eligible available member or restore bounded capacity, update the
source responsibility/Project item, rerun the local admission planner, and
retain the resulting decision digest.

## Safety

This is a local draft. Review it before manually creating a GitHub Issue. Issue
creation does not dispatch work and webhook execution remains disabled.
"""
    slug = re.sub(r"[^a-z0-9]+", "-", work["id"].casefold()).strip("-") or "work"
    return {
        "title": f"[Capacity Gap] {work['title']}",
        "suggestedFile": f"{slug}-staffing-gap.md",
        "labels": ["Task"],
        "body": body,
        "providerCreationRequiresHumanConfirmation": True,
    }


def execution_handoff(
    work: dict[str, Any],
    primary_team: str,
    assignments: list[dict[str, Any]],
    schedule: dict[str, Any],
) -> dict[str, Any]:
    return {
        "state": "admitted_not_started",
        "objective": work["objective"],
        "primaryTeam": primary_team,
        "workCategory": work["workCategory"],
        "roles": assignments,
        "schedule": schedule,
        "requiresManualStart": True,
        "protocol": [
            "Review the decision and exact Git/Orca state locally.",
            "Create or bind one Orca Run for the accepted objective.",
            "Create dependency-aware Tasks only for bounded components.",
            "Start workers in the exact accepted worktree and supervise deliveries.",
            "Treat worker completion, review, integration, and provider effects as separate decisions.",
        ],
    }


def evaluate(value: dict[str, Any], registry: dict[str, Any]) -> dict[str, Any]:
    validate_input(value)
    validate_registry(registry)
    invocation = value["invocation"]
    work = value["workItem"]
    availability = value["availability"]
    automatic = (
        invocation["explicit"] is True and invocation["command"] in EXPLICIT_COMMANDS
    )
    mode = "automatic_routing" if automatic else "requester_owned"
    primary_team, routing = select_team(work, registry["teams"], automatic)
    roles = required_roles(work)
    assignments: list[dict[str, Any]] = []
    missing: list[str] = []
    if primary_team:
        assignments, missing = assign_roles(
            work, registry, primary_team, roles, availability, automatic
        )

    schedule = evaluate_schedule(value["schedule"])
    capacity, capacity_missing = capacity_findings(roles, value["capacity"], schedule)
    missing.extend(capacity_missing)

    if primary_team is None:
        decision = "ask_human"
    elif missing:
        decision = "create_gap_issue"
    elif automatic and schedule["health"] == "needs_estimate":
        decision = "ask_human"
    elif automatic:
        decision = "execute_now"
    else:
        decision = "requester_owned"

    output: dict[str, Any] = {
        "schemaVersion": OUTPUT_VERSION,
        "inputDigest": digest(value),
        "registryDigest": digest(registry),
        "workItemId": work["id"],
        "assignmentMode": mode,
        "decision": decision,
        "primaryTeam": primary_team,
        "workCategory": work["workCategory"],
        "routing": routing,
        "roleAssignments": assignments,
        "missingRequirements": missing,
        "capacity": capacity,
        "schedule": schedule,
        "authority": {
            "explicitCommandAliases": sorted(EXPLICIT_COMMANDS),
            "automaticRouting": automatic,
            "automaticOrcaDispatch": False,
            "automaticGitHubIssueCreation": False,
            "webhookExecution": False,
            "providerEffects": False,
        },
        "nextActions": [],
    }
    if decision == "create_gap_issue":
        output["issueDraft"] = issue_draft(
            work, mode, primary_team, assignments, missing, schedule
        )
        output["nextActions"] = [
            "Review the local staffing-gap draft.",
            "Create or update a GitHub Issue only after human confirmation.",
            "Rerun admission after staffing or capacity changes.",
        ]
    elif decision == "execute_now" and primary_team:
        output["executionHandoff"] = execution_handoff(
            work, primary_team, assignments, schedule
        )
        output["nextActions"] = [
            "Review the local execution handoff.",
            "Refresh exact Git, Orca, and role/capacity state.",
            "Start the accepted workflow manually; do not wait for a webhook.",
        ]
    elif decision == "requester_owned":
        output["nextActions"] = [
            "Keep the requester as Delivery DRI and contributor inside the requester team.",
            "Do not create team Tasks or automatically redistribute the work.",
            "Escalate only if a required independent or effect role is introduced.",
        ]
    else:
        output["nextActions"] = [
            "Ask a human to resolve the routing or schedule ambiguity.",
            "Rerun the planner with an exact requestedTeam or estimate.",
        ]
    return output


def write_outputs(output: dict[str, Any], output_dir: Path) -> None:
    output_dir.mkdir(parents=True, exist_ok=True)
    (output_dir / "decision.json").write_text(
        json.dumps(output, ensure_ascii=False, indent=2, sort_keys=True) + "\n",
        encoding="utf-8",
    )
    draft = output.get("issueDraft")
    if isinstance(draft, dict):
        (output_dir / "staffing-gap-issue.md").write_text(
            str(draft["body"]), encoding="utf-8"
        )
    handoff = output.get("executionHandoff")
    if isinstance(handoff, dict):
        (output_dir / "execution-handoff.json").write_text(
            json.dumps(handoff, ensure_ascii=False, indent=2, sort_keys=True) + "\n",
            encoding="utf-8",
        )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--registry", required=True, type=Path)
    parser.add_argument("--output-dir", type=Path)
    parser.add_argument("--pretty", action="store_true")
    args = parser.parse_args()
    try:
        value = load_object(args.input)
        registry = load_object(args.registry)
        output = evaluate(value, registry)
        if args.output_dir:
            write_outputs(output, args.output_dir)
    except (OSError, json.JSONDecodeError, ContractError) as error:
        print(json.dumps({"status": "error", "error": str(error)}), file=sys.stderr)
        return 2
    print(
        json.dumps(
            output,
            ensure_ascii=False,
            indent=2 if args.pretty else None,
            sort_keys=True,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
