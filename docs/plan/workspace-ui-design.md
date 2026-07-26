# Workspace UI 설계 및 구현 계획

이 문서는 `apps/web/workspace/Collab/workspace.jsx`의 Workspace 화면 구성과 기능을
현재 React 애플리케이션의 구조로 옮기기 위한 설계 원칙과 구현 순서를 정의한다.

대상 구현은 `apps/web/react/src/pages/workspace/`이며, 다음 문서와 모듈 계약을
기준으로 한다.

- `resources/plan/web-structure-design.md`
- `features/workspace-model/README.md`
- `features/conversation/README.md`
- `features/agent-runtime/README.md`
- `engine/README.md`
- `engine/ast/README.md`
- `engine/graph/README.md`
- `engine/prompt/README.md`
- `services/reporting/README.md`
- `services/provenance/README.md`

이 문서는 Prototype의 임시 데이터나 전역 변수를 그대로 이식하는 계획이 아니다.
Prototype의 화면 구조와 사용자 흐름을 보존하되, 실제 Mission, Goal, Workflow,
Chat, Output 계약을 이용해 구현하는 것을 목표로 한다.

---

## 1. 목표

### 사용자 관점

- 선택된 Mission의 상태, Goal 진행률, 활성 Agent를 한 화면에서 확인한다.
- Workflow 단계와 현재 실행 위치를 탐색한다.
- Orchestrator와 대화하고 실행 중 필요한 조정 요청에 응답한다.
- 현재 단계의 Agent 실행 정보와 결과물을 확인한다.
- Mission 관련 문서를 Drawer에서 열람한다.
- 완료된 작업을 공유 또는 보고서 흐름으로 제출한다.
- 실행, 집중, 검토 모드에 맞춰 작업 공간의 패널 구성을 전환한다.

### 구조 관점

- 페이지 레이아웃은 기존 `Page → Section → withPanelLayout → PanelLayout → Slots`
  패턴을 유지한다.
- React 페이지는 서비스 내부 구현이나 AST 객체를 직접 조작하지 않는다.
- 서버 데이터는 application resource와 RSC 경계를 통해 읽는다.
- 브라우저 상호작용은 Client Component와 page-local session으로 관리한다.
- Team, Project, Mission, Document 선택 상태는 기존 Workspace store를 재사용한다.
- Chat, Agent, Report를 Workspace 전용 임시 데이터로 다시 정의하지 않는다.

### 제외 범위

- Prototype의 하드코딩된 Mission, Agent, 메시지, Output 데이터 복사
- `features/workspace-model`에 React 화면 구현 추가
- Workspace 페이지 전용 도메인 feature 신설
- Agent 실행 엔진 또는 AI processor 자체 구현
- Layout DnD와 Mission DnD의 결합
- 서비스 controller 또는 adapter 내부 타입을 Web에서 직접 import

---

## 2. 현재 상태

현재 `apps/web/react/src/pages/workspace/`는 다음 기본 레이아웃 패턴을 이미 사용한다.

```text
pages/workspace/
├── index.tsx
├── layout-config.ts
└── sections.ts
```

`layout-config.ts`는 다음 세 모드를 정의한다.

| 모드 | 패널 구성 | Prototype 대응 |
|---|---|---|
| `execution` | Orchestrator Chat + Workflow Agent | 기본 Workspace |
| `focus` | Orchestrator Chat + Focus Context | Focus Workspace |
| `review` | Orchestrator Chat + Output Preview + Active Agents | Three-up Workspace |

`sections.ts`는 각 모드에 의미 기반 Section ID와 독립적인 `storageKey`를 부여한다.
이 구조는 유지한다.

현재 `index.tsx`의 다음 항목은 Placeholder 또는 하드코딩된 값이다.

- 현재 Mission 이름
- Goal 진행률
- 활성 Agent 수
- Workflow 단계 목록
- 모든 슬롯 콘텐츠
- Mission document Drawer
- 작업 제출 Modal

따라서 레이아웃 골격은 재사용할 수 있지만, 페이지 조합과 데이터 계약은 실제
Workspace 실행 모델을 기준으로 교체해야 한다.

---

## 3. 핵심 아키텍처 원칙

### 3.1 페이지는 조합 경계다

