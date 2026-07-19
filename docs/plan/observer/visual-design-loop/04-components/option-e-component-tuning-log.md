# Option E Component Tuning Log

## Purpose

Track component-level design adjustments made during the Option E workbench loop.

Each entry should connect a visual decision to a component id, token role, and data/state contract.

## Entry Format

```text
componentId:
observed issue:
change:
affected tokens:
affected data/state:
resulting artifact:
status:
```

## Initial Pass

### `system-status-strip`

- observed issue: RP-10 showed the status strip categories were present, but each item still read as a vertical mini-card rather than Option E's compact bottom telemetry bar.
- change: changed status items to a compact telemetry-cell layout with label on top and value/helper on one row, reduced item padding, and reduced helper text scale while preserving existing status copy and tones.
- affected tokens: `status.strip`, `status.telemetryCell`, `text.metric`, `text.helper`, `status.rowTreatment`
- affected data/state: `StatusItem` display only; source status, manifests, trace storage, inspection status, and active alert values preserved
- resulting artifact: `apps/web/agent-runtime-observer/src/styles.css`, `07-browser-review/agent-runtime-observer-desktop.png`, `07-browser-review/agent-runtime-observer-mobile.png`
- status: applied

### `refactor-recommendations-panel`

- observed issue: RP-09 showed recommendation cards reading as tall explanation cards because the action button came after rationale and evidence refs, and metadata/chips consumed too much vertical rhythm.
- change: moved the `작업 생성` button into the card header row, compacted metadata and evidence chips, clamped rationale copy to two lines with full text preserved in `title`, and reduced recommendation card gap/padding.
- affected tokens: `recommendation.card`, `recommendation.metadata`, `control.primary`, `evidence.chip`, `text.body`
- affected data/state: recommendation labels, titles, rationale, impact/effort metadata, evidence refs
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`, `apps/web/agent-runtime-observer/src/styles.css`, `07-browser-review/agent-runtime-observer-desktop.png`
- status: applied

### `selected-module-detail-panel`

- observed issue: RP-08 showed the selected detail area reading as a tall report card instead of Option E's compact module-inspection panel; the first density pass also made long fact labels too cramped.
- change: reduced selected-detail header, tab, verdict, workflow bridge, fact-card, and issue-row spacing; changed the verdict to a compact row; changed facts to a three-column grid; shortened the longest fact labels.
- affected tokens: `detail.tabs`, `detail.verdict`, `detail.factGrid`, `issue.row`, `text.label`
- affected data/state: selected `ModulePriorityView`, fact labels, issue row presentation
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`, `apps/web/agent-runtime-observer/src/styles.css`, `07-browser-review/agent-runtime-observer-desktop.png`
- status: applied

### `architecture-signals-panel`

- observed issue: RP-07 showed the right-column architecture signal cards taller than Option E because labels, values, and helper copy stacked vertically, and long metric identifiers increased card height.
- change: shortened panel/helper copy, arranged each signal card as a compact label/value row with helper text below, increased value emphasis, reduced card padding/gap, and clamped helper text.
- affected tokens: `signal.card`, `text.label`, `text.metric`, `surface.panel`, `status.rowTreatment`
- affected data/state: `StatusItem.helper`, selected `ModulePriorityView`, workflow signal metric display
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`, `apps/web/agent-runtime-observer/src/styles.css`, `07-browser-review/agent-runtime-observer-first-viewport-desktop.png`
- status: applied

### `runtime-static-correlation-panel`

- observed issue: RP-06 showed the correlation chart reading smaller than Option E's analytical support panel, with axis labels and selected point annotation too weak while insight rows carried too much visual weight.
- change: increased chart minimum height, clarified axis line/label treatment, increased selected point emphasis, shortened and constrained the selected label to avoid clipping, and compressed insight row padding.
- affected tokens: `chart.axis`, `chart.point.status`, `chart.selectedLabel`, `surface.panel`, `text.label`
- affected data/state: selected `ModulePriorityView`, chart point accessibility labels preserved
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`, `apps/web/agent-runtime-observer/src/styles.css`, `07-browser-review/agent-runtime-observer-first-viewport-desktop.png`
- status: applied

### `module-priority-panel`

