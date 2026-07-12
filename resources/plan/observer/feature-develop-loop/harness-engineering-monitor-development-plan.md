---
loop:
  schema: loop-plan/v1
  discover: true
  status: draft
  profile: feature-development
  related_visual_loop: resources/plan/observer/visual-design-loop/08-loop-quality-improvement/option-e-component-subagent-remediation-plan.md
---

# Harness Engineering Monitor Development Plan

## Purpose

Use this plan to extend `apps/web/agent-runtime-observer/` into a functional harness engineering monitor while also fixing the current high-impact UI usability gaps that prevent reviewers from inspecting the real data.

The target behavior is:

- the navbar exposes a dedicated harness engineering monitor tool;
- users can run or request a real chat-prompt-driven harness task, not a mock task;
- runtime socket events and workspace reports remain separated but can be correlated;
- each visible metric is derived from real report/import/socket evidence or an explicit unavailable state;
- major panels scroll so the user can inspect all content;
- `Module Priority` no longer clips important right-side columns;
- `Selected Module Detail` has functional tabs for overview, dependency, code metric, change history, and related issue views.

This document follows the operating style of `resources/plan/observer/visual-design-loop/08-loop-quality-improvement/option-e-component-subagent-remediation-plan.md`: bounded lanes, explicit inputs, source-of-truth contracts, dispatch rules, validation gates, and a loop ledger.

## Inputs

| Input | Path / State |
|---|---|
| app plan | `resources/plan/observer/agent-runtime-observer-app-plan.md` |
| visual remediation plan | `resources/plan/observer/visual-design-loop/08-loop-quality-improvement/option-e-component-subagent-remediation-plan.md` |
| feature loop baseline | `resources/plan/observer/feature-develop-loop/agent-runtime-observer-feature-implementation-plan.md` |
| app source | `apps/web/agent-runtime-observer/` |
| app shell | `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx` |
| sidebar navigation | `apps/web/agent-runtime-observer/src/components/shell/WorkspaceSidebar.tsx` |
| command/settings surface | `apps/web/agent-runtime-observer/src/components/shell/GlobalCommandBar.tsx` |
| board layout | `apps/web/agent-runtime-observer/src/components/OptionEBoard.tsx` |
| module priority table | `apps/web/agent-runtime-observer/src/components/module-priority/ModulePriorityTable.tsx` |
| selected module detail | `apps/web/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx` |
| data/model projection | `apps/web/agent-runtime-observer/src/observerModel.ts` |
| workspace report loader | `apps/web/agent-runtime-observer/src/data/workspaceReportLoader.ts` |
| stylesheet | `apps/web/agent-runtime-observer/src/styles.css` |
| canonical workspace | `/Users/judangs/project/personal/front/collab-mono` |
| local app URL | `http://127.0.0.1:5177/` |

## Current Findings

| ID | Finding | Current Evidence | Impact |
|---|---|---|---|
| HEM-001 | Major panels use fixed grid regions and several `overflow: hidden` rules. | `styles.css` panel, table, detail, timeline, recommendation regions. | Users cannot inspect all rendered content when real workspace data is denser than target mock data. |
| HEM-002 | `Module Priority` has many columns and can clip on the right side. | `ModulePriorityTable.tsx` renders runtime, context, confidence, coordination, fan, cycle, hotspot, test, migration, action columns. | Important metrics and action cells can be hidden rather than intentionally scrollable. |
| HEM-003 | `Selected Module Detail` shows tab labels but does not switch content. | `SelectedModuleDetail.tsx` maps tab labels to static spans. | The UI implies five investigative views but only one combined detail body is available. |
| HEM-004 | Harness mode exists in the command bar, but no dedicated harness monitor workspace exists. | `GlobalCommandBar.tsx` has `MonitoringMode = 'combined' | 'harness' | 'refactor'`. | Users cannot run a real prompt-driven harness task from a dedicated monitor view. |
| HEM-005 | Socket connection can request run status, but prompt submission is not modeled. | `AgentRuntimeObserverApp.tsx` connects socket and emits `request_run_status`. | The app can observe gateway events but cannot yet start a real chat-prompt harness run. |
| HEM-006 | Harness metrics exist conceptually but need a user-facing composite decision layer. | `agent-runtime-observer-app-plan.md` defines workflow metrics and derived signals. | Users see metrics but not enough synthesized guidance about what to improve. |

