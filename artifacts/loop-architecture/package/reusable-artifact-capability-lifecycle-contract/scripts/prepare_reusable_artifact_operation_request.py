#!/usr/bin/env python3
"""Bind an operation-request template to the current reusable-artifact inventory."""

from __future__ import annotations

import argparse
import importlib.util
import json
import sys
from pathlib import Path


SCRIPT_DIR = Path(__file__).resolve().parent
SELECTOR_PATH = SCRIPT_DIR / "select_reusable_artifact_candidates.py"
SPEC = importlib.util.spec_from_file_location("reusable_artifact_request_selector", SELECTOR_PATH)
assert SPEC and SPEC.loader
SELECTOR = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = SELECTOR
SPEC.loader.exec_module(SELECTOR)


def prepare(template: dict, inventory: dict) -> dict:
    request = json.loads(json.dumps(template))
    request["inventoryDigest"] = inventory["sourceSnapshot"]["digest"]
    request["requestDigest"] = ""
    request["requestDigest"] = SELECTOR.canonical_digest(request, "requestDigest")
    return request


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("template")
    parser.add_argument("--repo-root", default=".")
    parser.add_argument("--inventory", default=str(SELECTOR.INVENTORY_PATH))
    args = parser.parse_args()
    repo = Path(args.repo_root).resolve()
    template_path = Path(args.template)
    inventory_path = Path(args.inventory)
    if not template_path.is_absolute(): template_path = repo / template_path
    if not inventory_path.is_absolute(): inventory_path = repo / inventory_path
    try:
        request = prepare(SELECTOR.load_object(template_path), SELECTOR.load_object(inventory_path))
    except (OSError, ValueError, KeyError, json.JSONDecodeError) as error:
        print(json.dumps({"valid": False, "finding": str(error), "authorityEffect": "none"}, indent=2))
        return 1
    print(json.dumps(request, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
