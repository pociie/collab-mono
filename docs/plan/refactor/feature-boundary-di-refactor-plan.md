# Conversation / Agent Runtime Boundary and DI Refactor Plan

## 목적

`features/conversation`, `features/agent-runtime`, `apps/services/chat-gateway` 사이의 책임 경계를 도메인 개념에 맞게 정리한다. 목표는 기존 기능을 유지하면서 다음 상태로 수렴시키는 것이다.

- `conversation`은 대화, instruction, channel, execution/coordination 상태를 책임진다.
- `agent-runtime`은 agent profile, context assembly, handoff package, tool projection, confidence, dynamic workflow preparation, SDK/CLI driver 실행 계약을 책임진다.
- `chat-gateway`는 NestJS composition root로서 feature module의 use-case와 adapter 구현체를 DI로 연결한다.
- 외부에는 public contract와 use-case port만 공개하고, legacy wrapper와 adapter 구현 세부사항은 module 내부로 숨긴다.

추가 상세 계획:

- 헥사고날 아키텍처의 Inbound Port 중심 공개 API, 도메인 애그리게이트 강화, NestJS DI composition root 분리 기준은 [hexagonal-inbound-port-domain-refactor-plan.md](./hexagonal-inbound-port-domain-refactor-plan.md)에 따른다.

## 현재 드러난 문제

### 1. Public barrel export 과다

과거에는 `features/conversation/domain/index.ts`, `features/agent-runtime/domain/index.ts`, `features/conversation/application/index.ts`, `features/agent-runtime/application/index.ts`가 도메인 snapshot, 객체 모델, compatibility wrapper, adapter helper, use-case factory를 한꺼번에 공개하거나 내부 import 집중점으로 쓰였다.

문제점:

- 외부 모듈이 내부 구현 함수에 쉽게 결합된다.
- 도메인 객체를 class 중심으로 리팩토링해도 wrapper 함수가 계속 public API처럼 남는다.
- import 경로가 루트 barrel로 집중되어 실제 모듈 경계를 파악하기 어렵다.

개선 방향:

- package root export는 가능한 한 작게 유지하고, 실제 협력 표면은 도메인 개념을 드러내는 명시 subpath로 이동한다.
- compatibility wrapper는 `compat` 성격의 export로 격리한다.
- adapter 구현체는 `engine`, `model-execution`, `session-store` 같은 명시 subpath 또는 Nest provider 내부에서만 사용한다.

### 2. Conversation / Agent Runtime 책임 충돌

`conversation`의 route contract와 `agent-runtime`의 runtime preparation이 모두 workflow 판단 정보를 다룬다. 이 둘이 섞이면 conversation이 agent 실행 세부사항을 알거나, agent-runtime이 대화 상태 전이를 침범할 수 있다.

경계 원칙:

- `conversation`은 “사용자 지시가 어떤 대화/작업 상태를 만들어야 하는가”를 표현한다.
- `agent-runtime`은 “그 상태를 실행하기 위해 어떤 agent/context/tool/handoff가 필요한가”를 준비한다.
- 두 모듈 사이에는 `ConversationInstructionRoute`, `AgentWorkflowRouteContract`, `RuntimeExecutionPreparationInput` 같은 contract만 전달한다.
- `conversation`과 `agent-runtime`은 서로 import하지 않는다. 양쪽 협력은 `chat-gateway` orchestration layer에서만 조립한다.

### 3. Legacy / compatibility 함수가 내부 구현에 남아 있음

예:

- `openedChannel`, `canAccept`, `policyOf`
- `inputComposed`, `isReadyToSend`, `hasAttachments`
- `createMemory`, `turnsOf`, `forkContextFor`

개선 방향:

- 내부 use-case는 domain object와 domain service를 사용한다.
- wrapper는 외부 호환이 필요한 경우에만 유지하고, 신규 코드에서는 금지한다.
- public export 제거는 사용처 inventory 이후 단계적으로 진행한다.

### 4. Chat Gateway의 직접 use-case 생성

`ChatPromptWorkflowService`는 runtime 관련 use-case를 파일 top-level에서 직접 생성한다.

문제점:

- NestJS DI가 우회된다.
- 테스트 대역과 provider 교체가 어렵다.
- chat-gateway가 feature module 내부 factory에 직접 결합된다.

개선 방향:

