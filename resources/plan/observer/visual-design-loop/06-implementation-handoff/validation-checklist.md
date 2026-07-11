# Option E Implementation Validation Checklist

## Purpose

Checklist for validating an app implementation derived from the Option E visual design loop.

Use this after the app is implemented under `apps/web`, and keep the browser validation script as the design-loop regression check.

## Design-Loop Regression

Run from repository root:

```bash
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-option-e-browser.cjs
```

Expected result:

- `status: "pass"`

## App Build Gates

Target app:

- `apps/web/agent-runtime-observer`

Concrete gates:

- package install is not required beyond existing workspace setup;
- typecheck passes:

```bash
npm run typecheck --prefix apps/web/agent-runtime-observer
```

- app build passes:

```bash
npm run build --prefix apps/web/agent-runtime-observer
```

- app route renders in a local browser;
- no console errors during initial render.

No lint script is currently defined in `apps/web/agent-runtime-observer/package.json`.

App browser validation:

```bash
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-option-e-browser.cjs
```

This script starts the app on an isolated Vite port, imports a runtime/static quality fixture, validates key layout and interaction invariants, and writes the Phase 9 screenshots.

## Browser Viewports

Validate at:

- desktop: `1360 x 900` or wider;
- tablet: `820 x 1180`;
- mobile: `390 x 844`.

## Layout Checks

- Runtime risk overview appears before module priority.
- Module priority remains the primary work surface on desktop.
- Correlation and architecture signals explain priority without overpowering the table.
- Selected module detail and evidence timeline remain visually related.
- Recommendations are action-oriented but not louder than evidence.
- System status remains secondary.
- Mobile follows the required order:
  1. live/stale/disconnected state;
  2. runtime risk overview;
  3. filters;
  4. priority modules;
  5. selected module detail;
  6. recommendations;
  7. evidence timeline;
  8. system status.

## Component Checks

- All section components render:
  - `RuntimeRiskOverview`
  - `ModulePriorityPanel`
  - `RuntimeStaticCorrelationPanel`
  - `ArchitectureSignalsPanel`
  - `SelectedModuleDetailPanel`
  - `EvidenceTimelinePanel`
  - `RefactorRecommendationsPanel`
  - `SystemStatusStrip`
- Repeated component families are shared or intentionally local:
  - `MetricCard`
  - `CompactFilterControl`
  - `DataTableRow`
  - `MetricCell`
  - `IssueRow`
  - `SourceReference`
  - `RecommendationCard`
  - `StatusStripItem`
- Long module paths truncate or wrap intentionally.
- Table density remains readable.
- Chart points map back to module ids.
- Source/evidence references remain inspectable.

## State Checks

- Focus is visible on every interactive control.
- Focus treatment is not reused as severity.
- Selected row/detail/point share a module id.
- Critical state has text or marker support.
- Stale state includes a label and timestamp.
- Disconnected state includes a recovery or next action.
- Empty state explains what is missing.
- Loading state says what is loading where space allows.
- Disabled actions have a reason.
- Live socket disconnect disables refresh and preserves a visible reconnect path.
- Live socket reconnect requests a fresh snapshot and restores connected telemetry.

## Accessibility Checks

- Buttons are `button` elements.
- Links are `a` elements when navigation is intended.
- Icon-only controls have accessible names.
- Status is not color-only.
- Keyboard tab order follows visual order.
- Mobile touch targets are not too small for primary actions.
- Reduced motion is respected when motion is later added.

## Visual Checks

- No decorative status badges/pills are introduced.
- High Clarity color system is preserved.
- Technical Inspector typography hierarchy is preserved.
- Evidence Expanded density remains readable.
- Evidence Inset surfaces are used for source/detail/evidence regions.
- Row Treatment remains the primary table severity pattern.
- No text overlap.
- No accidental horizontal page overflow.

## Data Checks

- UI models align with `option-e-data-contract.md`.
- Selected module id flows through:
  - module priority row;
  - correlation point;
  - selected detail;
  - evidence events;
  - recommendation targets.
- Runtime metrics and static quality metrics are not mixed without labels.
- Telemetry health is not confused with module risk.

## Handoff Completion Criteria

The implementation is ready for review when:

- design-loop browser validation passes;
- app-specific build/typecheck passes;
- desktop/tablet/mobile browser checks pass;
- state and accessibility checks pass;
- any deviations from Option E are recorded with rationale.

## Validation Log

### 2026-07-01 First React Implementation Pass

Commands run:

```bash
npm run typecheck --prefix collab-mono/apps/web/agent-runtime-observer
npm run build --prefix collab-mono/apps/web/agent-runtime-observer
npx vite --host 127.0.0.1 --port 5177
```

