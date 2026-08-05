# EM4 P2-B2 successor transfer analysis

## Decision

`PASS-B2-TRANSFER-DESIGN`

Base `a335a96` has the required B1 lifetime hooks, and the existing Gateway-private seams
are sufficient to implement reservation and one-shot successor transfer without changing
`SubmitPromptRequest`, `ContextEvidenceContinuationCommand`, any public carrier, or any
Agent Runtime / Conversation source. Implementation is authorized only with the private
ordering, cancellation owner, and registration rollback described below.

## Current executable path

The current continuation path is:

1. `NegotiationResolutionWorkflowService.apply()` materializes a
   `ContextEvidenceContinuationCommand` in
   `CoordinationResolution.concludeForExecution()`.
2. `settleCoordinationResolution()` emits traces, applies sub-agent and old-orchestrator
   patches, and publishes the existing reply before returning the command.
3. The old orchestrator `completed` save reaches the B1 central terminal notifier during
   step 2. Without a pre-transition reservation this closes the binding.
4. `CoordinationWorkflowService.resolve()` publishes the existing negotiation/coordination
   state and then fire-and-forgets `ChatPromptWorkflowService.resumeWithContextEvidence()`.
5. `ContinuablePromptRequests.prepareContinuation()` either reports the missing original
   snapshot or creates the ready successor request with the original request ref, copied
   task, augmented context refs, and running task status.
6. The ready request re-enters the ordinary submission workflow.
7. `PromptRunRouteExecutionPreparation.prepare()` opens execution context. Its orchestrator
   opening calls `createOrchestratorRun()`, which saves the run, attaches session
   persistence, publishes the started run, and records opening traces before preparation
   returns the exact orchestrator.
8. Submission then registers the Runtime route session and starts the prepared execution.

The existing dormant shadow foundation already provides:

- one-shot prepared-successor authority and generation;
- fresh continuation derivation and zero-grant successor seed;
- revision-bound reservation challenge;
- hardened authorizer accepting only derivation, reservation, and cancellation proofs;
- Runtime evaluation inside a synchronous registry pre/post check;
- one-shot transition receipt and atomic `consume()` that moves the same record, advances
  revision/attempt epoch, and returns the successor attempt capability.

The missing production owners are the reservation/transfer coordinator and the exact
three-run cancellation challenge authority.

## Required reservation-before-terminal hook

Add one optional application-private hook inside `settleCoordinationResolution()` after
the complete command exists and after trace intent emission, but before
`applyRunTransition()` updates the old orchestrator:

```text
complete ContextEvidenceContinuationCommand
  -> private reserve(command object identity, client connection)
  -> existing sub-agent/orchestrator transitions
  -> existing reply and workflow publications unchanged
```

The B1 lifetime owner must retain the original request/task/principal facts captured with
the attached binding. Reservation takes only the complete command plus current connection
identity; it must not accept caller-authored team/user/task facts. It validates exact old
request, old orchestrator, required sub-agent, coordination, connection, current revision,
and attached/retained state, then calls registry `reserve()` with bounded expiry.

The coordinator stores the resulting opaque reservation lease in a bounded process-local
table keyed by the exact command object identity. The command remains unchanged and may
continue to appear in existing trace/reply data; reservation id, handle, revision, seed,
and lease never enter it. A copied/deserialized/replayed command has no private identity and
therefore follows the ordinary unbound continuation path.

No command, missing binding, reconnect, mismatch, expiry, or reserve failure must be
contained. Existing settlement and continuation still run, while private reuse becomes
unavailable and cannot replay.

## Actual prepared successor and private distinction

`PromptRunShadowModePreparedSuccessorOwner` must remain the only owner that calls the
actual `ContinuablePromptRequests.prepareContinuation()` ready branch for a reserved
command. Refactor its private result to carry the ready request together with the opaque
prepared-successor receipt. It derives claimed team/user from that ready request and the
connection id from the current client; callers do not provide successful principal facts.

The exact ready request object becomes the second private identity key. Before calling the
unchanged `send(client, request)`, the coordinator binds that object to the claimed
reservation and prepared receipt in a bounded/one-shot private table. Ordinary sends have
no entry. This distinguishes a reserved successor without adding a field to
`SubmitPromptRequest` or the remembered snapshot.

Submission claims this private entry by exact request object and connection identity. It
still performs the existing opening. For a claimed reserved successor it runs fresh
continuation readiness using the prepared receipt. The fresh readiness result must expose
only:

- the opaque derivation receipt; and
- the matching opaque prepared-successor generation needed by the cancellation authority.

No raw seed, checks, workspace authority, reason, or evidence becomes caller material.
Once fresh derivation succeeds, the coordinator burns/drops the competing ordinary opening
seed and skips ordinary candidate creation. If preparation/derivation fails, it closes or
expires the reservation and allows the exact existing continuation to proceed through the
ordinary/unbound path.

## Successor persistence and transfer order

After route preparation returns the exact persisted successor orchestrator and before
successor cancellation-session registration, run this synchronous private critical
section with no `await`, publisher, event, or external callback between authorization and
consume:

```text
persisted successor orchestrator returned by existing preparation
  -> issue exact old/sub-agent/successor cancellation challenge
  -> issue current revision/reservation challenge
  -> authorizer.authorize(derivation, reservation, cancellation)
  -> receive opaque transition receipt
  -> lifetime owner atomically consume and move old mapping to successor
  -> obtain successor attempt capability
  -> register existing successor Runtime session with that capability
  -> start existing successor execution
```

The lifetime owner must precheck successor-id conflict, mark the reservation busy, call
registry `consume()` once, then move its strong owner entry from old orchestrator id to
successor id with returned revision and successor expiry. It must return an owner-wrapped
one-shot attempt capability. The old attempt capability is stale because registry consume
advances the epoch; no second binding or predecessor copy is created.

Runtime block/inactive/stop/throw, proof replay/mismatch, challenge failure, receipt mint
failure, or consume failure leaves no successor transfer. The coordinator final-closes or
expires the old reservation best-effort and registers/starts the existing successor without
a shadow attempt capability. Private policy reuse therefore fails closed without
suppressing or rewriting the existing continuation.

## Exact cancellation fact owner

Add one bounded process-local `PromptRunShadowModeRunCancellationAuthority`. Its issuer
runs only after successor persistence and binds:

- prepared-successor generation;
- full continuation correlation;
- exact old orchestrator, required sub-agent, and successor orchestrator identities;
- the fact that all three exist with correct parent/request relationships and are not
  marked cancelled in the run store.

Its one-shot claimant must compare the generation and full correlation supplied inside the
hardened authorizer, burn the challenge, re-read all three runs before evaluation, run the
acceptor synchronously, reject Promise-like results/re-entry, and re-read cancellation and
identity facts after evaluation. A cancellation or replacement before/during evaluation
mints no transition receipt. No caller supplies `cancellationChecked: true` or a successor
run id literal to the authorizer; the claimant emits those facts only after its checks.

Because challenge issuance, authorizer execution, and consume are consecutive synchronous
operations, the JavaScript event loop cannot interleave a later cancellation between the
post-check and consume. Re-entrant cancellation is caught by the post-check. Introducing
an `await` in this segment is a return condition.

## Successor registration failure rollback

Consume is a transfer, not a reversible copy. If successor cancellation-session
registration throws after consume:

1. invoke the transferred one-shot successor cancellation capability exactly once;
2. final-cancel the successor binding and remove the lifetime owner's successor mapping;
3. never recreate or reactivate the predecessor reservation;
4. let the existing registration failure publication and direct Runtime-session close
   path continue unchanged.

The private transferred result should therefore retain an opaque registration-rollback
capability until registration succeeds. On success, ownership passes to the existing
cancellation-session record and rollback becomes inert. On failure, rollback compensates
by cancelling the new epoch; it never calls `consume()` again. Cleanup failure is contained
and the local mapping is forgotten/bounded so it cannot create a permanent successor-id
conflict.

## Minimal ownership and composition shape

Use three private owners, all singleton-scoped:

1. extend `PromptRunShadowModeBindingLifetimeOwner` with reserve/challenge/consume/abort
   operations over its existing exact handle/revision owner state;
2. add `PromptRunShadowModeContinuationTransferCoordinator` for command identity, ready
   request identity, prepared/derivation proof handoff, critical-section ordering, and
   rollback state;
3. add `PromptRunShadowModeRunCancellationAuthority` for exact three-run facts.

Composition may expose the prepared-successor issuer only to the actual ready owner, and
may inject the hardened transition authorizer only into the transfer coordinator. It must
not expose registry handles or issuers through `RunRegistryService`, public ports, or
transport adapters.

## Required implementation evidence

Focused and integration tests must prove:

- command materialization -> reserve -> old terminal save ordering;
- reservation failure preserves old settlement and existing continuation;
- exact command/request object identity, reconnect, request/task/principal/run/
  coordination mismatch, replay, and expiry rejection;
- actual ready snapshot -> fresh derivation -> persisted successor -> cancellation checks
  -> Runtime authorizer -> consume -> registration order;
- Runtime deny/throw/stop and every private failure continue the existing successor
  unbound with equal public effects;
- consume replay, terminal/cancel/expiry races, and stale predecessor capability cannot
  close the successor;
- registration failure cancels the successor epoch once with no predecessor revival;
- no seed/receipt/reservation/revision/generation/handle/attempt material appears in
  request, command, run, event, trace, reply, read model, inspection, log, or React values;
- no `reserve`, authorizer, or `consume` production call exists outside the named private
  coordinator/lifetime owner.

## Stop conditions

Return instead of implementing if the slice requires a public/internal DTO field, command
schema change, Gateway domain edit, Agent Runtime or Conversation edit, second Runtime
session, async authorization-to-consume gap, caller-authored successful fact, fallback
consume by value correlation alone, predecessor resurrection, or any effective route /
provider / model / tool / workspace-policy behavior change.

Under these constraints the transfer is structurally implementable from `a335a96` and may
proceed to an independent P2-B2 implementation preflight. This document does not itself
activate reservation, authorizer, cancellation challenge, or consume.
