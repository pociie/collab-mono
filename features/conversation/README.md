# Chat

`features/conversation`은 Collab 앱의 채팅 상호작용과 AI 실행 흐름을 담당한다.

채널 모듈은 **5개의 협력**으로 구성된다.  
각 협력은 독립적으로 설계되고, 채널 모드(mode)에 따라 필요한 협력이 조립된다.

```
┌──────────────────────────────────────────┐
│       입력 구성 (Input Composition)       │
│  파일 첨부 · 모델 선택 · ComposedInput 조립 │
└────────────────────────┬─────────────────┘
                         │ ComposedInput
                         ▼
┌──────────────────┐  ┌──────────────────┐
│   입력과 출력     │  │    채팅 내역      │
│  (I/O)          │  │  (History)       │
└──────────┬───────┘  └───────┬──────────┘
           │                  │
           ▼                  ▼
┌──────────────────┐  ┌──────────────────┐
│  요청 작업 처리   │  │    작업 조정      │
│  (Processing)   │  │  (Coordination)  │
└──────────────────┘  └──────────────────┘
```

| 채널 모드 | Input Composition | I/O | History | Processing | Coordination |
|---|:---:|:---:|:---:|:---:|:---:|
| `realtime` | ✓ | ✓ | ✓ | — | — |
| `comment` | ✓ | ✓ | ✓ | — | — |
| `sequential` | ✓ | ✓ | ✓ | ✓ | — |
| `concurrent` | ✓ | ✓ | ✓ | ✓ | ✓ |

---

## 도메인 언어 지침

이 모듈의 모든 코드는 **도메인 어휘**로 표현되어야 한다.

```
❌ callback     →  ✅ ExecutionEvent               (도메인 이벤트)
❌ entry        →  ✅ Exchange                     (교환, 지시-응답 한 쌍)
❌ input        →  ✅ Instruction / Message        (지시, 메시지)
❌ result       →  ✅ Reply / Outcome              (응답)
❌ store        →  ✅ Repository                   (저장소)
❌ dispatch     →  ✅ receive / conduct            (수신하다, 수행하다)
❌ 상태 setter  →  ✅ 비즈니스 이벤트 이름          (무엇이 일어났는가)
❌ file object  →  ✅ AttachedFile                 (첨부 파일 메타데이터 VO)
❌ model change →  ✅ ModelSelection               (세션 한정 모델 선택 VO)
❌ input state  →  ✅ ComposedInput                (전송 준비 완료 입력 VO)
```

### 도메인 함수 작성 원칙

**남기는 함수**: 비즈니스 규칙(guard/predicate), 도메인 계산, 불변식을 포함한 변환
**제거하는 함수**: 상태 필드만 바꾸는 일차 함수 (setter 래퍼)

```
✅ canAccept(channel)          — 비즈니스 규칙 (이 채널이 지시를 받을 수 있는가?)
✅ progressOf(execution)       — 도메인 계산 (진행률을 계산한다)
✅ readySteps(execution)       — 도메인 계산 (dependsOn 조건을 평가한다)
✅ instructionWithdrawn(e)     — 불변식 포함 변환 (awaiting 상태여야만 철회 가능)
✅ replyDelivered(e, reply)    — 불변식 포함 변환 (awaiting 상태여야만 응답 수신 가능)

❌ awaitingReply(channel)      — status: 'blocked' 로만 바꾸는 setter
❌ beginExecution(exec)        — status: 'conducting' 으로만 바꾸는 setter
❌ appendTurn(memory, turn)    — turns 배열에 push하는 setter
❌ appendMessage(conv, msg)    — messages 배열에 push하는 setter
```

**함수명은 비즈니스 이벤트를 표현한다**:
- ❌ "어떻게 상태를 바꾸는가" → `pauseStepForAdjustment`
- ✅ "비즈니스에서 무엇이 일어났는가" → `coordinationRequested`

### Aggregate 설계 원칙

- **독립 Aggregate Root**: Channel, Conversation, Thread, Execution, Memory는 각각 독립 AR이다. 서로를 ID로만 참조한다.
- **Entity**: 생명주기와 ID를 가진 객체. Exchange는 Conversation 내부의 Entity다.
- **Value Object**: 불변, 동등성은 값으로 판단. AnchorContext, Message, WorkflowDefinition, Reply, Instruction은 VO다.
- **각 AR은 자신의 Repository를 가진다**: ChannelRepository, ConversationRepository, ThreadRepository, ExecutionRepository, MemoryRepository.
- **AR 간 직접 참조 금지**: use case가 각 Repository를 통해 필요한 AR을 조회한다.

---

## Structure

```
features/conversation/
  domain/
    channel/
      channel.ts             # Channel 집합체 (mode, policy, status)
      channel-policy.ts      # 정책 결정 — 수락 가능 여부, 상태 전이
    conversation/
      conversation.ts        # Conversation 집합체 (메시지 목록, Exchange 이력)
      exchange.ts            # Exchange 값 객체 (Instruction + Reply 연결)
      message.ts             # Message 값 객체 (kind별 분류)
    thread/
      thread.ts              # Thread 집합체 (앵커 토론)
      anchor-context.ts      # AnchorContext 값 객체 (코멘트 맥락)
    execution/
      execution.ts           # Execution 집합체 (Single / Plan)
      execution-plan.ts      # ExecutionPlan + ExecutionStep
      execution-event.ts     # ExecutionEvent — 도메인 이벤트 (콜백 대체)
      adjustment-surface.ts  # AdjustmentSurface — engine AdjustmentRequest 투영
    memory/
      memory.ts              # Memory (Sequential / Snapshot)
    workflow/
      workflow-definition.ts # WorkflowDefinition — AI 실행 레시피
    input/
      composed-input.ts      # ComposedInput VO + 조립 규칙 + 불변식          [협력 5]
      attached-file.ts       # AttachedFile VO (파일 메타데이터)               [협력 5]
      model-selection.ts     # ModelSelection VO (세션 한정 모델 선택)        [협력 5]
  application/
    ports/
      inbound/
        open-chat-session.ts       # 협력 1: 채널 개설
        publish-message.ts         # 협력 1: 메시지 발행 (realtime / comment)
        receive-instruction.ts     # 협력 1+3: 지시 수신
        halt-execution.ts          # 협력 3: 실행 중단 (block 정책 중)
        confirm-execution-plan.ts  # 협력 4: 계획 승인 (plan_drafted → conducting)
        submit-adjustment.ts       # 협력 4: 단계 조정 응답 (AdjustmentRequest 응답)
        close-discussion.ts        # 협력 1+2: 스레드 종료
      outbound/
        channel-repository.ts      # Channel AR 저장소
        conversation-repository.ts # Conversation AR + Exchange Entity 저장소
        thread-repository.ts       # Thread AR 저장소
        execution-repository.ts    # Execution AR 저장소
        memory-repository.ts       # Memory AR 저장소
        instruction-processor.ts   # AI 실행 위임 포트 (프레임워크 비의존)
        workflow-registry.ts       # WorkflowDefinition 조회
        adjustment-resolver.ts     # AdjustmentRequest 응답 → engine 전달 포트
    use-cases/
      open-chat-session-use-case.ts
      publish-message-use-case.ts
      receive-instruction-use-case.ts
      halt-execution-use-case.ts
      confirm-execution-plan-use-case.ts
      submit-adjustment-use-case.ts
      close-discussion-use-case.ts
  adapters/
    inbound/react/
      chat-ui-action.ts
      realtime/
      comment/
      sequential/
      concurrent/
      input/
        chat-prompt.jsx          # 채팅 입력 프롬프트 (파일 첨부 + 모델 선택 통합) [협력 5]
        file-attachment-zone.jsx # 드래그앤드롭 + 파일 선택기                      [협력 5]
        model-selector.jsx       # 에이전트 모델 선택 드롭다운 (세션 한정)          [협력 5]
    outbound/
      engine/
        project-chat-channel.ts
      agent-workflow/
        create-agent-workflow-registry.ts
      openai/
        create-openai-instruction-processor.ts
        openai-agent-builder.ts
        openai-message-mapper.ts
  composition/
    bind-workflow-to-channel.ts
  fitness/
    chat-fitness.mjs
  test/
    channel-policy.test.ts
    exchange.test.ts
    receive-instruction-use-case.test.ts
    halt-execution-use-case.test.ts
  index.ts
  engine.ts
  openai.ts
```

