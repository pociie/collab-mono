# Chat Gateway Domain Collaboration Interface Draft

## Purpose

This draft refines the boundary from
[chat-gateway-responsibility-boundary.md](./chat-gateway-responsibility-boundary.md)
into interface-oriented design guidance for `apps/components/chat-gateway`.

The goal is not to create an interface for every gateway class.
The goal is to identify where prompt-run mediation, route mediation, pre-execution interruption, workspace approval, coordination, status projection, and transport publishing should collaborate so that gateway application use cases become thinner and the module stops duplicating `conversation` or `agent-runtime` responsibilities.

This document follows the guidance in
[typescript-interface-usecase-design](../../../artifacts/agents/engineering/skill/source-driven-development/references/typescript-interface-usecase-design.md).

## Design Position

`chat-gateway` should expose service capabilities through websocket, CQRS, and application use cases, but the reusable gateway collaboration should be modeled around domain objects.

The design should follow these rules:

- Root objects are concrete domain objects that protect gateway-owned lifecycle transitions.
- Entities are concrete objects owned and mutated through their root.
- Value objects are concrete by default.
- Interfaces are introduced only for polymorphic behavior, replaceable policies, domain service contracts, or outbound ports.
- Policies express judgment and do not mutate state.
- Domain services coordinate aggregate snapshots, policy results, refs, or value objects.
- Factories create or rehydrate root objects only.
- Cross-module collaboration uses snapshots, references, read models, or domain events.
- Application use cases load collaborators, call policies/services, ask roots to transition, persist or register state, and publish projections.

The code names should express domain concepts only.
DDD role terms such as aggregate root, policy, domain service, and value object should be used in documentation and review language, not forced into every runtime object name.

## Aggregate Read Method Rule

Gateway root public methods should be separated into transition methods and read methods.

Transition methods:

- change gateway-owned state;
- preserve lifecycle invariants;
- return `void`;
- collect events or expose event snapshots through separate read methods when needed.

Read methods:

- do not change state;
- answer a gateway domain question instead of exposing raw internal state;
- return domain-named value objects, snapshots, refs, or decision objects;
- prefer value objects when the result is reused inside `chat-gateway`;
- use snapshots for persistence, client projection, cross-module collaboration, or transport delivery;
- avoid returning mutable internal entities, arrays, raw status strings, or reusable boolean decisions.

Primitive booleans are acceptable for narrow private guard helpers.
When a public read result is reused by a policy, domain service, use case, projector, or transport adapter, it should be promoted into a value object that carries the domain meaning.

Examples:

```ts
// Avoid public primitive decisions.
run.canStartRuntime(): boolean;
interruption.keepsRunWaiting(): boolean;
negotiation.isResolved(): boolean;

// Prefer domain read objects.
run.executionReadiness(): PromptRunExecutionReadiness;
interruption.waitingState(): PreExecutionWaitingState;
negotiation.settlement(): NegotiationSettlement;
```

Candidate read value objects:

| Root                       | Read method            | Returned value object              | Reused by                                                        |
| -------------------------- | ---------------------- | ---------------------------------- | ---------------------------------------------------------------- |
| `PromptRun`                | `executionReadiness()` | `PromptRunExecutionReadiness`      | route execution, runtime preparation, pre-execution interruption |
| `PromptRun`                | `statusView()`         | `PromptRunStatusView`              | socket status snapshot, runtime inspection                       |
| `PromptRun`                | `streamState()`        | `PromptRunStreamState`             | reply streaming, trace projection                                |
| `PromptRoute`              | `executionAuthority()` | `RouteExecutionAuthority`          | runtime handoff, approval and negotiation opening                |
| `RoutingContext`           | `summary()`            | `RoutingContextSummary`            | structured route judgement, debug projection                     |
| `RoutingContext`           | `evidenceState()`      | `RoutingEvidenceState`             | context evidence continuation, metrix observer                   |
| `PreExecutionInterruption` | `waitingState()`       | `PreExecutionWaitingState`         | run patching, approval waiting response                          |
| `WorkspaceApproval`        | `resolutionState()`    | `WorkspaceApprovalResolutionState` | CQRS handler, workspace edit workflow                            |
| `NegotiationSession`       | `settlement()`         | `NegotiationSettlement`            | coordination resolution workflow, run continuation               |
| `RunStatus`                | `publicView()`         | `RunStatusView`                    | websocket snapshots, runtime inspection                          |

## Interface Selection Rules

Use an interface when at least one of these is true:

- multiple behavior implementations are expected;
- a policy must be replaceable by workspace, team, runtime, provider, or environment configuration;
- a domain service coordinates multiple snapshots or refs and should be injected into application use cases;
- the implementation depends on composition-selected collaborators;
- the contract represents an outbound adapter boundary;
- a transport projection can be emitted through multiple publishers.

Avoid an interface when:

- the object is a root whose invariants must be protected by concrete behavior;
- the object is a simple value object with no behavioral variation;
- the interface only mirrors a DTO shape;
- the name describes implementation flow instead of gateway domain language.

## Contract Placement Rules

`chat-gateway` must not use neutral shared-contract folders to avoid deciding
ownership. Each shape should be placed where its concept belongs.

- Gateway-owned values that are reused by use cases, projections, stores,
  publishers, or policies should live in `domain/**` as domain-named refs,
  value objects, snapshots, records, views, decisions, or settlements.
- Exported domain object shapes should be interfaces so snapshots, records,
  projections, command objects, and read objects are explicit extension points
  for gateway collaboration. Keep `type` aliases for discriminated unions,
  literal unions, intersections, mapped types, indexed-access types, and other
  derived type expressions.
- Inbound port request/response shapes may live in
  `application/ports/inbound/**` when they are specific to one exposed use-case
  capability.
- Inbound command requests that represent a service capability, such as
  `SubmitPromptRequest`, should be interfaces so use cases and transport
  adapters depend on an explicit command contract. Use type aliases for unions,
  intersections, or narrow derived values rather than primary command objects.
- Outbound port request/response shapes may live in
  `application/ports/outbound/**` when they describe an adapter collaboration
  boundary.
- Object-shaped outbound collaboration contracts should be interfaces when
  they represent a capability or persisted collaboration handle, such as
  `SessionPersistence` or `PromptRunLookup`. Use type aliases for unions,
  intersections, and narrow value expressions, not as alias-only object
  contracts.
- Runtime-owned review/read-model results, such as
  `ContextSufficiencyVerdict`, should be imported from the gateway runtime
  read-model port instead of being redefined in local outbound ports. Local
  adapter ports may still define narrower request or raw review-result shapes
  when they represent what an adapter must produce before the runtime-owned
  verdict is assembled.
- Runtime-owned context vocabulary, such as `LoadedContextItem` and
  `ContextInspectionStatus`, should also flow through the gateway runtime
  read-model port. The context reviewer port may describe the review capability
  and local result shape, but it should not redefine loaded context or
  inspection status objects.
- Runtime-owned agent selection read models, such as `ChatRuntimeAgentClaim`,
  should not be renamed into route-specific aliases such as
  `ModelReplyRuntimeClaim`, `WorkspaceEditRuntimeClaim`,
  `StatusReportRuntimeClaim`, `PromptRunRuntimeClaim`, or
  `PromptRunRouteExecutionClaim`. If chat-gateway only passes the claim through
  to runtime preparation, use `ChatRuntimeAgentClaim` directly through the
  runtime port. If chat-gateway needs to answer a gateway-owned question from
  the claim, promote that behavior into a prompt-run domain value object such as
  a readiness, binding, projection, or settlement.
- Client projection capabilities may live in `application/ports/client/**`
  when they describe socket/client registration or emission contracts.
- Client collaboration roles and inbound request roles should be expressed as
  explicit interfaces when the local name has gateway meaning. Avoid
  `type LocalRole = OtherPort` aliases for names such as run client,
  negotiation client, approval client, or cancellation request.
- External feature-owned concepts must be imported from explicit public
  surfaces such as `@collab/feature-conversation/inbound`,
  `@collab/feature-conversation/read-model`,
  `@collab/feature-agent-runtime/read-model`, or
  `@collab/feature-agent-runtime/runtime-orchestration`.
- Gateway domain objects should depend on external feature read-model surfaces
  only. Inbound capabilities, composition factories, and runtime orchestration
  drivers belong to application ports or composition wiring, not domain
  objects.
- Gateway domain projection inputs that adapt external read-models should use
  gateway domain names, such as `PromptRunRuntimePreparationTraceItem`, instead
  of redefining external names like `RuntimePreparationTraceItem`.
- Port files may alias canonical domain/public-surface types only when the
  alias is part of that port's collaboration vocabulary. Alias-only shared
  folders such as `application/contracts` or `application/ports/run` should not
  exist.

Examples:

```ts
// Prefer direct domain value use inside gateway collaborations.
import type { WorkspaceEditApprovalRequest } from '../../../domain/prompt-run/index.js';
import type { CoordinationRequest } from '../../../domain/coordination/index.js';

// Prefer explicit external public surfaces for foreign runtime contracts.
import type { AgentRuntimeDriver } from '@collab/feature-agent-runtime/runtime-orchestration';
```

## External Use-Case Capability Map

| Capability                           | Participating domains                                     | Root candidate                 | Output                                         |
| ------------------------------------ | --------------------------------------------------------- | ------------------------------ | ---------------------------------------------- |
| Accept a chat prompt                 | Prompt Run, Routing Context, Conversation Bridge          | `PromptRun`                    | opened run, request ref, task ref              |
| Assemble routing material            | Routing Context, Quality Evidence, Runtime Profile        | `RoutingContext`               | structured routing context snapshot            |
| Bridge conversation route to runtime | Prompt Route, Prompt Run, Runtime Bridge                  | `PromptRoute` plus `PromptRun` | route execution handoff                        |
| Start runtime execution              | Prompt Run, Runtime Bridge, Run Status                    | `PromptRun`                    | orchestrator/sub-agent run start, traces       |
| Handle pre-execution interruption    | Pre-Execution Interruption, Prompt Run, Client Projection | `PreExecutionInterruption`     | waiting or completed run patch                 |
| Resolve workspace approval           | Workspace Approval, Prompt Run, Client Projection         | `WorkspaceApproval`            | accepted, rejected, or cancelled run state     |
| Resolve negotiation or coordination  | Negotiation, Prompt Run, Context Evidence Continuation    | `NegotiationSession`           | settlement, continuation command               |
| Stream runtime activity              | Run Status, Prompt Reply, Client Projection               | `RunStatus`                    | socket event stream and final answer           |
| Inspect runtime state                | Run Status, Quality Observation, Coordination             | `RunStatus`                    | public inspection view                         |
| Recover continuation                 | Prompt Run, Session Continuation, Handoff Reload          | `PromptRun`                    | recovered request and context evidence command |

## Reusable Collaboration Domains

| Domain                     | Reused by                                                           | Notes                                                                   |
| -------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Prompt Run                 | all gateway prompt use cases                                        | owns service-facing run lifecycle and client-visible state              |
| Prompt Route               | route preparation, runtime handoff, negotiation                     | bridges conversation route contracts to runtime execution               |
| Routing Context            | structured routing, context debugging, RAG evidence                 | assembles gateway-local context material without owning route semantics |
| Pre-Execution Interruption | approval, handoff review, context request, guardrail                | represents the client-visible state before execution continues          |
| Workspace Approval         | workspace edit approval and rejection                               | mediates approval state and approved edit adapter invocation            |
| Negotiation                | route control, coordination response, context evidence continuation | collects and resolves user/sub-agent decisions                          |
| Run Status                 | runtime inspection, status snapshot, cancellation, quality          | projects orchestrator/sub-agent/client-visible run state                |
| Prompt Reply               | model reply, runtime reply, status report reply                     | normalizes reply delivery and completion                                |
| Session Continuation       | context evidence continuation, handoff reload                       | connects request refs, task refs, and continuation commands             |

