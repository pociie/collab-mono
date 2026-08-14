#!/usr/bin/env python3
"""Inventory or locally preserve canonical .collab/memory roots from Git worktrees."""

from __future__ import annotations

import argparse
import hashlib
import importlib.util
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Iterable, List, Mapping, MutableMapping, Optional, Sequence, Set, Tuple


SCRIPT_DIR = Path(__file__).resolve().parent
CHECKER_PATH = SCRIPT_DIR / "check_workspace_memory_manifest.py"
CHECKER_SPEC = importlib.util.spec_from_file_location("workspace_memory_checker", CHECKER_PATH)
if CHECKER_SPEC is None or CHECKER_SPEC.loader is None:
    raise RuntimeError("cannot load workspace memory checker")
CHECKER = importlib.util.module_from_spec(CHECKER_SPEC)
sys.modules[CHECKER_SPEC.name] = CHECKER
CHECKER_SPEC.loader.exec_module(CHECKER)

COLLECTOR_VERSION = "workspace-memory-collector/v1"
TEXT_LIMIT_BYTES = 4 * 1024 * 1024
BROAD_MARKER = re.compile(
    r"(?i)(token|password|passwd|secret|api[_-]?key|authorization|cookie|credential|invitation|transcript|private[_-]?reasoning|chain[_-]?of[_-]?thought)"
)
RESTRICTED_TEXT_VALUE = re.compile(
    r"(?i)\b(password|passwd|secret|api[_-]?key|access[_-]?token|refresh[_-]?token|authorization|cookie|credential|invitation[_-]?code)\b\s*[:=]\s*[\"']?([A-Za-z0-9/+_.:@-]{8,})"
)
REPLAYABLE_TOKEN = re.compile(
    r"(?:\bgh[pousr]_[A-Za-z0-9_]{20,}\b|\bsk-[A-Za-z0-9_-]{20,}\b|\bAKIA[0-9A-Z]{16}\b|\bBearer\s+[A-Za-z0-9._~-]{16,})"
)
PRIVATE_KEY_MATERIAL = re.compile(r"BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY")
RAW_TRANSCRIPT_NAME = re.compile(r"(?i)(transcript|conversation|messages?\.jsonl|tool[-_]?log)")
RESTRICTED_KEYS = {
    "password",
    "passwd",
    "secret",
    "apikey",
    "accesstoken",
    "refreshtoken",
    "authorization",
    "cookie",
    "credential",
    "invitationcode",
    "privatekey",
}
PRIVATE_REASONING_KEYS = {"privatereasoning", "chainofthought", "hiddenreasoning"}
PLACEHOLDER_VALUES = {"", "none", "null", "redacted", "<redacted>", "example", "test", "placeholder", "unknown"}


class CollectionError(RuntimeError):
    pass


