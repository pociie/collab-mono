#!/usr/bin/env python3
"""Check a semantic contribution reconciliation packet without changing state."""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

AGENT_LOOP_SPEC_SCRIPTS = Path(__file__).resolve().parents[3] / "spec" / "scripts"
sys.path.insert(0, str(AGENT_LOOP_SPEC_SCRIPTS))

from _loop_checks import Finding, ROOT, exit_code, print_report, rel


KIND = "semantic-contribution-reconciliation/v1"
FULL_SHA = re.compile(r"^[0-9a-f]{40}$")
TERMINAL_DISPOSITIONS = {
    "integrated_exact",
    "integrated_conflict_resolved",
    "ported_semantically",
    "absorbed_by_stronger_implementation",
    "superseded_with_replacement",
    "rejected_by_decision",
    "deferred_with_owner",
}
NON_TERMINAL_DISPOSITIONS = {"partially_ported", "unresolved"}
TARGET_STATES_WITH_IMPLEMENTATION = {"preserved", "strengthened", "ported", "replaced"}
SENSITIVE_KEYS = {
    "rawprompt",
    "chainofthought",
    "privatedeliberation",
    "credential",
    "credentials",
    "accesstoken",
    "refreshtoken",
    "secret",
}


def _finding(path: Path, code: str, message: str, severity: str = "issue") -> Finding:
    return Finding(severity, rel(path), f"[{code}] {message}")


def _list(value: Any) -> list[Any]:
    return value if isinstance(value, list) else []


def _dict(value: Any) -> dict[str, Any]:
    return value if isinstance(value, dict) else {}


def _non_empty_strings(value: Any) -> bool:
    return isinstance(value, list) and bool(value) and all(isinstance(item, str) and item for item in value)


def _walk_sensitive_keys(value: Any, pointer: str = "$") -> list[str]:
    found: list[str] = []
    if isinstance(value, dict):
        for key, child in value.items():
            normalized = re.sub(r"[^a-z]", "", str(key).lower())
            if normalized in SENSITIVE_KEYS:
                found.append(f"{pointer}.{key}")
            found.extend(_walk_sensitive_keys(child, f"{pointer}.{key}"))
    elif isinstance(value, list):
        for index, child in enumerate(value):
            found.extend(_walk_sensitive_keys(child, f"{pointer}[{index}]"))
    return found


def _check_repository_refs(path: Path, pointer: str, refs: Any) -> list[Finding]:
    findings: list[Finding] = []
    for ref_value in _list(refs):
        if not isinstance(ref_value, str) or not ref_value.startswith(("path:", "test:")):
            continue
        relative_path = ref_value.split(":", 1)[1].split("#", 1)[0]
        candidate = (ROOT / relative_path).resolve()
        try:
            candidate.relative_to(ROOT.resolve())
        except ValueError:
            findings.append(
                _finding(path, "target.path_escape", f"{pointer} escapes the repository: {ref_value}")
            )
            continue
        if not candidate.exists():
            findings.append(
                _finding(path, "target.path_missing", f"{pointer} does not exist: {ref_value}")
            )
    return findings


