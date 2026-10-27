# Conversation

## Boundary

- Package: `@collab/feature-conversation`
- Boundary key: `feature-conversation`
- Source path: `apps/components/core-domain/conversation`
- Governance role: `core-domain`
- Shape: `full-hexagonal`

This module owns the core conversation domain for instruction exchange, chat
sessions, execution coordination, adjustment settlement, and route expectations.

## Responsibilities

- Model conversation channels, threads, exchanges, execution plans, coordination
  requests, and instruction routing decisions.
- Expose inbound use-case contracts for opening sessions, receiving
  instructions, publishing messages, classifying intent, routing requests,
  resolving coordination, and submitting adjustments.
- Provide read models that downstream runtimes and UI layers can use without
  coupling to internal domain objects.
- Keep conversation policy and execution expectation language independent of the
  transport that carries messages.
- Bind framework, team, identity-free personal-template, and private runtime
  assignment references to each routed request without importing Mastra or a
  model-provider SDK.
- Provide composition factories for assembling the conversation module in an app
  or gateway.

## Does Not Own

- Agent runtime driver selection, model execution implementation, or tool
  sandboxing.
- Team membership, workspace storage, document parsing, report event storage, or
  provenance traversal.
- WebSocket, HTTP, CLI, RSC, or browser runtime startup.
- Concrete persistence, remote service clients, or external SDK adapters except
  where composition binds them through ports.

## Provided Collaborations

- Inbound Port: chat session, instruction, adjustment, coordination, and route
  use-case contracts.
- Read Model: route execution expectations, workflow coordination expectations,
  and conversation state projections.
- Composition Bundle: factories and role ports for binding use cases to
  repositories, workflow registries, and event publishers.

## Consumed Collaborations

- Outbound Port: repositories for channels, conversations, threads, executions,
  memory, workflow registries, and adjustment resolution.
- Runtime Adapter: instruction processors and workflow executors supplied by the
  app or gateway composition root.
- Read Model: workspace and agent-runtime projections when a route needs
  context or executable agent capability.

## Public Surfaces

| Subpath                                    | Purpose                                          |
| ------------------------------------------ | ------------------------------------------------ |
| `@collab/feature-conversation`             | Feature id plus narrow public entry namespace.   |
| `@collab/feature-conversation/inbound`     | Stable inbound use-case contracts.               |
| `@collab/feature-conversation/read-model`  | Serializable conversation and route projections. |
| `@collab/feature-conversation/composition` | Composition bundle for concrete module wiring.   |

Prefer explicit subpaths for collaborators. Do not deep-import private
`domain`, `application`, `adapters`, or concrete workflow files.

## Structure Notes

The module is a core domain boundary. Transport adapters should stay outside the
domain and application layers, and composition should be the only place that
binds conversation use cases to runtime implementations.

Execution-scope binding is chronology and routing context only. It contains
validated opaque references and fixed privacy boundaries; Agent Runtime owns
configuration resolution, while the Gateway owns the runtime projection from
the authenticated request. It grants no execution or acceptance authority.

## Validation

```sh
npm --prefix apps/components/core-domain/conversation run typecheck
npm --prefix apps/components/core-domain/conversation run test
npm --prefix apps/components/core-domain/conversation run lint
npm run fitness:module-docs
```
