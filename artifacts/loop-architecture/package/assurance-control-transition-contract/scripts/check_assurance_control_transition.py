#!/usr/bin/env python3
"""File adapter for the pure assurance/control-transition evaluator."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from assurance_control_transition import evaluate


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    parser.add_argument("--pretty", action="store_true")
    args = parser.parse_args()
    value = json.loads(Path(args.input).read_text(encoding="utf-8"))
    report = evaluate(value)
    print(json.dumps(report, indent=2 if args.pretty else None, sort_keys=True))
    return 0 if report["valid"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
