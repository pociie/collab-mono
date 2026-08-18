#!/usr/bin/env python3
"""CLI adapter for report-only reviewer qualification evidence."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
from typing import Any

from reviewer_qualification import (
    evaluate_assignment,
    evaluate_baseline,
    evaluate_pair,
    invalid_result,
)


SCRIPT_DIR = Path(__file__).resolve().parent
PACKAGE = SCRIPT_DIR.parent
REPO = SCRIPT_DIR.parents[4]
DEFAULT_CATALOG_REF = "artifacts/loop-architecture/package/reviewer-competence-evaluation-contract/vocabularies/review-objective-catalog.json"
PROFILE_REFS = {
    "safety": "artifacts/agents/assurance/agents/safety-assurance-reviewer.yaml",
    "architecture": "artifacts/agents/assurance/agents/architecture-assurance-reviewer.yaml",
}


def _digest_bytes(data: bytes) -> str:
    return "sha256:" + hashlib.sha256(data).hexdigest()


def _load(path: Path) -> tuple[Any, str]:
    data = path.read_bytes()
    return json.loads(data.decode("utf-8")), _digest_bytes(data)


def _repo_path(ref: str) -> Path:
    path = Path(ref)
    return path if path.is_absolute() else REPO / path


def _trusted_profiles() -> dict[str, dict[str, str]]:
    return {
        lens: {"ref": ref, "digest": _digest_bytes((REPO / ref).read_bytes())}
        for lens, ref in PROFILE_REFS.items()
    }


def _resolved_assignment(
    path: Path,
    catalog: Any,
    catalog_binding: dict[str, str],
    profiles: dict[str, dict[str, str]],
    observed_at: str,
) -> dict[str, Any]:
    packet, digest = _load(path)
    result = evaluate_assignment(
        packet,
        catalog,
        observed_at=observed_at,
        trusted_catalog=catalog_binding,
        trusted_profiles=profiles,
    )
    runtime = packet.get("runtime", {}) if isinstance(packet, dict) else {}
    provenance = packet.get("provenance", {}) if isinstance(packet, dict) else {}
    return {
        "ref": str(path),
        "digest": digest,
        "decision": result["decision"],
        "lens": packet.get("lens") if isinstance(packet, dict) else None,
        "subject": packet.get("subject") if isinstance(packet, dict) else None,
        "runtimeIdentityRef": runtime.get("identityRef"),
        "taskRef": provenance.get("taskRef"),
        "dispatchRef": provenance.get("dispatchRef"),
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    parser.add_argument("--observed-at", required=True)
    parser.add_argument("--catalog", default=DEFAULT_CATALOG_REF)
    parser.add_argument("--safety-assignment")
    parser.add_argument("--architecture-assignment")
    args = parser.parse_args()

    try:
        packet, _ = _load(Path(args.input))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as error:
        result = invalid_result(f"input_load_failed:{type(error).__name__}")
    else:
        if not isinstance(packet, dict):
            result = invalid_result("packet_not_object")
        else:
            kind = packet.get("kind")
            try:
                if kind == "reviewer-baseline-competence/v1":
                    result = evaluate_baseline(packet, args.observed_at)
                elif kind == "reviewer-assignment-observation/v1":
                    catalog_path = _repo_path(args.catalog)
                    catalog, catalog_digest = _load(catalog_path)
                    result = evaluate_assignment(
                        packet,
                        catalog,
                        observed_at=args.observed_at,
                        trusted_catalog={"ref": args.catalog, "digest": catalog_digest},
                        trusted_profiles=_trusted_profiles(),
                    )
                elif kind == "reviewer-pair-admission/v1":
                    resolved: dict[str, dict[str, Any]] = {}
                    if args.safety_assignment and args.architecture_assignment:
                        catalog_path = _repo_path(args.catalog)
                        catalog, catalog_digest = _load(catalog_path)
                        catalog_binding = {"ref": args.catalog, "digest": catalog_digest}
                        profiles = _trusted_profiles()
                        resolved = {
                            "safety": _resolved_assignment(
                                Path(args.safety_assignment), catalog, catalog_binding, profiles, args.observed_at
                            ),
                            "architecture": _resolved_assignment(
                                Path(args.architecture_assignment), catalog, catalog_binding, profiles, args.observed_at
                            ),
                        }
                    result = evaluate_pair(packet, observed_at=args.observed_at, resolved_observations=resolved)
                else:
                    result = invalid_result()
            except (OSError, UnicodeDecodeError, json.JSONDecodeError) as error:
                result = invalid_result(f"adapter_dependency_failed:{type(error).__name__}")

    print(json.dumps(result, indent=2, sort_keys=True))
    return 0 if result["decision"] in {
        "baseline_competence_ready", "baseline_competence_limited",
        "assignment_evidence_ready", "assignment_evidence_limited",
        "ready_for_eligibility_issuance",
    } else 2


if __name__ == "__main__":
    raise SystemExit(main())
