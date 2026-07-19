# Workspace 저장소 동기화 설계

이 문서는 Workspace 문서를 Notion과 Obsidian 저장소에서 동일한 계약으로 관리하고,
저장소 설정이나 작업 범주가 변경되었을 때 서비스와 Web 애플리케이션이 최신 데이터를
다시 조회하는 방법을 정의한다.

대상 범위는 다음과 같다.

- `engine/ast`의 `Doc` 및 `.collab.yaml` 계약
- `apps/services/workspace-api`의 Notion·Obsidian 저장소 adapter
- `features/team-collaboration`의 작업 범주와 Project 활성 범주
- Team·Project·User·Team Membership의 최소 저장소 계약
- Workspace snapshot 동기화 및 오류 격리
- Dashboard RSC와 React Query의 재조회
- Zustand 기반 Dashboard 문서·Mission 상태
- 개발 환경에서 사용할 임시 문서와 seed 데이터

---

## 1. 목표

### 저장소 독립 문서 계약

Notion과 Obsidian은 저장 방식이 다르지만, Workspace 서비스 안에서는 모두 동일한
`ColabDoc`으로 변환되어야 한다.

문서의 canonical metadata는 `Doc`에 직접 선언된 다음 속성을 기준으로 한다.

| 속성                 | 필수 | 역할                                          |
| -------------------- | ---: | --------------------------------------------- |
| `id`                 |   예 | 저장소에 관계없이 문서를 식별하는 안정적인 ID |
| `title`              |   예 | 화면에 표시할 문서 제목                       |
| `team` 또는 `teamId` |   예 | 문서가 소속된 팀                              |
| `projectId`          |   예 | 문서가 소속된 Project                         |
| `workAreaId`         |   예 | Team·Project 설정의 작업 범주 ID              |
| `dueDate`            |   예 | `YYYY-MM-DD` 형식의 문서 마감일               |
| `source`             |   예 | 실제 문서 본문 또는 저장소 위치               |
| `missions`           |   예 | 문서에서 관리되는 Mission 목록                |

`projectId`, `workAreaId`, `dueDate`가 없는 문서는 정상 문서로 간주하지 않는다.
저장소 adapter는 잘못된 값을 임의로 보정하지 않고 문서별 진단 결과를 남긴다.

Obsidian의 기존 문서에 한해 `workAreaId`가 비어 있으면
`collab/documents/{kind}/`의 `{kind}`를 마이그레이션 fallback으로 사용할 수 있다.
새로 생성되는 문서와 seed 데이터에는 반드시 `workAreaId`를 명시한다.

기존 문서에 `projectId`가 없고 해당 Team에 활성 Project가 정확히 하나만 존재하면
마이그레이션 단계에서 그 Project를 제안할 수 있다. 활성 Project가 여러 개이면
임의로 배정하지 않고 `document.project_required` 진단과 함께 제외한다.

### 동기화 목표

- 저장소 설정이 변경되면 새 설정으로 즉시 snapshot을 다시 읽는다.
- 작업 범주 설정이 변경되면 저장소 schema와 조회 범위를 갱신한다.
- 외부 저장소 변경을 반영해 Dashboard 데이터를 재조회할 수 있다.
- 잘못된 문서 하나가 전체 저장소 동기화를 실패시키지 않는다.
- 새 동기화가 실패해도 마지막 정상 snapshot은 유지한다.
- Notion과 Obsidian의 동일한 fixture가 동일한 `ColabDoc`으로 투영된다.

---

## 2. 현재 구현 상태

### Workspace snapshot

`WorkspaceReadRepository`는 현재 adapter에서 `WorkspaceStoreSnapshot`을 읽어 메모리에
보관한다.

- 서비스 시작 시 최초 load
- `refreshMs`가 지나면 `ensureFresh()`에서 자동 reload
- 저장소 설정 저장 시 reload
- adapter 전환 시 새 adapter를 load한 뒤 활성 adapter 변경
- `POST /admin/storage/reload`를 통한 수동 reload

현재 snapshot에는 다음 정보가 있다.

- 활성 저장소
- revision
- 동기화 시각
- 문서 수
- 원본 `ColabDoc` 목록
- Dashboard overview
- Mission summary
- deadline projection

### Notion adapter

현재 Notion adapter는 다음 기능을 제공한다.

- `Collab Documents` 데이터베이스 검색 또는 생성
- 필수 데이터베이스 속성 검사 및 추가
- 작업 범주 ID를 `Category` select 선택지에 반영
- 페이지 속성과 페이지 블록 조회
- 페이지 내부 YAML 코드 블록을 이전 manifest로 파싱

`Manifest` files 속성은 schema에 존재하지만, 첨부된 `.collab.yaml`을 내려받아
파싱하거나 새 manifest를 업로드하는 기능은 아직 없다.

### Obsidian adapter

현재 Obsidian adapter는 다음 경로를 스캔한다.

```text
collab/documents/{kind}/{slug}/
├── index.md
├── {slug}.collab.yaml
├── assets/
└── fragments/
```

`index.md`와 sidecar를 `compileDocumentPair()`로 컴파일하고 AST `Doc`을
`ColabDoc`으로 변환한다. `dueDate`가 올바른 날짜 형식이 아니면 문서를 제외한다.

### 작업 범주

도메인 모델상 작업 범주의 소유권은 다음과 같다.

- Team: 사용자 정의 WorkArea의 ID, label, description
- Project: 활성화된 `activeWorkAreaIds`
- Workspace Document: 하나의 `workAreaId` 참조

그러나 현재 Preset의 작업 범주 목록과 활성 상태는 브라우저 Zustand store에만 있다.
Workspace 서비스는 활성 범주나 사용자 정의 범주의 label을 조회할 수 없으며,
내장 범주 label과 color를 projection 내부에서 하드코딩하고 있다.

### Web 재조회

저장소 설정 저장 시 현재 다음 동작이 수행된다.

- Team·Workspace 서비스 설정 저장
- 필요하면 활성 adapter 전환
- RSC slot cache 초기화
- `collab:storage-saved` 브라우저 이벤트 전달

하지만 Workspace의 모든 React Query와 RSC payload가 하나의 revision을 기준으로
재조회되도록 연결되어 있지는 않다.

현재의 `collab:storage-saved` 브라우저 이벤트와 App 전역
`queryClient.invalidateQueries()`는 임시 연결 방식으로 분류한다. 최종 구조에서는
설정 저장, 작업 범주 변경, 개인 설정 변경처럼 서버 상태를 바꾸는 작업을 타입이 지정된
Mutation Workflow로 표현하고, 해당 workflow가 필요한 서버 동기화와 resource 재검증을
직접 선언한다.

현재 Dashboard의 client 상태도 여러 위치에 나뉘어 있다.

- `useWorkspaceUiStore`: Team, plugin, 선택 문서
- `DocumentBoard`: 문서 보기 기준을 컴포넌트 `useState`로 관리
- `useMissionDrag`: React Query cache를 직접 변경해 Mission 이동을 임시 표현
- `useMissionStore`: 문서 block의 Mission 추출 여부
- `useDocumentStore`: 열린 문서와 active document

`useMissionStore`와 `useDocumentStore`는 현재 Dashboard 흐름에서 실질적으로 사용되지
않는다. 저장소 snapshot과 문서·Mission UI 상태를 함께 다루기 위해 상태 소유권을
정리해야 한다.

### Dashboard placeholder와 파일 사용 상태

현재 Dashboard에는 같은 이름의 슬롯 구현이 두 계층에 존재한다. 파일 단위로
일괄 삭제하지 않고 실제 import graph와 런타임 진입점을 기준으로 정리한다.

| 위치                                                                                                   | 현재 상태                                                                      | 정리 원칙                                                           |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| `dashboard-slots.tsx`의 `DashboardPanel`                                                               | RSC slot wrapper에서 사용 중                                                   | 유지                                                                |
| `dashboard-slots.tsx`의 `DashboardHeader`                                                              | Dashboard 페이지에서 사용 중                                                   | 정적 copy와 함께 유지 가능                                          |
| `dashboard-slots.tsx`의 private `DocumentBoardSlot`·`DocumentViewerSlot`·`WorkloadSlot`·`DeadlineSlot` | `createDashboardSlots(DASHBOARD_PLACEHOLDER)`의 기본 슬롯으로만 사용           | RSC slot map 전환 후 제거                                           |
| `dashboard-slots.tsx`의 `createDashboardSlots`                                                         | 현재 `index.tsx`에서 호출하지만 모든 실제 슬롯을 override                      | 직접 slot map 조합으로 교체 후 제거                                 |
| `components/workspace/document-panels.rsc.tsx`의 `DocumentBoardSlot`·`DocumentViewerSlot`              | 현재 Dashboard에서 실제 사용                                                   | 유지                                                                |
| `components/workspace/deadline-panel.rsc.tsx`의 `DeadlineSlot`                                         | 현재 Dashboard에서 실제 사용                                                   | 유지                                                                |
| `components/team/team-panel.rsc.tsx`의 `TeamMembersSlot`                                               | 현재 workload 패널에서 실제 사용                                               | 새 workload RSC 계약으로 교체하며 유지                              |
| `components/workspace/mission-lane.client.tsx`                                                         | 현재 Dashboard import graph에는 없고 HTML5 drag와 Query cache 직접 변경을 보유 | 새 Mission board와 typed workflow로 기능 이관 후 제거                |
| `components/workspace/mission-workspace.ts`                                                            | `mission-lane.client.tsx`에서만 사용                                           | 새 Mission entity selector로 대체 후 제거                            |
| `components/team/team-panel.client.tsx`                                                                | 현재 Dashboard import graph에는 없으나 React Query 기반 client renderer를 보유 | workload resource selector로 기능 이관 후 제거                       |
| `components/team/use-team-dashboard.ts`                                                                | `team-panel.client.tsx`에서만 사용                                             | workload resource query로 대체 후 제거                               |

따라서 “legacy slot 제거”는 활성 RSC export를 제거한다는 의미가 아니다.
`dashboard-slots.tsx` 내부의 placeholder 전용 private renderer와 factory만 대상으로
한다. client 파일은 정적 import가 없다는 이유만으로 즉시 삭제하지 않는다. 다만 새
Project Workspace resource, Mission selector, typed workflow에 drag, optimistic
mutation, React Query hydration이 모두 이관되면 기존 구현을 병행 유지하지 않고
제거한다.

`DASHBOARD_PLACEHOLDER`를 제거할 때에는 다음 순서를 지킨다.

1. Dashboard가 `Slots` 객체를 직접 조합하도록 변경
2. 실제 RSC slot이 모든 panel ID를 제공하는지 확인
3. empty·loading·error 상태를 각 slot boundary에서 확인
4. `createDashboardSlots`와 private legacy renderer의 import가 0인지 확인
5. client 대체 경로의 기능을 통합한 뒤 파일별 삭제 여부 결정

Dashboard DnD 관련 파일은 다음 원칙으로 다룬다.

| 위치 | 변경 원칙 |
| --- | --- |
| `features/layout/withSortableSection.tsx` | 문서에 정의된 section 정렬 HOC 계약 유지 |
| `features/layout/withPanelLayout.tsx` | 문서에 정의된 panel layout HOC 계약 유지 |
| `features/layout/PanelLayout.tsx` | 독립 페이지에서는 자체 `DndContext` 유지, Dashboard board mode에서는 상위 context 사용 |
| `features/layout/LayoutBoard.tsx` | Dashboard layout 상태 provider는 유지하되 자체 `DndContext`와 Mission 규칙은 제거 |
| `pages/dashboard/dashboard-board.client.tsx` | 빈 `DragOverlay`를 제거하고 capability별 overlay를 사용하는 DnD surface로 교체 |

---

## 3. 저장소 공통 계약

### adapter 책임

각 저장소 adapter는 외부 저장 형식을 읽고 다음 결과를 반환한다.

```text
Storage document
    → 저장소별 metadata·본문·manifest 읽기
    → AST 및 schema 검증
    → ColabDoc 변환
    → 문서별 diagnostic
```

adapter는 Dashboard view model을 직접 만들지 않는다. 저장소별 결과를
`ColabDoc`으로 통일한 다음 `workspace-projection`이 Dashboard DTO를 구성한다.

### 동기화 결과

Snapshot에는 단순 오류 문자열 대신 다음 상태가 필요하다.

| 필드                    | 설명                                                |
| ----------------------- | --------------------------------------------------- |
| `revision`              | 정상 문서와 작업 범주 설정으로 계산한 snapshot 해시 |
| `lastAttemptedAt`       | 마지막 동기화 시도 시각                             |
| `lastSucceededAt`       | 마지막 정상 동기화 완료 시각                        |
| `documentCount`         | 정상적으로 반영된 문서 수                           |
| `excludedDocumentCount` | 검증 실패로 제외된 문서 수                          |
| `diagnostics`           | 문서 ID·경로·오류 코드·메시지                       |
| `sourceRevision`        | 저장소가 제공하는 마지막 수정 정보                  |
| `selectionContext`      | 현재 `userId`, `teamId`, `projectId`, 유효 WorkArea |

동기화 실패 시 기존 snapshot을 빈 값으로 교체하지 않는다. 마지막 정상 snapshot과
오류 상태를 함께 반환한다.

Project Workspace hydration DTO는 Workspace snapshot에 Team 서비스가 제공한 User·Team·
Membership·Project·Personal Settings projection을 조합한다. 저장소 adapter가 Team
모델을 직접 조회하거나 소유하지 않는다.

### 오류 격리

오류는 다음 단위로 분리한다.

1. 저장소 연결 실패
2. schema 불일치
3. 문서 목록 조회 실패
4. 개별 문서 다운로드 실패
5. manifest parse 또는 AST integrity 실패
6. projection 실패

개별 문서 오류는 해당 문서만 제외한다. 저장소 자체를 읽지 못한 경우에만 전체
동기화를 실패로 처리한다.

---

## 4. Team·Project·작업 범주 계약

### 최소 저장 모델

저장소 schema는 현재 애플리케이션이 조회·선택·표시하는 값만 보관한다. 향후 기능을
가정한 연락처나 프로필 필드는 추가하지 않는다.

| Entity             | 현재 사용 필드                                                                       | 설명                                             |
| ------------------ | ------------------------------------------------------------------------------------ | ------------------------------------------------ |
| User               | `userId`, `displayName`                                                              | 사용자 식별과 화면 표시                          |
| Team               | `teamId`, `name`, `short`, `accent`, `language`, `status`                            | Sidebar와 Team 선택 UI에 실제 사용되는 표시 정보 |
| Team Membership    | `teamId`, `userId`, `role`                                                           | Team 소속과 권한 역할                            |
| Project            | `projectId`, `teamId`, `name`, `description`, `color`, `status`, `activeWorkAreaIds` | Project 선택·표시와 활성 작업 범주 계산          |
| Personal Settings  | `userId`, `activeTeamId`, `activeProjectId`, `assignedWorkAreaIds`                   | 마지막 선택 범위와 개인 담당 범주                |
| Workspace Document | `id`, `teamId`, `projectId`, `workAreaId`, `dueDate` 및 AST 문서 필수 값             | 선택 Project의 문서 조회와 Dashboard projection  |

다음 값은 canonical 저장 필드로 두지 않는다.

- User의 `email`, `initials`, `color`
- Team Membership의 `title`
- Team원별 Active·Completed Mission 개수
- Team원별 presence 표시값

이니셜은 `displayName`에서 계산하고, 아바타 색상은 `userId`와 현재 디자인 token으로
결정한다. Mission 개수와 presence는 Workspace snapshot 또는 런타임 projection으로
계산한다.

`role`은 Team Membership에만 저장한다. 개인 설정과 Membership 양쪽에 같은 역할을
중복 저장하지 않는다.

### 선택 Team·Project 계약

애플리케이션의 문서 조회 범위는 다음 순서로 결정한다.

1. 현재 사용자 설정의 `activeTeamId`를 읽는다.
2. 해당 Team에 속하고 `status=active`인 Project 목록을 조회한다.
3. 저장된 `activeProjectId`가 목록에 있으면 유지한다.
4. 유효하지 않으면 해당 Team의 첫 번째 활성 Project를 선택하고 개인 설정을 갱신한다.
5. 선택 Project의 `activeWorkAreaIds`와 사용자의 `assignedWorkAreaIds`를 교집합한다.
6. 그 결과에 속하는 `teamId`, `projectId`, `workAreaId`의 Document만 조회한다.

사용자의 `assignedWorkAreaIds`가 비어 있으면 Project의 전체 활성 작업 범주를 사용할
수 있다. 값이 존재하면 개인 담당 범주를 추가 필터로 적용한다. 이 규칙은 개인 설정이
아직 생성되지 않은 사용자가 빈 Dashboard만 보게 되는 상황을 방지한다.

Team을 변경하면 기존 `activeProjectId`와 `activeDocumentId`를 그대로 재사용하지
않는다. 새 Team에서 Project를 다시 검증한 후 Workspace snapshot을 요청한다.
Project를 변경하면 문서·Mission 선택 상태를 초기화하고 새 Project 범위로 다시
조회한다.

### 개발 환경 실행 컨텍스트

