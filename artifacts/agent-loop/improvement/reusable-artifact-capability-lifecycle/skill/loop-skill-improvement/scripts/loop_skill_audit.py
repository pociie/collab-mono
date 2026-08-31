#!/usr/bin/env python3
"""Audit a reusable Skill against lifecycle-improvement quality signals."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any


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


def audit(skill_dir: Path, loop_dir: Path | None = None) -> dict[str, Any]:
    findings: list[str] = []
    warnings: list[str] = []
    recommendations: list[str] = []

    skill_file = skill_dir / "SKILL.md"
    if not skill_file.exists():
        return {
            "skill": str(skill_dir),
            "findings": ["missing SKILL.md"],
            "warnings": warnings,
            "recommendations": ["create SKILL.md before loop improvement"],
        }

    text = read(skill_file)
    frontmatter, body = parse_frontmatter(text)
    name = frontmatter.get("name", skill_dir.name)
    description = frontmatter.get("description", "")

    if skill_dir.name != name:
        findings.append(f"folder/frontmatter mismatch: {skill_dir.name} != {name}")
        recommendations.append("align folder name and frontmatter name")

    if "Use when" not in description and "Trigger" not in description:
        findings.append("frontmatter description lacks explicit trigger language")
        recommendations.append("add task/artifact/failure-mode trigger language to description")

    linked_refs = LINK_PATTERN.findall(body)
    missing_refs = [ref for ref in linked_refs if not (skill_dir / ref).exists()]
    for ref in missing_refs:
        findings.append(f"missing linked reference: {ref}")
        recommendations.append("restore the linked reference or remove the link")

    if "Scripts And Hooks" not in body and not (skill_dir / "scripts").exists():
        warnings.append("no scripts/hooks section and no scripts directory")
        recommendations.append("add hooks or scripts if repeated loop quality depends on deterministic checks")

    if "Validation" not in body:
        findings.append("missing validation section")
        recommendations.append("add validation commands or explicit validation limits")

    if "Avoid" not in body:
        findings.append("missing avoid section")
        recommendations.append("add avoid rules for known repeated failures")

    if re.search(r"\bTODO:\s|\[TODO", text):
        findings.append("unresolved scaffold TODO")
        recommendations.append("remove scaffold TODOs before reuse")

    openai_yaml = skill_dir / "agents" / "openai.yaml"
    if openai_yaml.exists():
        if f"${name}" not in read(openai_yaml):
            warnings.append(f"agents/openai.yaml default prompt does not mention ${name}")
            recommendations.append("update default_prompt to mention the skill token")
    else:
        warnings.append("missing agents/openai.yaml")

    scripts_dir = skill_dir / "scripts"
    script_count = 0
    non_executable_scripts: list[str] = []
    if scripts_dir.exists():
        for script in scripts_dir.iterdir():
            if not script.is_file():
                continue
            script_count += 1
            if not script.stat().st_mode & 0o111:
                non_executable_scripts.append(str(script.relative_to(skill_dir)))
    for script in non_executable_scripts:
        findings.append(f"script is not executable: {script}")
        recommendations.append("chmod executable scripts and smoke-test them")

    loop_docs = 0
    if loop_dir and loop_dir.exists():
        loop_docs = len(list(loop_dir.glob("*.md")))
        if loop_docs > 0 and "loop" not in description.lower() and "loop" not in body.lower():
            warnings.append("loop evidence provided but skill does not mention loop reuse")
            recommendations.append("decide whether loop evidence belongs in this skill or a loop-specific skill")

    return {
        "skill": str(skill_dir),
        "loopDir": str(loop_dir) if loop_dir else None,
        "findings": sorted(set(findings)),
        "warnings": sorted(set(warnings)),
        "recommendations": sorted(set(recommendations)),
        "summary": {
            "findingCount": len(set(findings)),
            "warningCount": len(set(warnings)),
            "recommendationCount": len(set(recommendations)),
            "linkedReferenceCount": len(linked_refs),
            "scriptCount": script_count,
            "loopMarkdownCount": loop_docs,
        },
    }


def print_markdown(report: dict[str, Any]) -> None:
    print(f"# Loop Skill Audit: `{report['skill']}`")
    print()
    summary = report["summary"]
    print(f"- findings: {summary['findingCount']}")
    print(f"- warnings: {summary['warningCount']}")
    print(f"- recommendations: {summary['recommendationCount']}")
    print(f"- linked references: {summary['linkedReferenceCount']}")
    print(f"- scripts: {summary['scriptCount']}")
    if report.get("loopDir"):
        print(f"- loop markdown files: {summary['loopMarkdownCount']}")
    print()
    for title, key in (
        ("Findings", "findings"),
        ("Warnings", "warnings"),
        ("Recommendations", "recommendations"),
    ):
        if report[key]:
            print(f"## {title}")
            for item in report[key]:
                print(f"- {item}")
            print()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("skill_dir", type=Path, help="Skill directory to audit.")
    parser.add_argument("--loop-dir", type=Path, help="Optional markdown loop plan directory used as improvement evidence.")
    parser.add_argument("--json", action="store_true", help="Print JSON instead of markdown.")
    parser.add_argument("--strict", action="store_true", help="Exit 1 when findings or warnings are present.")
    args = parser.parse_args()

    if not args.skill_dir.exists() or not args.skill_dir.is_dir():
        raise SystemExit(f"not a directory: {args.skill_dir}")
    if args.loop_dir and (not args.loop_dir.exists() or not args.loop_dir.is_dir()):
        raise SystemExit(f"not a directory: {args.loop_dir}")

    report = audit(args.skill_dir, args.loop_dir)
    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        print_markdown(report)

    failed = bool(report["findings"] or (args.strict and report["warnings"]))
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
