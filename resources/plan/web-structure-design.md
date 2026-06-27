# Web 레이아웃 · 프로젝트 구조 설계

`apps/web/react/` 레이어의 프레임워크 독립 패널 레이아웃 계약, React 슬롯 구성,
디자인 시스템과 테마 계약, RSC 기반 마이크로서비스 구성 모델, 그리고 React 프로젝트
구조를 정의한다.

이 문서는 기존 아키텍처 결정(`micro-service-components.md` AD-7·AD-12, `chat-agent-goal-architect-direction.md` 헥사고날 원칙)을 Web UI 레이어에서 어떻게 구현할지 구체화한다.

---

## 1. 핵심 전제

### 기존 아키텍처 결정과의 관계

| 결정 | 내용 | 이 문서에서의 역할 |
|---|---|---|
| AD-7 (RSC 프로토콜) | React 구현은 Web이 소유하고 RSC는 공개 Composition Root 또는 runtime service 계약만 호출 | 페이지 서버 컴포넌트가 RSC 진입점 역할 |
| AD-12 (Vite RSC) | Next.js App Router 미사용. Vite RSC 채택 | 현재 SPA에서 Vite RSC로의 마이그레이션 경로 정의 |
| 헥사고날 아키텍처 | `features/*/engine.ts` Composition Root만 외부에 노출 | 페이지 컴포넌트는 engine.ts만 호출, adapters/ 직접 접근 금지 |

### 핵심 설계 원칙

```
UI 레이어 계층 분리:

  Shell (Client-only)           — 라우팅, 레이아웃 그리드, 앱 크롬
      ↓ 슬롯에 주입
  Page (Server Entry)           — 마이크로서비스 경계. RSC로 데이터 조합
      ↓ features/*/engine.ts 호출
  Domain Feature (RSC/CSC)      — 도메인 데이터 렌더링
      ↓ '감춰진 경계'
  features/*                    — 헥사고날 도메인 로직 (UI 무관)
```

**페이지가 마이크로서비스 경계 역할을 한다.** `features/conversation`,
`features/workspace-model` 등의 도메인 서비스는 `pages/` 밖에서 관리되고, UI 레이어에서는
각 페이지가 어느 서비스의 RSC를 조합할지 결정하는 단위가 된다.

---

## 2. 현재 페이지 레이아웃 계약

현재 페이지 레이아웃은 다음 두 계약을 분리해 사용한다.

- `PanelLayoutDef`: 패널의 방향, 크기, 순서와 동작 제약을 정의하는 프레임워크 독립 계약
- `Slots`: 패널 ID에 React 콘텐츠를 연결하는 React 전용 계약

레이아웃 계약은 `apps/web/shared/workspace/panel-layout.ts`에 있고, React 구현은
`apps/web/react/src/layouts/PanelLayout.tsx`와 `apps/web/react/src/features/layout/`에 있다.

### 2.1 프레임워크 독립 패널 계약

```typescript
export interface SlotConstraint {
  movable?: boolean;
  resizable?: boolean;
  collapsible?: boolean;
}

export interface PanelDef extends SlotConstraint {
  id: string;
  defaultSize: number;
  minSize?: number;
  maxSize?: number;
}

export interface PanelState {
  id: string;
  size: number;
  order: number;
}

export interface PanelLayoutDef {
  direction: 'horizontal' | 'vertical';
  panels: readonly PanelDef[];
}
```

`defaultSize`, `minSize`, `maxSize`는 픽셀이 아니라 컨테이너를 기준으로 한 비율 값이다.
한 레이아웃의 `defaultSize` 합계는 원칙적으로 `100`이 되도록 작성한다.

| 속성 | 역할 |
|---|---|
| `direction` | 패널 배치와 리사이즈 방향 |
| `id` | 패널 상태와 슬롯 콘텐츠를 연결하는 안정적인 식별자 |
| `defaultSize` | 초기 패널 크기 비율 |
| `minSize` | 리사이즈 가능한 최소 비율, 기본값 `10` |
| `maxSize` | 리사이즈 가능한 최대 비율, 기본값 `90` |
| `movable` | `false`이면 패널 드래그 비활성화 |
| `resizable` | `false`이면 해당 패널 경계 리사이즈 비활성화 |
| `collapsible` | `true`이면 패널 접기 버튼 표시 |

### 2.2 React 슬롯 계약

```typescript
export type Slots = Record<string, ReactNode>;
```

`Slots`는 레이아웃 상태가 아니라 패널에 렌더링할 콘텐츠 맵이다.
슬롯 키는 반드시 `PanelDef.id`와 같아야 한다.

```text
PanelDef.id === slots의 key
```

일치하는 슬롯이 없으면 패널 구조는 유지되지만 콘텐츠는 `null`로 렌더링된다.
따라서 패널 ID 추가·삭제·변경 시 `layout-config.ts`와 슬롯 맵을 함께 수정해야 한다.

### 2.3 페이지 기본 파일 구조

페이지 레이아웃은 다음 3파일 패턴을 기본으로 한다.

```text
pages/{page}/
├── index.tsx          # 페이지 상태, 액션, 슬롯 콘텐츠, Section 선택
├── layout-config.ts   # 패널 ID, 방향, 크기, 동작 제약
├── sections.ts        # 의미 기반 Section 선언과 레이아웃 HOC 조합
└── {page}.module.css  # 페이지 고유 콘텐츠 스타일이 필요한 경우
```

| 파일 | 책임 |
|---|---|
| `layout-config.ts` | 레이아웃의 정적 구조와 패널 제약 정의 |
| `sections.ts` | 레이아웃에 의미 있는 이름과 `storageKey` 부여 |
| `index.tsx` | 화면 상태에 따른 Section 선택과 슬롯 콘텐츠 주입 |
| CSS Module | 슬롯 내부 콘텐츠와 페이지 고유 표현 |

`index.tsx`에서는 `PanelLayout`을 직접 구성하지 않는다. 페이지는 Section에 `slots`만
전달하고, 드래그·리사이즈·접기 기능은 `withPanelLayout`과 `PanelLayout`에 위임한다.

Dashboard는 RSC 경계를 준비하기 위해 기본 3파일 패턴을 다음처럼 확장한다.

```text
pages/dashboard/
├── index.tsx                    # 현재 SPA adapter
├── dashboard-board.client.tsx   # DnD, resize, collapse, browser 상태
├── dashboard-slots.tsx          # 순수 슬롯 콘텐츠와 슬롯 맵 조합
├── dashboard-view-model.ts      # 직렬화 가능한 페이지 projection
├── layout-config.ts
├── sections.ts
└── dashboard.module.css
```

`index.tsx`의 임시 view model 조합은 RSC 도입 후 `page.server.tsx`로 이동한다.
`dashboard-board.client.tsx`는 domain 객체를 조회하지 않고 `Slots`만 입력받는다.

Preset은 전체 페이지와 설정 모달에서 같은 레이아웃을 재사용하기 위해 기본 패턴을
다음처럼 확장한다.

```text
pages/preset/
├── index.tsx                    # 페이지 adapter
├── preset-settings.client.tsx   # 컨테이너 폭 감지, Section 선택
├── preset-slots.tsx             # 패널 ID와 슬롯 콘텐츠를 연결하는 조합 훅
├── preset-slot-content.tsx      # 카테고리 내비게이션과 설정 콘텐츠
├── preset-view-model.ts         # 카테고리 표시 계약
├── layout-config.ts             # sidebar/toolbar 패널 계약
├── sections.ts                  # 의미 기반 Preset Section 선언
├── preset.module.css            # Board와 반응형 슬롯 배치
├── components/
│   └── PresetSettingsModal.tsx  # 같은 PresetSettingsBoard를 사용하는 modal adapter
├── panels/                      # 카테고리별 실제 설정 UI
└── store/                       # 카테고리와 설정 입력 상태
```

