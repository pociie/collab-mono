#!/usr/bin/env python3
"""File/CLI adapter for the pure work-coordination graph kernel."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from work_coordination_graph import evaluate, render_markdown


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True)
    parser.add_argument("--format", choices=("json", "markdown"), default="json")
    args = parser.parse_args()
    try:
        with Path(args.input).open(encoding="utf-8") as handle:
            value = json.load(handle)
    except (OSError, json.JSONDecodeError):
        value = None
    result = evaluate(value)
    if args.format == "json":
        print(json.dumps(result, indent=2, sort_keys=True))
    else:
        print(render_markdown(result), end="")
    return 0 if result["valid"] else 2


if __name__ == "__main__":
    raise SystemExit(main())