def run_git(repo_root: Path, *args: str) -> str:
    result = subprocess.run(
        ["git", "-C", str(repo_root), *args],
        check=False,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    if result.returncode:
        raise CollectionError("git %s failed: %s" % (" ".join(args), result.stderr.strip()))
    return result.stdout


def parse_worktrees(porcelain: str) -> List[Dict[str, Any]]:
    records: List[Dict[str, Any]] = []
    current: Dict[str, Any] = {}
    for line in porcelain.splitlines() + [""]:
        if not line:
            if current:
                records.append(current)
                current = {}
            continue
        key, _, value = line.partition(" ")
        if key == "worktree":
            current["path"] = value
        elif key == "HEAD":
            current["head"] = value
        elif key == "branch":
            current["branch"] = value
        elif key == "detached":
            current["branch"] = None
        elif key in ("bare", "locked", "prunable"):
            current[key] = value or True
    return records


def hash_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def media_kind(path: Path) -> str:
    suffix = path.suffix.lower()
    if suffix == ".json" or path.name.endswith(".jsonl"):
        return "json"
    if suffix in (".md", ".markdown"):
        return "markdown"
    if suffix in (".db", ".sqlite", ".sqlite3"):
        return "database"
    if suffix in (".txt", ".log", ".yaml", ".yml", ".toml", ".csv"):
        return "text"
    return "binary"


def _normalized_key(key: Any) -> str:
    return re.sub(r"[^a-z0-9]", "", str(key).lower())


def _looks_like_secret(value: Any) -> bool:
    if not isinstance(value, str):
        return False
    normalized = value.strip().lower()
    if normalized in PLACEHOLDER_VALUES or normalized.startswith("${") or normalized.startswith("<"):
        return False
    return len(value.strip()) >= 4


def _scan_json(value: Any, findings: Set[str]) -> None:
    if isinstance(value, dict):
        for key, child in value.items():
            normalized = _normalized_key(key)
            if normalized in RESTRICTED_KEYS and _looks_like_secret(child):
                findings.add("restricted_secret_candidate")
            if normalized in PRIVATE_REASONING_KEYS and child not in (None, "", [], {}):
                findings.add("private_reasoning_candidate")
            _scan_json(child, findings)
    elif isinstance(value, list):
        for child in value:
            _scan_json(child, findings)


def scan_sensitivity(path: Path) -> List[str]:
    findings: Set[str] = set()
    if BROAD_MARKER.search(path.as_posix()):
        findings.add("sensitive_marker")
    if RAW_TRANSCRIPT_NAME.search(path.name):
        findings.add("raw_transcript_candidate")
    try:
        if path.stat().st_size > TEXT_LIMIT_BYTES:
            return sorted(findings)
        raw = path.read_bytes()
        text = raw.decode("utf-8")
    except (OSError, UnicodeDecodeError):
        return sorted(findings)
    if BROAD_MARKER.search(text):
        findings.add("sensitive_marker")
    if REPLAYABLE_TOKEN.search(text) or PRIVATE_KEY_MATERIAL.search(text):
        findings.add("restricted_secret_candidate")
    for match in RESTRICTED_TEXT_VALUE.finditer(text):
        candidate = match.group(2)
        if _looks_like_secret(candidate) and not candidate.isdigit():
            findings.add("restricted_secret_candidate")
            break
    if path.suffix.lower() == ".json":
        try:
            _scan_json(json.loads(text), findings)
        except json.JSONDecodeError:
            pass
    return sorted(findings)


def _path_ref(path: Path, task_root: Path, index: int) -> Tuple[str, str]:
    resolved = path.resolve()
    if resolved == task_root.resolve():
        return "task_root", "<task-root>"
    try:
        resolved.relative_to(task_root.resolve().parent)
        path_class = "repository_checkout"
    except ValueError:
        path_class = "external_worktree"
    path_digest = hashlib.sha256(str(resolved).encode("utf-8")).hexdigest()[:12]
    return path_class, "<worktree:%03d:%s:%s>" % (index, resolved.name, path_digest)


def observe_memory_root(memory_root: Path) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]], Dict[str, Path]]:
    files: List[Dict[str, Any]] = []
    findings: List[Dict[str, Any]] = []
    source_paths: Dict[str, Path] = {}
    if not memory_root.is_dir():
        return files, findings, source_paths
    for path in sorted(memory_root.rglob("*")):
        relative_path = path.relative_to(memory_root).as_posix()
        if path.is_symlink():
            findings.append({
                "code": "source_symlink_rejected",
                "severity": "error",
                "relativePath": relative_path,
                "message": "Source symlink is not inventory or snapshot input.",
            })
            continue
        if not path.is_file():
            continue
        try:
            before = hash_file(path)
            size = path.stat().st_size
            sensitivity = scan_sensitivity(path)
            after = hash_file(path)
        except OSError:
            findings.append({
                "code": "source_unreadable",
                "severity": "error",
                "relativePath": relative_path,
                "message": "Source file could not be read without exposing an error value.",
            })
            continue
        stability = "stable" if before == after else "volatile"
        files.append({
            "relativePath": relative_path,
            "sha256": after,
            "sizeBytes": size,
            "mediaKind": media_kind(path),
            "stability": stability,
            "sensitivityFindings": sensitivity,
            "materialization": {"status": "not_requested"},
        })
        source_paths[relative_path] = path
        if stability == "volatile":
            findings.append({
                "code": "source_volatile",
                "severity": "warning",
                "relativePath": relative_path,
                "message": "Source digest changed during metadata observation.",
            })
        if sensitivity:
            findings.append({
                "code": "sensitive_content_candidate",
                "severity": "warning",
                "relativePath": relative_path,
                "message": "Sensitivity finding codes require review; matched values are omitted.",
            })
    return files, findings, source_paths


def build_collisions(sources: Sequence[Mapping[str, Any]]) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    occurrences: Dict[str, List[Dict[str, str]]] = defaultdict(list)
    for source in sources:
        for file_record in source["memory"]["files"]:
            occurrences[file_record["relativePath"]].append({
                "sourceId": source["sourceId"],
                "sha256": file_record["sha256"],
            })
    collisions: List[Dict[str, Any]] = []
    findings: List[Dict[str, Any]] = []
    for relative_path, variants in sorted(occurrences.items()):
        if len(variants) < 2:
            continue
        classification = "duplicate_digest" if len({item["sha256"] for item in variants}) == 1 else "divergent_digest"
        collisions.append({
            "relativePath": relative_path,
            "classification": classification,
            "variants": sorted(variants, key=lambda item: item["sourceId"]),
        })
        if classification == "divergent_digest":
            findings.append({
                "code": "divergent_relative_path",
                "severity": "warning",
                "relativePath": relative_path,
                "message": "Same relative path has multiple digests; preserve every source variant.",
            })
    return collisions, findings


