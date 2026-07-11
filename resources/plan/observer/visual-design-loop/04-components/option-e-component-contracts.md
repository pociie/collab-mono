# Option E Component Contracts

## Purpose

Define implementation-facing contracts for the first component workbench pass.

These contracts are derived from:

- `../03-option-e-component-extraction/option-e-component-registry.md`
- `../03-option-e-component-extraction/option-e-data-contract.md`
- `../03-option-e-component-extraction/option-e-design-token-map.md`

## Global Rules

- Do not use decorative badges or pills for status.
- Functional filters and buttons may use compact button-like controls.
- Severity must be readable as text, marker, row treatment, or rail.
- Focus must be separate from severity color.
- Long module paths must wrap or truncate intentionally.
- Every component must render default, selected, critical/degraded, loading, and empty behavior when relevant.

## Contracts

### `runtime-risk-overview`

- purpose: first risk summary after the page header
- data: `RuntimeRiskOverviewModel`
- visible children: summary card, context readiness, execution confidence, coordination blockers, workflow health, runtime error rate, recent impact
- required states: `default`, `critical`, `degraded`, `stale`, `loading`
- token roles: `surface.panel`, `status.danger`, `status.warning`, `status.success`, `text.metric`, `sparkline.semantic`
- tuning handles: card count, card density, severity rail strength, sparkline weight
- avoid: large decorative alert banners, status pills

### `module-priority-table`

- purpose: primary work surface for refactor priority
- data: `ModulePriorityTableModel`
- visible children: filters, header row, module rows, rank/identity/risk/context/confidence/static metric/action cells
- required states: `default`, `hover`, `focus`, `selected`, `critical`, `loading`, `empty`
- token roles: `table.row.height`, `table.cell.paddingX`, `surface.selected`, `status.rowTreatment`, `text.code`
- tuning handles: row height, column density, selected rail, action prominence
- avoid: hiding runtime confidence behind icons only

### `runtime-static-correlation-panel`

- purpose: explain why runtime risk and static quality point to the same modules
- data: `RuntimeStaticCorrelationModel`
- visible children: scatter plot, selected point, tooltip, insight cards
- required states: `default`, `selected`, `empty`, `loading`
- token roles: `chart.axis`, `chart.point.status`, `surface.panel`, `border.default`
- tuning handles: point size, tooltip density, insight hierarchy, axis label visibility
- avoid: decorative charts that cannot map points back to modules

### `architecture-signals-panel`

- purpose: summarize structural signals that support the refactor priority
- data: `ArchitectureSignalsModel`
- visible children: signal cards, architecture dashboard action
- required states: `default`, `warning`, `critical`, `loading`, `empty`
- token roles: `surface.panel`, `border.subtle`, `status.warning`, `status.danger`, `text.metric`
- tuning handles: card density, count prominence, action prominence
- avoid: turning all signals into equal visual weight

### `selected-module-detail-panel`

- purpose: explain the selected module with facts and evidence-backed risks
- data: `SelectedModuleDetailModel`
- visible children: header, status label, tabs, fact list, issue list
- required states: `default`, `selected`, `critical`, `loading`, `empty`
- token roles: `surface.panel`, `surface.inset`, `status.danger`, `text.code`, `border.subtle`
- tuning handles: fact density, issue marker prominence, tab clarity, path wrapping
- avoid: burying selected module identity under generic metadata

### `evidence-timeline-panel`

- purpose: show ordered runtime/static evidence that explains priority decisions
- data: `EvidenceTimelineModel`
- visible children: filter controls, event list, event row, source reference, footer action
- required states: `default`, `critical`, `warning`, `info`, `selected`, `focus`, `empty`
- token roles: `timeline.row.minHeight`, `timeline.time.width`, `status.marker`, `status.rowTreatment`, `text.code`
- tuning handles: marker prominence, time width, event row density, evidence note length
- avoid: animation that distracts from event reading order

### `refactor-recommendations-panel`

- purpose: convert diagnosis into practical refactor tasks
- data: `RefactorRecommendationsPanelModel`
- visible children: recommendation cards, impact/effort, rationale, action button, footer action
- required states: `default`, `hover`, `focus`, `selected`, `loading`, `empty`
- token roles: `surface.panel`, `surface.selected`, `border.default`, `status.impact`, `button.primary`
- tuning handles: queue density, action prominence, rationale length, impact/effort rhythm
- avoid: making AI proposal styling louder than evidence

### `system-status-strip`

- purpose: keep telemetry pipeline health visible after main decision surfaces
- data: `SystemStatusStripModel`
- visible children: data source, ingestion, trace storage, inspection, active alerts
- required states: `healthy`, `degraded`, `stale`, `disconnected`, `warning`, `critical`
- token roles: `surface.panel`, `divider.vertical`, `status.success`, `status.warning`, `status.danger`
- tuning handles: bottom density, status grouping, alert count prominence
- avoid: bottom strip behaving like a primary dashboard section