## Product Contract

The harness engineering monitor must answer these questions:

| Question | Required Behavior |
|---|---|
| Can I test a harness engineering task from this app? | A navbar item opens a harness monitor screen with a prompt console, run controls, gateway status, and run session state. |
| Did the app execute a real prompt or show temporary data? | Every run must have a source label: `live gateway`, `imported run`, `workspace report`, or explicit `not connected`. No placeholder run data is allowed. |
| Which harness quality metrics changed during the run? | The monitor projects workflow metrics from socket events or imported/report evidence and shows unavailable metrics as missing, not as zero-risk. |
| What do the metrics mean together? | Composite insights group related metrics into actionable signals such as context debt, handoff risk, coordination friction, and trace completeness. |
| Can I inspect dense results? | Major panels have either page-level or panel-level scroll exposure. No primary content is hidden by fixed-height clipping. |
| Can I inspect the selected module by topic? | `Selected Module Detail` exposes functional tabs with different content groups. |

## UI Remediation Contract

### Major Panel Scroll Contract

Every primary content panel must expose all rendered information.

| Panel | Scroll Rule | Notes |
|---|---|---|
| `Runtime Risk Overview` | card row may horizontally scroll only below tablet widths; card text must not clip at desktop target. | Keep first-row overview scan dense. |
| `Module Priority` | table body supports vertical inspection and table viewport supports horizontal scroll when columns exceed width. | Preserve the selected row and header context. |
| `Runtime + Static Correlation` | chart and insight cards must remain visible; if vertical space is insufficient, insight cards scroll within the panel body. | Do not distort chart aspect ratio to solve overflow. |
| `Architecture Signals` | signal list scrolls vertically if rows exceed visible height. | Right rail must not cut off lower signal rows. |
| `Selected Module Detail` | tab content body scrolls; tab list remains visible. | Facts, issue rows, and long paths must remain inspectable. |
| `Evidence Timeline` | evidence list scrolls; toolbar remains visible. | Raw drawer scroll is allowed independently. |
| `Refactor Recommendations` | recommendation list scrolls; header and action controls remain visible. | Do not hide lower cards behind the status strip. |
| `System Status Strip` | on narrow widths, status items may horizontally scroll or wrap intentionally. | Alert chips must remain reachable. |

Acceptance checks:

- no primary panel relies on `overflow: hidden` as the only way to manage dense real data;
- scroll containers have visible or discoverable scroll behavior;
- keyboard users can reach scrollable regions and controls;
- first viewport still shows the Option E workbench structure.

### Module Priority Clipping Contract

`Module Priority` must treat its wide column set as a table viewport, not as clipped content.

Required changes:

- `.module-table-wrap` uses `overflow-x: auto` at desktop and smaller breakpoints;
- `.module-table` has an intentional `min-width` based on visible columns;
- sticky or visually stable table header is preferred when vertical scrolling is introduced;
- rightmost columns, including migration debt and recommended action, must be reachable;
- row selection must still update selected detail, chart, and evidence timeline;
- responsive card view remains available for narrow screens.

Do not solve clipping by deleting meaningful metric columns unless a separate product decision removes them from the module table and relocates them to detail tabs.

### Selected Module Detail Tab Contract

The current static tab labels must become functional tabs.

| Tab | Information Contract | Source |
|---|---|---|
| `개요` | identity, fitness status, priority, proposed action, short verdict, source availability. | selected module + view model |
| `의존성` | fan-in, fan-out, cycle state, high fan-in/fan-out notes, dependency risk explanation. | static module report |
| `코드 메트릭` | hotspot, test ratio, test file count, wrapper/alias counts, migration debt, score contributors. | static module report |
| `변경 이력` | migration/debt notes, source report timestamps, latest related evidence, unavailable state if history is not collected. | source reports + evidence timeline |
| `관련 이슈` | module issues, recommendations, related evidence events, coordination/approval references when available. | `moduleIssues()`, recommendations, traces |

