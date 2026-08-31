#!/usr/bin/env python3
"""Validate report-only loop scope bindings and the tracked loop inventory."""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

PACKAGE = Path(__file__).resolve().parents[1]
REPO_ROOT = PACKAGE.parents[3]
DEFAULT_REGISTRY = PACKAGE / "vocabularies/loop-scope-registry.json"
SCOPE_CATALOG = PACKAGE / "vocabularies/loop-scope-policy.json"
COMPONENT_CATALOG = PACKAGE / "vocabularies/loop-component-reuse-policy.json"
EXAMPLES = tuple(sorted((PACKAGE / "examples").glob("*.json")))

TOP_LEVEL_KEYS = {
    "kind",
    "schemaVersion",
    "status",
    "authorityEffect",
    "subject",
    "scope",
    "owner",
    "inheritance",
    "ceilings",
    "hierarchy",
    "feedback",
    "runtime",
    "componentBindings",
    "evidence",
}
SCOPE_KINDS = {"framework", "team", "personal"}
SELECTION_LAYERS = {
    "framework": "framework_default",
    "team": "project_profile",
    "personal": "user_runtime_selection",
}
STEWARD_CLASSES = {
    "framework": "framework_architecture",
    "team": "durable_team",
    "personal": "user_selected_template",
}
REQUIRED_PROHIBITED_WIDENING = {"authority", "tool_effect", "budget", "privacy", "retention"}
CAPABILITY_COMPONENTS = {"tool_capability_profile", "tool_adapter", "mcp_binding"}
DISPOSITIONS = {
    "reuse_as_is",
    "compose_existing",
    "improve_existing",
    "report_only_candidate",
    "retain_task_specific",
    "require_context",
}
SENSITIVE_KEYS = {
    "credential",
    "email",
    "hiddenreasoning",
    "privateprompt",
    "rawprompt",
    "secret",
    "terminaltranscript",
    "transcript",
    "userid",
}
REF_PATTERN = re.compile(r"^[A-Za-z0-9.][A-Za-z0-9._:/@+\-#]*$")


def load_json(path: Path) -> dict[str, Any]:
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, dict):
        raise ValueError(f"{path}: root must be an object")
    return value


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
            found.extend(sensitive_pointers(child, f"{pointer}[{index}]") )
    return found


def valid_ref(value: Any) -> bool:
    return isinstance(value, str) and bool(REF_PATTERN.fullmatch(value)) and not value.startswith("/")


def local_ref_exists(value: str) -> bool:
    if not value.startswith(("artifacts/", "docs/", "config/", "governance/")):
        return True
    base = value.split("#", 1)[0]
    return (REPO_ROOT / base).exists()


def expect_ref(findings: list[str], value: Any, pointer: str, *, local: bool = False) -> None:
    if not valid_ref(value):
        findings.append(f"{pointer} must be a portable non-empty reference")
    elif local and not local_ref_exists(value):
        findings.append(f"{pointer} does not resolve: {value}")


def expect_refs(
    findings: list[str], value: Any, pointer: str, *, non_empty: bool = False, local: bool = False
) -> None:
    if not isinstance(value, list) or (non_empty and not value):
        findings.append(f"{pointer} must be {'a non-empty ' if non_empty else 'an '}array")
        return
    if len(value) != len(set(item for item in value if isinstance(item, str))):
        findings.append(f"{pointer} must not contain duplicate references")
    for index, item in enumerate(value):
        expect_ref(findings, item, f"{pointer}[{index}]", local=local)


def component_ids() -> set[str]:
    specialized = load_json(COMPONENT_CATALOG)
    ids = {item.get("id") for item in specialized.get("components", []) if isinstance(item, dict)}
    ids.update(
        {
            "loop",
            "agent_profile",
            "agent_architecture",
            "skill",
            "hook",
            "contract_checker",
            "knowledge_reference",
            "dynamic_blueprint",
        }
    )
    return {item for item in ids if isinstance(item, str)}