## Candidate Bounded Contexts

### 1. Prompt Run Context

Root candidate:

- `PromptRun`

Participating objects:

- request ref;
- task ref;
- orchestrator run ref;
- sub-agent run refs;
- route ref;
- interruption ref;
- run lifecycle;
- cancellation reason;
- reply state;
- trace refs.

Collaboration role:

- own the gateway service lifecycle for a prompt run;
- mediate transitions from intake to routing, runtime, waiting, completion, failure, or cancellation;
- expose status and stream read objects for client projection.

Potential methods:

```ts
class PromptRun {
  open(input: PromptRunOpenInput): void;
  attachRoute(route: PromptRoute): void;
  attachRuntimeStart(start: RuntimeStart): void;
  waitFor(interruption: PreExecutionInterruption): void;
  recordReply(reply: PromptReply): void;
  complete(completion: PromptRunCompletion): void;
  fail(failure: PromptRunFailure): void;
  cancel(cancellation: PromptRunCancellation): void;

  executionReadiness(): PromptRunExecutionReadiness;
  statusView(): PromptRunStatusView;
  streamState(): PromptRunStreamState;
  snapshot(): PromptRunSnapshot;
}
```

The root should not expose mutable run arrays or transport DTOs.

### 2. Prompt Route Context

Root candidate:

- `PromptRoute`

Participating objects:

- conversation route contract snapshot;
- structured route judgement;
- routing recommendation decision;
- execution authority;
- coordination plan;
- runtime handoff ref.

Collaboration role:

- represent a settled route in gateway terms;
- decide whether the route can be handed to runtime preparation;
- expose route execution requirements without owning conversation route semantics.

Potential methods:

```ts
class PromptRoute {
  applyJudgement(judgement: StructuredRouteJudgement): void;
  attachCoordination(plan: RouteCoordinationPlan): void;
  authorizeExecution(authority: RouteExecutionAuthority): void;

  executionAuthority(): RouteExecutionAuthority;
  runtimeHandoff(): RouteExecutionHandoff;
  snapshot(): PromptRouteSnapshot;
}
```

`PromptRoute` should not classify user intent itself.
It should consume a route contract or judgement produced by `features/conversation` and gateway routing material.

### 3. Routing Context Mediation

Root candidate:

- `RoutingContext`

Participating objects:

- prompt content;
- attachments;
- context refs;
- workspace scope;
- active task state;
- agent capabilities;
- workflow topologies;
- tool capabilities;
- quality signals;
- routing knowledge evidence.

Collaboration role:

- assemble gateway-owned evidence used for routing and debugging;
- preserve enough source detail for inspection;
- avoid runtime context package construction.

Potential methods:

```ts
class RoutingContext {
  includeWorkspace(scope: WorkspaceScope): void;
  includeAgents(capabilities: AgentCapabilitySet): void;
  includeTools(capabilities: ToolCapabilitySet): void;
  includeQuality(signals: QualitySignalSet): void;
  includeKnowledge(evidence: RoutingKnowledgeEvidence): void;

  summary(): RoutingContextSummary;
  evidenceState(): RoutingEvidenceState;
  snapshot(): RoutingContextSnapshot;
}
```

`RoutingContext` should not decide the final route.
That remains a collaboration between routing material, structured judgement, and the `conversation` route contract.

### 4. Pre-Execution Interruption Context

Root candidate:

- `PreExecutionInterruption`

Participating objects:

- interruption kind;
- response text;
- detail payload;
- waiting state;
- run patch;
- trace intent;
- handoff review request;
- continuation requirement.

Collaboration role:

- represent what the client and run registry should see when execution cannot continue immediately;
- normalize guardrail, handoff review, context request, approval request, and stop outcomes.

Potential methods:

```ts
class PreExecutionInterruption {
  attachNegotiation(sessionRef: NegotiationSessionRef): void;

  waitingState(): PreExecutionWaitingState;
  replyDelivery(): PromptReplyDelivery;
  runPatch(): PreExecutionRunPatch;
  traceIntent(): PromptRunTraceIntent;
  snapshot(): PreExecutionInterruptionSnapshot;
}
```

The object may produce client-visible snapshots, but it should not emit socket events directly.

### 5. Workspace Approval Context

Root candidate:

- `WorkspaceApproval`

Participating objects:

- approval ref;
- workspace edit plan ref;
- requester run refs;
- risk summary;
- approval resolution;
- applied edit result.

Collaboration role:

- preserve pending approval state;
- settle acceptance or rejection;
- expose run patches and client projection data.

Potential methods:

```ts
class WorkspaceApproval {
  accept(resolution: WorkspaceApprovalResolution): void;
  reject(resolution: WorkspaceApprovalResolution): void;
  cancel(cancellation: WorkspaceApprovalCancellation): void;

  resolutionState(): WorkspaceApprovalResolutionState;
  runImpact(): WorkspaceApprovalRunImpact;
  snapshot(): WorkspaceApprovalSnapshot;
}
```

The root should not apply file edits itself.
Approved edit application belongs to an outbound workspace adapter after the root has settled the approval.

### 6. Negotiation Context

Root candidate:

- `NegotiationSession`

Participating objects:

- session ref;
- recommended action;
- rounds;
- responses;
- responder refs;
- resolution;
- continuation command ref.

Collaboration role:

- collect user or sub-agent responses;
- resolve the selected action;
- expose coordination projection and continuation requirements.

Potential methods:

```ts
class NegotiationSession {
  submit(response: CoordinationResponse): void;
  resolve(resolution: CoordinationResolution): void;
  reject(resolution: CoordinationResolution): void;

  settlement(): NegotiationSettlement;
  coordinationView(): CoordinationView;
  snapshot(): NegotiationSessionSnapshot;
}
```

The root should not mutate `conversation` coordination objects directly.
It should hold refs or snapshots and return gateway settlement objects.

### 7. Run Status Context

Root candidate:

- `RunStatus`

Participating objects:

- orchestrator run snapshots;
- sub-agent run snapshots;
- pending approvals;
- active negotiations;
- recently resolved negotiations;
- quality snapshots;
- trace entries;
- cancellation state.

Collaboration role:

- build the public run status view;
- normalize cancellation and completion visibility;
- produce runtime inspection output.

Potential methods:

```ts
class RunStatus {
  includeApprovals(approvals: PendingApprovalSet): void;
  includeNegotiations(negotiations: NegotiationSet): void;
  includeQuality(quality: QualitySnapshot): void;

  publicView(): RunStatusView;
  inspection(): RuntimeInspection;
  snapshot(): RunStatusSnapshot;
}
```

`RunStatus` should not own the low-level registry implementation.
It should project from run registry snapshots and related gateway state.

## Domain Object Role Table

| Object                        | DDD role                | Collaboration role                    | Responsibilities                                             |
| ----------------------------- | ----------------------- | ------------------------------------- | ------------------------------------------------------------ |
| `PromptRun`                   | root                    | gateway prompt lifecycle owner        | open, route, wait, execute, complete, fail, cancel           |
| `PromptRoute`                 | root or entity          | route mediation owner                 | bridge route contract to runtime execution authority         |
| `RoutingContext`              | root                    | routing material owner                | assemble evidence and expose summaries                       |
| `PreExecutionInterruption`    | root or value object    | waiting/completion projection owner   | convert interruption into run patch, reply, trace            |
| `WorkspaceApproval`           | root                    | approval lifecycle owner              | settle workspace edit approval and expose run impact         |
| `NegotiationSession`          | root                    | coordination mediation owner          | collect responses and produce settlement                     |
| `RunStatus`                   | root or projection root | client status owner                   | produce runtime inspection and socket snapshot views         |
| `PromptReply`                 | value object            | reply delivery descriptor             | chunk, completion, and final answer projection               |
| `RouteExecutionAuthority`     | value object            | route execution decision              | explain whether runtime handoff may proceed                  |
| `PromptRunExecutionReadiness` | value object            | run readiness decision                | expose blockers and execution allowance                      |
| `PreExecutionWaitingState`    | value object            | interruption result                   | explain waiting vs completed state                           |
| `NegotiationSettlement`       | value object            | resolution result                     | expose continuation, cancellation, or approval effects       |
| `GatewayPublisher`            | domain service contract | client event publication coordination | publish snapshots without leaking socket objects into domain |
| `PromptRunFactory`            | factory                 | root creation and rehydration         | create or rehydrate `PromptRun` only                         |

## Bounded Context Composition

| Bounded context   | Root                       | Collaborators                                           | Cross-module inputs                                                  | Public outputs                          |
| ----------------- | -------------------------- | ------------------------------------------------------- | -------------------------------------------------------------------- | --------------------------------------- |
| Prompt Run        | `PromptRun`                | `PromptRoute`, `PromptReply`, `RunStatus`               | conversation route snapshot, runtime preparation output              | run snapshot, status view, stream state |
| Routing Mediation | `RoutingContext`           | route judgement, knowledge evidence, quality signals    | team settings, runtime profile, RAG evidence, quality snapshot       | routing context snapshot, summary       |
| Route Execution   | `PromptRoute`              | execution authority, coordination plan, runtime handoff | conversation route contract, runtime readiness output                | route execution handoff                 |
| Interruption      | `PreExecutionInterruption` | reply delivery, run patch, trace intent                 | context review, approval decision, runtime gate result               | interruption snapshot, run patch        |
| Approval          | `WorkspaceApproval`        | edit plan, run impact, approval resolution              | workspace edit plan, pending approval command                        | approval snapshot, run impact           |
| Negotiation       | `NegotiationSession`       | settlement, coordination view, continuation             | conversation coordination snapshot, runtime continuation requirement | settlement, coordination projection     |
| Status Projection | `RunStatus`                | approvals, negotiations, quality, traces                | run registry snapshots, quality observation                          | public status view, inspection output   |

## Cross-Module Collaboration Rules

Allowed:

- store refs to conversation request, task, coordination, route, and adjustment objects;
- consume conversation route contract snapshots;
- consume runtime preparation results, runtime trace records, and quality snapshots;
- pass workspace and context refs through outbound ports;
- publish client-visible snapshots through gateway publishers;
- call `features/conversation` and `features/agent-runtime` through inbound ports or composition surfaces.

Forbidden:

- mutate conversation domain objects from gateway roots;
- inspect and reinterpret internal runtime aggregate state;
- expose Socket.IO, Dapr, filesystem, SDK, CLI, or model client objects to gateway domain objects;
- duplicate route governance, coordination approval, runtime confidence, context sufficiency, or tool policy logic in gateway use cases;
- let factories return policies, services, adapter clients, or decisions.

## Factory Direction

Factories should create or rehydrate root objects only.

Preferred:

```ts
export interface PromptRunFactory {
  create(input: PromptRunCreateInput): PromptRun;
  rehydrate(snapshot: PromptRunSnapshot): PromptRun;
}
```

Avoid:

```ts
export interface PromptRunFactory {
  assessReadiness(input: PromptRunReadinessInput): PromptRunExecutionReadiness;
  publisher(): GatewayPublisher;
}
```

Judgment belongs to policies or domain services.
Publication belongs to a publisher contract.

## Policy Direction

Gateway policies should answer gateway-owned questions only.

Candidate policies:

- `PromptRunReadinessAssessment`: determines whether gateway run state can move to runtime execution.
- `RouteExecutionAuthorityAssessment`: determines whether a conversation route snapshot can be bridged into runtime handoff.
- `InterruptionWaitingAssessment`: determines whether an interruption keeps the run waiting or completes it.
- `WorkspaceApprovalResolutionAssessment`: determines run impact after approval acceptance or rejection.
- `NegotiationContinuationAssessment`: determines whether resolution resumes, cancels, or waits for more evidence.
- `RunVisibilityAssessment`: determines which internal run details can appear in client snapshots.

These policies should return decision value objects.
They should not mutate roots, emit socket events, or call adapters.

## Domain Service Direction

Gateway domain services coordinate snapshots, refs, policies, and root transitions.

Candidate services:

- `PromptRunOpening`: opens a run from a chat prompt request and conversation route result.
- `RouteExecutionPreparation`: coordinates route, runtime preparation input, and run readiness.
- `PreExecutionSettlement`: translates interruption outcomes into run transitions and client projection objects.
- `WorkspaceApprovalSettlement`: coordinates approval resolution, run impact, and workspace adapter command input.
- `NegotiationResolution`: coordinates negotiation settlement, run patches, and continuation command creation.
- `RunStatusProjection`: builds public status and runtime inspection snapshots from registry state.

Domain services should return value objects, decisions, aggregate create input, or command objects to be applied to roots.
They should not hide root state mutation behind generic DTO transformation.

## Application Use-Case Thinning Plan

### Current pressure

`ChatPromptWorkflowService` directly coordinates many concerns:

- workspace root resolution;
- conversation route request;
- team model settings;
- model and runtime client factories;
- runtime profile and artifact readers;
- routing knowledge retrieval;
- context review;
- document reading and workspace edit application;
- session persistence;
- handoff reload requests;
- run registry;
- approvals;
- negotiations;
- client publishing.

`ChatGateway` also mixes transport handling with negotiation resolution, approval resolution, cancellation, session search, status snapshot assembly, and workflow modification parsing.

### Target shape

Application use cases should move toward this flow:

```ts
const run = promptRunFactory.create(openingInput);
const routingContext = routingContextAssembly.assemble(requestSnapshot);
const route = routeMediation.prepare({
  run: run.snapshot(),
  routingContext: routingContext.snapshot(),
});

run.attachRoute(route);

const readiness = run.executionReadiness();
if (!readiness.accepted()) {
  const interruption = preExecutionSettlement.settle(readiness);
  run.waitFor(interruption);
  publisher.publish(run.statusView());
  return;
}

const execution = runtimeBridge.prepare(route.runtimeHandoff());
run.attachRuntimeStart(execution.start());
publisher.publish(run.statusView());
```

This shape keeps use cases as orchestration.
Business meaning moves into root objects, policies, and domain services.

## Public Facade Direction

The service should expose explicit gateway capabilities rather than broad workflow objects.

Candidate application capabilities:

- `OpenPromptRun`
- `SubmitPrompt`
- `ResumePromptRun`
- `ResolveWorkspaceApproval`
- `SubmitCoordinationResponse`
- `ResolveNegotiation`
- `CancelPromptRun`
- `InspectRuntime`
- `SearchSessionMemory`
- `ParseWorkflowModification`

These capabilities may be implemented by Nest providers, but the public names should describe service behavior rather than implementation flow.

## Validation And Governance

Automatable checks:

- `apps/components/chat-gateway/domain/**` must not import `@nestjs/*`, `socket.io`, `@dapr/*`, `fs`, `path`, SDK, CLI, or model driver packages.
- `apps/components/chat-gateway/domain/**` must not import concrete outbound adapters.
- `apps/components/chat-gateway/adapters/inbound/**` should delegate to application use cases and avoid direct prompt-run settlement logic.
- `apps/components/chat-gateway/adapters/outbound/**` should implement outbound/client ports and must not import use-case implementations, inbound adapters, or composition wiring.
- `apps/components/chat-gateway/application/use-cases/**` should use conversation/runtime ports rather than importing deep implementation files from feature modules.
- `apps/components/chat-gateway/**` should not use `Parameters<>`,
  `ReturnType<>`, `Pick<>`, or `typeof implementation` aliases to derive
  reusable collaboration contracts from concrete methods or DTO fragments.
  Transport adapters should use public inbound request/response types, and
  composition providers should use explicit collaboration port types.
- factories under gateway domain should return root objects only.
- reusable public read decisions should be represented as value objects or snapshots.

Current alignment notes:

- websocket conversation handlers now depend on named conversation inbound
  request/response concepts such as `InstructionReception`,
  `ExecutionHaltSettlement`, and `DiscussionClosure` instead of extracting
  method input and return types from use-case interfaces.
- conversation composition wiring now imports explicit collaboration types
  such as `ChatComposition`, `InstructionProcessor`, `WorkflowRegistry`,
  `EngineShareSessionRecorder`, and `EventPublisher` instead of deriving
  provider signatures from `composeConversationModule`.
- the MCP descriptor approval cache adapter now names its cache key identity
  instead of deriving a key input with a DTO `Pick`.
- websocket runtime inspection, session search, workflow modification proposal,
  and run status snapshot handlers now delegate client projection to gateway
  application capabilities and publisher roles. The inbound websocket adapter
  no longer shapes those socket payloads directly, while the outbound socket
  publisher preserves the existing event names and payload shapes.
- workspace approval decision flow now depends on a gateway application
  `WorkspaceApprovalResolutionRequester` and
  `WorkspaceApprovalResolutionRequest`. The CQRS
  `ResolveWorkspaceApprovalCommand` is kept in the inbound adapter boundary and
  is created by composition, so approval application logic no longer constructs
  transport command objects directly.
- approval and coordination application workflows now collaborate through
  role interfaces instead of concrete workflow service constructor types.
  Examples include `WorkspaceApprovalResolutionApplier`,
  `WorkspaceApprovalConclusionApplier`, `CoordinationResolutionApplier`,
  `CoordinationStatusReader`, and `CoordinationContinuationRequests`. This
  keeps orchestration behavior unchanged while making the service collaboration
  language visible in code.
- the workspace approval CQRS command handler now delegates to
  `WorkspaceApprovalResolutionRequestWorkflowService` instead of resolving
  approval state, conversation coordination approval, and event publication
  directly. Composition adapts `ResolveCoordinationApproval` and `EventBus`
  into gateway roles, preserving the existing CQRS command and resolved-event
  payloads while keeping transport framework details outside application code.
- run projection ports now describe gateway projection behavior instead of
  accepting raw socket event names. `RunGatewayPublisher` exposes
  `orchestratorRunStarted`, `orchestratorRunUpdated`,
  `subAgentRunStarted`, `subAgentRunUpdated`, `runTraceRecorded`, and
  `runtimeManifestSnapshotRecorded`; the concrete socket adapter is the only
  place that maps those roles to `orchestrator_run_*`, `sub_agent_run_*`,
  `run_trace_event`, and `runtime_manifest_snapshot` event names.
- workspace approval resolved event handlers now delegate socket projection to
  `ChatSocketEmitterService.approvalUpdated(...)` instead of passing raw
  `approval_updated` event names through inbound CQRS handlers.
- workspace approval use cases now live under named approval boundaries:
  `approvals/registry` owns pending approval state, `approvals/conclusion`
  applies gateway-visible run/client conclusion effects,
  `approvals/resolution` resolves approval requests and coordination
  settlement, and `approvals/workflow` exposes the public decision/application
  workflow services. Adapters and composition providers depend on those focused
  boundaries instead of importing all approval helpers from a flat approvals
  folder.
- negotiation and coordination use cases now live under named mediation
  boundaries: `negotiation/registry` owns active and resolved negotiation
  session state, `negotiation/settlement` applies coordination resolution
  effects to runs and client replies, `negotiation/resolution` translates a
  resolved session into settlement, and `negotiation/workflow` exposes the
  public coordination workflow used by websocket handlers. Chat prompt,
  composition, and adapters now import those focused boundaries directly.
- the coordination domain now keeps its public export surface at
  `domain/coordination/index.ts`, while internal files are grouped by gateway
  domain concern: `outcome`, `session`, `request`, `resolution`, and
  `response`. Application code still collaborates through the index snapshot
  surface, but the domain folder now reflects the negotiation/coordination
  concepts described by this document.
- prompt-run pre-execution interruption objects now live under
  `domain/prompt-run/pre-execution`. The prompt-run public index still exposes
  the same interruption and low-confidence/guardrail block concepts, while the
  domain folder starts to separate execution-before-runtime decisions from the
  broader prompt-run model.
- prompt-run route objects now live under `domain/prompt-run/route`. This
  groups conversation route projection, route control, execution authority,
  routed prompt requests, structured-router judgement/settlement, route
  coordination plans, and routing recommendation decisions behind the existing
  prompt-run public index while keeping route mediation distinct from runtime,
  context, approval, and reply concerns.
- prompt-run context objects now live under `domain/prompt-run/context`. This
  groups routing context assembly, context evidence projection/inspection,
  evidence materialization, prompt context rendering, hydration, continuation
  recovery, coordination response evidence, and routing knowledge evidence
  behind the existing prompt-run public index. Route and status objects now
  depend on the named context boundary instead of sharing those files from the
  prompt-run root folder.
- prompt-run workspace edit objects now live under
  `domain/prompt-run/workspace-edit`. This groups workspace access boundary,
  planning, approval request lifecycle, approval readiness/gate/review,
  approval negotiation, waiting settlement, approval conclusion, and approval
  path decisions behind the existing prompt-run public index. The domain folder
  now mirrors the gateway-owned workspace approval mediation responsibility
  without changing the application approval workflows.
- prompt-run runtime objects now live under `domain/prompt-run/runtime`. This
  groups runtime access readiness, claim projection/readiness/binding,
  driver requirements/selection, runtime preparation projection/settlement,
  runtime stream and trace projection, runtime text generation outcome,
  runtime artifact overlay/settlement, artifact override projection, and
  available model execution behind the existing prompt-run public index.
  Context, route, workspace edit, and orchestration trace objects now depend on
  that named runtime boundary instead of sharing runtime files from the
  prompt-run root folder.
- prompt-run dynamic workflow companion objects now live under
  `domain/prompt-run/dynamic-workflow`. This groups companion contract,
  companion run settlement, turn projection, preparation readiness, primary
  output, and companion type declarations behind the existing prompt-run public
  index. The context boundary keeps the dynamic workflow context reference and
  depends on the companion types through this named dynamic workflow boundary.
- prompt-run reply and status projection objects now live under
  `domain/prompt-run/reply`. This groups prompt reply delivery, final answer
  settlement, model reply description, public status view, status report,
  status view, text response completion, and text stream outcome behind the
  existing prompt-run public index. Pre-execution and workspace edit objects now
  depend on that named reply boundary for delivery and final-answer decisions.
- prompt-run lifecycle objects now live under `domain/prompt-run/lifecycle`.
  This groups run start, lifecycle status, transition persistence, cancellation
  request/guard/patches, failure message, and failure settlement behind the
  existing prompt-run public index. Context, route, runtime, pre-execution,
  workspace edit, reply, manifest, and negotiation projection objects now depend
  on that named lifecycle boundary for run identity and transition concepts.
