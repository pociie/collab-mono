# Hexagonal Inbound Port and Domain Boundary Refactor Plan

## 목적

`features/conversation`, `features/agent-runtime`, `apps/services/chat-gateway`의 경계를 헥사고날 아키텍처와 객체지향 유스케이스 설계에 맞게 재정리한다. 현재 root barrel 축소와 subpath 분리는 상당 부분 진행되었지만, 외부 소비자가 아직 use-case factory, domain snapshot, adapter composition helper, runtime helper를 함께 볼 수 있는 구조가 남아 있다.

최종 목표는 다음과 같다.

- `conversation`과 `agent-runtime`은 서로 import하지 않는다.
- 외부 모듈은 각 feature의 **Inbound Port**를 통해서만 기능을 호출한다.
- 도메인 규칙은 application service가 아니라 aggregate, domain object, domain policy가 책임진다.
- `chat-gateway`는 NestJS composition root이자 orchestrator로서 feature inbound port와 outbound adapter를 DI로 연결한다.
- SDK, CLI, 파일 시스템, WebSocket, LightRAG, Dapr, Redis 같은 기술 의존은 adapter 또는 composition root에만 둔다.
- public export는 `inbound.ts`, `read-model.ts`, `composition/`처럼 목적이 분명한 module contract로 제한하고, 내부 domain/application 구현은 feature 내부에서 캡슐화한다.

## 설계 기준

이 계획은 `artifacts/agents/engineering/skill/source-driven-development/references/typescript-interface-usecase-design.md`의 원칙을 따른다.

- 인터페이스는 타입 장식이 아니라 협력 계약이다.
- use-case는 inbound port를 구현하고, outbound port와 domain object를 조합한다.
- adapter 구현체는 application/use-case에서 import하지 않는다.
- aggregate root는 내부 entity/collection 변경 권한을 가진 유일한 객체다.
- application 계층은 use-case 흐름만 담당하고, 조건 분기와 불변식은 domain object 또는 domain policy로 옮긴다.
- 외부에는 mutable domain object가 아니라 readonly view, DTO, snapshot, domain event를 노출한다.

## 현재 진단

### 1. Public surface가 아직 inbound port만을 표현하지 않는다

현재 `features/conversation/index.ts`와 `features/agent-runtime/index.ts`는 feature id 중심으로 축소되었다. 다음 단계에서는 root `index.ts`를 public facade로 재정의하되, 임의 barrel export가 아니라 `inbound.ts`, `read-model.ts`, `composition/index.ts`만 참조하는 얇은 공개 entry로 제한한다. 동시에 기존 주요 subpath에는 아직 여러 책임이 함께 노출되어 있다.

예:

- `@collab/feature-conversation/chat-session`
  - inbound port type
  - use-case factory
  - outbound `InstructionProcessor`
  - domain `ExecutionEvent`, `Memory`, `PlanExecution`, `SingleExecution`
- `@collab/feature-agent-runtime/runtime-orchestration`
  - inbound port type
  - use-case factory
  - outbound driver/client type
  - domain confidence/handoff/quality type
  - runtime helper function

문제:

- 외부 모듈이 inbound port가 아니라 factory 또는 domain helper에 직접 결합될 수 있다.
- public subpath가 늘어났지만, “외부 호출 입구”와 “composition root 조립 재료”가 분리되지 않았다.
- 리팩토링 시 내부 domain object 이름과 snapshot 형태가 외부 API 안정성에 영향을 준다.

목표 root facade:

```ts
export { CONVERSATION_FEATURE_ID } from './feature-id.js';
export type * from './inbound.js';
export type * from './read-model.js';
export * as conversationComposition from './composition/index.js';
```

규칙:

- root `index.ts`는 `inbound.ts`, `read-model.ts`, `composition/index.ts`, feature id만 재노출한다.
- root `index.ts`는 `domain/**`, `application/**`, `adapters/**`, legacy mixed public subpath를 직접 export하지 않는다.
- `inbound.ts`는 헥사고날 inbound port와 그 input/output contract만 제공한다.
- `read-model.ts`는 외부 조회, 이벤트, UI/API projection에 필요한 immutable read contract만 제공한다.
- `composition/index.ts`는 consumer composition root가 feature module을 조립할 때만 사용하는 public composition contract를 제공한다.

### 2. Chat Gateway outbound port가 거대 파일로 응집되어 있다

`apps/services/chat-gateway/application/ports/outbound/chat-prompt-ports.ts`는 다음 책임을 한 파일에 함께 가진다.

- team model settings
- model client factory
- runtime driver factory
- agent runtime profile reader
- runtime artifact reader
- MCP descriptor approval cache
- session recall persistence
- routing knowledge retriever
- workspace document reader
- context reviewer factory
- workflow modification parser
- socket publisher
- run store / run gateway publisher
- run quality observer and quality use-case bundle

문제:

- 포트가 feature capability 단위로 구분되지 않아 application service가 필요한 것보다 넓은 의존 표면을 본다.
- 테스트 대역과 provider 교체 범위가 커진다.
- “chat prompt workflow”라는 기술 흐름 이름이 여러 도메인 협력을 덮어버린다.

### 3. Application 계층에 도메인 판단이 남아 있다

최근 리팩토링으로 많은 정책 객체가 도입되었지만, gateway application service와 runtime use-case 주변에는 아직 다음 유형의 로직이 남아 있다.

- route contract를 runtime policy로 변환하는 절차적 mapping
- handoff reload request와 session continuation state의 projection 로직
- workspace edit approval payload 조립
- runtime manifest preparation 결과를 run trace/manifest로 투영하는 로직
- coordination/negotiation 결과를 WebSocket event로 직접 변환하는 일부 흐름

문제:

- use-case가 “무엇을 한다”보다 “어떻게 DTO를 조립한다”에 가까워진다.
- 같은 판단이 prompt workflow, negotiation workflow, approval workflow에서 반복될 수 있다.
- 도메인 규칙이 adapter event 형태에 끌려간다.

### 4. WebSocket emit이 application service에 일부 남아 있다

`workspace-approval-workflow.service.ts`, `negotiation-resolution-workflow.service.ts`에는 아직 `client.emit(...)`이 남아 있다.

문제:

- application 계층이 Socket.IO 전송 방식에 결합된다.
- 같은 결과를 CQRS, REST, test harness, MCP smoke runner에서 재사용하기 어렵다.
- publisher port를 통한 event projection 경계가 일관되지 않다.

### 5. Composition root와 public API의 용도가 섞여 있다

`chat-gateway.providers.ts`는 NestJS composition root이므로 feature use-case factory와 adapter 구현체를 알 수 있다. 하지만 이때 사용하는 subpath가 일반 소비자도 접근 가능한 public API와 동일하면, 실제 서비스 코드가 factory와 internal type을 직접 import하기 쉬워진다.

문제:

- `runtime-orchestration` subpath가 “일반 외부 API”인지 “composition root 조립 API”인지 모호하다.
- `composition`, `engine`, `model-execution` subpath의 허용 소비자 범위가 코드로 강제되지 않는다.

## 현재 구조와 전환 원칙

이 계획은 최종 구조를 한 번에 적용하지 않는다. 현재 코드에는 이미 기능을 제공하는 mixed public subpath와 application 내부 조립 코드가 있으므로, 다음 전환 원칙을 따른다.

현재 확인된 차이:

- `features/conversation`에는 `composition.ts`가 있지만 목표 구조의 `composition/index.ts` 디렉터리는 아직 없다.
- `features/agent-runtime`에는 목표 구조의 `composition/`, `inbound.ts`, `read-model.ts`가 아직 없다.
- `conversation`과 `agent-runtime`의 `package.json`은 `chat-session`, `routing`, `coordination`, `runtime-orchestration`, `engine`, `model-execution` 같은 mixed/technical subpath를 외부에 열고 있다.
- `chat-gateway.providers.ts`는 feature public composition API가 아니라 개별 `create*UseCase` factory를 직접 import한다.
- domain 디렉터리 대부분은 aggregate entry인 `domain/<concept>/index.ts` 없이 파일 단위로 직접 import된다.
- 일부 application 파일은 domain policy/factory/use-case를 직접 생성한다.