- observed issue: RP-05 showed table rows and the action column still reading heavier than Option E, with selected-row teal surface overriding the row's risk tone.
- change: reduced body cell vertical padding, preserved risk-tone row backgrounds under a subtle selected overlay, reduced module path text size, and compacted recommended actions into small table action chips while keeping full text in the `title`.
- affected tokens: `table.row.height`, `table.cell.paddingX`, `surface.selected`, `status.rowTreatment`, `control.height.sm`
- affected data/state: `ModulePriorityView.recommendedAction`, selected module row state
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`, `apps/web/agent-runtime-observer/src/styles.css`, `07-browser-review/agent-runtime-observer-first-viewport-desktop.png`
- status: applied

### `module-priority-panel`

- observed issue: RP-04 showed the table header and filters still reflected implementation diagnostics (`Critical`, `Cycle`, `Low test`, abbreviated columns) more than Option E's risk-level table controls and fuller header semantics.
- change: changed filters to `전체`, `High`, `Medium`, `Low` risk groups; renamed the panel title to `Module Priority (Refactor Rank)`; expanded table header labels and allowed header labels to wrap rather than truncate.
- affected tokens: `table.header`, `filter.chip`, `text.label`, `surface.panel`
- affected data/state: module tone filter state, selected module linkage preserved
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`, `apps/web/agent-runtime-observer/src/styles.css`, `07-browser-review/agent-runtime-observer-first-viewport-desktop.png`
- status: applied

### `runtime-risk-overview`

- observed issue: RP-03 showed the overview as six comparatively wide cards, while Option E reads as a denser horizontal decision strip with more compact metric cards.
- change: added a derived `Runtime Error Rate` presentation card, changed the runtime card grid to seven denser columns, reduced card height/padding/gap/metric scale, and shortened sparkline height/stroke.
- affected tokens: `surface.panel`, `status.rowTreatment`, `text.metric`, `sparkline.semantic`, `layout.runtimeStrip`
- affected data/state: `ObserverViewModel.trace.timeline`, `ObserverViewModel.trace.runTraceEventCount`, derived flagged event ratio
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`, `apps/web/agent-runtime-observer/src/styles.css`, `07-browser-review/agent-runtime-observer-first-viewport-desktop.png`
- status: applied

### `page-header`

- observed issue: RP-02 showed the header still lacked the explicit `Refactor Intelligence Board` signal from Option E, while direct H1 replacement conflicted with the app validation contract and accepted product identity deviation.
- change: restored `Refactor Intelligence Board` as the compact eyebrow/board framing, kept `Agent Runtime Observer` as the H1, shortened subtitle copy, and reduced page header/verdict spacing.
- affected tokens: `text.heading`, `text.kicker`, `layout.header`, `surface.verdict`
- affected data/state: `ObserverViewModel.status`, `connectionStatus`
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`, `apps/web/agent-runtime-observer/src/styles.css`, `07-browser-review/agent-runtime-observer-first-viewport-desktop.png`
- status: applied

### `top-control-bar`

- observed issue: RP-01 showed the topbar still carried too much diagnostic/source text in the closed first impression, causing the search and right command cluster to read less like Option E's compact product command bar.
- change: regrouped the closed topbar into project, environment, compact live/time/auto-refresh, search, and right command actions; preserved connection status as screen-reader text; hid source/import summary from the visible closed rhythm; added a compact help command affordance.
- affected tokens: `shell.topbar`, `control.height.sm`, `text.label`, `command.cluster`, `focus.ring`
- affected data/state: `connectionStatus`, `connectionMessage`, `sourceLabel`, `updatedAtLabel`
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`, `apps/web/agent-runtime-observer/src/styles.css`, `07-browser-review/agent-runtime-observer-first-viewport-desktop.png`
- status: applied

### `selected-module-investigation-workflow`

- observed issue: Loop 3 lower panels still read as separate detail, inspection, and recommendation cards; recommendation actions leaned toward `Inspect evidence` instead of Option E's action-generation flow.
- change: added selected-module detail tabs, a workflow bridge from selected row to evidence/action queue, evidence filter chips and source labels, recommendation impact/effort metadata, evidence reference chips, and `작업 생성` action buttons.
- affected tokens: `workflow.bridge`, `timeline.row.minHeight`, `recommendation.meta`, `button.primary`, `status.rowTreatment`
- affected data/state: selected `ModulePriorityView`, related runtime trace events, derived recommendation impact/effort/evidence references
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`, `apps/web/agent-runtime-observer/src/styles.css`, `07-browser-review/agent-runtime-observer-first-viewport-desktop.png`
- status: applied

### `module-priority-panel`

