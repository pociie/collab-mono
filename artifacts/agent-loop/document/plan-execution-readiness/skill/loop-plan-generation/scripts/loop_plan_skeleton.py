#!/usr/bin/env python3
"""Generate a repeatable draft loop-plan Markdown skeleton."""

from __future__ import annotations

import argparse
from pathlib import Path


def title_case(value: str) -> str:
    return " ".join(part.capitalize() for part in value.replace("-", " ").split())


def render(title: str, area: str | None) -> str:
    area_line = f"\nArea: `{area}`\n" if area else ""
    return f"""# {title}

## Purpose

Describe what loop this plan governs and what behavior, public contract, or architecture rule must be preserved.
{area_line}
## Source Documents And Skills

- TODO: link source plans, skills, and code evidence inspected before writing.

## Module Or Workstream Role

Describe what this module/workstream owns in external capability language.

## Non-Responsibilities

- TODO: list what this module/workstream must not own.

## Current Pressure

Describe the current structural or behavioral pressure from repository evidence.

## Target State

Describe the desired collaboration, boundary, or structure.

## Capability Or Collaboration Classification

Classify the work by external capability, domain collaboration, application capability, governance concern, or validation loop.

## AI Execution Policy Candidate

Fill this section when execution needs tools, workspace effects, agents, loops, orchestration, or session control.

- Work purpose: TODO
- High-level AI execution mode: TODO
- Capability requests and owner policy refs: TODO
- Evidence tier and additive requirements: TODO
- Coordinator mode: TODO
- Architecture pattern stack: TODO
- Execution surface: TODO
- Human gates: TODO
- Unresolved policy: TODO
- Status: `report_only` until readiness and runtime parity accept enforcement

These fields remain independent and do not grant authority.

## Refactor Rules

- Preserve current public contracts unless this plan explicitly stops for a model change.
- Prefer behavior-preserving slices.
- Keep validation evidence attached to each completed slice.

## Phase Plan

### Phase 0. Baseline

Intent:
- Establish current behavior and known failures.

Work:
1. Run focused baseline checks.
2. Record existing failures separately from new failures.

Stop if:
- Baseline behavior is unknown and the next slice depends on it.

Validation:
```sh
npm --prefix <package> run typecheck
npm --prefix <package> test
```

### Phase 1. First Slice

Intent:
- TODO: describe the smallest behavior-preserving slice.

Work:
1. TODO

Stop if:
- TODO

Validation:
```sh
npm --prefix <package> test -- <focused-test-file>
npm --prefix <package> run typecheck
```

## Stop Conditions

- Stop if a public contract must change.
- Stop if ownership boundaries are insufficient.
- Stop if behavior cannot be preserved by a compatibility wrapper.
- Stop if validation reveals current behavior conflicts with the proposed model.

## Validation Commands

```sh
npm --prefix <package> test -- <focused-test-file>
npm --prefix <package> run typecheck
npm --prefix <package> test
```

## Governance And Fitness Rules

- TODO: import boundaries, public facade rules, directory rules, or fitness checks.

## Plan Generation And Execution Readiness

- Plan status: `draft_pending_readiness`
- Document role: TODO (`roadmap`, `execution_plan`, `work_order`, `proposal`, `checklist`, or `other`)
- Generation evidence refs: TODO
- Document-validation refs: TODO
- Readiness analyzer: `python3 artifacts/agent-loop/document/plan-execution-readiness/scripts/review_plan_readiness.py <this-plan-path>`
- Review path: TODO (`fast` or `full`)
- Revision cycle: `0`
- Prior readiness review ref: none
- Latest readiness review ref: pending
- Accepted active slice: pending
- Warning owners and containment: none
- Blocker or re-review trigger: pending readiness review

## Completion Criteria

- TODO: evidence-based criteria, not just plan existence.
- The latest accepted readiness review is linked before implementation starts.
"""


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--title", required=True, help="Plan title.")
    parser.add_argument("--area", help="Plan area or module.")
    parser.add_argument("--output", type=Path, help="Write skeleton to this file instead of stdout.")
    args = parser.parse_args()

    markdown = render(title_case(args.title), args.area)
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(markdown, encoding="utf-8")
        print(f"wrote {args.output}")
        return 0

    print(markdown)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
