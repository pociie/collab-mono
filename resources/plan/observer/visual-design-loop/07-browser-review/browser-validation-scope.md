# Option E Browser Validation Scope

## Purpose

Define the browser validation pass for the Option E visual design loop.

This phase verifies the current HTML artifacts from layout, component, repeated component, state, and responsive stages. It does not replace visual judgment, but it catches structural regressions before implementation handoff.

## Source Artifacts

### Layout

- `../03-layout/option-e-layout-skeleton.html`
- `../03-layout/option-e-responsive-layout-workbench.html`

### Components

- `../04-components/option-e-component-workbench.html`
- `../04-components/components/*/*-implementation.html`
- `../04-components/components/*/*-comparison.html`

### Repeated Components

- `../04-components/option-e-repeated-components-workbench.html`

### State And Interaction

- `../04-components/option-e-state-interaction-workbench.html`

## Validation Checks

| Check | Evidence |
|---|---|
| HTML artifacts render | Playwright can open every target file. |
| No unexpected horizontal overflow | `documentElement.scrollWidth <= window.innerWidth` for workbenches at target viewports. |
| Component fixed dimensions preserved | Each implementation reports its expected width/height. |
| Component internals remain inside frame | Important child elements remain inside each fixed component frame. |
| Source comparison coordinates preserved | Comparison files report expected frame dimensions and source crop background positions. |
| Responsive mobile order preserved | Mobile workbench exposes `data-mobile-order` sequence 1-8. |
| Repeated family coverage present | Repeated workbench renders all expected family sections. |
| State vocabulary coverage present | State workbench renders focus, stale, disconnected, empty, disabled samples. |
| Format rule preserved | No PNG/PDF generated in `04-components` or component folders by default. |

## Target Viewports

- Desktop: `1360 x 1200`
- Tablet: `820 x 1200`
- Mobile: `390 x 1200`

## Out Of Scope

- Pixel-perfect comparison against `option-e.png`.
- Final app implementation for the design-loop artifact script.
- Production accessibility audit with full keyboard walkthrough.
- Motion timing validation.
- Mobile browser device lab testing.

## App Implementation Validation

After the React app exists under `apps/web/agent-runtime-observer`, run the app-specific validation script in addition to the design-loop artifact script:

```bash
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs
```

This app script is in scope for Phase 9 implementation review. It validates:

- app route boot through Vite;
- runtime/static fixture import through the visible JSON drawer;
- Option E section coverage in the actual app;
- first-viewport visual parity composition:
  - sidebar and topbar shell anchoring;
  - compact topbar and page header;
  - runtime overview before module priority;
  - module priority as the dominant first-screen work surface;
  - investigation row continuity;
- module table filters;
- selected module linkage across table and correlation chart;
- table/chart semantic labels for screen-reader interpretation;
- evidence and recommendations after import;
- disabled control reasons;
- keyboard focus visibility;
- desktop/tablet/mobile horizontal overflow;
- mobile recommendation-before-evidence order;
- desktop/tablet module table visibility and mobile module card mode;
- production-scale static quality report import from `apps/web/metrix-observer/public/metrics/refactor-coupling-report.json`;
- production static report module rows and mobile module cards;
- combined production static quality report plus populated runtime snapshot import session;
- live socket disconnect and reconnect recovery state;
- generated app screenshots.
- first-viewport desktop and mobile screenshots.

It also starts a fake socket.io gateway on namespace `/chat` to validate the live contract used by `apps/components/chat-gateway`:

- the observer connects to `/chat`;
- the observer emits `request_run_status`;
- the gateway returns `run_status_snapshot`;
- populated `RunStatusSnapshot` run arrays are converted into evidence timeline run state;
- pushed `orchestrator_run_*` and `sub_agent_run_*` events are converted into evidence timeline run state;
- pushed `run_trace_event`, `runtime_manifest_snapshot`, `coordination_requested`, and `approval_requested` events are consumed and surfaced.
- server-side disconnect is rendered as a disconnected telemetry state;
- reconnect requests a fresh snapshot and restores live telemetry without browser errors.

The app script also imports the production static quality report to validate that the module priority model accepts the report's real field names:

- `root` as module path;
- `packageName` as display name;
- `score` as module score;
- `hotspotCount` as hotspot signal;
- `circularDependencyCount` as cycle signal;
- `generatedSourceFileCount` as generated ignored count;
- `testFileCount / fileCount` as test ratio.

It additionally imports production static quality data and populated runtime snapshot data as one JSON array to validate that:

- production static modules and runtime snapshot modules merge into one priority surface;
- runtime run state remains visible in the evidence timeline;
- mobile card mode handles the combined module count without document-level horizontal overflow.

For the real-service contract and deterministic runtime check, run:

```bash
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-real-gateway.cjs
```

This script builds and starts `apps/components/chat-gateway` with `CHAT_GATEWAY_TEST_RUNTIME=1`, starts the observer app, and validates:

- the real Nest socket.io gateway starts on namespace `/chat`;
- direct socket clients receive `connected`;
- `request_run_status` returns a `run_status_snapshot` with the expected `RunStatusSnapshot` shape;
- `send_chat_prompt` completes through the real gateway `ChatPromptWorkflowService` path without external model credentials;
- generated orchestrator/sub-agent runs appear in the returned `RunStatusSnapshot`;
- generated trace groups include context inspection, confidence, model started, and output created events;
- the observer can combine the gateway-generated snapshot with the production static quality report;
- the observer app can connect to the real gateway and render connected telemetry state;
- the real-gateway viewport has no document-level horizontal overflow;
- the deterministic runtime validation flow has no browser console/page errors.

## Failure Handling

When a check fails:

1. Identify the artifact and exact invariant that failed.
2. Fix the HTML/CSS or contract document closest to the failure.
3. Re-run `scripts/validate-option-e-browser.cjs`.
4. Record the result in `browser-validation-report.md`.

## Script

Run from the repository root:

```bash
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-option-e-browser.cjs
```