- observed issue: Loop 2 still showed a reduced table surface compared with Option E, with too few visible rows, fewer decision columns, and secondary panels competing too evenly with the primary work surface.
- change: expanded the validation fixture to 8 modules, added richer table columns for runtime risk, context readiness, confidence, blockers, fan-in/out, cycles, hotspot, test ratio, migration debt, and action; tightened table rhythm and adjusted the intelligence grid so module priority is the widest first-viewport surface.
- affected tokens: `table.row.height`, `table.cell.paddingX`, `surface.selected`, `status.rowTreatment`, `layout.primarySurface`
- affected data/state: `ModulePriorityView`, `ObserverViewModel.context`, `ObserverViewModel.confidence`, `ObserverViewModel.routing`, derived row signals, validation static module fixture
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`, `apps/web/agent-runtime-observer/src/styles.css`, `07-browser-review/scripts/validate-agent-runtime-observer-app.cjs`, `07-browser-review/agent-runtime-observer-first-viewport-desktop.png`
- status: applied

### `runtime-static-correlation-panel` / `architecture-signals-panel`

- observed issue: Loop 2 required secondary analysis panels to support the selected table row rather than read as equal primary cards.
- change: kept the correlation and architecture panels beside the table but reduced their grid share and emphasized selected-module support signals.
- affected tokens: `layout.secondarySurface`, `chart.panel`, `signal.card`, `text.label`
- affected data/state: selected module linkage from the module priority table into correlation and architecture summaries
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`, `apps/web/agent-runtime-observer/src/styles.css`
- status: applied

### `option-e-loop-0-baseline`

- observed issue: repeated parity passes were reinterpreting `option-e.png` instead of loading a stable baseline and active queue.
- change: added Loop 0 baseline extraction files, initial gap register, and Loop 1/Loop 2 iteration queue state.
- affected tokens: documentation only; `surface.canvas`, `shell.sidebar`, `table.row.height`, `status.rowTreatment` remain the relevant roles.
- affected data/state: gap states for Option E parity loops
- resulting artifact: `08-loop-quality-improvement/option-e-region-map.md`, `option-e-visible-copy.md`, `option-e-density-baseline.md`, `option-e-color-roles.md`, `option-e-ui-gap-register.md`, `option-e-baseline-extraction.md`
- status: applied

### `workspace-sidebar`

- observed issue: the app used a light flat navigation sidebar, while Option E uses a dark full-height grouped operational sidebar.
- change: replaced the flat nav rendering with grouped runtime, architecture, AI inspection, and data/integration navigation; moved sidebar styling to a dark teal shell with compact active-row treatment.
- affected tokens: `shell.sidebar`, `shell.sidebarSelected`, `text.muted`, `border.subtle`, `surface.selected`
- affected data/state: `WorkspaceId` active state now maps to primary grouped nav keys
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`, `apps/web/agent-runtime-observer/src/styles.css`
- status: applied

### `top-control-bar`

- observed issue: the closed topbar exposed socket URL, workspace path, connect/analyze/disconnect, and import JSON as primary controls, making the app read like a developer/debug console instead of Option E's product command bar.
- change: introduced project/environment/live/search/source/refresh/alert/user/operations command structure; moved socket, workspace path, live gateway actions, and JSON import into an `Operations` disclosure while preserving functionality.
- affected tokens: `control.height.sm`, `shell.topbar`, `surface.panel`, `border.default`, `text.label`
- affected data/state: socket URL, workspace path, import JSON, live gateway connection, refresh/analyze actions
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`, `apps/web/agent-runtime-observer/src/styles.css`
- status: applied

### `agent-runtime-observer-page`

- observed issue: browser validation assumed the import and socket controls were always visible in the topbar, which conflicted with the Loop 1 shell parity strategy.
- change: updated app validation to open the `Operations` disclosure before import/socket interactions and to sample visible command controls for keyboard focus.
- affected tokens: validation only
- affected data/state: browser validation interaction path for import JSON and fake live gateway connection
- resulting artifact: `07-browser-review/scripts/validate-agent-runtime-observer-app.cjs`
- status: applied

### `agent-runtime-observer-page`

- observed issue: app browser validation covered structure, data flow, responsive order, and gateway behavior, but did not catch first-viewport visual drift from `option-e.png`.
- change: added visual parity checks for shell anchoring, compact topbar/header, first-viewport hierarchy, module dominance, and investigation continuity; added first-viewport desktop/mobile screenshots.
- affected tokens: validation only; `surface.canvas`, `layout.shell`, `table.dominance`, `focus.ring` remain unchanged as token roles.
- affected data/state: none
- resulting artifact: `07-browser-review/scripts/validate-agent-runtime-observer-app.cjs`, `07-browser-review/agent-runtime-observer-first-viewport-desktop.png`, `07-browser-review/agent-runtime-observer-first-viewport-mobile.png`
- status: applied

### `agent-runtime-observer-page`

- observed issue: full-page screenshots could be taken after keyboard/focus checks had scrolled the page, causing sticky sidebar/topbar to appear lower in the captured image and weakening visual review.
- change: reset scroll position before visual composition inspection and before desktop/mobile screenshot capture.
- affected tokens: none
- affected data/state: browser validation viewport state
- resulting artifact: `07-browser-review/scripts/validate-agent-runtime-observer-app.cjs`
- status: applied

### `top-control-bar`

