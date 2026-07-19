# Chat Gateway Responsibility Boundary

## Purpose

`apps/components/chat-gateway` is the service boundary that accepts chat-facing requests, coordinates conversation and runtime use cases, and publishes client-visible run state.

It is not the conversation domain.
It is not the AI runtime domain.
It is not the workspace editor.

This document records the responsibility boundary before deeper refactoring so that `chat-gateway` can remain a mediation layer between websocket/CQRS adapters, `features/conversation`, `features/agent-runtime`, workspace adapters, session persistence, and UI-facing run projections without absorbing their domain responsibilities.

## Module Role

`chat-gateway` provides the service gateway for collaborative chat work.

It answers questions such as:

- Which incoming socket or CQRS request should be translated into a conversation or runtime use case?
- Which prompt run is currently open, waiting, running, completed, failed, or cancelled?
- Which run status, approval, negotiation, trace, or final answer should be emitted to the client?
- Which conversation route contract should be bridged into runtime preparation?
- Which routing context, workspace scope, quality snapshot, and knowledge evidence should be assembled for a routing request?
- Which pre-execution interruption must be shown before runtime execution continues?
- Which workspace approval or coordination resolution should resume, reject, or cancel the run?
- Which session continuation or handoff reload request should be reattached to a prompt run?

It does not decide the meaning of a conversation instruction.
It also does not own model execution, runtime context package construction, tool capability policy, workspace edit semantics, or UI rendering.

## Core Responsibilities

### 1. Transport Request Intake

`chat-gateway` owns the translation from websocket or CQRS transport requests into application-level commands.

This includes:

- socket connection registration;
- `send_chat_prompt` request intake;
- session, message, instruction, plan, adjustment, and discussion command delegation;
- workspace approval resolution command handling;
- coordination and negotiation response submission;
- runtime inspection and status snapshot requests.

Transport handlers should remain thin.
They should not re-derive conversation, runtime, approval, or negotiation decisions directly.

Related areas:

- `apps/components/chat-gateway/adapters/inbound/websocket`
- `apps/components/chat-gateway/adapters/inbound/cqrs`

### 2. Prompt Run Mediation

`chat-gateway` owns the service-facing lifecycle of a prompt run.

This includes:

- opening a prompt run from a user request;
- binding the run to request and task references;
- tracking orchestrator and sub-agent run records;
- connecting route collaboration output to runtime execution preparation;
- settling run success, failure, cancellation, and waiting states;
- exposing run status snapshots to clients.

The prompt run is a gateway mediation concept.
It should coordinate between `conversation` and `agent-runtime`, but it should not replace either module's domain model.

Related areas:

- `apps/components/chat-gateway/application/use-cases/chat-prompt`
- `apps/components/chat-gateway/domain/prompt-run`
- `apps/components/chat-gateway/application/ports/outbound/run`

### 3. Client Run Projection And Streaming

`chat-gateway` owns the client-visible projection of run activity.

This includes:

- orchestrator run updates;
- sub-agent run updates;
- runtime trace emission;
- reply streaming;
- final answer delivery;
- runtime inspection output;
- active and recently resolved coordination projection;
- pending approval projection.

The projection may contain normalized runtime trace data, but the semantics of model/tool execution remain owned by `agent-runtime`.

Related areas:

- `apps/components/chat-gateway/adapters/outbound/socket`
- `apps/components/chat-gateway/domain/prompt-run/prompt-run-runtime-stream-projection.ts`
- `apps/components/chat-gateway/domain/prompt-run/prompt-run-text-response-completion.ts`
- `apps/components/chat-gateway/domain/run-quality`

### 4. Routing Context Mediation

`chat-gateway` owns assembly of gateway-local routing material.

This includes:

- user prompt content;
- attachments and context refs;
- workspace path and write access surface;
- active task status;
- available agent profile and runtime artifact projections;
- available tools and workflow topologies;
- quality signals;
- routing knowledge evidence retrieved through configured adapters.

The route contract itself is owned by `features/conversation`.
Runtime execution preparation is owned by `features/agent-runtime`.
`chat-gateway` mediates the evidence and passes it through the appropriate ports.

Related areas:

- `apps/components/chat-gateway/domain/prompt-run/prompt-run-routing-context.ts`
- `apps/components/chat-gateway/domain/prompt-run/prompt-run-routing-knowledge-evidence.ts`
- `apps/components/chat-gateway/application/use-cases/chat-prompt/structured-prompt-routing.ts`
- `apps/components/chat-gateway/adapters/outbound/routing-knowledge`

### 5. Pre-Execution Interruption

`chat-gateway` owns the gateway-visible interruption that occurs before runtime execution continues.

This includes:

- representing guardrail, handoff review, context request, approval request, and stop outcomes;
- deciding whether the client-visible run should wait or complete after the interruption;
- creating the reply, trace, orchestrator patch, and sub-agent patch that explain the interruption;
- carrying enough detail for UI and continuation workflows.

