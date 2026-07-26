# Option E Component Registry

## Purpose

Track every component extracted from `option-e.png`.

This registry is the control surface for design-system mapping, vibe-coding, and implementation sequencing.

## Registry Fields

Each component should include:

- `componentId`
- `displayName`
- `screenRegion`
- `level`
- `purpose`
- `parentComponent`
- `childComponents`
- `dataRequirements`
- `stateRequirements`
- `designTokens`
- `interactionRequirements`
- `responsiveBehavior`
- `sourceInOptionE`
- `implementationPriority`
- `tuningHandles`

## Registry

| componentId | displayName | region | level | parent | priority | tuning handles |
|---|---|---|---|---|---|---|
| `agent-runtime-observer-page` | Agent Runtime Observer Page | all | page | none | high | page density, canvas rhythm |
| `app-shell` | App Shell | R0 | layout | page | high | sidebar width, canvas padding |
| `workspace-sidebar` | Workspace Sidebar | R0 | section | app-shell | high | nav density, active state |
| `sidebar-section` | Sidebar Section | R0 | component | workspace-sidebar | medium | section label spacing |
| `sidebar-item` | Sidebar Item | R0 | component | workspace-sidebar | high | icon spacing, active state |
| `top-control-bar` | Top Control Bar | R1 | section | app-shell | high | control rhythm, live state visibility |
| `project-selector` | Project Selector | R1 | primitive/component | top-control-bar | medium | select width |
| `environment-selector` | Environment Selector | R1 | primitive/component | top-control-bar | medium | select width |
| `live-state-indicator` | Live State Indicator | R1 | component | top-control-bar | high | live/stale/disconnected distinction |
| `auto-refresh-toggle` | Auto Refresh Toggle | R1 | component | top-control-bar | medium | toggle visibility |
| `global-search-input` | Global Search Input | R1 | component | top-control-bar | medium | input width, shortcut visibility |
| `notification-button` | Notification Button | R1 | component | top-control-bar | low | alert count visibility |
| `user-avatar` | User Avatar | R1 | component | top-control-bar | low | compact identity |
| `page-header` | Page Header | R2 | section | main-canvas | high | title hierarchy, update metadata |
| `last-updated-control` | Last Updated Control | R2 | component | page-header | medium | timestamp and refresh rhythm |
| `runtime-risk-overview` | Runtime Risk Overview | R3 | section | main-canvas | high | card count, status hierarchy |
| `runtime-risk-summary-card` | Runtime Risk Summary Card | R3 | component | runtime-risk-overview | high | danger strength, summary copy |
| `sparkline-metric-card` | Sparkline Metric Card | R3 | component | runtime-risk-overview | high | sparkline visibility, metric density |
| `context-readiness-card` | Context Readiness Card | R3 | component | runtime-risk-overview | high | percentage visibility, sparkline tone |
| `execution-confidence-card` | Execution Confidence Card | R3 | component | runtime-risk-overview | high | threshold copy, risk emphasis |
| `coordination-blocker-card` | Coordination Blocker Card | R3 | component | runtime-risk-overview | high | blocker count emphasis |
| `workflow-health-card` | Workflow Health Card | R3 | component | runtime-risk-overview | medium | degraded tone |
| `runtime-error-rate-card` | Runtime Error Rate Card | R3 | component | runtime-risk-overview | medium | trend visibility |
| `recent-impact-card` | Recent Impact Card | R3 | component | runtime-risk-overview | medium | impact summary hierarchy |
| `module-priority-panel` | Module Priority Panel | R4 | section | intelligence-grid | high | panel width, table density |
| `panel-header` | Panel Header | shared | component | section panels | high | title/action alignment |
| `module-priority-filters` | Module Priority Filters | R4 | component | module-priority-panel | high | filter control density |
| `module-priority-table` | Module Priority Table | R4 | component | module-priority-panel | high | column density, row hierarchy |
| `module-priority-header-row` | Module Priority Header Row | R4 | component | module-priority-table | medium | sort affordance, label density |
| `module-priority-row` | Module Priority Row | R4 | component | module-priority-table | high | selected/critical row treatment |
| `rank-cell` | Rank Cell | R4 | component | module-priority-row | low | alignment |
| `module-identity-cell` | Module Identity Cell | R4 | component | module-priority-row | high | path wrapping, subtitle tone |
| `runtime-risk-cell` | Runtime Risk Cell | R4 | component | module-priority-row | high | status text, severity tone |
| `context-readiness-cell` | Context Readiness Cell | R4 | component | module-priority-row | high | percent and marker clarity |
| `confidence-cell` | Confidence Cell | R4 | component | module-priority-row | high | threshold failure emphasis |
| `coordination-blocker-cell` | Coordination Blocker Cell | R4 | component | module-priority-row | medium | count emphasis |
| `static-metric-cell` | Static Metric Cell | R4 | component | module-priority-row | medium | compact numeric display |
| `test-ratio-cell` | Test Ratio Cell | R4 | component | module-priority-row | medium | mini bar and percent clarity |
| `migration-debt-cell` | Migration Debt Cell | R4 | component | module-priority-row | medium | debt tone |
| `module-action-cell` | Module Action Cell | R4 | component | module-priority-row | high | action clarity |
| `runtime-static-correlation-panel` | Runtime + Static Correlation Panel | R5 | section | intelligence-grid | high | chart restraint, tooltip clarity |
| `correlation-scatter-plot` | Correlation Scatter Plot | R5 | component | runtime-static-correlation-panel | high | point contrast, axis label readability |
| `correlation-axis-label` | Correlation Axis Label | R5 | primitive/component | correlation-scatter-plot | medium | chart readability |
| `correlation-point` | Correlation Point | R5 | component | correlation-scatter-plot | high | risk tone and selected point |
| `correlation-tooltip` | Correlation Tooltip | R5 | component | correlation-scatter-plot | medium | selected module evidence density |
| `correlation-insight-card` | Correlation Insight Card | R5 | component | runtime-static-correlation-panel | medium | insight hierarchy |
| `architecture-signals-panel` | Architecture Signals Panel | R6 | section | intelligence-grid | high | list density, signal severity |
| `architecture-signal-card` | Architecture Signal Card | R6 | component | architecture-signals-panel | high | label/value/action rhythm |
| `architecture-dashboard-action` | Architecture Dashboard Action | R6 | component | architecture-signals-panel | medium | secondary action prominence |
| `selected-module-detail-panel` | Selected Module Detail Panel | R7 | section | investigation-grid | high | detail density, tab clarity |
| `selected-module-header` | Selected Module Header | R7 | component | selected-module-detail-panel | high | status and module title relationship |
| `module-status-label` | Module Status Label | R7 | component | selected-module-header | high | critical label without decorative pill |
| `module-detail-tabs` | Module Detail Tabs | R7 | component | selected-module-detail-panel | medium | active tab clarity |
| `module-fact-list` | Module Fact List | R7 | component | selected-module-detail-panel | high | fact grouping, code/path readability |
| `module-fact-row` | Module Fact Row | R7 | component | module-fact-list | medium | label/value rhythm |
| `module-risk-issue-list` | Module Risk Issue List | R7 | component | selected-module-detail-panel | high | issue severity and evidence |
| `module-risk-issue-item` | Module Risk Issue Item | R7 | component | module-risk-issue-list | high | severity marker and evidence copy |
| `evidence-timeline-panel` | Evidence Timeline Panel | R8 | section | investigation-grid | high | timeline density |
| `timeline-filter-controls` | Timeline Filter Controls | R8 | component | evidence-timeline-panel | medium | functional filter clarity |
| `evidence-event-list` | Evidence Event List | R8 | component | evidence-timeline-panel | high | event spacing |
| `evidence-event-row` | Evidence Event Row | R8 | component | evidence-timeline-panel | high | marker prominence, time column width |
| `event-severity-marker` | Event Severity Marker | R8 | primitive/component | evidence-event-row | high | marker prominence |
| `event-kind-label` | Event Kind Label | R8 | component | evidence-event-row | medium | event type clarity |
| `event-time` | Event Time | R8 | primitive/component | evidence-event-row | medium | time column width |
| `event-evidence-summary` | Event Evidence Summary | R8 | component | evidence-event-row | high | evidence copy length |
| `event-source-reference` | Event Source Reference | R8 | component | evidence-event-row | medium | source visibility |
| `timeline-footer-action` | Timeline Footer Action | R8 | component | evidence-timeline-panel | low | secondary action clarity |
| `refactor-recommendations-panel` | Refactor Recommendations Panel | R9 | section | investigation-grid | high | queue density, action visibility |
| `recommendation-card` | Recommendation Card | R9 | component | refactor-recommendations-panel | high | rationale hierarchy, impact/effort |
| `recommendation-impact-effort` | Recommendation Impact Effort | R9 | component | recommendation-card | medium | impact/effort scan |
| `recommendation-rationale` | Recommendation Rationale | R9 | component | recommendation-card | high | rationale readability |
| `recommendation-action-button` | Recommendation Action Button | R9 | component | recommendation-card | high | action prominence |
| `recommendation-footer-action` | Recommendation Footer Action | R9 | component | refactor-recommendations-panel | low | more action clarity |
| `system-status-strip` | System Status Strip | R10 | section | main-canvas | high | bottom density, status grouping |
| `data-source-status` | Data Source Status | R10 | component | system-status-strip | high | connected/stale/disconnected distinction |
| `ingestion-rate-status` | Ingestion Rate Status | R10 | component | system-status-strip | medium | rate visibility |
| `trace-storage-status` | Trace Storage Status | R10 | component | system-status-strip | medium | progress bar clarity |
| `inspection-status` | Inspection Status | R10 | component | system-status-strip | medium | completion status |
| `active-alerts-summary` | Active Alerts Summary | R10 | component | system-status-strip | high | warning/danger/info counts |

