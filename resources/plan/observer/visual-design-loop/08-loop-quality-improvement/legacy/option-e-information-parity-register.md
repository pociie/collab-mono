# Option E Information Parity Register

## Purpose

Track visible information mismatches between `option-e.png` and the current rendered `Agent Runtime Observer` UI before additional visual styling work.

This register exists because the app can visually resemble Option E while still communicating different labels, values, controls, grouping, or action intent.

## Source Artifacts

- reference image: `../01-style-directions/option-e.png`
- visible copy baseline: `option-e-visible-copy.md`
- current desktop screenshot: `../07-browser-review/agent-runtime-observer-desktop.png`
- current first viewport screenshot: `../07-browser-review/agent-runtime-observer-first-viewport-desktop.png`
- current app source: `../../../../../apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`

## Terminal States

- `matched`: current visible content matches the Option E intent.
- `equivalent`: current content differs but answers the same product question with current data.
- `accepted`: intentionally different product decision with rationale.
- `data-blocked`: current fixture or view model cannot supply the Option E information.
- `unknown`: source image or desired product behavior is ambiguous and needs a decision.
- `superseded`: replaced by a newer gap or broader decision.

Non-terminal states:

- `todo`
- `reviewing`
- `in-progress`

No item should remain `in-progress` after an information parity loop ends.

## Content Gap Types

- `label`: title, section name, column header, control label, action label, or status label differs.
- `value`: metric, count, percentage, timestamp, severity, or source reference differs.
- `grouping`: information appears in a different section, card, table column, or control group.
- `intent`: action or region answers a different product question than Option E.
- `data-source`: required value is unavailable, derived differently, or supplied by another source.
- `language`: Korean/English wording, tone, or terminology differs.

## Gap Register

