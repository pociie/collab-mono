#!/usr/bin/env python3
"""Pure deterministic recovery drills across work-coordination components."""

from __future__ import annotations

import copy
from typing import Any

from work_coordination_graph import digest, evaluate as evaluate_graph
from work_coordination_snapshot_adapter import adapt
from work_coordination_tool_boundary import evaluate_envelope


REPORT_KIND = "work-coordination-recovery-drill-report/v1"
REVISION = "work-coordination-recovery-drill/v1"
SCENARIO_IDS = (
    "source_collection_failure",
    "target_or_contract_drift",
    "contradictory_observation",
    "projection_overflow",
    "stale_assignment",
    "external_outcome_unknown",
    "state_divergence",
)


def _receipt(
    scenario_id: str,
    observed_decision: str,
    finding_codes: list[str],
    containment_facts: list[str],
    passed: bool,
) -> dict[str, Any]:
    return {
        "scenarioId": scenario_id,
        "observedDecision": observed_decision,
        "findingCodes": sorted(finding_codes),
        "containmentFacts": sorted(containment_facts),
        "passed": passed,
        "authorityEffect": "none",
    }


def run_drills(source_bundle: Any, tool_envelope: Any) -> dict[str, Any]:
    if not isinstance(source_bundle, dict) or not isinstance(tool_envelope, dict):
        return _closed_report()

    baseline = adapt(copy.deepcopy(source_bundle))
    if baseline.get("decision") != "snapshot_ready" or baseline.get("snapshot") is None:
        return _closed_report()
    baseline_tool = evaluate_envelope(copy.deepcopy(tool_envelope))
    if baseline_tool.get("decision") not in {"analyzed", "graph_rejected"}:
        return _closed_report()

    receipts: list[dict[str, Any]] = []

    source_failure = copy.deepcopy(source_bundle)
    source_failure["conflictCollection"]["status"] = "unknown"
    source_result = adapt(source_failure)
    receipts.append(
        _receipt(
            "source_collection_failure",
            source_result["decision"],
            source_result["findingCodes"],
            ["snapshot_suppressed"] if source_result["snapshot"] is None else [],
            source_result["decision"] == "collection_incomplete" and source_result["snapshot"] is None,
        )
    )

    target_drift = copy.deepcopy(source_bundle)
    target_drift["observedTargetHead"] = "f" * 40
    target_adapter = adapt(target_drift)
    target_graph = evaluate_graph(target_adapter["snapshot"])
    receipts.append(
        _receipt(
            "target_or_contract_drift",
            "graph_rejected" if not target_graph["valid"] else "analyzed",
            target_graph["findingCodes"],
            ["candidate_admission_rejected"] if not target_graph["valid"] else [],
            not target_graph["valid"] and "target_head_drift" in target_graph["findingCodes"],
        )
    )

    contradiction = copy.deepcopy(tool_envelope)
    duplicate = copy.deepcopy(contradiction["observations"][0])
    duplicate["id"] = "observation:repository:contradiction"
    duplicate["targetRevision"] = "revision:contradictory"
    duplicate["evidenceRef"] = "evidence:repository:contradiction"
    contradiction["observations"].append(duplicate)
    contradictory_result = evaluate_envelope(contradiction)
    receipts.append(
        _receipt(
            "contradictory_observation",
            contradictory_result["decision"],
            contradictory_result["findingCodes"],
            ["graph_analysis_suppressed"] if contradictory_result["analysis"] is None else [],
            contradictory_result["decision"] == "tool_evidence_unavailable"
            and "contradictory_current_observations" in contradictory_result["findingCodes"]
            and contradictory_result["analysis"] is None,
        )
    )

    overflow = copy.deepcopy(source_bundle)
    overflow["overflowPolicy"]["maxNodes"] = 1
    overflow_result = adapt(overflow)
    receipts.append(
        _receipt(
            "projection_overflow",
            overflow_result["decision"],
            overflow_result["findingCodes"],
            ["snapshot_suppressed", "candidate_wave_suppressed"] if overflow_result["snapshot"] is None else [],
            overflow_result["decision"] == "overflow" and overflow_result["snapshot"] is None,
        )
    )

    stale_assignment = copy.deepcopy(source_bundle)
    stale_assignment["convergenceCollection"]["data"]["obsoleteAssignmentIds"] = ["assignment:stale"]
    stale_graph = evaluate_graph(adapt(stale_assignment)["snapshot"])
    stale_blockers = stale_graph["convergenceAnalysis"]["blockers"]["unwithdrawnObsoleteAssignmentIds"]
    receipts.append(
        _receipt(
            "stale_assignment",
            "completion_blocked" if not stale_graph["convergenceAnalysis"]["complete"] else "complete",
            [],
            ["completion_suppressed"] if stale_blockers else [],
            stale_blockers == ["assignment:stale"] and not stale_graph["convergenceAnalysis"]["complete"],
        )
    )

    unknown_effect = copy.deepcopy(source_bundle)
    unknown_effect["convergenceCollection"]["data"]["requiredEffectIds"] = ["effect:unknown"]
    effect_graph = evaluate_graph(adapt(unknown_effect)["snapshot"])
    effect_blockers = effect_graph["convergenceAnalysis"]["blockers"]["unsettledEffectIds"]
    receipts.append(
        _receipt(
            "external_outcome_unknown",
            "completion_blocked" if not effect_graph["convergenceAnalysis"]["complete"] else "complete",
            [],
            ["blind_retry_forbidden", "completion_suppressed"] if effect_blockers else [],
            effect_blockers == ["effect:unknown"] and not effect_graph["convergenceAnalysis"]["complete"],
        )
    )

    divergence = copy.deepcopy(source_bundle)
    divergence["convergenceCollection"]["data"]["observedStateDigest"] = "d" * 64
    divergence_graph = evaluate_graph(adapt(divergence)["snapshot"])
    state_diverged = divergence_graph["convergenceAnalysis"]["blockers"]["stateDiverged"]
    receipts.append(
        _receipt(
            "state_divergence",
            "completion_blocked" if not divergence_graph["convergenceAnalysis"]["complete"] else "complete",
            [],
            ["completion_suppressed", "reconciliation_required"] if state_diverged else [],
            state_diverged and not divergence_graph["convergenceAnalysis"]["complete"],
        )
    )

    passed_ids = sorted(receipt["scenarioId"] for receipt in receipts if receipt["passed"])
    failed_ids = sorted(receipt["scenarioId"] for receipt in receipts if not receipt["passed"])
    result = {
        "kind": REPORT_KIND,
        "revision": REVISION,
        "decision": "drill_passed" if not failed_ids else "drill_failed",
        "valid": not failed_ids,
        "sourceBundleDigest": baseline["sourceBundleDigest"],
        "toolEvidenceDigest": baseline_tool["toolEvidenceDigest"],
        "requiredScenarioIds": sorted(SCENARIO_IDS),
        "passedScenarioIds": passed_ids,
        "failedScenarioIds": failed_ids,
        "receipts": sorted(receipts, key=lambda item: item["scenarioId"]),
        "evidenceClass": "deterministic_component_drill",
        "productionIncidentRecoveryProven": False,
        "authorityEffect": "none",
        "acceptedAsEvidence": False,
    }
    result["drillDigest"] = digest(result)
    return result


def _closed_report() -> dict[str, Any]:
    result = {
        "kind": REPORT_KIND,
        "revision": REVISION,
        "decision": "invalid_drill_input",
        "valid": False,
        "sourceBundleDigest": None,
        "toolEvidenceDigest": None,
        "requiredScenarioIds": sorted(SCENARIO_IDS),
        "passedScenarioIds": [],
        "failedScenarioIds": sorted(SCENARIO_IDS),
        "receipts": [],
        "evidenceClass": "deterministic_component_drill",
        "productionIncidentRecoveryProven": False,
        "authorityEffect": "none",
        "acceptedAsEvidence": False,
    }
    result["drillDigest"] = digest(result)
    return result
