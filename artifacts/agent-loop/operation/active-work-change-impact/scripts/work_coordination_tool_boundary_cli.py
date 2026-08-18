#!/usr/bin/env python3
"""File/CLI adapter for the work-coordination tool-observation boundary."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from work_coordination_tool_boundary import evaluate_envelope


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True)
    args = parser.parse_args()
    try:
        with Path(args.input).open(encoding="utf-8") as handle:
            value = json.load(handle)
    except (OSError, json.JSONDecodeError):
        value = None
    result = evaluate_envelope(value)
    print(json.dumps(result, indent=2, sort_keys=True))
    return 0 if result["decision"] == "analyzed" else 2


if __name__ == "__main__":
    raise SystemExit(main())
