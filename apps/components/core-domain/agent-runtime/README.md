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
- Preserve an optional request-execution-expression shadow in runtime
  preparation and trace it as report-only compatibility evidence without using
  it as instruction admission, execution, effect, or acceptance authority.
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
- Optional `request-execution-expression/v1` shadow projection supplied by the
  Default AI Execution Control adapter after its own deterministic validation.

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

### Bounded model-step execution

`runtimeModeUseCases()` exposes the Agent Runtime-owned bounded model-step
executor. It is a validated multi-turn controller, not a provider-native thread
or Codex app-server session: one driver call produces one candidate, only a
typed validator decision may request another step, and the deterministic bound
is one to three iterations. Abort, unsettled effects, repeated fingerprints,
and repeated candidate digests stop later steps. Public receipts retain only
references, SHA-256 digests, counts, effect state, and terminal status; prompts,
history, candidate text, model output, and reasoning remain runtime-private.

Mastra `1.79.0` is the default replaceable one-step execution mechanism. Each
application-authorized turn creates a metadata-only Mastra Workflow,
RequestContext, and request-scoped Mastra Agent. The dynamic agent has no tools,
is limited to one model step, and delegates exactly one call to the already
selected runtime driver before returning its receipt to the application-owned
loop. Prompt and response bodies stay in the delegated runtime closure rather
than Mastra workflow state. Mastra storage, memory, scorers, external tracing,
provider tools, and automatic fallback are not enabled.
`COLLAB_MODEL_STEP_ENGINE=native` is the explicit one-step rollback; an unknown
value fails closed.

Agent configuration is resolved deterministically before that loop:

1. `framework` establishes capability, effect, model, retention, and three-turn
   upper bounds.
2. `team` may only narrow those bounds and contributes instruction references,
   never prompt bodies.
3. `personal_template` is reusable and explicitly `identity_free`.
4. `runtime_assignment` is the request-scoped individual configuration,
   explicitly `private_runtime`, non-retained, and unable to append instructions.

Every child must preserve the exact parent chain and may only narrow model,
capability, effect, turn, retention, and instruction-append policy. This
configuration does not grant route, tool, effect, approval, acceptance, or
settlement authority.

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