`PresetSettingsBoard`는 페이지와 모달의 공통 Composition Root다. 두 진입점은
`DisplayPrefs`와 변경 함수를 전달할 뿐, 내비게이션이나 패널 콘텐츠를 별도로 조합하지
않는다.

### 2.4 페이지 레이아웃 계층

일반 페이지는 다음 계층을 따른다.

```text
Page
└── Section
    └── withPanelLayout
        └── PanelLayout
            └── Slot Content
```

| 계층 | 책임 |
|---|---|
| Page | 탭, 모달, Drawer, 현재 화면 모드와 슬롯 콘텐츠 관리 |
| Section | 레이아웃 설정 선택, 의미 기반 이름, 저장 범위 정의 |
| `withPanelLayout` | `PanelLayoutDef`와 `Slots` 연결 |
| `PanelLayout` | 패널 드래그, 리사이즈, 접기, 상태 영속성 |
| Slot Content | Placeholder 또는 실제 도메인 컴포넌트 렌더링 |

Dashboard는 여러 Section을 하나의 드래그 영역에서 관리하므로 `LayoutBoard`와
`withSortableSection` 계층이 추가된다.

```text
DashboardPage
└── LayoutBoard
    └── SortableContext
        └── withSortableSection
            └── withPanelLayout
                └── PanelLayout
```

### 2.5 `layout-config.ts` 작성 패턴

```typescript
export type SetupView = 'rooms' | 'create' | 'prep' | 'host';

export const COLLAB_SETUP_LAYOUTS: Record<SetupView, PanelLayoutDef> = {
  rooms: {
    direction: 'horizontal',
    panels: [
      {
        id: 'room-list',
        defaultSize: 42,
        minSize: 28,
        movable: true,
        resizable: true,
      },
      {
        id: 'room-detail',
        defaultSize: 58,
        minSize: 38,
        movable: true,
        resizable: true,
      },
    ],
  },
};
```

패널 ID는 화면 위치보다 콘텐츠 역할을 표현한다.

```text
권장: room-list, room-detail, output-preview, active-agents
비권장: left-panel, second-column, three-up-item
```

표시 문구나 배치가 바뀌더라도 콘텐츠 역할이 같으면 ID는 유지한다. 패널 ID는
localStorage에 저장되는 상태 식별자이므로 단순한 라벨 변경을 위해 수정하지 않는다.

### 2.6 `sections.ts` 작성 패턴

```typescript
import { withPanelLayout } from '@features/layout';
import type { Slots } from '@features/layout';
import { COLLAB_SETUP_LAYOUTS } from './layout-config';

function CollaborateSectionBase(_: { slots: Slots }) {
  return null;
}

export const RoomDirectorySection = withPanelLayout(
  'collaborate-room-directory',
  COLLAB_SETUP_LAYOUTS.rooms,
  { storageKey: 'collaborate:setup:rooms' },
)(CollaborateSectionBase);
```

`CollaborateSectionBase`는 현재 직접 렌더링되지 않는다. `withPanelLayout`이 최종적으로
`PanelLayout`을 반환하기 때문에 Base 컴포넌트는 다음 역할을 갖는다.

- Section이 `slots`를 입력으로 받는다는 타입 계약 표현
- HOC에 전달할 공통 컴포넌트 타입 제공
- 페이지별 Section 선언 패턴 통일

`withPanelLayout`의 인자는 다음 의미를 갖는다.

| 인자 | 예시 | 역할 |
|---|---|---|
| Section ID | `collaborate-room-directory` | Section 식별 및 Board 상태 조회 |
| Layout Definition | `COLLAB_SETUP_LAYOUTS.rooms` | 패널 구성과 동작 제약 |
| `storageKey` | `collaborate:setup:rooms` | 패널 순서·크기·접힘 상태 저장 범위 |
| Base Component | `CollaborateSectionBase` | `slots` prop 타입 계약 |

Section 이름은 패널 수나 배치가 아니라 화면의 목적을 표현한다.

```text
권장:
  WorkspaceExecutionSection
  WorkspaceReviewSection
  RoomDirectorySection
  DocumentPreparationSection

비권장:
  WorkspaceThreeUpSection
  TwoColumnSection
  LeftRightSection
```

### 2.7 `index.tsx` 슬롯 연결 패턴

페이지는 Section에 패널 ID와 동일한 키의 콘텐츠를 전달한다.

```tsx
<RoomDirectorySection
  slots={{
    'room-list': <RoomList />,
    'room-detail': <RoomDetail />,
  }}
/>
```

레이아웃 단계에서는 실제 컴포넌트 대신 `LayoutPlaceholder`를 사용할 수 있다.

```tsx
<RoomDirectorySection
  slots={{
    'room-list': (
      <LayoutPlaceholder
        slotId="room-list"
        title="Room List"
        variant="list"
      />
    ),
    'room-detail': (
      <LayoutPlaceholder
        slotId="room-detail"
        title="Room Detail"
        variant="document"
      />
    ),
  }}
/>
```

Placeholder를 실제 도메인 컴포넌트로 교체할 때 패널 ID가 유지된다면
`layout-config.ts`와 `sections.ts`는 변경하지 않는다.

### 2.8 화면 모드별 Section 선택

한 페이지가 여러 레이아웃 모드를 제공하면 모드별 Section 맵을 선언한다.

```typescript
export const WORKSPACE_SECTIONS: Record<
  WorkspaceLayoutMode,
  typeof WorkspaceExecutionSection
> = {
  execution: WorkspaceExecutionSection,
  focus: WorkspaceFocusSection,
  review: WorkspaceReviewSection,
};
```

페이지에서는 현재 상태로 Section을 선택한다.

```tsx
const WorkspaceSection = WORKSPACE_SECTIONS[layout];

<WorkspaceSection
  key={layout}
  slots={slots}
/>
```

`key`는 레이아웃 모드 전환 시 Section 렌더링 경계를 명확히 구분한다. 각 모드의
실제 패널 크기와 순서는 Section별 `storageKey`를 통해 독립적으로 유지된다.

### 2.9 화면별 슬롯 맵

같은 페이지 안에서도 화면에 따라 슬롯 콘텐츠의 의미가 달라지면 View별 슬롯 맵을
사용한다.

```typescript
const SETUP_SLOTS: Record<SetupView, Slots> = {
  rooms: {
    'room-list': <RoomList />,
    'room-detail': <RoomDetail />,
  },
  create: {
    'room-form': <RoomForm />,
    'active-docs': <DocumentSelector />,
  },
  prep: {
    'active-docs': <SubmittedDocumentPicker />,
    'submitted-docs': <SubmittedDocuments />,
  },
  host: {
    'team-readiness': <TeamReadiness />,
    'meeting-materials': <MeetingMaterials />,
    'start-checklist': <StartChecklist />,
  },
};
```

같은 `active-docs` 패널 ID를 사용하더라도 `create`와 `prep`에서 서로 다른 콘텐츠를
전달할 수 있다. 레이아웃에서 패널의 역할은 유지하고, 화면 컨텍스트에 따라 표현만
달라지는 경우에 이 패턴을 사용한다.

```tsx
const SetupSection = COLLAB_SETUP_SECTIONS[setupView];

<SetupSection
  key={setupView}
  slots={SETUP_SLOTS[setupView]}
/>
```

### 2.10 중첩 Section

슬롯 값에는 일반 컴포넌트뿐 아니라 다른 Section도 전달할 수 있다.

