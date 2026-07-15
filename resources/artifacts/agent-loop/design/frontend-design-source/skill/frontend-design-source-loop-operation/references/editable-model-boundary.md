# Editable Model Boundary

Use this reference when deciding whether a component contract can be exposed to
a design editor or source apply tool.

## Editable Readiness Levels

| Level | Meaning |
|---|---|
| `documented` | The design contract exists, but no editor selector or adapter is available. |
| `preview-only` | The design editor can preview changes without writing source. |
| `source-apply-ready` | The edit has bounded files, selectors, validation, and approval path. |
| `blocked` | Missing selector, adapter, source owner, validation, or product decision. |

## User-Facing Editor Rule

Editor UI should expose design concepts, not internal loop labels.

Use labels like:

- Spacing
- Size
- Alignment
- Typography
- Color
- Border
- Radius
- Shadow
- State
- Content
- Visibility

Avoid labels like:

- `module-priority-table`
- `density-rhythm`
- `color-surface-state`
- `data-slot`
- `contract node`
- `adapter map`

Internal labels may remain in diagnostics, logs, generated artifacts, or
developer-only inspector output.

## Source Apply Boundary

Source apply is ready only when all are known:

- target component selector;
- editable property and allowed values;
- source file or adapter owner;
- rollback behavior;
- validation command or manual validation owner;
- approval requirement.

If one is missing, keep the edit preview-only or blocked.
