#!/usr/bin/env python3
"""Inventory markdown loop-plan documents and classify their operational roles."""

from __future__ import annotations

import argparse
import json
import re
from collections import defaultdict
from pathlib import Path
from typing import Any


ROLE_RULES: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("interface_or_modeling", ("interface", "modeling", "collaboration-interface")),
    ("operating_plan", ("operating",)),
    ("current_plan", ("current", "working")),
    ("next_plan", ("next", "continuation")),
    ("roadmap", ("roadmap", "sequence")),
    ("checklist", ("checklist",)),
    ("work_order", ("work-order", "work-order", "work_plan", "work-plan")),
    ("model_change_proposal", ("proposal", "model-change")),
    ("behavior_preserving", ("behavior-preserving",)),
    ("application_structure", ("application-structure",)),
    ("implementation_plan", ("implementation", "execution-plan")),
    ("boundary", ("responsibility", "boundary")),
)

NAME_RULES: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("boundary", ("responsibility-boundary", "responsibility_boundary")),
    ("operating_plan", ("operating-plan", "operation-plan")),
    ("current_plan", ("current-plan", "working-plan")),
    ("next_plan", ("next-plan", "continuation-plan")),
    ("roadmap", ("roadmap", "sequence-plan")),
    ("checklist", ("checklist",)),
    ("work_order", ("work-order", "work-plan")),
    ("model_change_proposal", ("model-change-proposal", "change-proposal")),
)

SECTION_HINTS: dict[str, tuple[str, ...]] = {
    "boundary": ("module role", "non-responsibilities", "responsibilities excluded", "boundary rule"),
    "operating_plan": ("operating", "운영 기준", "문서 사용 방식", "current slice"),
    "current_plan": ("current refactor objective", "current direction", "current working"),
    "next_plan": ("next", "next implementation", "next slice"),
    "checklist": ("checklist", "execution sequence"),
    "work_order": ("work order", "first classification surface"),
    "model_change_proposal": ("model change", "proposed model change"),
}


def title_of(text: str, fallback: str) -> str:
    for line in text.splitlines():
        if line.startswith("# "):
            return line[2:].strip()
    return fallback


def headings_of(text: str) -> list[str]:
    return [
        line.strip("# ").strip()
        for line in text.splitlines()
        if line.startswith("#")
    ]


def classify(path: Path, text: str) -> str:
    name = path.stem.lower()
    for role, tokens in NAME_RULES:
        if any(token in name for token in tokens):
            return role

    haystack = f"{path.name}\n{title_of(text, '')}\n{text[:4000]}".lower()
    scored: dict[str, int] = defaultdict(int)

    for role, tokens in ROLE_RULES:
        for token in tokens:
            if token in haystack:
                scored[role] += 3

    for role, hints in SECTION_HINTS.items():
        for hint in hints:
            if hint in haystack:
                scored[role] += 1

    if not scored:
        return "supporting_plan"

    return max(scored.items(), key=lambda item: item[1])[0]


def inventory(plan_dir: Path) -> dict[str, Any]:
    docs: list[dict[str, Any]] = []
    for path in sorted(plan_dir.glob("*.md")):
        text = path.read_text(encoding="utf-8")
        role = classify(path, text)
        docs.append({
            "path": str(path),
            "file": path.name,
            "role": role,
            "title": title_of(text, path.stem),
            "headingCount": len(headings_of(text)),
        })

    by_role: dict[str, list[str]] = defaultdict(list)
    for doc in docs:
        by_role[doc["role"]].append(doc["file"])

    warnings: list[str] = []
    for role in ("boundary", "operating_plan", "current_plan", "next_plan"):
        if role not in by_role:
            warnings.append(f"missing expected loop role: {role}")
    for role, files in sorted(by_role.items()):
        if role in {"operating_plan", "current_plan", "next_plan", "boundary"} and len(files) > 1:
            warnings.append(f"multiple {role} candidates: {', '.join(files)}")

    return {
        "planDir": str(plan_dir),
        "documentCount": len(docs),
        "roles": dict(sorted(by_role.items())),
        "documents": docs,
        "warnings": warnings,
    }


def print_markdown(report: dict[str, Any]) -> None:
    print(f"# Loop Inventory: `{report['planDir']}`")
    print()
    print(f"- documents: {report['documentCount']}")
    print()
    if report["warnings"]:
        print("## Warnings")
        for warning in report["warnings"]:
            print(f"- {warning}")
        print()
    print("## Roles")
    for role, files in report["roles"].items():
        print(f"- `{role}`: {', '.join(files)}")
    print()
    print("## Documents")
    for doc in report["documents"]:
        print(f"- `{doc['role']}` | `{doc['file']}` | {doc['title']}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("plan_dir", type=Path, help="Directory containing markdown loop plans.")
    parser.add_argument("--json", action="store_true", help="Print JSON instead of markdown.")
    args = parser.parse_args()

    if not args.plan_dir.exists() or not args.plan_dir.is_dir():
        raise SystemExit(f"not a directory: {args.plan_dir}")

    report = inventory(args.plan_dir)
    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        print_markdown(report)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