Results:

- typecheck: pass
- build: pass
- local route: `http://127.0.0.1:5177/`
- desktop render check at `1440 x 1100`: pass
- mobile render check at `390 x 900`: pass
- document-level horizontal overflow: none detected
- initial browser console/page errors: none detected

Notes:

- default package dev port `5176` was already in use, so `5177` was used for validation.
- current browser check is a smoke test; deeper interaction, imported-data fixture, keyboard tab order, and visual screenshot review remain as the next quality gate.

### 2026-07-01 App Browser Validation Pass

Commands run:

```bash
npm run typecheck --prefix collab-mono/apps/web/agent-runtime-observer
npm run build --prefix collab-mono/apps/web/agent-runtime-observer
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs
```

Results:

- typecheck: pass
- build: pass
- app browser validation: pass
- design-loop artifact validation: pass
- runtime/static fixture import: pass
- all 8 Option E app sections present: pass
- module table and functional filters: pass
- selected module linked across table and correlation chart: pass
- evidence and recommendation sections render after import: pass
- disabled controls expose explanatory `title`: pass
- keyboard focus visible on nav control: pass
- desktop/tablet/mobile document-level horizontal overflow: none detected
- mobile recommendation-before-evidence order: pass
- desktop/tablet module priority table remains visible: pass
- mobile module priority cards replace table scrolling: pass
- initial browser console/page errors: none detected

Generated screenshots:

- `../07-browser-review/agent-runtime-observer-desktop.png`
- `../07-browser-review/agent-runtime-observer-mobile.png`

Remaining review work:

- manual visual judgment against Option E composition;
- real backend/live socket data validation;
- deeper empty/loading/stale state review when live ingestion is wired.

### 2026-07-01 Extended Accessibility And State Validation

Commands run:

```bash
npm run typecheck --prefix collab-mono/apps/web/agent-runtime-observer
npm run build --prefix collab-mono/apps/web/agent-runtime-observer
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-option-e-browser.cjs
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-real-gateway.cjs
```

Results:

- typecheck: pass
- build: pass
- app browser validation: pass
- design-loop artifact validation: pass
- real chat-gateway deterministic runtime validation: pass
- active module filter exposes `aria-pressed`: pass
- selected module table row exposes `aria-selected`: pass
- selected correlation point exposes `aria-pressed`: pass
- module priority table exposes caption, description, and scoped column headers: pass
- selected module button exposes priority, fan, instability, and test ratio in its accessible label: pass
- correlation chart exposes title/description and selected point risk metrics in its accessible label: pass
- mobile module priority cards expose selected-state labels and core risk metrics: pass
- workspace nav exposes `aria-current`: pass
- keyboard focus visible across nav, socket input, primary action, import drawer, filters, table module button, chart point, recommendation action, and event source detail: pass
- imported report state is represented as `stale snapshot`: pass
- evidence source details are inspectable through `<details>`: pass
- reduced-motion preference is respected for workspace scroll behavior: implemented

Remaining review work at this historical checkpoint:

- full real backend run where `apps/components/chat-gateway` itself produces populated AI-generated trace data; this was later covered by deterministic `CHAT_GATEWAY_TEST_RUNTIME` validation below.
- deeper loading-state review when live ingestion duration and backend latency are known;
- manual assistive-technology pass for table/chart reading order.

Subsequent validations below cover production static quality import and combined imported runtime/static sessions.

### 2026-07-01 Live Socket Contract Validation

Commands run:

```bash
npm run typecheck --prefix collab-mono/apps/web/agent-runtime-observer
npm run build --prefix collab-mono/apps/web/agent-runtime-observer
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-option-e-browser.cjs
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-real-gateway.cjs
```

Results:

- typecheck: pass
- build: pass
- app browser validation: pass
- design-loop artifact validation: pass
- real chat-gateway deterministic runtime validation: pass
- default live namespace uses `/chat`: implemented
- fake socket.io `/chat` gateway accepts observer connection: pass
- observer emits `request_run_status` after connection: pass
- fake gateway emits and app consumes:
  - `run_status_snapshot`
  - `orchestrator_run_started`
  - `sub_agent_run_started`
  - `run_trace_event`
  - `runtime_manifest_snapshot`
  - `coordination_requested`
  - `approval_requested`
