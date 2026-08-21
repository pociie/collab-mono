#!/usr/bin/env python3
"""Deterministic, report-only checks for workflow-pattern observations."""

from __future__ import annotations

import argparse
import json
import re
from datetime import datetime
from pathlib import Path
from typing import Any

KIND = "workflow-pattern-observation/v1"
PATTERNS = {
    "pipeline",
    "fan_out_fan_in",
    "expert_pool",
    "generator_validator",
    "supervisor",
    "hierarchical_delegation",
}
JOIN_KEYS = {
    "phaseRun",
    "runTask",
    "taskDispatch",
    "dispatchSession",
    "sessionUsage",
    "taskAcceptance",
    "acceptanceContribution",
    "contributionDelivery",
    "deliverySettlement",
}
COST_JOIN_KEYS = {
    "phaseRun",
    "runTask",
    "taskDispatch",
    "dispatchSession",
    "sessionUsage",
    "taskAcceptance",
}
CONVERGENCE_JOIN_KEYS = {
    "phaseRun",
    "runTask",
    "taskDispatch",
    "taskAcceptance",
    "acceptanceContribution",
    "contributionDelivery",
    "deliverySettlement",
}
PROJECTION_KEYS = {
    "phase",
    "run",
    "task",
    "worktree",
    "contribution",
    "pullRequest",
    "delivery",
    "settlement",
}
CORE_CONVERGENCE_PROJECTIONS = {
    "phase",
    "run",
    "task",
    "worktree",
    "delivery",
    "settlement",
}
SENSITIVE_KEYS = {
    "chainofthought",
    "credential",
    "email",
    "hiddenreasoning",
    "privatedeliberation",
    "rawprompt",
    "secret",
    "terminalhandle",
    "terminaltranscript",
    "transcript",
}


def normalized_key(value: str) -> str:
    return re.sub(r"[^a-z]", "", value.lower())


def sensitive_pointers(value: Any, pointer: str = "$") -> list[str]:
    found: list[str] = []
    if isinstance(value, dict):
        for key, child in value.items():
            if normalized_key(str(key)) in SENSITIVE_KEYS:
                found.append(f"{pointer}.{key}")
            found.extend(sensitive_pointers(child, f"{pointer}.{key}"))
    elif isinstance(value, list):
        for index, child in enumerate(value):
            found.extend(sensitive_pointers(child, f"{pointer}[{index}]"))
    return found


def parse_time(value: Any) -> datetime | None:
    if not isinstance(value, str):
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None


def non_empty_list(value: Any) -> bool:
    return isinstance(value, list) and len(value) > 0


def add(findings: list[tuple[str, str]], message: str) -> None:
    findings.append(("issue", message))


def check_join(
    findings: list[tuple[str, str]], execution_index: int, name: str, raw: Any
) -> None:
    prefix = f"patternExecutions[{execution_index}].joins.{name}"
    if not isinstance(raw, dict):
        add(findings, f"{prefix} must be an object")
        return
    status = raw.get("status")
    matched = raw.get("matchedCount")
    eligible = raw.get("eligibleCount")
    if status not in {"exact", "partial", "unavailable", "not_applicable"}:
        add(findings, f"{prefix}.status is invalid")
    if not isinstance(matched, int) or matched < 0:
        add(findings, f"{prefix}.matchedCount must be a non-negative integer")
    if not isinstance(eligible, int) or eligible < 0:
        add(findings, f"{prefix}.eligibleCount must be a non-negative integer")
    if isinstance(matched, int) and isinstance(eligible, int) and matched > eligible:
        add(findings, f"{prefix} matchedCount must not exceed eligibleCount")
    if status == "exact" and (not isinstance(eligible, int) or eligible < 1 or matched != eligible):
        add(findings, f"{prefix} exact join requires matchedCount == eligibleCount > 0")
    if status == "partial" and (
        not isinstance(eligible, int)
        or eligible < 1
        or not isinstance(matched, int)
        or matched >= eligible
    ):
        add(findings, f"{prefix} partial join requires matchedCount < eligibleCount")
    if status in {"unavailable", "not_applicable"} and matched != 0:
        add(findings, f"{prefix} {status} join requires matchedCount 0")
    if not non_empty_list(raw.get("sourceRefs")):
        add(findings, f"{prefix}.sourceRefs must not be empty")


