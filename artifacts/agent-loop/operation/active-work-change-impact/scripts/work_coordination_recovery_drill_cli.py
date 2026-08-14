#!/usr/bin/env python3
"""File-only CLI for deterministic work-coordination recovery drills."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from work_coordination_recovery_drill import run_drills


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-bundle", required=True)
    parser.add_argument("--tool-envelope", required=True)
    args = parser.parse_args()
    source_bundle = json.loads(Path(args.source_bundle).read_text(encoding="utf-8"))
    tool_envelope = json.loads(Path(args.tool_envelope).read_text(encoding="utf-8"))
    result = run_drills(source_bundle, tool_envelope)
    print(json.dumps(result, indent=2, sort_keys=True))
    return 0 if result["valid"] else 2


if __name__ == "__main__":
    raise SystemExit(main())