def check_packet(packet: dict[str, Any], path: Path) -> list[Finding]:
    findings: list[Finding] = []

    if packet.get("kind") != KIND:
        findings.append(_finding(path, "shape.kind", f"kind must be {KIND}"))

    repository = _dict(packet.get("repository"))
    integration = _dict(packet.get("integration"))
    for pointer, value in (
        ("repository.baseCommit", repository.get("baseCommit")),
        ("integration.candidateCommit", integration.get("candidateCommit")),
    ):
        if not isinstance(value, str) or not FULL_SHA.fullmatch(value):
            findings.append(_finding(path, "shape.full_sha", f"{pointer} must be a full lowercase Git SHA"))

    discovery = _dict(packet.get("discovery"))
    if discovery.get("scope") != "lineage_and_related_work":
        findings.append(
            _finding(
                path,
                "discovery.scope",
                "integration readiness requires lineage_and_related_work discovery",
                "warning",
            )
        )

    operating_context = _dict(packet.get("operatingContext"))
    required_context_refs = {
        "workItemRefs": operating_context.get("workItemRefs"),
        "changeImpactRefs": operating_context.get("changeImpactRefs"),
        "coordinationReceiptRefs": operating_context.get("coordinationReceiptRefs"),
        "agentProfileRefs": operating_context.get("agentProfileRefs"),
        "toolAdapterRefs": operating_context.get("toolAdapterRefs"),
        "sourceAttributionRefs": operating_context.get("sourceAttributionRefs"),
    }
    for field, refs in required_context_refs.items():
        if not _non_empty_strings(refs):
            findings.append(
                _finding(path, "context.ref_missing", f"operatingContext.{field} must not be empty")
            )
        findings.extend(_check_repository_refs(path, f"operatingContext.{field}", refs))
    for field in ("terminologyRef", "planRef"):
        value = operating_context.get(field)
        if not isinstance(value, str) or not value:
            findings.append(
                _finding(path, "context.ref_missing", f"operatingContext.{field} is required")
            )
        else:
            findings.extend(_check_repository_refs(path, f"operatingContext.{field}", [value]))
    if not isinstance(operating_context.get("objectiveRevision"), int):
        findings.append(
            _finding(path, "context.objective_revision", "operatingContext.objectiveRevision is required")
        )

    contributions = _list(packet.get("contributions"))
    if not contributions:
        findings.append(_finding(path, "shape.contributions", "at least one contribution is required"))

    contribution_ids: set[str] = set()
    invariant_ids: set[str] = set()
    has_non_terminal = False

    for index, raw_contribution in enumerate(contributions):
        contribution = _dict(raw_contribution)
        prefix = f"contributions[{index}]"
        contribution_id = contribution.get("id")
        if not isinstance(contribution_id, str) or not contribution_id:
            findings.append(_finding(path, "shape.contribution_id", f"{prefix}.id is required"))
        elif contribution_id in contribution_ids:
            findings.append(_finding(path, "identity.duplicate_contribution", f"duplicate contribution id: {contribution_id}"))
        else:
            contribution_ids.add(contribution_id)

        disposition = contribution.get("disposition")
        if disposition in NON_TERMINAL_DISPOSITIONS:
            has_non_terminal = True
        elif disposition not in TERMINAL_DISPOSITIONS:
            findings.append(_finding(path, "disposition.invalid", f"{prefix}.disposition is not recognized"))

        reason_codes = _list(contribution.get("reasonCodes"))
        if not reason_codes:
            findings.append(_finding(path, "disposition.reason_missing", f"{prefix}.reasonCodes must not be empty"))
        if any(str(code).lower() == "skip" for code in reason_codes):
            findings.append(_finding(path, "disposition.skip_forbidden", f"{prefix} uses skip as a terminal reason"))

        source = _dict(contribution.get("source"))
        commits = _list(source.get("commits"))
        if not commits or any(not isinstance(commit, str) or not FULL_SHA.fullmatch(commit) for commit in commits):
            findings.append(_finding(path, "source.commit", f"{prefix}.source.commits must contain full Git SHAs"))
        git_base = source.get("gitBaseCommit")
        if not isinstance(git_base, str) or not FULL_SHA.fullmatch(git_base):
            findings.append(_finding(path, "source.git_base", f"{prefix}.source.gitBaseCommit must be a full Git SHA"))
        if not source.get("retainedRef"):
            findings.append(_finding(path, "source.retained_ref", f"{prefix}.source.retainedRef is required"))

        target_commits = _list(contribution.get("targetCommits"))
        if target_commits and any(not isinstance(commit, str) or not FULL_SHA.fullmatch(commit) for commit in target_commits):
            findings.append(_finding(path, "target.commit", f"{prefix}.targetCommits must contain full Git SHAs"))

        if disposition in {
            "integrated_exact",
            "integrated_conflict_resolved",
            "ported_semantically",
            "absorbed_by_stronger_implementation",
        } and not target_commits:
            findings.append(_finding(path, "target.commit_missing", f"{prefix} requires a target commit"))
        if disposition == "superseded_with_replacement" and not contribution.get("replacementRef"):
            findings.append(_finding(path, "disposition.replacement_missing", f"{prefix} requires replacementRef"))
        if disposition == "rejected_by_decision" and not contribution.get("decisionRef"):
            findings.append(_finding(path, "disposition.decision_missing", f"{prefix} requires decisionRef"))
        if disposition == "deferred_with_owner" and not contribution.get("followUpOwnerRef"):
            findings.append(_finding(path, "disposition.owner_missing", f"{prefix} requires followUpOwnerRef"))

        invariants = _list(contribution.get("invariants"))
        if not invariants:
            findings.append(_finding(path, "shape.invariants", f"{prefix}.invariants must not be empty"))
        for invariant_index, raw_invariant in enumerate(invariants):
            invariant = _dict(raw_invariant)
            invariant_prefix = f"{prefix}.invariants[{invariant_index}]"
            invariant_id = invariant.get("id")
            if not isinstance(invariant_id, str) or not invariant_id:
                findings.append(_finding(path, "shape.invariant_id", f"{invariant_prefix}.id is required"))
            elif invariant_id in invariant_ids:
                findings.append(_finding(path, "identity.duplicate_invariant", f"duplicate invariant id: {invariant_id}"))
            else:
                invariant_ids.add(invariant_id)

            state = invariant.get("targetState")
            evidence = _list(invariant.get("evidence"))
            observed = any(_dict(item).get("class") == "observed" and _dict(item).get("ref") for item in evidence)
            target_refs = invariant.get("targetRefs")
            validation_refs = invariant.get("validationRefs")

            if not evidence:
                findings.append(_finding(path, "evidence.missing", f"{invariant_prefix}.evidence must not be empty"))
            if state in TARGET_STATES_WITH_IMPLEMENTATION:
                if not _non_empty_strings(target_refs):
                    findings.append(_finding(path, "target.ref_missing", f"{invariant_prefix} requires targetRefs"))
                if not _non_empty_strings(validation_refs):
                    findings.append(_finding(path, "validation.ref_missing", f"{invariant_prefix} requires validationRefs"))
                findings.extend(
                    _check_repository_refs(path, f"{invariant_prefix}.targetRefs", target_refs)
                )
                findings.extend(
                    _check_repository_refs(
                        path,
                        f"{invariant_prefix}.validationRefs",
                        validation_refs,
                    )
                )
            elif state == "rejected" and not invariant.get("decisionRef"):
                findings.append(_finding(path, "invariant.decision_missing", f"{invariant_prefix} requires decisionRef"))
            elif state == "deferred" and not invariant.get("followUpOwnerRef"):
                findings.append(_finding(path, "invariant.owner_missing", f"{invariant_prefix} requires followUpOwnerRef"))
            elif state == "unresolved":
                has_non_terminal = True
            elif state not in TARGET_STATES_WITH_IMPLEMENTATION:
                findings.append(_finding(path, "invariant.state_invalid", f"{invariant_prefix}.targetState is not recognized"))

            if disposition == "absorbed_by_stronger_implementation":
                if state != "strengthened":
                    findings.append(_finding(path, "stronger.state", f"{invariant_prefix} must be strengthened"))
                if not observed:
                    findings.append(_finding(path, "stronger.observed_evidence", f"{invariant_prefix} requires observed evidence"))

    readiness = _dict(packet.get("readiness"))
    readiness_state = readiness.get("state")
    if readiness_state == "ready":
        if has_non_terminal:
            findings.append(_finding(path, "readiness.unresolved", "ready packet contains a partial or unresolved mapping"))
        if not _non_empty_strings(readiness.get("validationRefs")):
            findings.append(_finding(path, "readiness.validation_missing", "ready packet requires validationRefs"))
    elif readiness_state not in {"draft", "blocked"}:
        findings.append(_finding(path, "readiness.invalid", "readiness.state must be draft, ready, or blocked"))

    for pointer in _walk_sensitive_keys(packet):
        findings.append(_finding(path, "privacy.sensitive_key", f"forbidden sensitive field: {pointer}"))

    return findings


def load_packet(path: Path) -> tuple[dict[str, Any] | None, list[Finding]]:
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        return None, [_finding(path, "input.invalid_json", str(error))]
    if not isinstance(value, dict):
        return None, [_finding(path, "input.root", "packet root must be an object")]
    return value, []


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("packet", type=Path)
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    parser.add_argument("--strict", action="store_true", help="Exit non-zero on warnings as well as issues.")
    args = parser.parse_args()

    packet, findings = load_packet(args.packet)
    if packet is not None:
        findings.extend(check_packet(packet, args.packet))

    if args.format == "json":
        print(json.dumps([finding.__dict__ for finding in findings], indent=2))
    else:
        print_report("Semantic Contribution Reconciliation Check", findings)
    return exit_code(findings, args.strict)


if __name__ == "__main__":
    raise SystemExit(main())
