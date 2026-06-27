# 마이크로서비스 컴포넌트 아키텍처

단일 레포지토리 안에서 3개 도메인 서비스 컴포넌트(`workspace`, `agent`, `chat`) + 2개 사이드카 서비스(`report`, `tracker`)가 어떻게 경계를 갖고 협력하는지, 그리고 현재 in-process 구조에서 런타임 서비스 분리를 어떻게 고도화할지 방향을 정리한다.

> **모듈 통합 이력:**
> - `features/agent-runtime-workflow` → `features/goal` 흡수 완료 (AgentWorkflow 뷰 모델·projection)
> - `features/document` + `features/mission` + `features/goal` → `features/workspace-model` 통합 완료 (`@collab/feature-workspace`)

`chat-agent-goal-architect-direction.md`에서 결정한 헥사고날 캡슐화 원칙과 계약 정의를 기반으로, 이 문서는 **서비스 컴포넌트 분류 · 데이터 소유권 · 이벤트 버스 · 통신 프로토콜 · 빌드 파이프라인**에 집중한다.

---

## 1. 서비스 컴포넌트 분류 체계

세 가지 레이어로 구분한다.

```
레이어                 디렉터리          성격
─────────────────────────────────────────────────────────────────
도메인 서비스 컴포넌트  features/        애플리케이션의 핵심 도메인 모듈.
                                        단일 헥사고날 아키텍처(domain/application/adapters).
                                        React 어댑터(RSC/CSC) 포함.
                                        현재 브라우저 in-process 런타임.
                                        → 장기: 독립 런타임 분리 가능
                                        → workspace, agent, chat

사이드카 서비스         services/        도메인 외부의 부수적 인프라 서비스.
                                        서비스 메시에서 느슨하게 운영.
                                        독자적인 프레임워크(NestJS 등)로 관리.
                                        → report, tracker

공유 라이브러리         engine/          런타임 서비스가 아닌 컴파일 타임 의존 라이브러리.
                                        AST 컴파일, 문서 그래프, 프롬프트 엔진.
                                        어떤 서비스도 engine을 네트워크로 호출하지 않는다.
                                        → engine/ast, engine/graph, engine/prompt
```

### 실행 모듈 위치

각 도메인 서비스 컴포넌트를 독립 런타임으로 실행할 때는 `apps/` 하위에 실행 모듈을 작성한다. 기능 모듈의 `engine.ts`(Composition Root)는 도메인 조립 책임을 유지하고, `apps/`의 실행 모듈은 프레임워크 바인딩과 서버 진입점 역할만 한다.

```
apps/
  web/                ← Vite 앱 (RSC 진입점, UI 조합)
    components/
      chat/           ← chat RSC 컴포넌트 실행 모듈
      workspace/      ← workspace RSC 컴포넌트 실행 모듈
      agent/          ← agent RSC 컴포넌트 실행 모듈
  services/
    report/           ← report NestJS 서버 진입점 (gRPC, port 5001)
    tracker/          ← tracker NestJS 서버 진입점 (gRPC, port 5002)
    chat/             ← chat NestJS 서버 진입점 (WebSocket, port 3001) ✅ 구현 완료
    goal/             ← goal NestJS 서버 진입점 (REST + Dapr, port 3002) ✅ 구현 완료

features/             ← 도메인 로직 + React 어댑터 (프레임워크 독립)
services/             ← 사이드카 도메인 로직 (프레임워크 독립)
engine/               ← 공유 라이브러리
```

---

## 2. 각 서비스 컴포넌트 정의

### 2-1. 도메인 서비스 컴포넌트 (`features/`)

| 모듈 | 런타임 역할 | 쓰기 주체 | 읽기 주체 |
|---|---|---|---|
| `workspace` | Document 뷰모델 조회 · Mission 편집·배포 · Goal 상태 조회 · AgentWorkflow 타임라인 | 사용자 UI | 브라우저 |
| `agent` | WorkflowDeclaration·AgentDefinition 선언, 품질 루프 | 사용자 UI + Worker Thread | 브라우저 |
| `chat` | 채팅 채널, AI 실행, 조정 요청 처리 | 사용자 메시지 + AI 스트리밍 | 브라우저 |

