# TypeScript Interface & Use Case Design — 객체지향 리팩토링 지침

이 문서는 Collab 프로젝트에서 TypeScript 코드를 작성하거나 리팩토링할 때
객체지향 패러다임, 인터페이스 기반 추상화, 유스케이스 중심 비즈니스 로직을 일관되게 적용하기 위한 지침이다.

[concept-modeling.md](./concept-modeling.md)는 도메인 개념을 찾는 방법을 설명하고,
[refactoring-guidelines.md](./refactoring-guidelines.md)는 기존 코드가 목표 구조에서 벗어났을 때의 탐지와 이행 절차를 설명한다.
이 문서는 두 지침을 코드 작성 단계로 연결한다.

---

## 1. 목적

TypeScript는 구조적 타입 시스템을 제공하지만, 구조적 타입만으로는 좋은 설계가 만들어지지 않는다.
이 프로젝트에서는 인터페이스를 단순 타입 별칭이 아니라 **협력 계약**으로 사용한다.

목표는 다음과 같다.

- 도메인 개념을 명확한 객체와 협력으로 표현한다.
- use-case가 구체 클래스가 아니라 인터페이스 조합에 의존하도록 한다.
- adapter 교체, 테스트 대역, 정책 확장이 기존 비즈니스 로직을 흔들지 않게 한다.
- 분기와 조건문을 흩뿌리지 않고 다형성, 전략, 포트로 모은다.

---

## 2. 설계 순서

### 2-1. 개념을 먼저 찾는다

코드를 쓰기 전에 [concept-modeling.md](./concept-modeling.md)의 순서대로 다음을 식별한다.

1. 사용자가 달성하려는 기능적 요구사항
2. 이 요구사항을 만족시키는 협력
3. 협력 안에서 생명주기를 가지는 Aggregate / Entity
4. 값으로 전달되는 Value Object
5. 외부 세계와 연결되는 포트

인터페이스는 이 중 아무 곳에나 붙이는 장식이 아니다.  
**협력에서 역할이 분명한 객체**에만 인터페이스를 부여한다.

### 2-2. Use Case를 먼저 쓰지 않는다

나쁜 흐름:

```typescript
export class RunThingUseCase {
  conduct(input: Input) {
    // 모든 조건, 저장, 외부 호출, 정책 계산이 한 함수 안에 들어간다.
  }
}
```

좋은 흐름:

```typescript
export interface ExecutionPolicy {
  decide(input: ExecutionPolicyInput): ExecutionPolicyDecision;
}

export interface RuntimePlanner {
  plan(input: RuntimePlanningInput): RuntimePlan;
}

export interface RuntimeExecutionPort {
  conduct(plan: RuntimePlan, handle: (event: RuntimeEvent) => void): Promise<RuntimeExecutionResult>;
}
```

use-case는 이 인터페이스들을 조합해 흐름을 만든다.

```typescript
export interface PrepareRuntimeExecution {
  conduct(input: PrepareRuntimeExecutionInput): Promise<PrepareRuntimeExecutionResult>;
}

export function createPrepareRuntimeExecutionUseCase(deps: {
  readonly policy: ExecutionPolicy;
  readonly planner: RuntimePlanner;
  readonly runtime: RuntimeExecutionPort;
}): PrepareRuntimeExecution {
  return {
    async conduct(input) {
      const decision = deps.policy.decide(input);
      const plan = deps.planner.plan({ input, decision });
      return deps.runtime.conduct(plan, input.handleEvent);
    },
  };
}
```

---

## 3. 레이어별 인터페이스 규칙

### 3-1. Domain

`domain/`은 외부 의존이 없는 순수 모델과 비즈니스 규칙을 가진다.

허용:

- Aggregate / Entity / Value Object 타입
- 도메인 이벤트
- 도메인 정책 인터페이스
- 타입 가드와 불변식 함수

금지:

- React, NestJS, SDK, HTTP client import
- DB repository 직접 호출
- adapter 구현체 참조

예시:

```typescript
export interface ApprovalPolicy {
  decide(input: ApprovalPolicyInput): ApprovalPolicyDecision;
}

export function requiresHumanApproval(decision: ApprovalPolicyDecision): boolean {
  return decision.kind === 'requires_approval';
}
```

### 3-2. Application

