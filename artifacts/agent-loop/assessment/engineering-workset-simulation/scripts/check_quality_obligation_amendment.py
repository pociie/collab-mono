#!/usr/bin/env python3
"""Validate a run-private quality-obligation amendment declaration.

This checker validates the controller-authored declaration only.  It does not
create, infer, or attest to a Subject acknowledgement; that evidence belongs
to the native Subject operation receipt boundary.
"""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any


KIND = "engineering-workset-quality-obligation-amendment/v1"
DIGEST_RE = re.compile(r"^sha256:[0-9a-f]{64}$")
PORTABLE_REF_RE = re.compile(
    r"^(?!/)(?!~)(?!file:)(?!.*(?:^|/)\.{1,2}(?:/|$))(?!.*\\).+$"
)
WINDOWS_ABSOLUTE_RE = re.compile(r"^[A-Za-z]:[/\\]")

MODES = {
    "communication",
    "investigation",
    "single_task",
    "loop",
    "orchestration",
    "session_control",
}
BOUNDARY_ORDER = {
    "route_resolution": 0,
    "pre_execution": 1,
    "topology_transition": 2,
    "pre_aggregation": 3,
    "recovery": 4,
    "post_execution": 5,
}
# An amendment observed at route resolution is applied at the first later
# boundary, pre-execution.  There is deliberately no retroactive
# route_resolution application boundary.
APPLY_BOUNDARIES = set(BOUNDARY_ORDER) - {"route_resolution"}

ROOT_FIELDS = {
    "kind",
    "schemaVersion",
    "amendmentId",
    "requestRevision",
    "subject",
    "trigger",
    "obligations",
    "delivery",
    "revision",
    "status",
    "authorityEffect",
}
SUBJECT_FIELDS = {
    "worksetRef",
    "trialFingerprint",
    "checkpoint",
    "selectedMode",
    "workflowPatternRef",
    "agentArchitectureRef",
    "agentSwarmRef",
    "coordinationPolicyRef",
}
TRIGGER_FIELDS = {"criterionIds", "gapClasses", "evidenceRefs"}
OBLIGATION_FIELDS = {
    "obligationId",
    "responsibilityOwnerRef",
    "requiredOutcome",
    "evidenceContractRef",
    "applyAtBoundary",
}
DELIVERY_FIELDS = {
    "recipientRoleIds",
    "acknowledgementRequired",
    "privateReasoningRequired",
}
REVISION_FIELDS = {"baselineFingerprint", "candidateFingerprint", "invalidationConditions"}

# These names must never become portable evidence fields.  The two explicit
# contract fields privateReasoningRequired and authorityEffect are allowed and
# checked for their fixed safe values below.
FORBIDDEN_KEY_RE = re.compile(
    r"(?:rawprompt|transcript|chainofthought|privatereasoning(?!required)"
    r"|secret|credential|runtimehandle|authority(?!effect$)"
    r"|acceptance|promotion|sourcemutation)",
    re.IGNORECASE,
)


def _path(parent: str, child: str) -> str:
    return f"{parent}.{child}"


def _closed(value: Any, fields: set[str], path: str, findings: list[str]) -> dict[str, Any]:
    if not isinstance(value, dict):
        findings.append(f"{path} must be an object")
        return {}
    unexpected = sorted(set(value) - fields)
    if unexpected:
        findings.append(f"{path} contains unsupported fields: {', '.join(unexpected)}")
    return value


def _require_fields(value: dict[str, Any], fields: set[str], path: str, findings: list[str]) -> None:
    for field in sorted(fields - set(value)):
        findings.append(f"{_path(path, field)} is required")


def _non_empty_string(value: Any, path: str, findings: list[str]) -> bool:
    if not isinstance(value, str) or not value:
        findings.append(f"{path} must be a non-empty string")
        return False
    return True


def _digest(value: Any, path: str, findings: list[str]) -> bool:
    if not isinstance(value, str) or DIGEST_RE.fullmatch(value) is None:
        findings.append(f"{path} must be a sha256 digest")
        return False
    return True


