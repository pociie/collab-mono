#!/usr/bin/env python3
"""Check harness plan packets for report-only workflow shape.

This checker validates documentation structure only. It does not prove product
runtime behavior and must not become a hidden runtime gate.
"""

from __future__ import annotations

import argparse
import re
from dataclasses import dataclass
from pathlib import Path

from harness_evidence_signal_policy import all_required_evidence_signals
from harness_priority_gate_policy import (
    ALLOWED_PRIORITY_GATE_STATUSES,
    PRIORITY_GATE_CANDIDATES,
)


ROOT = Path(__file__).resolve().parents[5]
DEFAULT_PLAN_DIR = ROOT / "docs" / "plan" / "harness"

PACKET_REQUIRED_HEADINGS = (
    "Purpose",
    "Responsibility Packet",
    "Classification",
    "Validation Matrix",
    "Completion Audit",
    "Next Action",
)

PACKET_REQUIRED_FIELDS = (
    "featureSliceId",
    "ownerModule",
    "acceptedBaseline",
    "capabilityGap",
    "contractChange",
    "nonOwnerRules",
    "compatibilityPath",
    "publicSurfaceImpact",
    "runtimeBehaviorImpact",
    "patchEvidenceDependency",
    "validationCommands",
    "regressionHandoff",
)

EVIDENCE_TASK_REQUIRED_HEADINGS = (
    "Purpose",
    "Evidence Task Packet",
    "Non-Owner Rules",
    "Current Status",
)

EVIDENCE_TASK_REQUIRED_FIELDS = (
    "selectedCandidate",
    "promotionDecision",
    "ownerModule",
    "changedArtifact",
    "typescriptHandoffTarget",
    "moduleExecutionFlowBinding",
    "acceptanceScenario",
    "runtimeImpact",
    "publicSurfaceImpact",
    "patchEvidencePlan",
    "typescriptTestScope",
    "validationCommands",
    "nextPacket",
)

EVIDENCE_TASK_INDEX_FILES = (
    "README.md",
    "harness-loop-phase-module-current-state.md",
    "harness-loop-phase-module-feature-addition-plan.md",
    "remaining-feature-promotion-decision-follow-up.md",
)

CURRENT_STATE_REQUIRED_HEADINGS = (
    "Purpose",
    "Current Guardrails",
    "Queue State",
    "Parallel Workboard",
    "Selected Next Work",
    "Validation Evidence",
    "Completion Audit",
    "Next Action",
)

FEATURE_PLAN_REQUIRED_HEADINGS = (
    "Purpose",
    "Inputs",
    "Module Responsibility Contract",
    "Feature Addition Source Of Truth",
    "Meaningful Feature Gate",
    "Classification Before Implementation",
    "Module Lane Packets",
    "Conflict And Gate Matrix",
    "Validation Matrix",
    "Completion Audit",
    "Initial Feature Queue",
    "Next Action",
)

ALLOWED_PUBLIC_SURFACE_IMPACTS = (
    "none",
    "diagnostic_only",
    "public_contract_gate_required",
)

ALLOWED_RUNTIME_BEHAVIOR_IMPACTS = (
    "none",
    "report_only",
    "runtime_preparation",
    "driver_behavior",
    "lifecycle_hardening",
)

ALLOWED_CLASSIFICATIONS = (
    "module_feature_slice",
    "projection_only",
    "patch_owned_drift",
    "needs_patch_evidence",
    "public_contract_change",
    "runtime_lifecycle_hardening",
    "support_only",
    "out_of_scope",
)

PROMOTION_INTAKE_REQUIRED_HANDOFF_FIELDS = (
    "typescriptHandoffTarget",
    "moduleExecutionFlowBinding",
    "typescriptTestScope",
)

NEXT_ACTION_TYPESCRIPT_HANDOFF_TERMS = (
    "changed TypeScript artifact",
    "TypeScript handoff target",
    "execution flow binding",
)

NEXT_ACTION_DECISION_GATE_TERMS = (
    "decisionGateSummary",
    "Decision Gate Summary",
    "productCodeAllowed",
    "availableDeferDecision",
    "open_module_feature_slice",
)

DISCOVERY_OUTPUT_REQUIRED_HANDOFF_FIELDS = (
    "typescriptHandoffTarget",
    "moduleExecutionFlowBinding",
    "typescriptTestScope",
)

FEATURE_PLAN_TYPESCRIPT_HANDOFF_TERMS = (
    "Support Tool To TypeScript Handoff",
    "changed TypeScript artifact",
    "execution flow",
)

CURRENT_STATE_TYPESCRIPT_HANDOFF_TERMS = (
    "Support-to-TypeScript handoff",
    "TypeScript artifact",
    "support/patch evidence",
)

