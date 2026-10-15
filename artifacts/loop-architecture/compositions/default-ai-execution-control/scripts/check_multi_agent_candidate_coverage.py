#!/usr/bin/env python3
"""Check default Composition Architecture/Swarm candidate closure and gaps."""

from __future__ import annotations

import argparse
import json
from pathlib import Path


REPOSITORY = Path(__file__).resolve().parents[5]
POLICY_REF = "artifacts/loop-architecture/compositions/default-ai-execution-control/evaluation/multi-agent-candidate-coverage.v1.json"


def _load(repository: Path, ref: str):
    return json.loads((repository / ref).read_text(encoding="utf-8"))


def _candidate_refs(composition: dict, port_id: str) -> list[str]:
    matches = [
        item
        for item in composition.get("injections", [])
        if item.get("componentId") == "topology-selection"
        and item.get("artifactPortId") == port_id
    ]
    if len(matches) != 1:
        return []
    refs = matches[0].get("source", {}).get("artifactRefs")
    return refs if isinstance(refs, list) else []


def _pattern_refs(composition: dict) -> list[str]:
    matches = [
        item
        for item in composition.get("injections", [])
        if item.get("componentId") == "agentic-architecture"
        and item.get("artifactPortId") == "workflow-pattern-candidates"
    ]
    if len(matches) != 1:
        return []
    refs = matches[0].get("source", {}).get("artifactRefs")
    return refs if isinstance(refs, list) else []