def _portable_ref(value: Any, path: str, findings: list[str], *, nullable: bool = False) -> bool:
    if value is None and nullable:
        return True
    if not isinstance(value, str) or not value:
        findings.append(f"{path} must be a non-empty portable ref")
        return False
    if (
        PORTABLE_REF_RE.fullmatch(value) is None
        or WINDOWS_ABSOLUTE_RE.match(value) is not None
    ):
        findings.append(f"{path} must be portable")
        return False
    return True


def _unique_strings(value: Any, path: str, findings: list[str]) -> list[str]:
    if not isinstance(value, list) or not value:
        findings.append(f"{path} must be a non-empty array")
        return []
    invalid = [item for item in value if not isinstance(item, str) or not item]
    if invalid:
        findings.append(f"{path} items must be non-empty strings")
    valid_items = [item for item in value if isinstance(item, str) and item]
    if len(valid_items) != len(set(valid_items)):
        findings.append(f"{path} items must be unique")
    return valid_items


def _portable_refs(value: Any, path: str, findings: list[str]) -> list[str]:
    refs = _unique_strings(value, path, findings)
    for index, ref in enumerate(refs):
        _portable_ref(ref, f"{path}[{index}]", findings)
    return refs


def _scan_forbidden_keys(value: Any, path: str, findings: list[str]) -> None:
    if isinstance(value, dict):
        for key, child in value.items():
            normalized = key.replace("_", "").replace("-", "") if isinstance(key, str) else ""
            allowed = normalized in {"privatereasoningrequired", "authorityeffect"}
            if isinstance(key, str) and not allowed and FORBIDDEN_KEY_RE.search(normalized):
                findings.append(f"{_path(path, key)} is a forbidden private-reasoning or authority field")
            _scan_forbidden_keys(child, _path(path, str(key)), findings)
    elif isinstance(value, list):
        for index, child in enumerate(value):
            _scan_forbidden_keys(child, f"{path}[{index}]", findings)


