#!/usr/bin/env python3
"""Print or run a behavior-preserving refactor validation ladder."""

from __future__ import annotations

import argparse
import json
import subprocess
from pathlib import Path
from typing import Any


def command_plan(package: str, focused: list[str], typecheck: bool, full: bool) -> list[dict[str, Any]]:
    commands: list[dict[str, Any]] = []
    for test_file in focused:
        commands.append({
            "label": f"focused:{test_file}",
            "command": ["npm", "--prefix", package, "test", "--", test_file],
        })
    if typecheck:
        commands.append({
            "label": "typecheck",
            "command": ["npm", "--prefix", package, "run", "typecheck"],
        })
    if full:
        commands.append({
            "label": "full-tests",
            "command": ["npm", "--prefix", package, "test"],
        })
    return commands


def print_markdown(commands: list[dict[str, Any]]) -> None:
    print("# Validation Ladder")
    print()
    for item in commands:
        print(f"- {item['label']}")
        print("  ```sh")
        print("  " + " ".join(item["command"]))
        print("  ```")


def execute(commands: list[dict[str, Any]]) -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []
    for item in commands:
        completed = subprocess.run(item["command"], text=True)
        result = {
            "label": item["label"],
            "command": item["command"],
            "returncode": completed.returncode,
        }
        results.append(result)
        if completed.returncode != 0:
            break
    return results


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--package", required=True, help="Package path for npm --prefix.")
    parser.add_argument("--focused", action="append", default=[], help="Focused test file. Repeatable.")
    parser.add_argument("--skip-typecheck", action="store_true", help="Do not include typecheck.")
    parser.add_argument("--full", action="store_true", help="Include full package tests.")
    parser.add_argument("--execute", action="store_true", help="Run commands instead of printing them.")
    parser.add_argument("--json", action="store_true", help="Print JSON output.")
    args = parser.parse_args()

    package = str(Path(args.package))
    commands = command_plan(package, args.focused, not args.skip_typecheck, args.full)

    if args.execute:
        results = execute(commands)
        if args.json:
            print(json.dumps(results, indent=2))
        return next((item["returncode"] for item in results if item["returncode"] != 0), 0)

    if args.json:
        print(json.dumps(commands, indent=2))
    else:
        print_markdown(commands)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