```tsx
const LIVE_SLOTS: Record<LiveView, Slots> = {
  discussion: {
    'shared-document': <SharedDocument />,
    'discussion-rail': (
      <DiscussionWorkspaceSection
        slots={{
          'meeting-chat': <MeetingChat />,
          'mission-pool': <MissionPool />,
        }}
      />
    ),
  },
  // ...
};
```

```text
LiveDiscussionSection
├── shared-document
└── discussion-rail
    └── DiscussionWorkspaceSection
        ├── meeting-chat
        └── mission-pool
```

중첩 Section마다 고유한 Section ID와 `storageKey`를 사용한다. 부모와 자식이 같은
`storageKey`를 사용하면 서로 다른 패널 상태가 같은 localStorage 영역을 공유하게 된다.

### 2.11 현재 페이지별 Section 구성

| 페이지 | 화면 모드 | Section |
|---|---|---|
| Dashboard | 기본 Board | `TopGrid`, `MissionBoard`, `BottomGrid` |
| Workspace | 실행 | `WorkspaceExecutionSection` |
| Workspace | 집중 | `WorkspaceFocusSection` |
| Workspace | 검토 | `WorkspaceReviewSection` |
| Collaborate | 회의실 목록 | `RoomDirectorySection` |
| Collaborate | 새 회의실 | `RoomComposerSection` |
| Collaborate | 자료 준비 | `DocumentPreparationSection` |
| Collaborate | Host 준비 | `HostReadinessSection` |
| Collaborate | 실시간 토론 | `LiveDiscussionSection` |
| Collaborate | 미션 할당 | `MissionAssignmentSection` |
| Collaborate | 진행 검토 | `ProgressReviewSection` |
| Collaborate | 회의 자료실 | `MeetingDocumentLibrarySection` |
| Collaborate | 토론 보조 영역 | `DiscussionWorkspaceSection` |
| Subagent | 전체 모니터 | `AgentScopeMonitorSection` |
| Subagent | Harness 검사 | `MissionHarnessInspectionSection` |
| History | 이력 탐색 | `HistoryTraceExplorerSection` |
| Share | 보고서 검토 | `ShareReportReviewSection` |
| Output | 결과 발행 | `OutputPublicationSection` |
| Preset | 넓은 컨테이너 | `PresetSidebarSettingsSection` |
| Preset | 좁은 컨테이너 | `PresetToolbarSettingsSection` |

Preset의 팀·Harness·개인 환경은 별도 레이아웃 Section이 아니라
`preset-category-workspace` 슬롯 내부의 엔지니어링 설정 상태다. 카테고리나
엔지니어링 탭을 추가할 때 레이아웃 Section을 늘리지 않는다.

---

## 3. RSC 기반 마이크로서비스 구성 모델

### 컴포넌트 종류와 실행 위치

```
컴포넌트 종류          파일 규칙            실행 위치         역할
──────────────────────────────────────────────────────────────────────
Server Component       *.server.tsx         서버              데이터 페치, Composition Root 호출
Client Component       *.client.tsx         브라우저          이벤트 핸들러, 훅, 인터랙션
Shared Component       *.tsx (no suffix)    서버 or 클라이언트  순수 렌더링 (상태·이벤트 없음)
```

### 페이지 ↔ 마이크로서비스 매핑

각 페이지는 하나 이상의 도메인 서비스 Composition Root를 호출한다.

| 페이지 | 주요 서비스 | 설명 |
|---|---|---|
| `dashboard` | `features/workspace-model`, `features/team-collaboration` | 문서·Mission·Goal 현황과 팀 작업량. `team`은 현재 설계 문서만 존재하므로 구현 전까지 선택 의존성으로 취급 |
| `workspace` | `features/workspace-model`, `features/conversation` | 문서 편집, Mission/Goal 실행 + AI 채팅 |
| `collaborate` | `features/conversation` | 팀 채팅 채널, 조정 UI |
| `subagent` | `features/agent-runtime`, `features/workspace-model` | 에이전트 정의와 workspace 실행 상태 모니터 |
| `history` | `services/provenance` | 작업 이력, TraceEvidence |
| `share` | `features/workspace-model`, `services/reporting` | Goal 산출물 공유 + 피드백 |
| `output` | `services/reporting` | 보고서 (Read side) |
| `preset` | `features/agent-runtime` | WorkflowDeclaration 편집 |

`features/workspace-model`는 기존 document, mission, goal 관심사를 통합한 실제 package다.
Web에서 과거 package 이름인 `features/document`, `features/mission`,
`features/goal`을 새 의존성으로 추가하지 않는다.

### RSC 진입점 패턴

```typescript
// pages/dashboard/page.server.tsx
import { MissionPoolServerSlot } from '../../components/workspace/mission-lane.server';
import { DashboardBoard } from './dashboard-board.client';
import { createDashboardSlots } from './dashboard-slots';
import { DASHBOARD_PLACEHOLDER } from './dashboard-view-model';

export default async function DashboardPage({ missionId }: PageServerProps) {
  const slots = createDashboardSlots(DASHBOARD_PLACEHOLDER, {
    pool: <MissionPoolServerSlot missionId={missionId} />,
  });

  return <DashboardBoard slots={slots} />;
}
```

```typescript
// pages/dashboard/dashboard-board.client.tsx
'use client';
import { usePanelBoard } from '../../features/layout';
import { SECTION_DEFS } from './layout-config';

export function DashboardBoard({ slots }: { slots: Slots }) {
  const board = usePanelBoard(SECTION_DEFS);
  // LayoutBoard, drag, resize, collapse와 브라우저 저장 상태만 담당
  return <LayoutBoard>{/* Section에 slots 주입 */}</LayoutBoard>;
}
```

Dashboard RSC 경계는 슬롯 콘텐츠와 레이아웃 인터랙션을 분리한다.

```text
DashboardPage.server
├── Slot Server Components
│   └── @collab/service-workspace/client
│       └── apps/services/workspace-api
│           └── @collab/feature-workspace/engine
└── DashboardBoard.client
    ├── usePanelBoard
    ├── LayoutBoard
    ├── withSortableSection
    └── withPanelLayout
```

`createMissionGoalsWorkspace`는 현재 하나의 Mission projection을 반환한다. 여러 문서와
Mission을 동시에 보여주는 Dashboard overview는 별도의 workspace application query로
추가해야 하며, Web에서 `features/workspace-model/test/fixture.ts`를 데이터 공급자로 사용하지
않는다.

### UI 계약과 React 구현 소유권

헥사고날 feature의 UI inbound는 React 컴포넌트가 아니라 사용자 의도를 표현하는
프레임워크 비의존 계약이다.

```text
features/{module}/
├── adapters/inbound/ui/       # action, command, UI state 계약. React import 금지
├── ui.ts                      # 공개 UI 계약 진입점
└── react.ts                   # 기존 import 호환용. ui.ts를 재수출

apps/web/react/
├── src/components/{domain}/   # 공유 React Server/Client Component
├── src/pages/{page}/          # 페이지 조합과 슬롯 배치
└── src/legacy/service-components/
                               # window.* 기반 이전 prototype, 신규 import 금지
```

React Client Component는 이벤트를 UI action 계약으로 변환하고, React Server
Component는 runtime service client를 통해 직렬화 가능한 조회 DTO를 받는다. Feature가
React 렌더링 구현을 소유하지 않으므로 다른 UI adapter도 같은 action 계약을 사용할 수
있다.

프로세스 간 조회 계약은 제공 서비스가 소유한다.

```text
services/workspace-contracts/
├── contracts/                 # MissionWorkspaceSummaryDto
├── client/                    # WorkspaceServiceClient
├── index.ts
└── client.ts
```