`application/`은 use-case와 port 인터페이스를 둔다.

Inbound port:

```typescript
export interface RouteInstructionRequest {
  conduct(input: RouteInstructionRequestInput): RouteInstructionRequestResult;
}
```

Outbound port:

```typescript
export interface RuntimeSessionRepository {
  findById(id: string): Promise<RuntimeSession | undefined>;
  save(session: RuntimeSession): Promise<void>;
}

export interface AgentModelPort {
  conduct(input: AgentModelInput): Promise<AgentModelOutput>;
}
```

규칙:

- use-case는 inbound port를 구현한다.
- use-case는 outbound port 인터페이스에만 의존한다.
- use-case는 adapter class를 import하지 않는다.
- 비즈니스 흐름은 `conduct()`에서 읽히되, 세부 정책은 협력 객체에 위임한다.

### 3-3. Adapters

`adapters/`는 port를 구현한다.

```typescript
export class OpenAiAgentModelAdapter implements AgentModelPort {
  async conduct(input: AgentModelInput): Promise<AgentModelOutput> {
    // SDK 호출과 변환만 담당한다.
  }
}
```

규칙:

- adapter는 외부 시스템 변환에 집중한다.
- adapter 안에 비즈니스 규칙을 넣지 않는다.
- 외부 SDK 타입은 adapter 밖으로 새지 않게 변환한다.

---

## 4. 인터페이스를 도입해야 하는 경우

인터페이스는 복잡도를 줄일 때만 도입한다.

도입한다:

- 같은 역할을 하는 구현체가 둘 이상 있거나 곧 생긴다.
- 테스트에서 대역이 필요하다.
- 외부 시스템, SDK, 저장소, CLI, 네트워크를 숨겨야 한다.
- 정책을 교체하거나 조합해야 한다.
- use-case가 여러 협력 객체를 조합하는 흐름을 갖는다.

도입하지 않는다:

- 구현체가 하나이고 교체 가능성이 낮다.
- 단순 DTO 모양을 반복해서 이름 붙이는 수준이다.
- 인터페이스 이름이 `Manager`, `Handler`, `Service`처럼 역할을 설명하지 못한다.
- 추상화 때문에 호출 흐름을 따라가기 더 어려워진다.

나쁜 예:

```typescript
export interface DataService {
  execute(data: unknown): unknown;
}
```

좋은 예:

```typescript
export interface RoutingKnowledgeBase {
  retrieveEvidence(input: RoutingKnowledgeQuery): Promise<RoutingEvidence[]>;
}
```

---

## 5. Domain Aggregate와 내부 협력

도메인 내부에서도 같은 객체지향 규칙을 적용한다.  
여러 도메인 오브젝트가 하나의 불변식과 생명주기를 공유한다면, 이들은 하나의 Aggregate 안에서 협력해야 한다.

### 5-1. Aggregate Root는 모듈 경계의 진입점이다

application/use-case는 Aggregate 내부 Entity나 컬렉션을 직접 변경하지 않는다.  
상태 변화는 Aggregate Root가 제공하는 도메인 메서드를 통해서만 요청한다.

좋은 예:

```typescript
conversation.receiveInstruction(instruction);
conversation.deliverReply(exchangeId, reply);
negotiationSession.requestCoordination(surfaceId);
negotiationSession.recordAgentProposal(proposal);
```

나쁜 예:

```typescript
conversation.exchanges[0].status = 'completed';
negotiationSession.responses.push(response);
message.metadata.editedAt = Date.now();
```

규칙:

- Aggregate Root는 내부 Entity 컬렉션 변경 권한을 가진 유일한 객체다.
- 내부 Entity는 외부에 mutable reference로 노출하지 않는다.
- 외부에는 읽기 전용 view, DTO, snapshot, domain event를 노출한다.
- use-case는 Root에게 "무엇이 일어났는지"를 말하고, 내부 변경 방식은 Root가 결정한다.
- Root는 불변식 검증과 도메인 이벤트 생성을 함께 책임진다.

### 5-2. Aggregate는 여러 객체의 협력 경계다

Aggregate는 class 하나를 크게 만드는 것이 아니다.  
Root가 내부 객체들의 협력을 조정하고, 내부 객체는 각자의 역할을 가진다.

예시:

