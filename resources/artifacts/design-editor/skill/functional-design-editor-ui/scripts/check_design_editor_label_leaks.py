#!/usr/bin/env python3
"""Detect common internal design-editor identifiers in user-facing source text."""

from __future__ import annotations

import argparse
import re
from pathlib import Path


DEFAULT_PATTERNS = [
    "module-priority-table",
    "runtime-static-correlation",
    "selected-module-detail",
    "evidence-timeline",
    "runtime-risk-overview",
    "system-status-strip",
    "density-rhythm",
    "color-surface-state",
    "module-table-density",
    "module-table-min-width",
    "module-table-cell-padding",
    "module-table-selected-row-tone",
]

SOURCE_EXTENSIONS = {".ts", ".tsx", ".js", ".jsx"}


def iter_files(paths: list[Path]):
    for path in paths:
        if path.is_file() and path.suffix in SOURCE_EXTENSIONS:
            yield path
        elif path.is_dir():
            for child in sorted(path.rglob("*")):
                if child.is_file() and child.suffix in SOURCE_EXTENSIONS:
                    yield child


def is_allowed_context(line: str) -> bool:
    allowed_markers = [
        "id:",
        "nodeId:",
        "controlId:",
        "targetId",
        "sourceAdapter",
        "cssVariable",
        "data-component",
        "data-slot",
        "selector",
        "artifact",
        "diagnostic",
        "Diagnostics",
        "aria-label",
        "className",
        "querySelector",
    ]
    return any(marker in line for marker in allowed_markers)


def is_allowed_file(path: Path) -> bool:
    allowed_names = {
        "publicLabels.ts",
        "previewControlPresets.ts",
    }
    allowed_parts = {
        "anatomy",
        "layout",
        "mcp",
        "source",
        "state",
        "settings-model",
        "style-model",
    }
    return path.name in allowed_names or any(part in allowed_parts for part in path.parts)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("paths", nargs="+", type=Path)
    parser.add_argument(
        "--pattern",
        action="append",
        default=[],
        help="Additional internal identifier to flag.",
    )
    args = parser.parse_args()

    patterns = [re.escape(pattern) for pattern in [*DEFAULT_PATTERNS, *args.pattern]]
    matcher = re.compile("|".join(patterns))
    leaks: list[tuple[Path, int, str]] = []

    for file_path in iter_files(args.paths):
        if is_allowed_file(file_path):
            continue
        text = file_path.read_text(encoding="utf-8")
        for line_number, line in enumerate(text.splitlines(), start=1):
            if matcher.search(line) and not is_allowed_context(line):
                leaks.append((file_path, line_number, line.strip()))

    if leaks:
        print("Potential user-facing internal design-editor labels found:")
        for file_path, line_number, line in leaks:
            print(f"- {file_path}:{line_number}: {line}")
        return 1

    print("No obvious user-facing internal design-editor label leaks found.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
