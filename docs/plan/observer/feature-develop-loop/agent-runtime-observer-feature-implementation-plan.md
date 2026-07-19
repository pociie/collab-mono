---
loop:
  schema: loop-plan/v1
  discover: true
  status: active
  profile: feature-development
---

# Agent Runtime Observer Feature Development Plan

## Purpose

Use this plan to make `apps/web/agent-runtime-observer/` behave as the functional observer application described in `resources/plan/observer/agent-runtime-observer-app-plan.md`.

The visual/component remediation loop for Option E already defines how the UI should look. This feature loop defines how the app should behave:

- normal workspace analysis must not show temporary or misleading sample data;
- every visible metric must come from a real workspace report, user import, live socket event, or explicit empty/error state;
- socket failure must not block local workspace analysis;
- harness engineering monitoring and refactor monitoring must remain distinguishable;
- visible controls must either work, route to evidence, or expose an honest disabled/unavailable state;
- incomplete backend-dependent behavior must be captured as a feature gap, not hidden by generated UI data.

This document follows the same operating style as `resources/plan/observer/visual-design-loop/08-loop-quality-improvement/option-e-component-subagent-remediation-plan.md`: bounded lanes, explicit source-of-truth inputs, dispatch rules, validation gates, and an execution status ledger.

Related specialized follow-up plan:

- `resources/plan/observer/feature-develop-loop/harness-engineering-monitor-development-plan.md`
  - covers the dedicated navbar harness monitor, real chat-prompt execution, composite harness metric insights, major panel scroll exposure, `Module Priority` clipping, and functional `Selected Module Detail` tabs.

## Inputs

| Input | Path / State |
|---|---|
| product app plan | `resources/plan/observer/agent-runtime-observer-app-plan.md` |
| feature loop directory | `resources/plan/observer/feature-develop-loop/` |
| active app source | `apps/web/agent-runtime-observer/` |
| visual component remediation plan | `resources/plan/observer/visual-design-loop/08-loop-quality-improvement/option-e-component-subagent-remediation-plan.md` |
| visual validation script | `resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs` |
| real gateway validation script | `resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-real-gateway.cjs` |
| static report candidate | `apps/web/metrix-observer/public/metrics/refactor-coupling-report.json` |
| context evidence report candidate | `apps/web/metrix-observer/public/metrics/context-evidence-report.json` |
| app orchestration | `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx` |
| source model and projections | `apps/web/agent-runtime-observer/src/observerModel.ts` |
| workspace report loader | `apps/web/agent-runtime-observer/src/data/workspaceReportLoader.ts` |
| adapter tests | `apps/web/agent-runtime-observer/src/data/workspaceReportLoader.test.ts` |

## Product Contract

The app-plan decision questions are the feature contract. The UI may use Option E layout, but feature correctness is judged by whether the app answers these questions with traceable evidence.

| App-Plan Question | Functional Requirement |
|---|---|
| 현재 AI 실행은 충분한 context를 갖고 있는가? | Context status must come from context evidence report, imported runtime trace, live socket trace, or an explicit `not collected` state. |
| confidence가 낮아진 원인은 무엇인가? | Confidence must be derived from imported/live/context evidence. Static-only analysis must not invent failed confidence. |
| 어떤 agent가 선택되었고 어떤 정책 조정이 발생했는가? | Routing/agent/policy information must come from route contract evidence or live/imported traces. Missing route data must be marked missing. |
| coordination request는 어디에서 막혔고 어떤 응답이 누락되었는가? | Coordination queues must show real/imported/socket requests only. No local generated blockers in normal workspace analysis. |
| workflow 품질 지표는 개선되고 있는가? | Harness/workflow quality must use report/import/live metrics or show missing metric state. |
| 어떤 module을 먼저 리팩토링해야 하는가? | Refactor priority must use actual static module quality reports or imported static modules. |
| 정적 구조 품질과 runtime 실행 품질이 같은 원인을 가리키는가? | Correlation must combine loaded runtime and static evidence. Static-only mode must be explicitly labeled. |

## Source Mode Contract

`ObserverData.sourceMode` must distinguish the data family that drives each screen. Do not collapse report-backed local analysis into generic imported/sample language.

