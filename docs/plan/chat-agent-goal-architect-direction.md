# chat · agent · goal 아키텍처 방향

`features/conversation`, `features/agent-runtime`, `features/goal` 세 모듈이 단일 레포지토리 안에서 어떻게 협력하고, 어떤 구조로 배치되어야 하는지 방향을 정리한다.

각 모듈을 **라이브러리(import 대상)가 아닌 서비스 컴포넌트(독립 런타임 + 계약 + 프로토콜)**로 바라본다. 지금은 단일 프로세스(브라우저)에서 동작하지만, 계약을 명확히 정의하면 런타임 환경이 분리되더라도 소비자 코드를 변경할 필요가 없다.

---

## 1. 서비스 컴포넌트 관점과 런타임 환경

### 라이브러리 vs 서비스 컴포넌트

```
라이브러리 관점                    서비스 컴포넌트 관점
────────────────────────────────────────────────────────
컴파일 타임 의존 (import)          런타임 경계 (protocol)
TypeScript 타입 공유               메시지 스키마 (계약)
함수 직접 호출                     Command / Query / Event
모듈이 죽으면 같이 죽음            독립 생명주기 (런타임 환경)
```

### 각 모듈의 런타임 환경

**features/agent-runtime — 이중 런타임**

```
런타임 A: 브라우저 (설정 UI)
  역할: WorkflowDeclaration, AgentDefinition 편집
  트리거: 사용자 인터랙션 (UI 이벤트)
  특성: 응답 즉시 (동기 UI)

런타임 B: Worker Thread (품질 향상 루프)    ← 기술적 고려사항
  역할: Observation 수집 → Diagnosis → Improvement Cycle
  트리거: SDK 실행 완료 이벤트 (자동)
  특성: CPU-intensive, UI 블로킹 없어야 함
  이유: QualityHeatmap 계산, proposeImprovements() 등은
        메인 스레드에서 실행하면 UI가 멈출 수 있다
  구현: Worker Thread + MessageChannel
        workerPort.postMessage({ kind: 'record_observation', data })
        worker.onmessage = ({ data }) => handleImprovementProposed(data)
```

**features/conversation — 브라우저 단일 런타임**

```
런타임: 브라우저 (채팅 UI + AI 실행)
  역할: 채널 운영, AI 지시 수신, 조정 요청 처리
  트리거: 사용자 메시지 입력, AI 스트리밍 이벤트
  특성: 실시간, 스트리밍 응답 (OpenAI SSE)
```

**features/goal — 브라우저 단일 런타임**

```
런타임: 브라우저 (조회 뷰)
  역할: engine AST에서 GoalWorkspace projection
  트리거: 사용자 페이지 진입 (on-demand)
  특성: 읽기 전용, 요청 시 projection
```

---

## 2. 각 모듈의 계약 (Contract)

계약은 세 가지로 구성된다: **Command API** (무엇을 요청할 수 있는가), **Query API** (무엇을 물어볼 수 있는가), **Event Schema** (무엇을 발행하는가).

### features/agent-runtime 계약

```typescript
// Command API — 상태를 변경하는 요청
DeclareWorkflow(input: { id, fromAgentId, toAgentId, spec, policy, handoff }): WorkflowDeclarationOutcome
DefineAgent(input: { id, tier, name, role, baseAgentId? }): AgentDefinitionOutcome
AdjustWorkflowSpec(input: { declarationId, spec }): WorkflowDeclarationOutcome
AdjustWorkflowPolicy(input: { declarationId, policy }): WorkflowDeclarationOutcome
SyncAgentConfiguration(input: { baseAgentId }): SyncOutcome
ConfigureHarnessMetrics(input: { updates }): HarnessMetricConfigOutcome

// Worker Thread 경유 Command (런타임 B)
RecordWorkflowObservation(input: { declarationId, observation }): void
ComputeQualityHeatmap(input: { declarationIds? }): QualityHeatmap
ProposeImprovement(input: { declarationId }): ImprovementProposalOutcome
AutoApplyImprovement(input: { declarationId }): AutoApplyOutcome
ApplyImprovement(input: { proposalId }): ApplyImprovementOutcome
RollbackImprovement(input: { appliedImprovementId }): RollbackOutcome

// Query API — 상태를 읽는 요청
GetWorkflowDeclaration(declarationId: string): WorkflowDeclaration
GetAllWorkflowDeclarations(): WorkflowDeclaration[]
GetAgentDefinition(agentId: string): AgentDefinition
GetQualityDashboard(): HarnessQualityDashboard
GetCompiledWorkflowRuntime(declarationId: string): CompiledWorkflowRuntime  // SDK 연동

// Event Schema — 발행하는 도메인 이벤트 (메시지 스키마)
WorkflowDeclared         { declarationId, fromAgentId, toAgentId, workflowScript }
WorkflowArtifactsRefreshed { declarationId, workflowScript }
ImprovementProposed      { declarationId, proposalId, target, confidence }
ImprovementApplied       { proposalId, autoApplied, target, changeDescription }
UrgentSignalRaised       { metricId, gate, status: 'fail' }
```

---

### features/conversation 계약

```typescript
// Command API
OpenChatSession(input: { mode, participantIds, purpose?, workflowRef? }): Channel
PublishMessage(input: { channelId, content, authorId, anchor?, threadId? }): Message
ReceiveInstruction(input: { channelId, content, authorId }): InstructionOutcome
HaltExecution(input: { executionId, requestedBy }): { exchange, channel }
ConfirmExecutionPlan(input: { executionId, confirmingUserId }): PlanExecution
SubmitAdjustment(input: { adjustmentId, executionId, responderId, response }): void
CloseDiscussion(input: { channelId, anchorTargetId }): Thread

// Query API
GetChannelStatus(channelId: string): Channel
GetConversation(channelId: string): Conversation
GetActiveExchanges(channelId: string): Exchange[]

// Event Schema — 발행하는 도메인 이벤트
InstructionReceived    { channelId, exchangeId, executionId, mode: 'single' | 'plan' }
AdjustmentRequested    { channelId, adjustmentId, blocking: boolean, kind: CoordinationKind }
AdjustmentResolved     { channelId, adjustmentId, responderId }
ExecutionCompleted     { channelId, exchangeId, executionId }
ExecutionHalted        { channelId, executionId }
```

---

### features/goal 계약

```typescript
// Query API (Command 없음, Event 없음)
GetGoalWorkspace(input: {
  missionId: string;
  goalId: string;
  outputsByStepId?: Record<string, WorkflowOutput[]>;
}): GoalWorkspace

GetMissionGoalsWorkspace(input: {
  missionId: string;
  outputsByStepId?: Record<string, WorkflowOutput[]>;
}): MissionGoalsWorkspace

// 불변식 (계약의 보장)
// - GoalWorkspace는 engine hierarchy가 완전할 때만 반환된다
// - 불완전한 hierarchy → Error (부분 workspace 생성 안 함)
// - GoalWorkspace.status는 항상 달성 상태 판정 규칙에 따라 결정된다
```

