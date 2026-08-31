#!/usr/bin/env python3
"""Report delivery-adapter coverage for loop architecture and artifact packages."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any, Optional


SCRIPT = Path(__file__).resolve()
ROOT = SCRIPT.parents[7]
PACKAGE = SCRIPT.parents[3]
REGISTRY = PACKAGE / "architecture-adapters.json"


REQUIRED_ADAPTER_FIELDS = {
    "adapterId",
    "patternId",
    "dependencyShape",
    "completionUnit",
    "aggregationRule",
    "decisionAuthority",
    "commitAuthority",
    "partialCompletionPolicy",
    "disagreementPolicy",
    "interruptionPolicy",
    "resumePolicy",
    "objectiveChangePropagation",
    "provenanceRetention",
    "recoveryScope",
    "contributionKinds",
    "requiredEvidenceKinds",
    "metricAggregation",
}

DEPENDENCY_SHAPES = {"ordered", "independent", "routed", "iterative", "dynamic", "hierarchical"}
COMPLETION_UNITS = {"stage", "branch", "revision", "task", "subtree", "slice"}
AGGREGATION_RULES = {
    "ordered_terminal",
    "all_required",
    "selected_route",
    "validator_accepts",
    "supervisor_accepts",
    "subtree_then_parent",
    "quorum",
    "veto_or_quorum",
    "owner_decision",
}
CONTRIBUTION_KINDS = {
    "source_change",
    "finding",
    "validation",
    "route_decision",
    "approval",
    "monitoring",
}


def load_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def resolve_repo_ref(raw: str) -> Path:
    return (ROOT / raw).resolve()


def discover_loop_yaml_patterns(artifacts: Path) -> dict[str, list[str]]:
    result: dict[str, list[str]] = {}
    list_keys = {
        "preferredPatterns",
        "supportedPatterns",
        "patterns",
        "nestedPatterns",
        "fallbackPatterns",
    }
    scalar_keys = {"defaultPattern", "nestedPattern", "primaryPattern"}
    valid = re.compile(r"^[a-z][a-z0-9_-]*$")

    for path in sorted(artifacts.rglob("loop.yaml")):
        found: list[str] = []
        active_indent: int | None = None
        for raw_line in path.read_text(encoding="utf-8").splitlines():
            line = raw_line.split("#", 1)[0].rstrip()
            if not line.strip():
                continue
            indent = len(line) - len(line.lstrip())
            stripped = line.strip()
            key_match = re.match(r"^([A-Za-z][A-Za-z0-9]*):\s*(.*?)\s*$", stripped)
            if key_match:
                key, value = key_match.groups()
                if key in scalar_keys and valid.fullmatch(value.strip("'\"")):
                    found.append(value.strip("'\""))
                active_indent = indent if key in list_keys and not value else None
                continue
            if active_indent is not None:
                if indent <= active_indent:
                    active_indent = None
                    continue
                item = re.match(r"^-\s*([a-z][a-z0-9_-]*)\s*$", stripped)
                if item:
                    found.append(item.group(1))
        if found:
            label = str(path.relative_to(ROOT)) if path.is_relative_to(ROOT) else str(path)
            result[label] = sorted(set(found))
    return result


def discover_extension_adapters(
    artifacts: Path, explicit_paths: list[Path]
) -> tuple[dict[str, list[str]], list[dict[str, Any]], list[str]]:
    discovered: dict[str, list[str]] = {}
    adapters: list[dict[str, Any]] = []
    issues: list[str] = []
    paths = set(artifacts.rglob("delivery-architecture-adapters.json"))
    paths.update(path.resolve() for path in explicit_paths)

    for path in sorted(paths):
        if not path.exists():
            issues.append(f"missing extension registry: {path}")
            continue
        try:
            payload: Any = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as error:
            issues.append(f"invalid extension registry {path}: {error}")
            continue
        values = payload.get("adapters") if isinstance(payload, dict) else payload
        if not isinstance(values, list):
            issues.append(f"extension registry must contain an adapters array: {path}")
            continue
        path_patterns: list[str] = []
        for index, adapter in enumerate(values):
            if not isinstance(adapter, dict):
                issues.append(f"extension adapter must be an object: {path}[{index}]")
                continue
            adapters.append(adapter)
            if isinstance(adapter.get("patternId"), str):
                path_patterns.append(adapter["patternId"])
        label = str(path.relative_to(ROOT)) if path.is_relative_to(ROOT) else str(path)
        discovered[label] = sorted(set(path_patterns))
    return discovered, adapters, issues


def check(explicit_extension_paths: Optional[list[Path]] = None) -> dict[str, Any]:
    issues: list[str] = []
    warnings: list[str] = []

    if not REGISTRY.exists():
        return {"issues": [f"missing registry: {REGISTRY}"], "warnings": []}

    registry = load_json(REGISTRY)
    pattern_vocab_path = resolve_repo_ref(registry["canonicalPatternVocabulary"])
    communication_vocab_path = resolve_repo_ref(registry["canonicalCommunicationVocabulary"])

    pattern_vocab = load_json(pattern_vocab_path)
    communication_vocab = load_json(communication_vocab_path)
    canonical_patterns = {item["id"] for item in pattern_vocab.get("patterns", [])}
    canonical_communications = {
        item["id"] for item in communication_vocab.get("communicationMethods", [])
    }

    adapters = registry.get("adapters", [])
    adapter_patterns: set[str] = set()
    adapter_ids: set[str] = set()
    for index, adapter in enumerate(adapters):
        missing = sorted(REQUIRED_ADAPTER_FIELDS - set(adapter))
        if missing:
            issues.append(f"adapter[{index}] missing fields: {', '.join(missing)}")
        pattern_id = adapter.get("patternId")
        adapter_id = adapter.get("adapterId")
        if pattern_id in adapter_patterns:
            issues.append(f"duplicate pattern adapter: {pattern_id}")
        if adapter_id in adapter_ids:
            issues.append(f"duplicate adapter id: {adapter_id}")
        if isinstance(pattern_id, str):
            adapter_patterns.add(pattern_id)
        if isinstance(adapter_id, str):
            adapter_ids.add(adapter_id)
        for key in ("contributionKinds", "requiredEvidenceKinds", "metricAggregation"):
            if not adapter.get(key):
                issues.append(f"adapter {adapter_id or index} has empty {key}")
        if adapter.get("dependencyShape") not in DEPENDENCY_SHAPES:
            issues.append(f"adapter {adapter_id or index} has invalid dependencyShape")
        if adapter.get("completionUnit") not in COMPLETION_UNITS:
            issues.append(f"adapter {adapter_id or index} has invalid completionUnit")
        if adapter.get("aggregationRule") not in AGGREGATION_RULES:
            issues.append(f"adapter {adapter_id or index} has invalid aggregationRule")
        invalid_kinds = set(adapter.get("contributionKinds", [])) - CONTRIBUTION_KINDS
        if invalid_kinds:
            issues.append(
                f"adapter {adapter_id or index} has invalid contribution kinds: "
                + ", ".join(sorted(invalid_kinds))
            )

    missing_patterns = sorted(canonical_patterns - adapter_patterns)
    if missing_patterns:
        issues.append("canonical patterns without adapters: " + ", ".join(missing_patterns))
    extra_patterns = sorted(adapter_patterns - canonical_patterns)
    if extra_patterns:
        warnings.append(
            "non-canonical adapters should declare extension provenance: "
            + ", ".join(extra_patterns)
        )

    discovered_extensions, extension_adapters, extension_issues = (
        discover_extension_adapters(
            ROOT / "artifacts", explicit_extension_paths or []
        )
    )
    issues.extend(extension_issues)
    extension_patterns: set[str] = set()
    extension_ids: set[str] = set()
    extension_parents: dict[str, str] = {}
    expected_extension_fields = REQUIRED_ADAPTER_FIELDS | {"extendsPatternId", "inferredFromRefs"}
    for index, adapter in enumerate(extension_adapters):
        missing = sorted(expected_extension_fields - set(adapter))
        if missing:
            issues.append(f"extension adapter[{index}] missing fields: {', '.join(missing)}")
        pattern_id = adapter.get("patternId")
        adapter_id = adapter.get("adapterId")
        parent_id = adapter.get("extendsPatternId")
        if pattern_id in adapter_patterns or pattern_id in extension_patterns:
            issues.append(f"duplicate extension pattern adapter: {pattern_id}")
        if adapter_id in adapter_ids or adapter_id in extension_ids:
            issues.append(f"duplicate extension adapter id: {adapter_id}")
        if isinstance(pattern_id, str):
            extension_patterns.add(pattern_id)
            if isinstance(parent_id, str):
                extension_parents[pattern_id] = parent_id
        if isinstance(adapter_id, str):
            extension_ids.add(adapter_id)
        if not adapter.get("inferredFromRefs"):
            issues.append(f"extension adapter {adapter_id or index} has empty inferredFromRefs")
        if adapter.get("dependencyShape") not in DEPENDENCY_SHAPES:
            issues.append(f"extension adapter {adapter_id or index} has invalid dependencyShape")
        if adapter.get("completionUnit") not in COMPLETION_UNITS:
            issues.append(f"extension adapter {adapter_id or index} has invalid completionUnit")
        if adapter.get("aggregationRule") not in AGGREGATION_RULES:
            issues.append(f"extension adapter {adapter_id or index} has invalid aggregationRule")
        invalid_kinds = set(adapter.get("contributionKinds", [])) - CONTRIBUTION_KINDS
        if invalid_kinds:
            issues.append(
                f"extension adapter {adapter_id or index} has invalid contribution kinds: "
                + ", ".join(sorted(invalid_kinds))
            )

    resolvable_patterns = canonical_patterns | extension_patterns
    for pattern_id, parent_id in sorted(extension_parents.items()):
        if parent_id not in resolvable_patterns:
            issues.append(
                f"extension pattern {pattern_id} has unresolved parent: {parent_id}"
            )
        seen = {pattern_id}
        cursor = parent_id
        while cursor in extension_parents:
            if cursor in seen:
                issues.append(f"extension pattern cycle detected at: {pattern_id}")
                break
            seen.add(cursor)
            cursor = extension_parents[cursor]

    supported_communications = set(registry.get("supportedCommunicationMethods", []))
    missing_communications = sorted(canonical_communications - supported_communications)
    if missing_communications:
        issues.append(
            "canonical communication methods without delivery support: "
            + ", ".join(missing_communications)
        )
    extra_communications = sorted(supported_communications - canonical_communications)
    if extra_communications:
        warnings.append(
            "non-canonical communication methods require extension provenance: "
            + ", ".join(extra_communications)
        )

    aggregation_extensions = set(registry.get("aggregationExtensions", []))
    invalid_aggregation_extensions = sorted(aggregation_extensions - AGGREGATION_RULES)
    if invalid_aggregation_extensions:
        issues.append(
            "invalid aggregation extensions: "
            + ", ".join(invalid_aggregation_extensions)
        )
    lane_normalization = registry.get("laneModeNormalization", {})
    if not isinstance(lane_normalization, dict) or not lane_normalization:
        issues.append("laneModeNormalization must be a non-empty object")
    else:
        invalid_lane_kinds = sorted(set(lane_normalization.values()) - CONTRIBUTION_KINDS)
        if invalid_lane_kinds:
            issues.append(
                "lane modes map to invalid contribution kinds: "
                + ", ".join(invalid_lane_kinds)
            )

    extension = registry.get("extensionContract", {})
    required_extension_fields = set(extension.get("requiredFields", []))
    if not expected_extension_fields.issubset(required_extension_fields):
        issues.append(
            "extension contract missing fields: "
            + ", ".join(sorted(expected_extension_fields - required_extension_fields))
        )
    if not extension.get("unresolvedPolicy"):
        issues.append("extension contract missing unresolvedPolicy")

    discovered = discover_loop_yaml_patterns(ROOT / "artifacts")
    discovered_patterns = {item for items in discovered.values() for item in items}
    unresolved_discovered = sorted(
        discovered_patterns - adapter_patterns - extension_patterns
    )
    if unresolved_discovered:
        issues.append(
            "declared loop patterns without adapters or registered extensions: "
            + ", ".join(unresolved_discovered)
        )

    registry_label = str(REGISTRY.relative_to(ROOT)) if REGISTRY.is_relative_to(ROOT) else str(REGISTRY)
    return {
        "registry": registry_label,
        "canonicalPatterns": sorted(canonical_patterns),
        "adapterPatterns": sorted(adapter_patterns),
        "extensionAdapterPatterns": sorted(extension_patterns),
        "canonicalCommunicationMethods": sorted(canonical_communications),
        "supportedCommunicationMethods": sorted(supported_communications),
        "aggregationExtensions": sorted(aggregation_extensions),
        "laneModeNormalization": lane_normalization,
        "discoveredLoopYamlPatterns": discovered,
        "discoveredExtensionRegistries": discovered_extensions,
        "issues": issues,
        "warnings": warnings,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--json", action="store_true", help="Print structured JSON.")
    parser.add_argument(
        "--extension-registry",
        action="append",
        default=[],
        type=Path,
        help="Additional delivery-architecture-adapters.json path.",
    )
    args = parser.parse_args()
    report = check(args.extension_registry)

    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        print("# Delivery Architecture Compatibility")
        print()
        print(f"- canonical patterns: {len(report.get('canonicalPatterns', []))}")
        print(f"- adapter patterns: {len(report.get('adapterPatterns', []))}")
        print(f"- issues: {len(report.get('issues', []))}")
        print(f"- warnings: {len(report.get('warnings', []))}")
        for heading, key in (("Issues", "issues"), ("Warnings", "warnings")):
            items = report.get(key, [])
            if items:
                print()
                print(f"## {heading}")
                for item in items:
                    print(f"- {item}")

    return 1 if report.get("issues") else 0


if __name__ == "__main__":
    raise SystemExit(main())