## Coverage Audit

| Option E Region | Visible In Image | Registry Coverage | Remaining Risk |
|---|---|---|---|
| R0 App Shell | sidebar, topbar, canvas | covered by shell/sidebar/topbar/main canvas components | icon source choice deferred |
| R1 Top Control Bar | project/env selects, live state, time, refresh, search, notifications, avatar | covered with explicit controls | exact notification/user interaction later |
| R2 Page Header | title, subtitle, last update, refresh | covered | copy can change during implementation |
| R3 Runtime Risk Overview | seven compact cards with sparklines and severity | covered by card variants | sparkline primitive needs implementation choice |
| R4 Module Priority | filters, dense table, selected/critical rows, action cell | covered down to cell level | table responsiveness needs later decision |
| R5 Runtime + Static Correlation | scatter plot, tooltip, insight cards | covered | chart library or custom SVG/canvas undecided |
| R6 Architecture Signals | vertical signal cards and action | covered | signal thresholds need real data later |
| R7 Selected Module Detail | header/status, tabs, facts, risk issues | covered down to row/item level | tab content beyond overview deferred |
| R8 Evidence Timeline | filters, event rows, severity/time/evidence/source, footer | covered down to event row internals | event virtualization not needed yet |
| R9 Refactor Recommendations | cards, impact/effort, action, footer | covered | AI-generated action flow deferred |
| R10 System Status Strip | source, ingestion, storage, inspection, alerts | covered | bottom fixed vs page section deferred |