Implementation requirements:

- use button-based tabs with `role="tablist"`, `role="tab"`, `aria-selected`, and `aria-controls`;
- preserve `data-component` and `data-slot` selectors used by the visual comparison loop;
- each tab has an empty state when its source is unavailable;
- tab content is scrollable without moving the panel header or tab row off screen.

## Harness Monitor Contract

### Navigation

Add a dedicated navbar item under `Runtime Quality` or a new `Harness Engineering` group.

Recommended navigation:

| Nav Item | Target |
|---|---|
| `Harness Monitor` | new `#harness-monitor` panel or workspace region |
| `Runtime Trace` | existing evidence timeline |
| `Workflow Health` | recommendations/quality area |

The nav item must not merely switch the command bar monitoring mode. It should expose a concrete work surface where the user can run a prompt and inspect the resulting metrics.

### Prompt Run Console

The harness monitor view should include:

- prompt textarea;
- workspace path display;
- gateway/socket status;
- run button;
- stop/cancel button if gateway contract supports it;
- request snapshot button;
- latest run id;
- run source label;
- status text for `idle`, `connecting`, `submitted`, `running`, `waiting approval`, `completed`, `failed`, and `unavailable`.

No mock run should be created when the gateway is missing. The unavailable state should explain which contract is missing.

### Gateway Contract

Before implementation, confirm the real gateway protocol.

| Capability | Required Contract |
|---|---|
| connect | socket URL/path and namespace |
| submit prompt | event or HTTP endpoint that accepts `{ workspacePath, prompt, mode? }` |
| identify run | response or event containing `runId` |
| observe run | socket events for run started/updated/completed/failed |
| observe trace | `run_trace_event` or equivalent |
| observe approval | approval requested/updated events |
| observe coordination | coordination requested/updated/resolved events |
| snapshot | request and receive current run status |

If prompt submission does not exist yet, create this plan's implementation as a blocked lane and do not fake the execution in the observer UI.

## Harness Metrics And Composite Insights

Use the app-plan metric vocabulary as the base layer.

### Raw Harness Metrics

| Metric | Meaning | Display |
|---|---|---|
| `workflow.low_confidence_ratio` | Share of low-confidence execution steps. | warn/recover card |
| `workflow.confidence_recovery_rate` | Whether low confidence recovers after context/tool actions. | recovery trend |
| `workflow.handoff_package_gap_ratio` | Missing handoff package/evidence during agent transfer. | handoff risk |
| `workflow.context_budget_warning_rate` | Context budget pressure during execution. | context debt |
| `workflow.unresolved_skill_ref_count` | Skill references that could not be resolved. | routing/tooling warning |
| `workflow.avg_evidence_per_step` | Evidence density per execution step. | trace quality |
| `workflow.evidence_missing_refs_ratio` | Events without usable evidence references. | instrumentation gap |
| `workflow.feedback_resolution_rate` | Whether feedback loops resolve issues. | coordination quality |
| `workflow.approval_gate_ratio` | Share of steps blocked by approval gates. | approval friction |

### Composite Insights

Composite metrics should be shown as explanations with `why` and `next action`, not as isolated decorative numbers.

