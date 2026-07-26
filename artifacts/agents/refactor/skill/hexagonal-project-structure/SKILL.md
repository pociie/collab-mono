---
name: hexagonal-project-structure
description: Use when Codex must create, review, or refactor a TypeScript/NestJS feature module so its project structure consistently follows hexagonal architecture: public facades, inbound/read-model/composition entries, domain/application/adapters/composition layers, capability-based use-case grouping, dependency direction, generated-file exclusions, and architecture fitness checks. Trigger for requests about module folder layout, public export boundaries, deep import prevention, application helper classification, composition roots, DDD/hexagonal governance, or keeping structures consistent across modules.
---

# Hexagonal Project Structure

Use this skill to keep feature modules structurally consistent while preserving current behavior and public contracts.

## Core Rules

- Start from module responsibility and public consumers before moving files.
- Treat root public facades as the module boundary; external consumers should not deep-import internals.
- Keep `domain/`, `application/`, `adapters/`, and `composition/` responsibilities separate.
- Group `application/use-cases/` by external capability or use-case family, not by helper type or current filename habit.
- Keep concrete technology in adapters or composition, never in domain.
- Let composition choose concrete implementations and wire dependencies; application consumes ports and domain behavior.
- Do not treat generated folders such as `dist/`, `.turbo/`, coverage, or `node_modules/` as source architecture.
- Add or update governance checks when the same structural rule should stay true over time.

## Workflow

1. Inspect the module root, public facade files, layer directories, and package exports.
2. Classify source files with [references/structure-rules.md](references/structure-rules.md).
3. Identify structural drift: deep imports, root barrel bloat, misplaced helpers, adapter leaks, domain technology imports, or generated files treated as source.
4. Propose the smallest behavior-preserving structural slice.
5. Move or re-export through compatibility wrappers only when public consumers remain stable.
6. Update or add tests and fitness checks using [references/validation-checks.md](references/validation-checks.md).
7. Report changed boundaries, preserved public contracts, validation evidence, and remaining migration targets.

## Detailed References

- Use [references/hexagonal-module-design.md](references/hexagonal-module-design.md) when a slice needs layer responsibility, public surface, use-case, port, factory, or policy design guidance before moving files.
- Use [references/structure-drift-patterns.md](references/structure-drift-patterns.md) when diagnosing legacy drift such as scattered discriminator switches, god gateway/controller files, public facade bloat, procedural use-cases, or generic folder buckets.
- Use [references/operational-checkpoints.md](references/operational-checkpoints.md) when deciding whether a design rule should become a report-only or hard governance check.

## Scripts And Hooks

- Use `scripts/check_hexagonal_structure.py <module>` for report-only structure audits before and after structural refactors.
- Use `--strict` only after the team has accepted the rule as hard governance; during migration, use report output as a backlog of violations.
- Use [references/structure-hooks.md](references/structure-hooks.md) around file moves, public facade changes, dependency rewrites, and composition changes.

## Validation

- Prefer search checks for forbidden imports and root facade leaks.
- Run typecheck after moving files or changing exports.
- Run focused tests for affected use-case, domain, or adapter behavior.
- Use architecture/fitness checks when a rule should become permanent.
- State explicitly when only documentation or skill files changed and code tests were not run.

## Avoid

- Do not move files only to make the tree look clean.
- Do not expose `domain/**`, `application/use-cases/**`, or concrete `adapters/**` from a public root unless the module intentionally defines that as public contract.
- Do not put SDK, CLI, filesystem, HTTP, NestJS, storage, or provider details into domain.
- Do not let application use-cases instantiate concrete adapters, policies, or domain services directly.
- Do not add generic folders such as `utils`, `helpers`, or `services` when a domain capability name is available.
- Do not enforce every rule at once during migration; treat old violations as migration targets and new violations as regressions.