def check_pipeline(findings: list[tuple[str, str]], index: int, binding: Any) -> None:
    prefix = f"patternExecutions[{index}].bindings.pipeline"
    if not isinstance(binding, dict):
        add(findings, f"{prefix} is required")
        return
    stages = binding.get("stages")
    if not isinstance(stages, list) or len(stages) < 2:
        add(findings, f"{prefix}.stages requires at least two ordered stages")
        return
    ids: set[str] = set()
    previous_outputs: set[str] = set()
    for stage_index, raw in enumerate(stages):
        stage = raw if isinstance(raw, dict) else {}
        stage_id = stage.get("stageId")
        inputs = stage.get("inputRefs")
        outputs = stage.get("outputRefs")
        if not isinstance(stage_id, str) or not stage_id or stage_id in ids:
            add(findings, f"{prefix}.stages[{stage_index}] needs a unique stageId")
        else:
            ids.add(stage_id)
        if not non_empty_list(inputs) or not non_empty_list(outputs):
            add(findings, f"{prefix}.stages[{stage_index}] needs inputRefs and outputRefs")
        if stage_index > 0 and isinstance(inputs, list) and not previous_outputs.intersection(inputs):
            add(findings, f"{prefix}.stages[{stage_index}] must consume a previous-stage output")
        previous_outputs = set(outputs) if isinstance(outputs, list) else set()


def check_fan_out(findings: list[tuple[str, str]], index: int, binding: Any) -> None:
    prefix = f"patternExecutions[{index}].bindings.fan_out_fan_in"
    if not isinstance(binding, dict):
        add(findings, f"{prefix} is required")
        return
    lane_count = binding.get("laneCount")
    packets = binding.get("packetRefs")
    if not isinstance(lane_count, int) or lane_count < 2:
        add(findings, f"{prefix}.laneCount must be at least 2")
    if not non_empty_list(binding.get("sharedInputRefs")):
        add(findings, f"{prefix}.sharedInputRefs must not be empty")
    if not isinstance(packets, list) or len(packets) < 2:
        add(findings, f"{prefix}.packetRefs requires at least two packets")
    elif isinstance(lane_count, int) and len(packets) != lane_count:
        add(findings, f"{prefix}.packetRefs must match laneCount")
    for field in ("fanInRef", "aggregationRuleRef"):
        if not isinstance(binding.get(field), str) or not binding.get(field):
            add(findings, f"{prefix}.{field} is required")


def check_expert_pool(findings: list[tuple[str, str]], index: int, binding: Any) -> None:
    prefix = f"patternExecutions[{index}].bindings.expert_pool"
    if not isinstance(binding, dict):
        add(findings, f"{prefix} is required")
        return
    candidates = binding.get("candidates")
    if not isinstance(candidates, list) or len(candidates) < 2:
        add(findings, f"{prefix}.candidates requires at least two capabilities")
        return
    candidate_refs = {
        item.get("candidateRef") for item in candidates if isinstance(item, dict)
    }
    for candidate_index, candidate in enumerate(candidates):
        item = candidate if isinstance(candidate, dict) else {}
        if not item.get("candidateRef") or not item.get("capabilityRef"):
            add(findings, f"{prefix}.candidates[{candidate_index}] needs candidateRef and capabilityRef")
    selected = binding.get("selectedCandidateRef")
    if selected not in candidate_refs:
        add(findings, f"{prefix}.selectedCandidateRef must identify a candidate")
    rejected = binding.get("rejectedCandidateRefs")
    expected_rejected = candidate_refs - {selected}
    if not isinstance(rejected, list) or set(rejected) != expected_rejected:
        add(findings, f"{prefix}.rejectedCandidateRefs must identify every non-selected candidate")
    if not non_empty_list(binding.get("routeReasonCodes")):
        add(findings, f"{prefix}.routeReasonCodes must not be empty")


