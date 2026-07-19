# Service/App Responsibility Refactor Plan

이 문서는 현재 확인된 개별 모듈의 책임 중복, 문제 코드 패턴, 리팩토링 순서를 정리한다.
목표는 배포 앱과 도메인/계약 모듈의 책임을 분리해, 각 모듈이 자신의 설계 의도에 맞게 사용되도록 만드는 것이다.

기준 문서:

- `artifacts/agents/refactor/skill/domain-collaboration-refactor/references/collaboration-first-modeling.md`
- `artifacts/agents/refactor/skill/hexagonal-project-structure/references/structure-drift-patterns.md`

이 문서는 모듈 이름 변경 계획이 아니라, 이름 정리 이후 각 모듈 내부 구조와 책임을 재분배하기 위한 실행 계획이다.

---

## 0. 진행 현황

| 단계   | 상태    | 내용                                                                                                                                             |
| ------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Step 1 | 완료    | `services/plugin-catalog`와 `apps/services/plugin-catalog-app`를 `plugin_catalog.v1` / `PluginCatalogService` / `GetSlotPluginMap` 기준으로 정렬 |
| Step 2 | 완료    | `services/provenance`와 `apps/services/provenance-app`의 서비스 경계를 `provenance.v1` / `ProvenanceService` 기준으로 정렬                       |
| Step 3 | 완료    | `services/reporting`와 `apps/services/report`의 composition/event-sourcing/use-case 경계 정리 및 NestJS CQRS runtime adapter 도입                |
| Step 4 | 완료    | `apps/services/team-api`의 team storage/DTO/provider 책임 이동                                                                                   |
| Step 5 | 완료    | `apps/services/workspace-api`의 workspace projection/storage 책임 이동 및 NestJS CQRS runtime adapter 도입                                       |
| Step 6 | 진행 중 | `apps/services/chat-gateway` gateway 책임 분해                                                                                                   |

---

## 1. 리팩토링 원칙

### 1-1. 책임 소유권

- `services/*`는 도메인 서비스 또는 contract/client의 소유권을 가진다.
- `apps/services/*`는 배포 가능한 NestJS/gRPC/WebSocket/RSC runtime이다.
- 배포 앱은 controller, gateway, bootstrap, module wiring, runtime adapter 조립만 담당한다.
- 도메인 규칙, 상태 전이, projection 계산, 저장소 정책, DTO 계약은 배포 앱이 아니라 소유 모듈로 이동한다.

### 1-2. 합치는 기준

여기서 "합친다"는 물리 디렉터리를 합친다는 뜻이 아니다.
같은 책임이 `services/*`와 `apps/services/*`에 나뉘어 있으면, 책임 소유권을 하나로 합친다는 뜻이다.

예:

```text
apps/services/team-api/store/team-record.ts
  -> team domain 또는 team contract 소유인지 판별
  -> 소유 모듈로 이동
  -> team-api는 해당 public API를 import해 조립만 수행
```

### 1-3. 이동 판단

다음 신호가 있으면 앱에서 소유 모듈로 이동할 후보로 본다.

- 앱 내부 파일이 비즈니스 개념 타입을 정의한다.
- controller/gateway가 상태 전이, variant 분기, projection 계산을 수행한다.
- 앱 내부에서 외부 저장소 schema와 도메인 DTO를 함께 해석한다.
- 같은 DTO가 contract package와 앱 내부에 중복 정의되어 있다.
- 파일명이 `*.controller.ts`, `*.gateway.ts`인데 use-case 호출보다 domain 계산이 많다.
- 앱 내부 adapter가 특정 feature/service의 outbound port 구현에 가깝다.

---

## 2. 현재 발견된 문제 패턴

### 2-1. `apps/services/chat-gateway`

문제 신호:

- `chat.gateway.ts`가 약 3,100 LOC로 비대하다.
- WebSocket transport, prompt 구성, context hydration, approval, workspace edit plan, session recall, subagent run 관리가 한 파일에 섞여 있다.
- `features/conversation`과 `features/agent-runtime`의 application/use-case로 내려가야 할 협력이 gateway 안에 남아 있다.

리팩토링 방향:

- gateway는 WebSocket 메시지 수신/송신과 use-case 호출만 담당한다.
- context hydration은 `features/agent-runtime` adapter/use-case 경계로 이동한다.
- chat session, instruction, execution coordination은 `features/conversation` use-case를 중심으로 정리한다.
- workspace edit approval은 별도 application 협력으로 분리한다.

### 2-2. `apps/services/team-api`

문제 신호:

- `store/` 내부에 team record, personal settings, plugin settings, Notion/Obsidian adapter가 섞여 있다.
- 일부 타입은 `services/team-contracts`와 중복되거나 contract 후보로 보인다.
- 일부 저장소 구현은 `features/team-collaboration`의 outbound adapter에 가깝다.

리팩토링 방향:

- DTO와 HTTP client 계약은 `services/team-contracts`에 둔다.
- Team/Project/WorkArea 저장소 port와 adapter는 `features/team-collaboration`으로 이동한다.
- `team-api`는 controller와 Nest provider wiring만 담당한다.
- local tools controller는 team domain과 별개 runtime capability인지 별도 분리 후보로 본다.

### 2-3. `apps/services/workspace-api`

문제 신호:

- workspace projection, document storage, mission overlay 정책이 앱 내부에 크다.
- `workspace-projection.ts`, `workspace-read.repository.ts`, Notion/Obsidian adapter가 앱 runtime에 응집되어 있다.
- `services/workspace-contracts`와 `features/workspace-model` 사이의 소유 경계가 흐려질 수 있다.

리팩토링 방향:

- serializable DTO 계약은 `services/workspace-contracts`에 유지한다.
- document/mission/goal workspace projection 규칙은 `features/workspace-model`로 이동한다.
- Notion/Obsidian storage adapter는 `features/workspace-model/adapters/outbound/*` 후보로 둔다.
- `workspace-api`는 REST/RSC/Dapr inbound adapter와 provider wiring만 유지한다.

### 2-4. `services/plugin-catalog`와 `apps/services/plugin-catalog-app`

문제 신호:

- 기능 책임은 작고 비교적 선명하지만, 내부 이름에 과거 `plugin-settings`가 남아 있다.
- `create-plugin-settings-sidecar.ts`, `plugin-settings-grpc-adapter.ts`, `plugin-settings.proto`, `plugin-settings-fitness.mjs`가 현재 module intent와 어긋난다.
- `sidecar`는 runtime 형태를 드러내는 이름이므로 composition 이름으로도 점진 정리가 필요하다.

리팩토링 방향:

- `plugin-catalog` naming으로 파일, 타입, factory를 정렬한다.
- composition은 `createPluginCatalogService`처럼 capability 중심 이름으로 바꾼다.
- app controller도 `PluginCatalogController`로 정렬한다.
- 이 모듈을 이후 서비스 리팩토링의 기준 샘플로 만든다.

### 2-5. `services/provenance`와 `apps/services/provenance-app`

문제 신호:

- 내부에 `tracker` 용어가 많이 남아 있다.
- proto package, controller, composition, fitness가 provenance bounded context와 완전히 정렬되지 않았다.

리팩토링 방향:

- gRPC compatibility를 고려해 TS 파일명과 composition naming부터 정렬한다.
- proto package/method naming 변경은 app client 영향 범위를 확인한 뒤 별도 단계로 진행한다.
- diagnostic code의 `tracker.*` prefix는 외부 관찰 계약인지 내부 코드인지 판별한 뒤 이동한다.

### 2-6. `services/reporting`와 `apps/services/report`

문제 신호:

- 책임 구조는 비교적 안정적이지만 `sidecar` composition naming이 남아 있다.
- report app은 현재 gRPC/HTTP/RSC runtime으로 잘 분리되어 있으나, RSC view adapter가 어느 정도 앱 내부 projection을 수행한다.

리팩토링 방향:

- `create-report-sidecar.ts`를 `create-report-composition.ts`로 정리한다.
- document snapshot은 direct record patch가 아니라 Report event stream으로 기록한다.
- app report의 deploy orchestration은 `services/reporting` application use-case로 이동한다.
- app report의 RSC adapter는 page/view composition인지 service adapter인지 후속 단계에서 계속 점검한다.
- reporting domain/application/adapters 구조는 기준점으로 유지한다.

