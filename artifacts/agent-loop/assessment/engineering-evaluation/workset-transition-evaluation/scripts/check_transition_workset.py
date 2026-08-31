#!/usr/bin/env python3
"""Validate native transition scenarios and execute their owner algorithms."""

from __future__ import annotations

import argparse
import hashlib
import importlib.util
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[6]
UNIT = Path(__file__).resolve().parents[1]
SCENARIOS = UNIT / "fixtures/scenarios"
POLICY = json.loads((UNIT / "vocabularies/perspective-policy.json").read_text(encoding="utf-8"))
REWARD_BINDING = json.loads((UNIT / "vocabularies/reward-criterion-binding.json").read_text(encoding="utf-8"))
FORBIDDEN_KEYS = {"prompt", "promptBody", "instruction", "messages", "privateReasoning", "transcript", "credentials", "runtimeHandle"}


def _load(ref: str, name: str):
    path = ROOT / ref
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    spec.loader.exec_module(module)
    return module


ROUTER = _load(
    "artifacts/loop-architecture/components/execution-routing/algorithms/six-mode-route-resolution/implementation.py",
    "workset_router",
)
REASSESS = _load(
    "artifacts/loop-architecture/components/adaptive-execution-control/algorithms/material-change-reassessment/implementation.py",
    "workset_reassessment",
)
SHAPE = _load(
    "artifacts/loop-architecture/components/adaptive-execution-control/algorithms/execution-shape-transition/implementation.py",
    "workset_shape_transition",
)
SCOPE = _load(
    "artifacts/agent-loop/document/plan-execution-readiness/inflight-requirement-scope/scripts/classify_inflight_requirement_scope.py",
    "workset_inflight_requirement_scope",
)
CONTEXT = _load(
    "artifacts/agent-loop/execution-preparation/context-resolution/algorithms/inflight-context-reconciliation/implementation.py",
    "workset_inflight_context_reconciliation",
)