---

## Domain Elements

각 파일은 하나의 도메인 요소다. 타입과 비즈니스 지식을 담은 함수를 함께 export한다.  
application 계층은 이 export를 통해서만 도메인 로직을 사용한다.

---

### `domain/channel/channel.ts` — Aggregate Root

> **역할**: 채널이 지시를 받아들일 수 있는 공간인지 판단하고, 모드에 따른 정책을 파생한다.

```typescript
export type ChannelMode    = 'realtime' | 'comment' | 'sequential' | 'concurrent';
export type DispatchPolicy = 'none' | 'block' | 'fork';
export type ChannelStatus  = 'open' | 'blocked' | 'closed';

export type Channel = {
  id: string;
  mode: ChannelMode;
  policy: DispatchPolicy;  // mode에서만 파생, 독립 변경 불가
  status: ChannelStatus;
  purpose?: string;        // "이 채널은 [purpose]를 위해 열렸습니다" — 헤더 표시
  workflowRef?: string;
  parentChannelId?: string;
  openedAt: Date;
};

// 새 채널 개설 — policy는 mode에서 자동 파생
export const openedChannel = (
  mode: ChannelMode,
  options?: { purpose?: string; workflowRef?: string; parentChannelId?: string },
): Channel

// 채널이 지시를 수락할 수 있는지 (policy, status 복합 판단)
export const canAccept = (channel: Channel): boolean

// 자식 채널 여부 (concurrent fork로 생성된 채널인지)
export const isForkedChannel = (channel: Channel): boolean

// mode에서 policy 파생 (불변 규칙 — 외부에서 재사용 가능)
export const policyOf = (mode: ChannelMode): DispatchPolicy
```

**`canAccept` 규칙:**
- `policy === 'none'` → false (AI 없는 채널)
- `status !== 'open'` → false (응답 대기 중이거나 종료됨)
- 나머지 → true

---

### `domain/conversation/exchange.ts` — Entity (Conversation AR 내부)

> **역할**: 하나의 지시와 응답을 쌍으로 묶어 "어떤 응답이 어떤 지시에 대한 것인지" 추적한다.

Exchange는 생명주기를 가진 Entity다: `awaiting → completed | cancelled | failed`  
불변식: `awaiting` 상태인 Exchange만 응답을 수신하거나 철회할 수 있다.

```typescript
export type ExchangeStatus = 'awaiting' | 'completed' | 'cancelled' | 'failed';

export type InstructionContext = {
  documentId?: string;
  roomId?: string;
  workflowRef?: string;
};

export type Instruction = {  // Value Object
  id: string;
  content: string;
  authorId: string;
  context: InstructionContext;
  sentAt: Date;
};

export type Reply = {        // Value Object
  content: string;
  executionId: string;       // 이 응답을 생성한 Execution — 출처 추적
  receivedAt: Date;
};

export type Exchange = {
  id: string;
  channelId: string;
  instruction: Instruction;
  reply?: Reply;
  status: ExchangeStatus;
};

// "지시가 접수되어 교환이 시작됨"
export const instructionReceived = (
  channelId: string,
  instruction: Instruction,
): Exchange

// "응답이 전달되어 교환이 완결됨" — 불변식: awaiting 상태여야 함
export const replyDelivered = (exchange: Exchange, reply: Reply): Exchange

// "지시가 철회되어 교환이 취소됨" — 불변식: awaiting 상태여야 함
export const instructionWithdrawn = (exchange: Exchange): Exchange

// 아직 응답을 기다리고 있는지
export const isAwaiting = (exchange: Exchange): boolean

// 최종 상태(completed | cancelled | failed)에 도달했는지
export const isSettled = (exchange: Exchange): boolean
```

---

### `domain/conversation/message.ts` — Value Object

> **역할**: 채팅 창에 표시되는 메시지의 종류별 구조를 정의하고, 각 상황에 맞는 메시지를 생성한다.

```typescript
export type MessageKind =
  | 'chat'               // 사람 메시지 (realtime / comment)
  | 'instruction'        // AI 지시 — exchangeId로 Exchange 연결
  | 'thinking'           // 응답 대기 표시 — exchangeId로 Exchange 연결
  | 'reply'              // AI 응답 — 동일 exchangeId로 instruction과 묶임
  | 'plan-card'          // 병렬 계획 — exchangeId + executionId
  | 'coordination-card'  // 에이전트 조정 요청 — exchangeId + adjustmentId
  | 'notice';            // 시스템 알림 (철회, 오류 등)

export type Message = {
  id: string;
  channelId: string;
  authorId: string;
  role: 'participant' | 'assistant' | 'system';
  kind: MessageKind;
  content: string;
  exchangeId?: string;    // instruction / thinking / reply / plan-card / coordination-card
  adjustmentId?: string;  // coordination-card 전용
  postedAt: Date;
};

// 참가자가 메시지를 보냄 (realtime / comment 채널)
export const participantPosted = (
  channelId: string, authorId: string, content: string,
): Message

// AI 지시가 채널에 기록됨
export const instructionPosted = (
  channelId: string, authorId: string, content: string, exchangeId: string,
): Message

// AI가 응답을 생성하는 동안 대기 표시가 게시됨
export const thinkingPosted = (channelId: string, exchangeId: string): Message

// 응답이 도착해 대기 표시를 대체함 (동일 exchangeId 유지 — instruction과 연결)
export const replyPosted = (thinking: Message, content: string): Message

// AI가 병렬 계획을 제시함
export const planCardPosted = (
  channelId: string, executionId: string, exchangeId: string,
): Message

// 에이전트가 사람의 결정을 요청함
export const coordinationCardPosted = (
  channelId: string, adjustmentId: string, exchangeId: string,
): Message

// 시스템이 상황 알림을 게시함 (철회, 오류 등)
export const noticePosted = (channelId: string, content: string): Message
```

---

### `domain/conversation/conversation.ts` — Aggregate Root

> **역할**: 채널의 메시지 목록과 Exchange 이력을 보존하고, "어떤 메시지가 어떤 교환에 속하는지" 조회한다.

```typescript
export type Conversation = {
  channelId: string;
  messages: Message[];   // 시간순 전체 메시지
  exchanges: Exchange[]; // Exchange Entity 목록
};

// 특정 메시지와 연결된 Exchange 조회 (exchangeId 기반)
export const findExchangeOf = (
  conversation: Conversation,
  messageId: string,
): Exchange | undefined

// AI 교환 이력만 추출 (History 협력의 Exchange 뷰)
export const exchangesIn = (conversation: Conversation): Exchange[]

// 현재 응답을 기다리고 있는 Exchange가 있는지
export const hasActiveExchange = (conversation: Conversation): boolean

// 가장 최근 Exchange 조회
export const latestExchange = (conversation: Conversation): Exchange | undefined
```

---

### `domain/thread/anchor-context.ts` — Value Object

> **역할**: 코멘트가 "무엇에 대한" 것인지 캡처 시점의 맥락을 보존한다.

```typescript
export type AnchorTarget = 'document-block' | 'chat-message';

export type AnchorContext = {
  target: AnchorTarget;
  targetId: string;
  excerpt: string;          // 앵커 대상 핵심 텍스트 (원본 변경 후에도 유지)
  headingPath?: string[];   // document-block: 섹션 경로 ["§3", "에러 케이스"]
  authorId?: string;        // chat-message: 원 메시지 작성자
  capturedAt: Date;         // 캡처 시점 기록
};

// 앵커 맥락 캡처 — 원본이 이후 변경되어도 이 시점의 맥락이 보존됨
export const anchorCaptured = (
  target: AnchorTarget,
  targetId: string,
  excerpt: string,
  options?: { headingPath?: string[]; authorId?: string },
): AnchorContext

// "§3 > 에러 케이스 > 'PAY_TIMEOUT은...'" 형태의 UI 표시용 한 줄 요약
export const describeAnchor = (anchor: AnchorContext): string

// 두 앵커가 동일한 대상을 가리키는지
export const isSameAnchor = (a: AnchorContext, b: AnchorContext): boolean
```