## Detailed High-Priority Records

### `runtime-risk-overview`

- screenRegion: `R3`
- level: section
- purpose: summarize whether runtime execution can continue and which runtime signal matters first
- parentComponent: `main-canvas`
- childComponents: `runtime-risk-summary-card`, `context-readiness-card`, `execution-confidence-card`, `coordination-blocker-card`, `workflow-health-card`, `runtime-error-rate-card`, `recent-impact-card`
- dataRequirements: `RuntimeRiskOverviewModel`
- stateRequirements: `default`, `critical`, `degraded`, `stale`, `loading`
- designTokens: `surface.panel`, `border.default`, `status.danger`, `status.warning`, `status.success`, `text.metric`, `sparkline.semantic`
- interactionRequirements: card focus, optional drill-down to filtered module table
- responsiveBehavior: horizontal card row on desktop, two-column wrap on tablet, stacked summary on mobile
- sourceInOptionE: top overview card row
- implementationPriority: high
- tuningHandles: card count, card density, severity strength, sparkline visual weight

### `module-priority-table`

- screenRegion: `R4`
- level: component
- purpose: primary work surface for refactor priority
- parentComponent: `module-priority-panel`
- childComponents: `module-priority-header-row`, `module-priority-row`, table cell components
- dataRequirements: `ModulePriorityRowModel[]`
- stateRequirements: `default`, `hover`, `focus`, `selected`, `critical`, `loading`, `empty`
- designTokens: `table.row.height`, `table.cell.paddingX`, `surface.selected`, `status.rowTreatment`, `border.subtle`, `text.code`
- interactionRequirements: sort, filter, select row, trigger module action
- responsiveBehavior: desktop dense table, tablet horizontal scroll or column priority, mobile row cards if needed
- sourceInOptionE: large middle-left table
- implementationPriority: high
- tuningHandles: column density, row hierarchy, selected rail, action cell prominence

