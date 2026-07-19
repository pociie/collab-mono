# Conversation Domain Collaboration Interface Draft

## Purpose

This draft refines the boundary from
[conversation-responsibility-boundary.md](./conversation-responsibility-boundary.md)
into interface-oriented design guidance for `features/conversation`.

The goal is not to create an interface for every domain object.
The goal is to identify where aggregate roots, policies, domain services, factories, snapshots, and polymorphic value objects should collaborate so that conversation use cases become thin and the domain model expresses the business language.

This document follows the guidance in
[domain-collaboration-refactor](../../skills/domain-collaboration-refactor/SKILL.md).

## Design Position

`conversation` should expose conversation capabilities through application inbound ports, but the domain collaboration should be modeled around domain objects.

The design should follow these rules:

- Aggregate roots are concrete domain objects.
- Entities are concrete objects owned and mutated through their root.
- Value objects are concrete by default.
- Interfaces are introduced only for polymorphic behavior or replaceable collaboration contracts.
- Policies express judgment and do not mutate state.
- Domain services coordinate aggregate snapshots, policy results, or value objects.
- Factories create or rehydrate aggregate roots only.
- Cross-domain collaboration uses snapshots, references, or domain events.
- Application use cases load collaborators, call policies/services, ask roots to transition, persist, and publish events.

## Aggregate Read Method Rule

Aggregate root public methods should be separated into transition methods and read methods.

Transition methods:

- change aggregate state;
- preserve invariants;
- return `void`;
- collect domain events or expose event snapshots through a separate read method when needed.

Read methods:

- do not change aggregate state;
- answer a domain question instead of exposing raw internal state;
- return domain-named value objects, snapshots, refs, or decision objects;
- prefer value objects when the result is reused inside `features/conversation`;
- use snapshots for persistence, read-model projection, gateway delivery, or cross-module collaboration;
- avoid returning mutable internal entities, arrays, raw status strings, or reusable boolean decisions.

Primitive booleans are acceptable for narrow private guard helpers, such as `isOpen()` or `hasMessage(ref)`.
When a public read result is reused by a policy, domain service, use case, projector, or another aggregate collaboration, it should be promoted into a value object that carries the domain meaning.

Examples:

```ts
// Avoid public primitive decisions.
channel.canAccept(): boolean;
surface.requiresSelection(): boolean;
conversation.messages(): Message[];

// Prefer domain read objects.
channel.acceptanceFor(instructionRef): ChannelAcceptance;
surface.responseRequirement(): AdjustmentResponseRequirement;
conversation.timeline(): ConversationTimeline;
```

Candidate read value objects:

| Root | Read method | Returned value object | Reused by |
|---|---|---|---|
| `Conversation` / `Session` | `timeline()` | `ConversationTimeline` | read model projection, reply delivery |
| `Conversation` / `Session` | `replyState()` | `ConversationReplyState` | message publication, delivery eligibility |
| `Channel` | `acceptanceFor(...)` | `ChannelAcceptance` | instruction routing, channel policy |
| `ComposedInput` | `instructionMaterial()` | `InstructionMaterial` | route control, coordination |
| `WorkflowRoutingRequest` | `routeReadiness()` | `RouteReadiness` | route settlement, gateway prompt assembly |
| `AgentWorkflowRouteContract` | `executionExpectation()` | `RouteExecutionExpectation` | runtime bridge, coordination planning |
| `CoordinationRequest` | `settlementState()` | `CoordinationSettlementState` | negotiation workflow, UI projection |
| `ExecutionPlan` | `readiness()` | `ExecutionPlanReadiness` | execution confirmation, halt settlement |
| `WorkflowAdjustmentSettlement` | `settlementResult()` | `WorkflowAdjustmentResult` | adjustment event publication |
| `AdjustmentSurface` | `responseRequirement()` | `AdjustmentResponseRequirement` | control surface rendering, response validation |

## Interface Selection Rules

Use an interface when at least one of these is true:

- multiple behavior implementations are expected;
- the object expresses a polymorphic control surface, route judgement, or approval response;
- a policy must be replaceable by team/workspace/runtime configuration;
- a domain service coordinates multiple aggregate snapshots and should be injected into use cases;
- the implementation depends on composition-selected collaborators.

