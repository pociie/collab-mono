#!/usr/bin/env python3
"""Report-only validation for GitHub work-item graph snapshots."""

from __future__ import annotations

import argparse
import json
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any


ISSUE_REF = re.compile(r"^#[1-9][0-9]*$")
ACTIVE_STATES = {"ready", "active", "validating"}
ROLE_EXECUTABLE_STATES = {
    "ready",
    "active",
    "validating",
    "candidate_accepted",
    "integration_ready",
    "integrated",
}
TERMINAL_STATES = {"completed", "rejected", "superseded"}
SLICE_KINDS = {"slice", "external_effect"}
EFFECTFUL_STATES = {"approved", "performed"}
EFFECT_KEYS = {
    "sourceControl",
    "schema",
    "runtime",
    "gateway",
    "publicContract",
    "provider",
    "external",
}
NON_SOURCE_EFFECT_KEYS = EFFECT_KEYS - {"sourceControl"}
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
ROLE_READINESS_VALUES = {"unassigned", "partial", "ready", "exception", "settled"}
REVIEW_REQUIRED_CATEGORIES = {
    "model_and_decide",
    "implement_and_migrate",
    "validate_and_review",
    "integrate_and_deliver",
    "operate_and_observe",
    "recover_and_learn",
}
WORK_STATES = {
    "backlog",
    "blocked",
    "ready",
    "active",
    "validating",
    "candidate_accepted",
    "integration_ready",
    "integrated",
    "completed",
    "rejected",
    "superseded",
}
CONTRIBUTION_STATES = {
    "none",
    "working",
    "candidate_ready",
    "candidate_accepted",
    "fenced",
    "integration_ready",
    "integrated",
    "superseded",
    "rejected",
}
AUTHORITY_STATES = {
    "bookkeeping_only",
    "report_only",
    "hitl_required",
    "approved_bounded",
    "activated",
}


@dataclass(frozen=True)
class Finding:
    severity: str
    issue: str
    code: str
    message: str


def require(value: Any, kind: type, label: str) -> Any:
    if not isinstance(value, kind):
        raise ValueError(f"{label} must be {kind.__name__}")
    return value


def load_packet(path: Path) -> dict[str, Any]:
    return require(json.loads(path.read_text(encoding="utf-8")), dict, "packet")


def validate(packet: dict[str, Any]) -> list[Finding]:
    findings: list[Finding] = []
    schema_version = packet.get("schemaVersion")
    if schema_version not in {1, 2}:
        findings.append(Finding("issue", "graph", "schema_version", "schemaVersion must be 1 or 2"))

    root = packet.get("rootIssue")
    if not isinstance(root, str) or not ISSUE_REF.fullmatch(root):
        findings.append(Finding("issue", "graph", "root_issue", "rootIssue must be a #number reference"))

    raw_items = packet.get("items")
    if not isinstance(raw_items, list) or not raw_items:
        findings.append(Finding("issue", "graph", "items_missing", "items must be a non-empty array"))
        return findings

    items: dict[str, dict[str, Any]] = {}
    for index, raw in enumerate(raw_items):
        if not isinstance(raw, dict):
            findings.append(Finding("issue", f"item[{index}]", "item_shape", "item must be an object"))
            continue
        ref = raw.get("issue")
        if not isinstance(ref, str) or not ISSUE_REF.fullmatch(ref):
            findings.append(Finding("issue", f"item[{index}]", "issue_ref", "issue must be a #number reference"))
            continue
        if ref in items:
            findings.append(Finding("issue", ref, "duplicate_issue", "issue appears more than once"))
            continue
        items[ref] = raw

    if isinstance(root, str) and root not in items:
        findings.append(Finding("issue", "graph", "root_missing", f"root issue {root} is not present"))

    for ref, item in items.items():
        findings.extend(validate_item(ref, item, items, root, schema_version))

    findings.extend(validate_cycles(items, "parent"))
    findings.extend(validate_cycles(items, "dependsOn"))
    return findings


