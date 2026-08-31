#!/usr/bin/env python3
"""Check the generated Loop registry projection against source artifacts."""

from __future__ import annotations

import argparse
import importlib.util
import sys
from pathlib import Path

AGENT_LOOP_SPEC_SCRIPTS = Path(__file__).resolve().parents[4] / "spec" / "scripts"
sys.path.insert(0, str(AGENT_LOOP_SPEC_SCRIPTS))

from _loop_checks import Finding, LOOP_ARCHITECTURE, ROOT, exit_code, print_report, read, rel


REGISTRY = LOOP_ARCHITECTURE / "registry" / "reusable-artifact-inventory.json"
INVENTORY_CHECKER_PATH = Path(__file__).resolve().with_name("check_reusable_artifact_inventory.py")
INVENTORY_SPEC = importlib.util.spec_from_file_location(
    "reusable_artifact_inventory_checker", INVENTORY_CHECKER_PATH
)
assert INVENTORY_SPEC and INVENTORY_SPEC.loader
INVENTORY_CHECKER = importlib.util.module_from_spec(INVENTORY_SPEC)
sys.modules[INVENTORY_SPEC.name] = INVENTORY_CHECKER
INVENTORY_SPEC.loader.exec_module(INVENTORY_CHECKER)


def check_registry() -> list[Finding]:
    if not REGISTRY.exists():
        return [Finding("issue", rel(REGISTRY), "missing reusable artifact inventory")]
    try:
        inventory = INVENTORY_CHECKER.load_json(REGISTRY)
        issues = INVENTORY_CHECKER.check_inventory(inventory, ROOT, True)
    except (OSError, ValueError) as error:
        return [Finding("issue", rel(REGISTRY), f"invalid reusable artifact inventory: {error}")]
    return [Finding("issue", rel(REGISTRY), issue) for issue in issues]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--strict", action="store_true", help="Exit non-zero on warnings as well as issues.")
    args = parser.parse_args()

    findings = check_registry()
    print_report("Loop Registry Check", findings)
    return exit_code(findings, args.strict)


if __name__ == "__main__":
    raise SystemExit(main())