Workspace 페이지는 별도의 도메인 모델을 소유하지 않는다. 다음 모듈의 공개 계약을
화면 목적에 맞게 조합한다.

| 모듈 | Workspace UI에서 사용하는 책임 |
|---|---|
| `features/workspace-model` | Mission, Goal, Workflow execution, pending decision, output projection |
| `features/conversation` | Session, instruction, halt, plan confirmation, adjustment response |
| `features/agent-runtime` | Agent 정의와 Workflow declaration의 표시 정보 |
| `engine/*` | 서비스 내부 문서 AST, graph, prompt 처리 |
| `services/workspace-contracts` | Project Workspace snapshot과 Mission 실행 조회 |
| `services/chat` | 실시간 대화 및 실행 command transport |
| `services/reporting` | 완료된 Output과 보고서 조회 및 생성 |
| `services/provenance` | 실행 이력과 provenance 조회 |

Web은 위 모듈의 공개 DTO와 service client만 사용한다. 다음 의존은 금지한다.

```text
pages/workspace
  X apps/services/*/controller
  X features/*/adapters 내부 경로
  X engine AST 내부 객체 직접 수정
  X 저장소별 Notion/Obsidian 데이터
```

### 3.2 읽기와 상호작용을 분리한다

```text
Read
  Service query
    → serializable DTO
    → React Query resource 또는 RSC payload
    → Workspace view model
    → Slot renderer

Interaction
  Client event
    → typed workflow 또는 service client
    → feature inbound command
    → service state 변경
    → resource refresh 또는 server event 적용
```

RSC는 초기 화면과 읽기 전용 결과 조합에 사용한다. Socket 연결, 입력 상태,
패널 선택, Drawer, Modal, optimistic state는 Client가 담당한다.

### 3.3 Workspace 전체 snapshot과 실행 상세를 분리한다

기존 `ProjectWorkspaceSnapshotDto`는 Team과 Project 범위의 문서, Mission, Goal을
초기화하는 계약이다. 한 Mission의 상세 실행 상태까지 모두 포함시키지 않는다.

Workspace 페이지는 다음 두 resource를 조합한다.

1. `project-workspace-resource`
   - 선택 가능한 Mission, Document, Team, Project 기본 데이터
   - 기존 `useProjectWorkspaceStore` hydration에 사용
2. `mission-execution-resource`
   - 현재 Mission의 Goal execution, step, output, adjustment, active agent
   - React Query가 서버 상태를 소유

이 분리는 Project 전체 snapshot의 크기 증가와 Chat 이벤트에 의한 과도한 전역
rehydration을 방지한다.

---

## 4. 목표 페이지 구조

기존 3파일 레이아웃 패턴을 다음처럼 확장한다.

```text
apps/web/react/src/pages/workspace/
├── index.tsx
├── workspace-board.client.tsx
├── workspace-slots.tsx
├── workspace-view-model.ts
├── workspace-session.ts
├── layout-config.ts
├── sections.ts
├── workspace.module.css
└── components/
    ├── status/
    │   └── MissionStatusStrip.tsx
    ├── workflow/
    │   ├── MissionWorkflowNavigator.tsx
    │   └── WorkflowAgentPanel.tsx
    ├── chat/
    │   └── OrchestratorChat.client.tsx
    ├── agents/
    │   ├── ActiveAgentPanel.tsx
    │   └── AgentActivityRail.tsx
    ├── output/
    │   └── OutputPreview.tsx
    ├── document/
    │   └── MissionDocumentDrawer.tsx
    └── submission/
        └── SubmitWorkspaceModal.tsx
```

같은 관심사의 파일 수가 적을 때에는 불필요한 중첩 디렉터리를 만들지 않고
`components/` 바로 아래에 둘 수 있다. 위 구조는 각 영역에 둘 이상의 구현이나
Client/RSC 경계가 생길 때 적용하는 목표 구조다.

### 파일별 책임

| 파일 | 책임 |
|---|---|
| `index.tsx` | Route adapter, 현재 Team/Project/Mission 문맥 연결 |
| `workspace-board.client.tsx` | 모드, Drawer, Modal, 선택 상태와 Section 조합 |
| `workspace-slots.tsx` | 안정적인 panel ID와 슬롯 콘텐츠 연결 |
| `workspace-view-model.ts` | 서비스 DTO를 직렬화 가능한 화면 projection으로 변환 |
| `workspace-session.ts` | Workspace 페이지 내부 선택 상태와 event 계약 |
| `layout-config.ts` | 패널 비율과 조작 제약 |
| `sections.ts` | 의미 기반 Section과 `withPanelLayout` 조합 |
| `workspace.module.css` | Prototype 기반 UI와 반응형 스타일 |