---

### `domain/thread/thread.ts` — Aggregate Root

> **역할**: 앵커에 연결된 코멘트 토론의 참여와 종결을 관리한다.

```typescript
export type ThreadStatus = 'open' | 'resolved';

export type Thread = {
  id: string;
  channelId: string;
  anchor: AnchorContext;
  replies: Message[];    // Value Object 목록
  status: ThreadStatus;
  openedAt: Date;
  resolvedAt?: Date;
};

// 스레드 종결 가능 조건 — open 상태이며 답글이 하나 이상
export const canResolve = (thread: Thread): boolean
```

---

### `domain/execution/execution-event.ts` — Domain Events

> **역할**: AI 실행 중 발생하는 상황을 도메인 이벤트로 표현한다. use case의 콜백을 대체한다.

```typescript
export type ExecutionEvent =
  | { kind: 'plan_proposed';        plan: PlanExecution }
  | { kind: 'coordination_requested'; adjustment: AdjustmentSurface }
  | { kind: 'coordination_resolved';  executionId: string; stepId: string }
  | { kind: 'step_concluded';         executionId: string; stepId: string }
  | { kind: 'reply_delivered';        exchange: Exchange }
  | { kind: 'instruction_withdrawn';  executionId: string }
  | { kind: 'execution_failed';       executionId: string; reason: string };

// 타입 가드 — use case 이벤트 핸들러 분기 시 사용
export const isPlanProposed          = (e: ExecutionEvent): e is Extract<ExecutionEvent, { kind: 'plan_proposed' }>
export const isCoordinationRequested = (e: ExecutionEvent): e is Extract<ExecutionEvent, { kind: 'coordination_requested' }>
export const isReplyDelivered        = (e: ExecutionEvent): e is Extract<ExecutionEvent, { kind: 'reply_delivered' }>
export const isInstructionWithdrawn  = (e: ExecutionEvent): e is Extract<ExecutionEvent, { kind: 'instruction_withdrawn' }>
export const isExecutionFailed       = (e: ExecutionEvent): e is Extract<ExecutionEvent, { kind: 'execution_failed' }>
```

---

### `domain/execution/execution.ts` — Aggregate Root

> **역할**: AI 작업의 실행 단위를 정의하고, 단일/계획 실행의 종결 여부를 판단한다.

```typescript
export type ExecutionStatus =
  | 'pending' | 'conducting' | 'awaiting-approval'
  | 'concluded' | 'halted' | 'failed';

export type AgentKind = 'spec' | 'code' | 'design' | 'qa' | 'doc';

// SingleExecution — 하나의 Exchange를 완결하는 단순 실행
export type SingleExecution = {
  kind: 'single';
  id: string;
  channelId: string;
  exchangeId: string;   // 이 실행이 완결할 Exchange id
  status: ExecutionStatus;
  conductedAt: Date;
};

export type Execution = SingleExecution | PlanExecution;

// 실행이 최종 상태(concluded | halted | failed)에 도달했는지
export const isTerminal = (execution: Execution): boolean
```

---

### `domain/execution/execution-plan.ts` — Aggregate 내부 구조

> **역할**: 병렬 단계로 구성된 계획의 진행률, 조정 요청, 다음 실행 가능 단계를 파악한다.

```typescript
export type ExecutionStep = {  // Entity (PlanExecution AR 내부)
  id: string;
  label: string;
  agent: AgentKind;
  complexity: 1 | 2 | 3 | 4;
  status: ExecutionStatus;
  requiredApproval: boolean;
  dependsOn: string[];
};

// PlanExecution — 여러 단계를 가진 계획형 실행
export type PlanExecution = {
  kind: 'plan';
  id: string;
  channelId: string;
  exchangeId: string;
  title: string;
  description: string;
  status: ExecutionStatus;
  steps: ExecutionStep[];
  progress: { concluded: number; total: number };
  approvedBy?: string;     // 계획을 승인한 사용자 (Exchange.instruction.authorId)
  workflowRef?: string;
  riskNote?: string;
  conductedAt: Date;
};

// AI가 계획 초안을 제시함 — 불변식: pending 상태여야 함
export const planProposed = (
  execution: PlanExecution,
  draft: { title: string; description: string; steps: ExecutionStep[]; riskNote?: string },
): PlanExecution

// 사용자가 계획을 승인함 — 불변식: awaiting-approval, approverId 검증은 use case 담당
export const planConfirmed = (execution: PlanExecution, approverId: string): PlanExecution

// 에이전트가 이 단계에서 조정을 요청함 — 불변식: 해당 step이 conducting 상태여야 함
export const coordinationRequested = (execution: PlanExecution, stepId: string): PlanExecution

// 조정이 해결되어 단계가 재개됨
export const coordinationResolvedAt = (execution: PlanExecution, stepId: string): PlanExecution

// 단계가 완결됨
export const stepConcluded = (execution: PlanExecution, stepId: string): PlanExecution

// 현재 진행률 계산
export const progressOf = (execution: PlanExecution): { concluded: number; total: number }

// 현재 조정 대기 중인 단계 목록
export const pendingAdjustments = (execution: PlanExecution): ExecutionStep[]

// dependsOn 조건이 충족되어 지금 시작할 수 있는 단계 목록
export const readySteps = (execution: PlanExecution): ExecutionStep[]
```

---

### `domain/execution/adjustment-surface.ts` — Value Object

> **역할**: engine의 AdjustmentRequest를 chat 도메인 어휘로 투영하고, 사용자 응답 구조를 정의한다.

```typescript
export type CoordinationKind =
  | 'single_select' | 'visual_select' | 'code_direction'
  | 'qa_review' | 'form';

export type CoordinationOption = {
  id: string; label: string;
  description?: string; preview?: string;
  complexity?: 1 | 2 | 3 | 4; tags?: string[];
};

export type CoordinationField = {
  id: string; label: string; placeholder?: string;
};

export type AdjustmentSurface = {
  id: string;           // engine AdjustmentRequest.id 참조
  executionId: string;
  stepId: string;
  question: string;
  kind: CoordinationKind;
  blocking: boolean;
  options?: CoordinationOption[];
  fields?: CoordinationField[];
  requestedAt: Date;
};

export type AdjustmentResponse =
  | { kind: 'option_selected'; optionId: string }
  | { kind: 'form_submitted';  answers: Record<string, string> };

// 이 조정이 단계 진행을 차단하는지
export const isBlocking = (surface: AdjustmentSurface): boolean

// 옵션 선택형 조정인지 (single_select | visual_select | code_direction)
export const requiresSelection = (surface: AdjustmentSurface): boolean

// 텍스트 입력형 조정인지 (form | qa_review)
export const requiresInput = (surface: AdjustmentSurface): boolean

// "사용자가 옵션을 선택함"
export const optionChosen = (optionId: string): AdjustmentResponse

// "사용자가 폼을 작성 완료함"
export const formCompleted = (answers: Record<string, string>): AdjustmentResponse
```

---

### `domain/memory/memory.ts` — Aggregate Root

> **역할**: 채널의 대화 맥락을 보존하고, fork 시 자식 채널에 현재 시점의 맥락을 전달한다.

```typescript
export type ConversationTurn = {  // Value Object
  role: 'participant' | 'assistant';
  content: string;
  exchangeId: string;    // 어떤 Exchange에서 발생한 턴인지
  recordedAt: Date;
};

export type SequentialMemory = {  // sequential 채널 — 대화가 쌓이는 맥락
  kind: 'sequential';
  channelId: string;
  turns: ConversationTurn[];
};

export type SnapshotMemory = {    // fork로 생성된 자식 채널 — 부모 맥락 복사본
  kind: 'snapshot';
  channelId: string;
  inheritedFrom: string;   // 부모 채널 id
  capturedAt: Date;
  turns: ConversationTurn[];
};

export type Memory = SequentialMemory | SnapshotMemory;

// AI 프레임워크에 전달할 직렬화 가능한 대화 이력
export const turnsOf = (memory: Memory): ReadonlyArray<ConversationTurn>

// 채널이 분기될 때 현재 시점의 맥락을 자식 채널을 위해 복사함
export const forkContextFor = (
  memory: Memory,
  childChannelId: string,
): SnapshotMemory

// 스냅샷에서 자식 채널 메모리를 복원함
export const restoredFrom = (
  childChannelId: string,
  snapshot: SnapshotMemory,
): SnapshotMemory
```

