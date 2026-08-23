#!/usr/bin/env python3
"""Validate a phase-realization manifest and its repository bindings."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path
from typing import Any, Optional


AXES = {
    "structural",
    "semantic",
    "contract",
    "implementation",
    "validation",
    "runtime",
    "integration",
}
DEPENDENCY_POLICIES = {
    "stdlib_only",
    "repository_dependency",
    "repository_tool_adapter",
    "external_tool_runtime",
}
CLAIM_CEILINGS = {
    "structure_only",
    "report_only_candidate",
    "candidate_validated",
    "runtime_observed",
    "integrated",
    "adopted",
}
DIGEST = re.compile(r"^sha256:[0-9a-f]{64}$")
STABLE_ID = re.compile(r"^[a-z][a-z0-9._:-]{2,127}$")
WINDOWS_ABSOLUTE = re.compile(r"^[A-Za-z]:[\\/]")


def file_digest(path: Path) -> str:
    return "sha256:" + hashlib.sha256(path.read_bytes()).hexdigest()


def portable_ref(value: Any) -> bool:
    if not isinstance(value, str) or not value or value.startswith("/"):
        return False
    if WINDOWS_ABSOLUTE.match(value):
        return False
    return ".." not in Path(value).parts


def validate(manifest: dict[str, Any], repo_root: Path, runtime_root: Optional[Path] = None) -> dict[str, Any]:
    findings: list[dict[str, str]] = []

    def add(identifier: str, path: str, reason: str) -> None:
        findings.append({"id": identifier, "path": path, "reason": reason})

    def require_stable_id(value: Any, path: str) -> None:
        if not isinstance(value, str) or not STABLE_ID.fullmatch(value):
            add("invalid_stable_id", path, "expected a bounded lowercase stable identifier")

    def require_ref(value: Any, path: str) -> None:
        if not portable_ref(value):
            add("nonportable_ref", path, "expected a repository-relative portable reference")

    def require_digest(value: Any, path: str) -> None:
        if not isinstance(value, str) or not DIGEST.fullmatch(value):
            add("invalid_digest", path, "expected sha256:<64 lowercase hex>")

    expected_header = {
        "kind": "phase-realization-manifest/v1",
        "schemaVersion": 1,
        "status": "report_only_contract",
        "authorityEffect": "none",
    }
    for key, expected in expected_header.items():
        if manifest.get(key) != expected:
            add("invalid_header", f"/{key}", f"expected {expected!r}")

    binding = manifest.get("phaseBinding")
    if not isinstance(binding, dict):
        add("missing_phase_binding", "/phaseBinding", "phaseBinding must be an object")
        binding = {}
    for key in ("planRef", "phaseRef"):
        require_ref(binding.get(key), f"/phaseBinding/{key}")
    for key in ("planDigest", "phaseDigest"):
        require_digest(binding.get(key), f"/phaseBinding/{key}")
    if not isinstance(binding.get("phaseRevision"), int) or binding.get("phaseRevision", 0) < 1:
        add("invalid_phase_revision", "/phaseBinding/phaseRevision", "phaseRevision must be a positive integer")
    for ref_key, digest_key in (("planRef", "planDigest"), ("phaseRef", "phaseDigest")):
        ref = binding.get(ref_key)
        expected = binding.get(digest_key)
        if portable_ref(ref):
            target = repo_root / ref
            if not target.is_file():
                add("missing_bound_document", f"/phaseBinding/{ref_key}", f"missing file: {ref}")
            elif DIGEST.fullmatch(expected or "") and file_digest(target) != expected:
                add("bound_document_digest_mismatch", f"/phaseBinding/{digest_key}", f"digest does not match {ref}")

    scope = manifest.get("scope")
    if not isinstance(scope, dict):
        add("missing_scope", "/scope", "scope must be an object")
        scope = {}
    require_stable_id(scope.get("owner"), "/scope/owner")
    allowed_paths = scope.get("allowedWritePaths")
    if not isinstance(allowed_paths, list) or not allowed_paths:
        add("missing_allowed_write_paths", "/scope/allowedWritePaths", "at least one allowed write path is required")
        allowed_paths = []
    for index, ref in enumerate(allowed_paths):
        require_ref(ref, f"/scope/allowedWritePaths/{index}")
    if len(allowed_paths) != len(set(str(value) for value in allowed_paths)):
        add("duplicate_allowed_write_path", "/scope/allowedWritePaths", "allowed write paths must be unique")
    prohibited = scope.get("prohibitedPathPatterns")
    if not isinstance(prohibited, list):
        add("invalid_prohibited_patterns", "/scope/prohibitedPathPatterns", "prohibitedPathPatterns must be an array")

    environment = manifest.get("environment")
    if not isinstance(environment, dict):
        add("missing_environment", "/environment", "environment must be an object")
        environment = {}
    require_stable_id(environment.get("runtimeProfileRef"), "/environment/runtimeProfileRef")
    if environment.get("dependencyPolicy") not in DEPENDENCY_POLICIES:
        add("invalid_dependency_policy", "/environment/dependencyPolicy", "dependency policy must use the closed vocabulary")
    if not isinstance(environment.get("cleanCheckoutRequired"), bool):
        add("invalid_clean_checkout_policy", "/environment/cleanCheckoutRequired", "cleanCheckoutRequired must be boolean")

    inputs = manifest.get("inputs")
    if not isinstance(inputs, list) or not inputs:
        add("missing_inputs", "/inputs", "at least one digest-bound input is required")
        inputs = []
    input_ids: set[str] = set()
    input_by_id: dict[str, dict[str, Any]] = {}
    for index, item in enumerate(inputs):
        path = f"/inputs/{index}"
        if not isinstance(item, dict):
            add("invalid_input", path, "input must be an object")
            continue
        input_id = item.get("inputId")
        require_stable_id(input_id, path + "/inputId")
        if input_id in input_ids:
            add("duplicate_input_id", path + "/inputId", f"duplicate inputId: {input_id}")
        input_ids.add(input_id)
        input_by_id[str(input_id)] = item
        ref = item.get("ref")
        require_ref(ref, path + "/ref")
        require_digest(item.get("digest"), path + "/digest")
        if portable_ref(ref):
            target = repo_root / ref
            if not target.is_file():
                add("missing_input", path + "/ref", f"missing input: {ref}")
            elif DIGEST.fullmatch(str(item.get("digest", ""))) and file_digest(target) != item.get("digest"):
                add("input_digest_mismatch", path + "/digest", f"digest does not match {ref}")

    outputs = manifest.get("outputs")
    if not isinstance(outputs, list) or not outputs:
        add("missing_outputs", "/outputs", "at least one output is required")
        outputs = []
    output_ids: set[str] = set()
    required_output_ids: set[str] = set()
    materialized_required_outputs = 0
    for index, item in enumerate(outputs):
        path = f"/outputs/{index}"
        if not isinstance(item, dict):
            add("invalid_output", path, "output must be an object")
            continue
        output_id = item.get("outputId")
        require_stable_id(output_id, path + "/outputId")
        if output_id in output_ids:
            add("duplicate_output_id", path + "/outputId", f"duplicate outputId: {output_id}")
        output_ids.add(output_id)
        if item.get("requirement") == "required":
            required_output_ids.add(str(output_id))
        elif item.get("requirement") != "optional":
            add("invalid_output_requirement", path + "/requirement", "expected required or optional")
        if item.get("satisfactionKind") not in {"materialized_only", "typed_disposition"}:
            add("invalid_satisfaction_kind", path + "/satisfactionKind", "unknown satisfaction kind")
        if item.get("locationClass") not in {"tracked", "runtime_local"}:
            add("invalid_location_class", path + "/locationClass", "unknown location class")
        if not isinstance(item.get("digestRequired"), bool):
            add("invalid_digest_requirement", path + "/digestRequired", "digestRequired must be boolean")
        validators = item.get("validatorIds")
        if item.get("requirement") == "required" and (not isinstance(validators, list) or not validators):
            add("required_output_without_validator", path + "/validatorIds", "required output needs a validator")
        ref = item.get("ref")
        require_ref(ref, path + "/ref")
        if portable_ref(ref) and "<" not in ref and "*" not in ref:
            base = repo_root if item.get("locationClass") == "tracked" else runtime_root
            if base is None:
                if item.get("requirement") == "required":
                    add("runtime_root_unavailable", path + "/ref", "required runtime-local output needs --runtime-root")
            elif not (base / ref).exists():
                add("missing_required_output" if item.get("requirement") == "required" else "missing_optional_output", path + "/ref", f"missing output: {ref}")
            elif item.get("requirement") == "required":
                materialized_required_outputs += 1

    checks = manifest.get("checks")
    if not isinstance(checks, list) or not checks:
        add("missing_checks", "/checks", "at least one check binding is required")
        checks = []
    checker_ids: set[str] = set()
    reachable_checker_ids: set[str] = set()
    registry_cache: dict[str, dict[str, Any]] = {}
    for index, item in enumerate(checks):
        path = f"/checks/{index}"
        if not isinstance(item, dict):
            add("invalid_check", path, "check must be an object")
            continue
        checker_id = item.get("checkerId")
        require_stable_id(checker_id, path + "/checkerId")
        if checker_id in checker_ids:
            add("duplicate_checker_id", path + "/checkerId", f"duplicate checkerId: {checker_id}")
        checker_ids.add(checker_id)
        registry_ref = item.get("registryRef")
        require_ref(registry_ref, path + "/registryRef")
        if not isinstance(item.get("required"), bool):
            add("invalid_check_requirement", path + "/required", "required must be boolean")
        if item.get("expectedEffect") not in {"no_write", "declared_write"}:
            add("invalid_check_effect", path + "/expectedEffect", "unknown expected effect")
        if portable_ref(registry_ref):
            registry_path = repo_root / registry_ref
            if not registry_path.is_file():
                add("missing_checker_registry", path + "/registryRef", f"missing registry: {registry_ref}")
            else:
                if registry_ref not in registry_cache:
                    try:
                        registry_cache[registry_ref] = json.loads(registry_path.read_text(encoding="utf-8"))
                    except (json.JSONDecodeError, OSError):
                        registry_cache[registry_ref] = {}
                        add("invalid_checker_registry", path + "/registryRef", f"invalid registry: {registry_ref}")
                registry_entries = {
                    entry.get("checkerId"): entry
                    for entry in registry_cache[registry_ref].get("entries", [])
                    if isinstance(entry, dict)
                }
                registered = registry_entries.get(checker_id)
                if checker_id in {"checker:registry:check", "checker:registry:test"}:
                    reachable_checker_ids.add(str(checker_id))
                elif registered is None:
                    add("unregistered_checker", path + "/checkerId", f"checker is not registry-reachable: {checker_id}")
                else:
                    reachable_checker_ids.add(str(checker_id))
                    if registered.get("expectedEffect") != item.get("expectedEffect"):
                        add("checker_effect_mismatch", path + "/expectedEffect", f"effect differs from registry for {checker_id}")

    for index, output in enumerate(outputs):
        if not isinstance(output, dict):
            continue
        for validator in output.get("validatorIds", []):
            if validator not in checker_ids:
                add("unknown_output_validator", f"/outputs/{index}/validatorIds", f"unknown checkerId: {validator}")

    axes = manifest.get("completionAxes")
    if not isinstance(axes, list):
        add("missing_completion_axes", "/completionAxes", "completionAxes must be an array")
        axes = []
    axis_ids = [item.get("axis") for item in axes if isinstance(item, dict)]
    if set(axis_ids) != AXES or len(axis_ids) != len(AXES):
        add("incomplete_completion_axes", "/completionAxes", "exactly seven distinct completion axes are required")
    for index, item in enumerate(axes):
        if not isinstance(item, dict):
            continue
        dispositions = item.get("acceptableDispositions")
        if not isinstance(dispositions, list) or not dispositions:
            add("missing_axis_dispositions", f"/completionAxes/{index}/acceptableDispositions", "axis needs accepted dispositions")
        if item.get("required") is True and dispositions and "accepted" not in dispositions and item.get("axis") in {"structural", "implementation", "validation"}:
            add("required_axis_without_acceptance", f"/completionAxes/{index}", "required structural, implementation, and validation axes must admit accepted")

    if manifest.get("claimCeiling") not in CLAIM_CEILINGS:
        add("invalid_claim_ceiling", "/claimCeiling", "claimCeiling must use the closed vocabulary")

    rules = manifest.get("invalidationRules")
    if not isinstance(rules, list) or not rules:
        add("missing_invalidation_rules", "/invalidationRules", "at least one invalidation rule is required")
        rules = []
    covered_inputs: set[str] = set()
    for index, item in enumerate(rules):
        path = f"/invalidationRules/{index}"
        if not isinstance(item, dict):
            add("invalid_invalidation_rule", path, "rule must be an object")
            continue
        input_id = item.get("inputId")
        covered_inputs.add(str(input_id))
        if input_id not in input_ids:
            add("unknown_invalidation_input", path + "/inputId", f"unknown inputId: {input_id}")
        downstream = item.get("downstreamOutputIds")
        if not isinstance(downstream, list) or not downstream:
            add("empty_invalidation_target", path + "/downstreamOutputIds", "rule needs downstream outputs")
        else:
            for output_id in downstream:
                if output_id not in output_ids:
                    add("unknown_invalidation_output", path + "/downstreamOutputIds", f"unknown outputId: {output_id}")
        if item.get("onDigestChange") != "stale_replan_required":
            add("unsafe_invalidation_effect", path + "/onDigestChange", "digest change must require stale replan")
    for input_id in input_ids - covered_inputs:
        add("uncovered_invalidation_input", "/invalidationRules", f"input lacks invalidation rule: {input_id}")

    return {
        "kind": "phase-realization-report/v1",
        "status": "report_only",
        "authorityEffect": "none",
        "phaseRef": binding.get("phaseRef"),
        "claimCeiling": manifest.get("claimCeiling"),
        "requiredOutputCount": len(required_output_ids),
        "materializedRequiredOutputCount": materialized_required_outputs,
        "requiredOutputCoverage": (
            materialized_required_outputs / len(required_output_ids) if required_output_ids else None
        ),
        "checkerCount": len(checker_ids),
        "registryReachableCheckerCount": len(reachable_checker_ids),
        "checkerReachabilityCoverage": (
            len(reachable_checker_ids) / len(checker_ids) if checker_ids else None
        ),
        "findings": findings,
        "acceptedAsEvidence": not findings,
        "limitations": [
            "manifest validation does not accept a phase or output",
            "runtime-local evidence is evaluated only when an exact runtime root is supplied",
        ],
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--repo-root", type=Path)
    parser.add_argument("--runtime-root", type=Path)
    parser.add_argument("--pretty", action="store_true")
    args = parser.parse_args()
    repo_root = (args.repo_root or Path(__file__).resolve().parents[5]).resolve()
    manifest = json.loads(args.input.read_text(encoding="utf-8"))
    report = validate(manifest, repo_root, args.runtime_root.resolve() if args.runtime_root else None)
    print(json.dumps(report, ensure_ascii=False, indent=2 if args.pretty else None, sort_keys=True))
    return 0 if report["acceptedAsEvidence"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
