#!/usr/bin/env python3
"""CLI for report-only reviewer qualification evidence."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from reviewer_qualification import evaluate_assignment, evaluate_baseline, evaluate_pair


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    parser.add_argument("--catalog", default=str(Path(__file__).resolve().parent.parent / "vocabularies" / "review-objective-catalog.json"))
    args = parser.parse_args()
    packet = json.loads(Path(args.input).read_text(encoding="utf-8"))
    kind = packet.get("kind")
    if kind == "reviewer-baseline-competence/v1":
        result = evaluate_baseline(packet)
    elif kind == "reviewer-assignment-observation/v1":
        catalog = json.loads(Path(args.catalog).read_text(encoding="utf-8"))
        result = evaluate_assignment(packet, catalog)
    elif kind == "reviewer-pair-admission/v1":
        result = evaluate_pair(packet)
    else:
        result = {
            "kind": "reviewer-qualification-evaluation/v1",
            "decision": "invalid_packet",
            "findingCodes": ["unsupported_packet_kind"],
            "authorityEffect": "none",
            "eligibilityEffect": "none",
            "reviewAcceptanceEffect": "none",
            "riskAcceptanceEffect": "none",
            "integrationEffect": "none",
            "activationEffect": "none",
            "acceptedAsEligibility": False,
        }
    print(json.dumps(result, indent=2, sort_keys=True))
    return 0 if result["decision"] in {
        "baseline_competence_ready", "baseline_competence_limited",
        "assignment_evidence_ready", "assignment_evidence_limited",
        "ready_for_eligibility_issuance",
    } else 2


if __name__ == "__main__":
    raise SystemExit(main())