- runtime/conversation use-case를 application port token으로 정의한다.
- `chat-gateway.providers.ts`에서 factory provider로 조립한다.
- `ChatPromptWorkflowService`는 token으로 주입받은 use-case port에만 의존한다.

### 5. 기술명 subpath를 composition surface로 사용

`chat-gateway`가 `@collab/feature-conversation/openai`에서 `createChatComposition`, `DaprEventPublisher`, `InMemoryShareSessionStore`를 import하면 conversation 조립 책임이 OpenAI 구현체에 묶인 것처럼 보인다.

개선 방향:

- 일반 조립 surface는 `@collab/feature-conversation/composition`으로 옮긴다.
- `@collab/feature-conversation/openai`는 OpenAI instruction processor와 기존 호환 re-export만 담당한다.
- `chat-gateway`는 기술명 subpath가 아니라 composition subpath를 사용한다.

## 목표 구조

```text
features/conversation/
  domain/
    conversation/
    channel/
    execution/
    input/
  application/
    ports/inbound/
    ports/outbound/
    use-cases/
  composition/
  index.ts              public contract + use-case ports
  compat.ts             compatibility wrapper export 후보

features/agent-runtime/
  domain/
    confidence/
    handoff/
    workflow-declaration/
  application/
    ports/inbound/
    ports/outbound/
    use-cases/
    services/
  adapters/
    outbound/
  index.ts              runtime public contract + ports
  model-execution.ts    CLI/SDK adapter surface
  engine.ts             demo/test composition only

apps/services/chat-gateway/
  application/
    ports/inbound/      feature use-case DI tokens
    ports/outbound/     service adapter ports
    use-cases/
  adapters/
  composition/
    chat-gateway.providers.ts
```

## 단계별 작업 계획

### Phase 1. DI 경계 정리

작업:

1. `chat-gateway` application inbound port token을 추가한다.
2. `RouteInstructionRequest`, `PrepareRuntimeExecution`, `PrepareCompanionAgentTurn`, `MergeDynamicWorkflowConsensus`, `RunNegotiationSession`을 Nest provider로 등록한다.
3. `ChatPromptWorkflowService`의 top-level use-case singleton 생성을 제거한다.

검증:

- `npm run typecheck --workspace @collab/app-chat-gateway`
- `npm run typecheck --workspace @collab/feature-conversation`
- `npm run typecheck --workspace @collab/feature-agent-runtime`

진행 상태:

- 완료: `chat-gateway` application inbound port token 추가
- 완료: route/runtime/handoff/negotiation use-case provider 등록
- 완료: `ChatPromptWorkflowService`의 top-level runtime use-case singleton 제거
- 완료: dynamic workflow execution preparation을 `PREPARE_DYNAMIC_WORKFLOW_EXECUTION` DI token으로 이동
- 완료: AI-client bound runtime use-case 생성 책임을 `RUNTIME_MODEL_USE_CASE_FACTORY` DI token으로 이동
- 완료: `chat-gateway`의 conversation 조립 import를 `@collab/feature-conversation/composition`으로 변경
- 완료: 기존 instruction processor inline stub를 제거하고, conversation state command 전용 `GatewayOrchestratedInstructionProcessorService`를 `CHAT_STATE_INSTRUCTION_PROCESSOR` token으로 등록
- 완료: `RunQualityObserverService`의 agent-runtime use-case 직접 생성과 in-memory repository 생성을 `RUN_QUALITY_USE_CASES` DI token으로 이동
- 완료: session recall 저장소 생성 책임을 `LocalSessionPersistenceResolverService` outbound adapter로 이동하고, `RUN_SESSION_PERSISTENCE_RESOLVER` DI token으로 `ChatPromptWorkflowService`와 WebSocket session search에 주입
- 완료: continuation signal + session recall + route contract를 `SessionContinuationState`로 변환하는 조립 로직을 `session-continuation-state-resolver.ts`로 추출해 `ChatPromptWorkflowService`의 직접 변환 책임을 축소
- 완료: workspace edit approval 요청과 runtime decision projection 생성을 `workspace-edit-approval-request-builder.ts`로 추출해 `ChatPromptWorkflowService`가 승인 payload 내부 구조를 직접 조립하지 않도록 축소
- 완료: runtime preparation 호출, manifest snapshot 저장, preparation trace projection, low-confidence/blocking guardrail 변환을 `runtime-manifest-preparation.ts`로 추출해 agent-runtime 준비 결과를 chat-gateway run 상태로 투영하는 책임을 분리
- 완료: dynamic workflow companion 실행 루프를 `dynamic-workflow-companion-executor.ts`로 추출해 `PrepareCompanionAgentTurn`과 `GenerateAgentReply`를 사용하는 companion 모델 실행 오케스트레이션을 재사용 가능한 helper로 분리
- 완료: workspace edit plan structured output 생성, file_plan trace, planning reasoning 발행을 `workspace-edit-plan-generator.ts`로 추출해 `ChatPromptWorkflowService`가 schema prompt orchestration을 직접 소유하지 않도록 축소
- 완료: `resumeWithContextEvidence`의 직접 `client.emit('chat_reply_error')` 호출을 `ChatPromptClientPublisher.replyError` 포트 호출로 교체
- 완료: 실행 경로 점검 결과 `receive_instruction`은 conversation 상태 command, `send_chat_prompt`는 runtime orchestration command로 분리되어 있으므로 runtime-backed processor를 추가하지 않고 gateway-orchestrated state adapter로 명시

