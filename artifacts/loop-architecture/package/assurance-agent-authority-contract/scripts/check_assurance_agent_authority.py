#!/usr/bin/env python3
"""File adapter for the pure assurance-agent authority evaluator."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from assurance_agent_authority import evaluate


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, type=Path)
    args = parser.parse_args()
    packet = json.loads(args.input.read_text(encoding="utf-8"))
    result = evaluate(packet)
    print(json.dumps(result, indent=2, sort_keys=True))
    return 0 if result["decision"] == "authority_chain_ready" else 1


if __name__ == "__main__":
    raise SystemExit(main())