- observed issue: the desktop topbar expanded to multiple rows at the validation viewport, pushing runtime overview and module priority down and making the first viewport read like a spacious report rather than an operational shell.
- change: reduced topbar height, padding, gaps, label scale, control height, and action wrapping; shortened `Analyze Workspace` to `Analyze`.
- affected tokens: `control.height.sm`, `surface.panel`, `border.default`, `text.label`
- affected data/state: none
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`, `apps/web/agent-runtime-observer/src/styles.css`
- status: applied

### `agent-runtime-observer-page`

- observed issue: desktop intelligence layout stacked correlation and architecture signals in one right column, pushing the investigation row too far below the first viewport.
- change: changed desktop intelligence composition to a three-column Option E layout: module priority, runtime/static correlation, and architecture signals; kept tablet/mobile stacked via media query.
- affected tokens: `layout.intelligenceGrid`, `surface.panel`, `border.default`
- affected data/state: none
- resulting artifact: `apps/web/agent-runtime-observer/src/styles.css`
- status: applied

### `runtime-risk-overview`

- observed issue: runtime overview cards were taller than the selected Option E direction and delayed the module table.
- change: reduced runtime card min-height, padding, gap, metric size, helper size, and sparkline height.
- affected tokens: `text.metric`, `sparkline.semantic`, `surface.panel`, `status.rowTreatment`
- affected data/state: `RuntimeCard.sparkline`
- resulting artifact: `apps/web/agent-runtime-observer/src/styles.css`
- status: applied

### `module-priority-panel`

- observed issue: module priority was present but not visually dominant enough in the first viewport after runtime overview.
- change: tightened filter controls, table font scale, cell padding, module identity rhythm, and table containment; preserved internal horizontal scroller for production-scale data.
- affected tokens: `table.row.height`, `table.cell.paddingX`, `surface.selected`, `control.height.sm`
- affected data/state: `ModulePriorityView[]`
- resulting artifact: `apps/web/agent-runtime-observer/src/styles.css`
- status: applied

### `architecture-signals-panel`

- observed issue: narrow desktop third column allowed signal rows to keep min-content width and cause document-level horizontal overflow in the combined runtime/static production data session.
- change: added min-width containment and overflow wrapping to signal/recommendation/evidence list items.
- affected tokens: `surface.panel`, `border.subtle`, `text.body`, `text.muted`
- affected data/state: production static report plus populated runtime snapshot import
- resulting artifact: `apps/web/agent-runtime-observer/src/styles.css`
- status: applied

### `agent-runtime-observer-page`

- observed issue: design-loop artifacts had reached implementation handoff, but the actual app still used a workspace-console layout instead of the selected Option E structure.
- change: updated `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx` and `src/styles.css` to implement the Option E section order while preserving live gateway and JSON import behavior.
- affected tokens: `surface.panel`, `surface.inset`, `border.default`, `status.rowTreatment`, `focus.ring`, `table.row.height`, `timeline.row.minHeight`
- affected data/state: `ObserverViewModel`, selected `ModulePriorityView.id`, `RunTraceEvent[]`, connection state, import errors
- resulting artifact: `apps/web/agent-runtime-observer`
- status: applied

### `module-priority-panel`

- observed issue: Phase 9 required filters/scope controls before priority modules, but the first React pass only rendered the table.
- change: added functional module filters for `All`, `Critical`, `Cycle`, and `Low test`.
- affected tokens: `control.height.sm`, `border.default`, `surface.selected`, `text.label`
- affected data/state: `ModulePriorityView.tone`, `ModulePriorityView.hasCycle`, `ModulePriorityView.testRatio`
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`
- status: applied

### `runtime-static-correlation-panel`

- observed issue: chart points were clickable but needed clearer keyboard validation.
- change: changed chart points to focusable `role="button"` groups with Enter/Space selection support and focus outline.
- affected tokens: `focus.ring`, `chart.point.status`
- affected data/state: selected `ModulePriorityView.id`
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`, `src/styles.css`
- status: applied

### `agent-runtime-observer-page`

- observed issue: mobile content order placed evidence before recommendations, while the responsive contract requires recommendations before evidence.
- change: applied mobile CSS ordering for selected detail, recommendations, and evidence timeline.
- affected tokens: layout order only
- affected data/state: none
- resulting artifact: `apps/web/agent-runtime-observer/src/styles.css`
- status: applied

### `agent-runtime-observer-page`

- observed issue: app implementation validation was only a manual smoke test.
- change: added `validate-agent-runtime-observer-app.cjs` to start Vite, import a representative fixture, validate section coverage, selected module linkage, keyboard focus, disabled reasons, overflow, mobile order, and screenshots.
- affected tokens: none
- affected data/state: representative runtime/static quality fixture
- resulting artifact: `07-browser-review/scripts/validate-agent-runtime-observer-app.cjs`, `agent-runtime-observer-desktop.png`, `agent-runtime-observer-mobile.png`
- status: applied

### `top-control-bar`

- observed issue: the closed `Import JSON` control was implemented as a floating button and could overlap review screenshots and dashboard content.
- change: moved the import drawer into the top control bar so it behaves as a normal app action; the JSON editor still opens as an intentional dropdown.
- affected tokens: `control.height.sm`, `surface.panel`, `shadow.overlay`
- affected data/state: runtime JSON import state, import errors, reset action
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`, `src/styles.css`
- status: applied

