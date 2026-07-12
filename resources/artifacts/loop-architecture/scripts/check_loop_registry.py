#!/usr/bin/env python3
"""Check loop artifact registry consistency."""

from __future__ import annotations

import argparse
import re

from _loop_checks import Finding, LOOP_ARCHITECTURE, ROOT, exit_code, print_report, read, rel
from check_loop_links import check_links


REGISTRY = LOOP_ARCHITECTURE / "registry" / "loop-artifact-index.md"
PACKAGE_PATTERN = re.compile(r"`(resources/artifacts/[^`]+/)`")


def check_registry() -> list[Finding]:
    findings: list[Finding] = []
    if not REGISTRY.exists():
        return [Finding("issue", rel(REGISTRY), "missing registry document")]

    text = read(REGISTRY)
    for match in PACKAGE_PATTERN.finditer(text):
        package = ROOT / match.group(1)
        if not package.exists():
            findings.append(Finding("issue", match.group(1), "registered package path does not exist"))
            continue
        entries = sorted(package.glob("*.md"))
        if not entries:
            findings.append(Finding("issue", rel(package), "registered package has no entry markdown document"))
        skill_dir = package / "skill"
        if "Local Skills" in text and skill_dir.exists():
            for skill in sorted(path for path in skill_dir.iterdir() if path.is_dir()):
                if skill.name not in text:
                    findings.append(Finding("warning", rel(skill), "local skill directory is not named in registry"))

    findings.extend(check_links(REGISTRY))
    return findings


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--strict", action="store_true", help="Exit non-zero on warnings as well as issues.")
    args = parser.parse_args()

    findings = check_registry()
    print_report("Loop Registry Check", findings)
    return exit_code(findings, args.strict)


if __name__ == "__main__":
    raise SystemExit(main())
