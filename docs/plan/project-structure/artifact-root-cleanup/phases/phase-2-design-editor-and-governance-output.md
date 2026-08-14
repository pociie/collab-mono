# Phase 2: Design Editor And Governance Output

## Entry Gate

Phase 1 replacement roots are implemented without widening public packages.

## Owned Scope

- `apps/agent/collab-agent-mcp/src/design-editor/**`
- `apps/tools/{design-editor,agent-runtime-observer}/**`
- `governance/refactor-coupling/**`

## Completion Contract

- Mutable Design Editor runs use `.collab/runtime/design-editor/runs/**`.
- Run directories are created on first write and are not discovered through a
  retained historical default directory.
- Refactor coupling reports use `.tmp/governance/refactor-coupling/**` and do
  not recreate `resources/**`.

## Validation

- Design Editor, observer, and MCP package tests and typechecks.
- Refactor coupling report and fitness commands succeed from a missing output.

## Rollback And Successor

Keep legacy roots intact if a reader remains. On acceptance, continue to Phase 3.
