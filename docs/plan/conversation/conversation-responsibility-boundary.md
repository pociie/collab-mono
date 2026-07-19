# Conversation Responsibility Boundary

## Purpose

`features/conversation` is the domain that owns the conversation-facing state and decisions around user instructions, channels, messages, route contracts, coordination requests, approvals, and workflow adjustment settlement.

It is not the AI runtime executor.
It is not the model/tool/MCP orchestration layer.
It is not the websocket gateway.

This document records the responsibility boundary before deeper refactoring so that `conversation` can collaborate cleanly with `agent-runtime`, `chat-gateway`, workspace/team settings, and UI adapters without absorbing their responsibilities.

## Module Role

`conversation` provides the conversation domain for collaborative work.

It answers questions such as:

- Which session and channel does this instruction belong to?
- Which message or exchange should be published?
- What is the user's request surface and instruction shape?
- Which route contract should be presented to the runtime layer?
- Does the request require user, orchestrator, or sub-agent coordination?
- Which approval or rejection state applies to a coordination request?
- Which workflow adjustment has been proposed and how was it settled?
- Which execution plan has been discussed, confirmed, halted, or revised?
- Which thread or memory anchor should connect this turn to prior conversation state?

It does not decide how a model should execute.
It also does not own context package construction, filesystem sandbox policy, tool capability provisioning, MCP execution, or runtime confidence scoring internals.

## Core Responsibilities

### 1. Conversation Session

`conversation` owns the lifecycle of a chat session as a domain concept.

This includes:

- opening a session;
- publishing user and assistant messages;
- grouping messages into exchanges;
- preserving session state needed by later conversation decisions;
- exposing a read model that UI and gateway layers can deliver.

Related domain:

- `features/conversation/domain/conversation`

### 2. Message And Exchange Publication

`conversation` owns the message and exchange model.

This includes:

- message role and content;
- exchange creation and reply delivery;
- message publication intent;
- conversation-facing event publication.

The websocket gateway may deliver messages, but it should not own message domain semantics.

Related domain:

- `features/conversation/domain/conversation/message.ts`
- `features/conversation/domain/conversation/exchange.ts`
- `features/conversation/domain/conversation/conversation-reply-delivery.ts`

### 3. Channel Coordination

`conversation` owns channel semantics.

This includes:

- realtime, comment, sequential, and concurrent channel modes;
- channel dispatch policy;
- channel open/close state;
- parent/child channel relationship;
- channel acceptance rules.

Channel behavior should be represented through a `Channel` root with behavior, not through free functions that inspect raw data.

Related domain:

- `features/conversation/domain/channel`

### 4. Instruction Intake

`conversation` owns the conversation-facing representation of a user instruction.

This includes:

- composed user input;
- attached files as conversation input material;
- continuation signals;
- request surface signals;
- model selection hints when they are part of user intent;
- instruction intent classification output as a conversation decision input.

Instruction intake should not directly construct runtime context packages.
It should produce conversation input objects and references that downstream modules can interpret.

Related domain:

- `features/conversation/domain/input`

### 5. Route Contract And Route Control

`conversation` owns the route contract that describes how a conversation instruction should be handled at the conversation boundary.

This includes:

- workflow routing request;
- route control surface;
- agent workflow route contract;
- route governance;
- LLM route judgement interpretation;
- routing recommendations.

The route contract is not a runtime execution package.
It is the conversation-facing agreement that can later be consumed by `agent-runtime` and `chat-gateway` orchestration.

Related domain:

- `features/conversation/domain/execution/agent-workflow-route-contract.ts`
- `features/conversation/domain/execution/workflow-routing-request.ts`
- `features/conversation/domain/execution/route-control-plane.domain-policy.ts`
- `features/conversation/domain/execution/agent-workflow-route-governance.domain-policy.ts`
- `features/conversation/domain/execution/llm-route-judgement.domain-policy.ts`
- `features/conversation/domain/execution/routing-recommendation.ts`

### 6. Coordination Request And Approval

`conversation` owns the user/sub-agent coordination surface.

This includes:

- coordination request creation;
- approval, rejection, or adjustment response;
- recommended action;
- control surface selection;
- coordination status;
- response count and settlement state.