---

## 3. 실행 순서

### Step 1. `services/plugin-catalog` 기준 샘플화

목표:

- 과거 `plugin-settings` 명명 제거
- `sidecar` composition 이름 제거
- domain/application/adapters/composition/public API/fitness 패턴을 작은 모듈에서 확정

작업:

- `plugin-settings-grpc-adapter.ts` -> `plugin-catalog-grpc-adapter.ts`
- `plugin-settings.proto` -> `plugin-catalog.proto`
- `plugin-settings-grpc-client.ts` -> `plugin-catalog-grpc-client.ts`
- `create-plugin-settings-sidecar.ts` -> `create-plugin-catalog-service.ts`
- `plugin-settings-fitness.mjs` -> `plugin-catalog-fitness.mjs`
- `createPluginSettingsEngine` -> `createPluginCatalogEngine`
- `PluginSettingsController` -> `PluginCatalogController`
- gRPC contract도 `package collab.plugin_catalog.v1`, `service PluginCatalogService`, `rpc GetSlotPluginMap`으로 정렬

완료 기준:

- `services/plugin-catalog` 내부에서 legacy compatibility를 제외한 `plugin-settings` naming이 사라진다.
- `npm run typecheck`, `npm run fitness`, `npm run build`가 통과한다.

### Step 2. `services/provenance` naming 정렬

목표:

- 서비스 경계의 tracker naming을 provenance 중심으로 전환한다.
- `tracking-*`은 내부 read model 이름으로 유지하고, proto/controller/composition/package export는 provenance capability를 드러낸다.

작업:

- `tracker.proto` -> `provenance.proto`
- `package collab.tracker.v1` -> `package collab.provenance.v1`
- `service TrackerService` -> `service ProvenanceService`
- `tracker-grpc-adapter.ts` -> `provenance-grpc-adapter.ts`
- `TrackerGrpcHandler` -> `ProvenanceGrpcHandler`
- `createTrackerGrpcAdapter` -> `createProvenanceGrpcAdapter`
- `create-tracker-service.ts` -> `create-provenance-service.ts`
- `createTrackerUseCases` -> `createProvenanceUseCases`
- `createLocalTrackerService` -> `createLocalProvenanceService`
- `tracker.controller.ts` -> `provenance.controller.ts`
- `TrackerController` -> `ProvenanceController`
- `TRACKER_GRPC_URL`은 compatibility fallback으로만 유지하고, 신규 env는 `PROVENANCE_GRPC_URL`을 사용한다.

완료 기준:

- 서비스 경계 파일/proto/type 이름에서 legacy tracker naming이 사라진다.
- diagnostic code의 `tracker.*` prefix는 legacy 관찰 계약으로 의도적 유지한다.
- fitness가 `collab.provenance.v1`, `ProvenanceService`, provenance gRPC adapter filename을 검증한다.

### Step 3. `services/reporting` composition 정리

목표:

- sidecar naming을 service/composition naming으로 정리한다.
- document snapshot 기록을 Report event-sourcing 흐름에 편입한다.
- HTTP deploy orchestration은 app controller가 아니라 `services/reporting` application use-case가 소유한다.
- NestJS 기반 validation/DTO/provider decorator 개선은 이번 단계에서 제외한다.

작업:

- `create-report-sidecar.ts` -> `create-report-composition.ts`
- `createReportSidecar` 제거, `createReportComposition` / `createInMemoryReportComposition`으로 정렬
- `engine.ts`는 composition factory를 재노출하는 얇은 entry로 정리
- `document.snapshot_captured` domain event를 추가하고 replay로 `Report.documentSnapshot`을 복원한다.
- `captureDocumentSnapshot` command는 repository save를 통해 event journal에 append한다.
- `DeployMissionReport` application use-case를 추가해 `initialize -> captureOutline -> captureDocumentSnapshot` 흐름을 앱 밖으로 이동한다.
- `ReportHttpController`는 request guard, use-case 호출, response mapping만 담당한다.
- `health` 라우트는 `:reportId`보다 먼저 선언해 `/report/health`가 reportId로 해석되지 않게 한다.
- README와 fitness에서 `sidecar` naming 재유입을 막는다.
- `apps/services/report`에 `@nestjs/cqrs` 기반 `CommandBus`, `QueryBus`, `EventBus` adapter를 둔다.
- `services/reporting` domain/application은 NestJS CQRS를 import하지 않는다.
- DI token은 문자열 대신 symbol token으로 관리한다.

