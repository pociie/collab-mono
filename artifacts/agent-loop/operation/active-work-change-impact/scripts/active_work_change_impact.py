#!/usr/bin/env python3
"""Report whether a new requirement may change active repository work."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any


DIGEST = re.compile(r"^[0-9a-f]{64}$")
COMMIT = re.compile(r"^(?:[0-9a-f]{40}|[0-9a-f]{64})$")
RELATIVE_PATH = re.compile(r"^(?!/)(?!.*(?:^|/)\.\.(?:/|$))(?!.*\\).+$")
CONFLICT_DOMAIN = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._:/-]*$")
TRACKING_VALUES = {"tracked", "untracked"}
ACCESS_VALUES = {"read_only", "writer"}
STATE_VALUES = {"working", "waiting", "paused", "blocked", "completed"}
OVERLAP_VALUES = {"path", "semantic", "dependency", "contract", "validation", "contribution"}
DISPOSITION_VALUES = {
    "continue",
    "append_successor",
    "checkpoint_then_pause",
    "fence_successors",
    "revalidate",
    "transfer",
    "supersede",
    "block",
}
MATERIAL_FIELDS = (
    "scopeChanged",
    "ownerChanged",
    "dependencyChanged",
    "acceptanceChanged",
    "contractChanged",
    "contributionValidityChanged",
)
REQUIRED_DECISION_FIELDS = {
    "decision",
    "decisionRef",
    "reviewedImpactPacketDigest",
    "reviewedRequestDigest",
    "reviewedTargetHead",
    "reviewedAssignmentSetDigest",
    "reviewedGoverningContractDigest",
}
APPROVED_DECISIONS = {
    "approve_as_successor",
    "approve_pause_and_replan",
    "approve_owner_transfer",
}
HOLD_DECISIONS = {"defer", "reject"}
HUMAN_DECISIONS = APPROVED_DECISIONS | HOLD_DECISIONS
BLOCKING_DECISIONS = {
    "require_impact_acknowledgement",
    "require_ownership_resolution",
    "require_hitl_replan",
    "require_revalidation",
    "block_safety",
}


@dataclass(frozen=True)
class ImpactResult:
    decision: str
    impact_packet_digest: str
    reasons: tuple[str, ...]
    affected_assignment_ids: tuple[str, ...]
    missing_acknowledgements: tuple[str, ...]
    unresolved_owner_ids: tuple[str, ...]
    next_action: str

    def to_dict(self) -> dict[str, Any]:
        return {
            "decision": self.decision,
            "impactPacketDigest": self.impact_packet_digest,
            "reasons": list(self.reasons),
            "affectedAssignmentIds": list(self.affected_assignment_ids),
            "missingAcknowledgements": list(self.missing_acknowledgements),
            "unresolvedOwnerIds": list(self.unresolved_owner_ids),
            "nextAction": self.next_action,
        }


def canonical_digest(value: Any) -> str:
    encoded = json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def normalize_assignment_set(assignments: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Return the canonical, order-independent active-assignment representation."""
    normalized = []
    for assignment in assignments:
        item = {
            "id": assignment["id"],
            "tracking": assignment["tracking"],
            "access": assignment["access"],
            "state": assignment["state"],
            "worktreeId": assignment["worktreeId"],
            "writePaths": sorted(assignment["writePaths"]),
            "conflictDomains": sorted(assignment["conflictDomains"]),
        }
        if "ownerRef" in assignment:
            item["ownerRef"] = assignment["ownerRef"]
        normalized.append(item)
    return sorted(normalized, key=lambda assignment: assignment["id"])


def assignment_set_digest(assignments: list[dict[str, Any]]) -> str:
    return canonical_digest(normalize_assignment_set(assignments))