STALE_CURRENT_STATE_NEXT_DECISION_PATTERNS = (
    (
        re.compile(r"ask\s+the\s+P1[^.\n]*question\s+first", re.IGNORECASE),
        "current state must not direct the loop to ask the P1 question first when the live next decision is report-derived",
    ),
    (
        re.compile(r"ask\s+the\s+P1[^.\n]*question\s+before\s+the\s+P2", re.IGNORECASE),
        "current state must not hard-code P1 before P2; use decisionGateSummary.nextDecision from the next-action report",
    ),
    (
        re.compile(r"P2\s+`?skill_packages`?[^.\n]*only\s+if\s+P1", re.IGNORECASE),
        "current state must not make the P2 skill_packages question conditional on reopening P1",
    ),
)

OPERATIONAL_ENTRYPOINT_TERMS = (
    "harness_next_action_report.py --plan-dir docs/plan/harness",
    "harness_promotion_evidence_intake.py guide all --plan-dir docs/plan/harness",
    "harness_promotion_evidence_intake.py validate-runners --plan-dir docs/plan/harness",
    "apps/components/generic-sub-domain/chat-gateway/dist/socket-evidence-cli.js",
)

OPERATIONAL_SOURCE_ENTRYPOINTS = (
    ROOT / "apps" / "components" / "generic-sub-domain" / "chat-gateway" / "socket-evidence-cli.ts",
    ROOT
    / "apps"
    / "components"
    / "generic-sub-domain"
    / "chat-gateway"
    / "adapters"
    / "inbound"
    / "cli"
    / "chat-prompt-socket-evidence-runner.ts",
)

REQUIRED_CONDITIONAL_EVIDENCE_NAMES = (
    "selectedAgentGrantBoundary",
    "chatGatewayArtifactTargetBoundary",
    "expectedBehaviorDecisionGate",
    "directDownstreamParityEvidence",
    "runtimePreparationOutputTarget",
    "lifecycleControlBoundary",
)

MERGED_P2_GATEWAY_TARGET_OPTION = "artifact readiness or routing-context mediation"

REQUIRED_P2_BEHAVIOR_TARGETS = (
    "keep implemented dynamic workflow/capability continuity",
    "planning-decision behavior beyond continuity",
    "runtime preparation behavior",
    "tool grant policy",
    "hook loading boundary",
    "driver-facing diagnostics",
    "artifact readiness",
    "routing-context mediation",
    "keep manifest diagnostic/report-only",
)

REPEAT_CORRECTION_TRIGGER_TERMS = (
    "repeatStopRecommendation",
    "same semantic state repeats for three loops",
    "rejected_repeated_no_progress",
)

REPEAT_CORRECTION_REQUIRED_FIELDS = (
    "repeatCount",
    "sameStateEvidence",
    "wrongProblem",
    "rootCause",
    "planCorrection",
    "nextAllowedMove",
)

REPEAT_CORRECTION_RECORD_FILES = (
    "harness-loop-phase-module-current-state.md",
    "remaining-feature-promotion-decision-follow-up.md",
    "artifact-component-behavior-target-decision-follow-up.md",
)

CONDITIONAL_EVIDENCE_REFERENCE_FILES = (
    "harness-loop-phase-module-current-state.md",
    "harness-loop-phase-module-feature-addition-plan.md",
    "harness-next-action-report-slice.md",
    "remaining-feature-promotion-decision-follow-up.md",
    "README.md",
)

ARTIFACT_SECTION_HEADINGS = (
    "Changed Artifacts",
    "Changed TypeScript Artifacts",
)

ARTIFACT_PATH_SUFFIXES = (
    ".ts",
    ".tsx",
    ".js",
    ".json",
    ".md",
    ".py",
)

LEGACY_ARTIFACT_PATH_PREFIXES = {
    "core-domain/agent-runtime/": "apps/components/core-domain/agent-runtime/",
    "apps/components/chat-gateway/": "apps/components/generic-sub-domain/chat-gateway/",
}

TRANSIENT_EVIDENCE_PATH_PREFIXES = (
    "tmp/harness/",
)


@dataclass(frozen=True)
class Finding:
    severity: str
    path: str
    message: str


@dataclass(frozen=True)
class FeaturePlanContract:
    required_fields: tuple[str, ...]
    allowed_public_surface_impacts: tuple[str, ...]
    allowed_runtime_behavior_impacts: tuple[str, ...]
    allowed_classifications: tuple[str, ...]


def rel(path: Path) -> str:
    try:
        return str(path.resolve().relative_to(ROOT))
    except ValueError:
        return str(path)


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def has_heading(text: str, heading: str) -> bool:
    target = heading.lower()
    for line in text.splitlines():
        if line.startswith("#") and line.strip("# ").strip().lower() == target:
            return True
    return False


def packet_files(plan_dir: Path) -> list[Path]:
    return sorted([
        *plan_dir.glob("*-slice.md"),
        *plan_dir.glob("*-follow-up.md"),
    ])


def evidence_task_files(plan_dir: Path) -> list[Path]:
    return sorted(plan_dir.glob("*-evidence-task.md"))


def heading_findings(path: Path, text: str, headings: tuple[str, ...]) -> list[Finding]:
    findings: list[Finding] = []
    for heading in headings:
        if not has_heading(text, heading):
            findings.append(Finding(
                "issue",
                rel(path),
                f"missing required heading: {heading}",
            ))
    return findings