### `agent-runtime-observer-page`

- observed issue: Phase 9 required keyboard focus, selected state, stale state, inspectable evidence, and reduced-motion handling, but the app validation only sampled the first focus target.
- change: extended the app validation script to sample representative interactive controls and added ARIA state markers for active nav, active filter, selected row, and selected chart point.
- affected tokens: `focus.ring`, `status.rowTreatment`
- affected data/state: selected `WorkspaceId`, selected `ModulePriorityView.id`, imported report freshness
- resulting artifact: `07-browser-review/scripts/validate-agent-runtime-observer-app.cjs`, `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`, `src/styles.css`
- status: applied

### `evidence-timeline-panel`

- observed issue: evidence rows displayed summaries and run ids, but source/detail payloads were not inspectable from the timeline surface.
- change: added per-event `<details>` disclosure for raw event detail payloads with constrained code wrapping.
- affected tokens: `surface.inset`, `text.code`, `focus.ring`
- affected data/state: `RunTraceEvent.detail`
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`, `src/styles.css`
- status: applied

### `top-control-bar`

- observed issue: the actual chat gateway uses socket.io namespace `/chat`, but the first observer implementation connected to the root namespace when the socket URL field was empty.
- change: changed the default connection target to `/chat` and updated the placeholder copy.
- affected tokens: none
- affected data/state: live socket connection state, `request_run_status`
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`
- status: applied

### `refactor-recommendations-panel`

- observed issue: live `coordination_requested` events were consumed but not directly visible when only one coordination recommendation was rendered.
- change: expose the top two coordination requests in recommendations so pushed live coordination can surface as an action candidate.
- affected tokens: `surface.panel`, `status.rowTreatment`
- affected data/state: `CoordinationRequest`, `ObserverViewModel.routing.coordinations`
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`
- status: applied

### `agent-runtime-observer-page`

- observed issue: app validation covered imported fixture behavior but not the actual socket.io namespace and server-to-client event contract.
- change: extended `validate-agent-runtime-observer-app.cjs` with a fake `/chat` socket.io gateway that verifies `request_run_status`, `run_status_snapshot`, pushed trace, manifest, coordination, and approval events.
- affected tokens: none
- affected data/state: live `RunStatusSnapshot`, `RunTraceEvent`, `RuntimeManifestSnapshot`, `CoordinationRequest`, `ApprovalRequest`
- resulting artifact: `07-browser-review/scripts/validate-agent-runtime-observer-app.cjs`, `agent-runtime-observer-live.png`
- status: applied

### `top-control-bar`

- observed issue: live validation covered connection and pushed events, but not the server-disconnect recovery path; reconnect also exposed repeated issue/recommendation labels that could produce duplicate React keys.
- change: extended the fake `/chat` gateway validation to force disconnect, verify disconnected telemetry state and disabled refresh, reconnect, and verify a fresh `request_run_status`; stabilized repeated issue and recommendation keys with local index suffixes.
- affected tokens: none
- affected data/state: `ConnectionStatus`, `request_run_status`, live `RunStatusSnapshot`, repeated module issues, recommendation cards
- resulting artifact: `07-browser-review/scripts/validate-agent-runtime-observer-app.cjs`, `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`
- status: applied

### `top-control-bar`

- observed issue: fake gateway validation proved rich live UI behavior, but did not prove the observer could attach to the actual Nest `apps/components/chat-gateway` service.
- change: added `validate-agent-runtime-observer-real-gateway.cjs` to build/start the real chat gateway, verify `/chat` connection, `connected`, `request_run_status`, `run_status_snapshot` shape, and observer connected telemetry state.
- affected tokens: none
- affected data/state: real `RunStatusSnapshot`, `ConnectionStatus`, socket namespace `/chat`
- resulting artifact: `07-browser-review/scripts/validate-agent-runtime-observer-real-gateway.cjs`
- status: applied

### `evidence-timeline-panel`

- observed issue: the real chat gateway exposes populated runtime state through `activeOrchestratorRuns`, `activeSubAgentRuns`, recent run arrays, and direct `orchestrator_run_*` / `sub_agent_run_*` events, but the observer only displayed explicit `run_trace_event` payloads.
- change: subscribed to orchestrator/sub-agent run update events, converted run arrays and run update events into timeline evidence, and preserved latest run state evidence even when a module filter is active.
- affected tokens: `timeline.row.minHeight`, `status.rowTreatment`
- affected data/state: `RunStatusSnapshot.activeOrchestratorRuns`, `RunStatusSnapshot.activeSubAgentRuns`, `recentCompleted*`, `recentFailedRuns`, `orchestrator_run_started`, `orchestrator_run_updated`, `sub_agent_run_started`, `sub_agent_run_updated`
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`, `apps/web/agent-runtime-observer/src/observerModel.ts`, `07-browser-review/scripts/validate-agent-runtime-observer-app.cjs`
- status: applied

