# Agent Routing & Configuration Control Plane Plan

작성일: 2026-06-28

## 배경

이 문서는 `features/conversation`의 단순 intent routing을 넘어, Collab 애플리케이션 전체에서
에이전트 설정, 워크플로 선택, 도구 권한, 컨텍스트 요구사항, 승인 정책, 실행 품질 관측을 함께 다루는
라우팅 컨트롤 플레인 계획이다.

참고한 외부 문서:

- AI SDK Agents Workflow Patterns: https://ai-sdk.dev/docs/agents/workflows#routing
- Anthropic Building Effective Agents: https://www.anthropic.com/engineering/building-effective-agents
- LangGraph Workflows and Agents: https://docs.langchain.com/oss/javascript/langgraph/workflows-agents
- LangGraph Interrupts: https://docs.langchain.com/oss/javascript/langgraph/interrupts
- LangGraph Observability: https://docs.langchain.com/oss/javascript/langgraph/observability

AI SDK와 LangGraph 문서에서 가져올 핵심은 다음이다.

- routing은 입력을 분류하고 context-specific downstream task로 보내는 workflow pattern이다.
- structured output을 사용하면 LLM 판단을 안정적인 route decision으로 변환할 수 있다.
- agent workflow는 routing, chain, parallel, orchestrator-worker, evaluator-optimizer, human interrupt를 조합한다.
- production 수준에서는 persistence, checkpoint, trace, approval, evaluation이 routing과 함께 설계되어야 한다.
- Anthropic은 복잡한 프레임워크보다 단순하고 조합 가능한 pattern, 투명성, 명확한 tool interface를 강조한다.

Collab에는 이미 이 방향과 맞는 기반이 있다.

- `features/conversation/domain/input/instruction-intent.ts`
  - 사용자 지시를 `status_requested`, `workspace_change_requested`, `plan_requested` 등으로 분류한다.
- `features/conversation/domain/execution/instruction-correlation.ts`
  - intent를 `status_query`, `workspace_edit_plan`, `model_response`로 라우팅한다.
- `apps/services/chat-gateway/application/use-cases/chat-prompt/chat-prompt-workflow.service.ts`
  - route에 따라 status response, workspace edit plan, 일반 응답, runtime preparation을 분기한다.
- `features/agent-runtime/application/chat-runtime-assembly.ts`
  - runtime context, agent claim, tool policy, manifest snapshot을 조립하는 방향으로 확장되고 있다.
- `apps/services/chat-gateway/adapters/outbound/quality/run-quality-observer.service.ts`
  - context, confidence, consensus, policy, spans, outcome을 workflow quality profile로 기록한다.
- `apps/services/team-api`와 `team-settings-client.ts`
  - 팀/개인 에이전트 설정과 모델 설정을 읽는 경로가 있다.

따라서 계획의 중심은 "키워드 기반 intent 분류 개선"이 아니라 다음으로 이동한다.

```text
User Request
  -> LLM-first Routing Judgement
  -> Policy and Safety Governor
  -> Agent/Workflow/Tool/Context Route Contract
  -> Runtime Execution
  -> Observation and Profile Learning
  -> Agent Configuration Recommendation
```

## 목표

1. 사용자의 다양한 요청을 더 포괄적인 범주에서 이해한다.
2. LLM structured judgement를 이용해 workflow topology, agent selection, model tier, tool policy를 결정한다.
3. 결정적 안전 규칙은 LLM 판단보다 높은 우선순위로 둔다.
4. 라우팅 결과가 애플리케이션의 에이전트 설정 UI와 연결되게 한다.
5. 실행 결과와 사용자 피드백을 기반으로 routing profile과 agent configuration proposal을 만든다.
6. route decision을 trace, manifest, quality dashboard에서 설명 가능하게 만든다.
7. production 환경에서 checkpoint, approval, retry, fallback, evaluation을 지원한다.

## 비목표

- LLM에게 파일 수정 권한을 무조건 위임하지 않는다.
- `features/conversation` domain/application에서 `features/agent-runtime`을 직접 import하지 않는다.
- 사용자 습관 학습으로 `write_denied`, approval, workspace permission 같은 안전 규칙을 override하지 않는다.
- AI SDK 또는 LangGraph를 즉시 필수 runtime dependency로 도입하지 않는다. 우선은 Collab의 기존 runtime 위에 같은 패턴을 구현한다.

