#!/usr/bin/env python3
"""Report reusable plan-readiness and execution-cost signals for the owning Loop."""

from __future__ import annotations

import argparse
import json
import re
from dataclasses import asdict, dataclass
from pathlib import Path


@dataclass(frozen=True)
class Finding:
    severity: str
    code: str
    message: str
    recommendation: str


CONCEPT_PATTERNS: dict[str, tuple[re.Pattern[str], str]] = {
    "active_slice": (
        re.compile(r"active\s+slice|selected\s+slice|execution\s+slice|활성\s*슬라이스|선택된\s*작업|실행\s*단위", re.I),
        "derive one bounded active slice from any broader roadmap",
    ),
    "owner": (
        re.compile(r"\bowner(ship)?\b|소유자|책임\s*주체|담당\s*모듈", re.I),
        "name one boundary owner for synthesis and completion",
    ),
    "non_scope": (
        re.compile(r"non[- ]?scope|out of scope|not in scope|제외\s*범위|비범위|하지\s*않", re.I),
        "state explicit non-scope and forbidden expansion",
    ),
    "dependencies": (
        re.compile(r"dependenc|blocked\s+until|prerequisite|의존|선행\s*조건", re.I),
        "record entry dependencies and blocked-until conditions",
    ),
    "preflight_baseline": (
        re.compile(r"pre[- ]?flight|baseline|사전\s*(점검|검증)|기준선", re.I),
        "run a baseline preflight before implementation or dispatch",
    ),
    "context_budget": (
        re.compile(r"context\s+(budget|capsule|packet)|token\s+budget|컨텍스트\s*(예산|캡슐|패킷)|토큰\s*예산", re.I),
        "define bounded context capsules for delegated work",
    ),
    "validation_ladder": (
        re.compile(r"validation\s+(ladder|layer|escalation)|focused\s+(test|validation)|검증\s*(계층|단계|확대)|영향\s*범위\s*검증", re.I),
        "define focused, package, integration, and final validation levels",
    ),
    "retry_policy": (
        re.compile(r"retry\s+(policy|scope)|failed[- ]only|rerun|재시도|실패.*재실행|재검증\s*범위", re.I),
        "state which failed or invalidated checks rerun after a correction",
    ),
    "evidence_strategy": (
        re.compile(r"canonical\s+(ledger|evidence)|evidence\s+(ledger|strategy)|single\s+source|정규\s*증거|증거\s*(원장|전략)|단일\s*출처", re.I),
        "choose one canonical evidence ledger and generated summary views",
    ),
    "tool_readiness": (
        re.compile(r"tool\s+(readiness|preflight|smoke|capability)|runner\s+(smoke|capability)|도구\s*(준비|사전|스모크|역량)|실행기\s*검증", re.I),
        "smoke-test required tool and completion capabilities before dispatch",
    ),
    "stop_or_rollback": (
        re.compile(r"stop\s+condition|rollback|abort\s+condition|중단\s*조건|롤백|되돌리", re.I),
        "record stop, rollback, or re-scope conditions",
    ),
    "completion_criteria": (
        re.compile(r"completion\s+criteria|definition\s+of\s+done|완료\s*조건|완료\s*기준", re.I),
        "state completion criteria for the active slice",
    ),
}

PHASE_PATTERN = re.compile(r"^#{1,6}\s+(?:phase|stage|wave|단계|페이즈|파동)\b", re.I | re.M)
ORDERED_ITEM_PATTERN = re.compile(r"^\s*\d+[.)]\s+", re.M)
HEADING_PATTERN = re.compile(r"^#{1,6}\s+.+$", re.M)