| Insight | Input Combination | User Value | Suggested UI |
|---|---|---|---|
| `Prompt Readiness Risk` | context readiness, confidence gap, missing context, evidence missing refs | Indicates whether the prompt can be executed safely. | top harness summary card |
| `Context Debt Index` | missing/risky/misplaced context, budget warnings, evidence missing refs | Explains whether context assembly is the root cause. | context/workflow grouped issue |
| `Execution Reliability` | confidence recovery, trace completeness, avg evidence per step | Shows if the run can be trusted after recovery behavior. | reliability card + timeline link |
| `Handoff Risk` | handoff gap, selected agents, policy adjustment count, coordination count | Shows if agent transfer is losing important work context. | routing/coordination card |
| `Coordination Friction` | approval gate ratio, coordination blockers, feedback resolution inverse | Shows whether approvals or unanswered requests are blocking flow. | blocker queue summary |
| `Instrumentation Gap` | trace completeness, missing evidence refs, manifest snapshot count | Distinguishes product failure from observability failure. | trace health card |
| `Refactor Before Run Signal` | high static priority, cycle/hotspot, low test ratio, runtime low confidence | Warns when runtime failures likely come from structural code risk. | module detail and recommendation |
| `Test First Signal` | low test ratio, high hotspot, migration debt, failed validation events | Suggests characterization tests before refactor execution. | recommendation card |

Display rules:

- every composite insight must link back to source metrics or evidence events;
- unavailable inputs produce a partial/unknown state, not a fabricated score;
- contradictory signals should show `needs review` with the conflicting inputs;
- high-risk insights should offer a concrete next action such as `add context`, `request approval`, `capture trace`, `add characterization tests`, or `split module cycle`.

## Source Mode Contract

The existing source mode split remains valid and must be extended without collapsing live prompt runs into local analysis.

| Mode | Role In This Plan |
|---|---|
| `empty` | no prompt run, no report, no fake metrics |
| `static-report` | refactor/module metrics only; harness prompt metrics unavailable |
| `context-report` | context/harness evidence from report where available; no live run implication |
| `combined` | report-backed static + context/harness evidence |
| `imported` | user-provided run/report evidence |
| `live` | socket/gateway events from real run |
| `harness-live` or run session metadata | recommended extension for real prompt run state if `live` is too broad |

## Subagent Lane Matrix

The coordinator owns contracts, data model integration, and validation. Component and feature lanes can run in parallel after the shared contracts are stable.

| Lane | Dispatch Type | Scope | Primary Files | Done When |
|---|---|---|---|---|
| scroll exposure lane | parallel-safe after layout audit | add intentional scroll behavior to dense panels | `styles.css`, panel components if wrappers are needed | all primary content is reachable without clipping |
| module table lane | parallel-safe | fix right-side clipping and table viewport behavior | `ModulePriorityTable.tsx`, `styles.css` | rightmost table columns are reachable at desktop/tablet/mobile |
| selected detail tabs lane | parallel-safe | replace static tab labels with functional tab panels | `SelectedModuleDetail.tsx`, `styles.css`, tests | five tabs expose topic-specific content and empty states |
| harness navigation lane | serial-first | add dedicated nav target and board region | `WorkspaceSidebar.tsx`, `OptionEBoard.tsx`, `AgentRuntimeObserverApp.tsx` | navbar opens a visible harness monitor surface |
| prompt gateway contract lane | read-only first, then serial | verify or implement prompt submission contract | gateway docs/source, `AgentRuntimeObserverApp.tsx`, new client adapter | real prompt submit path is known or documented blocked |
| harness run model lane | serial after gateway contract | model run session, event merge, source labels | `observerModel.ts`, new `data/harnessPromptClient.ts` | run session state updates from real events |
| harness metrics projection lane | parallel-safe after model lane | compute raw and composite harness insights | `observerModel.ts`, harness monitor components | metrics show evidence-backed values/partial states |
| harness monitor UI lane | parallel-safe after nav/model | prompt console, run status, metric cards, timeline links | new monitor components, `styles.css` | user can run prompt or see honest unavailable state |
| validation lane | serial integration | unit/browser/visual/gateway validation | tests and scripts | all required checks pass or blockers are recorded |

### Parallelization Rule

These lanes can run together after a coordinator creates the shared contracts:

- `scroll exposure lane`;
- `module table lane`;
- `selected detail tabs lane`;
- `prompt gateway contract lane` as read-only inspection;
- `harness metrics projection lane` only after model shape is stable.

