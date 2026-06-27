# Concept Modeling — 개념 모델 설계 가이드

이 문서는 Collab 프로젝트의 도메인 모델 설계 방법론과 설계 과정에서 얻은 지침을 기록한다.  
`features/conversation` 모듈 설계 과정을 기반으로 작성되었으며, 이후 모든 feature 설계에 참고할 수 있다.

---

## 1. 설계 프로세스

### 1단계 — 기능적 요구사항 수집

도메인 설계 전에 사용자와의 대화를 통해 요구사항을 명확히 한다.

**질문해야 할 것들:**
- 이 기능에서 "누가" "무엇을" "어떻게" 하는가?
- 상태 변화가 발생하는 시점은 언제인가?
- 어떤 제약 조건(불변식)이 있는가?
- UI에서 "무엇을 보여줘야 하는가?" — 이것이 조회 모델의 요구사항이다.

**chat 모듈 예시:**
```
요구사항: "AI에게 응답을 받기 전에 다른 요청을 보낼 수 있고,
          어떤 요청에 대한 응답인지 추적할 수 있어야 한다"
          
→ 추출된 도메인 개념: Exchange (지시-응답 쌍), DispatchPolicy (block / fork)
```

### 2단계 — 협력 설계 (Collaboration-First)

객체가 "무엇인가"보다 "어떻게 협력하는가"를 먼저 설계한다.

**협력 식별 질문:**
- 이 기능에서 독립적으로 발생하는 관심사는 무엇인가?
- 각 관심사는 어떤 객체에게 "무엇을 해달라"고 요청하는가?
- 각 협력은 하나의 use-case 흐름을 독립적으로 만족시킬 수 있는가?

**chat 모듈의 4개 협력 (예시):**
```
입력과 출력 (I/O)         — 채널로 들어오고 나가는 것
채팅 내역 (History)       — 대화 기록과 조회
요청 작업 처리 (Processing) — AI 지시 실행 생명주기
작업 조정 (Coordination)  — 병렬 실행과 승인 흐름
```

각 협력을 독립적으로 설계한 뒤, 채널 모드에 따라 조합한다.

### 협력 수와 분리 기준

**협력의 수는 고정되지 않는다.**  
각 협력이 use-case를 만족시킬 수 있도록 모델링되어야 한다는 원칙이 기준이다.

**협력이 존재하는 이유를 반드시 설명할 수 있어야 한다.**  
협력을 나눌 때는 단순히 기능을 쪼개는 것이 아니라,
"이 협력이 없으면 어떤 use-case가 표현되지 않는가"를 말할 수 있어야 한다.

```
예시 — 왜 '실행 관찰'과 '품질 진단'을 분리하는가?

'실행 관찰' 협력이 없으면:
  → SDK span이 domain observation으로 변환되지 않아
    어떤 분석도 시작할 수 없다.

'품질 진단' 협력이 없으면:
  → 개별 observation이 쌓여도 집계·비교·추세 계산이 없어
    "어느 모듈에 문제가 집중되는가"를 말할 수 없다.

따라서 두 협력은 서로를 전제하지만 책임이 다르다.
수집 협력은 '측정'만, 진단 협력은 '분석'만 담당한다.
```

**분리 신호 (하나의 협력을 쪼개야 할 때):**
- 한 협력이 "수집하면서 동시에 분석한다"
- 한 협력이 "분석하면서 동시에 판단·적용한다"
- 협력의 역할을 한 단어 동사로 표현할 수 없다

**협력 이름 결정 기준:**
- 협력 이름은 그 협력이 "무엇을 하는가"를 단 하나의 동사로 표현해야 한다
- 이름만 보고 "이 협력이 하지 않는 것"도 명확해야 한다
- 예: '실행 관찰'은 관찰만 한다. 진단도 적용도 하지 않는다.

**협력 간 관계를 다이어그램으로 표현할 때:**
- 협력이 다른 협력의 결과를 트리거로 사용하면 화살표로 연결한다
- 피드백 루프(개선 적용이 선언을 변경)는 반드시 다이어그램에 표시한다

### 3단계 — Aggregate 경계 결정

DDD의 Aggregate는 데이터 일관성 경계다.

