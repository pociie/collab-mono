# Runtime Execution Driver Refactor Plan

작성일: 2026-06-29

## 배경

현재 `features/agent-runtime`에는 다음 실행 방식이 공존한다.

- CLI 기반 실행
  - `CliWorkflowAIClient`
  - Codex CLI, Claude CLI, Ollama CLI
- SDK 기반 workflow adapter
  - `adapters/outbound/framework/openai-agents`
  - `adapters/outbound/framework/strands`

하지만 `chat-gateway`의 실제 채팅 실행 경로는 아직 `WorkflowAIClient` 중심이다. 이 포트는
`generateText`, `streamText`, `generateStructured`처럼 모델 호출을 추상화하는 데에는 적합하지만,
Collab이 지금까지 개발한 context engineering, handoff, continuation, runtime policy hook, MCP governance,
dynamic workflow, observer trace를 **동일한 기능 계약으로 여러 실행 표면에서 수행**하기에는 부족하다.

따라서 이 계획의 목표는 CLI, OpenAI Agents SDK, Strands Agents SDK 실행을 모두 같은 도메인 포트 뒤로 숨기고,
NestJS DI를 통해 실행 표면을 선택하는 구조로 전면 리팩토링하는 것이다.

## 참조

- `resources/plan/context/context-runtime-workflow-tools-plan.md`
- `resources/plan/handoff/context-aware-handoff-continuation-plan.md`
- `resources/plan/conversation/subagent-coordination-control-plane.md`
- OpenAI Agents SDK - Handoffs
  - https://openai.github.io/openai-agents-js/guides/handoffs/
- OpenAI Agents SDK - Tools
  - https://openai.github.io/openai-agents-js/guides/tools/
- OpenAI Agents SDK - Guardrails
  - https://openai.github.io/openai-agents-js/guides/guardrails/
- Strands Agents - Graph
  - https://strandsagents.com/latest/documentation/docs/user-guide/concepts/multi-agent/graph/
- Strands Agents - Swarm
  - https://strandsagents.com/latest/documentation/docs/user-guide/concepts/multi-agent/swarm/
- Strands Agents - Hooks
  - https://strandsagents.com/latest/documentation/docs/user-guide/concepts/agents/hooks/
- Strands Agents - Conversation Management
  - https://strandsagents.com/latest/documentation/docs/user-guide/concepts/agents/conversation-management/

## 목표

1. Collab의 실행 도메인 계약을 SDK/CLI보다 상위에 둔다.
2. CLI, OpenAI Agents SDK, Strands Agents SDK가 같은 기능을 수행하도록 capability parity matrix를 정의한다.
3. `chat-gateway`가 CLI/SDK 여부를 직접 알지 않도록 NestJS DI boundary를 만든다.
4. `WorkflowAIClient`는 단일 모델 호출 포트로 유지하고, workflow/handoff 실행은 새 `AgentExecutionDriver` 계층으로 이동한다.
5. context assembly, handoff package, reload request, runtime policy hook, tool/MCP governance, trace projection이 모든 driver에서 동일하게 관측되도록 한다.
6. SDK별 고유 기능은 adapter 내부 최적화로만 사용하고, 제품 동작은 도메인 event/result 계약으로 정규화한다.

## 비목표

- OpenAI Agents SDK 또는 Strands SDK를 Collab 도메인 source of truth로 삼지 않는다.
- SDK의 conversation history/session manager에 Collab의 `SessionContinuationState`를 전부 위임하지 않는다.
- CLI 실행을 즉시 제거하지 않는다. CLI는 Codex/Claude 로컬 인증과 장기 작업에서 여전히 first-class execution surface다.
- `.collab.artifact`의 사용자 skill/hook과 `agent-runtime` builtin runtime policy hook을 합치지 않는다.

## 현재 문제

### 1. 실행 포트가 모델 호출 중심이다

현재 `WorkflowAIClient`는 다음 역할을 수행한다.

```ts
export interface WorkflowAIClient {
  generateStructured<T>(input: WorkflowAIClientInput): Promise<T>;
  generateText(input: WorkflowAIChatInput): Promise<string>;
  streamText?(input: WorkflowAIChatInput): AsyncIterable<WorkflowAIStreamEvent>;
}
```

이 포트는 다음을 충분히 표현하지 못한다.

- subagent lifecycle
- handoff 발생과 수신 agent context load
- SDK tool call과 Collab runtime tool policy의 정규화
- `HandoffReloadPlan` 적용 여부
- dynamic workflow graph/swarm topology
- runtime policy hook dispatch 결과
- SDK native trace와 Collab `RunTraceEventDto`의 연결