Serialize lanes that edit the same model or shell contracts:

- `harness navigation lane`;
- `harness run model lane`;
- `prompt gateway contract lane` when writing code;
- `validation lane`.

## Work Phases

### Phase 1. Contract And Evidence Inventory

Purpose: avoid building UI against a guessed gateway or guessed metric source.

Tasks:

- inspect chat gateway prompt/run contract;
- list available socket events and HTTP endpoints;
- confirm whether prompt submission exists;
- classify all requested UI fixes as component remediation or feature development;
- update this plan with blocker details if gateway execution is unavailable.

Exit criteria:

- prompt execution is either confirmed with an event/endpoint or explicitly blocked;
- no implementation task relies on temporary harness data.

### Phase 2. UI Inspection Fixes

Purpose: make current data inspectable before adding more live functionality.

Tasks:

- add scroll exposure to dense primary panels;
- fix `Module Priority` horizontal/right-side clipping;
- implement functional `Selected Module Detail` tabs;
- preserve visual comparison selectors;
- rerun visual/browser audit.

Exit criteria:

- every major panel exposes all content;
- rightmost table data is reachable;
- selected module tabs switch content and have empty states.

### Phase 3. Harness Monitor Shell

Purpose: add a dedicated work surface from the navbar.

Tasks:

- add `Harness Monitor` nav item;
- add `#harness-monitor` component region;
- add prompt console empty/unavailable state;
- separate monitor source labels from workspace analysis labels.

Exit criteria:

- clicking the navbar item focuses or opens the harness monitor;
- the monitor clearly states whether gateway prompt execution is available.

### Phase 4. Real Prompt Run Integration

Purpose: allow users to test harness engineering through real chat prompts.

Tasks:

- add prompt state and run session state;
- add gateway submit client using the confirmed contract;
- map run id, run status, trace, approval, coordination, and snapshot events;
- keep local workspace analysis independent from gateway failures.

Exit criteria:

- a real prompt can be submitted when gateway is connected;
- run events update the observer state;
- gateway failure does not fabricate data or break local analysis.

### Phase 5. Metric Projection And Composite Insights

Purpose: turn raw harness signals into useful engineering feedback.

Tasks:

- compute raw workflow metrics from run events or report/import evidence;
- compute composite insights listed in this plan;
- add evidence links from insight cards to timeline/detail surfaces;
- show partial/unknown states when required inputs are missing.

Exit criteria:

- users can see which metric combination caused each insight;
- every high-risk insight has a next action;
- partial evidence is displayed honestly.

### Phase 6. Validation And Feedback Loop

Purpose: make the next iteration repeatable.

Tasks:

- add unit tests for tab content projection and metric composites;
- add browser tests for scroll exposure and table right-edge reachability;
- add deterministic socket/import tests for harness metric projection;
- keep real gateway smoke separate from deterministic tests;
- update visual comparison artifacts if layout changes are intentional.

Exit criteria:

- typecheck, unit tests, build, browser audit pass;
- real gateway smoke passes or records a precise external blocker;
- this plan's loop ledger is updated with completed and blocked items.

## Validation Gates

| Gate | Command / Check | Required Result |
|---|---|---|
| Typecheck | `npm --prefix apps/web/agent-runtime-observer run typecheck` | pass |
| Unit tests | `npm --prefix apps/web/agent-runtime-observer test` | pass |
| Build | `npm --prefix apps/web/agent-runtime-observer run build` | pass |
| Browser audit | `npm run --silent observer:visual-audit` | pass or documented intentional visual delta |
| Scroll inspection | desktop `1536 x 1024`, tablet, mobile | no primary content is unreachable |
| Module table reachability | desktop/tablet horizontal scroll check | rightmost columns reachable |
| Detail tab behavior | keyboard and click interaction | all tabs switch content and expose empty states |
| Prompt run smoke | `node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-real-gateway.cjs` | real gateway connects, prompt submit completes with deterministic test runtime, snapshot and trace events render |
| Socket independence | local workspace analysis while gateway unavailable | local reports still load |