완료 기준:

- composition naming이 bounded context를 드러낸다.
- `apps/services/report`는 gRPC/HTTP/RSC runtime wiring만 담당한다.
- Report event journal 재생만으로 document snapshot이 복원된다.
- HTTP command/query 흐름은 NestJS `CommandBus`/`QueryBus`를 통한다.
- runtime event 발행은 NestJS `EventBus`를 통해 앱 adapter 레이어에서 처리한다.
- fitness가 `@nestjs/cqrs`의 service-reporting 내부 유입을 금지한다.
- `npm run typecheck`, `npm run fitness`, `npm run test`, `npm run build`가 통과한다.

### Step 4. `apps/services/team-api` 책임 이동

목표:

- team domain, contract, storage adapter 책임을 분리한다.

완료된 작업:

- `apps/services/team-api/contracts/agent-settings.ts`를 제거하고 `@collab/team-contracts`를 단일 contract 출처로 사용한다.
- `team-record.ts`, `team-collab.ts`, `team-contracts.ts`를 `features/team-collaboration/adapters/outbound/storage/*`로 이동했다.
- Obsidian/Notion/agent-runtime artifact adapter를 `features/team-collaboration/adapters/outbound/*`로 이동했다.
- 이동된 adapter가 `apps/services/team-api` 타입을 import하지 않도록 구조적 config interface를 feature adapter 쪽에 정의했다.
- `@collab/feature-team-collaboration/server`를 server-only outbound adapter entry로 확장했다.
- `apps/services/team-api`는 controller, admin endpoint, storage config, provider wiring, repository cache/orchestration만 유지한다.
- `TEAM_API_PROVIDERS`를 추가해 `AppModule`의 provider wiring을 분리했다.
- `apps/services/team-api/fitness/team-api-fitness.mjs`를 추가해 app-local contract/storage adapter 재유입을 금지했다.
- `features/team-collaboration` fitness를 확장해 domain/application에 transport contract/runtime SDK가 들어오지 않도록 했다.

완료 기준:

- `team-api/store`에는 Nest-facing service/cache/config만 남고 storage schema와 concrete storage SDK adapter는 feature outbound adapter에 위치한다.
- domain 규칙과 DTO 계약이 앱 내부에 중복 정의되지 않는다.
- `npm run typecheck`, `npm run fitness`, `npm run build --workspace @collab/app-admin`가 통과한다.

### Step 5. `apps/services/workspace-api` 책임 이동

목표:

- workspace projection/storage 책임을 feature/contract 모듈로 이동한다.
- concept-modeling 기준으로 workspace 협력을 조회 projection, 저장소 동기화, mission overlay command, prepared graph 관리로 나눈다.
- NestJS CQRS는 `apps/services/workspace-api` runtime adapter에만 둔다.

완료된 작업:

- `collab-doc.ts`, `workspace-projection.ts`를 `features/workspace-model/adapters/outbound/storage/*`로 이동했다.
- `WorkspaceObsidianAdapter`, `WorkspaceNotionAdapter`, `ObsidianApiClient`를 `features/workspace-model/adapters/outbound/{obsidian,notion}`으로 이동했다.
- Obsidian deploy/extraction/sidecar write 책임을 `WorkspaceObsidianAdapter`로 이동해 app repository의 YAML/Obsidian client 직접 접근을 제거했다.
- `@collab/feature-workspace-model/server`를 server-only storage/projection adapter entry로 확장했다.
- `WorkspaceReadRepository`는 Nest-facing snapshot cache/orchestration만 담당하게 축소했다.
- storage SDK 의존성(`@notionhq/client`, `yaml`)은 `@collab/feature-workspace-model`로 이동하고 `@collab/app-board`에서는 제거했다.
- `WorkspaceStorageConfigService`에 default team id 정책을 모아 `process.env['ACTIVE_TEAM_ID'] ?? 'product'` 반복을 제거했다.
- `apps/services/workspace-api`에 `@nestjs/cqrs` 기반 CommandBus/QueryBus adapter를 도입했다.
- `WorkspaceController`, `AdminController`는 request guard와 CommandBus/QueryBus 호출만 담당한다.
- `MissionOverlayService`는 이번 단계에서는 app runtime overlay로 유지하되, command endpoint는 CQRS command handler를 통해 접근한다.
- `WORKSPACE_CACHE`, `WORKSPACE_JOURNAL`은 symbol token으로 관리한다.
- `apps/services/workspace-api/fitness/workspace-api-fitness.mjs`를 추가했다.
- `features/workspace-model` fitness를 확장해 domain/application과 storage SDK 경계를 고정했다.