### 2. SDK adapter가 chat 실행 경로와 분리되어 있다

`features/agent-runtime/adapters/outbound/framework/openai-agents`와
`features/agent-runtime/adapters/outbound/framework/strands`는 존재하지만, 현재 `chat-gateway`가 실제 prompt 실행에
사용하는 경로는 `createWorkflowAIClientForModel`이다.

결과적으로 SDK adapter는 `WorkflowDeclaration` 중심의 실험적 엔진에 가깝고,
최근 구현한 다음 도메인 계약과 연결이 약하다.

- `ContextAssemblyPlan`
- `RuntimeManifestSnapshot`
- `HandoffContextPackage`
- `HandoffReloadPlan`
- `SessionContinuationState`
- `RuntimePolicyHookDispatch`
- `DynamicWorkflowPlan`
- `ConsensusReport`

### 3. reload request 소비가 handoff package 존재 여부와 느슨하게 연결되어 있다

현재 확인된 E2E smoke에서 pending reload request가 `loaded`로 갱신되었지만, 실제 runtime manifest에는
`handoffPackage.reloadPlan`과 `handoff_reload_loaded` trace가 나타나지 않는 문제가 있었다.

원인:

- `handoffReloadPlan`은 `createManifestSnapshot`까지 전달된다.
- 하지만 `handoffFlow`가 없으면 `BuildHandoffContextPackageUseCase`가 package를 만들지 않는다.
- 그럼에도 chat-gateway가 reload request를 `loaded`로 표시할 수 있다.

이 문제는 실행 driver refactor에서 반드시 함께 해결해야 한다.

## 도메인 원칙

### 1. Execution Surface와 Agent Runtime Driver를 분리한다

`ExecutionSurface`는 사용자가 선택하거나 정책이 선택하는 실행 방식이다.

```ts
export type ExecutionSurface =
  | 'local_cli'
  | 'openai_agents_sdk'
  | 'strands_agents_sdk';
```

`AgentRuntimeDriver`는 모든 surface가 구현해야 하는 동일한 실행 포트다.

```ts
export interface AgentRuntimeDriver {
  readonly surface: ExecutionSurface;
  readonly capabilities: AgentRuntimeDriverCapabilities;

  stream(input: AgentRuntimeDriverExecutionInput): AsyncIterable<AgentRuntimeDriverEvent>;
  run(input: AgentRuntimeDriverExecutionInput): Promise<AgentRuntimeDriverResult>;
}
```

네이밍 원칙:

- `Driver`: 실행 표면 구현체
- `Surface`: 사용자가 선택하는 실행 환경
- `ExecutionInput`: 이미 조립된 context/manifest/handoff를 가진 실행 입력
- `RuntimeEvent`: UI와 observer가 소비할 정규화 이벤트
- `DriverCapabilities`: surface별 기능 지원 선언

### 1.1 Preparation boundary는 driver 밖에 둔다

context 계획 문서의 기존 방향과 맞추기 위해 driver는 context assembly를 다시 수행하지 않는다.

```text
PrepareRuntimeExecutionUseCase
  -> ContextAssemblyPlan
  -> RuntimeManifestSnapshot
  -> HandoffContextPackage
  -> RuntimePolicyHookDispatch

AgentRuntimeDriver
  -> prepared runtime package 실행
  -> CLI/SDK native event를 Collab runtime event로 정규화
```

즉 `ContextAssemblyPlan`, `RuntimeManifestSnapshot`, `HandoffContextPackage`, `HandoffReloadPlan`의 source of truth는
계속 `features/agent-runtime`의 preparation use-case다. Driver는 선택된 surface에서 이 prepared package를 수행하고,
동일한 `AgentRuntimeDriverEvent`로 결과를 돌려준다.

### 2. Collab 도메인 계약이 SDK보다 상위다

SDK별 native 개념은 adapter 내부에만 둔다.

| Collab 도메인 | OpenAI Agents SDK | Strands SDK | CLI |
|---|---|---|---|
| `RuntimeManifestSnapshot` | run context + trace metadata | agent config + hook context | prompt preamble + local context block |
| `HandoffContextPackage` | `handoff()` + `RunContext` + `inputFilter` | Graph edge input / Swarm shared context | handoff block in prompt |
| `HandoffReloadPlan` | RunContext reload metadata + input filter | shared context patch / hook state | prompt section + trace marker |
| `RuntimePolicyHook` | input/output/tool guardrails | HookRegistry callbacks | pre/post local validators |
| MCP governance | MCP servers/tools | McpClient tools | MCP descriptor prompt or CLI-native tool config |
| dynamic workflow | multiple handoffs / agents-as-tools | Swarm | generated plan + companion runs |
| deterministic workflow | explicit handoff graph | Graph | sequential prompt execution |