- prompt-run cross-cutting projection and support objects now live under named
  folders instead of the prompt-run root. `domain/prompt-run/projection` owns
  consensus report projection, manifest projection, negotiation opening trace
  projection, orchestration trace planning, and sub-agent output inspection.
  `domain/prompt-run/support` owns system prompt rendering and MCP descriptor
  approval material, while `domain/prompt-run/snapshot` owns the conversation
  read-model snapshot bridge. The prompt-run root now contains only
  `index.ts`, so new prompt-run domain files should be placed under a named
  boundary before being exported.
- prompt-run application use cases now consume agent-runtime inbound contracts
  through the gateway-local `chat-runtime-use-case-ports` boundary. The
  feature-runtime public inbound package is still imported at the gateway port
  boundary, but individual prompt workflows no longer depend on that external
  module entry directly.
- prompt-run application use cases now consume agent-runtime read-model
  contracts through the gateway-local runtime outbound port surface. The
  `runtime-read-model` port re-exports the immutable runtime snapshots and
  policy types needed for mediation, so prompt workflows no longer import the
  agent-runtime read-model package directly.
- run-quality domain objects now consume agent-runtime observation and handoff
  reload snapshots through a local `run-quality-runtime-snapshots` boundary.
  This keeps the quality domain language stable while preserving collaboration
  with runtime read-model snapshots.
- run-quality domain objects now consume conversation routing observation
  snapshots through a local `run-quality-conversation-snapshots` boundary,
  keeping route recommendation projection isolated from the conversation
  package entry.
- prompt-run domain objects now consume agent-runtime runtime snapshots and
  policy types through a local `prompt-run-runtime-snapshots` boundary. Route,
  continuation, approval, consensus, and runtime access objects can collaborate
  with runtime snapshots without each object importing the agent-runtime
  read-model entry directly.
- prompt-run domain objects now consume conversation route, continuation,
  control-surface, and structured judgement snapshots through a local
  `prompt-run-conversation-snapshots` boundary. This preserves cross-module
  collaboration through immutable conversation read models while avoiding
  external package imports scattered across prompt-run objects.
- application use cases now consume conversation route request and read-model
  snapshots through the gateway-local `chat-conversation-use-case-ports`
  boundary. Approval, continuation, opening, context readiness, and negotiation
  workflows can collaborate with conversation contracts without importing the
  conversation read-model package directly.
- `ROUTE_INSTRUCTION_REQUEST` and `RouteInstructionRequest` now belong to
  `chat-conversation-use-case-ports`, while `chat-runtime-use-case-ports`
  exposes only runtime execution, planning, negotiation, and model interaction
  contracts. This keeps route instruction mediation aligned with the
  conversation collaboration boundary instead of the runtime boundary.
- coordination domain objects now consume conversation coordination snapshots
  through a local `coordination-conversation-snapshots` boundary. Negotiation
  session projection and adjustment materialization still preserve the
  conversation read-model payload shape, but the coordination domain no longer
  scatters direct imports from the conversation package entry.
- gateway-wide service refs, snapshots, and port models now derive conversation request, task,
  coordination, control-surface, artifact expectation, and runtime negotiation
  session types from gateway-local inbound port boundaries. Shared service
  value declarations no longer import conversation or agent-runtime package entries
  directly.
- websocket adapters, CQRS workspace approval events, and composition providers
  now consume conversation inbound/read-model contracts through the
  gateway-local `chat-conversation-use-case-ports` boundary. The concrete
  conversation composition package remains at the provider assembly edge, while
  transport and provider signatures no longer import conversation package
  entries directly.
- runtime outbound ports and runtime-facing adapters now consume agent-runtime
  read-model contracts through the gateway-local `runtime-read-model` surface.
  Runtime use-case contracts remain isolated in `chat-runtime-use-case-ports`,
  so agent-runtime package entries are visible only at explicit collaboration
  boundaries and domain snapshot boundary files.
- shared gateway service refs, snapshots, and port models are now split by gateway concern:
  context refs, conversation refs, workspace edit plans, approval requests,
  coordination sessions, run projections, and runtime manifest snapshots.
  The actual type declarations now follow the module responsibilities described
  by this document instead of living in one mixed contract file.
- application port contracts and transport/outbound adapters now import those
  concern-specific gateway files directly instead of depending on the
  former compatibility facade. Port and adapter boundaries now name their
  actual collaboration concern in code.
- application use cases now also consume the concern-specific gateway
  files directly. The previous `application/services/types.ts` facade has been
  removed because no production code or tests import it anymore.
- the unused workspace edit plan service wrapper was removed. The workspace edit
  structured-output schema is provided by the prompt-run domain planning object,
  while git diff patch truncation now lives inside the concrete workspace edit
  adapter where it is applied.
- `PromptRunLookup` is now owned by the run outbound port boundary. Prompt
  composition can reuse that contract, but run ports and run store adapters no
  longer depend on the prompt composition helper as their type source.
- loaded-run presence checks are now expressed as `PromptRunPresenceLookup`
  under the run outbound port boundary. Context hydration can ask whether a run
  is already present without owning or naming cache implementation details.
- prompt-run context ref hydration now lives with the chat prompt use-case
  collaboration instead of the generic application service area. It still uses
  prompt-run domain hydration plans and outbound workspace/session ports, but
  its application placement reflects the actual workflow that owns it.
- context evidence inspection is now named as a prompt-run inspection
  collaboration. The previous generic context service wrapper has been moved
  beside the chat prompt workflow so its tests and API describe runtime
  inspection evidence instead of a miscellaneous service category.
- prompt composition now lives beside the chat prompt workflow as
  `prompt-run-prompt-composition`. The generic `application/services/prompt`
  category was removed, leaving shared service files to carry gateway value
  contracts only.
- shared gateway DTO/ref/snapshot declarations now live with their owning
  boundary instead of a mixed `application/contracts` area. Gateway-owned
  value snapshots live under the relevant domain object, while adapter-facing
  records and manifests live under the application port that owns the
  collaboration.
- route execution now receives run access through the named
  `PromptRunRouteExecutionRunAccess` contract instead of repeating
  `RunOpeningCollaboration & RuntimeClaimBindingCollaboration &
PromptRunLookupReader` at use-case boundaries.
- response completion flows now use named run collaboration contracts such as
  `RuntimeTextExecutionCollaboration`, `StatusReportCompletionCollaboration`,
  and `ModelReplyCompletionCollaboration`, so chat prompt use cases no longer
  repeat broad intersection types at their boundaries.
- run collaboration port definitions are now split by concern:
  `run-state-collaboration`, `run-response-collaboration`, and
  `workspace-edit-run-collaboration`. The previous `run-collaboration`
  compatibility facade has been removed after chat prompt use cases migrated to
  the more specific contracts.
- prompt-run local collaboration contracts are now split into
  `prompt-run-approval-collaborations`,
  `prompt-run-negotiation-collaborations`, and
  `prompt-run-status-collaborations`. The previous mixed
  `prompt-run-collaborations` file has been removed.
- status report response use cases and tests now live under
  `chat-prompt/status-report`. Route answering still depends on the public
  status report answer contract, but run opening, runtime preparation,
  interruption response, answer generation, and response completion are grouped
  as one prompt-run status projection collaboration instead of being scattered
  across the chat prompt root folder.
- model reply response use cases and tests now live under
  `chat-prompt/model-reply`. Route answering and model response settlement
  still depend on the public model reply answer/completion contracts, while run
  opening, runtime preparation, route-control negotiation opening,
  pre-execution interruption response, answer generation, and response
  completion are grouped as one prompt-run reply collaboration.
- pre-execution interruption use cases and tests now live under
  `chat-prompt/pre-execution`. Model reply, status report, and workspace edit
  flows depend on that shared interruption response boundary, while reply
  delivery, negotiation opening, settlement, and prompt-run interruption
  resolution stay grouped around the gateway-owned waiting state.
- workspace edit mediation use cases and tests now live under
  `chat-prompt/workspace-edit`. Route answering depends only on the public
  workspace edit approval readiness contract, while access boundary handling,
  planning preparation, runtime preparation, route-control negotiation,
  approval review, waiting response, consensus gate, and dynamic workflow review
  stay grouped as one gateway-owned workspace edit mediation boundary.
- runtime text streaming and completion helpers now live under
  `chat-prompt/runtime-text`, and dynamic workflow companion/materialization
  helpers now live under `chat-prompt/dynamic-workflow`. Model reply, status
  report, and workspace edit flows depend on those support boundaries instead
  of reaching across the chat prompt root folder.
- runtime manifest preparation and recording now live under
  `chat-prompt/runtime-manifest`. Runtime preparation, model reply, status
  report, runtime text, and workspace edit flows depend on that preparation
  boundary instead of sharing manifest recording helpers through the chat prompt
  root folder.
- prompt-run transition, trace, opening, and reasoning recording now live under
  `chat-prompt/prompt-run/recording`, and orchestrator run opening now lives
  under `chat-prompt/prompt-run/orchestrator`. `RunRegistryService` and
  execution context opening depend on those focused prompt-run lifecycle
  support boundaries instead of importing recording helpers from the chat prompt
  root folder.
- prompt-run context hydration, context evidence inspection, continuation
  recovery, and execution context opening/readiness now live under
  `chat-prompt/prompt-run/context`. Route execution preparation depends on the
  public execution context opening snapshot from that boundary instead of
  keeping context recovery and hydration files in the chat prompt root folder.
- prompt-run route answering, route collaboration readiness, route execution
  handoff, route execution readiness, and route execution preparation now live
  under `chat-prompt/prompt-run/route`. Submission and prepared route execution
  depend on that route boundary while model reply, status report, workspace edit,
  runtime readiness, and context boundaries remain separate collaborators.
- prompt-run runtime artifact readiness, material readiness, runtime execution
  readiness, runtime claim selection/binding/settlement, and runtime preparation
  now live under `chat-prompt/prompt-run/runtime`. Route, model reply, status
  report, and workspace edit flows depend on that runtime boundary instead of
  sharing runtime preparation helpers through the chat prompt root folder.
- prompt-run submission collaborators, workflow factory, workflow, and
  submission workflow service now live under `chat-prompt/prompt-run/submission`.
  Composition providers and `ChatPromptWorkflowService` depend on that submission
  boundary while route, runtime, failure, prepared execution, and context
  boundaries remain separate collaborators.
- prompt-run prepared execution flow and prepared route execution now live under
  `chat-prompt/prompt-run/prepared`. Submission, model reply, status report, and
  workspace edit flows depend on that prepared execution boundary instead of
  importing prepared execution helpers from the chat prompt root folder.
- prompt-run model execution collaboration and model readiness now live under
  `chat-prompt/prompt-run/model`, and prompt-run failure resolution/response now
  lives under `chat-prompt/prompt-run/failure`. Route readiness depends on the
  model boundary, while submission depends on the failure boundary.
- workspace edit planning preparation now keeps the public preparation flow in
  `WorkspaceEditPlanningPreparation`, while default collaborator assembly lives
  in `workspace-edit-planning-preparation-collaborators`. Pre-execution
  interruption response, route-control negotiation, runtime preparation, and
  plan creation remain behaviorally unchanged, but the workflow object no
  longer owns the default wiring details.
- workspace edit approval readiness now keeps access-boundary handling,
  planning preparation, and approval review sequencing in
  `WorkspaceEditApprovalReadiness`, while default collaborator construction
  lives in `workspace-edit-approval-readiness-collaborators`. The public
  `prepareWorkspaceEditApprovalReadiness` capability still accepts the same
  dependencies, but the workflow object no longer embeds the default
  preparation graph.
- prompt-run route collaboration readiness now keeps runtime material
  preparation, model execution availability, and structured route preparation
  sequencing in `PromptRunRouteCollaborationReadiness`, while default
  collaborator construction lives in
  `prompt-run-route-collaboration-readiness-collaborators`. This keeps routing
  mediation behavior unchanged but removes adapter/runtime dependency wiring
  from the workflow object.