---

## 3. 프로토콜 선택지와 트레이드오프

프로토콜은 모듈 간 계약이 어떻게 **전달**되는가를 정의한다. 계약(인터페이스)은 동일하게 유지하면서 프로토콜만 교체할 수 있다.

### 선택지 비교

| 프로토콜                           | 현재            | 장점                                | 단점                                 | 적합한 경우                     |
| ---------------------------------- | --------------- | ----------------------------------- | ------------------------------------ | ------------------------------- |
| **In-process (직접 호출)**         | ✓               | 타입 안전, 구현 단순, 오버헤드 없음 | 프로세스 분리 불가, 같은 스레드 공유 | 프로토타입, 브라우저 단일 앱    |
| **Worker Thread (MessageChannel)** | agent 루프 후보 | UI 블로킹 없음, CPU 분리            | postMessage 직렬화, 에러 전파 복잡   | CPU-intensive 백그라운드 작업   |
| **HTTP REST**                      |                 | 언어·런타임 독립, 표준              | 네트워크 오버헤드, 직렬화 필요       | 서버 분리 시                    |
| **Custom Event Bus**               |                 | 느슨한 결합, 발행-구독              | 구현 복잡도, 메시지 순서 보장 어려움 | 도메인 이벤트 전파, 비동기 알림 |

### 현재 프로토타입 선택

```
features/agent-runtime (런타임 A) ←→ features/conversation: In-process
  이유: 설정 UI와 채팅 UI는 같은 브라우저 탭에서 동작

features/agent-runtime (런타임 B) ←→ features/agent-runtime (런타임 A): Worker Thread
  이유: 품질 향상 루프가 UI를 블로킹하면 안 됨
  프로토콜: postMessage / onmessage (MessageChannel)
  메시지 스키마 예시:
    → worker: { kind: 'record_observation', declarationId, observation }
    ← worker: { kind: 'improvement_proposed', declarationId, proposalId }

features/conversation ←→ features/goal: In-process (ACL 어댑터 경유)
  이유: 같은 브라우저 탭, chat이 goal 타입을 ACL에서 변환

features/goal ←→ engine: In-process (GoalWorkspaceReader 포트 경유)
  이유: engine AST는 동일 프로세스 메모리에 있음
```

### 프로토콜 전환 가능성

헥사고날 아키텍처의 포트/어댑터 구조 덕분에 프로토콜 전환 시 변경 범위가 어댑터로 한정된다.

```
현재 (In-process):
  chat → WorkflowRegistry 포트 → createGoalWorkflowRegistry() 어댑터 (in-process)

미래 (HTTP로 전환 시):
  chat → WorkflowRegistry 포트 → HttpGoalWorkflowRegistryAdapter (HTTP)
  ← 포트 인터페이스(WorkflowRegistry)는 변경 없음
  ← chat domain/application은 변경 없음
  ← 어댑터만 교체
```

---

## 4. 모듈 캡슐화 설계 (헥사고날 아키텍처 공통 패턴)

세 모듈 모두 동일한 헥사고날 캡슐화 패턴을 적용한다. goal 모듈의 캡슐화 방안을 각 모듈에 일관되게 반영한다.

### 공통 캡슐화 원칙

---

### features/goal 캡슐화 (기준 설계)

```
         features/goal 모듈 경계
┌────────────────────────────────────────────────────────────────────┐
│                                                                    │
│  인바운드 어댑터        인바운드 포트    Application Core           │
│                                                                    │
│  React UI ────────→ GetGoalWorkspace ──→ UseCase                  │
│  (ui-action.ts)    GetMission           reader.readGoalSeed()     │
│                    GoalsWorkspace       reader.readWorkflow()      │
│                    (인터페이스)          resolveGoalStatus() ←Domain│
│                                                아웃바운드 포트     │
│                                              GoalWorkspaceReader  │
│                                              (인터페이스)          │
│                                                    ↓ implements   │
│                   아웃바운드 어댑터                               │
│                   project-goal-workspace.ts                       │
│                         ↓                                         │
│                   PreparedDocumentGraph (engine)                  │
│                                                                    │
│  ┌─────────────────────────────────────────────────────────┐     │
│  │ Composition Root: engine.ts                              │     │
│  │ reader = createEngineGoalWorkspaceReader(prepared)       │     │
│  │ useCase = createGetGoalWorkspaceUseCase(reader)          │     │
│  └─────────────────────────────────────────────────────────┘     │
└────────────────────────────────────────────────────────────────────┘

포트:
  인바운드: GetGoalWorkspace, GetMissionGoalsWorkspace
  아웃바운드: GoalWorkspaceReader
    readGoalSeed(goalId, missionId): GoalWorkspaceSeed
    readWorkflowExecution(goalId, outputsByStepId?): GoalWorkflowExecution | undefined
    readOrderedGoalIds(missionId): string[]
```

---

### features/agent-runtime 캡슐화

```
         features/agent-runtime 모듈 경계
┌────────────────────────────────────────────────────────────────────┐
│                                                                    │
│  인바운드 어댑터        인바운드 포트    Application Core           │
│                                                                    │
│  React UI ────────→ DeclareWorkflow ──→ UseCase                   │
│  (ui-action.ts)    DefineAgent           domain functions         │
│                    ApplyImprovement      artifactsFor()           │
│                    ...                   resolvedInstructions()   │
│                                          autoApplyEligible()      │
│                                                                    │
│  Worker Thread ──→ RecordObservation ──→ UseCase                  │
│  (worker.ts)      ComputeHeatmap          assessQuality()         │
│  MessageChannel   ProposeImprovement      proposeImprovements()   │
│                                                아웃바운드 포트     │
│                                           AgentDefinitionRepository│
│                                           WorkflowDeclaration     │
│                                           Repository              │
│                                           WorkflowQualityProfile  │
│                                           Repository              │
│                                           HarnessQualityDashboard │
│                                           Repository              │
│                                           HarnessSignalGateway    │
│                                                    ↓ implements   │
│               아웃바운드 어댑터                                    │
│               InMemoryAgentDefinitionRepository                   │
│               InMemoryWorkflowDeclarationRepository               │
│               compile-workflow.ts (SDK)                           │
│                                                                    │
│  ┌─────────────────────────────────────────────────────────┐     │
│  │ Composition Root: engine.ts                              │     │
│  │ repos = createInMemoryRepositories()                     │     │
│  │ useCases = createAgentUseCases(repos)                    │     │
│  │ createOpenAIWorkflowEngine(declarations, agents, context)│     │
│  └─────────────────────────────────────────────────────────┘     │
│                                                                    │
│  ┌─────────────────────────────────────────────────────────┐     │
│  │ Worker Composition Root: worker.ts (런타임 B)            │     │
│  │ qualityUseCases = createQualityUseCases(repos)           │     │
│  │ self.onmessage = createWorkerMessageHandler(qualityUseCases)│  │
│  └─────────────────────────────────────────────────────────┘     │
└────────────────────────────────────────────────────────────────────┘

포트:
  인바운드: DeclareWorkflow, DefineAgent, AdjustWorkflowSpec,
            AdjustWorkflowPolicy, SyncAgentConfiguration,
            ConfigureHarnessMetrics (런타임 A)
            RecordWorkflowObservation, ComputeQualityHeatmap,
            ProposeImprovement, AutoApplyImprovement,
            ApplyImprovement, RollbackImprovement (런타임 B)
  아웃바운드: AgentDefinitionRepository, WorkflowDeclarationRepository,
              HarnessMetricConfigRepository, WorkflowQualityProfileRepository,
              HarnessQualityDashboardRepository, HarnessSignalGateway
```

