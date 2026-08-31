#!/usr/bin/env python3
"""Check one reusable Agent Loop package against source-package conventions."""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from _loop_checks import Finding, exit_code, has_heading, markdown_files, print_report, read, rel, text_without_fenced_code
REQUIRED_ENTRY_HINTS = (
    "purpose",
    "role separation",
)

TRANSIENT_STATUS_PATTERNS = (
    re.compile(r"^#+\s*current\s+slice\b", re.IGNORECASE | re.MULTILINE),
    re.compile(r"^#+\s*in\s+progress\b", re.IGNORECASE | re.MULTILINE),
    re.compile(r"^#+\s*today\b", re.IGNORECASE | re.MULTILINE),
)


def entry_candidates(package: Path) -> list[Path]:
    top_level = sorted(package.glob("*.md"))
    preferred = [path for path in top_level if path.name.endswith("-governance-structure.md")]
    return preferred or top_level


def check_package(package: Path) -> list[Finding]:
    findings: list[Finding] = []
    candidates = entry_candidates(package)

    if not candidates:
        findings.append(Finding("issue", rel(package), "missing structural entry document"))
    elif len(candidates) > 1:
        findings.append(
            Finding(
                "warning",
                rel(package),
                "multiple top-level markdown entry candidates: "
                + ", ".join(path.name for path in candidates),
            )
        )

    if candidates:
        entry = candidates[0]
        text = read(entry)
        lowered = text.lower()
        for hint in REQUIRED_ENTRY_HINTS:
            if hint not in lowered and not has_heading(text, hint):
                findings.append(Finding("warning", rel(entry), f"entry document should explain {hint}"))
        if "guaranteed" not in lowered or "discovered" not in lowered:
            findings.append(
                Finding(
                    "warning",
                    rel(entry),
                    "entry document should distinguish guaranteed local references from discovered evidence",
                )
            )
        if "guardrail" not in lowered or "governance" not in lowered:
            findings.append(Finding("warning", rel(entry), "entry document should separate governance and guardrails"))

    skill_dir = package / "skill"
    if skill_dir.exists():
        for skill in sorted(path for path in skill_dir.iterdir() if path.is_dir()):
            if not (skill / "SKILL.md").exists():
                findings.append(Finding("issue", rel(skill), "missing SKILL.md"))

    for path in markdown_files(package):
        text = text_without_fenced_code(read(path))
        for pattern in TRANSIENT_STATUS_PATTERNS:
            if pattern.search(text):
                findings.append(
                    Finding(
                        "warning",
                        rel(path),
                        f"possible transient task status in package document: {pattern.pattern}",
                    )
                )
                break
        if re.search(r"\]\([^)]*resources/plan/", text) or re.search(r"\]\(\.\./\.\./\.\./plan/", text):
            findings.append(
                Finding(
                    "warning",
                    rel(path),
                    "package document links to external plan evidence; ensure it is not a guaranteed reference",
                )
            )

    return findings


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("package", type=Path, help="Loop package directory.")
    parser.add_argument("--strict", action="store_true", help="Exit non-zero on warnings as well as issues.")
    args = parser.parse_args()

    if not args.package.exists() or not args.package.is_dir():
        raise SystemExit(f"not a directory: {args.package}")

    findings = check_package(args.package)
    print_report(f"Loop Package Check: `{args.package}`", findings)
    return exit_code(findings, args.strict)


if __name__ == "__main__":
    raise SystemExit(main())