### 3. SDK는 기능을 수행하는 수단이지 정책 소유자가 아니다

OpenAI Agents SDK의 handoff는 agent 간 위임을 도구처럼 노출하고, `inputFilter`로 다음 agent가 볼 history를 조정할 수 있다.
하지만 handoff는 단일 run 내부 동작이다. 따라서 세션 간 continuation, reload request persistence, handoff revision은
Collab이 계속 소유한다.

Strands SDK의 Graph는 deterministic workflow, Swarm은 모델 주도 dynamic handoff에 적합하다.
하지만 shared context에 전체 대화를 넣지 않고 Collab이 조립한 `HandoffContextPackage` projection만 넣어야 한다.

## Capability Parity Matrix

모든 driver는 다음 기능을 같은 Collab event/result로 제공해야 한다.

| 기능 | 필수 이벤트 | CLI | OpenAI Agents SDK | Strands SDK |
|---|---|---:|---:|---:|
| text generation | `model_started`, `text_delta`, `output_created` | O | O | O |
| structured output | `structured_output_created` | O | O | O |
| runtime manifest | `runtime_manifest_snapshot` | O | O | O |
| context assembly trace | `context_assembly`, `context_inspection` | O | O | O |
| runtime policy hook | `guardrail` | O | O | O |
| tool call trace | `tool_call`, `tool_result` | O | O | O |
| MCP tool governance | descriptor/prompt 기반 | native MCP | native MCP |
| deterministic handoff | Collab orchestration 기반 | SDK handoff | Graph |
| dynamic handoff | Collab orchestration 기반 | handoff/agents-as-tools | Swarm |
| handoff reload loaded | `handoff_reload_loaded` | O | O | O |
| handoff reload deferred | `handoff_reload_deferred` | O | O | O |
| continuation state loaded | `continuation_loaded` | O | O | O |
| observer metrics | `workflow_observation_recorded` | O | O | O |

CLI도 기능적으로는 같은 계약을 만족해야 한다. 다만 CLI에는 SDK native handoff가 없으므로 실제 agent transfer는
Collab orchestration이 담당하고, CLI prompt에는 `HandoffContextPackage` projection만 주입한다.

## 새 포트 설계

### 1. AgentExecutionSelection

team/personal settings와 request context를 해석해 driver 선택 결과를 만든다.

```ts
export interface AgentExecutionSelection {
  readonly surface: ExecutionSurface;
  readonly framework?: 'openai_agents' | 'strands';
  readonly modelProviderId: string;
  readonly model: string;
  readonly reasoningEffort?: WorkflowAIReasoningEffort;
  readonly fallbackSurfaces: readonly ExecutionSurface[];
  readonly reason: string;
}
```

선택 규칙:

- 사용자가 `connectionMethod=cli` 또는 로컬 인증 기반 provider를 고르면 `local_cli`
- OpenAI provider이고 handoff/tool/MCP를 SDK native로 수행해야 하면 `openai_agents_sdk`
- dynamic workflow 또는 graph/swarm topology가 명확하면 `strands_agents_sdk`
- driver가 capability를 만족하지 못하면 fallback surface로 전환하되 trace에 남긴다.

### 2. AgentRuntimeExecutionInput

```ts
export interface AgentRuntimeExecutionInput {
  readonly runId: string;
  readonly requestRefId: string;
  readonly route: RuntimeExecutionRoute;
  readonly instruction: string;
  readonly history: readonly WorkflowAIChatMessage[];
  readonly manifest: RuntimeManifestSnapshot;
  readonly assemblyPlan: ContextAssemblyPlan;
  readonly handoffPackage?: HandoffContextPackage;
  readonly continuationState?: SessionContinuationState;
  readonly handoffReloadPlan?: HandoffReloadPlan;
  readonly dynamicWorkflow?: MaterializedDynamicWorkflowPlan;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly outputContract: RuntimeOutputContract;
  readonly agentProfile?: AgentRuntimeUserProfile;
}
```

중요한 invariant:

- `handoffReloadPlan`은 `handoffPackage`가 materialize될 때만 `loaded` 처리한다.
- `handoffPackage`가 없으면 preparation trace는 `handoff_reload_deferred` 이벤트를 내고 request는 open 상태로 유지한다.
- `neverPropagate`는 모든 driver에서 반드시 제외한다.
- `synthesisOnly`는 parallel/dynamic workflow의 final synthesis 단계에서만 노출한다.