> `@collab/feature-workspace` 패키지는 세 개의 entry point를 제공한다:
> - `.` (`index.ts`) — 도메인 타입 + 애플리케이션 포트만 (어댑터 미포함)
> - `./engine` (`engine.ts`) — Composition Root: 어댑터 생성 + use-case 조립
> - `./react` (`react.ts`) — React UI 액션 타입 + GraphQL 리졸버 (JSX 컴포넌트는 번들러 직접 소비)

### 2-2. 사이드카 서비스 (`services/`) — CQRS 쌍

`report`와 `tracker`는 동일 저장소에 대한 CQRS 패턴으로 구성된 한 쌍이다.

```
services/reporting   ← Write side + 내부 Reader
  역할:
    - 문서 그래프 정보 전처리 (engine AST → Report 도메인 투영)
    - 이벤트 소싱 저장소(ReportEventJournal)에 기록
    - ReportCommandPort: 외부 공개 (쓰기 계약)
    - ReportReaderPort: 내부 전용 — 외부에 노출하지 않음
    - services/provenance가 로컬 브리지로만 접근 가능

services/provenance  ← Read/Trace side
  역할:
    - 이증(provenance) 경로 추적 (TraceEvidence, TracePublication)
    - 읽기는 report의 내부 ReportReaderPort 브리지만 사용
    - 외부 공개: TraceEvidence, TracePublication (읽기 계약만)
```

**ReportReader 노출 금지 원칙:**

```
❌ 외부 서비스가 ReportReaderPort를 직접 호출하는 것은 금지
✅ tracker만 services/ 내부 브리지를 통해 접근 가능
✅ 외부 소비자가 report 내용을 읽어야 할 경우 tracker의 TraceResult를 사용

이유: report 저장소 스키마 변경이 외부 소비자 코드로 전파되는 것을 막음.
      CQRS 경계를 유지해 write/read 모델을 독립적으로 발전시킬 수 있음.
```

---

## 3. 데이터 소유권과 저장소 전략

`chat`과 `goal`은 서로 다른 저장소를 사용한다. 두 모듈이 다루는 데이터의 **생명주기와 접근 패턴**이 근본적으로 다르기 때문이다.

### chat — 실시간 저장소

```
데이터 특성:
  - 진행 중인 조정(AdjustmentSurface): 실행 흐름 안에서 유동적으로 변함
  - 채팅 메시지·교환: 스트리밍 이벤트 순서 보장 필요
  - 실행 상태(Execution): 현재 AI 실행 진행 정도

요구사항:
  - 낮은 지연 (조정 UI의 즉각적 반영)
  - Pub/Sub 구독 지원 (실행 이벤트 스트리밍)
  - 탭/세션 기간 동안만 유지되어도 무방

현재 선택: In-Memory (Map 기반)
미래 전환: Redis (Pub/Sub + 키-값 저장)
  전환 조건: 서버 런타임 분리 또는 다중 탭/사용자 지원 필요 시
```

### goal — 문서 저장소

```
데이터 특성:
  - 완료된 조정(AdjustmentRequest): 불변 이력 — 조회 모델
  - 예정된 조정(pendingDecisions): 다음 실행 전 결정 사항
  - GoalWorkspace: engine AST + 조정 이력의 projection

요구사항:
  - 일관된 읽기 (goal status 판정이 항상 최신 이력 반영)
  - 계층 구조 쿼리 (Mission → Goal → Step)
  - 세션 간 영속성 (페이지 새로고침 후에도 유지)

현재 선택: engine PreparedDocumentGraph (in-process 읽기) +
           InMemoryShareSessionStore (조정 응답 merge)
미래 전환: Document DB (MongoDB / Firestore)
  전환 조건: 서버 런타임 분리 또는 조정 이력 영속화 필요 시
```

### 저장소 경계 원칙

```
chat ──write──▶ AdjustmentSession (실시간 저장소)
                    ↓ (이벤트 발행)
               [이벤트 버스]
                    ↓ (WorkflowAdjustmentSettled 이벤트)
goal ──read───▶ GoalWorkspace projection 갱신 (문서 저장소)

chat은 goal의 저장소를 직접 읽거나 쓰지 않는다.
goal은 chat의 저장소를 직접 읽거나 쓰지 않는다.
두 저장소 간 동기화는 이벤트 버스를 통해서만 이루어진다.
```

---

## 4. 이벤트 버스 아키텍처

### 필요성: sub-agent 조정 결정 → workspace 반영

