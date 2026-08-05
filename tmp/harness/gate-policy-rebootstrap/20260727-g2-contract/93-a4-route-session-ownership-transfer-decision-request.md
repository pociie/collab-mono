# A4 Route-Session Ownership-Transfer Decision Request

## Decision state

- `decision_status`: `awaiting_fresh_independent_review`
- `requested_decision`: `yes | no`
- `implementation_authorized_by_this_packet`: `none until exact-packet PASS`
- `development_open_activation_authorized`: `false`
- `provider_or_tool_activation_authorized`: `false`
- `g2_status`: `deferred`

This exact replacement incorporates the complete carrier, two-view, owner,
public-surface, validation, exclusion, and stop contract of packet `91` except
for its returned pre-snapshot cleanup rule, which is replaced below. Packet
`91` is bound for every non-conflicting detail; no implementation may combine
its old cleanup language with this packet.

A fresh independent `PASS` for these exact bytes is required before the user's
standing conditional `yes` can be recorded. No writer may start before then.

## Bound evidence

| Material                 | SHA-256 / result                                                                                           |
| ------------------------ | ---------------------------------------------------------------------------------------------------------- |
| Packet `91`              | `a135c961c164f0ce92cc094e698be3c860a8d470bfb7253d4c5a9d0b3b1f0fb3`; returned only for pre-snapshot cleanup |
| Review `92`              | `ab936681ec675bc0f496db13841ed615ad81a60d7af8184620a6870f27ec8f49`; fresh `RETURN`                         |
| Route-session audit `86` | `79c3224ef25020ebdcae90fc539da955f08c9d586e7bef8953c6ca3d5e9b6a57`                                         |

## Approval question

**Yes or no: after a fresh independent `PASS` of this exact replacement,
approve the one serialized A4 route-session implementation and independent
validation bounded by packet `91` plus the replacement ownership-transfer
contract below?**

`yes` activates no provider, credential, grant-backed tool/MCP/skill/hook,
workspace write, approval endpoint, external action, `development_open`, G2,
or G3. `no` leaves A4 unimplemented and G2 deferred.

## Retained selected design

Agent Runtime owns an immutable composition factory and a private authority
record per prompt submission. `openRuntimeRouteSession()` returns an opaque
`RuntimeRouteSession` and deeply frozen zero-grant route-model view after
runtime material and before `MODEL_CLIENT_FACTORY.create()`. The view covers
only route client create, structured/text generation, and first stream
advancement. It remains valid for the request's retained route client across
structured routing and later model/status/workspace answers.

Later full preparation binds the same opaque session and issues a distinct full
Configuration/settlement view used only for packet-`83` driver/grant-backed
edges. Full binding never turns a route view into a full view and never
invalidates the retained route-model view. Each submission scope is independent;
no singleton/global/ambient current configuration exists.

The exact private carrier paths, Agent Runtime paths, Gateway model/route/
branch paths, source-level additive type limits, exclusions, and final-edge
tests are those exhaustively listed in packet `91`. In particular the
submission workflow, route execution readiness context, shared runtime
preparation reconstruction, model/status response projections, and
workspace-edit approval context are all explicitly in scope.

## Replacement: ownership transfer and exactly-once cleanup

### State ownership

A newly opened session starts in private state `acquired`. It is owned locally
by `PromptRunRouteCollaborationReadiness.prepare()` until that method returns a
successful `PromptRouteCollaborationSnapshot` containing the exact opaque
session reference. Only at that return does ownership transfer to
`PromptRunSubmissionWorkflow.send()`.

The session is never placed in a domain availability object, request payload,
trace, client event, persistence record, or module/global registry. Its only
Gateway carriers are the private snapshot/handoff/branch fields listed in
packet `91`.

### Route-collaboration-local cleanup

After `openRuntimeRouteSession()` succeeds,
`PromptRunRouteCollaborationReadiness.prepare()` must use one local
`transferred` flag and one `try/finally` around every subsequent operation:

```ts
const acquired = openRuntimeRouteSession(...);
let transferred = false;
try {
  const model = modelReadiness.prepare({ ..., runtimeRouteSession: acquired.session });
  if (!model.ok) return undefined;
  const routed = await structuredRouteReadiness.prepare(...);
  const snapshot = { ..., runtimeRouteSession: acquired.session };
  transferred = true;
  return snapshot;
} finally {
  if (!transferred) closeRuntimeRouteSession(acquired.session);
}
```

For every acquired session that does not transfer with a returned snapshot,
the Agent Runtime close port is called exactly once before `prepare()` returns
`undefined` or rethrows. The port is idempotent as a final safety property,
but callers must not rely on duplicate calls as normal flow.

This includes all post-open/pre-snapshot outcomes:

1. synchronous throw from model-client preparation or its required precheck;
2. unavailable model-client projection;
3. rejection/throw from structured routing; and
4. any later exception before the snapshot return.

After local close, both route/full views are unregistered. No test fake,
resolver, selector, provider probe, constructor, SDK/model host, process,
browser, network, hook, registry, connect, or tool may be reached through the
old view.

### Submission-lifetime cleanup after transfer

Only a successful route-collaboration snapshot assigns
`runtimeRouteSession` to the local variable in
`PromptRunSubmissionWorkflow.send()`. Its existing route execution and answer
flow is wrapped in `try/catch/finally`. The `finally` invokes
`closeRuntimeRouteSession(session)` exactly once after normal completion,
caught error/failure publication, or a returned pre-execution interruption.

Current cancellation checks may cause the existing execution flow to return;
that return reaches the same `finally`. This packet does not add a new
cross-request cancellation registry, cancellation transport, or persistence.
If current cancellation can leave a started submission promise non-settled
without reaching that `finally`, stop and open a separate lifecycle decision.

`CloseRuntimeRouteSession` is an idempotent Agent Runtime composition/inbound
operation. It unregisters the session's route/full views and clears only
private session state; it returns no authority, revision, grant, or settlement
data. Gateway never obtains a state-mutating authority API.

## Required additional tests

In addition to every packet-`91` validation, add focused tests proving:

- a synchronous model preparation/precheck throw closes the acquired session
  before rethrow;
- unavailable model readiness closes once and never transfers ownership;
- structured route rejection closes once before rejection reaches the
  submission failure projection;
- every pre-snapshot disposal makes copied/original route and full views
  unavailable with zero fake/resolver/host/probe/constructor/process/browser/
  network/hook/registry/connect/tool invocation;
- successful transfer suppresses local cleanup, then submission `finally`
  closes once for normal model/status/workspace completion, caught failure,
  and pre-execution interruption;
- no session remains usable after terminal close and concurrent submissions
  never close/stale one another.

## Stop conditions

Return to a new decision if cleanup needs a session registry outside the
request, a public cancellation/transport field, a durable lifecycle, an
unlisted carrier path, a second Configuration, global/ambient state,
cross-submission invalidation, a positive capability, or an A1/A2/A3 semantic
change.