**Worker Thread 캡슐화 원칙:**

```
Worker Thread 내부에서도 같은 헥사고날 구조를 유지한다.
  worker.ts: MessageChannel 메시지 → 인바운드 포트 input 변환 (인바운드 어댑터)
  use case: 포트를 통해 Repository 조회 (application layer)
  Repository: 메인 스레드와 SharedArrayBuffer 또는 복제본 사용

메인 스레드와 Worker Thread 간 공유 금지:
  Repository 인스턴스를 직접 공유하지 않는다.
  postMessage를 통한 메시지만 교환한다.
```

---

### features/conversation 캡슐화

```
         features/conversation 모듈 경계
┌────────────────────────────────────────────────────────────────────┐
│                                                                    │
│  인바운드 어댑터         인바운드 포트   Application Core           │
│                                                                    │
│  React UI ─────────→ OpenChatSession ──→ UseCase                  │
│  (ui-action.ts)      ReceiveInstruction   canAccept(channel)      │
│                      SubmitAdjustment     planProposed(execution)  │
│                      HaltExecution        replyDelivered(exchange) │
│                      ConfirmPlan                                   │
│                      ...                       아웃바운드 포트     │
│                                           ChannelRepository       │
│                                           ConversationRepository  │
│                                           ExecutionRepository     │
│                                           MemoryRepository        │
│                                           ThreadRepository        │
│                                           InstructionProcessor    │
│                                           WorkflowRegistry        │
│                                           AdjustmentResolver      │
│                                                  ↓ implements     │
│               아웃바운드 어댑터                                    │
│               InMemoryChannelRepository                           │
│               create-openai-instruction-processor.ts (SDK)        │
│               create-goal-workflow-registry.ts (ACL ← goal)       │
│               create-engine-adjustment-resolver.ts (engine)       │
│                                                                    │
│  ┌─────────────────────────────────────────────────────────┐     │
│  │ Composition Root: openai.ts                              │     │
│  │ repos = createInMemoryRepositories()                     │     │
│  │ registry = createGoalWorkflowRegistry(executions)        │     │
│  │ processor = createOpenAIInstructionProcessor(runner)     │     │
│  │ resolver = createEngineAdjustmentResolver(recorder)      │     │
│  │ useCases = createChatUseCases(repos, registry, processor,│     │
│  │             resolver)                                    │     │
│  └─────────────────────────────────────────────────────────┘     │
└────────────────────────────────────────────────────────────────────┘

포트:
  인바운드: OpenChatSession, PublishMessage, ReceiveInstruction,
            HaltExecution, ConfirmExecutionPlan, SubmitAdjustment,
            CloseDiscussion
  아웃바운드: ChannelRepository, ConversationRepository, ExecutionRepository,
              MemoryRepository, ThreadRepository,
              InstructionProcessor, WorkflowRegistry, AdjustmentResolver
```

---

## 5. 모듈 간 캡슐화 경계

### 의존 방향과 허용 경계

```
features/agent-runtime
  런타임 A: 브라우저 (설정 UI)
  런타임 B: Worker Thread (품질 루프)
  ↓ (WorkflowDeclaration → compiled runtime 제공)

features/conversation
  InstructionProcessor: agent.engine.ts의 compiled runtime 사용
  WorkflowRegistry: goal.index.ts의 GoalWorkflowExecution → ACL 변환
  AdjustmentResolver: engine ShareSession 기록
  ↓ (AdjustmentRequest 응답 기록)

features/goal
  GoalWorkspaceReader: engine PreparedDocumentGraph 읽기
  (chat이 기록한 ShareSession 결과를 다음 projection에서 반영)
  ↓

engine
  PreparedDocumentGraph: 세 모듈의 아웃바운드 어댑터가 각자 읽기
```

### 금지 규칙 (불변)

| 규칙                                                              | 위반 시 발생하는 문제                  |
| ----------------------------------------------------------------- | -------------------------------------- |
| `goal.domain` / `goal.application` → `chat`, `agent` import 금지  | goal 도메인이 실행·선언 모듈에 오염됨  |
| `agent.domain` / `agent.application` → `chat`, `goal` import 금지 | 선언 모듈이 실행·조회 모듈에 결합됨    |
| `chat.domain` / `chat.application` → `goal`, `agent` import 금지  | 실행 모듈 도메인이 타 모듈 타입에 의존 |
| `chat.adapters` → `goal.index.ts`만 참조 가능 (ACL 어댑터에서만)  | goal 타입 변경이 chat 전체에 전파됨    |
| 어떤 모듈도 다른 모듈의 `adapters/` 디렉터리를 직접 import 금지   | 구현 세부사항이 노출됨                 |
| `engine.ts` 외부에서 adapter 직접 생성 금지                       | Composition Root 격리가 깨짐           |

### 모듈별 공개 진입점

```
features/agent-runtime/
  index.ts    ← 도메인 타입 + use case 팩토리 (SDK 미노출)
  engine.ts   ← Composition Root + createOpenAIWorkflowEngine() (SDK 포함)
  worker.ts   ← Worker Thread 진입점 + MessageChannel 핸들러

features/conversation/
  index.ts    ← 도메인 타입 + use case 팩토리 (SDK 미노출)
  engine.ts   ← engine adapter 공개 (createEngineChatProjection)
  openai.ts   ← Composition Root + createOpenAIInstructionProcessor()

features/goal/
  index.ts    ← 도메인 타입 + use case 팩토리 (engine 타입 미노출)
  engine.ts   ← Composition Root + createGoalWorkspace(), createMissionGoalsWorkspace()
```

---

## 6. 전체 데이터 흐름 파이프라인

Mission이 배포되고 AI 실행이 일어나 Goal이 완료되기까지의 전체 흐름이다.