---

### `domain/workflow/workflow-definition.ts` — Value Object

> **역할**: AI 실행 레시피를 정의하고, 단계 간 의존 관계와 승인 게이트를 조회한다.

```typescript
export type WorkflowStep = {
  id: string;
  agentKind: AgentKind;
  instructions: string;
  tools: string[];
  requiredApproval: boolean;
  dependsOn: string[];
};

export type WorkflowDefinition = {
  id: string;
  title: string;
  description: string;
  steps: WorkflowStep[];
};

// 의존하는 단계가 없어 처음 시작할 수 있는 단계 목록
export const entrySteps = (definition: WorkflowDefinition): WorkflowStep[]

// 특정 단계 완결 후 새롭게 시작 가능해지는 단계 목록
export const nextStepsAfter = (
  definition: WorkflowDefinition,
  concludedStepId: string,
): WorkflowStep[]

// ID로 단계 조회
export const findStep = (
  definition: WorkflowDefinition,
  stepId: string,
): WorkflowStep | undefined

// 사용자 승인을 요구하는 단계가 있는지 (계획 승인 UI 표시 여부 판단)
export const hasApprovalGates = (definition: WorkflowDefinition): boolean

// 특정 단계의 모든 선행 단계가 완결된 상태인지
export const isStepReady = (
  definition: WorkflowDefinition,
  stepId: string,
  concludedStepIds: string[],
): boolean
```

---

## 협력 1: 입력과 출력 (I/O)

> **역할**: 채널로 들어오는 것과 나가는 것을 채널 모드에 따라 처리한다.

채널 모드별 I/O 계약:

| 모드 | 들어오는 것 | 나가는 것 |
|---|---|---|
| `realtime` | `Message` (사람) | 참가자에게 broadcast |
| `comment` | `Message` + `AnchorContext` | `Thread` 갱신 |
| `sequential` | `Instruction` | `Exchange` (awaiting → completed \| cancelled) |
| `concurrent` | `Instruction` | `ChildChannel` (분기) + `Exchange` |

→ `domain/channel/channel.ts`, `domain/channel/channel-policy.ts` 참조 (Domain Elements 섹션)

### Inbound Ports (I/O)

```typescript
// open-chat-session.ts
export interface OpenChatSession {
  conduct(input: {
    mode: ChannelMode;
    participantIds: string[];
    purpose?: string;
    workflowRef?: string;
  }): Channel;
}

// publish-message.ts — policy: 'none' 채널 전용
export interface PublishMessage {
  conduct(input: {
    channelId: string;
    content: string;
    authorId: string;
    anchor?: AnchorContext;  // comment 모드
    threadId?: string;
  }): Message;
}

// close-discussion.ts
export interface CloseDiscussion {
  conduct(input: {
    channelId: string;
    anchorTargetId: string;
  }): Thread;
}
```

---

## 협력 2: 채팅 내역 (History)

> **역할**: 채널 내 대화를 기록하고, 채널 타입에 맞는 조회 모델을 제공한다.

채널 타입별 내역 표현:

| 채널 타입 | 내역 형태 | Exchange 표시 방식 |
|---|---|---|
| `realtime` | 시간순 메시지 피드 | 없음 |
| `comment` | 스레드 목록 (앵커별) | 없음 |
| `sequential` | 시간순 + Exchange 카드 | 하나씩 순서대로 |
| `concurrent` | 자식 채널 목록 + 개별 Exchange | 각 자식 채널에 1개 |

**concurrent 모드의 핵심 요구사항**:  
응답을 받기 전에 여러 지시를 연속으로 보낼 수 있다.  
각 응답이 도착했을 때 "어떤 지시에 대한 응답인지" 식별할 수 있어야 한다.  
→ 자식 채널 목록 패널에서 각 행이 Exchange 하나를 나타낸다.

→ `domain/conversation/`, `domain/thread/anchor-context.ts` 참조 (Domain Elements 섹션)

---

## 협력 3: 요청 작업 처리 (Processing)

> **역할**: AI 지시를 수신하고 실행 생명주기를 관리한다.

### 상태 전이 (sequential / block 정책)

```
Channel: open
    │
    ├── [지시 수신]
    │       ↓
    │   Channel: blocked  ← 입력창 잠금 (취소 버튼만 활성)
    │       │
    │       ├── [취소 요청] ──→ Execution: halted
    │       │                  Exchange: cancelled
    │       │                  Channel: open    ← 즉시 해제
    │       │
    │       ├── [다른 채널 이동] ── UI 이동 (채널 자체는 blocked 유지)
    │       │                      돌아오면 응답 또는 취소 상태 확인
    │       │
    │       └── [응답 도착] ──→ Exchange: completed
    │                          Channel: open
    │
    └── [채널 종료]
            ↓
        Channel: closed
```

→ `domain/execution/` 참조 (Domain Elements 섹션)

→ `domain/execution/` 참조 (Domain Elements 섹션)

### Inbound Ports (Processing)

```typescript
// receive-instruction.ts
export type InstructionAccepted = {
  outcome: 'accepted';
  channelId: string;
  exchangeId: string;
  executionId: string;
};
export type InstructionForked = {
  outcome: 'forked';
  parentChannelId: string;
  childChannelId: string;
  exchangeId: string;
  executionId: string;
};
export type InstructionOutcome = InstructionAccepted | InstructionForked;

export interface ReceiveInstruction {
  conduct(input: {
    channelId: string;
    content: string;
    authorId: string;
  }): InstructionOutcome;
}

// halt-execution.ts — block 중 취소
export interface HaltExecution {
  conduct(input: {
    executionId: string;
    requestedBy: string;  // 지시한 사용자만 취소 가능
  }): { exchange: Exchange; channel: Channel };
}
```

---

## 협력 4: 작업 조정 (Coordination)

> **역할**: 병렬 실행의 단계별 진행과 에이전트가 요청하는 인간 결정(AdjustmentRequest)을 조율한다.

`concurrent` 모드 전용. ChildChannel의 PlanExecution과 engine의 `AdjustmentRequest`를 연결한다.

---

### engine/prompt와의 연결

`engine/ast/`의 `AdjustmentRequest`와 `engine/prompt/`의 `RunAdjustmentUseCase`가  
chat 모듈의 작업 조정 협력에서 핵심 역할을 한다.

```
engine/prompt
  AdjustmentAgent.generate()     ← OpenAI가 proposal 생성
  AdjustmentResponseDecoder()    ← AI 응답 → typed proposal
  validateAdjustmentProposal()
  AST.createAdjustmentRequest()  ← 검증 후 canonical 모델 생성
        │
        │  engine/ast/domain/adjustment/
        ▼
  AdjustmentRequest {
    id, blocking,
    interaction: AdjustmentInteraction  ← 결정 방식 정의
  }
        │
        │  adapters/outbound/openai/ 의 InstructionProcessor
        │  WorkflowStep.status → 'waiting_feedback'
        ▼
  ExecutionEvent { kind: 'adjustment_requested', adjustment: AdjustmentSurface }
        │
        │  concurrent/ 이벤트 핸들러
        ▼
  Message { kind: 'coordination-card' }  채널에 삽입
        │
        │  CoordinationCard React 컴포넌트 (interaction.kind로 분기)
        ▼
  사용자 인터랙션 완료
        │
        │  submit-adjustment use case
        ▼
  engine: ShareSession 기록 → WorkflowStep 재개
```

---

### AdjustmentSurface — chat 모듈 내부 조정 요청 표현

engine의 `AdjustmentRequest`를 chat 도메인 어휘로 투영한 값 객체.  
engine 타입을 domain에서 직접 참조하지 않고 adapter에서 변환한다.

