#!/usr/bin/env python3
"""File-only CLI for the work-coordination collector-manifest checker."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from work_coordination_collector_manifest import evaluate


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True)
    args = parser.parse_args()
    value = json.loads(Path(args.input).read_text(encoding="utf-8"))
    result = evaluate(value)
    print(json.dumps(result, indent=2, sort_keys=True))
    return 0 if result["valid"] else 2


if __name__ == "__main__":
    raise SystemExit(main())
