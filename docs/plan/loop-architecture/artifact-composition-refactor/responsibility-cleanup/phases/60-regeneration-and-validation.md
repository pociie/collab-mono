# Phase 60: Regeneration And Validation

## Owner And Goal

The integration owner regenerates all inventory, documentation, portfolio,
semantic graph, replay, and evolution projections in dependency order and
validates the exact final tree.

## Required Checks

- Hook responsibility catalog checker and tests;
- phase Workflow composition checker and tests;
- reusable artifact inventory checker and tests;
- documentation surface and architecture-domain coverage checks;
- Loop Architecture checker registry and central runner;
- affected runtime/tool-adapter focused tests;
- `npm run typecheck`, `npm run fitness`, Prettier, and `git diff --check`.

## Exit

The phase exits with a validated local candidate only. Passing checks grant no
runtime activation, external effect, acceptance, integration, publication, or
settlement authority.
