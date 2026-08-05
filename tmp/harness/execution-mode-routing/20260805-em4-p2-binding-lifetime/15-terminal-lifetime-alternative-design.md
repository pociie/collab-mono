# EM4-P2 Terminal Lifetime Alternative Design

## Verdict

`PASS-ALTERNATIVE-DESIGN` — P2 can resume after an owner decision accepts this design.
The current submission Promise is an execution-attempt boundary, not a logical run
terminal boundary. The opaque Runtime route session and the private shadow continuation
binding therefore require distinct lifetimes. They may share an idempotent lease reference
for cancellation races, but normal submission settlement must close only the Runtime
session.

The minimal terminal owner is the existing Gateway run-transition seam plus two explicit
semantic exceptions: approval/coordination holds and an atomic context-continuation
reservation made before the old run becomes terminal. No event bus, public carrier, new
package surface, Agent Runtime change, Conversation change, or effective execution change
is required.

This report changes no product source and creates no commit. Base revision is `9a9275a`.

## Proven Constraint

The real await chain ends at the selected answer handler:

```text
PromptRunSubmissionWorkflow.send
  -> PromptRunPreparedRouteExecution.start
  -> PromptRunRouteAnswering.answer
  -> selected answer/preparation handler returns
  -> submission finally settles Runtime route session
```

The workspace-edit handler returns after publishing a pending approval. The later
approval workflow accepts/rejects, applies/fails the edit, and updates the run. Thus
`preparedRouteExecution.start()` returning is not terminal. Conversely, keeping the
Runtime route session alive through user approval would expand effective execution
lifetime and is also rejected.

The status seam is usable only with binding state. `waiting_approval` is non-terminal.
`completed | failed | cancelled` is terminal unless the same atomic binding registry
already contains a continuation reservation. This reservation exception is necessary
because `request_context` coordination creates a continuation command and then completes
the old orchestrator before the fire-and-forget `resumeWithContextEvidence()` call.

## Selected Lifetime Model

| Resource                 | Opens                                        | Normal settle                                                     | Retain                                       | Final close owner                                                               |
| ------------------------ | -------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------- |
| Runtime route session    | effective route collaboration                | submission `finally` after the current answer/preparation returns | never across approval or continuation        | existing cancellation-session atomic claim                                      |
| shadow binding candidate | private P1 readiness result                  | discarded if no orchestrator is attached                          | only within the submission stack             | submission before registry attachment                                           |
| attached shadow binding  | binding registry after orchestrator creation | not closed by submission return                                   | approval/handoff or continuation reservation | terminal transition, cancellation, explicit semantic close, expiry, or transfer |
| continuation reservation | atomic move before old terminal transition   | one-shot consume                                                  | only until successor opening or expiry       | successor terminal, invalid consume, expiry, or explicit close                  |

The binding must not contain a `RuntimeRouteSession`, `AbortSignal`, provider/model value,
workspace path, authority reference, prompt content, or public DTO. Runtime session close
counts and order remain exactly as they are at the base revision.

## Principal And Correlation Semantics

The current Gateway has no authenticated principal port at this boundary. `teamId` and
`userId` are claimed submit fields, while `client.id` is the only server-observed
connection identity. P2 must therefore name and store the tuple honestly:

```text
claimedPrincipal = {
  connectionId: client.id,
  claimedTeamId: request.teamId,
  claimedUserId: request.userId
}
```

All three values must be non-blank, copied, frozen, and exact-match for continuation.
They are correlation constraints, not authority. An optional original `taskRef.id` must
also exact-match. Request ref alone can never resolve a binding.

A reconnect changes `client.id` and therefore fails closed to ordinary shadow selection.
Supporting cross-connection reuse requires a future authenticated stable-principal
contract and is outside P2. The implementation must not weaken the check by accepting
team/user claims alone.

Binding resolution additionally requires exact original request ref, orchestrator ref,
sub-agent ref, coordination ref, active/reserved state, unexpired time, matching Runtime
policy version, and a Runtime-approved mode transition. Any mismatch, malformed decision,
transition rejection/throw, replay, or expiry produces no binding candidate and cannot
change the existing continuation request behavior.

## Closed Binding State Machine

```text
candidate
  -> attached(orchestratorRunId)
  -> retained(approval | handoff_review)
  -> reserved_for_continuation(coordinationId, expiresAt)
  -> attached(successorOrchestratorRunId)
  -> ...

candidate -> closed
attached/retained/reserved -> cancelled | expired | closed
```

The registry removes or state-transitions a record before invoking cleanup. The opaque
lease has its own synchronous `open -> closed` guard, so terminal observation,
cancellation, expiry, and duplicate calls may all race while cleanup still executes once.
Transfer moves the same logical binding; it does not copy an independently reusable old
binding.