```typescript
// domain/execution/adjustment-surface.ts

export type CoordinationKind =
  | 'single_select'    // 옵션 중 하나 선택
  | 'visual_select'    // 디자인/시각 비교 선택
  | 'code_direction'   // 코드 전략 선택 (예시 코드 포함)
  | 'qa_review'        // 검토 항목 확인
  | 'form';            // 텍스트/방향성 입력

export type CoordinationOption = {
  id: string;
  label: string;
  description?: string;
  preview?: string;      // 코드 스니펫, 디자인 SVG 등
  complexity?: 1 | 2 | 3 | 4;
  tags?: string[];
};

export type CoordinationField = {
  id: string;
  label: string;
  placeholder?: string;
};

export type AdjustmentSurface = {
  id: string;                      // engine AdjustmentRequest.id 참조
  executionId: string;
  stepId: string;
  question: string;
  kind: CoordinationKind;
  blocking: boolean;               // true이면 단계 전체 중단
  options?: CoordinationOption[];  // single_select / visual_select / code_direction
  fields?: CoordinationField[];    // form
  requestedAt: Date;
};
```

---

### CoordinationKind별 UI 매핑

| engine `AdjustmentInteraction.kind` | chat `CoordinationKind` | React 컴포넌트 |
|---|---|---|
| `single_select` | `single_select` | 라디오 옵션 목록 |
| `visual_select` | `visual_select` | 디자인 프리뷰 3단 비교 (DesignTemplate 패턴) |
| `code_direction` | `code_direction` | 코드 접이식 옵션 + 복잡도 (CodeTemplate 패턴) |
| `qa_review` | `qa_review` | 검토 항목 체크리스트 |
| `form` | `form` | 레이블+텍스트 입력 (DirectionTemplate 패턴) |

---

### ExecutionEvent 확장

```typescript
// domain/execution/execution-event.ts

export type ExecutionEvent =
  | { kind: 'plan_drafted';          plan: ExecutionPlan }
  | { kind: 'adjustment_requested';  adjustment: AdjustmentSurface }  // ← 신규
  | { kind: 'step_resumed';          executionId: string; stepId: string } // ← 신규
  | { kind: 'step_completed';        executionId: string; stepId: string }
  | { kind: 'reply_produced';        exchange: Exchange }
  | { kind: 'execution_halted';      executionId: string }
  | { kind: 'execution_failed';      executionId: string; reason: string };
```

---

### MessageKind 확장

```typescript
// domain/conversation/message.ts

export type MessageKind =
  | 'chat'
  | 'instruction'
  | 'thinking'
  | 'reply'
  | 'plan-card'
  | 'coordination-card'  // ← 신규: AdjustmentSurface를 채널에 표시
  | 'notice';
```

`coordination-card` 메시지는 `exchangeId`를 통해 어떤 실행 단계에서 발생한 조정 요청인지 연결한다.

---

### 승인 / 조정 규칙

**blocking 조정 (`AdjustmentRequest.blocking === true`)**:
- 해당 step의 status → `'waiting_feedback'`
- `coordination-card` 메시지가 채널에 삽입됨
- 지시한 사용자만 응답 가능 (`Exchange.instruction.authorId`)
- 응답 전까지 그 step과 의존 step들이 중단됨

**non-blocking 조정**:
- step은 계속 진행
- `coordination-card`는 채널에 표시되지만 진행을 막지 않음
- 나중에 응답해도 됨

```
PlanExecution.step.status === 'waiting_feedback'
    │
    └── adjustment.blocking === true
              ↓
        Exchange.instruction.authorId 만 응답 가능
              ↓ (옵션 선택 / 폼 입력 완료)
        submit-adjustment use case
              ↓
        engine ShareSession 기록
        ExecutionEvent { kind: 'step_resumed', stepId }
              ↓
        WorkflowStep 재개 → 다음 step 진행
```

---

### Inbound Ports (Coordination)

```typescript
// confirm-execution-plan.ts — 계획 초안 전체 승인 (plan_drafted → conducting)
export interface ConfirmExecutionPlan {
  conduct(input: {
    executionId: string;
    confirmingUserId: string;  // Exchange.instruction.authorId와 일치해야 함
  }): PlanExecution;
}

// submit-adjustment.ts — ← 신규: 단계별 조정 요청 응답
export type AdjustmentResponse =
  | { kind: 'option_selected'; optionId: string }
  | { kind: 'form_submitted';  answers: Record<string, string> };

export interface SubmitAdjustment {
  conduct(input: {
    adjustmentId: string;      // AdjustmentSurface.id (= engine AdjustmentRequest.id)
    executionId: string;
    responderId: string;       // Exchange.instruction.authorId와 일치해야 함
    response: AdjustmentResponse;
  }): void;
}
```

### `domain/memory/memory.ts`

Memory는 concurrent fork 시 부모 맥락을 자식 채널에 전달하는 데 핵심적인 역할을 한다.

```typescript
export type ConversationTurn = {
  role: 'participant' | 'assistant';
  content: string;
  exchangeId: string;
  recordedAt: Date;
};

export type SequentialMemory = {
  kind: 'sequential';
  channelId: string;
  turns: ConversationTurn[];
};

export type SnapshotMemory = {
  kind: 'snapshot';
  channelId: string;
  inheritedFrom: string;  // 부모 채널 id
  capturedAt: Date;
  turns: ConversationTurn[];
};

export type Memory = SequentialMemory | SnapshotMemory;
```

---

## 4개 협력의 조립: `receive-instruction` 흐름

4개의 협력이 어떻게 조립되는지 `receive-instruction` use case로 보여준다.

```
ReceiveInstruction.conduct({ channelId, content, authorId })
  │
  │ [협력 1: I/O]
  ├── channel = channelRepository.findById(channelId)
  ├── canAccept(channel) === false  →  throw ChannelNotAcceptingError
  │
  ├── policy === 'block'  ─────────────────────────────────────────┐
  │   │                                                             │
  │   │ [협력 2: History] Exchange 생성 — 지시-응답 연결고리        │
  │   │   exchange = instructionReceived(channelId, instruction)   │
  │   │   conversationRepository.addExchange(channelId, exchange)  │
  │   │                                                            │
  │   │ [협력 1: I/O] 채널 잠금 + 메시지 기록                       │
  │   │   channelRepository.update(channelId, { status: 'blocked' })
  │   │   conversationRepository.addMessage(                       │
  │   │     channelId, instructionPosted(channelId, authorId,      │
  │   │       content, exchange.id))                               │
  │   │   const thinking = thinkingPosted(channelId, exchange.id)  │
  │   │   conversationRepository.addMessage(channelId, thinking)   │
  │   │                                                            │
  │   │ [협력 3: Processing] 실행 시작                              │
  │   │   execution = SingleExecution { exchangeId: exchange.id }  │
  │   │   executionRepository.save(execution)                      │
  │   │   memory = memoryRepository.findByChannel(channelId)       │
  │   │   instructionProcessor.conductSingle(execution, memory,    │
  │   │     event => {                                             │
  │   │       isReplyDelivered(event):                             │
  │   │         settled = replyDelivered(exchange, event.exchange.reply)
  │   │         conversationRepository.settleExchange(channelId,  │
  │   │           exchange.id, settled)                            │
  │   │         conversationRepository.substituteMessage(          │
  │   │           channelId, thinking.id,                          │
  │   │           replyPosted(thinking, settled.reply.content))    │
  │   │         memoryRepository.recordTurn(channelId, turn)       │
  │   │         channelRepository.update(channelId, { status: 'open' })
  │   │       isInstructionWithdrawn(event):                       │
  │   │         channelRepository.update(channelId, { status: 'open' })
  │   │         // halt-execution use case가 Exchange를 별도 처리  │
  │   │     }                                                      │
  │   │   )  ← 비동기, 즉시 반환                                   │
  │   │                                                            │
  │   └── return InstructionAccepted { exchangeId, executionId }   │
  │                                                                 │
  └── policy === 'fork'  ──────────────────────────────────────────┐
      │                                                             │
      │ [협력 2: History + 협력 3: Processing]                      │
      │   parentMemory = memoryRepository.findByChannel(channelId) │
      │   snapshot = forkContextFor(parentMemory, newChildId)      │
      │   childChannel = openedChannel('concurrent', {             │
      │     parentChannelId: channelId, workflowRef })             │
      │   channelRepository.save(childChannel)                     │
      │   memoryRepository.save(restoredFrom(newChildId, snapshot))│
      │   exchange = instructionReceived(newChildId, instruction)  │
      │   conversationRepository.addExchange(newChildId, exchange) │
      │   recipe = workflowRegistry.findDefinition(workflowRef)    │
      │   execution = PlanExecution { exchangeId: exchange.id }    │
      │   executionRepository.save(execution)                      │
      │                                                            │
      │ [협력 4: Coordination]                                      │
      │   instructionProcessor.conductPlan(execution, recipe,      │
      │     snapshot, event => {                                    │
      │       isPlanProposed(event):                               │
      │         updated = planProposed(execution, event.plan)      │
      │         executionRepository.update(execution.id, updated)  │
      │         conversationRepository.addMessage(newChildId,      │
      │           planCardPosted(newChildId, execution.id, exchange.id))
      │       isCoordinationRequested(event):                      │
      │         updated = coordinationRequested(execution, stepId) │
      │         executionRepository.update(execution.id, updated)  │
      │         conversationRepository.addMessage(newChildId,      │
      │           coordinationCardPosted(newChildId, adj.id, exchange.id))
      │       event.kind === 'step_concluded':                     │
      │         updated = stepConcluded(execution, stepId)         │
      │         executionRepository.update(execution.id, updated)  │
      │     })                                                      │
      │                                                            │
      └── return InstructionForked { childChannelId, exchangeId }
```

