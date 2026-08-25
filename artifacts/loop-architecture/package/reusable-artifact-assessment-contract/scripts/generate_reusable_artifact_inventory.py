#!/usr/bin/env python3
"""Generate the report-only reusable artifact inventory and Markdown view."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from collections import Counter, defaultdict
from pathlib import Path, PurePosixPath
from typing import Any, Iterable


INVENTORY_PATH = Path("artifacts/loop-architecture/registry/reusable-artifact-inventory.json")
VIEW_PATH = Path("artifacts/loop-architecture/registry/by-reusable-artifact-kind.md")
EXCLUDED_GENERATED_MEMBERS = (
    INVENTORY_PATH.as_posix(),
    VIEW_PATH.as_posix(),
    "artifacts/loop-architecture/package/documentation-surface-contract/"
    "vocabularies/documentation-surface-catalog.json",
    "artifacts/loop-architecture/package/documentation-surface-contract/"
    "vocabularies/documentation-surface-generation-evidence.json",
    "artifacts/loop-architecture/package/artifact-improvement-cycle-contract/"
    "examples/artifact-evolution-candidate.current.json",
    "artifacts/loop-architecture/package/artifact-improvement-cycle-contract/"
    "examples/artifact-operation-historical-corpus.current.json",
    "artifacts/loop-architecture/package/artifact-improvement-cycle-contract/"
    "examples/artifact-operation-historical-replay.current.json",
    "artifacts/loop-architecture/package/artifact-improvement-cycle-contract/"
    "examples/artifact-operation-shadow-report.example.json",
    "artifacts/loop-architecture/package/artifact-improvement-cycle-contract/"
    "examples/artifact-portfolio.current.snapshot.json",
    "artifacts/loop-architecture/package/artifact-improvement-cycle-contract/"
    "examples/artifact-semantic-consumer-graph.current.json",
    "artifacts/loop-architecture/registry/by-admission.md",
    "artifacts/loop-architecture/registry/by-conformance.md",
    "artifacts/loop-architecture/registry/by-cross-domain-relationship.md",
    "artifacts/loop-architecture/registry/by-domain.md",
    "artifacts/loop-architecture/registry/by-effective-mode.md",
    "artifacts/loop-architecture/registry/by-execution-strategy.md",
    "artifacts/loop-architecture/registry/by-intent.md",
    "artifacts/loop-architecture/registry/by-lifecycle.md",
    "artifacts/loop-architecture/registry/by-pattern.md",
    "artifacts/loop-architecture/registry/by-report-topic.md",
    "artifacts/loop-architecture/registry/by-responsibility-owner.md",
    "artifacts/loop-architecture/registry/by-risk-effect.md",
    "artifacts/loop-architecture/registry/by-role.md",
    "artifacts/loop-architecture/registry/by-runtime-consumer.md",
    "artifacts/loop-architecture/registry/by-stage.md",
    "artifacts/loop-architecture/registry/by-tool-family.md",
    "artifacts/loop-architecture/registry/start-here.md",
)
KIND_CATALOG = Path(
    "artifacts/loop-architecture/package/reusable-artifact-assessment-contract/"
    "vocabularies/reusable-artifact-kind-catalog.json"
)
RELATIONSHIP_CATALOG = Path(
    "artifacts/loop-architecture/package/reusable-artifact-assessment-contract/"
    "vocabularies/reusable-artifact-relationship-catalog.json"
)
BASE_CATALOG = Path(
    "artifacts/loop-architecture/package/engineering-decision-rubric-contract/"
    "vocabularies/component-responsibility-catalog.json"
)
FRAMEWORK_SCOPE_REF = (
    "artifacts/loop-architecture/core/reusable-artifact-improvement-governance.md"
)
ARTIFACT_REF = re.compile(r"artifacts/[A-Za-z0-9_.@/+:-]+")
OWNER_REF = re.compile(r"(?m)^\s*owner_ref:\s*['\"]?([^'\"\n#]+)")


def sha256_bytes(value: bytes) -> str:
    return hashlib.sha256(value).hexdigest()


def canonical_json(value: Any) -> bytes:
    return (json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n").encode(
        "utf-8"
    )


def source_files(repo: Path) -> list[str]:
    root = repo / "artifacts"
    members: list[str] = []
    for candidate in root.rglob("*"):
        if not candidate.is_file():
            continue
        relative = candidate.relative_to(repo).as_posix()
        if relative in EXCLUDED_GENERATED_MEMBERS:
            continue
        if "__pycache__" in candidate.parts or candidate.name in {".DS_Store"}:
            continue
        members.append(relative)
    return sorted(members)


def directory_anchors(files: Iterable[str], filename: str) -> list[str]:
    return sorted(str(PurePosixPath(path).parent) for path in files if PurePosixPath(path).name == filename)


def is_within(path: str, root: str) -> bool:
    return path == root or path.startswith(root + "/")


def slug(value: str) -> str:
    rendered = re.sub(r"[^a-z0-9_.:/-]+", "-", value.lower()).strip("-")
    return rendered or "unresolved"


def classify_member(path: str, skill_roots: list[str], loop_roots: list[str]) -> tuple[str, str, str | None, str] | None:
    for root in sorted(skill_roots, key=len, reverse=True):
        if is_within(path, root):
            return (f"skill:{slug(root.removeprefix('artifacts/'))}", "skill", None, root + "/SKILL.md")

    for root in sorted(loop_roots, key=len, reverse=True):
        if is_within(path, root):
            return (f"loop:{slug(root.removeprefix('artifacts/'))}", "loop", None, root + "/loop.yaml")

    parts = PurePosixPath(path).parts
    if path.startswith("artifacts/agents/") and "agents" in parts and path.endswith((".yaml", ".yml")):
        return (f"agent-profile:{slug(path.removeprefix('artifacts/').rsplit('.', 1)[0])}", "agent_profile", None, path)

    package_prefix = "artifacts/loop-architecture/package/"
    if path.startswith(package_prefix):
        remainder = path.removeprefix(package_prefix)
        first = remainder.split("/", 1)[0]
        if "/" in remainder:
            unit_root = package_prefix + first
            return (f"contract:{slug(first)}", "contract_checker", specialization_for_package(first), unit_root + "/README.md")
        return (f"contract:{slug(PurePosixPath(first).stem)}", "contract_checker", "governance_document", path)

    hooks_prefix = "artifacts/loop-architecture/hooks/"
    if path.startswith(hooks_prefix):
        return (f"hook:{slug(PurePosixPath(path).stem)}", "hook", None, path)

    if path.startswith("artifacts/knowledge/") and path.endswith(".md"):
        if path.startswith("artifacts/knowledge/templates/"):
            return (f"template:{slug(path.removeprefix('artifacts/').rsplit('.', 1)[0])}", "dynamic_blueprint", "template", path)
        specialization = None
        if path.startswith("artifacts/knowledge/tools/") and PurePosixPath(path).stem.endswith("capability-profile"):
            specialization = "tool_capability_profile"
        return (f"knowledge:{slug(path.removeprefix('artifacts/').rsplit('.', 1)[0])}", "knowledge_reference", specialization, path)

    for section in ("core", "lifecycle", "evidence", "plans"):
        prefix = f"artifacts/loop-architecture/{section}/"
        if path.startswith(prefix):
            identifier = path.removeprefix("artifacts/loop-architecture/").rsplit(".", 1)[0]
            return (f"governance:{slug(identifier)}", "contract_checker", "governance_document", path)

    if path.startswith("artifacts/loop-architecture/scripts/"):
        return (
            "contract:loop-architecture-root-fitness",
            "contract_checker",
            None,
            "artifacts/loop-architecture/scripts/loop_fitness.py",
        )

    if path.startswith("artifacts/loop-architecture/registry/"):
        return (
            "contract:loop-architecture-registry",
            "contract_checker",
            None,
            "artifacts/loop-architecture/registry/start-here.md",
        )

    if path == "artifacts/loop-architecture/README.md":
        return ("governance:loop-architecture", "contract_checker", "governance_document", path)

    if path.startswith("artifacts/agents/"):
        remainder = path.removeprefix("artifacts/agents/")
        family = remainder.split("/", 1)[0] if "/" in remainder else "portfolio"
        return (
            f"agent-architecture:{slug(family)}",
            "agent_architecture",
            "agent_capability_package",
            path,
        )

    return None


def specialization_for_package(name: str) -> str | None:
    explicit = {
        "prompt-engineering-contract": "prompt_contract",
        "tool-adapter-contract": "tool_adapter",
    }
    if name.startswith("mcp-") or "mcp" in name:
        return "mcp_binding"
    return explicit.get(name)


def unit_digest(repo: Path, members: list[str]) -> str:
    digest = hashlib.sha256()
    for path in members:
        digest.update(path.encode("utf-8"))
        digest.update(b"\0")
        digest.update(sha256_bytes((repo / path).read_bytes()).encode("ascii"))
        digest.update(b"\0")
    return digest.hexdigest()


def snapshot_digest(repo: Path, members: list[str]) -> str:
    return unit_digest(repo, members)


def read_text(repo: Path, path: str) -> str:
    try:
        return (repo / path).read_text(encoding="utf-8")
    except (UnicodeDecodeError, OSError):
        return ""


def scope_for(unit_members: list[str]) -> dict[str, Any]:
    if all(path.startswith("artifacts/loop-architecture/") for path in unit_members):
        return {
            "value": "framework",
            "evidenceClassification": "exact",
            "evidenceRefs": [FRAMEWORK_SCOPE_REF],
        }
    return {"value": "unresolved", "evidenceClassification": "unavailable", "evidenceRefs": []}


def owner_for(repo: Path, members: list[str]) -> dict[str, Any]:
    owner_values: dict[str, list[str]] = defaultdict(list)
    for path in members:
        match = OWNER_REF.search(read_text(repo, path))
        if match:
            owner_values[match.group(1).strip()].append(path)
    if len(owner_values) == 1:
        value = next(iter(owner_values))
        return {"value": value, "evidenceClassification": "exact", "evidenceRefs": sorted(owner_values[value])}
    if len(owner_values) > 1:
        refs = sorted(path for paths in owner_values.values() for path in paths)
        return {"value": None, "evidenceClassification": "conflicting", "evidenceRefs": refs}
    return {"value": None, "evidenceClassification": "unavailable", "evidenceRefs": []}


def validation_refs(members: list[str]) -> list[str]:
    markers = ("/schemas/", "/examples/", "/scripts/check_", "/scripts/test_", "/tests/")
    return sorted(path for path in members if any(marker in path for marker in markers))


def referenced_paths(repo: Path, source_path: str, known_members: set[str]) -> set[str]:
    found: set[str] = set()
    for match in ARTIFACT_REF.findall(read_text(repo, source_path)):
        candidate = match.rstrip(".,;:)]}`'\"")
        candidate = candidate.split("#", 1)[0]
        if candidate in known_members:
            found.add(candidate)
    return found


def build_inventory(repo: Path) -> dict[str, Any]:
    members = source_files(repo)
    skill_roots = directory_anchors(members, "SKILL.md")
    loop_roots = directory_anchors(members, "loop.yaml")
    grouped: dict[str, dict[str, Any]] = {}
    member_to_unit: dict[str, str] = {}
    unresolved: list[str] = []

    for path in members:
        classification = classify_member(path, skill_roots, loop_roots)
        if classification is None:
            unresolved.append(path)
            continue
        unit_id, base_class, specialization, evidence_ref = classification
        unit = grouped.setdefault(
            unit_id,
            {
                "id": unit_id,
                "baseResponsibilityClass": base_class,
                "specialization": specialization,
                "classificationRefs": set(),
                "sourceMembers": [],
            },
        )
        unit["sourceMembers"].append(path)
        if evidence_ref in members:
            unit["classificationRefs"].add(evidence_ref)
        else:
            unit["classificationRefs"].add(path)
        member_to_unit[path] = unit_id

    known_members = set(members)
    references_by_source = {path: referenced_paths(repo, path, known_members) for path in members}
    consumers_by_unit: dict[str, set[str]] = defaultdict(set)
    relationship_evidence: dict[tuple[str, str], set[str]] = defaultdict(set)
    for source_path, targets in references_by_source.items():
        source_unit = member_to_unit.get(source_path)
        for target_path in targets:
            target_unit = member_to_unit.get(target_path)
            if not target_unit or source_unit == target_unit:
                continue
            consumers_by_unit[target_unit].add(source_path)
            if source_unit:
                relationship_evidence[(source_unit, target_unit)].add(source_path)

    digest_by_unit = {
        unit_id: unit_digest(repo, sorted(unit["sourceMembers"])) for unit_id, unit in grouped.items()
    }
    units: list[dict[str, Any]] = []
    for unit_id in sorted(grouped):
        raw = grouped[unit_id]
        unit_members = sorted(raw["sourceMembers"])
        relationships = [
            {
                "type": "depends_on",
                "targetKind": "inventory_unit",
                "target": target_id,
                "targetDigest": digest_by_unit[target_id],
                "evidenceClassification": "derived",
                "evidenceRefs": sorted(evidence_refs),
            }
            for (source_id, target_id), evidence_refs in sorted(relationship_evidence.items())
            if source_id == unit_id
        ]
        units.append(
            {
                "id": unit_id,
                "baseResponsibilityClass": raw["baseResponsibilityClass"],
                "specialization": raw["specialization"],
                "status": "discovered_report_only",
                "scope": scope_for(unit_members),
                "sourceMembers": unit_members,
                "sourceDigest": digest_by_unit[unit_id],
                "classificationEvidence": {
                    "classification": "exact" if raw["classificationRefs"] else "derived",
                    "refs": sorted(raw["classificationRefs"]) or [unit_members[0]],
                },
                "owner": owner_for(repo, unit_members),
                "consumerRefs": sorted(consumers_by_unit[unit_id]),
                "validationRefs": validation_refs(unit_members),
                "relationships": relationships,
            }
        )

    base_counts = Counter(unit["baseResponsibilityClass"] for unit in units)
    scope_counts = Counter(unit["scope"]["value"] for unit in units)
    classified_count = sum(len(unit["sourceMembers"]) for unit in units)
    return {
        "kind": "reusable-artifact-inventory/v1",
        "schemaVersion": 1,
        "status": "report_only",
        "authorityEffect": "none",
        "acceptedAsEvidence": False,
        "sourceSnapshot": {
            "root": "artifacts",
            "algorithm": "sha256",
            "digest": snapshot_digest(repo, members),
            "memberCount": len(members),
            "excludedGeneratedMembers": list(EXCLUDED_GENERATED_MEMBERS),
        },
        "catalogRefs": [BASE_CATALOG.as_posix(), KIND_CATALOG.as_posix(), RELATIONSHIP_CATALOG.as_posix()],
        "generatedViewRefs": [VIEW_PATH.as_posix()],
        "summary": {
            "unitCount": len(units),
            "classifiedMemberCount": classified_count,
            "unresolvedMemberCount": len(unresolved),
            "countsByBaseClass": dict(sorted(base_counts.items())),
            "countsByScope": dict(sorted(scope_counts.items())),
        },
        "units": units,
        "unresolvedSourceMembers": sorted(unresolved),
    }


def markdown_count_table(left_header: str, values: dict[str, int]) -> list[str]:
    left_cells = [left_header, *(f"`{key}`" for key in sorted(values))]
    right_cells = ["Units", *(str(values[key]) for key in sorted(values))]
    left_width = max(len(cell) for cell in left_cells)
    right_width = max(len(cell) for cell in right_cells)
    rows = [f"| {left_header:<{left_width}} | {'Units':>{right_width}} |"]
    rows.append(f"| {'-' * left_width} | {'-' * (right_width - 1) + ':'} |")
    rows.extend(
        f"| {f'`{key}`':<{left_width}} | {str(values[key]):>{right_width}} |"
        for key in sorted(values)
    )
    return rows


def render_markdown(inventory: dict[str, Any]) -> str:
    summary = inventory["summary"]
    rows = markdown_count_table("Class", summary["countsByBaseClass"])
    scope_rows = markdown_count_table("Scope", summary["countsByScope"])
    unresolved = inventory["unresolvedSourceMembers"]
    unresolved_lines = [f"- `{path}`" for path in unresolved] or ["- None"]
    return "\n".join(
        [
            "# Reusable Artifacts By Kind",
            "",
            "> Generated by `generate_reusable_artifact_inventory.py`. Edit the source artifacts or generator, not this view.",
            "",
            "This report-only projection classifies stable reusable responsibilities. It grants no authority, acceptance, promotion, or lifecycle effect.",
            "",
            "## Snapshot",
            "",
            f"- Source digest: `{inventory['sourceSnapshot']['digest']}`",
            f"- Source members: {inventory['sourceSnapshot']['memberCount']}",
            f"- Stable units: {summary['unitCount']}",
            f"- Classified members: {summary['classifiedMemberCount']}",
            f"- Unresolved members: {summary['unresolvedMemberCount']}",
            "",
            "## Base Responsibility Classes",
            "",
            *rows,
            "",
            "## Scope Evidence",
            "",
            *scope_rows,
            "",
            "`unresolved` is deliberate: path location alone is not team or personal scope evidence.",
            "",
            "## Unresolved Source Members",
            "",
            *unresolved_lines,
            "",
            "## Machine-Readable Owner",
            "",
            "See [reusable-artifact-inventory.json](reusable-artifact-inventory.json).",
            "",
        ]
    )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo-root", default=".")
    parser.add_argument("--write", action="store_true")
    parser.add_argument("--format", choices=("json", "markdown"), default="json")
    args = parser.parse_args()
    repo = Path(args.repo_root).resolve()
    inventory = build_inventory(repo)
    markdown = render_markdown(inventory)
    if args.write:
        (repo / INVENTORY_PATH).parent.mkdir(parents=True, exist_ok=True)
        (repo / INVENTORY_PATH).write_bytes(json.dumps(inventory, ensure_ascii=False, indent=2).encode("utf-8") + b"\n")
        (repo / VIEW_PATH).write_text(markdown, encoding="utf-8")
        return 0
    if args.format == "markdown":
        print(markdown, end="")
    else:
        print(json.dumps(inventory, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