Avoid an interface when:

- the object is an aggregate root whose invariants must be protected by concrete behavior;
- the object is a simple value object with no behavioral variation;
- the interface only mirrors a DTO shape;
- the name describes implementation flow instead of conversation domain language.

## External Use-Case Capability Map

| Capability | Participating domains | Root candidate | Output |
|---|---|---|---|
| Open and manage a conversation session | Session, Channel, Thread | `Conversation` / `Session` | session snapshot, open channel refs |
| Receive user instruction | Input, Conversation, Thread | `ComposedInput` plus `Conversation` | instruction exchange, request surface signal |
| Determine route contract | Input, Route Control, Coordination | `WorkflowRoutingRequest` or `AgentWorkflowRouteContract` | route contract snapshot |
| Request coordination | Coordination, Route Control, Execution Conversation | `CoordinationRequest` | coordination request snapshot |
| Resolve coordination | Coordination, Workflow Adjustment, Execution Conversation | `CoordinationRequest` | settlement event, continuation signal |
| Confirm or halt execution plan | Execution Conversation, Conversation | `ExecutionPlan` | plan confirmation/halt event |
| Settle workflow adjustment | Workflow Adjustment, Coordination | `WorkflowAdjustmentSettlement` | adjustment settlement event |
| Publish messages and events | Conversation, Channel | `Conversation` | message/exchange read model |

## Reusable Collaboration Domains

| Domain | Reused by | Notes |
|---|---|---|
| Session | all conversation use cases | owns message and exchange lifecycle |
| Channel | session, message publication, workflow binding | owns dispatch mode and acceptance policy |
| Instruction Intake | route control, execution plan, coordination | turns user input into conversation input material |
| Route Control | runtime preparation bridge, sub-agent routing, approval flow | owns conversation-facing route contract |
| Coordination | approval, rejection, extra context, alternative selection | owns user/sub-agent decision state |
| Execution Conversation | plan confirmation, halt, adjustment | owns conversation-facing plan state |
| Workflow Adjustment | coordination, dynamic workflow revision | owns proposal settlement |
| Thread / Memory | instruction intake, continuation, publishing | owns conversation continuity refs |

## Candidate Bounded Contexts

### 1. Session Context

Root candidate:

- `Conversation` or renamed `Session`

Participating objects:

- `Message`
- `Exchange`
- `ConversationReplyDelivery`
- `Thread` refs
- `Channel` refs

Root collaboration methods should express:

```ts
class Conversation {
  publishUserMessage(message: Message): void;
  publishAssistantMessage(message: Message): void;
  openExchange(input: ExchangeInput): void;
  recordReplyDelivery(delivery: ConversationReplyDelivery): void;
  snapshot(): ConversationSnapshot;
}
```

The root should not expose mutable message or exchange arrays.

### 2. Channel Context

Root candidate:

- `Channel`

Participating objects:

- channel mode;
- dispatch policy;
- channel status;
- parent channel ref.

Root collaboration methods should express:

```ts
class Channel {
  acceptInstruction(instructionRef: InstructionRef): void;
  close(reason: ChannelCloseReason): void;
  fork(input: ChannelForkInput): Channel;
  canAcceptInstruction(): boolean;
  snapshot(): ChannelSnapshot;
}
```

Policy derivation such as `realtime -> none`, `sequential -> block`, `concurrent -> fork` should be hidden behind channel behavior or a channel policy object.

### 3. Instruction Intake Context

Root candidate:

- `ComposedInput`

Participating objects:

- `AttachedFile`
- `RequestSurfaceSignal`
- `ContinuationSignal`
- `ModelSelection`
- `InstructionIntent`

Collaboration role:

- represent the user request as conversation input material;
- expose references and signals needed by route control;
- avoid runtime context loading.

Potential methods:

```ts
class ComposedInput {
  attach(file: AttachedFile): void;
  applyContinuation(signal: ContinuationSignal): void;
  describeSurface(): RequestSurfaceSignal;
  toInstructionMaterial(): InstructionMaterial;
}
```