전환 원칙:

- 신규 public entry를 먼저 추가하고 기존 mixed public subpath는 migration 대상 surface로 유지한다.
- 소비자 코드를 신규 entry로 옮긴 뒤 기존 subpath를 축소한다.
- aggregate entry는 실제 aggregate/bounded context 경계를 분류한 뒤 추가한다. 기존 폴더에 무작정 `index.ts`를 추가하지 않는다.
- fitness는 처음부터 모두 error로 적용하지 않는다. 기존 코드가 위반하는 규칙은 warning으로 시작하고 migration이 끝난 뒤 error로 승격한다.
- 기능 보존이 우선이다. public entry 이동, composition 이동, aggregate entry 도입은 각 단계마다 typecheck와 기존 test를 통과해야 한다.

Severity 승격 기준:

| Governance area                                    | 초기    | 전환 완료 후 |
| -------------------------------------------------- | ------- | ------------ |
| feature 외부의 `domain/**` import                  | warning | error        |
| application의 aggregate deep import                | warning | error        |
| consumer module의 feature `create*UseCase` import  | warning | error        |
| use-case 내부 concrete Factory/Domain Service 생성 | warning | error        |
| root `index.ts` export allowlist 위반              | error   | error        |
| domain의 외부 기술 import                          | error   | error        |
| application의 adapter import                       | error   | error        |

Migration tracking:

- 각 governance rule은 `status: planned | warning | enforced`를 가진다.
- fitness report는 위반 파일뿐 아니라 “전환 대상인지 신규 위반인지”를 표시한다.
- 신규 파일에는 가능한 한 목표 규칙을 즉시 적용한다.

## 목표 공개 API 원칙

### Conversation

외부 일반 소비자가 볼 수 있는 표면은 inbound port와 read contract로 제한한다.

허용 공개 후보:

- `OpenChatSession`
- `ReceiveInstruction`
- `PublishMessage`
- `HaltExecution`
- `ConfirmExecutionPlan`
- `SubmitAdjustment`
- `CloseDiscussion`
- `RouteInstructionRequest`
- `ResolveCoordinationApproval`
- `ConversationInstructionRoute`
- `AgentWorkflowRouteContract`
- `ConversationRequestRef`
- `ConversationTaskRef`
- coordination request/approval read model
- workflow definition read model

module composition 내부 조립 후보:

- `createOpenChatSessionUseCase`
- `createReceiveInstructionUseCase`
- `createRouteInstructionRequestUseCase`
- `createResolveCoordinationApprovalUseCase`
- `createChatComposition`
- repository/event publisher in-memory 또는 Dapr/Redis adapter

이 목록은 외부 소비자가 직접 import할 공개 API가 아니라, `features/conversation/composition/` 내부가 사용할 수 있는 조립 재료다.

내부로 숨길 후보:

- `Memory`
- `PlanExecution`
- `SingleExecution`
- `ExecutionEvent`의 내부 상태 전이 variant
- domain wrapper 함수와 legacy helper

### Agent Runtime

외부 일반 소비자가 볼 수 있는 표면은 runtime 실행 요청을 표현하는 inbound port와 결과 read contract로 제한한다.

허용 공개 후보:

- `PrepareRuntimeExecution`
- `PrepareDynamicWorkflowExecution`
- `PrepareCompanionAgentTurn`
- `MergeDynamicWorkflowConsensus`
- `RunNegotiationSession`
- `GenerateAgentReply`
- `GenerateStructuredOutput`
- `EvaluateContextSufficiency`
- `EvaluateHandoffEvidenceGate`
- `RecordWorkflowObservation`
- runtime preparation input/result read contract
- handoff package read contract
- context sufficiency/confidence report read contract

module composition 내부 조립 후보:

- `createPrepareRuntimeExecutionUseCase`
- `createPrepareDynamicWorkflowExecutionUseCase`
- `createGenerateAgentReplyUseCase`
- `createGenerateStructuredOutputUseCase`
- SDK/CLI driver factory
- in-memory quality/session repositories

이 목록은 외부 소비자가 직접 import할 공개 API가 아니라, `features/agent-runtime/composition/` 내부가 사용할 수 있는 조립 재료다.

내부로 숨길 후보:

- runtime policy helper
- filesystem sandbox resolver helper
- dynamic workflow materialization helper
- quality profile mutation helper
- workflow declaration domain event helper

### Chat Gateway

`chat-gateway`는 두 feature의 내부 domain을 재노출하지 않는다.

역할:

- WebSocket/CQRS inbound adapter를 제공한다.
- 요청을 chat-gateway application command로 변환한다.
- NestJS provider token으로 conversation/agent-runtime inbound port를 주입한다.
- outbound adapter를 통해 model, runtime artifact, routing knowledge, session recall, publisher, run store를 연결한다.

금지:

- application service에서 SDK/CLI driver class 직접 생성
- application service에서 Socket.IO `client.emit` 직접 호출
- application service에서 feature 내부 repository 또는 domain wrapper import
- `conversation`과 `agent-runtime` 사이 직접 import

## Module Structure Governance

모든 feature/service module은 같은 root skeleton을 따른다. 필요한 디렉터리만 만들 수 있지만, 정의되지 않은 새 root 디렉터리는 governance 예외 없이 추가하지 않는다.

Depth 1 허용 구조:

```text
<module>/
  index.ts
  inbound.ts
  read-model.ts
  composition/
  application/
  domain/
  adapters/
  fitness/
  README.md
  package.json
  tsconfig.json
```

Depth 2 허용 구조:

```text
composition/
  index.ts
  <requirement>.ts

application/
  ports/
  use-cases/
  services/

domain/
  <bounded-context-or-aggregate>/

adapters/
  inbound/
  outbound/
```

Depth 3 이후 원칙:

- 도메인 개념을 표현하는 디렉터리만 둔다.
- 하나의 디렉터리는 “그룹 디렉터리” 또는 “파일 디렉터리” 중 하나여야 한다.
- `index.ts`를 제외한 `.ts` 파일이 있는 디렉터리에는 하위 도메인 디렉터리를 추가하지 않는다.
- `domain/<concept>/`는 `index.ts`와 같은 concept에 속한 `.ts` 파일만 가진다. 하위 디렉터리는 만들지 않는다.
- `domain/` 바로 아래에는 `<concept>/` 디렉터리만 허용하고 `.ts` 파일을 두지 않는다.
- `application/use-cases/<requirement>/` 안에서는 해당 요구사항을 만족하는 use-case와 협력 파일만 둔다.
- 별도 orchestration 전용 application 디렉터리는 표준 구조로 사용하지 않는다. 조정 성격의 흐름은 `application/use-cases/<requirement>/` 아래의 application 협력으로 표현한다.
- 전환기 호환 계층을 위한 별도 루트 디렉터리는 표준 구조에 포함하지 않는다. 기존 legacy public file/subpath는 migration inventory에 등록하고 제거한다.

Fitness 후보:

- `module-root-allowed-entries`: module root depth 1 허용 목록 위반을 검사한다.
- `application-allowed-children`: `application/` 아래 허용 디렉터리를 검사한다.
- `domain-concept-directory-only`: `domain/` 바로 아래 `.ts` 파일과 비개념 디렉터리를 금지한다.
- `domain-leaf-directory-only`: `domain/<concept>/`에서 `.ts` 파일과 하위 디렉터리 혼재를 금지한다.
- `adapters-directional-children-only`: `adapters/` 아래 `inbound`, `outbound` 외 디렉터리를 금지한다.
- `no-application-orchestration-directory`: orchestration 전용 application 하위 디렉터리 추가를 금지한다.
- `no-legacy-root-directory`: legacy 호환 전용 root 디렉터리 추가를 금지한다.

## 목표 프로젝트 구조

### Conversation

