# SystemStatusStrip

## Source

- componentId: `system-status-strip`
- region: `R10`
- source image: `../../../01-style-directions/option-e.png`
- coordinates: `x:226 y:934 w:1287 h:63`

## Purpose

Telemetry pipeline health and active alert summary.

## Files

- `system-status-strip.html`
  - HTML-managed source reference using CSS background positioning.
- `system-status-strip-implementation.html`
  - editable DOM implementation for telemetry health, trace storage, inspection status, and active alerts.
- `system-status-strip-comparison.html`
  - source reference and editable implementation comparison.

## Rule

Do not create a per-component PNG by default.

## Data Contract

- `SystemStatusStripModel`
- `dataSource`
- `ingestionRate`
- `traceStorage`
- `inspectionStatus`
- `activeAlerts`

## Tuning Handles

- bottom strip density
- divider rhythm
- status grouping
- alert count prominence
- connected/stale/disconnected distinction
- secondary visual hierarchy below main dashboard sections

## Current Status

- source reference: available
- editable implementation: available
- comparison: available
- next recommended step: add stale/disconnected and warning/critical variants during state and interaction work