### 4. Route Control Context

Root candidate:

- `WorkflowRoutingRequest` for request lifecycle;
- `AgentWorkflowRouteContract` for settled route contract.

Participating objects:

- `WorkflowControlSurface`
- `RoutingRecommendation`
- `InstructionCorrelation`
- route governance policies;
- LLM route judgement policy.

Collaboration role:

- transform conversation input into a route contract;
- preserve route evidence;
- expose context requirements without constructing runtime context packages.

Potential methods:

```ts
class WorkflowRoutingRequest {
  applyJudgement(judgement: RouteJudgement): void;
  requireCoordination(request: CoordinationRequestRef): void;
  settle(contract: AgentWorkflowRouteContract): void;
  snapshot(): WorkflowRoutingRequestSnapshot;
}
```

Policy examples:

```ts
export interface RouteGovernance {
  decide(input: RouteGovernanceInput): RouteGovernanceDecision;
}

export interface RouteJudgementInterpreter {
  interpret(input: RouteJudgementInput): RouteJudgementDecision;
}
```

### 5. Coordination Context

Root candidate:

- `CoordinationRequest`

Participating objects:

- `CoordinationApproval`
- `CoordinationAdjustmentTemplate`
- `WorkflowControlSurface`
- response value objects;
- continuation signal refs.

Collaboration role:

- ask for approval, rejection, context, or alternative selection;
- record responses;
- settle request state;
- produce conversation event or continuation signal.

Potential methods:

```ts
class CoordinationRequest {
  requestApproval(approval: CoordinationApproval): void;
  submitResponse(response: CoordinationResponse): void;
  approve(decision: CoordinationDecision): void;
  reject(decision: CoordinationDecision): void;
  requestAdjustment(template: CoordinationAdjustmentTemplate): void;
  snapshot(): CoordinationRequestSnapshot;
}
```

Mutating methods return `void`.
Public read methods return domain-named value objects, snapshots, refs, or decision objects.
Reusable public boolean decisions should become value objects.

### 6. Execution Conversation Context

Root candidate:

- `ExecutionPlan`

Participating objects:

- `ExecutionPlanConversation`
- `ExecutionHaltSettlement`
- `ExecutionEvent`
- route contract refs.

Collaboration role:

- represent conversation-facing execution plan discussion;
- confirm or halt a plan;
- keep execution events conversation-readable.

Potential methods:

```ts
class ExecutionPlan {
  propose(step: ExecutionPlanStep): void;
  confirm(decision: PlanConfirmation): void;
  halt(settlement: ExecutionHaltSettlement): void;
  recordEvent(event: ExecutionEvent): void;
  snapshot(): ExecutionPlanSnapshot;
}
```

### 7. Workflow Adjustment Context

Root candidate:

- `WorkflowAdjustmentSettlement`

Participating objects:

- `AdjustmentSurface`
- `CoordinationAdjustmentTemplate`
- `WorkflowAdjustmentSettled`

Collaboration role:

- represent a proposed workflow adjustment;
- ensure required selection/direction is present;
- settle accepted/rejected/revised outcome;
- publish event for downstream orchestration.

Potential methods:

```ts
class WorkflowAdjustmentSettlement {
  accept(selection: AdjustmentSelection): void;
  reject(reason: AdjustmentRejection): void;
  revise(direction: AdjustmentDirection): void;
  settledEvent(): WorkflowAdjustmentSettled;
}
```

`AdjustmentSurface` is a strong candidate for polymorphic value objects because behavior varies by surface type.

### 8. Thread And Memory Context

Root candidates:

- `Thread`
- `Memory`

Collaboration role:

- store conversation continuity references;
- provide anchor snapshots;
- avoid runtime context package loading.

## Domain Object Tables

### Session

| Object | DDD role | Collaboration role | Responsibilities |
|---|---|---|---|
| `Conversation` / `Session` | Aggregate root | session lifecycle | own message/exchange transitions and session snapshot |
| `Message` | Entity or value object candidate | publishable content | preserve role/content/time metadata |
| `Exchange` | Entity | turn grouping | connect user message, assistant reply, and delivery state |
| `ConversationReplyDelivery` | Value object | delivery result | describe reply delivery without transport ownership |