The runtime may execute after coordination is resolved, but the conversation domain owns the approval and negotiation state that is visible to users and sub-agents.

Related domain:

- `features/conversation/domain/execution/coordination-request.ts`
- `features/conversation/domain/execution/coordination-approval.ts`
- `features/conversation/domain/execution/coordination-control-plane.domain-policy.ts`
- `features/conversation/domain/execution/coordination-adjustment-template.ts`

### 7. Execution Plan Conversation

`conversation` owns the conversation-facing execution plan and its discussion state.

This includes:

- execution plan proposal;
- plan confirmation;
- plan halt;
- conversation state around plan acceptance;
- user-visible plan events.

This plan is not the same thing as runtime execution preparation.
The runtime layer may prepare execution based on a confirmed plan, but `conversation` owns whether the plan has been discussed and accepted in the conversation.

Related domain:

- `features/conversation/domain/execution/execution-plan.ts`
- `features/conversation/domain/execution/execution-plan-conversation.ts`
- `features/conversation/domain/execution/execution-halt-settlement.ts`

### 8. Workflow Adjustment Settlement

`conversation` owns workflow adjustment proposals as they appear in the conversation.

This includes:

- adjustment surface;
- adjustment template;
- workflow adjustment settlement;
- workflow adjustment settled event;
- accepted, rejected, or revised adjustment result.

The adjustment may later affect runtime configuration or workflow materialization, but the conversation domain owns the user/sub-agent agreement.

Related domain:

- `features/conversation/domain/execution/adjustment-surface.ts`
- `features/conversation/domain/execution/workflow-adjustment-settlement.ts`
- `features/conversation/domain/events/workflow-adjustment-settled.ts`

### 9. Thread And Memory Anchoring

`conversation` owns conversation-level anchors to prior turns and memories.

This includes:

- thread state;
- anchor context;
- memory references;
- conversation-facing continuity hints.

It does not own runtime context package loading or embedding/RAG retrieval.

Related domain:

- `features/conversation/domain/thread`
- `features/conversation/domain/memory`

## What Conversation Does Not Own

`conversation` must not own the following responsibilities:

- model execution;
- CLI, OpenAI Agents SDK, Strands SDK, or other runtime driver invocation;
- runtime context package construction;
- context budget calculation;
- context sufficiency scoring internals;
- handoff package construction;
- tool, skill, MCP, hook, or sandbox capability provisioning;
- filesystem write/read authority;
- websocket transport details;
- persistence implementation details;
- team setting storage;
- workspace document loading;
- runtime quality heatmap calculation.

Those responsibilities belong to adjacent modules:

| Responsibility | Owning module |
|---|---|
| Runtime preparation and execution policy | `features/agent-runtime` |
| Context package and confidence evaluation | `features/agent-runtime` |
| Websocket delivery and service orchestration | `apps/services/chat-gateway` |
| Team settings and presets | `features/team-collaboration`, `apps/services/team-api` |
| Workspace storage and file access | `features/workspace-model`, workspace services |
| UI rendering | `apps/web/react`, `apps/web/metrix-observer` |

## Collaborative Conversation Use Cases

The responsibilities above should not be treated as one-to-one file or use-case buckets.
Most useful conversation behavior is satisfied by collaborations across several conversation domains.

The public use cases of `conversation` should therefore be described as conversation lifecycle capabilities.

### 1. Open And Manage A Conversation Session

External consumers need to create or resume a conversation session.

This use case should answer:

- which session is open;
- which participants and channels are active;
- which messages and exchanges are visible;
- whether the session can accept a new instruction;
- which thread or memory anchor applies.

### 2. Receive A User Instruction As Conversation Input

External consumers need to turn a user request into conversation-domain input.

This use case should provide:

- composed input;
- attached file references;
- request surface signal;
- continuation signal;
- model selection hint when present;
- initial instruction intent observation.

It should not directly prepare runtime execution.

### 3. Determine A Conversation Route Contract

External consumers need a route contract that describes the conversation-level handling of the instruction.

This use case should provide:

- route kind;
- topology;
- selected agent references;
- control surface;
- approval policy;
- context requirements as conversation-facing needs;
- routing evidence and confidence.