- active orchestrator/sub-agent arrays in `RunStatusSnapshot` render as evidence timeline run state: pass
- pushed orchestrator/sub-agent run events render as evidence timeline run state: pass
- live runtime module appears in module priority table: pass
- live trace appears in evidence timeline: pass
- pushed coordination appears in recommendations: pass
- connected telemetry state appears in system status: pass
- server-side disconnect renders disconnected state and disables refresh: pass
- reconnect requests a fresh snapshot and restores live telemetry: pass
- reconnect flow has no browser console/page errors: pass

Generated additional screenshot:

- `../07-browser-review/agent-runtime-observer-live.png`

### 2026-07-01 Real Chat Gateway Deterministic Runtime Validation

Commands run:

```bash
npm run typecheck --prefix apps/components/chat-gateway
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-real-gateway.cjs
```

Results:

- chat-gateway typecheck: pass
- chat-gateway build inside deterministic runtime script: pass
- real `/chat` namespace accepts socket connection: pass
- real gateway emits `connected`: pass
- real gateway answers `request_run_status` with `run_status_snapshot`: pass
- snapshot shape includes active/recent run arrays, `tracesByRunId`, `manifestsById`, and `pendingApprovals`: pass
- real gateway `send_chat_prompt` with deterministic `CHAT_GATEWAY_TEST_RUNTIME`: pass
- `chat_reply_started` / `chat_reply`: pass
- `orchestrator_run_started` / `sub_agent_run_started`: pass
- generated trace events include `context_inspection`, `confidence`, `model_started`, and `output_created`: pass
- populated snapshot includes `1` completed orchestrator run, `1` completed sub-agent run, `9` trace events, and `1` manifest snapshot: pass
- observer combines gateway-generated snapshot with production static quality report: pass
- combined observer desktop module rows: `20 / 20`
- combined observer mobile module cards: `20 / 20`
- observer app connects to the real gateway and renders connected telemetry state: pass
- real-gateway viewport has no document-level horizontal overflow: pass
- browser console/page errors: none detected

Remaining review work:

- credentialed external-provider run if the environment has real model auth configured;
- manual assistive-technology pass for table/chart reading order;
- review mobile card density again with representative production data.

Subsequent validations below cover production static quality import and combined imported runtime/static sessions.

### 2026-07-01 Production Static Quality Report Validation

Commands run:

```bash
npm run typecheck --prefix apps/web/agent-runtime-observer
npm run build --prefix apps/web/agent-runtime-observer
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-real-gateway.cjs
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-option-e-browser.cjs
npm run typecheck --prefix apps/components/chat-gateway
```

Results:

- agent-runtime-observer typecheck: pass
- agent-runtime-observer build: pass
- app browser validation: pass
- real chat-gateway deterministic runtime validation: pass
- design-loop artifact validation: pass
- chat-gateway typecheck: pass
- production static quality report import: pass
- `apps/web/metrix-observer/public/metrics/refactor-coupling-report.json` module count rendered in desktop table: `20 / 20`
- production static report module count rendered as mobile cards: `20 / 20`
- production static report mobile horizontal overflow: none detected
- combined runtime/static imported session: pass
- combined desktop module count: `21 / 21` (`20` production static modules plus `1` runtime snapshot module)
- combined mobile module card count: `21 / 21`
- combined runtime evidence timeline visibility: pass
- combined runtime/static mobile order and horizontal overflow: pass

Remaining review work:

- credentialed external-provider run if the environment has real model auth configured;
- manual assistive-technology pass for table/chart reading order;
- manual visual density review with representative production data.

### 2026-07-07 Visual Parity Loop Quality Pass

Commands run:

```bash
npm run typecheck --prefix apps/web/agent-runtime-observer
npm run build --prefix apps/web/agent-runtime-observer
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs
```

Results:

- typecheck: pass
- build: pass
- app browser validation: pass
- visual parity shell anchored: pass
- visual parity compact header controls: pass
- visual parity first viewport hierarchy: pass
- visual parity investigation continuity: pass
- desktop/tablet/mobile document-level horizontal overflow: none detected
- combined runtime/static desktop session horizontal overflow: none detected
- combined runtime/static mobile session horizontal overflow: none detected

Generated additional screenshots:

- `../07-browser-review/agent-runtime-observer-first-viewport-desktop.png`
- `../07-browser-review/agent-runtime-observer-first-viewport-mobile.png`

Implementation notes:

- screenshot capture now scrolls to the top before image capture so sticky shell placement is reviewed from the intended first viewport;
- desktop intelligence layout now preserves Option E's three-column relationship between module priority, runtime/static correlation, and architecture signals;
- topbar, page header, runtime overview, table, analysis panels, and investigation row were tightened to restore operational dashboard density;
- tablet and mobile retain their stacked responsive contracts.
