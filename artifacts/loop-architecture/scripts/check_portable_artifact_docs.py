#!/usr/bin/env python3
"""Reject machine-local paths from portable Loop Architecture documentation."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any


PATTERNS = (
    re.compile(r"/Users/(?!example(?:/|\b))[^/\s`]+/"),
    re.compile(r"/home/(?!example(?:/|\b))[^/\s`]+/"),
    re.compile(r"[A-Za-z]:\\Users\\(?!example(?:\\|\b))[^\\\s`]+\\"),
)


def validate(root: Path) -> dict[str, Any]:
    findings: list[dict[str, Any]] = []
    for path in sorted(root.rglob("*.md")):
        text = path.read_text(encoding="utf-8")
        for line_number, line in enumerate(text.splitlines(), 1):
            for pattern in PATTERNS:
                match = pattern.search(line)
                if match:
                    findings.append(
                        {
                            "id": "machine_local_path",
                            "path": str(path.relative_to(root)),
                            "line": line_number,
                            "reason": "portable documentation must not store a personal absolute path",
                        }
                    )
                    break
    return {
        "kind": "portable-artifact-documentation-report/v1",
        "status": "report_only",
        "authorityEffect": "none",
        "documentRoot": str(root),
        "findings": findings,
        "acceptedAsEvidence": not findings,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path("artifacts/loop-architecture"))
    parser.add_argument("--pretty", action="store_true")
    args = parser.parse_args()
    report = validate(args.root.resolve())
    print(json.dumps(report, ensure_ascii=False, indent=2 if args.pretty else None, sort_keys=True))
    return 0 if report["acceptedAsEvidence"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