def inspect_plan(path: Path, line_warning: int, phase_warning: int, criteria_warning: int) -> dict[str, object]:
    text = path.read_text(encoding="utf-8")
    line_count = len(text.splitlines())
    approximate_tokens = max(1, round(len(text) / 4))
    phase_count = len(PHASE_PATTERN.findall(text))
    heading_count = len(HEADING_PATTERN.findall(text))
    ordered_item_count = len(ORDERED_ITEM_PATTERN.findall(text))
    concept_coverage = {name: bool(pattern.search(text)) for name, (pattern, _) in CONCEPT_PATTERNS.items()}

    findings: list[Finding] = []
    if line_count > line_warning:
        findings.append(Finding(
            "warning",
            "large_plan_context",
            f"plan has {line_count} lines (advisory threshold: {line_warning})",
            "keep the roadmap, but derive a compact active-slice and worker context capsule",
        ))
    if phase_count > phase_warning:
        findings.append(Finding(
            "warning",
            "many_execution_phases",
            f"plan exposes {phase_count} phase-like headings (advisory threshold: {phase_warning})",
            "confirm the current branch or work order executes one bounded slice rather than the full roadmap",
        ))
    if ordered_item_count > criteria_warning and concept_coverage["completion_criteria"]:
        findings.append(Finding(
            "info",
            "dense_ordered_contract",
            f"plan contains {ordered_item_count} ordered items; some may belong to roadmap or completion contracts",
            "review whether completion criteria are scoped to the active slice and whether repeated evidence can be generated",
        ))

    for name, present in concept_coverage.items():
        if not present:
            findings.append(Finding(
                "warning",
                f"missing_{name}",
                f"no explicit {name.replace('_', ' ')} signal was detected",
                CONCEPT_PATTERNS[name][1],
            ))

    return {
        "plan": str(path),
        "metrics": {
            "lines": line_count,
            "approximate_tokens": approximate_tokens,
            "headings": heading_count,
            "phase_like_headings": phase_count,
            "ordered_items": ordered_item_count,
        },
        "advisory_thresholds": {
            "line_warning": line_warning,
            "phase_warning": phase_warning,
            "criteria_warning": criteria_warning,
        },
        "concept_coverage": concept_coverage,
        "findings": [asdict(item) for item in findings],
        "decision": "coordinator_required",
        "note": "Signals are report-only and do not authorize execution or select architecture.",
    }


def print_markdown(report: dict[str, object]) -> None:
    metrics = report["metrics"]
    coverage = report["concept_coverage"]
    findings = report["findings"]
    assert isinstance(metrics, dict)
    assert isinstance(coverage, dict)
    assert isinstance(findings, list)

    print("# Plan Readiness Signals")
    print()
    print(f"- plan: `{report['plan']}`")
    print(f"- lines: {metrics['lines']}")
    print(f"- approximate context tokens: {metrics['approximate_tokens']}")
    print(f"- phase-like headings: {metrics['phase_like_headings']}")
    print(f"- ordered items: {metrics['ordered_items']}")
    print("- readiness decision: coordinator required")
    print()
    print("## Contract Coverage")
    print()
    print("| Contract | Detected |")
    print("| --- | --- |")
    for name, present in coverage.items():
        print(f"| {name} | {'yes' if present else 'no'} |")
    print()
    print("## Findings")
    print()
    if not findings:
        print("No advisory findings. A coordinator must still make the readiness decision.")
    else:
        for item in findings:
            print(f"- **{item['severity']} `{item['code']}`**: {item['message']}. {item['recommendation']}.")
    print()
    print(f"> {report['note']}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("plan", type=Path, help="Markdown plan to inspect.")
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    parser.add_argument("--line-warning", type=int, default=1200)
    parser.add_argument("--phase-warning", type=int, default=8)
    parser.add_argument("--criteria-warning", type=int, default=20)
    args = parser.parse_args()

    if not args.plan.is_file():
        raise SystemExit(f"not a file: {args.plan}")
    if args.plan.suffix.lower() != ".md":
        raise SystemExit(f"expected a Markdown plan: {args.plan}")
    if min(args.line_warning, args.phase_warning, args.criteria_warning) < 1:
        raise SystemExit("advisory thresholds must be positive integers")

    report = inspect_plan(args.plan, args.line_warning, args.phase_warning, args.criteria_warning)
    if args.format == "json":
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        print_markdown(report)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
