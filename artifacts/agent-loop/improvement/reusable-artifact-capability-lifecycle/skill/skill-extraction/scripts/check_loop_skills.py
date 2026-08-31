#!/usr/bin/env python3
"""Check reusable Skills embedded in one artifact package."""

from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path

AGENT_LOOP_SPEC_SCRIPTS = Path(__file__).resolve().parents[5] / "spec" / "scripts"
sys.path.insert(0, str(AGENT_LOOP_SPEC_SCRIPTS))

from _loop_checks import Finding, LOOP_ARCHITECTURE, exit_code, print_report, rel


SKILL_SHAPE_SCRIPT = Path(__file__).with_name("check_skill_shape.py")


def check_skills(package: Path) -> list[Finding]:
    findings: list[Finding] = []
    skill_root = package / "skill"
    if not skill_root.exists():
        return findings

    for skill_dir in sorted(path for path in skill_root.iterdir() if path.is_dir()):
        if not (skill_dir / "SKILL.md").exists():
            findings.append(Finding("issue", rel(skill_dir), "missing SKILL.md"))
            continue
        result = subprocess.run(
            [sys.executable, str(SKILL_SHAPE_SCRIPT), str(skill_dir), "--json"],
            check=False,
            capture_output=True,
            text=True,
        )
        if result.returncode != 0:
            findings.append(Finding("issue", rel(skill_dir), "skill shape checker failed"))
        if "issues" in result.stdout and '"issues": []' not in result.stdout:
            findings.append(Finding("warning", rel(skill_dir), "skill shape checker reported issues; run checker directly"))
        if "warnings" in result.stdout and '"warnings": []' not in result.stdout:
            findings.append(Finding("warning", rel(skill_dir), "skill shape checker reported warnings; run checker directly"))

    return findings


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("package", type=Path, help="Loop package directory.")
    parser.add_argument("--strict", action="store_true", help="Exit non-zero on warnings as well as issues.")
    args = parser.parse_args()

    if not args.package.exists() or not args.package.is_dir():
        raise SystemExit(f"not a directory: {args.package}")

    findings = check_skills(args.package)
    print_report(f"Loop Skill Check: `{args.package}`", findings)
    return exit_code(findings, args.strict)


if __name__ == "__main__":
    raise SystemExit(main())
