#!/usr/bin/env python3
"""CLI for report-only assurance authority transition evaluation."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from assurance_authority_transition import evaluate


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path)
    args = parser.parse_args()
    packet = json.loads(args.input.read_text(encoding="utf-8"))
    print(json.dumps(evaluate(packet), indent=2, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
