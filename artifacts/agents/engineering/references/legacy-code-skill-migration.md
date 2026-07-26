# Legacy Code Skill Migration

## Purpose

This document records how former root code skill bundles are represented inside
loop-aware engineering architecture after the root artifact directory is
removed.

Loop-aware target root:

```text
artifacts/agents/engineering/
```

## Conversion Policy

- Convert source-verification, migration, and quality review behavior into
  engineering skills.
- Convert reviewer participation into `agents/*.yaml` role profiles only when
  the reviewer has a distinct output contract.
- Keep delivery, security, performance, browser testing, and broad refactor
  guidance deferred until a specific loop context owns them.
- Keep unconverted bundle names as historical migration records only.
- Do not depend on root artifact files for current loop operation.

## Converted Skills

| Former Bundle               | Loop Representation                                                                   | Status    |
| --------------------------- | ------------------------------------------------------------------------------------- | --------- |
| `source-driven-development` | `skill/source-driven-development/` and `agents/source-evidence-reviewer.yaml`         | converted |
| `deprecation-and-migration` | `skill/deprecation-and-migration/` and `agents/migration-compatibility-reviewer.yaml` | converted |
| `code-review-and-quality`   | `skill/code-review-and-quality/` and `agents/quality-reviewer.yaml`                   | converted |

## Deferred Code Skills

| Former Bundle                   | Suggested Handling                                            | Reason                                                                                                                                                              |
| ------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `code-simplification`           | Removed from current engineering operation                    | covered by `code-review-and-quality` readability review and `incremental-implementation` scope discipline until a simplification-specific output contract is needed |
| `test-driven-development`       | Merge into refactor test strategy for current work            | overlaps with `behavior-preserving-test-design`; no separate engineering test-strategy role yet                                                                     |
| `spec-driven-development`       | Removed from current engineering operation                    | overlaps with `planning-and-task-breakdown`, `context-engineering`, and source-backed implementation planning                                                       |
| `debugging-and-error-recovery`  | Defer to a future diagnostic or runtime-support context       | needs a stable `root-cause-debug-report` style output contract and validation owner                                                                                 |
| `browser-testing-with-devtools` | Defer to frontend/design validation context                   | requires browser runtime tooling, untrusted browser data rules, and visual/runtime validation ownership                                                             |
| `ci-cd-and-automation`          | Defer to `cicd` context                                       | delivery automation should stay separate from general engineering review                                                                                            |
| `git-workflow-and-versioning`   | Merge selectively into common source-control governance later | overlaps with source-control and branch operation governance; do not create an engineering git role                                                                 |
| `performance-optimization`      | Defer to performance context                                  | needs measurement baselines, profiling evidence, and performance-specific output contract                                                                           |
| `security-and-hardening`        | Defer to security context                                     | needs security-specific ownership, approval boundaries, and validation expectations                                                                                 |

## Slice 2 Classification Decisions

Status: completed.

Inspected former bundles:

- `code-simplification`
- `test-driven-development`
- `spec-driven-development`
- `debugging-and-error-recovery`

Decisions:

- `code-simplification` is not converted in this slice. Use
  `code-review-and-quality` for readability and complexity findings, and use
  `incremental-implementation` for behavior-preserving simplification slices.
- `test-driven-development` is not converted in this slice. For refactor work,
  use `artifacts/agents/refactor/skill/behavior-preserving-test-design/`.
  A broader engineering test strategy can be reconsidered if non-refactor work
  needs a distinct output contract.
- `spec-driven-development` is not converted in this slice. Use
  `planning-and-task-breakdown`, `context-engineering`, and plan documents until
  spec ownership becomes a separate loop context.
- `debugging-and-error-recovery` is not converted in this slice. It needs a
  diagnostic context or runtime-support package with a stable root-cause report
  contract before role promotion.

## Next Slice Candidates

- Decide whether `debugging-and-error-recovery` should seed a diagnostic agent
  context.
- Add report-only validation for `agents/*.yaml` profile shape if role profiles
  continue to accumulate.
- Review `git-workflow-and-versioning` against existing source-control
  governance before adding a new skill.

## Slice 3 Classification Decisions

Status: completed.

Inspected former bundles:

- `browser-testing-with-devtools`
- `ci-cd-and-automation`
- `git-workflow-and-versioning`
- `performance-optimization`
- `security-and-hardening`

Decisions:

- `browser-testing-with-devtools` is not converted into engineering. It should
  be reconsidered under frontend/design validation because it depends on browser
  runtime evidence and untrusted browser data boundaries.
- `ci-cd-and-automation` is not converted into engineering. It should be
  reconsidered under a `cicd` context or existing CI/CD plans.
- `git-workflow-and-versioning` is not converted into engineering. Compare its
  reusable guidance against source-control and branch operation governance
  before adding anything new.
- `performance-optimization` is not converted into engineering. It needs a
  performance context with baseline measurement and profiling contracts.
- `security-and-hardening` is not converted into engineering. It needs a
  security context with explicit approval boundaries and validation
  expectations.

Engineering quality review may flag browser, CI, git, performance, and security
risks. It does not own those specialist remediation loops.