**경계 결정 기준:**
- 항상 함께 변경되는가? → 같은 Aggregate
- ID로 참조해도 충분한가? → 다른 Aggregate
- 독립적으로 조회되는가? → 다른 Aggregate

**chat 모듈 Aggregate 결정:**
```
Channel AR    — mode, status, policy (독립 라이프사이클)
Conversation AR — messages, exchanges (Channel과 1:1이지만 크기가 커질 수 있어 분리)
Thread AR     — anchor, replies (Comment 맥락이 독립적)
Execution AR  — steps, status (AI 작업 진행은 독립적으로 추적)
Memory AR     — turns (fork 시 독립적으로 복사되어야 하므로 분리)
```

### 4단계 — 도메인 요소 타입 결정

각 개념이 AR인지, Entity인지, Value Object인지 결정한다.

| 구분 | 기준 | 예시 |
|---|---|---|
| Aggregate Root | 독립 생명주기, 외부 참조 진입점 | Channel, Execution |
| Entity | 생명주기 있음, ID로 추적 | Exchange (Conversation 내부) |
| Value Object | 불변, 값으로 동등성 판단 | Instruction, Reply, AnchorContext, Message |

**Exchange를 Entity로 결정한 이유:**
```
Exchange는 awaiting → completed | cancelled | failed 생명주기를 가진다.
ID로 추적되어야 하고 ("어떤 응답이 어떤 지시에 대한 것인지"),
상태가 변하므로 Value Object가 아닌 Entity다.
```

### 5단계 — 도메인 함수 설계

**남길 함수 기준:**

| 기준 | 예시 | 이유 |
|---|---|---|
| 비즈니스 규칙(guard) | `canAccept`, `isBlocking`, `hasApprovalGates` | 조건이 코드베이스 곳곳에서 반복됨 |
| 도메인 계산 | `progressOf`, `pendingAdjustments`, `readySteps` | 계산 로직이 비즈니스 지식 포함 |
| 불변식 포함 변환 | `replyDelivered`, `instructionWithdrawn` | "awaiting 상태여야만" 규칙이 있음 |
| 의미 있는 팩토리 | `instructionReceived`, `anchorCaptured` | 생성 시점과 조건이 도메인 지식 |

**제거할 함수 (일차 함수):**

단순히 상태 필드 하나를 바꾸는 함수는 도메인 함수가 아니다.

```typescript
// ❌ 일차 함수 — use case에서 직접 처리
const awaitingReply = (ch: Channel): Channel => ({ ...ch, status: 'blocked' })
const beginExecution = (ex: Execution): Execution => ({ ...ex, status: 'conducting' })
const appendTurn = (mem: Memory, turn): Memory => ({ ...mem, turns: [...mem.turns, turn] })

// ✅ 도메인 함수 — 비즈니스 지식 포함
const replyDelivered = (exchange: Exchange, reply: Reply): Exchange => {
  if (!isAwaiting(exchange)) throw new ExchangeAlreadySettledError();
  return { ...exchange, reply, status: 'completed' };
}
```

### 6단계 — 함수 이름을 비즈니스 이벤트로

함수 이름은 "어떻게 상태를 바꾸는가"가 아니라 "비즈니스에서 무엇이 일어났는가"를 표현한다.

| ❌ 기술 동작 | ✅ 비즈니스 이벤트 | 비즈니스 의미 |
|---|---|---|
| `openExchange` | `instructionReceived` | 지시가 접수되어 교환이 시작됨 |
| `completeExchange` | `replyDelivered` | 응답이 전달되어 교환이 완결됨 |
| `cancelExchange` | `instructionWithdrawn` | 지시가 철회되어 교환이 취소됨 |
| `draftPlan` | `planProposed` | AI가 계획 초안을 제시함 |
| `approvePlan` | `planConfirmed` | 사용자가 계획을 승인함 |
| `pauseStepForAdjustment` | `coordinationRequested` | 에이전트가 조정을 요청함 |
| `resumeStep` | `coordinationResolvedAt` | 조정이 해결되어 단계가 재개됨 |
| `snapshotFor` | `forkContextFor` | 채널 분기 시 맥락을 전달함 |

---

## 2. 프로젝트 아키텍처 원칙

