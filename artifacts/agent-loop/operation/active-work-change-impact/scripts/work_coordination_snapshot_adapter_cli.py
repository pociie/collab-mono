#!/usr/bin/env python3
"""File/CLI adapter for canonical work-coordination source bundles."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from work_coordination_snapshot_adapter import adapt


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True)
    args = parser.parse_args()
    try:
        with Path(args.input).open(encoding="utf-8") as handle:
            value = json.load(handle)
    except (OSError, json.JSONDecodeError):
        value = None
    result = adapt(value)
    print(json.dumps(result, indent=2, sort_keys=True))
    return 0 if result["decision"] == "snapshot_ready" else 2


if __name__ == "__main__":
    raise SystemExit(main())