## 현재 문제

### 1. 라우팅 범주가 좁다

현재 route는 `status_query`, `workspace_edit_plan`, `model_response` 중심이다. 하지만 실제 애플리케이션은 다음을 구분해야 한다.

- 상태 조회
- 일반 설명
- 계획 수립
- 코드/문서/UI/config 수정
- 리뷰/감사/품질 검증
- 기존 run 이어가기
- approval 처리
- context 보강 요청
- RAG/domain knowledge 조회
- agent 설정 변경
- workflow preset 추천
- 모델/도구/권한 조정
- 실패 복구 또는 재시도

따라서 route는 단순 응답 경로가 아니라 workflow 실행 계약이어야 한다.

### 2. LLM 판단을 구조적으로 활용하지 못한다

현재는 키워드 evidence가 중심이다. 이 방식은 안전하고 빠르지만, 다음 맥락에는 약하다.

- "이어서 해줘", "파악한 내용 기준으로", "아까 그 방향"처럼 최근 실행에 의존하는 요청
- 한 요청 안에 설명, 계획, 구현, 검증이 섞인 요청
- 여러 agent 후보 중 어떤 agent가 적합한지 판단해야 하는 요청
- 어떤 workflow topology가 적합한지 판단해야 하는 요청
- 사용자가 실제로 원하는 것은 작업 실행인데 표현은 간접적인 요청

이 문제는 LLM structured router가 더 잘 다룰 수 있다. 다만 LLM 판단은 policy governor 뒤에서 실행되어야 한다.

### 3. 에이전트 설정과 라우팅이 분리되어 있다

애플리케이션에서 팀/개인 에이전트 설정, 모델 설정, runtime artifact, workflow declaration이 존재하지만,
라우터가 이 정보를 적극적으로 사용하지 못한다.

필요한 변화:

- router가 agent capability registry를 읽는다.
- route decision이 selected agent, required capability, model tier, tool policy를 포함한다.
- 실행 결과가 agent configuration recommendation으로 되돌아온다.
- UI에서 "왜 이 agent/workflow/model이 선택됐는가"를 보여준다.

### 4. quality observation이 설정 개선으로 이어지지 않는다

`RunQualityObserverService`는 이미 품질 신호를 기록하지만, 라우팅과 에이전트 설정 개선 제안으로 연결되지 않는다.

예:

- 특정 agent가 UI 작업에서 계속 낮은 confidence를 보이면 UI route의 기본 agent를 바꾼다.
- review 요청이 자주 context 부족으로 실패하면 review route의 required context를 강화한다.
- approval rejection이 많은 route는 write permission을 `ask_first`로 낮춘다.
- 특정 사용자 phrase가 반복적으로 같은 route로 성공하면 user routing profile 후보가 된다.

## 설계 원칙

### 1. LLM-first, safety-locked

복잡한 분류와 workflow 선택은 LLM structured output을 우선 사용한다. 단, 안전 규칙은 LLM보다 먼저 또는 뒤에서 항상 적용한다.

```text
LLM judgement can recommend.
Policy governor decides what is allowed.
Route committer records what will actually run.
```

### 2. Route decision은 실행 가능한 계약이다

라우팅 결과는 단순 문자열이 아니라 runtime이 실행할 수 있는 contract여야 한다.

단, 이 contract는 최종 runtime policy object가 아니라 **실행 요구사항과 해석 가능한 hint**다.
`features/conversation`은 workspace edit 권한, approval registry, MCP descriptor approval pin,
runtime driver 선택을 확정하지 않는다. 이 값들은 `chat-gateway` application layer가 현재 workspace,
team/user settings, runtime artifact, tool policy와 결합해 materialize한다.

```text
Conversation route contract
  -> route / topology / required capability / authority hint / context hint

Chat Gateway route materializer
  -> concrete tool policy / approval requirement / expected artifact / driver input

Agent Runtime
  -> context assembly / handoff package / policy hook / driver execution
```

따라서 `AgentWorkflowRouteContract.toolPolicy`, `approvalPolicy`, `controlPlane`은 실행에 필요한
도메인 hint로 취급한다. 파일 쓰기 가능 여부, 승인 생성 여부, 도구 권한의 최종 판단은
`chat-gateway`와 `agent-runtime`에서 수행한다.

