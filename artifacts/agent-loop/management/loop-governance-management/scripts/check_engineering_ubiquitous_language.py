#!/usr/bin/env python3
"""Validate the common engineering ubiquitous-language catalog."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

CATALOG = (
    Path(__file__).resolve().parents[4]
    / "loop-architecture"
    / "core"
    / "engineering-ubiquitous-language-vocabulary.json"
)


def check(value: dict[str, Any]) -> list[str]:
    issues: list[str] = []
    terms = value.get("terms") if isinstance(value.get("terms"), list) else []
    term_ids = [item.get("id") for item in terms if isinstance(item, dict)]
    if not term_ids or any(not isinstance(item, str) or not item for item in term_ids):
        issues.append("every canonical term requires a non-empty id")
    duplicates = sorted({item for item in term_ids if term_ids.count(item) > 1})
    if duplicates:
        issues.append("duplicate canonical terms: " + ", ".join(duplicates))
    canonical = set(term_ids)
    for item in terms:
        if not isinstance(item, dict) or not item.get("definition") or not item.get("excludedMeanings"):
            issues.append(f"term {item.get('id') if isinstance(item, dict) else '<invalid>'} needs definition and excludedMeanings")
    aliases = value.get("ambiguousAliases") if isinstance(value.get("ambiguousAliases"), list) else []
    alias_ids = [item.get("alias") for item in aliases if isinstance(item, dict)]
    if len(alias_ids) != len(set(alias_ids)):
        issues.append("ambiguous aliases must be unique")
    for item in aliases:
        if not isinstance(item, dict):
            issues.append("ambiguous alias must be an object")
            continue
        candidates = set(item.get("candidates", []))
        if item.get("requiresQualification") is not True or len(candidates) < 2:
            issues.append(f"alias {item.get('alias')} must require qualification with at least two candidates")
        unknown = candidates - canonical - {"provider_session", "dispatch_outcome", "task_state", "contribution_state", "work_item_state"}
        if unknown:
            issues.append(f"alias {item.get('alias')} has unknown candidates: {', '.join(sorted(unknown))}")
    migration_aliases = value.get("migrationAliases") if isinstance(value.get("migrationAliases"), list) else []
    seen_migrations: set[str] = set()
    for item in migration_aliases:
        if not isinstance(item, dict) or not all(item.get(field) for field in ("alias", "canonical", "scope", "status")):
            issues.append("migration alias requires alias, canonical, scope and status")
            continue
        if item["alias"] in seen_migrations:
            issues.append(f"duplicate migration alias: {item['alias']}")
        seen_migrations.add(item["alias"])
    for mapping in value.get("providerMappings", []):
        if not isinstance(mapping, dict) or mapping.get("canonical") not in canonical:
            issues.append("provider mapping must target a canonical term")
    return issues


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--catalog", type=Path, default=CATALOG)
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    args = parser.parse_args()
    try:
        value = json.loads(args.catalog.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        issues = [str(error)]
    else:
        issues = check(value if isinstance(value, dict) else {})
    if args.format == "json":
        print(json.dumps({"ok": not issues, "issues": issues}, indent=2))
    else:
        print("# Engineering Ubiquitous Language Check")
        print(f"\n- issues: {len(issues)}")
        for issue in issues:
            print(f"- {issue}")
    return 1 if issues else 0


if __name__ == "__main__":
    raise SystemExit(main())