The underlying reason for the interruption may come from `conversation`, `agent-runtime`, context review, or workspace approval policy.
`chat-gateway` owns the projection and mediation, not the full upstream judgment.

Related areas:

- `apps/components/chat-gateway/domain/prompt-run/pre-execution-interruption.ts`
- `apps/components/chat-gateway/application/use-cases/chat-prompt/pre-execution-interruption-settlement.ts`
- `apps/components/chat-gateway/application/use-cases/chat-prompt/model-reply-pre-execution-interruption-response.ts`
- `apps/components/chat-gateway/application/use-cases/chat-prompt/workspace-edit-pre-execution-interruption-response.ts`

### 6. Workspace Approval Mediation

`chat-gateway` owns service-side mediation of workspace edit approvals.

This includes:

- registering pending workspace approvals;
- accepting or rejecting approval requests;
- updating related orchestrator and sub-agent run projections;
- applying approved workspace edit plans through an outbound adapter;
- emitting approval and run status updates.

The workspace edit operation itself belongs behind workspace outbound ports.
The conversation-facing approval meaning belongs to `features/conversation` when it is part of coordination.

Related areas:

- `apps/components/chat-gateway/application/use-cases/approvals`
- `apps/components/chat-gateway/domain/prompt-run/workspace-edit-approval-request-lifecycle.ts`
- `apps/components/chat-gateway/domain/prompt-run/workspace-edit-approval-decision.ts`
- `apps/components/chat-gateway/adapters/outbound/workspace-edit`

### 7. Negotiation And Coordination Mediation

`chat-gateway` owns the gateway-visible negotiation session and its link to run continuation.

This includes:

- opening negotiation sessions when route control requires user or sub-agent coordination;
- collecting coordination responses;
- resolving a negotiation into an approved, rejected, or alternative action;
- publishing active and resolved coordination projections;
- resuming a prompt run when context evidence or approval resolution allows continuation.

The conversation domain owns the user/sub-agent coordination meaning.
The runtime domain owns execution continuation requirements.
`chat-gateway` mediates the service state and client projection.

Related areas:

- `apps/components/chat-gateway/domain/coordination`
- `apps/components/chat-gateway/application/use-cases/negotiation`
- `apps/components/chat-gateway/application/use-cases/chat-prompt/negotiation-session-opening.ts`
- `apps/components/chat-gateway/application/use-cases/chat-prompt/model-reply-route-control-negotiation-opening.ts`

### 8. Session Continuation And Handoff Reload

`chat-gateway` owns service-level continuation records for prompt requests.

This includes:

- mapping request refs to task refs;
- recovering continuable prompt requests;
- loading local session persistence for mention search;
- storing and resolving handoff reload requests;
- resuming prompt runs with context evidence.

It does not own the runtime handoff evidence gate.
It also does not own conversation thread or memory semantics.

Related areas:

- `apps/components/chat-gateway/application/use-cases/chat-prompt/context-evidence-continuation.ts`
- `apps/components/chat-gateway/application/ports/outbound/session`
- `apps/components/chat-gateway/adapters/outbound/session`
- `apps/components/chat-gateway/domain/run-quality/handoff-reload-request-ledger.ts`

### 9. Composition And Port Wiring

`chat-gateway` owns NestJS provider composition for this service.

This includes:

- binding `features/conversation` inbound use cases;
- binding `features/agent-runtime` inbound use cases;
- selecting local, LightRAG, or disabled routing knowledge retrievers;
- binding team settings, runtime profile, runtime artifact, workspace, publisher, session, and quality adapters;
- exposing those collaborators to application use cases through ports.

Composition should not become business logic.
Provider factories should select implementations and wire dependencies only.

Related areas:

- `apps/components/chat-gateway/composition`
- `apps/components/chat-gateway/application/ports`
- `apps/components/chat-gateway/adapters/outbound`

## What Chat Gateway Does Not Own

`chat-gateway` must not own the following responsibilities:

- conversation session, channel, message, exchange, route contract, approval, or adjustment semantics;
- instruction intent classification as a conversation domain decision;
- runtime execution planning, context package construction, tool policy, MCP policy, sandbox policy, confidence scoring, or handoff evidence gating;
- direct model SDK, CLI, or agent framework execution inside domain objects;
- workspace file edit semantics beyond approval mediation and adapter invocation;
- durable storage schema as a domain concept;
- UI layout or rendering decisions;
- RAG indexing or embedding model behavior;
- quality signal calculation that belongs to `agent-runtime`.

## External Collaboration Boundaries

### Conversation

`chat-gateway` collaborates with `features/conversation` through inbound ports, read models, snapshots, refs, and route contracts.

Allowed:

- conduct conversation use cases;
- consume route contract snapshots;
- publish client-visible conversation results;
- pass refs and snapshots into gateway run mediation.

Not allowed:

- mutate conversation domain objects directly;
- duplicate channel, approval, route governance, or workflow adjustment rules;
- reinterpret conversation coordination semantics from raw DTO fields.

### Agent Runtime

`chat-gateway` collaborates with `features/agent-runtime` through runtime preparation, model interaction, dynamic workflow, negotiation session, and quality observation ports.

Allowed:

- request runtime execution preparation;
- request companion-agent turn preparation;
- request dynamic workflow execution preparation;
- merge dynamic workflow consensus through the runtime composition surface;
- stream normalized runtime results into gateway run projections.
- project runtime quality observations into gateway-owned snapshots for
  monitoring, handoff reload requests, and client status reporting.

Not allowed:

- build runtime context packages directly;
- decide executable tool capability policy directly;
- invoke SDK or CLI runtime drivers from gateway domain objects;
- recalculate execution confidence or quality metrics.

### Workspace And Filesystem

`chat-gateway` collaborates with workspace adapters through outbound ports.

Allowed:

- resolve workspace root;
- read workspace documents;
- load workspace context for a request;
- apply an approved workspace edit plan.

Not allowed:

- encode workspace edit semantics as gateway domain rules;
- allow transport handlers to write files directly;
- expose filesystem details through domain objects.

### Client Transport

`chat-gateway` owns websocket delivery through adapters.

Allowed:

- emit socket events;
- register and unregister clients;
- publish snapshots, patches, traces, approvals, and coordination updates.

Not allowed:

- let transport handlers become business workflow owners;
- put socket objects into domain objects;
- make domain decisions based on socket event names.

## Refactor Implications

The current module already has many prompt-run and coordination domain objects, and the broad orchestration pressure has moved out of the websocket/CQRS entrypoints into application capabilities and composition-owned factories.
The refactor should therefore prioritize collaboration seams rather than file-count reduction.

Primary pressure points:

- `PromptRunSubmissionWorkflows` and its composition factory still assemble many routing, context, model, runtime, approval, negotiation, registry, session, and publisher collaborators. The current provider grouping should keep these responsibilities visible by opening, route, route execution, run execution, failure, and quality collaboration groups.
- `ChatGateway` and CQRS approval handlers now delegate through explicit application capabilities and client registry ports. Keep smoke tests in place so transport handlers do not regain prompt-run business decisions.
- Several prompt-run objects are domain-shaped but still behave as projection helpers rather than a cohesive prompt-run lifecycle model.
- Workspace approval and coordination resolution share run status mutation concerns; the current run collaboration interfaces should stay small and focused while future root consolidation proceeds.
- Routing context assembly sits between conversation route judgement and runtime execution preparation through explicit gateway-owned mediation objects. Future work should preserve final route semantics in `features/conversation`.

## Validation Direction

The boundary can be validated through tests and fitness checks:

- `apps/components/chat-gateway/domain/**` must not import NestJS, Socket.IO, Dapr, filesystem, OpenAI SDK, CLI, or agent framework packages.
- `apps/components/chat-gateway/adapters/inbound/**` should delegate to application use cases and avoid prompt-run business decisions.
- `apps/components/chat-gateway/application/use-cases/**` should coordinate ports and domain objects but should not duplicate `conversation` or `agent-runtime` policy decisions.
- `chat-gateway` should depend on `features/conversation` and `features/agent-runtime` through composition surfaces, inbound ports, read models, snapshots, or refs.
- reusable public read decisions should be represented as domain-named value objects or snapshots rather than raw booleans or status strings.
- application use cases, application ports, and adapter port implementations should use canonical gateway/domain names; outbound adapter-local external payload mirrors should prefer `*Response` or `*Payload` names. `*Dto` names are reserved only for external transport conventions that cannot be expressed more clearly and must not cross into domain or application ports.
- chat-gateway implementation code should name incoming values as `request`, `input`, `command`, refs, snapshots, or domain concepts instead of lowercase `dto`, including socket and HTTP adapter edges.
- shared status, manifest, run record, and quality read shapes should be sourced
  from the domain that owns the concept, then exposed through application ports
  only when a store, publisher, runtime adapter, or session adapter needs that
  collaboration contract.
- `application/contracts` must not be reintroduced as a neutral dumping ground.
  If a shape is domain language, make it a domain value/read object. If it is an
  adapter collaboration boundary, keep it in the relevant application port. If
  it is external transport syntax, keep it adapter-local.
- `application/ports` should not contain alias-only shared buckets such as
  `ports/run`. Port files may expose canonical domain or public feature types
  only when the file also represents a concrete inbound, outbound, client, or
  publisher collaboration boundary.
- approval, negotiation, cancellation, continuation, and runtime status projection should be covered by focused gateway tests with stubbed conversation/runtime ports.