사용자가 sub-agent UI에서 조정 선택지를 고르면 agent-workflow가 변경되고, 이 변경이 goal workspace에 즉시 반영되어야 한다. 현재 in-process 공유 상태(InMemoryShareSessionStore)로는 서비스 경계가 분리될 때 이 동기화가 불가능해진다.

```
[현재 흐름 — in-process 공유 상태]
  사용자 → chat.SubmitAdjustment
    → AdjustmentResolver → InMemoryShareSessionStore.recordFeedback()
    → 다음 GetGoalWorkspace 호출 시 merge (동기 조회)

[문제점]
  - chat과 goal이 같은 프로세스 메모리를 공유해야만 동작
  - 서비스 분리 시 InMemoryShareSessionStore를 공유할 수 없음
  - sub-agent UI에서 선택 후 workspace가 즉시 갱신되지 않을 수 있음
```

### 이벤트 버스 도입 후 흐름

```
                  WorkflowAdjustmentSettled 이벤트 파이프라인
┌──────────────────────────────────────────────────────────────────┐
│                                                                  │
│  [1] 사용자 조정 결정                                             │
│      sub-agent UI → chat.SubmitAdjustment                        │
│                           ↓                                      │
│  [2] 조정 응답 기록                                               │
│      AdjustmentResolver → chat 실시간 저장소에 기록              │
│                           ↓                                      │
│  [3] 이벤트 발행                                                  │
│      EventBus.publish(WorkflowAdjustmentSettled {                │
│        adjustmentRequestId,                                      │
│        goalId,                                                   │
│        workflowId,                                               │
│        response,                                                 │
│        settledAt,                                                │
│      })                                                          │
│                           ↓                                      │
│  [4] goal 구독 처리                                               │
│      goal: onWorkflowAdjustmentSettled(event)                    │
│        → GoalWorkspaceProjection.invalidate(goalId)              │
│        → 문서 저장소에 조정 이력 기록                             │
│                           ↓                                      │
│  [5] workspace 갱신                                               │
│      GetGoalWorkspace 다음 호출 → 최신 조정 이력 반영            │
│      (또는 실시간 구독 시 즉시 push)                              │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

### 이벤트 스키마

```typescript
// chat이 발행하는 이벤트
WorkflowAdjustmentSettled {
  adjustmentRequestId: string;
  goalId: string;
  workflowId: string;
  stepId?: string;
  response: AdjustmentResponse;        // option_selected | form_submitted
  responderId: string;
  settledAt: Date;
}

// agent가 발행하는 이벤트 (품질 루프 완료 시)
WorkflowDeclarationImproved {
  declarationId: string;
  workflowId: string;
  changeDescription: string;
  appliedAt: Date;
}

// goal이 구독하는 이벤트
//   WorkflowAdjustmentSettled → GoalWorkspace projection 갱신
//   WorkflowDeclarationImproved → 다음 실행에서 개선된 워크플로우 반영
```

### 이벤트 버스 구현 전환 경로

```
현재 (in-process 공유 상태)
  InMemoryShareSessionStore 직접 참조
  → 단일 프로세스, 즉시 일관성

Phase 2 — In-Process EventBus (AD-10 확정)
  application 계층에 EventBus 포트만 정의
  구현체: @nestjs/event-emitter 기반 어댑터
  chat.adapters: EventBus.publish(WorkflowAdjustmentSettled)
  goal.adapters: EventBus.subscribe(WorkflowAdjustmentSettled, handler)
  → 서비스 경계 확립, 저장소 분리 준비

  [보류 구현체]
    RxJS Subject: workflow/saga 스트림 처리 요구가 명확해질 때 도입
    @nestjs/cqrs EventBus: Command/Query/Event Handler 규약을 공식 아키텍처로 채택 시
    mitt: NestJS 런타임에서 우선순위 낮음

Phase 3 — 번들러·서버 도입 후
  Redis Pub/Sub 또는 BullMQ
  → 다중 탭·다중 사용자, 서버 런타임 분리

Phase 4 — 이벤트 소싱 (AD-13 — 워크플로우 재생 필요 여부 확인 후)
  Kafka / EventStoreDB
  → 워크플로우 변경 이력 영구 추적, 재생(replay) 가능
  범위: AdjustmentSettled 이벤트만 먼저 적용 → 전체 실행 이벤트는 재생 요구 확정 시