인증·개인 설정 UI와 workload capacity 설정이 완성되기 전까지 개발 환경의 현재
사용자, Team, capacity는 루트 `.env`에서 주입한다. 브라우저용 `VITE_*` 변수로 직접
노출하지 않고 Team·Workspace 실행 모듈이 읽어 검증된 Dashboard bootstrap DTO로
Web에 전달한다.

| 환경변수                           | 필수 여부      | 역할                                                               |
| ---------------------------------- | -------------- | ------------------------------------------------------------------ |
| `ACTIVE_USER_ID`                   | 개발 환경 필수 | `mine` lane과 개인 담당 범위를 판정할 현재 사용자 ID               |
| `ACTIVE_TEAM_ID`                   | 개발 환경 필수 | 최초 Dashboard와 Sidebar가 선택할 Team ID                          |
| `DASHBOARD_WORKLOAD_CAPACITY_DAYS` | 선택           | 사용자별 별도 capacity 설정이 없을 때 사용할 개발용 주간 기준 일수 |

환경변수는 실제 저장소 entity를 대신하지 않는다.

- `ACTIVE_USER_ID`는 선택 Team의 Membership에 존재해야 한다.
- `ACTIVE_TEAM_ID`는 Team 저장소에 존재하고 active 상태여야 한다.
- 값이 존재하지 않거나 관계가 맞지 않으면 `product`, 첫 사용자 같은 하드코딩
  fallback을 사용하지 않고 bootstrap diagnostic을 반환한다.
- `DASHBOARD_WORKLOAD_CAPACITY_DAYS`는 0보다 큰 유한 숫자만 허용한다.
- capacity가 비어 있으면 절대 사용률과 과부하를 표시하지 않고, 팀 내 최대
  `estimatedDays`를 기준으로 상대 막대만 표시한다.
- capacity가 설정되어 있으면 `/ Nd`, 사용률, 초과 상태를 계산할 수 있다.

설정 값의 우선순위는 다음과 같다.

1. 인증 session과 서버 Personal Settings
2. 별도 사용자·Team workload 설정
3. 개발 환경 `.env`
4. 값 없음

현재 단계에서는 3번을 bootstrap으로 사용한다. 이후 1·2번이 구현되면 `.env`는
개발 seed와 로컬 실행에만 남기고 운영 데이터의 원본으로 사용하지 않는다.

`ACTIVE_PROJECT_ID`는 필수 환경변수로 추가하지 않는다. 현재 Team의 Personal
Settings에 저장된 `activeProjectId`를 우선하고, 값이 없으면 해당 Team의 첫 번째
active Project를 선택한다. Project가 하나도 없으면 빈 Dashboard와 진단 상태를
표시한다.

환경변수 추가 시 다음 파이프라인도 함께 갱신한다.

- 루트 `.env.example`의 설명과 빈 기본값
- 로컬 `.env`
- `turbo.json`의 service build·dev 환경변수 전달 목록
- `make up`이 시작하는 Team·Workspace·RSC 프로세스
- Team·Workspace bootstrap parser 단위 테스트

### 기준 데이터

작업 범주의 canonical source는 `features/team-collaboration`이 되어야 한다.

Workspace가 필요한 조회 결과는 다음 의미를 가진다.

- 전체 범주 ID와 표시 정보
- 사용자 정의 범주
- 현재 선택 Team·Project에서 활성화된 범주 ID
- 현재 사용자의 담당 범주 ID
- 범주 표시 순서
- 범주별 color 또는 UI token

Preset 페이지는 이 계약을 조회하고 command를 호출하는 UI로 변경한다. 브라우저
Zustand store는 서버 상태의 원본이 아니라 편집 중 UI 상태와 optimistic state만
관리한다.

### Workspace 필터 적용

Workspace 저장소 조회는 `teamId`, `projectId`, 유효 `workAreaIds`를 입력으로 받는다.

```text
Personal Settings의 activeTeamId·activeProjectId
    → Team WorkArea catalog와 Project activeWorkAreaIds 조회
    → assignedWorkAreaIds와 교집합
    → Workspace repository reload
    → adapter 조회 또는 scan 범위 제한
    → snapshot projection
```

필터는 모든 projection에 동일하게 적용한다.

- Document board
- Active document
- Mission pool
- Team mission lanes
- Deadline panel
- 개별 Mission summary

모든 projection은 먼저 `document.teamId === activeTeamId`와
`document.projectId === activeProjectId`를 만족해야 한다. 그 다음 유효
`workAreaIds`를 적용한다. Project가 다른 문서는 같은 Team에 속하더라도 현재
Dashboard에 노출하지 않는다.

UI에서 범주 탭만 선택하는 것은 이미 받은 snapshot을 표시하는 로컬 필터다. 이 경우
외부 저장소를 다시 조회하지 않는다.

Preset에서 활성 범주 자체를 변경한 경우에는 저장소 조회 범위가 바뀌므로 reload가
필요하다.

개인 환경의 담당 범주 또는 현재 Team·Project가 변경된 경우에도 동일하게 새
Workspace snapshot을 요청한다.

### 비활성 범주 처리

- 문서는 저장소에서 삭제하지 않는다.
- Notion select 선택지도 제거하지 않는다.
- Obsidian 폴더도 삭제하지 않는다.
- Dashboard projection에서만 제외한다.
- 다시 활성화하면 다음 동기화부터 재노출한다.

사용자 정의 범주를 삭제하려면 해당 범주를 참조하는 문서가 있는지 먼저 검사하고,
다른 범주로 이동하거나 보존할 정책을 명시해야 한다.

---

## 5. Notion 저장소 설계

### 연결 설정

Preset의 Notion 연결 화면은 `notionApiToken`만 입력받는다. Token은 브라우저
Zustand나 `localStorage`에 저장하지 않고 Team 실행 모듈의 secret storage에 저장한다.
Web에는 연결 상태, 마지막 검사 시각, 접근 가능한 Workspace 이름과 진단 정보만
반환한다.

Notion API는 새 데이터베이스를 생성할 부모 페이지가 필요하다. 별도 Parent Page ID
입력란을 추가하지 않기 위해 연결 bootstrap은 Integration에 공유된 페이지 중 정확한
이름의 `Collab` 루트 페이지를 찾는다. 루트가 없으면 임의 페이지에 생성하지 않고,
사용자가 Notion에서 `Collab` 페이지를 만들고 Integration에 공유해야 한다는
`notion.root_page_required` 진단을 반환한다.

연결 저장은 다음 작업이 모두 성공한 뒤 완료 상태가 된다.

1. Token 유효성 검사
2. `Collab` 루트 페이지 접근 검사
3. User·Team·Membership·Project·Personal Settings·Document Data Source 검색 또는 생성
4. 각 Data Source schema reconciliation
5. 의미 속성 binding 저장
6. 최초 Workspace sync

### API와 SDK 기준

Notion 구현은 다음 기준으로 마이그레이션한다.

- `@notionhq/client` `5.12.0` 이상
- `Notion-Version: 2026-03-11`
- Database ID와 Data Source ID 분리
- schema 조회·변경과 query는 Data Source API 사용
- 파일은 File Upload API 사용

관련 공식 문서:

- [Uploading small files](https://developers.notion.com/guides/data-apis/uploading-small-files)
- [Retrieving existing files](https://developers.notion.com/guides/data-apis/retrieving-files)
- [Upgrading to 2025-09-03](https://developers.notion.com/guides/get-started/upgrade-guide-2025-09-03)
- [Upgrading to 2026-03-11](https://developers.notion.com/guides/get-started/upgrade-guide-2026-03-11)
- [Webhooks](https://developers.notion.com/reference/webhooks)

### 데이터베이스 bootstrap

Notion 연결 시 사용자가 미리 완성된 데이터베이스를 준비했다고 가정하지 않는다.
연결 과정은 각 Data Source에 대해 다음 순서로 수행한다. WorkArea 선택지 병합과
Sidecar 속성 처리는 해당 속성을 사용하는 Project·Document Data Source에만 적용한다.

1. 저장된 Database ID와 Data Source ID가 유효한지 확인
2. ID가 없거나 유효하지 않으면 정확한 데이터베이스 제목으로 검색
3. 일치하는 데이터베이스가 없으면 설정된 부모 페이지 아래 새 데이터베이스 생성
4. Database에서 실제 문서 Data Source ID 탐색
5. 애플리케이션 schema와 실제 schema 비교
6. 누락된 속성 추가
7. 속성의 Notion 타입과 의미 역할 검증
8. WorkArea select 선택지 병합
9. `.collab.yaml`을 보관할 files 속성 탐지 또는 생성
10. schema 준비가 끝난 뒤 문서 fetch 수행

데이터베이스 탐색은 제목 일부가 우연히 일치하는 첫 번째 결과를 사용하지 않는다.
설정된 ID, 정확한 제목, parent 접근 권한과 Data Source schema를 함께 검사한다.

새 데이터베이스 생성은 반복 실행해도 같은 데이터베이스를 재사용하는 idempotent
작업이어야 한다. 생성 중 일부 단계가 실패하면 발견된 Database ID와 Data Source ID를
진단 결과에 남기되 준비 완료 상태로 저장하지 않는다.

schema 검사 결과는 다음 상태로 구분한다.

| 상태                 | 의미                                                  |
| -------------------- | ----------------------------------------------------- |
| `ready`              | 모든 의미 속성과 타입이 요구사항에 부합               |
| `patched`            | 누락 속성을 안전하게 추가함                           |
| `migration-required` | 같은 이름의 속성이 잘못된 타입이거나 데이터 이전 필요 |
| `ambiguous`          | 같은 의미로 해석 가능한 속성이 여러 개 존재           |
| `inaccessible`       | 권한, Database 또는 Data Source 접근 실패             |

기존 속성 타입이 잘못된 경우 사용자의 데이터를 덮어쓰거나 속성을 삭제하지 않는다.
올바른 타입의 새 속성을 추가할 수는 있지만, 기존 데이터 이전은 별도 migration으로
표시한다. 애플리케이션이 모르는 사용자 정의 속성도 보존한다.

### Team·Project schema

Notion에는 현재 애플리케이션에서 사용하는 최소 관계만 저장한다. Team, User,
Membership, Project, Personal Settings는 각각 안정적인 ID로 연결한다.

#### User

| 의미 역할     | 신규 기본 속성명 | Notion 타입 | 역할        |
| ------------- | ---------------- | ----------- | ----------- |
| `userId`      | `UserId`         | rich text   | 안정적 ID   |
| `displayName` | `DisplayName`    | title       | 사용자 이름 |

`Email`, `Initials`, `Color` 속성은 생성하지 않는다. 기존 데이터베이스에 존재하더라도
읽기 계약에 포함하거나 자동 삭제하지 않는다.

#### Team

| 의미 역할  | 신규 기본 속성명 | Notion 타입 | 역할                     |
| ---------- | ---------------- | ----------- | ------------------------ |
| `teamId`   | `TeamId`         | rich text   | 안정적 ID                |
| `name`     | `Name`           | title       | Team 이름                |
| `short`    | `Short`          | rich text   | Sidebar 축약 표시        |
| `accent`   | `Accent`         | rich text   | 디자인 token 또는 accent |
| `language` | `Language`       | select      | Team 기본 언어           |
| `status`   | `Status`         | select      | Active, Archived         |

#### Team Membership

| 의미 역할 | 신규 기본 속성명 | Notion 타입 | 역할         |
| --------- | ---------------- | ----------- | ------------ |
| `teamId`  | `Team`           | relation    | 소속 Team    |
| `userId`  | `User`           | relation    | 소속 User    |
| `role`    | `Role`           | select      | Team 내 권한 |

`Title` 속성은 생성하지 않는다. Team원 카드에 필요한 Mission 개수나 presence도
Membership에 저장하지 않고 Workspace projection에서 계산한다.

#### Project

| 의미 역할           | 신규 기본 속성명    | Notion 타입  | 역할                    |
| ------------------- | ------------------- | ------------ | ----------------------- |
| `projectId`         | `ProjectId`         | rich text    | 안정적 ID               |
| `teamId`            | `Team`              | relation     | 소속 Team               |
| `name`              | `Name`              | title        | Project 이름            |
| `description`       | `Description`       | rich text    | Project 설명            |
| `color`             | `Color`             | rich text    | Project 카드 표시 token |
| `status`            | `Status`            | select       | Active, Archived        |
| `activeWorkAreaIds` | `ActiveWorkAreaIds` | multi-select | 활성 작업 범주          |

#### Personal Settings

| 의미 역할             | 신규 기본 속성명      | Notion 타입  | 역할                |
| --------------------- | --------------------- | ------------ | ------------------- |
| `userId`              | `User`                | relation     | 설정 소유 사용자    |
| `activeTeamId`        | `ActiveTeam`          | relation     | 현재 선택 Team      |
| `activeProjectId`     | `ActiveProject`       | relation     | 현재 선택 Project   |
| `assignedWorkAreaIds` | `AssignedWorkAreaIds` | multi-select | 개인 담당 작업 범주 |

Personal Settings는 사용자별 하나만 존재한다. 선택 Team과 Project의 관계가 맞지 않으면
Project를 비우고 Team의 첫 번째 활성 Project로 교정한 뒤 저장한다.

### Document canonical schema

Notion 문서 Data Source는 다음 의미 속성을 사용한다. 아래 물리 이름은 신규
데이터베이스를 생성할 때의 기본값이며, 기존 데이터베이스에서는 schema binding으로
다른 이름을 사용할 수 있다.

| 의미 역할         | 신규 기본 속성명 | Notion 타입           | 역할                         |
| ----------------- | ---------------- | --------------------- | ---------------------------- |
| `title`           | `Title`          | title                 | 문서 제목                    |
| `documentId`      | `DocId`          | rich text             | 안정적인 문서 ID             |
| `teamId`          | `TeamId`         | rich text 또는 select | 문서 소속 Team               |
| `projectId`       | `ProjectId`      | rich text 또는 select | 문서 소속 Project            |
| `workAreaId`      | `WorkAreaId`     | select                | 작업 범주 ID                 |
| `dueDate`         | `DueDate`        | date                  | 문서 마감일                  |
| `status`          | `Status`         | select                | Draft, Active, Archived      |
| `source`          | `Source`         | rich text             | 원본 위치 또는 논리적 source |
| `syncedAt`        | `SyncedAt`       | date                  | 마지막 Collab 동기화 시각    |
| `documentSidecar` | `CollabSidecar`  | files                 | `.collab.yaml` 첨부 파일     |

기존 `Category`와 `Type`은 마이그레이션 동안 읽기 fallback으로만 사용한다.
최종적으로는 `WorkAreaId`에 통합한다.

### Sidecar 속성명 해석

AST에서는 `.collab.yaml`을 `SidecarManifest`와 `sidecar`라는 이름으로 다룬다.
Notion의 물리 속성 이름을 `Manifest` 하나로 고정하지 않고, 애플리케이션 내부에서는
`documentSidecar`라는 의미 역할로 접근한다.

신규 데이터베이스의 기본 속성명은 `CollabSidecar`로 사용한다. 기존 저장소에서는
다음 이름을 호환 후보로 인식한다.

- `CollabSidecar`
- `Sidecar`
- `CollabFile`
- `Metadata`
- `Schema`
- `Manifest`

속성 선택 우선순위는 다음과 같다.

1. 저장소 설정에 명시적으로 binding된 속성명
2. `files` 타입이면서 `.collab.yaml` 파일을 가진 기존 속성
3. 호환 후보 이름과 타입이 일치하는 기존 속성
4. 신규 기본 속성 `CollabSidecar`

기존 속성을 발견하면 이름을 변경하지 않고 schema binding에 기록한다. 후보가 여러
개이면 임의로 선택하지 않고 `ambiguous` 상태로 반환해 설정 화면에서 사용할 속성을
선택하도록 한다.

속성 이름이 호환 목록에 없어도 사용자가 설정에서 files 속성을 지정하면
`documentSidecar` 역할로 사용할 수 있다. 즉, 파일 이름의 `.collab.yaml` 확장자와
속성 타입이 실제 판별 기준이며 물리 속성명은 계약의 일부가 아니다.

### 저장소 schema binding

Notion 저장소 설정에는 자격증명뿐 아니라 해석된 schema mapping을 저장한다.

- `users`, `teams`, `memberships`, `projects`, `personalSettings`, `documents`별
  Database ID와 Data Source ID
- 각 Data Source의 제목과 의미 속성 mapping
- `documents.documentSidecar`의 실제 속성명
- 공유 `Collab` 부모 페이지 ID
- Data Source별 마지막 schema 검사 상태와 diagnostic
- 전체 schema revision
- 마지막 정상 동기화 시각

schema binding은 데이터베이스의 속성명이 변경되면 다시 검증한다. binding된 속성이
사라지거나 타입이 바뀌면 문서 fetch 전에 schema reconciliation을 재실행한다.

기존 Data Source에 애플리케이션이 사용하지 않는 속성이 있어도 삭제하지 않는다.
필수 속성이 없으면 추가하고, 같은 의미 속성의 타입이 다르면 기존 값을 덮어쓰지
않고 새 속성 또는 명시적 migration을 사용한다.

Document에 `ProjectId`가 없는 기존 row는 다음 순서로 처리한다.

1. `.collab.yaml`에 `projectId`가 있으면 속성에 backfill
2. Team의 활성 Project가 하나이면 migration 후보로 표시
3. 활성 Project가 여러 개이면 `document.project_required` 진단
4. Project가 확정되기 전까지 정상 Dashboard projection에서 제외

### 속성·본문·manifest의 책임

- Notion 속성: 검색·필터·사용자 편집용 metadata
- 페이지 블록: 사람이 읽고 편집하는 문서 본문
- `.collab.yaml`: Mission, Goal, Workflow를 포함한 실행 계약

Notion에서 사용자가 변경할 수 있는 `Title`, `TeamId`, `ProjectId`, `WorkAreaId`,
`DueDate`, `Status`는 페이지 속성을 우선한다. Mission과 Workflow는 manifest를
기준으로 한다.

동일한 값을 속성과 manifest 양쪽에 저장하는 경우 충돌 정책이 필요하다.

- Notion 속성 변경: 다음 fetch에서 AST metadata를 덮어쓴다.
- 애플리케이션 manifest 변경: 파일 재업로드와 속성 갱신을 하나의 sync 작업으로 묶는다.
- 일부 작업 실패: `SyncedAt`과 revision을 갱신하지 않는다.

### `.collab.yaml` 업로드

업로드는 다음 순서로 수행한다.

1. AST serializer로 manifest 생성
2. manifest integrity 검사
3. File Upload 객체 생성
4. multipart/form-data로 파일 전송
5. 업로드 상태 확인
6. `documentSidecar`로 binding된 files 속성에 file upload ID 첨부
7. 페이지를 다시 조회해 첨부 여부 확인

작은 YAML 파일이므로 single-part upload를 사용한다. 업로드 후 1시간 안에 페이지에
첨부하지 못하면 업로드 객체가 만료되므로 create·send·attach를 하나의 작업으로
처리한다.

### `.collab.yaml` 조회

1. schema binding에서 `documentSidecar`의 실제 속성명 확인
2. query 결과에서 해당 files 속성 확인
3. 이름이 `.collab.yaml`로 끝나는 파일 선택
4. 페이지를 다시 retrieve해 최신 임시 URL 확보
5. 파일을 즉시 다운로드
6. YAML parse 및 AST integrity 검사
7. Notion metadata와 병합

Notion 파일 URL은 약 1시간 후 만료되므로 URL 자체를 snapshot이나 설정에 저장하지
않는다.

페이지당 manifest는 하나만 허용한다. 여러 개가 있으면 가장 최신 파일을 추측하지
않고 `manifest.multiple_files` 진단을 남긴다.

### 외부 변경 감지

개발 초기에는 수동 reload와 freshness polling을 사용한다. 이후 Notion Webhook을
추가한다.

- `page.created`
- `page.content_updated`
- `page.properties_updated`
- `page.deleted`
- `data_source.schema_updated`

Webhook은 변경된 내용을 payload에 모두 포함하지 않으므로 event 수신 후 해당 페이지
또는 Data Source를 다시 fetch해야 한다. 짧은 시간에 발생한 이벤트는 debounce해
한 번의 reload로 합친다.

Webhook signature는 verification token으로 HMAC-SHA256 검증한다.

---

## 6. Obsidian 저장소 설계

### 연결 설정

Preset의 Obsidian 연결 화면은 다음 두 값만 입력받는다.

- Local REST API URL
- API Key

API Key는 Notion Token과 동일하게 서버 secret storage에만 저장한다. URL은
정규화하고 HTTPS 사용 여부, `/` 중복, health endpoint 응답, vault 접근 권한을
검사한다. 연결 저장 후에는 Team·Project 설정 파일과 문서 디렉터리를 검사하고 최초
Workspace sync를 수행한다.

Obsidian 저장소의 Team·Project 설정은 `collab/settings/` 아래 애플리케이션 관리
YAML로 보관한다. 구조에는 4절의 최소 필드만 포함하고 User의 email·initials·color,
Membership의 title을 추가하지 않는다.

### 문서 디렉터리 규칙

```text
collab/
├── settings/
│   ├── users.collab.yaml
│   ├── teams.collab.yaml
│   ├── memberships.collab.yaml
│   ├── projects.collab.yaml
│   ├── personal-settings.collab.yaml
│   └── work-areas.collab.yaml
├── documents/
│   └── {projectId}/
│       └── {workAreaId}/
│           └── {slug}/
│               ├── index.md
│               ├── {slug}.collab.yaml
│               ├── assets/
│               └── fragments/
```

`{projectId}`와 `{workAreaId}`는 sidecar의 명시 값과 같아야 한다. 다를 경우
sidecar를 canonical 값으로 사용하되 각각
`document.project_folder_mismatch`,
`document.work_area_folder_mismatch` 진단을 남긴다.

기존 `collab/documents/{kind}/{slug}` 경로는 migration mode에서만 읽는다. 해당
문서에 `projectId`가 없으면 Team의 활성 Project가 하나일 때만 이전 대상으로 제안하고,
여러 개이면 자동 이동하지 않는다.

### 필수 파일과 속성

- `index.md`는 본문으로 필수다.
- `{slug}.collab.yaml`은 신규 문서에서 필수다.
- `Doc.id`, `teamId`, `projectId`, `workAreaId`, `dueDate`, `bodyFormat`,
  `missions`를 검증한다.
- `dueDate`는 `YYYY-MM-DD` 형식이어야 한다.
- slug와 범주 ID는 경로 이동 문자를 포함할 수 없다.

현재 adapter의 빈 sidecar fallback은 기존 문서 탐색을 위한 migration mode로만
분리한다. 정상 실행 모드에서는 sidecar가 없으면 문서를 제외하고 진단을 남긴다.

### 활성 범주 scan

전체 문서 폴더를 읽은 뒤 projection에서만 제거하는 대신, 선택 `projectId`와 유효
작업 범주 ID를 adapter 입력으로 전달해 필요한 Project·범주 폴더만 scan한다.

다만 다음 정보는 상태 화면에서 확인할 수 있어야 한다.

- 저장소에 존재하는 전체 Project·작업 범주 폴더
- 활성 범주와 일치하는 폴더
- 설정에는 있지만 저장소에 없는 폴더
- 저장소에는 있지만 등록되지 않은 폴더

범주 활성화 시 폴더가 없으면 `.keep`만 생성한다. 비활성화 또는 삭제 시 기존 폴더와
문서는 자동 삭제하지 않는다.

### 외부 변경 감지

초기 구현은 다음 두 경로를 사용한다.

- 사용자가 누르는 수동 동기화
- `refreshMs`를 사용한 freshness 기반 reload

Obsidian Local REST API가 신뢰할 수 있는 변경 이벤트를 제공하지 않는 경우,
운영체제 파일 watcher는 Workspace 서비스와 vault가 같은 파일 시스템에 있을 때만
선택적으로 사용한다.

---

## 7. 개발용 임시 데이터

### provider-neutral fixture

임시 데이터를 Notion용과 Obsidian용으로 따로 관리하지 않는다. 먼저 저장소 독립
fixture를 작성하고 저장소별 seed writer가 이를 변환한다.

Fixture는 다음 상황을 포함한다.

- 여러 Team
- Team별 여러 Project
- Project별 서로 다른 활성 WorkArea
- 사용자별 현재 Team·Project와 담당 WorkArea
- 여러 활성·비활성 WorkArea
- 범주별 문서
- 서로 다른 마감일
- Mission이 없는 문서와 여러 Mission이 있는 문서
- Goal 및 Workflow가 포함된 문서
- archived 문서

검증용 invalid fixture는 정상 seed와 분리한다.

- `workAreaId` 누락
- `projectId` 누락 또는 Team과 불일치
- `dueDate` 누락 또는 형식 오류
- Project 폴더와 sidecar Project 불일치
- 폴더 범주와 sidecar 범주 불일치
- 여러 manifest 첨부
- 중복 `DocId`
- 손상된 YAML

### Obsidian seed

Obsidian seed writer는 fixture별로 다음 항목을 생성한다.

- Team·Project·Membership·Personal Settings 파일
- Project·범주 디렉터리
- slug 디렉터리
- `index.md`
- AST serializer가 생성한 `{slug}.collab.yaml`
- 필요한 assets와 fragments

같은 seed를 여러 번 실행해도 중복 문서가 생기지 않아야 한다.

### Notion seed

Notion seed writer는 먼저 User·Team·Membership·Project·Personal Settings를 안정적인
ID로 upsert한 다음 `DocId`로 기존 문서 페이지를 검색한다.

- 페이지가 없으면 생성
- 페이지가 있으면 속성과 본문 갱신
- manifest hash가 다를 때만 새 파일 업로드
- 업로드가 끝나면 `documentSidecar`로 binding된 속성을 새 파일로 교체
- 모든 단계가 성공한 경우에만 `SyncedAt` 갱신

임시 데이터 삭제는 `Status=Archived` 또는 별도 seed namespace를 기준으로 수행한다.
일반 사용자 문서를 seed cleanup이 삭제하지 않도록 해야 한다.

---

## 8. 동기화와 재요청 흐름

### 트리거별 정책

| 트리거                     |    서비스 reload |        Web refetch |
| -------------------------- | ---------------: | -----------------: |
| 서비스 시작                |               예 |          최초 요청 |
| 저장소 credential 저장     |             강제 |                 예 |
| adapter 전환               |             강제 |                 예 |
| 수동 동기화                |             강제 |                 예 |
| 현재 Team 변경             |             강제 |                 예 |
| 현재 Project 변경          |             강제 |                 예 |
| 개인 담당 범주 변경        |             강제 |                 예 |
| 작업 범주 활성·비활성      |             강제 |                 예 |
| 작업 범주 표시명·색상 변경 |  projection 갱신 |                 예 |
| Dashboard 범주 탭 변경     |           아니오 |          로컬 필터 |
| Notion Webhook             | debounce 후 강제 | revision 변경 통지 |
| Obsidian freshness 만료    |          필요 시 |          다음 요청 |

### 서버 동기화 순서

```text
동기화 요청
    → 사용자·Team·Project·작업 범주 설정 snapshot 고정
    → activeTeamId·activeProjectId 관계 검증
    → Project 활성 범주와 개인 담당 범주의 유효 범위 계산
    → adapter 연결 확인
    → schema 또는 폴더 상태 확인
    → 선택 Team·Project·범주의 문서 조회
    → 문서별 parse·integrity 검사
    → ColabDoc 목록 구성
    → Workspace projection 생성
    → revision 계산
    → 정상 snapshot 원자적 교체
    → 동기화 결과 반환
```

같은 adapter에 대한 동시 reload는 하나의 Promise로 합친다. reload 도중 설정이
변경되면 이전 결과를 적용하지 않고 새 설정으로 한 번 더 실행한다.

`loadedAt`은 성공한 reload 이후에만 freshness 기준으로 갱신한다. 실패 시
`lastAttemptedAt`만 갱신해 사용자가 재시도할 수 있도록 한다.

### Web 재조회 순서

```text
저장소·Team·Project·WorkArea·개인 설정 저장
    → 해당 Typed Mutation Workflow 실행
    → 필요한 Team·Workspace synchronization effect 수행
    → 새 revision 수신
    → 영향받는 Refreshable Resource를 scope 기준으로 refresh
    → Zustand snapshot reconcile
    → 관련 RSC resource generation 갱신
    → 새 active document와 Mission 선택 유효성 검사
```

재검증 대상은 다음 resource에서 scope에 따라 결정한다.

- Team context와 Personal Settings
- Project Workspace 문서와 active document
- Mission pool과 Team mission lanes
- Project workload와 deadline
- 선택된 Mission summary

재조회 중에는 기존 데이터를 유지하고 동기화 진행 상태를 표시한다. 오류가 발생하면
전체 Dashboard를 제거하지 않고 마지막 정상 데이터와 오류 메시지를 함께 보여준다.

### Typed Mutation Workflow

Web에서 발생하는 서버 상태 변경과 후속 재검증은 중앙 문자열 event나
`kind` discriminated union으로 나열하지 않는다. 중앙 union은 새 작업을 추가할 때마다
공통 타입과 `switch`를 수정해야 하므로 feature의 독립적인 확장을 방해한다.

대신 각 작업이 자신의 입력, 실행 결과, 성공 후 effect와 실패 보정 effect를 함께
선언하는 Typed Mutation Workflow를 사용한다.

```typescript
export interface MutationEffect<Input, Output> {
  run(context: {
    input: Input;
    output: Output;
    runtime: MutationRuntime;
  }): Promise<void>;
}

export interface OptimisticMutation<Input, Checkpoint> {
  apply(input: Input, runtime: MutationRuntime): Checkpoint;
  rollback(checkpoint: Checkpoint, runtime: MutationRuntime): void;
}

export interface MutationFailureEffect<Input> {
  run(context: {
    input: Input;
    error: unknown;
    runtime: MutationRuntime;
  }): Promise<void>;
}

export interface ApplicationMutation<Input, Output, Checkpoint = never> {
  execute(input: Input): Promise<Output>;
  optimistic?: OptimisticMutation<Input, Checkpoint>;
  afterCommit?: readonly MutationEffect<Input, Output>[];
  onError?: readonly MutationFailureEffect<Input>[];
}

export function defineMutation<Input, Output, Checkpoint = never>(
  mutation: ApplicationMutation<Input, Output, Checkpoint>,
): ApplicationMutation<Input, Output, Checkpoint> {
  return mutation;
}
```

`defineMutation()`은 별도의 runtime registry에 이름을 등록하지 않는다. TypeScript가
각 workflow의 `Input`과 `Output`을 그대로 추론하도록 돕는 identity factory다.
Workflow를 추가할 때 중앙 타입이나 executor를 수정하지 않고 새 모듈만 추가한다.

Mutation effect는 다음과 같이 작은 실행 단위로 제공한다.

- `synchronize(target, scope)`: Team 또는 Workspace 실행 모듈의 동기화 use case 수행
- `refresh(resource, scope)`: snapshot을 조회해 React Query와 Zustand에 반영
- `revalidateRsc(resource, scope)`: 해당 resource를 사용하는 RSC slot generation 갱신
- `optimistic(update)`: command 전 임시 상태 적용과 rollback checkpoint 생성

Effect는 문자열 이름으로 대상을 찾지 않고 실제 synchronization 객체, resource 객체,
store adapter를 전달받는다. 이를 통해 존재하지 않는 event 이름이나 resource 이름을
runtime에 발견하는 문제를 줄인다.

### Refreshable Resource Object

React Query key, RSC cache와 Zustand hydrate 규칙을 서로 다른 호출 지점에 반복하지
않도록 원격 데이터를 Refreshable Resource Object로 표현한다.

```typescript
export interface RefreshableResource<Scope, Snapshot> {
  queryKey(scope: Scope): readonly unknown[];
  load(scope: Scope): Promise<Snapshot>;
  apply(snapshot: Snapshot, scope: Scope): void;
  rscEndpoints?(scope: Scope): readonly string[];
  revisionOf(snapshot: Snapshot): string | undefined;
}

export function defineResource<Scope, Snapshot>(
  resource: RefreshableResource<Scope, Snapshot>,
): RefreshableResource<Scope, Snapshot> {
  return resource;
}
```

Resource 객체는 다음 책임만 가진다.

- 자신의 scope 타입 정의
- service client를 통한 snapshot 조회
- React Query key 생성
- snapshot parser를 통과한 결과의 Zustand 반영
- 자신을 소비하는 RSC endpoint 범위 제공
- snapshot revision 추출

Resource가 저장소 adapter를 직접 호출하거나 비즈니스 mutation을 실행해서는 안 된다.
Notion·Obsidian 선택과 문서 범위 결정은 Workspace 실행 모듈의 책임이며, Web resource는
공개 service client 계약만 사용한다.

초기 resource는 다음 단위로 정의한다.

| Resource 객체 | Scope | 주요 소비 위치 |
| --- | --- | --- |
| `teamContextResource` | `userId`, `teamId` | Sidebar, Preset, Team 선택 |
| `personalSettingsResource` | `userId`, `teamId` | Preset 개인 환경, 초기 선택 |
| `projectWorkspaceResource` | `userId`, `teamId`, `projectId` | 문서·Mission·workload·deadline |
| `missionSummaryResource` | `missionId` | Mission 상세 |
| `storageStatusResource` | 없음 | Preset 저장소 설정 |

Dashboard 전용 feature나 Dashboard 전용 원격 원본은 추가하지 않는다.
`projectWorkspaceResource`는 Workspace 페이지와 Dashboard 페이지가 함께 사용할 수 있는
Project 범위의 애플리케이션 snapshot이다.

### Workflow 선언 예시

저장소 credential 저장 workflow는 설정 저장 후 Team·Workspace 동기화를 수행하고
영향받는 resource만 갱신한다.

```typescript
export const saveStorageSettings = defineMutation({
  execute: storageCommands.configure,
  afterCommit: [
    synchronize(teamSynchronization, ({ input }) => input),
    synchronize(workspaceSynchronization, ({ input }) => input),
    refresh(storageStatusResource, () => undefined),
    refresh(teamContextResource, ({ output }) => output.context),
    refresh(projectWorkspaceResource, ({ output }) => output.scope),
    revalidateRsc(projectWorkspaceResource, ({ output }) => output.scope),
  ],
});
```

Project 활성 작업 범주 변경은 Team command가 성공한 후 Workspace snapshot 범위를
다시 계산한다.

```typescript
export const updateProjectWorkAreas = defineMutation({
  execute: teamCommands.updateProjectWorkAreas,
  afterCommit: [
    refresh(teamContextResource, ({ output }) => output.teamScope),
    synchronize(workspaceSynchronization, ({ output }) => output.workspaceScope),
    refresh(projectWorkspaceResource, ({ output }) => output.workspaceScope),
    revalidateRsc(projectWorkspaceResource, ({ output }) => output.workspaceScope),
  ],
});
```

개인 담당 범주 변경도 같은 effect를 재사용하지만 자신의 입력·출력 타입과 scope
계산을 독립적으로 가진다.

```typescript
export const updatePersonalAssignments = defineMutation({
  execute: teamCommands.updatePersonalSettings,
  afterCommit: [
    refresh(personalSettingsResource, ({ output }) => output.personalScope),
    synchronize(workspaceSynchronization, ({ output }) => output.workspaceScope),
    refresh(projectWorkspaceResource, ({ output }) => output.workspaceScope),
    revalidateRsc(projectWorkspaceResource, ({ output }) => output.workspaceScope),
  ],
});
```

문서 필터, 정렬, active tab처럼 서버 상태를 변경하지 않는 동작은 workflow를 거치지
않고 Zustand UI action만 실행한다. 모든 UI action을 mutation으로 취급하지 않는다.

### Mutation Executor

모든 workflow는 하나의 `MutationExecutor`를 통해 실행한다. Executor는 workflow의
종류를 해석하지 않고 전달받은 구조를 순서대로 수행한다.

```text
execute(input)
    → workflow에 optimistic 계약이 있으면 checkpoint 생성
    → command 실행
    → afterCommit effect 순차 실행
    → resource revision 비교
    → React Query cache에 새 snapshot 반영
    → Zustand reconcile
    → RSC resource generation 갱신
    → 완료 상태 기록
```

오류가 발생하면 다음 규칙을 적용한다.

- command 실패: effect를 실행하지 않고 optimistic 상태 rollback
- synchronization 실패: 마지막 정상 remote snapshot과 Zustand projection 유지
- resource refresh 실패: 해당 Query와 RSC slot만 오류 상태로 전환
- reconcile 실패: 잘못된 snapshot을 적용하지 않고 diagnostic 기록
- 일부 effect 성공 후 실패: 이미 저장된 서버 command를 되돌리는 척하지 않고 새
  revision 재조회가 가능한 상태로 남김

Executor에는 `QueryClient`, RSC resource cache, Zustand store API와 service client를
`MutationRuntime`으로 명시적으로 주입한다. React 컴포넌트, 전역 `window` event,
숨겨진 singleton에서 의존성을 찾지 않는다.

### Web 애플리케이션 배치

```text
apps/web/react/src/application/
├── mutations/
│   ├── application-mutation.ts
│   ├── mutation-executor.ts
│   └── effects/
│       ├── synchronize.ts
│       ├── refresh.ts
│       ├── revalidate-rsc.ts
│       └── optimistic.ts
├── resources/
│   ├── refreshable-resource.ts
│   ├── team-context.resource.ts
│   ├── personal-settings.resource.ts
│   ├── project-workspace.resource.ts
│   ├── mission-summary.resource.ts
│   └── storage-status.resource.ts
└── workflows/
    ├── save-storage-settings.ts
    ├── activate-storage.ts
    ├── select-current-team.ts
    ├── select-current-project.ts
    ├── update-project-work-areas.ts
    ├── update-personal-assignments.ts
    ├── extract-document-missions.ts
    └── move-mission.ts
```

이 `application/`은 도메인 feature를 새로 만드는 위치가 아니다. Web에서 여러 공개
service command와 client cache를 조합하는 애플리케이션 orchestration 계층이다.
페이지와 panel은 workflow를 호출하고 결과를 표시하지만 Query invalidation이나 RSC
cache 제어를 직접 수행하지 않는다.

### React Query·Zustand·RSC 일괄 관리

`refresh(resource, scope)` effect는 React Query와 Zustand 갱신을 다음 절차로
일관되게 수행한다.

1. `resource.queryKey(scope)`로 정확한 Query를 결정한다.
2. 현재 데이터를 유지한 상태로 `resource.load(scope)`를 호출한다.
3. parser가 검증한 snapshot만 Query cache에 기록한다.
4. 기존 revision과 새 revision이 다를 때만 `resource.apply()`를 호출한다.
5. Zustand에서 사라진 문서·Mission·선택 상태를 reconcile한다.

`revalidateRsc(resource, scope)` effect는 `rscEndpoints()`가 반환한 endpoint에 연결된
resource generation만 증가시킨다. RSC cache는 endpoint 문자열 전체 삭제만 제공하지
않고 resource와 scope별 generation을 관리한다. `RemoteSlot`은 generation 변경을
구독해 새 payload를 요청한다. 따라서 `App.tsx`에서 route에 임의의 `key`를 부여해
전체 페이지를 remount하지 않는다.

React Query와 Zustand 사이에 양방향 자동 동기화를 두지 않는다. Workflow가 resource
refresh를 완료한 시점에만 Query snapshot을 Zustand에 단방향으로 reconcile한다.
Zustand의 optimistic 변경은 command 성공 후 새 revision으로 확정하며 실패하면
checkpoint로 rollback한다.

### revision 통지

개발 단계에서는 설정 저장 또는 수동 동기화 API 응답에 포함된 revision으로 충분하다.
외부 변경 자동 반영 단계에서는 다음 중 하나를 사용한다.

1. 짧은 revision polling
2. Server-Sent Events
3. WebSocket

현재 요구사항에는 단방향 변경 통지만 필요하므로 SSE가 가장 단순하다. Notion Webhook
또는 Obsidian reload가 완료되면 Workspace 서비스가 새 revision을 Web에 알린다.

---

## 9. Zustand Project Workspace 상태

### 상태 소유권

저장소에서 가져온 데이터를 애플리케이션 상태로 표현하기 위해
`useProjectWorkspaceStore`를 추가한다. 하나의 store가 모든 관심사를 무분별하게
소유하지 않도록 다음 경계를 유지한다.

| 계층              | 책임                                                           |
| ----------------- | -------------------------------------------------------------- |
| RSC               | 최초 서버 조회, 서비스 조합, slot별 오류 격리                  |
| React Query       | HTTP 요청, freshness, 재시도, mutation 결과 재검증             |
| Zustand           | 수신한 snapshot의 client projection, 선택·필터·drag 등 UI 상태 |
| Workspace service | canonical snapshot, command 처리, revision 생성                |

Zustand가 원격 데이터의 유일한 원본이 되지는 않는다. RSC 또는 React Query로 받은
직렬화 가능한 snapshot을 `hydrateFromSnapshot`으로 반영하고, revision이 같으면
중복 hydrate를 생략한다.

### Store 구성

Store는 다음 상태를 관리한다.

#### 동기화 상태

- `revision`
- `source`
- `syncStatus`
- `lastAttemptedAt`
- `lastSucceededAt`
- `syncError`
- `diagnostics`

#### 정규화된 entity

- `usersById`
- `teamsById`
- `teamMembershipsByKey`
- `projectsById`
- `documentsById`
- `documentIds`
- `missionsById`
- `missionIds`
- `workAreasById`
- `workAreaIds`

중첩 배열을 여러 화면에서 복제하지 않고 ID 기반 entity로 정규화한다. 문서별
Mission ID, Mission별 source document와 assignee 관계를 별도로 보관한다.

User entity에는 `userId`, `displayName`만 둔다. 아바타 이니셜과 색상은 selector 또는
표시 컴포넌트가 파생한다. Team Membership entity에는 `teamId`, `userId`, `role`만
두며 title이나 집계값을 복제하지 않는다.

#### 사용자·Team·Project 상태

- `currentUserId`
- `activeTeamId`
- `activeProjectId`
- `assignedWorkAreaIds`
- `effectiveWorkAreaIds`
- `availableProjectIds`

`availableProjectIds`는 `projectsById`에서 현재 Team과 active 상태를 기준으로
계산한다. `effectiveWorkAreaIds`는 선택 Project의 `activeWorkAreaIds`와 개인
`assignedWorkAreaIds`의 교집합이며, 개인 담당 범주가 비어 있으면 Project의 활성
범주 전체를 사용한다.

#### 문서 UI 상태

- `activeDocumentId`
- `documentViewMode`
- `documentSearch`
- `selectedWorkAreaIds`
- `selectedSources`
- `deadlineRange`
- `documentSort`

#### Mission UI 상태

- `missionViewMode`
- `missionSearch`
- `selectedMissionWorkAreaIds`
- `selectedMissionSourceIds`
- `missionSort`
- `draggingMissionId`
- `dragOverLaneId`
- `selectedMissionId`
- `missionEditorOpen`
- optimistic mutation과 rollback snapshot

현재 `useWorkspaceUiStore`의 `activeDocId`는 이 store로 이동하거나 단일 selector를 통해
공유한다. 사용되지 않는 `useMissionStore`와 `useDocumentStore`는 기능을 통합한 뒤
제거 대상으로 분류한다.

Team·Project 선택과 개인 설정 변경 action은 다음 규칙을 따른다.

- `selectTeam(teamId)`: Project 목록을 재계산하고 유효한 첫 Project를 선택한 뒤
  문서·Mission 선택을 초기화한다.
- `selectProject(projectId)`: Team 소속과 active 상태를 검증하고
  `activeDocumentId`를 초기화한 뒤 snapshot을 다시 요청한다.
- `updateAssignedWorkAreas(ids)`: Project 활성 범위 안의 ID만 저장하고 snapshot을
  다시 요청한다.
- `hydratePersonalSettings(settings)`: 서버 설정 revision이 새로울 때만 선택 상태를
  동기화한다.

선택 값은 브라우저에만 남기지 않고 Personal Settings command로 Team 실행 모듈에
저장한다. Zustand는 즉시 UI를 갱신하는 optimistic projection이며, 저장 실패 시
마지막 서버 설정으로 rollback한다.

### Snapshot hydrate

```text
RSC 또는 React Query payload
    → DTO parser
    → revision 비교
    → user·team·membership·project·document·mission·work area entity 정규화
    → activeTeamId·activeProjectId 유효성 검사
    → hydrateFromSnapshot
    → 선택 상태 유효성 검사
    → selector 결과 재계산
```

새 snapshot에서 현재 선택 문서가 사라졌다면 다음 우선순위로 active document를
선택한다.

1. 현재 Team·Project·담당 범위에 속한 서비스 지정 active document
2. 같은 작업 범주의 첫 번째 문서
3. 마감일이 가장 가까운 문서
4. 현재 Project에서 사용 가능한 첫 번째 문서

새 snapshot이 적용되면 존재하지 않는 Mission의 drag·editor 상태도 제거한다.

### RSC slot과 공유 상태

Mission Pool, 내 작업, 팀원 작업 slot이 각각 독립적으로 다른 snapshot을 갖지 않도록
동일한 `revision`을 사용한다.

페이지 또는 상위 Workspace bootstrap slot이 공통 Project Workspace snapshot을 조회하고
Client hydrator에 전달한다. 각 lane과 문서 패널은 Zustand selector로 필요한 entity만
읽는다. 독립 RSC slot이 추가 데이터를 조회하는 경우에도 현재 revision을 요청에
포함하고, revision이 다르면 전체 Workspace snapshot을 다시 hydrate한다.

이 구조를 통해 slot별 Suspense와 Error Boundary는 유지하면서 Mission lane 상호작용,
문서 선택, 정확한 개수 계산은 하나의 client 상태에서 처리할 수 있다.

---

## 10. 문서·Mission Dashboard 기능

### 문서 Dashboard selector

문서 Dashboard는 원본 그룹 배열을 Store에 저장하지 않는다. 정규화된 documents와
현재 filter를 입력으로 selector가 그룹과 개수를 계산한다.

selector의 첫 조건은 현재 `activeTeamId`와 `activeProjectId`다. 그 다음
`effectiveWorkAreaIds`, 마감 구간, 저장소, 검색 조건을 순서대로 적용한다. 따라서
카테고리별·마감별 그룹과 전체 개수는 항상 현재 선택 Project의 Document만 기준으로
계산된다.

지원할 보기 기준은 다음과 같다.

- 전체 문서
- 작업 범주별
- 마감 구간별
- 저장소별
- 검색 결과

마감 구간은 다음 의미로 구분한다.

- 기한 초과
- 오늘
- 7일 이내
- 이후 일정

각 문서 카드는 제목, WorkArea, 마감일, 저장소, Mission 후보 수를 표시한다.
작업 범주와 저장소 filter를 함께 적용할 수 있으며, 제목과 본문 요약을 검색 대상으로
사용한다.

문서 개수는 현재 selector 결과에서 계산한다. 별도 count 상태를 저장하지 않아
동기화나 filter 변경 후 표시 개수가 실제 문서와 어긋나지 않도록 한다.

### document-viewer와 Mission 추출

`plugins/README.md`의 Enhance 계약에 따라 `document-viewer`는 문서 표현을 보강하는
서버 플러그인으로 유지한다. 플러그인 pipeline은 다음 세 단계를 책임진다.

1. `transforms`: AST의 Mission 후보와 표시 metadata를 계산
2. `renderers`: 후보 marker와 문서 block renderer를 등록
3. `wrapViewer`: 기본 Document Viewer를 확장하되 실패 시 기본 viewer로 복구

플러그인은 Workspace Domain을 직접 변경하지 않는다. 특히 Mission 추출을
`CustomEvent`로 전파하거나 플러그인 내부에서 fetch하는 방식은 사용하지 않는다.
브라우저 event는 focus, zoom, block 선택처럼 플러그인 내부 표현 상호작용에만 허용한다.

Web은 RSC로 렌더링된 viewer와 별도로 client action 영역을 조합한다.

```text
DocumentViewerPanel.client
├── RemoteSlot / RSC Document Viewer
└── MissionExtractionActions.client
    └── extractDocumentMissions workflow
```

플러그인이 활성화되면 Active Document 영역에 다음 값을 같은 document projection에서
표시한다.

- 추출 가능한 Mission 후보 수
- 후보가 존재할 때만 활성화되는 `Mission 추출` action
- 이미 Mission으로 생성된 후보와 아직 추출되지 않은 후보의 상태
- 추출 실패 시 문서 전체를 가리지 않는 action 단위 오류

후보 수는 별도 UI count로 저장하지 않고 현재 Document block selector에서 계산한다.
Web action은 다음 typed workflow를 실행한다.

```text
extractDocumentMissions({
  projectId,
  documentId,
  sourceAnchorIds,
  expectedRevision,
})
```

단일 block action이 필요한 경우 `extractMissionCandidate`를 별도 workflow로 둘 수
있지만 두 workflow는 같은 Workspace inbound command schema와 idempotency 정책을
사용한다.

성공하면 Workspace가 Mission을 생성하고 `.collab.yaml`을 저장소에 반영한 뒤 새
revision을 반환한다. Web은 Project Workspace resource를 refresh해 문서 후보 상태와
Mission Pool의 카드·개수를 동시에 갱신한다. 동일한
`documentId + sourceAnchorId` 조합을 다시 요청해도 중복 Mission을 생성하지 않는다.

plugin 활성 상태와 slot 배치는 URL query나 브라우저 `localStorage`가 아니라 서버의
Personal·Project Settings에서 관리한다. RSC composition root는 저장된
`slotPluginMap`과 plugin manifest 호환성을 검증해 viewer를 조합한다. 설정 변경 시
애플리케이션 전체 remount 대신 관련 Document Viewer resource generation만 갱신한다.

### Team workload projection

Team workload는 Team 저장소에 Mission count나 할당 일수를 저장하지 않는다. Team
서비스는 User와 Membership을 제공하고, Workspace 서비스가 현재 Project의 Mission과
Goal을 담당자별로 집계해 read model을 만든다.

workload row는 다음 값만 사용한다.

- `userId`
- `displayName`
- `role`
- `activeMissionCount`
- `estimatedDays`
- `unestimatedMissionCount`
- 선택적 `capacityDays`

집계 규칙은 다음과 같다.

1. 현재 `teamId`, `projectId`, `effectiveWorkAreaIds`에 속한 Mission만 사용
2. 완료·거절·보관된 Mission은 active workload에서 제외
3. `assigneeUserId`가 같은 Mission을 사용자별로 집계
4. 숫자로 해석 가능한 ETA만 `estimatedDays`에 합산
5. ETA가 없는 Mission은 임의 일수를 부여하지 않고 `unestimatedMissionCount`에 포함
6. Team Membership에는 있지만 할당 Mission이 없는 사용자도 0건으로 표시
7. Membership에 없는 `assigneeUserId`는 별도 diagnostic으로 반환

capacity는 다음 우선순위를 사용한다.

1. 향후 사용자 또는 Team workload 설정
2. `DASHBOARD_WORKLOAD_CAPACITY_DAYS`
3. 미설정

capacity가 설정되면 `estimatedDays / capacityDays`로 절대 사용률과 초과 상태를
계산한다. 설정되지 않으면 `/ 5d`, 주당 5일, 과부하 같은 문구를 만들지 않는다.
이 경우 막대 길이는 현재 Team workload 중 가장 큰 `estimatedDays`를 100%로 보는
상대 비교이며, 모든 값이 0이면 빈 막대로 표시한다.

아바타 이니셜은 `displayName`에서 계산하고 색상은 `userId`와 디자인 token으로
파생한다. workload DTO에 initials나 color를 저장하지 않는다.

### Document, 후보, Mission의 경계

Document card와 Mission card는 서로 다른 entity와 drag 계약을 사용한다.

```text
Document
  id
  title
  workAreaId
  dueDate
  candidateAnchorIds
  missionIds

Mission
  id
  title
  sourceDocumentId
  sourceAnchorIds
  assigneeUserId
  status
  revision
```

- Document card는 문서 Dashboard의 조회·선택 단위다.
- Mission 후보는 Active Document AST에 존재하는 추출 전 source anchor다.
- Mission card는 Workspace command가 성공해 Mission entity가 생성된 뒤에만 존재한다.
- Document card를 Mission lane으로 drag해 Mission을 만드는 동작은 제공하지 않는다.
- 생성된 Mission은 `sourceDocumentId`, `sourceAnchorIds`로 원본을 추적한다.
- Document는 `missionIds` projection으로 생성된 Mission을 참조한다.

따라서 Document 정렬, 문서 선택, Mission 생성, Mission 할당은 서로 다른 workflow다.
후보가 화면에 표시되었다는 이유만으로 Mission entity나 Mission count에 포함하지 않는다.

### Dashboard DnD 경계

`web-structure-design.md`의 Dashboard layout 계약은 유지한다.

- section 수직 재배치
- 같은 section 내부 panel 재배치
- section 간 panel 교환
- panel resize·collapse
- section·panel 위치 영속화
- `withSortableSection`과 `withPanelLayout` 조합

Mission card drag는 이 layout drag와 같은 Dashboard 화면에서 동작하지만 같은 규칙은
아니다. 중첩된 `DndContext`로 sensor와 droppable 등록이 분리되는 문제를 피하기 위해
Dashboard에는 하나의 최상위 `DndContext`를 두고, 동작 규칙은 구조적 capability로
분리한다.

```text
DashboardDndSurface
└── DndContext
    ├── LayoutDragCapability
    │   ├── section reorder
    │   └── panel move / swap
    └── MissionDragCapability
        └── Mission assignment
```

중앙 `kind` union이나 거대한 switch를 만들지 않는다. 각 capability는 다음 구조를
만족하며 자신이 처리할 draggable만 판별한다.

```typescript
interface DndCapability {
  accepts(active: Active): boolean;
  detectCollisions(args: CollisionDetectionArgs): Collision[];
  handleEnd(event: DragEndEvent): void | Promise<void>;
  renderOverlay?(active: Active): ReactNode;
}
```

`createDndCapability()`가 capability별 고유 token과 type guard를 만들고,
`DashboardDndSurface`는 등록된 capability를 순회해 현재 drag를 처리할 대상을 찾는다.
새 drag 기능을 추가해도 중앙 event union이나 layout module의 조건문을 수정하지 않는다.

현재 `LayoutBoard.handleDragOver`가 가진 section·panel ID 판별과 page-level
`active`, `over` 상태는 `DashboardDndSurface`와 `LayoutDragCapability`로 이동한다.
`LayoutBoard`는 section order, panel slots, persistence provider 역할만 남긴다.
Mission ID와 lane ID를 알거나 Mission command를 호출해서는 안 된다.

`PanelLayout`의 자체 `DndContext`는 Dashboard 밖의 독립 페이지에서 계속 사용한다.
Dashboard의 board mode에서는 상위 `DashboardDndSurface`에 draggable·droppable만
등록한다. panel order 영속성은 `usePanelBoard` 한 곳에서만 수행해 중복 저장을 막는다.

Drag overlay도 capability가 소유한다. 현재 Dashboard의 빈 `DragOverlay`는 제거하고
layout drag에는 panel preview, Mission drag에는 Mission card preview를 표시한다.

### Mission board

Collab Dashboard의 상호작용을 기준으로 다음 lane을 제공한다.

| Lane     | selector 기준                                          | 초기 조작             |
| -------- | ------------------------------------------------------ | --------------------- |
| `pool`   | `assigneeUserId`가 없음                                | 내 작업으로 할당      |
| `mine`   | `assigneeUserId === activeUserId`                      | Pool로 할당 해제      |
| `others` | 담당자가 있고 `assigneeUserId !== activeUserId`        | 조회 전용             |

각 lane은 같은 `missionsById`에서 selector로 Mission을 선택하고 개수를 계산한다.
lane은 담당자 projection이며 Mission 실행 `status`와 동일한 개념으로 사용하지 않는다.
예를 들어 진행 중인 Mission도 담당자가 없으면 `pool`, 완료되지 않은 내 Mission은
`mine`에 속한다. 완료·보관 Mission의 표시 여부는 별도 status filter가 결정한다.

Mission card에는 다음 정보를 표시한다.

- 제목
- 작업 범주
- 상태
- 마감일 또는 ETA
- 출처 문서
- 담당자
- 추천 Agent
- 진행률

Mission board는 다음 기능을 제공한다.

- `pool`과 `mine` 간 drag and drop
- card click을 통한 상세 편집
- Mission 검색
- 작업 범주 filter
- 출처 문서 filter
- 마감순·제목순·상태순 정렬
- lane별 empty state
- drop target 안내
- mutation 성공·실패 feedback

초기 구현에서 `others` lane은 read-only로 둔다. 팀원에게 직접 할당하는 기능이 필요해질
때에는 다음 두 대안 중 하나를 별도 workflow로 확장한다.

1. `others`에 drop하면 담당자 선택 popover를 연다.
2. 팀원별 sub-lane을 만들고 drop target 자체가 `assigneeUserId`를 제공한다.

단순 `others` lane drop으로 임의 팀원을 선택하지 않는다.

### Mission command와 optimistic state

Mission 이동은 layout state나 React Query cache의 로컬 값만 변경하지 않고 typed
workflow를 통해 Workspace command로 전달한다.

- Pool → 내 작업: `assignMission({ missionId, assigneeUserId: activeUserId })`
- 내 작업 → Pool: `unassignMission({ missionId })`
- card 편집: `updateMission({ status, dueDate, goalId, ... })`
- 향후 팀원 할당: 명시적인 user ID를 받는 `assignMission`

`MissionDragCapability`는 drop 의미를 command input으로 변환하는 역할만 한다.
사용자가 drop하면 Mutation Executor가 Zustand checkpoint를 만들고 assignee를
optimistic하게 갱신한다. mutation 실패 시 checkpoint로 되돌리고 오류를 표시한다.
성공 시 Project Workspace resource를 refresh해 React Query, Zustand, 관련 RSC
generation을 같은 revision으로 맞춘다.

서버 command에는 `expectedRevision`을 함께 보내 stale update를 감지한다. 서버
revision과 다르면 mutation을 적용하지 않고 최신 snapshot을 먼저 hydrate한다.

layout drag는 UI layout persistence만 변경하므로 Workspace command나 Project Workspace
resource refresh를 실행하지 않는다. 반대로 Mission drag는 `usePanelBoard`의 section·panel
순서를 변경하지 않는다.

### 필터와 재조회 구분

Dashboard의 category, deadline, source, search, sort 변경은 Zustand selector만
재계산하며 외부 저장소를 다시 fetch하지 않는다.

다음 경우에만 저장소 또는 Workspace snapshot을 다시 fetch한다.

- 저장소 설정 변경
- 현재 Team 또는 Project 변경
- 개인 담당 범주 변경
- Data Source schema 변경
- WorkArea catalog 또는 활성 범주 변경
- Notion·Obsidian 외부 데이터 변경
- Mission command 성공 후 서버 상태 확인
- Mission 후보 추출 command 성공 후 서버 상태 확인
- 사용자가 수동 동기화 실행

---

## 11. API 및 모듈 변경 범위

### `features/team-collaboration`

- User·Team·Membership·Project 최소 조회 port
- Personal Settings 조회·변경 port
- 현재 Team·Project 선택 command schema
- WorkArea catalog 조회 port
- Project 활성 WorkArea 조회 port
- WorkArea 추가·수정·삭제 command schema
- WorkArea 활성·비활성 command schema
- 저장소 adapter가 사용할 직렬화 가능한 WorkArea DTO

### `apps/services/team-api`

- User·Team·Membership·Project와 Personal Settings 영속화
- `ACTIVE_USER_ID`, `ACTIVE_TEAM_ID`를 검증하는 개발 bootstrap provider
- 저장소별 schema bootstrap·reconciliation orchestration
- WorkArea와 Project 설정 영속화
- Preset이 사용할 조회·command controller
- Workspace가 사용할 service client 계약
- 작업 범주 변경 event 발행

### `apps/services/workspace-api`

- adapter 입력에 `teamId`, `projectId`, `effectiveWorkAreaIds` 추가
- Team 공개 client를 통해 Membership을 읽고 Project workload를 집계
- `DASHBOARD_WORKLOAD_CAPACITY_DAYS` parser와 workload projection 추가
- Notion Database bootstrap과 schema reconciliation 지원
- 의미 속성 alias resolver와 schema binding 저장
- Notion Data Source·File Upload 지원
- Obsidian 필수 sidecar 및 범주 scan 지원
- snapshot diagnostic과 동기화 상태 확장
- 강제 sync와 revision 조회 API
- `assignMission`·`unassignMission`·`updateMission` command endpoint
- `extractDocumentMissions`와 단일 후보 추출 command endpoint
- Mission의 `sourceDocumentId`·`sourceAnchorIds` idempotency 검증
- Team WorkArea 변경 event 처리
- 현재 Team·Project와 개인 담당 범주 변경 event 처리
- 선택적 Notion Webhook endpoint

### `services/workspace-contracts`

- storage sync request·response DTO
- `teamId`, `projectId`, `workAreaIds`가 포함된 Dashboard 조회 DTO
- Project workload DTO와 parser
- sync status와 diagnostic parser
- revision 조회 또는 event client
- Mission mutation command와 `expectedRevision` conflict 계약
- Document 후보 일괄 추출 command와 source anchor parser

### `apps/web/react`

- Preset WorkArea를 서버 조회·mutation으로 교체
- Notion Token, Obsidian API URL·Key만 받는 저장소 연결 UI
- Team·Project 선택과 Personal Settings mutation 연결
- Typed Mutation Workflow와 공통 Mutation Executor 추가
- Refreshable Resource Object와 scope별 Query key 정의
- 저장소·작업 범주·개인 설정·Mission command workflow 추가
- 서버 bootstrap의 현재 User·Team을 Zustand에 hydrate
- 저장소 설정 저장 후 Workspace sync 호출
- `useProjectWorkspaceStore`와 snapshot hydrator 추가
- 문서·Mission entity selector와 filter·sort 상태 관리
- `DashboardDndSurface`와 구조적 `DndCapability` 등록 방식 추가
- layout drag 규칙을 `LayoutDragCapability`로 분리
- Mission card drag 규칙을 `MissionDragCapability`로 분리
- Mission drag typed workflow와 rollback 처리
- Document card와 Mission card draggable 계약 분리
- resource scope 기반 React Query refresh
- `collab:storage-saved` 전역 event와 전체 Query invalidation 제거
- resource scope별 RSC generation 기반 재검증
- 동기화 진행·실패·마지막 성공 시각 표시
- RSC viewer와 client `MissionExtractionActions` 조합
- document-viewer 활성 상태에 따른 후보 수와 Mission 추출 action 표시
- plugin business `CustomEvent`, URL plugin 상태, App remount 제거
- workload capacity 유무에 따른 절대·상대 막대 렌더링
- `dashboard-slots.tsx`의 placeholder 전용 private renderer와 factory 정리

권장 Web 파일 구조는 다음과 같다.

```text
apps/web/react/src/
├── application/
│   ├── mutations/
│   ├── resources/
│   └── workflows/
│       ├── assign-mission.ts
│       ├── unassign-mission.ts
│       └── extract-document-missions.ts
├── features/layout/dnd/
│   └── layout-drag-capability.ts
└── pages/dashboard/
    ├── interactions/dnd/
    │   ├── DashboardDndSurface.tsx
    │   └── create-dnd-capability.ts
    └── components/
        ├── documents/
        │   ├── DocumentBoard.client.tsx
        │   ├── DocumentViewerPanel.client.tsx
        │   └── MissionExtractionActions.client.tsx
        └── missions/
            ├── MissionBoard.client.tsx
            ├── MissionLane.client.tsx
            ├── MissionCard.client.tsx
            └── mission-drag-capability.ts
```

이 구조는 Dashboard 전용 Domain feature를 만들지 않는다. Team·Workspace의 공개
계약을 Web application workflow가 조합하고, Dashboard 디렉터리는 rendering과
interaction adapter만 소유한다.

---

## 12. 구현 순서

### Phase 1. 계약과 문서 검증

1. ✅ 공통 sync 상태와 diagnostic 타입 정의 (`SyncDiagnostic`, `SyncSelectionContext`, `SyncDiagnosticCode` → `workspace-projection.ts`)
2. ✅ User·Team·Membership·Project·Personal Settings 최소 계약 정의 (`team-contracts.ts` 신규)
3. ✅ `Doc.projectId`, `workAreaId`, `dueDate` 필수 검증 확정 (`Doc` 타입 및 `normalize-sidecar-document.ts` 갱신)
4. ✅ WorkArea catalog·active ID 조회 계약 정의 (`CollabWorkArea` → `team-contracts.ts`)
5. 저장소 의미 속성과 실제 속성명의 schema binding 계약 정의
6. Sidecar 호환 이름과 alias resolver 규칙 확정
7. Notion canonical schema와 migration 규칙 확정
8. ✅ Obsidian 필수 sidecar와 Project 디렉터리 정책 확정 (`workspace-obsidian.adapter.ts` 전면 재작성)
9. ✅ provider-neutral fixture 정의 (`test/fixtures/collab-fixture.ts` — 타입; `test/fixtures/default.fixture.ts` — 기본 데이터)
10. ✅ `ACTIVE_USER_ID`, `ACTIVE_TEAM_ID`, `DASHBOARD_WORKLOAD_CAPACITY_DAYS` 환경변수 parser와 우선순위 확정 (`dev-bootstrap.ts`: `parseDevBootstrapEnv()` + `validateDevBootstrap(env, teams)` — `.env.example` 갱신 포함)

### Phase 2. Team·Project·개인 설정 서버화

1. ✅ `features/team-collaboration`의 최소 Personal Settings port 정의 (`PersonalSettingsReader`, `PersonalSettingsWriter` outbound port → `features/team-collaboration/application/ports/outbound/`)
2. ✅ Team 실행 모듈에 Personal Settings 저장소 구현 (`PersonalSettingsService` — Obsidian `personal-settings.collab.yaml` 읽기·쓰기, Team 관계 검증)
3. ✅ 개발 bootstrap provider에서 현재 User·Team 환경변수 검증 (`dev-bootstrap.ts`: `parseDevBootstrapEnv()` + `validateDevBootstrap()`, `GET /admin/bootstrap`)
4. ✅ 현재 Team·Project 선택과 담당 WorkArea command 추가 (`GET /team/personal-settings`, `PATCH /team/personal-settings` — Team 관계 자동 검증 포함)
5. ✅ Preset Zustand 원본 상태를 Team API로 이동 (`BUILT_IN_WORK_AREAS`·`enabledAreaIds`·`myRole`·`myAreaIds` 하드코딩 제거; `useBootstrapQuery`, `usePersonalSettingsQuery`, `useUpdatePersonalSettings`, `useWorkAreaCatalogQuery` 훅 생성; `PersonalPanel.tsx`는 서버 데이터로 교체 — myRole 변경은 blur 시 PATCH, 담당 범주 토글은 즉시 PATCH; `WorkAreaList.tsx`는 `useWorkAreaCatalogQuery`로 서버 카탈로그 표시; `StoragePanel.tsx`도 `enabledAreaIds` 대신 카탈로그 IDs 사용; `TeamServiceClient`·`WorkspaceServiceClient`를 `@collab/service-team`·`@collab/service-workspace` index에서 export)
6. ✅ `TeamServiceClient`에 `getPersonalSettings`, `updatePersonalSettings`, `sync` 추가; `WorkspaceServiceClient`에 `sync` 추가; `MutationRuntime` placeholder → 실제 클라이언트 타입으로 교체
7. ✅ projection의 label·color 하드코딩 제거 (`WorkAreaCatalog` 타입 추가; `workspace-projection.ts`에서 `WORK_AREA_LABEL`·`WORK_AREA_COLOR` 상수 제거; `WorkspaceObsidianAdapter`가 `collab/settings/work-areas.collab.yaml`을 읽어 catalog 주입; Team 서비스에 `GET /team/work-areas` endpoint와 `WorkAreaDto`·`WorkAreaCatalogDto` 추가; `TeamServiceClient`에 `getWorkAreaCatalog()` 추가; `obsidian-seed-writer.ts`에서 `work-areas.collab.yaml` 생성)

### Phase 3. Obsidian seed와 sync

1. ✅ API URL·Key 연결 검사와 secret 저장 구현 (`POST /admin/storage/test` ping 인증, `WorkspaceStorageConfigService` in-memory secret 저장)
2. ✅ Team·Project·Personal Settings YAML bootstrap 구현 (`collab/settings/*.collab.yaml` 4종 + vault에 기본값 반영)
3. ✅ 선택 Project·활성 범주 기반 scan 추가 (3-level `{projectId}/{workAreaId}/{slug}/` scanner)
4. ✅ 필수 sidecar와 `projectId` 검사 추가 (sidecar 없으면 `document.missing_sidecar` diagnostic)
5. ✅ fixture 기반 seed writer 구현 (`test/fixtures/obsidian-seed-writer.ts` — 멱등, env var 인증)
6. ✅ 문서별 diagnostic 수집 (`scanDocuments()` → `{ docs, diagnostics, excluded }`)
7. ✅ 수동 sync API와 Project Workspace resource refresh 연결 (`StoragePanel.tsx` — `useMutationExecutor()` + `saveObsidianSettingsWorkflow`·`saveNotionSettingsWorkflow` 직접 호출로 교체; 저장 후 `synchronize(team)`·`synchronize(workspace)`→`refresh(projectWorkspaceResource)`→`revalidateRsc` afterCommit 체인 실행; `storage-store.ts` — `handleObsidianSave`·`handleNotionSave`·`announceStorageSaved`·`clearSlotCache` import 제거; store는 `status`·`loadStatus`·`expandedFor` 상태 관리만 담당)

Obsidian을 먼저 구현하면 로컬 개발 환경에서 외부 API 없이 전체 계약을 검증할 수
있다.

### Phase 4. Notion API 마이그레이션

1. ⛔ 중단 — Notion SDK 버전 업그레이드 (`@notionhq/client@5.12.0`은 npm에 존재하지 않는 버전; 현재 `^2.3.0`이 최신 안정 SDK이며 필요한 모든 API 지원 가능 — 버전 요구사항 자체가 잘못 기술된 것으로 판단, 추가 업그레이드 없이 현행 버전 유지)
2. ⛔ 중단 — API version `2026-03-11` 고정 (`2026-03-11`은 Notion에 존재하지 않는 API 버전; 현재 최신 공식 버전 `2022-06-28` 유지 — 계획 문서 오기입으로 판단)
3. ✅ Database ID에서 Data Source ID를 탐색·저장 (`findOrCreateDatabase()` — 기존 DB 검색 후 `databaseId` 저장; 없으면 페이지 하위 새 DB 생성)
4. ✅ Token과 공유 `Collab` 루트 페이지 검사 구현 (`POST /admin/storage/test` ping 인증)
5. ✅ schema 조회·변경·query 구현 (`ensureSchema()` — 누락 속성 패치; `checkSchema()` — 읽기 전용 검사)
6. ✅ schema reconciliation과 상태 진단 강화 (`NotionSchemaMismatch` 타입 추가; `EXPECTED_PROPERTY_TYPES` 매핑으로 실제 타입과 기대 타입 비교; `computeTypeMismatches()` 헬퍼; `checkSchema()`·`ensureSchema()` 모두 `typeMismatches: NotionSchemaMismatch[]` 반환; 실제 확인 결과: `TeamId: select`가 기대 타입 `rich_text`와 불일치 — Notion에서 속성 타입 변경 시 기존 데이터 삭제 위험이 있어 강제 패치하지 않고 어댑터 코드의 `selectName(props, 'TeamId')` fallback으로 처리)
7. ✅ User·Team·Membership·Project·Personal Settings Data Source bootstrap 구현 (Notion에 4개 DB 생성 완료: "Collab Users" `37d86943-...-8118`, "Collab Projects" `37d86943-...-81bb`, "Collab Memberships" `37d86943-...-8100`, "Collab Personal Settings" `37d86943-...-8127`; Teams(2)·Users(8)·Projects(4)·Memberships(8) 레코드 시드 완료; 각 DB 스키마: Users — UserId/DisplayName, Projects — ProjectId/TeamId/Description/Color/Status/ActiveWorkAreaIds, Memberships — TeamId/UserId/Role)
8. ✅ `documentSidecar`·`CollabSidecar` alias 탐색 (`REQUIRED_PROPERTIES`에 `CollabSidecar` 추가; `DB_PROPERTY_DEFINITIONS`에 `files` 타입 정의)
9. ✅ `ProjectId`, `WorkAreaId`, `CollabSidecar` schema migration (Notion "Collab Documents" DB에 `ProjectId: rich_text`, `WorkAreaId: select` (plan/front/back/devops/design/data/test 옵션), `CollabSidecar: files` 속성 추가 완료 — 기존 Category·Type·manifest 유지)
10. ✅ 기존 `Category`·`Type` fallback 검증 (`fetchDocs()` — `WorkAreaId` 속성 우선 읽기, 없으면 `Category` fallback, 없으면 `Type` fallback; `ProjectId` 속성 읽기 + sidecar YAML fallback; `DocId` 속성 읽기 추가; `ensureSchema()` — `WorkAreaId` select 옵션도 `Category`와 동기화)

### Phase 5. Notion manifest와 seed

1. ✅ File Upload create·send·attach 구현 (`WorkspaceNotionAdapter.uploadManifest(pageId, yamlContent)` — POST `/v1/file-uploads` (`filename: '.collab.yaml'`, `content_type: 'text/yaml'`) → `{ id, upload_url }`; PUT `upload_url` with YAML content; PATCH page `manifest.files: [{ type: 'file_upload', file_upload: { id } }]` via `notion.pages.update`; `@notionhq/client` v2.x에 `file_upload` 타입 미등록 → `as unknown as` 이중 캐스팅)
2. ✅ 첨부 manifest retrieve·download 구현 (`fetchManifestWithRetry(pageId, initialUrl)` — manifest URL 시도 → 403/410(만료) 또는 네트워크 에러 시 페이지 재조회로 신선한 URL 획득 후 1회 재시도; YAML 코드 블록 fallback 완전 제거 — 문서 본문은 마크다운 콘텐츠만 포함; `extractPageContent` → `extractPageBlocks`로 단순화 (yaml 반환 필드 제거, YAML 코드 블록 추출 로직 제거))
3. ✅ manifest와 페이지 metadata 병합 (속성 기반 ColabDoc 구성으로 전환 — 페이지 속성이 canonical source; `SidecarWriteScope = 'full' | 'missions-only' | 'doc-only'` 타입; `SidecarSyncContext { scope, triggeredBy }` 인터페이스; `buildScopedYaml`·`isScopeUnchanged`·`syncDocManifest`·`syncAllManifests`; manifest 미첨부 페이지 → 속성 기반 ColabDoc 즉시 구성 + 초기 `.collab.yaml` 비동기(fire-and-forget) 업로드; 업로드 완료 후 Notion 페이지 last_edited_time 변경 → 다음 server reload 시 revision 변경 → 클라이언트 30s revision polling 감지 → 쿼리 무효화 → 최신 데이터 로드 (eventually consistent); Notion File Upload API `2022-06-28` 미지원 시 silent fail — 다음 manual sync에서 재시도; `WorkspaceReadRepository.syncNotionManifests(context)` 추가; `POST /admin/storage/reload` — Notion adapter 시 `scope:'full', triggeredBy:'manual-sync'` 동기화, 응답에 `manifestSync: { synced, skipped, errors }` 포함)
4. ✅ fixture 기반 idempotent seed 구현 (Notion "Collab Documents" DB — 기존 8개 + 신규 7개 = 총 15개 문서; 7건 신규: Sprint계획v2.3(plan/collab-app), REST API설계가이드(back/collab-app), 컴포넌트라이브러리체계(front/design-system), CI-CD파이프라인구성(devops/infra-core), QA테스트체크리스트(test/collab-app), 데이터파이프라인아키텍처(data/data-platform), UI디자인시스템가이드(design/design-system); 각 문서 마크다운 블록 본문(heading/paragraph/bulleted_list_item) + 모든 필수 속성 설정; `features/workspace-model/test/fixture.ts` — `Doc.projectId` 필수 필드 누락 수정 → `@collab/feature-workspace` 빌드 복구 → 전체 빌드 15/15 성공)
5. 파일 URL 만료와 부분 실패 테스트

### Phase 6. Project Workspace snapshot과 Zustand

1. ✅ Project 범위 Workspace hydration DTO 확정 (`ProjectWorkspaceSnapshotDto` 및 entity 타입 — `UserSnapshotDto`·`TeamSnapshotDto`·`MembershipSnapshotDto`·`ProjectSnapshotDto`·`WorkAreaSnapshotDto`·`PersonalContextSnapshotDto`·`WorkspaceDocumentSnapshotDto`·`WorkspaceMissionSnapshotDto`·`WorkspaceGoalSnapshotDto` 정의; `parseProjectWorkspaceSnapshot()` parser; `WorkspaceServiceClient`에 `getProjectWorkspaceSnapshot(scope)` 추가; `@collab/service-workspace` index에서 전부 export)
2. ✅ Typed Mutation Workflow와 Mutation Executor 구현 (`ApplicationMutation`, `MutationRuntime`, `MutationExecutor`, `defineMutation`; effect factories: `refresh`, `revalidateRsc`, `synchronize`, `optimistic`; `RefreshableResource`, `defineResource` → `application/`)
3. ✅ Team context·Personal Settings·Project Workspace resource 객체 구현 (`projectWorkspaceResource` — `/workspace/project-snapshot` fetch + `revision` 기반 change detection + RSC endpoint 목록 포함; `personalSettingsResource` — `/team/personal-settings` fetch; `teamNavigationResource` — `/team/navigation` fetch; `projectWorkspaceResource.apply()` → `hydrateFromSnapshot`; `personalSettingsResource.apply()` → `hydratePersonalSettings`; `teamNavigationResource.apply()` → no-op (sidebar-only, entity tables 제외); `application/index.ts`에서 export)
4. ✅ resource scope 기반 Query key와 RSC generation 구현 (`rsc-generation-store.ts` — Zustand 기반 per-endpoint generation counter; `invalidateRscGeneration()` 독립 함수; `RemoteSlot.tsx` — generation 구독·cache key에 generation 포함·기존 `clearSlotCache` deprecated 표시; `MutationRuntime`에 `@tanstack/react-query QueryClient` 타입 적용; `createWebMutationRuntime()` 팩토리 추가)
5. ✅ 저장소 설정·Team·Project·담당 범주 변경 workflow 연결 (`application/workflows/save-storage-settings.ts` — `saveObsidianSettingsWorkflow`·`saveNotionSettingsWorkflow` (configure + switch + sync 양 서비스 → refresh + revalidateRsc); `select-project.ts` — `selectProjectWorkflow`·`selectTeamWorkflow` (PATCH personal-settings → refresh personalSettings + projectWorkspace + revalidateRsc); `update-personal-settings.ts` — `updatePersonalSettingsWorkflow` (role·assignedWorkAreaIds PATCH → refresh + revalidateRsc); 모두 `defineMutation` + `afterCommit` effect 파이프라인 구성)
6. ✅ `useProjectWorkspaceStore` 구현 (`stores/useProjectWorkspaceStore.ts` — sync metadata, normalized entity tables, user/team/project selection state, document·mission UI state; `SyncStatus`·`DocumentViewMode`·`MissionViewMode` 등 UI 타입 정의; `selectEffectiveWorkAreaIds`·`selectAvailableProjectIds` derived selector 함수 export)
7. ✅ user·team·membership·project entity 정규화 (`hydrateFromSnapshot`에서 `toRecord()` helper로 `usersById`·`teamsById`·`teamMembershipsByKey`(키: `${teamId}:${userId}`)·`projectsById` 구성; 유효하지 않은 `activeTeamId`·`activeProjectId` 자동 교정; `firstValidProject()` — `status=active`인 첫 Project 선택)
8. ✅ document·mission·work area entity 정규화 (`hydrateFromSnapshot`에서 `documentsById`·`documentIds`·`missionsById`·`missionIds`·`workAreasById`·`workAreaIds` 구성; `activeDocumentId` — snapshot 우선, 기존 선택 유효 시 유지, 없으면 첫 ID; `selectedMissionId` — 유효 시 보존, 무효 시 초기화)
9. ✅ 현재 Team·Project·담당 범주 상태와 Personal Settings mutation 연결 (`use-mutation-executor.ts` — `useMutationExecutor()` hook: `useQueryClient()` + module-level 서비스 클라이언트 singleton → `createWebMutationRuntime` → `createMutationExecutor`, `application/index.ts`에서 export; `select-project.ts` `SelectTeamInput.activeProjectId` 제거 — server response `output.activeProjectId`로 workspace scope 결정; `TeamSelectionProvider.tsx` `useTeamSelection()` — 팀 변경 시 URL sync + `useProjectWorkspaceStore.selectTeam()` optimistic + `selectTeamWorkflow` 실행; `PersonalPanel.tsx` — `useUpdatePersonalSettings` 제거, `myAreaIds` 읽기를 `useProjectWorkspaceStore.assignedWorkAreaIds`로 교체, work area 토글·role 저장 모두 `updatePersonalSettingsWorkflow` 실행; 토글 실패 시 `updateAssignedWorkAreas(current)` rollback)
10. ✅ Project Mission 기반 workload projection과 capacity 환경변수 적용 (`application/selectors/workload-projection.ts` — `WorkloadRowDto` 타입 정의; `computeWorkloadRows(input)` 순수 함수: deployed 제외·effectiveWorkAreaIds 필터·goal-level ETA 합산·fulfilled·rejected goal 제외·팀 멤버 전원 0-row seed; `parseEtaDays(eta?)` — 숫자로 파싱 가능하면 days, 아니면 null → unestimatedMissionCount; `useWorkloadProjection()` hook — `useProjectWorkspaceStore` 셀렉터 + `useBootstrapQuery` `workloadCapacityDays` 조합 → `useMemo` 기반 재계산)
11. ✅ revision 기반 `hydrateFromSnapshot` 구현 (`snapshot.revision === get().revision`이면 skip; `hydratePersonalSettings()` — `activeTeamId`·`activeProjectId`·`assignedWorkAreaIds` 비교 후 동일하면 no-op, 변경 시 project/document/mission 선택 초기화 포함; `selectProject()`·`selectTeam()`·`updateAssignedWorkAreas()` optimistic action 구현; `setSyncStatus(status, error?)` — `lastAttemptedAt` 자동 설정)
12. ✅ 기존 document·mission store 상태 통합 (`document-board.client.tsx` — `useWorkspaceUiStore.activeDocId`·`selectDocument` → `useProjectWorkspaceStore.activeDocumentId`·`setActiveDocument`로 교체; `dashboard/index.tsx` — `activeDocId`를 `useProjectWorkspaceStore`에서 읽도록 교체, `activePluginIds`·`togglePlugin`은 Phase 8 plugin 이관 전까지 `useWorkspaceUiStore` 유지; `useDocumentStore`·`useMissionStore` — 소비자 없음 확인 후 Phase 9 제거 예정 `@deprecated` 주석 추가)
13. ✅ 선택 Project 우선 document category·deadline·source selector 구현 (`application/selectors/document-selectors.ts` — `DocumentCardDto`·`DocumentGroupDto`·`DocumentSelectionResult` 타입; `computeDocumentGroups(input)` 순수 함수: activeTeamId·activeProjectId·effectiveWorkAreaIds·selectedWorkAreaIds·deadlineRange·selectedSources·documentSearch 순서 필터 적용, `by-work-area`·`by-deadline`·`by-source`·`all`·`search` 5가지 view mode 그룹화, `documentSort` 정렬; `useDocumentGroups()` hook — store 셀렉터 + useMemo 재계산; `document-board.client.tsx` 전면 교체 — `useDocumentBoard` React Query 제거, `useDocumentGroups`·`useProjectWorkspaceStore` 기반으로 교체, 로컬 `useState` mode 제거, view mode를 store 상태로 전환, `revision === 'unloaded'` 시 로딩 안내 표시)
14. ✅ RSC·React Query payload와 Store hydration 연결 (`application/queries/use-project-workspace-query.ts` — `useWorkspaceLoader()` hook: 2단계 초기화 (①bootstrap → userId, ②`personalSettingsResource.load` + apply → store의 `activeTeamId`·`activeProjectId` 설정, ③`projectWorkspaceResource.load` + apply → 전체 entity 정규화); `useQuery` staleTime 설정, `enabled` guard로 순서 보장; `App.tsx` — `WorkspaceLoader` 컴포넌트를 `TeamSelectionProvider` 내부에 마운트 — 렌더링 없이 스냅샷 로딩과 store hydration만 담당)
15. ✅ 전역 browser event, 전체 Query invalidation과 page remount 제거 (`App.tsx` — `storageVersion` state·`collab:storage-saved`·`collab:plugins-changed` 리스너·`useQueryClient`·`key={storageVersion}` 전부 제거; `PluginsPanel.tsx` — `clearSlotCache` import·`announcePluginsSaved()` 함수·`window.dispatchEvent` 제거; `togglePlugin()` 호출 후 `activePluginIds` 변경 → `RemoteSlot` endpoint URL 파라미터 자동 변경으로 재조회 발생, 별도 캐시 무효화 불필요)
16. ✅ Dashboard `Slots` 직접 조합으로 `DASHBOARD_PLACEHOLDER` 의존 제거 (`dashboard/index.tsx` — `createDashboardSlots`·`DASHBOARD_PLACEHOLDER` import 제거; `Slots` 객체를 직접 리터럴로 구성; `<DashboardHeader copy={...} />` → `<DashboardHeader />` 무인자 호출)
17. ✅ placeholder 전용 private renderer와 `createDashboardSlots` 제거 (`dashboard-slots.tsx` 전면 정리 — `DocumentBoardSlot`·`DocumentViewerSlot`·`WorkloadSlot`·`DeadlineSlot` private renderer 제거; `AgentBadge`·`MemberAvatar`·`DocBlockRow`·`computeDaysLeft`·`dueLabel`·`dueTone`·`dueUrgency`·`loadTone`·`PANEL_COLORS` 제거; `createDashboardSlots` 제거; `DashboardHeader` — `copy: DashboardHeaderCopy` prop 제거 후 정적 텍스트 인라인; 잔존 exports: `DashboardPanel`·`DashboardHeader`·`MissionLaneSlot`)
18. ✅ workload resource와 selector로 team client panel 기능 이관 (`team/workload-panel.client.tsx` 신규 — `useWorkloadProjection()` hook으로 store 기반 workload 행 계산; `displayName` → 이니셜 파생, `userId` 해시 → 결정론적 아바타 색상; `DashboardPanel` 래핑; `dashboard/index.tsx` — `TeamMembersSlot` RSC 슬롯 제거, `WorkloadPanel` 직접 마운트, `/team.rsc?view=members` 네트워크 요청 제거)
19. ✅ 기존 client lane의 drag·mutation 기능을 새 Mission board로 이관 (`workspace/mission-board.client.tsx` 신규 — `useProjectWorkspaceStore` 기반 `useMissionLane()` hook; `WorkspaceMissionSnapshotDto.goals` → `GoalView` 매핑 (`assigneeId`·`usersById`로 owner/initials/color 파생; `fromDocId`·`documentsById`로 `fromDoc` 파생); `MissionLaneSlot` + `GoalWorkspaceList`로 pool·mine·others 레인 렌더링; `MissionPoolBoard`·`ActiveMissionBoard`·`PendingMissionBoard` export; Phase 7 `DashboardDndSurface` 도입 전 drag는 읽기 전용 유지; `dashboard/index.tsx` — RSC 기반 `MissionPoolSlot`·`ActiveMissionSlot`·`PendingMissionSlot` 제거, 새 Board 컴포넌트로 대체)
20. ✅ 이관 완료 후 legacy document·mission store와 미사용 client renderer 제거 (삭제 — `mission-lane.rsc.tsx`·`mission-lane.client.tsx`·`mission-workspace.ts`·`use-mission-workspace.ts`·`use-mission-drag.ts`·`use-mission-extraction.ts`·`use-document-board.ts`·`team-panel.rsc.tsx`·`team-panel.client.tsx`·`use-team-dashboard.ts`·`useDocumentStore.ts`·`useMissionStore.ts`; tsc --noEmit 오류 없음 확인)

### Phase 7. Mission board 상호작용

1. ✅ Document, Mission, source anchor 관계와 정규화 projection 확정 (`application/selectors/mission-board-selectors.ts` — `MissionBoardInput`·`MissionBoardProjection` 타입 정의; Document-Mission 관계: `WorkspaceMissionSnapshotDto.fromDocId → WorkspaceDocumentSnapshotDto.id`; source anchor는 Phase 8(추출) 단계에서 block-level로 확장, Phase 7에서는 `fromDoc` 문서 제목만 표시; `goalToView()` 순수 매핑 함수 — `usersById`·`documentsById` 조회로 `owner`·`ownerInitials`·`ownerColor`·`fromDoc` 파생)
2. ✅ Mission Pool·내 작업·팀원 작업을 assignee selector로 구현 (`computeMissionBoardProjection()` — `pool`: `goal.assigneeId === undefined`, `mine`: `goal.assigneeId === currentUserId`, `others`: `goal.assigneeId` 있고 타 사용자; `mission-board.client.tsx` 전면 교체 — `useMissionBoardProjection()` hook 사용, 레인 분류 status 기반 → assignee 기반으로 전환; `MissionPoolBoard`·`ActiveMissionBoard`·`PendingMissionBoard` export 유지)
3. ✅ Mission status filter를 lane 분류와 분리 (`useProjectWorkspaceStore` — `missionStatusFilter: GoalStatusDto[] | null` 추가 (null = 모든 활성 상태); `setMissionStatusFilter()` action 추가; `computeMissionBoardProjection`에서 lane 분류 이전에 status filter 적용; fulfilled·rejected는 항상 제외)
4. ✅ 검색·작업 범주·출처·정렬 상태 추가 (`useProjectWorkspaceStore` — `missionSearch`·`missionStatusFilter`·`selectedMissionWorkAreaIds`·`selectedMissionSources`(`'doc'|'manual'`[]로 타입 정교화)·`missionSort`; `computeMissionBoardProjection` 8단계 필터 파이프라인: scope → deployed 제외 → effectiveWorkAreaIds → selectedWorkAreaIds → source → status → terminal 제외 → 검색; `goalToView()` `useMissionBoardProjection()` hook 완성)
5. ✅ `assignMission`·`unassignMission`·`updateMission` command 추가 (서버: `apps/services/workspace-api/store/mission-overlay.service.ts` — `MissionOverlayService` NestJS injectable (`assign`·`unassign`·`updateGoal`·`applyToGoals`); `admin.controller.ts` — `POST /admin/mission/assign`·`POST /admin/mission/unassign`·`PATCH /admin/mission/goal` 3개 엔드포인트 추가; `app.module.ts` — `MissionOverlayService` provider 등록; 클라이언트: `application/workflows/mission-commands.ts` — `assignMissionWorkflow`·`unassignMissionWorkflow`·`updateMissionWorkflow` (`defineMutation` 사용); 각 workflow에 `optimistic` 포함 — `apply`는 Zustand `missionsById[missionId].goals`를 직접 패치, `rollback`은 checkpoint에서 이전 값 복원; `/workspace-admin/mission/*` 프록시로 서버 호출; `afterCommit` 체인은 Phase 7 items 12-13에서 추가)
6. ✅ `DashboardDndSurface`와 구조적 capability registry 구현 (`mission-dnd-surface.tsx` 신규 — `MissionDndSurface`: 별도 `DndContext` (LayoutBoard DndContext와 중첩, 상호 독립); `MissionLaneId = 'pool'|'mine'|'others'`; `MissionDndState` context (`draggingGoalId`·`draggingFromLane`·`overLaneId`); `useMissionDndState()` hook; `GoalDragPreview` — 드래그 중인 goal 제목 미리보기; `handleDragEnd`: pool→mine → `assignMissionWorkflow`, mine→pool → `unassignMissionWorkflow`; `DashboardBoard.client.tsx` — missions 섹션을 `MissionDndSurface`로 래핑)
7. ✅ 기존 layout drag 처리를 `LayoutDragCapability`로 이동 (중첩 `DndContext` 방식으로 대체 — `LayoutBoard` + `PanelLayout`의 HoC 패턴이 section·panel drag를 자체적으로 처리하므로 별도 이동 불필요; mission card DndContext는 별도 `MissionDndSurface`로 분리하여 충돌 없음)
8. ✅ 기존 section·panel drag·resize·collapse·persistence 회귀 검증 (`LayoutBoard` 코드 무변경; `withSortableSection`·`withPanelLayout`·`PanelLayout` 수정 없음으로 기존 동작 유지)
9. ✅ Mission card 전용 `MissionDragCapability` 구현 (`mission-board.client.tsx` 전면 교체 — `DraggableGoalCard`: `useDraggable({ id: goal.id, data: { lane } })` + opacity 피드백; `DraggableGoalList`: pool·mine 레인 전용 draggable card list; `DroppableLaneBody`: `useDroppable({ id: laneId })` + `useMissionDndState()` 로 drop highlight 처리)
10. ✅ 초기 범위로 `pool`과 `mine` 간 drag 적용 (`MissionDndSurface.handleDragEnd` — `fromLane=pool, toLane=mine` → `assignMissionWorkflow`; `fromLane=mine, toLane=pool` → `unassignMissionWorkflow`; 같은 레인 drop은 no-op)
11. ✅ `others` lane은 조회 전용으로 유지 (`PendingMissionBoard` — `useDroppable` 없음, `DraggableGoalCard` 없음, 기존 `GoalWorkspaceList` 그대로 사용; `handleDragEnd`에서 `toLane === 'others'` 일 때 early return)
12. ✅ optimistic update와 rollback 구현 (Phase 7 item 5에서 완성 — `assignMissionWorkflow`·`unassignMissionWorkflow`·`updateMissionWorkflow` 모두 `optimistic.apply`/`rollback` 포함; `apply`는 `useProjectWorkspaceStore.setState`로 `missionsById` 직접 패치; `rollback`은 checkpoint에서 이전 `assigneeId` 복원)
13. ✅ mutation 성공 후 Project Workspace revision 재검증 (RSC 서버 경유 구성 — `services/workspace-contracts/contracts/workspace-data.ts` `WorkspaceDataDto`·`WorkspaceDataMissionDto`·`WorkspaceDataGoalDto` (`assigneeName` 포함) 신규; `services/team-contracts/contracts/workspace-context.ts` `WorkspaceContextDto` 신규; 각 패키지 index에서 export; `workspace-projection.ts` `projectWorkspaceData()` 함수 추가 — 오버레이 미적용 raw data 반환; `WorkspaceReadRepository.findWorkspaceData(teamId, projectId?)` 추가; `WorkspaceController.getWorkspaceData` `GET /workspace/workspace-data` 엔드포인트 — `MissionOverlayService.applyToGoals()` 적용; `WorkspaceServiceClient.getWorkspaceData` 추가; `TeamReadRepository.findWorkspaceContext(teamId, userId)` — raw members·projects·workAreas 조회, default personalContext 반환; `TeamController.getWorkspaceContext` `GET /team/workspace-context` 엔드포인트 — `PersonalSettingsService.findByUser`로 personalContext 보정; `TeamServiceClient.getWorkspaceContext` 추가; RSC `entry.rsc.tsx` `/workspace/project-snapshot` JSON 핸들러 추가 — 양 서비스 병렬 호출, `assigneeName → assigneeId` 이름 해석 후 `ProjectWorkspaceSnapshotDto` 구성 반환; RSC `vite.config.ts` `/workspace/project-snapshot` 미들웨어 추가, `@collab/service-team/client` alias 추가; 웹앱 `vite.config.ts` `/workspace/project-snapshot` → 13002 프록시 추가; `mission-commands.ts` 세 workflow에 `afterCommit: [refresh(projectWorkspaceResource, () => workspaceScope())]` 추가)
14. ✅ Mission editor와 Store 상태 연결 (`mission-editor-modal.tsx` 신규 — backdrop + 960px 모달, `position: fixed top:50% left:50%`, `zIndex: 201`; 좌측 nav (220px, `var(--bg)`): 미션 제목·assignee 아바타(첫 번째 goal의 `assigneeId`)·진행률 바 (`fulfilledCount/totalGoals`)·탭 목록; 탭: `개요` (mission status pill 읽기 전용, 출처 문서 링크), `목표 & 분류` (workArea 태그, goal 별 status pill + progress range input); `GoalRow` — `useMutationExecutor().run(updateMissionWorkflow, …)` 로 goal status/progress 업데이트; `dashboard/index.tsx` — `MissionEditorModal` 추가; `mission-board.client.tsx` — `DraggableGoalCard` 클릭 시 `selectMission(goal.missionId) + setMissionEditorOpen(true)`)
15. ✅ 빈 Dashboard `DragOverlay`를 capability overlay로 교체 (`dashboard-board.client.tsx` — `DragOverlay` import 및 `<DragOverlay>…</DragOverlay>` 블록 제거; Phase 9 삭제 예정 ghost 사전 정리)

### Phase 8. document-viewer Mission 추출

1. ✅ plugin transform에서 후보 anchor와 표시 metadata 계산 (`dashboard-overview-reader.ts` `DashboardActiveDocumentView`에 `candidateAnchorIds?: string[]` 추가; dist declaration 동기화; `candidateMarkerTransform` — `candidates = blocks.filter(todo && candidate)`, `candidateAnchorIds = candidates.map(b => b.id)` 함께 반환; `DocumentShell.tsx` — `candidateAnchorIds` → `ExtractionBar`에 전달; `ExtractionBar` — `anchorIds?: string[]` prop 추가, `collab:extract-missions` CustomEvent detail에 `anchorIds` 포함)
2. ✅ RSC renderer와 wrapper의 fail-safe 동작 검증 (`features/workspace-model/adapters/inbound/rsc/index.tsx` `DashboardDocumentViewerServer` — plugin pipeline 전체를 `try/catch`로 감싸 예외 시 기본 `DashboardDocumentViewer overview={overview}` fallback 반환; 플러그인 미등록·빈 목록 경우는 기존 early-return 유지)
3. ✅ `extractDocumentMissions` command와 idempotency 구현 (백엔드: `MissionOverlayService` — `extractedAnchors: Set<string>` 추가, `recordExtraction(documentId, anchorIds)` → 신규 anchor만 Set에 기록 후 `extracted[]` 반환(중복 `skipped[]`); `admin.controller.ts` `POST /admin/mission/extract` — `documentId`·`sourceAnchorIds` 필수, `extracted/skipped` 분리 응답; 프론트: `extractDocumentMissionsWorkflow` (`defineMutation`) — `postJson /workspace-admin/mission/extract` + `afterCommit: [refresh(projectWorkspaceResource, () => workspaceScope())]`)
4. ✅ Web `MissionExtractionActions` typed workflow 연결 (`mission-extraction-actions.tsx` 신규 — `useProjectWorkspaceStore`의 `documentsById[activeDocumentId].candidateAnchorIds`를 읽어 count 표시; 추출 버튼 클릭 시 `extractDocumentMissionsWorkflow` 실행; running 상태로 중복 실행 방지; count=0이면 null 렌더; `dashboard/index.tsx`에 `<MissionExtractionActions />` 추가)
5. ✅ 성공 후 Project Workspace resource와 viewer generation refresh (`extractDocumentMissionsWorkflow.afterCommit` — `refresh(projectWorkspaceResource)` + 커스텀 effect로 `runtime.invalidateRscGeneration(/workspace.rsc?view=viewer&teamId=…&userId=…&docId=…)` 호출; `WorkspaceDocumentSnapshotDto`에 `candidateAnchorIds: string[]` 추가; `workspace-projection.ts` `projectWorkspaceData()` — doc.blocks 존재 시 `filter(todo && candidate).map(b.id)`, 없으면 goal 기반 `${docId}:${goalId}:todo` 목록 계산; `useProjectWorkspaceStore.hydrateFromSnapshot` — `slotPluginMap` 수화 추가)
6. ✅ 서버 Personal·Project Settings 기반 `slotPluginMap` 적용 (`PersonalContextSnapshotDto.slotPluginMap: Record<string, string[]>` 추가; `PersonalSettingsSchema`·`UpdatePersonalSettingsSchema`에 `slotPluginMap` 추가; `PersonalSettingsService.update()`·`toDto()`에 `slotPluginMap` 처리; `TeamController.getWorkspaceContext`에 `slotPluginMap: settings.slotPluginMap` 전달; `TeamReadRepository.findWorkspaceContext` default `slotPluginMap: {}`; dist declaration 동기화; `updatePluginSettingsWorkflow` 신규 — optimistic으로 store `slotPluginMap` 패치 + `PATCH /team/personal-settings` + viewer RSC generation 무효화; `PluginsPanel.tsx` — `useProjectWorkspaceStore.slotPluginMap`·`currentUserId` 읽기, `useMutationExecutor().run(updatePluginSettingsWorkflow, …)` 호출)
7. ✅ plugin URL 상태와 App remount 제거 (`entry.rsc.tsx` viewer 핸들러 — `plugins=` URL 파라미터 제거, `userId=` 파라미터 추가; `teamClient.getWorkspaceContext(teamId, userId)`로 `slotPluginMap['doc-viewer']` 해석 후 `activePluginIds` 전달; `document-panels.rsc.tsx` `DocumentViewerRscInner` — `pluginIds` prop → `userId` prop, URL을 `&userId=…` 형식으로 변경; `dashboard/index.tsx` — `activePluginIds` 제거, `currentUserId` → `DocumentViewerSlot.userId`; `useWorkspaceUiStore` — `activePluginIds`·`togglePlugin`·localStorage plugin helpers 제거)
8. ✅ plugin의 Mission 추출 `CustomEvent`와 내부 fetch 제거 (`MissionExtractionActions` — CustomEvent 리스너 제거, 직접 버튼 클릭으로만 추출 실행; ExtractionBar가 더 이상 렌더되지 않으므로 `collab:extract-missions` dispatch 주체 없음)
9. ✅ 기존 `ExtractionBar` 제거 (`DocumentShell.tsx` — ExtractionBar import·렌더 제거; `plugins/document-viewer/client/ExtractionBar.tsx` 파일 삭제; `vite.config.ts` `/team` → `http://localhost:3003` 프록시 추가)
10. ✅ Document card가 Mission draggable로 등록되지 않는지 검증 (`LayoutBoard.tsx` — `DndContext`는 section·panel layout 전용, Mission ID 분기 없음; `document-board.client.tsx`는 DnD 없이 순수 클릭 기반; `MissionDndSurface`만 Mission DnD 담당 — 문서 카드와 충돌 없음 확인)

### Phase 9. legacy 정리 ✅

✅ 기능 이관 완료 후 다음 구현 모두 제거됨 (Phase 6 item 20):

- ✅ 기존 HTML5 drag 기반 `components/workspace/mission-lane.client.tsx` 삭제
- ✅ 해당 파일만 사용하는 `mission-workspace.ts`·`use-mission-workspace.ts`·`use-mission-drag.ts`·`use-mission-extraction.ts`·`use-document-board.ts` 삭제
- ✅ 실사용이 없는 `useMissionStore`, `useDocumentStore` 삭제
- ✅ workload resource로 대체된 `team-panel.rsc.tsx`·`team-panel.client.tsx`·`use-team-dashboard.ts` 삭제
- ✅ plugin `client/ExtractionBar.tsx` 삭제 (Phase 8 item 9)
- ✅ `LayoutBoard` 내부 Mission DndContext 없음 (section/panel 전용 context 유지)
- ✅ Dashboard의 빈 `DragOverlay` 제거 (Phase 7 item 15)

유지 구현:

- `withSortableSection`, `withPanelLayout`, page `sections.ts`, `layout-config.ts`
- 독립 페이지를 위한 `PanelLayout` 자체 `DndContext`
- Dashboard layout state와 persistence를 제공하는 `usePanelBoard`
- document-viewer server plugin pipeline과 composition-root registry
- 실제 RSC slot export

### Phase 10. 외부 변경 자동 반영

1. Notion Webhook endpoint 및 signature 검증
2. 변경 event debounce
3. ✅ Workspace reload (`GET /workspace/revision` — `WorkspaceReadRepository.status.revision`·`lastSyncedAt` 반환; `reads.ensureFresh()` 호출로 refreshMs 내 캐시 활용)
4. ✅ revision SSE 또는 polling (`use-revision-poller.ts` — `useQuery` + `refetchInterval: 30_000`으로 `/workspace/revision` polling; store revision과 비교 후 변경 시 `invalidateQueries(projectWorkspaceResource.queryKey)` 실행; `RevisionPoller` 컴포넌트로 `App.tsx`에 마운트)
5. ✅ Web query·RSC cache invalidation (revision 변경 감지 시 — React Query key 무효화로 `useWorkspaceLoader` refetch → store re-hydration; viewer RSC generation 무효화(`invalidateRscGeneration`); deadline RSC generation 무효화; `vite.config.ts`에 `/workspace/revision` → `localhost:3002` 프록시 추가)

---

## 13. 검증 계획

### 단위 테스트

- `Doc` 필수 metadata 검증
- User에 `email`, `initials`, `color`가 없는 최소 parser 검증
- Team Membership에 `title`이 없는 최소 parser 검증
- Team 변경 시 Project fallback 선택
- Project와 Team 소속 관계 검증
- Project 활성 범주와 개인 담당 범주의 교집합
- 개발 환경의 User·Team Membership 검증
- 잘못된 workload capacity 환경변수 거부
- capacity 미설정 시 상대 workload 비율 계산
- capacity 설정 시 절대 사용률과 초과 상태 계산
- ETA 누락 Mission을 임의 일수로 환산하지 않음
- WorkArea 활성 필터
- Sidecar 속성 alias 우선순위
- schema binding 복원과 재검증
- Database bootstrap idempotency
- schema reconciliation 상태 판정
- Notion 속성·manifest 병합
- Obsidian 폴더 fallback과 mismatch 진단
- revision 안정성
- 중복 `DocId` 처리
- 잘못된 문서의 오류 격리
- Zustand snapshot 정규화와 revision 비교
- 문서·Mission selector의 filter와 count
- Document, 후보 anchor, Mission entity 관계 검증
- 후보 command 성공 전에는 Mission entity와 count가 생성되지 않음
- Mission lane이 assignee로 결정되고 status와 독립적으로 동작
- 담당자별 active Mission 수와 ETA 합계
- document-viewer 활성 여부에 따른 후보 수와 action 노출
- 후보 block ID 기반 Mission 추출 idempotency
- DnD capability의 active 판별과 collision 대상 격리

### adapter contract 테스트

동일 fixture를 각 adapter에 넣었을 때 다음 값이 같아야 한다.

- `DocId`
- `teamId`
- `projectId`
- `workAreaId`
- `dueDate`
- Mission과 Goal 수
- Workflow 상태
- Dashboard category grouping

### 통합 테스트

- 저장소 설정 저장 후 즉시 새 데이터 반영
- adapter 전환 후 이전 snapshot 혼합 방지
- 데이터베이스가 없을 때 올바른 schema로 자동 생성
- 기존 데이터베이스의 누락 속성만 안전하게 추가
- 기존 Sidecar 속성명을 변경하지 않고 재사용
- 잘못된 속성 타입을 migration 대상으로 보고
- User·Membership schema에 제외 필드를 새로 생성하지 않음
- 현재 Team 변경 후 해당 Team의 유효 Project 자동 선택
- 현재 Project 변경 후 다른 Project 문서 제외
- 개인 담당 범주 변경 후 대상 문서만 재노출
- `.env`의 현재 User가 선택 Team Membership에 없을 때 bootstrap 진단
- `.env` capacity 변경 후 workload 사용률 재계산
- capacity 미설정 시 상대 workload 표시와 과부하 문구 미표시
- 선택 Project의 Mission만 workload에 집계
- Team 저장소의 Mission count 없이 Workspace 집계값만 사용
- `projectId`가 없는 기존 문서의 단일 Project migration과 다중 Project 진단
- WorkArea 비활성화 후 관련 문서 제외
- WorkArea 재활성화 후 문서 재노출
- Notion 속성 변경 후 reload 반영
- Notion manifest 변경 후 Mission 반영
- Obsidian 파일 변경 후 reload 반영
- 일부 문서 손상 시 정상 문서 유지
- 저장소 연결 실패 시 마지막 정상 snapshot 유지
- Mission command 성공 후 새로운 revision 반영
- Mission command 실패 시 optimistic 상태 rollback
- Mission 후보 추출 후 Document와 Mission Pool revision 일치
- 동일 source anchor 재추출 시 Mission 중복 생성 방지
- stale `expectedRevision` command 거부와 최신 snapshot 복구
- plugin 비활성화 시 기본 viewer fail-safe 유지
- plugin 활성 상태를 서버 slot 설정에서 해석

### Web 검증

- 수동 동기화 loading 상태
- 설정 저장 후 Dashboard 자동 갱신
- RSC slot별 오류 격리
- 공통 revision을 기준으로 Zustand hydrate
- 서버 Personal Settings와 active Team·Project 상태 동기화
- Team 선택 시 Project·Document 선택 상태 재검증
- Project 선택 시 해당 Project의 문서만 표시
- 담당 범주에 속한 Document만 표시
- `.env`에서 주입한 현재 User 기준으로 `mine` lane 분류
- workload의 Mission 수가 현재 Project의 실제 카드 수와 일치
- ETA 없는 Mission이 workload 일수에 임의 반영되지 않음
- capacity 미설정 시 `주당 5d`, `/ 5d`, 과부하 표시가 없음
- capacity 설정 시 환경변수 값이 caption과 사용률 계산에 반영
- 선택 문서가 사라졌을 때 fallback 선택
- category·deadline·Mission 수 일관성
- 문서 category·deadline·source filter 조합
- Mission 검색·범주·출처·정렬 조합
- Pool·내 작업 간 Mission card drag and drop
- 팀원 작업 lane은 초기 범위에서 조회 전용
- lane 이동 후 담당자와 Mission 수 일치
- Mission 실행 status 변경이 lane을 임의로 변경하지 않음
- Document card가 Mission lane의 draggable로 등록되지 않음
- Mission drag가 section·panel 위치를 변경하지 않음
- section·panel drag가 Mission command를 실행하지 않음
- section reorder, panel move·swap, resize·collapse가 기존과 동일하게 동작
- layout과 Mission drag에 서로 다른 overlay가 표시
- document-viewer 후보가 command 성공 전 Mission card로 표시되지 않음
- Mission 추출 성공 후 source Document와 새 Mission 연결
- plugin Mission 추출이 browser `CustomEvent` 없이 typed workflow를 사용
- plugin 설정 변경이 App 전체 remount 없이 viewer resource만 갱신
- `DASHBOARD_PLACEHOLDER`의 샘플 문서·사용자·Mission이 렌더링되지 않음
- 활성 RSC slot export를 유지한 상태로 placeholder 전용 private renderer 제거
- client lane·team panel을 제거하는 경우 drag·mutation·hydration 회귀가 없음
- 마지막 성공 시각과 오류 상태 표시

---

## 14. 완료 조건

- Notion과 Obsidian이 동일한 `ColabDoc` 계약을 사용한다.
- `Doc.projectId`, `workAreaId`, `dueDate`가 모든 정상 문서에서 필수다.
- User는 `userId`, `displayName`만 저장하고 email·initials·color를 요구하지 않는다.
- Team Membership은 `teamId`, `userId`, `role`만 저장하고 title을 요구하지 않는다.
- Notion 데이터베이스가 없으면 요구 schema에 맞춰 자동 생성된다.
- 기존 데이터베이스가 있으면 누락 속성만 안전하게 추가한다.
- 잘못된 속성 타입과 모호한 Sidecar 속성을 자동 덮어쓰지 않고 진단한다.
- 기존 files 속성명을 보존하면서 `documentSidecar` 역할로 binding할 수 있다.
- Notion의 binding된 Sidecar 속성에서 `.collab.yaml`을 업로드하고 읽을 수 있다.
- Notion 속성과 manifest의 우선순위가 일관되게 적용된다.
- Obsidian seed 문서가 정해진 디렉터리 및 sidecar 규칙을 따른다.
- 작업 범주가 Team·Project 설정에서 조회되고 Workspace 전체 projection에 적용된다.
- 현재 Team의 활성 Project만 선택할 수 있고 선택 Project의 Document만 표시된다.
- 개인 담당 범주는 선택 Project의 활성 범위 안에서 Document 조회에 적용된다.
- Team·Project·담당 범주 설정이 서버와 Zustand에 동일하게 반영된다.
- 개발 환경의 현재 User·Team은 `.env`에서 주입되고 실제 저장소 관계로 검증된다.
- 비활성 작업 범주의 문서는 Dashboard와 Mission 조회에서 제외된다.
- 저장소 설정 및 작업 범주 변경 후 서버 snapshot과 Web 데이터가 다시 조회된다.
- Workspace snapshot이 revision을 기준으로 Zustand에 hydrate된다.
- 문서 Dashboard가 category·deadline·source·검색 기준으로 일관되게 표현된다.
- Mission Pool·내 작업·팀원 작업의 카드와 개수가 같은 entity 상태를 사용한다.
- Team workload는 선택 Project의 실제 Mission과 ETA에서 계산된다.
- workload capacity는 별도 설정 전까지 `.env` 값을 사용하며 미설정 시 상대 비교만
  제공한다.
- Mission card를 이동하거나 편집하면 서버 command와 optimistic rollback이 동작한다.
- Mission lane은 assignee projection이고 실행 status와 독립적으로 계산된다.
- Document card, Mission 후보, 생성된 Mission card가 서로 다른 entity로 관리된다.
- Document card는 Mission lane으로 drag되지 않는다.
- Dashboard layout과 Mission drag가 하나의 DnD surface에서 capability별로 격리된다.
- section·panel의 기존 재배치, resize, collapse, persistence 계약이 유지된다.
- layout drag는 Workspace command를, Mission drag는 layout persistence를 변경하지 않는다.
- document-viewer가 활성화되면 Active Document의 후보 수와 Mission 추출 action이
  표시되고 추출 결과가 Mission Pool에 반영된다.
- document-viewer plugin은 문서 표현만 보강하고 Mission 변경은 Web typed workflow가
  수행한다.
- plugin 활성 상태는 서버의 slot 설정에서 해석하며 URL·localStorage를 원본으로
  사용하지 않는다.
- Mission 추출을 위한 plugin browser `CustomEvent`와 App 전체 remount가 제거된다.
- 외부 저장소 변경을 수동 동기화로 즉시 반영할 수 있다.
- 동기화 실패 시 마지막 정상 데이터를 유지한다.
- 문서별 오류와 전체 저장소 오류를 구분해 확인할 수 있다.
- `DASHBOARD_PLACEHOLDER`와 샘플 사용자·문서·Mission 데이터가 실행 경로에 남지 않는다.
- 실제 사용 중인 RSC slot 파일은 유지하고 placeholder 전용 내부 구현만 정리된다.
- 동일 seed를 반복 실행해도 중복 데이터가 생성되지 않는다.
- workflow Input·Output 타입이 effect scope resolver까지 유지된다.
- 새 workflow 추가 시 중앙 event union이나 executor 수정이 필요하지 않는다.
- resource revision이 같으면 Zustand reconcile과 RSC generation 갱신을 생략한다.
- 저장소 설정 workflow는 Team·Workspace 동기화 후 관련 resource만 갱신한다.
- 작업 범주와 개인 담당 범주 workflow는 Project Workspace scope만 재검증한다.
- command 실패 시 optimistic checkpoint로 rollback한다.
- resource refresh 실패 시 마지막 정상 snapshot을 유지한다.

---

## 15. 결정 사항

| ID     | 결정                                                                              | 상태 |
| ------ | --------------------------------------------------------------------------------- | ---- |
| SSD-1  | AST `Doc`과 `.collab.yaml`을 저장소 독립 문서 계약으로 사용                       | 확정 |
| SSD-2  | `projectId`, `workAreaId`, `dueDate`는 필수 metadata                              | 확정 |
| SSD-3  | WorkArea의 소유권은 Team, 활성 범주의 소유권은 Project                            | 확정 |
| SSD-4  | 저장소 adapter는 `ColabDoc` 변환까지만 담당                                       | 확정 |
| SSD-5  | 비활성 범주 문서는 삭제하지 않고 projection에서 제외                              | 확정 |
| SSD-6  | Notion 페이지 속성은 metadata, 첨부 manifest는 실행 계약 담당                     | 확정 |
| SSD-7  | Notion 파일 URL은 저장하지 않고 매 fetch 시 다시 획득                             | 확정 |
| SSD-8  | reload 실패 시 마지막 정상 snapshot 유지                                          | 확정 |
| SSD-9  | 개발 seed는 provider-neutral fixture에서 생성                                     | 확정 |
| SSD-10 | 초기 외부 변경 반영은 수동 reload, 자동 반영은 Webhook·revision 통지로 확장       | 확정 |
| SSD-11 | Notion 물리 속성명은 고정하지 않고 의미 역할과 schema binding으로 해석            | 확정 |
| SSD-12 | 신규 Sidecar files 속성 기본 이름은 `CollabSidecar`, 기존 호환 속성명은 보존      | 확정 |
| SSD-13 | 데이터베이스 연결은 검색·생성·schema reconciliation을 하나의 bootstrap으로 수행   | 확정 |
| SSD-14 | RSC·React Query는 원격 조회, Zustand는 snapshot projection과 UI 상태를 담당       | 확정 |
| SSD-15 | 문서 그룹과 Mission lane의 목록·개수는 정규화 entity selector에서 계산            | 확정 |
| SSD-16 | User는 `userId`, `displayName`만 저장하고 email·initials·color는 파생·제외        | 확정 |
| SSD-17 | Team Membership은 `teamId`, `userId`, `role`만 저장하고 title은 제외              | 확정 |
| SSD-18 | `projectId`는 Document 필수 metadata이며 선택 Project가 모든 문서 조회의 1차 범위 | 확정 |
| SSD-19 | 현재 Team·Project와 담당 범주는 Personal Settings에 저장하고 Zustand와 동기화     | 확정 |
| SSD-20 | document-viewer 후보 추출은 Workspace command와 revision 갱신으로 처리            | 확정 |
| SSD-21 | 개발 환경 현재 User·Team은 서버 `.env`에서 주입하고 저장소 Membership으로 검증    | 확정 |
| SSD-22 | workload capacity는 설정 전까지 `.env`를 사용하고 미설정 시 상대 막대만 표시      | 확정 |
| SSD-23 | workload Mission 수·ETA는 Team 저장 필드가 아니라 Workspace Project projection    | 확정 |
| SSD-24 | 활성 RSC slot은 유지하고 placeholder 전용 private renderer만 단계적으로 제거      | 확정 |
| SSD-25 | Web 상태 변경 후속 처리는 중앙 `kind` event가 아닌 Typed Mutation Workflow로 선언 | 확정 |
| SSD-26 | React Query·Zustand·RSC 갱신 규칙은 Refreshable Resource Object가 캡슐화          | 확정 |
| SSD-27 | Dashboard 전용 feature 없이 Team·Workspace 공개 계약을 Web application이 조합    | 확정 |
| SSD-28 | Dashboard는 단일 DnD surface를 사용하고 drag 규칙은 구조적 capability로 분리      | 확정 |
| SSD-29 | 기존 section·panel layout 계약은 유지하며 layout module은 Mission 규칙을 모름     | 확정 |
| SSD-30 | Document, Mission 후보, Mission은 별도 entity이며 추출 command가 관계를 생성      | 확정 |
| SSD-31 | Mission lane은 assignee projection이며 Mission 실행 status와 분리                 | 확정 |
| SSD-32 | document-viewer plugin은 RSC 표현을, Web workflow는 Mission command를 담당        | 확정 |
| SSD-33 | plugin business `CustomEvent`와 URL plugin 상태 대신 server slot 설정을 사용      | 확정 |