def require_object(value: Any, name: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError(f"{name} must be an object")
    return value


def require_list(value: Any, name: str) -> list[Any]:
    if not isinstance(value, list):
        raise ValueError(f"{name} must be an array")
    return value


def require_string(value: Any, name: str) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{name} must be a non-empty string")
    return value


def require_bool(value: Any, name: str) -> bool:
    if not isinstance(value, bool):
        raise ValueError(f"{name} must be a boolean")
    return value


def require_integer(value: Any, name: str) -> int:
    if not isinstance(value, int) or isinstance(value, bool):
        raise ValueError(f"{name} must be an integer")
    return value


def require_digest(value: Any, name: str) -> str:
    result = require_string(value, name)
    if not DIGEST.fullmatch(result):
        raise ValueError(f"{name} must be a lowercase SHA-256 digest")
    return result


def require_commit(value: Any, name: str) -> str:
    result = require_string(value, name)
    if not COMMIT.fullmatch(result):
        raise ValueError(f"{name} must be a full lowercase hexadecimal commit id")
    return result


def require_string_list(value: Any, name: str) -> list[str]:
    items = require_list(value, name)
    result = [require_string(item, f"{name}[{index}]") for index, item in enumerate(items)]
    if len(result) != len(set(result)):
        raise ValueError(f"{name} must not contain duplicates")
    return result


def require_choice(value: Any, name: str, choices: set[str]) -> str:
    result = require_string(value, name)
    if result not in choices:
        raise ValueError(f"{name} must be one of: {', '.join(sorted(choices))}")
    return result


def require_choice_list(value: Any, name: str, choices: set[str]) -> list[str]:
    result = require_string_list(value, name)
    for index, item in enumerate(result):
        require_choice(item, f"{name}[{index}]", choices)
    return result


def require_relative_path(value: Any, name: str) -> str:
    result = require_string(value, name)
    if not RELATIVE_PATH.fullmatch(result):
        raise ValueError(f"{name} must be a normalized repository-relative path")
    return result


def require_conflict_domain(value: Any, name: str) -> str:
    result = require_string(value, name)
    if not CONFLICT_DOMAIN.fullmatch(result):
        raise ValueError(f"{name} must be a normalized conflict domain")
    return result


def require_keys(value: dict[str, Any], name: str, required: set[str], allowed: set[str]) -> None:
    missing = sorted(required - value.keys())
    extra = sorted(value.keys() - allowed)
    if missing:
        raise ValueError(f"{name} is missing required fields: {', '.join(missing)}")
    if extra:
        raise ValueError(f"{name} has unknown fields: {', '.join(extra)}")


def validate_input(data: Any) -> dict[str, Any]:
    root = require_object(data, "input")
    require_keys(
        root,
        "input",
        {"schemaVersion", "review", "impactPacketDigest", "humanDecision"},
        {"schemaVersion", "review", "impactPacketDigest", "humanDecision"},
    )
    if require_integer(root["schemaVersion"], "schemaVersion") != 1:
        raise ValueError("schemaVersion must equal 1")
    require_digest(root["impactPacketDigest"], "impactPacketDigest")

    review = require_object(root["review"], "review")
    require_keys(
        review,
        "review",
        {"changeRequest", "baseline", "planDelta", "activeAssignments", "impactReports", "safety"},
        {"changeRequest", "baseline", "planDelta", "activeAssignments", "impactReports", "safety"},
    )

    request = require_object(review["changeRequest"], "review.changeRequest")
    require_keys(request, "review.changeRequest", {"id", "digest", "summary"}, {"id", "digest", "summary"})
    require_string(request["id"], "review.changeRequest.id")
    require_digest(request["digest"], "review.changeRequest.digest")
    require_string(request["summary"], "review.changeRequest.summary")

    baseline = require_object(review["baseline"], "review.baseline")
    baseline_fields = {
        "repositoryId",
        "integrationTargetRef",
        "expectedTargetHead",
        "observedTargetHead",
        "dirtyStateDigest",
        "assignmentSetDigest",
        "governingContractDigest",
    }
    require_keys(baseline, "review.baseline", baseline_fields, baseline_fields)
    require_string(baseline["repositoryId"], "review.baseline.repositoryId")
    require_string(baseline["integrationTargetRef"], "review.baseline.integrationTargetRef")
    require_commit(baseline["expectedTargetHead"], "review.baseline.expectedTargetHead")
    require_commit(baseline["observedTargetHead"], "review.baseline.observedTargetHead")
    for field in ("dirtyStateDigest", "assignmentSetDigest", "governingContractDigest"):
        require_digest(baseline[field], f"review.baseline.{field}")

    delta = require_object(review["planDelta"], "review.planDelta")
    delta_fields = {"affectedAssignmentIds", *MATERIAL_FIELDS}
    require_keys(delta, "review.planDelta", delta_fields, delta_fields)
    require_string_list(delta["affectedAssignmentIds"], "review.planDelta.affectedAssignmentIds")
    for field in MATERIAL_FIELDS:
        require_bool(delta[field], f"review.planDelta.{field}")

    assignments = require_list(review["activeAssignments"], "review.activeAssignments")
    assignment_ids: set[str] = set()
    for index, raw in enumerate(assignments):
        assignment = require_object(raw, f"review.activeAssignments[{index}]")
        required = {"id", "tracking", "access", "state", "worktreeId", "writePaths", "conflictDomains"}
        allowed = required | {"ownerRef"}
        require_keys(assignment, f"review.activeAssignments[{index}]", required, allowed)
        assignment_id = require_string(assignment["id"], f"review.activeAssignments[{index}].id")
        if assignment_id in assignment_ids:
            raise ValueError("active assignment ids must be unique")
        assignment_ids.add(assignment_id)
        require_choice(
            assignment["tracking"],
            f"review.activeAssignments[{index}].tracking",
            TRACKING_VALUES,
        )
        require_choice(assignment["access"], f"review.activeAssignments[{index}].access", ACCESS_VALUES)
        require_choice(assignment["state"], f"review.activeAssignments[{index}].state", STATE_VALUES)
        if "ownerRef" in assignment:
            require_string(assignment["ownerRef"], f"review.activeAssignments[{index}].ownerRef")
        require_string(assignment["worktreeId"], f"review.activeAssignments[{index}].worktreeId")
        paths = require_string_list(assignment["writePaths"], f"review.activeAssignments[{index}].writePaths")
        domains = require_string_list(
            assignment["conflictDomains"], f"review.activeAssignments[{index}].conflictDomains"
        )
        for path_index, path in enumerate(paths):
            require_relative_path(path, f"review.activeAssignments[{index}].writePaths[{path_index}]")
        for domain_index, domain in enumerate(domains):
            require_conflict_domain(
                domain,
                f"review.activeAssignments[{index}].conflictDomains[{domain_index}]",
            )
        if assignment["access"] == "writer" and (not paths or not domains):
            raise ValueError("writer assignments require exact write paths and conflict domains")
        if assignment["access"] == "read_only" and (paths or domains):
            raise ValueError("read-only assignments must not declare write claims")

    affected = set(delta["affectedAssignmentIds"])
    unknown_affected = sorted(affected - assignment_ids)
    if unknown_affected:
        raise ValueError(f"affected assignments are not active: {', '.join(unknown_affected)}")

    reports = require_list(review["impactReports"], "review.impactReports")
    report_ids: set[str] = set()
    for index, raw in enumerate(reports):
        report = require_object(raw, f"review.impactReports[{index}]")
        fields = {
            "assignmentId",
            "requestDigest",
            "assignmentSetDigest",
            "acknowledgementRef",
            "overlapKinds",
            "recommendedDisposition",
            "invalidatedEvidenceRefs",
        }
        require_keys(report, f"review.impactReports[{index}]", fields, fields)
        assignment_id = require_string(report["assignmentId"], f"review.impactReports[{index}].assignmentId")
        if assignment_id in report_ids:
            raise ValueError("impact report assignment ids must be unique")
        if assignment_id not in assignment_ids:
            raise ValueError(f"impact report references inactive assignment: {assignment_id}")
        report_ids.add(assignment_id)
        require_digest(report["requestDigest"], f"review.impactReports[{index}].requestDigest")
        require_digest(report["assignmentSetDigest"], f"review.impactReports[{index}].assignmentSetDigest")
        require_string(report["acknowledgementRef"], f"review.impactReports[{index}].acknowledgementRef")
        require_choice_list(
            report["overlapKinds"],
            f"review.impactReports[{index}].overlapKinds",
            OVERLAP_VALUES,
        )
        require_choice(
            report["recommendedDisposition"],
            f"review.impactReports[{index}].recommendedDisposition",
            DISPOSITION_VALUES,
        )
        require_string_list(
            report["invalidatedEvidenceRefs"], f"review.impactReports[{index}].invalidatedEvidenceRefs"
        )

    safety = require_object(review["safety"], "review.safety")
    require_keys(safety, "review.safety", {"blockingReasonCodes"}, {"blockingReasonCodes"})
    require_string_list(safety["blockingReasonCodes"], "review.safety.blockingReasonCodes")

    decision = require_object(root["humanDecision"], "humanDecision")
    allowed_decision_fields = {
        "required",
        "decision",
        "decisionRef",
        "reviewedImpactPacketDigest",
        "reviewedRequestDigest",
        "reviewedTargetHead",
        "reviewedAssignmentSetDigest",
        "reviewedGoverningContractDigest",
    }
    require_keys(decision, "humanDecision", {"required"}, allowed_decision_fields)
    require_bool(decision["required"], "humanDecision.required")
    for field in decision.keys() - {"required"}:
        if field == "reviewedTargetHead":
            require_commit(decision[field], f"humanDecision.{field}")
        elif field == "decisionRef":
            require_string(decision[field], f"humanDecision.{field}")
        elif field == "decision":
            require_choice(decision[field], f"humanDecision.{field}", HUMAN_DECISIONS)
        else:
            require_digest(decision[field], f"humanDecision.{field}")
    if decision["required"] and not REQUIRED_DECISION_FIELDS <= decision.keys():
        missing_decision_fields = sorted(REQUIRED_DECISION_FIELDS - decision.keys())
        raise ValueError(
            "humanDecision is missing required fields when required is true: "
            + ", ".join(missing_decision_fields)
        )

    return root


def evaluate(data: Any) -> ImpactResult:
    root = validate_input(data)
    review = root["review"]
    baseline = review["baseline"]
    delta = review["planDelta"]
    decision = root["humanDecision"]
    expected_packet_digest = canonical_digest(review)
    supplied_packet_digest = root["impactPacketDigest"]
    affected = tuple(sorted(delta["affectedAssignmentIds"]))
    reports = {report["assignmentId"]: report for report in review["impactReports"]}
    missing = tuple(sorted(set(affected) - reports.keys()))
    unresolved = tuple(
        sorted(
            assignment["id"]
            for assignment in review["activeAssignments"]
            if assignment["access"] == "writer"
            and (assignment["tracking"] == "untracked" or not assignment.get("ownerRef"))
            and assignment["state"] not in {"completed"}
        )
    )

    if review["safety"]["blockingReasonCodes"]:
        return ImpactResult(
            "block_safety",
            supplied_packet_digest,
            tuple(sorted(review["safety"]["blockingReasonCodes"])),
            affected,
            missing,
            unresolved,
            "stop and route each safety reason to its existing capability owner",
        )

    if supplied_packet_digest != expected_packet_digest:
        return ImpactResult(
            "require_revalidation",
            supplied_packet_digest,
            ("impact_packet_digest_mismatch",),
            affected,
            missing,
            unresolved,
            "rebuild the canonical review packet and recompute its digest",
        )

    current_assignment_set_digest = assignment_set_digest(review["activeAssignments"])
    if baseline["assignmentSetDigest"] != current_assignment_set_digest:
        return ImpactResult(
            "require_revalidation",
            supplied_packet_digest,
            ("assignment_set_digest_mismatch",),
            affected,
            missing,
            unresolved,
            "capture the current active assignments and recompute the canonical assignment-set digest",
        )

    if baseline["expectedTargetHead"] != baseline["observedTargetHead"]:
        return ImpactResult(
            "require_revalidation",
            supplied_packet_digest,
            ("integration_target_head_changed",),
            affected,
            missing,
            unresolved,
            "capture a new baseline and repeat affected-owner consultation",
        )

    if unresolved:
        return ImpactResult(
            "require_ownership_resolution",
            supplied_packet_digest,
            ("active_writer_ownership_or_provenance_unresolved",),
            affected,
            missing,
            unresolved,
            "identify the current owner and exact claims before dispatching overlapping work",
        )

    if missing:
        return ImpactResult(
            "require_impact_acknowledgement",
            supplied_packet_digest,
            ("affected_owner_acknowledgement_missing",),
            affected,
            missing,
            unresolved,
            "collect one current digest-bound impact report from every affected owner",
        )

    stale_reports = tuple(
        sorted(
            assignment_id
            for assignment_id in affected
            if reports[assignment_id]["requestDigest"] != review["changeRequest"]["digest"]
            or reports[assignment_id]["assignmentSetDigest"] != baseline["assignmentSetDigest"]
        )
    )
    if stale_reports:
        return ImpactResult(
            "require_revalidation",
            supplied_packet_digest,
            ("owner_impact_report_stale", *stale_reports),
            affected,
            missing,
            unresolved,
            "refresh stale owner impact reports against the current request and assignment set",
        )

    material = any(delta[field] for field in MATERIAL_FIELDS)
    if not material:
        return ImpactResult(
            "allow_successor",
            supplied_packet_digest,
            ("active_slice_contract_unchanged",),
            affected,
            missing,
            unresolved,
            "append an independent successor and run minimal phase entry before dispatch",
        )

    if not decision["required"]:
        return ImpactResult(
            "require_hitl_replan",
            supplied_packet_digest,
            ("material_delta_requires_human_decision",),
            affected,
            missing,
            unresolved,
            "create one decision gate over this impact packet",
        )

    baseline_binding_matches = (
        decision["reviewedRequestDigest"] == review["changeRequest"]["digest"]
        and decision["reviewedTargetHead"] == baseline["observedTargetHead"]
        and decision["reviewedAssignmentSetDigest"] == baseline["assignmentSetDigest"]
        and decision["reviewedGoverningContractDigest"] == baseline["governingContractDigest"]
    )
    if not baseline_binding_matches:
        return ImpactResult(
            "require_revalidation",
            supplied_packet_digest,
            ("human_decision_baseline_stale",),
            affected,
            missing,
            unresolved,
            "capture a new baseline and obtain a new digest-bound decision",
        )

    if decision["reviewedImpactPacketDigest"] != supplied_packet_digest:
        return ImpactResult(
            "require_hitl_replan",
            supplied_packet_digest,
            ("human_decision_packet_digest_mismatch",),
            affected,
            missing,
            unresolved,
            "present the current packet and obtain a new human decision",
        )

    selected = decision["decision"]
    if selected in HOLD_DECISIONS:
        return ImpactResult(
            "hold_current_plan",
            supplied_packet_digest,
            (f"human_decision_{selected}",),
            affected,
            missing,
            unresolved,
            "preserve the current plan and record the deferred or rejected request",
        )
    if selected == "approve_as_successor":
        return ImpactResult(
            "require_hitl_replan",
            supplied_packet_digest,
            ("human_decision_scope_exceeded_approve_as_successor",),
            affected,
            missing,
            unresolved,
            "obtain a decision whose declared scope authorizes the material active-slice delta",
        )
    if selected in APPROVED_DECISIONS:
        return ImpactResult(
            "allow_approved_replan",
            supplied_packet_digest,
            (f"human_decision_{selected}",),
            affected,
            missing,
            unresolved,
            "checkpoint affected lanes, apply only the approved delta, and renew readiness and preflight",
        )
    return ImpactResult(
        "require_hitl_replan",
        supplied_packet_digest,
        ("unknown_human_decision",),
        affected,
        missing,
        unresolved,
        "obtain one supported human decision",
    )


def render_markdown(result: ImpactResult) -> str:
    lines = [
        "# Active Work Change Impact",
        "",
        f"- decision: `{result.decision}`",
        f"- impact_packet_digest: `{result.impact_packet_digest}`",
        f"- affected_assignments: `{', '.join(result.affected_assignment_ids) or 'none'}`",
        f"- missing_acknowledgements: `{', '.join(result.missing_acknowledgements) or 'none'}`",
        f"- unresolved_owners: `{', '.join(result.unresolved_owner_ids) or 'none'}`",
        f"- next_action: {result.next_action}",
        "",
        "## Reasons",
        "",
    ]
    lines.extend(f"- `{reason}`" for reason in result.reasons)
    return "\n".join(lines) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--format", choices=("json", "markdown"), default="json")
    args = parser.parse_args()
    data = json.loads(args.input.read_text(encoding="utf-8"))
    result = evaluate(data)
    if args.format == "markdown":
        print(render_markdown(result), end="")
    else:
        print(json.dumps(result.to_dict(), indent=2, sort_keys=True))
    return 1 if result.decision in BLOCKING_DECISIONS else 0


if __name__ == "__main__":
    raise SystemExit(main())
