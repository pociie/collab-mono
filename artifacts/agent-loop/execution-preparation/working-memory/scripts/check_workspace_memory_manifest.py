#!/usr/bin/env python3
"""Validate a provider-neutral workspace-memory manifest without side effects."""

from __future__ import annotations

import argparse
import json
import re
import sys
from collections import defaultdict
from dataclasses import asdict, dataclass
from pathlib import Path, PurePosixPath
from typing import Any, Dict, Iterable, List, Sequence, Tuple


KIND = "workspace-memory-manifest/v1"
COLLECTOR_VERSION = "workspace-memory-collector/v1"
SHA40 = re.compile(r"^[0-9a-f]{40}$")
SHA64 = re.compile(r"^[0-9a-f]{64}$")
CAPTURE_ID = re.compile(r"^[a-z0-9][a-z0-9._-]{2,127}$")
SOURCE_ID = re.compile(r"^worktree-[0-9]{3,}$")
FINDING_CODE = re.compile(r"^[a-z0-9._-]+$")

ALLOWED_SENSITIVITY = {
    "sensitive_marker",
    "restricted_secret_candidate",
    "raw_transcript_candidate",
    "private_reasoning_candidate",
}
FORBIDDEN_CONTENT_KEYS = {
    "content",
    "fileContent",
    "rawOutput",
    "secretValue",
    "transcript",
    "privateReasoning",
    "chainOfThought",
}


@dataclass(frozen=True)
class Finding:
    severity: str
    code: str
    message: str


def _finding(findings: List[Finding], severity: str, code: str, message: str) -> None:
    findings.append(Finding(severity, code, message))


def safe_relative_path(value: Any) -> bool:
    if not isinstance(value, str) or not value or "\\" in value or "\x00" in value:
        return False
    candidate = PurePosixPath(value)
    return not candidate.is_absolute() and all(part not in ("", ".", "..") for part in candidate.parts)


def _walk_forbidden_keys(value: Any, path: str = "$") -> Iterable[str]:
    if isinstance(value, dict):
        for key, child in value.items():
            child_path = "%s.%s" % (path, key)
            if key in FORBIDDEN_CONTENT_KEYS:
                yield child_path
            yield from _walk_forbidden_keys(child, child_path)
    elif isinstance(value, list):
        for index, child in enumerate(value):
            yield from _walk_forbidden_keys(child, "%s[%d]" % (path, index))


def _require_keys(
    value: Any,
    required: Sequence[str],
    allowed: Sequence[str],
    location: str,
    findings: List[Finding],
) -> bool:
    if not isinstance(value, dict):
        _finding(findings, "error", "invalid_object", "%s must be an object" % location)
        return False
    for key in required:
        if key not in value:
            _finding(findings, "error", "missing_field", "%s.%s is required" % (location, key))
    extras = sorted(set(value) - set(allowed))
    if extras:
        _finding(findings, "error", "unknown_field", "%s contains unknown fields: %s" % (location, ", ".join(extras)))
    return True


def _validate_capture(capture: Any, findings: List[Finding]) -> None:
    required = ["captureId", "capturedAt", "collectorVersion", "mode", "materializationState", "destinationClass"]
    allowed = required + ["destinationRelativePath"]
    if not _require_keys(capture, required, allowed, "capture", findings):
        return
    capture_id = capture.get("captureId")
    if not isinstance(capture_id, str) or not CAPTURE_ID.fullmatch(capture_id):
        _finding(findings, "error", "invalid_capture_id", "capture.captureId must be a bounded lowercase identifier")
    if capture.get("collectorVersion") != COLLECTOR_VERSION:
        _finding(findings, "error", "invalid_collector_version", "capture.collectorVersion must be %s" % COLLECTOR_VERSION)
    mode = capture.get("mode")
    state = capture.get("materializationState")
    destination_class = capture.get("destinationClass")
    if mode not in ("metadata_only", "materialize"):
        _finding(findings, "error", "invalid_mode", "capture.mode is invalid")
    if state not in ("metadata_only", "materialized", "blocked_sensitive", "failed"):
        _finding(findings, "error", "invalid_materialization_state", "capture.materializationState is invalid")
    if mode == "metadata_only" and (state != "metadata_only" or destination_class != "none"):
        _finding(findings, "error", "metadata_mode_effect", "metadata_only mode must have metadata_only state and destinationClass none")
    if mode == "materialize":
        if destination_class != "local_ignored_archive":
            _finding(findings, "error", "invalid_archive_class", "materialize mode requires local_ignored_archive")
        destination = capture.get("destinationRelativePath")
        expected_prefix = ".collab/archive/worktree-memory/%s" % capture_id
        if not safe_relative_path(destination) or not str(destination).startswith(expected_prefix):
            _finding(findings, "error", "unsafe_archive_destination", "materialize destination must be inside the capture's ignored archive namespace")
        if str(destination).startswith(".collab/memory"):
            _finding(findings, "error", "active_root_destination", "archive destination cannot be inside .collab/memory")