def validate_catalogs() -> list[str]:
    findings: list[str] = []
    scope_catalog = load_json(SCOPE_CATALOG)
    component_catalog = load_json(COMPONENT_CATALOG)
    if scope_catalog.get("kind") != "loop-scope-catalog/v1":
        findings.append("scope catalog kind must be loop-scope-catalog/v1")
    if component_catalog.get("kind") != "loop-component-reuse-catalog/v1":
        findings.append("component catalog kind must be loop-component-reuse-catalog/v1")
    for name, catalog in (("scope", scope_catalog), ("component", component_catalog)):
        if catalog.get("status") != "report_only" or catalog.get("authorityEffect") != "none":
            findings.append(f"{name} catalog must remain report_only with authorityEffect none")
    scope_ids = [item.get("id") for item in scope_catalog.get("scopeKinds", []) if isinstance(item, dict)]
    if set(scope_ids) != SCOPE_KINDS or len(scope_ids) != len(set(scope_ids)):
        findings.append("scope catalog must register framework, team, and personal exactly once")
    specialized_ids = [
        item.get("id") for item in component_catalog.get("components", []) if isinstance(item, dict)
    ]
    if len(specialized_ids) != len(set(specialized_ids)):
        findings.append("component catalog ids must be unique")
    for item in component_catalog.get("components", []):
        if not isinstance(item, dict):
            findings.append("component catalog entries must be objects")
            continue
        for field in ("stableUnit", "baseResponsibilityClass"):
            if not item.get(field):
                findings.append(f"component {item.get('id')} requires {field}")
        for field in ("requiredReuseEvidence", "mustNotOwn"):
            if not isinstance(item.get(field), list) or not item[field]:
                findings.append(f"component {item.get('id')} requires non-empty {field}")
    return findings


