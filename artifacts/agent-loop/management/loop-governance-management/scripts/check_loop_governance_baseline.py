#!/usr/bin/env python3
"""Validate one report-only Loop governance baseline."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
from typing import Any


CONTROL_STRENGTHS = {"report_only", "warning", "strict", "hard_gate", "retired"}
APPLICABILITY = {"applicable", "not_applicable", "unresolved"}


def canonical_digest(record: dict[str, Any]) -> str:
    payload = {key: value for key, value in record.items() if key != "digest"}
    encoded = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return f"sha256:{hashlib.sha256(encoded).hexdigest()}"


def check(record: dict[str, Any]) -> list[str]:
    issues: list[str] = []
    if record.get("kind") != "loop-governance-baseline/v1" or record.get("schemaVersion") != 1:
        issues.append("baseline_identity")
    if record.get("authorityEffect") != "none":
        issues.append("authority_effect")
    targets = record.get("targetLoopRefs")
    if not isinstance(targets, list) or not targets or len(targets) != len(set(targets)):
        issues.append("target_loop_refs")
    elif any(not value.startswith("artifacts/agent-loop/") or not value.endswith((".yaml", ".yml")) for value in targets):
        issues.append("target_loop_ref_boundary")
    bindings = record.get("ruleBindings")
    if not isinstance(bindings, list) or not bindings:
        issues.append("rule_bindings")
        bindings = []
    ids = [binding.get("id") for binding in bindings if isinstance(binding, dict)]
    if len(ids) != len(set(ids)):
        issues.append("duplicate_rule_id")
    for index, binding in enumerate(bindings):
        if not isinstance(binding, dict):
            issues.append(f"rule_binding:{index}:shape")
            continue
        prefix = f"rule_binding:{binding.get('id', index)}"
        if not binding.get("ownerRef"):
            issues.append(f"{prefix}:owner")
        if binding.get("applicability") not in APPLICABILITY:
            issues.append(f"{prefix}:applicability")
        if binding.get("controlStrength") not in CONTROL_STRENGTHS:
            issues.append(f"{prefix}:control_strength")
        if binding.get("applicability") == "not_applicable" and binding.get("failureDisposition") != "not_applicable":
            issues.append(f"{prefix}:not_applicable_disposition")
        for field in ("checkerRefs", "hookRefs"):
            refs = binding.get(field)
            if not isinstance(refs, list) or len(refs) != len(set(refs)):
                issues.append(f"{prefix}:{field}")
        hooks = binding.get("hookRefs", [])
        if any(not ref.startswith("artifacts/gates/hooks/") for ref in hooks):
            issues.append(f"{prefix}:hook_boundary")
        checks = binding.get("checkerRefs", [])
        if any(not ref.startswith("artifacts/") or "/scripts/" not in ref for ref in checks):
            issues.append(f"{prefix}:checker_boundary")
        triggers = binding.get("invalidationTriggers")
        if not isinstance(triggers, list) or not triggers or len(triggers) != len(set(triggers)):
            issues.append(f"{prefix}:invalidation")
    if record.get("digest") != canonical_digest(record):
        issues.append("digest")
    return sorted(set(issues))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("baseline", type=Path)
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    record = json.loads(args.baseline.read_text(encoding="utf-8"))
    issues = check(record)
    result = {"valid": not issues, "issues": issues, "authorityEffect": "none"}
    if args.json:
        print(json.dumps(result, indent=2))
    elif issues:
        print("\n".join(issues))
    else:
        print("Loop governance baseline check passed")
    return 1 if issues else 0


if __name__ == "__main__":
    raise SystemExit(main())
