# A4 Route-Session Authority Decision Request

## Decision state

- `decision_status`: `awaiting_fresh_independent_review`
- `requested_decision`: `yes | no`
- `implementation_authorized_by_this_packet`: `none until exact-packet PASS`
- `development_open_activation_authorized`: `false`
- `provider_or_tool_activation_authorized`: `false`
- `g2_status`: `deferred`
- `supersedes`: only packet `83`'s rejected Gateway route-model timing,
  singleton mutable-scope, and legacy-denial disposition

This is a replacement A4 timing contract. It preserves packet `83`'s useful
owner boundary, deep-freeze/identity checks, monotonic revisions, settlement
semantics, surface/grant distinction, A1-A3 floors, exclusions, and final-edge
zero-invocation requirements where they do not conflict with this packet.

No implementation may begin from this draft. A fresh independent reviewer must
return `PASS` against this exact file. Only then can the user's standing
conditional structural-consistency `yes` be recorded for this packet. A hash
change, scope widening, public transport change, new capability, or review
return requires a new decision.

## Bound evidence

| Material                 | SHA-256 / finding                                                                                                                       |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Packet `83`              | `10b67294555d1fd00042c2fbcae9998266854fcc81af482f855ced10e7a75e2e`                                                                      |
| Review `84`              | `PASS` for the original authority/final-edge design only                                                                                |
| Reconciliation `85`      | `cac6020fb89ea47b7212d22dec92066dccb57e73903effe1b72b671410854421`; return due to mandatory model-readiness and singleton-scope defects |
| Route-session audit `86` | current read-only finding: per-submission session feasible; early full preparation and legacy denial return                             |
| Active plan              | revised to require this replacement decision before any A4 writer                                                                       |

## Approval question

**Yes or no: after fresh independent `PASS` for this exact packet, approve one
serialized A4 implementation and independent validation using the
per-submission Agent Runtime route-session authority, paths, public-type
disposition, tests, rollback, exclusions, and stop conditions below?**

`yes` authorizes no provider, credential, tool, MCP, skill, hook, workspace
write, approval endpoint, external action, `development_open`, or G2
activation. `no` leaves A4 unimplemented and G2 deferred.

## Selected architecture

### Per-submission route session

Agent Runtime composition owns a factory, not one mutable current
configuration for the complete Gateway process. `openRuntimeRouteSession()`
creates a private authority for one Gateway submission after runtime material
is loaded and immediately before `MODEL_CLIENT_FACTORY.create()`.

Its input is narrowly route-stage material:

```ts
interface OpenRuntimeRouteSessionInput {
  readonly requestRefId: string;
  readonly workspacePath?: string;
  readonly providerId?: string;
  readonly model?: string;
  readonly surface: 'workflow_ai_client';
}
```

The owner validates/normalizes this material as it already does for runtime
access. It creates a private session record, allocates a monotonic
session-local epoch, and returns an opaque `RuntimeRouteSession` plus its
deeply frozen `RuntimeExecutionCompatibilitySnapshot`. The route-stage
snapshot is explicitly **not** `Configuration`, has no `Grant`, no approval
settlement, no tool policy, no artifact/package load, and no mutator. It covers
only exact zero-grant surface edges:

```ts
{ kind: 'surface', edgeKind: 'route_model_client_create', surface: 'route_model', subjectRef: <owner-derived> }
{ kind: 'surface', edgeKind: 'route_model_generate_structured', surface: 'route_model', subjectRef: <owner-derived> }
{ kind: 'surface', edgeKind: 'route_model_generate_text', surface: 'route_model', subjectRef: <owner-derived> }
```

The owner derives `subjectRef`; Gateway cannot supply an arbitrary accepted
subject. The server model adapter validates exact session/snapshot identity at
client construction before the test fake, resolver, selector, provider probe,
constructor, process, browser, network, SDK, or model host. The generated
workflow client validates the route-model invocation edge before its first
real/fake model interaction. `CHAT_GATEWAY_TEST_RUNTIME=1` remains a valid
zero-grant test surface only when that check passes; it is not an A4 bypass.

