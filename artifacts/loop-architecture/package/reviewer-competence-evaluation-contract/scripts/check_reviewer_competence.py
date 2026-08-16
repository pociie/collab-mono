#!/usr/bin/env python3
"""CLI for report-only reviewer competence evaluation."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from reviewer_competence import evaluate


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    parser.add_argument(
        "--catalog",
        default=str(Path(__file__).resolve().parent.parent / "vocabularies" / "review-objective-catalog.json"),
    )
    args = parser.parse_args()
    assessment = json.loads(Path(args.input).read_text(encoding="utf-8"))
    catalog = json.loads(Path(args.catalog).read_text(encoding="utf-8"))
    result = evaluate(assessment, catalog)
    print(json.dumps(result, indent=2, sort_keys=True))
    return 0 if result["decision"] in {"competence_evidence_ready", "competence_evidence_limited"} else 2


if __name__ == "__main__":
    raise SystemExit(main())