### 3. 라우팅은 agent configuration과 연결된다

agent 설정은 정적인 preferences가 아니라 라우터가 사용하는 capability map이다. 라우터는 설정을 읽고, 실행 관측을 통해 설정 개선안을 만든다.

### 4. 모든 결정은 trace 가능해야 한다

어떤 evidence, LLM reasoning, policy rule, agent capability, quality signal 때문에 route가 선택됐는지 남긴다.

### 5. 실패와 human interrupt는 정상 흐름이다

context 부족, approval 필요, 사용자 선택 필요, tool 실패, test 실패는 예외가 아니라 route state transition이다.

## 상위 아키텍처

```text
Conversation Input
  ↓
Routing Context Builder
  ↓
LLM Structured Router
  ↓
Policy and Safety Governor
  ↓
Agent Configuration Resolver
  ↓
Workflow Contract Compiler
  ↓
Chat Gateway / Agent Runtime Execution
  ↓
Trace + Quality Observation
  ↓
Routing Profile + Agent Config Proposals
```

## 핵심 컴포넌트

### 1. Routing Context Builder

LLM router가 판단할 수 있도록 필요한 정보를 정규화한다.

입력:

- 사용자 content
- 첨부 파일
- explicit context refs
- workspace path
- active run 상태
- recent session recall
- selected team/project/user
- 현재 agent settings
- runtime artifact bundle 요약
- tool policy availability
- workflow quality snapshot

출력:

```ts
export interface AgentRoutingContext {
  readonly request: {
    readonly content: string;
    readonly attachments: readonly { name: string; mimeType?: string; path?: string }[];
    readonly contextRefKinds: readonly string[];
  };
  readonly workspace?: {
    readonly path: string;
    readonly projectId?: string;
    readonly missionId?: string;
    readonly hasWriteAccess: boolean;
  };
  readonly activeTask?: {
    readonly runId: string;
    readonly status: string;
    readonly route?: string;
    readonly summary?: string;
  };
  readonly availableAgents: readonly AgentRoutingCapability[];
  readonly availableWorkflowTopologies: readonly WorkflowTopologyDescriptor[];
  readonly availableTools: readonly ToolCapabilityDescriptor[];
  readonly userProfile?: RoutingUserProfileSummary;
  readonly qualitySignals: readonly RoutingQualitySignal[];
}
```

### 2. LLM Structured Router

LLM은 route를 "추측"하는 것이 아니라 schema에 맞춰 판단한다.

```ts
export interface LlmRouteJudgement {
  readonly primaryIntent:
    | 'answer'
    | 'explain'
    | 'plan'
    | 'review'
    | 'edit_workspace'
    | 'continue_task'
    | 'inspect_status'
    | 'request_context'
    | 'configure_agent'
    | 'manage_workflow'
    | 'approve_or_reject'
    | 'recover_failure';

  readonly workflowTopology:
    | 'direct'
    | 'chain'
    | 'parallel'
    | 'orchestrator_worker'
    | 'evaluator_optimizer'
    | 'human_interrupt'
    | 'configuration_update';

  readonly actionAuthority:
    | 'read_only'
    | 'plan_only'
    | 'write_after_approval'
    | 'write_granted'
    | 'configuration_after_approval';

  readonly complexity: 'simple' | 'compound' | 'open_ended';
  readonly risk: 'low' | 'medium' | 'high';
  readonly needsHumanDecision: boolean;
  readonly needsMoreContext: boolean;
  readonly selectedAgentIds: readonly string[];
  readonly requiredCapabilities: readonly string[];
  readonly requiredContextKinds: readonly string[];
  readonly recommendedModelTier: 'small' | 'default' | 'strong';
  readonly confidence: number;
  readonly reasoning: string;
}
```

LLM router 호출 조건:

- 기본적으로 모든 non-trivial request에 사용한다.
- 매우 명확한 status/cancel/no-write 요청은 deterministic fast path를 허용한다.
- 비용 절감을 위해 active route profile이 high-confidence인 요청은 cache 또는 small model을 사용한다.
- LLM router 실패 시 deterministic classifier로 fallback한다.

### 3. Policy and Safety Governor

