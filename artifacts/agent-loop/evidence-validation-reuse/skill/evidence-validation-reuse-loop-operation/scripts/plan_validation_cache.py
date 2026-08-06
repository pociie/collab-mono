#!/usr/bin/env python3
"""Derive validation impact and exact fail-closed cache decisions."""

from __future__ import annotations

import argparse
import fnmatch
import hashlib
import json
import os
import re
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


SCOPE_SCHEMA = "collab-validation-scope-map/v1"
PLAN_SCHEMA = "collab-validation-plan/v1"
RECEIPT_SCHEMA = "collab-validation-receipt/v1"
SAFE_ID = re.compile(r"^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$")
SECRET_KEY = re.compile(r"(?:secret|token|password|credential|api.?key)", re.IGNORECASE)


class ValidationError(ValueError):
    """Raised when validation impact or cache evidence is unsafe."""


def canonical_bytes(value: Any) -> bytes:
    return json.dumps(
        value, ensure_ascii=False, sort_keys=True, separators=(",", ":")
    ).encode("utf-8")


def object_hash(value: Any) -> str:
    return hashlib.sha256(canonical_bytes(value)).hexdigest()


def file_hash(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def read_json(path: Path) -> Any:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise ValidationError(f"cannot read JSON {path}: {error}") from error


def write_json(path: Path, value: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(value, ensure_ascii=False, indent=2, sort_keys=True) + "\n"
    descriptor, temporary = tempfile.mkstemp(prefix=f".{path.name}.", dir=path.parent)
    try:
        with os.fdopen(descriptor, "w", encoding="utf-8") as stream:
            stream.write(payload)
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temporary, path)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def require_id(value: Any, field: str) -> str:
    if not isinstance(value, str) or not SAFE_ID.fullmatch(value):
        raise ValidationError(f"{field} must be a stable safe id")
    return value


def parse_time(value: str) -> datetime:
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError as error:
        raise ValidationError(f"invalid ISO timestamp: {value}") from error
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def ensure_secret_free(value: Any, path: str = "environmentFingerprint") -> None:
    if isinstance(value, dict):
        for key, nested in value.items():
            if SECRET_KEY.search(str(key)):
                raise ValidationError(f"secret-like key is forbidden in {path}: {key}")
            ensure_secret_free(nested, f"{path}.{key}")
    elif isinstance(value, list):
        for index, nested in enumerate(value):
            ensure_secret_free(nested, f"{path}[{index}]")
    elif not isinstance(value, (str, int, float, bool, type(None))):
        raise ValidationError(f"unsupported fingerprint value at {path}")


def normalize_changed_path(path: Any) -> str:
    if not isinstance(path, str) or not path:
        raise ValidationError("changed paths must be non-empty strings")
    normalized = Path(path).as_posix().lstrip("./")
    if normalized == ".." or normalized.startswith("../"):
        raise ValidationError(f"changed path escapes workspace: {path}")
    return normalized


def load_changed_paths(file_path: Path | None, inline: list[str]) -> list[str]:
    values: list[Any] = list(inline)
    if file_path:
        payload = read_json(file_path)
        if isinstance(payload, dict):
            payload = payload.get("changedPaths")
        if not isinstance(payload, list):
            raise ValidationError("changed paths JSON must be an array or contain changedPaths")
        values.extend(payload)
    return sorted(set(normalize_changed_path(value) for value in values))


def normalize_scope(scope: Any) -> tuple[dict[str, dict[str, Any]], list[dict[str, Any]]]:
    if not isinstance(scope, dict) or scope.get("schemaVersion") != SCOPE_SCHEMA:
        raise ValidationError(f"scope schemaVersion must be {SCOPE_SCHEMA}")
    validations_raw = scope.get("validations")
    rules = scope.get("impactRules")
    if not isinstance(validations_raw, list) or not isinstance(rules, list):
        raise ValidationError("validations and impactRules must be arrays")
    validations: dict[str, dict[str, Any]] = {}
    for raw in validations_raw:
        if not isinstance(raw, dict):
            raise ValidationError("validation entries must be objects")
        validation_id = require_id(raw.get("id"), "validations.id")
        if validation_id in validations:
            raise ValidationError(f"duplicate validation id: {validation_id}")
        command = raw.get("command")
        if not isinstance(command, str) or not command:
            raise ValidationError(f"validation {validation_id} command must be non-empty")
        depends_on = raw.get("dependsOn", [])
        inputs = raw.get("inputPatterns", [])
        configs = raw.get("configPatterns", [])
        fingerprint = raw.get("environmentFingerprint", {})
        policy = raw.get("cachePolicy", {"mode": "never", "hermetic": False})
        if not all(isinstance(value, list) for value in (depends_on, inputs, configs)):
            raise ValidationError(f"validation {validation_id} patterns and dependencies must be arrays")
        if not all(isinstance(item, str) for item in depends_on + inputs + configs):
            raise ValidationError(f"validation {validation_id} patterns and dependencies must be strings")
        if not isinstance(fingerprint, dict) or not isinstance(policy, dict):
            raise ValidationError(f"validation {validation_id} fingerprint and cachePolicy must be objects")
        ensure_secret_free(fingerprint)
        mode = policy.get("mode", "never")
        hermetic = policy.get("hermetic", False)
        if mode not in {"content_addressed", "never"} or not isinstance(hermetic, bool):
            raise ValidationError(f"validation {validation_id} has invalid cache policy")
        maximum_age = policy.get("maxAgeSeconds")
        if maximum_age is not None and (not isinstance(maximum_age, int) or maximum_age < 0):
            raise ValidationError(f"validation {validation_id} maxAgeSeconds must be non-negative")
        validations[validation_id] = {
            "id": validation_id,
            "command": command,
            "dependsOn": sorted(set(depends_on)),
            "inputPatterns": sorted(set(inputs)),
            "configPatterns": sorted(set(configs)),
            "allowEmptyInputs": bool(raw.get("allowEmptyInputs", False)),
            "environmentFingerprint": fingerprint,
            "cachePolicy": {
                "mode": mode,
                "hermetic": hermetic,
                **({"maxAgeSeconds": maximum_age} if maximum_age is not None else {}),
            },
        }
    for validation in validations.values():
        unknown = sorted(set(validation["dependsOn"]) - set(validations))
        if unknown:
            raise ValidationError(f"validation {validation['id']} depends on unknown ids: {unknown}")
    normalized_rules: list[dict[str, Any]] = []
    for raw in rules:
        if not isinstance(raw, dict) or not isinstance(raw.get("pathPattern"), str):
            raise ValidationError("impact rules require pathPattern")
        validation_ids = raw.get("validationIds")
        if not isinstance(validation_ids, list):
            raise ValidationError("impact rule validationIds must be an array")
        unknown = sorted(set(validation_ids) - set(validations))
        if unknown:
            raise ValidationError(f"impact rule references unknown validations: {unknown}")
        normalized_rules.append(
            {"pathPattern": raw["pathPattern"], "validationIds": sorted(set(validation_ids))}
        )
    assert_acyclic(validations)
    return validations, normalized_rules


def assert_acyclic(validations: dict[str, dict[str, Any]]) -> None:
    state: dict[str, int] = {}

    def visit(validation_id: str, trail: list[str]) -> None:
        if state.get(validation_id) == 1:
            raise ValidationError(f"validation dependency cycle: {' -> '.join(trail + [validation_id])}")
        if state.get(validation_id) == 2:
            return
        state[validation_id] = 1
        for dependency in validations[validation_id]["dependsOn"]:
            visit(dependency, trail + [validation_id])
        state[validation_id] = 2

    for validation_id in sorted(validations):
        visit(validation_id, [])


def topological_order(validations: dict[str, dict[str, Any]]) -> list[str]:
    visited: set[str] = set()
    order: list[str] = []

    def visit(validation_id: str) -> None:
        if validation_id in visited:
            return
        for dependency in validations[validation_id]["dependsOn"]:
            visit(dependency)
        visited.add(validation_id)
        order.append(validation_id)

    for validation_id in sorted(validations):
        visit(validation_id)
    return order


def derive_impact(
    validations: dict[str, dict[str, Any]], rules: list[dict[str, Any]], changed: list[str]
) -> tuple[set[str], dict[str, list[str]], dict[str, list[str]]]:
    direct_paths: dict[str, set[str]] = {validation_id: set() for validation_id in validations}
    for path in changed:
        for rule in rules:
            if fnmatch.fnmatchcase(path, rule["pathPattern"]):
                for validation_id in rule["validationIds"]:
                    direct_paths[validation_id].add(path)
    impacted = {validation_id for validation_id, paths in direct_paths.items() if paths}
    impact_sources: dict[str, set[str]] = {validation_id: {validation_id} for validation_id in impacted}
    dependents: dict[str, set[str]] = {validation_id: set() for validation_id in validations}
    for validation_id, validation in validations.items():
        for dependency in validation["dependsOn"]:
            dependents[dependency].add(validation_id)
    queue = sorted(impacted)
    while queue:
        current = queue.pop(0)
        for dependent in sorted(dependents[current]):
            previous = set(impact_sources.get(dependent, set()))
            impact_sources.setdefault(dependent, set()).update(impact_sources[current])
            if dependent not in impacted or previous != impact_sources[dependent]:
                impacted.add(dependent)
                queue.append(dependent)
    return (
        impacted,
        {key: sorted(value) for key, value in direct_paths.items() if value},
        {key: sorted(value) for key, value in impact_sources.items()},
    )


def resolve_inputs(workspace: Path, patterns: list[str], allow_empty: bool) -> list[dict[str, str]]:
    paths: set[Path] = set()
    for pattern in patterns:
        for candidate in workspace.glob(pattern):
            resolved = candidate.resolve()
            try:
                resolved.relative_to(workspace)
            except ValueError as error:
                raise ValidationError(f"input pattern escapes workspace: {pattern}") from error
            if resolved.is_file():
                paths.add(resolved)
    if patterns and not paths and not allow_empty:
        raise ValidationError(f"input patterns resolved no files: {patterns}")
    return [
        {"path": path.relative_to(workspace).as_posix(), "sha256": file_hash(path)}
        for path in sorted(paths)
    ]


def receipt_status(
    receipt_path: Path,
    validation_id: str,
    cache_key: str,
    command: str,
    upstream_cache_keys: dict[str, str],
    maximum_age: int | None,
    now: datetime,
) -> tuple[bool, str]:
    if not receipt_path.exists():
        return False, "receipt-missing"
    try:
        receipt = read_json(receipt_path)
    except ValidationError:
        return False, "receipt-malformed"
    if not isinstance(receipt, dict) or receipt.get("schemaVersion") != RECEIPT_SCHEMA:
        return False, "receipt-schema-mismatch"
    if receipt.get("validationId") != validation_id or receipt.get("cacheKey") != cache_key:
        return False, "receipt-key-mismatch"
    if receipt.get("command") != command:
        return False, "receipt-command-mismatch"
    if receipt.get("upstreamCacheKeys") != upstream_cache_keys:
        return False, "receipt-upstream-mismatch"
    if receipt.get("result") != "passed":
        return False, "receipt-not-passing"
    completed_at = receipt.get("completedAt")
    if not isinstance(completed_at, str):
        return False, "receipt-completion-missing"
    if maximum_age is not None:
        try:
            age = (now - parse_time(completed_at)).total_seconds()
        except ValidationError:
            return False, "receipt-completion-invalid"
        if age < 0 or age > maximum_age:
            return False, "receipt-expired"
    return True, "exact-passing-receipt"


def plan(
    scope_path: Path,
    workspace: Path,
    cache_root: Path,
    changed_paths: list[str],
    output_path: Path,
    source_revision: str,
    now_text: str,
    runtime_fingerprint: dict[str, Any] | None = None,
) -> dict[str, Any]:
    workspace = workspace.resolve()
    if not workspace.is_dir():
        raise ValidationError(f"workspace is not a directory: {workspace}")
    now = parse_time(now_text)
    runtime_fingerprint = runtime_fingerprint or {}
    if not isinstance(runtime_fingerprint, dict):
        raise ValidationError("runtime fingerprint must be an object")
    ensure_secret_free(runtime_fingerprint, "runtimeFingerprint")
    scope = read_json(scope_path)
    validations, rules = normalize_scope(scope)
    impacted, direct_paths, impact_sources = derive_impact(validations, rules, changed_paths)
    keys: dict[str, str] = {}
    resolved_inputs: dict[str, list[dict[str, str]]] = {}
    for validation_id in topological_order(validations):
        validation = validations[validation_id]
        inputs = resolve_inputs(
            workspace,
            validation["inputPatterns"] + validation["configPatterns"],
            validation["allowEmptyInputs"],
        )
        resolved_inputs[validation_id] = inputs
        key_material = {
            "validationId": validation_id,
            "command": validation["command"],
            "cachePolicy": validation["cachePolicy"],
            "environmentFingerprint": validation["environmentFingerprint"],
            "runtimeFingerprint": runtime_fingerprint,
            "inputs": inputs,
            "upstreamCacheKeys": {
                dependency: keys[dependency] for dependency in validation["dependsOn"]
            },
        }
        keys[validation_id] = object_hash(key_material)

    entries: list[dict[str, Any]] = []
    for validation_id in topological_order(validations):
        if validation_id not in impacted:
            continue
        validation = validations[validation_id]
        policy = validation["cachePolicy"]
        receipt_path = cache_root / validation_id / f"{keys[validation_id]}.json"
        if policy["mode"] == "never":
            reuse, reason = False, "policy-never"
        elif not policy["hermetic"]:
            reuse, reason = False, "non-hermetic"
        else:
            upstream_cache_keys = {
                dependency: keys[dependency] for dependency in validation["dependsOn"]
            }
            reuse, reason = receipt_status(
                receipt_path,
                validation_id,
                keys[validation_id],
                validation["command"],
                upstream_cache_keys,
                policy.get("maxAgeSeconds"),
                now,
            )
        entries.append(
            {
                "validationId": validation_id,
                "command": validation["command"],
                "action": "reuse" if reuse else "execute",
                "reason": reason,
                "cacheKey": keys[validation_id],
                "receiptPath": str(receipt_path.resolve()),
                "directChangedPaths": direct_paths.get(validation_id, []),
                "impactSourceValidationIds": impact_sources.get(validation_id, []),
                "dependsOn": validation["dependsOn"],
                "upstreamCacheKeys": {
                    dependency: keys[dependency] for dependency in validation["dependsOn"]
                },
                "resolvedInputs": resolved_inputs[validation_id],
                "cachePolicy": policy,
            }
        )
    result: dict[str, Any] = {
        "schemaVersion": PLAN_SCHEMA,
        "sourceRevision": source_revision,
        "plannedAt": now.isoformat().replace("+00:00", "Z"),
        "scopeMapHash": object_hash(scope),
        "runtimeFingerprint": runtime_fingerprint,
        "changedPaths": changed_paths,
        "impactGraph": {
            "direct": direct_paths,
            "propagatedFrom": impact_sources,
            "dependencyEdges": [
                {"from": dependency, "to": validation_id}
                for validation_id in sorted(validations)
                for dependency in validations[validation_id]["dependsOn"]
            ],
        },
        "entries": entries,
        "summary": {
            "impacted": len(entries),
            "reuse": sum(entry["action"] == "reuse" for entry in entries),
            "execute": sum(entry["action"] == "execute" for entry in entries),
            "notImpacted": len(validations) - len(entries),
        },
        "sessionProjection": "unavailable:not-discovered",
    }
    result["planHash"] = object_hash(result)
    write_json(output_path, result)
    return result


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--scope-map", type=Path, required=True)
    parser.add_argument("--workspace-root", type=Path, required=True)
    parser.add_argument("--cache-root", type=Path, required=True)
    parser.add_argument("--changed-paths", type=Path)
    parser.add_argument("--changed-path", action="append", default=[])
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--source-revision", default="unknown")
    parser.add_argument("--runtime-fingerprint", type=Path)
    parser.add_argument(
        "--now",
        default=datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        help="ISO timestamp; injectable for deterministic tests",
    )
    args = parser.parse_args()
    try:
        changed = load_changed_paths(args.changed_paths, args.changed_path)
        runtime_fingerprint = (
            read_json(args.runtime_fingerprint.resolve()) if args.runtime_fingerprint else {}
        )
        result = plan(
            args.scope_map.resolve(),
            args.workspace_root.resolve(),
            args.cache_root.resolve(),
            changed,
            args.output.resolve(),
            args.source_revision,
            args.now,
            runtime_fingerprint,
        )
    except ValidationError as error:
        parser.error(str(error))
    print(json.dumps(result["summary"], ensure_ascii=False, indent=2, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
