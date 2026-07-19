# Chat Gateway

## Boundary

- Package: `@collab/app-chat-gateway`
- Boundary key: `app-chat-gateway`
- Source path: `apps/components/generic-sub-domain/chat-gateway`
- Governance role: `runtime-app`
- Shape: `runtime-app`

This module owns the runtime gateway that exposes conversation and agent-runtime
capabilities through WebSocket, CLI, RSC, and local NestJS composition.

## Responsibilities

- Start the chat gateway process and health endpoint.
- Bind WebSocket, CLI, CQRS, RSC, and local runtime adapters to conversation and
  agent-runtime use cases.
- Compose prompt submission, routing knowledge, workflow support, runtime
  sessions, workspace approval, and client projection providers.
- Provide local evidence CLIs for prompt and socket parity workflows.
- Keep runtime wiring close to the gateway without moving core conversation or
  agent logic into this package.

## Does Not Own

- Conversation domain policy, route expectations, or chat session aggregate
  ownership.
- Agent runtime domain policy, model driver contracts, or execution quality
  rules.
- Workspace document, mission, goal, team, report, or provenance ownership.
- Public package exports for reusable domain contracts.

## Provided Collaborations

- Runtime Adapter: WebSocket gateway, CLI runners, RSC composition, CQRS
  handlers, and NestJS module wiring.
- Composition Bundle: provider sets that assemble conversation, runtime,
  workspace approval, and prompt-run capabilities for this process.
- Event Subscriber: command/event handlers used by the local CQRS runtime.

## Consumed Collaborations

- Inbound Port: conversation and agent-runtime use-case contracts.
- Read Model: conversation, workspace, and agent-runtime projections needed to
  render or route chat work.
- Runtime Adapter: NestJS, Socket.IO, Dapr, RSC, and local process environment.

## Public Surfaces

This package has no public `exports` map. Treat it as a runtime app entrypoint,
not as a reusable library contract.

## Structure Notes

Gateway code may wire concrete adapters, but domain rules should remain in the
core-domain packages. If another module needs a reusable contract, export it
from the owning feature or service package instead of deep-importing gateway
files.

## Validation

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run lint
npm run fitness:module-docs
```