### Phase 2. Public API inventory

작업:

1. `@collab/feature-conversation` root import 사용처를 분류한다.
2. `@collab/feature-agent-runtime` root import 사용처를 분류한다.
3. public contract, use-case port, compatibility wrapper, adapter/internal export를 표로 작성한다.

산출물:

- root export 유지 목록
- subpath export 이동 목록
- compatibility 격리 목록

현재 import 인벤토리:

| 사용처 | 현재 의존 | 진단 | 조치 |
|---|---|---|---|
| `apps/services/chat-gateway/application/use-cases/chat-prompt/*` | `@collab/feature-conversation`, `@collab/feature-agent-runtime` root | public contract와 use-case factory, domain helper가 섞여 있음 | use-case port는 DI token으로 이동, runtime adapter 구현은 subpath/adapter 내부로 제한 |
| `apps/services/chat-gateway/composition/chat-gateway.providers.ts` | `@collab/feature-conversation/composition`, feature runtime subpath factories | NestJS composition root 역할이므로 factory 참조 가능. 기술명 subpath 의존은 제거됨 | 완료: state instruction processor를 `CHAT_STATE_INSTRUCTION_PROCESSOR` token으로 명명 |
| `apps/services/chat-gateway/adapters/outbound/model/server-ai-clients.ts` | `@collab/feature-agent-runtime/model-execution` | adapter가 model execution 구현을 선택하는 위치라 허용 가능 | root import 금지, 명시 subpath 유지 |
| `apps/services/chat-gateway/adapters/outbound/session/local-session-persistence-resolver.service.ts` | `@collab/feature-agent-runtime/session-store` | SQLite session recall 구현 선택은 outbound adapter 책임 | 완료: application layer는 `SessionPersistenceResolver` / `ChatSessionRecallStore` 포트만 참조 |
| `apps/web/react/src/application/workflows/*` | `@collab/feature-agent-runtime` root | browser application이 workflow plan type과 generator factory를 직접 사용 | UI public API 또는 workflow-planning subpath 분리 후보 |
| `features/team-collaboration/adapters/outbound/*` | `@collab/feature-agent-runtime` root | ACL adapter가 agent-runtime contract를 읽음 | contract-only export로 축소 후 유지 |

Root export 유지 후보:

- `conversation`: `ConversationInstructionRoute`, `AgentWorkflowRouteContract`, `ConversationRequestRef`, `ConversationTaskRef`, inbound use-case port types
- `agent-runtime`: `PrepareRuntimeExecution`, `RuntimeExecutionPreparationInput`, `AgentRuntimeDriverFactory`, `WorkflowAIClient`, runtime manifest/context/handoff public snapshot

Compatibility 격리 후보:

- `conversation/channel`: `openedChannel`, `canAccept`, `policyOf`, `isForkedChannel`
- `conversation/input`: `inputComposed`, `isReadyToSend`, `hasAttachments`, `hasModelOverride`
- `conversation/memory`: `createMemory`, `turnsOf`, `forkContextFor`, `restoredFrom`
- `conversation/execution`: 상태 전이 wrapper 중 객체 메서드로 대체된 함수

Subpath 이동 후보:

- `agent-runtime` SDK/CLI driver helper: `model-execution`
- `agent-runtime` demo/test composition helper: `engine`
- `agent-runtime` persistence adapter: `session-store`
- `agent-runtime` chat-gateway orchestration contract: `runtime-orchestration`
- `conversation` provider 조립: `composition`
- `conversation` OpenAI-specific instruction processor: `openai` subpath는 compatibility + OpenAI adapter 공개로만 유지

현재 의존성 검사:

- `features/conversation` 코드에서 `@collab/feature-agent-runtime` import 없음
- `features/agent-runtime` 코드에서 `@collab/feature-conversation` import 없음
- 각 모듈 README/fitness 문서에는 금지 규칙과 설명 문자열이 남아 있으나, 실행 코드 의존은 없다.
- repo 실행 코드에서 `from '@collab/feature-agent-runtime'` root import 없음
- repo 실행 코드에서 `from '@collab/feature-conversation'` root import 없음
- `chat-gateway`는 agent-runtime root import를 사용하지 않고 `runtime-orchestration`, `model-execution`, `engine` subpath를 명시적으로 사용한다. `session-store` subpath는 session persistence outbound adapter 내부로 제한한다.
- `chat-gateway`는 conversation root import를 사용하지 않고 `chat-session`, `routing`, `coordination`, `workflow`, `composition` subpath를 명시적으로 사용한다.
- `apps/web/react`의 workflow 생성/검증 코드는 `@collab/feature-agent-runtime/workflow-planning` subpath만 사용한다.
- `apps/web/react`의 workflow registry/definition 코드는 `@collab/feature-conversation/workflow` subpath만 사용한다.
- `features/team-collaboration`의 agent artifact/ACL adapter는 `@collab/feature-agent-runtime/agent-configuration` subpath만 사용한다.
- `features/workspace-model`의 workflow declaration listener는 `@collab/feature-agent-runtime/workflow-events` subpath만 사용한다.
- `features/agent-runtime/index.ts`는 `AGENT_RUNTIME_FEATURE_ID`만 공개하는 boundary marker로 축소되었고, domain/application/use-case factory는 root에서 재노출하지 않는다.
- `features/conversation/index.ts`는 `CONVERSATION_FEATURE_ID`만 공개하는 boundary marker로 축소되었고, domain/application/use-case factory는 root에서 재노출하지 않는다.

추가된 agent-runtime public subpath:

| subpath | 책임 | 주요 소비자 |
|---|---|---|
| `runtime-orchestration` | chat-gateway가 runtime 준비/검증/handoff/negotiation use-case를 DI로 조립하기 위한 실행 orchestration contract | `apps/services/chat-gateway` |
| `model-execution` | CLI/OpenAI Agents SDK/Strands SDK driver와 `WorkflowAIClient` 기술 어댑터 표면 | `chat-gateway` model adapter, web workflow AI client type |
| `session-store` | runtime session recall persistence adapter 표면 | `chat-gateway` session/context adapter |
| `agent-configuration` | agent profile artifact, agent definition repository, harness metric catalog contract | `features/team-collaboration` outbound adapter |
| `workflow-planning` | mission workflow plan 생성 use-case와 UI workflow plan type | `apps/web/react` workflow application |
| `workflow-events` | workflow declaration 변경 event contract | `features/workspace-model` event listener |

추가된 conversation public subpath:

| subpath | 책임 | 주요 소비자 |
|---|---|---|
| `chat-session` | chat session use-case port와 instruction processor contract | `apps/services/chat-gateway` WebSocket adapter, composition |
| `routing` | request/task ref, instruction route, route contract, routing recommendation | `chat-gateway` prompt orchestration, e2e route coverage |
| `coordination` | coordination request, approval decision, adjustment template | `chat-gateway` approval/negotiation flow |
| `workflow` | workflow definition, workflow registry, agent kind mapping | `apps/web/react` workflow registry, deferred processor |
| `composition` | conversation use-case/repository 조립 surface | `chat-gateway` Nest provider factory |
| `compat` | legacy snapshot wrapper 격리 | legacy tests/compat consumers only |

내부 layer barrel 축소 진행 상태:

- 완료: `features/conversation/application/ports/**`는 `domain/index.js`를 import하지 않고 필요한 domain contract 파일을 직접 참조한다.
- 완료: `features/agent-runtime/application/ports/**`는 `domain/index.js`를 import하지 않고 필요한 domain contract 파일을 직접 참조한다.
- 완료: `features/conversation/application/use-cases/**`는 `domain/index.js`를 import하지 않고 필요한 aggregate/object 파일을 직접 참조한다.
- 완료: `features/agent-runtime/application/use-cases/**`는 `domain/index.js`를 import하지 않고 필요한 domain service/object 파일을 직접 참조한다.
- 완료: `features/conversation/adapters/**`는 `domain/index.js`를 import하지 않고 필요한 domain contract 파일을 직접 참조한다.
- 완료: `features/agent-runtime/adapters/**`는 `domain/index.js`를 import하지 않고 필요한 agent-definition, workflow-declaration, quality, trace, preset contract 파일을 직접 참조한다.
- 완료: `features/conversation/test/**`와 `features/agent-runtime/test/**`는 `domain/index.js`를 import하지 않고 테스트 대상 도메인 contract 파일을 직접 참조한다.
- 완료: `features/conversation/**`와 `features/agent-runtime/**` 전체에서 `domain/index.js` import를 제거했다.
- 완료: `features/conversation/**`와 `features/agent-runtime/**` 전체에서 `application/index.js` import를 제거했다. public subpath와 composition root는 필요한 port/use-case 파일을 직접 참조한다.
- 완료: 미사용 내부 barrel인 `features/conversation/domain/index.ts`, `features/conversation/application/index.ts`, `features/agent-runtime/domain/index.ts`, `features/agent-runtime/application/index.ts`를 제거했다.
- 완료: `createConfirmExecutionPlanUseCase`에서 사용하지 않던 `InstructionProcessor` 인자를 제거해 use-case 의존성을 실제 책임에 맞췄다.
- 완료: conversation/agent-runtime fitness에 application port의 domain barrel import 금지 규칙 추가
- 완료: conversation fitness에 use-case의 domain barrel import 금지 규칙 추가
- 완료: conversation fitness에 adapters의 domain barrel import 금지 규칙 추가
- 완료: agent-runtime fitness에 use-case의 domain barrel import 금지 규칙 추가
- 완료: agent-runtime fitness에 adapters의 domain barrel import 금지 규칙 추가
- 완료: conversation/agent-runtime fitness에 tests의 domain barrel import 금지 규칙 추가
- 완료: conversation/agent-runtime fitness에 feature 전체의 domain barrel import 금지 규칙 추가
- 완료: conversation/agent-runtime fitness에 production code의 application barrel import 금지 규칙 추가
- 완료: agent-runtime 테스트의 `application/index.js` import를 직접 대상 파일 import로 전환했다.
- 완료: conversation README의 Public API 예시를 삭제된 internal barrel 대신 package subpath 기준으로 갱신했다.
- 완료: `governance/public-surfaces/feature-public-import-fitness.mjs`를 추가해 `@collab/feature-conversation` / `@collab/feature-agent-runtime` root import 재도입을 repo-wide로 차단한다.
- 완료: `scripts/run-refactor-fitness.mjs`가 `feature-public-imports` 결과를 refactor coupling report에 병합한다.
| `coordination` | coordination request, approval decision, adjustment template | `chat-gateway` approval/negotiation flow |
| `workflow` | workflow definition, workflow registry, agent kind mapping | `apps/web/react` workflow registry, deferred processor |
| `composition` | conversation use-case/repository 조립 surface | `chat-gateway` Nest provider factory |
| `compat` | legacy snapshot wrapper 격리 | legacy tests/compat consumers only |

### Phase 3. Compatibility wrapper 격리

작업:

1. 내부 코드에서 wrapper 함수 사용을 domain object/service 호출로 교체한다.
2. wrapper export를 `compat` 영역으로 분리한다.
3. root barrel에서 compatibility export 제거 가능성을 검토한다.

주의:

- 외부 앱과 e2e가 root import를 사용하고 있으므로 한 번에 제거하지 않는다.
- 제거 전 `rg`로 사용처를 모두 확인한다.

진행 상태:

- 완료: `features/conversation/compat.ts` 추가
- 완료: `@collab/feature-conversation/compat` package subpath 추가
- 완료: `conversation/domain/index.ts`에서 channel/input/memory compatibility wrapper 재수출을 제거한 뒤, 최종적으로 미사용 barrel 파일 자체를 삭제
- 완료: `InMemoryMemoryRepository`가 `createMemory` wrapper 대신 `ConversationMemory.start()`를 사용하도록 변경
- 완료: wrapper 동작 검증 테스트는 `compat` 경로를 명시적으로 사용하도록 변경
- 완료: conversation snapshot wrapper를 `compat` 경로로 이동하고 application/adapters는 `Session` 객체를 사용하도록 변경
- 완료: conversation fitness에 domain barrel wrapper 노출 금지와 compat 격리 규칙 추가