`index.tsx`에서 `PanelLayout`을 직접 만들지 않는다. Section은 계속 `slots`만 받는다.

---

## 5. 화면 계층

```text
WorkspacePage
└── WorkspaceBoard
    ├── MissionStatusStrip
    ├── MissionWorkflowNavigator
    ├── Layout mode controls
    ├── WorkspaceSection
    │   └── withPanelLayout
    │       └── PanelLayout
    │           └── Workspace slots
    ├── MissionDocumentDrawer
    └── SubmitWorkspaceModal
```

Status strip과 Workflow navigator는 모든 모드에서 공통이며 패널 크기 변경 대상이
아니다. 따라서 `PanelLayout` 바깥에 둔다.

### 5.1 실행 모드

```text
┌──────────────────────────────┬──────────────────────┐
│ Orchestrator Chat            │ Workflow Agent       │
│ 60%                          │ 40%                  │
└──────────────────────────────┴──────────────────────┘
```

- 대화와 현재 선택된 Workflow step의 실행 상세를 함께 본다.
- 조정 요청이 있는 경우 Workflow Agent 패널에서 바로 응답할 수 있다.

### 5.2 집중 모드

```text
┌──────────────────────────────────────────┬──────────┐
│ Orchestrator Chat                        │ Activity │
│ 78%                                      │ Rail     │
└──────────────────────────────────────────┴──────────┘
```

- 대화에 집중한다.
- 우측 rail에는 활성 Agent, 현재 문서, 현재 step의 최소 정보만 표시한다.
- `focus-context`라는 추상 이름은 실제 역할에 맞춰 `agent-activity` 등의 ID로
  변경할 수 있다. ID 변경 시 기존 localStorage layout 상태의 migration을 고려한다.

### 5.3 검토 모드

```text
┌─────────────────┬──────────────────────┬──────────────────┐
│ Chat            │ Output Preview       │ Active Agents    │
│ 34%             │ 38%                  │ 28%              │
└─────────────────┴──────────────────────┴──────────────────┘
```

- 완료 또는 검토 중인 Output을 중심으로 본다.
- Output 선택, provenance 확인, 제출 흐름을 제공한다.

---

## 6. 데이터 계약

### 6.1 Mission 선택

Workspace 진입 시 활성 Mission은 다음 순서로 결정한다.

1. `useProjectWorkspaceStore.selectedMissionId`
2. 현재 사용자가 실행 중인 Mission
3. 선택된 Project에서 마감일이 가장 가까운 활성 Mission
4. 선택 가능한 Mission이 없으면 명시적인 empty state

임의의 Mission ID 또는 Prototype의 기본 Mission을 사용하지 않는다.

Mission 변경은 전역 Project Workspace 선택 상태를 갱신하고
`mission-execution-resource`의 query key를 변경한다.

### 6.2 Mission 실행 DTO

Workspace 서비스는 Mission 단위의 읽기 계약을 제공해야 한다.

```text
WorkspaceExecutionDto
├── mission
├── goals[]
├── workflowExecutions[]
│   ├── steps[]
│   └── pendingDecisions[]
├── outputs[]
├── activeAgents[]
├── relatedDocuments[]
└── revision
```

필수 표현 정보는 다음과 같다.

| 영역 | 필수 속성 |
|---|---|
| Mission | ID, title, status, due date, progress |
| Goal | ID, title, status, order |
| Workflow | execution ID, status, primary agent, step count |
| Step | ID, label, status, started/completed time, output IDs |
| Adjustment | ID, blocking 여부, 요청 내용, 가능한 응답 |
| Output | ID, type, title, preview, source/provenance |
| Agent | ID, 표시 이름, 역할, 실행 상태, 현재 step |
| Document | ID, title, work area, due date |

`features/workspace-model`의 `GoalWorkspace.executionHistory`, `outputs`,
`pendingDecisions`를 canonical source로 사용한다. UI가 status를 추측해 만들지 않는다.