```

---

## 5. 통신 프로토콜과 런타임 환경

### 5-1. UI inbound 계약과 React 구현

각 `features/` 모듈은 `adapters/inbound/ui/` 하위에 프레임워크 비의존 UI action과
state 계약을 보유한다. 실제 React 컴포넌트와 렌더링 lifecycle은 `apps/web/react`가
소유한다.

```
계층                         소유 위치
────────────────────────────────────────────────────────────────────
UI action/state 계약         features/*/adapters/inbound/ui
공개 UI 계약 진입점          features/*/ui.ts
React Server Component       apps/web/react/src/components/**/*.server.tsx
React Client Component       apps/web/react/src/**/*.client.tsx
페이지와 슬롯 조합           apps/web/react/src/pages/*

빌드 환경 결정 (AD-12):
  Vite RSC 방식 채택 — Next.js App Router 미사용
  이유: 기존 Vite 생태계 유지, App Router 종속성 없이 RSC 도입
  현재 상태:
    React 19 + @vitejs/plugin-rsc
    Dashboard가 /dashboard.rsc payload 소비
    adapters/inbound/react/*.ts 는 ./ui 이전 import 호환용 재수출만 유지
    이전 JSX prototype은 apps/web/react/src/legacy/service-components로 이동
```

### 5-2. 서비스별 통신 프로토콜 결정

| 서비스 | 현재 상태 | 장기 목표 |
|---|---|---|
| `workspace` | ✅ NestJS REST 서버 (port 3002) + Dapr pubsub 구독 | REST / GraphQL 확장 |
| `chat` | ✅ NestJS WebSocket 서버 (port 3001) + Dapr pubsub 발행 | WebSocket 유지, 수평 확장 |
| `goal` | 비활성 레거시. workspace로 통합됨 | 별도 런타임으로 재활성화하지 않음 |
| `agent` | In-process + Worker Thread | gRPC (품질 루프 분리) |
| `report` | ✅ NestJS gRPC 서버 (port 5001) | gRPC 유지 |
| `tracker` | ✅ NestJS gRPC 서버 (port 5002) | gRPC 유지 |

### 5-3. RSC 진입점 계약

`apps/web/react`의 Server Component는 runtime service의 공개 client 계약을 통해
데이터를 조합한다:

```typescript
// apps/web/react/src/components/workspace/mission-workspace.server.tsx
import { cache } from 'react';
import {
  createWorkspaceServiceClient,
} from '@collab/service-workspace/client';

const client = createWorkspaceServiceClient({
  baseUrl: process.env.WORKSPACE_SERVICE_URL ?? 'http://localhost:3002',
});

export const fetchMissionWorkspace = cache(
  (missionId: string) => client.getMissionSummary(missionId),
);

// 원칙:
//   apps/services/workspace-api가 feature Composition Root를 호출한다
//   Web RSC는 @collab/service-workspace/client만 호출한다
//   DTO/transport 계약은 services/workspace-contracts가 소유한다
//   React 렌더링과 Suspense/Error Boundary는 apps/web/react가 소유한다
```

---

## 6. 모노레포 빌드 파이프라인

### 빌드 의존 그래프

```
engine/          ← 의존 없음 (최하위)
    ↓
features/*       ← engine만 import (타 features 금지)
    ↓
services/*       ← engine + 허용된 features 타입만 import
    ↓
apps/web/react   ← @collab/service-*/client + @collab/feature-*/ui
apps/services/*  ← @collab/service-*/engine + @collab/feature-workspace/engine 진입점만 import
```

### 패키지 경계 전략

번들러 도입 시 각 모듈을 독립 패키지로 관리한다.

```
engine/            → @collab/engine
features/
  workspace/       → @collab/feature-workspace  (document + mission + goal 통합)
  chat/            → @collab/feature-chat
  agent/           → @collab/feature-agent
services/
  workspace/       → @collab/service-workspace
  report/          → @collab/service-report
  tracker/         → @collab/service-tracker

apps/
  web/react/       의존: @collab/service-workspace/client, feature별 ./ui 계약
  services/chat/   → @collab/app-chat    (NestJS WebSocket, port 3001)
  services/workspace-contracts/ → @collab/app-workspace (NestJS REST + Dapr, port 3002)
  services/reporting/ → @collab/app-report  (NestJS gRPC, port 5001)
  services/provenance/→ @collab/app-tracker (NestJS gRPC, port 5002)
