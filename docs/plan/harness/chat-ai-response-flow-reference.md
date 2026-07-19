# Chat AI Response Flow Reference

## Purpose

이 문서는 현재 `chat-gateway`, `conversation`, `agent-runtime` 모듈에서 socket 입력이 AI 응답으로 이어지는 순서를 정리한다.

목적은 Loop/Phase framework 확장 전에 기존 실행 흐름을 훼손하지 않도록 기준선을 제공하는 것이다.

## Scope

대상 모듈:

- `apps/components/generic-sub-domain/chat-gateway`
- `core-domain/conversation`
- `core-domain/agent-runtime`

대상 입력:

- client socket `send_chat_prompt`

대상 출력:

- `chat_reply_started`
- `chat_reply_delta`
- `chat_reasoning_delta`
- `chat_trace_event`
- `chat_reply`
- `chat_reply_error`

## High Level Flow

```text
Client socket
  -> ChatGateway.handleSendChatPrompt
  -> ChatPromptWorkflowService.send
  -> PromptRunSubmissionWorkflow.send
  -> PromptRunOpeningReadiness.prepare
  -> conversation RouteInstructionRequest.conduct
  -> PromptRunRouteCollaborationReadiness.readiness
  -> PromptRunRouteExecutionPreparation.prepare
  -> PromptRunPreparedRouteExecution.start
  -> PromptRunRouteAnswering.answer
  -> route-specific answer execution
  -> runtime driver or legacy model stream
  -> ChatPromptClientPublisherService
  -> client socket reply events
```

## Phase 1. Socket Input Mediation

Entry point:

- `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/websocket/chat.gateway.ts`

`send_chat_prompt` is received by `handleSendChatPrompt`.

The gateway does not call the model directly.
It delegates to the inbound use case port:

```text
handleSendChatPrompt
  -> promptSubmission.send(client, request)
```

Primary responsibility:

- accept client socket input;
- keep socket transport concerns outside domain logic;
- hand the request to prompt submission workflow.

Non-responsibility:

- route meaning;
- runtime capability decision;
- model driver selection.

## Phase 2. Prompt Submission Orchestration

Primary service:

- `ChatPromptWorkflowService`
- `PromptRunSubmissionWorkflows`
- `PromptRunSubmissionWorkflow`

Main order:

```text
openingReadiness.prepare(request)
routeCollaborationReadiness.readiness(...)
routeExecutionPreparation.prepare(...)
preparedRouteExecution.start(...)
```

The submission workflow owns the application-level sequencing of prompt-run work.
It coordinates collaborators but does not own conversation route semantics or runtime execution semantics.

Key data produced:

- `workspacePath`;
- `requestRef`;
- `routedPrompt`;
- `routeCollaboration`;
- `orchestratorRun`;
- `promptRoute`;
- `routeExecutionHandoff`.

Failure behavior:

- errors are caught by prompt-run failure publication;
- partial `orchestratorRun` evidence is passed when available.

## Phase 3. Conversation Route Contract

Primary module:

- `core-domain/conversation`

Primary use case:

- `RouteInstructionRequest.conduct`

Input material:

- user content;
- workspace path;
- request ref;
- context ref kinds;
- optional provider/model information;
- optional structured route judgement.

Processing order:

```text
analyzeInstructionSignals(content)
classifyInstructionIntent(content)
createConversationRequestRef(...)
createWorkflowRoutingRequest(...)
WorkflowRouting.routeReadiness()
deterministicRouteFallback(...) or routeForLlmRouteJudgement(...)
compileAgentWorkflowRouteContract(...)
```

Output contract:

- `intent`;
- `signalProfile`;
- `continuationSignal`;
- `route`;
- `routeContract`;
- `requestRef`.

The route contract includes:

- route kind;
- topology;
- selected agent references;
- model selection;
- context plan;
- tool policy;
- approval policy;
- control plane;
- trace.

Ownership rule:

- `conversation` owns route meaning and coordination meaning.
- `conversation` does not construct runtime context packages.
- `conversation` does not evaluate runtime tool execution.

## Phase 4. Chat Gateway Route Projection

Primary module:

- `apps/components/generic-sub-domain/chat-gateway`