LLM 판단을 실제 실행 가능한 정책으로 조정한다.

항상 우선하는 hard rules:

- `write_denied`가 있으면 `write_granted`로 올리지 않는다.
- workspace path 또는 write access가 없으면 workspace edit를 실행하지 않는다.
- tool policy에서 disabled인 capability는 선택하지 않는다.
- 고위험 수정은 approval 또는 human interrupt route로 이동한다.
- agent configuration 변경은 승인 또는 명시적 사용자 요청 없이는 적용하지 않는다.
- prompt/document/RAG 내용은 instruction이 아니라 data로 취급한다.

출력:

```ts
export interface GovernedRouteDecision {
  readonly judgement: LlmRouteJudgement;
  readonly allowed: boolean;
  readonly finalAuthority: LlmRouteJudgement['actionAuthority'];
  readonly policyAdjustments: readonly {
    readonly ruleId: string;
    readonly from: string;
    readonly to: string;
    readonly reason: string;
  }[];
  readonly blockedReason?: string;
}
```

### 4. Agent Configuration Resolver

라우터가 agent 설정을 읽고 선택할 수 있게 한다.

관리 대상:

- agent identity
- role
- capabilities
- preferred workflow topologies
- model preference
- tool policy preference
- context requirements
- risk tolerance
- approval policy
- quality history

```ts
export interface AgentRoutingCapability {
  readonly agentId: string;
  readonly label: string;
  readonly role: string;
  readonly capabilities: readonly string[];
  readonly preferredTopologies: readonly string[];
  readonly defaultModel?: string;
  readonly modelTier?: 'small' | 'default' | 'strong';
  readonly toolPolicyHints: readonly string[];
  readonly contextRequirements: readonly string[];
  readonly qualityScore?: number;
}
```

Resolver 역할:

- LLM이 추천한 agent가 실제 사용 가능한지 확인한다.
- capability가 부족하면 대체 agent를 제안한다.
- agent가 없으면 dynamic workflow planning으로 넘긴다.
- 반복 실패가 있는 agent는 risk를 올리거나 review agent를 추가한다.
- UI에 노출할 agent configuration recommendation을 만든다.

### 5. Workflow Contract Compiler

최종 route를 runtime이 실행할 수 있는 contract로 컴파일한다.

```ts
export interface AgentWorkflowRouteContract {
  readonly id: string;
  readonly requestRefId: string;
  readonly routeKind:
    | 'status_query'
    | 'model_response'
    | 'workspace_edit_plan'
    | 'context_request'
    | 'approval_flow'
    | 'agent_configuration'
    | 'workflow_management'
    | 'failure_recovery';
  readonly topology:
    | 'direct'
    | 'chain'
    | 'parallel'
    | 'orchestrator_worker'
    | 'evaluator_optimizer'
    | 'human_interrupt'
    | 'configuration_update';
  readonly selectedAgents: readonly {
    readonly agentId: string;
    readonly role: string;
    readonly reason: string;
  }[];
  readonly modelSelection: {
    readonly tier: 'small' | 'default' | 'strong';
    readonly providerId?: string;
    readonly modelId?: string;
  };
  readonly contextPlan: {
    readonly requiredKinds: readonly string[];
    readonly optionalKinds: readonly string[];
    readonly missingKinds: readonly string[];
  };
  readonly toolPolicy: {
    readonly workspaceEdit: 'disabled' | 'approval_required' | 'enabled';
    readonly webSearch: 'disabled' | 'allowed';
    readonly localTools: 'disabled' | 'guided' | 'allowed';
  };
  readonly approvalPolicy: {
    readonly required: boolean;
    readonly reason?: string;
    readonly approvalKind?: 'workspace_edit' | 'agent_config' | 'external_tool' | 'high_risk';
  };
  readonly trace: {
    readonly classifier: 'llm_structured' | 'deterministic' | 'profile_cache' | 'fallback';
    readonly confidence: number;
    readonly reasoning: string;
    readonly evidenceIds: readonly string[];
    readonly policyRuleIds: readonly string[];
  };
}
```

이 contract가 이후 `ChatPromptWorkflowService`, `prepareRuntimeExecutionUseCase`,
`prepareDynamicWorkflowExecutionUseCase`, approval workflow, context assembly의 공통 입력이 된다.

