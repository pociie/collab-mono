#!/usr/bin/env python3
"""Run report-only loop fitness checks for a package."""

from __future__ import annotations

import argparse
from pathlib import Path

from _loop_checks import Finding, exit_code, print_report
from check_loop_architecture import check_architecture
from check_loop_package import check_package
from check_loop_registry import check_registry
from check_loop_skills import check_skills


def loop_fitness(package: Path) -> list[Finding]:
    findings: list[Finding] = []
    findings.extend(check_architecture())
    findings.extend(check_registry())
    findings.extend(check_package(package))
    findings.extend(check_skills(package))
    return findings


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("package", type=Path, help="Loop package directory.")
    parser.add_argument("--strict", action="store_true", help="Exit non-zero on warnings as well as issues.")
    args = parser.parse_args()

    if not args.package.exists() or not args.package.is_dir():
        raise SystemExit(f"not a directory: {args.package}")

    findings = loop_fitness(args.package)
    print_report(f"Loop Fitness: `{args.package}`", findings)
    return exit_code(findings, args.strict)


if __name__ == "__main__":
    raise SystemExit(main())