```typescript
export class NegotiationSession {
  private constructor(
    private readonly proposals: AgentProposalCollection,
    private readonly surfaceCatalog: CoordinationSurfaceCatalog,
    private readonly events: DomainEventBuffer,
  ) {}

  requestDecision(surfaceId: CoordinationSurfaceId): CoordinationRequest {
    const surface = this.surfaceCatalog.find(surfaceId);
    const request = surface.createRequest({
      proposalSummary: this.proposals.summary(),
    });
    this.events.record(coordinationRequested(request));
    return request;
  }
}
```

같은 Aggregate로 묶는 기준:

- 항상 함께 저장되고 함께 검증되어야 한다.
- 한 객체 변경이 다른 객체의 불변식을 즉시 깨뜨린다.
- 같은 트랜잭션에서 일관성이 보장되어야 한다.
- 외부에서 내부 객체를 독립적으로 수정하면 도메인 규칙이 깨진다.

다른 Aggregate로 분리하는 기준:

- ID로 참조해도 충분하다.
- 독립적으로 조회, 저장, 보관, 만료될 수 있다.
- eventual consistency가 허용된다.
- 한쪽 변경이 다른 쪽의 즉시 불변식을 깨뜨리지 않는다.

### 5-3. Aggregate 내부 객체는 상속보다 조합을 우선한다

상속이 도메인 개념을 정확히 표현하는 경우가 아니라면, Aggregate 내부 협력은 조합으로 표현한다.

조합이 우선인 이유:

- 역할을 작은 객체로 분리할 수 있다.
- Aggregate Root가 협력 객체를 교체하거나 조합하기 쉽다.
- 상위 class 변경이 모든 하위 class에 전파되는 위험을 줄인다.
- TypeScript의 구조적 타입 시스템과 테스트 대역 작성에 잘 맞는다.

좋은 예:

```typescript
export interface CoordinationRule {
  evaluate(input: CoordinationRuleInput): CoordinationRuleDecision;
}

export interface CoordinationSurface {
  createRequest(input: CoordinationRequestInput): CoordinationRequest;
}

export class NegotiationSession {
  constructor(
    private readonly rule: CoordinationRule,
    private readonly surfaces: CoordinationSurfaceCatalog,
  ) {}

  requestCoordination(input: CoordinationRequestInput): CoordinationRequest {
    const decision = this.rule.evaluate(input);
    const surface = this.surfaces.select(decision.surfaceKind);
    return surface.createRequest(input);
  }
}
```

나쁜 예:

```typescript
abstract class NegotiationSession {
  abstract requestCoordination(input: CoordinationRequestInput): CoordinationRequest;
}

class PermissionNegotiationSession extends NegotiationSession {}
class DesignNegotiationSession extends NegotiationSession {}
class ClarificationNegotiationSession extends NegotiationSession {}
```

위 구조는 세션의 정체성과 표면 종류를 상속으로 섞는다.  
대부분의 경우 `NegotiationSession`은 하나이고, 권한/디자인/질문 표면은 내부 협력 객체로 조합하는 편이 낫다.

### 5-4. 상속을 사용해도 되는 경우

상속은 금지하지 않는다. 다만 도메인 개념의 공통 생명주기와 공통 행위가 분명할 때만 적극적으로 사용한다.

상속이 적합한 경우:

- 상위 타입의 불변식과 생명주기가 하위 타입에 동일하게 적용된다.
- 하위 타입이 상위 타입을 완전히 대체할 수 있다.
- 공통 행위가 실제로 존재하고 단순 필드 묶음이 아니다.
- 하위 타입 추가가 상위 class를 자주 변경시키지 않는다.

예시:

```typescript
export abstract class CoordinationSurfaceBase {
  protected constructor(readonly id: CoordinationSurfaceId) {}

  abstract readonly kind: CoordinationSurfaceKind;
  abstract createRequest(input: CoordinationRequestInput): CoordinationRequest;

  isBlocking(): boolean {
    return this.availableActions().some(action => action.blocking);
  }

  protected abstract availableActions(): readonly CoordinationAction[];
}

export class PermissionGateSurface extends CoordinationSurfaceBase {
  readonly kind = 'permission_gate' as const;

  createRequest(input: CoordinationRequestInput): CoordinationRequest {
    return permissionCoordinationRequested({ surfaceId: this.id, input });
  }

  protected availableActions(): readonly CoordinationAction[] {
    return [promoteToApproval, rejectAndCancel];
  }
}
```