### 헥사고날 아키텍처 레이어

```
domain/          — 순수 TypeScript 타입 + 비즈니스 함수 (외부 의존 없음)
application/     — 포트 인터페이스 + 유스케이스 팩토리 (adapter 미참조)
adapters/        — 외부 시스템 연결 (engine, OpenAI, React UI)
composition/     — feature 간 조합 (단방향, anti-corruption layer)
```

**의존성 규칙 (절대 위반 금지):**
- `domain`은 React, engine, SDK를 import하지 않는다.
- `application`은 adapter를 import하지 않는다.
- React adapter는 engine을 직접 import하지 않는다.
- feature 간 결합은 adapter 레이어의 anti-corruption layer를 통해서만 허용한다.

### 포트 설계 규칙

**Inbound port** — "애플리케이션에 들어오는 것"
```typescript
// 동사형 이름, conduct 메서드
export interface ReceiveInstruction {
  conduct(input: { channelId: string; content: string; authorId: string }): InstructionOutcome;
}
```

**Outbound port** — "애플리케이션이 외부에 요청하는 것"
```typescript
// 저장소: Repository 패턴
export interface ConversationRepository {
  findByChannel(channelId: string): Conversation;
  addExchange(channelId: string, exchange: Exchange): void;
}

// 외부 실행: Processor / Registry 패턴
export interface InstructionProcessor {
  conductSingle(execution, memory, handle: (event: ExecutionEvent) => void): void;
}
```

### Public API 분리 원칙

```typescript
// index.ts — domain + application만 공개 (adapter 미공개)
// engine.ts — engine adapter 팩토리 공개
// openai.ts — OpenAI SDK adapter 팩토리 공개
```

외부 SDK에 의존하는 어댑터는 별도 진입점(`openai.ts`)으로 분리한다.  
소비자가 OpenAI SDK를 주입하지 않고도 core를 사용할 수 있어야 한다.

---

## 3. 도메인 언어 지침

모든 코드는 도메인 어휘로 표현되어야 한다.

### 어휘 변환 테이블

| ❌ 기술 용어 | ✅ 도메인 용어 | 설명 |
|---|---|---|
| `callback` | `ExecutionEvent` | 도메인 이벤트 |
| `entry` | `Exchange` | 지시-응답 교환 단위 |
| `input` | `Instruction` | 사용자의 AI 지시 |
| `result` | `Reply` | AI의 응답 |
| `store` | `Repository` | 저장소 |
| `dispatch` | `receive` / `conduct` | 수신 / 수행 |
| `callback fn` | `handle(event: XxxEvent)` | 이벤트 핸들러 |
| `run` | `conduct` | 수행하다 |
| `cancel` | `withdraw` | 철회하다 |
| `pause` | `request coordination` | 조정을 요청하다 |
| `resume` | `resolve coordination` | 조정을 해결하다 |

---

## 4. Aggregate 설계 패턴

### 각 AR의 Repository 메서드 명명

```typescript
// ✅ 도메인 어휘로 메서드 이름 지정
interface ConversationRepository {
  findByChannel(channelId: string): Conversation;   // 조회
  addMessage(channelId: string, msg: Message): void; // "메시지가 추가됨"
  substituteMessage(id, newMsg): void;               // "메시지가 교체됨"
  addExchange(id, exchange): void;                   // "교환이 추가됨"
  settleExchange(id, exchangeId, patch): void;       // "교환이 완결됨"
}

// ❌ 기술적인 CRUD 용어
interface ConversationRepository {
  insert(conversation): void;
  update(id, data): void;
  delete(id): void;
}
```

### AR 간 참조는 ID로

```typescript
// ✅ ID 참조
type Channel = {
  id: string;
  // conversationId는 없음 — channelId로 ConversationRepository에서 조회
};

// ❌ 직접 참조 (Aggregate 경계 침범)
type Channel = {
  conversation: Conversation;  // 안 됨
  memory: Memory;              // 안 됨
};
```

---

## 5. 도메인 이벤트 설계

콜백(기술 개념) 대신 도메인 이벤트(domain event)로 실행 결과를 전파한다.

### 이벤트 명명 패턴

