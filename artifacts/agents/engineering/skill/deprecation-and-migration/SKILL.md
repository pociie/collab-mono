---
name: deprecation-and-migration
description: Use when a loop must replace, deprecate, migrate, or remove old APIs, public exports, packages, files, features, or implementations while preserving consumers and validation evidence.
---

# Deprecation And Migration

Use this skill to move consumers from old surfaces to replacement surfaces
without hidden breakage.

## Core Rules

- Do not deprecate a surface without identifying its replacement or retention
  reason.
- Measure or search for consumers before removing code, exports, routes, package
  names, or runtime entrypoints.
- Prefer advisory deprecation unless risk or maintenance cost justifies a hard
  removal path.
- Preserve compatibility wrappers, re-exports, or adapters while consumers
  migrate.
- Separate replacement construction, consumer migration, and old-surface removal
  into reviewable slices.
- Do not mark removal complete until references, tests, docs, and configuration
  are checked.

## Workflow

1. Identify the old surface and the proposed replacement.
2. Search for current consumers and public contract exposure.
3. Decide whether the migration is advisory, compulsory, or deferred.
4. Add compatibility support before changing consumers when public usage is
   possible.
5. Migrate consumers in bounded slices.
6. Validate old and replacement behavior where compatibility matters.
7. Remove old code only after zero-consumer evidence is available.

## Migration Patterns

- Compatibility re-export: keep public imports stable while source files move.
- Adapter: preserve an old interface while delegating to a new implementation.
- Feature flag: switch consumers gradually when runtime behavior is risky.
- Strangler migration: route traffic or calls incrementally to the replacement.
- Deferred retention: document the owner and reason when removal is not yet
  safe.

## Detailed References

- Use [references/legacy-structure-refactoring.md](references/legacy-structure-refactoring.md) when removing old folders, root barrels, path aliases, package exports, or legacy public surfaces after a project-structure refactor.

## Migration Record

This skill was converted from the former `deprecation-and-migration` code
bundle. Use [references/legacy-source.md](references/legacy-source.md) when
migration rationale is needed.

## Reporting

Report:

- old surface and replacement surface;
- consumer evidence;
- compatibility plan;
- migration type;
- validation evidence;
- removal readiness or deferred retention reason.