---

## Outbound Ports

각 AR은 자신의 Repository를 가진다. use case가 필요한 AR을 각 Repository를 통해 조회한다.

```typescript
// channel-repository.ts — Channel AR
export interface ChannelRepository {
  save(channel: Channel): void;
  update(id: string, patch: Partial<Channel>): void;
  findById(id: string): Channel | undefined;
  findForkedChannels(parentChannelId: string): Channel[];
}

// conversation-repository.ts — Conversation AR (Exchange Entity 포함)
export interface ConversationRepository {
  save(conversation: Conversation): void;
  findByChannel(channelId: string): Conversation;
  addMessage(channelId: string, message: Message): void;
  substituteMessage(channelId: string, messageId: string, replacement: Message): void;
  addExchange(channelId: string, exchange: Exchange): void;
  settleExchange(channelId: string, exchangeId: string, patch: Partial<Exchange>): void;
}

// memory-repository.ts — Memory AR
export interface MemoryRepository {
  save(memory: Memory): void;
  findByChannel(channelId: string): Memory;
  recordTurn(channelId: string, turn: ConversationTurn): void;
}

// thread-repository.ts — Thread AR
export interface ThreadRepository {
  save(thread: Thread): void;
  update(id: string, patch: Partial<Thread>): void;
  findByAnchor(channelId: string, anchorTargetId: string): Thread | undefined;
  findByChannel(channelId: string): Thread[];
}

// execution-repository.ts — Execution AR
export interface ExecutionRepository {
  save(execution: Execution): void;
  update(id: string, patch: Partial<Execution>): void;
  findById(id: string): Execution | undefined;
  findByChannel(channelId: string): Execution[];
}

// instruction-processor.ts — AI 실행 위임 (프레임워크 비의존)
export interface InstructionProcessor {
  conductSingle(
    execution: SingleExecution,
    memory: Memory,
    handle: (event: ExecutionEvent) => void,
  ): void;
  conductPlan(
    execution: PlanExecution,
    recipe: WorkflowDefinition | undefined,
    memory: Memory,
    handle: (event: ExecutionEvent) => void,
  ): void;
  halt(executionId: string): void;
}

// adjustment-resolver.ts — 에이전트 조정 응답을 engine에 전달
export interface AdjustmentResolver {
  resolve(input: {
    adjustmentId: string;        // engine AdjustmentRequest.id
    response: AdjustmentResponse;
    responderId: string;
  }): void;
}

// workflow-registry.ts — WorkflowDefinition 조회
export interface WorkflowRegistry {
  findDefinition(workflowId: string): WorkflowDefinition | undefined;
}
```

---

## React Adapters

### sequential/ — AISingleChat

`channel.status === 'blocked'` 동안:
- 입력창 비활성화 (pointer-events: none)
- **취소 버튼 활성화** — `halt-execution` 액션 발행
- 다른 채널로 이동 가능 (UI 내비게이션, 채널 자체는 blocked 유지)
- 돌아왔을 때 `exchange.status === 'completed'` 이면 응답 표시, `'cancelled'` 이면 취소 알림 표시

```
[채팅 내역 — sequential 채널]

채널 헤더: "Payment API 회의 AI 비서" (channel.purpose)
─────────────────────────────────────
Exchange #1  [completed]
  [instruction] "에러 케이스 정리해줘"
  [reply]       "PAY_DECLINED, PAY_TIMEOUT..."

Exchange #2  [cancelled]
  [instruction] "timeout 더 자세히"
  [notice]      "실행이 중단되었습니다"

Exchange #3  [awaiting] ← 현재 응답 대기 중
  [instruction] "E004 스키마도 정리해줘"
  [thinking]    "•••"
─────────────────────────────────────
[취소 버튼 활성] [입력창 비활성화]
```

### concurrent/ — AIParallelChat

```
[좌측: 부모 채널 — 항상 open]    [우측: 자식 채널 상세 패널]
───────────────────────────────  ─────────────────────────────────
채널 헤더: "Orchestrator"
                                  Exchange: "PRD 작성해줘"
  [새 지시 입력창]                 PlanCard [✓t1 ●t2 ○t3]
  [전송 버튼 활성]                 ─────────────────────────────
                                  [coordination-card] ← t2 중단
                                  ╔══════════════════════════════╗
                                  ║ ⏸ 조정 요청 — code_direction ║
                                  ║ "SDK 통합 전략을 선택해주세요" ║
                                  ║                              ║
                                  ║ ○ A · Server-side            ║
                                  ║   보안 우수, 복잡도 ████     ║
                                  ║   [코드 예시 보기 ▼]         ║
                                  ║                              ║
                                  ║ ● B · 하이브리드 (권장)      ║
                                  ║   복잡도 ███░                ║
                                  ║                              ║
                                  ║ [선택 확정 → 계속 진행]       ║
                                  ╚══════════════════════════════╝
```

**CoordinationCard 렌더링 규칙** (`coordination-card` 메시지):

```typescript
// concurrent/ 어댑터 내부
switch (adjustment.kind) {
  case 'visual_select':   return <VisualSelectCard adjustment={...} />
  case 'code_direction':  return <CodeDirectionCard adjustment={...} />
  case 'single_select':   return <SingleSelectCard adjustment={...} />
  case 'qa_review':       return <QaReviewCard adjustment={...} />
  case 'form':            return <FormCard adjustment={...} />
}
```

각 카드 컴포넌트는 `subagent.jsx`의 `DesignTemplate` / `CodeTemplate` / `DirectionTemplate` 패턴을 따른다.

**조정 응답 제출**:
- 응답 가능한 사용자: `Exchange.instruction.authorId` 만
- 제출 시 `submit_adjustment` UI 액션 → `SubmitAdjustment.conduct()` → `AdjustmentResolver.resolve()`
- 응답 후 `ExecutionEvent { kind: 'step_resumed' }` → 해당 step 재개, 진행률 갱신

자식 채널 목록 패널의 각 행:
- `Exchange.instruction.content` → "어떤 지시에 대한 실행인지" 항상 확인 가능
- `Execution.status` → 진행 상태 (`waiting_feedback` 시 ⏸ 표시)
- 조정 요청이 있는 채널에 뱃지 표시 (blocking이면 강조)

### comment/ — CommentThread

```
Thread.anchor.excerpt      → "[이 코멘트는 'PAY_TIMEOUT은 네트워크 지연...'에 대한 것]"
Thread.anchor.headingPath  → "§3 > 에러 케이스 > timeout"
Thread.anchor.capturedAt   → 원본 변경 후에도 맥락 보존
```

---

## Use Case 팩토리 서명