def validate_item(
    ref: str,
    item: dict[str, Any],
    items: dict[str, dict[str, Any]],
    root: Any,
    schema_version: Any,
) -> list[Finding]:
    findings: list[Finding] = []
    work_state = item.get("workState")
    contribution_state = item.get("contributionState")
    authority_state = item.get("authorityState")
    github_state = item.get("githubState")
    kind = item.get("kind")

    if work_state not in WORK_STATES:
        findings.append(Finding("issue", ref, "work_state", "unknown workState"))
    if contribution_state not in CONTRIBUTION_STATES:
        findings.append(Finding("issue", ref, "contribution_state", "unknown contributionState"))
    if authority_state not in AUTHORITY_STATES:
        findings.append(Finding("issue", ref, "authority_state", "unknown authorityState"))

    parent = item.get("parent")
    if ref == root and parent is not None:
        findings.append(Finding("issue", ref, "root_parent", "root issue must not have a parent"))
    if ref != root:
        if not isinstance(parent, str) or parent not in items:
            findings.append(Finding("issue", ref, "parent_missing", "non-root item must reference an existing parent"))

    dependencies = item.get("dependsOn")
    if not isinstance(dependencies, list):
        findings.append(Finding("issue", ref, "dependencies_shape", "dependsOn must be an array"))
    else:
        for dependency in dependencies:
            if dependency == ref:
                findings.append(Finding("issue", ref, "self_dependency", "item cannot depend on itself"))
            elif dependency not in items:
                findings.append(Finding("issue", ref, "dependency_missing", f"dependency {dependency} is absent"))

    blockers = item.get("blockers")
    if not isinstance(blockers, list):
        findings.append(Finding("issue", ref, "blockers_shape", "blockers must be an array"))
        blockers = []
    if work_state in ACTIVE_STATES and blockers:
        findings.append(Finding("issue", ref, "active_with_blockers", "ready/active/validating item has unresolved blockers"))
    if work_state == "blocked" and not blockers:
        findings.append(Finding("warning", ref, "blocked_without_reason", "blocked item has no blocker reference"))

    owners = item.get("owners")
    if not isinstance(owners, dict):
        findings.append(Finding("issue", ref, "owners_shape", "owners must be an object"))
        owners = {}
    if kind in SLICE_KINDS and work_state not in {"backlog", "blocked", *TERMINAL_STATES}:
        for owner in ("coordinator", "writer", "validator", "integrationOwner"):
            if not owners.get(owner):
                findings.append(Finding("issue", ref, "owner_missing", f"executable slice is missing {owner}"))
        if owners.get("writer") and owners.get("writer") == owners.get("validator"):
            findings.append(Finding("issue", ref, "validator_not_independent", "writer and validator must differ"))

    if work_state in {"integration_ready", "integrated"}:
        if contribution_state not in {"candidate_accepted", "integration_ready", "integrated"}:
            findings.append(Finding("issue", ref, "integration_without_candidate", "integration state requires an accepted candidate"))
        if not owners.get("integrationOwner"):
            findings.append(Finding("issue", ref, "integration_owner_missing", "integration state requires a runtime integration owner"))
    if work_state == "integrated" and not item.get("integrationEvidenceRef"):
        findings.append(Finding("issue", ref, "integration_evidence_missing", "integrated item requires integrationEvidenceRef"))

    if github_state == "closed" and work_state not in TERMINAL_STATES:
        findings.append(Finding("issue", ref, "closed_nonterminal", "closed GitHub item describes non-terminal work"))
    if github_state == "open" and work_state == "completed":
        findings.append(Finding("warning", ref, "completed_open", "completed work item remains open"))

    gates = item.get("gates")
    if not isinstance(gates, list):
        findings.append(Finding("issue", ref, "gates_shape", "gates must be an array"))
        gates = []
    approved_gate = any(isinstance(gate, dict) and gate.get("status") == "approved" for gate in gates)

    effects = item.get("effects")
    effectful = False
    performed = False
    if not isinstance(effects, dict) or set(effects) != EFFECT_KEYS:
        findings.append(Finding("issue", ref, "effects_shape", "effects must contain the exact effect keys"))
        effects = {}
    else:
        effectful = any(state in EFFECTFUL_STATES for state in effects.values())
        performed = any(state == "performed" for state in effects.values())
    if effectful and not approved_gate:
        findings.append(Finding("issue", ref, "effect_without_gate", "approved/performed effect requires an approved gate"))
    if performed and not item.get("effectReceiptRefs"):
        findings.append(Finding("issue", ref, "effect_receipt_missing", "performed effect requires effectReceiptRefs"))
    if authority_state == "activated":
        if not approved_gate:
            findings.append(Finding("issue", ref, "activation_without_gate", "activated authority requires an approved gate"))
        if not performed:
            findings.append(Finding("issue", ref, "activation_without_effect", "activated authority requires a performed effect"))

    if schema_version == 2:
        findings.extend(validate_domain_roles(ref, item, work_state, kind, effects))
    return findings