def responsibility_packet_section(text: str) -> str:
    return section_between_headings(text, "Responsibility Packet")


def section_between_headings(text: str, heading: str) -> str:
    match = re.search(
        rf"^## {re.escape(heading)}\s*$([\s\S]*?)(?=^## |\Z)",
        text,
        re.MULTILINE,
    )
    return match.group(1) if match else ""


def section_between_subheadings(text: str, heading: str) -> str:
    match = re.search(
        rf"^### {re.escape(heading)}\s*$([\s\S]*?)(?=^### |^## |\Z)",
        text,
        re.MULTILINE,
    )
    return match.group(1) if match else ""


def markdown_code_values(text: str) -> set[str]:
    return set(re.findall(r"`([^`]+)`", text))


def markdown_table_rows(section: str) -> list[list[str]]:
    rows: list[list[str]] = []
    for line in section.splitlines():
        stripped = line.strip()
        if not stripped.startswith("|") or not stripped.endswith("|"):
            continue
        cells = [cell.strip() for cell in stripped.strip("|").split("|")]
        if all(re.fullmatch(r":?-{3,}:?", cell) for cell in cells):
            continue
        rows.append(cells)
    return rows


def single_code_value(cell: str) -> str | None:
    match = re.fullmatch(r"`([^`]+)`", cell.strip())
    return match.group(1) if match else None


def responsibility_packet_fields(text: str) -> dict[str, str]:
    fields: dict[str, str] = {}
    for row in markdown_table_rows(responsibility_packet_section(text)):
        if len(row) < 2:
            continue
        field = single_code_value(row[0])
        if field:
            fields[field] = row[1]
    return fields


def evidence_task_packet_fields(text: str) -> dict[str, str]:
    fields: dict[str, str] = {}
    for row in markdown_table_rows(section_between_headings(text, "Evidence Task Packet")):
        if len(row) < 2:
            continue
        field = single_code_value(row[0])
        if field:
            fields[field] = row[1]
    return fields


def feature_plan_contract(text: str) -> FeaturePlanContract:
    source_rows = markdown_table_rows(section_between_headings(text, "Feature Addition Source Of Truth"))
    required_fields: list[str] = []
    allowed_public_surface_impacts: tuple[str, ...] = ALLOWED_PUBLIC_SURFACE_IMPACTS
    allowed_runtime_behavior_impacts: tuple[str, ...] = ALLOWED_RUNTIME_BEHAVIOR_IMPACTS
    for row in source_rows:
        if len(row) < 2 or row[0].lower() == "field":
            continue
        field = single_code_value(row[0])
        if not field:
            continue
        required_fields.append(field)
        if field == "publicSurfaceImpact":
            values = tuple(sorted(markdown_code_values(row[1])))
            if values:
                allowed_public_surface_impacts = values
        if field == "runtimeBehaviorImpact":
            values = tuple(sorted(markdown_code_values(row[1])))
            if values:
                allowed_runtime_behavior_impacts = values

    classifications: list[str] = []
    classification_rows = markdown_table_rows(section_between_headings(text, "Classification Before Implementation"))
    for row in classification_rows:
        if not row or row[0].lower() == "classification":
            continue
        value = single_code_value(row[0])
        if value:
            classifications.append(value)

    return FeaturePlanContract(
        required_fields=tuple(required_fields) or PACKET_REQUIRED_FIELDS,
        allowed_public_surface_impacts=allowed_public_surface_impacts,
        allowed_runtime_behavior_impacts=allowed_runtime_behavior_impacts,
        allowed_classifications=tuple(classifications) or ALLOWED_CLASSIFICATIONS,
    )


def packet_feature_slice_id(path: Path) -> str | None:
    section = responsibility_packet_section(read(path))
    match = re.search(r"\|\s*`featureSliceId`\s*\|\s*`([^`]+)`\s*\|", section)
    return match.group(1) if match else None


def packet_owner_module(path: Path) -> str | None:
    section = responsibility_packet_section(read(path))
    match = re.search(r"\|\s*`ownerModule`\s*\|\s*([^|]+)\|", section)
    if not match:
        return None
    cell = match.group(1)
    code_values = markdown_code_values(cell)
    if code_values:
        return sorted(code_values)[0]
    return cell.strip()


def queue_owner_by_id(section: str) -> dict[str, str]:
    owners: dict[str, str] = {}
    for line in section.splitlines():
        cells = [cell.strip() for cell in line.strip().strip("|").split("|")]
        if len(cells) < 2:
            continue
        match = re.fullmatch(r"`([^`]+)`", cells[0])
        if match:
            owners[match.group(1)] = cells[1]
    return owners


def priority_gate_status_rows(text: str) -> dict[str, tuple[str, str, str, str]]:
    statuses: dict[str, tuple[str, str, str, str]] = {}
    for row in markdown_table_rows(section_between_subheadings(text, "Priority Gate Status")):
        if len(row) < 5 or row[0].lower() == "priority":
            continue
        candidate = single_code_value(row[1])
        gate_status = single_code_value(row[2])
        if candidate and gate_status:
            statuses[candidate] = (row[0], gate_status, row[3], row[4])
    return statuses