```

---

## 7. 피트니스 함수

서비스 경계와 아키텍처 결정을 자동으로 검증하는 검사 스크립트.

```bash
# ── 도메인 계층 금지 의존 ────────────────────────────────────────────

# features/* 도메인·애플리케이션 레이어가 타 features 패키지를 import 금지
grep -rn "@collab/feature-" features/*/domain features/*/application \
  --include="*.ts"

# services/* 도메인·애플리케이션이 features/* 직접 import 금지
grep -rn "@collab/feature-" services/*/domain services/*/application \
  --include="*.ts"

# ── Composition Root 격리 ────────────────────────────────────────────

# engine.ts 외부에서 adapter 직접 생성 금지
grep -rn "createEngine\|createOpenAI\|createInMemory" \
  features/*/domain features/*/application --include="*.ts"

# apps/web가 feature-workspace 내부 adapters 직접 import 금지 (engine·index·react만)
grep -rn "from '@collab/feature-workspace/adapters\|from '@collab/feature-workspace/domain\|from '@collab/feature-workspace/application" \
  apps/web --include="*.ts" --include="*.tsx"

# ── CQRS 경계 (report/tracker) ──────────────────────────────────────

# ReportReaderPort가 services/reporting 외부로 노출되지 않는지 확인
grep -rn "ReportReaderPort\|ReportReader" \
  features/ apps/ --include="*.ts" | grep -v "services/provenance"

# tracker가 services/reporting의 내부를 adapters 경유 없이 직접 import 금지
grep -rn "from.*services/reporting/domain\|from.*services/reporting/application" \
  services/provenance --include="*.ts"

# ── 저장소 경계 (chat ↔ workspace 독립) ─────────────────────────────

# workspace가 chat의 저장소(share-session-store)를 직접 import 금지
grep -rn "from.*features/conversation/adapters/outbound/in-memory" \
  features/workspace-model --include="*.ts"

# chat이 workspace의 저장소를 직접 import 금지 (ACL 어댑터 경유만 허용)
grep -rn "from '@collab/feature-workspace/adapters/outbound" \
  features/conversation --include="*.ts" | grep -v "create-goal-workflow-registry"

# ── 이벤트 버스 경계 ─────────────────────────────────────────────────

# chat이 workspace의 domain/application을 직접 import 금지
# (이벤트 발행 후 workspace는 자체적으로 처리해야 함)
grep -rn "from '@collab/feature-workspace/domain\|from '@collab/feature-workspace/application" \
  features/conversation --include="*.ts"

# ── Worker Thread 경계 ───────────────────────────────────────────────

# Worker 직접 생성은 engine.ts에서만
grep -rn "new Worker" features/agent-runtime --include="*.ts" \
  | grep -v "engine.ts\|worker.ts"