### Channel

| Object | DDD role | Collaboration role | Responsibilities |
|---|---|---|---|
| `Channel` | Aggregate root | channel lifecycle | own mode, policy, status, fork/open/close behavior |
| `ChannelMode` | Value object or enum | dispatch style | describe realtime/comment/sequential/concurrent semantics |
| `DispatchPolicy` | Value object | channel behavior | describe none/block/fork acceptance semantics |

### Instruction Intake

| Object | DDD role | Collaboration role | Responsibilities |
|---|---|---|---|
| `ComposedInput` | Aggregate root candidate or value object root | instruction material | own attached files, continuation, surface signals |
| `AttachedFile` | Value object | input material ref | describe file identity and user-provided metadata |
| `RequestSurfaceSignal` | Value object | request surface | describe whether the request is edit/planning/status/etc. |
| `ContinuationSignal` | Value object | continuation input | describe resume/reload/handoff signal |
| `InstructionIntent` | Value object | intent observation | provide classified intent without owning route contract |

### Route Control

| Object | DDD role | Collaboration role | Responsibilities |
|---|---|---|---|
| `WorkflowRoutingRequest` | Aggregate root candidate | route request lifecycle | collect route evidence and settle contract |
| `AgentWorkflowRouteContract` | Aggregate root or value object root | route contract | expose route topology, agents, control surface, context needs |
| `RouteControlPlane` | Policy | route governance | decide control surface and route constraints |
| `AgentWorkflowRouteGovernance` | Policy | contract governance | ensure route contract is valid and safe |
| `LlmRouteJudgement` | Policy | judgement interpretation | interpret structured LLM routing result |
| `RoutingRecommendation` | Value object | improvement proposal | describe route configuration recommendation |

### Coordination

| Object | DDD role | Collaboration role | Responsibilities |
|---|---|---|---|
| `CoordinationRequest` | Aggregate root | coordination lifecycle | own requested/answered/settled status |
| `CoordinationApproval` | Value object | approval decision | describe approve/reject/adjust response |
| `CoordinationAdjustmentTemplate` | Value object | response template | describe required user/sub-agent input |
| `CoordinationControlPlane` | Policy | coordination selection | decide when and how coordination is required |

### Execution Conversation

| Object | DDD role | Collaboration role | Responsibilities |
|---|---|---|---|
| `ExecutionPlan` | Aggregate root | plan discussion lifecycle | own propose/confirm/halt transitions |
| `ExecutionPlanConversation` | Domain service candidate | plan-to-conversation coordination | combine plan snapshots and conversation state |
| `ExecutionHaltSettlement` | Value object | halt result | explain halt reason and downstream status |
| `ExecutionEvent` | Domain event or value object | event projection | normalize conversation-visible execution events |

### Workflow Adjustment

| Object | DDD role | Collaboration role | Responsibilities |
|---|---|---|---|
| `WorkflowAdjustmentSettlement` | Aggregate root candidate | adjustment lifecycle | own accept/reject/revise settlement |
| `AdjustmentSurface` variants | Polymorphic value object | required response behavior | decide whether selection/direction is required |
| `WorkflowAdjustmentSettled` | Domain event | downstream notification | publish settled adjustment result |

## Bounded Context Planning Table

| Bounded context | Root aggregate | Participating aggregates | Collaboration methods | Policies | Invariants |
|---|---|---|---|---|---|
| Session | `Conversation` / `Session` | `Channel`, `Thread` refs | publish, open exchange, record delivery | session acceptance policy | no message mutation outside root |
| Channel | `Channel` | parent channel ref | accept, fork, close | channel dispatch policy | closed channel cannot accept |
| Instruction Intake | `ComposedInput` | attached file refs, continuation refs | attach, apply continuation, describe surface | input classification policy | attached material must be referenced, not loaded |
| Route Control | `WorkflowRoutingRequest` / `AgentWorkflowRouteContract` | coordination refs | apply judgement, settle contract | route governance, LLM judgement | contract must preserve route evidence |
| Coordination | `CoordinationRequest` | route/plan refs | submit response, approve, reject, request adjustment | coordination control plane | settled request cannot be changed |
| Execution Conversation | `ExecutionPlan` | route contract refs | propose, confirm, halt, record event | plan confirmation policy | confirmed plan cannot be halted without settlement |
| Workflow Adjustment | `WorkflowAdjustmentSettlement` | coordination refs | accept, reject, revise | adjustment requirement policy | required selection/direction must be present |
| Thread / Memory | `Thread`, `Memory` | conversation refs | anchor, remember, snapshot | memory selection policy | memory does not load runtime context |