Web은 `apps/services/workspace-api`의 controller나 feature adapter를 직접 import하지 않고
`@collab/service-workspace/client`만 소비한다.

### RSC payload와 슬롯 오류 격리

페이지 payload와 개별 async 슬롯은 서로 다른 경계로 처리한다.

```text
pages/dashboard/index.tsx
└── withRscPayload('/dashboard.rsc')
    └── DashboardPage.server
        └── withRscSlotBoundary(slotId)
            ├── SlotErrorBoundary.client
            └── Suspense
                ├── SlotLoading
                └── Async Slot Server Component
```

- `withRscPayload`: endpoint fetch, 최초 대기 UI, payload 수준 오류와 재시도 담당
- `withRscSlotBoundary`: 슬롯별 `Suspense` fallback과 Error Boundary 조합
- async slot: service 조회와 view model mapping만 담당
- 같은 service query는 React `cache()`로 한 RSC 요청 안에서 중복 호출을 제거
- 한 슬롯의 서비스 오류는 해당 슬롯 fallback으로 제한하고 Board와 다른 슬롯은 유지

HOC 적용은 export 시점에 수행한다.

```typescript
export const MissionPoolServerSlot = withRscSlotBoundary({
  slotId: 'pool',
  loadingLabel: 'Mission Pool을 불러오는 중입니다',
  errorTitle: 'Mission Pool을 불러오지 못했습니다',
})(MissionPoolSlot);
```

### 현재 SPA → RSC 마이그레이션 경로

현재 `pages/*/index.tsx`는 클라이언트 SPA 컴포넌트다. 동일 구조를 유지하면서 Vite RSC 도입 시 `page.server.tsx`를 추가하는 방식으로 점진 전환한다.

```
Phase 1 (현재, Vite SPA + 페이지 단위 RSC)
  index.html                      ← Client Shell HTML 유지
  src/main.tsx                    ← createRoot 기반 앱 시작
  pages/dashboard/index.tsx       ← /dashboard.rsc payload 소비
  pages/dashboard/page.server.tsx ← Dashboard 슬롯 Server Component

Phase 2 (다른 페이지로 RSC 확대)
  pages/workspace/
    page.server.tsx                ← RSC entry (신규)
    page.client.tsx                ← 기존 index.tsx → 이름 변경
    components/
      Editor.server.tsx
      ChatPanel.server.tsx
      ChatInput.client.tsx
```

현재는 문서 전체를 RSC/SSR로 생성하지 않는다. `index.html`과 App Shell은 기존 SPA
진입 구조를 유지하고, 서버 데이터 조합이 필요한 페이지 또는 슬롯만 별도 `.rsc`
endpoint에서 React payload를 받아 렌더링한다. 따라서 `entry.ssr.tsx` 기반의
full-document SSR은 현재 범위에 포함하지 않는다.

**구조는 지금부터 RSC-ready 형태로 작성한다.** `index.tsx`는 RSC payload 소비와
클라이언트 상태만 담당하고, 서버 관심사는 `page.server.tsx`로 분리한다.

---

## 4. React 프로젝트 구조

### 전체 디렉터리 구조

```
apps/web/react/src/
│
├── app/                            ← 클라이언트 전용: 라우팅·레이아웃·크롬
│   ├── App.tsx                     ← Root Client Component
│   ├── router.ts                   ← Route → 페이지 모듈 맵 (React.lazy)
│   ├── layouts/
│   │   ├── AppFrame.tsx            ← 앱 전체 그리드 (sidebar/workspace/agentPanel)
│   │   ├── PanelLayout.tsx         ← 페이지 내 드래그 패널
│   │   └── WorkspaceSplit.tsx      ← workspace 페이지 분할 레이아웃
│   └── chrome/                     ← 앱 크롬 컴포넌트
│       ├── Sidebar.tsx
│       ├── Topbar.tsx
│       └── SettingsPanel.tsx
│
├── pages/                          ← 라우트 단위 / 마이크로서비스 경계
│   ├── dashboard/
│   │   ├── index.tsx               ← 현재: SPA 클라이언트 진입점
│   │   ├── page.server.tsx         ← (RSC 전환 시) 서버 진입점
│   │   ├── page.client.tsx         ← (RSC 전환 시) 클라이언트 셸
│   │   ├── components/             ← 페이지 로컬 컴포넌트
│   │   │   ├── GoalSummary.server.tsx
│   │   │   ├── MissionCard.server.tsx
│   │   │   └── QuickActions.client.tsx
│   │   ├── hooks/                  ← 페이지 로컬 클라이언트 훅
│   │   │   └── useDashboardLayout.ts
│   │   └── layout-config.ts        ← 페이지 슬롯 제약 정의
│   │
│   ├── workspace/
│   │   ├── index.tsx
│   │   ├── components/
│   │   │   ├── Editor.server.tsx
│   │   │   ├── ChatPanel.server.tsx
│   │   │   └── ChatInput.client.tsx
│   │   ├── hooks/
│   │   │   └── useWorkspaceLayout.ts
│   │   └── layout-config.ts
│   │
│   ├── collaborate/
│   ├── subagent/
│   ├── history/
│   ├── share/
│   ├── output/
│   └── preset/
│
├── components/
│   └── ui/                         ← 디자인 시스템 기본 단위 ('use client')
│       ├── Avatar.tsx
│       ├── Icon.tsx
│       └── index.ts
│
└── hooks/                          ← 앱 전체 클라이언트 훅
    ├── useLayoutState.ts           ← 슬롯 상태 + localStorage 영속성
    ├── useStyleVars.ts             ← CSS 변수 동기화
    └── usePanelLayout.ts           ← 드래그 순서 + 리사이즈
```

공통 디자인 토큰과 앱 구조 스타일은 React 소스 바깥의 프레임워크 공유 영역에 둔다.

```text
apps/web/shared/styles/
├── design-system.css    # 전역 디자인 토큰, 타이포그래피, reset, dark fallback
├── themes.css           # Midnight, Ivory, Sage, Rose 컬러 팔레트
├── component-vars.css   # Sidebar, Topbar, Panel 등 컴포넌트 치수 변수
├── settings-panel.css   # DesignSystemPanel 전용 스타일
├── kit.css              # AppFrame, Sidebar, Topbar 등 공통 구조 스타일
└── app.css              # 카드, 입력, 탭 등 앱 공통 컴포넌트 스타일
```

### `app/` vs `pages/` 책임 분리

| 위치 | 책임 | 금지 사항 |
|---|---|---|
| `app/` | 라우팅, 레이아웃 그리드, 앱 크롬 | 도메인 데이터 페치 |
| `pages/*/` | 서비스 조합, 페이지 데이터 | 다른 페이지의 상태 참조 |
| `pages/*/components/` | 서버·클라이언트 렌더링 단위 | 다른 페이지의 components/ 직접 import |
| `components/ui/` | 재사용 프리미티브 | 도메인 타입 의존 |
| `hooks/` | 횡단 관심사 | 페이지 전용 로직 |

### 현재 구조에서의 변경 내역

```
현재                              변경 후
────────────────────────────────────────────────────────────
src/App.tsx                  →   src/app/App.tsx
src/router.ts                →   src/app/router.ts
src/layouts/AppFrame.tsx     →   src/app/layouts/AppFrame.tsx
src/layouts/PanelLayout.tsx  →   src/app/layouts/PanelLayout.tsx
src/layouts/WorkspaceSplit.tsx→  src/app/layouts/WorkspaceSplit.tsx
src/components/shell/     →   src/app/chrome/
src/components/ui/           →   src/components/ui/  (유지)
src/hooks/                   →   src/hooks/  (유지)
src/pages/                   →   src/pages/  (구조 확장)
  - index.tsx                →     - index.tsx (유지, RSC 준비 완료 형태로 리팩터)
                                   - components/  (신규)
                                   - hooks/       (신규)
                                   - layout-config.ts (신규)
```

