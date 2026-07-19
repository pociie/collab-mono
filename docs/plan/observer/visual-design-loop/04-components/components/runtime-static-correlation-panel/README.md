# RuntimeStaticCorrelationPanel

## Source

- componentId: `runtime-static-correlation-panel`
- region: `R5`
- source image: `../../../01-style-directions/option-e.png`
- coordinates: `x:948 y:235 w:327 h:349`

## Purpose

Runtime/static risk relationship and selected point explanation.

## Files

- `runtime-static-correlation-panel.html`
  - HTML-managed source reference using CSS background positioning.
- `runtime-static-correlation-panel-implementation.html`
  - editable SVG/DOM implementation for correlation plot, selected point tooltip, and insight cards.
- `runtime-static-correlation-panel-comparison.html`
  - side-by-side source reference and editable implementation comparison.

## Rule

Do not create a per-component PNG by default.

## Data Contract

- `RuntimeStaticCorrelationModel`
- `points[]`
- `correlation`
- `axis`
- `labels`
- `selectedTooltip`
- `insights[]`

## Tuning Handles

- chart axis label density
- point size and severity tone
- selected point prominence
- selected tooltip detail density
- insight card hierarchy
- relationship with selected module row/detail

## Current Status

- source reference: available
- editable implementation: available
- comparison: available
- next recommended step: tune selected point and tooltip together with `ModulePriorityPanel` row selection and `SelectedModuleDetailPanel`