```text
features/conversation/
  index.ts                 # inbound/read-model/composition public facade
  inbound.ts                # 일반 외부 소비자용 inbound port contract
  read-model.ts             # 외부 조회/이벤트/read contract
  composition/              # 캡슐화된 module composition contract
    index.ts                # 외부 공개 composition entry
    conversation-module.ts
    chat-session.ts
    instruction-routing.ts
    coordination-flow.ts
    workflow-registry.ts
  application/
    ports/
      inbound/
      outbound/
    use-cases/
  domain/
    conversation/
      conversation.ts
      exchange.ts
      message.ts
    channel/
      channel.ts
      dispatch-policy.ts
    routing/
      instruction-route.ts
      route-governance.ts
    execution/
      execution-plan.ts
      coordination-request.ts
      coordination-approval.ts
      adjustment-surface.ts
    workflow/
      workflow-definition.ts
```

전환 방식:

- 기존 `chat-session.ts`, `routing.ts`, `coordination.ts`, `workflow.ts`는 당분간 유지한다.
- 새 `inbound.ts` subpath를 추가해 일반 소비자 진입점을 고정한다.
- 새 `read-model.ts` subpath는 외부로 전달해도 되는 snapshot/read contract만 공개한다.
- `composition/index.ts`는 개별 `create*UseCase`를 재노출하는 파일이 아니라, module이 제공하는 inbound port bundle과 필요한 outbound dependency contract를 캡슐화한 composition API를 제공한다.
- `composition/*` 내부 파일은 session, routing, coordination, workflow처럼 도메인 조립 단위별로 나누되 외부 import는 `@collab/feature-conversation/composition`으로 제한한다.
- 소비자 모듈은 `conversation` 내부 use-case factory를 import하지 않고, `composition/index.ts`가 제공하는 public composition API만 이용한다.
- 기존 legacy helper/subpath는 목표 구조에 포함하지 않는다. 필요한 경우 migration inventory에 등록하고 신규 코드 import를 금지한 뒤 제거한다.

### Agent Runtime

```text
features/agent-runtime/
  index.ts
  inbound.ts
  read-model.ts
  composition/
    index.ts
    agent-runtime-module.ts
    runtime-preparation.ts
    model-interaction.ts
    dynamic-workflow.ts
    handoff-continuation.ts
    quality-observation.ts
  application/
    ports/
      inbound/
      outbound/
    use-cases/
    services/
  domain/
    runtime-session/
    context-package/
    handoff/
    tooling/
    confidence/
    workflow-declaration/
    quality/
  adapters/
    outbound/
      model-execution/
      framework/
      session-store/
```

전환 방식:

- 기존 `runtime-orchestration.ts`는 migration 대상 public surface로 유지하되, 신규 import는 `inbound`와 `composition` subpath로 나눈다.
- use-case factory는 feature 내부에 숨기고, `composition/index.ts`에서 module-level composition API로만 접근한다.
- `composition/*` 내부 파일은 runtime preparation, model interaction, dynamic workflow, handoff, quality observation처럼 요구사항 조립 단위별로 나누되 외부 import는 `@collab/feature-agent-runtime/composition`으로 제한한다.
- `WorkflowAIClient`, `AgentRuntimeDriver`, SDK/CLI 관련 타입은 adapter/composition 전용 subpath에서만 공개한다.
- 일반 소비자는 runtime inbound port와 read model만 import한다.

### Public composition API 원칙

`composition/index.ts`는 framework-neutral한 공개 조립 표면이다. NestJS `Provider` 타입을 직접 반환하기보다, 소비자 module이 자신이 사용하는 DI framework에 맞게 변환할 수 있는 descriptor를 제공하는 것을 우선한다.

`composition/` 내부는 여러 파일을 가질 수 있다. 단, 외부 공개 entry는 `composition/index.ts`로 제한한다. 내부 파일은 조립되는 요구사항/도메인 협력을 기준으로 나눈다.

분리 기준:

- 하나의 composition 파일이 서로 다른 lifecycle의 repository, policy, processor를 함께 조립하면 나눈다.
- composition 내부 파일 이름은 `compose-*` 같은 동사 접두어보다 조립되는 요구사항/도메인 협력명을 표현한다.
- `runtime-preparation.ts`, `handoff-continuation.ts`, `coordination-flow.ts`처럼 외부 use-case bundle의 의미가 드러나야 한다.
- `openai.ts`, `redis.ts`처럼 기술명 중심 조립은 adapter composition 또는 consumer composition root로 밀어낸다.
- `composition/index.ts`는 public descriptor, public composition token 이름, 최상위 `compose*Module`만 export한다.
- `ports.ts`처럼 외부 export를 구성하는 별도 파일은 두지 않는다. 공개해야 하는 이름은 모두 `composition/index.ts`를 통해서만 노출한다.
- 내부 세부 composer는 필요할 때만 같은 package 내부에서 사용한다.

예시:

```ts
export const CONVERSATION_PORTS = {
  routeInstructionRequest: Symbol.for('conversation.routeInstructionRequest'),
  receiveInstruction: Symbol.for('conversation.receiveInstruction'),
} as const;

export interface ConversationCompositionDependencies {
  readonly instructionProcessor: unknown;
  readonly workflowRegistry: unknown;
  readonly shareSessionStore: unknown;
  readonly eventPublisher: unknown;
}

export function composeConversationModule(
  deps: ConversationCompositionDependencies,
): ConversationCompositionDescriptor {
  // 내부에서 create*UseCase를 조립한다.
}
```

소비자 module의 NestJS composition root는 이 descriptor를 Nest provider로 변환한다.

```ts
const conversation = composeConversationModule({
  instructionProcessor,
  workflowRegistry,
  shareSessionStore,
  eventPublisher,
});

{
  provide: CONVERSATION_PORTS.routeInstructionRequest,
  useValue: conversation.routeInstructionRequest,
}
```

이 구조의 핵심:

- feature는 내부 use-case factory와 aggregate 구조를 숨긴다.
- 소비자 module은 feature root facade 또는 feature가 공개한 `inbound.ts`, `read-model.ts`, `composition/index.ts`만 사용한다.
- 일반 application service는 inbound/read-model contract만 사용하고, composition contract는 consumer composition root에서만 사용한다.
- NestJS 의존은 가능하면 `chat-gateway/composition`에 둔다.
- NestJS 전용 composition이 반드시 필요해지면 별도 `nest-composition.ts` subpath로 명시하고, 일반 application code에서는 import하지 못하게 fitness rule을 둔다.

### Chat Gateway

```text
apps/services/chat-gateway/
  index.ts
  inbound.ts
  read-model.ts
  composition/
    index.ts
    chat-gateway-module.ts
    chat-prompt.ts
    workspace-approval.ts
    negotiation.ts
    runtime-inspection.ts
  application/
    ports/
      inbound/
      outbound/
        model/
        runtime-artifact/
        agent-profile/
        session-recall/
        routing-knowledge/
        publisher/
        run-store/
        quality/
    use-cases/
      chat-prompt/
      approval/
      negotiation/
      runtime-inspection/
  domain/
  adapters/
    inbound/
      websocket/
      cqrs/
    outbound/
      model/
      agent-artifact/
      agent-profile/
      routing-knowledge/
      socket/
      session/
      quality/
  composition/
    chat-gateway.tokens.ts
    chat-gateway.providers.ts
```

전환 방식:

- `application/ports/outbound/chat-prompt-ports.ts`를 capability별 파일로 분리한다.
- 기존 파일은 임시 re-export surface로 유지하되 migration inventory에 등록한다.
- `ChatPromptWorkflowService`는 feature inbound port와 chat-gateway outbound port만 주입받는다.
- approval/negotiation workflow service도 publisher port만 사용한다.
- `conversation`과 `agent-runtime` 사이의 모델 변환은 outbound adapter가 아니라 `application/use-cases/<requirement>/` 내부 협력으로 둔다. outbound port는 외부 시스템으로 나가는 의존을 표현하고, 내부 모델 변환은 bounded context 간 언어 변환을 표현한다.

## 단계별 리팩토링 계획

### Phase 1. Public API를 inbound / composition / migration surface로 분류

작업:

1. `features/conversation/*.ts`, `features/agent-runtime/*.ts` public subpath export를 표로 분류한다.
2. 각 export를 `general-inbound`, `read-model`, `module-composition`, `adapter-only`, `migration-surface`, `internal-candidate`로 태깅한다.
3. 신규 코드에서 허용할 import 경로와 금지할 import 경로를 정한다.
4. 현재 `package.json` exports에 열린 mixed subpath를 migration 유지, 신규 entry 이동, 제거 후보로 분류한다.
5. 기존 소비자별 사용처를 `chat-gateway`, `web`, `team-collaboration`, `workspace-model`, `test`로 나눠 migration 순서를 정한다.

산출물:

- `conversation` public API 분류표
- `agent-runtime` public API 분류표
- `chat-gateway`에서 허용되는 feature import allowlist
- mixed public subpath deprecation 표
- governance rule severity 전환표

완료 기준:

- 일반 application service는 feature `inbound` 또는 read contract만 import한다.
- 소비자 module의 composition root만 feature `composition` API를 import한다.
- 소비자 module은 feature 내부 `create*UseCase` factory를 import하지 않는다.
- adapter 구현체는 adapter/composition layer에서만 import한다.
- 기존 mixed public subpath는 제거되지 않았더라도 migration surface로 표시되어 신규 코드 사용이 금지된다.

### Phase 2. Inbound Port 전용 subpath 도입

작업:

1. `features/conversation/inbound.ts`를 추가한다.
2. `features/agent-runtime/inbound.ts`를 추가한다.
3. 두 파일은 inbound port type과 외부 입력/결과 read contract만 export한다.
4. 기존 `chat-session.ts`, `runtime-orchestration.ts`에서 inbound type을 계속 re-export하되 신규 gateway 코드는 `inbound` subpath로 이동한다.
5. `read-model.ts`를 추가하되 기존 domain snapshot을 그대로 노출하지 않고 외부 조회/이벤트/view contract만 선별한다.
6. root `index.ts`는 신규 entry가 안정화된 뒤 feature id, inbound, read-model, composition만 재노출하도록 변경한다.

Conversation 후보:

- `OpenChatSession`
- `ReceiveInstruction`
- `PublishMessage`
- `HaltExecution`
- `ConfirmExecutionPlan`
- `SubmitAdjustment`
- `CloseDiscussion`
- `RouteInstructionRequest`
- `ResolveCoordinationApproval`

Agent Runtime 후보:

- `PrepareRuntimeExecution`
- `PrepareDynamicWorkflowExecution`
- `PrepareCompanionAgentTurn`
- `MergeDynamicWorkflowConsensus`
- `RunNegotiationSession`
- `GenerateAgentReply`
- `GenerateStructuredOutput`
- `EvaluateContextSufficiency`
- `EvaluateHandoffEvidenceGate`
- `RecordWorkflowObservation`

완료 기준:

- `chat-gateway/application/**`에서 use-case port type은 `inbound` subpath에서 import한다.
- `runtime-orchestration`과 `chat-session`은 migration surface 또는 composition 경로로만 남는다.
- root `index.ts` 전환 전에는 기존 feature id-only 정책을 유지할 수 있다. root facade 전환은 신규 entry 사용처 이동이 끝난 뒤 수행한다.

### Phase 3. Public module composition surface 분리

작업:

1. `features/conversation/composition.ts`를 즉시 제거하지 않고 `features/conversation/composition/index.ts`로 점진 이동한다.
2. `features/agent-runtime/composition/index.ts`를 새로 만들고 runtime use-case factory, quality repository, model driver factory 조립을 캡슐화한 module composition API를 제공한다.
3. `chat-gateway.providers.ts`는 feature의 public `composition` entry만 import하고, 개별 `create*UseCase`를 import하지 않는다.
4. 일반 application service에서 factory import를 금지한다.
5. 기존 `runtime-orchestration.ts`, `chat-session.ts`, `routing.ts`, `coordination.ts`의 factory re-export는 migration surface로 유지하고 신규 import를 금지한다.

완료 기준:

- `rg "create.*UseCase" apps/services/chat-gateway/application -n` 결과가 없다.
- feature 내부 `create*UseCase` import는 해당 feature 내부 또는 feature `composition/**`에서만 발견된다.
- `chat-gateway.providers.ts`는 feature public composition descriptor를 NestJS provider token으로 변환한다.
- `chat-gateway.providers.ts`가 provider token 중심으로 feature inbound port를 조립하되, feature 내부 생성 함수에는 결합하지 않는다.
- `chat-gateway.providers.ts`의 직접 `create*UseCase` import가 제거된 뒤에야 consumer factory deep import rule을 error로 승격한다.

### Phase 4. Chat Gateway outbound port 분리

작업:

`chat-prompt-ports.ts`를 다음 파일로 나눈다.

```text
application/ports/outbound/model/model-client-factory.ts
application/ports/outbound/model/team-model-settings-reader.ts
application/ports/outbound/runtime/agent-runtime-driver-factory.ts
application/ports/outbound/runtime/agent-runtime-profile-reader.ts
application/ports/outbound/runtime/runtime-artifact-reader.ts
application/ports/outbound/runtime/mcp-descriptor-approval-cache.ts
application/ports/outbound/session/session-persistence-resolver.ts
application/ports/outbound/session/chat-session-recall-store.ts
application/ports/outbound/routing/routing-knowledge-retriever.ts
application/ports/outbound/workspace/workspace-document-reader.ts
application/ports/outbound/context/context-reviewer-factory.ts
application/ports/outbound/workflow/workflow-modification-parser.ts
application/ports/outbound/publisher/chat-prompt-client-publisher.ts
application/ports/outbound/run/run-store.ts
application/ports/outbound/run/run-gateway-publisher.ts
application/ports/outbound/quality/run-quality-observer.ts
```

전환 방식:

- 기존 `chat-prompt-ports.ts`는 한동안 re-export만 수행한다.
- 각 service는 자신이 필요한 port 파일만 import한다.
- provider token도 capability별 파일 또는 `chat-gateway.tokens.ts`로 정리한다.

완료 기준:

- `chat-prompt-ports.ts`에 domain DTO와 port 정의가 직접 남지 않고 re-export만 남는다.
- 각 use-case/service constructor가 필요한 최소 port만 받는다.
- 테스트 대역 작성 시 거대한 port 파일 import가 필요하지 않다.

### Phase 5. WebSocket event 발행을 publisher port로 통일

작업:

1. `workspace-approval-workflow.service.ts`의 `client.emit(...)`을 `ChatPromptClientPublisher` 또는 approval 전용 publisher port로 교체한다.
2. `negotiation-resolution-workflow.service.ts`의 `ctx.client.emit(...)`을 negotiation/reply publisher port로 교체한다.
3. WebSocket inbound adapter가 직접 emit해야 하는 connection/session snapshot 응답과 application event publishing을 구분한다.

완료 기준:

- `rg "client\\.emit|ctx\\.client\\.emit" apps/services/chat-gateway/application -n` 결과가 없다.
- Socket.IO event name은 outbound socket adapter에서만 관리된다.
- application service 테스트는 fake publisher로 검증한다.

### Phase 6. Domain collaboration modeling and aggregate 강화

이 단계는 Aggregate class 목록을 먼저 만드는 작업이 아니다. `concept-modeling.md`의 collaboration-first 원칙에 따라, use-case가 만족해야 하는 협력을 먼저 식별하고 그 협력 안에서 Aggregate Root, Entity, Value Object, Factory, Policy, Domain Service의 역할을 배치한다.

핵심 원칙:

- 객체 이름을 먼저 정하지 않는다. 사용자가 달성하려는 기능과 그 기능을 만족시키는 협력을 먼저 적는다.
- 협력 이름은 기술 동작이 아니라 도메인 사건이나 업무 의미를 표현한다.
- `*Dispatch`, `*Flow`, `*Handler`, `*Manager`처럼 구현 흐름을 설명하는 이름은 가능한 한 피한다.
- Aggregate는 협력 안에서 자기 불변식과 상태 전이를 책임진다.
- 여러 Aggregate를 함께 보고 판단해야 하는 경우 Domain Service 또는 Policy가 협력의 진입점이 될 수 있다.
- Application use-case는 여러 Aggregate의 내부 상태를 직접 조율하지 않고, 도메인 협력 객체 또는 Aggregate Root에게 비즈니스 사건을 전달한다.
- Concrete Factory, Policy, Domain Service는 composition에서 조립하고, use-case는 interface/상위 역할 타입에 의존한다.