---

## 5. 디자인 시스템 및 스타일 구조

### 5.1 스타일 파일 소유권

스타일 파일은 토큰, 테마, 컴포넌트 치수, 구조, 페이지 표현의 책임을 분리한다.

| 파일 | 소유하는 내용 | 소유하지 않는 내용 |
|---|---|---|
| `design-system.css` | 기본 색상·타이포그래피·간격·반경·그림자·모션 토큰, reset, dark fallback | 개별 컬러 테마의 최종 팔레트 |
| `themes.css` | Midnight, Ivory, Sage, Rose의 Light/Dark 팔레트 | 컴포넌트 구조와 페이지 배치 |
| `component-vars.css` | Sidebar, Topbar, PanelLayout, z-index 등 컴포넌트 치수 | 컬러와 타이포그래피 팔레트 |
| `settings-panel.css` | 설정 패널의 배치와 내부 컴포넌트 표현 | 전역 설정 패널 토큰 재정의 |
| `kit.css` | AppFrame, Sidebar, Topbar, Workspace, AgentPanel 구조 | 페이지 고유 콘텐츠 표현 |
| `app.css` | 카드, 입력, 탭, 배지 등 앱 공통 컴포넌트 스타일 | `--bg`, `--font-sans` 같은 기반 토큰 재정의 |
| `*.module.css` | 페이지와 슬롯 콘텐츠의 로컬 표현 | 전역 테마 팔레트와 공통 레이아웃 계약 |

`design-system.css`가 디자인 토큰의 단일 소유자이고, `themes.css`는 색상 값만
오버라이드한다. 페이지 CSS Module은 색상 값을 직접 정의하지 않고 의미 기반 토큰을
소비한다.

### 5.2 CSS 로드 순서와 Cascade Layer

React 진입점 `apps/web/react/src/main.tsx`는 다음 순서로 스타일을 불러온다.

```text
design-system.css
→ themes.css
→ settings-panel.css
→ component-vars.css
→ kit.css
→ app.css
→ 페이지 CSS Module
```

색상 토큰의 우선순위는 `design-system.css`의 Cascade Layer 선언으로 관리한다.

```css
@layer base, dark, themes-light, themes-dark;
```

```text
base
→ dark fallback
→ light color theme
→ dark color theme
```

`themes-dark`는 `[data-theme="dark"][data-color-theme="..."]` 조합의 최종 팔레트를
결정한다. 테마 충돌을 선택자 특이도나 `!important`로 해결하지 않고 Layer와 토큰
소유권을 통해 해결한다.

### 5.3 컬러 토큰 계약

컴포넌트는 실제 색상 값 대신 다음 의미 토큰을 사용한다.

| 역할 | 토큰 |
|---|---|
| 앱 기본 표면 | `--bg` |
| 카드와 패널 | `--bg-elev-1`, `--bg-elev-2` |
| 보조 영역 | `--bg-subtle` |
| 입력, 트랙, 내부 영역 | `--bg-inset` |
| Modal, Drawer 백드롭 | `--bg-overlay` |
| 기본 텍스트 | `--fg` |
| 제목과 강한 텍스트 | `--fg-strong` |
| 보조 텍스트 | `--fg-muted`, `--fg-subtle` |
| 비활성 텍스트 | `--fg-disabled` |
| 기본 아이콘 | `--icon`, `--icon-strong`, `--icon-muted` |
| 강조 아이콘 | `--icon-accent`, `--icon-on-accent` |
| 주요 상호작용 | `--primary`, `--primary-hover`, `--primary-press` |
| 선택·강조 배경 | `--primary-soft`, `--primary-soft-fg` |
| 상태 | `--success`, `--warn`, `--danger`, `--info` |
| 역할별 에이전트 | `--agent-spec`, `--agent-code`, `--agent-design` 등 |

`primary`는 브랜드와 사용자 상호작용을, Semantic 토큰은 상태 의미를 표현한다.
예를 들어 실패 상태를 테마의 `primary`로 표현하지 않고 `danger`를 사용한다.

### 5.4 테마 적용 계약

현재 테마는 문서 루트의 두 데이터 속성으로 결정된다.

```html
<html data-theme="dark" data-color-theme="sage">
```

| 속성 | 값 | 역할 |
|---|---|---|
| `data-theme` | `light`, `dark` | 명도 모드 선택 |
| `data-color-theme` | `midnight`, `ivory`, `sage`, `rose` | 컬러 팔레트 선택 |

`useDisplayPrefs`가 사용자 설정을 읽어 두 속성을 `document.documentElement`에
동기화한다. 새로운 컬러 테마를 추가할 때는 다음 항목을 함께 수정한다.

1. `apps/web/shared/display/themes.ts`의 타입과 미리보기 메타데이터
2. `themes.css`의 Light 팔레트
3. `themes.css`의 Dark 팔레트
4. 설정 패널의 테마 선택 UI 표시 여부
5. 텍스트와 UI 경계 대비 검증

### 5.5 다크 테마 설계 원칙

다크 모드의 텍스트 계층은 테마와 무관하게 공통 흰색 계열을 사용한다.

```css
--fg-strong:   #FFFFFF;
--fg:          #F7F7F8;
--fg-muted:    #D9DBDF;
--fg-subtle:   #C5C8CD;
--fg-disabled: #9CA1A9;
```

배경과 패널은 각 컬러 테마의 색상 정체성을 유지한다.

| 테마 | Dark 표면 방향 | 대표 `--bg` |
|---|---|---|
| Midnight | 중성에 가까운 deep blue-black | `#0F1117` |
| Ivory | honey와 terracotta 기반 chromatic umber | `#34220F` |
| Sage | moss와 mint 기반 chromatic forest green | `#183321` |
| Rose | berry와 blush 기반 chromatic wine | `#3A1825` |

Midnight를 제외한 다크 테마는 검정색에 소량의 테마색을 섞는 방식으로 만들지 않는다.
`--bg`, `--bg-elev-1`, `--bg-elev-2` 단계 자체가 해당 테마의 색조를 분명하게 유지해야
한다. 테마색은 배경, 패널, 아이콘, 선택 상태, 포커스 링, 드래그·리사이즈 핸들,
그림자에 반영한다.

### 5.6 타이포그래피 계약

기본 폰트 fallback 순서는 다음과 같다.

```text
Sans: Pretendard Variable → Pretendard → Inter → Apple/System UI
Mono: JetBrains Mono → SFMono-Regular → Menlo → System Mono
```

Pretendard는 현재 별도 웹 폰트로 다운로드하지 않는다. 사용자 환경에 Pretendard가
없으면 Google Fonts에서 로드한 Inter 또는 시스템 폰트로 fallback된다.

원시 크기 토큰(`--fs-*`)은 전체 스케일을 정의하고, 컴포넌트는 의미 기반 역할 토큰을
우선 사용한다.

| 역할 | 토큰 | 기본 크기 |
|---|---|---:|
| 작은 보조 정보 | `--text-micro` | 10px |
| Overline과 작은 라벨 | `--text-overline` | 11px |
| Caption | `--text-caption` | 12px |
| 작은 본문과 UI 텍스트 | `--text-body-sm` | 13px |
| 기본 본문 | `--text-body` | 14px |
| 작은 제목 | `--text-title-sm` | 16px |
| 중간 제목 | `--text-title-md` | 18px |
| 페이지 제목 | `--text-title` | 22px |
| Display | `--text-display` | 28px |