def findings(policy: object, composition: object, repository: Path = REPOSITORY) -> list[str]:
    result: list[str] = []
    if not isinstance(policy, dict) or policy.get("kind") != "multi-agent-candidate-coverage/v1":
        return ["$: unsupported coverage policy"]
    if not isinstance(composition, dict):
        return ["composition: must be an object"]

    required_patterns = policy.get("requiredWorkflowPatternIds")
    required_pairs = policy.get("requiredCandidatePairs")
    expected_holds = policy.get("expectedExplicitSwarmHoldPatternIds")
    hold_policy = policy.get("holdResolutionPolicy")
    rsi_policy = policy.get("postSettlementRsiPolicy")
    if not all(isinstance(value, list) for value in (required_patterns, required_pairs, expected_holds)):
        return ["$: coverage arrays are required"]
    if not isinstance(hold_policy, dict) or not isinstance(rsi_policy, dict):
        return ["$: hold resolution and post-settlement RSI policies are required"]
    required_pattern_set = set(required_patterns)

    pattern_refs = _pattern_refs(composition)
    architecture_refs = _candidate_refs(composition, "agent-architecture-candidates")
    swarm_refs = _candidate_refs(composition, "agent-swarm-candidates")
    if not pattern_refs:
        result.append("composition: missing Workflow Pattern candidate injection")
    if not architecture_refs:
        result.append("composition: missing Agent Architecture candidate injection")
    if not swarm_refs:
        result.append("composition: missing Agent Swarm candidate injection")

    injected_patterns: set[str] = set()
    architecture_patterns: dict[str, set[str]] = {}
    swarm_bindings: dict[str, set[str]] = {}
    swarm_architecture_refs: dict[str, str] = {}

    for ref in pattern_refs:
        descriptor = _load(repository, ref)
        pattern_id = descriptor.get("workflow", {}).get("patternId")
        if not isinstance(pattern_id, str) or not pattern_id:
            result.append(f"{ref}: missing workflow.patternId")
        elif pattern_id in injected_patterns:
            result.append(f"{ref}: duplicate injected Workflow Pattern {pattern_id}")
        else:
            injected_patterns.add(pattern_id)

    for ref in architecture_refs:
        descriptor = _load(repository, ref)
        patterns = {descriptor.get("primaryPattern"), *descriptor.get("nestedPatterns", [])}
        architecture_patterns[ref] = {
            pattern for pattern in patterns if isinstance(pattern, str) and pattern
        }

    for ref in swarm_refs:
        descriptor = _load(repository, ref)
        architecture_ref = descriptor.get("agentArchitectureRef")
        if not isinstance(architecture_ref, str) or not architecture_ref:
            result.append(f"{ref}: missing agentArchitectureRef")
            continue
        swarm_architecture_refs[ref] = architecture_ref
        if architecture_ref not in architecture_patterns:
            result.append(
                f"{ref}: referenced Agent Architecture is not injected: {architecture_ref}"
            )
        bindings = descriptor.get("topologyCompatibility", {}).get(
            "workflowPatternBindings", []
        )
        swarm_bindings[ref] = {
            item.get("patternId")
            for item in bindings
            if isinstance(item, dict)
            and isinstance(item.get("patternId"), str)
            and item.get("patternId")
        }
        unsupported = sorted(
            swarm_bindings[ref] - architecture_patterns.get(architecture_ref, set())
        )
        for pattern_id in unsupported:
            result.append(
                f"{ref}: Swarm binding {pattern_id} is absent from its Agent Architecture"
            )

    if injected_patterns != required_pattern_set:
        result.append(
            "composition: Workflow Pattern coverage mismatch "
            f"missing={sorted(required_pattern_set - injected_patterns)} "
            f"extra={sorted(injected_patterns - required_pattern_set)}"
        )

    covered_by_architecture = set().union(*architecture_patterns.values()) if architecture_patterns else set()
    for pattern_id in sorted(required_pattern_set - covered_by_architecture):
        result.append(f"composition: no Agent Architecture covers {pattern_id}")

    covered_by_swarm = set().union(*swarm_bindings.values()) if swarm_bindings else set()
    actual_holds = sorted(required_pattern_set - covered_by_swarm)
    if actual_holds != sorted(expected_holds):
        result.append(
            "coverage policy: explicit Swarm holds mismatch "
            f"expected={sorted(expected_holds)} actual={actual_holds}"
        )

    if policy.get("fallbackPolicy") != "hold_without_pattern_substitution":
        result.append("coverage policy: fallback must hold without Pattern substitution")
    if policy.get("authorityEffect") != "none":
        result.append("coverage policy: authorityEffect must be none")

    expected_algorithm = (
        "artifacts/loop-architecture/components/adaptive-execution-control/"
        "algorithms/hold-resolution-routing/algorithm.json"
    )
    if hold_policy.get("algorithmRef") != expected_algorithm:
        result.append("coverage policy: hold-resolution algorithm ref is not exact")
    elif not (repository / expected_algorithm).is_file():
        result.append("coverage policy: hold-resolution algorithm ref is unavailable")
    if hold_policy.get("humanDecisionConsumer") != "loop_architecture_hold_resolution":
        result.append("coverage policy: Human Decision consumer is not exact")
    if hold_policy.get("directResumeComponentId") != "agent-execution-topology-selection":
        result.append("coverage policy: explicit Swarm hold must resume at topology selection")
    if hold_policy.get("noAnswerDisposition") != "remain_held":
        result.append("coverage policy: a Human Decision non-answer must remain held")
    if hold_policy.get("unchangedFingerprintDisposition") != "stop_unchanged_fingerprint":
        result.append("coverage policy: unchanged question fingerprints must stop")

    expected_profile = (
        "artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/"
        "improvement-cycle/vocabularies/artifact-rsi-profile-policy.json"
        "#artifact-rsi:agent-swarm/v1"
    )
    if rsi_policy.get("profileRef") != expected_profile:
        result.append("coverage policy: Agent Swarm RSI profile ref is not exact")
    else:
        profile_path, profile_id = expected_profile.split("#", 1)
        profile_record = _load(repository, profile_path)
        matching_profiles = [
            item
            for item in profile_record.get("profiles", [])
            if item.get("profileId") == profile_id
            and item.get("componentClass") == "agent_swarm"
        ]
        if len(matching_profiles) != 1:
            result.append("coverage policy: Agent Swarm RSI profile is unavailable")
    if rsi_policy.get("createRequiresRepresentativeRecurrence") is not True:
        result.append("coverage policy: Agent Swarm create requires representative recurrence")
    if rsi_policy.get("requiresSettlement") is not True:
        result.append("coverage policy: RSI requires settlement")
    if rsi_policy.get("requiresAcceptedOutcomeJoin") is not True:
        result.append("coverage policy: RSI requires an accepted-outcome join")
    if rsi_policy.get("automaticPromotion") is not False:
        result.append("coverage policy: an RSI observation cannot itself enable promotion")
    expected_automation_algorithm = (
        "artifacts/loop-architecture/components/adaptive-execution-control/"
        "algorithms/artifact-rsi-automation-admission/algorithm.json"
    )
    if rsi_policy.get("automationAdmissionAlgorithmRef") != expected_automation_algorithm:
        result.append("coverage policy: RSI automation-admission algorithm ref is not exact")
    elif not (repository / expected_automation_algorithm).is_file():
        result.append("coverage policy: RSI automation-admission algorithm is unavailable")
    expected_automation_modes = [
        "observe_only",
        "candidate_and_validation",
        "promotion_under_standing_authority",
    ]
    if rsi_policy.get("supportedAutomationModes") != expected_automation_modes:
        result.append("coverage policy: RSI automation modes are not exact")
    if rsi_policy.get("sourcePromotionRequiresStandingAuthorization") is not True:
        result.append("coverage policy: source promotion requires standing authorization")
    if rsi_policy.get("sourcePromotionEffectOwnerSeparated") is not True:
        result.append("coverage policy: source promotion requires a separate effect owner")
    if rsi_policy.get("unknownEffectDisposition") != "reconcile_before_replay":
        result.append("coverage policy: unknown source effects require reconciliation before replay")

    for index, pair in enumerate(required_pairs):
        if not isinstance(pair, dict):
            result.append(f"requiredCandidatePairs[{index}]: must be an object")
            continue
        architecture_ref = pair.get("agentArchitectureRef")
        swarm_ref = pair.get("agentSwarmRef")
        pattern_id = pair.get("workflowPatternId")
        if architecture_ref not in architecture_patterns:
            result.append(f"requiredCandidatePairs[{index}]: Architecture is not injected")
        if swarm_ref not in swarm_bindings:
            result.append(f"requiredCandidatePairs[{index}]: Swarm is not injected")
        elif swarm_architecture_refs.get(swarm_ref) != architecture_ref:
            result.append(f"requiredCandidatePairs[{index}]: Architecture–Swarm ref mismatch")
        elif pattern_id not in swarm_bindings[swarm_ref]:
            result.append(f"requiredCandidatePairs[{index}]: Pattern binding is absent")
    return result


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--repo-root", type=Path, default=REPOSITORY)
    parser.add_argument("--policy-ref", default=POLICY_REF)
    args = parser.parse_args()
    policy = _load(args.repo_root, args.policy_ref)
    composition = _load(args.repo_root, policy["compositionRef"])
    coverage_findings = findings(policy, composition, args.repo_root)
    print(
        json.dumps(
            {
                "valid": not coverage_findings,
                "findingCount": len(coverage_findings),
                "findings": coverage_findings,
            },
            indent=2,
        )
    )
    return 1 if coverage_findings else 0


if __name__ == "__main__":
    raise SystemExit(main())