이벤트는 **과거 시제 동사 + 목적어** 형태로 "무슨 일이 일어났는가"를 표현한다.

```typescript
// ✅ 비즈니스 이벤트 이름 (과거 시제)
type ExecutionEvent =
  | { kind: 'plan_proposed' }          // AI가 계획을 제시함
  | { kind: 'coordination_requested' } // 에이전트가 조정을 요청함
  | { kind: 'reply_delivered' }        // 응답이 전달됨
  | { kind: 'instruction_withdrawn' }  // 지시가 철회됨

// ❌ 기술적 상태 변경 이름
type ExecutionEvent =
  | { kind: 'status_changed' }
  | { kind: 'plan_drafted' }   // 'drafted'는 내부 상태
  | { kind: 'reply_produced' } // 'produced'는 기술 동작
```

### 타입 가드 패턴

이벤트 핸들러에서 분기할 때 타입 가드를 사용한다.

```typescript
// 이벤트 타입 가드 정의 (domain/execution/execution-event.ts)
export const isPlanProposed = (e: ExecutionEvent):
  e is Extract<ExecutionEvent, { kind: 'plan_proposed' }> => e.kind === 'plan_proposed';

// use case에서 사용
instructionProcessor.conductPlan(execution, recipe, memory, event => {
  if (isPlanProposed(event))          { /* planProposed 처리 */ }
  if (isCoordinationRequested(event)) { /* coordinationRequested 처리 */ }
  if (isReplyDelivered(event))        { /* replyDelivered 처리 */ }
});
```

---

## 6. Feature 간 통합 패턴

### Anti-Corruption Layer (ACL)

다른 feature의 타입을 domain에서 직접 참조하지 않는다.  
adapter 레이어에서 변환하여 자체 도메인 타입으로 투영한다.

```
agent-workflow feature
  AgentWorkflow (view-model)
        │
        │ adapters/outbound/agent-workflow/
        │ createAgentWorkflowRegistry()
        ▼
chat domain
  WorkflowDefinition (chat 내부 추상화)
  WorkflowRegistry   (outbound port)
```

```typescript
// adapters/outbound/agent-workflow/create-agent-workflow-registry.ts
// agent-workflow 타입을 chat 도메인 타입으로 변환하는 유일한 위치
export const createAgentWorkflowRegistry = (
  workflows: AgentWorkflow[],  // agent-workflow feature 타입
): WorkflowRegistry            // chat 도메인 포트
```

### Composition Layer

두 feature를 조합하는 코드는 `composition/` 디렉터리에 위치한다.

```typescript
// composition/bind-workflow-to-channel.ts
// agent-workflow의 AgentWorkflow + chat의 Channel을 연결하는 진입점
export const bindWorkflowToChannel = (workflow: AgentWorkflow): WorkflowChannelBinding
```

---

## 7. feature/README.md 작성 지침

각 feature README는 다음 구조를 따른다.

```markdown
# Feature Name

한 줄 역할 설명.

## 협력 구조 (해당되는 경우)
use-case를 만족시킬 수 있는 단위로 협력을 분해한다.
각 협력이 존재하는 이유 (이 협력이 없으면 어떤 use-case가 표현되지 않는가)를 명시한다.
협력 테이블 작성 (# / 협력명 / 역할 / 핵심 도메인 개념).

## 도메인 언어 지침
이 feature의 도메인 어휘 변환 테이블.
도메인 함수 작성 기준 (남길 것 / 제거할 것).

## Structure
디렉터리 트리 + 각 파일의 역할 한 줄 주석.

## Domain Elements
각 도메인 파일별:
- AR / Entity / VO 표시
- 역할 한 줄
- 타입 정의
- export 함수 서명 + 한 줄 설명

## Application (Ports + Use Cases)
Inbound / Outbound 포트 인터페이스.
Use Case 팩토리 서명.

## 협력별 상세 (4개 협력 각각)
- 역할
- 관련 도메인 요소
- 주요 흐름
- React adapter 설명

## Outbound Ports (구현 대상)
각 Repository / Processor 인터페이스.

## Public API
index.ts / engine.ts / {sdk}.ts 공개 목록.

## 구현 순서
단계별 구현 우선순위 테이블.
```

