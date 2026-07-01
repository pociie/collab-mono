# SelectedModuleDetailPanel

## Source

- componentId: `selected-module-detail-panel`
- region: `R7`
- source image: `../../../01-style-directions/option-e.png`
- coordinates: `x:226 y:596 w:371 h:310`

## Purpose

Selected module identity, facts, tabs, and risk issues.

## Files

- `selected-module-detail-panel.html`
  - HTML-managed source reference using CSS background positioning.
- `selected-module-detail-panel-implementation.html`
  - editable DOM implementation for selected module identity, tabs, fact list, and risk issue list.
- `selected-module-detail-panel-comparison.html`
  - side-by-side source reference and editable implementation comparison.

## Rule

Do not create a per-component PNG by default.

## Data Contract

- `SelectedModuleDetailModel`
- `moduleId`, `moduleName`, `description`, `status`
- `tabs[]`
- `facts[]`
- `issues[]`

## Tuning Handles

- selected module title/status relationship
- tab density and active tab clarity
- fact label/value rhythm
- long path truncation vs wrapping
- issue marker prominence
- issue list density beside `EvidenceTimelinePanel`

## Current Status

- source reference: available
- editable implementation: available
- comparison: available
- next recommended step: tune this panel together with `evidence-timeline-panel` so selected module issues and timeline evidence do not repeat the same information at the same hierarchy