### `module-priority-panel`

- observed issue: module table and runtime/static chart were keyboard-operable, but screen-reader semantics did not yet describe table purpose, column scope, selected module metrics, or chart point risk metrics strongly enough for review.
- change: added table caption, table description, scoped column headers, selected module button `aria-pressed`, metric-rich module button labels, chart title/description, and metric-rich chart point labels; extended app validation with table/chart semantic label checks.
- affected tokens: `focus.ring`; utility `.sr-only`
- affected data/state: selected `ModulePriorityView.id`, priority score, fan-in/fan-out, instability, test ratio, architecture debt
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`, `apps/web/agent-runtime-observer/src/styles.css`, `07-browser-review/scripts/validate-agent-runtime-observer-app.cjs`
- status: applied

### `module-priority-panel`

- observed issue: mobile view relied on the dense desktop table inside an inner horizontal scroller, which preserved data but slowed triage for priority, cycle, test ratio, and recommended action.
- change: added mobile-only module priority cards with selected-state button labels and compact metric cells; desktop/tablet retain the table, while mobile hides the table and renders cards.
- affected tokens: `surface.panel`, `surface.selected`, `status.rowTreatment`, `control.height.sm`
- affected data/state: selected `ModulePriorityView.id`, rank, priority score, cycle, test ratio, fan-in/fan-out, instability, architecture debt, recommended action
- resulting artifact: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`, `apps/web/agent-runtime-observer/src/styles.css`, `07-browser-review/scripts/validate-agent-runtime-observer-app.cjs`
- status: applied

### `module-priority-panel`

- observed issue: the production static quality report uses real report field names such as `root`, `packageName`, `score`, `hotspotCount`, `circularDependencyCount`, `generatedSourceFileCount`, `fileCount`, and `testFileCount`, while the observer model initially focused on the local fixture shape.
- change: normalized the production report shape into `StaticModuleQuality`, derived test ratio from `testFileCount / fileCount`, and extended browser validation to import `apps/web/metrix-observer/public/metrics/refactor-coupling-report.json` through the visible JSON drawer.
- affected tokens: none
- affected data/state: `StaticModuleQuality.path`, `name`, `moduleScore`, `hotspot`, `hasCycle`, `generatedIgnoredCount`, `testRatio`, selected `ModulePriorityView.id`
- resulting artifact: `apps/web/agent-runtime-observer/src/observerModel.ts`, `07-browser-review/scripts/validate-agent-runtime-observer-app.cjs`
- status: applied

### `agent-runtime-observer-page`

- observed issue: production static quality data and populated runtime snapshot evidence were validated separately, leaving the combined session path unproven.
- change: extended app browser validation to import a JSON array containing the production static quality report and a populated runtime snapshot, then verify combined module counts, runtime evidence visibility, mobile card count, mobile order, and document-level overflow.
- affected tokens: none
- affected data/state: `ObserverData.staticModules`, `RunStatusSnapshot`, `RunTraceEvent`, `RuntimeManifestSnapshot`, selected `ModulePriorityView.id`
- resulting artifact: `07-browser-review/scripts/validate-agent-runtime-observer-app.cjs`
- status: applied

### `agent-runtime-observer-page`

- observed issue: real chat-gateway validation proved socket shape and observer connection, but did not yet prove the actual `send_chat_prompt` workflow could produce populated run/trace state for the observer.
- change: added deterministic `CHAT_GATEWAY_TEST_RUNTIME` model/settings adapters and extended real-gateway validation to run `send_chat_prompt`, verify generated orchestrator/sub-agent runs, generated trace events, manifest snapshot, and observer import of gateway-generated snapshot with production static quality data.
- affected tokens: none
- affected data/state: `TeamModelSettings`, `WorkflowAIClient`, `RunStatusSnapshot`, `RunTraceEvent`, `RuntimeManifestSnapshot`, `ObserverData.staticModules`
- resulting artifact: `apps/components/chat-gateway/adapters/outbound/model/server-ai-clients.ts`, `apps/components/chat-gateway/adapters/outbound/team-settings/team-settings-client.ts`, `07-browser-review/scripts/validate-agent-runtime-observer-real-gateway.cjs`
- status: applied

