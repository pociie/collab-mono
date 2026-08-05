# EM4 P2-B2-B reserved-successor carrier preflight

## Decision

`PASS-B2B-CARRIER-DESIGN`

Baseline: `60982ef` (`IMPLEMENTED-DORMANT` B2-A reservation owner and seam).

The actual continuation-ready object already reaches `ChatPromptWorkflowService.send()` by
reference, so the B2-B carrier can be implemented entirely inside the Gateway-private
application/composition graph. The existing prepared-successor owner must first stop
calling `prepareContinuation()` a second time. A bounded process-local carrier can then
bind the exact complete command, exact ready request, current connection, and a one-shot
B2-A reservation identity without changing a public request, command, event, or DTO.

This decision authorizes the carrier/candidate-suppression implementation design only. It
does not activate B2-C transition authorization or `consume()`.

## Selected seam and acceptance gate

The selected seam is the actual `ready(request)` callback in
`ChatPromptWorkflowService.resumeWithContextEvidence()`. It must pass that exact request
and the exact complete command to a private carrier owner, then choose either the existing
ordinary `send()` or a separate reserved submission entry. The reserved entry suppresses
ordinary B1 candidate creation before its first `await`, whether carrier claim succeeds or
fails.

The minimum owner API is one synchronous B2-A reservation-identity claim plus a bounded
carrier `prepareReady`/`claimForSubmission` pair. Implementation passes this gate only if
focused tests prove: one continuation preparation; exact command/request identity;
clone/reconnect/replay denial; one-shot/expiry/capacity behavior; zero ordinary candidates
for every reserved-lane outcome; unchanged ordinary/public effects; and atomic production
activation of reservation with suppression. Any public carrier, value-based recovery, or
reserved-to-ordinary fallback is an immediate return condition.

## Inspected executable path

At this baseline the actual path is:

1. `ChatPromptWorkflowService.resumeWithContextEvidence(client, command)` calls
   `ContinuablePromptRequests.prepareContinuation(command)` exactly once at
   `chat-prompt-workflow.service.ts:44`.
2. `ContinuablePromptRequests.prepareContinuation()` reads the first remembered snapshot
   and creates a new `SubmittedPromptRequest` in its `ready` result at
   `context-evidence-continuation.ts:59-69`.
3. The `ready` callback receives that exact object and passes it unchanged to
   `ChatPromptWorkflowService.send(client, request)` at
   `chat-prompt-workflow.service.ts:55-56`.
4. `send()` creates a submission workflow and passes the same object at
   `chat-prompt-workflow.service.ts:62-63`.
5. `PromptRunSubmissionWorkflow.send()` first awaits opening readiness and then always
   attempts ordinary B1 candidate creation when a lifetime owner is present at
   `prompt-run-submission-workflow.ts:55-70`.

The current `PromptRunShadowModePreparedSuccessorOwner.prepare()` does not join that actual
path. It owns `ContinuablePromptRequests` and calls `prepareContinuation(command)` again at
`prompt-run-shadow-mode-prepared-successor.ts:16-23`. The second call constructs a distinct,
value-equal ready request. It also accepts `claimedPrincipal` as caller material. That
owner therefore cannot prove the identity of the request actually submitted and must be
refactored before production activation.

The B2-A lifetime owner already retains the necessary authority facts:

- the exact complete command reference and a separately copied command-correlation
  snapshot in `AttachedContinuationReservation`;
- canonical request, optional task, and copied connection/team/user principal in the
  attached binding;
- registry handle, current revision, reservation id, and expiry, none of which are public;
- a one-shot `reservationAttempted` latch and bounded allocation ownership.

`reserveForContinuation()` installs these facts at
`prompt-run-shadow-mode-binding-lifetime-owner.ts:374-448`. It has no API yet for the actual
ready branch to claim the installed reservation identity.

## Required private ownership model

Use two narrowly separated application-private owners.

### 1. B2-A lifetime reservation identity claim

