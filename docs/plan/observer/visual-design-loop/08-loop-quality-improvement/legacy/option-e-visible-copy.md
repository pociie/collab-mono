# Option E Visible Copy Baseline

## Purpose

Cache visible copy from `option-e.png` for content parity review.

This is not an OCR-perfect transcript. Use `unknown` when text is too small or ambiguous. Product-specific runtime language may override reference copy only when the deviation is recorded in `option-e-ui-gap-register.md` or accepted deviations.

## Shell And Topbar

### Sidebar

Visible product identity:

- `AGENT RUNTIME OBSERVER`

Visible navigation groups and items:

| Group | Visible items |
|---|---|
| main | `Overview` |
| `RUNTIME QUALITY` | `Context Readiness`, `Execution Confidence`, `Coordination`, `Workflow Health`, `Runtime Trace` |
| `ARCHITECTURE HEALTH` | `Refactor Intelligence`, `Module Priority`, `Dependency Graph`, `Cycle Detection`, `Hotspots`, `Test Coverage`, `Migration Debt` |
| `AI INSPECTION` | `Risk Overview`, `Recommendations`, `Budget / Queue` |
| `DATA & INTEGRATION` | `Data Source`, `Import Report` |
| footer | `Settings` |

### Topbar

Visible controls:

- label `프로젝트`
- project value `Vite Proxy`
- label `환경`
- environment value `Production`
- status `Live`
- time-like value `09:42:18`
- `Auto refresh`
- search placeholder similar to `Search modules, services, traces...`
- help icon
- notification count `12`
- user avatar `SO`

Current app mismatch to track:

- current topbar exposes socket URL, workspace path, connect, analyze, disconnect, imported runtime report, and import JSON as primary controls.

## Header And Runtime Decision

### Page Header

Visible title:

- `Refactor Intelligence Board`

Visible subtitle:

- Korean subtitle indicating runtime signals and static architecture metrics are used to propose module refactor priorities.

Visible update/control:

- `마지막 업데이트: 09:42:18`
- `Refresh`

Accepted/decision item:

- Current app may keep `Agent Runtime Observer` as H1 because selected direction summary requires runtime observer identity.

### Runtime Risk Overview

Visible section title:

- `RUNTIME RISK OVERVIEW`

Visible card labels and values:

| Card | Value | Helper/notes |
|---|---:|---|
| overall runtime risk | `High` | Korean helper; risk module count appears as `14 / 72 (19%)` |
| `Context Readiness` | `92%` | `unknown` helper |
| `Execution Confidence` | `0%` | threshold `75%` below |
| `Coordination Blockers` | `3` | `open requests` |
| `Workflow Health` | `64%` | `degraded` |
| `Runtime Error Rate` | `7.2%` | recent baseline note |
| recent impact | `Medium` | Korean helper; affected module count appears as `6` |

## Primary Work Surface

### Module Priority Panel

Visible title:

- `MODULE PRIORITY`
- helper: `(Refactor Rank)`

Visible filters:

- `전체 72`
- `High 14`
- `Medium 20`
- `Low 38`

Visible table columns:

- `Rank`
- `모듈`
- `Runtime Risk`
- `Context Readiness`
- `Confidence`
- `Coord. Blockers`
- `Fan-in`
- `Fan-out`
- `Cycles`
- `Hotspot`
- `Test Ratio`
- `Migration Debt`
- `추천 작업`

Visible row examples:

| Rank | Module | Risk | Notes |
|---:|---|---|---|
| 1 | `vite:proxy /socket` | `Critical` | selected; action similar to immediate refactor |
| 2 | `vite:proxy /rewrite` | `High` | refactor action |
| 3 | `vite:proxy /middleware` | `High` | split recommendation |
| 4 | `vite:server /plugin` | `High` | refactor action |
| 5 | `vite:dev /hmr` | `Medium` | improvement action |
| 6 | `vite:config /resolve` | `Medium` | module action |
| 7 | `vite:build /manifest` | `Low` | maintain action |
| 8 | `vite:deps /optimizer` | `Low` | maintain action |

## Secondary Analysis

### Runtime + Static Correlation

Visible title:

- `RUNTIME ↔ STATIC CORRELATION`

Visible axis labels:

- y-axis: `Runtime Risk`
- x-axis: `Module Risk`
- scale labels: `Low`, `Medium`, `High`, `Critical`

Visible tooltip:

- selected module `vite:proxy /socket`
- runtime risk `Critical`
- module risk `Critical`
- confidence `0%`
- context `45%`

Visible insight cards:

- correlation around `0.71`
- top-right/high-risk region summary

### Architecture Signals

Visible title:

- `ARCHITECTURE SIGNALS`

Visible signal labels and values:

- cycles: `7`
- high fan-in modules: `18`
- duplicated hotspots: `23`
- low test ratio: `17`
- migration debt: `High`

Visible action:

- open architecture dashboard.

## Investigation Workflow

### Selected Module Detail

Visible title:

- `SELECTED MODULE DETAIL`
- selected module `vite:proxy /socket`
- status `Critical`

Visible tabs:

- `개요`
- `의존성`
- `코드 메트릭`
- `변경 이력`
- `관련 이슈`

Visible facts include:

- path similar to `packages/vite/src/node/server/proxy/socket.ts`
- owner or maintainer-like field;
- recent change count;
- code lines/type information;
- dependency count;
- test ratio;
- migration debt.

### Evidence Timeline

Visible title:

- `EVIDENCE TIMELINE`

Visible filters:

- `전체 신호`
- `Runtime`
- `Static`
- `Inspection`

Visible event kinds:

- `Runtime Risk`
- `Coordination`
- `Static Analysis`
- `Test Coverage`
- `Code Metrics`

Visible footer action:

- `더 보기`

### Refactor Recommendations

Visible title:

- `REFACTOR RECOMMENDATIONS`
- tag similar to `AI 제안`

Visible recommendation examples:

- `vite:proxy /socket 모듈 분해`
- `순환 의존 제거`
- `테스트 보강`

Visible metadata:

- `Impact`
- `Effort`
- values such as `High`, `Large`, `Medium`

Visible action:

- `작업 생성`

## System Status

Visible status labels:

- `DATA SOURCE`
- `INGESTION RATE`
- `TRACE STORAGE`
- `INSPECTION STATUS`
- `ACTIVE ALERTS`

Visible values:

- `Socket`
- `Connected`
- `1,250 events/s`
- `3.2 GB / 50 GB`
- `완료`
- active alert counts: `3`, `5`, `2`

## Unknown Or Ambiguous Copy

- Some Korean helper sentences are too small to extract reliably from the reference image.
- Some row action labels beyond the first rows are visually small and should be approximated or product-authored.
- Exact notification/user labels are not strict parity requirements unless the shell is being claimed as complete.
