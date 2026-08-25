#!/usr/bin/env python3

from __future__ import annotations

import argparse
import json
from pathlib import Path

from reusable_artifact_discovery import canonical_digest, discover, verify_catalog_sources


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--catalog", required=True)
    parser.add_argument("--request", required=True)
    parser.add_argument("--repository-root", default=str(Path(__file__).resolve().parents[5]))
    parser.add_argument("--pretty", action="store_true")
    args = parser.parse_args()
    catalog = json.loads(Path(args.catalog).read_text(encoding="utf-8"))
    request = json.loads(Path(args.request).read_text(encoding="utf-8"))
    try:
        verify_catalog_sources(catalog, Path(args.repository_root))
    except ValueError as error:
        report = {
            "kind": "reusable-artifact-discovery-report/v1",
            "valid": False,
            "catalogDigest": canonical_digest(catalog),
            "requestDigest": canonical_digest(request),
            "findingCodes": ["source_verification_failed"],
            "findings": [str(error)],
            "authorityEffect": "none",
        }
        report["reportDigest"] = canonical_digest(report)
        print(json.dumps(report, ensure_ascii=False, indent=2 if args.pretty else None, sort_keys=True))
        return 1
    report = discover(catalog, request)
    print(json.dumps(report, ensure_ascii=False, indent=2 if args.pretty else None, sort_keys=True))
    return 0 if report["valid"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