상속을 피해야 하는 경우:

- 타입별 데이터 모양만 다르다.
- 공통 행위보다 분기 조건이 더 많다.
- 하위 타입이 늘 때마다 상위 class를 수정해야 한다.
- union + domain function 또는 조합 객체가 더 단순하다.

판단 기준:

| 상황 | 선택 |
|---|---|
| 공통 생명주기와 공통 행위가 뚜렷하다 | 상속 허용 |
| 역할을 런타임에 교체하거나 조합해야 한다 | 인터페이스 + 조합 |
| 데이터 variant만 표현하면 된다 | discriminated union + domain function |
| 여러 정책을 함께 적용해야 한다 | policy object 조합 |
| 하위 타입이 상위 타입을 완전히 대체하지 못한다 | 상속 금지 |

### 5-5. 생성과 복원은 Root가 통제한다

Aggregate Root의 constructor를 아무 곳에서나 호출할 수 있으면 불변식이 깨진다.

권장 패턴:

```typescript
export class Conversation {
  private constructor(
    private readonly messages: MessageCollection,
    private readonly exchanges: ExchangeCollection,
    private readonly events: DomainEventBuffer,
  ) {}

  static start(input: StartConversationInput): Conversation {
    return new Conversation(
      MessageCollection.empty(),
      ExchangeCollection.empty(),
      DomainEventBuffer.empty(),
    );
  }

  static rehydrate(snapshot: ConversationSnapshot): Conversation {
    return new Conversation(
      MessageCollection.from(snapshot.messages),
      ExchangeCollection.from(snapshot.exchanges),
      DomainEventBuffer.empty(),
    );
  }

  toSnapshot(): ConversationSnapshot {
    return {
      messages: this.messages.toSnapshot(),
      exchanges: this.exchanges.toSnapshot(),
    };
  }
}
```

규칙:

- 새 Aggregate 생성은 named constructor로 한다.
- 저장소 복원은 `rehydrate`로 분리한다.
- 외부 저장 형태는 `Snapshot`으로 노출한다.
- 내부 컬렉션은 snapshot 또는 readonly view만 반환한다.

### 5-6. Domain Event는 Root에서 수집한다

내부 Entity나 Value Object가 외부 publisher를 직접 호출하지 않는다.  
상태 변화와 함께 발생한 도메인 이벤트는 Root가 수집하고, application use-case가 outbound port로 publish한다.

```typescript
const conversation = repository.findById(id);
conversation.receiveInstruction(instruction);
await repository.save(conversation);
await eventPublisher.publish(conversation.pullDomainEvents());
```

규칙:

- Root는 상태 변화와 domain event 기록을 함께 수행한다.
- use-case는 이벤트를 꺼내 publisher port로 전달한다.
- adapter는 domain event를 WebSocket, persistence, telemetry 이벤트로 변환한다.
- 내부 객체가 외부 시스템을 직접 호출하지 않는다.

---

## 6. 다형성으로 분기를 다룬다

`switch (kind)`가 여러 곳에 흩어지면 개방-폐쇄 원칙을 위반한다.

나쁜 예:

```typescript
switch (surface.kind) {
  case 'permission_gate':
    return renderPermissionGate(surface);
  case 'design_alternative_gallery':
    return renderDesignGallery(surface);
  case 'clarification_request':
    return renderClarification(surface);
}
```

분기가 UI 렌더링 한 곳에만 있으면 허용할 수 있다.  
그러나 같은 분기가 use-case, selector, adapter에 반복되면 전략 맵이나 다형 객체로 모은다.

좋은 예:

```typescript
export interface ControlSurfaceProjector {
  readonly kind: WorkflowControlSurface['kind'];
  project(surface: WorkflowControlSurface): ControlSurfaceViewModel;
}

export class DesignAlternativeGalleryProjector implements ControlSurfaceProjector {
  readonly kind = 'design_alternative_gallery';

  project(surface: WorkflowControlSurface): ControlSurfaceViewModel {
    if (surface.kind !== this.kind) throw new Error('Unsupported surface.');
    return {
      title: surface.title,
      actionLabel: '선택한 시안으로 진행',
    };
  }
}

export class ControlSurfaceProjectionRegistry {
  constructor(private readonly projectors: readonly ControlSurfaceProjector[]) {}

  project(surface: WorkflowControlSurface): ControlSurfaceViewModel {
    const projector = this.projectors.find(item => item.kind === surface.kind);
    if (!projector) throw new Error(`Unsupported surface: ${surface.kind}`);
    return projector.project(surface);
  }
}
```