#### Collaboration inventory 작성

먼저 use-case별로 다음 표를 작성한다.

| 항목           | 설명                                                           |
| -------------- | -------------------------------------------------------------- |
| 요구사항       | 이 협력이 없으면 표현되지 않는 사용자/시스템 요구사항          |
| 협력 이름      | 도메인 언어로 된 사건 또는 업무 의미                           |
| 참여 객체      | Aggregate Root, Entity, Value Object, Policy, Factory 후보     |
| 협력 진입점    | Aggregate Root method 또는 Domain Service/Policy               |
| 상태 전이 권한 | 어떤 Aggregate가 어떤 상태를 바꿀 수 있는지                    |
| 외부 의존      | repository, publisher, model, filesystem 등 outbound port 후보 |

Conversation 협력 후보:

| Collaboration  | 책임                                                                                    | 참여 객체                                              | 진입점 후보                                      |
| -------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------ |
| 지시 접수      | 사용자 지시를 대화 교환으로 접수하고 추적 가능한 단위로 만든다                          | Conversation, Instruction, Exchange, Message           | `Conversation.receiveInstruction`                |
| 채널 진행 결정 | 현재 채널에서 새 지시를 받을 수 있는지, 대기/병렬/실시간 중 어떤 진행 방식인지 판단한다 | Channel, Exchange, ChannelPolicy                       | Channel domain method 또는 Channel domain policy |
| 응답 완결      | 실행 결과를 원래 exchange에 연결하고 메시지 기록을 완결한다                             | Conversation, Exchange, Message                        | `Conversation.deliverReply`                      |
| 계획 합의      | 계획 제안, 사용자 확인, 단계 진행 가능 여부를 관리한다                                  | ExecutionPlan, PlanStep, CoordinationRequest           | `ExecutionPlan.propose`, `ExecutionPlan.confirm` |
| 조정 결정      | 승인/거절/선택 응답을 기록하고 관련 실행 상태를 재개 가능하게 만든다                    | CoordinationApproval, AdjustmentSurface, ExecutionPlan | CoordinationApproval 또는 ExecutionPlan          |
| 채널 분기      | 병렬 작업을 위해 새 채널과 필요한 맥락 참조를 만든다                                    | Channel, Thread, MemoryRef                             | Channel domain method 또는 channel policy        |

Agent Runtime 협력 후보:

| Collaboration        | 책임                                                                                    | 참여 객체                                                 | 진입점 후보                        |
| -------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------- | ---------------------------------- |
| 실행 준비            | 사용자 지시와 route/context evidence를 실행 가능한 runtime 준비 결과로 만든다           | RuntimeExecutionPlan, ContextPackage, ExecutionConfidence | Runtime preparation factory/policy |
| 컨텍스트 적재        | handoff, session continuation, artifact context, budget 결과를 실행 컨텍스트로 구성한다 | ContextPackage, HandoffPackage, ContextBudget             | Context package aggregate/policy   |
| 핸드오프 재적재 판단 | 전달받은 handoff evidence가 부족한 경우 수정이 아니라 재적재 요청을 만든다              | HandoffPackage, HandoffEvidenceGate, HandoffReloadRequest | Handoff domain service/policy      |
| 도구 역량 구성       | skill, MCP, hook, native tool 사용 가능성을 정책과 승인 상태에 맞게 구성한다            | ToolCapabilitySet, ToolApprovalPolicy                     | Tooling aggregate/policy           |
| 실행 신뢰도 판단     | 위험도, 검증 가능성, 컨텍스트 충분성, 복잡도를 판단한다                                 | ExecutionConfidence, ConfidenceDimension                  | Execution confidence policy        |

#### Aggregate collaboration code pattern

권장되는 use-case 흐름은 “Aggregate를 줄줄이 직접 조작하는 코드”가 아니라, 이름 있는 협력에 입력을 전달하고 그 결과를 저장/publish하는 형태다.

피해야 할 형태:

```ts
const exchange = conversation.receiveInstruction(instruction);
const decision = channelPolicy.decide({ channel, exchange });
channel.applyDecision(decision);
conversation.recordThinking(exchange.id);
```

권장 형태:

```ts
const outcome = instructionReception.receive({
  channel,
  conversation,
  instruction,
});

await conversations.save(outcome.conversation);
await channels.save(outcome.channel);
await eventPublisher.publish(outcome.events);
```

위 예시의 `instructionReception`은 이름 그대로 “지시 접수” 협력을 표현하는 상위 역할이다. 구체 구현체 이름은 도메인 언어를 유지해야 하며, 단순히 코드 흐름을 설명하는 `Dispatch`, `Flow`, `Handler` 접미사를 붙이지 않는다.

#### Aggregate와 협력 역할 분리

- Aggregate Root는 자기 내부 Entity/Value Object의 상태 전이와 불변식을 책임진다.
- Domain Service는 여러 Aggregate를 함께 보고 판단해야 할 때만 둔다.
- Policy는 판단 규칙을 표현하고 상태를 변경하지 않는다.
- Factory는 협력 객체 구성과 구현체 조율을 담당한다.
- Application use-case는 repository 조회, 협력 호출, 저장, event publish만 담당한다.
- 협력 결과는 domain event 또는 read-model friendly snapshot으로 반환한다.

#### Phase 6 실행 절차

1. use-case별 collaboration inventory를 작성한다.
2. 각 collaboration이 없으면 표현되지 않는 요구사항을 기록한다.
3. 참여 Aggregate/Entity/Value Object를 식별한다.
4. 협력 진입점이 Aggregate Root method인지 Domain Service/Policy인지 결정한다.
5. 상태 전이 권한을 Aggregate Root 메서드로 옮긴다.
6. 여러 구현체 또는 정책 조율이 필요한 경우 Factory interface를 추가한다.
7. use-case dependency를 concrete class가 아니라 interface/상위 역할 타입으로 변경한다.
8. composition에서 concrete Factory/Policy/Domain Service를 조립한다.
9. fitness rule은 warning으로 시작하고 migration 완료 후 error로 승격한다.

#### Conversation

강화 대상:

- `ConversationSession`
  - message, exchange, channel, execution summary를 하나의 세션 협력으로 다룰 필요가 있는지 먼저 검증한다.
  - 여러 Aggregate의 read model 조합에 가깝다면 Aggregate Root가 아니라 application/read-model 협력으로 둔다.
  - `receiveInstruction`, `recordAssistantReply`, `requestApproval`, `settleCoordination` 같은 도메인 메서드 중심으로 상태 전이를 캡슐화한다.
- `Channel`
  - 진행 정책을 값으로 노출하지 않고 `canAcceptInstruction`, `requiresReplyBeforeNextInstruction`, `canProceedInParallel` 같은 도메인 행위로 표현한다.
- `ExecutionPlan`
  - plan proposed/confirmed/coordination requested/concluded 상태 전이를 객체 메서드로 캡슐화한다.
- `CoordinationApproval`
  - resolved/rejected를 `settledAt`, `isResolved`, `isRejected`로 표현한다.
- `AdjustmentSurface`
  - `requiresSelection(surface)` 같은 외부 분기를 다형 projection 또는 surface object 행위로 대체한다.

#### Agent Runtime

강화 대상:

- `RuntimeExecutionPlan`
  - agent selection, model selection, tool policy, sandbox mount, expected output을 하나의 실행 계획 객체로 묶는다.
- `ContextAssemblyPlan`
  - loaded refs, handoff refs, continuation state, budget report, reload request를 context package 협력으로 다룬다.
- `HandoffPackage`
  - handoff document, evidence gate, revision request, reload plan을 한 생명주기로 관리한다.
