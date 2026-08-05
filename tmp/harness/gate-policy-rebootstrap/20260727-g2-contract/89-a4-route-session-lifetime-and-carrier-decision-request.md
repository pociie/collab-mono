# A4 Route-Session Lifetime And Carrier Decision Request

## Decision state

- `decision_status`: `awaiting_fresh_independent_review`
- `requested_decision`: `yes | no`
- `implementation_authorized_by_this_packet`: `none until exact-packet PASS`
- `development_open_activation_authorized`: `false`
- `provider_or_tool_activation_authorized`: `false`
- `g2_status`: `deferred`

This packet supersedes the unimplemented A4 route-session portions of packet
`87` after its independent review `88` returned. It preserves the conclusion
that Agent Runtime must own per-submission session authority and that no public
Gateway transport is changed. It corrects the route-client lifetime and exact
carrier omissions identified by review `88`.

No implementation may begin from this draft. A fresh independent reviewer must
return `PASS` for its exact bytes. Only then may the user's standing conditional
`yes` be recorded. Any changed hash or need beyond the listed paths, types,
behavior, tests, exclusions, or stops returns to a new decision.

## Bound evidence

| Material                 | SHA-256 / result                                                             |
| ------------------------ | ---------------------------------------------------------------------------- |
| Packet `87`              | `ded7bcc4b653b77dc32ec73ae640b356aab470a64d78006c15ae97db65c5af1a`; returned |
| Review `88`              | fresh independent `RETURN`; route client lifetime and exact-carrier defects  |
| Reconciliation `85`      | `cac6020fb89ea47b7212d22dec92066dccb57e73903effe1b72b671410854421`           |
| Route-session audit `86` | `79c3224ef25020ebdcae90fc539da955f08c9d586e7bef8953c6ca3d5e9b6a57`           |

## Approval question

**Yes or no: after fresh independent `PASS` for this exact packet, approve one
serialized A4 implementation and independent validation using this
per-submission route-session authority, its retained zero-grant route-model
view, later full-execution view, exact carriers, rollback, exclusions, and
stop conditions?**

`yes` authorizes no provider, credential, tool, MCP, skill, hook, workspace
write, approval endpoint, external action, `development_open`, G2 fan-in, or
G3 activation. `no` leaves A4 unimplemented and G2 deferred.

## Selected authority and lifetime model

### One private session, two non-interchangeable views

`openRuntimeRouteSession()` is Agent Runtime-owned and runs after Gateway has
loaded runtime material but immediately before `MODEL_CLIENT_FACTORY.create()`.
It allocates one private authority record per prompt submission, bound to its
request reference and composition-factory identity. Gateway receives only:

```ts
interface OpenRuntimeRouteSessionResult {
  readonly session: RuntimeRouteSession; // opaque nominal identity
  readonly routeCompatibility: RuntimeExecutionCompatibilitySnapshot;
}
```

The initial frozen `routeCompatibility` view is **not** a Configuration, Grant,
or settlement. It has no tool policy, artifact/package load, approval state, or
mutator. It covers only owner-derived, zero-grant route-model edges:

```ts
route_model_client_create;
route_model_generate_structured;
route_model_generate_text;
route_model_stream_text;
```

The model client validates exact session and route-view identity before any test
fake, resolver, selector, provider probe, constructor, SDK/model host,
process, browser, network, registry, hook, connect, or tool. The client keeps
a private reference to the route session and validates the matching route-model
edge at each structured/text/stream operation, including first lazy iterator
advancement. `CHAT_GATEWAY_TEST_RUNTIME=1` is an A4-covered zero-grant test
surface, never a bypass.

Later full runtime preparation binds the _same_ opaque session and creates its
separate full-execution Configuration/settlement state and frozen full view.
The full view covers the driver, workflow client, local-tool, provider,
framework, hook, and MCP edges selected by packet `83`. It must be used at
those later full-execution edges.

Binding full execution **does not invalidate the route-model view**. The
already-created route client remains eligible for the same submission's
structured route and later legacy answer generation. This preserves the actual
lifetime:

```text
route client -> structured route -> full preparation
  -> model/status/workspace branch answer through the same route client
  -> terminal success/failure/interruption cleanup -> session disposal
```

The two views are non-interchangeable. A route view never authorizes a
driver/tool/grant edge; a full view cannot be substituted into an existing
route client. Both views fail closed on copied, reserialized, foreign-session,
foreign-factory, wrong-edge, wrong-subject, disposed, or malformed input.
Route view validity ends only with its own session's terminal
success/failure/cancellation/interruption disposal or process restart. It has
no approval settlement to revoke. Full view changes, grants, settlement
revoke, or expiry do not silently grant any route capability and do not stale
another submission's route client.

### Scope and concurrency

The composition object owns an immutable factory/implementation only. It does
not retain a process-global mutable “current configuration.” Each request
receives a private session authority, so binding/finalizing submission A cannot
stale the route or full view of submission B. No global map, ambient context,
Gateway-issued lookalike, synthetic Configuration, or durable session is
allowed.

### Full configuration relation

The route view is a pre-configuration model-surface admission record, not a
second independently valid execution Configuration. Full preparation is still
the sole origin of Configuration, grants, settlement, tool/skill/MCP/hook
loads, and full final-edge compatibility. Gateway must pass the opaque session
to that preparation; it may not recreate route material or predict a full
configuration.

## Public and private carrier contract

No Socket.IO event, CLI input/output, HTTP input, trace, reply/status payload,
DTO, persistence record, package export-map key, package name, dependency,
lockfile, root config, or boundary-map change is authorized.