완료 기준:

- workspace API 앱은 REST/RSC/Dapr inbound adapter가 된다.
- projection 규칙은 feature 모듈에서 테스트된다.
- `features/workspace-model` domain/application은 NestJS, storage SDK, transport contract를 import하지 않는다.
- `apps/services/workspace-api` package는 `@notionhq/client`, `yaml`에 직접 의존하지 않는다.
- HTTP 흐름은 NestJS `CommandBus`/`QueryBus`를 통한다.

### Step 6. `apps/services/chat-gateway` 분해

목표:

- WebSocket gateway를 transport adapter로 축소한다.

작업:

- 1차 안정화 완료:
  - `AppModule`에서 `DaprClient`, `createChatComposition`, conversation openai adapter 조립을 제거하고 `CHAT_GATEWAY_PROVIDERS`로 분리했다.
  - Nest DI token을 문자열에서 symbol token(`providers/chat.tokens.ts`)으로 전환했다.
  - SQLite session recall store 생성과 workspaceRoot 기반 session persistence 파생을 `runtime/session-recall/session-persistence.ts`로 분리했다.
  - `apps/services/chat-gateway/fitness/chat-gateway-fitness.mjs`를 추가해 AppModule/gateway에 composition 생성, 문자열 DI token, SQLite session store 생성이 재유입되지 않도록 했다.
- 2차 협력 분리 완료:
  - `ChatContextRefDto`, `WorkspaceEditPlan`, git diff summary 타입을 `runtime/types.ts`로 이동했다.
  - 터미널/AI 오류 메시지 정규화를 `runtime/errors.ts`로 이동했다.
  - workspace path 추론을 `runtime/context/workspace-path.ts`로 분리했다.
  - run recall, mission document enrich, git diff enrich, workspace file/directory hydrate를 `runtime/context/context-hydration.ts`로 분리했다.
  - workspace edit request 판별, approval patch 합성, structured output schema를 `runtime/workspace-edit/workspace-edit-plan.ts`로 분리했다.
  - 파일 적용, 보호 경로 검증, git diff 요약을 `runtime/workspace-edit/workspace-edit-application.ts`로 분리했다.
  - fitness를 확장해 gateway에 context hydration 구현, 파일 쓰기/git 실행, error normalization helper가 재유입되지 않도록 했다.
- 3차 NestJS CQRS coordination 적용 완료:
  - approval request/pending state를 `runtime/approvals/approval-registry.service.ts` Nest provider로 분리했다.
  - `resolve_approval` inbound handler가 `CommandBus`를 통해 `ResolveWorkspaceApprovalCommand`를 실행하도록 변경했다.
  - `ResolveWorkspaceApprovalHandler`가 approval decision을 수행하고 `WorkspaceApprovalAcceptedEvent` / `WorkspaceApprovalRejectedEvent`를 발행하도록 했다.
  - 현재 workspace edit 파일 적용과 run lifecycle 상태 전이는 아직 gateway runtime orchestration에 남겨두었다. 이 책임은 socket emit, local file IO, git diff, in-memory run registry와 강하게 결합되어 있어 다음 단계에서 별도 runtime coordinator로 이동한다.
  - `features/conversation`으로 이동할 후보는 approval decision의 순수 규칙과 coordination-resolved 도메인 이벤트 어휘이며, socketId/local workspace path/git diff는 chat-gateway adapter 책임으로 유지한다.
  - fitness를 확장해 approval registry가 gateway module-level Map으로 재유입되지 않고, approval resolution이 NestJS CommandBus/handler를 거치도록 고정했다.