```
[1] Mission 배포
  features/mission → engine AST (Mission → Goal → Workflow 노드 생성)

[2] 에이전트·워크플로우 선언 (배포 전/후 독립적)
  features/agent-runtime (런타임 A)
    DeclareWorkflow → WorkflowDeclaration → artifactsFor() → workflowScript
    DefineAgent     → AgentDefinition
  engine.ts: createOpenAIWorkflowEngine(declarations, agents, context)
    → compiled SDK runner (AgentDefinition → SDK Agent, WorkflowDeclaration → handoff)

[3] 채팅 채널 개설 + 지시 수신
  features/conversation
    OpenChatSession → Channel (concurrent 모드)
    ReceiveInstruction:
      WorkflowRegistry.findDefinition(workflowRef) ← goal ACL 어댑터
      Exchange + PlanExecution 생성
    → InstructionAccepted | InstructionForked

[4] AI 실행 (multi-agent)
  features/conversation
    InstructionProcessor.conductPlan()
      → compiled SDK runner (agent 모듈 제공) 실행
      → WorkflowStreamEvent 스트리밍:
          agent_started / text_delta / handoff_initiated
          approval_required → AdjustmentRequest 생성 필요
          workflow_completed → Exchange 완결

  features/agent-runtime (런타임 B, Worker Thread — 동시 진행)
    WorkflowObservation 수집 (SDK TracingProcessor)
    → Worker: { kind: 'record_observation', declarationId, observation }
    RecordWorkflowObservation → WorkflowQualityProfile 갱신
    → (최소 관찰 수 충족 시) ComputeQualityHeatmap 자동 트리거

[5] 조정 요청 (human-in-the-loop)
  engine/prompt → AdjustmentRequest 생성 → engine AST 기록
  features/conversation
    AdjustmentSurface 투영 → ExecutionEvent { coordination_requested }
    coordinationCardPosted → coordination-card 채널 삽입
  사용자 응답 →
  features/conversation
    SubmitAdjustment → AdjustmentResolver → engine ShareSession 기록
    ExecutionEvent { step_resumed } → 실행 재개

[6] Goal 상태 조회
  features/goal
    GoalWorkspaceReader.readGoalSeed() + readWorkflowExecution()
      → engine PreparedDocumentGraph 읽기
      → AdjustmentRequest.feedback: engine ShareSession에서 투영
    달성 상태 판정: resolveGoalStatus()
      → goalPlanned | goalExecuting | goalDecisionPending | goalFulfilled | goalRejected
    → GoalWorkspace { status, progress, executionHistory, pendingDecisions }

[7] 품질 진단 + 개선 순환 (Worker Thread)
  features/agent-runtime (런타임 B)
    ComputeQualityHeatmap: assessQuality() → QualitySignal[]
    HarnessSignalGateway: GOAL 게이트 신호 (goal.waiting_feedback_count 등)
    ProposeImprovement → ImprovementProposal
    AutoApplyImprovement → WorkflowDeclaration / AgentDefinition 수정
    → Worker → 메인 스레드: { kind: 'improvement_applied', target }
    → 다음 실행에 반영
```

---

## 7. 모듈 간 연결 지점

현재 설계에서 모듈들이 서로 닿는 지점과 각 연결의 방향·패턴이다.

### 연결 지점 지도

```
features/agent-runtime ─────────────────────────────────────────────────────┐
  WorkflowDeclaration (workflowScript)                               │
  AgentDefinition (instructions, skills, mcps)                       │
         │ [A] compiled runtime 제공                                 │
         ↓                                                           │
features/conversation                                                        │
  WorkflowRegistry ──── [B] goal ACL 어댑터                         │
  InstructionProcessor                                               │
  AdjustmentResolver ── [C] engine ShareSession 기록                 │
         │                                                           │
         │ [E] ACL 어댑터 (단방향)                                   │
         ↓                                                           │
features/goal                                                        │
  GoalWorkspaceReader ── [D] engine PreparedDocumentGraph 읽기       │
                                                                     │
features/agent-runtime ←─── [F] HarnessSignalGateway (GOAL 게이트 읽기) ───┘
```

### 연결 지점별 계약

**[A] InstructionProcessor ↔ agent compiled runtime**

```
계약: WorkflowRegistry.findRunner(workflowRef): CompiledWorkflowRunner
프로토콜: In-process (현재), 또는 Worker Thread postMessage (미래)
현재 상태: stub (@openai/agents 미설치)
```

**[B] WorkflowRegistry — chat이 workflow 정의를 조회**

```
chat 아웃바운드 포트: WorkflowRegistry.findDefinition(workflowId): WorkflowDefinition
ACL 어댑터 위치: chat/adapters/outbound/goal/create-goal-workflow-registry.ts
변환: GoalWorkflowExecution (goal 타입) → WorkflowDefinition (chat 내부 타입)
```

**[C] AdjustmentResolver — chat이 engine에 피드백 기록**

```
chat 아웃바운드 포트: AdjustmentResolver.resolve({ adjustmentId, response, responderId })
어댑터: createEngineAdjustmentResolver(recorder: EngineShareSessionRecorder)
현재 상태: 어댑터 구현됨, EngineShareSessionRecorder 구현체 주입 필요
```

**[D] GoalWorkspaceReader — goal이 engine을 읽음**

```
goal 아웃바운드 포트: GoalWorkspaceReader (readGoalSeed, readWorkflowExecution, readOrderedGoalIds)
어댑터: project-goal-workspace.ts (createDocumentHierarchyReader + prepared.doc.* 읽기)
현재 상태: 구현됨
```

**[E] chat → goal ACL 어댑터**

```
어댑터: chat/adapters/outbound/goal/create-goal-workflow-registry.ts
import 경로: goal/index.ts (GoalWorkflowExecution 타입)
변환: GoalWorkflowExecution → chat.WorkflowDefinition

필드 매핑 (D1 결정 반영):
  steps[].agent (agent ID)                  → WorkflowStep.agentKind
  steps[].promptTemplate?.purpose           → WorkflowStep.instructions
                                               (없으면 빈 문자열)
  steps[].pendingDecisions[].blocking 존재  → WorkflowStep.requiredApproval
  steps[] 순서                              → WorkflowStep.dependsOn
                                               (선행 step ID 배열로 파생)
  (없음)                                    → WorkflowStep.tools = []
                                               (prototype: SDK 연동 전)

현재 상태: D1 확정 — goal/index.ts 참조, ACL 어댑터 구현 필요
```

**[F] HarnessSignalGateway — agent가 GOAL 게이트 신호를 읽음**

```
agent 아웃바운드 포트: HarnessSignalGateway.fetchSignals({ modules, metricIds, since })
현재 상태: 포트 정의됨, 구현체 없음 (services/provenance 연동 필요)
```

---

## 8. 설계에서 고민해야 할 부분

### A. WorkflowRegistry의 데이터 원천 ✅ D1 결정 완료

chat이 AI 실행을 시작하기 전에 `WorkflowRegistry`에서 `WorkflowDefinition`을 조회한다. 이 정의에는 step별 agentKind, instructions, tools, requiredApproval, dependsOn이 포함된다.