The output should be a route contract, not a runtime execution package.

### 4. Request Coordination Before Work Continues

External consumers need to ask the user, orchestrator, or sub-agent for approval, rejection, extra context, or a design/implementation choice.

This use case should provide:

- coordination request;
- control surface;
- recommended action;
- response options;
- required authority;
- current status.

### 5. Resolve Coordination And Continue The Conversation

External consumers need to settle a coordination request and make the result available to later orchestration.

This use case should provide:

- accepted/rejected/revised decision;
- response summary;
- continuation signal;
- domain event;
- updated coordination state.

It should not execute the continuation itself.

### 6. Confirm Or Halt An Execution Plan

External consumers need to turn plan discussion into a conversation-level decision.

This use case should provide:

- confirmed plan;
- halted plan;
- reason for halt;
- user-visible plan state;
- domain event for downstream orchestration.

### 7. Settle A Workflow Adjustment

External consumers need to record whether a proposed workflow adjustment was accepted, rejected, or revised.

This use case should provide:

- settlement;
- selected option or direction;
- adjustment event;
- resulting conversation state.

### 8. Publish Messages And Conversation Events

External consumers need to publish user-visible conversation results and domain events.

This use case should provide:

- message/exchange changes;
- conversation reply delivery state;
- domain events for adapters;
- read models for UI or gateways.

## Boundary With Agent Runtime

`conversation` collaborates with `agent-runtime` through route contracts, coordination outcomes, context requirement descriptors, and conversation events.

Allowed collaboration forms:

- route contract snapshot;
- coordination decision snapshot;
- execution plan snapshot;
- continuation signal;
- domain event;
- read model.

Forbidden collaboration forms:

- passing mutable conversation entities into runtime execution;
- letting runtime mutate conversation messages, channels, or coordination entities directly;
- storing runtime driver objects in conversation domain objects;
- using runtime context package objects as conversation aggregate internals.

## Boundary With Chat Gateway

`chat-gateway` should orchestrate service-level flow and transport, not own conversation rules.

Allowed responsibilities for `chat-gateway`:

- load repositories;
- call conversation use cases;
- call agent-runtime use cases;
- publish websocket events;
- persist service session state;
- translate service DTOs into application inputs.

Forbidden responsibilities for `chat-gateway`:

- deciding route governance rules that belong in conversation policies;
- mutating coordination state outside conversation use cases;
- constructing conversation aggregate internals manually;
- duplicating conversation approval or adjustment settlement logic.

## Boundary With Workspace And Team Settings

Workspace/team settings may provide inputs to conversation decisions, but they do not become conversation entities.

Allowed forms:

- setting snapshot;
- agent reference;
- model selection hint;
- workspace file reference;
- policy configuration snapshot.

Forbidden forms:

- mutable settings object stored inside a conversation aggregate;
- workspace filesystem handle stored inside domain objects;
- direct adapter object access from domain code.

## Refactor Implications

The current `conversation` refactor should move toward these outcomes:

- application use cases become thin orchestration layers;
- domain decisions move into aggregate roots, policies, or domain services;
- free functions that inspect `kind` fields are replaced by object behavior or polymorphic value objects when behavior varies;
- factories create aggregate roots only;
- route, coordination, execution plan, and workflow adjustment contracts are explicit collaboration objects;
- aggregate root public read methods answer domain questions and return domain-named value objects, snapshots, refs, or decision objects;
- reusable conversation-internal read results are represented as value objects instead of raw primitives or mutable internal collections;
- cross-module collaboration uses snapshots, references, and events;
- public exports expose stable inbound/read-model surfaces instead of internal domain structure.

Read value objects and external read models serve different purposes.
Read value objects support collaboration inside `features/conversation`.
Read models and snapshots support persistence, gateway delivery, UI projection, or collaboration with other modules.
The module should avoid exposing raw aggregate internals as public read behavior.

## Validation Direction

The responsibility boundary should be validated by:

- aggregate invariant tests;
- route governance policy tests;
- coordination settlement tests;
- execution plan conversation tests;
- import boundary fitness checks;
- public facade checks for `features/conversation`;
- application use-case tests that prove use cases delegate business judgment to domain collaborators.
