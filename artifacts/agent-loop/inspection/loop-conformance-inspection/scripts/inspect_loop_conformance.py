#!/usr/bin/env python3
"""Inspect one exact reusable Agent Loop through its native source checker."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import subprocess
from pathlib import Path
from typing import Any, Callable


REPOSITORY_ROOT = Path(__file__).resolve().parents[5]
CHECKER_REF = "artifacts/agent-loop/spec/scripts/check_agent_loops.cjs"


def canonical_digest(record: dict[str, Any]) -> str:
    payload = {key: value for key, value in record.items() if key != "digest"}
    encoded = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return f"sha256:{hashlib.sha256(encoded).hexdigest()}"


def revision_of(target: Path) -> str:
    match = re.search(r"^revision:\s*([^\s#]+)", target.read_text(encoding="utf-8"), re.MULTILINE)
    return match.group(1) if match else "unresolved"


def inspect(loop_ref: str, runner: Callable[..., subprocess.CompletedProcess] = subprocess.run) -> dict[str, Any]:
    if not loop_ref.startswith("artifacts/agent-loop/") or ".." in Path(loop_ref).parts:
        raise ValueError("target must be a portable artifacts/agent-loop ref")
    target = REPOSITORY_ROOT / loop_ref
    if not target.is_file():
        raise FileNotFoundError(loop_ref)
    result = runner(
        ["node", CHECKER_REF, "--loop", loop_ref, "--json"],
        cwd=REPOSITORY_ROOT,
        check=False,
        capture_output=True,
        text=True,
    )
    try:
        native = json.loads(result.stdout)
        findings = sorted(set(native.get("issues", [])))
        unavailable = False
    except (json.JSONDecodeError, TypeError):
        findings = ["native_checker_output_unavailable"]
        unavailable = True
    disposition = "unavailable" if unavailable else ("nonconformant" if findings else "conformant")
    report = {
        "kind": "loop-conformance-report/v1",
        "schemaVersion": 1,
        "authorityEffect": "none",
        "targetLoopRef": loop_ref,
        "targetRevision": revision_of(target),
        "checkerRef": CHECKER_REF,
        "checks": [
            {
                "id": "agent-loop-v2-source-conformance",
                "state": "unavailable" if unavailable else ("failed" if findings else "passed"),
            }
        ],
        "findings": findings,
        "disposition": disposition,
        "limitations": [
            "source-only inspection does not prove runtime behavior, acceptance, promotion, or effects"
        ],
    }
    report["digest"] = canonical_digest(report)
    return report


def check_report(report: dict[str, Any]) -> list[str]:
    issues: list[str] = []
    if report.get("kind") != "loop-conformance-report/v1" or report.get("schemaVersion") != 1:
        issues.append("report_identity")
    if report.get("authorityEffect") != "none":
        issues.append("authority_effect")
    if not str(report.get("targetLoopRef", "")).startswith("artifacts/agent-loop/"):
        issues.append("target_boundary")
    findings = report.get("findings")
    if not isinstance(findings, list) or len(findings) != len(set(findings)):
        issues.append("findings")
    checks = report.get("checks")
    if not isinstance(checks, list) or not checks:
        issues.append("checks")
    if report.get("digest") != canonical_digest(report):
        issues.append("digest")
    return sorted(set(issues))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("loop_ref")
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    try:
        report = inspect(args.loop_ref)
    except (ValueError, FileNotFoundError) as error:
        print(json.dumps({"error": str(error), "authorityEffect": "none"}, indent=2))
        return 2
    if args.json:
        print(json.dumps(report, indent=2))
    else:
        print(f"{report['disposition']}: {report['targetLoopRef']} ({len(report['findings'])} findings)")
    return 0 if report["disposition"] == "conformant" else 1


if __name__ == "__main__":
    raise SystemExit(main())
