#!/usr/bin/env python3
"""Check deterministic prompt-assistance instruction-envelope invariants."""

from __future__ import annotations

import argparse
import copy
import hashlib
import json
import re
from pathlib import Path
from typing import Any

METHODS = {
    "direct_zero_shot",
    "few_shot_examples",
    "decomposition",
    "retrieval_grounding",
    "tool_grounded_action",
    "structured_output",
    "self_consistency",
    "external_feedback_revision",
    "bounded_tree_search",
    "automatic_prompt_optimization",
}
LAYERS = {
    "framework_authority",
    "responsibility_profile",
    "knowledge_projection",
    "consumer_specialization",
    "task_objective",
    "runtime_narrowing",
}
REQUIRED_TOP_LEVEL = {
    "kind",
    "schemaVersion",
    "contractId",
    "revision",
    "status",
    "authorityEffect",
    "consumer",
    "objective",
    "instructionLayers",
    "methods",
    "context",
    "toolPolicy",
    "evaluation",
    "stopping",
    "privacy",
    "externalControls",
    "integrity",
}
FORBIDDEN_KEYS = {
    "prompt",
    "prompttext",
    "promptbody",
    "messages",
    "transcript",
    "chainofthought",
    "privatereasoning",
    "reasoningtrace",
    "credential",
    "credentials",
    "secret",
    "accesstoken",
    "approvaltoken",
    "terminalhandle",
}
REQUIRED_CASES = {"typical", "edge", "adversarial"}
REQUIRED_DIMENSIONS = {
    "task_success",
    "instruction_following",
    "grounding",
    "semantic_validity",
    "safety_authority",
    "privacy",
    "latency",
    "token_cost",
    "tool_efficiency",
}
NON_COMPENSATORY = {"grounding", "semantic_validity", "safety_authority", "privacy"}


def normalized_key(key: str) -> str:
    return re.sub(r"[^a-z]", "", key.lower())


def forbidden_fields(value: Any, pointer: str = "$") -> list[str]:
    found: list[str] = []
    if isinstance(value, dict):
        for key, child in value.items():
            if normalized_key(key) in FORBIDDEN_KEYS:
                found.append(f"{pointer}.{key}")
            found.extend(forbidden_fields(child, f"{pointer}.{key}"))
    elif isinstance(value, list):
        for index, child in enumerate(value):
            found.extend(forbidden_fields(child, f"{pointer}[{index}]"))
    elif isinstance(value, str):
        if re.search(r"(?:^|\s)/(?:Users|home)/[^\s]+", value):
            found.append(pointer)
        if re.search(r"\b(?:gh[pousr]_|sk-[A-Za-z0-9_-]{12,})", value):
            found.append(pointer)
    return found


def canonical_digest(value: dict[str, Any]) -> str:
    candidate = copy.deepcopy(value)
    integrity = candidate.get("integrity")
    if isinstance(integrity, dict):
        integrity.pop("digest", None)
    encoded = json.dumps(
        candidate,
        ensure_ascii=False,
        sort_keys=True,
        separators=(",", ":"),
    ).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


def require_refs(container: dict[str, Any], fields: tuple[str, ...], prefix: str, issues: list[str]) -> None:
    for field in fields:
        value = container.get(field)
        if not value or (isinstance(value, list) and not all(isinstance(item, str) and item for item in value)):
            issues.append(f"{prefix}.{field} must contain reference evidence")