def summarize(sources: Sequence[Mapping[str, Any]], collisions: Sequence[Mapping[str, Any]]) -> Dict[str, int]:
    file_records = [file_record for source in sources for file_record in source["memory"]["files"]]
    return {
        "worktreeCount": len(sources),
        "memoryRootCount": sum(bool(source["memory"]["present"]) for source in sources),
        "fileCount": len(file_records),
        "byteCount": sum(file_record["sizeBytes"] for file_record in file_records),
        "collisionCount": len(collisions),
        "divergentCollisionCount": sum(item["classification"] == "divergent_digest" for item in collisions),
        "sensitiveMarkerCount": sum(bool(file_record["sensitivityFindings"]) for file_record in file_records),
        "restrictedCandidateCount": sum("restricted_secret_candidate" in file_record["sensitivityFindings"] for file_record in file_records),
        "stableFileCount": sum(file_record["stability"] == "stable" for file_record in file_records),
        "volatileFileCount": sum(file_record["stability"] == "volatile" for file_record in file_records),
    }


def collect_manifest(repo_root: Path, capture_id: str, materialize: bool = False) -> Tuple[Dict[str, Any], Dict[str, Dict[str, Path]]]:
    repo_root = repo_root.resolve()
    worktrees = parse_worktrees(run_git(repo_root, "worktree", "list", "--porcelain"))
    task_head = run_git(repo_root, "rev-parse", "HEAD").strip()
    sources: List[Dict[str, Any]] = []
    source_paths: Dict[str, Dict[str, Path]] = {}
    report_findings: List[Dict[str, Any]] = []
    for index, worktree in enumerate(worktrees, start=1):
        source_id = "worktree-%03d" % index
        worktree_path = Path(worktree["path"])
        path_class, path_ref = _path_ref(worktree_path, repo_root, index)
        memory_root = worktree_path / ".collab" / "memory"
        files, local_findings, local_paths = observe_memory_root(memory_root)
        for item in local_findings:
            item["sourceId"] = source_id
            report_findings.append(item)
        sources.append({
            "sourceId": source_id,
            "worktree": {
                "pathClass": path_class,
                "pathRef": path_ref,
                "head": worktree.get("head", ""),
                "branch": worktree.get("branch"),
                "isTaskRoot": worktree_path.resolve() == repo_root,
            },
            "memory": {
                "present": memory_root.is_dir(),
                "rootClass": "canonical_active",
                "files": files,
            },
        })
        source_paths[source_id] = local_paths
    collisions, collision_findings = build_collisions(sources)
    report_findings.extend(collision_findings)
    mode = "materialize" if materialize else "metadata_only"
    capture: Dict[str, Any] = {
        "captureId": capture_id,
        "capturedAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "collectorVersion": COLLECTOR_VERSION,
        "mode": mode,
        "materializationState": "failed" if materialize else "metadata_only",
        "destinationClass": "local_ignored_archive" if materialize else "none",
    }
    if materialize:
        capture["destinationRelativePath"] = ".collab/archive/worktree-memory/%s" % capture_id
    manifest = {
        "kind": "workspace-memory-manifest/v1",
        "capture": capture,
        "repository": {"repositoryId": "local/%s" % repo_root.name, "taskRootHead": task_head},
        "sources": sources,
        "collisions": collisions,
        "findings": report_findings,
        "summary": summarize(sources, collisions),
    }
    return manifest, source_paths


def _manifest_errors(manifest: Mapping[str, Any]) -> List[str]:
    return [item.message for item in CHECKER.validate_manifest(manifest) if item.severity == "error"]


def _summary_markdown(manifest: Mapping[str, Any]) -> str:
    summary = manifest["summary"]
    capture = manifest["capture"]
    lines = [
        "# Workspace Memory Capture Summary",
        "",
        "- capture: `%s`" % capture["captureId"],
        "- mode: `%s`" % capture["mode"],
        "- materialization: `%s`" % capture["materializationState"],
        "- worktrees: `%d`" % summary["worktreeCount"],
        "- memory roots: `%d`" % summary["memoryRootCount"],
        "- files: `%d`" % summary["fileCount"],
        "- bytes: `%d`" % summary["byteCount"],
        "- collisions: `%d` (`%d` divergent)" % (summary["collisionCount"], summary["divergentCollisionCount"]),
        "- sensitivity candidates: `%d` (`%d` restricted)" % (summary["sensitiveMarkerCount"], summary["restrictedCandidateCount"]),
        "",
        "This local ignored capture preserves source namespaces. It is not an active runtime root, recovery decision, or completion authority.",
        "",
    ]
    return "\n".join(lines)


