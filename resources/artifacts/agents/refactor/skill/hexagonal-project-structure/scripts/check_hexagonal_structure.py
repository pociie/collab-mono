#!/usr/bin/env python3
"""Report hexagonal project-structure drift for a TypeScript feature module."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any


GENERATED_DIRS = {"dist", "node_modules", ".turbo", "coverage"}
REQUIRED_DIRS = ("domain", "application", "adapters", "composition")
PUBLIC_FILES = ("index.ts", "inbound.ts", "read-model.ts")

DOMAIN_FORBIDDEN = re.compile(
    r"from ['\"](?:(?:@nestjs|fs|node:fs|path|node:path|http|https|@openai|@strands|socket|dapr|typeorm|prisma)(?:/|['\"])|[^'\"]*/(?:application|adapters|composition)(?:/|['\"]))"
)
APPLICATION_FORBIDDEN = re.compile(r"from ['\"][^'\"]*/(?:adapters|composition)(?:/|['\"])")
CONCRETE_IN_APPLICATION = re.compile(r"new\s+\w*(?:Adapter|Client|Repository)\b")


def read(path: Path) -> str:
    try:
        return path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        return ""


def source_files(root: Path) -> list[Path]:
    files: list[Path] = []
    for path in root.rglob("*.ts"):
        if any(part in GENERATED_DIRS for part in path.parts):
            continue
        files.append(path)
    return sorted(files)


def matching_files(paths: list[Path], pattern: re.Pattern[str]) -> list[str]:
    matches: list[str] = []
    for path in paths:
        if pattern.search(read(path)):
            matches.append(str(path))
    return matches


def check(module: Path, repo_root: Path | None = None, feature_name: str | None = None) -> dict[str, Any]:
    issues: list[str] = []
    warnings: list[str] = []

    for dirname in REQUIRED_DIRS:
        if not (module / dirname).is_dir():
            issues.append(f"missing required layer directory: {dirname}/")

    for filename in PUBLIC_FILES:
        if not (module / filename).is_file():
            warnings.append(f"missing common public facade file: {filename}")

    generated_present = [
        dirname for dirname in GENERATED_DIRS
        if (module / dirname).exists()
    ]
    if generated_present:
        warnings.append(f"generated/runtime directories present; ignore for source architecture: {', '.join(sorted(generated_present))}")

    domain_dirs = sorted(path for path in (module / "domain").glob("*") if path.is_dir()) if (module / "domain").is_dir() else []
    missing_domain_index = [str(path) for path in domain_dirs if not (path / "index.ts").exists()]
    for path in missing_domain_index:
        issues.append(f"domain concept missing index.ts: {path}")

    domain_files = source_files(module / "domain") if (module / "domain").is_dir() else []
    app_files = source_files(module / "application") if (module / "application").is_dir() else []

    domain_import_violations = matching_files(domain_files, DOMAIN_FORBIDDEN)
    for path in domain_import_violations:
        issues.append(f"domain forbidden import candidate: {path}")

    application_import_violations = matching_files(app_files, APPLICATION_FORBIDDEN)
    for path in application_import_violations:
        issues.append(f"application imports adapter/composition candidate: {path}")

    concrete_app = matching_files(app_files, CONCRETE_IN_APPLICATION)
    for path in concrete_app:
        warnings.append(f"application concrete construction candidate: {path}")

    flat_application_files = sorted(
        str(path)
        for path in (module / "application").glob("*.ts")
        if path.is_file()
    ) if (module / "application").is_dir() else []
    for path in flat_application_files:
        warnings.append(f"flat application implementation file; classify before moving: {path}")

    deep_imports: list[str] = []
    if repo_root and feature_name:
        feature_pattern = re.compile(rf"from ['\"].*(?:{re.escape(feature_name)}|features/{re.escape(feature_name)})/(?:domain|application|adapters)")
        for path in source_files(repo_root):
            if module in path.parents:
                continue
            if feature_pattern.search(read(path)):
                deep_imports.append(str(path))
        for path in deep_imports:
            issues.append(f"external deep import candidate: {path}")

    return {
        "module": str(module),
        "issues": issues,
        "warnings": warnings,
        "summary": {
            "issueCount": len(issues),
            "warningCount": len(warnings),
            "domainConceptCount": len(domain_dirs),
            "flatApplicationFileCount": len(flat_application_files),
        },
    }


def print_markdown(report: dict[str, Any]) -> None:
    print(f"# Hexagonal Structure Check: `{report['module']}`")
    print()
    summary = report["summary"]
    print(f"- issues: {summary['issueCount']}")
    print(f"- warnings: {summary['warningCount']}")
    print(f"- domain concepts: {summary['domainConceptCount']}")
    print(f"- flat application files: {summary['flatApplicationFileCount']}")
    print()
    if report["issues"]:
        print("## Issues")
        for issue in report["issues"]:
            print(f"- {issue}")
        print()
    if report["warnings"]:
        print("## Warnings")
        for warning in report["warnings"]:
            print(f"- {warning}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("module", type=Path, help="Feature module path.")
    parser.add_argument("--repo-root", type=Path, help="Repository root for external deep-import checks.")
    parser.add_argument("--feature-name", help="Feature directory or package token for deep-import checks.")
    parser.add_argument("--json", action="store_true", help="Print JSON instead of markdown.")
    parser.add_argument("--strict", action="store_true", help="Exit 1 when issues are found.")
    args = parser.parse_args()

    if not args.module.exists() or not args.module.is_dir():
        raise SystemExit(f"not a directory: {args.module}")

    report = check(args.module, args.repo_root, args.feature_name)
    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        print_markdown(report)

    return 1 if args.strict and report["issues"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