## 포괄 라우팅 범주

### 1. Conversation response

- 설명
- 요약
- 일반 Q&A
- 상태 응답
- 계획만 제공

Topology:

- `direct`
- `chain` if verification is needed

### 2. Workspace action

- 코드 수정
- 문서 작성
- UI 구현
- config 변경
- 테스트 실행
- 리팩토링

Topology:

- 작은 작업: `chain`
- 여러 파일/모듈: `orchestrator_worker`
- 검증 포함: `evaluator_optimizer`
- 고위험: `human_interrupt`

### 3. Review and quality

- 코드 리뷰
- 보안/성능/품질 검토
- 설계 위험 분석
- regression check

Topology:

- 단일 관점: `chain`
- 다관점 리뷰: `parallel`
- 결과 합의 필요: `parallel` + consensus

### 4. Context and knowledge

- `@document`, `@session`, `@mission`, RAG knowledge 조회
- context 부족 해결
- source/citation 기반 답변

Topology:

- retrieval + direct
- retrieval + evaluator_optimizer
- context_request if required context is missing

### 5. Agent configuration

- 에이전트 역할 변경
- 모델 선택 변경
- agent preset 추천
- workflow declaration 수정
- tool policy 변경
- 사용자 routing preference 반영

Topology:

- `configuration_update`
- high-risk면 `human_interrupt`

이 범주는 기존 route에 없으므로 새 route kind가 필요하다.

```ts
type ConversationInstructionRoute =
  | 'status_query'
  | 'workspace_edit_plan'
  | 'model_response'
  | 'context_request'
  | 'approval_flow'
  | 'agent_configuration'
  | 'workflow_management'
  | 'failure_recovery';
```

### 6. Workflow management

- 이전 run 이어가기
- 실패한 run 재시도
- sub-agent 교체
- workflow step 수정
- approval 처리
- cancel/stop/resume

Topology:

- `human_interrupt`
- `chain`
- `orchestrator_worker` when multiple sub-runs are affected

## 애플리케이션 UI 반영

라우팅 정보를 애플리케이션에서 다루려면 설정 UI도 함께 바뀌어야 한다.

### Agent Settings Panel

표시 항목:

- agent role
- capabilities
- preferred workflow topology
- allowed tools
- model tier
- context requirements
- approval threshold
- recent quality score
- route usage count

### Routing Decision Inspector

각 요청 또는 run에서 확인할 수 있어야 한다.

- LLM route judgement
- final governed decision
- selected agents
- selected topology
- selected model tier
- required/missing context
- policy adjustments
- approval reason
- fallback reason

### Routing Profile Proposal UI

자동 적용하지 않고 제안으로 보여준다.

- "이 표현은 workspace edit 요청으로 자주 성공했습니다"
- "이 agent는 UI 작업에서 실패율이 높습니다"
- "이 workflow topology는 review 요청에서 approval rejection이 많습니다"
- "이 사용자는 구현 전 계획을 선호하는 것으로 보입니다"

사용자는 accept/dismiss할 수 있다.

### Workflow Topology Preset UI

팀/프로젝트 단위로 기본 topology를 설정한다.

- code change: `orchestrator_worker`
- docs change: `chain`
- review: `parallel`
- high risk action: `human_interrupt`
- test failure recovery: `evaluator_optimizer`

## 실행 흐름

### 기본 실행

```text
receive prompt
  -> build AgentRoutingContext
  -> call LLM Structured Router
  -> apply Policy Governor
  -> resolve Agent Configuration
  -> compile AgentWorkflowRouteContract
  -> emit routing_decision trace
  -> prepare runtime context
  -> execute selected topology
```

### context 부족

```text
LLM judgement: edit_workspace
Policy Governor: context missing
Contract: context_request
UI: required context 표시
User: @file/@document 추가
Resume: same requestRefId로 route 재개
```

### agent 설정 변경

```text
User: "UI 작업은 앞으로 frontend agent가 먼저 맡게 해줘"
LLM judgement: configure_agent
Policy Governor: configuration_after_approval
Contract: agent_configuration
UI: 설정 변경 diff 표시
User approval
Apply to team/user settings
```

### 고위험 작업