---

## 7. Use Case 작성 규칙

### 7-1. Use Case는 흐름을 표현한다

use-case의 책임:

- 입력을 도메인 값으로 변환한다.
- 필요한 Aggregate를 조회한다.
- 정책 객체와 도메인 함수에 판단을 위임한다.
- 외부 호출은 port로 수행한다.
- 결과를 application result로 반환한다.

use-case의 책임이 아닌 것:

- SDK 호출 세부 구현
- HTTP/WebSocket 이벤트 직렬화
- React 상태 파생
- DB query builder 조립
- 큰 discriminator switch 유지

### 7-2. Use Case는 인터페이스 조합으로 만든다

```typescript
export function createRouteInstructionRequestUseCase(deps: {
  readonly intentClassifier: InstructionIntentClassifier;
  readonly routePolicy: AgentWorkflowRoutePolicy;
  readonly contextPlanner: RoutingContextPlanner;
}): RouteInstructionRequest {
  return {
    conduct(input) {
      const intent = deps.intentClassifier.classify(input.content);
      const policy = deps.routePolicy.decide({ intent, input });
      const contextPlan = deps.contextPlanner.plan({ intent, policy });
      return { intent, policy, contextPlan };
    },
  };
}
```

이 구조는 테스트에서 각 협력 객체를 대역으로 바꾸기 쉽다.

### 7-3. Use Case 내부 조건문을 줄인다

조건문이 도메인 규칙이면 도메인 함수로 이동한다.

```typescript
if (approval.required && approval.kind === 'workspace_edit') {
  // ...
}
```

대신:

```typescript
if (requiresWorkspaceEditApproval(approval)) {
  // ...
}
```

조건문이 외부 구현 선택이면 registry 또는 strategy로 이동한다.

---

## 8. 이름 규칙

이름은 구현 방식이 아니라 도메인 역할을 말해야 한다.

| 피할 이름 | 권장 이름 |
|---|---|
| `Handler` | `InstructionReceiver`, `CoordinationResolver` |
| `Manager` | `RuntimeSessionRegistry`, `AgentRunRegistry` |
| `Service` | `RoutingKnowledgeBase`, `ExecutionPolicy`, `WorkflowPlanner` |
| `Processor` | `InstructionConductor`, `AgentModelPort` |
| `Data` | `RoutingEvidence`, `RuntimeManifest`, `ApprovalDecision` |

단, 이미 프로젝트에서 확립된 패턴이면 유지한다.  
예: outbound 실행 포트가 `WorkflowAiClient`로 자리 잡았다면 새 이름을 만들기보다 역할을 더 명확히 하는 하위 인터페이스를 둔다.

---

## 9. 리팩토링 절차

[refactoring-guidelines.md](./refactoring-guidelines.md)의 Tidy First 원칙을 따른다.

1. 현재 동작을 고정하는 테스트를 작성한다.
2. 역할 이름을 도메인 언어로 정리한다.
3. 외부 의존을 outbound port 인터페이스 뒤로 옮긴다.
4. use-case가 구체 구현 대신 port 조합에 의존하도록 바꾼다.
5. 흩어진 분기를 domain 함수, strategy, registry로 모은다.
6. 기존 테스트와 새 characterization test를 모두 통과시킨다.
7. 이후 별도 변경으로 기능/정책을 바꾼다.

리팩토링 PR에서는 다음을 명시한다.

- 동작 변경 없음
- 새 인터페이스가 표현하는 협력
- 기존 구체 구현이 어느 adapter로 이동했는지
- use-case가 조합하는 port 목록
- 검증한 테스트

---

## 10. 테스트 기준

인터페이스 기반 설계는 테스트 가능해야 한다.

최소 테스트:

- domain 정책 함수 단위 테스트
- use-case 테스트: fake port를 주입해 흐름 검증
- adapter 테스트: 외부 SDK 응답을 project DTO로 변환하는지 검증
- contract/e2e 테스트: port 조합이 실제 서비스 경계에서 깨지지 않는지 검증

use-case 테스트 예:

```typescript
it('routes write requests through approval-aware policy', () => {
  const useCase = createRouteInstructionRequestUseCase({
    intentClassifier: fakeIntentClassifier('workspace_change_requested'),
    routePolicy: fakeRoutePolicy({ approvalRequired: true }),
    contextPlanner: fakeContextPlanner(['workspace_path']),
  });

  const result = useCase.conduct({
    content: 'README를 작성해줘',
    requestRefId: 'req-1',
  });

  expect(result.routeContract.approvalPolicy.required).toBe(true);
});
```

테스트 대역은 비즈니스 의미를 드러내는 이름으로 둔다.

```typescript
const approvingPolicy: ExecutionPolicy = {
  decide: () => ({ kind: 'allowed' }),
};
```

---

## 11. 점검 체크리스트

코드 작성 또는 리팩토링 완료 전에 확인한다.

- 이 인터페이스는 어떤 협력을 표현하는가?
- Aggregate Root가 내부 Entity와 컬렉션 변경을 캡슐화하는가?
- 상속이 필요한 경우가 아니라면 조합으로 내부 협력을 표현했는가?
- 내부 객체가 외부 publisher, SDK, repository를 직접 호출하지 않는가?
- 구현체를 바꿔도 use-case 코드는 그대로인가?
- use-case가 adapter나 SDK 타입을 직접 import하지 않는가?
- 새 variant 추가 시 수정 지점이 하나의 registry 또는 domain 함수로 모이는가?
- 조건문이 도메인 규칙이면 domain 함수로, 외부 구현 선택이면 strategy로 이동했는가?
- 이름이 기술 동작이 아니라 도메인 역할을 말하는가?
- 테스트에서 fake port를 주입해 use-case 흐름을 검증할 수 있는가?
- 구조 변경과 행위 변경을 같은 PR에 섞지 않았는가?

---

## 12. DDD 파일명 거버넌스와 Fitness 관리

DDD 개념은 문서에만 남으면 유지되지 않는다.  
코드 구조에서 식별 가능해야 하고, 루트 프로젝트 하위의 fitness 관리 도구로 지속적으로 검사되어야 한다.

이 거버넌스의 목표는 파일명 취향을 통일하는 것이 아니라, **파일명이 도메인 역할을 드러내고 자동 검사될 수 있게 만드는 것**이다.

### 12-1. DDD 요소별 파일명 suffix

새로 작성되는 TypeScript 파일은 가능한 한 DDD 역할을 파일명 suffix로 드러낸다.

| DDD 요소 | 파일명 | 권장 위치 |
|---|---|---|
| Aggregate Root | `*.aggregate.ts` | `domain/**` |
| Entity | `*.entity.ts` | `domain/**` |
| Value Object | `*.value-object.ts` | `domain/**` |
| Domain Event | `*.domain-event.ts` | `domain/events/**` |
| Domain Policy | `*.domain-policy.ts` | `domain/**` |
| Domain Service | `*.domain-service.ts` | `domain/**` |
| Repository Port | `*.repository.ts` | `application/ports/outbound/**` |
| Inbound Port | `*.inbound-port.ts` 또는 `*.port.ts` | `application/ports/inbound/**` |
| Outbound Port | `*.outbound-port.ts` 또는 `*.port.ts` | `application/ports/outbound/**` |
| Use Case | `*.use-case.ts` | `application/use-cases/**` |
| Adapter | `*.adapter.ts` | `adapters/**` |
| Projector | `*.projector.ts` | `application/selectors/**` 또는 `adapters/**` |
| Registry | `*.registry.ts` | `domain/**` 또는 `application/**` |
| Factory | `*.factory.ts` | `domain/**`, `application/**`, `adapters/**` |

예시:

```text
features/conversation/domain/conversation/conversation.aggregate.ts
features/conversation/domain/conversation/message.value-object.ts
features/conversation/domain/events/workflow-adjustment-settled.domain-event.ts
features/conversation/application/use-cases/route-instruction-request.use-case.ts
features/conversation/application/ports/outbound/conversation.repository.ts
features/agent-runtime/adapters/outbound/model-execution/openai-agents-runtime.adapter.ts
```