### 6.3 Agent 표시 정보

`features/agent-runtime`는 Agent 정의와 Workflow preset을 소유하지만, 현재 실행 상태의
소유자는 Workspace execution이다.

따라서 화면에서는 다음을 조합한다.

- 정의 정보: Agent ID, 이름, 역할, icon metadata
- 실행 정보: 실행 중 여부, 현재 step, 시작 시각, 오류

초기 구현에 Agent catalog API가 없다면 ID 기반 최소 label을 표시할 수 있다.
Prototype의 `AGENTS` 상수는 복사하지 않는다.

### 6.4 Output과 보고서

- 실행 중간 Output은 Workspace execution query에서 조회한다.
- 완료된 보고서와 공유용 결과는 Report service를 사용한다.
- Output preview가 Report service 내부 저장 모델을 직접 렌더링하지 않도록
  Web 전용 serializable DTO를 둔다.
- 제출 Modal은 `share` 또는 `output` route로 이동하기 전에 현재 Mission과 선택한
  Output ID를 전달할 수 있어야 한다.

---

## 7. Application resource와 상태 소유권

### 7.1 재사용할 기존 구조

현재 React 애플리케이션에는 다음 구조가 존재한다.

```text
src/application/
├── mutations/
├── queries/
├── resources/
├── selectors/
└── workflows/
```

Workspace 페이지도 같은 패턴을 사용한다.

```text
src/application/
├── queries/
│   └── use-mission-execution-query.ts
├── resources/
│   └── mission-execution-resource.ts
├── selectors/
│   └── workspace-execution-selectors.ts
└── workflows/
    ├── send-workspace-instruction.ts
    ├── halt-workspace-execution.ts
    ├── confirm-workspace-plan.ts
    └── submit-workspace-adjustment.ts
```

도메인 command의 중복 wrapper를 무조건 만들지는 않는다. Resource refresh,
RSC revalidation, optimistic update처럼 Web application effect를 조합해야 하는
경우에만 workflow를 둔다.

### 7.2 React Query

React Query는 다음 서버 상태를 소유한다.

- Mission execution 상세
- Chat session snapshot
- Output preview
- 실행 revision

권장 query key는 선택 문맥을 구조적으로 포함한다.

```text
['workspace-execution', teamId, projectId, missionId]
['workspace-chat', missionId, sessionId]
['workspace-output', missionId, outputId]
```

Mission 변경 시 이전 query를 전역 삭제하지 않는다. 새 key를 조회하고 필요하면
짧은 `keepPreviousData` 전환만 적용한다.

### 7.3 Zustand

기존 `useProjectWorkspaceStore`는 다음 전역 사용자 문맥을 계속 소유한다.

- 현재 Team
- 현재 Project
- 선택 Mission
- 활성 Document
- Project Workspace snapshot의 정규화된 entity

Workspace 페이지 전용 store를 새로 만들어 위 데이터를 복제하지 않는다.

다음 상태는 page-local session으로 둔다.

- 현재 layout mode
- 선택 Goal
- 선택 Workflow execution
- 선택 step
- 선택 Output
- Drawer와 Modal 열림 상태
- Chat draft

URL로 공유해야 하는 선택 상태가 생기면 route search parameter로 승격한다.

### 7.4 실시간 event

Socket event를 받으면 모든 query를 무조건 invalidate하지 않는다.

| 이벤트 | 처리 |
|---|---|
| Chat message | 해당 session cache에 append |
| Step status 변경 | execution cache의 해당 step patch |
| Output 생성 | output 목록 patch 후 상세 query prefetch |
| Adjustment 생성 | pending decision 추가 |
| Mission 완료 | execution과 Project Workspace summary refresh |
| revision 불일치 | execution resource 전체 refresh |

Event payload가 불완전하거나 순서가 뒤집힌 경우 revision을 비교한 뒤 snapshot
재조회로 복구한다.

---

## 8. RSC와 Client Component 경계

### RSC 후보

- Mission document 목록과 문서 본문
- 초기 Mission execution snapshot
- Output preview
- Agent 실행 요약
- 읽기 전용 Workflow history

### Client Component