Extend `PromptRunShadowModeBindingLifetimeOwner` with one synchronous callback API. The
names below are normative in behavior; implementation naming may follow local style.

```ts
declare const reservedContinuationClaimBrand: unique symbol;

interface ReservedContinuationClaim {
  readonly [reservedContinuationClaimBrand]: true;
}

type ReservedContinuationClaimResult<T> =
  | { readonly status: 'ordinary_unreserved' }
  | {
      readonly status: 'reserved_denied';
      readonly disposition: 'suppress_ordinary_candidate';
    }
  | {
      readonly status: 'reserved_claimed';
      readonly disposition: 'suppress_ordinary_candidate';
      readonly value: T;
    };

claimReservedContinuation<T>(input: {
  readonly command: ContextEvidenceContinuationCommand;
  readonly connectionId: string;
  readonly accept: (facts: {
    readonly claim: ReservedContinuationClaim;
    readonly claimedPrincipal: PromptRunShadowModeClaimedPrincipal;
    readonly taskRefId?: string;
    readonly expiresAt: number;
  }) => T;
}): ReservedContinuationClaimResult<T>;
```

This is an owner callback, not a lookup DTO. The opaque `claim` has no identifier and is
valid only inside the process. The callback receives frozen copies of the canonical facts
needed to validate the actual ready request; it never receives reservation id, handle,
revision, lease, seed, or registry material.

The owner locates the attached entry by the command's old orchestrator value only to
classify the lane, and then requires all of the following before success:

- the stored reservation is live and `reservation.command === input.command`;
- request ref, old orchestrator, coordination, and sub-agent values still match the
  immutable reservation snapshot;
- `input.connectionId` equals the stored canonical connection id;
- the attached binding and reservation are not busy or expired;
- the reservation has not already produced a carrier claim.

The distinction between `ordinary_unreserved` and `reserved_denied` is security-critical.
No matching live reservation permits the existing ordinary path. A matching reservation
whose command was cloned/deserialized/replayed, whose connection changed, or whose claim
is unavailable is a reserved lane failure: it must continue unbound while suppressing
ordinary candidate creation. It must never silently fall back to B1 candidate creation.

Add a `carrierClaimed`/`carrierClaimAttempted` state to the exact reservation owner. Mark
it before invoking the successful callback, reject re-entry and Promise-like callback
results, and never restore it after callback/issuer failure. A foreign equal-valued command
is rejected by reference before this latch is consumed, so it cannot burn the rightful
exact command claim. All results remain contained from the effective continuation.

The opaque claim is a local identity bridge for B2-B, not execution authority. The
registry reservation and the later B2-C revision-bound challenge remain authoritative.
No value-based API may reconstruct this claim.

### 2. Bounded reserved-successor carrier owner

Add one singleton application-private
`PromptRunShadowModeReservedSuccessorCarrierOwner`. It exposes two internal operations:

```ts
prepareReady(input: {
  readonly command: ContextEvidenceContinuationCommand;
  readonly request: SubmittedPromptRequest;
  readonly connectionId: string;
}):
  | { readonly lane: 'ordinary' }
  | {
      readonly lane: 'reserved';
      readonly carrier: PromptRunShadowModeReservedSubmissionCarrier;
    };

claimForSubmission<T>(input: {
  readonly carrier: PromptRunShadowModeReservedSubmissionCarrier;
  readonly request: SubmittedPromptRequest;
  readonly connectionId: string;
  readonly accept: (facts: {
    readonly reservationClaim: ReservedContinuationClaim;
    readonly preparedReceipt: PromptRunShadowModePreparedSuccessorReceipt;
    readonly expiresAt: number;
  }) => T;
}):
  | { readonly status: 'claimed'; readonly value: T }
  | { readonly status: 'denied' };
```

`PromptRunShadowModeReservedSubmissionCarrier` is an empty, frozen, branded object. It is
not exported from an inbound/public package entry and has no serializable properties.
`prepareReady()` calls the lifetime claim API. It stores a bounded record containing the
exact command reference, exact ready request reference, exact connection id, opaque B2-A
claim, prepared-successor receipt, expiry, and one-shot state.