### `system-status-strip`

- observed issue: the component had only a source-backed HTML reference and could not yet be adjusted as editable DOM.
- change: added system status fixture data, editable telemetry strip, section dividers, trace storage progress, active alert summary, and source comparison HTML.
- affected tokens: `surface.panel`, `border.default`, `divider.vertical`, `status.success`, `status.warning`, `status.danger`, `status.info`
- affected data/state: `SystemStatusStripModel`, `dataSource.status`, `ingestionRate.status`, `traceStorage.percent`, `inspectionStatus.status`, `activeAlerts`
- resulting artifact: `components/system-status-strip/system-status-strip-implementation.html`, `components/system-status-strip/system-status-strip-comparison.html`
- status: applied

### `refactor-recommendations-panel`

- observed issue: the component had only a source-backed HTML reference and could not yet be adjusted as editable DOM.
- change: added refactor recommendation fixture data, editable recommendation cards, impact/effort meta, evidence refs, action buttons, footer action, and side-by-side comparison HTML.
- affected tokens: `surface.panel`, `surface.selected`, `border.default`, `status.impact`, `button.primary`, `text.code`
- affected data/state: `RefactorRecommendationsPanelModel`, `RefactorRecommendationModel`, recommendation action state, evidence reference list
- resulting artifact: `components/refactor-recommendations-panel/refactor-recommendations-panel-implementation.html`, `components/refactor-recommendations-panel/refactor-recommendations-panel-comparison.html`
- status: applied

### `architecture-signals-panel`

- observed issue: the component had only a source-backed HTML reference and could not yet be adjusted as editable DOM.
- change: added architecture signal fixture data, editable signal-card list, architecture dashboard action, and side-by-side comparison HTML.
- affected tokens: `surface.panel`, `border.subtle`, `status.warning`, `status.danger`, `text.metric`, `control.height.sm`
- affected data/state: `ArchitectureSignalsModel`, signal severity, structural metric count/value prominence
- resulting artifact: `components/architecture-signals-panel/architecture-signals-panel-implementation.html`, `components/architecture-signals-panel/architecture-signals-panel-comparison.html`
- status: applied

### `runtime-static-correlation-panel`

- observed issue: the component had only a source-backed HTML reference and could not yet be adjusted as editable chart DOM.
- change: added runtime/static correlation fixture data, editable SVG scatter plot, selected point tooltip, insight cards, and side-by-side comparison HTML.
- affected tokens: `chart.axis`, `chart.point.status`, `surface.panel`, `border.default`, `text.label`, `status.danger`, `status.warning`, `status.success`
- affected data/state: `RuntimeStaticCorrelationModel`, selected `ModulePriorityRowModel`, selected point state, tooltip state
- resulting artifact: `components/runtime-static-correlation-panel/runtime-static-correlation-panel-implementation.html`, `components/runtime-static-correlation-panel/runtime-static-correlation-panel-comparison.html`
- status: applied

### `selected-module-detail-panel`

- observed issue: the component had only a source-backed HTML reference and could not yet be adjusted as editable DOM.
- change: added selected module detail fixture data, editable implementation HTML, tabs, fact rows, issue rows, and side-by-side comparison HTML.
- affected tokens: `surface.panel`, `surface.inset`, `status.danger`, `status.rowTreatment`, `text.code`, `border.subtle`
- affected data/state: `SelectedModuleDetailModel`, selected `ModulePriorityRowModel`, `facts`, `issues`, `tabs`
- resulting artifact: `components/selected-module-detail-panel/selected-module-detail-panel-implementation.html`, `components/selected-module-detail-panel/selected-module-detail-panel-comparison.html`
- status: applied

### `evidence-timeline-panel`

- observed issue: the component had only a source-backed HTML reference and could not yet be adjusted as editable DOM.
- change: added evidence timeline fixture data, editable implementation HTML, event marker/time/source structure, and side-by-side comparison HTML.
- affected tokens: `timeline.row.minHeight`, `timeline.time.width`, `status.marker`, `status.rowTreatment`, `text.body`, `text.code`
- affected data/state: `EvidenceTimelineModel`, `EvidenceTimelineEventModel.kind`, `EvidenceTimelineEventModel.severity`, `EvidenceTimelineEventModel.sourceRef`
- resulting artifact: `components/evidence-timeline-panel/evidence-timeline-panel-implementation.html`, `components/evidence-timeline-panel/evidence-timeline-panel-comparison.html`
- status: applied

### `evidence-timeline-panel`

