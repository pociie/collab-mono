# RefactorRecommendationsPanel

## Source

- componentId: `refactor-recommendations-panel`
- region: `R9`
- source image: `../../../01-style-directions/option-e.png`
- coordinates: `x:1028 y:596 w:485 h:310`

## Purpose

AI proposed refactor actions and supporting rationale.

## Files

- `refactor-recommendations-panel.html`
  - HTML-managed source reference using CSS background positioning.
- `refactor-recommendations-panel-implementation.html`
  - editable DOM implementation for recommendation cards, impact/effort, evidence refs, and actions.
- `refactor-recommendations-panel-comparison.html`
  - side-by-side source reference and editable implementation comparison.

## Rule

Do not create a per-component PNG by default.

## Data Contract

- `RefactorRecommendationsPanelModel`
- `recommendations[]`
- `generatedByAi`
- `generatorLabel`
- `footerAction`

## Tuning Handles

- recommendation card density
- impact/effort rhythm
- action button prominence
- rationale length
- evidence reference visibility
- AI proposal label restraint

## Current Status

- source reference: available
- editable implementation: available
- comparison: available
- next recommended step: review action prominence together with evidence timeline so proposals stay grounded in evidence
