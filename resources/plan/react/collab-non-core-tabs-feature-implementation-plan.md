# React Collab Non-Core Tabs Feature Implementation Plan

## Purpose

`apps/web/react/` 애플리케이션에서 `dashboard`, `workspace`, `preset`을 제외한 나머지 탭을 데모 수준의 화면에서 실제 기능 화면으로 승격한다.

현재 `apps/web/workspace/Collab/` 데모에는 협업 회의실, 작업 이력, 공유/피드백, Output 리포트, 모니터/결정 카드 UI가 mock state 기반으로 구현되어 있다. 이 계획은 해당 데모 정보를 참조하되, `apps/web/react/`의 실제 라우트, React Query resource, Zustand workspace store, RSC slot, `apps/components/admin/`, `apps/components/board/` 백엔드 계약에 맞춰 기능을 구현하기 위한 실행 문서다.

## Source-Control Mode

이 계획은 `resources/artifacts/loop-architecture/core/source-control-governance.md`와 `resources/artifacts/loop-architecture/skill/loop-operation/references/source-control-protocol.md`의 운영 원칙을 따른다.

| Field | Value |
|---|---|
| Mode | `new_worktree_from_remote_base` |
| Base | `origin/main` |
| Branch | `agent/react-tabs-completion-plan` |
| Worktree | `/Users/judangs/project/personal/front/collab-mono-react-tabs-plan` |
| Preflight | `python3 resources/artifacts/loop-architecture/scripts/check_git_operation.py --base origin/main --target-branch agent/react-tabs-completion-plan --format markdown` |
| Dirty checkout handling | 기존 checkout의 `memo.md` 변경은 새 worktree에 포함하지 않음 |

Preflight result:

- repository root resolved
- base exists
- base is ancestor
- dirty status entries: `0`
- warning only: target branch is checked out in this worktree

## Scope

### Included React Routes

| Route | Current status | Target |
|---|---|---|
| `collaborate` | 탭과 layout slot은 있으나 대부분 `LayoutPlaceholder` | 회의실 준비, 자료 준비, live meeting, mission extraction, team allocation, meeting docs |
| `subagent` | chat runtime/approval queue 일부 구현, monitor 영역 일부 placeholder | agent monitor와 decision/coordination card를 실제 runtime data와 결합 |
| `history` | 검색, hierarchy, reader가 placeholder | document/mission/goal/workflow/output trace explorer |
| `share` | review mode와 slot만 있고 placeholder | report review canvas, goal rail, comment threads, inline review/edit |
| `output` | final report와 publication settings placeholder | 최종 리포트, evidence, 저장/preview/export/publication command |

### Excluded Routes

| Route | Reason |
|---|---|
| `dashboard` | 현재 board/admin 연동과 mission/document UI가 이미 별도 구현되어 있음 |
| `workspace` | chat/runtime/workflow/document 중심 기능이 이미 별도 구현되어 있음 |
| `preset` | engineering/design/storage settings가 이미 별도 계획과 구현 라인에 있음 |

### Demo Source Files

| Demo file | React route target | Feature source |
|---|---|---|
| `apps/web/workspace/Collab/collab-setup.jsx` | `collaborate` setup tabs | room list, room detail, create room, active docs picker, submitted docs, host dashboard |
| `apps/web/workspace/Collab/collaborate.jsx` | `collaborate` live tabs | shared document, meeting chat, AI assistant, mission pool, mission kanban, review, meeting docs |
| `apps/web/workspace/Collab/monitor.jsx` | `subagent` | agent scope telemetry, harness fog context, document graph monitor, gate metrics |
| `apps/web/workspace/Collab/subagent.jsx` | `subagent` | coordination templates, decision request cards, agent detail states |
| `apps/web/workspace/Collab/decisions.jsx` | `subagent`, `share` | simple/code/design decision cards and completion cards |
| `apps/web/workspace/Collab/history.jsx` | `history` | DOCS/MISSION/GOAL/WORKFLOW hierarchy, inline trace chips, document reader |
| `apps/web/workspace/Collab/share.jsx` | `share` | review agenda, report body, comment rail, inline comment anchors, edit mode |
| `apps/web/workspace/Collab/output.jsx` | `output` | final report, evidence blocks, review items, publication settings |

## Current Backend Integration Surface

### Existing Team/Admin API

`apps/components/admin/` already exposes:

| Endpoint | Existing purpose | Reuse target |
|---|---|---|
| `GET /team/navigation` | team/project navigation | all tabs sidebar/team context |
| `GET /team/dashboard-summary` | team summary | collaborate status summary if needed |
| `GET /team/work-areas` | work area catalog | collaborate team allocation, monitor scope taxonomy |
| `GET /team/workspace-context` | team/user/project/work area context | collaborate room/team context |
| `GET/PATCH /team/agent-settings` | team agent policy/settings | subagent monitor, decision card metadata |
| `GET/PATCH /team/personal-settings` | active team/project/user settings | all tab resource scopes |
| `GET /team/plugin-settings` | slot plugin settings | share/output publication plugin state |
| `GET /team-admin/storage` and related commands | storage endpoint status/config | output publication settings |

### Existing Board/Workspace API

`apps/components/board/` already exposes:

| Endpoint | Existing purpose | Reuse target |
|---|---|---|
| `GET /workspace/project-snapshot` | normalized documents/missions/goals/team context | history, share, output, collaborate document/mission views |
| `GET /workspace/workspace-data` | workspace dashboard data | collaborate docs and mission pool if lightweight read needed |
| `POST /workspace/documents` | create workspace document | collaborate meeting docs and report draft creation |
| `GET /workspace/dashboard-overview` | document/dashboard overview | history/share source summary |
| `GET /workspace/mission` | mission goals workspace | share goal rail, output report goals |
| `GET /workspace/mission-summary` | mission execution summary | subagent/history/output execution status |
| `GET /workspace/revision` | revision poller | refresh all tab data |
| `POST /workspace-admin/mission/assign` | assign mission goal | collaborate allocation kanban |
| `POST /workspace-admin/mission/unassign` | unassign mission goal | collaborate allocation kanban |
| `PATCH /workspace-admin/mission/goal` | update goal status/progress | collaborate review, share review decisions |
| `POST /workspace-admin/mission/extract` | extract mission candidates from doc anchors | collaborate meeting chat/doc to mission |
| `POST /workspace-admin/mission/set-active` | activate mission | collaborate to workspace transition |
| `POST /workspace-admin/mission/confirm-deploy` | confirm output deployment | output final save/publish |

### Existing React Resource Layer

| Client resource/query | Existing backend path | Reuse target |
|---|---|---|
| `projectWorkspaceResource` | `/workspace/project-snapshot` | primary source for documents, missions, goals, teams |
| `missionExecutionResource` | `/workspace/mission-summary` | subagent/history/output execution context |
| `teamAgentSettingsResource` | `/team/agent-settings` | subagent monitor, agent labels/scopes |
| `workAreaCatalogResource` | `/team/work-areas` | monitor and collaborate scope grouping |
| `storageStatusResource` | `/team-admin/storage`, `/workspace-admin/storage` | output publication settings |
| `useRevisionPoller` | `/workspace/revision` | refresh after commands |

## Backend Gaps To Add Or Confirm

Existing APIs cover documents, missions, goals, teams, agents, storage, and deployment. They do not yet appear to expose first-class collaboration-room or review-thread aggregates.

| Gap | Needed by | Proposed owner |
|---|---|---|
| Collaboration room read model | `collaborate` setup/live | `apps/components/board` initially, because rooms are workspace/document/mission bound |
| Room create/update/join/start commands | `collaborate` setup | `apps/components/board` |
| Meeting document attachment state | `collaborate` docs/prep | `apps/components/board`, backed by workspace documents and room metadata |
| Meeting chat transcript and AI prompt actions | `collaborate` live | reuse chat gateway if session-based; otherwise board read model first |
| Review comments and inline anchors | `share` | `apps/components/board` report/review read model |
| Report draft and report section editing | `share`, `output` | `apps/components/board` |
| Output publication state and history | `output`, `history` | `apps/components/board`, storage command can remain in workspace-admin |
| Trace hierarchy DTO | `history` | derive from `ProjectWorkspaceSnapshotDto` first, add dedicated endpoint only if expensive |

## Implementation Strategy

### Rule 1: Do Not Copy Demo Mock Values

The demo files are source evidence for layout, workflow, interaction, and component anatomy. They are not source-of-truth data.

Promote:

- component structure
- tabs and task flow
- interaction states
- information hierarchy
- command affordances
- empty/loading/error states

Do not promote:

- exact mock team names as required values
- exact timestamps, counts, report strings, or fake metrics
- global window-based component registration
- inline styles as final implementation style

### Rule 2: Use Existing Product Architecture

Implement React features using:

- route components under `apps/web/react/src/pages/<route>/`
- route-specific components under `apps/web/react/src/pages/<route>/components/`
- resource/query objects under `apps/web/react/src/application/resources/` and `queries/`
- existing `useProjectWorkspaceStore` selectors where data is already normalized
- command workflows under `apps/web/react/src/application/workflows/`
- `apps/components/admin` and `apps/components/board` DTOs and commands for backend data
- RSC slots only when server-rendered team/workspace fragments already exist or are cheaper than duplicating client composition