def owner_cell_matches(owner_cell: str, owner_module: str) -> bool:
    owner_values = markdown_code_values(owner_cell)
    if owner_module in owner_values:
        return True
    normalized_cell = owner_cell.replace("`", "").lower()
    return owner_module.lower() in normalized_cell


def feature_plan_current_packets_section(text: str) -> str:
    next_action = section_between_headings(text, "Next Action")
    marker = "Current packets:"
    if marker not in next_action:
        return ""
    current_packets = next_action.split(marker, 1)[1]
    selected_next_work = re.search(r"(?im)^Selected next work:\s*$", current_packets)
    if selected_next_work:
        return current_packets[:selected_next_work.start()]
    return current_packets


def packet_classifications(text: str) -> set[str]:
    classifications: set[str] = set()
    for row in markdown_table_rows(section_between_headings(text, "Classification")):
        if not row or row[0].lower() == "classification":
            continue
        value = single_code_value(row[0])
        if value:
            classifications.add(value)
    return classifications


def check_packet_vocabulary(path: Path, text: str, contract: FeaturePlanContract) -> list[Finding]:
    findings: list[Finding] = []
    fields = responsibility_packet_fields(text)
    vocabulary_checks = (
        ("publicSurfaceImpact", contract.allowed_public_surface_impacts),
        ("runtimeBehaviorImpact", contract.allowed_runtime_behavior_impacts),
    )
    for field, allowed_values in vocabulary_checks:
        if field not in fields:
            continue
        value = single_code_value(fields[field])
        if value not in allowed_values:
            allowed = ", ".join(f"`{item}`" for item in allowed_values)
            findings.append(Finding(
                "issue",
                rel(path),
                f"Responsibility Packet field `{field}` must be one of {allowed}.",
            ))
    for classification in packet_classifications(text):
        if classification not in contract.allowed_classifications:
            allowed = ", ".join(f"`{item}`" for item in contract.allowed_classifications)
            findings.append(Finding(
                "issue",
                rel(path),
                f"Classification `{classification}` is not allowed; use one of {allowed}.",
            ))
    return findings


def check_packet_shape(path: Path, contract: FeaturePlanContract) -> list[Finding]:
    text = read(path)
    findings = heading_findings(path, text, PACKET_REQUIRED_HEADINGS)
    section = responsibility_packet_section(text)
    for field in contract.required_fields:
        if f"`{field}`" not in section:
            findings.append(Finding(
                "issue",
                rel(path),
                f"Responsibility Packet missing field: {field}",
            ))
    if "| Validation Matrix" in text:
        findings.append(Finding(
            "warning",
            rel(path),
            "Validation Matrix appears as table text instead of a heading; check markdown shape.",
        ))
    validation_or_audit = "\n".join([
        section_between_headings(text, "Validation Matrix"),
        section_between_headings(text, "Completion Audit"),
    ])
    if re.search(r"\|\s*pending\s*\|", validation_or_audit, re.IGNORECASE):
        findings.append(Finding(
            "warning",
            rel(path),
            "Validation Matrix or Completion Audit still contains a pending status.",
        ))
    findings.extend(check_packet_vocabulary(path, text, contract))
    findings.extend(check_packet_changed_artifact_paths(path, text))
    return findings


def check_evidence_task_shape(path: Path) -> list[Finding]:
    text = read(path)
    findings = heading_findings(path, text, EVIDENCE_TASK_REQUIRED_HEADINGS)
    fields = evidence_task_packet_fields(text)
    for field in EVIDENCE_TASK_REQUIRED_FIELDS:
        if field not in fields:
            findings.append(Finding(
                "issue",
                rel(path),
                f"Evidence Task Packet missing field: {field}",
            ))
    for field in ("selectedCandidate", "typescriptHandoffTarget", "moduleExecutionFlowBinding"):
        value = fields.get(field, "")
        if not value.strip():
            findings.append(Finding(
                "issue",
                rel(path),
                f"Evidence Task Packet field `{field}` must not be empty.",
            ))
    current_status = section_between_headings(text, "Current Status")
    if not re.search(r"Product (?:code|runtime code).*closed", current_status, re.IGNORECASE):
        findings.append(Finding(
            "issue",
            rel(path),
            "Current Status must state that product code or product runtime code remains closed.",
        ))
    return findings


def check_evidence_task_indexes(plan_dir: Path) -> list[Finding]:
    findings: list[Finding] = []
    task_files = evidence_task_files(plan_dir)
    for index_file in EVIDENCE_TASK_INDEX_FILES:
        path = plan_dir / index_file
        if not path.exists():
            continue
        text = read(path)
        for task in task_files:
            link = f"./{task.name}"
            if link not in text:
                findings.append(Finding(
                    "issue",
                    rel(path),
                    f"index does not reference evidence task: {task.name}",
                ))
    return findings