### 3. AgentRuntimeDriverEvent

```ts
export type AgentRuntimeDriverEvent =
  | { type: 'driver_selected'; surface: ExecutionSurface; reason: string }
  | { type: 'runtime_manifest_snapshot'; manifest: RuntimeManifestSnapshot }
  | { type: 'context_assembly'; assemblyPlan: ContextAssemblyPlan }
  | { type: 'context_inspection'; report: ContextInspectionReport }
  | { type: 'continuation_loaded'; state: SessionContinuationState }
  | { type: 'handoff_package_created'; package: HandoffContextPackage }
  | { type: 'handoff_reload_loaded'; plan: HandoffReloadPlan; packageId: string }
  | { type: 'handoff_reload_deferred'; plan: HandoffReloadPlan; reason: string }
  | { type: 'guardrail'; decision: RuntimePolicyHookDecision }
  | { type: 'tool_call'; toolName: string; status: 'running' | 'success' | 'failed'; detail?: unknown }
  | { type: 'model_started'; providerId: string; model: string }
  | { type: 'reasoning_delta'; text: string }
  | { type: 'text_delta'; text: string }
  | { type: 'output_created'; output: AgentRuntimeOutput }
  | { type: 'workflow_observation_recorded'; observation: WorkflowObservation };
```

이 이벤트는 chat-gateway DTO로 projection되고, UI와 observer는 driver 종류를 몰라도 된다.

## Adapter별 구현 전략

### 1. LocalCliAgentRuntimeDriver

역할:

- 기존 `CliWorkflowAIClient`를 감싼다.
- local context, skill, tool policy prompt를 그대로 활용한다.
- SDK native handoff가 없으므로 handoff package는 prompt section으로 주입한다.
- CLI JSONL 이벤트를 `AgentRuntimeDriverEvent`로 정규화한다.

주의:

- CLI는 prompt 기반 handoff이므로 실제 agent transfer가 아니라 Collab orchestration이 sub-agent run을 분리해야 한다.
- workspace edit은 기존 approval-first 경로를 유지한다.
- shell/file edit 정책은 CLI provider native tool보다 Collab runtime policy hook을 우선한다.

### 2. OpenAIAgentsRuntimeDriver

역할:

- `AgentDefinition`을 `Agent`로 compile한다.
- `WorkflowDeclaration`을 `handoff()`로 compile한다.
- `HandoffContextPackage`를 `RunContext`와 `inputFilter`에 반영한다.
- `RuntimePolicyHook`을 input/output/tool guardrail로 변환한다.
- MCP descriptor를 `MCPServerStdio` 또는 `MCPServerStreamableHttp`로 변환한다.
- SDK stream event를 Collab driver event로 변환한다.

매핑:

```text
HandoffContextPackage.initialContextRefs
  -> receiving agent instruction/context input

HandoffContextPackage.context.neverPropagate
  -> inputFilter 제거

HandoffReloadPlan.includeRefIds
  -> RunContext reload metadata + inputFilter include list

HandoffReloadPlan.excludeRefIds
  -> inputFilter remove list

onHandoff
  -> handoff event + handoff package persistence trigger
```

한계:

- OpenAI Agents SDK handoff는 단일 run 내부이므로 cross-session continuation은 Collab session store가 담당한다.
- dynamic destination 결정은 `handoff()` 자체가 하지 않으므로 destination별 handoff를 등록하거나 별도 dynamic graph materializer가 필요하다.

### 3. StrandsAgentsRuntimeDriver

역할:

- deterministic workflow는 Graph로 compile한다.
- AI-generated dynamic workflow 또는 모델 주도 협업은 Swarm으로 compile한다.
- HookRegistry를 통해 tool/model/node lifecycle을 Collab runtime event로 변환한다.
- MCP client를 Strands tool로 등록한다.
- shared context에는 전체 chat history가 아니라 `HandoffContextPackage` projection만 넣는다.

매핑:

```text
WorkflowDeclaration topology sequential
  -> Graph

WorkflowDeclaration topology dynamic / AI-generated agents
  -> Swarm

Graph edge / Swarm handoff
  -> handoff event

BeforeToolCall / AfterToolCall
  -> RuntimePolicyHook / tool trace

BeforeNodeCall / AfterNodeCall
  -> subagent lifecycle trace
```

한계:

- TypeScript SDK의 summarizing conversation manager는 문서 기준 미지원이므로 Collab의 context compaction/session continuation을 유지한다.
- Swarm shared context가 과도하게 커질 수 있으므로 Collab context budget gate가 선행되어야 한다.