### Rule 3: Deliver One Slice Per Branch

Each implementation slice should have one of these reviewable meanings:

- frontend route UI completion
- backend read-model contract
- backend command support
- shared DTO/parser support
- query/resource wiring
- validation/test support

Avoid mixing all routes into one product PR.

## Route Plans

### P0: Collaborate

Current React file:

- `apps/web/react/src/pages/collaborate/index.tsx`
- `apps/web/react/src/pages/collaborate/layout-config.ts`
- `apps/web/react/src/pages/collaborate/sections.ts`

Current state:

- setup/live tab shell exists
- almost all panels are `LayoutPlaceholder`
- local phase and elapsed timer exist

Target components:

| Component | Demo source | Backend/data source |
|---|---|---|
| `RoomListPanel` | `CSRoomList`, `CSRoomCard` | new room read model or derived workspace docs/missions |
| `RoomDetailPanel` | `CSRoomDetail` | room read model, team/work area catalog |
| `CreateRoomForm` | `CSCreateRoom` | new create room command |
| `ActiveDocsPicker` | `CSActiveDocsPicker`, `CSDocPanel` | `projectWorkspaceResource.documents`, room attachments |
| `SubmittedDocsPanel` | `CSDocTable`, `CSDocPrep` | workspace documents plus room doc status |
| `HostDashboardPanel` | `CSHostDashboard` | room readiness, team presence, docs status |
| `SharedDocumentPanel` | `CBSharedDoc`, `CBDocBlock` | workspace document viewer or room selected document |
| `MeetingChatPanel` | `CBChat`, `CBAssistant` | chat gateway/session integration or room transcript DTO |
| `MissionPoolPanel` | `CBMissionPool` | mission candidates from chat/doc anchors |
| `TeamMissionKanban` | `CBMissionKanban` | `/workspace-admin/mission/assign`, `/mission/goal` |
| `MeetingDocsPanel` | `CBMeetingDocsPage` | workspace docs and room attachments |
| `MeetingReviewPanel` | `CBReview` | room decisions and mission progress |

First implementation slice:

1. Replace setup `rooms` placeholders with real `RoomListPanel` and `RoomDetailPanel` using a temporary adapter that derives rooms from `ProjectWorkspaceSnapshotDto` until room endpoints exist.
2. Add a room model interface in React that can later be backed by board DTOs.
3. Add empty/loading/error states.
4. Add tests for room selection and route rendering.

Backend slice:

1. Add `CollaborationRoomDto` and parser under `apps/components/board/read-model.ts` or a new domain module.
2. Add `GET /workspace/collaboration-rooms?teamId&projectId`.
3. Add commands only after read model UI is stable.

### P1: Share

Current React file:

- `apps/web/react/src/pages/share/index.tsx`

Current state:

- `comment`/`edit` mode exists
- goal rail, report canvas, comment rail are placeholders

Target components:

| Component | Demo source | Backend/data source |
|---|---|---|
| `ReviewGoalRail` | `ReviewRail`, `ShareReviewAgenda` | mission goals from project workspace snapshot |
| `ReportCanvas` | `ReportBody`, `EditableReportField` | report draft DTO, generated from selected mission |
| `InlineCommentAnchor` | `CommentableFieldShell`, `ReportTargetTools` | review comment DTO |
| `CommentThreadRail` | `ThreadRail`, `InlineCommentThread` | review comments |
| `DesignReviewPanel` | `DesignCollaborationPanel` | optional later; requires design artifact source |

First implementation slice:

1. Replace goal rail with actual mission/goal data from `useProjectWorkspaceStore`.
2. Render report canvas from a derived read model based on selected mission and goals.
3. Keep comments local in first UI slice if backend comment DTO is not ready.

Backend slice:

1. Add `ReportReviewDto`, `ReportSectionDto`, `ReviewCommentDto`.
2. Add read endpoint for report review state.
3. Add comment create/update/resolve commands.

### P1: Output

Current React file:

- `apps/web/react/src/pages/output/index.tsx`

Current state:

- report canvas and publication settings placeholders
- toolbar buttons have no command behavior

Target components:

| Component | Demo source | Backend/data source |
|---|---|---|
| `FinalReportCanvas` | `OutputReport`, `ReportBlock`, `ReviewItem` | report/review DTO and mission summary |
| `PublicationSettingsPanel` | `SaveSettingsPanel` | storage status resource, active storage adapter |
| `EvidenceBlock` | `DesignEvidence`, `CodeEvidence` | report evidence DTO |
| `ConfirmPublicationAction` | output save controls | `/workspace-admin/mission/confirm-deploy` |