def check_packet_changed_artifact_paths(path: Path, text: str) -> list[Finding]:
    findings: list[Finding] = []
    for heading in ARTIFACT_SECTION_HEADINGS:
        section = section_between_headings(text, heading)
        if not section:
            continue
        for artifact_path in changed_artifact_path_values(section):
            if not artifact_path_exists(artifact_path):
                findings.append(Finding(
                    "issue",
                    rel(path),
                    f"{heading} references missing artifact path: `{artifact_path}`",
                ))
    return findings


def changed_artifact_path_values(section: str) -> list[str]:
    values: list[str] = []
    for row in markdown_table_rows(section):
        if not row or row[0].lower() in {"artifact", "changed artifact"}:
            continue
        for value in markdown_code_values(row[0]):
            normalized = value.strip()
            if is_relative_artifact_path(normalized):
                values.append(normalized)
    return values


def is_relative_artifact_path(value: str) -> bool:
    if value.startswith(("/", "http://", "https://", "file://")):
        return False
    if "/" not in value:
        return False
    return value.endswith(ARTIFACT_PATH_SUFFIXES)


def artifact_path_exists(value: str) -> bool:
    if (ROOT / value).exists():
        return True
    if value.startswith(TRANSIENT_EVIDENCE_PATH_PREFIXES):
        return True
    for old_prefix, current_prefix in LEGACY_ARTIFACT_PATH_PREFIXES.items():
        if value.startswith(old_prefix) and (ROOT / f"{current_prefix}{value.removeprefix(old_prefix)}").exists():
            return True
    return False


def check_current_state(plan_dir: Path) -> list[Finding]:
    path = plan_dir / "harness-loop-phase-module-current-state.md"
    text = read(path)
    findings = heading_findings(path, text, CURRENT_STATE_REQUIRED_HEADINGS)
    queue_state = section_between_headings(text, "Queue State")
    queue_ids = markdown_code_values(queue_state)
    queue_owners = queue_owner_by_id(queue_state)
    for packet in packet_files(plan_dir):
        link = f"./{packet.name}"
        if link not in queue_state:
            findings.append(Finding(
                "issue",
                rel(path),
                f"Queue State does not reference packet: {packet.name}",
            ))
        feature_slice_id = packet_feature_slice_id(packet)
        if feature_slice_id and feature_slice_id not in queue_ids:
            findings.append(Finding(
                "issue",
                rel(path),
                f"Queue State does not list featureSliceId `{feature_slice_id}` from {packet.name}",
            ))
        owner_module = packet_owner_module(packet)
        owner_cell = queue_owners.get(feature_slice_id or "")
        if feature_slice_id and owner_module and owner_cell and not owner_cell_matches(owner_cell, owner_module):
            findings.append(Finding(
                "issue",
                rel(path),
                f"Queue State owner `{owner_cell}` does not include ownerModule `{owner_module}` from {packet.name}",
            ))
    findings.extend(check_priority_gate_status(path, text))
    findings.extend(check_current_state_next_decision_alignment(path, text))
    return findings


def check_current_state_next_decision_alignment(path: Path, text: str) -> list[Finding]:
    findings: list[Finding] = []
    for pattern, message in STALE_CURRENT_STATE_NEXT_DECISION_PATTERNS:
        if pattern.search(text):
            findings.append(Finding("issue", rel(path), message))
    return findings


def check_priority_gate_status(path: Path, text: str) -> list[Finding]:
    findings: list[Finding] = []
    statuses = priority_gate_status_rows(text)
    if not statuses:
        return [
            Finding(
                "issue",
                rel(path),
                "Selected Next Work missing Priority Gate Status table.",
            ),
        ]

    for candidate in PRIORITY_GATE_CANDIDATES:
        if candidate not in statuses:
            findings.append(Finding(
                "issue",
                rel(path),
                f"Priority Gate Status missing candidate `{candidate}`.",
            ))
            continue
        _, gate_status, missing_evidence, next_action = statuses[candidate]
        if gate_status not in ALLOWED_PRIORITY_GATE_STATUSES:
            allowed = ", ".join(f"`{item}`" for item in ALLOWED_PRIORITY_GATE_STATUSES)
            findings.append(Finding(
                "issue",
                rel(path),
                f"Priority Gate Status for `{candidate}` must be one of {allowed}.",
            ))
        if not missing_evidence.strip():
            findings.append(Finding(
                "issue",
                rel(path),
                f"Priority Gate Status for `{candidate}` must describe missing evidence.",
            ))
        if not next_action.strip():
            findings.append(Finding(
                "issue",
                rel(path),
                f"Priority Gate Status for `{candidate}` must describe next evidence action.",
            ))

    for candidate in sorted(set(statuses) - set(PRIORITY_GATE_CANDIDATES)):
        findings.append(Finding(
            "warning",
            rel(path),
            f"Priority Gate Status has unrecognized candidate `{candidate}`.",
        ))

    return findings