행간은 `--lh-heading`, `--lh-ui`, `--lh-body`를 사용하고, 굵기는 `--fw-regular`,
`--fw-medium`, `--fw-semibold`, `--fw-bold`를 사용한다.

```css
.panelTitle {
  color: var(--fg-strong);
  font-size: var(--text-title-sm);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-heading);
}
```

`body`는 한국어 본문을 고려해 `--lh-body: 1.65`와 `--tracking-body`를 기본으로
사용한다. 버튼, 입력, 선택 상자와 textarea는 `font: inherit`으로 같은 계약을 따른다.

### 5.7 불투명 표면과 Overlay 규칙

일반 레이아웃 표면과 실제 오버레이를 구분한다.

- Topbar, Toolbar, Sidebar, Panel, Card는 불투명한 `--bg*` 표면을 사용한다.
- `--bg-overlay`와 `backdrop-filter`는 Modal, Drawer, 모바일 Sidebar 백드롭에만 사용한다.
- 일반 페이지 표면에 반투명 `color-mix(..., transparent)`를 사용하지 않는다.
- 반투명 표현이 꼭 필요하면 모든 Light/Dark 컬러 테마에서 하위 표면과 혼합된 결과를
  검증한다.

일반 레이아웃에 반투명 배경을 적용하면 페이지 전체에 불투명한 색상 막이 겹친 것처럼
보이거나 테마 고유 색상이 흐려질 수 있다. 따라서 시각적 깊이는 우선 `--bg`,
`--bg-elev-1`, `--bg-elev-2`, `--border`, `--shadow-*` 조합으로 표현한다.

### 5.8 페이지 스타일 작성 규칙

페이지 슬롯 콘텐츠는 CSS Module에서 의미 토큰을 소비한다.

```css
/* 권장 */
.card {
  background: var(--bg-elev-1);
  color: var(--fg);
  border: 1px solid var(--border);
  font-size: var(--text-body);
}

/* 비권장 */
.card {
  background: #24171B;
  color: #FFFFFF;
  font-size: 14px;
}
```

직접 색상 값은 데이터로 전달되는 사용자 지정 색상, SVG 내부 표현처럼 토큰으로
일반화할 수 없는 경우에만 허용한다. 런타임 역할 색상은 CSS 변수를 요소에 주입하고
CSS Module에서 fallback 토큰과 함께 소비한다.

```tsx
<div style={{ '--lane-color': lane.color } as CSSProperties} />
```

```css
.laneTitle {
  color: var(--lane-color, var(--primary));
}
```

`useStyleVars`는 CSS 변수 맵의 추가·변경·삭제를 특정 HTMLElement에 동기화하는
공통 훅이다. 페이지 패널의 크기, 순서, 접힘 상태는 이 훅이 아니라
`usePanelLayout`과 `PanelLayout`이 담당한다.

### 5.9 접근성 및 검증 기준

- 일반 텍스트는 배경과 최소 `4.5:1` 대비를 유지한다.
- 큰 텍스트, 아이콘, 포커스 링과 UI 경계는 최소 `3:1` 대비를 유지한다.
- `--fg-subtle`은 작은 텍스트에도 사용되므로 가장 밝은 `--bg-elev-2` 위에서 검증한다.
- 색상만으로 상태를 전달하지 않고 텍스트, 아이콘, 라벨 또는 형태를 함께 사용한다.
- 모든 변경은 Midnight, Ivory, Sage, Rose의 Light/Dark 조합에서 확인한다.
- 스타일 변경 후 React 앱의 `typecheck`와 프로덕션 `build`를 실행한다.

---

## 6. 페이지 레이아웃 동작과 확장 규칙

### 6.1 독립형 Section

Workspace, Collaborate, Subagent, History, Share, Output, Preset의 Section은
`LayoutBoard` 바깥에서 독립적으로 동작한다.

```text
Section
└── withPanelLayout
    └── PanelLayout
        └── 자체 DndContext
```

`PanelLayout`은 자체 `DndContext`와 `SortableContext`를 생성하고 다음 기능을 제공한다.

- 같은 Section 안에서 패널 순서 변경
- `horizontal` 또는 `vertical` 방향에 따른 패널 리사이즈
- `collapsible: true` 패널 접기·펼치기
- 패널 순서, 크기, 접힘 상태 localStorage 영속성
- 드래그 중 `DragOverlay`와 드롭 대상 표시

패널 드래그는 `movable !== false`일 때 활성화된다. 인접한 두 패널이 모두
`resizable !== false`이고 접혀 있지 않을 때만 해당 경계의 리사이즈 핸들이 활성화된다.

### 6.2 Dashboard Board Section

Dashboard는 모든 Section과 패널이 하나의 `LayoutBoard` 안에서 동작한다.

```text
usePanelBoard(SECTION_DEFS)
├── sectionOrder
├── panel section/order
├── reorderSections
└── swapPanels
        ↓
LayoutBoard
├── section drag
└── panel drag
        ↓
withSortableSection + withPanelLayout
```

`LayoutBoard`는 단일 `DndContext`에서 현재 드래그 ID가 Section인지 패널인지 판단해
충돌 대상을 분리한다.

- Section 드래그: Section ID만 드롭 대상으로 허용
- 패널 드래그: 패널 ID만 드롭 대상으로 허용
- 같은 Section 패널 드래그: 패널 순서 교환
- 다른 Section 패널 드래그: 두 패널의 Section 소속과 순서 교환

Board 안의 `PanelLayout`은 자체 `DndContext`를 만들지 않고 `LayoutBoard`가 제공하는
`externalDrag` 상태를 사용한다.

Dashboard에서 새 Section을 추가하려면 다음 항목을 모두 수정한다.

1. `layout-config.ts`에 `PanelLayoutDef` 추가
2. `SECTION_DEFS`에 Section 등록
3. `sections.ts`에 `withSortableSection`과 `withPanelLayout` 조합 추가
4. `dashboard-board.client.tsx`의 Section 렌더링 분기 추가
5. `dashboard-slots.tsx`의 슬롯 맵에 새 패널 콘텐츠 추가

```typescript
export const NewSection = withSortableSection(
  'new-section',
  { height: 240 },
)(
  withPanelLayout(
    'new-section',
    NEW_SECTION_DEF,
    { storageKey: 'dashboard:new-section' },
  )(NewSectionBase),
);
```

하나의 Board 안에서는 모든 Section ID와 Panel ID가 서로 겹치지 않아야 한다.
또한 현재 교차 Section 교환은 패널 자체의 크기 제약을 이동시키지 않는다.
도착 Section의 해당 위치에 정의된 `PanelDef` 제약이 교환된 패널에 적용된다.

### 6.3 레이아웃 상태 영속성

독립형 `PanelLayout`은 Section 선언에서 전달한 `storageKey`를 기준으로 상태를 저장한다.

```text
panel-layout:{storageKey}
panel-layout:{storageKey}:collapsed
```

| 저장 값 | 저장 위치 |
|---|---|
| 패널 ID, 크기, 순서 | `panel-layout:{storageKey}` |
| 접힌 패널 ID 목록 | `panel-layout:{storageKey}:collapsed` |

Dashboard의 Section 순서와 패널 소속은 별도의 Board 상태로 저장한다.

```text
collab:panel-board
```

저장된 패널 수나 ID가 현재 `PanelLayoutDef`와 일치하지 않으면 저장 상태를 사용하지 않고
정의된 기본 레이아웃으로 복구한다. 새 패널 추가나 기존 패널 제거 후 별도 마이그레이션이
없어도 잘못된 순서·크기 상태가 적용되지 않는다.

