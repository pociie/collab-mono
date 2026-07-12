# Option E Component And Information Audit

## Purpose

Use this audit before claiming `option-e.png` parity when the current app appears close in layout but different in design-system behavior or displayed information.

The audit separates four kinds of drift:

- design-token drift: color, typography, spacing, border, radius, shadow, focus, and status intensity;
- component-contract drift: anatomy, states, controls, table behavior, chart affordance, timeline item structure;
- information-model drift: labels, metric meaning, row counts, thresholds, event types, action copy, status vocabulary;
- capture-state drift: compared screenshots are not in equivalent live/local/imported/selected/hover/focus states.

## Current Comparison Contract

Reference target:

- target artifact: `resources/plan/observer/visual-design-loop/01-style-directions/option-e.png`
- target viewport: `1536 x 1024`
- target apparent state: production-like live socket dashboard, connected status, selected module tooltip visible, first viewport at scroll top

Current app comparison:

- current URL: `http://127.0.0.1:5177/`
- workspace path: `/Users/judangs/project/personal/front/collab-mono`
- required action: open settings, set `Workspace Path`, click `Analyze Workspace`, close settings, blur focus, scroll top
- current state: local workspace analysis; chat socket is optional and should not be treated as an error
- current screenshot: `resources/plan/observer/visual-design-loop/07-browser-review/agent-runtime-observer-local-workspace-current-1536.png`

This target/current pair is not state-identical. Any difference caused by live production data versus local workspace analysis must be classified as `capture-state drift`, `accepted local-mode deviation`, or `information-model work`, not as generic visual polish.

## Audit Workflow

### 1. Lock The Capture State

Before comparing components, record:

| Field | Required Value |
|---|---|
| viewport | `1536 x 1024` for Option E desktop parity |
| workspace path | `/Users/judangs/project/personal/front/collab-mono` |
| data mode | live socket, local workspace analysis, imported report, or empty |
| pre-capture action | e.g. `Analyze Workspace` |
| selected entity | selected module row and selected chart point |
| transient UI | tooltip, hover, focus ring, disclosure drawer open/closed |
| live state | connected, disconnected, local monitor, stale snapshot |

If these fields differ from the target, mark the difference before routing visual work.

### 2. Extract Target Component Contracts

For each Option E region, extract the intended component contract.

| Region | Component Contract | Target Signals |
|---|---|---|
| global command bar | project selector, environment selector, live status, search, help, alerts, user, refresh | compact controls, production/live state, low-height command surface |
| sidebar | brand lockup, grouped navigation, active row, secondary labels | runtime quality, architecture health, AI inspection, data/integration groups |
| runtime risk overview | seven compact metric cards | High risk, 92% context, 0% confidence, 3 blockers, 64% workflow, 7.2% error rate, Medium impact |
| module priority table | dense selected-row data table | 8 visible rows, target counts `72/14/20/38`, runtime/static columns, recommendation actions |
| runtime/static correlation | scatter chart plus selected tooltip and two insight cards | spread across low to critical, selected tooltip, explanatory insight cards |
| architecture signals | vertical metric summary plus dashboard action | cycles, high fan-in, hotspots, low tests, migration debt |
| selected module detail | selected module facts, tabs, key issues | module identity, file path, LOC, deps, test ratio, migration debt |
| evidence timeline | ordered mixed event stream | runtime, coordination, static analysis, test coverage, code metrics |
| recommendation queue | action cards with impact, effort, rationale, action button | three visible recommendations with clear next actions |
| status strip | data source, ingestion rate, trace storage, inspection status, active alerts | socket connected and operational ingestion/status semantics |

### 3. Extract Current App Facts

Current 1536 capture facts from the local workspace analysis state:

| Region | Current Fact |
|---|---|
| global command bar | `front/collab-mono`, `Local Analysis`, `LOCAL`, search, help, alerts, user, settings |
| runtime cards | `critical`, `93%`, `0%`, `3`, `63%`, `7.1%`, `High` |
| module table | 8 workspace-derived modules; counts `8/2/6/0`; selected `chat-gateway-contract` |
| chart | points cluster near upper-right; metric pills below chart instead of insight cards |
| architecture signals | cycles `2`, high fan-in `2`, duplicated hotspots `35`, low test ratio `3`, migration debt `High` |
| evidence timeline | two visible events in first viewport |
| recommendations | larger cards; about two visible cards in first viewport |
| status strip | `local monitor`, manifests, trace storage count, context inspection, active alerts |
| geometry | sidebar and topbar match closely; main content starts about 7px left of target and is about 16px wider |

## Difference Classification

### Design-Token Drift

| ID | Difference | Route | Validation |
|---|---|---|---|
| DS-01 | Current danger surfaces are stronger and more pink than target in runtime card, table row, detail, and recommendation regions. | design system: status tone/color roles | sample screenshot plus token inventory for danger/warn/success/info fills and borders |
| DS-02 | Current labels use heavier uppercase rhythm than target in several panels. | design system: typography | type role inventory for section kicker, card label, table header, row value, helper copy |
| DS-03 | Current main content width is slightly wider and left-shifted compared with target. | layout / design system spacing | DOM region map at 1536 with accepted tolerances |
| DS-04 | Current panels have slightly stronger boxed-card feel in lower investigation regions. | style effects / surface hierarchy | surface token comparison for panel, inset evidence, selected row, detail field |