def check_feature_plan(plan_dir: Path) -> list[Finding]:
    path = plan_dir / "harness-loop-phase-module-feature-addition-plan.md"
    text = read(path)
    findings = heading_findings(path, text, FEATURE_PLAN_REQUIRED_HEADINGS)
    initial_queue = section_between_headings(text, "Initial Feature Queue")
    current_packets = feature_plan_current_packets_section(text)
    queue_ids = markdown_code_values(initial_queue)
    queue_owners = queue_owner_by_id(initial_queue)
    for packet in packet_files(plan_dir):
        link = f"./{packet.name}"
        if link not in text:
            findings.append(Finding(
                "warning",
                rel(path),
                f"feature plan does not reference packet: {packet.name}",
            ))
        if link not in current_packets:
            findings.append(Finding(
                "warning",
                rel(path),
                f"Current packets does not reference packet: {packet.name}",
            ))
        feature_slice_id = packet_feature_slice_id(packet)
        if feature_slice_id and feature_slice_id not in queue_ids:
            findings.append(Finding(
                "warning",
                rel(path),
                f"Initial Feature Queue does not list featureSliceId `{feature_slice_id}` from {packet.name}",
            ))
        owner_module = packet_owner_module(packet)
        owner_cell = queue_owners.get(feature_slice_id or "")
        if feature_slice_id and owner_module and owner_cell and not owner_cell_matches(owner_cell, owner_module):
            findings.append(Finding(
                "warning",
                rel(path),
                f"Initial Feature Queue owner `{owner_cell}` does not include ownerModule `{owner_module}` from {packet.name}",
            ))
    return findings


def check_readme_index(plan_dir: Path) -> list[Finding]:
    path = plan_dir / "README.md"
    text = read(path)
    findings: list[Finding] = []
    for packet in packet_files(plan_dir):
        link = f"./{packet.name}"
        if link not in text:
            findings.append(Finding(
                "warning",
                rel(path),
                f"README index does not reference packet: {packet.name}",
            ))
    return findings


def check_operational_entrypoints(plan_dir: Path) -> list[Finding]:
    findings: list[Finding] = []
    for filename in (
        "README.md",
        "harness-loop-phase-module-feature-addition-plan.md",
    ):
        path = plan_dir / filename
        if not path.exists():
            continue
        text = read(path)
        for term in OPERATIONAL_ENTRYPOINT_TERMS:
            if term not in text:
                findings.append(Finding(
                    "issue",
                    rel(path),
                    f"missing operational entrypoint command: {term}",
                ))
    return findings


def check_operational_source_entrypoints() -> list[Finding]:
    findings: list[Finding] = []
    for path in OPERATIONAL_SOURCE_ENTRYPOINTS:
        if not path.exists():
            findings.append(Finding(
                "issue",
                rel(path),
                f"missing operational source entrypoint: `{rel(path)}`",
            ))
    return findings


def check_evidence_signal_docs(plan_dir: Path) -> list[Finding]:
    findings: list[Finding] = []
    for filename in (
        "README.md",
        "harness-loop-phase-module-feature-addition-plan.md",
    ):
        path = plan_dir / filename
        if not path.exists():
            continue
        text = read(path).lower()
        for signal in all_required_evidence_signals():
            if signal.lower() not in text:
                findings.append(Finding(
                    "issue",
                    rel(path),
                    f"missing runner evidence signal term: {signal}",
                ))
    return findings


def intake_field_names(text: str) -> set[str]:
    fields: set[str] = set()
    for row in markdown_table_rows(section_between_headings(text, "Evidence Intake Fields")):
        if len(row) < 2 or row[0].lower() == "field":
            continue
        field = single_code_value(row[0])
        if field:
            fields.add(field)
    return fields


def conditional_evidence_names(text: str) -> set[str]:
    names: set[str] = set()
    for row in markdown_table_rows(section_between_headings(text, "Conditional Candidate Evidence")):
        if len(row) < 4 or row[0].lower() == "conditional evidence":
            continue
        name = single_code_value(row[0])
        if name:
            names.add(name)
    return names


def check_conditional_evidence_docs(plan_dir: Path) -> list[Finding]:
    findings: list[Finding] = []
    intake_path = plan_dir / "harness-promotion-evidence-intake-slice.md"
    if not intake_path.exists():
        return findings

    intake_text = read(intake_path)
    names = conditional_evidence_names(intake_text)
    for name in REQUIRED_CONDITIONAL_EVIDENCE_NAMES:
        if name not in names:
            findings.append(Finding(
                "issue",
                rel(intake_path),
                f"Conditional Candidate Evidence missing required name: {name}",
            ))

    for filename in CONDITIONAL_EVIDENCE_REFERENCE_FILES:
        path = plan_dir / filename
        if not path.exists():
            continue
        text = read(path)
        for name in REQUIRED_CONDITIONAL_EVIDENCE_NAMES:
            if name not in text:
                findings.append(Finding(
                    "issue",
                    rel(path),
                    f"document missing conditional evidence reference: {name}",
                ))
    return findings