def check(amendment: Any) -> list[str]:
    """Return deterministic findings for an amendment declaration."""

    findings: list[str] = []
    _scan_forbidden_keys(amendment, "$", findings)
    root = _closed(amendment, ROOT_FIELDS, "$", findings)
    _require_fields(root, ROOT_FIELDS, "$", findings)

    if root.get("kind") != KIND:
        findings.append(f"kind must be {KIND}")
    if root.get("schemaVersion") != 1 or isinstance(root.get("schemaVersion"), bool):
        findings.append("schemaVersion must be 1")
    _non_empty_string(root.get("amendmentId"), "$.amendmentId", findings)
    _non_empty_string(root.get("requestRevision"), "$.requestRevision", findings)
    if root.get("status") != "report_only":
        findings.append("status must be report_only")
    if root.get("authorityEffect") != "none":
        findings.append("authorityEffect must be none")

    subject = _closed(root.get("subject"), SUBJECT_FIELDS, "$.subject", findings)
    _require_fields(subject, SUBJECT_FIELDS, "$.subject", findings)
    _portable_ref(subject.get("worksetRef"), "$.subject.worksetRef", findings)
    trial_fingerprint_valid = _digest(subject.get("trialFingerprint"), "$.subject.trialFingerprint", findings)
    checkpoint = subject.get("checkpoint")
    if not isinstance(checkpoint, str) or checkpoint not in BOUNDARY_ORDER:
        findings.append("$.subject.checkpoint is unsupported")
    if not isinstance(subject.get("selectedMode"), str) or subject.get("selectedMode") not in MODES:
        findings.append("$.subject.selectedMode is unsupported")
    for field in (
        "workflowPatternRef",
        "agentArchitectureRef",
        "agentSwarmRef",
        "coordinationPolicyRef",
    ):
        _portable_ref(subject.get(field), f"$.subject.{field}", findings, nullable=True)

    trigger = _closed(root.get("trigger"), TRIGGER_FIELDS, "$.trigger", findings)
    _require_fields(trigger, TRIGGER_FIELDS, "$.trigger", findings)
    _unique_strings(trigger.get("criterionIds"), "$.trigger.criterionIds", findings)
    _unique_strings(trigger.get("gapClasses"), "$.trigger.gapClasses", findings)
    _portable_refs(trigger.get("evidenceRefs"), "$.trigger.evidenceRefs", findings)

    obligations = root.get("obligations")
    if not isinstance(obligations, list) or not obligations:
        findings.append("$.obligations must be a non-empty array")
        obligations = []
    obligation_ids: list[str] = []
    for index, raw in enumerate(obligations):
        path = f"$.obligations[{index}]"
        obligation = _closed(raw, OBLIGATION_FIELDS, path, findings)
        _require_fields(obligation, OBLIGATION_FIELDS, path, findings)
        obligation_id = obligation.get("obligationId")
        if _non_empty_string(obligation_id, f"{path}.obligationId", findings):
            obligation_ids.append(obligation_id)
        _portable_ref(obligation.get("responsibilityOwnerRef"), f"{path}.responsibilityOwnerRef", findings)
        _non_empty_string(obligation.get("requiredOutcome"), f"{path}.requiredOutcome", findings)
        _portable_ref(obligation.get("evidenceContractRef"), f"{path}.evidenceContractRef", findings)
        apply_boundary = obligation.get("applyAtBoundary")
        if not isinstance(apply_boundary, str) or apply_boundary not in APPLY_BOUNDARIES:
            findings.append(f"{path}.applyAtBoundary is unsupported")
        elif (
            isinstance(checkpoint, str)
            and checkpoint in BOUNDARY_ORDER
            and BOUNDARY_ORDER[apply_boundary] < BOUNDARY_ORDER[checkpoint]
        ):
            findings.append(
                f"{path}.applyAtBoundary must not precede $.subject.checkpoint"
            )
    if len(obligation_ids) != len(set(obligation_ids)):
        findings.append("$.obligations obligationId values must be unique")

    delivery = _closed(root.get("delivery"), DELIVERY_FIELDS, "$.delivery", findings)
    _require_fields(delivery, DELIVERY_FIELDS, "$.delivery", findings)
    _unique_strings(delivery.get("recipientRoleIds"), "$.delivery.recipientRoleIds", findings)
    if delivery.get("acknowledgementRequired") is not True:
        findings.append("$.delivery.acknowledgementRequired must be true")
    if delivery.get("privateReasoningRequired") is not False:
        findings.append("$.delivery.privateReasoningRequired must be false")

    revision = _closed(root.get("revision"), REVISION_FIELDS, "$.revision", findings)
    _require_fields(revision, REVISION_FIELDS, "$.revision", findings)
    baseline_valid = _digest(revision.get("baselineFingerprint"), "$.revision.baselineFingerprint", findings)
    candidate_valid = _digest(revision.get("candidateFingerprint"), "$.revision.candidateFingerprint", findings)
    if (
        baseline_valid
        and candidate_valid
        and revision.get("baselineFingerprint") == revision.get("candidateFingerprint")
    ):
        findings.append("$.revision.candidateFingerprint must differ from baselineFingerprint")
    if (
        trial_fingerprint_valid
        and baseline_valid
        and revision.get("baselineFingerprint") != subject.get("trialFingerprint")
    ):
        findings.append("$.revision.baselineFingerprint must match $.subject.trialFingerprint")
    _unique_strings(revision.get("invalidationConditions"), "$.revision.invalidationConditions", findings)

    return findings


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("amendment", help="path to the amendment JSON")
    args = parser.parse_args()
    try:
        amendment = json.loads(Path(args.amendment).read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as error:
        print(f"cannot read amendment: {error}")
        return 1
    findings = check(amendment)
    if findings:
        print("\n".join(findings))
        return 1
    print("Quality obligation amendment declaration check passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