Expiry is deterministic and timer-free: inject a clock, sweep on register/attach/read/
reserve/consume/terminal/cancel, and close the oldest record on bounded-capacity eviction.
This avoids a process timer and event bus. An expired record is removed before cleanup and
cannot be revived.

## Terminal And Hold Hooks

### Central terminal transition

Add a composition-private terminal-lifetime collaborator to
`PromptRunTransitionRecording`. After `saveOrchestratorRun(next)` succeeds, ensure a
`finally`-protected notification for `completed | failed | cancelled`; notification
errors are swallowed privately so persistence, publisher, replies, and effective run
behavior remain unchanged. The binding registry then:

- closes an attached/retained binding;
- leaves an already `reserved_for_continuation` binding available for one successor; and
- treats duplicate/late notifications as no-ops.

This single seam covers normal model/status completion, final answer generation,
submission failure after an orchestrator exists, workspace approval accept/reject/apply
failure, negotiation cancellation, and user cancellation. It avoids scattering close
calls through every outcome publisher.

### Approval

- Publishing `waiting_approval` is an explicit non-terminal hold. The current submission
  return closes only the Runtime route session.
- Approval accept, reject, and apply failure already produce final orchestrator run
  transitions; the central terminal hook closes the binding.
- User cancellation produces `cancelled`; the same hook closes it. Approval-registry
  cancellation remains unchanged.
- Approval resolution never reuses or reopens the old Runtime route session.

### Coordination and completed-but-resumable transfer

Only an actually materialized `ContextEvidenceContinuationCommand` is a resumable
completion. In `NegotiationResolutionWorkflowService`, after constructing the
`CoordinationExecutionConclusion` but before applying its run transitions:

1. validate the old binding against `client.id`, request/orchestrator/sub-agent/
   coordination refs, task correlation, active state, and expiry;
2. evaluate the Runtime-owned transition through the already bound
   `EvaluateRuntimeModeTransition` port;
3. atomically move the binding to `reserved_for_continuation` only on allow;
4. apply the existing run transitions and public replies unchanged.

The terminal hook observes the reservation and does not close it. Then
`ChatPromptWorkflowService.resumeWithContextEvidence(client, command)` calls
`ContinuablePromptRequests.prepareContinuation(client, command)`. That method preserves
the existing request-snapshot decision and additionally one-shot consumes the private
reservation using the snapshot's claimed team/user/task tuple. The resulting opaque
private continuation lease is passed directly to the internal successor submission; it
is never added to `SubmitPromptRequest` or the continuation command.

If no continuation command exists, reservation is forbidden. `reject_and_cancel` closes
through the cancelled transition. `promote_to_approval` retains the binding. Other
coordination outcomes that neither create a continuation nor a terminal orchestrator
transition should receive an explicit private close disposition at the coordination
owner; expiry remains the safety backstop. P2 must not invent a public run transition to
make cleanup convenient.

### Cancellation linkage

The existing cancellation registry remains the Runtime-session close-once owner. Its
active record may hold the same opaque binding lease solely for the in-flight cancel
race:

- normal `settle()` aborts and closes the Runtime session but does not close the binding;
- `cancel()` claims the record and attempts abort, Runtime close, and binding cancel in
  nested `finally` blocks;
- if submission already settled and removed the cancellation record, the run's cancelled
  transition closes the binding through the binding registry;
- if the terminal hook won first, cancellation's lease close is an idempotent no-op;
- if Runtime close throws, binding cleanup is still attempted; binding failure never
  suppresses the user's cancellation response.

This preserves the existing atomic Runtime claim while acknowledging that its normal
settlement cannot own the longer binding lifetime.

## Minimal Private Ports

`application/ports/outbound/run/prompt-run-shadow-mode-binding-registry.ts` should own:

- deeply immutable binding seed/record and `ClaimedPromptRunPrincipal` types;
- `openCandidate`, `attach`, `retain`, `reserveContinuation`,
  `consumeContinuation`, `terminal`, `cancel`, and `expire` operations;
- an opaque idempotent lease with no public serialization surface;
- closed enums for hold, terminal, close, and rollback reasons.

`application/ports/outbound/run/prompt-run-terminal-lifetime.ts` should expose only the
small delivery seam used by run transitions. It must not be a publisher/read model/event.

The existing `PromptRunCancellationSessionRegistry.register()` may accept an optional
opaque binding lease. Its public package surface does not change because these are
Gateway-internal source ports.

## File And Owner Matrix