현재 compat 격리 완료 항목:

- `openedChannel`, `canAccept`, `policyOf`, `isForkedChannel`
- `inputComposed`, `isReadyToSend`, `hasAttachments`, `hasModelOverride`
- `createMemory`, `turnsOf`, `forkContextFor`, `restoredFrom`
- `createConversation`, `messageRecorded`, `messageSubstituted`, `exchangeRecorded`, `exchangeSettled`
- `findExchangeById`, `findExchangeOf`, `exchangesIn`, `hasActiveExchange`, `latestExchange`

남은 compat 후보:

- `instructionReceived`, `replyDelivered`, `instructionWithdrawn` 등 exchange snapshot wrapper
- `createSingleExecution`, `createPlanExecution`, `planProposed`, `coordinationRequested`, `stepConcluded` 등 execution wrapper
- `adjustmentSurfaceFromSnapshot`, `requiresSelection`, `requiresInput` 등 adjustment wrapper

### Phase 4. Domain service 도입

우선 후보:

- `ConversationMemoryTurnRecorder`
- `InstructionExecutionEventRecorder`
- `ExecutionPlanProgressPolicy`
- `CoordinationApprovalPolicy`
- `RuntimeExecutionPreparationService`
- `RuntimeToolProjectionService`
- `HandoffContextReloadPolicy`

원칙:

- use-case는 흐름 orchestration만 읽히게 한다.
- 정책 판단과 상태 전이는 domain object 또는 domain service로 이동한다.
- 외부 시스템 접근은 outbound port 뒤에 둔다.

### Phase 5. Chat Gateway runtime command 분리

작업:

1. 기존 instruction processor inline stub를 제거한다.
2. `receive_instruction`은 conversation state transition command로 유지하고 `CHAT_STATE_INSTRUCTION_PROCESSOR`에 `GatewayOrchestratedInstructionProcessorService`를 등록한다.
3. agent-runtime execution preparation과 driver factory는 `send_chat_prompt` -> `ChatPromptWorkflowService` 경로에서 NestJS provider token으로 조립한다.
4. SDK/CLI 선택은 model/runtime provider factory에서 결정한다.

검증:

- 기존 websocket smoke
- conversation route e2e
- runtime manifest/context engineering e2e

## 안티패턴 제거 기준

- use-case 파일 top-level에서 feature use-case를 직접 생성하지 않는다.
- application service는 adapter 구현체가 아닌 port token에 의존한다.
- outbound adapter는 agent-runtime use-case factory나 repository 구현체를 직접 생성하지 않는다. 필요한 경우 composition provider가 use-case bundle을 조립해 주입한다.
- root barrel은 외부 협력에 필요한 contract만 공개한다.
- compatibility wrapper는 신규 코드에서 사용하지 않는다.
- conversation은 runtime tool/SDK 세부사항을 알지 않는다.
- agent-runtime은 conversation aggregate 내부 상태를 직접 수정하지 않는다.
- `receive_instruction` command는 conversation state transition만 담당하고, runtime model/agent execution은 `send_chat_prompt` -> `ChatPromptWorkflowService` -> agent-runtime use-case/driver orchestration에서 담당한다.
- `ChatPromptWorkflowService`는 end-to-end command orchestration facade로만 남기고, route judgement, continuation state resolution, handoff reload, approval/workspace edit gate는 이름 있는 application service/policy 객체로 분리한다. 새로 분리된 helper도 socket, file IO, SDK/CLI 구현에 직접 접근하지 않는다.

## 우선순위

1. 남은 conversation compat 후보를 객체 모델로 전환하고 compat subpath로 이동한다.
2. `ChatPromptWorkflowService`의 남은 큰 분기 중 negotiation opening과 workspace edit disabled/blocked completion 응답 처리를 별도 application service로 분리한다.
3. runtime-backed instruction processor가 새 command로 필요해질 경우 기존 `receive_instruction`에 붙이지 말고 별도 adapter/port로 추가한다.
