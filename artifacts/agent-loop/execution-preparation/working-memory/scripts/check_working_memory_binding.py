#!/usr/bin/env python3
"""Validate one metadata-only working-memory binding without reading memory."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path
from typing import Any


MEMORY_CLASSES = {"working", "episodic", "semantic", "procedural", "recovery"}
DIGEST = re.compile(r"^sha256:[a-f0-9]{64}$")
SHA40 = re.compile(r"^[a-f0-9]{40}$")
SHA64 = re.compile(r"^[a-f0-9]{64}$")
PROHIBITED_KEYS = {
    "content",
    "prompt",
    "promptbody",
    "transcript",
    "privatereasoning",
    "chainofthought",
    "credential",
    "credentials",
    "secret",
    "secrets",
    "token",
    "tokens",
    "terminalhandle",
    "providerhandle",
    "rawresponse",
}


def compute_binding_digest(binding: dict[str, Any]) -> str:
    payload = dict(binding)
    payload.pop("digest", None)
    canonical = json.dumps(
        payload,
        ensure_ascii=False,
        separators=(",", ":"),
        sort_keys=True,
    ).encode("utf-8")
    return f"sha256:{hashlib.sha256(canonical).hexdigest()}"


def _require_ref(value: Any, label: str) -> str:
    if not isinstance(value, str) or not value:
        raise ValueError(f"{label} must be a non-empty ref")
    if value.startswith(("/", "~", "file:")) or "\\" in value:
        raise ValueError(f"{label} must be portable")
    if any(part in {".", ".."} for part in value.split("/")):
        raise ValueError(f"{label} must not traverse paths")
    if re.match(r"^[A-Za-z]:[/\\]", value):
        raise ValueError(f"{label} must not be absolute")
    return value


def _scan_private(value: Any, path: str = "$") -> None:
    if isinstance(value, dict):
        for key, child in value.items():
            normalized = re.sub(r"[^a-z0-9]", "", key.lower())
            if normalized in PROHIBITED_KEYS:
                raise ValueError(f"prohibited memory content key at {path}.{key}")
            _scan_private(child, f"{path}.{key}")
    elif isinstance(value, list):
        for index, child in enumerate(value):
            _scan_private(child, f"{path}[{index}]")
    elif isinstance(value, str):
        if value.startswith(("/Users/", "/home/", "file:")) or re.match(r"^[A-Za-z]:[/\\]", value):
            raise ValueError(f"absolute local path at {path}")


def validate(binding: Any) -> dict[str, Any]:
    if not isinstance(binding, dict):
        raise ValueError("binding must be an object")
    required = {
        "kind",
        "objective_revision",
        "namespace_ref",
        "session_cursor",
        "memory_class_refs",
        "checkpoint_refs",
        "retention",
        "expiry",
        "invalidation",
        "digest",
        "authorityEffect",
    }
    missing = sorted(required - set(binding))
    if missing:
        raise ValueError(f"binding missing required keys: {','.join(missing)}")
    if binding["kind"] != "working-memory-binding/v1":
        raise ValueError("unsupported binding kind")
    if binding["authorityEffect"] != "none":
        raise ValueError("authorityEffect must be none")
    _scan_private(binding)
    extras = sorted(set(binding) - (required | {"source"}))
    if extras:
        raise ValueError(f"binding contains unknown keys: {','.join(extras)}")
    if not isinstance(binding["objective_revision"], str) or not binding["objective_revision"]:
        raise ValueError("objective_revision must be non-empty")
    _require_ref(binding["namespace_ref"], "namespace_ref")
    _require_ref(binding["session_cursor"], "session_cursor")

    classes = binding["memory_class_refs"]
    if not isinstance(classes, dict) or set(classes) != MEMORY_CLASSES:
        raise ValueError("memory_class_refs must contain exactly the five memory classes")
    for memory_class, ref in classes.items():
        _require_ref(ref, f"memory_class_refs.{memory_class}")

    checkpoints = binding["checkpoint_refs"]
    if not isinstance(checkpoints, list) or not checkpoints:
        raise ValueError("checkpoint_refs must be non-empty")
    for index, ref in enumerate(checkpoints):
        _require_ref(ref, f"checkpoint_refs[{index}]")
    if len(checkpoints) != len(set(checkpoints)):
        raise ValueError("checkpoint_refs must be unique")
    for field in ("retention", "expiry"):
        if not isinstance(binding[field], str) or not binding[field]:
            raise ValueError(f"{field} must be non-empty")
    invalidation = binding["invalidation"]
    if not isinstance(invalidation, list) or not invalidation or any(not isinstance(item, str) or not item for item in invalidation):
        raise ValueError("invalidation must be a non-empty string array")
    if len(invalidation) != len(set(invalidation)):
        raise ValueError("invalidation must be unique")

    source = binding.get("source")
    if source is not None:
        source_fields = {
            "workspace_ref",
            "worktree_ref",
            "head",
            "workflow_ref",
            "workflow_sha256",
            "composition_ref",
            "composition_sha256",
        }
        if not isinstance(source, dict) or set(source) != source_fields:
            raise ValueError("source must contain the exact source binding fields")
        for field in ("workspace_ref", "worktree_ref", "workflow_ref", "composition_ref"):
            _require_ref(source[field], f"source.{field}")
        if not SHA40.fullmatch(source["head"] if isinstance(source["head"], str) else ""):
            raise ValueError("source.head must be a full Git SHA")
        for field in ("workflow_sha256", "composition_sha256"):
            if not SHA64.fullmatch(source[field] if isinstance(source[field], str) else ""):
                raise ValueError(f"source.{field} must be lowercase SHA-256")

    if not DIGEST.fullmatch(binding["digest"] if isinstance(binding["digest"], str) else ""):
        raise ValueError("digest must be sha256:<64 lowercase hex>")
    if binding["digest"] != compute_binding_digest(binding):
        raise ValueError("digest does not match the canonical working-memory binding")
    return {
        "kind": "working-memory-binding-validation/v1",
        "valid": True,
        "namespaceRef": binding["namespace_ref"],
        "memoryClasses": sorted(MEMORY_CLASSES),
        "authorityEffect": "none",
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("path", type=Path)
    parser.add_argument("--pretty", action="store_true")
    args = parser.parse_args()
    try:
        result = validate(json.loads(args.path.read_text(encoding="utf-8")))
    except (OSError, json.JSONDecodeError, ValueError) as error:
        print(json.dumps({"valid": False, "error": str(error)}, ensure_ascii=False))
        return 1
    print(json.dumps(result, ensure_ascii=False, indent=2 if args.pretty else None, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
