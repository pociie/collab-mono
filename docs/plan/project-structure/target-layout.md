# Project Structure Target Layout

## Purpose

This document records the initial target-layout decision frame for the project
structure reorganization loop. It is intentionally conservative: no source move
is approved by this document alone.

## Target Layout Principles

- Keep public package names stable unless a separate model-change slice
  approves a rename.
- Prefer source-root vocabulary that describes ownership rather than runtime
  accident.
- Preserve the existing hexagonal package shape inside domain and service
  packages: `domain/`, `application/`, `adapters/`, and `composition/`.
- Keep apps as runtime composition surfaces.
- Keep reusable domain judgment outside app runtimes.
- Keep generic service-subdomain packages distinct from core domain packages.
- Keep tools separate from production runtimes.
- Keep generated or managed artifacts separate from source architecture.

## Candidate Source-Root Vocabulary

```text
apps/
  components/          backend or component runtime apps
  web/                 frontend apps and web-only shared packages
core-domain/           core feature/domain packages
generic-sub-domain/    reusable service-subdomain packages
shared/                shared engine and cross-cutting source libraries
tools/                 local developer, observer, and design tools
config/                build, CI, deploy, lint, and formatting configuration
resources/             plans, loop packages, reusable skills, fixtures
artifacts/             managed runtime artifacts and generated package outputs
e2e/                   end-to-end validation package
```

This vocabulary matches the current `origin/main` shape closely enough to allow
small compatibility-preserving slices.

## Resolved Rename Decisions

These app package naming decisions are resolved for the current structure:

- `apps/components/generic-sub-domain/admin` uses `@collab/app-admin`.
- `apps/components/generic-sub-domain/board` uses `@collab/app-board`.

Remaining questions need evidence before any file move or package rename:

- Should `generic-sub-domain/` remain the source-root name when package names
  use `@collab/service-*`?
- Should `apps/web/live-design-sync` and `apps/web/metrix-observer` be root
  workspaces?
- Should root `tsconfig.json` references intentionally exclude web apps, tools,
  and e2e packages?

Each remaining question should become its own bounded slice when selected.

## Compatibility Policy

During structure moves:

- package `name` fields remain stable by default;
- old public exports remain available until consumers migrate;
- app start scripts and CI commands must keep working or be updated in the same
  slice;
- TypeScript references and path aliases must be updated with the move;
- Turbo filters should continue to target package names, not transient paths;
- public contract changes require an explicit compatibility note.

## Initial Slice Queue

1. Package-path vocabulary decision for remaining service-subdomain packages.
2. Workspace membership audit for web packages with package manifests.
3. Root TypeScript reference policy audit.
4. `@collab/*` import facade audit.
5. First behavior-preserving file move only after one of the above decisions
   has validation coverage.

## Validation Expectations

Artifact-only updates:

```sh
python3 resources/artifacts/loop-architecture/scripts/loop_fitness.py resources/artifacts/agents/project-structure
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/artifacts
python3 resources/artifacts/loop-architecture/scripts/check_loop_registry.py
```

Future code-move slices:

```sh
npm run typecheck
npx turbo run build --filter=<affected-package>...
npx turbo run test --filter=<affected-package>...
npm run fitness
```

Record Node/npm engine mismatches when local tooling differs from repository
requirements.