def check_generator_validator(
    findings: list[tuple[str, str]], index: int, binding: Any
) -> None:
    prefix = f"patternExecutions[{index}].bindings.generator_validator"
    if not isinstance(binding, dict):
        add(findings, f"{prefix} is required")
        return
    generator = binding.get("generatorRef")
    validator = binding.get("validatorRef")
    if not generator or not validator or generator == validator:
        add(findings, f"{prefix} requires distinct generatorRef and validatorRef")
    if not non_empty_list(binding.get("criteriaRefs")):
        add(findings, f"{prefix}.criteriaRefs must not be empty")
    limit = binding.get("revisionLimit")
    attempts = binding.get("attemptCount")
    if not isinstance(limit, int) or limit < 1:
        add(findings, f"{prefix}.revisionLimit must be positive")
    if not isinstance(attempts, int) or attempts < 1:
        add(findings, f"{prefix}.attemptCount must be positive")
    elif isinstance(limit, int) and attempts > limit:
        add(findings, f"{prefix}.attemptCount exceeds revisionLimit")
    if not binding.get("stopPolicyRef"):
        add(findings, f"{prefix}.stopPolicyRef is required")


def check_supervisor(findings: list[tuple[str, str]], index: int, binding: Any) -> None:
    prefix = f"patternExecutions[{index}].bindings.supervisor"
    if not isinstance(binding, dict):
        add(findings, f"{prefix} is required")
        return
    if binding.get("dynamicAssignment") is not True:
        add(findings, f"{prefix}.dynamicAssignment must be true")
    if not isinstance(binding.get("workerCap"), int) or binding.get("workerCap", 0) < 1:
        add(findings, f"{prefix}.workerCap must be positive")
    if not non_empty_list(binding.get("assignmentRefs")):
        add(findings, f"{prefix}.assignmentRefs must not be empty")
    for field in ("interruptionPolicyRef", "aggregationRef", "finalOwnerRef"):
        if not binding.get(field):
            add(findings, f"{prefix}.{field} is required")


def check_hierarchy(findings: list[tuple[str, str]], index: int, binding: Any) -> None:
    prefix = f"patternExecutions[{index}].bindings.hierarchical_delegation"
    if not isinstance(binding, dict):
        add(findings, f"{prefix} is required")
        return
    levels = binding.get("levels")
    if not isinstance(levels, list) or len(levels) < 2:
        add(findings, f"{prefix}.levels requires at least two ownership levels")
    else:
        seen_levels: set[int] = set()
        for level_index, raw in enumerate(levels):
            level = raw if isinstance(raw, dict) else {}
            number = level.get("level")
            if not isinstance(number, int) or number < 1 or number in seen_levels:
                add(findings, f"{prefix}.levels[{level_index}] needs a unique positive level")
            else:
                seen_levels.add(number)
            if not level.get("ownerRef") or not non_empty_list(level.get("boundaryRefs")):
                add(findings, f"{prefix}.levels[{level_index}] needs ownerRef and boundaryRefs")
            if not level.get("synthesisRef"):
                add(findings, f"{prefix}.levels[{level_index}].synthesisRef is required")
    for field in ("escalationRef", "finalSynthesisRef"):
        if not binding.get(field):
            add(findings, f"{prefix}.{field} is required")


PATTERN_CHECKS = {
    "pipeline": check_pipeline,
    "fan_out_fan_in": check_fan_out,
    "expert_pool": check_expert_pool,
    "generator_validator": check_generator_validator,
    "supervisor": check_supervisor,
    "hierarchical_delegation": check_hierarchy,
}