- prompt-run route execution preparation now keeps execution context opening,
  runtime claim selection, and route execution handoff sequencing in
  `PromptRunRouteExecutionPreparation`, while default collaborator construction
  lives in `prompt-run-route-execution-preparation-collaborators`. This keeps
  route-to-runtime handoff behavior unchanged and leaves session, workspace,
  and runtime environment wiring outside the workflow object.
- prompt-run continuation rejection, final answer completion, started response,
  and unavailable response now live under `chat-prompt/prompt-run/response`.
  Prompt-run opening readiness, routing material readiness, and structured route
  readiness now live under `chat-prompt/prompt-run/readiness`. Submission,
  model, runtime, route, and reply completion flows depend on those response and
  readiness boundaries instead of importing small prompt-run helpers from the
  chat prompt root folder.
- run registry, run status workflow, and run cancellation workflow now live under
  `chat-prompt/run`; session search now lives under `chat-prompt/session`; and
  routing recommendation now lives under `chat-prompt/routing`. Websocket
  adapters and composition providers depend on those operational workflow
  boundaries instead of importing all run/session/routing workflow services from
  the chat prompt root folder.
- prompt-run approval, negotiation, and status collaboration contracts now live
  under `chat-prompt/prompt-run/collaboration`, and prompt composition helpers
  now live under `chat-prompt/prompt-run/prompt-material`. Model reply, status
  report, workspace edit, runtime manifest, route, and submission flows depend
  on those named prompt-run collaboration boundaries instead of sharing root
  helper files.
- structured prompt routing now lives under `chat-prompt/routing/structured`.
  Structured judgement and prompt route resolution remain an application
  mediation concern, while final route contract semantics continue to come from
  `conversation`.
- context evidence continuation now lives under
  `chat-prompt/prompt-run/context`; negotiation session opening now lives under
  `chat-prompt/negotiation`; and runtime execution preparation request creation
  now lives under `chat-prompt/runtime-manifest`. These moves keep continuation
  state, coordination session opening, and runtime manifest preparation aligned
  with their gateway-owned lifecycle boundaries.
- legacy model reply streaming and model response settlement now live under
  `chat-prompt/model-reply`. Status reporting may still reuse the stream
  consumer as a reply-generation collaborator, but the implementation is owned
  by the model reply boundary.
- the `chat-prompt` root now only keeps the request DTO/snapshot and
  `ChatPromptWorkflowService` entrypoint. New prompt-run support files should be
  placed under a named boundary folder before being imported by the entrypoint.
- run-quality domain objects now keep the public API at
  `domain/run-quality/index.ts`, while internal collaboration is grouped by
  `observation`, `snapshot`, and `handoff`. Runtime trace interpretation lives
  in observation objects, UI/store-facing quality summaries live in snapshot
  objects, and handoff reload request state lives in the handoff boundary.
- prompt-run composition now keeps `prompt-run.providers.ts` as a provider
  aggregator. Registry wiring, submission workflow collaboration wiring, and
  gateway-facing workflow wiring live in separate provider modules so the
  composition boundary remains a dependency wiring surface rather than a broad
  mixed factory file.
- runtime composition now keeps `runtime.providers.ts` as a provider aggregator.
  Agent-runtime collaboration ports, local runtime/model adapters, and
  session/handoff persistence adapters are grouped into separate provider
  modules so model execution preparation, adapter selection, and continuation
  storage wiring stay visible as distinct gateway collaboration seams.
- workspace approval composition now keeps `workspace-approval.providers.ts` as
  a provider aggregator. Approval workflow wiring and resolution/CQRS bridge
  wiring live in separate provider modules so accepting, rejecting, resolving,
  and publishing approval outcomes remain visible as different gateway seams.
- conversation composition now keeps `conversation.providers.ts` as a provider
  aggregator. External conversation module assembly, gateway capability token
  exposure, and coordination approval use-case wiring are grouped separately so
  `chat-gateway` consumes the conversation boundary without absorbing its
  domain model.
- chat prompt client publishing now keeps the injectable publisher as a port
  implementation, while reply stream, coordination/approval, and status/search
  socket event payloads are represented by small adapter-local socket event
  objects. This keeps client projection mapping visible without moving socket
  event names into gateway domain objects.
- chat workflow support composition now keeps `chat-workflow-support.providers.ts`
  as a provider aggregator. Client projection, context evidence, workspace
  adapters, and workflow parser wiring are grouped separately so shared support
  providers remain visible as adapter boundaries instead of a mixed utility
  provider file.
- prompt-run submission collaboration now keeps
  `prompt-run-submission-collaborators.ts` as the existing public collaboration
  entrypoint, while opening, route readiness, route execution preparation,
  runtime execution, failure response, presence lookup, and quality read view
  collaboration objects live in separate files. This keeps the submission
  workflow assembly readable without changing the prompt-run execution model.
- model reply and status report response workflows now keep their public
  response entrypoints, while default collaborator construction lives in
  response-collaborator files. The two response flows remain separate instead
  of being forced into a shared abstraction, because model answers and status
  reports carry different gateway collaboration responsibilities.
- workspace edit approval review now keeps
  `workspace-edit-approval-review-collaborators.ts` as the existing public
  collaboration entrypoint, while override port definitions and the default
  collaborator set live in separate files. This keeps approval review
  orchestration customizable in tests and composition without mixing port
  contracts with default collaborator construction.
- `RunRegistryService` remains the prompt-run registry facade, while opening,
  trace, reasoning, and transition recording collaborator creation now lives in
  `run-registry-recorders.ts`. This keeps run lookup, cancellation, quality
  snapshot, and status facade methods separate from recording collaborator
  construction.
- prompt-run cancellation readiness is now delegated to
  `PromptRunCancellationReadiness`, which translates run store cancellation
  state into the domain `PromptRunCancellationGuard` execution step. The
  registry remains behavior-compatible while the cancellation read decision has
  an explicit collaborator name.
- run status snapshot enrichment and public status view projection are now
  delegated to `RunRegistryStatusProjection`. It combines the run store status
  snapshot with quality observation and delegates public view projection back
  to the store, keeping the registry facade focused on routing calls to named
  collaborators.
- consensus trace emission is now delegated to
  `RunRegistryConsensusTraceEmission`. It loads the latest orchestrator run,
  collects consensus-capable sub-agent outputs, asks quality observation for a
  trace draft, and records the trace through the registry recorder callback
  without leaving that orchestration inline in `RunRegistryService`.
- model reply and status report answer generation now keep unified-runtime and
  legacy-stream execution decisions in their own answer generation objects,
  while default runtime text, legacy stream, completion, and public status view
  collaborators live in answer-generation collaborator files. This keeps the
  different answer-generation routes explicit without merging their domain
  responsibilities.
- prompt-run runtime material readiness now keeps runtime profile/team setting
  loading and artifact/routing material sequencing in
  `PromptRunRuntimeMaterialReadiness`, while default artifact and routing
  material preparer construction lives in
  `prompt-run-runtime-material-readiness-collaborators`. This keeps routing
  context mediation behavior unchanged while making composition-selected
  collaborators explicit.
- prompt-run route answering now keeps route target dispatch in
  `PromptRunRouteAnswering`, while default status-report, workspace-edit
  approval readiness, and model-reply answerer construction lives in
  `prompt-run-route-answering-collaborators`. This preserves the existing
  answer behavior while making route answer collaborators explicit and
  replaceable.
- prompt-run prepared route execution now keeps the started-response then
  route-answer sequence in `PromptRunPreparedRouteExecution`, while default
  started publisher and route answerer construction lives in
  `prompt-run-prepared-route-execution-collaborators`. This keeps route
  execution startup behavior unchanged while removing nested collaborator
  construction from the execution flow object.
- prompt-run runtime preparation now keeps runtime manifest request assembly in
  `PromptRunRuntimePreparation`, while default manifest preparation function
  selection lives in `prompt-run-runtime-preparation-collaborators`. This keeps
  runtime preparation behavior unchanged while making the manifest preparation
  collaborator explicit and replaceable.
- pre-execution interruption resolution now keeps interruption settlement,
  run patching, trace emission, and reply publication sequencing in
  `PreExecutionInterruptionResolution`, while default reply delivery and
  negotiation opening construction lives in
  `pre-execution-interruption-resolution-collaborators`. This keeps the
  gateway-visible interruption behavior unchanged while separating the
  collaborator graph from the settlement flow.
- runtime text response generation now keeps driver selection, stream
  consumption, and text outcome handling in `RuntimeTextResponseGeneration`,
  while default response completion construction lives in
  `runtime-text-response-generation-collaborators`. This keeps runtime text
  behavior unchanged while making the completion collaborator explicit.
- model reply response completion now keeps dynamic workflow companion
  materialization/execution, consensus trace emission, and final reply
  sequencing in `ModelReplyResponseCompletion`, while default sub-agent text
  completion and final answer completion construction lives in
  `model-reply-response-completion-collaborators`. This keeps model reply
  completion behavior unchanged while making completion collaborators
  replaceable.
- status report response completion now keeps unified/legacy completion
  sequencing and consensus merge handling in `StatusReportResponseCompletion`,
  while default sub-agent text completion and final answer completion
  construction lives in `status-report-response-completion-collaborators`. This
  keeps status report completion behavior unchanged while making completion
  collaborators replaceable.
- dynamic workflow run materialization now keeps preparation, companion run
  creation, and materialization summary tracing in
  `materializeDynamicWorkflowCompanionRuns`, while default companion
  materialization recording construction lives in
  `dynamic-workflow-run-materializer-collaborators`. This keeps companion
  materialization behavior unchanged while making the recording collaborator
  explicit.
- dynamic workflow companion run lifecycle now keeps begin, failure, and
  completion transitions in `DynamicWorkflowCompanionRunLifecycle`, while
  default text response completion construction lives in
  `dynamic-workflow-companion-run-lifecycle-collaborators`. This keeps
  companion run lifecycle behavior unchanged while making the completion
  collaborator explicit.
- prompt-run execution context readiness now keeps session persistence
  resolution, continuation recovery, and context hydration sequencing in
  `PromptRunExecutionContextReadiness`, while default context hydration
  construction lives in `prompt-run-execution-context-readiness-collaborators`.
  This keeps session continuation behavior unchanged while making the hydration
  collaborator explicit.
- prompt-run execution context opening now keeps context readiness followed by
  orchestrator run opening in `PromptRunExecutionContextOpening`, while default
  context readiness and orchestrator opening construction lives in
  `prompt-run-execution-context-opening-collaborators`. This keeps execution
  context opening behavior unchanged while separating the collaborator graph
  from the opening flow.
- prompt-run context readiness now keeps route context assembly and execution
  context preparation sequencing in `PromptRunContextReadiness`, while default
  execution context readiness construction lives in
  `prompt-run-context-readiness-collaborators`. The execution context readiness
  input is now an explicit named contract instead of a derived method
  parameter type, keeping collaboration contracts visible and governance
  friendly.
- prompt-run structured route readiness now keeps structured route preparation
  delegation in `PromptRunStructuredRouteReadiness`, while default structured
  route resolver selection lives in
  `prompt-run-structured-route-readiness-collaborators`. This keeps structured
  route behavior unchanged while making the resolver collaborator explicit.