- Orchestrator Chat 입력과 Socket session
- Goal, Workflow, step, Output 선택
- Adjustment 응답
- 실행 중단과 plan 확인
- Drawer와 Modal
- 패널 drag, resize, collapse
- layout mode 전환

### 슬롯 경계

각 원격 RSC 슬롯은 독립적으로 loading, error, empty 상태를 가져야 한다.
한 슬롯의 오류가 Workspace 전체를 중단시키지 않아야 한다.

```text
Workspace Board
├── Chat client boundary
├── Workflow Agent remote boundary
├── Output Preview remote boundary
└── Document Drawer remote boundary
```

개발 환경에서는 TTL 기반 자동 재시도를 사용하지 않는다. 초기 요청 실패 후 사용자가
명시적으로 다시 시도하거나 관련 resource가 갱신될 때 재요청한다.

---

## 9. Chat 실행 계약

현재 Chat service의 WebSocket inbound는 다음 동작을 제공한다.

- `open_session`
- `receive_instruction`
- `halt`
- `confirm_plan`
- `submit_adjustment`
- discussion 종료

Workspace Web에서 이를 직접 Socket event 문자열로 흩어 쓰지 않는다.

### 필요한 Web client

```text
services/chat/client/
├── chat-service-client.ts
├── chat-session-contract.ts
└── index.ts
```

Client는 다음 책임을 갖는다.

- typed command 전송
- server event parsing
- session 연결과 재연결
- transport error를 application error로 변환
- 연결 해제 시 현재 실행 snapshot 재조회

`ChatUiAction`은 feature inbound의 UI 중립 command 계약이다. React component는
이를 사용해 event를 만들 수 있지만 feature가 React component를 제공하지 않는다.

현재 Chat processor가 실제 AI 응답을 생성하지 않는다면 UI는 가짜 응답을 만들지
않고 다음 상태를 명확하게 구분한다.

- 연결됨
- command 전송됨
- 실행 대기
- processor 미구성
- 오류

---

## 10. Prototype 디자인 반영

### 유지할 특징

- 상단 Mission 상태 요약
- 단계가 명확한 Workflow navigator
- Chat 중심의 넓은 작업 공간
- 선택 Agent의 실행 상태와 단계별 결과
- 문서 Drawer
- 제출 Modal
- 실행 목적에 따른 세 가지 레이아웃 모드

### 현재 디자인 시스템에 맞게 변경할 특징

- 모든 색상은 `themes.css`의 semantic token을 사용한다.
- 텍스트는 전역 typography token을 사용한다.
- Light 4종, Dark 4종에서 같은 정보 위계를 유지한다.
- Dark mode 본문은 흰색 계열 foreground token을 사용한다.
- 상태 색은 테마 배경과 충분히 구분되는 semantic status token을 사용한다.
- Prototype의 inline style과 고정 색상은 복사하지 않는다.
- 버튼, badge, input은 기존 UI primitive와 상태 스타일을 재사용한다.

### 반응형 규칙

| 폭 | 동작 |
|---|---|
| 넓은 화면 | 현재 horizontal PanelLayout 유지 |
| 중간 화면 | 최소 패널 폭을 보장하고 collapsible 패널 우선 접기 |
| 좁은 화면 | mode별 핵심 슬롯 하나를 표시하고 나머지는 tab 또는 drawer로 전환 |

좁은 화면에서 패널 비율만 축소해 세 칸을 강제로 유지하지 않는다.

---

## 11. 오류, Loading, Empty 상태

### Loading

- Status strip은 고정 높이 skeleton을 사용한다.
- Slot loading은 해당 패널 내부에서만 표시한다.
- Chat command 전송 중에는 입력 잠금보다 전송 상태를 우선 표시한다.

### Error

- Project Workspace 초기화 실패: 페이지 수준 오류
- Mission execution 실패: 본문 영역 오류, Project 선택은 유지
- Output 또는 Agent slot 실패: 해당 slot만 오류
- Chat 연결 실패: 읽기 전용 Workspace는 유지

### Empty

- 선택 가능한 Mission 없음
- Workflow execution이 아직 시작되지 않음
- 생성된 Output 없음
- 활성 Agent 없음
- 관련 Document 없음

Empty state를 오류로 표현하지 않고 가능한 다음 행동을 함께 제공한다.

---

## 12. 서비스 변경 계획

### Workspace service

추가할 읽기 계약:

```text
GET /workspace/execution?missionId={missionId}
```

권장 책임:

1. Mission과 Goal 조회
2. `features/workspace-model` Composition Root를 통해 실행 projection 생성
3. Agent 표시 정보 연결
4. 관련 Document와 Output 연결
5. serializable DTO 반환

RSC entry에서는 동일한 application query를 재사용하고 별도 비즈니스 로직을 만들지
않는다.

### Chat service

보완할 항목:

- Web client package
- session snapshot 조회 계약
- server-to-client event schema
- reconnect 후 revision 복구 정책
- processor 미구성 상태의 명시적 응답

### Report service

보완할 항목:

- Workspace Output preview용 read contract
- Mission과 Output 기준 보고서 생성 입력
- 공유와 보고서 route가 사용할 안정적인 ID 전달 계약

---

## 13. 구현 순서

### Phase 1. 페이지 조합 분리

- 현재 `index.tsx`에서 Board, slot map, view model을 분리한다.
- Placeholder 상태에서도 기존 세 모드가 동일하게 동작하도록 유지한다.
- `workspace.module.css`를 추가하고 공용 `page-layout.module.css` 의존을 줄인다.

완료 조건:

- `index.tsx`가 route adapter 역할만 수행한다.
- `sections.ts`와 `layout-config.ts` 계약이 유지된다.
- 기존 layout storage가 손상되지 않는다.

### Phase 2. Mission 문맥 연결

- `useProjectWorkspaceStore`에서 활성 Mission을 결정한다.
- Status strip을 실제 Mission, Goal summary로 교체한다.
- Mission 없음과 잘못된 선택을 처리한다.

완료 조건:

- Mission 제목과 진행률에 하드코딩 값이 없다.
- Team 또는 Project 변경 시 활성 Mission이 일관되게 갱신된다.

### Phase 3. 실행 상세 resource

- `WorkspaceExecutionDto`를 정의한다.
- Workspace service query와 client를 추가한다.
- `mission-execution-resource`와 query hook을 추가한다.
- DTO를 Workspace view model로 변환한다.

완료 조건:

- Workflow navigator, Agent summary, Output count가 동일한 revision을 사용한다.
- 서비스 오류가 Project Workspace store를 초기화하지 않는다.

### Phase 4. Workflow와 Agent UI

- Prototype의 Workflow bar를 실제 Goal과 step 상태로 구현한다.
- 실행 모드의 Workflow Agent panel을 구현한다.
- 집중 모드의 Agent activity rail을 구현한다.
- 검토 모드의 Active Agent panel을 구현한다.

완료 조건:

- 선택 Goal과 step이 mode 변경 후에도 유지된다.
- 존재하지 않는 Agent를 하드코딩해 표시하지 않는다.

### Phase 5. Document와 Output RSC

- Mission Document Drawer를 Workspace document RSC와 연결한다.
- Output Preview를 Report 또는 Workspace output read contract와 연결한다.
- 각 슬롯에 독립 loading, error, retry boundary를 적용한다.

완료 조건:

- 한 원격 슬롯의 실패가 다른 슬롯과 Chat을 중단하지 않는다.
- Document와 Output이 현재 Mission 범위를 벗어나지 않는다.

### Phase 6. Chat client

- `services/chat/client`를 추가한다.
- Orchestrator Chat을 session과 연결한다.
- instruction, halt, confirm plan, adjustment response를 typed action으로 연결한다.
- server event를 React Query cache와 실행 revision에 반영한다.

완료 조건:

- Socket event 이름이 React component 여러 곳에 중복되지 않는다.
- reconnect 후 현재 execution state를 복구한다.
- processor 미구성 상태가 가짜 성공으로 표현되지 않는다.

### Phase 7. 제출 흐름

- 선택 Output과 Mission ID를 Submit Modal에 연결한다.
- 공유와 보고서 route 이동 계약을 정리한다.
- 완료 조건과 blocking adjustment를 기준으로 버튼 상태를 결정한다.

완료 조건:

- blocking decision이 있으면 완료 제출을 허용하지 않는다.
- 공유와 보고서가 올바른 Mission/Output 문맥을 받는다.

### Phase 8. 정리