## Collaboration Contract Examples

The following shapes are guidance, not mandatory final APIs.

### Route Governance

```ts
export interface RouteGovernance {
  decide(input: RouteGovernanceInput): RouteGovernanceDecision;
}
```

`RouteGovernanceDecision` should be a value object that answers:

- whether the route can proceed;
- whether coordination is required;
- which route contract creation input is allowed;
- which reasons/evidence explain the decision.

### Coordination Requirement

```ts
export interface CoordinationRequirementAssessment {
  assess(input: CoordinationRequirementInput): CoordinationRequestCreateInput;
}
```

This is a domain service or policy depending on whether it coordinates multiple snapshots.
It must not create the aggregate.
The `CoordinationRequestFactory` creates the root from the create input.

### Adjustment Surface

```ts
export interface AdjustmentSurface {
  kind(): AdjustmentSurfaceKind;
  requiresResponse(): boolean;
  validate(response: AdjustmentResponse): AdjustmentResponseDecision;
}
```

Use polymorphism here only because behavior varies by surface type.
Avoid repeated `surface.kind === ...` checks in application use cases.

### Conversation Event Publication

```ts
export interface ConversationEventPublication {
  publish(events: readonly ConversationDomainEvent[]): void;
}
```

This is an application/outbound collaboration contract, not a domain object.
Domain roots should collect events or return event snapshots.

## Factory Rules

Factories create or rehydrate aggregate roots only.

Preferred:

```ts
export interface CoordinationRequestFactory {
  create(input: CoordinationRequestCreateInput): CoordinationRequest;
  rehydrate(snapshot: CoordinationRequestSnapshot): CoordinationRequest;
}
```

Avoid:

```ts
export interface CoordinationRequestFactory {
  assess(input: CoordinationRequirementInput): CoordinationDecision;
  policy(): CoordinationControlPlane;
}
```

Judgment belongs to policies or domain services.
Factories return roots.

## Policy Rules

Policies should:

- return decision value objects;
- avoid mutation;
- use domain language;
- be replaceable when behavior depends on team, workspace, model, route, or control surface configuration.

Policy candidates:

- route governance;
- LLM route judgement interpretation;
- coordination control plane;
- channel dispatch acceptance;
- execution plan confirmation;
- workflow adjustment response requirement;
- conversation reply delivery eligibility.

## Domain Service Rules

Use a domain service when a decision needs multiple aggregate snapshots.

Domain service candidates:

- route contract settlement from composed input, channel, and route judgement;
- coordination request creation from route contract and execution plan snapshot;
- execution plan conversation settlement from plan and coordination result;
- workflow adjustment settlement from adjustment surface and coordination response.

Domain services should return:

- a result value object;
- aggregate create input;
- a domain command object to be applied to a root.

They should not mutate repositories or publish websocket events.

## Aggregate Root Code Pattern

Aggregate roots should make collaboration readable through behavior.

Rules:

- fields are private;
- mutable entities are owned by the root;
- value objects are immutable;
- mutating methods return `void`;
- public read methods return domain-named value objects, snapshots, refs, or decision objects;
- reusable module-internal read results prefer value objects over primitive booleans or strings;
- booleans are acceptable for private guard helpers, but public collaboration decisions should be promoted to value objects;
- snapshots are used for persistence, external projection, gateway delivery, or cross-module collaboration;
- public read methods do not expose mutable internal entities or collections;
- invariants are expressed through private methods named with domain language;
- collection searches are hidden behind private `has...`, `find...`, or `already...` methods;
- cross-domain relations use snapshots, refs, or domain events.