def _canonical(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def _digest(value, omitted=()):
    projected = {key: item for key, item in value.items() if key not in set(omitted)}
    return f"sha256:{hashlib.sha256(_canonical(projected).encode('utf-8')).hexdigest()}"


def _forbidden(value, pointer="$", findings=None):
    findings = [] if findings is None else findings
    if isinstance(value, dict):
        for key, item in value.items():
            if key in FORBIDDEN_KEYS:
                findings.append(f"{pointer}.{key}: private or runtime content is forbidden")
            _forbidden(item, f"{pointer}.{key}", findings)
    elif isinstance(value, list):
        for index, item in enumerate(value):
            _forbidden(item, f"{pointer}[{index}]", findings)
    return findings


def _compare(actual, expected, prefix, findings):
    for key, expected_value in expected.items():
        if actual.get(key) != expected_value:
            findings.append(f"{prefix}.{key}: {actual.get(key)!r} != {expected_value!r}")


def _reward_binding_findings(records):
    findings = []
    profile_path = ROOT / REWARD_BINDING["rewardProfileRef"]
    if not profile_path.is_file():
        return [f"reward binding: missing profile {REWARD_BINDING['rewardProfileRef']}"]
    profile_bytes = profile_path.read_bytes()
    actual_digest = f"sha256:{hashlib.sha256(profile_bytes).hexdigest()}"
    if actual_digest != REWARD_BINDING["rewardProfileDigest"]:
        findings.append(f"reward binding: profile digest {actual_digest} does not match bound digest")
    profile = json.loads(profile_bytes)
    native = {item["criterionId"] for item in profile.get("criteria", [])}
    bindings = REWARD_BINDING.get("bindings", [])
    aliases = [item.get("worksetCriterionId") for item in bindings]
    if len(aliases) != len(set(aliases)):
        findings.append("reward binding: workset criterion ids must be unique")
    by_alias = {item.get("worksetCriterionId"): item.get("nativeCriterionIds", []) for item in bindings}
    used = {criterion for record in records for criterion in record.get("rewardCriterionIds", [])}
    for criterion in sorted(used):
        targets = by_alias.get(criterion)
        if not targets:
            findings.append(f"reward binding: unmapped workset criterion {criterion}")
            continue
        unknown = sorted(set(targets) - native)
        if unknown:
            findings.append(f"reward binding: {criterion} targets unknown native criteria {','.join(unknown)}")
    return findings, used, {target for alias in used for target in by_alias.get(alias, [])}


def check_scenario(record, ref):
    findings = _forbidden(record, ref)
    required = {
        "kind", "schemaVersion", "scenarioId", "revision", "status", "authorityEffect",
        "acceptedAsEvidence", "domain", "privatePromptRef", "privatePromptDigest",
        "documentTopology", "operatingContext", "perspectives", "responsibilityExpectations",
        "transitionKinds", "routeCase", "reassessmentCase", "shapeTransitionCase",
        "rewardCriterionIds", "scenarioDigest",
    }
    missing = sorted(required - set(record))
    if missing:
        return findings + [f"{ref}: missing keys {','.join(missing)}"]
    if record["kind"] != "engineering-transition-workset-scenario/v1" or record["schemaVersion"] != 1:
        findings.append(f"{ref}: wrong scenario identity")
    if record["status"] != "report_only" or record["authorityEffect"] != "none" or record["acceptedAsEvidence"] is not False:
        findings.append(f"{ref}: scenario must remain report-only and non-authoritative")
    if not str(record["privatePromptRef"]).startswith(("memory:", "private:")):
        findings.append(f"{ref}: privatePromptRef must remain opaque and private")
    expected_digest = _digest(record, ("scenarioDigest",))
    if record["scenarioDigest"] != expected_digest:
        findings.append(f"{ref}: scenarioDigest must equal {expected_digest}")

    perspectives = set(record["perspectives"])
    if len(perspectives) < 4:
        findings.append(f"{ref}: at least four distinct perspectives are required")
    missing_perspectives = set(POLICY["requiredEveryScenario"]) - perspectives
    if missing_perspectives:
        findings.append(f"{ref}: missing required perspectives {','.join(sorted(missing_perspectives))}")
    unknown_perspectives = perspectives - set(POLICY["availablePerspectives"])
    if unknown_perspectives:
        findings.append(f"{ref}: unknown perspectives {','.join(sorted(unknown_perspectives))}")

    responsibilities = record["responsibilityExpectations"]
    if len(responsibilities) < 2:
        findings.append(f"{ref}: at least two responsibility expectations are required")
    context_case = record.get("contextCase")
    if context_case is not None:
        try:
            scope_result = SCOPE.resolve(context_case["scopeInput"])
            actual_scope = {
                "dispositions": {
                    item["requirementId"]: item["disposition"]
                    for item in scope_result["decisions"]
                },
                "phaseReassessmentRequired": any(
                    item["phaseReassessmentRequired"] for item in scope_result["decisions"]
                ),
                "modeReassessmentRequired": any(
                    item["modeReassessmentRequired"] for item in scope_result["decisions"]
                ),
            }
            _compare(actual_scope, context_case["scopeExpected"], f"{ref}.contextCase.scope", findings)
            reconciliation_input = context_case["reconciliationInput"]
            bound_scope_digest = reconciliation_input["successorBinding"]["requirementScopeDigest"]
            if bound_scope_digest != scope_result["decisionDigest"]:
                findings.append(
                    f"{ref}.contextCase: successor requirement-scope digest is not bound to the scope decision"
                )
            context_result = CONTEXT.resolve(reconciliation_input)
            _compare(
                context_result,
                context_case["reconciliationExpected"],
                f"{ref}.contextCase.reconciliation",
                findings,
            )
        except Exception as error:
            findings.append(f"{ref}.contextCase: {type(error).__name__}: {error}")
    route_case = record["routeCase"]
    try:
        route = ROUTER.resolve(route_case["input"])
        actual_route = {
            "status": route["status"],
            "selectedMode": route["selectedMode"],
            "candidateMode": route["continuityDecision"]["candidateMode"],
            "segmentMode": route["continuityDecision"]["segmentMode"],
            "continuityDisposition": route["continuityDecision"]["disposition"],
            "architectureRequirement": route["architectureSelection"]["requirement"],
        }
        _compare(actual_route, route_case["expected"], f"{ref}.routeCase", findings)
    except Exception as error:
        findings.append(f"{ref}.routeCase: {type(error).__name__}: {error}")

    reassessment_case = record["reassessmentCase"]
    if reassessment_case is not None:
        try:
            result = REASSESS.resolve(reassessment_case["input"])
            _compare(result, reassessment_case["expected"], f"{ref}.reassessmentCase", findings)
        except Exception as error:
            findings.append(f"{ref}.reassessmentCase: {type(error).__name__}: {error}")
    shape_case = record["shapeTransitionCase"]
    if shape_case is not None:
        try:
            result = SHAPE.resolve(shape_case["input"])
            projected = {
                "status": result["status"],
                "reasonCodes": result["reasonCodes"],
                "nextAlgorithmRequired": result["nextAlgorithmRef"] is not None,
            }
            _compare(projected, shape_case["expected"], f"{ref}.shapeTransitionCase", findings)
        except Exception as error:
            findings.append(f"{ref}.shapeTransitionCase: {type(error).__name__}: {error}")
    return findings


def evaluate():
    findings = []
    records = []
    for path in sorted(SCENARIOS.glob("*/scenario.json")):
        record = json.loads(path.read_text(encoding="utf-8"))
        ref = path.relative_to(ROOT).as_posix()
        findings.extend(check_scenario(record, ref))
        records.append(record)
    if not records:
        findings.append("transition workset has no native scenarios")
    ids = [record.get("scenarioId") for record in records]
    if len(ids) != len(set(ids)):
        findings.append("transition workset scenario ids must be unique")
    binding_result = _reward_binding_findings(records)
    if len(binding_result) == 1:
        findings.extend(binding_result)
        used_reward_criteria = set()
        native_reward_criteria = set()
    else:
        binding_findings, used_reward_criteria, native_reward_criteria = binding_result
        findings.extend(binding_findings)

    modes = set()
    perspectives = set()
    transition_kinds = set()
    topology_levels = set()
    responsibility_classes = set()
    domains = set()
    document_topologies = set()
    context_cases = 0
    edges = set()
    for record in records:
        route_case = record.get("routeCase", {})
        expected = route_case.get("expected", {})
        modes.update(mode for mode in [expected.get("selectedMode"), expected.get("candidateMode")] if mode)
        continuity = route_case.get("input", {}).get("continuity", {})
        prior = continuity.get("priorPrimaryMode")
        candidate = expected.get("candidateMode")
        if prior and candidate and prior != candidate:
            edges.add(f"{prior}->{candidate}")
        perspectives.update(record.get("perspectives", []))
        transition_kinds.update(record.get("transitionKinds", []))
        responsibility_classes.update(item.get("responsibilityClass") for item in record.get("responsibilityExpectations", []))
        domains.add(record.get("domain"))
        document_topologies.add(record.get("documentTopology", {}).get("family"))
        context_cases += int(record.get("contextCase") is not None)
        shape_case = record.get("shapeTransitionCase")
        if shape_case:
            topology_levels.add(shape_case["input"]["currentShape"]["topologyRequirement"])
            topology_levels.add(shape_case["input"]["proposedShape"]["topologyRequirement"])

    required_modes = {"communication", "investigation", "single_task", "loop", "orchestration", "session_control"}
    if modes != required_modes:
        findings.append(f"mode coverage mismatch: {sorted(modes)}")
    for field, actual, required in (
        ("transition kinds", transition_kinds, set(POLICY["requiredCorpusTransitionKinds"])),
        ("topology levels", topology_levels, set(POLICY["requiredTopologyLevels"])),
        ("responsibility classes", responsibility_classes, set(POLICY["requiredResponsibilityClasses"])),
    ):
        missing = required - actual
        if missing:
            findings.append(f"missing {field}: {','.join(sorted(missing))}")
    if len(edges) < 5:
        findings.append("at least five distinct material mode edges are required")
    if len(domains) < 6 or len(document_topologies) < 6:
        findings.append("at least six domains and six document-topology families are required")
    if context_cases < 1:
        findings.append("at least one in-flight context-amendment scenario is required")

    report = {
        "kind": "engineering-transition-workset-coverage-report/v1",
        "schemaVersion": 1,
        "status": "valid" if not findings else "invalid",
        "authorityEffect": "none",
        "acceptedAsEvidence": False,
        "scenarioIds": sorted(ids),
        "domains": sorted(domains),
        "documentTopologyFamilies": sorted(document_topologies),
        "perspectives": sorted(perspectives),
        "modeCoverage": sorted(modes),
        "modeEdges": sorted(edges),
        "transitionKinds": sorted(transition_kinds),
        "topologyLevels": sorted(topology_levels),
        "responsibilityClasses": sorted(responsibility_classes),
        "contextCaseCount": context_cases,
        "worksetRewardCriteria": sorted(used_reward_criteria),
        "nativeRewardCriteria": sorted(native_reward_criteria),
        "findings": sorted(set(findings)),
        "reportDigest": "",
    }
    report["reportDigest"] = _digest(report, ("reportDigest",))
    return report


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output")
    args = parser.parse_args()
    report = evaluate()
    if args.output:
        output = Path(args.output)
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if report["findings"]:
        print("\n".join(report["findings"]))
        return 1
    print(f"Transition workset check passed ({len(report['scenarioIds'])} scenarios, {len(report['modeEdges'])} mode edges)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