- 4차 conversation coordination use-case 연계 완료:
  - approval decision의 순수 의미를 `features/conversation/domain/execution/coordination-approval.ts`로 분리했다.
  - `ResolveCoordinationApproval` inbound port와 `createResolveCoordinationApprovalUseCase`를 추가했다.
  - chat-gateway는 `RESOLVE_COORDINATION_APPROVAL` provider token으로 conversation use-case를 조합한다.
  - `ResolveWorkspaceApprovalHandler`는 runtime approval registry를 갱신하기 전에 conversation use-case로 `coordination_resolved` / `coordination_rejected` decision을 만든다.
  - 이로써 conversation은 "사용자의 승인 결정이 실행 조정을 해결/거절한다"는 비즈니스 의미를 소유하고, chat-gateway는 socket, pending registry, local workspace apply 같은 runtime orchestration만 소유한다.
  - conversation/chat-gateway fitness를 확장해 이 경계가 다시 흐려지지 않도록 했다.
- 5차 구조 중심 거버넌스와 CQRS event transport 적용 완료:
  - socket registry/emit 협력을 `runtime/transport/chat-socket-emitter.service.ts` Nest provider로 분리했다.
  - `ChatGateway` connection lifecycle은 socket 등록/해제만 수행하고, CQRS event handler는 socket id를 통해 runtime transport provider를 사용한다.
  - `WorkspaceApprovalAcceptedHandler`, `WorkspaceApprovalRejectedHandler`를 추가해 approval resolved/rejected event가 runtime transport notification을 트리거하도록 했다.
  - fitness를 특정 `client.emit(...)` 문자열 금지 방식이 아니라 구조 경계 검사로 재정렬했다.
  - 강제 규칙은 `runtime`이 gateway/CQRS/provider token에 의존하지 않음, `cqrs`가 gateway/AI client/local IO에 의존하지 않음, `providers`가 gateway/CQRS에 의존하지 않음, command/event handler 등록이 AppModule에 포함됨을 확인한다.
- 6차 approval follow-up workflow 분리 완료:
  - run DTO/trace DTO를 `runtime/types.ts`로 이동해 runtime 협력 객체가 gateway 파일에 의존하지 않도록 했다.
  - 승인 수락/거절 후처리를 `runtime/approvals/workspace-approval-workflow.service.ts` Nest provider로 분리했다.
  - `ChatGateway`는 `ResolveWorkspaceApprovalCommand` 결과를 받아 workflow provider에 위임하고, run registry 접근/갱신/trace emit 함수만 포트로 제공한다.
  - workspace edit 파일 적용과 git diff 검증은 approval workflow provider 내부에서 수행된다.
  - fitness를 확장해 workspace approval follow-up workflow provider 존재, AppModule 등록, gateway의 직접 workspace edit apply/git diff 실행 금지를 확인한다.
- 7차 conversation/agent-runtime 책임 경계 반영 완료:
  - `features/conversation`에 instruction intent 언어(`status_requested`, `workspace_change_requested`, `reply_requested`)와 `ClassifyInstructionIntent` use-case를 추가했다.
  - `ChatGateway`의 상태 조회/워크스페이스 변경/일반 응답 route 판별은 conversation use-case를 소비하도록 변경했다.
  - `features/agent-runtime`에 `GenerateAgentReply`, `GenerateStructuredOutput` use-case를 추가해 모델 stream/text/structured 호출 경계를 application layer로 올렸다.
  - `ChatGateway`는 더 이상 `aiClient.streamText`, `generateText`, `generateStructured`를 직접 호출하지 않고 agent-runtime generation boundary를 사용한다.
  - conversation/agent-runtime/chat-gateway fitness를 구조 중심으로 확장해 conversation은 대화 의도, agent-runtime은 모델 실행 경계, gateway는 feature 조립 책임을 유지하도록 했다.
  - 새 경계에 대한 unit test를 추가하고 feature package의 `test` script를 연결했다.
