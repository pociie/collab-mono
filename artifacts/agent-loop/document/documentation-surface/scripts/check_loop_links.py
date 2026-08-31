#!/usr/bin/env python3
"""Check portable Markdown links in a selected documentation surface."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

AGENT_LOOP_SPEC_SCRIPTS = Path(__file__).resolve().parents[3] / "spec" / "scripts"
sys.path.insert(0, str(AGENT_LOOP_SPEC_SCRIPTS))

from _loop_checks import Finding, exit_code, iter_markdown_links, markdown_files, print_report, rel, resolve_link


def check_links(target: Path) -> list[Finding]:
    findings: list[Finding] = []
    for path in markdown_files(target):
        for line_no, raw_link in iter_markdown_links(path):
            resolved = resolve_link(path, raw_link)
            if resolved is None:
                continue
            if not resolved.exists():
                findings.append(
                    Finding(
                        "issue",
                        f"{rel(path)}:{line_no}",
                        f"missing markdown link target: {raw_link}",
                    )
                )
    return findings


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", type=Path, help="File or directory to scan.")
    parser.add_argument("--strict", action="store_true", help="Exit non-zero on warnings as well as issues.")
    args = parser.parse_args()

    if not args.path.exists():
        raise SystemExit(f"path does not exist: {args.path}")

    findings = check_links(args.path)
    print_report(f"Documentation Link Check: `{args.path}`", findings)
    return exit_code(findings, args.strict)


if __name__ == "__main__":
    raise SystemExit(main())