| Owner                      | Expected file                                                                                    | Change                                                                              |
| -------------------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| binding contract           | `application/ports/outbound/run/prompt-run-shadow-mode-binding-registry.ts`                      | private state, principal, lease, transfer operations                                |
| terminal delivery          | `application/ports/outbound/run/prompt-run-terminal-lifetime.ts`                                 | terminal notification port only                                                     |
| atomic adapter             | `adapters/outbound/memory/in-memory-prompt-run-shadow-mode-binding-registry.ts`                  | copied/frozen bounded records, clock, claims, expiry                                |
| P1 carrier                 | `application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-readiness.ts`     | return sanitized private seed while keeping observation fail-safe                   |
| private opening            | `.../readiness/prompt-run-opening-readiness{,-collaborators}.ts`                                 | receive connection correlation and carry opaque candidate internally                |
| attachment/attempt cleanup | `.../submission/prompt-run-submission-workflow.ts`                                               | discard before attach, attach after orchestrator, pass lease to cancellation record |
| continuation validation    | `.../context/context-evidence-continuation.ts`                                                   | consult registry with connection + copied snapshot correlation                      |
| continuation carrier       | `.../chat-prompt-workflow.service.ts`                                                            | pass `client.id` and opaque lease to internal successor submission                  |
| completed transfer         | `.../negotiation/resolution/negotiation-resolution-workflow.service.ts`                          | reserve before run transitions; explicit no-command disposition                     |
| terminal seam              | `.../prompt-run/recording/prompt-run-transition-recording.ts` and recorder context               | fail-safe terminal delivery after stored terminal transition                        |
| cancellation race          | cancellation-session port and in-memory adapter                                                  | optional lease; settle Runtime only, cancel both in finally                         |
| composition                | `composition/chat-gateway.tokens.ts`, shadow/workflow/submission/coordination/registry providers | one singleton registry and existing Runtime transition binding                      |

Stop if implementation requires edits to public SubmitPrompt/Socket/CLI/RSC/event/trace/
status/inspection/React contracts, package exports, module-boundary allowlists, Agent
Runtime or Conversation source, provider/model/tool/workspace authority, or a broad event
bus.

## Test Matrix

| Case                                      | Runtime session                 | Binding                                     | Required assertion                                  |
| ----------------------------------------- | ------------------------------- | ------------------------------------------- | --------------------------------------------------- |
| route unavailable / preparation failure   | absent or direct close once     | candidate discarded                         | no record leak, public parity                       |
| normal answer completed                   | close once at attempt return    | terminal close once                         | exact session identity and zero public binding data |
| production approval pending               | close once at submission return | retained                                    | later resolution can settle binding                 |
| approval accepted/rejected/apply failed   | already closed                  | close once on final orchestrator transition | no Runtime reopen/re-close                          |
| pre-execution handoff review              | close once                      | retained                                    | waiting state does not close                        |
| context command materialized              | already closed                  | reserve before old completed transition     | old terminal does not close reservation             |
| valid successor                           | new Runtime attempt independent | one-shot transfer and attach                | old correlation cannot replay                       |
| missing snapshot or request-only lookup   | unchanged                       | no reuse; close/expire reservation          | effective continuation response unchanged           |
| connection/team/user/task mismatch        | unchanged                       | fail closed                                 | reconnect and claimed-principal mismatch rejected   |
| transition reject/throw/malformed         | unchanged                       | no elevation; old terminal/expiry closes    | normal P1 fallback only                             |
| cancel during active attempt              | cancel claim closes once        | same lease closes once                      | finally settle no-op                                |
| cancel after approval hold                | Runtime already closed          | terminal/cancel close once                  | approval cancellation unchanged                     |
| terminal vs transfer / expiry vs transfer | independent                     | exactly one claim winner                    | successor XOR closed, never both                    |
| Runtime close throws                      | attempt recorded claimed        | binding cleanup still attempted             | cancellation reply not suppressed                   |
| binding cleanup throws                    | Runtime count unchanged         | record removed, error contained             | public/effective behavior unchanged                 |
| duplicate terminal/cancel/settle/replay   | no re-close                     | no re-close/reuse                           | active count reaches zero                           |

Also retain the P1 source-negative and differential checks: no binding data in publishers,
logs, JSON fixtures, errors, inspection, public events, React, or effective route/profile/
topology/model/tool/workspace calls; no Agent Runtime deep import; no second Runtime policy
catalog; no `RuntimeRouteSession` in binding storage.

## Owner Decision Required

Accept the following replacement for the invalid single-terminal assumption:

1. Runtime session lifetime ends with the current awaited execution attempt.
2. Shadow binding lifetime ends with semantic terminal/expiry/cancel, or moves through a
   validated continuation reservation.
3. Terminal run status is authoritative only after consulting the same atomic binding
   registry for a pre-existing reservation/hold.
4. `client.id + claimed team/user + optional task` is a fail-closed correlation tuple,
   not authenticated authority; reconnect reuse is not supported in P2.
5. All integration remains composition-private and observational; any need for a public
   field or broad event bus returns the slice.

With that decision recorded, a new bounded P2 implementation slice can proceed and must
receive a different-agent independent race/security review before D1.
