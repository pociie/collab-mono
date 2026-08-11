#!/usr/bin/env python3
"""Render a deterministic, report-only bilingual view of a canonical impact packet."""

from __future__ import annotations

import argparse
import importlib.util
import json
import re
import sys
import unicodedata
from datetime import datetime
from pathlib import Path
from typing import Any


SCRIPT_DIR = Path(__file__).resolve().parent
MACHINE_SCRIPT = SCRIPT_DIR / "active_work_change_impact.py"
SPEC = importlib.util.spec_from_file_location("active_work_change_impact_machine", MACHINE_SCRIPT)
if SPEC is None or SPEC.loader is None:
    raise RuntimeError("canonical machine evaluator is unavailable")
MACHINE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = MACHINE
SPEC.loader.exec_module(MACHINE)

SAFE_REF = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._:/@+\-]{0,255}$")
SAFE_PATH = re.compile(r"^[A-Za-z0-9._@+\-]+(?:/[A-Za-z0-9._@+\-]+)*$")
TIMESTAMP = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$")
SEMANTICALLY_UNSAFE = (
    "credential",
    "secret",
    "accesstoken",
    "token",
    "bearer",
    "password",
    "apikey",
    "private",
    "privatekey",
    "rawprompt",
    "prompt",
    "content",
    "instruction",
)
SECRET_PREFIXES = ("skproj",)

LOCALES = {"ko-KR+en-US", "en-US+ko-KR"}
SOURCE_KINDS = {
    "repository_state",
    "orca_run",
    "orca_task",
    "orca_dispatch",
    "worktree",
    "git_target",
    "owner_acknowledgement",
    "governing_contract",
    "decision_gate",
    "generated_evidence",
    "design_input",
}
AUTHORITY_CLASSES = {
    "canonical_machine_evidence",
    "runtime_observation",
    "human_decision",
    "design_input",
    "history_reference",
    "non_authoritative_fixture",
}
INVALIDATION_KEYS = {"target", "assignments", "request", "contract", "source"}
DECISIONS = {
    "allow_successor",
    "allow_approved_replan",
    "hold_current_plan",
    "require_impact_acknowledgement",
    "require_ownership_resolution",
    "require_hitl_replan",
    "require_revalidation",
    "block_safety",
}
HUMAN_DECISIONS = {
    "approve_as_successor",
    "approve_pause_and_replan",
    "approve_owner_transfer",
    "defer",
    "reject",
}
EFFECTS = {
    "append_independent_successor",
    "request_safe_checkpoint",
    "apply_approved_plan_delta",
    "renew_plan_readiness",
    "run_shared_worktree_preflight",
    "source_mutation",
    "git_commit",
    "integration",
    "worker_lifecycle_mutation",
    "task_or_gate_mutation",
    "ownership_transfer",
    "security_override",
    "data_migration",
    "destructive_action",
    "production_activation",
}
NON_AUTHORITY_EFFECTS = {
    "source_mutation",
    "git_commit",
    "integration",
    "worker_lifecycle_mutation",
    "task_or_gate_mutation",
    "ownership_transfer",
    "security_override",
    "data_migration",
    "destructive_action",
    "production_activation",
}
DECISION_ELIGIBLE_EFFECTS = {
    "approve_as_successor": {
        "append_independent_successor",
        "renew_plan_readiness",
        "run_shared_worktree_preflight",
    },
    "approve_pause_and_replan": {
        "request_safe_checkpoint",
        "apply_approved_plan_delta",
        "renew_plan_readiness",
        "run_shared_worktree_preflight",
    },
    "approve_owner_transfer": {
        "request_safe_checkpoint",
        "renew_plan_readiness",
        "run_shared_worktree_preflight",
    },
    "defer": set(),
    "reject": set(),
}
HISTORY_KINDS = {
    "packet_created",
    "source_observed",
    "decision_recorded",
    "revalidation_requested",
    "superseded",
}