def materialize_manifest(repo_root: Path, manifest: MutableMapping[str, Any], source_paths: Mapping[str, Mapping[str, Path]]) -> Path:
    repo_root = repo_root.resolve()
    capture_id = manifest["capture"]["captureId"]
    archive_base = (repo_root / ".collab" / "archive" / "worktree-memory").resolve()
    active_root = (repo_root / ".collab" / "memory").resolve()
    try:
        archive_base.relative_to(active_root)
        raise CollectionError("archive root resolves inside active .collab/memory")
    except ValueError:
        pass
    capture_dir = archive_base / capture_id
    if capture_dir.exists():
        raise CollectionError("capture destination already exists")
    summary = manifest["summary"]
    if summary["restrictedCandidateCount"]:
        manifest["capture"]["materializationState"] = "blocked_sensitive"
        raise CollectionError("restricted secret candidates block materialization")
    if any(item["code"] in ("source_symlink_rejected", "source_unreadable") for item in manifest["findings"]):
        raise CollectionError("rejected or unreadable source blocks materialization")
    archive_base.mkdir(parents=True, exist_ok=True)
    temp_dir = Path(tempfile.mkdtemp(prefix=".%s.tmp-" % capture_id, dir=str(archive_base)))
    try:
        for source in manifest["sources"]:
            source_id = source["sourceId"]
            for file_record in source["memory"]["files"]:
                relative_path = file_record["relativePath"]
                source_path = source_paths[source_id][relative_path]
                before = hash_file(source_path)
                if before != file_record["sha256"]:
                    raise CollectionError("source changed before copy: %s:%s" % (source_id, relative_path))
                destination = temp_dir / "sources" / source_id / "memory" / Path(relative_path)
                destination.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(str(source_path), str(destination))
                copied = hash_file(destination)
                after = hash_file(source_path)
                if before != copied or before != after:
                    raise CollectionError("source changed during copy: %s:%s" % (source_id, relative_path))
                final_relative = ".collab/archive/worktree-memory/%s/sources/%s/memory/%s" % (capture_id, source_id, relative_path)
                file_record["materialization"] = {
                    "status": "copied",
                    "destinationRelativePath": final_relative,
                    "copiedSha256": copied,
                }
        manifest["capture"]["materializationState"] = "materialized"
        errors = _manifest_errors(manifest)
        if errors:
            raise CollectionError("manifest invalid after copy: %s" % "; ".join(errors[:3]))
        (temp_dir / "manifest.json").write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8")
        (temp_dir / "summary.md").write_text(_summary_markdown(manifest), encoding="utf-8")
        os.replace(str(temp_dir), str(capture_dir))
    except Exception:
        shutil.rmtree(str(temp_dir), ignore_errors=True)
        raise
    return capture_dir


def main(argv: Sequence[str] = ()) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo-root", type=Path, default=Path.cwd())
    parser.add_argument("--capture-id", required=True)
    parser.add_argument("--output", type=Path, help="Metadata manifest output. Must not be inside .collab/memory.")
    parser.add_argument("--materialize", action="store_true")
    args = parser.parse_args(list(argv) or None)
    repo_root = args.repo_root.resolve()
    if not (repo_root / ".git").exists():
        print("repo root is not a Git checkout", file=sys.stderr)
        return 2
    try:
        manifest, source_paths = collect_manifest(repo_root, args.capture_id, args.materialize)
        preliminary = _manifest_errors(manifest)
        preliminary = [message for message in preliminary if not (args.materialize and "materialization" in message)]
        if preliminary:
            raise CollectionError("preliminary manifest invalid: %s" % "; ".join(preliminary[:3]))
        if args.output:
            output = args.output.resolve()
            active_root = (repo_root / ".collab" / "memory").resolve()
            try:
                output.relative_to(active_root)
                raise CollectionError("output cannot be inside .collab/memory")
            except ValueError:
                pass
            output.parent.mkdir(parents=True, exist_ok=True)
            output.write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8")
        if args.materialize:
            capture_dir = materialize_manifest(repo_root, manifest, source_paths)
            print(json.dumps({"capture": str(capture_dir), "summary": manifest["summary"]}, indent=2))
        else:
            print(json.dumps(manifest["summary"], indent=2))
    except CollectionError as exc:
        print("workspace memory collection failed: %s" % exc, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
