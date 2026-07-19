# Option E Implementation Handoff Contract

## Purpose

Translate the Option E visual design loop into an implementation-ready contract for an observer dashboard app.

This document is the handoff point from design exploration to app implementation. It consolidates selected visual direction, tokens, layout, component families, states, responsive behavior, and validation gates.

## Target App

The app should be created under `apps/web` as a new observer-facing application unless a later implementation plan names a more specific path.

Recommended working name:

- `apps/web/agent-runtime-observer`

Do not implement into `apps/web/metrix-observer` unless explicitly requested later.

Current implementation path:

- `apps/web/agent-runtime-observer`
- first Option E React implementation pass is applied in `src/AgentRuntimeObserverApp.tsx` and `src/styles.css`
- existing socket gateway and JSON import behavior are preserved
- existing `observerModel.ts` remains the data adapter and derived view model source

## Source Of Truth

Use these artifacts in order:

1. Visual direction:
   - `../01-style-directions/option-e.png`
   - `../02-direction-synthesis/selected-direction-summary.md`
2. Design system:
   - `../02-design-system/design-system-decisions.md`
   - `../03-option-e-component-extraction/option-e-design-token-map.md`
   - `../04-components/shared/option-e-tokens.css`
3. Layout:
   - `../03-layout/option-e-layout-skeleton.html`
   - `../03-layout/option-e-responsive-layout-contract.md`
   - `../03-layout/option-e-responsive-layout-workbench.html`
4. Component contracts:
   - `../04-components/option-e-component-contracts.md`
   - `../04-components/option-e-repeated-components.md`
   - `../04-components/option-e-state-interaction-contract.md`
5. Data contracts:
   - `../03-option-e-component-extraction/option-e-data-contract.md`
   - `../04-components/shared/option-e-fixtures.js`
6. Validation:
   - `../07-browser-review/browser-validation-scope.md`
   - `../07-browser-review/browser-validation-report.md`
   - `../07-browser-review/scripts/validate-option-e-browser.cjs`

## Selected Design Decisions

- Visual direction: `Option E`
- Typography: `Technical Inspector`
- Color theme: `High Clarity`
- Density and spacing: `Evidence Expanded`
- Style effects: `Evidence Inset`
- Status tone: `Row Treatment`
- Badge policy: avoid decorative badges and pills

Functional filters, buttons, and compact inline labels are allowed. Decorative status chips are not.

## Product Intent

The dashboard helps users decide:

- whether the current AI/runtime workflow is healthy enough to continue;
- which module should be refactored first;
- why runtime risk and static structure point to that module;
- what evidence supports the recommendation;
- what action should be generated next;
- whether telemetry data is fresh, stale, or disconnected.

## Implementation Order

### 1. App Shell

Create the page shell:

- `AppShell`
- `WorkspaceSidebar`
- `TopControlBar`
- `MainCanvas`

Desktop must preserve Option E proportions:

- fixed left navigation;
- top control bar;
- runtime overview first;
- module priority as the dominant work surface;
- analysis panels to the right;
- investigation row below;
- system status strip last.

### 2. Tokens

Define semantic tokens before component styling:

- background/canvas;
- panel/surface/inset;
- text/body/muted/code/metric;
- border/default/subtle/divider;
- status/success/warning/danger/info;
- focus/ring;
- control heights;
- table row/cell density;
- timeline row density.

Use the existing `option-e-tokens.css` names as the first mapping source.

### 3. Static Data Adapter

Start with fixture-compatible UI models:

- `RuntimeRiskOverviewModel`
- `ModulePriorityTableModel`
- `RuntimeStaticCorrelationModel`
- `ArchitectureSignalsModel`
- `SelectedModuleDetailModel`
- `EvidenceTimelineModel`
- `RefactorRecommendationsPanelModel`
- `SystemStatusStripModel`

The selected module id must connect:

- selected module priority row;
- selected scatter point;
- selected module detail;
- related evidence timeline events;
- recommendation targets.

### 4. Section Components

