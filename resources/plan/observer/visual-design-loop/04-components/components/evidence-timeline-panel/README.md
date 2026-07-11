# EvidenceTimelinePanel

## Source

- componentId: `evidence-timeline-panel`
- region: `R8`
- source image: `../../../01-style-directions/option-e.png`
- coordinates: `x:606 y:596 w:411 h:310`

## Purpose

Ordered runtime/static evidence event sequence.

## Files

- `evidence-timeline-panel.html`
  - HTML-managed source reference using CSS background positioning.
- `evidence-timeline-panel-implementation.html`
  - editable DOM/CSS implementation at the original `411 x 310` component size.
- `evidence-timeline-panel-comparison.html`
  - side-by-side source reference and implementation review page.

## Rule

Do not create a per-component PNG by default.

When tuning this component, update:

- `../../option-e-component-tuning-log.md`
- `../../option-e-component-contracts.md` when the contract changes

## Current Status

- source reference: complete
- editable implementation: initial implementation complete
- comparison page: includes match, remaining tuning, and accepted difference review sections
- next recommended step: tune event row density and source reference prominence after selected-module-detail is implemented