- `ToolCapabilitySet`
  - skill/MCP/hook/native SDK tool capability를 capability evidence와 approval policy로 표현한다.
- `ExecutionConfidence`
  - risk/verifiability/context sufficiency/domain complexity를 정책 객체가 판단하도록 만든다.

완료 기준:

- use-case 내부에서 `if (kind === ...)` 분기가 반복되는 지점이 domain policy 또는 이름 있는 domain collaboration으로 이동한다.
- use-case가 여러 Aggregate의 상태 전이를 직접 순서대로 호출하는 지점은 collaboration inventory에 등록되고, 필요한 경우 Domain Service/Policy로 이동한다.
- aggregate 내부 collection은 mutable reference로 외부에 노출되지 않는다.
- external consumer는 snapshot/read model만 받는다.

#### Aggregate directory governance

Aggregate 또는 bounded context를 의미하는 `domain/<concept>/` 디렉터리는 내부 `index.ts`를 통해서만 같은 feature 내부 application/domain 계층에 노출한다. 이 `index.ts`는 외부 package public API가 아니라, feature 내부 캡슐화 entry다.

권장 구조:

```text
domain/
  handoff/
    index.ts                 # feature 내부에서만 import 가능한 aggregate entry
    handoff-package.ts        # Aggregate Root
    handoff-context-ref.ts
    handoff-evidence-gate.ts
    handoff-reload-policy.ts
  tooling/
    index.ts
    tool-capability-set.ts    # Aggregate Root
    tool-approval-policy.ts
    mcp-capability.ts
```

규칙:

- `domain/<concept>/index.ts`는 Aggregate Root, Factory, Domain Service, 외부 협력에 필요한 Value Object, domain event만 최소 공개한다.
- 같은 aggregate 내부 객체는 aggregate root를 통해 변경되어야 한다.
- application 계층은 `domain/<concept>/index.ts`를 통해 aggregate root와 필요한 read-only contract만 import한다.
- 다른 aggregate는 내부 entity를 직접 import하지 않고 aggregate root나 ID/reference value object로 협력한다.
- feature 외부 모듈은 `@collab/feature-*/domain/**` 또는 `domain/<concept>/index.ts`를 import할 수 없다.
- feature 외부에 필요한 조회 형태는 `read-model.ts`로 승격한다.
- feature 외부에 필요한 실행 입구는 `inbound.ts`로 승격한다.
- Factory와 Domain Service는 같은 aggregate/bounded context 내부 협력에 필요하면 `domain/<concept>/index.ts`에서 export할 수 있다.
- 단, 이 export는 feature 내부 application/domain 계층을 위한 entry이며 외부 package 공개 API가 아니다.

Fitness 후보:

- `aggregate-deep-import`: `domain/<concept>/*.ts` deep import가 같은 aggregate 내부가 아닌 곳에서 발생하면 경고한다.
- `aggregate-index-external-import`: feature 외부에서 `@collab/feature-*/domain/**` import가 발생하면 error로 처리한다.
- `aggregate-root-mutation`: application 계층에서 aggregate 내부 collection 또는 entity 상태를 직접 변경하면 error로 처리한다.
- `aggregate-root-required`: `domain/<concept>/index.ts`가 Aggregate Root를 export하지 않거나 내부 helper만 export하면 경고한다.
- `aggregate-entry-export-allowlist`: `domain/<concept>/index.ts` export가 Aggregate Root, Factory, Domain Service, Value Object, Domain Event 허용 범위를 벗어나면 경고한다.
- `aggregate-entry-no-adapter-export`: `domain/<concept>/index.ts`가 adapter, repository implementation, SDK/CLI driver, NestJS provider를 export하면 error로 처리한다.
- `usecase-multiple-aggregate-coordination`: use-case가 두 개 이상의 Aggregate 상태 전이를 직접 순서대로 호출하면 warning으로 처리한다.
- `collaboration-inventory-required`: 반복되는 cross-aggregate coordination이 발견되면 collaboration inventory 등록을 요구한다.
- `technical-collaboration-name`: 새 Domain Service/Policy/Factory 이름이 `*Dispatch`, `*Flow`, `*Handler`, `*Manager`처럼 구현 흐름 중심이면 warning으로 처리한다.

강제 수단:

1. `package.json` `exports`에서 `./domain/*`, `./application/*`, `./adapters/*`를 열지 않는다.
2. root governance fitness가 feature 외부 import에서 `@collab/feature-*/domain/**` 패턴을 error로 처리한다.
3. `domain/<concept>/index.ts` export 구문을 AST로 읽어 허용 suffix와 파일 위치를 검사한다.
4. 허용 suffix 예시는 `*Package`, `*Plan`, `*Session`, `*Factory`, `*Policy`, `*Service`, `*Event`, `*Ref`, `*Id`, `*Snapshot`이다. 단, suffix는 보조 신호일 뿐이고 도메인 이름이 우선한다.
5. `Domain Service`는 `domain/<concept>/` 안에 위치해야 하며 `domain/services/` 같은 공용 잡동사니 디렉터리로 모으지 않는다.
6. `Factory`와 `Policy`가 외부 기술 import를 갖는지 검사한다. domain 계층의 Factory/Policy는 SDK, NestJS, WebSocket, fs, Dapr, Redis를 import할 수 없다.
7. feature 내부 application 계층이 `domain/<concept>/<internal-file>`을 직접 import하면 warning으로 시작하고, 전환 완료 후 error로 승격한다.

#### Collaboration factory governance

DIP를 지키기 위해 객체 협력은 concrete class를 직접 흩어 조립하지 않고 Factory 또는 module composition이 조율한다. 도메인 판단은 Policy 또는 Aggregate가 담당한다.

규칙:

- use-case는 concrete adapter, SDK client, repository implementation을 직접 생성하지 않는다.
- 여러 port 구현체나 domain object 협력을 조합해야 하면 `*Factory`를 둔다.
- factory는 구현체 선택과 협력 조립을 담당하고, 비즈니스 판단 자체는 domain policy 또는 aggregate에 둔다.
- policy는 도메인 판단 규칙을 표현하며 외부 기술 의존을 갖지 않는다.
- Aggregate 내부 생성은 standalone Factory 객체가 아니라 Aggregate Root의 factory method로 표현한다.
- Aggregate Root factory method는 `create`, `start`, `open`, `rehydrate`, `fromSnapshot`처럼 Aggregate 자신의 불변식과 내부 객체 구성을 위한 named constructor로 제한한다.
- standalone Factory 객체는 여러 port 구현체, policy, domain object 협력을 조율해야 할 때만 둔다.
- application composition factory는 inbound use-case가 필요로 하는 outbound port와 domain policy를 조합한다.
- consumer module은 feature 내부 factory를 직접 import하지 않고 feature public `composition` entry를 이용한다.

생성 위치 규칙:

- `new *Factory(...)` 형태의 standalone Factory 생성은 `composition/**` 또는 test에서만 허용한다.
- Aggregate 내부에서는 `new *Factory(...)`를 호출하지 않는다. Aggregate 내부 생성은 `AggregateRoot.create(...)`, `AggregateRoot.rehydrate(...)` 같은 factory method로 표현한다.
- Domain Service가 class/object로 표현되는 경우 concrete instance 생성은 `composition/**` 또는 test에서만 허용한다.
- use-case, adapter, 다른 aggregate는 concrete Domain Service를 직접 생성하지 않는다.
- use-case는 Factory/Domain Service/Policy를 interface 또는 상위 역할 타입으로 주입받는다.

고정적으로 관리할 패턴:

| Pattern   | 책임                         | 사용 예                                                 |
| --------- | ---------------------------- | ------------------------------------------------------- |
| `Factory` | 협력 객체 생성과 구현체 조율 | `WorkflowPlannerFactory`, `RuntimeExecutionPlanFactory` |
| `Policy`  | 도메인 판단 규칙             | `ExecutionConfidencePolicy`, `HandoffReloadPolicy`      |

주의:

- `Factory`가 비즈니스 판단을 모두 흡수하면 God Factory가 되므로, 판단은 `Policy`나 Aggregate에 남긴다.
- `Policy`가 구현체 생성이나 외부 시스템 호출을 담당하면 안 된다.
- Projector, Assembler, Registry, Catalog 같은 이름은 도메인 개념을 잘 표현한다면 사용할 수 있지만, 프로젝트 공통 강제 패턴으로 두지는 않는다.
- use-case는 이 협력 객체들을 port/interface로 주입받아 흐름을 구성한다.

Fitness 후보:

- `new-concrete-in-usecase`: use-case 내부에서 adapter/framework/model driver concrete class를 `new`로 생성하면 error로 처리한다.
- `standalone-factory-instantiation-boundary`: `new *Factory(...)`가 `composition/**` 또는 test 밖에서 발생하면 error로 처리한다.
- `aggregate-factory-method-only`: Aggregate 내부에서 `new *Factory(...)`가 발생하면 error로 처리하고, Aggregate Root factory method 사용을 요구한다.
- `domain-service-instantiation-boundary`: `new *Service(...)` 중 Domain Service concrete instance가 `composition/**` 또는 test 밖에서 발생하면 error로 처리한다.
- `usecase-domain-collaboration-interface`: use-case dependency type이 concrete Factory/Domain Service 구현체이면 warning으로 시작하고 전환 후 error로 승격한다.
- `factory-deep-import-from-consumer`: consumer module에서 feature 내부 `*Factory` 또는 `create*UseCase`를 deep import하면 error로 처리한다.
- `ambiguous-factory-name`: `Factory`가 무엇을 조립하는지 이름으로 드러나지 않으면 warning으로 처리한다.
- `policy-selection-outside-factory`: provider/model/tool policy 선택 분기가 use-case에 반복되면 warning으로 처리한다.

Composition에서의 Factory/Policy 사용 방식:

- `composition/index.ts`는 consumer module에 필요한 public composition descriptor만 공개한다.
- `composition/<requirement>.ts` 내부에서는 필요한 Factory와 Policy를 import해 use-case graph를 만든다.
- 구현체 선택은 composition 또는 Factory가 담당하고, use-case는 주입된 interface/port만 사용한다.
- Policy는 판단을 담당하지만 concrete 구현체 생성은 담당하지 않는다.
- Factory는 concrete 구현체를 조율할 수 있지만 판단 규칙을 직접 품지 않는다. 판단이 필요하면 Policy를 주입받는다.
- 여러 provider/driver/tool 구현체가 필요한 경우 composition은 `Factory`에 후보 구현체와 정책을 전달하고, Factory는 use-case가 사용할 협력 객체를 반환한다.

예시:

```ts
const runtimePolicy = new ExecutionConfidencePolicy(thresholds);
const runtimeFactory = new RuntimeExecutionPlanFactory({
  modelDriverFactory,
  toolCapabilityFactory,
  policy: runtimePolicy,
});

return {
  prepareRuntimeExecution: createPrepareRuntimeExecutionUseCase({
    runtimeFactory,
    contextRepository,
  }),
};
```

이 예시에서 `composition`은 어떤 구현체와 정책이 쓰이는지 나열하고, `Factory`는 협력 객체를 구성하며, `Policy`는 도메인 판단만 담당한다.

### Phase 7. Feature 간 contract를 chat-gateway application command로 격리

작업:

1. `conversation`의 route result를 `chat-gateway` 내부 application command로 변환한다.
2. 이 command를 `agent-runtime` inbound input으로 변환하는 mapper를 `chat-gateway/application/use-cases/<requirement>`의 적절한 요구사항 디렉터리에 둔다.
3. `agent-runtime` 결과를 conversation state update, run trace, approval request, WebSocket event로 나누어 투영한다.

원칙:

- `conversation`은 runtime driver, tool, SDK, context package를 모른다.
- `agent-runtime`은 chat session repository, socket event, approval UI DTO를 모른다.
- 두 feature 사이의 translation은 `chat-gateway` application use-case 내부 협력에 둔다.
- 이 translation 협력은 outbound port가 아니다. outbound port는 LightRAG, file system, WebSocket, model provider, Dapr, Redis처럼 애플리케이션 바깥으로 나가는 의존을 표현한다.
- translation 협력은 내부 bounded context 간 언어 변환을 담당하며, 외부 시스템 호출을 직접 수행하지 않는다.
- `AgentWorkflowRouteContract` 같은 conversation 용어가 agent-runtime 내부 객체로 직접 흘러가지 않도록 gateway 전용 application command를 둔다.
- `RuntimeExecutionPlan` 같은 agent-runtime 용어가 conversation domain event로 직접 흘러가지 않도록 gateway 전용 projection을 둔다.

완료 기준:

- `features/conversation/**`에서 `@collab/feature-agent-runtime` import가 없다.
- `features/agent-runtime/**`에서 `@collab/feature-conversation` import가 없다.
- gateway application translation mapper는 명시적인 test를 가진다.

### Phase 8. Project governance fitness 도입

`fitness`는 특정 feature module의 내부 검사 모음이 아니라, 프로젝트 전체에 적용되는 아키텍처 거버넌스 계층으로 둔다. 개별 module fitness는 보조 검사로 유지할 수 있지만, 새 규칙은 root `fitness/` 아래에서 “어떤 일관성을 지키는가”를 기준으로 분류한다.

목표:

- 모듈별 취향이 아니라 프로젝트 전체의 코드 작성 규칙을 고정한다.
- public API, layer dependency, DI composition, domain encapsulation, adapter isolation 같은 구조적 원칙을 자동 검사한다.
- `conversation`, `agent-runtime`, `chat-gateway`뿐 아니라 이후 추가될 feature도 같은 규칙을 적용받는다.
- fitness rule 이름이 특정 구현체보다 governance intent를 표현하게 한다.

권장 구조:

```text
fitness/
  governance/
    public-api-surface.fitness.mjs
    layer-dependency.fitness.mjs
    composition-boundary.fitness.mjs
    domain-encapsulation.fitness.mjs
    aggregate-boundary.fitness.mjs
    collaboration-factory.fitness.mjs
    adapter-isolation.fitness.mjs
    naming-and-structure.fitness.mjs
  project/
    package-boundary.fitness.mjs
    workspace-imports.fitness.mjs
    test-coverage-scope.fitness.mjs
  runtime/
    execution-surface.fitness.mjs
    tool-sandbox-governance.fitness.mjs
  reporting/
    fitness-report.mjs
```

분류 기준:

| Governance category         | 검사 목적                                                                             | 예시 규칙                                                                         |
| --------------------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `public-api-surface`        | 외부 공개 API가 root facade, inbound/read-model/composition contract 중심인지 확인    | root `index.ts`는 public entries만 재노출, 내부 factory 일반 소비 금지            |
| `layer-dependency`          | domain/application/adapters 계층 방향 유지                                            | domain의 NestJS/React/SDK import 금지, application의 adapter import 금지          |
| `composition-boundary`      | DI/composition 책임이 module composition 또는 consumer composition root에 있는지 확인 | consumer는 feature public `composition` entry만 사용하고 내부 factory import 금지 |
| `domain-encapsulation`      | aggregate 내부 상태와 domain rule이 외부로 새지 않는지 확인                           | domain snapshot/read model 외 mutable object export 금지                          |
| `aggregate-boundary`        | bounded context/aggregate directory 접근이 Aggregate Root 중심인지 확인               | aggregate deep import 금지, 외부 module의 `domain/**` import 금지                 |
| `collaboration-factory`     | DIP 기반 객체 협력 조립이 factory/composition을 통해 이루어지는지 확인                | use-case의 concrete adapter 생성 금지, consumer의 내부 factory deep import 금지   |
| `adapter-isolation`         | 기술 구현이 port 뒤에 숨는지 확인                                                     | WebSocket `emit`, SDK client, fs access가 adapter로 제한                          |
| `naming-and-structure`      | service/use-case/port naming이 역할을 드러내는지 확인                                 | `*Manager`, 모호한 `*Service` 신규 도입 경고                                      |
| `package-boundary`          | workspace package 간 허용 import만 사용하는지 확인                                    | `conversation` ↔ `agent-runtime` 직접 import 금지                                 |
| `runtime-execution-surface` | CLI/SDK/native tool 실행 표면이 공통 정책을 통과하는지 확인                           | driver 직접 생성 금지, sandbox policy projection 누락 금지                        |

