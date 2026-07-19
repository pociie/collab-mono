# ArchitectureSignalsPanel

## Source

- componentId: `architecture-signals-panel`
- region: `R6`
- source image: `../../../01-style-directions/option-e.png`
- coordinates: `x:1284 y:235 w:229 h:349`

## Purpose

Static architecture signals supporting refactor priority.

## Files

- `architecture-signals-panel.html`
  - HTML-managed source reference using CSS background positioning.
- `architecture-signals-panel-implementation.html`
  - editable DOM implementation for structural signal cards and dashboard action.
- `architecture-signals-panel-comparison.html`
  - side-by-side source reference and editable implementation comparison.

## Rule

Do not create a per-component PNG by default.

## Data Contract

- `ArchitectureSignalsModel`
- `signals[]`
- `action`

## Tuning Handles

- signal card density
- count/value prominence
- migration debt danger emphasis
- warning vs neutral signal distinction
- architecture dashboard action prominence
- balance with `RuntimeStaticCorrelationPanel`

## Current Status

- source reference: available
- editable implementation: available
- comparison: available
- next recommended step: tune signal severity hierarchy after real static analysis thresholds are connected