def check_typescript_handoff_docs(plan_dir: Path) -> list[Finding]:
    findings: list[Finding] = []

    feature_plan_path = plan_dir / "harness-loop-phase-module-feature-addition-plan.md"
    if feature_plan_path.exists():
        feature_plan_text = read(feature_plan_path)
        for term in FEATURE_PLAN_TYPESCRIPT_HANDOFF_TERMS:
            if term not in feature_plan_text:
                findings.append(Finding(
                    "issue",
                    rel(feature_plan_path),
                    f"feature addition plan missing TypeScript handoff term: {term}",
                ))

    current_state_path = plan_dir / "harness-loop-phase-module-current-state.md"
    if current_state_path.exists():
        current_state_text = read(current_state_path)
        for term in CURRENT_STATE_TYPESCRIPT_HANDOFF_TERMS:
            if term not in current_state_text:
                findings.append(Finding(
                    "issue",
                    rel(current_state_path),
                    f"current state missing TypeScript handoff guardrail term: {term}",
                ))

    intake_path = plan_dir / "harness-promotion-evidence-intake-slice.md"
    if intake_path.exists():
        intake_text = read(intake_path)
        fields = intake_field_names(intake_text)
        for field in PROMOTION_INTAKE_REQUIRED_HANDOFF_FIELDS:
            if field not in fields:
                findings.append(Finding(
                    "issue",
                    rel(intake_path),
                    f"Evidence Intake Fields missing TypeScript handoff field: {field}",
                ))
        if not has_heading(intake_text, "TypeScript Handoff Requirement"):
            findings.append(Finding(
                "issue",
                rel(intake_path),
                "missing required TypeScript handoff section.",
            ))

    next_action_path = plan_dir / "harness-next-action-report-slice.md"
    if next_action_path.exists():
        next_action_text = read(next_action_path)
        for term in NEXT_ACTION_TYPESCRIPT_HANDOFF_TERMS:
            if term not in next_action_text:
                findings.append(Finding(
                    "issue",
                    rel(next_action_path),
                    f"next action report slice missing TypeScript handoff guardrail term: {term}",
                ))
        for term in NEXT_ACTION_DECISION_GATE_TERMS:
            if term not in next_action_text:
                findings.append(Finding(
                    "issue",
                    rel(next_action_path),
                    f"next action report slice missing decision gate summary term: {term}",
                ))

    discovery_path = plan_dir / "harness-feature-evidence-discovery-pattern.md"
    if discovery_path.exists():
        discovery_text = read(discovery_path)
        output_template = section_between_headings(discovery_text, "Output Template")
        for field in DISCOVERY_OUTPUT_REQUIRED_HANDOFF_FIELDS:
            if f"{field}:" not in output_template:
                findings.append(Finding(
                    "issue",
                    rel(discovery_path),
                    f"discovery output template missing TypeScript handoff field: {field}",
                ))

    return findings


def check_p2_behavior_target_options(plan_dir: Path) -> list[Finding]:
    findings: list[Finding] = []
    intake_path = plan_dir / "harness-promotion-evidence-intake-slice.md"
    if intake_path.exists():
        intake_text = read(intake_path)
        decision_options = section_between_headings(intake_text, "Candidate Decision Options")
        findings.extend(check_p2_options_section(intake_path, decision_options))

    follow_up_path = plan_dir / "remaining-feature-promotion-decision-follow-up.md"
    if follow_up_path.exists():
        follow_up_text = read(follow_up_path)
        p2_question = section_between_subheadings(follow_up_text, "P2 Fallback Question")
        findings.extend(check_p2_options_section(follow_up_path, p2_question))

    decision_path = plan_dir / "artifact-component-behavior-target-decision-follow-up.md"
    if decision_path.exists():
        decision_text = read(decision_path)
        findings.extend(check_p2_decision_packet_alignment(decision_path, decision_text))

    return findings


def check_p2_decision_packet_alignment(path: Path, text: str) -> list[Finding]:
    findings: list[Finding] = []
    decision_question = section_between_headings(text, "Decision Question")
    if not decision_question:
        return findings

    normalized = decision_question.lower()
    for required in (
        "artifact_component_promotion",
        "skill_packages",
        "choose exactly one",
    ):
        if required not in normalized:
            findings.append(Finding(
                "issue",
                rel(path),
                f"P2 behavior target decision packet missing `{required}` in Decision Question.",
            ))
    if MERGED_P2_GATEWAY_TARGET_OPTION in normalized:
        findings.append(Finding(
            "issue",
            rel(path),
            "P2 behavior target decision packet must list `artifact readiness` and `routing-context mediation` separately.",
        ))
    for required in REQUIRED_P2_BEHAVIOR_TARGETS:
        if required not in normalized:
            findings.append(Finding(
                "issue",
                rel(path),
                f"P2 behavior target decision packet missing behavior target `{required}`.",
            ))
    return findings