First implementation slice:

1. Render a final report from selected mission/goals/mission summary.
2. Show publication settings from `storageStatusResource`.
3. Wire "저장 실행" to a guarded command path only when report metadata is complete.

Backend slice:

1. Extend `ConfirmMissionDeployBody` or add report publication endpoint if final report state must be saved before deployment.
2. Add output publication read model for history reuse.

### P2: History

Current React file:

- `apps/web/react/src/pages/history/index.tsx`

Current state:

- search input exists
- hierarchy/search/document reader slots are placeholders

Target components:

| Component | Demo source | Backend/data source |
|---|---|---|
| `TraceSearchPanel` | `DocMissionSearch` | derived from documents/missions/goals/workflows |
| `TraceHierarchyPanel` | `GraphHierarchy`, `TreeRow` | `ProjectWorkspaceSnapshotDto` plus output/review state |
| `HistoryDocumentReader` | `DocumentReader`, `DocumentBlock` | workspace document viewer or blocks |
| `InlineTraceChips` | `InlineTraceChips`, `InlineTraceReportStack` | mission/goal/workflow trace DTO |

First implementation slice:

1. Build a derived client-side trace index from `ProjectWorkspaceSnapshotDto`.
2. Replace search and hierarchy placeholders.
3. Keep document block details limited to existing workspace document fields until block endpoint is added.

Backend slice:

1. Add dedicated `GET /workspace/history-trace` only if the derived client model lacks block/report/trace evidence.

### P2: Subagent

Current React file:

- `apps/web/react/src/pages/subagent/index.tsx`

Current state:

- live chat runtime, approval queue, coordination queue are partially implemented
- some monitor panels still use placeholders or thin projections

Target components:

| Component | Demo source | Backend/data source |
|---|---|---|
| `AgentScopeTelemetryPanel` | `MonitorAgentScopeTelemetry` | `teamAgentSettingsResource`, runtime traces |
| `HarnessContextGraphPanel` | `MonitorMissionGraphPanel` | workspace graph, mission summary, runtime traces |
| `DecisionCardStack` | `decisions.jsx`, `subagent.jsx` | approval and coordination requests |
| `AgentCompletionCard` | `decisions.jsx` | run completion output |

First implementation slice:

1. Replace monitor placeholder panels with projections from existing chat runtime and team agent settings.
2. Add decision card rendering for approval/coordination objects already available in `useChatSession`.
3. Preserve existing approval actions.

Backend slice:

1. Avoid new backend first; use chat gateway runtime state and existing team/workspace resources.
2. Add history persistence only after UI can display live state correctly.

## Cross-Route Data Contracts

### React Read Models To Add

| Read model | Purpose |
|---|---|
| `CollaborationRoomView` | room setup/live state independent from backend DTO shape |
| `MeetingDocumentView` | document attachment/readiness status |
| `ReportReviewView` | share page report sections, goals, comments |
| `OutputPublicationView` | final report and publication settings |
| `HistoryTraceView` | searchable hierarchy and reader state |
| `SubagentDecisionView` | normalized decision cards from approvals/coordination |

### Backend DTOs To Add Later

Add these only after first UI slice proves the view model:

- `CollaborationRoomDto`
- `CollaborationRoomDocumentDto`
- `CollaborationRoomParticipantDto`
- `ReportReviewDto`
- `ReviewCommentDto`
- `OutputPublicationDto`
- `HistoryTraceDto`

## Phase Plan

### Phase 0: Contract And Inventory

Output:

- current placeholder inventory for included routes
- demo-to-react component map
- backend endpoint reuse matrix
- missing DTO/command list

Validation:

- `npm --prefix apps/web/react run typecheck`
- no source behavior changes yet

### Phase 1: Collaborate Read UI

Output:

- real room list/detail panels
- active docs picker from workspace snapshot
- create room form UI with disabled or draft-only command state if backend is not ready

Backend:

- no new backend required for first derived UI slice

Validation:

- React typecheck
- route smoke test or Playwright screenshot if available

### Phase 2: Collaborate Commands And Mission Allocation

Output:

- room create/join/start command contracts
- mission pool and kanban allocation wired to workspace mission commands

Backend:

- add board collaboration room read/command endpoints
- reuse `/workspace-admin/mission/assign`, `/workspace-admin/mission/goal`

Validation:

- `npm --prefix apps/components/board run typecheck`
- `npm --prefix apps/web/react run typecheck`

### Phase 3: Share Review

