# Agent Runtime

## Boundary

- Package: `@collab/feature-agent-runtime`
- Boundary key: `feature-agent-runtime`
- Source path: `apps/components/core-domain/agent-runtime`
- Governance role: `core-domain`
- Shape: `full-hexagonal`

This module owns the core domain language for agent definitions, workflow
planning, runtime execution preparation, negotiation, execution traces, quality
signals, and improvement proposals.

## Responsibilities

- Define agent and workflow runtime concepts that remain independent of a
  concrete SDK or transport.
- Expose inbound use-case contracts for defining agents, planning workflows,
  preparing execution, running negotiation sessions, recording traces, and
  evaluating execution quality.
- Maintain read models for runtime planning, context inspection, execution
  confidence, handoff evidence, and phase-level workflow architecture reports.
- Discover bounded runtime-capability descriptors and decide progressive
  disclosure candidates without granting execution authority.
- Provide composition bundles that wire runtime use cases to selected adapters.
- Keep SDK-specific execution behind runtime orchestration and composition
  surfaces.

## Does Not Own

- Chat session routing, message history, or instruction exchange ownership.
- Team membership, project enrollment, or team-level agent activation policy.
- Workspace document, mission, or goal lifecycle.
- Report event storage, publication evidence storage, or provenance traversal.
- API keys, process supervision, HTTP/WebSocket runtime startup, or UI routes.

## Provided Collaborations

- Inbound Port: agent definition, workflow planning, runtime preparation,
  negotiation, execution, trace, quality, and improvement use-case contracts.
- Read Model: immutable projections for runtime planning, quality, context, and
  handoff decisions.
- Runtime Adapter Contract: runtime driver and execution surface contracts for
  concrete model or agent SDK integration.
- Composition Bundle: factories for assembling runtime use cases with concrete
  repositories, model clients, session stores, and runtime drivers.

## Consumed Collaborations

- Outbound Port: repositories for agent definitions, workflow declarations,
  quality profiles, observations, sessions, and execution traces.
- Runtime Adapter: concrete model clients, agent SDK drivers, tool execution,
  filesystem sandbox, and context hydration.
- Event Publisher or observer capability supplied by composition when execution
  observations must leave the module.

## Public Surfaces

| Subpath                                               | Purpose                                         |
| ----------------------------------------------------- | ----------------------------------------------- |
| `@collab/feature-agent-runtime`                       | Feature id plus narrow public entry namespace.  |
| `@collab/feature-agent-runtime/inbound`               | Stable inbound use-case contracts.              |
| `@collab/feature-agent-runtime/read-model`            | Serializable runtime and quality projections.   |
| `@collab/feature-agent-runtime/runtime-orchestration` | Runtime driver and execution surface contracts. |
| `@collab/feature-agent-runtime/composition`           | Composition bundle for concrete runtime wiring. |

Prefer explicit subpaths for collaborators. Do not deep-import private
`domain`, `application`, `adapters`, or concrete SDK files.

### Runtime-context discovery

The composition surface can assemble a bounded, read-only discovery pipeline
for repository-owned agent, skill, MCP, and loop descriptors. The model sees
only sanitized descriptors and proposes candidates; deterministic domain
admission remains authoritative for kind, level, round, item, body, and token
budgets. Discovery and selection never grant tool, MCP, filesystem, or runtime
execution authority.

The current slice plans descriptor and body disclosure but does not materialize
selected bodies into a prompt. Sufficiency re-evaluation and effective context
rollout remain later, explicitly gated work.

## Structure Notes

The root entry is intentionally small. Domain and application language should
stay framework-independent; SDK work belongs behind outbound adapters or
composition. Composition may depend on concrete adapters, but application use
cases must depend on ports.

## Validation

```sh
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/core-domain/agent-runtime run lint
npm run fitness:module-docs
```