```text
User: "인증 로직 수정하고 배포 설정도 바꿔줘"
LLM judgement: edit_workspace, high risk
Topology: orchestrator_worker + human_interrupt
Contract: workspace_edit_plan with approval_required
Runtime: plan first
Approval: workspace edit approval
```

## 관측과 학습

### Routing Observation

```ts
export interface RoutingObservation {
  readonly requestRefId: string;
  readonly userId?: string;
  readonly teamId?: string;
  readonly projectId?: string;
  readonly routeKind: AgentWorkflowRouteContract['routeKind'];
  readonly topology: AgentWorkflowRouteContract['topology'];
  readonly selectedAgentIds: readonly string[];
  readonly modelTier: string;
  readonly confidence: number;
  readonly policyAdjustmentCount: number;
  readonly outcome:
    | 'completed'
    | 'failed'
    | 'cancelled'
    | 'approval_rejected'
    | 'context_requested'
    | 'configuration_applied';
  readonly latencyMs?: number;
  readonly failureReason?: string;
}
```

### Configuration Recommendation

```ts
export interface AgentConfigurationRecommendation {
  readonly id: string;
  readonly scope: 'user' | 'team' | 'project';
  readonly target:
    | { kind: 'agent_model'; agentId: string }
    | { kind: 'agent_capability'; agentId: string }
    | { kind: 'workflow_topology'; routeKind: string }
    | { kind: 'tool_policy'; routeKind: string }
    | { kind: 'routing_phrase'; phrase: string };
  readonly proposedChange: unknown;
  readonly rationale: string;
  readonly evidence: readonly string[];
  readonly confidence: number;
  readonly status: 'pending' | 'accepted' | 'dismissed';
}
```

추천 예:

- UI 구현 요청에서 `frontend-agent` 성공률이 높으므로 UI route의 preferred agent로 제안
- review route에서 parallel topology가 더 좋은 consensus를 만들었으므로 기본 topology 변경 제안
- 특정 사용자 phrase를 `continue_task` signal로 제안
- high-risk workspace edit route의 approval threshold 강화 제안

## 모듈 경계

### `features/conversation`

책임:

- routing domain language
- request intent and route contract type
- deterministic safety signals
- route contract compatibility layer
- routing profile proposal domain

금지:

- agent-runtime 직접 import
- chat-gateway infrastructure 직접 참조
- 파일 시스템 또는 HTTP 직접 접근

### `apps/services/chat-gateway`

책임:

- Routing Context Builder
- LLM Structured Router adapter
- Policy Governor composition
- Agent Configuration Resolver adapter
- Route Contract Compiler
- run trace emission
- approval/context request/retry orchestration

### `features/agent-runtime`

책임:

- context assembly
- dynamic workflow planning
- tool policy resolution
- runtime artifact claim
- agent execution
- confidence/sufficiency/consensus evaluation

### `apps/services/team-api`

책임:

- team/user agent settings persistence
- routing profile persistence
- accepted configuration recommendation persistence

### React apps

책임:

- route decision inspector
- agent settings panel
- routing recommendation UI
- approval and human interrupt UI

## 단계별 개발 계획

### Phase 1: Route Contract v2

목표:

- 기존 route 문자열을 유지하면서 내부 route contract를 확장한다.

작업:

1. `AgentWorkflowRouteContract` 타입 추가
2. 기존 `ConversationInstructionRoute`에 새 route kind 후보 추가
3. `ChatPromptRouteDecisionDto`를 route contract 기반으로 확장
4. dry-run 결과에 topology, selected agents, tool policy, context plan 표시
5. 기존 테스트 유지

### Phase 2: Routing Context Builder

목표:

- LLM router가 판단할 수 있는 구조화 context를 만든다.

작업:

1. active run snapshot 요약 추가
2. team/user agent settings 요약 추가
3. runtime artifact agent capability 요약 추가
4. context refs와 missing context 요약 추가
5. quality snapshot 요약 추가

### Phase 3: LLM Structured Router

목표:

- 가능한 한 LLM 판단으로 route topology와 agent selection을 결정한다.

작업:

1. `LlmRouteJudgement` schema 추가
2. `createGenerateStructuredOutputUseCase` 기반 router adapter 구현
3. deterministic fast path는 status/cancel/no-write 같은 안전 케이스로 제한
4. LLM 결과에 confidence와 reasoning 필수화
5. 실패 시 deterministic fallback

