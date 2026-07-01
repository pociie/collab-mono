# ModulePriorityPanel

## Source

- componentId: `module-priority-panel`
- region: `R4`
- source image: `../../../01-style-directions/option-e.png`
- coordinates: `x:226 y:235 w:710 h:349`

## Purpose

Primary refactor ranking table and filters.

## Files

- `module-priority-panel.html`
  - HTML-managed source reference using CSS background positioning.
- `module-priority-panel-implementation.html`
  - editable DOM/CSS implementation at the original `710 x 349` component size.
- `module-priority-panel-comparison.html`
  - side-by-side source reference and editable implementation review page.

## Rule

Do not create a per-component PNG by default.

When tuning this component, update:

- `../../option-e-component-tuning-log.md`
- `../../option-e-component-contracts.md` when the contract changes

## Current Status

- source reference: complete
- editable implementation: first tuning pass complete
- comparison page: includes match, remaining tuning, and accepted difference review sections
- next recommended step: either one more visual tuning pass or move the same implementation pattern to `runtime-risk-overview`