### Same session binds later execution

`RuntimeRouteSession` is an opaque nominal Agent Runtime value. Gateway passes
the identical reference through private application carriers only:

```text
route material -> openRuntimeRouteSession -> MODEL_CLIENT_FACTORY
-> route collaboration snapshot -> route execution handoff
-> runtime manifest/preparation input -> full PrepareRuntimeExecution
-> selected driver -> nested local workflow client
```

Later full preparation receives an optional `runtimeRouteSession` and binds
the existing session before it materializes the real `Configuration`. Binding
allocates the real configuration/settlement revisions in that same session; it
invalidates only the route-stage snapshot for that session. The full prepared
snapshot is then required by outer driver, driver stream/run,
provider/framework/MCP/host final edges exactly as selected in packet `83`.

The route snapshot cannot be used at later execution edges. The full snapshot
cannot be projected by Gateway, copied, reserialized, or replaced. A route
session from a different request, composition factory, or process is
unregistered and blocks. No mutable session state is held in a Nest singleton
other than the immutable factory; overlapping submissions have distinct
authority records and cannot stale one another.

### Settlement and lifecycle

The route-stage state has no approval-required grant. On later full binding,
the existing A4 configuration/settlement lifecycle begins for the final
configuration. The authority checks the injected clock and current state at
every issuance and final-edge comparison. Configuration replacement,
settlement change, revoke, or expiry stales only snapshots issued by that
session. No grant transition or production approval mutator is introduced.

If a route request does not proceed to full preparation, its in-memory session
is disposed when the submission completes/fails; a bounded cleanup hook is
required. Process restart disposes all sessions. Neither restart continuity
nor durable session persistence is authorized.

## Public and internal type disposition

No Socket.IO event, CLI argument/output, HTTP request, trace, reply, status,
DTO, package export-map, package name, dependency, lockfile, root config,
boundary-map, or public Gateway transport contract changes.

The following additive TypeScript changes are selected and must be exactly
reviewed as source-level compatibility changes:

1. Existing Agent Runtime composition interface
   `RuntimeExecutionPreparationUseCases` gains required
   `openRuntimeRouteSession: OpenRuntimeRouteSession` alongside
   `prepareRuntimeExecution`.
2. Existing Agent Runtime public inbound/runtime-orchestration surfaces may
   export only the named opaque `RuntimeRouteSession`,
   `OpenRuntimeRouteSession`, and route-session input/result types needed by
   the existing composition consumer. No authority port, registry, mutation,
   settlement record, or configuration internals is exported.
3. Existing `RuntimeExecutionPreparationInput` gains optional
   `runtimeRouteSession?: RuntimeRouteSession` as an internal composition
   carrier. Omission remains valid for non-Gateway callers; a caller that later
   asks for A4-covered execution without a bound session is unavailable.
4. Gateway's private `ServerAIClientRequest`, runtime model-client port, and
   Agent Runtime adapter inputs gain optional route-session/snapshot carriers.
   They are never placed into an ingress, socket, CLI, or persisted shape.

The independent reviewer must explicitly decide whether item 2 is permitted by
the current existing `./inbound`, `./runtime-orchestration`, and
`./composition` entries. If it requires a new subpath/export-map entry,
unrelated public type, or transport field, return rather than inventing it.

## Exact production authority after approval

### Agent Runtime owner

New:

- `apps/components/core-domain/agent-runtime/domain/execution-configuration/runtime-route-session.ts`
- `apps/components/core-domain/agent-runtime/application/ports/inbound/open-runtime-route-session.ts`
- `apps/components/core-domain/agent-runtime/application/ports/outbound/runtime-execution-compatibility-authority.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/runtime-execution/in-memory-runtime-execution-compatibility-authority.ts`
- `apps/components/core-domain/agent-runtime/application/runtime-execution-compatibility-preflight.ts`

Existing:

- `apps/components/core-domain/agent-runtime/domain/execution-configuration/{approval.ts,configuration.ts,configuration-policies.ts,index.ts}`
- `apps/components/core-domain/agent-runtime/application/{runtime-preparation-lifecycle.ts,use-cases/prepare-runtime-execution-use-case.ts}`
- `apps/components/core-domain/agent-runtime/application/ports/inbound/prepare-runtime-execution.ts`
- `apps/components/core-domain/agent-runtime/composition/{runtime-execution-preparation.ts,runtime-model-adapters.ts,index.ts}`
- `apps/components/core-domain/agent-runtime/runtime-orchestration.ts`
- the exact driver, workflow-client, host, framework, hook, and MCP edge files
  enumerated in packet `83`.

### Gateway composition and private carriers

- `apps/components/generic-sub-domain/chat-gateway/composition/{runtime-collaboration.providers.ts,runtime-adapter.providers.ts,prompt-run-submission.providers.ts}`
- `apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/runtime/runtime-model-client.ts`
- `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/model/server-ai-clients.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/model/{prompt-run-model-readiness.ts,prompt-run-model-execution-collaboration.ts}`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/{prompt-run-route-collaboration-readiness.ts,prompt-run-route-collaboration-readiness-collaborators.ts,prompt-run-route-execution-preparation.ts,prompt-run-route-execution-handoff-types.ts}`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/runtime/{prompt-run-runtime-preparation.ts,prompt-run-runtime-preparation-collaborators.ts}`
- the existing runtime-manifest preparation path that projects
  `RuntimeExecutionPreparationInput`.

`workflow-modification.service.ts` remains strict-unavailable in this slice.
It has no request/session handoff and must not obtain a synthetic route
session. Any restoration is a new product and lifecycle decision.

## Required tests and validation

One Agent Runtime writer implements first; a Gateway writer begins only after
its focused independent validation passes. Tests must prove:

- route model readiness and the credential-free developer-ready test fake
  succeed only with an exact valid route-session snapshot;
- missing, malformed, copied, reserialized, foreign-session, foreign-factory,
  stale, blocked, wrong-edge, or wrong-subject route carriers invoke zero
  fake, resolver, selector, provider probe, constructor, SDK/model host,
  process, browser, network, hook, registry, connect, or tool;
- `generateStructured` and `generateText` use distinct route-model edge
  checks; lazy streams/runs preserve packet-`83` first-advancement rules;
- two overlapping submissions retain independent sessions; binding/finalizing
  one cannot stale the other;
- full binding invalidates the route snapshot only in its own session, requires
  the full snapshot for later driver/local-client edges, and fails closed on
  configuration/settlement/revoke/expiry transitions;
- test-runtime smoke retains deterministic CLI and Socket.IO route behavior
  without real provider credentials or a capability activation;
- workflow modification remains unavailable and no standalone
  `runtimeModelAdapters()` scope can consume a route-session carrier;
- package typecheck/build/test/lint and root fitness remain required after
  focused tests.

No fixture may use a real provider, credential, non-loopback network host,
process, browser, nonempty provider tool/MCP registration, positive workspace
provenance, `development_open`, or a grant-backed capability.

## Rollback and exclusions

Rollback disposes affected in-memory sessions, proves prior snapshot identity
is unregistered, and disables route-model/driver edges before their first
effect. It preserves the strict-unavailable workflow-modification path and
does not restore packet-`83` legacy model-client denial as a substitute for
rollback. Reverting checks while a fake, host, process, browser, or network
edge remains callable is forbidden.

This packet does not authorize persistence, singleton mutable session state,
ambient context, approval mutation endpoint, provider/tool/MCP/skill/hook
grant, external action, workspace write, public approval flow, distributed
A2A behavior, `development_open`, relaxation allowlist, G2 fan-in, or G3
activation.

## Stop conditions

Return to a new decision if any implementation needs a second independent
configuration, a process/global/ambient mutable current scope, a missing
same-session carrier between model and later execution, a new package export
map/subpath, a public transport field, a durable lifecycle, a positive
grant-backed capability, or an A1/A2/A3 semantic change. Discovering another
constructor, callback, process, browser, network, transport, connect, tool,
hook, or irreversible edge outside the packet-`83` inventory is also a stop.
