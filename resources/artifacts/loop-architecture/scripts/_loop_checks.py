#!/usr/bin/env python3
"""Shared helpers for loop architecture report-only checks."""

from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable
from urllib.parse import unquote


ROOT = Path(__file__).resolve().parents[4]
LOOP_ARCHITECTURE = ROOT / "resources" / "artifacts" / "loop-architecture"


@dataclass(frozen=True)
class Finding:
    severity: str
    path: str
    message: str


def rel(path: Path) -> str:
    try:
        return str(path.resolve().relative_to(ROOT))
    except ValueError:
        return str(path)


def markdown_files(path: Path) -> list[Path]:
    if path.is_file():
        return [path] if path.suffix == ".md" else []
    return sorted(
        file
        for file in path.rglob("*.md")
        if ".git" not in file.parts and "node_modules" not in file.parts
    )


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def has_heading(text: str, heading: str) -> bool:
    target = heading.lower()
    for line in text.splitlines():
        if line.startswith("#") and line.strip("# ").strip().lower() == target:
            return True
    return False


LINK_PATTERN = re.compile(r"(?<!!)\[[^\]]+\]\(([^)]+)\)")


def non_code_lines(text: str) -> Iterable[tuple[int, str]]:
    in_fence = False
    for line_no, line in enumerate(text.splitlines(), start=1):
        if line.strip().startswith("```"):
            in_fence = not in_fence
            continue
        if in_fence:
            continue
        yield line_no, line


def text_without_fenced_code(text: str) -> str:
    return "\n".join(line for _, line in non_code_lines(text))


def iter_markdown_links(path: Path) -> Iterable[tuple[int, str]]:
    text = read(path)
    for line_no, line in non_code_lines(text):
        for match in LINK_PATTERN.finditer(line):
            yield line_no, match.group(1).strip()


def is_external_link(target: str) -> bool:
    return (
        "://" in target
        or target.startswith("mailto:")
        or target.startswith("#")
        or target.startswith("app://")
    )


def resolve_link(source: Path, raw_target: str) -> Path | None:
    target = raw_target.strip()
    if is_external_link(target):
        return None
    if target.startswith("<") and target.endswith(">"):
        target = target[1:-1]
    target = target.split("#", 1)[0]
    if not target:
        return None
    target = unquote(target)
    return (source.parent / target).resolve()


def print_report(title: str, findings: list[Finding]) -> None:
    issues = [item for item in findings if item.severity == "issue"]
    warnings = [item for item in findings if item.severity == "warning"]
    print(f"# {title}")
    print()
    print(f"- issues: {len(issues)}")
    print(f"- warnings: {len(warnings)}")
    print()
    for heading, items in (("Issues", issues), ("Warnings", warnings)):
        if not items:
            continue
        print(f"## {heading}")
        for item in items:
            print(f"- `{item.path}`: {item.message}")
        print()


def exit_code(findings: list[Finding], strict: bool = False) -> int:
    has_issue = any(item.severity == "issue" for item in findings)
    has_warning = any(item.severity == "warning" for item in findings)
    return 1 if has_issue or (strict and has_warning) else 0
