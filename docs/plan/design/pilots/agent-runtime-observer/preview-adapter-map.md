# Preview Adapter Map

Preview adapters apply reversible visual changes to the running app without mutating source files.

## Adapter Strategy

| Adapter | Target | Preview Mechanism | Notes |
|---|---|---|---|
| `css-variable-override` | component-level tokens | set scoped CSS variables on selected root node | Preferred first mechanism |
| `class-toggle` | mode or density states | add/remove dev-only preview class | Use for compact/standard/spacious modes |
| `attribute-toggle` | selected or state preview | set temporary data attribute | Must be reversible |
| `inline-style-override` | one-off measurement preview | set temporary style property | Use sparingly; source apply must map to a real token or class |

## Pilot Preview Properties

| Component | Property | Adapter | Source Apply Readiness |
|---|---|---|---|
| `module-priority-table` | row density | `class-toggle` intent, implemented through scoped CSS variable preview | source apply planned |
| `module-priority-table` | column min width | `css-variable-override` | source apply planned |
| `module-priority-table` | cell horizontal padding | `css-variable-override` | source apply planned |
| `module-priority-table` | selected row tone | `css-variable-override` | source apply planned |
| `runtime-static-correlation` | chart grid opacity | `css-variable-override` | source apply planned |
| `runtime-static-correlation` | point scale | `css-variable-override` | source apply planned |
| `runtime-static-correlation` | tooltip density | `css-variable-override` | source apply planned |
| `runtime-static-correlation` | insight card density | `css-variable-override` | source apply planned |
| `selected-module-detail` | tab rhythm | `css-variable-override` | source apply planned |
| `selected-module-detail` | fact grid density | `css-variable-override` | source apply planned |
| `selected-module-detail` | issue row density | `css-variable-override` | source apply planned |
| `evidence-timeline` | row density | `css-variable-override` | source apply planned |
| `evidence-timeline` | marker size | `css-variable-override` | source apply planned |
| `evidence-timeline` | source label width | `css-variable-override` | source apply planned |
| `evidence-timeline` | summary rhythm | `css-variable-override` | source apply planned |
| `runtime-risk-overview` | card density | `css-variable-override` | source apply planned |
| `runtime-risk-overview` | metric value scale | `css-variable-override` | source apply planned |
| `runtime-risk-overview` | sparkline style | `css-variable-override` | source apply planned |
| `system-status-strip` | strip density | `css-variable-override` | source apply planned |
| `system-status-strip` | item minimum width | `css-variable-override` | source apply planned |
| `system-status-strip` | progress bar style | `css-variable-override` | source apply planned |
| `system-status-strip` | alert chip density | `css-variable-override` | source apply planned |

## Preview Gate

No source patch should be generated until:

- preview patch is reversible;
- affected component selector is stable;
- dynamic data slots are not modified;
- write scope is known;
- validation gate is defined or explicitly blocked.

## Implemented Preview Scaffold

| Item | Path | Notes |
|---|---|---|
| editable node metadata | `tools/agent-runtime-observer/src/contracts/editableDesignModel.ts` | First node covers `module-priority-table` density, width, padding, and selected tone |
| dev-only preview provider | `tools/agent-runtime-observer/src/components/design-editor/DesignPreviewProvider.tsx` | Enabled only in Vite dev mode with `?designEditor=1`; supports node selection across table, chart, selected detail, timeline, runtime risk, and system status |
| selected component overlay | `tools/agent-runtime-observer/src/components/design-editor/DesignPreviewProvider.tsx` | Measures the selected root component selector and draws a live non-interactive canvas outline |
| editable property target overlays | `tools/agent-runtime-observer/src/components/design-editor/DesignPreviewProvider.tsx` | Deduplicates editable property target selectors, draws live clickable overlays for repeated visible matches, supports modifier-click multi-selection, reflects selected targets in the inspector, queues selected overlay target groups while preserving target property ids, overlay ids, and selectors, persists requests in dev-only localStorage, and exports `live-queue-snapshot.json` through the overlay smoke |
| preview CSS variables | `tools/agent-runtime-observer/src/styles.css` | Table, chart, selected detail, timeline, runtime risk, and system status variables are backed |