The approved additive TypeScript surface is limited to:

1. `RuntimeExecutionPreparationUseCases` gains
   `openRuntimeRouteSession: OpenRuntimeRouteSession`.
2. Existing Agent Runtime `./composition` and `./inbound` entries may expose
   only `OpenRuntimeRouteSession`, its input/result, and opaque
   `RuntimeRouteSession`. They may not expose an authority port, registry,
   mutable state, settlement record, or Configuration internals.
3. `RuntimeExecutionPreparationInput` and Gateway private preparation request
   shapes gain optional `runtimeRouteSession`. Omission remains source
   compatible for non-Gateway callers; it is unavailable for any A4-covered
   full-execution edge.
4. Gateway private `ServerAIClientRequest`, model-client port, and Agent
   Runtime adapter inputs gain the opaque session plus frozen route-view
   carrier. Neither appears in ingress or public transport.

The reviewer must return if this needs a new export-map/subpath, a public
transport field, or any public authority mutation.

## Exact production paths

### Agent Runtime

New:

- `domain/execution-configuration/runtime-route-session.ts`
- `application/ports/inbound/open-runtime-route-session.ts`
- `application/ports/outbound/runtime-execution-compatibility-authority.ts`
- `adapters/outbound/runtime-execution/in-memory-runtime-execution-compatibility-authority.ts`
- `application/runtime-execution-compatibility-preflight.ts`

Existing:

- `domain/execution-configuration/{approval.ts,configuration.ts,configuration-policies.ts,index.ts}`
- `application/{runtime-preparation-lifecycle.ts,use-cases/prepare-runtime-execution-use-case.ts}`
- `application/ports/inbound/prepare-runtime-execution.ts`
- `composition/{runtime-execution-preparation.ts,runtime-model-adapters.ts,index.ts}`
- `inbound.ts` and `runtime-orchestration.ts`
- the exact driver, workflow-client, local-tool, provider/framework, hook, and
  MCP final-edge inventory of packet `83`.

### Gateway: issue and carry the route view

- `composition/{runtime-collaboration.providers.ts,runtime-adapter.providers.ts,prompt-run-submission.providers.ts}`
- `application/ports/outbound/runtime/runtime-model-client.ts`
- `adapters/outbound/model/server-ai-clients.ts`
- `prompt-run/model/{prompt-run-model-readiness.ts,prompt-run-model-execution-collaboration.ts}`
- `prompt-run/route/{prompt-run-route-collaboration-readiness.ts,prompt-run-route-collaboration-readiness-collaborators.ts,prompt-run-route-execution-preparation.ts,prompt-run-route-execution-handoff-types.ts,prompt-run-route-execution-base-handoff.ts,prompt-run-route-execution-handoff.ts,prompt-run-route-answering.ts}`
- `runtime-manifest/{runtime-manifest-preparation.ts,runtime-execution-preparation-request.ts}`

### Gateway: every branch that binds full preparation after route client creation

- `model-reply/{model-reply-execution-context.ts,model-reply-runtime-preparation.ts,model-reply-answer-generation.ts}`
- `status-report/{status-report-execution-context.ts,status-report-runtime-preparation.ts,status-report-answer-generation.ts}`
- `workspace-edit/{workspace-edit-planning-context.ts,workspace-edit-runtime-preparation.ts,workspace-edit-planning-preparation.ts,workspace-edit-approval-readiness.ts,workspace-edit-dynamic-workflow-review.ts}`
- the paired context/collaborator files only when needed to preserve an
  existing private type through the explicitly listed path; any other
  production path is a stop.

`workflow-modification.service.ts` remains strict-unavailable: it receives no
request-bound route session and must not be synthetically restored.

## Required validation

The implementation must prove:

- the developer-ready CLI and Socket smoke gets an exact valid route view
  before its deterministic test fake and retains it through final answer;
- normal structured route, status answer, model reply, and workspace-edit
  review use the same request's route session, while a foreign/copy/stale/
  disposed carrier has zero fake/resolver/selector/probe/constructor/host/
  process/browser/network/hook/registry/connect/tool invocation;
- full preparation creates and checks the separate full view at later driver
  and grant-backed edges without invalidating the route-model view;
- two overlapping submissions cannot stale each other;
- missing/wrong route/full views are rejected at each distinct edge;
- terminal success, error, cancellation, pre-execution interruption, and
  process restart dispose the route session and make all old views unavailable;
- no branch can route a session into workflow modification or an unapproved
  standalone `runtimeModelAdapters()` scope;
- focused package tests, developer-ready smoke, package typecheck/build/lint,
  and root governance fitness are recorded.

Fixtures may not enable real providers, credentials, non-loopback network,
processes, browsers, nonempty provider tool/MCP registration, positive
workspace provenance, `development_open`, or any grant-backed capability.

## Rollback, exclusions, and stops

Rollback disposes affected sessions and proves all prior route/full snapshots
unregistered before any test fake or real host edge. It does not replace
rollback with packet `83`'s denied route-model behavior.

This packet does not authorize persistence, singleton mutable session state,
ambient context, approval mutation endpoint, provider/tool/MCP/skill/hook
grant, external action, workspace write, public approval flow, distributed
A2A, `development_open`, G2 fan-in, or G3 activation.

Return to a new decision if implementation needs a second Configuration,
global/ambient state, cross-submission invalidation, a missing carrier in any
listed branch, new public transport/export-map scope, a durable lifecycle,
positive grant-backed capability, or A1/A2/A3 semantic change. A newly
discovered final edge outside the packet `83` inventory is also a stop.