If the lifetime owner reports `reserved_denied`, `prepareReady()` still returns a reserved
suppression carrier, but without reusable proof. This ensures an invalid clone, reconnect,
expiry race, or private issuer failure cannot re-enter submission as an ordinary candidate.
If no reservation exists it returns the ordinary lane and preserves current behavior.

The carrier is held in a `Map<opaque carrier, record>` bounded by construction. A value
map keyed by request id, command fields, connection values, or JSON is forbidden. The
strong references are acceptable only because capacity and expiry are enforced. An
optional `WeakMap` may be an index, but it must not be the authority or bypass capacity.

`claimForSubmission()` requires `record.request === input.request` and the same current
connection. It deletes/marks the record before invoking the acceptor. Replay, re-entry,
copy/clone, reconnect, expired record, unknown/evicted carrier, Promise-like acceptor, or
callback throw cannot produce a second success. A mismatched request/connection does not
grant authority and cannot be converted into an ordinary lane.

## Actual ready owner refactor

Refactor `PromptRunShadowModePreparedSuccessorOwner` so it no longer owns
`ContinuablePromptRequests` and never calls `prepareContinuation()`.

Its private operation must accept the actual ready request:

```ts
issueFromReady(input: {
  readonly command: ContextEvidenceContinuationCommand;
  readonly request: SubmittedPromptRequest;
  readonly claimedPrincipal: PromptRunShadowModeClaimedPrincipal;
}): PromptRunShadowModePreparedSuccessorReceipt;
```

Only the carrier owner's successful lifetime-claim callback may invoke this operation.
The `claimedPrincipal` argument is therefore owner-supplied canonical material, not a
value authored by `ChatPromptWorkflowService` or a transport caller. The owner must check
the actual request's request/task/team/user values against the reservation correlation and
canonical principal before calling the existing issuer.

The existing in-memory prepared-successor authority can remain unchanged. It already
copies and strictly validates material, assigns a distinct opaque generation, evicts by a
bounded capacity, and burns the receipt before its claimant callback at
`in-memory-prompt-run-shadow-mode-prepared-successor-authority.ts:17-49`.

The actual request identity is carried separately because the prepared authority
deliberately copies values; its receipt alone cannot prove object identity.

## Submission lane and candidate suppression

Do not add a carrier field, flag, symbol, or metadata property to `SubmitPromptRequest` or
`SubmittedPromptRequest`. Add a private service/workflow entry such as:

```ts
sendReservedContinuation(
  client: ChatPromptClientConnectionPort,
  request: SubmittedPromptRequest,
  carrier: PromptRunShadowModeReservedSubmissionCarrier,
): Promise<void>;
```

The existing public/ordinary `send(client, request)` remains unchanged in shape.

`ChatPromptWorkflowService.resumeWithContextEvidence()` must use this sequence:

```text
prepareContinuation(command) exactly once
  missing -> existing rejection, no carrier work
  ready(exact request)
    -> carrierOwner.prepareReady({ exact command, exact request, client.id })
    ordinary -> existing send(client, same request)
    reserved -> sendReservedContinuation(client, same request, opaque carrier)
```

At entry to the reserved submission method, before the first `await`, select
`suppressOrdinaryCandidate = true` and synchronously attempt the carrier claim with the
exact request and current connection. Candidate suppression is determined by use of the
reserved private lane, not by successful proof claim. Therefore an expired/evicted/invalid
carrier, cloned request, reconnect, prepared-proof failure, or later fresh-derivation
failure still creates zero ordinary candidates.

The resulting order for B2-B is:

```text
actual ready request
  -> exact B2-A reservation identity claim
  -> prepared-successor receipt
  -> bounded reserved submission carrier
  -> reserved submission entry and exact carrier claim (before first await)
  -> existing opening readiness
  -> fresh continuation derivation from prepared receipt
  -> existing route collaboration and route preparation
```

