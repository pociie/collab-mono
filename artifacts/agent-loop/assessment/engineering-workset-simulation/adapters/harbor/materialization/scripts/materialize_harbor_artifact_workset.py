#!/usr/bin/env python3
"""Materialize a deterministic Harbor-adapter workset with an Artifact projection."""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
from pathlib import Path
from typing import Any


KIND = "harbor-artifact-workset-materialization-request/v1"
MANIFEST_KIND = "harbor-artifact-workset-manifest/v1"
PROJECTION_MARKER = "# collab-artifact-projection/v1"
REQUIRED_TASK_FILES = ("instruction.md", "task.toml", "environment/Dockerfile")


def canonical_json(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n"


def sha256_bytes(value: bytes) -> str:
    return hashlib.sha256(value).hexdigest()


def file_digest(path: Path) -> str:
    return sha256_bytes(path.read_bytes())


def tree_digest(root: Path, excluded: set[str] | None = None) -> str:
    excluded = excluded or set()
    rows: list[dict[str, str]] = []
    for path in sorted(candidate for candidate in root.rglob("*") if candidate.is_file()):
        relative = path.relative_to(root).as_posix()
        if relative in excluded or any(part == ".git" for part in path.relative_to(root).parts):
            continue
        rows.append({"ref": relative, "digest": file_digest(path)})
    return sha256_bytes(canonical_json(rows).encode("utf-8"))


def load_request(path: Path) -> dict[str, Any]:
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, dict):
        raise ValueError("request_root_must_be_object")
    required = {
        "kind", "requestId", "sourceWorksetRef", "outputWorksetRef",
        "sourceRevision", "licenseQualificationRef", "taskIds", "projectionRefs",
    }
    if set(value) != required:
        raise ValueError("request_fields_mismatch")
    if value["kind"] != KIND:
        raise ValueError("request_kind_mismatch")
    if not isinstance(value["taskIds"], list) or not value["taskIds"]:
        raise ValueError("task_ids_required")
    if len(value["taskIds"]) != len(set(value["taskIds"])):
        raise ValueError("duplicate_task_id")
    if not isinstance(value["projectionRefs"], list) or not value["projectionRefs"]:
        raise ValueError("projection_refs_required")
    if len(value["projectionRefs"]) != len(set(value["projectionRefs"])):
        raise ValueError("duplicate_projection_ref")
    return value


def resolve_inside(repo: Path, ref: str, allowed_root: Path, finding: str) -> Path:
    candidate = (repo / ref).resolve()
    try:
        candidate.relative_to(allowed_root.resolve())
    except ValueError as error:
        raise ValueError(finding) from error
    return candidate


def validate_request(repo: Path, request: dict[str, Any]) -> tuple[Path, Path, list[tuple[str, Path]]]:
    source = resolve_inside(repo, request["sourceWorksetRef"], repo, "source_ref_escapes_repository")
    output = resolve_inside(repo, request["outputWorksetRef"], repo / ".collab/memory", "output_ref_not_runtime_private")
    if not source.is_dir():
        raise ValueError("source_workset_missing")
    if output.exists():
        raise ValueError("output_already_exists")

    projections: list[tuple[str, Path]] = []
    for ref in sorted(request["projectionRefs"]):
        artifact = resolve_inside(repo, ref, repo / "artifacts", "projection_ref_not_artifact")
        if not artifact.is_file():
            raise ValueError(f"projection_file_missing:{ref}")
        projections.append((ref, artifact))

    for task_id in sorted(request["taskIds"]):
        if not isinstance(task_id, str) or Path(task_id).name != task_id:
            raise ValueError("invalid_task_id")
        task = source / task_id
        if not task.is_dir():
            raise ValueError(f"task_missing:{task_id}")
        for required in REQUIRED_TASK_FILES:
            if not (task / required).is_file():
                raise ValueError(f"task_file_missing:{task_id}:{required}")
        dockerfile = (task / "environment/Dockerfile").read_text(encoding="utf-8")
        if PROJECTION_MARKER in dockerfile:
            raise ValueError(f"projection_marker_already_present:{task_id}")
    return source, output, projections


def materialize(repo: Path, request: dict[str, Any]) -> dict[str, Any]:
    source, output, projections = validate_request(repo, request)
    projection_rows = [
        {"sourceRef": ref, "digest": file_digest(path)}
        for ref, path in projections
    ]
    projection_digest = sha256_bytes(canonical_json(projection_rows).encode("utf-8"))
    task_rows: list[dict[str, str]] = []

    try:
        output.mkdir(parents=True)
        for task_id in sorted(request["taskIds"]):
            source_task = source / task_id
            output_task = output / task_id
            shutil.copytree(source_task, output_task)
            projection_root = output_task / "environment/collab-artifacts"
            for ref, artifact in projections:
                target = projection_root / ref
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(artifact, target)
            projection_manifest = {
                "kind": "artifact-projection-manifest/v1",
                "authorityEffect": "none",
                "acceptedAsEvidence": False,
                "projectionDigest": projection_digest,
                "members": projection_rows,
            }
            (projection_root / "projection-manifest.json").write_text(
                json.dumps(projection_manifest, ensure_ascii=False, sort_keys=True, indent=2) + "\n",
                encoding="utf-8",
            )
            dockerfile_path = output_task / "environment/Dockerfile"
            dockerfile = dockerfile_path.read_text(encoding="utf-8")
            dockerfile_path.write_text(
                dockerfile.rstrip() + f"\n\n{PROJECTION_MARKER}\nCOPY collab-artifacts /opt/collab-artifacts\n",
                encoding="utf-8",
            )
            task_rows.append({
                "taskId": task_id,
                "sourceDigest": tree_digest(source_task),
                "derivedDigest": tree_digest(output_task),
            })

        manifest: dict[str, Any] = {
            "kind": MANIFEST_KIND,
            "schemaVersion": 1,
            "authorityEffect": "none",
            "acceptedAsEvidence": False,
            "requestId": request["requestId"],
            "sourceWorksetRef": request["sourceWorksetRef"],
            "sourceRevision": request["sourceRevision"],
            "sourceWorksetDigest": tree_digest(source),
            "licenseQualificationRef": request["licenseQualificationRef"],
            "outputWorksetRef": request["outputWorksetRef"],
            "projectionDigest": projection_digest,
            "projectionMembers": projection_rows,
            "tasks": task_rows,
            "derivedWorksetDigest": "",
            "protectedConstraints": [
                "blind_and_aware_arms_use_the_same_derived_workset_digest",
                "benchmark_reward_does_not_prove_artifact_reuse",
                "projection_grants_no_authority_acceptance_or_effect",
                "runtime_private_content_is_not_projected",
            ],
        }
        manifest["derivedWorksetDigest"] = tree_digest(output)
        (output / "artifact-workset-manifest.json").write_text(
            json.dumps(manifest, ensure_ascii=False, sort_keys=True, indent=2) + "\n",
            encoding="utf-8",
        )
        return manifest
    except Exception:
        if output.exists():
            shutil.rmtree(output)
        raise


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("request")
    parser.add_argument("--repo-root", default=".")
    args = parser.parse_args()
    repo = Path(args.repo_root).resolve()
    request_path = Path(args.request)
    if not request_path.is_absolute():
        request_path = repo / request_path
    try:
        manifest = materialize(repo, load_request(request_path))
    except (OSError, ValueError, json.JSONDecodeError) as error:
        print(json.dumps({"valid": False, "finding": str(error), "authorityEffect": "none"}, indent=2))
        return 1
    print(json.dumps(manifest, ensure_ascii=False, sort_keys=True, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
