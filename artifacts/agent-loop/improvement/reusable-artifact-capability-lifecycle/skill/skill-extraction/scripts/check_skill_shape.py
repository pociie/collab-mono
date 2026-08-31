#!/usr/bin/env python3
"""Check one reusable Agent Skill or a direct child Skill collection."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any


NAME_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
MARKDOWN_LINK_PATTERN = re.compile(r"\]\(([^)]+)\)")
PORTABLE_FRONTMATTER_KEYS = {
    "name",
    "description",
    "license",
    "compatibility",
    "metadata",
    "allowed-tools",
}
TRIGGER_CUES = (
    "use when",
    "trigger",
    "when working",
    "when creating",
    "when updating",
    "when handling",
    "for requests",
)
SECRET_PATTERNS = {
    "private_key": re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"),
    "aws_access_key": re.compile(r"\bAKIA[0-9A-Z]{16}\b"),
    "openai_api_key": re.compile(r"\bsk-[A-Za-z0-9_-]{20,}\b"),
    "github_token": re.compile(r"\bgh[pousr]_[A-Za-z0-9]{20,}\b"),
}
SECURITY_SIGNAL_PATTERNS = {
    "network_or_external_url": re.compile(r"https?://|\b(?:curl|wget)\b", re.IGNORECASE),
    "subprocess_or_shell": re.compile(r"\b(?:subprocess|os\.system|child_process|shell=True)\b"),
    "mcp_or_tool_dependency": re.compile(r"\bMCP\b|\ballowed-tools\b|\bdependencies:\s*$", re.IGNORECASE | re.MULTILINE),
    "broad_filesystem_or_parent_path": re.compile(r"(?:\.\./|\brm\s+-r|\bglob\s*\(|\brglob\s*\()"),
}


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def unquote(value: str) -> str:
    value = value.strip()
    if len(value) >= 2 and value[0] == value[-1] and value[0] in {'"', "'"}:
        return value[1:-1]
    return value


def parse_frontmatter(text: str) -> tuple[dict[str, str], str, list[str]]:
    """Parse top-level scalar fields without requiring a YAML dependency."""
    errors: list[str] = []
    if not text.startswith("---\n"):
        return {}, text, ["missing YAML frontmatter opening delimiter"]
    end = text.find("\n---\n", 4)
    if end == -1:
        return {}, text, ["missing YAML frontmatter closing delimiter"]

    lines = text[4:end].splitlines()
    frontmatter: dict[str, str] = {}
    index = 0
    while index < len(lines):
        line = lines[index]
        if not line.strip() or line.lstrip().startswith("#"):
            index += 1
            continue
        if line[0].isspace():
            index += 1
            continue
        if ":" not in line:
            errors.append(f"invalid top-level frontmatter line: {line}")
            index += 1
            continue
        key, raw_value = line.split(":", 1)
        key = key.strip()
        raw_value = raw_value.strip()
        if raw_value in {"|", "|-", ">", ">-"}:
            block: list[str] = []
            index += 1
            while index < len(lines) and (not lines[index] or lines[index][0].isspace()):
                block.append(lines[index].strip())
                index += 1
            separator = "\n" if raw_value.startswith("|") else " "
            frontmatter[key] = separator.join(item for item in block if item)
            continue
        frontmatter[key] = unquote(raw_value)
        index += 1

    return frontmatter, text[end + 5 :], errors


def bundled_files(skill_dir: Path, folder: str) -> list[Path]:
    root = skill_dir / folder
    if not root.exists():
        return []
    return sorted(path for path in root.rglob("*") if path.is_file())


def direct_bundled_links(body: str, folder: str) -> set[str]:
    prefix = f"{folder}/"
    result: set[str] = set()
    for target in MARKDOWN_LINK_PATTERN.findall(body):
        normalized = target.strip().strip("<>").split("#", 1)[0]
        if normalized.startswith(prefix):
            result.add(normalized)
    return result


def scan_skill_files(skill_dir: Path) -> tuple[list[str], list[str]]:
    secret_findings: list[str] = []
    security_signals: list[str] = []
    for path in sorted(item for item in skill_dir.rglob("*") if item.is_file()):
        try:
            text = read(path)
        except UnicodeDecodeError:
            continue
        relative = path.relative_to(skill_dir).as_posix()
        for name, pattern in SECRET_PATTERNS.items():
            if pattern.search(text):
                secret_findings.append(f"possible {name} in {relative}")
        for name, pattern in SECURITY_SIGNAL_PATTERNS.items():
            if pattern.search(text):
                security_signals.append(f"{name}: {relative}")
    return sorted(set(secret_findings)), sorted(set(security_signals))


def check_skill(skill_dir: Path) -> dict[str, Any]:
    issues: list[str] = []
    warnings: list[str] = []
    skill_file = skill_dir / "SKILL.md"

    if not skill_file.exists():
        return {
            "skill": str(skill_dir),
            "issues": ["missing SKILL.md"],
            "warnings": warnings,
            "securitySignals": [],
        }

    text = read(skill_file)
    frontmatter, body, parse_errors = parse_frontmatter(text)
    issues.extend(parse_errors)
    name = frontmatter.get("name", "")
    description = frontmatter.get("description", "")

    if not name:
        issues.append("missing frontmatter name")
    elif len(name) > 64 or not NAME_PATTERN.fullmatch(name):
        issues.append(f"invalid skill name: {name}")
    elif skill_dir.name != name:
        issues.append(f"folder name does not match skill name: {skill_dir.name} != {name}")

    if not description:
        issues.append("missing frontmatter description")
    else:
        if len(description) > 1024:
            issues.append(f"frontmatter description exceeds 1024 characters: {len(description)}")
        lowered = description.lower()
        if not any(cue in lowered for cue in TRIGGER_CUES):
            warnings.append("description should state when the skill applies using concrete trigger language")
        first_words = " ".join(description.split()[:12]).lower()
        if not any(cue in first_words for cue in ("use when", "when ")) and len(description) > 320:
            warnings.append("description is long; front-load capability and trigger terms for truncated discovery lists")

    unknown_keys = sorted(set(frontmatter) - PORTABLE_FRONTMATTER_KEYS)
    if unknown_keys:
        warnings.append(f"non-portable or host-specific frontmatter keys: {', '.join(unknown_keys)}")
    if "allowed-tools" in frontmatter:
        warnings.append("allowed-tools is experimental and may not be portable across Agent Skill hosts")

    if "[TODO" in text or re.search(r"\bTODO:\s", text):
        issues.append("unresolved scaffold TODO")

    body_lines = len(body.splitlines())
    if body_lines > 500:
        warnings.append(f"SKILL.md body exceeds the 500-line progressive-disclosure guideline: {body_lines}")

    linked_refs = direct_bundled_links(body, "references")
    for ref in sorted(linked_refs):
        if not (skill_dir / ref).is_file():
            issues.append(f"missing linked reference: {ref}")

    reference_files = bundled_files(skill_dir, "references")
    unlinked_refs = [
        path.relative_to(skill_dir).as_posix()
        for path in reference_files
        if path.relative_to(skill_dir).as_posix() not in linked_refs
    ]
    for ref in unlinked_refs:
        warnings.append(f"bundled reference is not linked directly from SKILL.md: {ref}")

    script_files = bundled_files(skill_dir, "scripts")
    for script in script_files:
        relative = script.relative_to(skill_dir).as_posix()
        if not script.stat().st_mode & 0o111:
            warnings.append(f"script is not executable: {relative}")
        if relative not in body:
            warnings.append(f"bundled script is not discoverable from SKILL.md: {relative}")

    openai_yaml = skill_dir / "agents" / "openai.yaml"
    if openai_yaml.exists():
        openai_text = read(openai_yaml)
        expected_prompt_token = f"${name}" if name else "$<skill-name>"
        if expected_prompt_token not in openai_text:
            warnings.append(f"agents/openai.yaml default_prompt should mention {expected_prompt_token}")

    secret_findings, security_signals = scan_skill_files(skill_dir)
    issues.extend(secret_findings)

    return {
        "skill": str(skill_dir),
        "issues": sorted(set(issues)),
        "warnings": sorted(set(warnings)),
        "securitySignals": security_signals,
        "summary": {
            "issueCount": len(set(issues)),
            "warningCount": len(set(warnings)),
            "linkedReferenceCount": len(linked_refs),
            "bundledReferenceCount": len(reference_files),
            "scriptCount": len(script_files),
            "bodyLineCount": body_lines,
            "securitySignalCount": len(security_signals),
        },
    }


def check_collection(collection_dir: Path) -> dict[str, Any]:
    skill_dirs = sorted(
        path for path in collection_dir.iterdir() if path.is_dir() and (path / "SKILL.md").is_file()
    )
    reports = [check_skill(path) for path in skill_dirs]
    names: dict[str, list[str]] = {}
    for report in reports:
        skill_text = read(Path(report["skill"]) / "SKILL.md")
        frontmatter, _, _ = parse_frontmatter(skill_text)
        names.setdefault(frontmatter.get("name", ""), []).append(report["skill"])
    duplicate_names = {name: paths for name, paths in names.items() if name and len(paths) > 1}
    return {
        "collection": str(collection_dir),
        "skills": reports,
        "duplicateNames": duplicate_names,
        "summary": {
            "skillCount": len(reports),
            "issueCount": sum(len(report["issues"]) for report in reports),
            "warningCount": sum(len(report["warnings"]) for report in reports),
            "duplicateNameCount": len(duplicate_names),
        },
    }


def print_skill_markdown(report: dict[str, Any]) -> None:
    print(f"# Skill Shape Check: `{report['skill']}`")
    print()
    summary = report.get("summary", {})
    print(f"- issues: {summary.get('issueCount', len(report['issues']))}")
    print(f"- warnings: {summary.get('warningCount', len(report['warnings']))}")
    if "linkedReferenceCount" in summary:
        print(f"- linked/bundled references: {summary['linkedReferenceCount']}/{summary['bundledReferenceCount']}")
        print(f"- scripts: {summary['scriptCount']}")
        print(f"- SKILL.md body lines: {summary['bodyLineCount']}")
        print(f"- security signals: {summary['securitySignalCount']}")
    print()
    for title, key in (("Issues", "issues"), ("Warnings", "warnings"), ("Security Signals", "securitySignals")):
        if report.get(key):
            print(f"## {title}")
            for item in report[key]:
                print(f"- {item}")
            print()


def print_collection_markdown(report: dict[str, Any]) -> None:
    summary = report["summary"]
    print(f"# Skill Collection Check: `{report['collection']}`")
    print()
    print(f"- skills: {summary['skillCount']}")
    print(f"- issues: {summary['issueCount']}")
    print(f"- warnings: {summary['warningCount']}")
    print(f"- duplicate names: {summary['duplicateNameCount']}")
    print()
    for skill in report["skills"]:
        skill_summary = skill.get("summary", {})
        print(
            f"- `{Path(skill['skill']).name}`: "
            f"{skill_summary.get('issueCount', len(skill['issues']))} issues, "
            f"{skill_summary.get('warningCount', len(skill['warnings']))} warnings, "
            f"{skill_summary.get('securitySignalCount', 0)} security signals"
        )
    if report["duplicateNames"]:
        print()
        print("## Duplicate Names")
        for name, paths in report["duplicateNames"].items():
            print(f"- `{name}`: {', '.join(paths)}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", type=Path, help="Skill directory or direct child Skill collection.")
    parser.add_argument("--collection", action="store_true", help="Check direct child Skill directories as one collection.")
    parser.add_argument("--json", action="store_true", help="Print JSON instead of markdown.")
    parser.add_argument("--strict", action="store_true", help="Exit 1 when issues or warnings are found.")
    args = parser.parse_args()

    if not args.path.exists() or not args.path.is_dir():
        raise SystemExit(f"not a directory: {args.path}")

    if args.collection:
        report = check_collection(args.path)
        failed = bool(
            report["summary"]["issueCount"]
            or report["summary"]["duplicateNameCount"]
            or (args.strict and report["summary"]["warningCount"])
        )
        if args.json:
            print(json.dumps(report, ensure_ascii=False, indent=2))
        else:
            print_collection_markdown(report)
    else:
        report = check_skill(args.path)
        failed = bool(report["issues"] or (args.strict and report["warnings"]))
        if args.json:
            print(json.dumps(report, ensure_ascii=False, indent=2))
        else:
            print_skill_markdown(report)

    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