- workspace edit approval review now keeps planning review, dynamic workflow
  review, consensus gate, negotiation opening, approval gate, and approval
  waiting sequencing in `WorkspaceEditApprovalReview`, while collaborator set
  construction lives in `workspace-edit-approval-review-context`. This keeps
  workspace approval review behavior unchanged while removing override/default
  collaborator assembly from the review flow object.
- workspace edit dynamic workflow review now keeps companion run
  materialization, handoff package id projection, and companion execution
  sequencing in `WorkspaceEditDynamicWorkflowReview`, while default companion
  materializer and runner selection lives in
  `workspace-edit-dynamic-workflow-review-collaborators`. This keeps workspace
  edit companion review behavior unchanged while making the dynamic workflow
  collaborators explicit.
- workspace edit access boundary resolution now keeps access-boundary run
  opening, route-control negotiation opening, and blocked response sequencing
  in `WorkspaceEditAccessBoundaryResolution`, while default collaborator
  construction lives in `workspace-edit-access-boundary-resolution-collaborators`.
  This keeps access boundary behavior unchanged while removing nested
  collaborator assembly from the resolution flow object.
- workspace edit plan creation now keeps workspace edit plan generation input
  assembly in `WorkspaceEditPlanCreation`, while default plan generator
  selection lives in `workspace-edit-plan-creation-collaborators`. This keeps
  plan generation behavior unchanged while making the structured-output
  collaborator explicit and replaceable.
- workspace edit runtime preparation now keeps the workspace-edit route
  projection in `WorkspaceEditRuntimePreparation`, while common prompt-run
  runtime preparer construction lives in
  `workspace-edit-runtime-preparation-collaborators`. This keeps runtime
  manifest behavior unchanged while avoiding nested default collaborator
  assembly in the workspace-edit flow object.
- workspace edit approval waiting response now keeps pending approval,
  trace, and run patch sequencing in `WorkspaceEditApprovalWaitingResponse`,
  while approval id and timestamp default providers live in
  `workspace-edit-approval-waiting-response-collaborators`. This keeps
  approval waiting behavior unchanged while making time and id generation
  explicit test collaborators.
- prompt-run pre-execution interruption response now keeps interruption
  publication sequencing in `PromptRunPreExecutionInterruptionResponse`, while
  resolver selection and dependency context construction live in
  `prompt-run-pre-execution-interruption-response-collaborators`. This keeps
  model-reply, status-report, and workspace-edit interruption behavior
  unchanged while making the shared resolver collaborator explicit.
- model-reply, status-report, and workspace-edit pre-execution interruption
  wrappers now keep only route-specific publish delegation, while their
  fallback common publisher construction lives in dedicated
  `*-pre-execution-interruption-response-collaborators` files. This removes
  repeated dependency-intersection inputs from wrapper flow objects without
  changing interruption behavior.
- prompt-run started, final-answer completion, runtime text completion, and
  workspace-edit approval gate response objects now keep publication and run
  patch sequencing in their flow classes, while timestamp provider defaults
  live in dedicated collaborator context files. This keeps time-sensitive
  response behavior unchanged while making time an explicit test collaborator
  instead of an inline default in execution objects.
- workspace-edit access-boundary response and dynamic workflow companion
  materialization recording now also keep run/trace sequencing in their flow
  objects, while timestamp provider defaults live in dedicated collaborator
  context files. This completes the same explicit-time pattern for the
  remaining prompt-run response and materialization flows.
- run-quality observation projection now derives a single observation timestamp
  per projection call and reuses it for fallback completion and capture time.
  This keeps quality observation deterministic inside one projection without
  changing the public observation contract.
- run cancellation workflow now receives a clock collaborator for cancellation
  timestamps while preserving the existing provider wiring through a system
  default. This keeps gateway lifecycle cancellation behavior unchanged while
  making cancellation time explicit for tests and future composition.
- prompt-run opening, negotiation opening, and run registry recording now expose
  ID and clock collaborators for request refs, negotiation sessions, run refs,
  trace refs, and recording timestamps. Existing callers still use system
  defaults from dedicated collaborator context files where the flow needs one,
  while tests and future composition can provide deterministic providers
  without changing prompt-run, negotiation, or registry behavior.
- prompt-run failure response now uses an explicit clock collaborator for
  fallback failure completion time. Callers can still provide `completedAt`
  directly, while default failure publication remains behavior-compatible and
  easier to verify in tests.
- prompt-run lifecycle consolidation has started with a concrete `PromptRun`
  root in the prompt-run lifecycle domain. Opening an instruction run and
  delegating a sub-agent now return domain-named change sets from `PromptRun`,
  and `PromptRunOpeningRecording` applies those change sets to the existing
  store, persistence, publisher, and trace ports. Existing DTOs and registry
  behavior remain unchanged while the lifecycle transition owner begins moving
  from recording services into the prompt-run root.
- prompt-run transition recording now also routes orchestrator and sub-agent
  patch transitions through the `PromptRun` root before applying persistence,
  quality observation, and publisher effects. This keeps the existing registry
  facade and DTOs intact while moving lifecycle transition ownership out of
  recording services and into the prompt-run lifecycle model.
- prompt-run failure and cancellation flows now also resolve their gateway
  lifecycle transitions through the `PromptRun` root. The existing
  `PromptRunFailureSettlement` and `PromptRunCancellation` value objects still
  calculate patches and reply intent, while application services apply the
  root-provided patches to store, approval, publisher, and trace ports.
- pre-execution interruption now exposes a domain-named run impact object that
  contains the sub-agent patch, orchestrator patch, trace intent, and reply
  delivery snapshot for a single interruption settlement. The resolution
  application flow applies this impact through gateway ports instead of asking
  the interruption object for each patch and projection separately.
- workspace edit approval waiting and approval gate settlements now expose
  domain-named impact objects for the application layer. Waiting impact groups
  the sub-agent patch, pending approval command, client trace, and run trace;
  closed gate impact groups sub-agent/orchestrator patches and reply delivery.
  Application flows now apply those impact objects through gateway ports
  instead of assembling each projection separately.
- workspace edit approval conclusion settlement now exposes a domain-named
  conclusion impact that groups run patches, run trace intents, and client
  delivery. Approval conclusion application flow now applies that impact
  through gateway ports instead of asking the settlement for each projection
  separately.
- coordination resolution settlement now exposes a domain-named resolution
  impact that groups run trace intents, run applications, reply delivery, and
  continuation result. Negotiation resolution application flow now applies that
  impact through gateway ports instead of querying each projection separately.
- runtime claim binding settlement now exposes a domain-named binding impact
  that groups the orchestrator patch, reasoning message, and reasoning trace.
  Runtime claim binding application flow applies this impact through run
  collaboration ports while preserving the existing readiness and registry
  behavior.
- final answer settlement now exposes a domain-named final answer impact that
  groups the orchestrator patch and reply delivery. Final answer response
  application flow now applies the impact through run and client publishing
  ports instead of querying separate patch and reply projections.
- workspace edit access boundary settlement now exposes a domain-named access
  boundary impact that groups guardrail trace, sub-agent patch, orchestrator
  patch, and reply delivery. Access boundary response application flow now
  applies this impact through gateway ports while preserving the existing
  blocked-by-authority behavior.
- runtime text response completion now exposes a domain-named text response
  impact that groups the sub-agent patch and output-created trace. Runtime text
  completion application flow now applies that impact through run collaboration
  ports instead of querying separate projections.
- prompt-run failure settlement now exposes domain-named sub-agent and
  orchestrator failure impacts that group failed run patches with the failure
  trace. Dynamic workflow companion failure flow now applies the sub-agent
  failure impact through run collaboration ports.
- approval decision, approval conclusion, coordination workflow, and
  negotiation resolution application flows now accept explicit clock
  collaborators for resolution and completion timestamps. Existing composition
  continues to use system defaults, while tests can verify deterministic
  gateway-visible timestamps without relying on `Date.now()` in orchestration
  code.
- gateway-generated request, run, negotiation, runtime preparation, manifest,
  and approval reference IDs now share the application support
  `gatewayReferenceId(...)` helper. Individual flows still expose domain-named
  ID provider hooks, but the default timestamp/entropy formatting no longer
  drifts across use-case collaborator files.
- chat-gateway production and test TypeScript files no longer use
  `Parameters<>`, `ReturnType<>`, or `Pick<>` to derive collaboration helper
  types from concrete implementations. Remaining helper types now reference
  public domain/application concepts directly or use small explicit test
  function shapes.
- model reply, status report, and workspace edit execution context inputs now
  use explicit domain-named input interfaces instead of composing broad
  execution contracts through `Omit<>` intersections. These contexts now show
  the request refs, runtime claim, route control, runtime preparation material,
  and response-generation material they coordinate without requiring readers to
  inspect several downstream use-case input types.
- run projection contracts now expose explicit `RunTraceEventDraft`,
  `SubAgentRunPatch`, and `OrchestratorRunPatch` application types. Run
  registry, run-state collaboration ports, approval/coordination workflows,
  cancellation workflow, trace recording, transition recording, and quality
  observer collaboration now use these gateway projection concepts instead of
  broad `Omit<RunTraceEvent, ...>` or `Partial<...Run>` method
  signatures.
- websocket chat handlers now use named application request types for routing
  recommendation settlement, session search, approval resolution, negotiation
  resolution, coordination resolution, coordination response submission, run
  cancellation, workflow modification, and prompt submission. The inbound
  adapter no longer declares inline payload object shapes for those gateway
  capabilities.
- prompt-run route handoff, response execution, answer generation, context
  opening, approval waiting, runtime preparation settlement, and context
  review contracts now use explicit gateway/domain-named input or result
  interfaces instead of deriving public collaboration shapes through
  `Omit<>` intersections.
- production `chat-gateway` application and domain TypeScript files no longer
  expose `Omit<>`, `Partial<>`, `Pick<>`, `Parameters<>`, or `ReturnType<>`
  utility-derived collaboration contracts. Generic prompt-run transition
  patches preserve the same merge semantics through an explicit mapped patch
  shape so the run lifecycle model is unchanged.
- the unused approval registry arbitrary patch method was removed. Approval
  state changes now flow through workspace approval resolution or cancellation
  lifecycle methods instead of a generic request patch surface.
- `application/contracts` has been removed from the chat-gateway structure.
  Former shared contract groups were moved to the boundary that owns their meaning:
  conversation request/task refs now live under prompt-run domain snapshots,
  with inbound conversation ports re-exporting them as compatibility/public
  request types; run records are exposed through a concrete outbound run port;
  runtime manifest snapshots, approval records, and coordination records are
  imported from their owning domain modules; and workspace edit plans plus
  context refs live under prompt-run domain objects as gateway-owned value
  snapshots.
- application use cases and application ports now speak in canonical
  gateway/domain names rather than DTO names. Examples include
  `PromptRunRequestRef`, `PromptRunTaskRef`, `PromptRunContextRef`,
  `OrchestratorRun`, `SubAgentRun`, `RunTraceEvent`,
  `RuntimeManifestSnapshot`, `WorkspaceEditApprovalRequest`,
  `CoordinationRequest`, `CoordinationNegotiationSessionRecord`,
  `ModelProvider`, `RuntimeArtifactBundle`, and
  `PromptRunRoutingKnowledgeSearchContext`.
- coordination negotiation session shape is now owned by the coordination
  domain as `CoordinationNegotiationSessionRecord`. Gateway use cases import
  that domain record directly instead of using a service-facing alias bucket.
- `*Dto` names are not used in chat-gateway domain, application use cases, or
  application ports. Outbound adapter-local external payload mirrors should use
  `*Response` or `*Payload` names. `*Dto` vocabulary is reserved only for
  external transport conventions that cannot be expressed more clearly and must
  not cross into the domain/application boundary. Application ports expose
  canonical port names, and adapters import those canonical names when
  implementing ports.