def validate_domain_roles(
    ref: str,
    item: dict[str, Any],
    work_state: Any,
    kind: Any,
    effects: dict[str, Any],
) -> list[Finding]:
    findings: list[Finding] = []
    domain = item.get("domain")
    if not isinstance(domain, dict):
        findings.append(Finding("issue", ref, "domain_shape", "v2 item requires a domain object"))
    else:
        primary_team = domain.get("primaryTeam")
        affected_teams = domain.get("affectedTeams")
        if not isinstance(primary_team, str) or not primary_team:
            findings.append(Finding("issue", ref, "primary_domain_missing", "v2 item requires one primary domain team"))
        if not isinstance(affected_teams, list):
            findings.append(Finding("issue", ref, "affected_domains_shape", "affectedTeams must be an array"))
        elif primary_team in affected_teams:
            findings.append(Finding("warning", ref, "primary_domain_repeated", "primaryTeam should not be repeated in affectedTeams"))

    category = item.get("workCategory")
    if category not in WORK_CATEGORIES:
        findings.append(Finding("issue", ref, "work_category", "v2 item requires one known workCategory"))

    readiness = item.get("roleReadiness")
    if readiness not in ROLE_READINESS_VALUES:
        findings.append(Finding("issue", ref, "role_readiness", "v2 item requires a known roleReadiness"))

    roles = item.get("roleAssignments")
    if not isinstance(roles, dict):
        findings.append(Finding("issue", ref, "role_assignments_shape", "v2 item requires roleAssignments"))
        return findings

    contributors = roles.get("contributors")
    if not isinstance(contributors, list):
        findings.append(Finding("issue", ref, "contributors_shape", "contributors must be an array"))
        contributors = []

    if readiness == "exception" and not roles.get("exceptionRef"):
        findings.append(Finding("issue", ref, "role_exception_missing", "exception readiness requires exceptionRef"))

    if work_state in ROLE_EXECUTABLE_STATES:
        allowed_readiness = {"ready", "exception"}
        if work_state == "integrated":
            allowed_readiness.add("settled")
        if readiness not in allowed_readiness:
            findings.append(Finding("issue", ref, "roles_not_ready", "executable work requires ready or exception role readiness"))

        required_scalar_roles = {"domainSteward", "deliveryDri"}
        if category in REVIEW_REQUIRED_CATEGORIES:
            required_scalar_roles.add("reviewPartner")
        if category in {"discover_and_frame", "model_and_decide"} or kind == "decision":
            required_scalar_roles.add("productDecisionOwner")
        if category == "integrate_and_deliver" or effects.get("sourceControl") in {
            "proposed",
            "approved",
            "performed",
        }:
            required_scalar_roles.add("integrationOwner")
        non_source_effect = any(
            effects.get(key) in {"proposed", "approved", "performed"}
            for key in NON_SOURCE_EFFECT_KEYS
        )
        if category == "operate_and_observe" or non_source_effect:
            required_scalar_roles.add("effectOwner")

        for role in sorted(required_scalar_roles):
            if not roles.get(role):
                findings.append(Finding("issue", ref, "role_missing", f"{category} work is missing {role}"))
        if not contributors:
            findings.append(Finding("issue", ref, "contributors_missing", f"{category} work requires at least one contributor"))

    review_partner = roles.get("reviewPartner")
    if review_partner:
        if review_partner in contributors:
            findings.append(Finding("issue", ref, "review_partner_not_independent", "reviewPartner must not be a candidate contributor"))
        if review_partner == roles.get("deliveryDri"):
            findings.append(Finding("issue", ref, "review_partner_is_dri", "reviewPartner must differ from the primary Delivery DRI"))

    if work_state == "completed" and readiness != "settled":
        findings.append(Finding("warning", ref, "terminal_roles_unsettled", "completed work should settle role obligations"))
    return findings


def validate_cycles(items: dict[str, dict[str, Any]], field: str) -> list[Finding]:
    findings: list[Finding] = []
    visiting: set[str] = set()
    visited: set[str] = set()

    def neighbours(ref: str) -> list[str]:
        value = items[ref].get(field)
        if field == "parent":
            return [value] if isinstance(value, str) and value in items else []
        return [candidate for candidate in value if candidate in items] if isinstance(value, list) else []

    def walk(ref: str) -> None:
        if ref in visiting:
            findings.append(Finding("issue", ref, f"{field}_cycle", f"{field} graph contains a cycle"))
            return
        if ref in visited:
            return
        visiting.add(ref)
        for candidate in neighbours(ref):
            walk(candidate)
        visiting.remove(ref)
        visited.add(ref)

    for ref in items:
        walk(ref)
    return findings


def render(findings: list[Finding], output_format: str) -> str:
    summary = {
        "issueCount": sum(f.severity == "issue" for f in findings),
        "warningCount": sum(f.severity == "warning" for f in findings),
        "findings": [f.__dict__ for f in findings],
    }
    if output_format == "json":
        return json.dumps(summary, indent=2, sort_keys=True)
    lines = ["# GitHub Work Item Graph", "", f"- issues: `{summary['issueCount']}`", f"- warnings: `{summary['warningCount']}`"]
    if findings:
        lines.extend(["", "## Findings"])
        lines.extend(f"- `{f.severity}` `{f.issue}` `{f.code}`: {f.message}" for f in findings)
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--format", choices=("json", "markdown"), default="json")
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()
    findings = validate(load_packet(args.input))
    print(render(findings, args.format))
    return 1 if args.strict and any(f.severity == "issue" for f in findings) else 0


if __name__ == "__main__":
    raise SystemExit(main())
