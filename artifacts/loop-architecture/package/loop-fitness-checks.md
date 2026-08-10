# Loop Fitness Checks

## Purpose

This document defines checks that keep loop packages structurally reusable and aligned with common loop architecture.

Start checks as report-only.
Promote them to hard gates only after the rule is stable and accepted.

For governance strength, rule lifecycle, scorecards, and waivers, use
[Governance Fitness Management](../core/governance-fitness-management.md).

## Rule Strength

Loop fitness checks may use these states:

| State       | Meaning                                                      |
| ----------- | ------------------------------------------------------------ |
| Proposed    | Candidate check; source evidence is still being gathered     |
| Report-only | Produces evidence but does not block loop work               |
| Warning     | Visible and expected to be addressed, but non-blocking       |
| Strict      | Failure blocks the owning package or loop                    |
| Hard gate   | Failure blocks a broader workflow such as release or rollout |
| Retired     | Obsolete, duplicated, or replaced                            |

Promote only when the rule has owner, scope, evidence, known false-positive
behavior, validation output, rollback or waiver path, and loop-owner acceptance.

## Scorecard And Gate Separation

A fitness score explains health.
A blocking gate decides whether work can proceed.

Do not let an average score hide a blocking violation.
Reports should separate score, status, blocking violations, warnings, and
waivers.

## Package Shape Checks

Check that a loop package has:

- one structural entry document;
- a `skill/` directory when local skills are needed;
- no mandatory links to missing external plan documents;
- no deleted document references;
- no unresolved scaffold text;
- no current slice status encoded as permanent governance.

## Governance Checks

Check that the entry document separates:

- governance: how the loop is operated;
- guardrails: when the loop must stop or re-scope;
- references: what local files are guaranteed;
- source evidence: what must be discovered at runtime.

## Context Neutrality Checks

Check that the loop package:

- supports a work context, not one task;
- avoids naming one file or one slice as a permanent section;
- avoids hard-coded package manager commands unless the package explicitly owns that runtime;
- avoids context-specific rules in common loop architecture;
- keeps workstream-specific rules in the context package.

## Skill Checks

Check that local skills:

- have `SKILL.md`;
- have trigger-focused descriptions;
- link references directly;
- keep long material in `references/`;
- include scripts only when deterministic repeatability improves;
- run script smoke tests when scripts change.

## Suggested Report-Only Commands

These examples are intentionally generic.
Adapt them to the repository tooling.

```sh
find artifacts -name '*.md' -print
rg "TODO|\\[TODO" artifacts
rg "missing-document-name|deleted-document-name" artifacts
```

When a loop package has a local checker, prefer that checker.

## Standard Loop Architecture Scripts

Use these scripts when operating packages under `artifacts/`.

Check common architecture shape:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
```

Check a context-specific package:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_package.py <package-path>
```

Check markdown links:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts
```

Check registry consistency:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_registry.py
```

Check local skills:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_skills.py <package-path>
```

Check a normalized runtime operation snapshot before a completion claim:

```sh
python3 artifacts/loop-architecture/scripts/check_runtime_operation_convergence.py <snapshot.json>
python3 artifacts/loop-architecture/scripts/test_check_runtime_operation_convergence.py
```

This check is report-only and consumes evidence assembled through public
runtime read APIs. It does not inspect raw session databases, mutate
projections, resolve gates, or change worktree state.

Run combined report-only fitness:

```sh
python3 artifacts/loop-architecture/scripts/loop_fitness.py <package-path>
```

Use `--strict` only after the relevant rule has been accepted through lifecycle hardening.

## Fitness Report

A useful fitness report includes:

- checked package path;
- selected governance layer and rule strength;
- missing guaranteed references;
- duplicate or stale documents;
- context-specific rules found in common architecture;
- common rules found in context package;
- operation convergence findings when a runtime snapshot is supplied;
- recommended next cleanup slice.