Fresh derivation must happen before route collaboration/preparation. Failure produces no
private reuse and lets the effective successor continue unbound, but the reserved lane
still suppresses B1 `createCandidate()`. B2-C authorizer, reservation challenge,
cancellation challenge, and `consume()` remain dormant in this slice.

A lookup-only implementation inside ordinary `send()` is rejected. If a lookup misses
because of clone, reconnect, eviction, or expiry, ordinary `send()` would create a second
B1 candidate while the predecessor reservation can still be live. The distinct private
submission lane makes suppression explicit without changing the public request.

## Expiry, capacity, and one-shot rules

- Default carrier capacity: `256`; accepted range: safe integer `1..4096`, matching the
  existing private authorities.
- Carrier expiry: `min(reservation.expiresAt, now + carrierTtlMs)`. It must never outlive
  the B2-A reservation. A bounded TTL such as 60 seconds is sufficient because handoff
  from ready to submission is immediate; composition owns the policy constant.
- Sweep lazily on prepare/claim. Do not add a timer, queue, event bus, or background task.
- At capacity, evict the oldest carrier in issue order before inserting the new one. An
  evicted carrier can never regain authority.
- Eviction of a reserved carrier does not permit ordinary fallback. The reserved submission
  method still suppresses candidate creation when its carrier claim returns denied.
- Carrier claim is one-shot: delete/mark before the acceptor; callback throw and
  Promise-like return burn the claim and are contained.
- B2-A carrier claim is one-shot per reservation. Prepared receipt and generation remain
  one-shot/distinct under the existing authority.
- A receipt encapsulated by an expired/evicted carrier is never returned independently.
  It may remain unreachable until the already-bounded prepared authority evicts it; this
  does not create an unbounded store or a value-based recovery path. A later private revoke
  API is optional, not required for B2-B correctness.
- Allocation eviction or reservation expiry in the lifetime owner invalidates future
  lifetime claims. No carrier may extend or recreate owner state.
- No failed private operation retries registry reservation, re-runs continuation
  preparation, or manufactures a new command/request object.

## File boundary

Allowed B2-B carrier implementation files are limited to:

- `application/use-cases/chat-prompt/chat-prompt-workflow.service.ts` and focused tests,
  for the single actual-ready split into ordinary vs reserved private submission;
- `application/use-cases/chat-prompt/prompt-run/context/`
  `prompt-run-shadow-mode-prepared-successor.ts` and tests, to accept the actual ready
  request instead of preparing a second object;
- one new application-private carrier owner and focused test in the same `context/` slice
  (or a narrowly named `transfer/` subfolder under `prompt-run`);
- `application/use-cases/chat-prompt/prompt-run/lifetime/`
  `prompt-run-shadow-mode-binding-lifetime-owner.ts` and tests, for the minimal opaque
  reservation identity claim only;
- the private submission workflow service/factory/collaborator/workflow files and tests,
  for the reserved entry, pre-await claim, fresh derivation, and candidate suppression;
- `composition/prompt-run-shadow.providers.ts`, prompt-run workflow/submission provider
  files, `coordination.providers.ts`, and their tests, solely to share singleton owners and
  activate B2-A reserve plus B2-B suppression atomically.

Avoid changing the outbound binding port unless a local application-private branded type
cannot express the claim. The claim/carrier types should remain next to their owners and
must not be exported from the Gateway public package entry.

Explicitly excluded:

- Gateway domain and inbound request/command contracts;
- Socket, CLI, RSC, React, publishers, traces, replies, read models, inspection, and
  fixtures;
- Agent Runtime, Conversation, or another component;
- route/mode/provider/model/tool/MCP/workspace-policy decisions;
- package exports, root workspaces, TypeScript project references, or boundary-map edits;
- B2-C authorizer/consume/attempt-transfer behavior.

Production composition must install the B2-A negotiation reservation collaborator and
the B2-B carrier/suppression owner in one provider-graph change. A graph with production
reservation active and candidate suppression absent is not deployable.

