# RuntimeRiskOverview

## Source

- componentId: `runtime-risk-overview`
- region: `R3`
- source image: `../../../01-style-directions/option-e.png`
- coordinates: `x:226 y:104 w:1287 h:123`

## Purpose

Top-level runtime trust and risk summary.

## Files

- `runtime-risk-overview.html`
  - HTML-managed source reference using CSS background positioning.
- `runtime-risk-overview-implementation.html`
  - editable DOM/CSS implementation at the original `1287 x 123` component size.
- `runtime-risk-overview-comparison.html`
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
- next recommended step: tune sparkline shape and card width distribution after nearby top/header components are implemented