| Id | Region | Type | Option E Information | Current Rendered Information | Decision Needed | Resolution Plan | Validation | Status |
|---|---|---|---|---|---|---|---|---|
| IP-TOPBAR-001 | topbar | label/grouping/intent | project, environment, live state, time, auto refresh, search, refresh/help/notification/user | project/environment/live-or-idle/search/refresh/help/notification/user; socket/workspace/import controls are tucked under `Operations`, and source state is screen-reader-only | source/import state belongs in advanced controls, not the closed topbar; `Idle` is an allowed state equivalent to Option E's `Live` when no gateway is connected | keep closed topbar as product-level controls; do not promote socket URL, workspace path, import JSON, or source label into the primary bar | screenshot review; `TopControlBar` source review | equivalent |
| IP-SIDEBAR-001 | sidebar | label/grouping | grouped runtime quality, architecture health, AI inspection, data/integration navigation | grouped runtime, architecture, AI inspection, data/integration navigation with `Agent Runtime Observer` identity | no product decision needed | keep current grouped navigation; product identity is intentionally retained | sidebar DOM text review | equivalent |
| IP-HEADER-001 | page header | label/intent | `Refactor Intelligence Board` is primary board title | `Agent Runtime Observer` remains H1; `Refactor Intelligence Board` appears as eyebrow | accepted product identity or title swap | keep as accepted if selected direction summary continues to require app identity | selected direction summary; screenshot | accepted |
| IP-RUNTIME-001 | runtime overview | value/data-source | overall risk `High`, context `92%`, confidence `0%`, blockers `3`, workflow `64%`, error rate `7.2%`, recent impact `Medium` | current fixture shows critical risk, context `20%`, confidence `42%`, blockers `1`, workflow `53%`, error rate `80%`, static hotspot `100` | exact numeric parity is not required because the app uses current observer fixtures; card intents must stay aligned | keep fixture-derived values; validate that each card maps to the same runtime trust question before visual tuning | screenshot review; `runtimeCards` source review; `deriveObserverViewModel` derivation | equivalent |
| IP-RUNTIME-002 | runtime overview | label | Option E final card is recent impact / affected modules | final card now uses `Recent Impact` and derives affected-module count from current high/medium module tones | current product data supplies an equivalent affected-module signal instead of exact Option E fixture counts | keep fixture-derived impact label and affected module count | app validation; `runtimeCards` source review | equivalent |
| IP-TABLE-001 | module table | label/value/data-source | Vite proxy module rows with `vite:proxy /socket`, risk/context/confidence/debt/action values | current fixture rows use `runtime-gateway`, `runtime-socket-bridge`, and observer app paths | product-specific observer modules are valid equivalents to the generated Vite proxy sample rows | keep product-specific rows; do not chase exact Vite names unless a Vite Proxy reference fixture is explicitly introduced | screenshot review; `ModulePriorityPanel` row source; selected direction summary product framing | equivalent |
| IP-TABLE-002 | module table | label/language | `Migration Debt` column and Korean action labels | table now uses `Migration Debt` with Korean action labels | explicit Option E column language fits current desktop/table/mobile validation | keep full header unless future density validation fails | app validation; table header screenshot after screenshot refresh | matched |
| IP-CORRELATION-001 | correlation chart | label/value | selected tooltip shows `vite:proxy /socket`, runtime risk critical, module risk critical, confidence/context | chart x-axis now uses `Module Risk`; selected insight rows expose runtime risk, module risk, confidence, and context | visible selected detail is equivalent to the Option E tooltip while using current observer fixture values | keep visible insight rows as the selected-point detail contract | app validation; chart text/accessibility review | equivalent |
| IP-ARCH-001 | architecture signals | grouping/value | global architecture signals: cycles, high fan-in modules, duplicated hotspots, low test ratio, migration debt | architecture cards now use global aggregates for cycles, high fan-in, duplicated hotspots, low test ratio, and migration debt | current implementation now answers the global architecture-summary question expected by Option E | keep selected-module architecture facts in `Selected Module Detail` rather than this panel | app validation; architecture card text review | matched |
| IP-DETAIL-001 | selected detail | label/grouping/value/data-source | selected module detail includes path, owner/maintainer-like field, recent change count, LOC/type, dependency, test ratio, migration debt | selected detail tabs/facts now align toward dependency, code metrics, test ratio, migration debt, cycle, and wrapper/alias; owner/change/LOC-like fields remain unavailable | current schema covers equivalent investigation facts but cannot supply owner/maintainer, recent changes, or LOC/type | keep available facts; mark unavailable owner/change/LOC-like fields as data-source limited until fixture/schema expands | app validation; `SelectedModuleDetailPanel`; `StaticModuleQuality` schema | data-blocked |
| IP-EVIDENCE-001 | evidence timeline | label/grouping | Runtime, Coordination, Static Analysis, Test Coverage, Code Metrics events | event source mapping now includes Coordination, Test Coverage, Code Metrics, Static Analysis, Runtime Risk, Inspection, and Runtime Trace where event type/detail supports it | taxonomy is equivalent for available trace data; exact event count remains fixture-derived | keep source-detail inspection as secondary disclosure | app validation; `EvidenceTimelinePanel`; `evidenceSourceLabel` source review | equivalent |
| IP-REC-001 | recommendations | label/intent | refactor action cards with impact, effort, rationale, evidence refs, `작업 생성`; section title `REFACTOR RECOMMENDATIONS` and AI proposal tag | recommendation cards retain action title/rationale/impact/effort/evidence/`작업 생성`; section copy now uses `Refactor Recommendations` and `AI 제안` helper text | action-card contract and heading/tag intent are equivalent to Option E with current product data | keep product-specific recommendation sources | app validation; recommendation DOM text | equivalent |
| IP-STATUS-001 | status strip | label/value/data-source | data source, ingestion rate, trace storage, inspection status, active alerts | current strip shows data source, manifests, trace storage, context inspection, active alerts | `Manifests` is not an ingestion-rate equivalent; current view model has trace event count and manifest count, but no events-per-second ingestion metric | mark exact ingestion rate as `data-blocked`; keep `Manifests` as accepted observer telemetry or relabel only if a rate field is added later | status DOM text; `systemStatusItems`; `ObserverViewModel.trace` fields | data-blocked |

## Review Rules

- Resolve `label`, `grouping`, and `intent` gaps before visual-only styling.
- Exact values may be `equivalent` when they come from current product fixtures.
- Do not mark a region visually complete while a `must-match` information gap is `todo`.
- Use `data-blocked` when current app data cannot produce the Option E information without backend or fixture changes.
- Use `accepted` only when the product direction intentionally differs from Option E.

## Current State

The information parity phase is closed. All listed gaps are terminal.

Current restart work continues through `option-e-restart-queue.md`.

`IP-05` implemented the bounded visible-copy/data changes and left only documented data-source limitations for unavailable exact fields.