초기 governance rule:

- feature root import 금지 유지
- feature root `index.ts`는 feature id, `inbound.ts`, `read-model.ts`, `composition/index.ts`만 재노출
- `inbound.ts`는 inbound port와 input/output contract만 export
- `read-model.ts`는 immutable read contract/projection/event view만 export
- `composition/index.ts`는 module composition descriptor와 public composition token만 export
- domain/application 내부 barrel import 금지 유지
- `features/**/domain/**`에서 NestJS, React, SDK, HTTP client, WebSocket, Dapr, Redis import 금지
- `features/**/application/**`에서 `adapters/**` import 금지
- `apps/**/application/**`에서 concrete adapter class import 금지
- `apps/**/application/**`에서 WebSocket `client.emit` 직접 호출 금지
- feature public `composition` entry는 consumer composition root, NestJS provider, test composition에서만 import 허용
- feature `composition/*` 내부 파일의 deep import는 같은 feature 내부에서만 허용
- feature 외부 module의 `@collab/feature-*/domain/**` import 금지
- aggregate/bounded context 디렉터리 deep import는 같은 aggregate 내부에서만 허용
- 같은 feature application 계층은 `domain/<concept>/index.ts` aggregate entry를 통해서만 domain 협력을 사용
- `domain/<concept>/index.ts`는 Aggregate Root, Factory, Domain Service, Value Object, Domain Event 범위의 export만 허용
- domain Factory/Policy/Domain Service에서 외부 기술 import 금지
- `new *Factory(...)` standalone Factory 생성은 `composition/**` 또는 test에서만 허용
- Aggregate 내부에서는 `new *Factory(...)` 금지, Aggregate Root factory method만 허용
- concrete Domain Service 생성은 `composition/**` 또는 test에서만 허용
- use-case dependency는 concrete Factory/Domain Service 구현체가 아니라 interface/상위 역할 타입으로 선언
- adapter/model-execution/session-store/engine 같은 기술 subpath는 application service에서 import 금지
- 신규 domain/application 코드에서 migration surface import 금지
- public export 파일에서 internal mutable domain object export 금지
- feature 내부 use-case factory import는 해당 feature 내부 `composition/**`에서만 외부 조립용으로 허용
- use-case 내부 concrete adapter/framework/model driver 직접 생성 금지
- conversation/agent-runtime translation mapper는 `chat-gateway/application/use-cases/**`에만 위치
- application translation mapper에서 외부 SDK, WebSocket, fs, Dapr, Redis 직접 호출 금지
- `conversation`과 `agent-runtime`의 직접 상호 import 금지

실행 방식:

1. root `fitness/governance/**/*.mjs`는 workspace 전체 파일을 대상으로 검사한다.
2. feature/app/service/engine module 내부에는 `fitness/*.mjs`를 유지하지 않는다.
3. `fitness/governance/refactor-coupling/refactor-coupling-fitness.mjs`는 root governance fitness를 실행하고, module-local fitness가 아니라 governance 결과만 report에 병합한다.
4. 결과 report는 rule id, category, severity, matched files, remediation hint를 포함한다.

예시 report shape:

```json
{
  "category": "composition-boundary",
  "ruleId": "feature-factory-hidden-behind-public-composition",
  "severity": "error",
  "file": "apps/services/chat-gateway/application/use-cases/chat-prompt/chat-prompt-workflow.service.ts",
  "hint": "Import the feature public composition entry instead of importing create*UseCase or deep composition files directly from a consumer module."
}
```

검증 명령:

```bash
node fitness/reporting/fitness-report.mjs --fail-on-error
node governance/public-surfaces/feature-public-import-fitness.mjs
node fitness/governance/refactor-coupling/refactor-coupling-fitness.mjs --fail-on-error
npm run typecheck --workspace @collab/feature-conversation
npm run typecheck --workspace @collab/feature-agent-runtime
npm run typecheck --workspace @collab/app-chat-gateway
npm test --workspace @collab/feature-conversation
npm test --workspace @collab/feature-agent-runtime
npm test --workspace @collab/app-chat-gateway
```

## 즉시 실행 우선순위

1. 현재 public exports, package exports, consumer imports inventory를 먼저 작성한다.
2. root `fitness/governance` 분류와 report shape를 정의하되 기존 위반은 warning으로 시작한다.
3. refactor fitness/metrics script를 root `fitness/governance/refactor-coupling` 관심사 아래에 두고 root governance fitness를 실행하도록 연결한다.
4. `conversation/inbound.ts`, `agent-runtime/inbound.ts`를 추가하고 기존 mixed public subpath에서 type만 이동한다.
5. `conversation/read-model.ts`, `agent-runtime/read-model.ts` 후보를 만들고 외부 조회/view contract만 선별한다.
6. `features/agent-runtime/composition/index.ts`를 새로 만들고, `features/conversation/composition.ts`는 migration surface로 유지하며 `composition/index.ts`로 이동한다.
7. `chat-gateway.providers.ts`가 feature public composition API를 사용하도록 전환한다.
8. `runtime-orchestration.ts`, `chat-session.ts`에서 legacy mixed public export를 migration surface로 표시하고 신규 import를 금지한다.
9. `chat-prompt-ports.ts` capability별 분리 시작
10. `workspace-approval-workflow.service.ts`, `negotiation-resolution-workflow.service.ts`의 application-layer `client.emit` 제거
11. aggregate/bounded context 후보를 분류한 뒤 `domain/<concept>/index.ts`를 도입한다.
12. application 내부 domain-like 객체와 standalone Factory/Domain Service 생성을 composition으로 이동한다.
13. warning rule이 통과한 영역부터 governance fitness를 error로 승격한다.

추천 세부 순서:

1. Inventory와 warning fitness는 이후 리팩토링의 경계 회귀를 막는 기반이므로 먼저 둔다.
2. Public inbound/read-model subpath 추가는 API 안정화 효과가 크고 위험이 낮다.
3. Public composition API 전환은 chat-gateway provider와 함께 진행한다.
4. Gateway outbound port 분리는 파일 이동이 많지만 기능 변경이 작다.
5. WebSocket publisher port 통일은 테스트로 회귀를 잡기 쉽다.
6. Domain aggregate 강화는 상태 전이를 바꾸므로 작은 단위로 진행한다.

## 수용 기준

리팩토링이 완료되었다고 판단하려면 다음 조건을 만족해야 한다.

- `conversation`과 `agent-runtime`은 실행 코드에서 서로 import하지 않는다.
- `chat-gateway/application/**`은 feature inbound/read contract만 import하고, feature composition API 사용은 `chat-gateway/composition/**`로 제한된다.
- 각 feature의 root export는 feature id 또는 안정 contract만 포함한다.
- general public subpath는 inbound port와 read model만 포함한다.
- feature public `composition` entry는 NestJS provider composition 또는 테스트 composition에서만 사용된다.
- application service에서 Socket.IO event 발행이 사라진다.
- 도메인 상태 전이는 aggregate/domain object 메서드로 표현된다.
- 기존 WebSocket prompt, workspace edit approval, negotiation, handoff continuation, dynamic workflow, e2e routing 테스트가 통과한다.

## 금지할 안티패턴

- `Manager`, `Handler`, `Service`라는 이름으로 역할이 불명확한 인터페이스 추가
- 단순 DTO shape를 위해 인터페이스를 남발
- use-case factory를 application service에서 직접 호출
- feature 내부 domain object를 gateway DTO로 그대로 재사용
- SDK 타입을 application/domain 계층으로 유출
- `switch(kind)` 또는 `if(kind === ...)`가 여러 계층에 반복되는 구조
- migration surface helper를 신규 코드에서 import
- gateway application service가 WebSocket, Dapr, Redis, SDK, 파일 시스템 세부 구현을 직접 아는 구조
