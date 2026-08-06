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
- Authenticate browser WebSocket handshakes through Admin session discovery,
  revalidate each event, and carry protected Admin/Board calls through a
  request-scoped on-behalf-of context.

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

Browser sockets accept only exact `COLLAB_TRUSTED_ORIGINS` values and the
`collab_session` Cookie header. Originless clients are not classified in this
slice and therefore fail closed. Process-global status, inspection,
cancellation, approval, coordination, negotiation, routing settlement, and
session search remain unavailable until their records carry a verifiable
principal/team owner.

Protected service reads require exactly two least-privilege records in
`COLLAB_CHAT_SERVICE_IDENTITIES_JSON`: one `admin` identity with only
`team:read`, and one `board` identity with only `workspace:read`. Their IDs and
tokens must exactly match records installed in Admin's
`COLLAB_ADMIN_SERVICE_IDENTITIES_JSON` and Board's
`COLLAB_BOARD_SERVICE_IDENTITIES_JSON`. Missing, duplicate, ambiguous, short,
or over-privileged configuration prevents startup; the gateway never falls
back to a browser cookie or a previous socket's authority. CLI execution is
explicitly disabled until a dedicated OBO acquisition contract exists.

Personal model-setting reads use the same protected Admin service identity and
principal projection. Model credentials remain write-only and are never
returned to the Gateway, conversation state, tool settings, or launch policy.

## Validation

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run lint
npm run fitness:module-docs
```