def check_execution(
    findings: list[tuple[str, str]], index: int, execution: dict[str, Any], delivery_mode: Any
) -> None:
    prefix = f"patternExecutions[{index}]"
    primary = execution.get("primaryPattern")
    nested = execution.get("nestedPatterns")
    if primary not in PATTERNS:
        add(findings, f"{prefix}.primaryPattern is invalid")
    if not isinstance(nested, list) or any(item not in PATTERNS for item in nested):
        add(findings, f"{prefix}.nestedPatterns contains an invalid pattern")
        nested = []
    if primary in nested or len(nested) != len(set(nested)):
        add(findings, f"{prefix} patterns must be unique and primary must not be nested")

    states = execution.get("states") if isinstance(execution.get("states"), dict) else {}
    if states.get("activation") == "activated" and states.get("selection") != "selected":
        add(findings, f"{prefix} activated pattern must be selected")
    if states.get("completion") == "completed" and states.get("activation") != "activated":
        add(findings, f"{prefix} completed pattern must be activated")
    if states.get("outcome") == "accepted" and states.get("completion") != "completed":
        add(findings, f"{prefix} accepted outcome must be completed")
    if states.get("convergence") == "converged" and states.get("outcome") != "accepted":
        add(findings, f"{prefix} converged pattern must have an accepted outcome")

    selection = execution.get("selection") if isinstance(execution.get("selection"), dict) else {}
    for field in ("evidenceRefs", "expectedBenefitCodes", "reasonCodes"):
        if not non_empty_list(selection.get(field)):
            add(findings, f"{prefix}.selection.{field} must not be empty")
    if not selection.get("baselineRef"):
        add(findings, f"{prefix}.selection.baselineRef is required")

    bindings = execution.get("bindings") if isinstance(execution.get("bindings"), dict) else {}
    patterns = ([primary] if primary in PATTERNS else []) + list(nested)
    for pattern in patterns:
        PATTERN_CHECKS[pattern](findings, index, bindings.get(pattern))

    contracts = execution.get("contracts") if isinstance(execution.get("contracts"), dict) else {}
    if not non_empty_list(contracts.get("inputRefs")):
        add(findings, f"{prefix}.contracts.inputRefs must not be empty")
    if states.get("completion") == "completed" and not non_empty_list(contracts.get("outputRefs")):
        add(findings, f"{prefix} completed pattern requires outputRefs")
    if states.get("outcome") == "accepted" and not non_empty_list(contracts.get("validationRefs")):
        add(findings, f"{prefix} accepted outcome requires validationRefs")
    if "fan_out_fan_in" in patterns and not non_empty_list(contracts.get("aggregationRefs")):
        add(findings, f"{prefix} fan-out/fan-in requires aggregationRefs")

    handoffs = execution.get("handoffs")
    if not isinstance(handoffs, list):
        add(findings, f"{prefix}.handoffs must be an array")
        handoffs = []
    seen_handoffs: set[str] = set()
    for handoff_index, raw in enumerate(handoffs):
        handoff = raw if isinstance(raw, dict) else {}
        handoff_prefix = f"{prefix}.handoffs[{handoff_index}]"
        handoff_ref = handoff.get("handoffRef")
        if not handoff_ref or handoff_ref in seen_handoffs:
            add(findings, f"{handoff_prefix} needs a unique handoffRef")
        else:
            seen_handoffs.add(handoff_ref)
        for field in ("targetCapabilityRef", "idempotencyKeyRef", "payloadRef"):
            if not handoff.get(field):
                add(findings, f"{handoff_prefix}.{field} is required")
        if not non_empty_list(handoff.get("evidenceRefs")):
            add(findings, f"{handoff_prefix}.evidenceRefs must not be empty")
        rejected_or_unknown = handoff.get("sendOutcome") in {"rejected", "unknown"}
        completion_claimed = states.get("completion") == "completed" or states.get("outcome") == "accepted"
        if rejected_or_unknown and completion_claimed:
            if handoff.get("reconciliationOutcome") != "reconciled" or not handoff.get("fallbackRef"):
                add(
                    findings,
                    f"{handoff_prefix} rejected or unknown delivery cannot support completion without reconciliation and fallback",
                )
        if handoff.get("sendOutcome") == "accepted" and handoff.get("ackOutcome") != "acknowledged":
            if completion_claimed and handoff.get("reconciliationOutcome") != "reconciled":
                add(findings, f"{handoff_prefix} unacknowledged delivery cannot support completion")

    projections = execution.get("projections") if isinstance(execution.get("projections"), dict) else {}
    missing_projections = PROJECTION_KEYS - set(projections)
    if missing_projections:
        add(findings, f"{prefix}.projections missing {sorted(missing_projections)}")
    for name, raw in projections.items():
        projection = raw if isinstance(raw, dict) else {}
        if parse_time(projection.get("observedAt")) is None:
            add(findings, f"{prefix}.projections.{name}.observedAt must be an ISO date-time")
        if not non_empty_list(projection.get("sourceRefs")):
            add(findings, f"{prefix}.projections.{name}.sourceRefs must not be empty")
    if states.get("convergence") == "converged":
        for name in CORE_CONVERGENCE_PROJECTIONS:
            if projections.get(name, {}).get("stateClass") != "terminal":
                add(findings, f"{prefix} converged pattern requires terminal {name} projection")
        for name, raw in projections.items():
            if raw.get("stateClass") in {"nonterminal", "unknown"}:
                add(findings, f"{prefix} converged pattern has unresolved {name} projection")
        if delivery_mode in {"draft_pr", "merged_pr"} and projections.get("pullRequest", {}).get("stateClass") != "terminal":
            add(findings, f"{prefix} PR delivery mode requires terminal pullRequest projection")

    joins = execution.get("joins") if isinstance(execution.get("joins"), dict) else {}
    missing_joins = JOIN_KEYS - set(joins)
    if missing_joins:
        add(findings, f"{prefix}.joins missing {sorted(missing_joins)}")
    for name in JOIN_KEYS.intersection(joins):
        check_join(findings, index, name, joins[name])
    if states.get("convergence") == "converged":
        weak = [name for name in CONVERGENCE_JOIN_KEYS if joins.get(name, {}).get("status") != "exact"]
        if weak:
            add(findings, f"{prefix} converged pattern requires exact lifecycle joins: {sorted(weak)}")

    usage = execution.get("usage") if isinstance(execution.get("usage"), dict) else {}
    attribution = usage.get("attributionState")
    weak_cost_joins = [name for name in COST_JOIN_KEYS if joins.get(name, {}).get("status") != "exact"]
    if attribution == "exact" and weak_cost_joins:
        add(findings, f"{prefix} exact usage attribution requires exact joins: {sorted(weak_cost_joins)}")
    if attribution == "exact":
        total = usage.get("totalTokens")
        attributable = usage.get("attributableTokens")
        if not isinstance(total, int) or attributable != total:
            add(findings, f"{prefix} exact usage attribution requires attributableTokens == totalTokens")
    elif usage.get("attributableTokens") is not None or usage.get("costMinor") is not None:
        add(findings, f"{prefix} partial or unavailable usage must not emit attributableTokens or costMinor")
    if usage.get("costMinor") is not None and (not usage.get("pricingRef") or not usage.get("currency")):
        add(findings, f"{prefix} attributed cost requires pricingRef and currency")

    research = execution.get("researchProvenance")
    if research is not None:
        if not isinstance(research, dict):
            add(findings, f"{prefix}.researchProvenance must be an object")
        else:
            ref_fields = (
                "researchPacketRef",
                "workApplicationRef",
                "workflowProjectionRef",
                "workflowCandidateRef",
            )
            digest_fields = (
                "researchPacketDigest",
                "workApplicationDigest",
                "workflowProjectionDigest",
                "workflowCandidateDigest",
            )
            for field in ref_fields:
                if not isinstance(research.get(field), str) or not research.get(field):
                    add(findings, f"{prefix}.researchProvenance.{field} is required")
            for field in digest_fields:
                if not isinstance(research.get(field), str) or not re.fullmatch(
                    r"sha256:[a-f0-9]{64}", research.get(field, "")
                ):
                    add(
                        findings,
                        f"{prefix}.researchProvenance.{field} must be a canonical SHA-256 digest",
                    )
            research_join = research.get("researchJoin")
            check_join(findings, index, "researchProvenance.researchJoin", research_join)
            research_join_object = research_join if isinstance(research_join, dict) else {}
            evidence_refs = set(selection.get("evidenceRefs", []))
            required_evidence = {
                research.get("researchPacketRef"),
                research.get("workApplicationRef"),
                research.get("workflowProjectionRef"),
            }
            missing_evidence = {ref for ref in required_evidence if ref and ref not in evidence_refs}
            if missing_evidence:
                add(
                    findings,
                    f"{prefix}.selection.evidenceRefs missing research provenance refs: {sorted(missing_evidence)}",
                )
            if (
                states.get("outcome") == "accepted"
                and research_join_object.get("status") != "exact"
            ):
                add(findings, f"{prefix} accepted research-derived outcome requires exact research join")

    if execution.get("allocationPolicy") not in {"root_total", "exclusive_assignment"}:
        add(findings, f"{prefix}.allocationPolicy is invalid")
    if execution.get("authorityEffect") != "none":
        add(findings, f"{prefix}.authorityEffect must be none")