- Workspace Placeholder와 하드코딩 상수를 제거한다.
- 사용되지 않는 prototype adapter 또는 임시 style을 import graph 기준으로 제거한다.
- public alias import를 사용하고 깊은 상대 경로를 제거한다.

---

## 14. 테스트 전략

### View model 단위 테스트

- 실행 상태별 Mission progress
- Goal과 step 정렬
- pending decision 표시
- Agent 정의 누락 시 fallback
- Output과 Document filtering

### Resource 테스트

- Mission ID별 query key 분리
- Team/Project 변경 후 재조회
- revision 불일치 복구
- 마지막 정상 데이터 유지

### Component 테스트

- 모드별 Section과 slot map
- Goal, step, Output 선택
- Drawer와 Modal
- loading, error, empty 상태
- blocking adjustment에 따른 제출 제한

### Adapter 계약 테스트

- Workspace execution DTO parsing
- Chat command와 server event schema
- Report preview DTO
- 잘못된 payload 격리

### E2E

1. Dashboard에서 Mission 선택
2. Workspace 진입
3. Workflow step 확인
4. instruction 전송
5. adjustment 응답
6. Output 확인
7. 공유 또는 보고서 이동

---

## 15. 영향 범위와 호환성

### 유지되는 계약

- `layout-config.ts`
- `sections.ts`
- `withPanelLayout`
- `PanelLayout`
- layout mode별 localStorage 영속성
- App shell과 route 구조
- `useProjectWorkspaceStore`의 Team/Project/Mission 선택 책임

### 변경되는 영역

- Workspace `index.tsx`의 Placeholder 조합
- Workspace 전용 CSS
- Workspace service의 Mission execution read contract
- Chat service client와 event contract
- Report Output preview 계약
- application resource, query, workflow 추가

### localStorage migration

Panel ID를 변경하면 저장된 레이아웃 상태가 기존 ID를 참조할 수 있다. 다음 중 하나를
선택한다.

1. 기존 panel ID를 유지하고 표시 컴포넌트 이름만 구체화
2. layout storage version을 올리고 새 기본값으로 초기화
3. 이전 ID를 새 ID로 변환하는 migration 추가

기능 차이가 크지 않다면 1번을 우선한다.

---

## 16. 구현 결정

| 번호 | 결정 | 내용 |
|---|---|---|
| WU-1 | 기존 레이아웃 패턴 유지 | Workspace도 `layout-config.ts`와 `sections.ts`를 통해 패널을 구성 |
| WU-2 | 페이지 조합 경계 | Workspace 페이지는 Workspace, Chat, Agent, Report 공개 계약을 조합 |
| WU-3 | 별도 Dashboard/Workspace feature 금지 | 화면 편의를 위한 중복 도메인 feature를 만들지 않음 |
| WU-4 | Snapshot 분리 | Project 전체 snapshot과 Mission execution 상세 resource를 분리 |
| WU-5 | 상태 소유권 | 전역 선택은 기존 Zustand store, 서버 상태는 React Query, 화면 선택은 page-local session |
| WU-6 | RSC 역할 | 읽기 전용 초기 렌더링과 원격 슬롯에 사용 |
| WU-7 | Client 역할 | Chat, 선택, adjustment, modal, drawer, layout 상호작용 담당 |
| WU-8 | Prototype 사용 범위 | 화면 구조와 사용자 흐름만 참고하고 임시 데이터와 전역 변수는 이식하지 않음 |
| WU-9 | 오류 격리 | 원격 슬롯별 loading/error boundary를 두어 페이지 전체 오류 전파 방지 |
| WU-10 | 점진적 전환 | Mission 상태와 Workflow read path부터 구현한 뒤 Chat 실시간 기능을 연결 |

---

## 17. 우선 구현 단위

첫 번째 vertical slice는 다음 범위로 제한한다.

```text
실제 Mission 선택
  → Mission status strip
  → Goal/Workflow navigator
  → Workflow Agent read panel
  → Output preview
```

이 단계에서는 Chat 입력이 아직 완전한 실행 processor와 연결되지 않아도 된다.
먼저 동일한 Mission execution DTO가 상단 상태, Workflow, Agent, Output에서
일관되게 렌더링되는 것을 검증한다.

그 다음 Chat session과 server event를 연결하면 UI 골격을 다시 변경하지 않고
실시간 기능을 확장할 수 있다.