- lowercase `dto` variable or field names are also absent from chat-gateway
  domain, application, and adapter code. Use cases and transport adapters name
  inputs as `request`, `input`, `command`, refs, snapshots, or domain concepts
  instead of inheriting generic DTO vocabulary.
- runtime model interaction assembly is owned by the runtime outbound port
  boundary. It depends on `agent-runtime` public inbound contracts directly
  and no longer routes those collaboration types through chat-gateway inbound
  ports.
- external feature composition imports are kept at the chat-gateway
  composition edge. Outbound adapters receive model, session, route-quality,
  and runtime collaboration factories through gateway-local ports or provider
  factories instead of importing `feature-conversation/composition` or
  `feature-agent-runtime/composition` directly.
- the chat-gateway port boundary fitness now enforces these decisions:
  `application/contracts` must not reappear, external feature composition
  imports must stay under `apps/components/chat-gateway/composition`, and
  production collaboration contracts must be named domain/application
  concepts instead of being derived through `Pick<>`, `Omit<>`, `Partial<>`,
  `ReturnType<>`, `Parameters<>`, or `typeof implementation` aliases.
- the same fitness boundary also protects the canonical naming rule:
  application use cases and application ports cannot use `*Dto` names,
  adapters cannot import application port DTO aliases, and domain objects
  cannot define or import DTO aliases.
- the same fitness boundary now rejects gateway domain imports of concrete
  outbound adapters and rejects `application/use-cases` imports of deep
  `feature-conversation` or `feature-agent-runtime` implementations. Use cases
  must collaborate through gateway ports plus public feature inbound/read-model
  surfaces.
- production application use cases are stricter than the broad public-surface
  rule: they must not import feature package entries directly at all. Conversation
  and runtime collaboration should enter through gateway-local ports such as
  `chat-conversation-use-case-ports`, `chat-runtime-use-case-ports`, and
  `runtime-read-model`; feature package imports stay at explicit port,
  domain snapshot boundary, or composition files.
- application port files also have explicit feature-import entry points.
  Conversation public inbound/read-model imports belong in
  `chat-conversation-use-case-ports`; agent-runtime inbound imports belong in
  `chat-runtime-use-case-ports`, `runtime-model-interactions`, or
  `run-quality-observer`; agent-runtime read-model imports belong in
  `runtime-read-model` or `run-quality-observer`; runtime orchestration imports
  belong in `agent-runtime-driver`. Other application ports should use
  gateway/domain names or those gateway-local port surfaces rather than
  importing feature package entries directly.
- application port type re-export blocks are allowed only for explicit
  feature/runtime boundary surfaces:
  `chat-conversation-use-case-ports`,
  `chat-runtime-use-case-ports`, `runtime-read-model`, and
  `agent-runtime-driver`. Other ports should expose behavior interfaces and use
  canonical domain, client, read-model, or request names directly instead of
  becoming local shared-contract buckets.
- gateway domain objects are further restricted to external feature read-model
  surfaces only. Feature inbound capabilities, composition factories, and
  runtime orchestration contracts must be introduced through application ports
  or composition, not domain files.
- external feature read-model imports in the gateway domain are also limited to
  named snapshot boundary files:
  `prompt-run-runtime-snapshots`,
  `prompt-run-conversation-snapshots`,
  `run-quality-runtime-snapshots`,
  `run-quality-conversation-snapshots`, and
  `coordination-conversation-snapshots`. Other domain objects should import
  those gateway-local snapshot names instead of feature package entries.
- production application files are also kept framework-independent by fitness:
  `@nestjs/*`, `@Injectable()`, and `@Inject(...)` are only allowed at the
  composition or transport adapter edge, not inside application coordination
  code.
- `PromptRun` now exposes root-level read methods for status and stream state.
  These methods return existing domain read objects (`PromptRunStatusView` and
  `PromptRunStreamState`) so status/stream projection can move behind the
  lifecycle root without changing current registry or publisher behavior.
- runtime text, legacy model reply, and dynamic workflow companion stream flows
  now use `PromptRunStreamState` instead of calling the lower-level runtime
  stream projection directly from application code.
- runtime status projection now uses `PromptRunStatusView` directly as the
  domain read object for negotiation/coordination enrichment while preserving
  the existing `RunStatusSnapshot` publisher and store shape.
- chat-gateway boundary fitness now rejects production application use of
  lower-level runtime stream projection objects; application coordination
  should go through `PromptRun.statusView()`, `PromptRunStatusView`, or
  `PromptRunStreamState`.
- persisted run records and related port methods now use
  `PromptRunLifecycleStatus` directly instead of a local `RunStatus` alias.
  This keeps lifecycle state owned by the prompt-run domain and prevents
  application ports from re-labeling a domain value as a shared contract. The
  session persistence port follows the same rule for appended and updated run
  lifecycle status, while storage-specific trace/manifest detail remains a
  transport persistence concern.
- public run status projections preserve `PromptRunLifecycleStatus` for
  orchestrator and sub-agent run status. Other visible `status` fields, such as
  approval, coordination, quality, tool, or external runtime inspection status,
  keep their own domain/read-model vocabulary.
- public status view collaboration now returns
  `PromptRunPublicStatusViewSnapshot` instead of `unknown`. Status-report
  prompt composition, runtime inspection, run store projection, and status view
  reader ports should all share that domain read model so the gateway does not
  reintroduce anonymous shared contracts.
- application use-case files should not re-export port, domain command, or
  snapshot types for other use cases. Cross-use-case collaboration should import
  gateway domain values such as `ContextEvidenceContinuationCommand` from the
  owning domain public surface, `PromptRunLookup` from its outbound run port,
  and negotiation settlement collaboration types from the settlement module
  that owns them. Use-case files expose behavior and orchestration, not shared
  type buckets.
- coordination trace projection now uses `CoordinationTraceProjectionPlan`
  instead of a domain `Factory` name, and chat-gateway boundary fitness reserves
  domain `Factory` names for root creation or rehydration only.
- CQRS approval inbound handlers and events now use prompt-run domain approval
  value objects directly rather than depending on outbound run ports or shared
  alias buckets. Boundary fitness rejects inbound adapter imports of outbound
  application ports.
- websocket entrypoints have started moving from workflow implementation
  classes to explicit application capabilities. Session memory search is
  exposed through `SearchSessionMemory`, and workflow modification parsing is
  exposed through `ParseWorkflowModification`; their implementations can remain
  Nest-provider-backed while inbound adapters depend on gateway behavior names.
- prompt submission, runtime inspection, and run cancellation now follow the
  same public facade direction. `ChatGateway` depends on `SubmitPrompt`,
  `InspectRuntime`, and `CancelPromptRun` ports for `send_chat_prompt`,
  `inspect_runtime`/status snapshot, and `cancel_run` events instead of
  importing the corresponding workflow implementation classes directly.
- workspace approval, negotiation/coordination resolution, coordination
  response submission, and routing recommendation settlement have also moved
  behind explicit inbound capabilities:
  `ResolveWorkspaceApproval`, `ResolveNegotiation`, `ResolveCoordination`,
  `SubmitCoordinationResponse`, and `SettleRoutingRecommendation`. The
  websocket adapter now imports application ports plus transport decorators,
  not chat-gateway use-case implementation classes.
- the CQRS workspace approval inbound adapter now follows the same boundary.
  `ResolveWorkspaceApprovalCommand` carries the application port request
  snapshot, while `ResolveWorkspaceApprovalHandler` depends on
  `ResolveWorkspaceApprovalRequest` through a token instead of importing the
  request workflow implementation. Chat-gateway fitness now rejects inbound
  adapter imports from `application/use-cases`.
- application port direction is now protected. Client connection/projection
  concepts live under `application/ports/client`; approval and coordination
  records are imported from their owning domain modules. Inbound capability
  ports no longer import outbound publisher/run ports, and outbound ports no
  longer import inbound ports. Chat-gateway fitness rejects inbound/outbound
  port direction crossing.
- shared application ports under `application/ports/client` are kept neutral by
  fitness. Alias-only shared buckets such as `application/ports/run` are not
  allowed; reusable gateway records should be domain value objects.
- inbound adapters no longer import outbound socket adapter implementations.
  Socket registration and targeted approval updates are expressed through the
  `ChatClientRegistry` client port, with `ChatSocketEmitterService` remaining
  the concrete outbound socket implementation. Fitness now rejects inbound
  adapter imports from `adapters/outbound`.
- outbound adapters now have the matching dependency guard. They may implement
  outbound/client application ports and use domain/read-model values, but they
  must not depend on application use-case implementations, inbound adapters, or
  composition wiring. Fitness rejects those imports so adapter implementations
  remain replaceable infrastructure at the edge.
- chat client collaboration names such as `ChatRunClientPort`,
  `ApprovalWorkflowClientPort`, and `NegotiationWorkflowClientPort` are now
  explicit role interfaces over the common prompt client capability. Likewise,
  `CancelPromptRunRequest` is an inbound request role extending the prompt-run
  cancellation input. This keeps local gateway role names without recreating
  alias-only contract buckets.
- pre-execution response surfaces now keep local role inputs for workspace edit,
  model reply, and status report responses. They can share the same underlying
  prompt-run interruption fields, but their public `publish` methods should
  speak in the response-specific input name instead of a shared alias.
- local behavior and result surfaces such as runtime claim selection,
  runtime manifest preparation, and workspace edit approval gate decisions are
  expressed as role interfaces when they refer to object/callable contracts.
  Literal unions and discriminated result unions may remain type aliases when
  the alias preserves the domain vocabulary more accurately than an interface.
- context evidence inspection now returns the prompt-run domain projection name
  directly from application code. Application use cases should avoid relabeling
  domain-owned projection members unless the local name adds a distinct gateway
  behavior or adapter boundary meaning.
- workspace edit diff summaries now use the canonical
  `PromptRunGitDiffFileSummary` value name directly. Outbound adapters may use
  domain value objects for payload assembly, but they should not introduce
  shorter aliases that hide the owning prompt-run concept.
- prompt-run cancellation now uses `PromptRunLifecycleStatus` directly for
  cancellable run records. Cancellation owns transition behavior and patches,
  while lifecycle status ownership stays with the prompt-run lifecycle model.
- structured routing and runtime preparation now use canonical prompt-run route
  and judgement names directly (`PromptRunStructuredRouterGate`,
  `PromptRuntimeRoute`, `PromptRunStructuredRouteJudgementResult`) when
  application code does not add a distinct gateway boundary concept.
- single-capability run collaboration roles such as
  `SubAgentRunOpeningCollaboration`, `RunTraceCollaboration`, and
  `OrchestratorRunCompletionCollaboration` are explicit interfaces. This keeps
  role names meaningful without turning outbound ports into direct type aliases.
- coordination negotiation sessions use `CoordinationDecisionAction` directly
  for the recommended/resolved action. The action meaning is owned by the
  coordination outcome, while the negotiation session owns collection and
  visibility of responses.
- model readiness now uses `PromptRunModelExecutionReadiness` directly through
  route collaboration readiness. Because this is a discriminated execution
  readiness result rather than a new gateway boundary object, application code
  should not relabel it as a separate result type.
- context hydration now operates on `PromptRunMaterializedContextRef` directly.
  Hydration plans and ref hydration states may express hydration behavior, but
  they should not relabel the materialized context reference shape without
  adding a distinct invariant.