## NestJS DI 계획

### 1. 신규 token

`apps/services/chat-gateway/composition/chat-gateway.tokens.ts` 또는 application port에 다음 token을 둔다.

```ts
export const AGENT_EXECUTION_SELECTOR = Symbol('AGENT_EXECUTION_SELECTOR');
export const AGENT_RUNTIME_DRIVER_FACTORY = Symbol('AGENT_RUNTIME_DRIVER_FACTORY');
export const LOCAL_CLI_AGENT_RUNTIME_DRIVER = Symbol('LOCAL_CLI_AGENT_RUNTIME_DRIVER');
export const OPENAI_AGENTS_RUNTIME_DRIVER = Symbol('OPENAI_AGENTS_RUNTIME_DRIVER');
export const STRANDS_AGENTS_RUNTIME_DRIVER = Symbol('STRANDS_AGENTS_RUNTIME_DRIVER');
```

### 2. Driver factory

```ts
export interface AgentRuntimeDriverFactory {
  create(selection: AgentExecutionSelection): AgentRuntimeDriver;
}
```

factory는 capability check를 수행한다.

```text
selection.surface=openai_agents_sdk
  requires: handoff native, MCP server support, guardrail support
  fallback: local_cli
```

### 3. ChatPromptWorkflowService 변경

현재:

```text
ChatPromptWorkflowService
  -> modelClientFactory.create()
  -> generateAgentReply / generateStructuredOutput
```

변경 후:

```text
ChatPromptWorkflowService
  -> prepareRuntimeExecutionUseCase
  -> agentExecutionSelector.select()
  -> agentRuntimeDriverFactory.create()
  -> driver.stream()
  -> RunRegistryService / ClientPublisher projection
```

`generateAgentReply`, `generateStructuredOutput`는 남기되, driver 내부에서 재사용하거나 단일 model task에만 사용한다.

## 리팩토링 단계

## 구현 진행 현황 (2026-06-29)

완료:

- `AgentRuntimeDriver` / `AgentExecutionSelection` / `ExecutionSurface` / `AgentRuntimeDriverEvent` 포트 추가.
- `local_cli`, `openai_agents_sdk`, `strands_agents_sdk` surface를 driver factory에서 생성.
- `WorkflowAIClient` factory에서는 HTTP/API client 생성을 제거하고 CLI 및 OpenAI Agents SDK single-call 경로만 유지.
- OpenAI Agents SDK driver는 `Runner` + `OpenAIProvider` 기반으로 text streaming을 Collab event로 정규화.
- Strands Agents SDK driver는 `Agent.stream()` + `OpenAIModel` 또는 SDK model string 기반으로 text streaming을 Collab event로 정규화.
- `WorkflowAIClient`의 OpenAI API key 경로는 HTTP client 대신 OpenAI Agents SDK 기반 single-call client로 전환.
- `chat-gateway`에 `AGENT_RUNTIME_DRIVER_FACTORY` DI token과 server adapter를 추가.
- `COLLAB_AGENT_EXECUTION_DRIVER=unified`일 때 status query/model response route가 unified runtime driver를 사용할 수 있게 bridge 추가.
- handoff reload request는 실제 `handoffPackage.reloadPlan`에 materialize된 경우에만 `loaded` 처리하고, 그렇지 않으면 `handoff_reload_deferred` trace로 pending 상태를 유지.

남은 확장:

- workspace edit route도 structured output contract 기반으로 unified runtime driver 전환.
- `chat-gateway` route materializer를 통해 conversation route contract를 concrete runtime input으로 변환.
- OpenAI driver에서 SDK native `handoff()`와 MCP server registry를 실제 `HandoffContextPackage`/artifact descriptor에 연결.
- Strands driver에서 `MaterializedDynamicWorkflowPlan`을 Graph/Swarm topology로 compile.
- `apps/agent/collab-agent-mcp/scripts/mcp-chat-smoke.mjs`에 `--execution-surface` matrix assertion을 추가해 CLI/OpenAI/Strands parity를 실제 websocket smoke로 검증.

### Phase 0. Safety fix: reload request 상태 전환 보강

목표:

- `handoffReloadPlan`이 실제 `handoffPackage.reloadPlan`에 반영된 경우에만 request를 `loaded`로 바꾼다.
- package가 없으면 `handoff_reload_deferred` trace를 남기고 open 상태를 유지한다.

작업:

- `prepare-runtime-execution-use-case`에 deferred trace 추가.
- `chat-prompt-workflow.service.ts`의 `markHandoffReloadRequestsLoaded` 호출 조건 강화.
- deferred는 `loaded` 집계로 소비하지 않고 pending request로 유지되는지 확인.
- MCP smoke assertion 추가: loaded와 deferred를 구분.

검증:

- direct/status query에서 reload request는 deferred.
- handoff package가 있는 workflow에서 reload request는 loaded.

### Phase 1. Execution domain port 추가

작업:

- `features/agent-runtime/application/ports/outbound/agent-runtime-driver.ts` 추가.
- `AgentExecutionSelection`, `ExecutionSurface`, `AgentRuntimeDriverEvent`, `AgentRuntimeDriverResult` 타입 추가.
- 기존 `WorkflowAIClient`는 `application/ports/outbound/model-inference-client.ts` 성격으로 이름 변경 또는 alias 도입.
- `application/model-execution/model-settings-resolver.ts`에 surface selection input 추가.

검증:

- agent-runtime build/test.
- 기존 `WorkflowAIClient` 사용처가 깨지지 않도록 compatibility export 유지.

### Phase 2. Local CLI driver로 현재 동작 감싸기

작업:

- `LocalCliAgentRuntimeDriver` 구현.
- 기존 `CliWorkflowAIClient` 호출과 stream event 변환을 driver event로 승격.
- chat-gateway는 아직 기존 경로와 병행하되 feature flag로 driver path를 선택.

Feature flag:

```text
COLLAB_AGENT_EXECUTION_DRIVER=legacy | unified
COLLAB_AGENT_EXECUTION_SURFACE=local_cli | openai_agents_sdk | strands_agents_sdk
```

검증:

- 기존 MCP smoke가 unified/local_cli에서도 동일 event summary를 낸다.
- workspace edit approval flow가 유지된다.

### Phase 3. OpenAI Agents SDK driver 연결

작업:

- 기존 `framework/openai-agents` adapter를 새 driver port에 맞춰 정리.
- `AgentRuntimeContext`를 Collab `AgentRuntimeExecutionContext`로 재명명.
- `buildContextFilter`를 `HandoffContextPackage` 기반으로 재작성.
- `handoff()`의 `onHandoff`에서 Collab handoff event emit.
- SDK guardrail/tool guardrail을 runtime policy hook result와 연결.
- MCP registry를 runtime artifact reader와 연결.

검증:

- `handoff_reload_loaded`가 실제 SDK handoff package와 함께 생성된다.
- `neverPropagate` ref가 receiving agent context에 들어가지 않는다.
- SDK stream event가 기존 UI trace와 같은 projection으로 표시된다.

### Phase 4. Strands Agents SDK driver 연결

작업:

- deterministic workflow: `WorkflowDeclaration` -> Graph.
- dynamic workflow: `MaterializedDynamicWorkflowPlan` -> Swarm.
- `HookRegistry` callback을 Collab runtime policy hook/trace로 변환.
- Strands MCP client registry를 artifact MCP descriptor와 연결.
- shared context는 `HandoffContextPackage` projection만 사용.

검증:

- Graph smoke: plan -> implementation -> review 고정 workflow.
- Swarm smoke: AI-generated dynamic agents가 같은 output contract를 만족.
- Graph/Swarm 모두 observer metric을 남긴다.

### Phase 5. Chat Gateway DI 전환

작업:

- `ChatPromptWorkflowService` 생성자에 `AgentExecutionSelector`, `AgentRuntimeDriverFactory` 주입.
- `MODEL_CLIENT_FACTORY`는 structured judge/reviewer 용도로 축소.
- driver event를 `RunRegistryService`와 `ChatPromptClientPublisher`에 projection하는 mapper 추가.
- 기존 path와 unified driver path를 feature flag로 병행 운영.

검증:

- `COLLAB_AGENT_EXECUTION_DRIVER=legacy`와 `unified` 모두 기존 테스트 통과.
- unified path에서 CLI/OpenAI/Strands surface 선택이 manifest에 표시된다.

### Phase 6. Web / MCP / Harness matrix 검증

작업:

- `apps/agent/collab-agent-mcp/scripts/mcp-chat-smoke.mjs`에 surface 옵션 추가.

```text
--execution-surface local_cli
--execution-surface openai_agents_sdk
--execution-surface strands_agents_sdk
--assert-driver-parity
--assert-handoff-reload-loaded
--assert-handoff-reload-deferred
```

- observer metric에 driver별 성공/실패/feature fallback count 추가.
- web runtime trace에 selected driver/surface 표시.

검증 matrix:

| route | local_cli | openai_agents_sdk | strands_agents_sdk |
|---|---:|---:|---:|
| status_query | O | O | O |
| model_response | O | O | O |
| workspace_edit_plan | O | O | O |
| deterministic handoff | Collab orchestration | O | O |
| dynamic workflow | Collab orchestration | O | O |
| handoff reload | O | O | O |

## 파일 구조 제안

```text
features/agent-runtime/
  application/
    execution/
      agent-execution-selection.ts
      agent-runtime-driver.ts
      agent-runtime-driver-events.ts
      driver-capability.ts
      driver-event-projection.ts
    model-execution/
      model-inference-client.ts
      model-settings-resolver.ts
  adapters/outbound/
    execution/
      local-cli/
        local-cli-agent-runtime-driver.ts
        cli-event-normalizer.ts
      openai-agents/
        openai-agents-runtime-driver.ts
        openai-handoff-context-filter.ts
        openai-runtime-guardrails.ts
        openai-mcp-runtime-registry.ts
      strands-agents/
        strands-agents-runtime-driver.ts
        strands-graph-compiler.ts
        strands-swarm-compiler.ts
        strands-runtime-hooks.ts
```

`framework/openai-agents`와 `framework/strands`는 위 구조로 이동하거나 compatibility barrel만 남긴다.

## 네이밍 정리

현재 이름 중 모호한 항목:

- `WorkflowAIClient`
  - 문제: workflow 실행과 단일 model inference가 섞여 보인다.
  - 제안: `ModelInferenceClient` 또는 compatibility alias 유지.
- `createServerAIClient`
  - 문제: 서버 AI라는 기술 위치가 드러난다.
  - 제안: `createModelInferenceClient`.
- `framework/openai-agents`
  - 문제: adapter 역할보다 SDK 폴더명에 가깝다.
  - 제안: `execution/openai-agents`.
- `AgentRuntimeContext`
  - 문제: SDK context와 Collab runtime context가 충돌한다.
  - 제안: `AgentExecutionContext`.
- `WorkflowStreamEvent`
  - 문제: SDK별 event와 Collab event가 섞인다.
  - 제안: `AgentRuntimeDriverEvent`.

## SDK-native 도구와 RuntimeMount 투영

2026-06-29 추가 결정:

SDK 기반 실행 표면을 선택한 경우 파일 읽기, 파일 쓰기, 패치, shell, MCP 실행은 가능한 한 해당 SDK가 제공하는
native mechanism을 사용한다. Collab은 SDK 내장 도구를 대체하는 별도 파일 시스템 도구를 우선 만들지 않고,
다음 최소 계약만 제공한다.

1. runtime이 사용할 수 있는 filesystem boundary를 `RuntimeFilesystemSandboxPolicy`로 산출한다.
2. workspace, `.collab.artifact`, session, temp를 `RuntimeFilesystemMount`로 구분한다.
3. 선택된 SDK/CLI에 mount 정보를 prompt, run context, MCP stdio env, driver context로 투영한다.
4. SDK native tool은 투영된 mount와 tool policy 안에서 사용하도록 지시한다.
5. 별도의 애플리케이션 요구사항이 생기기 전까지 SDK native file/shell/patch tool을 Collab wrapper로 강제 대체하지 않는다.

### Mount 모델

| Mount | Root 예시 | Access | 의미 |
|---|---|---|---|
| `workspace` | `{workspacePath}` | `agent_write` 또는 `read_only` | 실제 프로젝트 소스와 사용자가 승인한 작업 대상 |
| `artifact` | `{COLLAB_ROOT}/.collab.artifact` | `read_only` | 사용자 등록 agent, skill, MCP, assistant hook 설정 |
| `session` | `{workspacePath}/.collab.artifact/session` | `runtime_write` | handoff, continuation, reload state 등 runtime 상태 |
| `temp` | `{workspacePath}/.collab.artifact/tmp` | `ephemeral_write` | 실행 중 임시 산출물 |
| `approved_root` | tool policy approved root | `read_only` | 추가 컨텍스트 참조 root |

중요한 불변식:

- `artifact`는 사용자 설정 저장소이므로 일반 workspace edit 대상이 아니다.
- `session`은 runtime 상태 저장소이므로 agent가 임의 리팩토링 대상으로 취급하면 안 된다.
- `workspace`만 사용자의 코드 변경 대상이다. 단, `workspaceEdit=allowed`일 때만 `agent_write`가 된다.
- `.collab.artifact`가 workspace 내부에 있더라도 가장 구체적인 mount가 우선한다. 예를 들어
  `.collab.artifact/session/handoff.json`은 `workspace`가 아니라 `session` mount로 해석한다.