---

## 8. 설계 검토 체크리스트

feature 설계가 완료되면 다음을 확인한다.

### DDD 원칙 확인

- [ ] 각 Aggregate Root가 독립 생명주기를 가지는가?
- [ ] AR 간 참조가 ID로만 이루어지는가?
- [ ] Entity가 Aggregate Root 내부에서만 존재하는가?
- [ ] Value Object가 불변 타입으로 선언되었는가?

### 도메인 함수 확인

- [ ] 상태 필드만 바꾸는 일차 함수가 없는가?
- [ ] 함수 이름이 비즈니스 이벤트를 표현하는가?
- [ ] 불변식을 포함한 변환 함수에 가드가 있는가?
- [ ] 도메인 계산 함수가 비즈니스 지식을 담고 있는가?

### 아키텍처 경계 확인

- [ ] domain이 외부 라이브러리를 import하지 않는가?
- [ ] application이 adapter를 import하지 않는가?
- [ ] 외부 SDK 결합이 adapter 레이어에만 있는가?
- [ ] feature 간 결합이 composition/ 또는 adapter/에만 있는가?

### 협력 설계 확인

- [ ] 각 협력이 존재하는 이유를 한 문장으로 설명할 수 있는가?
- [ ] 협력 이름이 단 하나의 동사로 표현되는가?
- [ ] 한 협력이 수집·분석·판단 중 두 가지 이상을 동시에 하지는 않는가?
- [ ] 협력 간 피드백 루프가 있으면 다이어그램에 표시했는가?

### 언어 확인

- [ ] `callback` 대신 도메인 이벤트를 사용하는가?
- [ ] `store` 대신 `Repository`를 사용하는가?
- [ ] `input/result` 대신 도메인 어휘를 사용하는가?
- [ ] Repository 메서드가 CRUD가 아닌 도메인 동작으로 명명되었는가?

---

## 9. 이 프로젝트의 도메인 지도

```
engine/ast/         — ActiveDoc canonical model (Mission → Goal → Workflow → AdjustmentRequest)
engine/graph/       — 의존 관계 그래프, 순서 탐색
engine/prompt/      — AI 응답 → AdjustmentRequest materialization

features/document   — Document view-model (leaf, 의존 없음)
features/mission    — Mission draft + saved 조회, Document와 composition
features/agent-runtime-workflow — AgentWorkflow view-model (leaf, 의존 없음)
features/goal       — GoalWorkspace = Mission + AgentWorkflow 조합
features/conversation       — 채팅 상호작용 + AI 실행 흐름 (agent-workflow를 ACL로 참조)
```

**의존 방향 (단방향):**
```
document (leaf)
    ↑
mission ──────────────┐
    ↑                 │
agent-workflow (leaf) │
    ↑                 │ (composition layer)
goal                  │
    ↑                 │
chat ─────────────────┘ (adapter/agent-workflow ACL)
```

---

## 10. 자주 하는 실수와 교정

### 실수 1: 도메인 함수에 외부 의존 추가

```typescript
// ❌ domain에서 외부 라이브러리 사용
import { nanoid } from 'nanoid';
export const openedChannel = (mode): Channel => ({ id: nanoid(), ... });

// ✅ ID 생성은 application에서
export const openedChannel = (id: string, mode): Channel => ({ id, ... });
// use case: channelRepository.save(openedChannel(generateId(), mode))
```

### 실수 2: Repository에서 도메인 로직 실행

```typescript
// ❌ Repository가 도메인 규칙을 알고 있음
class ConversationRepositoryImpl {
  addExchange(channelId, exchange) {
    if (exchange.status !== 'awaiting') throw new Error(...); // 도메인 규칙
    this.db.insert(exchange);
  }
}

// ✅ 도메인 함수에서 검증, Repository는 순수 저장
// use case에서:
const exchange = instructionReceived(channelId, instruction); // 도메인 함수가 검증
conversationRepository.addExchange(channelId, exchange);      // Repository는 저장만
```

### 실수 3: Use Case에서 도메인 계산 중복