def check(observation: dict[str, Any]) -> list[tuple[str, str]]:
    findings: list[tuple[str, str]] = []
    if observation.get("kind") != KIND:
        add(findings, f"kind must be {KIND}")
    if observation.get("authorityEffect") != "none":
        add(findings, "observation authorityEffect must be none")
    if parse_time(observation.get("observedAt")) is None:
        add(findings, "observedAt must be an ISO date-time")
    if not non_empty_list(observation.get("sourceRefs")):
        add(findings, "sourceRefs must not be empty")

    scope = observation.get("scope") if isinstance(observation.get("scope"), dict) else {}
    for field in ("repositoryRef", "objectiveRevisionRef", "phaseId", "phasePlanDigest", "deliveryMode"):
        if not scope.get(field):
            add(findings, f"scope.{field} is required")
    if not isinstance(scope.get("phaseRevision"), int) or scope.get("phaseRevision", 0) < 1:
        add(findings, "scope.phaseRevision must be positive")

    data_quality = observation.get("dataQuality") if isinstance(observation.get("dataQuality"), dict) else {}
    for field in ("sourceCompleteness", "overallJoinCoverage"):
        value = data_quality.get(field)
        if not isinstance(value, (int, float)) or isinstance(value, bool) or not 0 <= value <= 1:
            add(findings, f"dataQuality.{field} must be a ratio")

    executions = observation.get("patternExecutions")
    if not isinstance(executions, list) or not executions:
        add(findings, "patternExecutions must not be empty")
        executions = []
    execution_refs: set[str] = set()
    for index, raw in enumerate(executions):
        execution = raw if isinstance(raw, dict) else {}
        execution_ref = execution.get("patternExecutionRef")
        if not execution_ref or execution_ref in execution_refs:
            add(findings, f"patternExecutions[{index}] needs a unique patternExecutionRef")
        else:
            execution_refs.add(execution_ref)
        check_execution(findings, index, execution, scope.get("deliveryMode"))

    privacy = observation.get("privacy") if isinstance(observation.get("privacy"), dict) else {}
    if privacy.get("containsSensitiveData") is not False:
        add(findings, "privacy.containsSensitiveData must be false")
    if privacy.get("highCardinalityRefsExternalized") is not True:
        add(findings, "privacy.highCardinalityRefsExternalized must be true")
    for pointer in sensitive_pointers(observation):
        add(findings, f"forbidden sensitive field: {pointer}")
    return findings


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()
    try:
        raw = json.loads(args.input.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        print(json.dumps({"issues": [str(error)]}) if args.format == "json" else f"- issue: {error}")
        return 1
    findings = check(raw if isinstance(raw, dict) else {})
    if args.format == "json":
        print(json.dumps({"findings": [{"severity": severity, "message": message} for severity, message in findings]}, indent=2))
    else:
        print("# Workflow Pattern Observation Check")
        print("\n- ok" if not findings else "")
        for severity, message in findings:
            print(f"- {severity}: {message}")
    issues = any(severity == "issue" for severity, _ in findings)
    warnings = any(severity == "warning" for severity, _ in findings)
    return 1 if issues or (args.strict and warnings) else 0


if __name__ == "__main__":
    raise SystemExit(main())