Implement section components in this order:

1. `RuntimeRiskOverview`
2. `ModulePriorityPanel`
3. `RuntimeStaticCorrelationPanel`
4. `ArchitectureSignalsPanel`
5. `SelectedModuleDetailPanel`
6. `EvidenceTimelinePanel`
7. `RefactorRecommendationsPanel`
8. `SystemStatusStrip`

Use the existing `*-implementation.html` files as visual fixtures, not as production code to copy blindly.

### 5. Repeated Families

Extract these reusable families:

- `PanelHeader`
- `MetricCard`
- `CompactFilterControl`
- `DataTableRow`
- `MetricCell`
- `InsetFactRow`
- `IssueRow`
- `SourceReference`
- `SignalCard`
- `RecommendationCard`
- `StatusStripItem`
- `ProgressLine`

Avoid splitting purely decorative fragments.

### 6. State And Interaction

Implement state vocabulary from `option-e-state-interaction-contract.md`:

- `default`
- `hover`
- `focus`
- `selected`
- `critical`
- `warning`
- `success`
- `loading`
- `empty`
- `stale`
- `disconnected`
- `blocked`
- `disabled`

Rules:

- focus is independent from severity;
- selected is independent from critical;
- stale/disconnected are telemetry freshness states, not module risk states;
- empty and loading must not look the same;
- disabled actions need an explanatory reason.

### 7. Responsive Layout

Desktop:

- preserve Option E dashboard structure.

Tablet:

- keep module priority above secondary analysis;
- allow analysis panels to stack or form a two-column row.

Mobile:

Use this order:

1. live/stale/disconnected state;
2. runtime risk overview;
3. filters;
4. priority modules;
5. selected module detail;
6. recommendations;
7. evidence timeline;
8. system status.

Do not shrink the full desktop table into unreadable mobile columns. Prefer priority cards or an intentional horizontal scroller.

## Component Acceptance Rules

Each implemented component must satisfy:

- uses semantic tokens instead of one-off colors;
- supports the required state vocabulary where relevant;
- preserves low-badge policy;
- keeps status readable with text, marker, row treatment, or rail;
- handles long module paths intentionally;
- has keyboard-visible focus for interactive controls;
- does not rely on color alone;
- avoids horizontal overflow at target widths.

## Validation Command

During design-loop maintenance:

```bash
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-option-e-browser.cjs
```

During real app implementation, add app-specific build/typecheck/test commands to `validation-checklist.md`.

## Implementation Notes

### 2026-07-01 First React Pass

- Applied the Option E page structure to `apps/web/agent-runtime-observer`.
- Preserved live gateway connection, `request_run_status`, socket event merge, JSON import, and reset controls.
- Replaced the previous workspace-only console layout with:
  - `WorkspaceSidebar`
  - `TopControlBar`
  - `RuntimeRiskOverview`
  - `ModulePriorityPanel`
  - `RuntimeStaticCorrelationPanel`
  - `ArchitectureSignalsPanel`
  - `SelectedModuleDetailPanel`
  - `EvidenceTimelinePanel`
  - `RefactorRecommendationsPanel`
  - `SystemStatusStrip`
- Connected selected module id across priority table row, correlation chart point, selected module detail, related evidence filtering, and recommendation rationale.
- Kept badge policy by using row treatment, left rails, inline status text, and functional buttons instead of decorative pills.
- Current responsive implementation:
  - desktop preserves sidebar, topbar, overview, primary module table, analysis column, investigation row, and bottom status strip;
  - tablet stacks secondary analysis after the module table;
  - mobile removes page overflow and stacks sections in the planned decision order.

## Do Not

- Do not treat `option-e.png` as a pixel-perfect production requirement.
- Do not introduce decorative badges/pills for status.
- Do not let recommendation cards visually overpower evidence and module priority.
- Do not hide source/evidence in raw JSON by default.
- Do not communicate critical/stale/disconnected states only by color.
- Do not implement mobile by squeezing every desktop table column.