def _validate_file(file_record: Any, location: str, mode: str, findings: List[Finding]) -> Tuple[str, str, int, List[str]]:
    required = ["relativePath", "sha256", "sizeBytes", "mediaKind", "stability", "sensitivityFindings", "materialization"]
    if not _require_keys(file_record, required, required, location, findings):
        return "", "", 0, []
    relative_path = file_record.get("relativePath")
    digest = file_record.get("sha256")
    size = file_record.get("sizeBytes")
    sensitivity = file_record.get("sensitivityFindings")
    if not safe_relative_path(relative_path):
        _finding(findings, "error", "unsafe_relative_path", "%s.relativePath is unsafe" % location)
    if not isinstance(digest, str) or not SHA64.fullmatch(digest):
        _finding(findings, "error", "invalid_sha256", "%s.sha256 must be lowercase SHA-256" % location)
    if not isinstance(size, int) or isinstance(size, bool) or size < 0:
        _finding(findings, "error", "invalid_size", "%s.sizeBytes must be a non-negative integer" % location)
        size = 0
    if file_record.get("mediaKind") not in ("json", "markdown", "text", "binary", "database"):
        _finding(findings, "error", "invalid_media_kind", "%s.mediaKind is invalid" % location)
    if file_record.get("stability") not in ("stable", "volatile", "unreadable"):
        _finding(findings, "error", "invalid_stability", "%s.stability is invalid" % location)
    if not isinstance(sensitivity, list) or any(item not in ALLOWED_SENSITIVITY for item in sensitivity) or len(sensitivity) != len(set(sensitivity or [])):
        _finding(findings, "error", "invalid_sensitivity", "%s.sensitivityFindings is invalid" % location)
        sensitivity = []
    materialization = file_record.get("materialization")
    if not _require_keys(materialization, ["status"], ["status", "destinationRelativePath", "copiedSha256"], "%s.materialization" % location, findings):
        materialization = {}
    status = materialization.get("status")
    if status not in ("not_requested", "copied", "blocked", "failed"):
        _finding(findings, "error", "invalid_materialization_status", "%s.materialization.status is invalid" % location)
    if mode == "metadata_only" and status != "not_requested":
        _finding(findings, "error", "metadata_file_effect", "%s must not record copied bytes in metadata_only mode" % location)
    if status == "copied":
        destination = materialization.get("destinationRelativePath")
        copied_digest = materialization.get("copiedSha256")
        if not safe_relative_path(destination) or "/sources/" not in "/%s" % destination or "/memory/" not in "/%s" % destination:
            _finding(findings, "error", "unsafe_materialized_path", "%s copied destination must preserve source and memory namespaces" % location)
        if copied_digest != digest:
            _finding(findings, "error", "copy_digest_mismatch", "%s copied digest must equal observed digest" % location)
        if "restricted_secret_candidate" in sensitivity:
            _finding(findings, "error", "restricted_content_copied", "%s copied a restricted candidate" % location)
    return str(relative_path or ""), str(digest or ""), int(size), list(sensitivity or [])