def validate_binding(record: dict[str, Any]) -> list[str]:
    findings = validate_catalogs()
    unknown = set(record) - TOP_LEVEL_KEYS
    missing = TOP_LEVEL_KEYS - set(record)
    if unknown:
        findings.append(f"binding has unknown top-level keys: {sorted(unknown)}")
    if missing:
        findings.append(f"binding is missing top-level keys: {sorted(missing)}")
    if record.get("kind") != "loop-scope-binding/v1" or record.get("schemaVersion") != 1:
        findings.append("binding identity must be loop-scope-binding/v1 schemaVersion 1")
    if record.get("status") != "report_only" or record.get("authorityEffect") != "none":
        findings.append("binding must remain report_only with authorityEffect none")

    subject = record.get("subject") if isinstance(record.get("subject"), dict) else {}
    subject_kind = subject.get("kind")
    subject_ref = subject.get("ref")
    if subject_kind not in {"registered_loop", "scope_template"}:
        findings.append("subject.kind must be registered_loop or scope_template")
    expect_ref(findings, subject_ref, "subject.ref", local=subject_kind == "registered_loop")
    if subject_kind == "registered_loop" and isinstance(subject_ref, str) and not subject_ref.endswith("/loop.yaml"):
        findings.append("registered_loop subject.ref must end with /loop.yaml")
    if subject_kind == "scope_template" and isinstance(subject_ref, str) and not subject_ref.startswith("template:"):
        findings.append("scope_template subject.ref must use a template: reference")

    scope = record.get("scope") if isinstance(record.get("scope"), dict) else {}
    scope_kind = scope.get("kind")
    if scope_kind not in SCOPE_KINDS:
        findings.append("scope.kind must be framework, team, or personal")
    expect_ref(findings, scope.get("ref"), "scope.ref")
    parent_kind = scope.get("parentKind")
    parent_ref = scope.get("parentRef")
    exception = scope.get("parentExceptionReasonCode")
    if scope_kind == "framework":
        if parent_kind is not None or parent_ref is not None or exception is not None:
            findings.append("framework scope must not declare a parent or parent exception")
    elif scope_kind == "team":
        if parent_kind != "framework" or not valid_ref(parent_ref):
            findings.append("team scope requires an exact framework parent")
        if exception is not None:
            findings.append("team scope must not declare a personal parent exception")
    elif scope_kind == "personal":
        if parent_kind not in {"team", "framework"} or not valid_ref(parent_ref):
            findings.append("personal scope requires an exact team or framework parent")
        if parent_kind == "framework" and exception != "no_team_context_selected":
            findings.append("personal scope with framework parent requires no_team_context_selected")
        if parent_kind == "team" and exception is not None:
            findings.append("personal scope with team parent must not declare an exception")

    owner = record.get("owner") if isinstance(record.get("owner"), dict) else {}
    expect_ref(findings, owner.get("ownerRef"), "owner.ownerRef", local=True)
    if scope_kind in STEWARD_CLASSES and owner.get("stewardshipClass") != STEWARD_CLASSES[scope_kind]:
        findings.append(f"{scope_kind} scope requires {STEWARD_CLASSES[scope_kind]} stewardship")

    inheritance = record.get("inheritance") if isinstance(record.get("inheritance"), dict) else {}
    expect_refs(findings, inheritance.get("policyRefs"), "inheritance.policyRefs", non_empty=True, local=True)
    allowed = inheritance.get("allowedNarrowing")
    if not isinstance(allowed, list) or len(allowed) != len(set(allowed)):
        findings.append("inheritance.allowedNarrowing must be a unique array")
    prohibited = inheritance.get("prohibitedWidening")
    if not isinstance(prohibited, list) or not REQUIRED_PROHIBITED_WIDENING.issubset(set(prohibited)):
        findings.append("inheritance.prohibitedWidening must include authority, tool_effect, budget, privacy, and retention")

    ceilings = record.get("ceilings") if isinstance(record.get("ceilings"), dict) else {}
    for field in ("authorityRef", "budgetRef", "retentionRef"):
        expect_ref(findings, ceilings.get(field), f"ceilings.{field}", local=True)
    privacy_by_scope = {
        "framework": "public_contract",
        "team": "project_internal",
        "personal": "sanitized_personal",
    }
    if scope_kind in privacy_by_scope and ceilings.get("privacyClass") != privacy_by_scope[scope_kind]:
        findings.append(f"{scope_kind} scope requires privacyClass {privacy_by_scope[scope_kind]}")

    hierarchy = record.get("hierarchy") if isinstance(record.get("hierarchy"), dict) else {}
    expect_refs(findings, hierarchy.get("parentLoopRefs"), "hierarchy.parentLoopRefs", local=True)
    expect_refs(findings, hierarchy.get("composedLoopRefs"), "hierarchy.composedLoopRefs", local=True)
    expect_ref(findings, hierarchy.get("escalationTargetRef"), "hierarchy.escalationTargetRef", local=True)

    feedback = record.get("feedback") if isinstance(record.get("feedback"), dict) else {}
    if feedback.get("aggregationPolicy") not in {"sanitized_aggregate_only", "none"}:
        findings.append("feedback.aggregationPolicy must be sanitized_aggregate_only or none")
    if feedback.get("rawPersonalDataAllowed") is not False:
        findings.append("feedback.rawPersonalDataAllowed must be false")
    for field in ("upstreamSignalKinds", "downstreamPolicyKinds"):
        if not isinstance(feedback.get(field), list) or len(feedback[field]) != len(set(feedback[field])):
            findings.append(f"feedback.{field} must be a unique array")

    runtime = record.get("runtime") if isinstance(record.get("runtime"), dict) else {}
    if scope_kind in SELECTION_LAYERS and runtime.get("selectionLayer") != SELECTION_LAYERS[scope_kind]:
        findings.append(f"{scope_kind} scope requires selectionLayer {SELECTION_LAYERS[scope_kind]}")
    if runtime.get("stateLocation") != ".collab/memory":
        findings.append("runtime.stateLocation must be .collab/memory")
    if runtime.get("artifactLocation") != ".collab/artifacts":
        findings.append("runtime.artifactLocation must be .collab/artifacts")
    if runtime.get("runtimeInstanceReusable") is not False:
        findings.append("runtime instances must not be reusable source")

    known_components = component_ids()
    components = record.get("componentBindings") if isinstance(record.get("componentBindings"), list) else []
    if not components:
        findings.append("componentBindings must not be empty")
    identities: set[tuple[str, tuple[str, ...]]] = set()
    for index, item in enumerate(components):
        component = item if isinstance(item, dict) else {}
        kind = component.get("kind")
        if kind not in known_components:
            findings.append(f"componentBindings[{index}].kind is not registered: {kind}")
        refs = component.get("refs")
        expect_refs(findings, refs, f"componentBindings[{index}].refs", non_empty=True, local=True)
        identity = (str(kind), tuple(sorted(refs if isinstance(refs, list) else [])))
        if identity in identities:
            findings.append(f"componentBindings[{index}] duplicates a component identity")
        identities.add(identity)
        if component.get("reuseDisposition") not in DISPOSITIONS:
            findings.append(f"componentBindings[{index}].reuseDisposition is invalid")
        policy = component.get("capabilityPolicy")
        if kind in CAPABILITY_COMPONENTS:
            if not isinstance(policy, dict):
                findings.append(f"componentBindings[{index}] capability component requires capabilityPolicy")
            else:
                expect_refs(findings, policy.get("allowedCapabilityRefs"), f"componentBindings[{index}].capabilityPolicy.allowedCapabilityRefs", local=True)
                for field in ("approvalPolicyRef", "trustPolicyRef"):
                    expect_ref(findings, policy.get(field), f"componentBindings[{index}].capabilityPolicy.{field}", local=True)
                if policy.get("selectionState") not in {"selected", "conditional", "unavailable"}:
                    findings.append(f"componentBindings[{index}].capabilityPolicy.selectionState is invalid")
                if policy.get("readbackRequired") is not True:
                    findings.append(f"componentBindings[{index}] capability component requires read-back")
                if policy.get("authorityEffect") != "none":
                    findings.append(f"componentBindings[{index}] capability policy must have authorityEffect none")
        elif policy is not None:
            findings.append(f"componentBindings[{index}] non-capability component must not declare capabilityPolicy")

    evidence = record.get("evidence") if isinstance(record.get("evidence"), dict) else {}
    expect_refs(findings, evidence.get("classificationRefs"), "evidence.classificationRefs", non_empty=True, local=True)
    expect_refs(findings, evidence.get("validationRefs"), "evidence.validationRefs", non_empty=True, local=True)
    unresolved = evidence.get("unresolvedFacts")
    if not isinstance(unresolved, list) or len(unresolved) != len(set(unresolved)):
        findings.append("evidence.unresolvedFacts must be a unique array")

    sensitive = sensitive_pointers(record)
    if sensitive:
        findings.append(f"binding contains prohibited sensitive fields: {sensitive}")
    return findings


