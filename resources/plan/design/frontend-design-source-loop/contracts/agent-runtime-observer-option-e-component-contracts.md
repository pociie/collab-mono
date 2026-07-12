# Agent Runtime Observer Option E Component Contracts

This contract set promotes the first six `agent-runtime-observer` pilot components from the broad observer visual archive into the compact design source loop.

Source JSON:

- `resources/plan/design/frontend-design-source-loop/contracts/agent-runtime-observer-option-e-component-contracts.json`

Primary source references:

- `resources/plan/observer/visual-design-loop/04-components/option-e-component-contracts.md`
- `resources/plan/observer/visual-design-loop/03-option-e-component-extraction/option-e-data-contract.md`
- `resources/plan/observer/visual-design-loop/03-option-e-component-extraction/option-e-design-token-map.md`
- `resources/plan/design/editor-model/agent-runtime-observer-editable-map.md`
- `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/visual-loop-migration-audit.json`

## Contract Rules

- Exact runtime metric values are not part of the design target.
- Component anatomy, slot roles, reading order, state coverage, density, scroll policy, and token roles are part of the design target.
- Every component keeps `exactValuesRequired: false` and explicitly lists dynamic or masked slots.
- Generated scorecards, screenshots, and dispatch queues remain validation evidence rather than source design truth.

## Component Summary

| Component | Region | Density | Scroll Policy | Dynamic Slot Policy |
|---|---|---|---|---|
| `module-priority-table` | primary work surface | compact | internal | module identity, paths, percentages, and static metrics may differ |
| `runtime-static-correlation` | analysis column | standard | none | point positions, tooltip modules, and insight summaries may differ |
| `selected-module-detail` | investigation detail | standard | internal | selected module title, facts, and issues may differ |
| `evidence-timeline` | investigation evidence | compact | internal | event title, summary, timestamp, and source reference may differ |
| `runtime-risk-overview` | top runtime summary | compact | responsive | metric values, helper text, and sparkline points may differ |
| `system-status-strip` | bottom system health strip | compact | responsive | status values, progress values, and alert counts may differ |

## Promoted Stable Signals

### `module-priority-table`

- Stable: table grid, filter controls, selected row treatment, column readability, internal horizontal scroll.
- Dynamic: module names, module paths, readiness/confidence percentages, fan-in/out, cycle, hotspot, and test ratio values.
- Validation: visible columns, no right-edge clipping, readable row density, selected row state.

### `runtime-static-correlation`

- Stable: chart frame, grid, semantic points, selected tooltip density, insight card hierarchy.
- Dynamic: point coordinates, selected module identity, correlation summaries.
- Validation: grid visibility, point treatment, tooltip density, insight layout.

### `selected-module-detail`

- Stable: selected identity region, tabs, fact grid, issue list, internal scroll.
- Dynamic: module identity, fact values, related issue text.
- Validation: tab readability, fact hierarchy, issue layout.

### `evidence-timeline`

- Stable: filter controls, ordered event list, marker hierarchy, source reference width, summary rhythm.
- Dynamic: event text, timestamps, source references.
- Validation: row density, marker hierarchy, source width, summary clipping.

### `runtime-risk-overview`

- Stable: repeated metric card anatomy, severity treatment, metric hierarchy, sparkline role.
- Dynamic: metric values, helper copy, trend samples.
- Validation: card rhythm, metric value hierarchy, sparkline weight.

### `system-status-strip`

- Stable: compact status cells, trace storage progress treatment, alert grouping, divider rhythm.
- Dynamic: status values, progress percentages, alert counts.
- Validation: strip height, horizontal overflow, progress style, alert grouping.

## Next Promotion Work

- Promote `architecture-signals` and `refactor-recommendations` when the editor exposes them as editable nodes.
- Promote shell components only after shell navigation and top control bar editability is in scope.
- Keep `option-e.png` as visual reference only; do not promote static mock values into live-data requirements.