```
[확정] goal module의 GoalWorkflowExecution 기반 ACL 어댑터 사용

선택 이유:
  - InstructionProcessor가 stub인 프로토타입 단계에서 완전한 실행 레시피 불필요
  - goal 모듈이 engine AST에서 step 구조와 agent ID를 이미 보유
  - agent 모듈과의 신규 의존 방향 추가 없이 기존 경로 활용 가능

[참고] 검토했던 선택지

선택지 1 — goal module (GoalWorkflowExecution 기반) ← 현재 선택
  ACL 어댑터가 goal 타입 → chat.WorkflowDefinition 변환
  gap: instructions, tools 필드 없음 → 프로토타입에서 빈 값으로 처리

선택지 2 — agent module (WorkflowDeclaration 기반)
  완전한 실행 레시피 제공 가능
  단점: chat → agent 신규 의존 방향 추가 필요

선택지 3 — 혼합 (goal 상태 + agent 레시피 조합)
  WorkflowRegistry가 두 원천을 조합
  복잡도 높음

미래 전환 검토 지점:
  [Phase 3, SDK 연동 시] WorkflowStep.instructions가 실제로 필요해지면
  선택지 2 또는 3으로 전환
  → ACL 어댑터만 교체 (chat domain/application 변경 없음)
```

---

### B. InstructionProcessor와 agent 컴파일 런타임의 연결

```
선택지 1 — WorkflowRegistry 확장
  WorkflowRegistry.findRunner(workflowId): CompiledWorkflowRunner 추가
  장점: chat은 WorkflowRegistry만 알면 됨
  단점: Registry 책임이 커짐

선택지 2 — InstructionProcessor 팩토리에 runner 주입
  createOpenAIInstructionProcessor(runnerProvider: WorkflowRunnerProvider)
  chat 아웃바운드 포트: WorkflowRunnerProvider 추가
  장점: 명확한 의존성 주입
```

---

### C. WorkflowObservation 수집 경로

```
선택지 1 — Worker Thread 내부에 SDK TracingProcessor 내장
  agent.worker.ts가 SDK runner에 TracingProcessor 등록
  chat이 runner 실행 완료 후 Worker에 완료 메시지 전송
  Worker가 자동으로 observation 수집

선택지 2 — InstructionProcessor가 Observer 주입받음
  createOpenAIInstructionProcessor(runner, observer?: WorkflowObserver)
  실행 완료 후 observer.onCompleted(observation) 호출
  chat 포트에 WorkflowObserver가 등장 (agent 개념 노출)
```

---

### D. AdjustmentRequest 이중 뷰 일관성 ✅ D4 접근 방식 결정

```
chat.AdjustmentSurface    — 지금 진행 중인 조정 (실행 흐름 내)
goal.AdjustmentRequest    — 조정의 전체 이력 (조회 모델)

불일치 윈도우: SubmitAdjustment → engine 기록 → 다음 goal projection 요청
```

**기능적 요구사항**

```
R1: 사용자 응답 후 다음 GetGoalWorkspace() 호출 시 반영되어야 한다
R2: blocking 조정이 해소되면 GoalAchievementStatus가 재계산되어야 한다
R3: engine AST는 외부에서 직접 변이되지 않아야 한다 (불변 원칙)
R4: 프로토타입 단계에서 추가 인프라 없이 동작해야 한다
```

**대안 비교**

```
대안 A — AST 직접 변이
  방식: prepared.doc.shareSessions.push(newSession)
  장점: 구현 즉시
  단점: R3 위반, 전역 변이, 멀티 세션 위험, 테스트 불가
  결론: ❌ 채택 불가

대안 B — 분리 SessionStore (In-Memory merge) ← 현재 선택
  방식: InMemoryShareSessionStore에 feedback 누적
        GoalWorkspaceReader가 engine AST + SessionStore를 merge
  장점: R3 보존, 추가 인프라 없음, 즉시 구현 가능
  단점: goal adapter가 두 데이터 원천을 알아야 함
  결론: ✅ 프로토타입 적합

대안 C — EventBus + 반응형 ProjectionStore
  방식: AdjustmentResolver → EventBus.publish(AdjustmentResolvedEvent)
        GoalProjectionUpdater(구독자) → ProjectionStore.invalidate(goalId)
        GetGoalWorkspace → store hit 또는 재계산
  장점: 느슨한 결합, NestJS EventBus로 자연스럽게 전환됨
  단점: in-process EventBus 구현 필요
  전환 조건: 번들러(Vite) 또는 Node.js 서버 도입 시
  결론: ✅ 중기 목표 (번들러 도입 후)

대안 D — CQRS ProjectionStore (완전한 읽기·쓰기 분리)
  방식: Command → CommandHandler → ProjectionStore 갱신
        Query → ProjectionStore 조회 (pre-computed)
  장점: 고성능, 명확한 읽기·쓰기 분리, 고민 D 자동 해결
  단점: 현재 스택에서 오버엔지니어링
  전환 조건: NestJS @Module + CQRS 도입 시 (섹션 11 참고)
  결론: ⚠️ 장기 검토
```

**현재 선택(대안 B) Pipeline**

```
                    Adjustment Feedback Pipeline
┌──────────────────────────────────────────────────────────────────┐
│                                                                  │
│  [1] 사용자 액션                                                  │
│      chat UI → submit_adjustment                                 │
│                      ↓                                           │
│  [2] Command 검증                                                 │
│      SubmitAdjustmentUseCase                                     │
│        AdjustmentResolver.resolve({ adjustmentId, response })    │
│                      ↓                                           │
│  [3] 기록 (EngineShareSessionRecorder 구현체)                    │
│      InMemoryShareSessionStore                                   │
│        shareSessions.set(adjustmentRequestId, {                  │
│          feedback: [...existing, newFeedback],                   │
│          resolvedAt: Date.now(),                                  │
│        })                                                        │
│                      ↓                                           │
│  [4] goal projection 다음 호출 시 merge                          │
│      GoalWorkspaceReader.readExecutionHistory(goalId)            │
│        [4a] engine AST → base AdjustmentRequest 목록            │
│        [4b] InMemoryShareSessionStore → feedback merge           │
│        [4c] status 재계산 (resolved 여부 반영)                   │
│                      ↓                                           │
│  [5] 달성 상태 판정                                               │
│      resolveGoalStatus(executionHistory)                         │
│        blocking 조정 모두 resolved → 'decision_pending' 해소    │
│        모든 step fulfilled → 'fulfilled'                         │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘

데이터 흐름:
  chat.SubmitAdjustment ──write──▶ InMemoryShareSessionStore
  goal.GetGoalWorkspace ──read───▶ engine AST + InMemoryShareSessionStore
                                   (merge at adapter layer)

경계:
  InMemoryShareSessionStore는 독립 싱글턴 (두 모듈이 같은 인스턴스 참조)
  goal adapter가 EngineShareSessionRecorder 포트 구현체를 DI로 받음
```

**대안 전환 경로**

```
현재 (대안 B)
  InMemoryShareSessionStore implements EngineShareSessionRecorder
  GoalWorkspaceReaderAdapter: engine AST + InMemoryStore merge

  ↓ 번들러 도입 후 → 대안 C
  InProcessEventBus 또는 BullQueue (서버)
  AdjustmentResolvedEvent → GoalProjectionStore.invalidate()
  EngineShareSessionRecorder 포트: 변경 없음
  goal domain/application: 변경 없음 — 어댑터만 교체

  ↓ NestJS 도입 후 → 대안 D (섹션 11 참고)
  NestJS EventBus + @EventsHandler(AdjustmentResolvedEvent)
  → GoalWorkspaceCache.invalidate(goalId)
```