| Mode | Meaning | Allowed Evidence | UI Rule |
|---|---|---|---|
| `empty` | no source loaded | none | neutral guidance, no risk fabrication |
| `static-report` | workspace static report loaded | static modules, cycles, hotspots, fan-in/out, test ratio, migration debt | refactor panels active, runtime panels say `not collected` or `Static-only` |
| `context-report` | workspace context evidence loaded | context readiness, route contract, workflow/coordinations where present | runtime/static missing sections remain explicit |
| `combined` | two or more report/import/live families merged | report-backed static plus context/runtime evidence | each panel uses its own evidence availability |
| `imported` | user pasted JSON | traces, manifests, coordinations, approvals, static modules, quality profiles | imported snapshot label; no live socket implication |
| `live` | socket connected and events received | run status, runtime trace, manifests, approvals, coordinations | live state and snapshot controls active |

## Temporary Data Policy

Normal user-facing paths must not render temporary sample data as monitoring evidence.

Forbidden in normal `empty`, `static-report`, `context-report`, and `combined` workspace analysis:

- generated local traces such as `local-runtime-sample`;
- `workspace-monitor-fixture` model labels;
- generated local approval or coordination ids;
- generated proposal labels such as `proposal-local-snapshot-fallback`;
- hardcoded notification count `12`;
- fake workflow/harness metrics that were not loaded from report/import/socket;
- sample module lists produced directly in UI orchestration.

Allowed:

- deterministic validation fixtures inside validation/import/live smoke tests;
- user-provided JSON import;
- real workspace reports;
- explicit empty/error/missing states;
- current-session UI affordance state, such as a recommendation card being marked as queued, when it is clearly not persisted backend data.

## Current Functional Baseline

This baseline reflects the current implementation state and should be refreshed at the start of each feature loop.

| Area | Current State | Evidence |
|---|---|---|
| local workspace analysis | implemented through report loader; no hardcoded local snapshot path | `loadWorkspaceObserverData()` and browser audit |
| socket independence | local analysis does not connect chat socket | `observer:visual-audit` socket connection count unchanged |
| static refactor data | report-backed modules render from `refactor-coupling-report.json` | 20 module rows in canonical workspace |
| context evidence data | context evidence report maps into traces/coordinations/quality profile where available | `workspaceReportLoader` adapter tests |
| missing reports | missing report paths render `No workspace reports found`, neutral rows, no console 404 | browser audit |
| static-only state | runtime/context/confidence cells show `Static-only`, `N/A`, or `not collected` | browser audit |
| command search | filters modules, chart, evidence, recommendations | browser audit |
| module risk filters | filters board-wide module set | app state and component props |
| evidence filters | Runtime/Static/Inspection toggles filter timeline | component-local state |
| recommendations | action button persists browser-local task candidates without pretending backend creation | localStorage-backed component state |
| raw evidence drawer | timeline rows can expose secondary raw JSON without making JSON the primary view | `EvidenceTimeline` drawer |
| module sort/reset | module table supports sort key, direction, and reset controls | app-level module sort state |
| report coverage | context evidence report now projects route manifest, model/tool policy, approval policy, and action proposals when present | `workspaceReportLoader` adapter tests |
| real gateway validation | blocked before app validation because `apps/components/chat-gateway` cannot build | `validate-agent-runtime-observer-real-gateway.cjs` |

## Feature Gap Register

Use this register to decide the next work order. `verified` means the feature loop has evidence. `blocked` means implementation depends on a different lane. `planned` means app-plan behavior is not yet fully implemented.

