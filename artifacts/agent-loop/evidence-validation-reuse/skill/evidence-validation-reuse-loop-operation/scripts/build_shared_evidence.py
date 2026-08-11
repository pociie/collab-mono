#!/usr/bin/env python3
"""Build a content-addressed evidence baseline, role views, and run delta."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import tempfile
from pathlib import Path
from typing import Any


SOURCE_SCHEMA = "collab-evidence-source/v1"
SNAPSHOT_SCHEMA = "collab-evidence-snapshot/v1"
INDEX_SCHEMA = "collab-evidence-index/v1"
DECISION_SCHEMA = "collab-decision-registry/v1"
VIEW_SCHEMA = "collab-evidence-view/v1"
DELTA_SCHEMA = "collab-evidence-delta/v1"
SCOPE_SCHEMA = "collab-validation-scope-map/v1"
SAFE_ID = re.compile(r"^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$")


class EvidenceError(ValueError):
    """Raised when an evidence source contract is unsafe or inconsistent."""


def canonical_bytes(value: Any) -> bytes:
    return json.dumps(
        value, ensure_ascii=False, sort_keys=True, separators=(",", ":")
    ).encode("utf-8")


def content_hash(value: Any) -> str:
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
        raise EvidenceError(f"cannot read JSON {path}: {error}") from error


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
        raise EvidenceError(f"{field} must be a stable safe id")
    return value


def unique_by_id(items: Any, field: str) -> dict[str, dict[str, Any]]:
    if not isinstance(items, list):
        raise EvidenceError(f"{field} must be an array")
    result: dict[str, dict[str, Any]] = {}
    for item in items:
        if not isinstance(item, dict):
            raise EvidenceError(f"{field} entries must be objects")
        item_id = require_id(item.get("id"), f"{field}.id")
        if item_id in result:
            raise EvidenceError(f"duplicate {field} id: {item_id}")
        result[item_id] = item
    return result


def contained_file(workspace: Path, relative: Any, field: str) -> tuple[Path, str]:
    if not isinstance(relative, str) or not relative:
        raise EvidenceError(f"{field} must be a non-empty relative path")
    candidate = (workspace / relative).resolve()
    try:
        normalized = candidate.relative_to(workspace).as_posix()
    except ValueError as error:
        raise EvidenceError(f"{field} escapes workspace root: {relative}") from error
    if not candidate.is_file():
        raise EvidenceError(f"{field} is not a file: {relative}")
    return candidate, normalized


def assert_not_runtime_memory_target(output_root: Path) -> None:
    parts = output_root.resolve().parts
    for index, part in enumerate(parts[:-1]):
        if part == ".collab" and parts[index + 1] in {"memory", "session"}:
            target = parts[index + 1]
            raise EvidenceError(
                f"direct .collab/{target} writes are disabled; use a portable artifact root and resolved runtime adapter"
            )


def normalized_entry(source: dict[str, Any], workspace: Path) -> dict[str, Any]:
    source_id = require_id(source.get("id"), "sources.id")
    path, relative = contained_file(workspace, source.get("path"), f"sources[{source_id}].path")
    kind = source.get("kind", "source")
    if not isinstance(kind, str) or not kind:
        raise EvidenceError(f"source {source_id} kind must be a non-empty string")
    owner = source.get("owner")
    if owner is not None:
        require_id(owner, f"sources[{source_id}].owner")
    tags = source.get("tags", [])
    if not isinstance(tags, list) or any(not isinstance(tag, str) for tag in tags):
        raise EvidenceError(f"source {source_id} tags must be strings")
    return {
        "id": source_id,
        "path": relative,
        "kind": kind,
        "owner": owner,
        "shared": bool(source.get("shared", False)),
        "tags": sorted(set(tags)),
        "byteSize": path.stat().st_size,
        "sha256": file_hash(path),
    }


def normalize_decision(
    decision: dict[str, Any], evidence_ids: set[str]
) -> dict[str, Any]:
    decision_id = require_id(decision.get("id"), "decisions.id")
    evidence = decision.get("evidenceIds", [])
    if not isinstance(evidence, list):
        raise EvidenceError(f"decision {decision_id} evidenceIds must be an array")
    unknown = sorted(set(evidence) - evidence_ids)
    if unknown:
        raise EvidenceError(f"decision {decision_id} references unknown evidence: {unknown}")
    for evidence_id in evidence:
        require_id(evidence_id, f"decision {decision_id} evidenceIds")
    status = decision.get("status", "accepted")
    summary = decision.get("summary", "")
    revision = decision.get("revision", "")
    if not all(isinstance(value, str) for value in (status, summary, revision)):
        raise EvidenceError(f"decision {decision_id} status, summary, and revision must be strings")
    return {
        "id": decision_id,
        "revision": revision,
        "status": status,
        "summary": summary,
        "evidenceIds": sorted(set(evidence)),
    }


def make_snapshot(config: dict[str, Any], workspace: Path) -> dict[str, Any]:
    sources = unique_by_id(config.get("sources"), "sources")
    entries = [normalized_entry(sources[source_id], workspace) for source_id in sorted(sources)]
    decisions_by_id = unique_by_id(config.get("decisions", []), "decisions")
    decisions = [
        normalize_decision(decisions_by_id[decision_id], set(sources))
        for decision_id in sorted(decisions_by_id)
    ]
    snapshot: dict[str, Any] = {
        "schemaVersion": SNAPSHOT_SCHEMA,
        "sourceRevision": str(config.get("sourceRevision", "unknown")),
        "planRevision": str(config.get("planRevision", "unknown")),
        "evidence": entries,
        "decisions": decisions,
    }
    snapshot["snapshotHash"] = content_hash(snapshot)
    return snapshot


def make_index(snapshot: dict[str, Any]) -> dict[str, Any]:
    by_id = {
        item["id"]: {
            "path": item["path"],
            "kind": item["kind"],
            "owner": item["owner"],
            "shared": item["shared"],
            "sha256": item["sha256"],
        }
        for item in snapshot["evidence"]
    }
    return {
        "schemaVersion": INDEX_SCHEMA,
        "snapshotHash": snapshot["snapshotHash"],
        "evidenceById": by_id,
    }


def make_registry(snapshot: dict[str, Any]) -> dict[str, Any]:
    return {
        "schemaVersion": DECISION_SCHEMA,
        "snapshotHash": snapshot["snapshotHash"],
        "decisions": snapshot["decisions"],
    }


def make_views(config: dict[str, Any], snapshot: dict[str, Any]) -> dict[str, dict[str, Any]]:
    roles = unique_by_id(config.get("roles", []), "roles")
    evidence = {item["id"]: item for item in snapshot["evidence"]}
    decisions = {item["id"]: item for item in snapshot["decisions"]}
    shared_ids = {item["id"] for item in snapshot["evidence"] if item["shared"]}
    views: dict[str, dict[str, Any]] = {}
    for role_id in sorted(roles):
        role = roles[role_id]
        selected_evidence = role.get("evidenceIds", [])
        selected_decisions = role.get("decisionIds", [])
        if not isinstance(selected_evidence, list) or not isinstance(selected_decisions, list):
            raise EvidenceError(f"role {role_id} evidenceIds and decisionIds must be arrays")
        unknown_evidence = sorted(set(selected_evidence) - set(evidence))
        unknown_decisions = sorted(set(selected_decisions) - set(decisions))
        if unknown_evidence or unknown_decisions:
            raise EvidenceError(
                f"role {role_id} references unknown ids: evidence={unknown_evidence}, decisions={unknown_decisions}"
            )
        visible = shared_ids | set(selected_evidence)
        view: dict[str, Any] = {
            "schemaVersion": VIEW_SCHEMA,
            "roleId": role_id,
            "snapshotHash": snapshot["snapshotHash"],
            "sourceRevision": snapshot["sourceRevision"],
            "evidence": [evidence[item_id] for item_id in sorted(visible)],
            "decisions": [decisions[item_id] for item_id in sorted(set(selected_decisions))],
        }
        view["viewHash"] = content_hash(view)
        views[role_id] = view
    return views


def make_delta(previous: dict[str, Any] | None, current: dict[str, Any]) -> dict[str, Any]:
    previous_items = {item["id"]: item for item in (previous or {}).get("evidence", [])}
    current_items = {item["id"]: item for item in current["evidence"]}
    previous_ids = set(previous_items)
    current_ids = set(current_items)
    common = previous_ids & current_ids
    return {
        "schemaVersion": DELTA_SCHEMA,
        "baseSnapshotHash": (previous or {}).get("snapshotHash"),
        "currentSnapshotHash": current["snapshotHash"],
        "added": sorted(current_ids - previous_ids),
        "changed": sorted(
            item_id for item_id in common if previous_items[item_id] != current_items[item_id]
        ),
        "removed": sorted(previous_ids - current_ids),
        "unchanged": sorted(
            item_id for item_id in common if previous_items[item_id] == current_items[item_id]
        ),
    }


def verify_snapshot(snapshot: Any) -> dict[str, Any]:
    if not isinstance(snapshot, dict) or snapshot.get("schemaVersion") != SNAPSHOT_SCHEMA:
        raise EvidenceError(f"previous snapshot schemaVersion must be {SNAPSHOT_SCHEMA}")
    claimed_hash = snapshot.get("snapshotHash")
    material = {key: value for key, value in snapshot.items() if key != "snapshotHash"}
    if not isinstance(claimed_hash, str) or content_hash(material) != claimed_hash:
        raise EvidenceError("previous snapshot hash does not match its content")
    if not isinstance(snapshot.get("evidence"), list):
        raise EvidenceError("previous snapshot evidence must be an array")
    return snapshot


def build(
    config_path: Path,
    output_root: Path,
    run_id: str,
    previous_path: Path | None,
    source_revision: str | None = None,
) -> dict[str, Any]:
    require_id(run_id, "run-id")
    assert_not_runtime_memory_target(output_root)
    config = read_json(config_path)
    if not isinstance(config, dict) or config.get("schemaVersion") != SOURCE_SCHEMA:
        raise EvidenceError(f"config schemaVersion must be {SOURCE_SCHEMA}")
    workspace_raw = config.get("workspaceRoot")
    if not isinstance(workspace_raw, str) or not workspace_raw:
        raise EvidenceError("workspaceRoot must be a non-empty path")
    workspace = (config_path.parent / workspace_raw).resolve()
    if not workspace.is_dir():
        raise EvidenceError(f"workspaceRoot is not a directory: {workspace}")

    if source_revision is not None:
        config = {**config, "sourceRevision": source_revision}
    snapshot = make_snapshot(config, workspace)
    previous = verify_snapshot(read_json(previous_path)) if previous_path else None
    scope_map_path = config.get("validationScopeMapPath")
    if scope_map_path is not None:
        scope_file, _ = contained_file(workspace, scope_map_path, "validationScopeMapPath")
        scope_map = read_json(scope_file)
    else:
        scope_map = config.get(
            "validationScopeMap",
            {"schemaVersion": SCOPE_SCHEMA, "validations": [], "impactRules": []},
        )
    if not isinstance(scope_map, dict) or scope_map.get("schemaVersion") != SCOPE_SCHEMA:
        raise EvidenceError(f"validationScopeMap schemaVersion must be {SCOPE_SCHEMA}")

    shared = output_root / "_shared"
    write_json(shared / "evidence-snapshot.json", snapshot)
    write_json(shared / "evidence-index.json", make_index(snapshot))
    write_json(shared / "decision-registry.json", make_registry(snapshot))
    write_json(shared / "validation-scope-map.json", scope_map)
    views = make_views(config, snapshot)
    for role_id, view in views.items():
        write_json(shared / "evidence-views" / f"{role_id}.json", view)
    delta = make_delta(previous, snapshot)
    write_json(output_root / run_id / "01-evidence-delta.json", delta)
    return {
        "snapshotHash": snapshot["snapshotHash"],
        "evidenceCount": len(snapshot["evidence"]),
        "roleViewCount": len(views),
        "delta": delta,
        "sessionProjection": "unavailable:not-discovered",
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", type=Path, required=True)
    parser.add_argument("--output-root", type=Path, required=True)
    parser.add_argument("--run-id", required=True)
    parser.add_argument("--previous-snapshot", type=Path)
    parser.add_argument("--source-revision")
    args = parser.parse_args()
    try:
        result = build(
            args.config.resolve(),
            args.output_root.resolve(),
            args.run_id,
            args.previous_snapshot.resolve() if args.previous_snapshot else None,
            args.source_revision,
        )
    except EvidenceError as error:
        parser.error(str(error))
    print(json.dumps(result, ensure_ascii=False, indent=2, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