- observed issue: first implementation risked pushing the footer outside the fixed `411 x 310` panel when source references were visible.
- change: compressed event row height, reduced source reference chip height, and preserved all five events plus footer inside the panel.
- affected tokens: `timeline.row.minHeight`, `timeline.time.width`, `text.code`, `status.marker`
- affected data/state: `EvidenceTimelineModel.events`, `EvidenceTimelineEventModel.sourceRef`
- resulting artifact: `components/evidence-timeline-panel/evidence-timeline-panel-implementation.html`, `components/evidence-timeline-panel/evidence-timeline-panel-comparison.html`
- status: applied

### `runtime-risk-overview`

- observed issue: the component had only a source-backed HTML reference and could not yet be adjusted as editable DOM.
- change: added runtime overview fixture data, editable implementation HTML, inline SVG sparklines, and side-by-side comparison HTML.
- affected tokens: `surface.panel`, `border.default`, `status.danger`, `status.warning`, `status.success`, `text.metric`, `sparkline.semantic`
- affected data/state: `RuntimeRiskOverviewModel`, card tone, sparkline values
- resulting artifact: `components/runtime-risk-overview/runtime-risk-overview-implementation.html`, `components/runtime-risk-overview/runtime-risk-overview-comparison.html`
- status: applied

### `runtime-risk-overview`

- observed issue: first implementation allowed sparkline SVGs to visually press against the card bottom inside the fixed `1287 x 123` overview.
- change: reduced metric/title vertical rhythm and sparkline height so all cards and sparklines remain inside the source component bounds.
- affected tokens: `text.metric`, `sparkline.semantic`, `surface.panel`
- affected data/state: `RuntimeRiskOverviewModel.cards[].sparkline`
- resulting artifact: `components/runtime-risk-overview/runtime-risk-overview-implementation.html`, `components/runtime-risk-overview/runtime-risk-overview-comparison.html`
- status: applied

### `module-priority-panel`

- observed issue: the first implementation preserved the panel size but table columns exceeded the fixed internal width, weakening the action column and footer rhythm.
- change: compressed table header/row rhythm, recalculated column widths to fit the `710 x 349` panel, preserved footer visibility, and widened action controls.
- affected tokens: `table.row.height`, `table.cell.paddingX`, `control.height.sm`, `status.rowTreatment`
- affected data/state: `ModulePriorityTableModel.rows`, `ModulePriorityRowModel.selected`, `ModulePriorityRowModel.recommendedAction`
- resulting artifact: `components/module-priority-panel/module-priority-panel-implementation.html`, `components/module-priority-panel/module-priority-panel-comparison.html`
- status: applied

### `module-priority-panel`

- observed issue: the component had only a source-backed HTML reference and could not yet be adjusted as editable DOM.
- change: added shared tokens/fixtures, editable implementation HTML, and side-by-side comparison HTML.
- affected tokens: `table.row.height`, `table.cell.paddingX`, `surface.selected`, `status.rowTreatment`, `text.code`, `control.height.sm`
- affected data/state: `ModulePriorityTableModel`, `ModulePriorityRowModel.selected`, `ModulePriorityRowModel.runtimeRisk`
- resulting artifact: `components/module-priority-panel/module-priority-panel-implementation.html`, `components/module-priority-panel/module-priority-panel-comparison.html`
- status: applied

### `all high-priority components`

- observed issue: the first component workbench redrew the components from registry/data and drifted away from `option-e.png`.
- change: replaced the redrawn workbench with source-backed HTML component references.
- affected tokens: none
- affected data/state: none
- resulting artifact: `option-e-component-workbench.html`, `components/{component-id}/{component-id}.html`
- status: applied

### `all high-priority components`

- observed issue: per-component PNG references would make the component folder image-first instead of HTML-managed.
- change: component folders now contain HTML reference files that clip `option-e.png` with CSS background positioning.
- affected tokens: none
- affected data/state: none
- resulting artifact: `components/{component-id}/{component-id}.html`
- status: applied

### `module-priority-table`

- observed issue: row-level danger class made too much table text appear critical.
- change: limited danger emphasis to selected row rail and risk/metric cells.
- affected tokens: `status.rowTreatment`, `surface.selected`, `status.danger`, `text.code`
- affected data/state: `ModulePriorityRowModel.runtimeRisk`, `ModulePriorityRowModel.selected`
- resulting artifact: superseded by source-backed HTML references
- status: superseded

### `all high-priority components`

- observed issue: component samples needed visible tuning handles for vibe-coding.
- change: added tuning handle summary to each workbench component.
- affected tokens: `border.subtle`, `text.muted`, `text.label`
- affected data/state: none
- resulting artifact: superseded by source-backed HTML references
- status: superseded