STATUS_PRECEDENCE = (
    "safety_blocked",
    "revalidation_required",
    "resolving_ownership",
    "awaiting_owner_acknowledgements",
    "awaiting_human_decision",
    "held_by_human",
    "approved_pending_effects",
    "ready_for_successor",
    "superseded",
)
FRESHNESS_PRECEDENCE = (
    "STALE_TARGET",
    "STALE_ASSIGNMENTS",
    "STALE_REQUEST",
    "STALE_CONTRACT",
    "SOURCE_STATE_CHANGED",
    "UNKNOWN_FRESHNESS",
)

STATUS_LABELS = {
    "safety_blocked": ("안전 차단", "Safety blocked"),
    "revalidation_required": ("재검증 필요", "Revalidation required"),
    "resolving_ownership": ("소유권 확인 중", "Resolving ownership"),
    "awaiting_owner_acknowledgements": ("소유자 확인 대기", "Awaiting owner acknowledgements"),
    "awaiting_human_decision": ("사람의 결정 대기", "Awaiting human decision"),
    "held_by_human": ("사람의 결정으로 보류", "Held by human"),
    "approved_pending_effects": ("승인됨, 별도 효과 실행 대기", "Approved; separate effects pending"),
    "ready_for_successor": ("후속 작업 준비됨", "Ready for successor"),
    "superseded": ("대체됨", "Superseded"),
}
STATUS_CONSEQUENCES = {
    "safety_blocked": "기존 안전 책임자에게 전달하고 중지 / Stop and route to the existing safety owner.",
    "revalidation_required": "기준과 관찰을 다시 수집 / Recapture the baseline and observations.",
    "resolving_ownership": "현재 소유자와 쓰기 범위를 확인 / Resolve the current owner and write scope.",
    "awaiting_owner_acknowledgements": "영향받는 소유자의 현재 확인을 수집 / Collect current affected-owner acknowledgements.",
    "awaiting_human_decision": "다이제스트에 묶인 사람의 결정을 받음 / Obtain a digest-bound human decision.",
    "held_by_human": "현재 계획을 보존 / Preserve the current plan.",
    "approved_pending_effects": "승인 범위 안의 효과를 별도 권한으로 실행 / Apply in-scope effects through their existing authorities.",
    "ready_for_successor": "최소 단계 진입 후 독립 후속 작업을 추가 / Run minimal phase entry before an independent successor.",
    "superseded": "대체 기록을 따라가고 이 보기를 사용하지 않음 / Follow the replacement record; do not use this view.",
}
FRESHNESS_LABELS = {
    "FRESH": ("최신", "Fresh"),
    "STALE_TARGET": ("대상 변경됨", "Target changed"),
    "STALE_ASSIGNMENTS": ("할당 변경됨", "Assignments changed"),
    "STALE_REQUEST": ("요청 변경됨", "Request changed"),
    "STALE_CONTRACT": ("계약 변경됨", "Contract changed"),
    "SOURCE_STATE_CHANGED": ("소스 상태 변경됨", "Source state changed"),
    "UNKNOWN_FRESHNESS": ("최신 여부 알 수 없음", "Freshness unknown"),
}
DECISION_LABELS = {
    "allow_successor": ("독립 후속 작업 가능", "Independent successor eligible"),
    "allow_approved_replan": ("승인된 재계획 효과 대기", "Approved replan effects pending"),
    "hold_current_plan": ("현재 계획 유지", "Keep the current plan"),
    "require_impact_acknowledgement": ("영향 확인 필요", "Impact acknowledgement required"),
    "require_ownership_resolution": ("소유권 확인 필요", "Ownership resolution required"),
    "require_hitl_replan": ("사람의 재계획 결정 필요", "Human replan decision required"),
    "require_revalidation": ("재검증 필요", "Revalidation required"),
    "block_safety": ("안전 차단", "Safety block"),
}
SOURCE_KIND_LABELS = {
    "repository_state": ("저장소 상태", "Repository state"),
    "orca_run": ("Orca 실행", "Orca run"),
    "orca_task": ("Orca 작업", "Orca task"),
    "orca_dispatch": ("Orca 디스패치", "Orca dispatch"),
    "worktree": ("작업트리", "Worktree"),
    "git_target": ("Git 대상", "Git target"),
    "owner_acknowledgement": ("소유자 확인", "Owner acknowledgement"),
    "governing_contract": ("관리 계약", "Governing contract"),
    "decision_gate": ("결정 게이트", "Decision gate"),
    "generated_evidence": ("생성 근거", "Generated evidence"),
    "design_input": ("설계 입력", "Design input"),
}
AUTHORITY_LABELS = {
    "canonical_machine_evidence": ("정규 기계 근거", "Canonical machine evidence"),
    "runtime_observation": ("런타임 관찰", "Runtime observation"),
    "human_decision": ("사람의 결정", "Human decision"),
    "design_input": ("설계 입력", "Design input"),
    "history_reference": ("이력 참조", "History reference"),
    "non_authoritative_fixture": ("비권한 예시", "Non-authoritative fixture"),
}