---

### E. Repository 선택 분석

각 모듈의 Repository 구현체 선택 시 고려해야 하는 기능적 요구사항과 대안을 정리한다. 번들러·서버 도입 여부에 따라 전환 경로가 달라지므로, 현재 선택과 미래 전환 지점을 함께 기록한다.

**저장소 대안 비교**

| 대안                     | 영속성                 | 용량      | 구현 복잡도 | 쿼리 지원        | 전제 조건       |
| ------------------------ | ---------------------- | --------- | ----------- | ---------------- | --------------- |
| In-Memory                | 없음 (새로고침 초기화) | RAM       | 매우 낮음   | JS Map/Array     | 없음            |
| localStorage             | 브라우저 유지          | 5–10 MB   | 낮음        | key-value 직렬화 | 없음            |
| sessionStorage           | 탭 종료 시 소멸        | 5–10 MB   | 낮음        | key-value 직렬화 | 없음            |
| IndexedDB                | 브라우저 유지          | 50 MB+    | 중간        | 인덱스·트랜잭션  | 번들러(Vite 등) |
| SQLite (WASM)            | 브라우저 유지          | 제한 없음 | 높음        | 완전한 SQL       | 번들러          |
| 서버 DB (Prisma/TypeORM) | 영구                   | 제한 없음 | 높음        | 완전한 SQL       | Node.js 서버    |

**features/agent-runtime 모듈**

```
데이터                       성격           쓰기 빈도   읽기 빈도   현재 선택      전환 조건
──────────────────────────────────────────────────────────────────────────────────────────
AgentDefinition              설정 (수동)    낮음        중간        localStorage   서버 도입 시 DB
WorkflowDeclaration          설정 (수동)    낮음        중간        localStorage   서버 도입 시 DB
HarnessMetricConfig          설정 (수동)    매우 낮음   낮음        localStorage   서버 도입 시 DB
WorkflowQualityProfile       관찰 누적(자동) 높음       중간        In-Memory      세션 간 유지 필요 시 IndexedDB*
HarnessQualityDashboard      집계 뷰(자동)  중간        낮음        In-Memory      서버 도입 시 DB

*WorkflowQualityProfile: 슬라이딩 윈도우 20개 이내로 손실 허용
  번들러 도입 후 관찰을 세션 간 유지해야 한다면 IndexedDB로 전환
```

**features/conversation 모듈**

```
데이터         성격               쓰기 빈도   읽기 빈도   현재 선택      전환 조건
─────────────────────────────────────────────────────────────────────────────
Channel        세션 상태          낮음        높음        In-Memory      서버 도입 시 DB
Conversation   메시지 이력 누적   높음        높음        In-Memory      이력 보존 필요 시 localStorage*
Execution      실행 진행 상태     높음        높음        In-Memory      서버 도입 시 DB
Memory         AI 대화 맥락      중간        높음        In-Memory      서버 도입 시 DB
Thread         코멘트 스레드      낮음        낮음        In-Memory      서버 도입 시 DB

*Conversation: 이력 보존이 UX에 중요해지면 localStorage 전환
  단, 메시지 누적 시 5 MB 한계 도달 가능 — 서버 도입 전 임시 수단으로만 사용
```

**features/goal 모듈**

```
별도 Repository 불필요.
engine AST (PreparedDocumentGraph) + InMemoryShareSessionStore에서 읽기만 수행.
```

---

## 9. 기술적 요구사항

### 현재 미구현 항목과 의존 관계

```
[stub 상태]
  (1) InstructionProcessor 구현
      → @openai/agents 설치 필요
      → agent.createOpenAIWorkflowEngine() 연결 필요 (고민 B)
      → WorkflowObservation 수집 연결 (고민 C)

  (2) agent.createOpenAIWorkflowEngine()
      → @openai/agents 설치 필요
      → AgentDefinition → SDK Agent 변환
      → WorkflowDeclaration → SDK handoff 변환

  (3) EngineShareSessionRecorder 구현
      → engine ShareSession 기록 API 연결

  (4) HarnessSignalGateway 구현
      → services/provenance 파이프라인 연결

[설계만 됨, 구현 없음]
  (5) WorkflowRegistry ACL 어댑터 구현
      → D1 확정: goal.GoalWorkflowExecution 기반
      → chat/adapters/outbound/goal/create-goal-workflow-registry.ts 신규 작성
  (6) Worker Thread 환경 구성 (worker.ts + MessageChannel)
  (7) agent module In-Memory Repository 구현
  (8) chat module In-Memory Repository 구현
  (9) ImprovementProposal 자동 적용 사이클 (Worker Thread 내부)
```

### 구현 우선순위 (의존 순서)

```
Phase 1 — SDK 없이 완성 (도메인 + Application + Repository)
  ① goal: agent-workflow 흡수 + 협력 재설계 반영
  ② agent: In-Memory Repository 구현체
  ③ chat: In-Memory Repository 구현체
  ④ AdjustmentResolver + EngineShareSessionRecorder 구현

Phase 2 — 연결 지점 (SDK 독립적)
  ⑤ WorkflowRegistry ACL 어댑터 구현 (D1 완료 → goal.GoalWorkflowExecution 기반)
  ⑥ chat → goal 의존 방향 확정 + fitness 규칙 추가
  ⑦ Worker Thread 환경 구성 (agent.worker.ts)

Phase 3 — SDK 연동
  ⑧ @openai/agents 설치 + agent.createOpenAIWorkflowEngine()
  ⑨ InstructionProcessor 구현 (고민 B, C 해결 후)
  ⑩ WorkflowObservation 수집 경로 연결

Phase 4 — 품질 루프 (Worker Thread)
  ⑪ WorkflowQualityProfile 저장 + assessQuality() 경로
  ⑫ HarnessSignalGateway 구현
  ⑬ ProposeImprovement + AutoApplyImprovement (Worker 내부)
```

---

## 10. 단일 레포지토리 배치 전략

### 현재 구조와 경계

```
features/
  agent/       # 선언·설정·품질 (런타임 A: 브라우저, 런타임 B: Worker)
  chat/        # 채팅·실행·조정 (브라우저)
  goal/        # 상태 조회 (브라우저, 읽기 전용)
  mission/     # Mission 편집
  document/    # Document 조회
  fitness/     # 전체 fitness suite

artifacts/agents/engineering/references/  # architecture guidance
```

### fitness suite 확장 검사