```typescript
export const createOpenChatSessionUseCase = (
  channelRepository: ChannelRepository,
  memoryRepository: MemoryRepository,
): OpenChatSession

export const createPublishMessageUseCase = (
  channelRepository: ChannelRepository,
  conversationRepository: ConversationRepository,
  threadRepository: ThreadRepository,
): PublishMessage

export const createReceiveInstructionUseCase = (
  channelRepository: ChannelRepository,
  conversationRepository: ConversationRepository,
  memoryRepository: MemoryRepository,
  executionRepository: ExecutionRepository,
  instructionProcessor: InstructionProcessor,
  workflowRegistry: WorkflowRegistry,
): ReceiveInstruction

export const createHaltExecutionUseCase = (
  executionRepository: ExecutionRepository,
  channelRepository: ChannelRepository,
  conversationRepository: ConversationRepository,
  instructionProcessor: InstructionProcessor,
): HaltExecution

export const createConfirmExecutionPlanUseCase = (
  executionRepository: ExecutionRepository,
  conversationRepository: ConversationRepository,  // Exchange.instruction.authorId 검증
  instructionProcessor: InstructionProcessor,
): ConfirmExecutionPlan

export const createSubmitAdjustmentUseCase = (
  executionRepository: ExecutionRepository,
  conversationRepository: ConversationRepository,  // Exchange.instruction.authorId 검증
  adjustmentResolver: AdjustmentResolver,
): SubmitAdjustment

export const createCloseDiscussionUseCase = (
  threadRepository: ThreadRepository,
): CloseDiscussion
```

---

## 협력 5: 입력 구성 (Input Composition)

**역할:** 사용자가 지시를 전송하기 전에 파일 첨부, 세션 한정 모델 선택, 텍스트 내용을 하나의 `ComposedInput` Value Object로 조립한다. 조립이 완료된 `ComposedInput`이 I/O 협력(`ReceiveInstruction`)의 입력으로 전달된다.

**이 협력이 존재하는 이유:** 이 협력이 없으면 파일 첨부·모델 선택·텍스트 입력이 각각 React 컴포넌트 상태로 분산된다. "지금 전송 준비가 된 입력이 무엇인가"를 도메인이 표현할 수 없고, 불변식("파일이 업로드 완료되어야 전송 가능", "모델 선택은 세션 중에만 유효") 검사가 UI 코드에 흩어진다.

---

### 도메인 언어 지침 (협력 5)

| ❌ 기술 용어 | ✅ 도메인 용어 | 설명 |
|---|---|---|
| `file object` | `AttachedFile` | 첨부 파일의 메타데이터 VO |
| `model change` | `ModelSelection` | 세션 한정 모델 선택 VO |
| `input state` | `ComposedInput` | 전송 준비가 완료된 입력 VO |
| `attach` | `fileAttached` | 파일이 첨부됨 (비즈니스 이벤트) |
| `remove attachment` | `fileDetached` | 첨부 파일이 제거됨 |
| `change model` | `modelSelected` | 에이전트 모델이 선택됨 |

---

### 관련 도메인 요소

#### `domain/input/attached-file.ts` — AttachedFile (VO)

```typescript
type AttachedFile = {
  readonly id: string;
  readonly name: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly ref: string;          // 업로드 완료 후 서버 참조 URL 또는 로컬 ObjectURL
  readonly uploadedAt: Date;
};
```

#### `domain/input/model-selection.ts` — ModelSelection (VO)

세션 한정 모델 선택. `scope: 'session'`으로 고정되어 이번 채팅 세션에만 적용된다.  
영구 모델 변경은 `features/agent-runtime`의 `AgentDefinition` 수정을 통해서만 가능하다.

```typescript
type ModelSelection = {
  readonly agentId: string;      // 어떤 에이전트의 모델인가
  readonly modelId: string;      // 선택된 모델 식별자
  readonly scope: 'session';     // 세션 한정 고정 — 영구 변경 불가
};

// 가드 — ModelSelection이 활성(비기본) 선택인지
const isNonDefaultModel = (selection: ModelSelection, defaultModelId: string): boolean

// 비즈니스 이벤트
const modelSelected = (agentId: string, modelId: string): ModelSelection
```

#### `domain/input/composed-input.ts` — ComposedInput (VO)

I/O 협력(`ReceiveInstruction`)에 전달되는 전송 준비 완료 입력.  
불변식: `content`가 비어 있으면 `ComposedInput`을 생성할 수 없다.

```typescript
type ComposedInput = {
  readonly channelId: string;
  readonly content: string;                     // 비어있으면 생성 불가 (불변식)
  readonly attachments: ReadonlyArray<AttachedFile>;
  readonly modelOverride?: ModelSelection;      // 세션 한정 모델 변경
};

// 비즈니스 이벤트 — content가 비어있으면 throw
const inputComposed = (
  channelId: string,
  content: string,
  attachments: AttachedFile[],
  modelOverride?: ModelSelection,
): ComposedInput

// 가드 — 전송 가능한 상태인지 (content 존재 여부)
const isReadyToSend = (input: Partial<ComposedInput>): input is ComposedInput

// 가드 — 첨부 파일이 있는지
const hasAttachments = (input: ComposedInput): boolean

// 가드 — 세션 모델 오버라이드가 있는지
const hasModelOverride = (input: ComposedInput): boolean
```

---

### 주요 흐름

**`ComposedInput` 조립 → `ReceiveInstruction` 전달:**

```
[파일 선택]  → fileAttached(file) → ComposedInput.attachments 추가
[모델 선택]  → modelSelected(agentId, modelId) → ComposedInput.modelOverride 설정
[텍스트 입력] → content 갱신
[전송 버튼]  → isReadyToSend(partial) 검사
              → inputComposed(channelId, content, attachments, modelOverride)
              → ReceiveInstruction.conduct(composedInput)
                   ↓
              Instruction VO로 변환 (content + attachments + modelOverride)
                   ↓
              I/O 협력 진입
```

**세션 한정 모델 변경이 실행에 반영되는 방식:**

```
ComposedInput.modelOverride (ModelSelection)
    ↓
ReceiveInstruction use case
    ↓ modelOverride 있으면 Instruction.context.modelOverride 설정
InstructionProcessor.conductSingle(execution, memory, handle)
    ↓ 이번 실행에만 해당 modelId 적용
    (execution 완료 후 다음 지시는 기본 모델로 복귀)
```

---

### React Adapter (협력 5)

**`chat-prompt.jsx`** — 협력 5의 주 컴포넌트. 세 하위 컴포넌트를 조율하고 `InputComposedAction`을 상위로 emit한다.

**`file-attachment-zone.jsx`** — 드래그앤드롭 + 파일 선택기. 파일 업로드 완료 시 `AttachedFile` VO를 생성해 부모로 전달한다.

**`model-selector.jsx`** — 현재 채널의 에이전트 목록을 표시하고 세션 한정 모델을 선택한다. 선택 시 `ModelSelection` VO를 생성해 부모로 전달한다.

**`chat-ui-action.ts`에 추가되는 액션:**

```typescript
// 협력 5: 입력 구성 UI 액션
type InputCompositionAction =
  | { kind: 'file_attached';    channelId: string; file: AttachedFile }
  | { kind: 'file_detached';    channelId: string; fileId: string }
  | { kind: 'model_selected';   channelId: string; selection: ModelSelection }
  | { kind: 'model_cleared';    channelId: string }
  | { kind: 'input_submitted';  channelId: string; composedInput: ComposedInput };
```

---

## Public API