### 12-2. 위치별 허용 규칙

파일명 suffix는 위치와 함께 해석한다.

- `domain/**`에는 Aggregate, Entity, Value Object, Domain Event, Domain Policy, Domain Service, Registry, Factory가 올 수 있다.
- `domain/events/**`에는 원칙적으로 `*.domain-event.ts`만 둔다.
- `application/use-cases/**`에는 `*.use-case.ts`를 둔다.
- `application/ports/inbound/**`에는 `*.inbound-port.ts` 또는 `*.port.ts`를 둔다.
- `application/ports/outbound/**`에는 `*.outbound-port.ts`, `*.port.ts`, `*.repository.ts`를 둔다.
- `application/selectors/**`에는 projection/view-model 계산을 위한 `*.projector.ts` 또는 `*.selector.ts`를 둘 수 있다.
- `adapters/**`에는 `*.adapter.ts`, `*.client.ts`, `*.runner.ts`, `*.mapper.ts`, `*.factory.ts`처럼 외부 연결 역할이 드러나는 suffix를 둔다.

예외는 허용할 수 있지만, 예외는 암묵적으로 두지 않는다.  
legacy 파일은 별도 allowlist 또는 fitness report에서 이유와 목표 이름을 함께 관리한다.

### 12-3. Export 이름 규칙

파일 suffix와 export 이름은 역할이 다르다.

파일명 suffix는 "이 파일이 어떤 DDD 요소인가"를 말한다.  
export 이름은 suffix를 반복하지 않고, "도메인에서 이 개념이 무엇인가"를 말한다.

권장:

```typescript
// conversation.aggregate.ts
export class Conversation {}

// workflow-adjustment-settled.domain-event.ts
export interface WorkflowAdjustmentSettled {}

// route-instruction-request.use-case.ts
export interface RouteInstructionRequest {}
export function createRouteInstruction(...) {}
```

피한다:

```typescript
// message.value-object.ts
export class MessageValueObject {}

// coordination.domain-event.ts
export class CoordinationDomainEvent {}

// route-instruction-request.use-case.ts
export function createRouteInstructionRequestUseCase(...) {}
```

`Aggregate`, `ValueObject`, `DomainEvent`, `UseCase` 같은 DDD 요소명은 파일명 suffix에서 이미 표현된다.  
export 이름에 다시 붙이면 도메인 개념보다 분류명이 앞서게 된다.

다만 export 이름이 도메인 개념을 모호하게 만든다면 suffix와 같은 DDD 요소명을 붙이는 것이 아니라, 더 구체적인 도메인 이름을 찾는다.

예:

```typescript
// ❌ 너무 일반적
export class MessageManager {}

// ✅ 도메인 역할이 드러남
export class ConversationMessages {}
export class MessageThread {}
export class MessageHistory {}
```

또한 export 이름이 파일 suffix와 모순되어서는 안 된다.

```typescript
// coordination.domain-event.ts
// ❌ domain event 파일에서 repository를 export하면 역할이 충돌한다.
export class CoordinationRepository {}

// coordination.repository.ts
// ✅ repository가 필요하다면 repository 파일로 분리한다.
export interface CoordinationRepository {}
```

### 12-4. Import 방향 규칙

파일명 거버넌스는 import 방향 검사와 함께 관리한다.

- `domain/**`은 `application/**`, `adapters/**`, React, NestJS, SDK를 import하지 않는다.
- `application/**`은 `adapters/**`를 import하지 않는다.
- `adapters/**`는 domain/application port를 구현하거나 외부 SDK를 project DTO로 변환한다.
- feature 간 직접 import가 필요하면 public API 또는 anti-corruption layer를 먼저 확인한다.

이 규칙은 [concept-modeling.md](./concept-modeling.md)의 헥사고날 의존성 규칙과 동일하다.

### 12-5. Root Fitness에서 관리한다

DDD 파일명 거버넌스는 각 모듈에 흩어진 테스트가 아니라, 루트 프로젝트 하위의 fitness 관리 도구에서 관리하는 것을 기본으로 한다.

권장 위치:

```text
fitness/
  architecture/
    ddd-governance.fitness.ts
    ddd-governance-policy.json
    ddd-governance-legacy.json
```