SSR/RSC hydration 시 서버는 localStorage에 접근할 수 없으므로 첫 렌더링은 항상
`PanelLayoutDef`와 `DISPLAY_DEFAULTS`를 사용한다. 저장된 패널 순서·크기·접힘 상태와
표시 환경설정은 Client Component가 마운트된 뒤 effect에서 복원한다. React state
initializer에서 localStorage를 읽어 서버 markup과 첫 client markup을 다르게 만들지
않는다.

`storageKey` 작성 규칙은 페이지와 화면 모드를 함께 드러내도록 한다.

```text
workspace:execution
workspace:focus
workspace:review
collaborate:setup:rooms
collaborate:live:discussion
preset:settings:sidebar
preset:settings:toolbar
```

중첩 Section은 부모와 다른 `storageKey`를 사용한다.

### 6.4 슬롯 추가 절차

새 슬롯은 다음 순서로 추가한다.

#### 1. `layout-config.ts`에 Panel ID 추가

```typescript
panels: [
  { id: 'room-list', defaultSize: 30, minSize: 20 },
  { id: 'room-detail', defaultSize: 45, minSize: 30 },
  { id: 'room-activity', defaultSize: 25, minSize: 18 },
]
```

#### 2. 패널 비율과 제약 검토

- `defaultSize` 합계가 `100`인가?
- 콘텐츠를 읽을 수 있는 `minSize`인가?
- 패널 순서 변경을 허용할 것인가?
- 인접 패널과 리사이즈할 수 있는가?
- 보조 정보라면 접을 수 있어야 하는가?
- `900px` 이하에서 세로로 쌓였을 때도 사용할 수 있는가?

#### 3. `index.tsx` 슬롯 맵에 콘텐츠 추가

```tsx
<RoomDirectorySection
  slots={{
    'room-list': <RoomList />,
    'room-detail': <RoomDetail />,
    'room-activity': <RoomActivity />,
  }}
/>
```

#### 4. 화면별 슬롯 맵 확인

`Record<View, Slots>` 구조를 사용하는 페이지는 새 패널을 사용하는 View의 슬롯 맵에
콘텐츠를 추가한다. 다른 View가 같은 ID를 사용하더라도 콘텐츠가 같을 필요는 없다.

#### 5. 중첩 여부 결정

추가하려는 영역 자체에 독립적인 패널 배치와 저장 상태가 필요하면 일반 콘텐츠가 아니라
별도 Section으로 선언해 부모 슬롯에 전달한다.

### 6.5 슬롯 변경과 제거

슬롯 제거 시 `layout-config.ts`의 PanelDef와 `index.tsx`의 슬롯 콘텐츠를 함께 제거한다.

Panel ID 변경은 표시 이름 변경이 아니라 저장 상태 식별자 변경이다.

```text
room-detail → meeting-detail
```

ID가 바뀌면 기존 localStorage 상태는 현재 정의와 맞지 않아 기본 레이아웃으로 복구된다.
따라서 다음 원칙을 따른다.

- 라벨이나 설명만 바뀌면 Panel ID를 유지한다.
- 도메인 역할이 실제로 변경된 경우에만 ID를 변경한다.
- ID는 위치가 아닌 콘텐츠 역할로 명명한다.
- 배포된 Panel ID와 Section ID는 가능한 한 안정적으로 유지한다.

Section ID를 변경할 때는 `withPanelLayout`의 ID와 Board의 `SECTION_DEFS` 참조를 함께
검토한다. `storageKey`를 변경하면 이전 사용자의 크기·순서·접힘 상태는 승계되지 않는다.

### 6.6 Placeholder에서 실제 컴포넌트로 전환

`LayoutPlaceholder`는 페이지 레이아웃과 상호작용을 먼저 검증하기 위한 임시 콘텐츠다.

```text
list, document, canvas, form,
chat, board, report, timeline
```

실제 컴포넌트로 전환할 때는 슬롯 키를 유지하고 값만 교체한다.

```tsx
// 레이아웃 단계
'mission-kanban': (
  <LayoutPlaceholder
    slotId="mission-kanban"
    title="Team Mission Kanban"
    variant="board"
  />
)

// 도메인 컴포넌트 연결 후
'mission-kanban': (
  <MissionKanban missions={missions} />
)
```

실제 컴포넌트는 자신이 위치한 패널의 크기가 변경될 수 있음을 전제로 작성한다.

- 루트에 고정 폭을 두지 않는다.
- `min-width: 0`, `min-height: 0` 환경에서 동작해야 한다.
- 내부 스크롤이 필요하면 콘텐츠 영역에서 처리한다.
- 접힘 가능한 패널은 다시 펼쳐졌을 때 상태를 복구할 수 있어야 한다.

### 6.7 스타일 적용

페이지 슬롯 콘텐츠는 5장의 디자인 시스템 계약과 CSS Module을 사용한다. 패널의
drag handle, resize handle, drop target 스타일은
`apps/web/shared/workspace/panel-layout.ts`의 `PANEL_CSS`와 `PANEL_STYLES_CSS`
계약을 React `PanelLayout`이 적용한다.

`useStyleVars`는 CSS 변수 맵의 추가·변경·삭제를 특정 HTMLElement에 동기화하는
공통 훅이다. 이는 컴포넌트 스타일 변수 오버라이드용이며, 페이지 패널의 크기와 순서
영속성은 `usePanelLayout`이 담당한다.

---

## 7. 피트니스 함수 (구조 경계 검증)

```bash
# pages/*/components가 다른 페이지의 components를 직접 import 금지
grep -rn "from.*pages/" apps/web/react/src/pages --include="*.tsx" \
  | grep "components/" | grep -v "^.*pages/\([^/]*\)/.*from.*pages/\1"

# app/이 features/를 직접 import 금지 (engine.ts 경유만 허용)
grep -rn "from.*features/" apps/web/react/src/app --include="*.tsx" --include="*.ts" \
  | grep -v "engine\|index"

# components/ui/가 도메인 타입을 import 금지
grep -rn "from.*features/\|from.*services/" \
  apps/web/react/src/components/ui --include="*.tsx"

# 페이지 server 컴포넌트가 features/*/adapters를 직접 import 금지
grep -rn "from.*features/.*/adapters" \
  apps/web/react/src/pages --include="*.server.tsx"

# 페이지 CSS의 직접 색상 값 감사
rg '#[0-9A-Fa-f]{3,8}|rgba?\(' \
  apps/web/react/src/pages apps/web/react/src/ui -g '*.css'

# backdrop-filter가 실제 Backdrop 이외에 사용되는지 감사
rg 'backdrop-filter' \
  apps/web/shared/styles apps/web/react/src -g '*.css'

# 의미 기반 타이포그래피 토큰으로 교체되지 않은 직접 크기 감사
rg 'font-size:\s*[0-9]' \
  apps/web/react/src apps/web/shared/styles -g '*.css'
```

스타일 관련 명령은 모든 일치 항목을 실패로 처리하는 금지 규칙이 아니라 예외의 필요성을
검토하는 감사 규칙이다. 사용자 색상, SVG 데이터 URI, 9px 이하의 특수 배지처럼 토큰화
이점이 적은 표현은 근거가 명확하면 유지할 수 있다.

---

## 8. 구현 로드맵

### Phase 1 — 페이지 패널 레이아웃 계약과 Section 패턴 (완료)