- prompt-run run records are now defined from the gateway domain under
  `domain/prompt-run/snapshot`. The previous outbound run `run-record`
  compatibility surface has been removed; store, publisher, quality, session,
  application, adapter, and test collaborators import run record snapshots
  from the prompt-run domain public surface instead of from an application
  port alias.
- run quality status data now uses the domain `RunQualityProjectedSnapshot`
  directly. This keeps quality projection as a `run-quality` domain read object
  without an outbound run alias-only file.
- workflow quality profile views used by the quality observer port now alias
  the domain `RunQualityProfileSnapshot` instead of redefining the same profile
  shape inside an outbound port.
- run-quality consensus collaboration now uses the agent-runtime public
  consensus contracts (`ConsensusAgentOutput` and `ConsensusReport`) directly
  instead of redefining or aliasing looser gateway-local consensus shapes inside
  the outbound run port.
- team model settings still live behind the outbound model-settings port, but
  context evidence entries now use the prompt-run context evidence domain value
  directly instead of redefining or aliasing evidence source fields inside the
  port.
- shared run approval and coordination alias buckets have been removed.
  Gateway collaborations use `WorkspaceEditApprovalRequest`,
  `PendingWorkspaceEditApproval`, `CoordinationRequest`, and
  `CoordinationNegotiationSessionRecord` from prompt-run and coordination
  domain objects directly.
- PromptRun root consolidation has started with a read-only rehydration step.
  `PromptRun.rehydrate(...)` accepts an existing prompt-run snapshot without
  changing store semantics, socket payloads, or persisted run records. The
  first migrated read decision is sub-agent run selection for consensus output
  candidates, which now goes through a `PromptRunSubAgentRunSelection` read
  object while preserving existing `RunStoreService.consensusOutputsFor`
  behavior.
- scaffold-only sub-agent output detection now belongs to
  `PromptRunSubAgentOutput`. Memory storage still asks for consensus output
  candidates, but it no longer owns the `output.data.scaffoldOnly` domain
  interpretation.
- run status snapshot projection now lives in the prompt-run domain reply
  package. The memory run-store adapter keeps a re-export file for compatibility,
  but active/recent/failed run classification and visible trace slicing are
  treated as prompt-run read projection logic rather than memory adapter logic.
- runtime manifest status data now has its source in
  `domain/prompt-run/runtime`. The outbound runtime port re-exports
  `RuntimeManifestSnapshot` for existing collaborators, but the manifest shape
  is treated as a gateway prompt-run runtime read object rather than a generic
  application contract.
- routing knowledge search result data now has its source in the prompt-run
  context domain as `PromptRunRoutingKnowledgeSearchContext` and related
  document/scenario/failure read shapes. The outbound routing port still owns
  the replaceable `RoutingKnowledgeRetriever` behavior, but its result and mode
  values are imported from domain prompt-run routing knowledge read values
  instead of being renamed into local application-port contracts.
- session recall and client session search data now have their source in the
  prompt-run context domain as `PromptRunSessionRecallHit`,
  `PromptRunSessionRunRecallSnapshot`, and `PromptRunSessionSearchResults`.
  The session persistence port keeps the storage behavior contract, while its
  recall values import those domain names directly. Client projection ports
  likewise avoid alias-only search result structures.
- runtime inspection result data now has its source in the prompt-run reply
  domain as `PromptRunRuntimeInspectionResult`. Socket publishers and status
  workflows import that domain read object directly; the generic client
  projection alias file has been removed.
- MCP descriptor approval pins now have their source in the prompt-run support
  domain through `McpDescriptorApprovalPin`. The outbound artifact cache port
  still owns cache read/write behavior, while the pin value itself is imported
  directly from the domain.
- workspace edit application results and diff summaries now have their source
  in the prompt-run workspace-edit domain as `WorkspaceEditApplicationResult`
  and `WorkspaceEditDiffSummary`. The workspace edit applier port still owns
  apply/summarize adapter behavior, while its outputs use the domain values
  directly. Related git diff file arrays are kept readonly because they are
  read projections, not mutable edit state.
- mission document body summaries now have their source in the prompt-run
  context domain as `PromptRunMissionDocumentBodySummary`. The workspace
  document reader port still owns document lookup behavior, while the summary
  value itself is imported directly from the domain to hydrate `mission_doc`
  context refs.
- prompt run cancellation request input now has its source in the prompt-run
  lifecycle domain as `PromptRunCancellationRequestInput`. The inbound
  cancellation capability keeps the service-facing `CancelPromptRunRequest`
  name for websocket callers, but the request shape is no longer redefined in
  the application port.
- agent runtime driver contracts are now owned by `features/agent-runtime`
  through the public `@collab/feature-agent-runtime/runtime-orchestration`
  surface. Chat-gateway keeps its existing
  `application/ports/outbound/runtime/agent-runtime-driver.ts` import surface
  for local collaborators, but that file aliases `ExecutionSurface`,
  `RuntimeExecutionRoute`, `RuntimeOutputContract`,
  `AgentExecutionSelection`, `AgentRuntimeDriverExecutionInput`,
  `AgentRuntimeOutput`, `AgentRuntimeDriverResult`, and `AgentRuntimeDriver`
  instead of redefining runtime execution contracts. This preserves
  chat-gateway prompt-run mediation while moving runtime driver ownership back
  to `agent-runtime`.
- run status snapshot data now has its source in
  `domain/prompt-run/reply`. The outbound run port re-exports
  `RunStatusSnapshot` for existing store and publisher collaborators, while
  the snapshot remains a prompt-run read shape composed from domain approval,
  coordination, runtime manifest, run record, and run-quality values.
- run record snapshots such as `OrchestratorRun`, `SubAgentRun`,
  `RunTraceEvent`, and their patch/draft shapes are no longer exposed through
  an alias-only `application/ports/outbound/run/run-record.ts` file. Gateway
  application ports, use cases, adapters, and tests import these values from
  the prompt-run domain public surface, keeping the port layer focused on
  behavior contracts rather than shared type buckets.
- Single-use port request types should not be re-exported when the domain
  already owns the concept. `PromptRunCancellationRequestInput` is consumed
  from the prompt-run domain surface by the websocket adapter and cancellation
  workflow, while the inbound port only exposes the `CancelPromptRun`
  capability. Likewise, workflow modification parser ports refer to
  `WorkflowModification` domain values without re-exporting them.
- Publisher ports should describe publication capabilities, not become a
  shared export surface for client or prompt-run read shapes.
  `ChatPromptClientPort` and `ChatPromptClientConnectionPort` stay sourced
  from `application/ports/client`, while runtime inspection and session search
  result shapes stay sourced from the prompt-run domain surface.
- Inbound transport request names should avoid colliding with domain input
  object names. Coordination websocket request shapes use
  `NegotiationResolutionCommandRequest`,
  `CoordinationResolutionCommandRequest`, and
  `CoordinationResponseSubmissionCommandRequest`, leaving the domain
  `CoordinationResolutionInput` name to mean the execution conclusion input
  consumed by the coordination domain object.
- When a value is reused by multiple application use cases, publishers, stores,
  or session persistence, prefer placing the source type in the domain package
  that owns the concept and re-exporting it through the relevant port only when
  the port is the collaboration boundary. Do not recreate the same shape in an
  `application/contracts`-style file or in multiple outbound port files.
- Shared gateway concepts should choose one owner before a type is introduced:
  request/command inputs that enter the service belong to the concrete inbound
  application port; replaceable adapter collaborations belong to outbound or
  client application ports; durable execution identifiers, lifecycle values,
  coordination decisions, prompt-run snapshots, and other business-readable
  state belong to the domain as value/read objects. Use-case implementation
  files should compose these objects but should not become the source of shared
  contracts.
- Chat-gateway port boundary fitness now protects these canonical shared
  shapes and rejects alias-only port files. Run record snapshots,
  run status snapshot projection, selected model-settings evidence types, and
  run-quality consensus, routing knowledge search, session recall/search,
  runtime inspection result, MCP descriptor approval pin, workspace edit
  application/diff results, mission document body summary, cancellation
  request input, workflow modification values, client port shapes, and
  prompt-run read result shapes all stay sourced from their owning domain,
  client port, or feature boundary.
  Agent-runtime driver contracts likewise stay sourced from the feature public
  orchestration boundary instead of being redefined locally.
- Direct-use ports that intentionally list no preserved alias names must not
  add new `export type LocalName = CanonicalName` wrappers. The same fitness
  boundary fails those simple renamed aliases so routing knowledge, session
  persistence, workspace, artifact, model-settings, and quality ports keep
  using canonical domain/read-model names directly.

Open model decisions, not changed in this refactor pass:

- Coordination response payloads still carry `response: unknown` in the
  coordination outcome model. Narrowing this requires a domain model decision
  such as introducing a `CoordinationResponsePayload` value object with
  variants for selection, free-form response, context evidence, and approval
  direction. Until that model is chosen, ports and projections should not
  invent local response DTOs.
- Context evidence continuation currently has coordination-owned continuation
  command data and prompt-run-owned context evidence continuation data. Merging
  or replacing these shapes requires deciding whether continuation is owned by
  coordination settlement, prompt-run mediation, or a dedicated continuation
  root. Until then, application use cases should import each command from its
  owning domain surface rather than re-exporting one through another use case.

Manual review questions:

- Does this object own gateway state, or is it duplicating `conversation` or `agent-runtime` state?
- Is this decision about service mediation, or should it belong to `conversation` or `agent-runtime`?
- Could this method return a domain-named value object instead of a raw boolean or string?
- Is the transport adapter doing business workflow work?
- Is a factory judging or coordinating instead of creating or rehydrating?
- Is a gateway domain object depending on Socket.IO, Nest, Dapr, filesystem, model SDK, or runtime driver details?

## Suggested Refactor Phases

### Phase 1. Boundary Audit

- map each websocket/CQRS handler to an application capability;
- mark which handlers currently perform prompt-run, approval, negotiation, or cancellation decisions;
- record which decisions belong to `chat-gateway`, `conversation`, or `agent-runtime`.

### Phase 2. Prompt Run Root Consolidation

- introduce or consolidate `PromptRun` as the gateway lifecycle root;
- move open, wait, complete, fail, cancel, and status read behavior behind root methods;
- keep current run registry as persistence/projection until the root model is stable.

### Phase 3. Routing Context And Route Mediation

- make `RoutingContext` the explicit owner of routing material assembly;
- make `PromptRoute` the explicit owner of gateway route-to-runtime handoff state;
- ensure final route semantics remain supplied by `features/conversation`.

### Phase 4. Interruption And Approval Settlement

- extract waiting/completed run impact into `PreExecutionInterruption` and `WorkspaceApproval`;
- move repeated run patch construction into domain value objects;
- leave workspace edit application behind outbound ports.

### Phase 5. Negotiation Resolution

- make `NegotiationSession` expose a settlement object rather than raw status booleans;
- move continuation command creation behind a gateway domain service;
- keep conversation coordination meaning represented as refs or snapshots.

### Phase 6. Status Projection And Streaming

- keep `PromptRunStatusView` and `RunStatusSnapshot` as the current status
  projection read objects unless a later model change explicitly introduces a
  richer status projection object;
- move socket event-specific shaping into publisher adapters;
- keep normalized runtime trace meaning aligned with `agent-runtime`.

### Phase 7. Tests And Fitness

- add focused tests for each root decision object;
- add application use-case tests with stubbed conversation/runtime/workspace ports;
- add boundary fitness checks for gateway domain imports;
- add smoke tests for prompt submission, approval resolution, negotiation resolution, cancellation, and runtime inspection.