def _object(value: Any, name: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError(f"{name} must be an object")
    return value


def _array(value: Any, name: str) -> list[Any]:
    if not isinstance(value, list):
        raise ValueError(f"{name} must be an array")
    return value


def _keys(value: dict[str, Any], name: str, required: set[str], allowed: set[str]) -> None:
    missing = sorted(required - value.keys())
    extra = sorted(value.keys() - allowed)
    if missing:
        raise ValueError(f"{name} is missing required fields: {', '.join(missing)}")
    if extra:
        raise ValueError(f"{name} has unknown fields: {', '.join(extra)}")


def _choice(value: Any, name: str, choices: set[str]) -> str:
    if not isinstance(value, str) or value not in choices:
        raise ValueError(f"{name} has an unsupported value")
    return value


def _semantic_safe(value: str) -> bool:
    compact = re.sub(r"[^A-Za-z0-9]", "", value).lower()
    return not any(term in compact for term in SEMANTICALLY_UNSAFE) and not any(
        compact.startswith(prefix) for prefix in SECRET_PREFIXES
    )


def _reject_unsafe_render_candidates(value: Any, field: str | None = None) -> None:
    """Reject semantic payload markers before canonical validation can echo them."""
    rendered_fields = {
        "id",
        "repositoryId",
        "integrationTargetRef",
        "affectedAssignmentIds",
        "ownerRef",
        "worktreeId",
        "writePaths",
        "conflictDomains",
        "assignmentId",
        "acknowledgementRef",
        "invalidatedEvidenceRefs",
        "decisionRef",
        "reference",
        "observedRevisionOrDigest",
        "currentRevisionOrDigest",
        "collectedBy",
        "supersedesRefs",
        "supersedesReceiptRefs",
        "ref",
        "supersededByRef",
    }
    if isinstance(value, dict):
        for key, item in value.items():
            _reject_unsafe_render_candidates(item, key)
        return
    if isinstance(value, list):
        for item in value:
            _reject_unsafe_render_candidates(item, field)
        return
    if field in rendered_fields and isinstance(value, str) and not _semantic_safe(value):
        raise ValueError("human view contains semantically unsafe rendered content")


def _safe_ref(value: Any, name: str) -> str:
    if not isinstance(value, str) or not SAFE_REF.fullmatch(value) or not _semantic_safe(value):
        raise ValueError(f"{name} must be a safe opaque reference")
    return value


def _timestamp(value: Any, name: str) -> str:
    if not isinstance(value, str) or not TIMESTAMP.fullmatch(value):
        raise ValueError(f"{name} must be a UTC second-precision timestamp")
    datetime.strptime(value, "%Y-%m-%dT%H:%M:%SZ")
    return value


def _unique_choices(value: Any, name: str, choices: set[str]) -> list[str]:
    items = _array(value, name)
    result = [_choice(item, f"{name}[]", choices) for item in items]
    if len(result) != len(set(result)):
        raise ValueError(f"{name} must not contain duplicates")
    return result


def _unique_refs(value: Any, name: str) -> list[str]:
    items = _array(value, name)
    result = [_safe_ref(item, f"{name}[]") for item in items]
    if len(result) != len(set(result)):
        raise ValueError(f"{name} must not contain duplicates")
    return result


def _validate_rendered_machine_values(packet: dict[str, Any]) -> None:
    review = packet["review"]
    _safe_ref(review["changeRequest"]["id"], "canonicalPacket.review.changeRequest.id")
    _safe_ref(review["baseline"]["repositoryId"], "canonicalPacket.review.baseline.repositoryId")
    _safe_ref(
        review["baseline"]["integrationTargetRef"],
        "canonicalPacket.review.baseline.integrationTargetRef",
    )
    for index, assignment in enumerate(review["activeAssignments"]):
        _safe_ref(assignment["id"], f"canonicalPacket.review.activeAssignments[{index}].id")
        _safe_ref(assignment["worktreeId"], f"canonicalPacket.review.activeAssignments[{index}].worktreeId")
        if "ownerRef" in assignment:
            _safe_ref(assignment["ownerRef"], f"canonicalPacket.review.activeAssignments[{index}].ownerRef")
        for path in assignment["writePaths"]:
            if not SAFE_PATH.fullmatch(path) or not _semantic_safe(path):
                raise ValueError("canonical packet contains a path unsafe for Markdown projection")
        for domain in assignment["conflictDomains"]:
            _safe_ref(domain, f"canonicalPacket.review.activeAssignments[{index}].conflictDomains[]")
    for index, report in enumerate(review["impactReports"]):
        _safe_ref(report["acknowledgementRef"], f"canonicalPacket.review.impactReports[{index}].acknowledgementRef")
        for reference in report["invalidatedEvidenceRefs"]:
            _safe_ref(
                reference,
                f"canonicalPacket.review.impactReports[{index}].invalidatedEvidenceRefs[]",
            )


def validate_envelope(data: Any) -> dict[str, Any]:
    root = _object(data, "input")
    _reject_unsafe_render_candidates(root)
    required = {"schemaVersion", "canonicalPacket", "generatedAt", "locale", "sourceRecords", "decisionReceipts", "history"}
    allowed = required | {"supersededByRef"}
    _keys(root, "input", required, allowed)
    if not isinstance(root["schemaVersion"], int) or isinstance(root["schemaVersion"], bool) or root["schemaVersion"] != 1:
        raise ValueError("schemaVersion must be integer 1")
    packet = MACHINE.validate_input(root["canonicalPacket"])
    _validate_rendered_machine_values(packet)
    _timestamp(root["generatedAt"], "generatedAt")
    _choice(root["locale"], "locale", LOCALES)
    if "supersededByRef" in root:
        _safe_ref(root["supersededByRef"], "supersededByRef")

    source_ids: set[str] = set()
    for index, raw in enumerate(_array(root["sourceRecords"], "sourceRecords")):
        record = _object(raw, f"sourceRecords[{index}]")
        required_source = {"id", "sourceKind", "authorityClass", "reference", "observedAt", "observedRevisionOrDigest", "invalidationKeys", "collectedBy", "supersedesRefs"}
        allowed_source = required_source | {"currentRevisionOrDigest"}
        _keys(record, f"sourceRecords[{index}]", required_source, allowed_source)
        source_id = _safe_ref(record["id"], f"sourceRecords[{index}].id")
        if source_id in source_ids:
            raise ValueError("source record ids must be unique")
        source_ids.add(source_id)
        _choice(record["sourceKind"], f"sourceRecords[{index}].sourceKind", SOURCE_KINDS)
        _choice(record["authorityClass"], f"sourceRecords[{index}].authorityClass", AUTHORITY_CLASSES)
        _safe_ref(record["reference"], f"sourceRecords[{index}].reference")
        _timestamp(record["observedAt"], f"sourceRecords[{index}].observedAt")
        _safe_ref(record["observedRevisionOrDigest"], f"sourceRecords[{index}].observedRevisionOrDigest")
        if "currentRevisionOrDigest" in record:
            _safe_ref(record["currentRevisionOrDigest"], f"sourceRecords[{index}].currentRevisionOrDigest")
        _unique_choices(record["invalidationKeys"], f"sourceRecords[{index}].invalidationKeys", INVALIDATION_KEYS)
        _safe_ref(record["collectedBy"], f"sourceRecords[{index}].collectedBy")
        _unique_refs(record["supersedesRefs"], f"sourceRecords[{index}].supersedesRefs")

    receipts = _array(root["decisionReceipts"], "decisionReceipts")
    decision = packet["humanDecision"]
    if not decision["required"] and receipts:
        raise ValueError("decisionReceipts require a complete canonical human decision")
    receipt_ids: set[str] = set()
    for index, raw in enumerate(receipts):
        receipt = _object(raw, f"decisionReceipts[{index}]")
        required_receipt = {
            "id", "decision", "decisionRef", "recordedAt", "reviewedImpactPacketDigest",
            "reviewedRequestDigest", "reviewedTargetHead", "reviewedAssignmentSetDigest",
            "reviewedGoverningContractDigest", "effectsAuthorized", "effectsNotAuthorized",
            "invalidationKeys", "supersedesReceiptRefs",
        }
        allowed_receipt = required_receipt | {"expiresAt"}
        _keys(receipt, f"decisionReceipts[{index}]", required_receipt, allowed_receipt)
        receipt_id = _safe_ref(receipt["id"], f"decisionReceipts[{index}].id")
        if receipt_id in receipt_ids:
            raise ValueError("decision receipt ids must be unique")
        receipt_ids.add(receipt_id)
        _choice(receipt["decision"], f"decisionReceipts[{index}].decision", HUMAN_DECISIONS)
        _safe_ref(receipt["decisionRef"], f"decisionReceipts[{index}].decisionRef")
        _timestamp(receipt["recordedAt"], f"decisionReceipts[{index}].recordedAt")
        if "expiresAt" in receipt:
            _timestamp(receipt["expiresAt"], f"decisionReceipts[{index}].expiresAt")
        for field in (
            "reviewedImpactPacketDigest", "reviewedRequestDigest", "reviewedTargetHead",
            "reviewedAssignmentSetDigest", "reviewedGoverningContractDigest",
        ):
            _safe_ref(receipt[field], f"decisionReceipts[{index}].{field}")
        authorized = _unique_choices(receipt["effectsAuthorized"], f"decisionReceipts[{index}].effectsAuthorized", EFFECTS)
        not_authorized = _unique_choices(receipt["effectsNotAuthorized"], f"decisionReceipts[{index}].effectsNotAuthorized", EFFECTS)
        if set(authorized) & set(not_authorized):
            raise ValueError("decision receipt effect sets must be disjoint")
        if not set(authorized) <= DECISION_ELIGIBLE_EFFECTS[receipt["decision"]]:
            raise ValueError("decision receipt exceeds the canonical decision effect scope")
        if not NON_AUTHORITY_EFFECTS <= set(not_authorized):
            raise ValueError("decision receipt must preserve every report-only non-authority")
        receipt_invalidation_keys = _unique_choices(
            receipt["invalidationKeys"],
            f"decisionReceipts[{index}].invalidationKeys",
            INVALIDATION_KEYS,
        )
        if set(receipt_invalidation_keys) != INVALIDATION_KEYS:
            raise ValueError("decision receipt must fail closed on every invalidation dimension")
        _unique_refs(receipt["supersedesReceiptRefs"], f"decisionReceipts[{index}].supersedesReceiptRefs")
        bindings = {
            "decision": "decision",
            "decisionRef": "decisionRef",
            "reviewedImpactPacketDigest": "reviewedImpactPacketDigest",
            "reviewedRequestDigest": "reviewedRequestDigest",
            "reviewedTargetHead": "reviewedTargetHead",
            "reviewedAssignmentSetDigest": "reviewedAssignmentSetDigest",
            "reviewedGoverningContractDigest": "reviewedGoverningContractDigest",
        }
        if any(receipt[left] != decision[right] for left, right in bindings.items()):
            raise ValueError("decision receipt does not bind the canonical human decision")

    history_ids: set[str] = set()
    for index, raw in enumerate(_array(root["history"], "history")):
        item = _object(raw, f"history[{index}]")
        fields = {"id", "kind", "recordedAt", "ref", "supersedesRefs"}
        _keys(item, f"history[{index}]", fields, fields)
        history_id = _safe_ref(item["id"], f"history[{index}].id")
        if history_id in history_ids:
            raise ValueError("history ids must be unique")
        history_ids.add(history_id)
        _choice(item["kind"], f"history[{index}].kind", HISTORY_KINDS)
        _timestamp(item["recordedAt"], f"history[{index}].recordedAt")
        _safe_ref(item["ref"], f"history[{index}].ref")
        _unique_refs(item["supersedesRefs"], f"history[{index}].supersedesRefs")
    return root


def derive_freshness(envelope: dict[str, Any]) -> str:
    packet = envelope["canonicalPacket"]
    baseline = packet["review"]["baseline"]
    expected = {
        "target": baseline["observedTargetHead"],
        "assignments": baseline["assignmentSetDigest"],
        "request": packet["review"]["changeRequest"]["digest"],
        "contract": baseline["governingContractDigest"],
    }
    markers: set[str] = set()
    covered: set[str] = set()
    marker_for_key = {
        "target": "STALE_TARGET",
        "assignments": "STALE_ASSIGNMENTS",
        "request": "STALE_REQUEST",
        "contract": "STALE_CONTRACT",
        "source": "SOURCE_STATE_CHANGED",
    }
    for record in envelope["sourceRecords"]:
        keys = record["invalidationKeys"]
        if not keys:
            continue
        covered.update(keys)
        current = record.get("currentRevisionOrDigest")
        if current is None:
            markers.add("UNKNOWN_FRESHNESS")
            continue
        for key in keys:
            if key in expected and record["observedRevisionOrDigest"] != expected[key]:
                markers.add(marker_for_key[key])
            if current != record["observedRevisionOrDigest"]:
                markers.add(marker_for_key[key])
    for receipt in envelope["decisionReceipts"]:
        if receipt.get("expiresAt") and receipt["expiresAt"] <= envelope["generatedAt"]:
            markers.add("UNKNOWN_FRESHNESS")
    if covered != INVALIDATION_KEYS:
        markers.add("UNKNOWN_FRESHNESS")
    for marker in FRESHNESS_PRECEDENCE:
        if marker in markers:
            return marker
    return "FRESH"


def derive_status(envelope: dict[str, Any], machine_decision: str, freshness: str) -> str:
    superseded = "supersededByRef" in envelope
    signals = {
        "safety_blocked": machine_decision == "block_safety",
        "revalidation_required": freshness != "FRESH" or machine_decision == "require_revalidation",
        "resolving_ownership": machine_decision == "require_ownership_resolution",
        "awaiting_owner_acknowledgements": machine_decision == "require_impact_acknowledgement",
        "awaiting_human_decision": machine_decision == "require_hitl_replan",
        "held_by_human": machine_decision == "hold_current_plan",
        "approved_pending_effects": not superseded and machine_decision == "allow_approved_replan",
        "ready_for_successor": not superseded and machine_decision == "allow_successor",
        "superseded": superseded,
    }
    return next(status for status in STATUS_PRECEDENCE if signals[status])


def _label(labels: dict[str, tuple[str, str]], key: str) -> str:
    ko, en = labels[key]
    return f"{ko} / {en}"


def _display_width(value: str) -> int:
    return sum(2 if unicodedata.east_asian_width(character) in {"W", "F"} else 1 for character in value)


def _markdown_table(headers: list[str], rows: list[list[str]]) -> list[str]:
    widths = []
    for column, header in enumerate(headers):
        widths.append(max(3, _display_width(header), *(_display_width(row[column]) for row in rows)))

    def table_row(cells: list[str]) -> str:
        padded = [cell + " " * (widths[index] - _display_width(cell)) for index, cell in enumerate(cells)]
        return "| " + " | ".join(padded) + " |"

    return [table_row(headers), "| " + " | ".join("-" * width for width in widths) + " |", *(table_row(row) for row in rows)]


def render(envelope_data: Any) -> str:
    envelope = validate_envelope(envelope_data)
    packet = envelope["canonicalPacket"]
    result = MACHINE.evaluate(packet)
    freshness = derive_freshness(envelope)
    status = derive_status(envelope, result.decision, freshness)
    blocking = status in {
        "safety_blocked", "revalidation_required", "resolving_ownership",
        "awaiting_owner_acknowledgements", "awaiting_human_decision", "held_by_human", "superseded",
    }
    stale_or_blocking = freshness != "FRESH" or blocking
    prohibition = "재검증 전 실행 금지 / Do not act before revalidation"
    blocking_notice = "현재 차단 해소 전 실행 금지 / Do not act until the current block is resolved"
    review = packet["review"]
    baseline = review["baseline"]

    lines = [
        "# Active Work Change Impact — Human Operational View",
        "",
        f"> {prohibition}" if freshness != "FRESH" else "> 파생된 읽기 전용 보기 / Derived read-only view",
        "",
        "## Current state / 현재 상태",
        "",
        f"- 생성 시각 / Generated at: `{envelope['generatedAt']}`",
        f"- 운영 상태 / Operational status: **{_label(STATUS_LABELS, status)}** (`{status}`)",
        f"- 최신성 / Freshness: **{_label(FRESHNESS_LABELS, freshness)}** (`{freshness}`)",
        f"- 정규 패킷 다이제스트 / Canonical packet digest: `{packet['impactPacketDigest']}`",
        "- 권한 / Authority: 보기 전용이며 정규 패킷이나 저장소 상태를 변경하지 않음 / Read-only; does not alter the canonical packet or repository state.",
        "",
        "## Why it matters / 왜 중요한가",
        "",
        f"- 결과 / Consequence: {STATUS_CONSEQUENCES[status]}",
        "- 이 Markdown은 파생 출력이며 권한 입력으로 역파싱할 수 없음 / This Markdown is derived output and must never be reverse-parsed as authority.",
        "- `docs/plan/**`은 계획 이력이며 현재 운영 상태가 아님 / `docs/plan/**` is planning history, not current operational state.",
        "",
        "## Decisions needed / 필요한 결정",
        "",
    ]
    if stale_or_blocking:
        lines.extend([
            f"- {prohibition if freshness != 'FRESH' else blocking_notice}",
            "- 정규 판단의 실행 표현은 차단 상태에서 숨김 / Action-oriented rendering of the canonical decision is suppressed while blocked.",
        ])
    else:
        lines.append(f"- 정규 판단 / Canonical decision: **{_label(DECISION_LABELS, result.decision)}**")
    if envelope["decisionReceipts"]:
        for receipt in envelope["decisionReceipts"]:
            eligible = "none" if stale_or_blocking else ", ".join(receipt["effectsAuthorized"]) or "none"
            lines.extend([
                "",
                f"### 결정 영수증 / Decision receipt `{receipt['id']}`",
                "",
                f"- 결정 및 참조 / Decision and ref: `{receipt['decision']}` / `{receipt['decisionRef']}`",
                f"- 적격 후속 효과 / Eligible follow-up effects: `{eligible}`",
                f"- 권한 없음 / Effects not authorized: `{', '.join(receipt['effectsNotAuthorized'])}`",
                f"- 만료 / Expires: `{receipt.get('expiresAt', 'no-fixed-expiry')}`",
                f"- 무효화 키 / Invalidation keys: `{', '.join(receipt['invalidationKeys']) or 'none'}`",
                f"- 대체 영수증 / Supersedes receipts: `{', '.join(receipt['supersedesReceiptRefs']) or 'none'}`",
                "- 이 영수증은 효과를 직접 실행하지 않음 / This receipt does not perform effects.",
            ])
    lines.extend([
        "",
        "## Next actions / 다음 조치",
        "",
        f"- {prohibition}" if freshness != "FRESH" else f"- {result.next_action}",
        "- 실제 효과는 기존 능력 소유자가 별도로 승인하고 실행 / Existing capability owners must separately authorize and perform effects.",
        "",
        "## Ownership / 소유권",
        "",
    ])
    owner_rows = []
    for assignment in sorted(review["activeAssignments"], key=lambda item: item["id"]):
        owner = assignment.get("ownerRef", "unresolved")
        owner_rows.append([f"`{assignment['id']}`", f"`{owner}`", f"`{assignment['access']}`", f"`{assignment['state']}`", f"`{assignment['worktreeId']}`"])
    lines.extend(_markdown_table(
        ["할당 / Assignment", "소유자 / Owner", "접근 / Access", "상태 / State", "작업트리 / Worktree"],
        owner_rows,
    ))
    claim_rows: list[list[str]] = []
    for assignment in sorted(review["activeAssignments"], key=lambda item: item["id"]):
        paths = sorted(assignment["writePaths"]) or ["none"]
        domains = sorted(assignment["conflictDomains"]) or ["none"]
        count = max(len(paths), len(domains))
        for index in range(count):
            claim_rows.append([f"`{assignment['id']}`", f"`{paths[index] if index < len(paths) else ''}`", f"`{domains[index] if index < len(domains) else ''}`"])
    if not claim_rows:
        claim_rows.append(["`none`", "`none`", "`none`"])
    lines.extend(["", *_markdown_table(
        ["할당 / Assignment", "쓰기 경로 / Write path", "충돌 영역 / Conflict domain"],
        claim_rows,
    )])
    lines.extend([
        "",
        "## Evidence / 근거",
        "",
        f"- 요청 ID / Request id: `{review['changeRequest']['id']}`",
        f"- 요청 다이제스트 / Request digest: `{review['changeRequest']['digest']}`",
        f"- 예상 대상 커밋 / Expected target: `{baseline['expectedTargetHead']}`",
        f"- 관찰 대상 커밋 / Observed target: `{baseline['observedTargetHead']}`",
        f"- 할당 집합 다이제스트 / Assignment-set digest: `{baseline['assignmentSetDigest']}`",
        f"- 계약 다이제스트 / Governing-contract digest: `{baseline['governingContractDigest']}`",
        f"- 영향 확인 참조 / Acknowledgement refs: `{', '.join(sorted(report['acknowledgementRef'] for report in review['impactReports'])) or 'none'}`",
        "- 요청 원문, 터미널 기록, 비밀값은 출력하지 않음 / Request prose, terminal transcripts, and secrets are not rendered.",
        "",
        "## Sources / 출처",
        "",
    ])
    source_rows = []
    for source in sorted(envelope["sourceRecords"], key=lambda item: item["id"]):
        current = source.get("currentRevisionOrDigest", "unknown")
        source_rows.append([
            f"`{source['reference']}`", _label(SOURCE_KIND_LABELS, source["sourceKind"]),
            _label(AUTHORITY_LABELS, source["authorityClass"]), f"`{source['observedAt']}`",
            f"`{source['observedRevisionOrDigest']}`", f"`{current}`", f"`{source['collectedBy']}`",
            f"`{', '.join(source['supersedesRefs']) or 'none'}`",
        ])
    lines.extend(_markdown_table(
        ["소스 / Source", "종류 / Kind", "권한 분류 / Authority class", "관찰 시각 / Observed at", "관찰 버전 / Observed revision", "현재 버전 / Current revision", "수집자 / Collector", "대체 대상 / Supersedes"],
        source_rows,
    ))
    lines.extend([
        "",
        "## History / 이력",
        "",
    ])
    history_rows = []
    for item in envelope["history"]:
        history_rows.append([f"`{item['id']}`", f"`{item['kind']}`", f"`{item['recordedAt']}`", f"`{item['ref']}`", f"`{', '.join(item['supersedesRefs']) or 'none'}`"])
    if not envelope["history"]:
        history_rows.append(["`none`"] * 5)
    lines.extend(_markdown_table(
        ["기록 / Record", "종류 / Kind", "시각 / Time", "참조 / Ref", "대체 대상 / Supersedes"],
        history_rows,
    ))
    return "\n".join(lines) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path)
    args = parser.parse_args()
    try:
        data = json.loads(args.input.read_text(encoding="utf-8"))
        print(render(data), end="")
    except (OSError, ValueError, json.JSONDecodeError) as error:
        print(f"human view input invalid: {error}", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