Output:

- goal rail from mission goals
- report canvas from mission/report view model
- comment rail and inline comment anchors

Backend:

- add report review read model and comment commands if local-only comments are not acceptable

Validation:

- React typecheck
- board typecheck if DTOs added

### Phase 4: Output Publication

Output:

- final report canvas
- evidence blocks
- publication settings from storage status
- guarded save/publish command

Backend:

- use `/workspace-admin/mission/confirm-deploy`
- add output publication read model if saved reports need later retrieval

Validation:

- React typecheck
- board typecheck

### Phase 5: History Trace Explorer

Output:

- search list
- hierarchy panel
- document reader with trace chips

Backend:

- start with derived client model
- add dedicated history trace endpoint only if needed

Validation:

- React typecheck
- snapshot/unit tests for trace index builder

### Phase 6: Subagent Monitor Completion

Output:

- decision cards
- agent scope telemetry
- harness graph/detail cards from runtime and workspace sources

Backend:

- avoid new backend initially
- use chat runtime, team agent settings, mission summary, and workspace graph

Validation:

- React typecheck
- chat runtime regression tests if shared contracts are changed

## Parallelization Plan

Parallel work is safe after Phase 0 produces shared view-model contracts.

| Lane | Can run in parallel? | Files likely touched | Blockers |
|---|---:|---|---|
| Collaborate UI | yes | `pages/collaborate/**` | shared room view model |
| Share UI | yes | `pages/share/**` | report review view model |
| Output UI | yes | `pages/output/**` | publication view model |
| History UI | yes | `pages/history/**` | trace index model |
| Subagent UI | yes | `pages/subagent/**` | chat runtime DTO stability |
| Board DTO/API | partly | `apps/components/board/**` | must be serial when changing shared package exports |
| Admin reuse | mostly read-only | `apps/components/admin/**` | avoid changing settings contracts unless needed |
| Shared navigation | serial | `apps/web/shared/navigation/**` | only needed if adding new route like `plans` |

Serial changes:

- shared DTO/parser exports
- shared navigation route additions
- backend command semantics
- Zustand store schema changes
- route-level layout contract changes that affect multiple tabs

## Route Addition Decision

The demo has `plans` and reusable `DecisionCard` templates, but React navigation does not currently include a `plans` route.

Decision:

- Do not add a `plans` route in the first implementation pass.
- Fold decision cards into `subagent` and review decisions into `share`.
- Add a separate `plans` route only if product workflow needs a persistent plan-management surface outside `dashboard/workspace`.

## Testing And Validation Ladder

Minimum for each frontend-only slice:

```sh
npm --prefix apps/web/react run typecheck
```

When touching board:

```sh
npm --prefix apps/components/board run typecheck
```

When touching admin:

```sh
npm --prefix apps/components/admin run typecheck
```

When changing shared packages or DTO parser contracts:

```sh
npm run typecheck
```

Recommended UI validation after visible changes:

- run `apps/web/react` dev server
- capture screenshots for each changed route
- verify no `LayoutPlaceholder` remains in the completed slot
- verify empty/loading/error states
- verify command buttons are disabled or guarded until backend command is available

## Acceptance Criteria

The work is complete when:

- included routes no longer rely on `LayoutPlaceholder` for primary content
- demo-derived UI is rewritten as React app components, not copied as global JSX
- all visible data comes from `projectWorkspaceResource`, team/admin resources, chat runtime, or new board DTOs
- command buttons either call real backend commands or clearly expose disabled/guarded states
- backend DTOs have parsers or typed contracts where public API shape is changed
- `dashboard`, `workspace`, and `preset` remain out of scope except for navigation links into the completed tabs
- validation commands pass for every touched package
- source-control report names branch, worktree, validation, and PR status when implementation slices are delivered

## First Recommended PR Slice

Start with:

`Collaborate setup read UI`

Why:

- It has the most placeholder slots.
- The demo source is concrete.
- It can reuse existing workspace/team read data before adding new backend commands.
- It creates reusable room/document view models needed by later live meeting and mission allocation features.

Initial files:

- `apps/web/react/src/pages/collaborate/index.tsx`
- `apps/web/react/src/pages/collaborate/components/RoomListPanel.tsx`
- `apps/web/react/src/pages/collaborate/components/RoomDetailPanel.tsx`
- `apps/web/react/src/pages/collaborate/components/ActiveDocsPicker.tsx`
- `apps/web/react/src/pages/collaborate/collaboration-view-model.ts`
- `apps/web/react/src/pages/collaborate/collaboration.module.css`

Initial validation:

```sh
npm --prefix apps/web/react run typecheck
```
