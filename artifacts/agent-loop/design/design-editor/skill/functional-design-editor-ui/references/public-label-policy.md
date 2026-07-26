# Public Label Policy

Use this reference when labels, chips, headings, control groups, queue cards, or
selected-element summaries are added to `tools/design-editor`.

## Label Boundary

Default UI labels must describe the editing purpose. Internal ids are allowed in
diagnostics, logs, artifacts, source maps, ARIA metadata when useful, and tests.

| Internal Shape | Public Label |
|---|---|
| `module-priority-table` | Module priority table |
| `runtime-static-correlation` | Runtime and static correlation |
| `selected-module-detail` | Selected module detail |
| `evidence-timeline` | Evidence timeline |
| `runtime-risk-overview` | Runtime risk overview |
| `system-status-strip` | System status strip |
| `density-rhythm` | Density |
| `layout` | Layout |
| `color-surface-state` | Color & state |
| `module-table-density` | Table density |
| `module-table-min-width` | Minimum table width |
| `module-table-cell-padding` | Cell padding |
| `module-table-selected-row-tone` | Selected row state |
| `--module-table-min-width` | Minimum table width |
| `[data-component='module-priority-table']` | Module priority table |

## Rendering Rules

- Headings should name the user task: `Selected element`, `Design settings`,
  `Layout`, `Color & state`, `Queue`.
- Rows and controls should use noun phrases: `Row height`, `Cell padding`,
  `Minimum width`, `Selected border`.
- Status chips should use workflow language: `Preview only`, `Needs approval`,
  `Blocked`, `Ready for review`.
- Technical identifiers may appear behind a disclosure named `Technical details`
  or inside a diagnostics panel.
- If a label is generated from an id, pass it through a central label formatter
  or explicit dictionary before rendering.

## Review Checklist

- The primary UI still makes sense to someone who does not know the codebase.
- No raw CSS variable, selector, source adapter, artifact id, or model id is
  shown as a primary label.
- The label tells the user what they can change, not where the value is stored.
- Diagnostics retain raw ids where they help developers reconcile artifacts.