| ID | Status | Area | Requirement | Current Gap | Owner Lane |
|---|---|---|---|---|---|
| FD-001 | verified | workspace analysis | `Analyze Workspace` reads real reports | report loader exists; validation covers report-backed and missing-report states | workspace report lane |
| FD-002 | verified | temporary data removal | no local generated snapshot in normal path | normal workspace path no longer uses sample snapshot | source contract lane |
| FD-003 | verified | source modes | distinguish static/context/import/live/combined | source modes and source reports exist | source contract lane |
| FD-004 | verified | static refactor projection | render actual static module quality | report adapter maps static modules | refactor lane |
| FD-005 | verified | context/workflow projection | render report/import/live or missing states | context report adapter and source-specific copy exist | harness/runtime lane |
| FD-006 | verified | socket independence | socket error does not block local analysis | local analysis leaves socket untouched | live socket lane |
| FD-007 | verified | shell search/alerts | search works and alerts are derived | search and derived alert count implemented | shell action lane |
| FD-008 | verified | table/list controls | visible filters mutate app state | module/evidence/recommendation actions are functional | component behavior lane |
| FD-009 | blocked | real chat gateway smoke | validate production-like socket with chat gateway | chat-gateway TypeScript build fails before observer validation | chat-gateway lane |
| FD-010 | verified | persistent action queue | recommendation `작업 생성` should create durable work item if backend contract exists | no backend contract is available; observer now provides an explicitly browser-local persisted candidate queue and does not fake backend writes | coordination/action lane |
| FD-011 | verified | raw JSON/evidence drawer | app plan mentions raw JSON drawer as secondary evidence surface | timeline rows expose a secondary raw evidence JSON drawer; default view remains evidence-first | trace detail lane |
| FD-012 | verified | sort/reset table controls | app plan asks table/list search/filter/sort/reset/result count | module table now has sort key, sort direction, reset, filters, and result count | refactor lane |
| FD-013 | verified | workspace-specific generated reports | all app-plan concepts need report sources or explicit missing state | current supported reports now project available static/context/route/manifest/policy/action fields; unsupported live-only concepts remain explicit missing/static-only states | workspace report lane |

## Subagent Lane Matrix

The coordinator owns shared contracts, cross-lane integration, and validation. Subagents should receive bounded file scopes and one feature gap at a time.

| Lane | Dispatch Type | Scope | Primary Files | Done When |
|---|---|---|---|---|
| source contract lane | serial-first | source modes, source labels, empty/partial/error semantics | `observerModel.ts`, `workspaceReportLoader.ts`, status/runtime components | missing data never fabricates risk |
| workspace report lane | serial-first | discover/load/adapt workspace reports | `data/workspaceReportLoader.ts`, `vite.config.ts`, adapter tests | real reports load or explicit missing state renders |
| refactor lane | parallel-safe after source contract | static module projection, table filters/sort/reset, correlation input | `ModulePriorityTable.tsx`, `RuntimeStaticCorrelation.tsx`, refactor view helpers | module ranking is report-backed and controls work |
| harness/runtime lane | parallel-safe after source contract | context, confidence, routing, workflow, runtime trace projections | `observerModel.ts`, `RuntimeRiskOverview.tsx`, `EvidenceTimeline.tsx` | each panel distinguishes real/imported/live/static-only/missing |
| shell action lane | parallel-safe | command bar, workspace/socket split, alerts, import actions | `GlobalCommandBar.tsx`, `AgentRuntimeObserverApp.tsx`, `SystemStatusStrip.tsx` | shell controls either work or show clear unavailable state |
| coordination/action lane | blocked/planned | durable task creation and coordination response workflows | `RefactorRecommendations.tsx`, future backend adapters | no fake backend writes; durable actions require contract |
| trace detail lane | planned | selected event detail and raw JSON drawer | `EvidenceTimeline.tsx`, future detail drawer | raw evidence is secondary and accessible |
| real gateway lane | blocked | chat-gateway build and end-to-end socket smoke | `apps/components/chat-gateway/`, real gateway validation script | real gateway script runs to browser assertions |
| validation lane | serial integration | typecheck/build/unit/browser audit | package scripts, validation scripts | all relevant states are covered and artifacts updated |

## Dispatch Rules

Do not assign work from the full-page screenshot alone. Use the gap register, source contract, and validation evidence.

| Dispatch | Trigger | Rule |
|---|---|---|
| `serial-first` | source data shape, report loader, source mode, validation script, shared view model | coordinator or one source-contract subagent works first |
| `parallel-safe` | component behavior change after source contracts are stable | assign one component/lane with fixed write scope |
| `read-only-review` | report schema or backend contract is unclear | inspect source/report and update this plan before coding |
| `blocked` | dependency fails outside observer app | record exact command and error family; do not fake data in observer app |
| `monitor` | visual-only drift without behavior impact | route to Option E visual remediation loop |

