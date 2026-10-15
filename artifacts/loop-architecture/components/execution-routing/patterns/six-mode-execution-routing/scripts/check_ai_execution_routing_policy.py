#!/usr/bin/env python3
"""Check that six-mode policy predicates use declared routing vocabulary."""

from __future__ import annotations

import argparse
import json
from pathlib import Path


HERE = Path(__file__).resolve().parent
DEFAULT_POLICY = HERE.parent / "policy" / "ai-execution-routing.policy.json"
EXPECTED_MODES = {
    "communication",
    "investigation",
    "single_task",
    "loop",
    "orchestration",
    "session_control",
}
DERIVED_BOOLEAN_PREDICATES = {
    "bounded_iteration_or_typed_phase_completion_contract",
    "explicit_session_and_revision",
}


def findings(policy: object) -> list[str]:
    result: list[str] = []
    if not isinstance(policy, dict):
        return ["$: policy must be an object"]

    dimensions = policy.get("routingDimensions")
    if not isinstance(dimensions, list):
        return ["$.routingDimensions: must be an array"]

    vocabulary: dict[str, set[str]] = {}
    for index, dimension in enumerate(dimensions):
        ref = f"$.routingDimensions[{index}]"
        if not isinstance(dimension, dict):
            result.append(f"{ref}: must be an object")
            continue
        dimension_id = dimension.get("id")
        values = dimension.get("values")
        if not isinstance(dimension_id, str) or not dimension_id:
            result.append(f"{ref}.id: must be a non-empty string")
            continue
        if dimension_id in vocabulary:
            result.append(f"{ref}.id: duplicate dimension {dimension_id}")
            continue
        if (
            not isinstance(values, list)
            or not values
            or any(not isinstance(value, str) or not value for value in values)
            or len(values) != len(set(values))
        ):
            result.append(f"{ref}.values: must be unique non-empty strings")
            continue
        vocabulary[dimension_id] = set(values)

    profiles = policy.get("modeRoutingProfiles")
    if not isinstance(profiles, list):
        return result + ["$.modeRoutingProfiles: must be an array"]

    observed_modes: set[str] = set()
    for profile_index, profile in enumerate(profiles):
        profile_ref = f"$.modeRoutingProfiles[{profile_index}]"
        if not isinstance(profile, dict):
            result.append(f"{profile_ref}: must be an object")
            continue
        mode_id = profile.get("id")
        if not isinstance(mode_id, str) or not mode_id:
            result.append(f"{profile_ref}.id: must be a non-empty string")
        elif mode_id in observed_modes:
            result.append(f"{profile_ref}.id: duplicate mode {mode_id}")
        else:
            observed_modes.add(mode_id)

        predicates = profile.get("requiredDimensionPredicates")
        if not isinstance(predicates, list):
            result.append(f"{profile_ref}.requiredDimensionPredicates: must be an array")
            continue
        for predicate_index, predicate in enumerate(predicates):
            predicate_ref = (
                f"{profile_ref}.requiredDimensionPredicates[{predicate_index}]"
            )
            if not isinstance(predicate, str) or predicate.count("=") != 1:
                result.append(f"{predicate_ref}: must be a dimension=value predicate")
                continue
            dimension_id, raw_values = predicate.split("=", 1)
            values = raw_values.split("|")
            if not dimension_id or any(not value for value in values):
                result.append(f"{predicate_ref}: predicate tokens must be non-empty")
                continue
            if dimension_id in DERIVED_BOOLEAN_PREDICATES:
                invalid = sorted(set(values) - {"true", "false"})
            elif dimension_id in vocabulary:
                invalid = sorted(set(values) - vocabulary[dimension_id])
            else:
                result.append(
                    f"{predicate_ref}: undeclared routing dimension {dimension_id}"
                )
                continue
            for value in invalid:
                result.append(
                    f"{predicate_ref}: value {value} is not declared for {dimension_id}"
                )

    if observed_modes != EXPECTED_MODES:
        missing = sorted(EXPECTED_MODES - observed_modes)
        extra = sorted(observed_modes - EXPECTED_MODES)
        result.append(
            "$.modeRoutingProfiles: six-mode coverage mismatch "
            f"missing={missing} extra={extra}"
        )
    return result


def check(path: Path = DEFAULT_POLICY) -> list[str]:
    return findings(json.loads(path.read_text(encoding="utf-8")))


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("policy", nargs="?", type=Path, default=DEFAULT_POLICY)
    args = parser.parse_args()
    policy_findings = check(args.policy)
    print(
        json.dumps(
            {
                "valid": not policy_findings,
                "findingCount": len(policy_findings),
                "findings": policy_findings,
            },
            indent=2,
        )
    )
    return 1 if policy_findings else 0


if __name__ == "__main__":
    raise SystemExit(main())

