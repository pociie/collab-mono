# Option E Information And Typography Contract

## Purpose

Use this contract when `agent-runtime-observer` visually resembles `option-e.png` in broad layout but still feels different because the font rhythm, displayed information categories, or internal component anatomy do not match.

This contract does not require target fixture values to match live or local workspace values. It requires each component to expose the same information slot type, reading order, and typography role.

## Typography Roles

| Role | Use | Target Behavior |
|---|---|---|
| `app-title` | main page title | largest visible type in the content canvas, compact line height |
| `page-helper` | short board purpose under title | muted, single-line or two-line maximum |
| `section-kicker` | uppercase section label | teal, compact, high confidence label |
| `panel-title` | panel title | stronger than helper, smaller than app title |
| `panel-helper` | panel summary/count/context | muted, compact, right-aligned when paired with title |
| `metric-label` | metric card label | uppercase, compact, wraps predictably |
| `metric-value` | primary metric decision/value | dominant within the metric card |
| `metric-helper` | threshold/status/basis | muted, short, directly below value |
| `metric-detail` | impact/action/context | smallest card text or sparkline slot |
| `table-header` | table column label | uppercase, narrow, stable height |
| `table-primary` | module name or primary row value | strongest text inside a row |
| `table-secondary` | module area/path/status context | muted, clipped secondary line |
| `badge` | severity/status/action chip | compact, uppercase where appropriate |
| `detail-label` | fact label in detail panels | uppercase, compact |
| `detail-value` | selected module facts | stronger, scannable, one-line default |
| `timeline-source` | evidence kind | uppercase, tone-colored |
| `timeline-title` | evidence title | primary row text |
| `timeline-summary` | evidence explanation | muted, clipped row text |
| `action-title` | recommendation title | strong, tone-colored when needed |
| `action-meta` | impact/effort/evidence count | chip or compact metadata |
| `status-label` | status-strip label | uppercase, compact |
| `status-value` | status-strip value | strong operational state |

## Component Information Slots

### Global Command Bar

Required slots:

- project scope: compact workspace/project label;
- environment: `Production`, `Local Analysis`, or equivalent state label;
- stream state: live/local/idle/disconnected plus update timestamp;
- refresh mode: auto-refresh toggle affordance;
- search scope: modules, services, traces;
- help, notification count, user identity, settings entry;
- hidden source summary for validation/accessibility.

### Sidebar Navigation

Required slots:

- brand lockup;
- grouped navigation: runtime quality, architecture health, AI inspection, data/integration;
- active item;
- primary label and optional secondary label;
- icon affordance for every actionable nav row;
- bottom settings/product-context note.

### Runtime Metric Card

Required anatomy:

- root: fixed-height card with tone border;
- top-left: `metric-label`;
- mid-left: `metric-value`;
- below value: `metric-helper` as threshold/status/basis;
- bottom/right: sparkline or `metric-detail`;
- no raw event ids or internal object terms.

Required card set:

- overall runtime risk;
- context readiness;
- execution confidence;
- coordination blockers;
- workflow health;
- runtime error rate;
- recent impact.

### Module Priority Table

Required anatomy:

- header: section kicker, title, row/result context;
- controls: severity filters with count;
- row: rank, module identity, runtime risk, context, confidence, coordination blockers, fan-in, fan-out, cycles, hotspot, test ratio, migration debt, recommended action;
- module identity cell: primary module name plus secondary module area/path/status, never full absolute path by default;
- selected row: visually stable selected state connected to chart/detail/timeline;
- action: compact recommendation chip/button text.

### Runtime Static Correlation

Required anatomy:

- panel header with target explanation;
- chart axes: runtime risk and module risk;
- visible selected point label;
- selected tooltip with module name, runtime risk, confidence, context;
- two insight cards under the chart.

### Architecture Signals

Required anatomy:

- section kicker and title;
- five signal rows: cycles, high fan-in, duplicated hotspots, low test ratio, migration debt;
- each row: label, value, threshold/helper;
- dashboard action button at the bottom.

### Selected Module Detail

Required anatomy:

- selected module identity: module name, severity badge, secondary area/path;
- detail tabs;
- verdict block: fitness/status, priority and migration debt basis;
- proposed action block;
- fact grid: dependencies, module risk, test ratio, cycle, code metrics, wrapper/alias;
- key issue list when available, clipped rather than raw-expanded.

### Evidence Timeline

Required anatomy:

- header: section kicker, selected module/event context, filters;
- row: severity marker, source kind, evidence title, short summary, time;
- mixed event source vocabulary: runtime risk, coordination, static analysis, test coverage, code metrics, inspection/runtime trace;
- raw JSON/details hidden by default.

### Refactor Recommendations

Required anatomy:

- header: section kicker, title, AI proposal badge;
- card: icon, recommendation label, title, action button;
- metadata: impact and effort;
- rationale summary;
- evidence count/reference count;
- three visible cards in first viewport where data exists.

### System Status Strip

Required slots:

- data source;
- ingestion rate;
- trace storage/progress;
- inspection status;
- active alerts grouped by severity.

## Current Implementation Pass

The current implementation now has a layout-level Option E shell and component groups, but this contract must guide the next refinement layer:

- move component-visible text into named slot classes or `data-slot` markers;
- route typography through role tokens instead of local ad hoc sizes;
- keep actual live/local metric values, but normalize displayed information categories;
- validate component anatomy separately from region geometry.

## Validation Requirements

Browser validation should verify:

- seven runtime cards expose `label`, `value`, `helper`, and either `detail` or `sparkline`;
- module identity cells expose `primary` and `secondary` text;
- selected detail exposes `identity`, `tabs`, `verdict`, `proposed-action`, `fact-grid`, and `issues`;
- evidence rows expose `source`, `title`, `summary`, and `time`;
- recommendation cards expose `label`, `title`, `impact`, `effort`, `rationale`, `action`, and `evidence-count`;
- status strip exposes exactly five operational slots.

## Closure Criteria

This pass is complete when:

- typography roles exist as CSS tokens;
- the major Option E components use named information slots;
- browser validation proves the slot contract;
- layout validation still passes for local workspace, imported static report, live socket, reconnect, desktop, tablet, and mobile states.
