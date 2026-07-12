# Option E Repeated Components

## Purpose

Define repeated component families extracted from the completed Option E section implementations.

This document starts Phase 4 of `option-e-implementation-sequence.md`: repeated structures should become explicit before state variants, responsive layout, and final app implementation.

## Source Inputs

- `components/runtime-risk-overview/runtime-risk-overview-implementation.html`
- `components/module-priority-panel/module-priority-panel-implementation.html`
- `components/runtime-static-correlation-panel/runtime-static-correlation-panel-implementation.html`
- `components/architecture-signals-panel/architecture-signals-panel-implementation.html`
- `components/selected-module-detail-panel/selected-module-detail-panel-implementation.html`
- `components/evidence-timeline-panel/evidence-timeline-panel-implementation.html`
- `components/refactor-recommendations-panel/refactor-recommendations-panel-implementation.html`
- `components/system-status-strip/system-status-strip-implementation.html`
- `../03-option-e-component-extraction/option-e-component-tree.md`
- `../03-option-e-component-extraction/option-e-design-token-map.md`

## Extraction Rule

Extract a repeated component only when it owns at least one of these:

- repeated visual structure across a section;
- repeated data shape;
- state or severity variants;
- keyboard/focus behavior;
- implementation reuse in two or more places;
- a tuning handle that should be adjusted independently.

Do not split decorative fragments or purely layout-only wrappers.

## Component Families

| Family | Repeated Components | Source Sections | Data Shape | Required Variants | Token Roles |
|---|---|---|---|---|---|
| `PanelHeader` | section title, optional label, menu/action | all section panels | `PanelHeaderModel` | default, with action, with status | `text.label`, `surface.panel`, `border.subtle` |
| `MetricCard` | runtime summary card, sparkline card | `RuntimeRiskOverview` | metric card model | neutral, success, warning, danger, with sparkline | `text.metric`, `status.*`, `sparkline.semantic` |
| `CompactFilterControl` | module filters, timeline filters | `ModulePriorityPanel`, `EvidenceTimelinePanel` | `{ id, label, active, count? }` | default, active, disabled, focus | `control.height.sm`, `border.default`, `focus.ring` |
| `DataTableRow` | module priority rows | `ModulePriorityPanel` | `ModulePriorityRowModel` | default, selected, critical, hover, focus | `table.row.height`, `surface.selected`, `status.rowTreatment` |
| `MetricCell` | context, confidence, fan-in/out, cycles, hotspot, test ratio | `ModulePriorityPanel` | scalar metric value | neutral, success, warning, danger, selected | `text.metric`, `status.*`, `table.cell.paddingX` |
| `InsetFactRow` | selected module facts | `SelectedModuleDetailPanel` | `{ label, value, tone? }` | neutral, warning, danger, code value | `surface.inset`, `text.code`, `border.subtle` |
| `IssueRow` | module risk issue, evidence event | `SelectedModuleDetailPanel`, `EvidenceTimelinePanel` | issue/event model | info, warning, danger, selected, focus | `status.marker`, `status.rowTreatment`, `text.body` |
| `SourceReference` | source refs and evidence refs | `EvidenceTimelinePanel`, `RefactorRecommendationsPanel` | string refs | inline, truncated, focus/openable | `text.code`, `surface.inset`, `border.subtle` |
| `SignalCard` | architecture signal cards | `ArchitectureSignalsPanel` | structural signal model | neutral, warning, danger, featured | `text.metric`, `status.*`, `border.subtle` |
| `RecommendationCard` | refactor recommendation queue | `RefactorRecommendationsPanel` | `RefactorRecommendationModel` | default, selected, ready, requires approval, focus | `surface.panel`, `button.primary`, `status.impact` |
| `StatusStripItem` | data source, ingestion, storage, inspection, alerts | `SystemStatusStrip` | status strip item model | healthy, warning, critical, stale, disconnected | `divider.vertical`, `status.*`, `text.metric` |
| `ProgressLine` | test ratio, trace storage | `ModulePriorityPanel`, `SystemStatusStrip` | `{ value, max?, tone? }` | success, warning, danger, compact | `status.*`, `border.subtle` |

## Primitive Candidates

These should be implemented as shared primitives only when actual app code is created.

- `Button`
- `IconButton`
- `SelectControl`
- `SearchInput`
- `Toggle`
- `Tab`
- `InlineStatusText`
- `MarkerDot`
- `ProgressLine`
- `Sparkline`
- `CodeText`

## Variant Requirements

### Severity

- Do not use decorative badges or pills as the primary status UI.
- Use text, marker, rail, row treatment, metric color, or controlled icon+text.
- Color must not be the only meaning carrier.

### Selection

- Selection must be independent from severity.
- The selected module row, selected scatter point, and selected detail panel must share the same data identity.
- Focus must use `focus.ring`, not severity color.

### Density

- Repeated rows should preserve the selected `Evidence Expanded` density.
- Dense lists may truncate secondary copy, but primary identity and action labels must remain visible.
- Long code/path values must intentionally truncate or wrap.

## Implementation Sequence

1. Turn each family in this document into a code component during app implementation.
2. Keep the section HTML files as reference fixtures for visual tuning.
3. Add state variants before responsive layout.
4. Re-check low-badge policy and focus semantics after variants exist.

## Workbench

- `option-e-repeated-components-workbench.html`
  - HTML-only review surface for repeated component families and variant intent.