```

---

## 8. 아키텍처 결정 목록

| # | 결정 | 내용 | 상태 |
|---|---|---|---|
| AD-1 | 서비스 컴포넌트 분류 체계 | `features/` = 도메인 서비스 컴포넌트, `services/` = 사이드카, `engine/` = 공유 라이브러리 | ✅ 확정 |
| AD-2 | 실행 모듈 위치 | React RSC/CSC는 `apps/web/react`, 독립 NestJS 런타임은 `apps/services/` | ✅ 확정 |
| AD-3 | Report + Tracker CQRS | Report = Write side + 내부 Reader, Tracker = Read/Trace side. `ReportReaderPort` 외부 미노출 | ✅ 확정 |
| AD-4 | chat 저장소 | 실시간 저장소 (현재 In-Memory → 미래 Redis). 진행 중인 조정·실행 상태 소유 | ✅ 확정 |
| AD-5 | goal 저장소 | 문서 저장소 (현재 engine AST merge → 미래 Document DB). 완료·예정 조정 이력 소유 | ✅ 확정 |
| AD-6 | 이벤트 버스 도입 | `WorkflowAdjustmentSettled` 이벤트로 chat → goal 동기화. In-Process EventBus로 시작 | ✅ 확정 |
| AD-7 | RSC 프로토콜 | React 구현은 Web이 소유. RSC는 공개 runtime service client 또는 Composition Root만 호출 | ✅ 확정 |
| AD-8 | engine = 공유 라이브러리 | engine은 네트워크 서비스가 아닌 컴파일 타임 의존. 어떤 서비스도 engine을 원격 호출하지 않음 | ✅ 확정 |
| AD-9 | sub-agent 조정 → workspace 갱신 | WorkflowAdjustmentSettled 이벤트 버스 경유. chat과 goal 저장소 직접 공유 금지 | ✅ 확정 |
| AD-10 | EventBus 포트·구현체 | application 계층 = EventBus 포트만 정의. NestJS 런타임 = @nestjs/event-emitter 어댑터. RxJS·@nestjs/cqrs·mitt 는 조건부 도입 | ✅ 확정 |
| AD-11 | goal projection 갱신 트리거 | agent-workflow 변경(WorkflowAdjustmentSettled 수신) 시 EventBus 구독 즉시 갱신. 정적 조회는 요청 시 재계산 유지 | ✅ 확정 |
| AD-12 | RSC 빌드 환경 | Vite RSC 채택. Next.js App Router 미사용. Vite 생태계 유지 | ✅ 확정 |
| AD-13 | 워크플로우 이벤트 소싱 범위 | agent-workflow 변경(WorkflowAdjustmentSettled 포함)마다 이벤트 소싱 적용. 모든 작업 완료(goalFulfilled) 시 이벤트 스트림을 영속성 저장소(Report)에 부가 자료로 저장 | ✅ 확정 |
| AD-14 | gRPC 전환 순서 | report·tracker 먼저 독립 서버 분리 → 이후 agent 분리. 나머지 features는 서버 런타임 도입 결정 후 | ✅ 확정 |
| AD-15 | chat 저장소 = Dapr statestore | chat 실시간 저장소로 Dapr statestore(Redis) 채택. `DaprShareSessionStore` 어댑터 구현 완료. 포트(`ShareSessionRecorder`)는 무변경 | ✅ 완료 |
| AD-16 | agent-workflow → goal 흡수 | `features/agent-runtime-workflow` 삭제. AgentWorkflow 뷰 모델·projection·테스트·fitness가 `features/goal`로 통합 | ✅ 완료 |
| AD-17 | feature-workspace 단일 헥사고날 모듈 | `features/document` + `features/mission` + `features/goal` → `@collab/feature-workspace` 단일 패키지로 통합. domain/application/adapters 하나의 헥사고날 구조 안에서 세 도메인을 표현. entry point: `.`(도메인 타입+포트), `./engine`(Composition Root), `./react`(UI 타입+GraphQL) | ✅ 완료 |
| AD-18 | EventBus = Dapr pubsub | In-Process EventBus 대신 Dapr pubsub(Redis) 채택. `DaprEventPublisher`(chat 발행), `DaprSubscriptionController`(goal 구독) 구현 완료. Phase 2~3 목표 달성 | ✅ 완료 |

---

## 9. 구현 로드맵 (Phase 1–5)

현재 in-process 공유 상태에서 이벤트 버스 기반 아키텍처로 전환하는 단계별 계획.

### ✅ Phase 1 — EventBus 포트 + 이벤트 스키마 정의 (완료)

**목표:** 모듈이 서로를 모른 채 이벤트를 교환하는 계약 수립.

```
완료 파일:
  features/conversation/application/ports/outbound/event-publisher.ts
    EventPublisher { publish(event: DomainEvent): Promise<unknown> }

  features/conversation/domain/events/workflow-adjustment-settled.ts
    WorkflowAdjustmentSettled { adjustmentRequestId, goalId, workflowId, stepId?,
                                 response, responderId, settledAt }

  features/workspace-model/application/ports/inbound/workflow-event-listener.ts
    WorkflowEventListener { onAdjustmentSettled(event): void }

  features/workspace-model/application/ports/outbound/workflow-event-journal.ts
    WorkflowEventJournal { append, getAll, flush }
```

### ✅ Phase 2 — chat: SubmitAdjustment → Dapr pubsub 발행 (완료)

**목표:** SubmitAdjustment 완료 후 WorkflowAdjustmentSettled 이벤트 발행. In-Process 대신 Dapr pubsub(Redis) 채택 (AD-18).

```
완료 파일:
  features/conversation/adapters/outbound/event/dapr-event-publisher.ts
    → DaprEventPublisher: EventPublisher 구현체 (Dapr pubsub 발행)
    → DaprPubSubClientLike 타입으로 DaprClient 추상화

  apps/services/chat-gateway/  → @collab/app-chat NestJS WebSocket 서버 (port 3001)
    → DaprEventPublisher 주입 + socket.io Gateway