또는 현재 프로젝트의 fitness 실행 방식에 맞춰 다음처럼 스크립트 기반으로 둘 수 있다.

```text
fitness/
  architecture/
    ddd-governance.mjs
    ddd-governance-policy.json
    ddd-governance-legacy.json
```

fitness가 확인해야 할 것:

- 위치별 허용 suffix를 지키는가?
- `domain/events/**`의 이벤트 파일이 `*.domain-event.ts`인가?
- `application/use-cases/**` 파일이 `*.use-case.ts`인가?
- port 파일이 inbound/outbound 위치에 맞는 suffix를 가지는가?
- domain/application이 금지된 방향으로 import하지 않는가?
- legacy allowlist에 없는 신규 위반이 생기지 않았는가?

### 12-6. Legacy와 신규 파일을 다르게 다룬다

기존 파일을 한 번에 모두 rename하지 않는다.  
파일명 거버넌스는 단계적으로 적용한다.

권장 단계:

1. 정책 문서와 fitness rule을 먼저 추가한다.
2. 기존 파일은 `ddd-governance-legacy.json` 같은 allowlist로 기록한다.
3. 신규 파일은 suffix 정책을 즉시 적용한다.
4. fitness는 신규 위반을 실패로 처리하고, legacy 위반은 report로 관리한다.
5. rename 가능한 파일부터 작은 PR로 suffix를 맞춘다.
6. legacy allowlist 항목은 줄어들어야 하며 늘어나면 검토 대상이다.

legacy 항목에는 최소한 다음 정보가 있어야 한다.

```json
{
  "path": "features/conversation/domain/conversation/message.ts",
  "detectedKind": "value_object",
  "target": "features/conversation/domain/conversation/message.value-object.ts",
  "reason": "legacy naming before DDD file governance"
}
```

### 12-7. Fitness 실패를 다루는 방식

fitness 실패는 단순 스타일 오류가 아니라 아키텍처 경계 침식 신호로 본다.

실패 시 확인할 것:

1. 파일이 잘못된 위치에 있는가?
2. 파일명이 DDD 역할을 숨기고 있는가?
3. 실제 역할이 모호한가?
4. 새 추상화가 필요한가, 아니면 기존 Aggregate/Policy/Port로 들어가야 하는가?
5. legacy로 임시 허용해야 한다면 target 이름과 제거 계획이 있는가?

fitness를 통과시키기 위해 무의미한 suffix를 붙이지 않는다.  
파일의 역할이 명확하지 않다면 먼저 도메인 개념과 협력 경계를 다시 모델링한다.

---

## 13. 빠른 판단표

| 상황 | 선택 |
|---|---|
| 내부 Entity 컬렉션을 use-case가 직접 수정한다 | Aggregate Root 메서드로 캡슐화 |
| 여러 도메인 객체가 같은 불변식과 생명주기를 공유한다 | 하나의 Aggregate 내부 협력으로 묶음 |
| 상속이 명확하지 않은 도메인 variant가 있다 | 인터페이스 + 조합 우선 |
| 공통 생명주기와 공통 행위가 뚜렷하다 | 상속 계층 허용 |
| SDK/CLI/HTTP 호출이 use-case에 들어온다 | outbound port + adapter로 분리 |
| 같은 `kind` 분기가 세 곳 이상 반복된다 | strategy registry 또는 domain projector로 모음 |
| 새 기능 추가 전 기존 함수가 너무 길다 | characterization test 후 Tidy First |
| 인터페이스 이름이 역할을 설명하지 못한다 | 도메인 협력 이름을 다시 찾음 |
| 구현체가 하나뿐이고 교체 가능성이 없다 | 인터페이스 도입 보류 |
| 테스트 대역이 필요하다 | port 인터페이스 도입 후보 |
| UI 컴포넌트에 파생 로직이 있다 | `application/selectors`로 이동 |
| gateway/controller가 비즈니스 규칙을 가진다 | inbound port/use-case/outbound port로 분해 |
| 파일명이 DDD 역할을 드러내지 못한다 | suffix 정책과 fitness report로 관리 |
| legacy 파일명을 바로 고치기 어렵다 | allowlist에 target/reason을 기록하고 점진 rename |