## Work Phases

### Phase 1. Evidence Inventory

Purpose: prove which visible data is real, imported, live, or temporary.

Tasks:

- inspect app-plan required concepts;
- inspect app source for generated/sample markers;
- inspect available reports and import/live paths;
- update the feature gap register.

Exit criteria:

- every visible domain surface has a source family or missing-state rule;
- temporary data markers are listed in regression checks.

### Phase 2. Source And Empty-State Contract

Purpose: prevent missing evidence from becoming fake danger or fake success.

Tasks:

- maintain source modes: `empty`, `static-report`, `context-report`, `combined`, `imported`, `live`;
- gate derived risks by evidence availability;
- write panel copy for missing report, static-only, context-only, import, live, and search-miss states.

Exit criteria:

- empty/missing/static-only states do not compute fake runtime confidence or coordination risk;
- app copy tells the user which source is missing.

### Phase 3. Report-Backed Workspace Analysis

Purpose: make `Analyze Workspace` meaningful without a socket connection.

Tasks:

- resolve workspace path;
- fetch supported report files through the dev/preview endpoint;
- adapt static and context reports;
- return explicit missing report errors without browser console noise;
- preserve socket status.

Exit criteria:

- canonical workspace `/Users/judangs/project/personal/front/collab-mono` loads available reports;
- missing workspace path produces neutral empty/error state;
- no generated local snapshot path remains.

### Phase 4. Runtime, Harness, And Refactor Projection

Purpose: provide the app-plan monitoring split.

Tasks:

- keep harness/workflow signals separate from static refactor signals;
- show context/confidence/routing/workflow only from report/import/live evidence;
- compute refactor module rank from static modules;
- label static-only analysis in runtime/static correlation and module table.

Exit criteria:

- static modules render without implying live runtime evidence;
- context report can add runtime/harness evidence where available;
- imported/live traces still populate runtime timeline.

### Phase 5. Functional Controls

Purpose: remove decorative controls that look like product features.

Tasks:

- keep workspace settings and socket settings separate;
- make command search writable and board-wide;
- derive alert count;
- connect table filters to board state;
- connect evidence filters, recommendation expansion, and action affordances;
- route architecture action to available evidence until a separate architecture dashboard exists.

Exit criteria:

- every visible primary control either changes state, navigates, imports/connects, or is disabled with a reason;
- no shell control implies unavailable backend behavior.

### Phase 6. Validation Harness

Purpose: make the loop repeatable.

Tasks:

- unit test adapters and pure source transforms;
- browser-test empty, report-backed, missing-report, static-only, imported, and deterministic live socket states;
- keep real gateway smoke separate from deterministic socket smoke;
- record blockers with exact command output family.

Exit criteria:

- observer app validation passes independently;
- real-gateway validation either passes or is recorded as a non-observer blocker.

## Validation Plan

Run these commands after each implementation batch:

```bash
npm --prefix apps/web/agent-runtime-observer run typecheck
npm --prefix apps/web/agent-runtime-observer test
npm --prefix apps/web/agent-runtime-observer run build
node --check resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs
npm run --silent observer:visual-audit
```

Run this command only when the chat gateway lane is expected to be buildable:

```bash
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-real-gateway.cjs
```

If the real gateway command fails before opening the observer app because `apps/components/chat-gateway` cannot build, record it as `blocked` in FD-009 and continue validating observer-app behavior separately.

## Browser State Coverage

| State | Required Assertions |
|---|---|
| empty | no temporary modules, neutral guidance, no fake runtime/confidence/coordinations |
| report-backed workspace | report count visible, real module rows render, no socket connection is opened |
| missing reports | `No workspace reports found`, 0 module rows, 0 evidence rows, neutral risk count, no console error |
| static-only import/report | `Static-only`, `N/A`, `not collected`, no runtime trace implication |
| context report | context/routing/workflow evidence appears only where report fields exist |
| imported snapshot | imported traces/manifests/coordinations/approvals/static modules render as imported |
| deterministic live socket | socket connects, snapshot request is sent, runtime evidence populates |
| real gateway | chat gateway builds, app connects, run status and trace evidence populate |