```bash
# 모듈 간 금지 의존
grep -rn "from.*features/conversation\|from.*features/agent-runtime" features/goal/domain features/goal/application
grep -rn "from.*features/goal\|from.*features/conversation" features/agent-runtime/domain features/agent-runtime/application
grep -rn "from.*features/goal\|from.*features/agent-runtime" features/conversation/domain features/conversation/application

# ACL 어댑터 위치 확인 (chat → goal 참조는 adapters/outbound/goal/에서만)
grep -rn "from.*features/goal" features/conversation --include="*.ts" | grep -v "adapters/outbound/goal"

# Composition Root 격리 (engine.ts 외부에서 adapter 직접 생성 금지)
grep -rn "createEngine\|createOpenAI\|createInMemory" features/*/domain features/*/application --include="*.ts"

# Worker Thread 경계 (worker.ts 외부에서 Worker 직접 생성 금지)
grep -rn "new Worker" features/agent-runtime --include="*.ts" | grep -v "engine.ts\|worker.ts"
```

### 미결 결정 목록

| #   | 결정 사항                                                     | 관련 고민 | 상태                                                            |
| --- | ------------------------------------------------------------- | --------- | --------------------------------------------------------------- |
| D1  | WorkflowRegistry 데이터 원천                                  | A         | ✅ 완료 — goal.GoalWorkflowExecution 기반, ACL 어댑터 구현 필요 |
| D2  | InstructionProcessor ↔ agent compiled runtime 연결 방식       | B         | 미결 (Phase 3 전)                                               |
| D3  | WorkflowObservation 수집 경로 (Worker 내장 vs 주입 vs 이벤트) | C         | 미결 (Phase 3 전)                                               |
| D4  | AdjustmentRequest 이중 뷰 불일치 처리                         | D         | ✅ 접근 방식 선택 — 대안 B(분리 SessionStore), 전환 경로 확보   |
| D5  | Worker Thread와 메인 스레드 Repository 공유 방식              | —         | 미결 (Phase 2)                                                  |
| D6  | Repository 영속성 전환 시점 (In-Memory → localStorage → DB)   | E         | 열림 — 번들러·서버 도입 시 모듈별 전환 경로 섹션 8.E 참고       |

---

## 11. NestJS 도입 시 개선 방향

현재 설계의 헥사고날 아키텍처는 프레임워크에 독립적이다. NestJS를 서버 프레임워크로 도입하면 다음 영역에서 구체적인 개선 효과를 얻을 수 있다.

> **전제 조건:** NestJS는 Node.js 서버 환경이다. 현재 번들러 없는 브라우저 프로토타입에 바로 적용하기 어려우며, 번들러 도입(Vite/webpack) 또는 Node.js 서버 전환 결정이 선행되어야 한다.

---

### Composition Root → @Module + DI

현재 각 모듈의 `engine.ts`가 수동으로 수행하는 Composition Root 역할을 `@Module` 선언이 대체한다. 아웃바운드 어댑터 교체(In-Memory → DB, engine → API)가 `providers` 배열 한 줄 변경으로 끝난다.

```typescript
// 현재: engine.ts 수동 factory 조합
export const createGoalWorkspace = ({ prepared }) => {
  const reader  = createEngineGoalWorkspaceReader(prepared); // 직접 생성
  const useCase = createGetGoalWorkspaceUseCase(reader);     // 직접 주입
  return useCase.execute({...});
};

// NestJS: @Module 선언으로 대체
@Module({
  providers: [
    { provide: GoalWorkspaceReader, useClass: EngineGoalWorkspaceReader },
    GetGoalWorkspaceUseCase,
    GetMissionGoalsWorkspaceUseCase,
  ],
  exports: [GetGoalWorkspaceUseCase, GetMissionGoalsWorkspaceUseCase],
})
export class GoalModule {}

// agent 모듈
@Module({
  providers: [
    { provide: AgentDefinitionRepository,        useClass: PrismaAgentDefinitionRepository },
    { provide: WorkflowDeclarationRepository,    useClass: PrismaWorkflowDeclarationRepository },
    { provide: WorkflowQualityProfileRepository, useClass: PrismaWorkflowQualityProfileRepository },
    DeclareWorkflowHandler,
    DefineAgentHandler,
    RecordWorkflowObservationHandler,
    // ...
  ],
})
export class AgentModule {}

// chat 모듈
@Module({
  providers: [
    { provide: ChannelRepository,      useClass: InMemoryChannelRepository },
    { provide: InstructionProcessor,   useClass: OpenAIInstructionProcessor },
    { provide: WorkflowRegistry,       useClass: GoalWorkflowRegistry },   // ACL 어댑터
    { provide: AdjustmentResolver,     useClass: EngineAdjustmentResolver },
    ReceiveInstructionHandler,
    SubmitAdjustmentHandler,
    // ...
  ],
})
export class ChatModule {}
```

---

### CQRS 모듈 → Command/Query/Event 계약의 런타임 구현

섹션 2에서 정의한 각 모듈의 Command/Query/Event 계약이 NestJS CQRS 모듈로 구현된다.

```typescript
// ─── agent Command ─────────────────────────────────────────────────
@CommandHandler(DeclareWorkflowCommand)
class DeclareWorkflowHandler implements ICommandHandler<DeclareWorkflowCommand> {
  constructor(
    private readonly repo: WorkflowDeclarationRepository,
    private readonly eventBus: EventBus,
  ) {}

  async execute(cmd: DeclareWorkflowCommand) {
    const decl = flowDeclared(cmd.id, cmd.fromAgentId, ...); // 도메인 함수
    await this.repo.save(decl);
    this.eventBus.publish(
      new WorkflowDeclaredEvent(decl.id, decl.artifacts.workflowScript)
    );
  }
}

// ─── goal Query ────────────────────────────────────────────────────
@QueryHandler(GetGoalWorkspaceQuery)
class GetGoalWorkspaceQueryHandler implements IQueryHandler<GetGoalWorkspaceQuery> {
  constructor(private readonly reader: GoalWorkspaceReader) {}

  async execute(query: GetGoalWorkspaceQuery): Promise<GoalWorkspace> {
    const seed    = this.reader.readGoalSeed(query.goalId, query.missionId);
    const history = this.reader.readExecutionHistory(query.goalId);
    // 도메인 함수 — NestJS와 무관하게 동일한 판정 규칙 적용
    return assembleGoalWorkspace(seed, history);
  }
}

// ─── chat → goal 연결: AdjustmentResolved Event ────────────────────
// 고민 D(AdjustmentRequest 이중 뷰 불일치) 해결
// SubmitAdjustment 완료 후 EventBus가 goal workspace 캐시를 무효화한다
@EventsHandler(AdjustmentResolvedEvent)
class InvalidateGoalWorkspaceCacheHandler implements IEventHandler<AdjustmentResolvedEvent> {
  constructor(private readonly cache: GoalWorkspaceCache) {}

  handle(event: AdjustmentResolvedEvent): void {
    this.cache.invalidate(event.goalId);  // 다음 query 시 engine에서 재계산
  }
}

// ─── agent → chat 연결: WorkflowDeclared Event ─────────────────────
// WorkflowRegistry 캐시 갱신: goal ACL 어댑터에 최신 실행 정보 반영
@EventsHandler(WorkflowDeclaredEvent)
class SyncWorkflowRegistryHandler implements IEventHandler<WorkflowDeclaredEvent> {
  constructor(private readonly registry: WorkflowRegistryCache) {}

  handle(event: WorkflowDeclaredEvent): void {
    this.registry.invalidate(event.declarationId);
  }
}
```