### `runtime-static-correlation-panel`

- screenRegion: `R5`
- level: section
- purpose: explain relationship between runtime risk and static module risk
- parentComponent: `intelligence-grid`
- childComponents: `correlation-scatter-plot`, `correlation-point`, `correlation-tooltip`, `correlation-insight-card`
- dataRequirements: `RuntimeStaticCorrelationModel`
- stateRequirements: `default`, `selected`, `empty`, `loading`
- designTokens: `chart.axis`, `chart.point.status`, `surface.panel`, `border.default`, `text.label`
- interactionRequirements: hover/focus point tooltip, select related module
- responsiveBehavior: chart above insight cards on narrow viewports
- sourceInOptionE: middle correlation panel
- implementationPriority: high
- tuningHandles: point size, axis label density, tooltip detail, insight card hierarchy

### `selected-module-detail-panel`

- screenRegion: `R7`
- level: section
- purpose: show selected module facts, status, and risk issues
- parentComponent: `investigation-grid`
- childComponents: `selected-module-header`, `module-detail-tabs`, `module-fact-list`, `module-risk-issue-list`
- dataRequirements: `SelectedModuleDetailModel`
- stateRequirements: `default`, `selected`, `critical`, `loading`, `empty`
- designTokens: `surface.panel`, `surface.inset`, `status.danger`, `text.code`, `border.subtle`
- interactionRequirements: switch tabs, open source/detail, select related issue
- responsiveBehavior: facts and issues stack under header on mobile
- sourceInOptionE: lower-left selected module detail panel
- implementationPriority: high
- tuningHandles: fact density, issue marker prominence, tab clarity, code/path wrapping

### `evidence-event-row`

- screenRegion: `R8`
- level: component
- purpose: show one runtime/static evidence event in the timeline
- parentComponent: `evidence-timeline-panel`
- childComponents: `event-severity-marker`, `event-kind-label`, `event-time`, `event-evidence-summary`, `event-source-reference`
- dataRequirements: `EvidenceTimelineEventModel`
- stateRequirements: `default`, `critical`, `warning`, `info`, `selected`, `focus`
- designTokens: `timeline.row.minHeight`, `timeline.time.width`, `status.marker`, `status.rowTreatment`, `text.body`, `text.code`
- interactionRequirements: open event detail, open source reference, keyboard focus
- responsiveBehavior: time and kind stack above evidence on mobile
- sourceInOptionE: lower-center evidence timeline event rows
- implementationPriority: high
- tuningHandles: marker prominence, time column width, event row density, evidence note length

### `recommendation-card`

- screenRegion: `R9`
- level: component
- purpose: present one refactor recommendation with impact, effort, rationale, and action
- parentComponent: `refactor-recommendations-panel`
- childComponents: `recommendation-impact-effort`, `recommendation-rationale`, `recommendation-action-button`
- dataRequirements: `RefactorRecommendationModel`
- stateRequirements: `default`, `hover`, `focus`, `selected`, `loading`
- designTokens: `surface.panel`, `surface.selected`, `border.default`, `status.impact`, `button.primary`
- interactionRequirements: generate task, open detail, inspect evidence
- responsiveBehavior: action moves below rationale on narrow viewports
- sourceInOptionE: lower-right recommendation cards
- implementationPriority: high
- tuningHandles: queue density, action prominence, impact/effort rhythm, rationale length

### `system-status-strip`

- screenRegion: `R10`
- level: section
- purpose: show telemetry pipeline health after main decision surfaces
- parentComponent: `main-canvas`
- childComponents: `data-source-status`, `ingestion-rate-status`, `trace-storage-status`, `inspection-status`, `active-alerts-summary`
- dataRequirements: `SystemStatusStripModel`
- stateRequirements: `healthy`, `degraded`, `stale`, `disconnected`, `warning`, `critical`
- designTokens: `surface.panel`, `border.default`, `divider.vertical`, `status.success`, `status.warning`, `status.danger`
- interactionRequirements: open data source, open alerts, inspect trace storage
- responsiveBehavior: wrap into two rows on tablet, stacked compact list on mobile
- sourceInOptionE: bottom status strip
- implementationPriority: high
- tuningHandles: bottom density, status grouping, alert count prominence

## Required Follow-Up

Before building new component mockups:

1. Review this registry against `option-e.png`.
2. Add missing components if any visible region is not covered.
3. Assign data and state contracts.
4. Map selected design-system tokens.
5. Only then update a workbench or implement UI.