## Required test matrix

### Actual object identity and call count

- Missing original snapshot publishes the current rejection, returns `false`, calls
  `prepareContinuation()` once, and performs no lifetime/carrier/prepared/submission work.
- Ready success calls `prepareContinuation()` exactly once.
- The same request object is observed by the ready callback, prepared owner, carrier owner,
  and reserved submission entry.
- An equal cloned command cannot claim the B2-A reservation; the rightful exact command
  remains claimable when the foreign clone was rejected before the owner latch.
- An equal cloned ready request cannot claim the carrier.
- A mutated command/request after binding fails correlation checks and cannot recover by
  original values copied into a new object.

### Connection, correlation, and canonical facts

- Same connection succeeds; reconnect with the same team/user values is denied.
- Request ref, optional task presence/id, team, user, old orchestrator, coordination, and
  sub-agent mismatches are each denied.
- Task-present and task-absent reservations both preserve exact optionality.
- No success test can pass a caller-authored principal, reservation id, handle, revision,
  or expiry into the owner.

### One-shot and race containment

- Two exact lifetime claims produce one winner.
- Two exact carrier claims produce one winner.
- Re-entry, acceptor throw, Promise-like return, issuer throw, claimant throw, and replay
  never restore either claim.
- Replayed/deserialized command, request clone, carrier replay, and reconnect never regain
  authority by value correlation.
- Prepared receipts are one-shot and repeated continuations using the same request ref
  receive distinct generations.

### Expiry and capacity

- Carrier expiry is not later than reservation expiry.
- Reservation expiry first denies claim; carrier TTL expiry first denies claim.
- Lazy sweep removes expired entries without a timer.
- At capacity `N`, insertion `N+1` evicts the oldest carrier; newer carriers retain order.
- An evicted/expired carrier in the reserved submission lane still yields zero ordinary
  candidates.
- Lifetime allocation eviction invalidates the corresponding reservation claim and cannot
  leave an independently usable carrier.

### Candidate suppression and public parity

- Exact reservation plus carrier success calls `createCandidate()` zero times.
- Live reservation plus cloned command/request, reconnect, missing/expired/evicted
  carrier, prepared issue failure, prepared claim failure, or fresh derivation failure
  calls `createCandidate()` zero times and lets the existing successor continue unbound.
- No reservation follows the current ordinary path and retains candidate create/attach/
  discard behavior.
- Opening, route collaboration, preparation, failure publication, cancellation-session
  registration, and start effects are deep-equal to baseline except for private shadow
  calls.
- `SubmitPromptRequest`, `SubmittedPromptRequest`, and
  `ContextEvidenceContinuationCommand` key sets are unchanged.
- Carrier, claim, receipt, generation, reservation id, handle, revision, expiry, and seed
  are absent from public events, traces, replies, errors, logs, read models, and React data.

### Ordering and composition

- Assert: actual ready -> reservation identity claim -> prepared receipt -> carrier issue
  -> reserved submission pre-await claim -> opening -> fresh derivation -> route
  collaboration/preparation.
- Assert no fresh derivation after route collaboration begins.
- Assert B2-A reserve wiring and B2-B candidate suppression appear in the same production
  provider graph and share the same lifetime/carrier singleton.
- Assert production still has no transition authorizer call, reservation challenge,
  cancellation challenge, or registry `consume()`.

## Return conditions

Return without implementation if any solution requires a public/internal transport DTO
field; adds carrier metadata to request or command; recreates a ready request; claims by
serialized/value correlation; permits reconnect; lets a reserved failure create an
ordinary candidate; activates reservation before suppression; allows a carrier to outlive
its reservation; exposes reservation/receipt material; requires a timer/event bus; changes
effective routing/workspace policy; or activates B2-C.

Within the file and ordering boundary above, no return condition is currently present.
The exact ready object, dormant B2-A reservation identity, existing bounded prepared
authority, and pre-await private submission lane provide a complete bounded carrier
design suitable for B2-B implementation and independent review.