CQRS EventBus가 고민 D를 해결하는 방식:

```
chat: SubmitAdjustment → AdjustmentResolver → engine 기록
                       → EventBus.publish(AdjustmentResolvedEvent)
                                ↓
goal: @EventsHandler(AdjustmentResolvedEvent)
      cache.invalidate(goalId)
                                ↓
      다음 GetGoalWorkspaceQuery → 재계산된 GoalWorkspace 반환
```

선택지 2(조정 제출 후 goal workspace 강제 재계산)가 도메인 코드 변경 없이 달성된다.

---

### Worker Thread 대안 → @nestjs/bull Queue

agent 모듈의 품질 향상 루프(Worker Thread 후보, 섹션 1 참고)를 Bull Queue로 대체한다.

```typescript
// 현재 고려: Worker Thread + postMessage
workerPort.postMessage({ kind: 'record_observation', declarationId, observation });

// NestJS @nestjs/bull: Queue로 대체
@Processor('quality-improvement')
class QualityImprovementProcessor {
  constructor(private readonly commandBus: CommandBus) {}

  @Process('record-observation')
  async handleObservation(job: Job<{ declarationId: string; observation: WorkflowObservation }>) {
    await this.commandBus.execute(
      new RecordWorkflowObservationCommand(job.data.declarationId, job.data.observation),
    );
  }

  @Process('compute-heatmap')
  async handleHeatmap(job: Job<{ declarationIds?: string[] }>) {
    await this.commandBus.execute(new ComputeQualityHeatmapCommand(job.data));
  }
}

// SDK 실행 완료 시 Queue에 작업 추가
@Injectable()
class ChatService {
  constructor(@InjectQueue('quality-improvement') private readonly queue: Queue) {}

  async onExecutionCompleted(declarationId: string, observation: WorkflowObservation) {
    await this.queue.add('record-observation', { declarationId, observation });
  }
}
```

Worker Thread 대비 장점:

- 서버 재시작 후에도 미처리 작업이 Redis에 유지된다
- 우선순위 설정, 재시도, 실패 이력 관리가 내장된다
- `@nestjs/schedule`로 정기 실행(ComputeQualityHeatmap)도 가능하다

---

### WebSocket Gateway → 실시간 채팅 + 실행 스트리밍

chat 모듈의 실시간 특성이 `@WebSocketGateway`와 자연스럽게 맞는다.

```typescript
@WebSocketGateway({ namespace: '/chat' })
class ChatGateway {
  constructor(private readonly commandBus: CommandBus) {}

  @SubscribeMessage('receive_instruction')
  async handleInstruction(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: ReceiveInstructionDto,
  ) {
    const outcome = await this.commandBus.execute(new ReceiveInstructionCommand(dto));
    // WorkflowStreamEvent를 소켓으로 스트리밍
    outcome.stream.subscribe(event => client.emit('execution_event', event));
    return outcome;
  }

  @SubscribeMessage('submit_adjustment')
  async handleAdjustment(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: SubmitAdjustmentDto,
  ) {
    await this.commandBus.execute(new SubmitAdjustmentCommand(dto));
    // EventBus가 AdjustmentResolvedEvent를 발행 → goal cache 무효화
    // 관련 클라이언트에게 goal workspace 재조회 알림
    client.broadcast.to(dto.goalId).emit('goal_workspace_changed', { goalId: dto.goalId });
  }
}
```

---

### Repository → TypeORM/Prisma 연동

현재 In-Memory로 계획된 Repository 구현이 NestJS 생태계와 연동된다. 포트 인터페이스(`AgentDefinitionRepository`, `WorkflowDeclarationRepository` 등)는 변경되지 않는다.

```typescript
// agent 모듈 — WorkflowDeclarationRepository
@Injectable()
class PrismaWorkflowDeclarationRepository implements WorkflowDeclarationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<WorkflowDeclaration> {
    const row = await this.prisma.workflowDeclaration.findUniqueOrThrow({ where: { id } });
    return deserialize(row); // DB row → 도메인 타입 (adapter 레이어에서 변환)
  }

  async save(decl: WorkflowDeclaration): Promise<void> {
    await this.prisma.workflowDeclaration.upsert({
      where: { id: decl.id },
      create: serialize(decl), // 도메인 타입 → DB row
      update: serialize(decl),
    });
  }
}
```

---

### 도메인 순수성 경계 (NestJS 불가 영역)

도메인 레이어는 NestJS와 완전히 무관해야 한다. 헥사고날 아키텍처 원칙의 핵심이며, NestJS를 도입해도 이 경계는 변경되지 않는다.

```typescript
// ✅ 도메인 함수: 순수 TypeScript — NestJS 도입 후에도 동일
const resolveGoalStatus = (
  executionHistory: GoalWorkflowExecution | undefined,
): GoalAchievementStatus => {
  if (!executionHistory) return 'planned';
  if (executionHistory.steps.some(s => s.status === 'rejected')) return 'rejected';
  if (executionHistory.pendingDecisions.some(r => isBlockingAdjustment(r))) return 'decision_pending';
  if (executionHistory.steps.every(s => s.status === 'fulfilled')) return 'fulfilled';
  if (executionHistory.steps.some(s => s.status === 'executing')) return 'executing';
  return 'planned';
};

// ❌ 도메인에 NestJS 데코레이터 — 도메인 순수성 위반
@Injectable()
class GoalAchievementPolicyService {     // framework 오염
  resolveStatus(history: GoalWorkflowExecution) { ... }
}
```

`@Injectable`, `@Module`, `@CommandHandler`, `@EventsHandler`는 `adapters/` 레이어와 Composition Root(`@Module`)에만 허용된다.

---

### 모듈별 NestJS 적용 범위 요약

| 영역                 | 현재                     | NestJS 도입 시                                      | 전제 조건       |
| -------------------- | ------------------------ | --------------------------------------------------- | --------------- |
| Composition Root     | 수동 `engine.ts` factory | `@Module` + `@Injectable`                           | 번들러(Vite 등) |
| Command/Query 계약   | TypeScript 인터페이스    | CQRS CommandBus / QueryBus                          | NestJS 서버     |
| Event 전파           | 없음 (설계만)            | EventBus (`WorkflowDeclared`, `AdjustmentResolved`) | NestJS 서버     |
| 품질 향상 루프       | Worker Thread (계획)     | `@nestjs/bull` Queue                                | Redis + 서버    |
| 실시간 채팅          | 브라우저 in-process      | `@WebSocketGateway`                                 | NestJS 서버     |
| Repository           | In-Memory (계획)         | TypeORM / Prisma                                    | DB + 서버       |
| `domain/` 레이어     | 순수 TypeScript          | **변경 없음**                                       | —               |
| `application/ports/` | TypeScript 인터페이스    | **변경 없음**                                       | —               |