def check_p2_behavior_target_handoff_matrix(plan_dir: Path) -> list[Finding]:
    findings: list[Finding] = []
    task_path = plan_dir / "artifact-component-behavior-target-evidence-task.md"
    if not task_path.exists():
        return findings

    task_text = read(task_path)
    matrix = section_between_headings(task_text, "Target To TypeScript Handoff Matrix")
    if not matrix:
        findings.append(Finding(
            "issue",
            rel(task_path),
            "P2 behavior target evidence task missing Target To TypeScript Handoff Matrix.",
        ))
        return findings

    normalized = matrix.lower()
    for target in REQUIRED_P2_BEHAVIOR_TARGETS:
        if target not in normalized:
            findings.append(Finding(
                "issue",
                rel(task_path),
                f"P2 Target To TypeScript Handoff Matrix missing behavior target `{target}`.",
            ))

    return findings


def check_repeat_correction_record(plan_dir: Path) -> list[Finding]:
    trigger_text = "\n".join(
        read(path)
        for filename in (
            "README.md",
            "harness-loop-phase-module-current-state.md",
            "harness-loop-phase-module-feature-addition-plan.md",
            "harness-next-action-report-slice.md",
        )
        if (path := plan_dir / filename).exists()
    )
    if not any(term in trigger_text for term in REPEAT_CORRECTION_TRIGGER_TERMS):
        return []

    record_paths = [
        plan_dir / filename
        for filename in REPEAT_CORRECTION_RECORD_FILES
        if (plan_dir / filename).exists()
    ]
    record_text = "\n".join(read(path) for path in record_paths)
    findings: list[Finding] = []
    for field in REPEAT_CORRECTION_REQUIRED_FIELDS:
        if f"`{field}`" not in record_text:
            target = record_paths[0] if record_paths else plan_dir
            findings.append(Finding(
                "issue",
                rel(target),
                f"repeat correction rule is documented but no live board or active packet records `{field}`.",
            ))
    return findings


def check_p2_options_section(path: Path, section: str) -> list[Finding]:
    if not section:
        return []
    findings: list[Finding] = []
    option_lines = [
        line.lower()
        for line in section.splitlines()
        if "artifact_component_promotion" in line
        or "choose exactly one" in line.lower()
    ]
    if not option_lines:
        return findings
    normalized = "\n".join(option_lines)
    if MERGED_P2_GATEWAY_TARGET_OPTION in normalized:
        findings.append(Finding(
            "issue",
            rel(path),
            "P2 behavior target options must list `artifact readiness` and `routing-context mediation` separately.",
        ))
    for required in REQUIRED_P2_BEHAVIOR_TARGETS:
        if required not in normalized:
            findings.append(Finding(
                "issue",
                rel(path),
                f"P2 behavior target options missing `{required}`.",
            ))
    return findings


def check_plan_packets(plan_dir: Path) -> list[Finding]:
    findings: list[Finding] = []
    feature_plan = plan_dir / "harness-loop-phase-module-feature-addition-plan.md"
    contract = feature_plan_contract(read(feature_plan))
    for packet in packet_files(plan_dir):
        findings.extend(check_packet_shape(packet, contract))
    for task in evidence_task_files(plan_dir):
        findings.extend(check_evidence_task_shape(task))
    findings.extend(check_current_state(plan_dir))
    findings.extend(check_feature_plan(plan_dir))
    findings.extend(check_readme_index(plan_dir))
    findings.extend(check_evidence_task_indexes(plan_dir))
    findings.extend(check_operational_entrypoints(plan_dir))
    findings.extend(check_operational_source_entrypoints())
    findings.extend(check_evidence_signal_docs(plan_dir))
    findings.extend(check_conditional_evidence_docs(plan_dir))
    findings.extend(check_typescript_handoff_docs(plan_dir))
    findings.extend(check_p2_behavior_target_options(plan_dir))
    findings.extend(check_p2_behavior_target_handoff_matrix(plan_dir))
    findings.extend(check_repeat_correction_record(plan_dir))
    return findings


def print_report(title: str, findings: list[Finding]) -> None:
    issues = [finding for finding in findings if finding.severity == "issue"]
    warnings = [finding for finding in findings if finding.severity == "warning"]
    print(f"# {title}")
    print()
    print(f"- issues: {len(issues)}")
    print(f"- warnings: {len(warnings)}")
    print()
    for label, items in (("Issues", issues), ("Warnings", warnings)):
        if not items:
            continue
        print(f"## {label}")
        for item in items:
            print(f"- `{item.path}`: {item.message}")
        print()


def exit_code(findings: list[Finding], strict: bool) -> int:
    if any(finding.severity == "issue" for finding in findings):
        return 1
    if strict and any(finding.severity == "warning" for finding in findings):
        return 1
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "plan_dir",
        nargs="?",
        type=Path,
        default=DEFAULT_PLAN_DIR,
        help="Harness plan directory. Defaults to docs/plan/harness.",
    )
    parser.add_argument("--strict", action="store_true", help="Exit non-zero on warnings as well as issues.")
    args = parser.parse_args()

    if not args.plan_dir.exists():
        raise SystemExit(f"plan directory does not exist: {args.plan_dir}")

    findings = check_plan_packets(args.plan_dir)
    print_report(f"Harness Plan Packet Check: `{args.plan_dir}`", findings)
    return exit_code(findings, args.strict)


if __name__ == "__main__":
    raise SystemExit(main())