Primary domain objects:

- `RoutedPromptRequest`
- `PromptRoute`
- `PromptRouteAnswerTarget`

Runtime route mapping:

| Conversation route | Gateway runtime route | Answer target |
|---|---|---|
| `status_query` | `status_query` | `status_report` |
| `workspace_edit_plan` | `workspace_edit_plan` | `workspace_edit_approval` |
| Other routes | `model_response` | `model_reply` |

This is a gateway projection.
It should not recalculate conversation route meaning.

## Phase 5. Route Collaboration Readiness

Primary class:

- `PromptRunRouteCollaborationReadiness`

Main work:

```text
runtimeMaterialReadiness.prepare(...)
modelReadiness.prepare(...)
resolveAvailableModelExecution(...)
structuredRouteReadiness.prepare(...)
```

Key outputs:

- routed prompt after optional structured route settlement;
- agent runtime profile;
- runtime artifact;
- team model settings;
- routing knowledge;
- runtime knowledge evidence;
- model auth;
- `generateAgentReply`;
- `generateStructuredOutput`;
- context sufficiency evaluator.

Stop behavior:

- if model execution collaborators are unavailable, route execution does not continue.

Ownership rule:

- gateway mediates availability;
- runtime capability interpretation still belongs to `agent-runtime`;
- route meaning still belongs to `conversation`.

## Phase 6. Route Execution Preparation

Primary class:

- `PromptRunRouteExecutionPreparation`

Main work:

```text
executionContextOpening.open(...)
routedPrompt.promptRoute()
runtimeClaimSelection.select(...)
PromptRunRouteExecutionReadinessContext.from(...)
routeExecutionReadiness.prepare(...)
```

Key outputs:

- `orchestratorRun`;
- `promptRoute`;
- `routeExecutionHandoff`.

The handoff can be projected into route-specific input:

- `statusReport()`;
- `workspaceEditApproval()`;
- `modelReply()`.

Ownership rule:

- gateway owns prompt-run handoff shape;
- runtime claim interpretation must remain runtime-owned;
- route contract remains conversation-owned evidence.

## Phase 7. Prepared Route Execution

Primary class:

- `PromptRunPreparedRouteExecution`

Main work:

```text
startedResponse.publish(...)
routeAnswering.answer(...)
```

The first client-visible event is published before route-specific answer execution.

Client event:

- `chat_reply_started`

## Phase 8. Route-Specific Answer Execution

Primary class:

- `PromptRunRouteAnswering`

Branching:

```text
status_report
  -> StatusReportResponse

workspace_edit_approval
  -> WorkspaceEditApprovalReadiness

model_reply
  -> ModelReplyAnswerGeneration
```

### Status Report

Status report uses the prepared execution flow:

```text
runOpening
runtimePreparation
preExecutionInterruptionResponse
answerGeneration
```

It can generate a model-backed status answer after runtime preparation succeeds.

### Workspace Edit Approval

Workspace edit first resolves access boundaries and planning readiness.

If workspace edit root or authority is missing, it stops before planning.
If access boundary is required, it opens boundary resolution.
If planning succeeds, it moves into approval review.

### Model Reply

Model reply emits a route execution trace, builds chat input, prepares completion handling, and then chooses one of two execution paths:

```text
useUnifiedRuntimeDriver = true
  -> RuntimeTextResponseGeneration

useUnifiedRuntimeDriver = false
  -> generateAgentReply legacy stream
```

## Phase 9. Agent Runtime Preparation

Primary module:

- `core-domain/agent-runtime`

Primary port:

- `PrepareRuntimeExecution`

Gateway adapter:

- `createRuntimeManifestPreparation`

Input fields include:

- preparation id;
- request ref id;
- run id;
- manifest id;
- route;
- workspace path;
- content;
- work area ids;
- bound flow ids;
- primary flow id;
- provider/model;
- agent and agent source;
- agent candidates;
- context refs;
- tool policy;
- handoff flow;
- continuation state;
- handoff reload plan;
- runtime knowledge evidence;
- agent runtime profile;
- context request intent.

Output fields include:

- assembly plan;
- assembly projection;
- manifest;
- budget report;
- handoff package;
- handoff reload plan;
- runtime knowledge evidence;
- guardrails;
- hook dispatch summaries;
- blocking guardrail;
- context inspection;
- execution confidence;
- low confidence action;
- dynamic workflow plan;
- materialized dynamic workflow;
- capability cards;
- trace projection.

Preparation order:

```text
context assembly
guardrail dispatch
manifest projection
context inspection
confidence evaluation
dynamic workflow preparation
runtime preparation trace projection
```

## Phase 10. Pre-Execution Interruption

Shared prepared execution flow:

```text
runOpening.open(...)
runtimePreparation.prepare(...)
PromptRunRuntimePreparationReadiness.from(...)
preExecutionInterruption()
preparedExecution()
```

If a pre-execution interruption exists, the flow publishes interruption material and does not continue to model execution.

Interruption can be caused by:

- missing context evidence;
- blocking guardrail;
- low confidence action;
- policy restrictions;
- runtime preparation readiness failure.

Framework implication:

- this is the current natural insertion point for Phase interruption/resume projection;
- it should stay structured and evidence-backed;
- it must not depend on hidden conversation memory.

## Phase 11. Unified Runtime Driver Execution

Unified execution path:

```text
RuntimeTextResponseGeneration.generate(...)
RuntimeTextExecutionContext.driverRequest()
agentRuntimeDriverFactory.create(...)
runtimeDriver.driver.stream(driverExecutionInput)
consumeUnifiedRuntimeTextStream(...)
```

Driver request resolves:

- provider candidates;
- auth;
- preferred provider/model/reasoning effort;
- preferred execution surface;
- native handoff requirement;
- native MCP requirement.

Driver execution input includes:

- run id;
- request ref id;
- route;
- instruction;
- system prompt;
- history;
- runtime manifest;
- assembly plan;
- handoff package;
- continuation state;
- handoff reload plan;
- dynamic workflow;
- tool policy;
- runtime sandbox;
- output contract;
- agent profile;
- execution selection.

Agent runtime driver surfaces:

- `local_cli`;
- `openai_agents_sdk`;
- `strands_agents_sdk`.

Driver stream events may include:

- driver selected;
- runtime manifest snapshot;
- context assembly;
- runtime tools projected;
- context inspection;
- continuation loaded;
- handoff package created;
- guardrail;
- tool call;
- model trace;
- model started;
- reasoning delta;
- text delta;
- output created;
- workflow observation recorded.

## Phase 12. Legacy Model Stream Fallback

If unified runtime driver is disabled or unavailable, model reply uses:

```text
generateAgentReply.conduct(...)
consumeLegacyStream(...)
PromptRunTextStreamOutcome
completeResponse(...)
```

The fallback keeps existing model streaming behavior available while unified runtime driver adoption remains optional.

## Phase 13. Socket Publication

Primary publisher:

- `ChatPromptClientPublisherService`

Reply events:

| Publisher method | Socket event |
|---|---|
| `replyStarted` | `chat_reply_started` |
| `replyDelta` | `chat_reply_delta` |
| `reasoningDelta` | `chat_reasoning_delta` |
| `traceEvent` | `chat_trace_event` |
| `replyCompleted` | `chat_reply` |
| `replyError` | `chat_reply_error` |

Coordination/status events are also published through the same gateway publisher family.

## Current Phase Framework Position

The current AI response flow does not yet execute a persisted Loop/Phase lifecycle.

Current Phase-related material is read-only or report-only:

- `agent-runtime` exposes phase pattern, capability, interruption, configuration, artifact, observation, and telemetry snapshots through read models.
- `conversation` exposes route expectation and coordination evidence through read models.
- `chat-gateway` exposes prompt-run phase, capability, observation, and route expectation projections.

These projections describe the flow.
They do not yet control the flow.

## Extension Guardrails

- Do not change socket event names or payloads without lifecycle hardening approval.
- Do not add persisted `LoopRun` or `PhaseRun` roots in the first slice.
- Do not make report-only checks block execution.
- Do not let `conversation` construct runtime packages.
- Do not let `chat-gateway` recalculate route meaning or runtime readiness.
- Do not let `agent-runtime` own websocket publication or conversation intent classification.