```

### ✅ Phase 3 — workspace: Dapr pubsub 구독 + projection 갱신 (완료)

**목표:** WorkflowAdjustmentSettled 수신 시 GoalWorkspace projection 즉시 갱신. chat과 workspace 간 직접 공유 상태 완전 제거.

```
완료 파일:
  features/workspace-model/adapters/inbound/event/workflow-adjustment-listener.ts
    → createWorkflowAdjustmentListener: GoalWorkspaceCache.invalidate(goalId)

  features/workspace-model/application/workspace-cache.ts
    → GoalWorkspaceCache: Map<goalId, GoalWorkspace> + feedback 캐시

  apps/services/workspace-api/  → @collab/app-workspace NestJS REST 서버 (port 3002)
    → DaprSubscriptionController: POST /workflow-events (Dapr pubsub 구독)
    → WorkspaceController: GET /workspace/goal, /workspace/mission,
      /workspace/mission-summary
```

### ✅ Phase 4 — WorkflowEventJournal + goalFulfilled 시 Report 플러시 (완료)

**목표:** agent-workflow 변경마다 이벤트 소싱. 완료 시 Report 서비스에 부가 자료 저장.

```
완료 파일:
  features/workspace-model/adapters/outbound/memory/in-memory-workflow-event-journal.ts
  features/workspace-model/adapters/outbound/report/report-evidence-flusher.ts
  features/workspace-model/domain/events/goal-fulfilled.ts

이벤트 흐름:
  WorkflowAdjustmentSettled → WorkflowEventJournal.append()
  GoalFulfilled → ReportEvidenceFlusher.flush(workflowId)
               → Report.attachEvidence + Report.captureWorkflowSnapshot
```

### Phase 5 — 모노레포 모듈 통합 + 서비스 구조 정비

**목표:** 세 개 features 패키지를 단일 workspace로 통합. 서비스 실행 모듈 분리 정착.

```
✅ 완료:
  features/document + features/mission + features/goal → features/workspace-model
    → @collab/feature-workspace (단일 헥사고날 모듈, AD-17)
  apps/services/chat-gateway  (@collab/app-chat)  ← NestJS WebSocket
  apps/services/workspace-api  (@collab/app-workspace)  ← NestJS REST + Dapr
  services/workspace-contracts  (@collab/service-workspace)
    ← 직렬화 DTO + Web RSC용 transport client
  apps/services/goal
    ← root workspace에서 제외된 비활성 레거시 소스

다음 단계:
  workspace Dashboard overview query 확장
    → 다중 Mission/Document projection을 명시적 DTO로 제공
  features/agent-runtime 런타임 분리 (apps/services/agent)
    → Worker Thread → gRPC 서버로 전환
```

### 구현 순서와 의존 관계

```
Phase 1  EventBus 포트 + 이벤트 스키마        ✅ 완료
    ↓
Phase 2  chat Dapr pubsub 발행 + NestJS 서버  ✅ 완료
    ↓
Phase 3  workspace Dapr pubsub 구독 + cache   ✅ 완료 (sub-agent 조정 → workspace 갱신 동작)
    ↓
Phase 4  이벤트 저널 + Report 플러시           ✅ 완료
    ↓
Phase 5  모듈 통합 + 서비스 구조 정비          ✅ 완료
    ↓
Next     workspace overview/agent 런타임 확장   미정 (요구사항 확정 후)
```

---

## 10. 보류 항목

확정은 했으나 도입 조건이 충족되지 않아 구현을 보류한 결정.

| # | 항목 | 도입 조건 |
|---|---|---|
| D-1 | RxJS Subject (EventBus 구현체) | workflow/saga 스트림 처리 요구가 명확해질 때. 현재 Dapr pubsub으로 충분 |
| D-2 | @nestjs/cqrs EventBus | Command/Query/Event Handler 규약을 공식 아키텍처로 채택할 때 |
| D-3 | workspace Document DB 전환 | 서버 런타임(apps/services/workspace-api) 도입 또는 조정 이력 영속화 필요 시 |
| D-4 | workspace Dashboard overview | 다중 Mission/Document를 한 요청에서 조회할 필요가 생길 때 |
| D-5 | apps/services/agent 분리 | Worker Thread 병렬 실행 한계 도달 또는 gRPC 품질 루프 분리 요구 시 |
