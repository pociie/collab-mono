# Module Priority Table Anatomy Promotion Decision

## Decision

Promote `module-priority-table` as the first component with a tool-managed
anatomy graph in `tools/design-editor`.

The promoted graph is contract-first and limited to stable selectors already
present in `apps/web/agent-runtime-observer/src/components/module-priority/ModulePriorityTable.tsx`.

## Promoted Capabilities

- Component anatomy tree in the design editor left rail.
- Element target selection for root, containers, table sections, row groups,
  state rows, cells, text slots, and metric slots.
- Selector-aware runtime measurement through the observer preview bridge.
- Selector-aware highlight operations.
- Preview-only visibility operations for targets that explicitly allow
  `visibility`.
- Dynamic runtime text remains content-edit blocked.

## Validation Evidence

- `npm --prefix tools/design-editor run typecheck`
- `npm --prefix tools/design-editor run smoke:shell`
- `npm --prefix tools/design-editor run smoke:preview-host`

Smoke artifacts:

- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/tools-design-editor-shell-smoke.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/tools-design-editor-preview-host-smoke.json`

## Remaining Promotion Gates

- Add runtime measurement export for all promoted selectors, not only the smoke
  path target.
- Promote individual header and metric cell selectors if users need per-column
  editing.
- Bind element-level style controls to each target instead of using only
  component-level style manifest controls.
- Keep delete and reorder blocked until source structure mapping and approval
  gates exist.