Preferred:

```ts
class CoordinationRequest {
  submitResponse(response: CoordinationResponse): void {
    this.ensureRequestIsOpen();
    this.ensureResponderCanRespond(response.responder());
    this.responses.push(response);
  }

  private ensureRequestIsOpen(): void {
    if (this.status.isSettled()) {
      throw new Error('Coordination request is already settled.');
    }
  }
}
```

Avoid:

```ts
if (request.status === 'open' && request.responses.some(...)) {
  ...
}
```

## Application Use-Case Thinning Plan

Current application use cases should move toward this pattern:

1. load roots/snapshots through repositories;
2. call policy or domain service;
3. guard clause on decision rejection;
4. call root transition method;
5. persist root;
6. publish domain events or return read model.

Use cases should not:

- inspect raw `kind` fields for business behavior;
- mutate object arrays directly;
- construct nested domain output by hand when a root snapshot can provide it;
- duplicate policy logic from domain files;
- call runtime, websocket, filesystem, or storage adapters from domain code.

## Cross-Aggregate Reference Rules

Allowed:

- pass a root into another root method when only public behavior is used;
- read public behavior that returns value objects, snapshots, refs, or decision objects;
- store root refs;
- use snapshots in domain services;
- publish domain events for later orchestration.

Forbidden:

- store another aggregate's entity;
- mutate another aggregate's entity;
- expose another aggregate's mutable collection;
- pass SDK, CLI, filesystem, storage, websocket, or framework objects into domain code;
- use a factory as a policy or domain service.

## Public Facade Direction

`features/conversation` should expose stable public entry points:

- `inbound.ts` for application inbound use-case contracts;
- `read-model.ts` for UI/service projections;
- `composition/` for module wiring;
- `index.ts` for stable public facade exports.

Internal domain files should not be imported arbitrarily by external modules.
External modules should depend on inbound contracts, read models, snapshots, refs, and domain events.

## Validation And Governance

Automated validation candidates:

- domain files must not import adapters, websocket, SDK, CLI, filesystem, or persistence implementation;
- application use cases must not import adapter implementation files;
- factories must return aggregate roots;
- policy files must not mutate aggregate state;
- root aggregate tests must cover invalid transitions;
- route governance tests must cover structured judgement and deterministic fallback;
- coordination tests must cover approve/reject/response/settlement invariants;
- workflow adjustment tests must cover required selection/direction behavior;
- public facade fitness should prevent deep imports from other modules.

Manual review questions:

- Is the use case still making business decisions that belong in a policy or domain service?
- Does a public method describe a domain transition or just a setter?
- Does any aggregate expose its internal collection?
- Does any aggregate own another aggregate's entity?
- Does a factory do more than create or rehydrate a root?
- Does a `kind` check indicate a missing polymorphic value object?
- Does `conversation` accidentally prepare runtime execution instead of producing a conversation contract?

## Suggested Refactor Phases

### Phase 1. Boundary And Facade Audit

- identify all imports into `features/conversation`;
- classify imports as public facade, inbound, read model, or deep domain import;
- document which deep imports must be migrated.

### Phase 2. Aggregate Root Behavior Completion

- ensure `Conversation`, `Channel`, `CoordinationRequest`, `ExecutionPlan`, and `WorkflowAdjustmentSettlement` expose behavior methods;
- hide internal collections;
- add invariant tests.

### Phase 3. Route Control Collaboration

- move route judgement and governance into policy/domain service contracts;
- make route contract settlement explicit;
- ensure route output is conversation-facing and not runtime package shaped.

### Phase 4. Coordination And Adjustment Polymorphism

- model adjustment/control surfaces with behavior where required;
- remove repeated `kind` checks from use cases;
- settle coordination through root methods and events.

### Phase 5. Application Use-Case Thinning

- refactor use cases into load, decide, transition, persist, publish;
- move business conditionals into policies/services;
- expose only read models to gateway/UI.

### Phase 6. Fitness And Import Governance

- add import boundary checks;
- add factory/policy naming and return-type checks where practical;
- add public facade checks for external imports.