```typescript
// ❌ use case가 도메인 지식을 직접 구현
const canConfirm = exchange.instruction.authorId === confirmingUserId
  && execution.status === 'awaiting-approval';

// ✅ 도메인 함수를 사용
const canConfirm = canAccept(channel) && isAwaiting(exchange);
// 비즈니스 규칙 변경은 도메인 함수 하나만 수정하면 됨
```

### 실수 4: 협력을 너무 잘게 쪼갬

```typescript
// ❌ 협력이 너무 세분화됨 (15개 use case)
CreateChannel, OpenSession, InitMemory, RegisterParticipant,
SendMessage, RecordMessage, BroadcastMessage, ...

// ✅ 의미 있는 단위로 통합 (7개 use case)
OpenChatSession (채널 + 메모리 초기화),
PublishMessage (메시지 발행),
ReceiveInstruction (지시 수신 전체 흐름),
...
```

---

## 11. AI 워크플로우 프레임워크 통합 패턴

AI SDK(OpenAI Agents SDK, LangGraph 등)를 feature에 통합할 때 도메인과 프레임워크의 경계를 어떻게 설계하는가.

### 도메인 개념과 SDK 개념의 분리 원칙

도메인은 SDK를 알지 못한다. SDK 개념은 adapter 레이어에서만 다룬다.

```
도메인 개념 (features/agent-runtime/domain)
  WorkflowSpec.trigger: TriggerCondition   ← "비즈니스에서 언제 시작되는가"
  WorkflowSpec.context: ContextStrategy    ← "얼마나 많은 맥락을 전달하는가"
  ExecutionPolicy.maxCoordination          ← "몇 번까지 재협의할 수 있는가"

어댑터 (adapters/outbound/framework/openai-agents)
  TriggerCondition → SDK input_filter      ← 프레임워크가 해석하는 방식으로 변환
  ContextStrategy  → state reducer 전략    ← 프레임워크 구조로 변환
  ExecutionPolicy  → Runner 실행 제약      ← 프레임워크 실행에 적용
```

**분리 기준 — "프레임워크가 아는 것" vs "도메인이 아는 것":**

| 도메인이 아는 것 | 프레임워크가 아는 것 |
|---|---|
| 이 플로우는 승인 후에만 시작된다 | `input_filter`, `conditional_edge` |
| 다음 에이전트에게 핵심 결정만 전달한다 | `state_reducer`, `context_filter` |
| 재협의는 3회까지 허용한다 | `max_iterations`, `retry_policy` |

**핵심 원칙:** 도메인 타입(`WorkflowSpec`)의 값이 바뀌어도 adapter만 수정하면 된다.  
도메인은 SDK 버전 변경에 영향받지 않는다.

### Agent Clone 패턴

`AgentDefinition`(도메인 템플릿)을 실행 가능한 SDK 인스턴스로 단계적으로 변환하는 패턴.

```
AgentDefinition (preset 저장 템플릿, 도메인)
       ↓ createBaseAgent()
base Agent          ← name, instructions, tools, mcps 적용
       ↓ withWorkScope()
work-scoped Agent   ← 현재 미션/작업 범위 지침 추가 ("Only modify src/payment/")
       ↓ withHandoffs()
compiled Agent      ← WorkflowDeclaration 기반 handoff() 연결 완료
```

**왜 단계를 분리하는가:**
- `createBaseAgent()` — AgentDefinition 도메인 계약만 참조
- `withWorkScope()` — 실행 시점 컨텍스트(현재 미션)만 적용
- `withHandoffs()` — WorkflowDeclaration 도메인 계약만 참조

각 단계가 서로 다른 도메인 AR을 입력으로 받으므로 독립적으로 테스트할 수 있다.

### engine.ts 공개 원칙

```typescript
// index.ts — domain + application 공개 (SDK 미공개)
// engine.ts — SDK adapter 팩토리 공개
//   createOpenAIWorkflowEngine() 같은 팩토리를 통해서만 SDK 타입이 노출된다.
//   소비자가 SDK를 직접 import하지 않아도 된다.
```

SDK가 교체되더라도 소비자 코드는 `engine.ts`의 공개 타입(`WorkflowStreamEvent` 등)만 의존한다.

---

## 12. 자동 개선 루프의 도메인 표현

시스템이 자동으로 관찰→판단→변경을 수행하는 루프를 도메인으로 표현할 때 고려할 것.