### SDK별 투영

OpenAI Agents SDK:

- SDK의 Agent, handoff, MCP, guardrail, native tool mechanism을 우선 사용한다.
- `MCPServerStdio`에는 `COLLAB_RUNTIME_*` env를 주입해 MCP 서버가 같은 runtime mount를 인식할 수 있게 한다.
- SDK native file/shell/patch 도구가 활성화된 경우 prompt/run context에 mount boundary를 명시한다.
- 별도 요구가 생기기 전까지 native tool을 Collab function tool로 대체하지 않는다.

Strands SDK:

- SDK의 Agent, Graph/Swarm, hooks/interventions, MCP client, sandbox mechanism을 우선 사용한다.
- `StdioClientTransport`에는 `COLLAB_RUNTIME_*` env를 주입한다.
- Strands native sandbox나 shell mechanism을 사용할 때도 Collab `RuntimeFilesystemMount`를 기준으로 workspace,
  artifact, session, temp의 목적을 구분한다.

CLI:

- CLI 자체 sandbox 옵션이 있으면 driver projection에서 사용한다.
- prompt에는 동일한 mount instructions를 넣는다.
- Collab runner는 cwd/executable 같은 최소 실행 경계만 검증하고, provider-native 기능 선택 자체를 막지 않는다.

### 충돌 방지 포인트

- `.collab.artifact`의 user skill/hook/MCP와 `agent-runtime` builtin runtime hook은 별도 목적을 가진다.
- SDK session/conversation state는 adapter 내부 최적화로만 사용하고, Collab의 `SessionContinuationState`와
  `HandoffContextPackage`가 source of truth다.
- MCP descriptor가 런타임에 바뀌면 governance/observer에서 drift로 기록하고, 추후 승인 정책으로 승격한다.

## 테스트 전략

### Unit

- `AgentExecutionSelector`가 provider/auth/request capability에 따라 surface를 고른다.
- driver capability가 부족하면 fallback selection을 만든다.
- reload request는 handoff package가 없으면 deferred, 있으면 loaded.
- `neverPropagate` ref는 모든 driver input projection에서 제외된다.

### Integration

- local_cli unified path가 기존 prompt smoke와 같은 event summary를 낸다.
- OpenAI driver가 handoff package를 생성하고 `handoff_reload_loaded`를 emit한다.
- Strands Graph driver가 deterministic workflow trace를 emit한다.
- Strands Swarm driver가 dynamic workflow consensus와 observer metric을 emit한다.

### MCP / Harness

- `collab-agent-mcp`로 chat websocket prompt 실행.
- `--execution-surface`별 fixture 저장.
- `inspectRuntime`에서 driver별 metric 확인.
- 실패 시 driver fallback trace와 quality profile proposal 생성.

## 위험과 대응

### 위험 1. SDK 기능 차이가 제품 동작 차이로 새어나감

대응:

- SDK event를 바로 UI에 노출하지 않고 `AgentRuntimeDriverEvent`로 정규화한다.
- driver별 capability matrix를 테스트한다.

### 위험 2. context/handoff가 SDK session manager에 흡수됨

대응:

- `SessionContinuationState`, `HandoffContextPackage`, `HandoffReloadRequest`는 Collab domain object로 유지한다.
- SDK session/conversation manager는 adapter 내부 최적화로만 사용한다.

### 위험 3. 리팩토링 중 기존 CLI 기반 기능이 깨짐

대응:

- `legacy`와 `unified` feature flag를 병행한다.
- 먼저 CLI driver로 현재 동작을 감싸고 smoke parity를 확보한다.

### 위험 4. NestJS DI가 너무 많은 token으로 복잡해짐

대응:

- chat-gateway에는 `AgentRuntimeDriverFactory` 하나만 주입한다.
- 개별 driver token은 composition module 내부에서만 관리한다.

## 완료 기준

- `chat-gateway`는 CLI/OpenAI/Strands 여부를 직접 분기하지 않는다.
- 모든 실행 surface가 같은 `AgentRuntimeDriver` 계약을 구현한다.
- runtime manifest에 `executionSurface`, `driverCapabilities`, `fallbackSurface`가 표시된다.
- handoff package가 없는 실행에서는 reload request가 loaded로 오표시되지 않는다.
- handoff package가 있는 실행에서는 `handoff_reload_loaded` trace와 package reloadPlan이 함께 나타난다.
- MCP smoke가 최소 `local_cli`, `openai_agents_sdk`, `strands_agents_sdk` surface matrix를 검증한다.
- 기존 agent-runtime/chat-gateway/web build와 fitness가 통과한다.