```typescript
// index.ts
export type {
  Channel, ChannelMode, ChannelStatus, DispatchPolicy,
  Instruction, InstructionContext, Reply, Exchange, ExchangeStatus,
  Message, MessageKind,
  Thread, AnchorContext, AnchorTarget,
  Execution, SingleExecution, PlanExecution, ExecutionStep, ExecutionStatus,
  ExecutionEvent,
  AdjustmentSurface, CoordinationKind, CoordinationOption, AdjustmentResponse,
  Memory, SequentialMemory, SnapshotMemory, ConversationTurn,
  WorkflowDefinition, WorkflowStep,
} from './domain/index.js';

// channel — AR factory + 비즈니스 규칙
export {
  openedChannel, canAccept, isForkedChannel, policyOf,
} from './domain/channel/index.js';

// conversation — Exchange entity lifecycle + Message VO factory + Conversation query
export {
  instructionReceived, replyDelivered, instructionWithdrawn,
  isAwaiting, isSettled,
  participantPosted, instructionPosted, thinkingPosted, replyPosted,
  planCardPosted, coordinationCardPosted, noticePosted,
  findExchangeOf, exchangesIn, hasActiveExchange, latestExchange,
} from './domain/conversation/index.js';

// thread — Thread AR query + AnchorContext VO factory
export {
  canResolve,
  anchorCaptured, describeAnchor, isSameAnchor,
} from './domain/thread/index.js';

// execution — 비즈니스 규칙 + 계산 + 비즈니스 이벤트 변환
export {
  isTerminal,
  planProposed, planConfirmed,
  coordinationRequested, coordinationResolvedAt, stepConcluded,
  progressOf, pendingAdjustments, readySteps,
  isBlocking, requiresSelection, requiresInput,
  optionChosen, formCompleted,
  isPlanProposed, isCoordinationRequested, isReplyDelivered,
  isInstructionWithdrawn, isExecutionFailed,
} from './domain/execution/index.js';

// memory — Memory AR lifecycle (fork context)
export {
  turnsOf, forkContextFor, restoredFrom,
} from './domain/memory/index.js';

// workflow — WorkflowDefinition VO 조회
export {
  entrySteps, nextStepsAfter, findStep, hasApprovalGates, isStepReady,
} from './domain/workflow/index.js';

export type {
  OpenChatSession, PublishMessage,
  ReceiveInstruction, InstructionOutcome, InstructionAccepted, InstructionForked,
  HaltExecution,
  ConfirmExecutionPlan,
  SubmitAdjustment,
  CloseDiscussion,
  ChannelRepository, ConversationRepository, MemoryRepository,
  ExecutionRepository, ThreadRepository,
  InstructionProcessor, AdjustmentResolver, WorkflowRegistry,
} from './application/index.js';

export {
  createOpenChatSessionUseCase,
  createPublishMessageUseCase,
  createReceiveInstructionUseCase,
  createHaltExecutionUseCase,
  createConfirmExecutionPlanUseCase,
  createSubmitAdjustmentUseCase,
  createCloseDiscussionUseCase,
} from './application/index.js';

export { bindWorkflowToChannel, type WorkflowChannelBinding }
  from './composition/bind-workflow-to-channel.js';
```

```typescript
// engine.ts
export { createEngineChatProjection }
  from './adapters/outbound/engine/project-chat-channel.js';

// openai.ts
export { createOpenAIInstructionProcessor }
  from './adapters/outbound/openai/create-openai-instruction-processor.js';
export { createAgentWorkflowRegistry }
  from './adapters/outbound/agent-workflow/create-agent-workflow-registry.js';
export { createEngineAdjustmentResolver }
  from './adapters/outbound/engine/create-engine-adjustment-resolver.js';
// createEngineAdjustmentResolver: AdjustmentResolver 포트 구현체
// engine의 RunAdjustmentUseCase / ShareSession 기록을 호출한다
```

---

## 구현 순서

| 단계 | 항목 | 담당 협력 |
|---|---|---|
| 1 | `domain/channel/` | I/O |
| 2 | `domain/conversation/exchange.ts` + `message.ts` | History |
| 3 | `domain/thread/anchor-context.ts` | History |
| 4 | `domain/execution/execution-event.ts` | Processing |
| 5 | `domain/execution/execution.ts` + `execution-plan.ts` | Processing + Coordination |
| 6 | `domain/execution/adjustment-surface.ts` | Coordination |
| 7 | Application ports (inbound + outbound 전체) | 전체 |
| 8 | Use cases (receive-instruction, halt, confirm-plan, submit-adjustment) | Processing + Coordination |
| 9 | `adapters/outbound/goal/create-goal-workflow-registry.ts` (D1: goal ACL) | Coordination |
| 10 | `adapters/outbound/engine/create-engine-adjustment-resolver.ts` | Coordination |
| 11 | `adapters/outbound/openai/` (InstructionProcessor) | Processing + Coordination |
| 12 | React adapters: `sequential/` → `concurrent/` (CoordinationCard 포함) | I/O + History |
| 13 | React adapters: `comment/` → `realtime/` | I/O + History |

---

## 캡슐화 구조

`features/conversation`은 헥사고날 아키텍처로 캡슐화된다. 외부에서 이 모듈을 사용할 때는 `index.ts`, `engine.ts`, `openai.ts` 세 진입점만 참조한다.

### 진입점

| 파일 | 역할 | 포함 내용 |
|---|---|---|
| `index.ts` | 도메인 타입 + use case 팩토리 | SDK·engine 미노출, 순수 TypeScript |
| `engine.ts` | engine 어댑터 공개 | `createEngineChatProjection` |
| `openai.ts` | Composition Root | In-Memory 구현체, `createChatComposition()`, goal ACL, ShareSessionStore |

### Composition Root (openai.ts)

`createChatComposition(processor, registry, recorder)`가 In-Memory 구현체를 직접 생성하고 모든 use case를 조립한다.

```typescript
import {
  createChatComposition,
  createGoalWorkflowRegistry,
  InMemoryShareSessionStore,
  createOpenAIInstructionProcessor,
} from './openai.js';
import type { GoalWorkflowExecution } from '../goal/index.js';

// D4 파이프라인 (대안 B): ShareSessionStore를 chat·goal이 공유
const sessionStore = new InMemoryShareSessionStore();

// D1: goal ACL 어댑터 (GoalWorkflowExecution → WorkflowDefinition 변환)
const executions: GoalWorkflowExecution[] = [...]; // engine에서 projection
const registry = createGoalWorkflowRegistry(executions);

// InstructionProcessor stub (@openai/agents 설치 전)
const processor = createOpenAIInstructionProcessor(...);

const chat = createChatComposition(processor, registry, sessionStore);

// 사용
const channel = chat.openChatSession.conduct({ id: 'ch-1', mode: 'sequential', participantIds: ['user-1'] });
chat.receiveInstruction.conduct({ channelId: channel.id, content: '...', authorId: 'user-1', ids: { ... } });
```

### In-Memory Repository 구현체

| 파일 | 구현 포트 | 영속성 | 전환 조건 |
|---|---|---|---|
| `in-memory-channel-repository.ts` | `ChannelRepository` | 없음 (세션 단위) | 서버 DB |
| `in-memory-conversation-repository.ts` | `ConversationRepository` | 없음 | localStorage (이력 보존 시) → 서버 DB |
| `in-memory-execution-repository.ts` | `ExecutionRepository` | 없음 (실행 완결 후 불필요) | 서버 DB |
| `in-memory-memory-repository.ts` | `MemoryRepository` | 없음 | 서버 DB |
| `in-memory-thread-repository.ts` | `ThreadRepository` | 없음 | 서버 DB |
| `in-memory-share-session-store.ts` | `EngineShareSessionRecorder` | 없음 (D4 파이프라인) | EventBus (번들러 도입 후) |

### D1 — WorkflowRegistry ACL 어댑터

```
adapters/outbound/goal/create-goal-workflow-registry.ts

goal.GoalWorkflowExecution  →  chat.WorkflowDefinition
  steps[].agent             →  WorkflowStep.agentKind
  steps[].promptTemplate    →  WorkflowStep.instructions
  steps[].pendingDecisions  →  WorkflowStep.requiredApproval
  steps[] 순서              →  WorkflowStep.dependsOn
```

Phase 3에서 `instructions`가 충분하지 않으면 `agent.WorkflowDeclaration` 기반으로 전환한다. 이 어댑터만 교체하면 chat domain/application은 변경되지 않는다.

### D4 — Adjustment Feedback Pipeline

```
chat.SubmitAdjustment → AdjustmentResolver → InMemoryShareSessionStore.recordFeedback()
goal.GoalWorkspaceReader → engine AST + InMemoryShareSessionStore merge
  → AdjustmentRequest.status 재계산 → resolveGoalStatus() 반영
```

`InMemoryShareSessionStore` 인스턴스를 `createChatComposition`과 `GoalWorkspaceReader` 양쪽에 동일하게 주입한다.

### 모듈 경계 규칙

```
금지: domain/ + application/ 에서 features/goal, features/agent-runtime import
허용: adapters/outbound/goal/ 에서 goal/index.ts (ACL 어댑터에서만)
허용: openai.ts 에서 adapters/ 직접 생성 (Composition Root)
금지: openai.ts 외부에서 InMemory* 직접 인스턴스화
```
| 14 | Fitness 검사 | 전체 |