### Component-Contract Drift

| ID | Difference | Route | Validation |
|---|---|---|---|
| CC-01 | Top command bar uses a visible `Settings` button where target shows compact refresh/help/alert/user command grammar. | component extraction: `GlobalCommandBar` | command anatomy checklist and desktop capture |
| CC-02 | Runtime cards are structurally close but `Overall runtime risk` and `Recent Impact` carry stronger critical semantics than target. | component extraction + information model | runtime card value invariant and tone invariant |
| CC-03 | Correlation panel uses four metric pills below the chart; target uses two insight cards. | component extraction: `RuntimeStaticCorrelationPanel` | DOM check for insight card count and chart tooltip |
| CC-04 | Architecture panel lacks the target dashboard action button and has shorter vertical rhythm. | component extraction: `ArchitectureSignalSummary` | visible action check and region-height tolerance |
| CC-05 | Evidence timeline shows too few visible mixed event rows for the target reading rhythm. | components: `EvidenceTimeline` | first-viewport event count by kind |
| CC-06 | Recommendation cards are too tall/wide for three visible target-like actions. | components: `RecommendationQueue` | first-viewport visible recommendation count and action button check |

### Information-Model Drift

| ID | Difference | Route | Validation |
|---|---|---|---|
| IM-01 | Target table represents proxy/service modules with aggregate counts `72/14/20/38`; current table represents local workspace modules with counts `8/2/6/0`. | implementation handoff / data contract | accepted local-mode deviation or fixture/view-model update |
| IM-02 | Target architecture signal values differ materially from current local analysis values. | implementation handoff / view-model | signal definition table and local/live mapping rule |
| IM-03 | Target status strip reports socket connected, ingestion rate, trace storage capacity, inspection status, and alert classes; current strip reports local monitor, manifests, trace event count, context inspection, active alert count. | brief / implementation handoff | local/live status strip equivalence table |
| IM-04 | Target selected module facts include vite proxy path, LOC, deps, test ratio, and migration debt; current selected module facts are workspace-derived and use different risk details. | information parity register | selected-module schema comparison |
| IM-05 | Target evidence timeline includes runtime, coordination, static analysis, test coverage, and code metrics; current local evidence is mostly local snapshot and handoff package. | view-model / fixture | event-kind coverage invariant |

### Capture-State Drift

| ID | Difference | Route | Validation |
|---|---|---|---|
| CS-01 | Target appears production/live connected while current comparison intentionally uses local analysis. | Step 1 state contract | capture record states the mode and accepted deviations |
| CS-02 | Target chart tooltip is visible. Current comparison should intentionally show the selected tooltip or explicitly classify tooltip absence. | browser review setup | scripted hover/selected tooltip check |
| CS-03 | Settings drawer must be closed and focus must be blurred before comparison. | browser review setup | screenshot setup script checks drawer closed and `outline: none` for summary |

## Work Packet Routing

Use these packets when converting the audit into implementation work.

| Packet | Includes | Excludes | Suggested Owner |
|---|---|---|---|
| token parity packet | DS-01, DS-02, DS-04 | data values, table counts | design system |
| command/status semantics packet | CC-01, IM-03, CS-01 | module table and chart | implementation handoff |
| runtime card packet | CC-02 | status strip and architecture panel | component extraction + view model |
| chart insight packet | CC-03, IM-05, CS-02 | table sorting | component extraction |
| architecture signal packet | CC-04, IM-02 | runtime cards | view-model + component extraction |
| investigation density packet | CC-05, CC-06 | global command bar | components |
| information schema packet | IM-01, IM-04, IM-05 | color token tuning | implementation handoff |

Do not group token parity and information schema changes in the same patch unless validation proves both surfaces at once. Mixed packets make it hard to tell whether the UI moved closer because the design system improved or because the data changed.

## Validation Requirements

The browser review script should verify at least:

- workspace path is set to `/Users/judangs/project/personal/front/collab-mono`;
- local analysis does not open a chat socket connection;
- drawer is closed, focus is not captured, viewport is `1536 x 1024`;
- key region rectangles stay within Option E tolerances;
- runtime card values and tones match the chosen state contract;
- chart has selected tooltip, grid labels, and either target-like insight cards or an accepted local-mode equivalent;
- table count, architecture signal values, status strip labels, evidence event kinds, and recommendation count are either matched or terminally classified.

## Closure Criteria

The audit is complete for a loop only when every listed difference is one of:

- matched;
- equivalent;
- accepted local-mode deviation;
- routed to a bounded work packet;
- data-blocked with a named missing source;
- deferred with rationale.

Do not mark visual parity complete while an information-model drift remains unclassified.