## Temporary Data Regression Checks

The normal user-facing analysis modes must not include:

- `local-runtime-sample`;
- `workspace-monitor-fixture`;
- `proposal-local-snapshot-fallback`;
- `local-approval-offline-snapshot`;
- `local-coordination-monitoring-split`;
- `harness fixture map`;
- hardcoded alert count `12` unless derived alerts truly equal `12`.

## Completion Criteria

The feature loop can be treated as complete for the observer app when:

- `Analyze Workspace` no longer creates hardcoded local sample data;
- real static report modules render from `refactor-coupling-report.json`;
- context/workflow/runtime panels show real/imported/live evidence or explicit empty/missing states;
- socket connection failure does not block static report analysis;
- static report analysis does not imply live runtime trace rate;
- command bar notification count is derived, not hardcoded;
- primary visible controls work, navigate, or expose an honest unavailable state;
- typecheck, tests, build, and observer browser audit pass;
- no temporary sample identifiers appear in normal user-facing analysis mode;
- real gateway validation is either passing or separately blocked by a documented chat-gateway build issue.

## Execution Status

| Slice | Status | Owner | Evidence |
|---|---|---|---|
| Functional evidence inventory | completed | main agent | App plan, source model, report loader, validation scripts, and visible temporary data markers were inspected. |
| Source mode contract | completed | main agent | `ObserverData.sourceMode` distinguishes `empty`, `live`, `imported`, `static-report`, `context-report`, and `combined`; `sourceReports` records loaded report metadata. |
| Workspace report loader | completed | main agent | `loadWorkspaceObserverData()` loads refactor/context reports through a read-only endpoint and maps them into observer projections. |
| Temporary local snapshot removal | completed | main agent | Normal `Analyze Workspace` path uses reports or missing states, not a generated local snapshot. |
| Source-specific empty/partial states | completed | main agent | Runtime cards, module table, correlation chart, selected detail, and evidence timeline distinguish missing reports, static-only reports, context-only reports, and search misses. |
| Adapter pure tests | completed | main agent | Vitest covers refactor coupling and context evidence adapter field mapping. |
| Functional controls | completed | main agent | Search, module risk filters, evidence filters, recommendation expansion, browser-local queue toggle, module sort/reset, and architecture evidence navigation are connected. |
| Raw evidence drawer | completed | main agent | Evidence timeline rows expose a secondary `Raw evidence JSON` drawer that is only shown on demand, preserving the evidence-first default view. |
| Workspace report coverage | completed | main agent | Context evidence adapter now projects route manifest/model/tool policy, approval policy when required, loaded context requirements/candidates, and report actions as workflow proposals instead of dropping available report fields. |
| Observer validation | completed | main agent | `typecheck`, `test`, `build`, script syntax check, and `observer:visual-audit` pass for observer-app states. |
| Real gateway validation | blocked | chat-gateway lane | `validate-agent-runtime-observer-real-gateway.cjs` fails before observer app validation because `apps/components/chat-gateway` cannot build. |

## Current Blocker Detail

`validate-agent-runtime-observer-real-gateway.cjs` is blocked by `apps/components/chat-gateway` TypeScript build errors before browser validation starts.

Observed error families:

- missing module declarations for `@collab/feature-conversation/*`;
- missing module declarations for `@collab/feature-agent-runtime/*`;
- implicit `any` parameters in chat-gateway runtime/coordination files;
- workspace-edit approval type incompatibilities around `WorkspaceEditApprovalGateDecision`;
- functions missing return paths in chat-gateway coordination/route code.

This blocker must not be worked around by adding fake live data to `agent-runtime-observer`.

## Next Work Order

1. Keep the observer-app feature slice as validated for local report, import, empty, static-only, missing-report, and deterministic live-socket smoke paths.
2. Route FD-009 to the chat-gateway lane before claiming production-like socket validation.
3. Keep future report additions under the workspace report lane: add adapters only when a new real report source exists, and otherwise preserve explicit missing/static-only states.
4. Continue routing visual drift and Option E component polish through the visual remediation plan, not this feature loop, unless behavior or data truthfulness is affected.
