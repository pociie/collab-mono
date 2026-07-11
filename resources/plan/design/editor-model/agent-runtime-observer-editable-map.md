# Agent Runtime Observer Editable Map

This map translates `tools/agent-runtime-observer/` into editable design nodes for the first pilot.

## Source Inputs

| Input | Path |
|---|---|
| component registry | `tools/agent-runtime-observer/src/contracts/optionEComponentRegistry.ts` |
| anatomy schema | `tools/agent-runtime-observer/src/contracts/optionEAnatomySchema.ts` |
| value masking | `tools/agent-runtime-observer/src/contracts/optionEValueMasking.ts` |
| scorecard | `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-scorecard.json` |
| subpart matrix | `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-subpart-matrix.json` |
| dispatch queue | `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-dispatch-queue.json` |

## Initial Editable Nodes

| Node | Selector | Primary Editable Properties | Required Before Source Apply |
|---|---|---|---|
| `module-priority-table` | `[data-component='module-priority-table']` | density, row height, column min width, selected row tone, horizontal overflow policy | preview adapter and table write scope |
| `runtime-risk-overview` | `[data-component='runtime-risk-overview']` | card density, sparkline weight, severity tone, metric typography | metric value masking confirmation |
| `runtime-static-correlation` | `[data-component='runtime-static-correlation']` | chart grid, axis label role, point size, tooltip density, insight card layout | chart subpart preview mapping |
| `selected-module-detail` | `[data-component='selected-module-detail']` | tab rhythm, fact grid density, issue row layout, action placement | tab content slot map |
| `evidence-timeline` | `[data-component='evidence-timeline']` | row density, marker size, source label width, summary line clamp | timeline row preview mapping |
| `system-status-strip` | `[data-component='system-status-strip']` | strip height, item density, progress bar style, alert chip tone | status slot masking |

## Known Gaps

| Gap | Classification | Owner | Next Action |
|---|---|---|---|
| first pilot editable property metadata is exported and schema-shaped, but not yet generated directly from a formal AST transformer | `editable-model-gap` | design editor tool | keep `design-editor:export-editable-model` passing and replace regex extraction with a typed compiler/AST export if the model grows |
| accepted preview state is exported, reviewable, and promoted into source apply work packets, but coordinator approval remains a manual artifact-level decision | `approval-workflow-gap` | design editor tool | keep preview review, readiness, decision packet, proposal, and dry-run apply artifacts in sync before enabling destructive writes |
| accepted preview can generate source patch plans and source apply work packets, but coordinator-approved destructive source application is not implemented | `source-apply-gap` | design editor tool | create approved apply/revert execution for bounded CSS variable operations after approval artifacts explicitly allow the requested mode |
| validation output is visible in the editor as a current-run summary and artifact-backed score comparison, but not live-updated from post-apply audit execution | `validation-gap` | visual parity remediation loop + design editor tool | connect run-level validation result and score delta updates to the editor after approved source apply |