### 자동 트리거 이벤트도 도메인 함수로 표현한다

사람이 시작하는 이벤트(`instructionReceived`)와 시스템이 자동으로 발생시키는 이벤트(`observationRecorded`)는 모두 도메인 함수다. 트리거 주체가 다를 뿐, "비즈니스에서 무슨 일이 일어났는가"를 표현한다는 점은 같다.

```typescript
// ✅ 자동 트리거 도메인 이벤트 — 시스템이 실행 완료 후 자동 호출
const observationRecorded = (profile: WorkflowQualityProfile, obs: WorkflowObservation)
// → "실행이 관찰됨"이라는 비즈니스 사실을 표현

// ✅ 정책 기반 가드 — 복합 불변식을 하나의 함수로 표현
const autoApplyEligible = (proposal, policy, appliedTodayCount, lastAppliedAt): boolean
// → confidence, safety gate, 일별 한도, cooling period 4가지 조건이 비즈니스 정책
// → use case가 이 조건들을 직접 구현하면 도메인 지식이 흩어진다
```

**도메인 함수로 두어야 하는 기준 (자동화 맥락):**
- 정책 값(`ImprovementPolicy`)을 참조하면 → 도메인
- 여러 불변식을 조합하면 → 도메인
- "이 조건을 use case에 직접 쓰면 중복이 생긴다"면 → 도메인

### 자동화 협력의 단일 책임

자동 개선 루프는 반드시 **수집 / 진단 / 순환** 3개 협력으로 분리한다.

```
실행 관찰 (Observation) — 측정만 한다. 판단하지 않는다.
     ↓
품질 진단 (Diagnosis)   — 분석만 한다. 개선을 결정하지 않는다.
     ↓
개선 순환 (Cycle)       — 판단·적용·이력 관리를 한다.
     ↓ (피드백)
선언·조정 협력 업데이트  — 개선이 적용되어 다음 실행에 반영된다.
```

**이 분리가 필요한 이유:**
한 협력이 "관찰하면서 즉시 개선을 적용"하면, 관찰 로직과 판단 로직이 결합되어 "데이터가 충분히 쌓이기 전에 개선이 적용되는" 문제가 생긴다. 분리하면 진단 협력이 `requiredObservationCount` 조건을 독립적으로 지킬 수 있다.

### Safety 게이트 도메인 원칙

자동 개선 루프에서 안전 관련 결정은 도메인이 명시적으로 막는다.

```typescript
type ImprovementPolicy = {
  readonly safetyGateAutoApply: false; // 타입 레벨에서 false로 고정 — 변경 불가
};
```

**원칙:** 자동 차단은 가능하다. 자동 수정은 불가하다.

- `sequence_cycle` 발생 → 즉시 자동 차단 (QualityGate 추가)
- Safety 신호 기반 `WorkflowDeclaration` 수정 → 항상 사용자 승인 필요

이 원칙을 타입 레벨에서 강제하면 use case가 실수로 auto-apply를 호출해도 컴파일 타임에 막힌다.

### 외부 파이프라인 신호를 도메인으로 읽는 패턴

이미 다른 파이프라인(`services/provenance`)이 수집하는 신호를 feature 도메인에서 활용할 때, 직접 import하지 않고 outbound port로 읽는다.

```typescript
// ✅ outbound port — feature는 인터페이스만 안다
interface HarnessSignalGateway {
  fetchSignals(input: {
    modules: ('DOCS' | 'MISSION' | 'GOAL' | 'WORKFLOW')[];
    metricIds: HarnessMetricId[];
    since: Date;
  }): Promise<RawSignalData[]>;
}

// ❌ 직접 import — 파이프라인 구현에 결합됨
import { tracker } from 'services/provenance';
const signals = tracker.getMetrics(...);
```

**이 패턴을 사용하는 기준:**
- 이미 존재하는 파이프라인이 필요한 데이터를 수집하고 있는가?
- 그 파이프라인을 재구현하면 중복이 생기는가?
- 그 파이프라인의 내부 구조 변경이 이 feature에 영향을 주어서는 안 되는가?

세 조건이 모두 충족되면 outbound port로 읽는다.