def discover_loop_refs() -> set[str]:
    root = REPO_ROOT / "artifacts/agent-loop"
    discovered: set[str] = set()
    for path in root.rglob("loop.yaml"):
        # This v1 compatibility registry does not own native agent-loop/v2
        # scope. A v2 Loop carries its domain and ownership in its descriptor.
        if re.search(r"^schema:\s*agent-loop/v2\s*$", path.read_text(encoding="utf-8"), re.MULTILINE):
            continue
        discovered.add(path.relative_to(REPO_ROOT).as_posix())
    return discovered


def manifest_scope_binding_ref(loop_ref: str) -> str | None:
    path = REPO_ROOT / loop_ref
    if not path.exists():
        return None
    matches = re.findall(r"^scopeBindingRef:\s*(\S+)\s*$", path.read_text(encoding="utf-8"), re.MULTILINE)
    if len(matches) == 1:
        return matches[0]
    return None


def validate_registry(record: dict[str, Any], *, strict: bool = False) -> tuple[list[str], list[str]]:
    issues: list[str] = []
    warnings: list[str] = []
    if record.get("kind") != "loop-scope-registry/v1" or record.get("schemaVersion") != 1:
        issues.append("registry identity must be loop-scope-registry/v1 schemaVersion 1")
    if record.get("status") != "report_only" or record.get("authorityEffect") != "none":
        issues.append("registry must remain report_only with authorityEffect none")
    entries = record.get("entries") if isinstance(record.get("entries"), list) else []
    refs = [entry.get("loopRef") for entry in entries if isinstance(entry, dict)]
    if len(refs) != len(set(refs)):
        issues.append("registry loopRef values must be unique")
    discovered = discover_loop_refs()
    registered = {item for item in refs if isinstance(item, str)}
    if discovered != registered:
        issues.append(
            f"registry coverage mismatch: missing={sorted(discovered - registered)} extra={sorted(registered - discovered)}"
        )
    for index, raw in enumerate(entries):
        entry = raw if isinstance(raw, dict) else {}
        loop_ref = entry.get("loopRef")
        expect_ref(issues, loop_ref, f"entries[{index}].loopRef", local=True)
        state = entry.get("classificationState")
        if state == "bound":
            binding_ref = entry.get("bindingRef")
            if entry.get("reasonCode") is not None:
                issues.append(f"entries[{index}] bound entry must not have reasonCode")
            expect_ref(issues, binding_ref, f"entries[{index}].bindingRef", local=True)
            if isinstance(loop_ref, str) and manifest_scope_binding_ref(loop_ref) != binding_ref:
                issues.append(f"entries[{index}] loop manifest scopeBindingRef does not match bindingRef")
            if valid_ref(binding_ref) and local_ref_exists(binding_ref):
                binding = load_json(REPO_ROOT / binding_ref)
                for finding in validate_binding(binding):
                    issues.append(f"entries[{index}] binding: {finding}")
                if binding.get("subject", {}).get("ref") != loop_ref:
                    issues.append(f"entries[{index}] binding subject does not match loopRef")
        elif state == "requires_owner_selection":
            if entry.get("bindingRef") is not None:
                issues.append(f"entries[{index}] unresolved entry must not have bindingRef")
            if entry.get("reasonCode") not in {
                "owner_unresolved",
                "parent_scope_unresolved",
                "owner_or_parent_unresolved",
                "representative_evidence_unavailable",
            }:
                issues.append(f"entries[{index}] unresolved entry requires a typed reasonCode")
            message = f"{loop_ref} requires owner and parent-scope selection"
            (issues if strict else warnings).append(message)
        else:
            issues.append(f"entries[{index}].classificationState is invalid")
    return issues, warnings


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--binding", action="append", type=Path, help="Validate one binding; repeatable")
    parser.add_argument("--registry", type=Path, default=DEFAULT_REGISTRY)
    parser.add_argument("--strict", action="store_true", help="Treat unresolved registry entries as issues")
    parser.add_argument("--json", action="store_true", help="Print a JSON report")
    args = parser.parse_args()

    issues: list[str] = []
    warnings: list[str] = []
    bindings = args.binding if args.binding else list(EXAMPLES)
    for path in bindings:
        try:
            record = load_json(path)
            issues.extend(f"{path}: {item}" for item in validate_binding(record))
        except (OSError, ValueError, json.JSONDecodeError) as exc:
            issues.append(str(exc))
    try:
        registry_issues, registry_warnings = validate_registry(load_json(args.registry), strict=args.strict)
        issues.extend(f"{args.registry}: {item}" for item in registry_issues)
        warnings.extend(f"{args.registry}: {item}" for item in registry_warnings)
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        issues.append(str(exc))

    if args.json:
        print(json.dumps({"issues": issues, "warnings": warnings, "authorityEffect": "none"}, indent=2))
    else:
        print("Loop Scope Hierarchy Check")
        for message in issues:
            print(f"ISSUE: {message}")
        for message in warnings:
            print(f"WARNING: {message}")
        if not issues and not warnings:
            print("PASS")
        elif not issues:
            print(f"PASS with {len(warnings)} report-only unresolved classification(s)")
    return 1 if issues else 0


if __name__ == "__main__":
    raise SystemExit(main())