- 8차 prompt composition 분리 완료:
  - `chatSystemPrompt`, `contextRefsPrompt`, `withContextRefs`, `workspaceEditPrompt`, `statusReportPrompt`를 `runtime/prompt/chat-prompt-composer.ts`로 이동했다.
  - hot cache run context는 prompt composer가 직접 map을 참조하지 않고 `PromptRunLookup` 콜백으로 받도록 했다.
  - `ChatGateway`는 prompt 문자열 구조를 직접 정의하지 않고 runtime prompt composer를 소비한다.
  - status query prompt는 gateway가 만든 public status view를 composer에 넘기는 방식으로 정리했다.
  - fitness를 확장해 prompt composer 파일 존재와 gateway 내 prompt helper 재정의를 감지한다.
- 9차 run registry provider 분리 완료:
  - orchestrator/sub-agent run 상태, trace, manifest snapshot, cancelled run id를 `runtime/runs/run-registry.service.ts` Nest provider로 이동했다.
  - run 생성/갱신, reasoning stream 누적, consensus trace, status snapshot/public status view, quality observation 기록을 runtime run registry 협력으로 정리했다.
  - `ChatGateway`는 run 상태 map을 직접 소유하지 않고 `RunRegistryService`를 주입받아 socket inbound 흐름에서 필요한 lifecycle operation만 호출한다.
  - approval follow-up workflow와 prompt composer에는 run registry method를 port/callback 형태로 전달해 gateway 내부 map 접근을 제거했다.
  - fitness를 확장해 run lifecycle/trace/status registry가 gateway로 재유입되지 않고 AppModule에 Nest provider로 등록되는지 확인한다.
- 10차 Nest DI composition/provider 정리 완료:
  - `providers/chat.tokens.ts`에 Dapr client, event publisher, share session store, workflow registry, instruction processor, chat composition token을 추가했다.
  - `providers/chat.providers.ts`의 모듈 로드 시점 singleton 조립을 제거하고 `useFactory` 기반 provider composition으로 전환했다.
  - `createChatComposition` 결과는 `CHAT_COMPOSITION` token으로 조립하고, 기존 conversation use-case token들은 composition provider에서 파생되도록 정리했다.
  - 이로써 환경/테스트/운영 요구사항에 따라 Nest DI에서 구현체를 교체할 수 있는 구조를 만들었다.
- 11차 chat prompt workflow provider 분리 완료:
  - `send_chat_prompt`와 `dry_run_chat_prompt` orchestration을 `runtime/chat-prompt/chat-prompt-workflow.service.ts` Nest provider로 이동했다.
  - request/task ref registry, context hydrate/compaction, runtime agent claim, tool policy, manifest/confidence/sufficiency trace, status/model/workspace-edit 실행 흐름을 gateway 밖 runtime workflow 협력으로 묶었다.
  - workflow modification parsing도 `runtime/workflow-modification/workflow-modification.service.ts`로 분리해 gateway가 AI client를 직접 조립하지 않도록 했다.
  - `ChatGateway`는 WebSocket inbound handler, CQRS command dispatch, status/session/approval transport coordination 중심으로 축소되었다.
  - fitness를 확장해 prompt orchestration과 workflow modification parsing이 runtime provider에 있고, gateway가 AI/model generation factory를 직접 소유하지 않는지 확인한다.
- approval/workspace edit 협력 분리
- subagent run/session recall 협력 분리
- prompt construction과 model execution adapter 경계 정리
- `features/conversation`과 `features/agent-runtime` use-case를 중심으로 gateway 호출 구조 정리

완료 기준:

- gateway 파일이 transport handler 중심으로 작아진다.
- 비즈니스 규칙은 feature/application 또는 domain 함수로 이동한다.
- chat 관련 fitness가 gateway deep responsibility를 감지한다.

---

## 4. 공통 검증

각 step은 다음 명령을 통과해야 한다.

```text
npm run typecheck
npm run fitness
npm run test
npm run build
```

추가로 이동 작업마다 확인한다.

- 앱에서 deep import를 만들지 않았는가?
- 기본 `index.ts`가 adapter 구현을 노출하지 않는가?
- 새 이름이 module intent와 일치하는가?
- DTO mirror가 contract package로 흡수되었는가?
- controller/gateway에 domain 계산이 남아 있지 않은가?
