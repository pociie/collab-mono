#!/usr/bin/env python3
"""Record a validation outcome against an exact generated cache plan entry."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


PLAN_SCHEMA = "collab-validation-plan/v1"
RECEIPT_SCHEMA = "collab-validation-receipt/v1"
SAFE_ID = re.compile(r"^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$")


class ReceiptError(ValueError):
    """Raised when a receipt cannot be tied safely to a validation plan."""


def read_json(path: Path) -> Any:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise ReceiptError(f"cannot read JSON {path}: {error}") from error


def object_hash(value: Any) -> str:
    payload = json.dumps(
        value, ensure_ascii=False, sort_keys=True, separators=(",", ":")
    ).encode("utf-8")
    return hashlib.sha256(payload).hexdigest()


def write_json_exclusive(path: Path, value: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(value, ensure_ascii=False, indent=2, sort_keys=True) + "\n"
    descriptor, temporary = tempfile.mkstemp(prefix=f".{path.name}.", dir=path.parent)
    try:
        with os.fdopen(descriptor, "w", encoding="utf-8") as stream:
            stream.write(payload)
            stream.flush()
            os.fsync(stream.fileno())
        try:
            os.link(temporary, path)
        except FileExistsError as error:
            raise ReceiptError(f"receipt already exists: {path}") from error
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def safe_timestamp(value: str) -> str:
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError as error:
        raise ReceiptError(f"invalid completed-at timestamp: {value}") from error
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")


def record(
    plan_path: Path,
    cache_root: Path,
    validation_id: str,
    result: str,
    duration_ms: int,
    completed_at: str,
    summary: str,
) -> dict[str, Any]:
    if not SAFE_ID.fullmatch(validation_id):
        raise ReceiptError("validation-id must be a stable safe id")
    if result not in {"passed", "failed", "blocked", "cancelled"}:
        raise ReceiptError("result must be passed, failed, blocked, or cancelled")
    if duration_ms < 0:
        raise ReceiptError("duration-ms must be non-negative")
    timestamp = safe_timestamp(completed_at)
    plan = read_json(plan_path)
    if not isinstance(plan, dict) or plan.get("schemaVersion") != PLAN_SCHEMA:
        raise ReceiptError(f"plan schemaVersion must be {PLAN_SCHEMA}")
    claimed_plan_hash = plan.get("planHash")
    plan_material = {key: value for key, value in plan.items() if key != "planHash"}
    if not isinstance(claimed_plan_hash, str) or object_hash(plan_material) != claimed_plan_hash:
        raise ReceiptError("plan hash does not match its content")
    entries = plan.get("entries")
    if not isinstance(entries, list):
        raise ReceiptError("plan entries must be an array")
    matches = [entry for entry in entries if entry.get("validationId") == validation_id]
    if len(matches) != 1:
        raise ReceiptError(f"validation id must match exactly one plan entry: {validation_id}")
    entry = matches[0]
    cache_key = entry.get("cacheKey")
    canonical_path_raw = entry.get("receiptPath")
    if not isinstance(cache_key, str) or not isinstance(canonical_path_raw, str):
        raise ReceiptError("plan entry is missing cacheKey or receiptPath")
    canonical_path = Path(canonical_path_raw).resolve()
    expected_path = (cache_root.resolve() / validation_id / f"{cache_key}.json").resolve()
    if canonical_path != expected_path:
        raise ReceiptError("plan receiptPath is outside the selected cache root or key path")
    receipt = {
        "schemaVersion": RECEIPT_SCHEMA,
        "validationId": validation_id,
        "cacheKey": cache_key,
        "planHash": plan.get("planHash"),
        "sourceRevision": plan.get("sourceRevision", "unknown"),
        "command": entry.get("command"),
        "result": result,
        "completedAt": completed_at,
        "durationMs": duration_ms,
        "summary": summary,
        "upstreamCacheKeys": entry.get("upstreamCacheKeys", {}),
    }
    cache_policy = entry.get("cachePolicy", {})
    cache_eligible = (
        result == "passed"
        and cache_policy.get("mode") == "content_addressed"
        and cache_policy.get("hermetic") is True
    )
    if cache_eligible:
        destination = canonical_path
    else:
        destination = canonical_path.with_name(
            f"{cache_key}.{timestamp}.{result}.json"
        )
    write_json_exclusive(destination, receipt)
    return {
        "receiptPath": str(destination),
        "cacheEligible": cache_eligible,
        "result": result,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--plan", type=Path, required=True)
    parser.add_argument("--cache-root", type=Path, required=True)
    parser.add_argument("--validation-id", required=True)
    parser.add_argument(
        "--result", choices=("passed", "failed", "blocked", "cancelled"), required=True
    )
    parser.add_argument("--duration-ms", type=int, required=True)
    parser.add_argument(
        "--completed-at",
        default=datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
    )
    parser.add_argument("--summary", default="")
    args = parser.parse_args()
    try:
        receipt = record(
            args.plan.resolve(),
            args.cache_root.resolve(),
            args.validation_id,
            args.result,
            args.duration_ms,
            args.completed_at,
            args.summary,
        )
    except ReceiptError as error:
        parser.error(str(error))
    print(json.dumps(receipt, ensure_ascii=False, indent=2, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
