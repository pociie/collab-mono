#!/usr/bin/env python3
"""Check common loop architecture shape."""

from __future__ import annotations

import argparse
import re

from _loop_checks import Finding, LOOP_ARCHITECTURE, exit_code, markdown_files, print_report, read, rel, text_without_fenced_code
from check_loop_links import check_links


REQUIRED_PATHS = (
    "README.md",
    "core/loop-governance.md",
    "core/loop-execution-guardrails.md",
    "core/loop-composition-guide.md",
    "core/source-control-governance.md",
    "package/loop-package-standard.md",
    "package/loop-context-contract.md",
    "package/loop-fitness-checks.md",
    "lifecycle/loop-lifecycle.md",
    "registry/loop-artifact-index.md",
    "hooks/README.md",
    "scripts/README.md",
)

CONTEXT_SPECIFIC_PATTERNS = (
    re.compile(r"resources/(plan|artifact)/(agent|chat-gateway|conversation)/"),
    re.compile(r"\bagent-runtime\b"),
    re.compile(r"\bchat-gateway\b"),
)


def check_architecture() -> list[Finding]:
    findings: list[Finding] = []
    for relative in REQUIRED_PATHS:
        path = LOOP_ARCHITECTURE / relative
        if not path.exists():
            findings.append(Finding("issue", rel(path), "missing required loop architecture file"))

    common_paths = [
        LOOP_ARCHITECTURE / "README.md",
        *(LOOP_ARCHITECTURE / "core").glob("*.md"),
        *(LOOP_ARCHITECTURE / "package").glob("*.md"),
        *(LOOP_ARCHITECTURE / "lifecycle").glob("*.md"),
    ]
    for path in sorted(item for item in common_paths if item.exists()):
        text = read(path)
        for pattern in CONTEXT_SPECIFIC_PATTERNS:
            if pattern.search(text):
                findings.append(
                    Finding(
                        "warning",
                        rel(path),
                        f"possible context-specific wording in common architecture: {pattern.pattern}",
                    )
                )
                break

    for path in markdown_files(LOOP_ARCHITECTURE):
        text = text_without_fenced_code(read(path))
        if "[TODO" in text or re.search(r"\bTODO:\s", text):
            findings.append(Finding("warning", rel(path), "unresolved scaffold TODO"))

    findings.extend(check_links(LOOP_ARCHITECTURE))
    return findings


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--strict", action="store_true", help="Exit non-zero on warnings as well as issues.")
    args = parser.parse_args()

    findings = check_architecture()
    print_report("Loop Architecture Check", findings)
    return exit_code(findings, args.strict)


if __name__ == "__main__":
    raise SystemExit(main())