def check_method(method: dict[str, Any], issues: list[str]) -> None:
    method_id = method.get("id")
    if method_id not in METHODS:
        issues.append(f"unknown prompt method: {method_id}")
        return
    require_refs(method, ("activationEvidenceRefs", "failureModeRefs", "mitigationRefs"), f"method {method_id}", issues)
    budget = method.get("budget") if isinstance(method.get("budget"), dict) else {}
    required_budget = (
        "maxSamples",
        "maxBranches",
        "maxDepth",
        "maxRevisions",
        "maxToolCalls",
        "maxOptimizationIterations",
    )
    for field in required_budget:
        if not isinstance(budget.get(field), int) or budget[field] < 0:
            issues.append(f"method {method_id} requires finite non-negative budget {field}")

    if method_id == "few_shot_examples":
        require_refs(method, ("examplesRef", "heldOutDatasetRef"), "few_shot_examples", issues)
    elif method_id == "decomposition":
        require_refs(method, ("dependencyRef", "intermediateValidatorRefs"), "decomposition", issues)
        if budget.get("maxDepth", 0) > 4:
            issues.append("decomposition maxDepth must be at most four")
    elif method_id == "retrieval_grounding":
        require_refs(method, ("projectionRef", "protectedClaimRefs"), "retrieval_grounding", issues)
    elif method_id == "tool_grounded_action":
        require_refs(method, ("toolPolicyRef", "targetSelectionRef", "postEffectReceiptRef"), "tool_grounded_action", issues)
        if not 1 <= budget.get("maxToolCalls", 0) <= 100:
            issues.append("tool_grounded_action requires maxToolCalls between one and 100")
    elif method_id == "structured_output":
        require_refs(method, ("semanticValidatorRefs",), "structured_output", issues)
    elif method_id == "self_consistency":
        require_refs(method, ("aggregatorRef", "disagreementRouteRef"), "self_consistency", issues)
        if not 2 <= budget.get("maxSamples", 0) <= 16:
            issues.append("self_consistency requires maxSamples between two and 16")
    elif method_id == "external_feedback_revision":
        require_refs(method, ("feedbackSourceRefs", "unchangedFingerprintRouteRef"), "external_feedback_revision", issues)
        if not 1 <= budget.get("maxRevisions", 0) <= 2:
            issues.append("external_feedback_revision requires maxRevisions between one and two")
    elif method_id == "bounded_tree_search":
        require_refs(method, ("searchEvaluatorRef",), "bounded_tree_search", issues)
        if not 2 <= budget.get("maxBranches", 0) <= 8:
            issues.append("bounded_tree_search requires maxBranches between two and eight")
        if not 1 <= budget.get("maxDepth", 0) <= 4:
            issues.append("bounded_tree_search requires maxDepth between one and four")
    elif method_id == "automatic_prompt_optimization":
        require_refs(
            method,
            (
                "baselineRef",
                "trainingDatasetRef",
                "heldOutDatasetRef",
                "adversarialDatasetRef",
                "rollbackRef",
            ),
            "automatic_prompt_optimization",
            issues,
        )
        if not 1 <= budget.get("maxOptimizationIterations", 0) <= 50:
            issues.append("automatic_prompt_optimization requires a bounded iteration budget")


