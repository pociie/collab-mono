#!/usr/bin/env python3
"""Check a local Codex skill for reusable-skill shape issues."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any


NAME_PATTERN = re.compile(r"^[a-z0-9][a-z0-9-]{0,62}[a-z0-9]$")
LINK_PATTERN = re.compile(r"\]\((references/[^)]+)\)")


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def parse_frontmatter(text: str) -> tuple[dict[str, str], str]:
    if not text.startswith("---\n"):
        return {}, text
    end = text.find("\n---\n", 4)
    if end == -1:
        return {}, text
    frontmatter: dict[str, str] = {}
    for line in text[4:end].splitlines():
        if ":" not in line:
            continue
        key, value = line.split(":", 1)
        frontmatter[key.strip()] = value.strip().strip('"')
    return frontmatter, text[end + 5:]


def check_skill(skill_dir: Path) -> dict[str, Any]:
    issues: list[str] = []
    warnings: list[str] = []
    skill_file = skill_dir / "SKILL.md"

    if not skill_file.exists():
        return {
            "skill": str(skill_dir),
            "issues": ["missing SKILL.md"],
            "warnings": warnings,
        }

    text = read(skill_file)
    frontmatter, body = parse_frontmatter(text)
    name = frontmatter.get("name", "")
    description = frontmatter.get("description", "")

    if not name:
        issues.append("missing frontmatter name")
    elif not NAME_PATTERN.match(name):
        issues.append(f"invalid skill name: {name}")
    elif skill_dir.name != name:
        issues.append(f"folder name does not match skill name: {skill_dir.name} != {name}")

    if not description:
        issues.append("missing frontmatter description")
    elif "Use when" not in description and "Trigger" not in description:
        warnings.append("description should include trigger conditions such as 'Use when' or 'Trigger'")

    extra_keys = sorted(set(frontmatter) - {"name", "description"})
    if extra_keys:
        warnings.append(f"extra frontmatter keys: {', '.join(extra_keys)}")

    if "[TODO" in text or re.search(r"\bTODO:\s", text):
        issues.append("unresolved scaffold TODO")

    refs = LINK_PATTERN.findall(body)
    missing_refs = [ref for ref in refs if not (skill_dir / ref).exists()]
    for ref in missing_refs:
        issues.append(f"missing linked reference: {ref}")

    scripts_dir = skill_dir / "scripts"
    if scripts_dir.exists():
        for script in sorted(scripts_dir.iterdir()):
            if script.is_file() and not script.stat().st_mode & 0o111:
                warnings.append(f"script is not executable: {script.relative_to(skill_dir)}")

    openai_yaml = skill_dir / "agents" / "openai.yaml"
    if openai_yaml.exists():
        openai_text = read(openai_yaml)
        expected_prompt_token = f"${name}" if name else "$<skill-name>"
        if expected_prompt_token not in openai_text:
            warnings.append(f"agents/openai.yaml default_prompt should mention {expected_prompt_token}")
    else:
        warnings.append("missing agents/openai.yaml")

    return {
        "skill": str(skill_dir),
        "issues": issues,
        "warnings": warnings,
        "summary": {
            "issueCount": len(issues),
            "warningCount": len(warnings),
            "linkedReferenceCount": len(refs),
        },
    }


def print_markdown(report: dict[str, Any]) -> None:
    print(f"# Skill Shape Check: `{report['skill']}`")
    print()
    summary = report.get("summary", {})
    print(f"- issues: {summary.get('issueCount', len(report['issues']))}")
    print(f"- warnings: {summary.get('warningCount', len(report['warnings']))}")
    if "linkedReferenceCount" in summary:
        print(f"- linked references: {summary['linkedReferenceCount']}")
    print()
    if report["issues"]:
        print("## Issues")
        for issue in report["issues"]:
            print(f"- {issue}")
        print()
    if report["warnings"]:
        print("## Warnings")
        for warning in report["warnings"]:
            print(f"- {warning}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("skill_dir", type=Path, help="Skill directory to check.")
    parser.add_argument("--json", action="store_true", help="Print JSON instead of markdown.")
    parser.add_argument("--strict", action="store_true", help="Exit 1 when issues or warnings are found.")
    args = parser.parse_args()

    if not args.skill_dir.exists() or not args.skill_dir.is_dir():
        raise SystemExit(f"not a directory: {args.skill_dir}")

    report = check_skill(args.skill_dir)
    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        print_markdown(report)

    failed = bool(report["issues"] or (args.strict and report["warnings"]))
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
