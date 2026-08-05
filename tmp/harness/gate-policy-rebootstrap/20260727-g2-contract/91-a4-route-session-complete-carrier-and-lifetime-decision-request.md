# A4 Route-Session Complete Carrier And Lifetime Decision Request

## Decision state

- `decision_status`: `awaiting_fresh_independent_review`
- `requested_decision`: `yes | no`
- `implementation_authorized_by_this_packet`: `none until exact-packet PASS`
- `development_open_activation_authorized`: `false`
- `provider_or_tool_activation_authorized`: `false`
- `g2_status`: `deferred`

This packet replaces packet `89`, which review `90` returned solely because
the exact complete carrier and terminal cleanup paths were not enumerated. It
retains the selected safety model from `89`: a private Agent Runtime
per-submission route session, a retained zero-grant route-model view, and a
separate later full-execution view. All packet `89` exclusions, A1-A3 floors,
no-activation posture, final-edge inventory, source-level public-surface
limits, and stop conditions remain part of this packet unless made more exact
below.

No implementation may begin from this draft. A fresh independent reviewer must
return `PASS` for its exact hash; only then can the user's standing conditional
`yes` be recorded. A changed hash, missing production carrier, or widened
behavior requires a new decision.

## Bound evidence

| Material                 | SHA-256 / result                                                                                    |
| ------------------------ | --------------------------------------------------------------------------------------------------- |
| Packet `89`              | `bd0041eeabbdb05e5b5d6ab2e701cd9975bd405e2674a0a0e848cb12f734a9e0`; returned                        |
| Review `90`              | `c82b6b277149f1125cce598c74fd9ac9e6be7df721cdfc09736e80cd387ef006`; complete-carrier/cleanup return |
| Route-session audit `86` | `79c3224ef25020ebdcae90fc539da955f08c9d586e7bef8953c6ca3d5e9b6a57`                                  |

## Approval question

**Yes or no: after fresh independent `PASS` for this exact packet, approve the
one serialized A4 route-session implementation and independent validation
described here?**

`yes` does not activate a provider, credential, tool, MCP, skill, hook,
workspace write, approval endpoint, external action, `development_open`, G2,
or G3. `no` leaves A4 unimplemented and G2 deferred.

## Authority, views, and exact lifetime

`openRuntimeRouteSession()` is Agent Runtime-owned and is called after runtime
material is ready but before `MODEL_CLIENT_FACTORY.create()`. It returns one
opaque nominal `RuntimeRouteSession` plus a deeply frozen zero-grant
`routeCompatibility` view for owner-derived route-model client creation,
structured generation, text generation, and first stream advancement.

The Server model adapter validates the exact session/view at each route-model
edge before any test fake, resolver, selector, probe, constructor, SDK/model
host, process, browser, network, registry, hook, connect, or tool. The
retained Gateway model client carries that same private session/view through
structured route and through the later model/status/workspace answer branch.

Full runtime preparation receives the exact same opaque session and binds its
separate full Configuration/settlement state. It issues a separate full view
for all packet-`83` driver/grant-backed final edges. Full binding never
invalidates the zero-grant route-model view. The route view cannot cover a
driver, tool, grant, workspace write, hook, MCP, skill, or external action;
the full view cannot be substituted into the existing route client.

The route view remains valid only for this session until the submission's
terminal success, failure, cancellation, or pre-execution interruption cleanup
runs. Process restart also disposes it. Full configuration/settlement changes
are session-local and cannot stale another submission; they neither grant nor
silently replace the retained route-model view.

## Exact issue, carry, bind, and disposal path

### 1. Issue and unavailable cleanup

- `prompt-run/route/prompt-run-route-collaboration-readiness.ts` opens the
  session after runtime material and puts the opaque session/view only in its
  application-layer `PromptRouteCollaborationSnapshot`.
- `prompt-run/route/prompt-run-route-collaboration-readiness-collaborators.ts`
  receives the open/close ports.
- `prompt-run/model/{prompt-run-model-readiness.ts,prompt-run-model-execution-collaboration.ts}`
  pass the same carrier to the private model client request.
- `application/ports/outbound/runtime/runtime-model-client.ts` and
  `adapters/outbound/model/server-ai-clients.ts` carry and precheck it.
- If client creation or route collaboration becomes unavailable before a
  snapshot is returned, route collaboration itself calls
  `closeRuntimeRouteSession(session)` exactly once before projecting the
  existing unavailable response. No caller-visible session is created.

### 2. Successful carry through route and branch projection

The successful snapshot carries the same opaque session through exactly these
files; each adds only a private field and never recomputes/serializes it:

- `prompt-run/route/{prompt-run-route-execution-preparation.ts,prompt-run-route-execution-readiness-context.ts,prompt-run-route-execution-readiness.ts,prompt-run-route-execution-handoff-types.ts,prompt-run-route-execution-base-handoff.ts,prompt-run-route-execution-handoff.ts,prompt-run-route-answering.ts}`;
- `model-reply/{model-reply-response.ts,model-reply-execution-context.ts,model-reply-runtime-preparation.ts,model-reply-answer-generation.ts}`;
- `status-report/{status-report-response.ts,status-report-execution-context.ts,status-report-runtime-preparation.ts,status-report-answer-generation.ts}`; and
- `workspace-edit/{workspace-edit-approval-context.ts,workspace-edit-planning-context.ts,workspace-edit-planning-preparation.ts,workspace-edit-runtime-preparation.ts,workspace-edit-approval-readiness.ts,workspace-edit-dynamic-workflow-review.ts}`.

These are the complete current branches that receive
`generateAgentReply`/`generateStructuredOutput` from the route model client and
then prepare or run the response. An implementation must stop if another
production branch receives that route client or session.

### 3. Bind into the full Agent Runtime input

The same session is threaded by:

- `prompt-run/runtime/{prompt-run-runtime-preparation.ts,prompt-run-runtime-preparation-collaborators.ts}`;
- `runtime-manifest/{runtime-manifest-preparation.ts,runtime-execution-preparation-request.ts}`; and
- Agent Runtime `application/ports/inbound/prepare-runtime-execution.ts` and
  its existing preparation/composition path.

`RuntimePreparationRequest` gains optional
`runtimeRouteSession?: RuntimeRouteSession` and
`runtimeExecutionPreparationInput()` projects exactly that reference to
`RuntimeExecutionPreparationInput`. No route branch may create a second
Configuration, a new session, or a lookalike carrier.

### 4. Terminal cleanup

`prompt-run/submission/prompt-run-submission-workflow.ts` is the single
submission-lifetime owner. After successful route collaboration it retains the
opaque session in a local variable and executes its existing route/execution
flow inside `try/catch/finally`. The `finally` calls
`closeRuntimeRouteSession(session)` exactly once after normal response,
failure publication, cancellation, or pre-execution interruption. It does not
expose the session to client payloads.

Agent Runtime composition adds
`closeRuntimeRouteSession: CloseRuntimeRouteSession` alongside open and full
preparation. Close is an idempotent owner operation: it unregisters both
views, clears private session state, and returns no authority information.
Gateway cannot mutate revisions, grants, settlements, or configuration.

## Exact owner surfaces

Agent Runtime may add only:

- `domain/execution-configuration/runtime-route-session.ts`;
- `application/ports/inbound/{open-runtime-route-session.ts,close-runtime-route-session.ts}`;
- `application/ports/outbound/runtime-execution-compatibility-authority.ts`;
- `adapters/outbound/runtime-execution/in-memory-runtime-execution-compatibility-authority.ts`; and
- `application/runtime-execution-compatibility-preflight.ts`.

It may update exactly the domain/configuration, preparation, composition,
`inbound.ts`, `runtime-orchestration.ts`, runtime-model-adapters, and packet-`83`
final-edge inventory files needed to implement the two views. Existing
`./composition` and `./inbound` entries may export only opaque session/open/
close types. There is no new export-map or authority mutation surface.

Gateway may update exactly the files named in “Exact issue, carry, bind, and
disposal path,” plus:

- `composition/{runtime-collaboration.providers.ts,runtime-adapter.providers.ts,prompt-run-submission.providers.ts}`; and
- the paired tests for each listed production file.

`workflow-modification.service.ts` remains strict-unavailable with no synthetic
session.

## Required validation

The validation must prove all of the following:

- developer-ready CLI and Socket smoke pass only with a valid zero-grant route
  view; a missing/copied/foreign/disposed/wrong-edge view invokes zero test
  fake or real collaborator;
- structured route and later model/status/workspace answers use the same route
  view through full binding, while later driver/grant-backed edges require the
  distinct full view;
- every path listed above preserves object identity, and each unavailable early
  route case closes exactly once;
- submission `finally` closes exactly once for normal success, caught error,
  cancellation, and pre-execution interruption; all old views then fail before
  a fake/host edge;
- two simultaneous submissions cannot stale or close each other;
- no session is propagated to workflow modification, standalone
  `runtimeModelAdapters()`, public transport, persistence, or an unlisted
  branch;
- focused package tests, developer-ready smoke, package typecheck/build/lint,
  and root fitness are recorded.

No fixture may use a real provider, credential, non-loopback network host,
process, browser, nonempty provider tool/MCP registration, positive workspace
provenance, `development_open`, or a grant-backed capability.

## Exclusions and stop conditions

This packet authorizes no persistence, global/ambient state, positive
capability, approval mutation, public transport field, dependency/config
change, G2 fan-in, or G3 activation. Return to a new decision if a required
path is not listed above, a second Configuration/global current scope is
needed, a view crosses submission boundaries, a lifecycle is durable, a
grant-backed capability becomes positive, or A1/A2/A3 semantics change.
