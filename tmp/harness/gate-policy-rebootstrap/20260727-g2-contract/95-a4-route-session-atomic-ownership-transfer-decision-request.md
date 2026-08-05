# A4 Route-Session Atomic Ownership-Transfer Decision Request

## Decision state

- `decision_status`: `awaiting_fresh_independent_review`
- `requested_decision`: `yes | no`
- `implementation_authorized_by_this_packet`: `none until exact-packet PASS`
- `development_open_activation_authorized`: `false`
- `provider_or_tool_activation_authorized`: `false`
- `g2_status`: `deferred`

This packet replaces packet `93` only to make post-snapshot ownership transfer
atomic. All its exact carrier paths, two-view authority model, pre-snapshot
cleanup, type/export limits, validation matrix, exclusions, and stop
conditions remain binding unless superseded by the exact rule below.

No implementation may begin until a fresh independent reviewer passes these
exact bytes. The user's standing conditional `yes` can apply only after that
PASS.

## Bound evidence

| Material    | SHA-256 / result                                                                                         |
| ----------- | -------------------------------------------------------------------------------------------------------- |
| Packet `93` | `f91df687128afbd5b5079d48388ce750e94d5fc1d6fe205ab28bdebe850a164e`; returned for post-transfer trace gap |
| Review `94` | `41cacb4338ce23dd889cc986a468af0bf10c4b06a413c4469d889577a1ae2ce1`; fresh `RETURN`                       |
| Packet `91` | `a135c961c164f0ce92cc094e698be3c860a8d470bfb7253d4c5a9d0b3b1f0fb3`; complete carrier scope               |

## Approval question

**Yes or no: after a fresh independent `PASS` of this exact replacement,
approve the single serialized A4 route-session implementation and independent
validation bounded by packet `93` plus this atomic post-snapshot rule?**

`yes` activates no provider, credential, grant-backed capability, workspace
write, external action, `development_open`, G2, or G3.

## Atomic post-snapshot ownership transfer

The local `PromptRunRouteCollaborationReadiness.prepare()` rules from packet
`93` remain: it owns a newly acquired session until it returns a successful
snapshot and closes once on every unavailable or thrown pre-snapshot outcome.

At the exact next observable point,
`PromptRunSubmissionWorkflow.send()` captures the opaque session before any
trace, publication, branch selection, route preparation, or other throwable
operation:

```ts
const availability = await routeCollaborationReadiness.readiness(...);
const routeCollaboration = availability.routeCollaboration();
const runtimeRouteSession = routeCollaboration?.runtimeRouteSession;

try {
  publishRouteWorkflowExpectationTrace(...);
  if (!routeCollaboration) return;
  // existing route execution and prepared execution
} catch (error) {
  // existing failure publication
} finally {
  if (runtimeRouteSession) closeRuntimeRouteSession(runtimeRouteSession);
}
```

The `try/finally` starts immediately after local capture and covers the current
trace publication plus every later route/execution/answer path. A successful
route snapshot transfers cleanup ownership to this variable exactly once; the
route-collaboration-local finalizer is suppressed only after the snapshot
return. If there is no snapshot, local route collaboration already disposed
the session and the submission workflow holds nothing.

The snapshot remains private application data. This rule does not alter
trace/socket/CLI payloads or expose session, authority, revision, grant, or
settlement data. The retained route-model view stays valid only for that
submission through its normal answer flow; the separate full view remains
mandatory for driver/grant-backed final edges.

## Required added validation

Add to the complete packet-`93` matrix:

- a trace publisher that throws after a successful returned snapshot closes the
  captured session exactly once before the error failure projection;
- old route/full views from that session cannot reach a fake, resolver,
  selector, probe, constructor, host, process, browser, network, hook,
  registry, connect, or tool after trace-throw disposal;
- normal trace publication transfers ownership once and terminal
  success/error/pre-execution interruption still closes once;
- concurrent submissions retain separate sessions even when one trace throws.

## Retained exact scope and stops

The implementation may edit only the complete Agent Runtime and Gateway path
lists in packet `93`, including
`prompt-run/submission/prompt-run-submission-workflow.ts` and its paired test.
It may not add a registry, public transport field, durable lifecycle,
positive capability, new export-map path, unlisted carrier, or A1/A2/A3
semantic change. Any such need returns to a new decision.