```
구현:
  apps/web/shared/workspace/panel-layout.ts
    PanelLayoutDef, PanelDef, PanelState, SlotConstraint

  apps/web/react/src/layouts/PanelLayout.tsx
    패널 drag, resize, collapse, 독립 DndContext

  apps/web/react/src/features/layout/
    withPanelLayout.tsx
    withSortableSection.tsx
    LayoutBoard.tsx
    usePanelLayout.ts
    usePanelBoard.ts

  apps/web/react/src/pages/*/
    layout-config.ts
    sections.ts
    index.tsx의 Slots 연결
```

### Phase 2 — 디자인 시스템과 컬러 테마 계약 (완료)

```
구현:
  apps/web/shared/styles/design-system.css
    컬러, 타이포그래피, 간격, 반경, 그림자, 모션 토큰
    Pretendard 우선 fallback과 의미 기반 type role
    Light base와 Dark fallback

  apps/web/shared/styles/themes.css
    Midnight, Ivory, Sage, Rose의 Light/Dark 팔레트
    다크 모드 공통 흰색 텍스트와 색상 기반 표면

  apps/web/shared/styles/component-vars.css
    Sidebar, Topbar, PanelLayout, z-index 치수 변수

  apps/web/shared/styles/kit.css
  apps/web/shared/styles/app.css
    공통 구조와 앱 컴포넌트가 의미 토큰을 소비

검증:
  일반 레이아웃의 반투명 표면 제거
  Overlay와 backdrop-filter를 실제 Backdrop으로 제한
  다크 테마 텍스트 대비와 React typecheck/build 확인
```

### Phase 3 — Shell 디렉터리 재구성

```
이동 (기능 변경 없음):
  src/App.tsx              → src/app/App.tsx
  src/router.ts            → src/app/router.ts
  src/layouts/*            → src/app/layouts/*
  src/components/shell/*   → src/app/chrome/*

수정:
  import 경로 업데이트
  vite.config.ts alias 추가: @app → ./src/app
```

### Phase 4 — useLayoutState + AppFrame 리사이즈 핸들

```
신규:
  src/hooks/useLayoutState.ts     SlotState localStorage 영속성 + CSS 변수 동기화
  src/hooks/useResizeHandle.ts    pointer 이벤트 기반 리사이즈
  
수정:
  src/app/layouts/AppFrame.tsx  sidebar·agentPanel 경계에 ResizeHandle 삽입
  src/app/App.tsx               useLayoutState로 appFrame 슬롯 상태 관리
```

### Phase 5 — 페이지 구조 확장 (RSC-ready)

```
현재 완료:
  layout-config.ts 페이지 패널 계약
  sections.ts      Section 이름과 레이아웃 HOC 조합

각 pages/*/ 내부에 향후 추가:
  components/     페이지 로컬 서버·클라이언트 컴포넌트 (*.server.tsx, *.client.tsx)
  hooks/          페이지 로컬 클라이언트 훅
  
현재 index.tsx를 서버·클라이언트 관심사가 분리된 구조로 리팩터 (파일은 유지)
```

### Phase 6 — Vite RSC 전환 (AD-12 실행 조건 충족 시)

```
현재 Dashboard에 적용:
  React 19 + @vitejs/plugin-rsc
  /dashboard.rsc endpoint
  pages/dashboard/page.server.tsx
  withRscPayload + withRscSlotBoundary
  @collab/service-workspace/client

다른 pages/*/로 확대:
  page.server.tsx             서버 데이터 조합
  *.server.tsx                독립 async 슬롯
  index.tsx                   withRscPayload로 payload 소비
```

---

## 9. 아키텍처 결정 목록

| # | 결정 | 내용 | 상태 |
|---|---|---|---|
| WD-1 | 페이지 = 마이크로서비스 경계 | `pages/*/`가 어느 도메인 서비스를 조합할지 결정하는 단위. `features/`는 UI 레이어 밖에서 관리 | ✅ 확정 |
| WD-2 | Shell 분리 | `app/`은 클라이언트 전용. 라우팅·레이아웃·크롬만 담당. 도메인 데이터 페치 금지 | ✅ 확정 |
| WD-3 | 페이지 패널 계약 위치 | `apps/web/shared/workspace/panel-layout.ts`에 `PanelLayoutDef`, `PanelDef`, `PanelState`, `SlotConstraint` 정의 | ✅ 구현 |
| WD-4 | 페이지 패널 상호작용 | `PanelLayout` + `usePanelLayout`이 @dnd-kit 순서 변경, pointer resize, collapse를 담당 | ✅ 구현 |
| WD-5 | 페이지 레이아웃 상태 영속성 | `usePanelLayout`이 패널 순서·크기, `PanelLayout`이 접힘 상태, `usePanelBoard`가 Dashboard Board 상태를 localStorage에 저장 | ✅ 구현 |
| WD-6 | 컴포넌트 파일 규칙 | `*.server.tsx` = RSC, `*.client.tsx` = CSC ('use client'), `*.tsx` = 순수 렌더링 | ✅ 확정 |
| WD-7 | 현재 SPA 구조 유지 | Phase 5까지는 기존 React.lazy + Suspense SPA. 구조만 RSC-ready 형태로 준비 | ✅ 확정 |
| WD-8 | 페이지 레이아웃 3파일 패턴 | `layout-config.ts`는 계약, `sections.ts`는 HOC 조합, `index.tsx`는 상태와 Slots 연결을 담당 | ✅ 구현 |
| WD-9 | Section 명명 | 패널 수나 위치가 아니라 `Execution`, `Review`, `RoomDirectory`처럼 화면 목적을 표현 | ✅ 확정 |
| WD-10 | 슬롯 확장 방식 | Panel ID와 Slot key를 일치시키고, 화면별 `Record<View, Slots>` 및 중첩 Section으로 변형을 구성 | ✅ 구현 |
| WD-11 | 디자인 토큰 단일 소유권 | 기반 색상, 타이포그래피, 간격, 반경, 그림자, 모션 토큰은 `design-system.css`에서만 정의 | ✅ 구현 |
| WD-12 | 컬러 팔레트 소유권 | Midnight, Ivory, Sage, Rose의 Light/Dark 최종 색상 값은 `themes.css`에서만 정의 | ✅ 구현 |
| WD-13 | 페이지 스타일 토큰 소비 | 페이지 CSS Module은 직접 팔레트를 만들지 않고 의미 기반 CSS 변수를 소비 | ✅ 확정 |
| WD-14 | 다크 테마 색상 원칙 | 공통 흰색 텍스트 계층을 사용하고 Ivory, Sage, Rose는 검정 기반이 아닌 chromatic surface를 사용 | ✅ 구현 |
| WD-15 | Overlay 사용 범위 | `--bg-overlay`와 `backdrop-filter`는 Modal, Drawer, 모바일 Sidebar Backdrop에만 사용 | ✅ 구현 |
| WD-16 | 의미 기반 타이포그래피 | 컴포넌트는 원시 px보다 `--text-*`, `--lh-*`, `--fw-*` 역할 토큰을 우선 사용 | ✅ 구현 |
| WD-17 | UI inbound 계약 | `features/*/adapters/inbound/ui`는 React 비의존 action/state 계약만 소유하고 실제 React 구현은 `apps/web/react`가 소유 | ✅ 구현 |
| WD-18 | Runtime service 조회 계약 | DTO와 transport client는 `services/{service}`가 소유하고 Web RSC는 공개 client 진입점만 소비 | ✅ 구현 |
| WD-19 | RSC 슬롯 장애 격리 | 페이지 payload는 `withRscPayload`, async 슬롯은 `withRscSlotBoundary`로 loading/error를 국소화 | ✅ 구현 |
| WD-20 | Workspace 실행 모듈 | port 3002의 활성 실행 모듈은 `apps/services/workspace-api`; `apps/services/goal`은 비활성 레거시 | ✅ 확정 |