def validate_manifest(manifest: Any) -> List[Finding]:
    findings: List[Finding] = []
    root_required = ["kind", "capture", "repository", "sources", "collisions", "findings", "summary"]
    if not _require_keys(manifest, root_required, root_required, "$", findings):
        return findings
    if manifest.get("kind") != KIND:
        _finding(findings, "error", "invalid_kind", "kind must be %s" % KIND)
    forbidden = list(_walk_forbidden_keys(manifest))
    for location in forbidden:
        _finding(findings, "error", "raw_content_field", "%s is forbidden in a metadata manifest" % location)
    _validate_capture(manifest.get("capture"), findings)
    capture = manifest.get("capture") if isinstance(manifest.get("capture"), dict) else {}
    mode = capture.get("mode", "metadata_only")

    repository = manifest.get("repository")
    if _require_keys(repository, ["repositoryId", "taskRootHead"], ["repositoryId", "taskRootHead"], "repository", findings):
        if not isinstance(repository.get("repositoryId"), str) or not repository.get("repositoryId"):
            _finding(findings, "error", "invalid_repository_id", "repository.repositoryId is required")
        if not isinstance(repository.get("taskRootHead"), str) or not SHA40.fullmatch(repository.get("taskRootHead", "")):
            _finding(findings, "error", "invalid_task_root_head", "repository.taskRootHead must be a full Git SHA")

    sources = manifest.get("sources")
    if not isinstance(sources, list):
        _finding(findings, "error", "invalid_sources", "sources must be an array")
        sources = []
    source_ids = set()
    occurrences: Dict[str, List[Tuple[str, str]]] = defaultdict(list)
    file_count = byte_count = memory_root_count = stable_count = volatile_count = 0
    sensitive_count = restricted_count = 0
    for source_index, source in enumerate(sources):
        location = "sources[%d]" % source_index
        if not _require_keys(source, ["sourceId", "worktree", "memory"], ["sourceId", "worktree", "memory"], location, findings):
            continue
        source_id = source.get("sourceId")
        if not isinstance(source_id, str) or not SOURCE_ID.fullmatch(source_id):
            _finding(findings, "error", "invalid_source_id", "%s.sourceId is invalid" % location)
        elif source_id in source_ids:
            _finding(findings, "error", "duplicate_source_id", "%s is duplicated" % source_id)
        source_ids.add(source_id)
        worktree = source.get("worktree")
        if _require_keys(worktree, ["pathClass", "head", "branch", "isTaskRoot"], ["pathClass", "pathRef", "head", "branch", "isTaskRoot"], "%s.worktree" % location, findings):
            if worktree.get("pathClass") not in ("task_root", "repository_checkout", "external_worktree"):
                _finding(findings, "error", "invalid_path_class", "%s.worktree.pathClass is invalid" % location)
            if not isinstance(worktree.get("head"), str) or not SHA40.fullmatch(worktree.get("head", "")):
                _finding(findings, "error", "invalid_source_head", "%s.worktree.head must be a full Git SHA" % location)
            if worktree.get("branch") is not None and not isinstance(worktree.get("branch"), str):
                _finding(findings, "error", "invalid_branch", "%s.worktree.branch must be string or null" % location)
            if not isinstance(worktree.get("isTaskRoot"), bool):
                _finding(findings, "error", "invalid_task_root_flag", "%s.worktree.isTaskRoot must be boolean" % location)
        memory = source.get("memory")
        if not _require_keys(memory, ["present", "rootClass", "files"], ["present", "rootClass", "files"], "%s.memory" % location, findings):
            continue
        if memory.get("rootClass") != "canonical_active":
            _finding(findings, "error", "alternate_memory_root", "%s.memory.rootClass must be canonical_active" % location)
        if not isinstance(memory.get("present"), bool):
            _finding(findings, "error", "invalid_memory_presence", "%s.memory.present must be boolean" % location)
        files = memory.get("files")
        if not isinstance(files, list):
            _finding(findings, "error", "invalid_files", "%s.memory.files must be an array" % location)
            files = []
        if memory.get("present"):
            memory_root_count += 1
        elif files:
            _finding(findings, "error", "files_without_root", "%s has files while memory.present is false" % location)
        local_paths = set()
        for file_index, file_record in enumerate(files):
            file_location = "%s.memory.files[%d]" % (location, file_index)
            relative_path, digest, size, sensitivity = _validate_file(file_record, file_location, mode, findings)
            if relative_path in local_paths:
                _finding(findings, "error", "duplicate_source_path", "%s repeats %s" % (source_id, relative_path))
            local_paths.add(relative_path)
            occurrences[relative_path].append((str(source_id), digest))
            file_count += 1
            byte_count += size
            if file_record.get("stability") == "stable":
                stable_count += 1
            if file_record.get("stability") == "volatile":
                volatile_count += 1
            if sensitivity:
                sensitive_count += 1
            if "restricted_secret_candidate" in sensitivity:
                restricted_count += 1

    expected_collisions = {}
    for relative_path, variants in occurrences.items():
        if len(variants) > 1:
            expected_collisions[relative_path] = {
                "classification": "duplicate_digest" if len({digest for _, digest in variants}) == 1 else "divergent_digest",
                "variants": sorted(variants),
            }
    collisions = manifest.get("collisions")
    if not isinstance(collisions, list):
        _finding(findings, "error", "invalid_collisions", "collisions must be an array")
        collisions = []
    observed_collision_paths = set()
    divergent_count = 0
    for index, collision in enumerate(collisions):
        location = "collisions[%d]" % index
        if not _require_keys(collision, ["relativePath", "classification", "variants"], ["relativePath", "classification", "variants"], location, findings):
            continue
        relative_path = collision.get("relativePath")
        if not safe_relative_path(relative_path):
            _finding(findings, "error", "unsafe_collision_path", "%s.relativePath is unsafe" % location)
        if relative_path in observed_collision_paths:
            _finding(findings, "error", "duplicate_collision", "%s appears more than once" % relative_path)
        observed_collision_paths.add(relative_path)
        expected = expected_collisions.get(relative_path)
        if expected is None:
            _finding(findings, "error", "spurious_collision", "%s is not a multi-source path" % relative_path)
            continue
        if collision.get("classification") != expected["classification"]:
            _finding(findings, "error", "collision_class_mismatch", "%s classification does not match digests" % relative_path)
        if collision.get("classification") == "divergent_digest":
            divergent_count += 1
        variants = collision.get("variants")
        observed_variants = []
        if not isinstance(variants, list):
            _finding(findings, "error", "invalid_variants", "%s.variants must be an array" % location)
        else:
            for variant_index, variant in enumerate(variants):
                variant_location = "%s.variants[%d]" % (location, variant_index)
                if _require_keys(variant, ["sourceId", "sha256"], ["sourceId", "sha256"], variant_location, findings):
                    observed_variants.append((str(variant.get("sourceId")), str(variant.get("sha256"))))
            if sorted(observed_variants) != expected["variants"]:
                _finding(findings, "error", "collision_variants_mismatch", "%s variants do not match source files" % relative_path)
    missing_collisions = sorted(set(expected_collisions) - observed_collision_paths)
    for relative_path in missing_collisions:
        _finding(findings, "error", "missing_collision", "%s is missing from collisions" % relative_path)

    report_findings = manifest.get("findings")
    if not isinstance(report_findings, list):
        _finding(findings, "error", "invalid_report_findings", "findings must be an array")
    else:
        for index, item in enumerate(report_findings):
            location = "findings[%d]" % index
            allowed = ["code", "severity", "sourceId", "relativePath", "message"]
            if not _require_keys(item, ["code", "severity", "message"], allowed, location, findings):
                continue
            if not isinstance(item.get("code"), str) or not FINDING_CODE.fullmatch(item.get("code", "")):
                _finding(findings, "error", "invalid_finding_code", "%s.code is invalid" % location)
            if item.get("severity") not in ("info", "warning", "error"):
                _finding(findings, "error", "invalid_finding_severity", "%s.severity is invalid" % location)
            if "relativePath" in item and not safe_relative_path(item.get("relativePath")):
                _finding(findings, "error", "unsafe_finding_path", "%s.relativePath is unsafe" % location)
            if "sourceId" in item and item.get("sourceId") not in source_ids:
                _finding(findings, "error", "unknown_finding_source", "%s.sourceId is unknown" % location)

    summary = manifest.get("summary")
    expected_summary = {
        "worktreeCount": len(sources),
        "memoryRootCount": memory_root_count,
        "fileCount": file_count,
        "byteCount": byte_count,
        "collisionCount": len(expected_collisions),
        "divergentCollisionCount": divergent_count,
        "sensitiveMarkerCount": sensitive_count,
        "restrictedCandidateCount": restricted_count,
        "stableFileCount": stable_count,
        "volatileFileCount": volatile_count,
    }
    if _require_keys(summary, list(expected_summary), list(expected_summary), "summary", findings):
        for key, expected_value in expected_summary.items():
            if summary.get(key) != expected_value:
                _finding(findings, "error", "summary_mismatch", "summary.%s must be %d" % (key, expected_value))
    if mode == "materialize" and restricted_count and capture.get("materializationState") == "materialized":
        _finding(findings, "error", "restricted_capture_materialized", "a capture with restricted candidates cannot be materialized")
    return findings


def _print_markdown(path: Path, findings: Sequence[Finding]) -> None:
    errors = sum(item.severity == "error" for item in findings)
    warnings = sum(item.severity == "warning" for item in findings)
    print("# Workspace Memory Manifest Check")
    print()
    print("- manifest: `%s`" % path)
    print("- errors: %d" % errors)
    print("- warnings: %d" % warnings)
    print()
    if not findings:
        print("No findings.")
        return
    print("## Findings")
    print()
    for item in findings:
        print("- **%s `%s`**: %s" % (item.severity, item.code, item.message))


def main(argv: Sequence[str] = ()) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    parser.add_argument("--strict", action="store_true", help="Treat warnings as failure.")
    args = parser.parse_args(list(argv) or None)
    try:
        manifest = json.loads(args.manifest.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        print("cannot read manifest: %s" % exc, file=sys.stderr)
        return 2
    findings = validate_manifest(manifest)
    if args.format == "json":
        print(json.dumps({"manifest": str(args.manifest), "findings": [asdict(item) for item in findings]}, indent=2))
    else:
        _print_markdown(args.manifest, findings)
    if any(item.severity == "error" for item in findings):
        return 1
    if args.strict and any(item.severity == "warning" for item in findings):
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
