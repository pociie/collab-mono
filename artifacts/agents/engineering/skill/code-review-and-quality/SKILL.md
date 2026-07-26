---
name: code-review-and-quality
description: Use when a loop must review an implementation, refactor, migration, generated diff, or proposed change for correctness, readability, architecture, security, performance, verification, and merge readiness.
---

# Code Review And Quality

Use this skill to review a bounded engineering change before it is accepted.

## Core Rules

- Review findings before summaries.
- Ground findings in changed files, source evidence, tests, and validation
  output.
- Prioritize correctness, security, public contract, and data-loss risks.
- Separate required changes from suggestions.
- Do not block a useful change only because it is not personally preferred.
- Do not approve broad changes without enough evidence to understand the
  affected surface.

## Review Axes

- Correctness: behavior matches the request, edge cases are handled, and tests
  prove the intended behavior.
- Readability: names, control flow, and module organization are understandable
  without author-only context.
- Architecture: dependencies flow in the intended direction and boundaries stay
  clear.
- Security: untrusted input, secrets, auth, data access, and external flows are
  handled safely.
- Performance: hot paths, unbounded work, N+1 patterns, sync work, and large
  renders are considered when relevant.
- Verification: tests, builds, smoke checks, screenshots, or explicit validation
  limitations match the changed surface.

## Workflow

1. Identify the request, intended behavior, and changed surface.
2. Inspect tests or validation evidence first when available.
3. Review implementation against the axes above.
4. Categorize findings by severity.
5. Check whether the change is small enough to review as one slice.
6. Report findings, residual risk, and approval or rework recommendation.

## Severity Labels

- Critical: security vulnerability, data loss, broken behavior, or public
  contract break.
- Important: likely bug, missing validation, architecture boundary leak, or
  maintainability risk that should be addressed before acceptance.
- Suggestion: improvement that is useful but not required for acceptance.
- FYI: context for future work.

## Migration Record

This skill was converted from the former `code-review-and-quality` code bundle.
Use [references/legacy-source.md](references/legacy-source.md) when migration
rationale is needed.

## Reporting

Report:

- findings ordered by severity;
- file or evidence reference for each finding;
- review axes covered;
- validation evidence inspected;
- residual risk;
- approval, rework, or split recommendation.