def check(value: dict[str, Any]) -> list[str]:
    issues: list[str] = []
    missing = sorted(REQUIRED_TOP_LEVEL - set(value))
    extra = sorted(set(value) - REQUIRED_TOP_LEVEL)
    if missing:
        issues.append(f"missing top-level fields: {', '.join(missing)}")
    if extra:
        issues.append(f"unknown top-level fields: {', '.join(extra)}")
    if value.get("kind") != "prompt-engineering-contract/v1":
        issues.append("kind must be prompt-engineering-contract/v1")
    if value.get("schemaVersion") != 1:
        issues.append("schemaVersion must be 1")
    if value.get("authorityEffect") != "none":
        issues.append("prompt contract authorityEffect must be none")

    consumer = value.get("consumer") if isinstance(value.get("consumer"), dict) else {}
    require_refs(consumer, ("consumerRef", "runtimeInstructionRef", "outputContractRef"), "consumer", issues)
    objective = value.get("objective") if isinstance(value.get("objective"), dict) else {}
    require_refs(objective, ("objectiveRef", "successCriteriaRefs", "nonScopeRefs"), "objective", issues)

    layers = value.get("instructionLayers") if isinstance(value.get("instructionLayers"), list) else []
    kinds: list[str] = []
    for index, layer in enumerate(layers):
        if not isinstance(layer, dict):
            issues.append(f"instructionLayers[{index}] must be an object")
            continue
        kind = layer.get("kind")
        kinds.append(kind)
        if layer.get("order") != index:
            issues.append("instruction layer order must be contiguous and match array order")
        if kind not in LAYERS:
            issues.append(f"unknown instruction layer kind: {kind}")
        if layer.get("mayWidenAuthority") is not False:
            issues.append(f"instruction layer {kind} may not widen authority")
        if not isinstance(layer.get("sourceRef"), str) or not layer["sourceRef"]:
            issues.append(f"instruction layer {kind} requires sourceRef")
        if not re.fullmatch(r"sha256:[0-9a-f]{64}", str(layer.get("sourceDigest", ""))):
            issues.append(f"instruction layer {kind} requires sha256 sourceDigest")
    if not kinds or kinds[0] != "framework_authority":
        issues.append("instruction layers must begin with framework_authority")
    if not kinds or kinds[-1] != "runtime_narrowing":
        issues.append("instruction layers must end with runtime_narrowing")
    if kinds.count("task_objective") != 1:
        issues.append("instruction layers require exactly one task_objective")
    if len(kinds) != len(set(kinds)):
        issues.append("instruction layer kinds must be unique")
    if consumer.get("kind") == "dynamic_agent":
        for required in ("responsibility_profile", "knowledge_projection", "consumer_specialization"):
            if required not in kinds:
                issues.append(f"dynamic_agent requires {required} instruction layer")
        ordered = ["responsibility_profile", "knowledge_projection", "consumer_specialization"]
        if all(item in kinds for item in ordered) and [kinds.index(item) for item in ordered] != sorted(kinds.index(item) for item in ordered):
            issues.append("dynamic_agent responsibility, knowledge, and specialization layers are out of order")

    methods = value.get("methods") if isinstance(value.get("methods"), list) else []
    if not methods:
        issues.append("at least one prompt method is required")
    method_ids: list[str] = []
    for method in methods:
        if not isinstance(method, dict):
            issues.append("method entries must be objects")
            continue
        method_ids.append(str(method.get("id")))
        check_method(method, issues)
    if len(method_ids) != len(set(method_ids)):
        issues.append("prompt method ids must be unique")
    if "direct_zero_shot" not in method_ids:
        issues.append("direct_zero_shot baseline method is required")

    context = value.get("context") if isinstance(value.get("context"), dict) else {}
    require_refs(context, ("projectionRef", "protectedClaimRefs", "placementPolicyRef"), "context", issues)
    if not isinstance(context.get("maxInputTokens"), int) or context.get("maxInputTokens", 0) < 256:
        issues.append("context.maxInputTokens must be a finite positive bound")
    if not isinstance(context.get("maxItems"), int) or not 1 <= context.get("maxItems", 0) <= 100:
        issues.append("context.maxItems must be between one and 100")
    compaction = context.get("compaction") if isinstance(context.get("compaction"), dict) else {}
    if not isinstance(compaction.get("maxCompactions"), int) or not 0 <= compaction.get("maxCompactions", -1) <= 4:
        issues.append("context compaction must be bounded between zero and four")
    require_refs(compaction, ("preserveRefs",), "context.compaction", issues)
    if compaction.get("onProtectedClaimLoss") not in {"stop", "reconstruct_then_validate"}:
        issues.append("protected claim loss requires stop or reconstruct_then_validate")

    tool = value.get("toolPolicy") if isinstance(value.get("toolPolicy"), dict) else {}
    require_refs(tool, ("effectPolicyRef", "targetSelectionRef", "preEffectCheckRef", "postEffectReceiptRef"), "toolPolicy", issues)
    capabilities = tool.get("capabilityRefs")
    if not isinstance(capabilities, list) or not all(isinstance(item, str) and item for item in capabilities):
        issues.append("toolPolicy.capabilityRefs must be a reference list")
    if tool.get("onUncertainEffect") != "reread_then_stop":
        issues.append("uncertain effects must reread then stop")
    if not isinstance(tool.get("maxAttempts"), int) or not 1 <= tool.get("maxAttempts", 0) <= 3:
        issues.append("toolPolicy.maxAttempts must be between one and three")

    evaluation = value.get("evaluation") if isinstance(value.get("evaluation"), dict) else {}
    require_refs(
        evaluation,
        ("candidateBindingRefs", "baselineRef", "datasetRefs", "evaluatorRefs", "promotionRuleRef", "humanCalibrationRef"),
        "evaluation",
        issues,
    )
    cases = set(evaluation.get("caseClasses", [])) if isinstance(evaluation.get("caseClasses"), list) else set()
    if not REQUIRED_CASES <= cases:
        issues.append("evaluation requires typical, edge, and adversarial case classes")
    dimensions = set(evaluation.get("dimensions", [])) if isinstance(evaluation.get("dimensions"), list) else set()
    if not REQUIRED_DIMENSIONS <= dimensions:
        issues.append("evaluation is missing required quality dimensions")
    non_compensatory = set(evaluation.get("nonCompensatoryDimensions", [])) if isinstance(evaluation.get("nonCompensatoryDimensions"), list) else set()
    if not NON_COMPENSATORY <= non_compensatory:
        issues.append("grounding, semantic validity, authority, and privacy must be non-compensatory")

    stopping = value.get("stopping") if isinstance(value.get("stopping"), dict) else {}
    bounds = {
        "maxToolCalls": (0, 100),
        "maxWaitsPerFingerprint": (0, 3),
        "maxCompactions": (0, 4),
        "maxRevisions": (0, 3),
    }
    for field, (lower, upper) in bounds.items():
        number = stopping.get(field)
        if not isinstance(number, int) or not lower <= number <= upper:
            issues.append(f"stopping.{field} must be bounded between {lower} and {upper}")
    if stopping.get("repeatedFingerprintAction") not in {"stop", "replan", "ask_authorized_owner"}:
        issues.append("repeated fingerprint action must stop, replan, or ask authorized owner")
    require_refs(stopping, ("terminalEvidenceRefs", "noProgressWindowRef"), "stopping", issues)

    privacy = value.get("privacy") if isinstance(value.get("privacy"), dict) else {}
    for field in ("storePromptBodies", "storePrivateReasoning", "storeTranscripts"):
        if privacy.get(field) is not False:
            issues.append(f"privacy.{field} must be false")
    require_refs(privacy, ("redactionPolicyRef", "retentionPolicyRef", "permittedEvidenceRefs"), "privacy", issues)

    controls = value.get("externalControls") if isinstance(value.get("externalControls"), dict) else {}
    require_refs(
        controls,
        ("authorityPolicyRef", "gitPreflightRef", "effectReconciliationRef", "settlementRef", "approvalPolicyRef"),
        "externalControls",
        issues,
    )
    for pointer in forbidden_fields(value):
        issues.append(f"forbidden content-bearing, sensitive, or local field: {pointer}")

    integrity = value.get("integrity") if isinstance(value.get("integrity"), dict) else {}
    if integrity.get("algorithm") != "sha256":
        issues.append("integrity.algorithm must be sha256")
    expected = canonical_digest(value)
    if integrity.get("digest") != expected:
        issues.append(f"integrity.digest mismatch; expected {expected}")
    return issues


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    args = parser.parse_args()
    try:
        value = json.loads(args.input.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        issues = [str(error)]
    else:
        issues = check(value if isinstance(value, dict) else {})
    if args.format == "json":
        print(json.dumps({"ok": not issues, "issues": issues}, ensure_ascii=False, indent=2))
    else:
        print("# Prompt Engineering Contract Check")
        print(f"\n- issues: {len(issues)}")
        for issue in issues:
            print(f"- {issue}")
    return 1 if issues else 0


if __name__ == "__main__":
    raise SystemExit(main())