## Regression Rules

- Do not add sample prompt runs to normal user-facing state.
- Do not make `Analysis Workspace` depend on chat socket success.
- Do not hide missing gateway contracts behind disabled controls without explanation.
- Do not remove visual comparison `data-component` or `data-slot` selectors without updating the registry.
- Do not solve overflow by clipping content inside fixed-height panels.
- Do not collapse harness monitoring and static refactor monitoring into one ambiguous source label.

## Loop Dispatch Template

Use this format when assigning subagents.

```text
Lane:
Scope:
Files allowed:
Inputs to read:
User-visible issue:
Source/data contract:
Selectors to preserve:
Validation:
Blocked if:
Expected output:
```

Example:

```text
Lane: selected detail tabs lane
Scope: turn static tab labels into functional tab panels
Files allowed:
- apps/web/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx
- apps/web/agent-runtime-observer/src/styles.css
Inputs to read:
- harness-engineering-monitor-development-plan.md
- option-e-component-subagent-remediation-plan.md selected-module-detail contract
User-visible issue:
- tab labels exist but do not show separate overview/dependency/code/history/issue content
Source/data contract:
- use selected module, view model, source label, and explicit empty states only
Selectors to preserve:
- data-component="selected-module-detail"
- data-component="selected-detail-tabs"
- data-slot="detail-tabs"
- selected detail fact/issue selectors
Validation:
- typecheck
- unit/browser interaction test when available
Blocked if:
- required source data is not represented in the model
Expected output:
- patch plus validation result and any missing-source notes
```

## Execution Ledger

| Item | Status | Owner Lane | Notes |
|---|---|---|---|
| HEM-001 major panel scroll exposure | implemented | scroll exposure lane | Primary dense panels now expose content through intentional scroll containers; visual audit passed after preserving first-viewport Option E hierarchy. |
| HEM-002 module table clipping | implemented | module table lane | Desktop/tablet table viewport now supports horizontal scrolling with an intentional table min-width; mobile card fallback remains available. |
| HEM-003 selected detail functional tabs | implemented | selected detail tabs lane | `개요`, `의존성`, `코드 메트릭`, `변경 이력`, `관련 이슈` are button tabs with topic-specific content and empty states. |
| HEM-004 navbar harness monitor | implemented | harness navigation lane | `Harness Monitor` is available under `Runtime Quality` and scrolls to the dedicated `#harness-monitor` work surface. |
| HEM-005 real prompt execution | implemented | prompt gateway contract lane | Observer emits the confirmed `send_chat_prompt` socket event and tracks `chat_reply_*`, trace, approval, coordination, and snapshot events. Real gateway smoke now passes with `CHAT_GATEWAY_TEST_RUNTIME=1`. |
| HEM-006 composite harness insights | implemented | harness metrics projection lane | Harness monitor shows raw workflow metrics and composite insights for prompt readiness, coordination friction, instrumentation gap, and test-first/static risk. |
| HEM-007 validation coverage | implemented | validation lane | `typecheck`, unit tests, build, `observer:visual-audit`, and real gateway smoke pass. |
| HEM-008 gateway reproducibility | implemented | prompt gateway contract lane | `apps/components/chat-gateway` now builds with project references, source aliases for core-domain public entries, a source `runtime-orchestration` export, and a deterministic `CHAT_GATEWAY_TEST_RUNTIME=1` path for prompt-run smoke without requiring local Codex authentication. |

## Latest Validation Run

Recorded on 2026-07-09 in `/Users/judangs/project/personal/front/collab-mono`.

| Check | Result |
|---|---|
| `npm --prefix apps/components/chat-gateway run build` | pass |
| `node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-real-gateway.cjs` | pass |
| `npm --prefix apps/web/agent-runtime-observer run typecheck` | pass |
| `npm --prefix apps/web/agent-runtime-observer test` | pass |
| `npm --prefix apps/web/agent-runtime-observer run build` | pass |
| `npm run --silent observer:visual-audit` | pass |
