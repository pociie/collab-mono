#!/usr/bin/env python3
"""Evaluate every component-owned algorithm against exact deterministic fixtures."""

from __future__ import annotations

import copy
import hashlib
import importlib.util
import json
from pathlib import Path
from typing import Any


REPO_ROOT = Path(__file__).resolve().parents[5]
COMPONENTS_ROOT = REPO_ROOT / "artifacts/loop-architecture/components"


def canonical_digest(value: Any) -> str:
    encoded = json.dumps(
        value,
        ensure_ascii=False,
        sort_keys=True,
        separators=(",", ":"),
    ).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


def _matches_type(value: Any, expected: str) -> bool:
    checks = {
        "null": lambda item: item is None,
        "object": lambda item: isinstance(item, dict),
        "array": lambda item: isinstance(item, list),
        "string": lambda item: isinstance(item, str),
        "boolean": lambda item: isinstance(item, bool),
        "integer": lambda item: isinstance(item, int) and not isinstance(item, bool),
        "number": lambda item: isinstance(item, (int, float)) and not isinstance(item, bool),
    }
    return expected in checks and checks[expected](value)


def validate_schema(value: Any, schema: dict[str, Any], pointer: str = "$") -> list[str]:
    """Validate the deterministic JSON-Schema subset used by algorithm units."""
    findings: list[str] = []
    expected_type = schema.get("type")
    if expected_type is not None:
        candidates = expected_type if isinstance(expected_type, list) else [expected_type]
        if not any(_matches_type(value, candidate) for candidate in candidates):
            return [f"{pointer}: expected type {expected_type}"]
    if "const" in schema and value != schema["const"]:
        findings.append(f"{pointer}: expected const {schema['const']!r}")
    if "enum" in schema and value not in schema["enum"]:
        findings.append(f"{pointer}: value is not in enum")
    if isinstance(value, str) and len(value) < schema.get("minLength", 0):
        findings.append(f"{pointer}: string shorter than minLength")
    if isinstance(value, int) and not isinstance(value, bool) and value < schema.get("minimum", value):
        findings.append(f"{pointer}: number below minimum")
    if isinstance(value, list):
        if len(value) < schema.get("minItems", 0):
            findings.append(f"{pointer}: array shorter than minItems")
        if schema.get("uniqueItems"):
            identities = [canonical_digest(item) for item in value]
            if len(identities) != len(set(identities)):
                findings.append(f"{pointer}: array items are not unique")
        item_schema = schema.get("items")
        if isinstance(item_schema, dict):
            for index, item in enumerate(value):
                findings.extend(validate_schema(item, item_schema, f"{pointer}[{index}]"))
    if isinstance(value, dict):
        properties = schema.get("properties", {})
        for required in schema.get("required", []):
            if required not in value:
                findings.append(f"{pointer}.{required}: required property missing")
        if schema.get("additionalProperties") is False:
            for key in value:
                if key not in properties:
                    findings.append(f"{pointer}.{key}: additional property")
        for key, child_schema in properties.items():
            if key in value:
                findings.extend(validate_schema(value[key], child_schema, f"{pointer}.{key}"))
    return findings


def load_module(path: Path, module_id: str):
    spec = importlib.util.spec_from_file_location(module_id, path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"cannot load implementation: {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def evaluate_units() -> tuple[list[str], dict[str, int]]:
    findings: list[str] = []
    algorithms = sorted(COMPONENTS_ROOT.glob("*/algorithms/*/algorithm.json"))
    case_count = 0
    positive_count = 0
    negative_count = 0

    for descriptor_path in algorithms:
        descriptor = json.loads(descriptor_path.read_text(encoding="utf-8"))
        unit_id = descriptor["id"]
        implementation = REPO_ROOT / descriptor["realization"]["implementationRef"]
        cases_path = REPO_ROOT / descriptor["evaluation"]["casesRef"]
        input_schema = json.loads((REPO_ROOT / descriptor["inputSchemaRef"]).read_text(encoding="utf-8"))
        output_schema = json.loads((REPO_ROOT / descriptor["outputSchemaRef"]).read_text(encoding="utf-8"))
        module = load_module(implementation, unit_id.replace(":", "_").replace("-", "_"))
        resolve = getattr(module, descriptor["realization"]["entrypoint"], None)
        if not callable(resolve):
            findings.append(f"{unit_id}: resolve entrypoint is not callable")
            continue
        record = json.loads(cases_path.read_text(encoding="utf-8"))
        equivalence: dict[str, str] = {}
        for case in record["cases"]:
            case_count += 1
            case_id = case["id"]
            original = copy.deepcopy(case["input"])
            if "expectedError" in case:
                negative_count += 1
                expected = case["expectedError"]
                for attempt in range(3):
                    candidate = copy.deepcopy(case["input"])
                    try:
                        resolve(candidate)
                    except Exception as error:
                        if type(error).__name__ != expected["type"] or str(error) != expected["message"]:
                            findings.append(
                                f"{unit_id}/{case_id}: error mismatch on attempt {attempt + 1}: "
                                f"{type(error).__name__}: {error}"
                            )
                    else:
                        findings.append(f"{unit_id}/{case_id}: expected an error on attempt {attempt + 1}")
                    if candidate != original:
                        findings.append(f"{unit_id}/{case_id}: input mutated on attempt {attempt + 1}")
                continue

            positive_count += 1
            for schema_finding in validate_schema(case["input"], input_schema):
                findings.append(f"{unit_id}/{case_id}: input schema {schema_finding}")
            digests: list[str] = []
            for attempt in range(3):
                candidate = copy.deepcopy(case["input"])
                try:
                    result = resolve(candidate)
                    for schema_finding in validate_schema(result, output_schema):
                        findings.append(f"{unit_id}/{case_id}: output schema {schema_finding}")
                    digest = canonical_digest(result)
                except Exception as error:
                    findings.append(
                        f"{unit_id}/{case_id}: unexpected {type(error).__name__} "
                        f"on attempt {attempt + 1}: {error}"
                    )
                    continue
                digests.append(digest)
                if candidate != original:
                    findings.append(f"{unit_id}/{case_id}: input mutated on attempt {attempt + 1}")
            if digests and any(digest != digests[0] for digest in digests):
                findings.append(f"{unit_id}/{case_id}: repeated runs are not deterministic")
            if digests and digests[0] != case["expectedSha256"]:
                findings.append(
                    f"{unit_id}/{case_id}: output digest {digests[0]} != expected {case['expectedSha256']}"
                )
            group = case.get("equivalenceGroup")
            if group and digests:
                if group in equivalence and equivalence[group] != digests[0]:
                    findings.append(f"{unit_id}/{case_id}: order-invariance group {group} diverged")
                equivalence[group] = digests[0]

    return sorted(set(findings)), {
        "algorithms": len(algorithms),
        "cases": case_count,
        "positiveCases": positive_count,
        "negativeCases": negative_count,
    }


def main() -> int:
    findings, metrics = evaluate_units()
    if findings:
        print("\n".join(findings))
        return 1
    print(
        "Component algorithm evaluation passed "
        f"({metrics['algorithms']} algorithms, {metrics['cases']} cases, "
        f"{metrics['positiveCases']} positive, {metrics['negativeCases']} negative)"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