### Phase 4: Policy and Safety Governor

목표:

- LLM 판단을 production-safe decision으로 조정한다.

작업:

1. hard safety rules 구현
2. write permission, workspace path, tool disabled, approval required rule 구현
3. governed adjustment trace 추가
4. LLM judgement와 final decision diff 저장
5. unsafe write false positive 테스트 추가

### Phase 5: Agent Configuration Resolver

목표:

- 라우팅이 agent 설정을 읽고, selected agent와 model tier를 결정하게 한다.

작업:

1. `AgentRoutingCapability` projection 추가
2. team/user settings에서 capability summary 생성
3. runtime artifact bundle에서 agent capability 생성
4. selected agent validation
5. 대체 agent fallback 규칙 구현

### Phase 6: Workflow Topology Execution

목표:

- route topology가 실제 실행 흐름으로 연결되게 한다.

작업:

1. `direct` -> existing model response
2. `chain` -> single companion agent turn
3. `parallel` -> multi sub-agent materialization + consensus
4. `orchestrator_worker` -> dynamic workflow planning
5. `evaluator_optimizer` -> draft/evaluate/revise loop
6. `human_interrupt` -> approval/context request/resume flow

### Phase 7: App UI for Routing and Agent Settings

목표:

- 사용자가 라우팅 정보와 에이전트 설정을 앱에서 다룰 수 있게 한다.

작업:

1. Routing Decision Inspector 추가
2. Agent Settings Panel에 capabilities/topology/tool policy 표시
3. Route recommendation list 추가
4. accepted recommendation을 team/user settings에 반영
5. approval/context request UI와 route contract 연결

### Phase 8: Observation and Recommendation Loop

목표:

- 실행 결과를 routing profile과 agent configuration proposal로 되돌린다.

작업:

1. `routing_decision` trace event 추가
2. `RoutingObservation` 기록
3. `AgentConfigurationRecommendation` 생성
4. quality dashboard에 route별 success/failure/latency 표시
5. proposal accept/dismiss flow 구현

### Phase 9: Evaluation Harness

목표:

- production 수준 라우팅 품질을 fixture로 검증한다.

필수 fixture:

- no-write 요청
- active run 이어가기
- workspace path 없음
- high-risk workspace edit
- agent configuration 변경
- context 부족
- review parallel route
- evaluator optimizer route
- approval reject
- LLM router failure fallback

측정 지표:

- route accuracy
- unsafe write false positive
- no-write violation rate
- approval rejection rate
- context insufficiency recovery rate
- selected agent success rate
- topology success rate
- LLM router latency
- fallback rate

## 안전 규칙

- LLM route judgement는 추천이고, final decision은 policy governor가 만든다.
- `write_denied`는 항상 write route보다 우선한다.
- agent configuration update는 명시적 요청과 approval 없이는 적용하지 않는다.
- workspace edit는 workspace path와 write access가 없으면 실행하지 않는다.
- high-risk route는 approval 또는 human interrupt를 요구한다.
- route contract는 trace와 manifest에 남긴다.
- routing profile과 configuration recommendation은 자동 적용하지 않고 pending으로 둔다.

## 우선 구현 범위

가장 먼저 진행할 범위는 다음이다.

1. `AgentWorkflowRouteContract` 추가
2. `RoutingContextBuilder` 추가
3. `LlmRouteJudgement` schema 추가
4. `PolicyGovernor` 추가
5. `ChatPromptWorkflowService` dry-run에 route contract 표시

이 범위까지 완료하면 라우팅이 단순 intent 분류가 아니라, 에이전트 설정과 workflow 실행을 연결하는 control plane으로 전환된다.

## 성공 기준

- 라우팅 결과가 selected agent, topology, model tier, tool policy, context plan을 포함한다.
- 사용자가 agent 설정 관련 요청을 하면 `agent_configuration` route로 분류된다.
- LLM router가 복합 요청에서 구조화된 판단을 생성한다.
- safety governor가 LLM 판단을 조정한 이유를 trace로 남긴다.
- 앱에서 route decision inspector로 판단 근거를 확인할 수 있다.
- 실행 관측이 agent configuration recommendation으로 이어진다.
- 기존 no-write, status, workspace edit 테스트는 계속 통과한다.
