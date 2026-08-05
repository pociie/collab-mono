# EM4 P2-B2 independent security and acceptance preflight

## Decision

`PASS-B2-PREFLIGHT`

Clean base `a335a96` contains the independently accepted B0 owner-fact kernel and B1
lifetime hooks. P2-B2 may now implement only reservation-before-terminal and one-shot
continuation transfer. This PASS is an implementation preflight, not
`PASS-CONTINUATION-TRANSFER`: B2 must still satisfy every focused, parity, race, privacy,
and wide gate below before P2-B closes.

The implementation is feasible inside the Gateway-private allowlist. It must not activate
effective mode routing, workspace authority, public mode input, workflow observation/UI,
or any Agent Runtime or Conversation source change.

## Base evidence

- `HEAD` is exactly `a335a96`; the worktree was clean at review time.
- `git diff --exit-code a335a96 --` passed.
- The current base has no production call to binding `reserve`, `consume`, or transition
  `authorize`.
- The current B2-adjacent focused baseline passed: `8` files / `105` tests.
- Acceptance source: `15-independent-acceptance.md`, especially lines 204-260,
  303-327, 395-412, and 514-590.

## Required owner architecture

### 1. Reservation owner at the settlement seam

The complete `ContextEvidenceContinuationCommand` must be materialized first. Only the
`request_context` conclusion with a real command may invoke a private reservation owner.
The hook must execute before the first old-run terminal patch:

```text
CoordinationResolution.concludeForExecution()
  -> obtain complete continuation command
  -> private exact-correlation reservation
  -> existing traces and old sub-agent/orchestrator transitions
  -> existing replies and coordination state
```

The owner must resolve the already attached/retained binding by the exact old orchestrator
and verify request, optional task, server-observed connection, claimed team/user,
coordination, old orchestrator, and required sub-agent. It chooses a bounded reservation
expiry from an owned clock/TTL; no caller supplies an arbitrary lease horizon.

The existing settlement result and continuation command must not gain a handle,
reservation id, revision, lease, epoch, seed, receipt, or other private field. The same
in-process command object may be associated with a bounded/expiry-aware private carrier;
cloning, serialization, reconnect, or field-only reconstruction must not recover it.

Reservation absence or failure is contained. Existing old-run settlement, reply,
publication, status emission, and continuation invocation still occur unchanged. If no
reservation was established, the central terminal seam closes the old binding normally.

### 2. Reserved-successor private submission lane

The actual `prepareContinuation(...).ready` branch must issue the prepared-successor proof.
Missing original snapshot issues no proof and preserves the existing missing-request reply.
The proof must bind a distinct generation even when the same request ref is reused.

A successfully reserved continuation must enter submission through a separate
application-private, non-serializable carrier. It must not be represented on
`SubmitPromptRequest` or `PromptRunOpeningSnapshot`. That carrier must suppress ordinary
B1 candidate staging/creation for this exact successor. Otherwise the continuation would
create a new binding and later also consume the old reservation, violating move-not-copy.

Ordinary sends and continuations for which reservation never succeeded keep the current
B1 candidate path. Once a reservation did succeed, reconnect/mismatch/private-transfer
failure may continue effective execution unbound, but must not silently create a second
shadow binding while the old reservation remains live.

### 3. Fresh successor and exact cancellation owners

For the reserved lane, the required order is:

```text
existing continuation snapshot/context ready
  -> existing successor opening
  -> fresh continuation readiness from the one-shot prepared proof
  -> existing route collaboration
  -> create and persist the exact successor orchestrator
  -> issue exact old/sub-agent/successor cancellation challenge
  -> issue the exact reservation/revision challenge
  -> Runtime transition authorization
  -> immediately consume the reservation
  -> install the successor attempt capability
  -> register the existing Runtime route session
  -> start the existing prepared execution
```

The new run-cancellation owner must be the only source of
`PromptRunShadowModeRunCancellationChallenge`. It must bind the prepared generation,
complete continuation correlation, old orchestrator, required sub-agent, and persisted
successor orchestrator. It synchronously loads those exact runs and checks the run store's
cancellation owner before and after the authorization callback. Missing/replaced runs,
identifier drift, cancellation before or during evaluation, foreign expected material,
replay, and Promise-like/reentrant evaluation fail closed.

The cancellation claimant must compare expected generation/correlation before burning a
rightful challenge. Only its callback may emit `cancellationChecked: true` and the sealed
successor orchestrator id. No consumer-authored boolean is accepted.

The existing hardened authorizer is composed only after this owner exists. Runtime
evaluation occurs after fresh derivation and successor persistence, and is the immediately
preceding authority operation before `consume`. A reserve-time evaluation, stale
predecessor seed/context/budget, evaluation after consume, or Gateway-local allow table is
a RETURN.

### 4. One-shot transfer owner

The transfer owner must serialize local work for the exact binding and reserve the
successor-orchestrator slot against reentrant attach/transfer. After direct Runtime allow,
active session, no stop, and an opaque transition receipt, it invokes the registry consume
synchronously. There may be no await, publication, trace, or other throwable collaborator
between authorization and consume.

Successful consume moves one record and one handle. It must not call `createCandidate` or
`attach`, allocate another ledger entry, or leave old and successor epochs active. The
registry's attempt epoch invalidates the predecessor capability; only the returned
successor attempt capability may be registered.

Runtime block/inactive/stop/throw, proof or receipt failure, consume failure, mismatch,
reconnect, expiry, replay, or duplicate invocation leaves the reservation unconsumed and
cannot change the existing continuation outcome. A successor cancellation-session
registration failure after consume cancels the successor capability exactly once; the
predecessor is never restored.

## B1 allocation ledger and expiry audit

The current B1 owner stores the registry handle/revision/expiry in
`attachedByOrchestrator` and mirrors registry creation order in `allocationsByHandle`.
B2 must extend that same singleton owner or an atomic collaborator over the same private
state. A parallel reservation map that can drift from it is not accepted.

Required updates are:

| Edge                         | Required B1 owner update                                                                                                                                                                                                                                                                  |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| reserve succeeds             | Mutate the existing attached object to the returned revision and exact reservation expiry. Keep the old orchestrator key and the same handle/allocation entry. Do not delete/reinsert the allocation.                                                                                     |
| reserve rejects              | Reset only the local busy guard. Preserve handle, revision, expiry, old key, and retry/terminal ownership.                                                                                                                                                                                |
| old terminal after reserve   | Preserve the reservation and local mapping; accept the registry's returned revision. Generic completed status must not finalize it.                                                                                                                                                       |
| consume succeeds             | In one synchronous critical section, delete the old orchestrator key, install the same attached object under the successor id, set returned revision and successor expiry, and update that handle's allocation ledger `orchestratorRunId` in place. Do not change creation order or size. |
| consume rejects              | Leave the old reserved mapping and ledger record intact; clear only busy/pending-successor guards.                                                                                                                                                                                        |
| successor registration fails | Cancel the new epoch capability once. Remove/finalize local ownership only if authoritative cancellation succeeds; transient rejection must preserve a terminal retry path.                                                                                                               |
| reservation/successor expiry | Lazy sweep uses the updated reservation/successor expiry, marks the same allocation final, invalidates its private command carrier, and never requires a timer/event bus.                                                                                                                 |
| capacity eviction            | Eviction remains registry creation order. Evicting a reserved record must invalidate the exact attached mapping and any carrier for that same handle; attachment or transfer completion order must not reorder the ledger.                                                                |

`AttachedBinding.expiresAt` therefore cannot remain permanently fixed to candidate expiry.
Using the old candidate expiry after reservation would locally delete a still-live extended
reservation; failing to replace it after consume would make successor cleanup incorrect.

The transfer path must also preclaim the successor id without adding a second
`attachedByOrchestrator` binding. A small pending-id guard is acceptable; mapping both old
and successor ids to the live binding before consume is not.

## Mandatory focused tests

### Reservation-before-terminal

- `request_context` with a complete command: command materialization, reserve, old
  sub-agent/orchestrator terminal saves, reply/state publication in that exact order;
- no primary sub-agent/no command, every other resolution action, missing binding, and
  reservation rejection/throw: no reusable reservation and unchanged settlement/result;
- reserve then old completed save preserves the reservation; old terminal then reserve
  rejects;
- exact request/task/principal/orchestrator/sub-agent/coordination mismatch, reconnect, and
  invalid/expired lease fail closed;
- reservation private failure does not alter traces, patches, events, replies, status, or
  whether `resumeWithContextEvidence` is invoked.

### Fresh successor and immediate authorization

- spy-proven complete order: ready snapshot -> opening -> fresh purpose/selection/
  workstream/capability/workspace/posture/Runtime-profile derivation -> persisted successor
  -> run-set cancellation proof -> reservation challenge -> Runtime authorize -> consume
  -> cancellation registration -> start;
- assert no operation occurs between authorize return and consume call;
- missing original, fresh-owner throw/undefined, deep-loop rejection, malformed/foreign/
  stale/replayed prepared or derivation proof, and derivation-generation drift produce no
  Runtime receipt or consume;
- Runtime block, inactive, stop, malformed output, throw, and receipt-mint failure produce
  no consume and preserve the effective continuation;
- fresh successor seed/budget/context/workspace are used; predecessor or reserve-time
  material is never accepted.

### Exact cancellation proof

- missing, mismatched, or cancelled old orchestrator, required sub-agent, and successor
  orchestrator independently fail;
- cancellation during Runtime evaluation fails the postcheck and mints no receipt;
- wrong generation/correlation/successor attempt does not burn the rightful challenge;
- challenge replay, cross-binding use, re-entry, and async callback fail;
- the successor id returned to the authorizer is owner-sealed, not caller-authored.

### Move-not-copy, expiry, and races

- successful reserved transfer calls no ordinary candidate create/attach and leaves exactly
  one registry record, one allocation entry, one successor mapping, and one active epoch;
- old attempt capability and stale old terminal/cancel/expiry cannot close the successor;
  the successor capability can;
- reserve versus terminal in both orders, consume versus predecessor terminal/cancel/
  expiry in both orders, two reserves from one revision, two consumes, duplicate/replay,
  and two successor attempts each have exactly one winner;
- actual capacity `2`: create A then B, attach B then A, reserve the surviving target,
  create C to exercise creation-order eviction, then prove exact carrier/mapping cleanup;
- reserve extends local expiry to the exact reservation lease; advancing past candidate
  expiry but before reservation expiry remains transferable;
- consume replaces local expiry with successor expiry; old expiry cannot remove the
  successor, while successor expiry does;
- registry/owner transient reserve, terminal, consume, or cancellation rejection preserves
  the correct retry/terminal owner without reordering the allocation ledger;
- repeated malformed operations still trigger bounded lazy expiry.

### Failure and effective/public parity

Inject a throw or unavailable result at every private edge: reservation, carrier lookup,
prepared proof issue/claim, fresh derivation, cancellation proof, reservation challenge,
Runtime evaluation, receipt mint, consume, successor capability wrapping, and cancellation
registration. For each case compare to base `a335a96` and prove unchanged:

- continuation boolean/result and final response;
- old and successor run persistence/update/publication order;
- negotiation/coordination replies and status snapshots;
- route kind/contract/topology, selected agents, model/provider/tool/workspace behavior;
- Runtime route-session identity, open/abort/close count, and close order;
- request, opening, continuation command, trace, event, error, inspection, and React payload
  keys and values.

## Required test files

At minimum the B2 focused gate must include:

- `application/use-cases/negotiation/resolution/negotiation-resolution-workflow.service.test.ts`;
- `application/use-cases/negotiation/settlement/coordination-resolution-settlement.test.ts`
  when the pre-transition hook is added;
- `application/use-cases/negotiation/workflow/coordination-workflow.service.test.ts`;
- `application/use-cases/chat-prompt/prompt-run/context/context-evidence-continuation.test.ts`;
- `application/use-cases/chat-prompt/prompt-run/context/prompt-run-shadow-mode-prepared-successor.test.ts`;
- `application/use-cases/chat-prompt/chat-prompt-workflow.service.test.ts`;
- `application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.test.ts`;
- `application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-readiness.test.ts`;
- `application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-transition-authorizer.test.ts`;
- `application/use-cases/chat-prompt/prompt-run/lifetime/prompt-run-shadow-mode-binding-lifetime-owner.test.ts`;
- a new focused run-cancellation proof owner test;
- `application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflow.test.ts`;
- `adapters/outbound/memory/in-memory-prompt-run-shadow-mode-binding-registry.test.ts`;
- `composition/prompt-run-shadow.providers.test.ts`;
- a new `composition/prompt-run-continuation-transfer.integration.test.ts` using real seed,
  registry, lifetime owner, run store/registry, authorizer, submission, cancellation-session,
  negotiation, and continuation collaborators.

The integration test must prove the normal joined path and both orderings of each accepted
race, not only isolated registry behavior.

## Allowed file boundary

Only these Gateway-private source slices and adjacent tests may change:

- `application/use-cases/negotiation/resolution/negotiation-resolution-workflow.service.ts`;
- `application/use-cases/negotiation/settlement/coordination-resolution-settlement.ts`, only
  for a contained private pre-transition hook with unchanged result/projection;
- `application/use-cases/negotiation/workflow/coordination-workflow.service.ts`;
- `application/use-cases/chat-prompt/chat-prompt-workflow.service.ts`;
- `application/use-cases/chat-prompt/prompt-run/context/context-evidence-continuation.ts` and
  `prompt-run-shadow-mode-prepared-successor.ts`;
- `application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness*.ts`,
  `prompt-run-shadow-mode-readiness.ts`, and
  `prompt-run-shadow-mode-transition-authorizer.ts`, only for the private reserved lane and
  fresh proof flow;
- `application/use-cases/chat-prompt/prompt-run/lifetime/` for the reservation/transfer and
  exact run-cancellation owners;
- `application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflow*.ts`,
  `prompt-run-submission-collaborators.ts`, and
  `prompt-run-submission-workflows.service.ts`, only for reserved-successor orchestration;
- `application/ports/outbound/run/prompt-run-shadow-mode-binding-registry.ts`;
- `adapters/outbound/memory/in-memory-prompt-run-shadow-mode-binding-registry.ts` and
  `in-memory-prompt-run-shadow-mode-prepared-successor-authority.ts`;
- private tokens and necessary wiring/tests in `composition/chat-gateway.tokens.ts`,
  `prompt-run-shadow.providers.ts`, `prompt-run-submission.providers.ts`,
  `prompt-run-workflow.providers.ts`, and `coordination.providers.ts`;
- the new private composition integration test and this evidence directory.

`RunRegistryService` already exposes exact orchestrator/sub-agent lookup and cancellation
evaluation. The B2 proof owner should consume that structural collaboration through
composition; changing the run registry, run store, central terminal seam, or cancellation
workflow is not pre-authorized by this preflight.

## Explicitly excluded

Any change to the following is `RETURN-SCOPE`:

- Agent Runtime or Conversation source;
- Gateway domain, public inbound ports/DTOs, Socket/CLI/RSC adapters, publishers, read
  models, status/inspection contracts, client or React source;
- public continuation/request/opening/event/trace schemas, fixtures, package exports;
- legacy route selection, model/provider/tool/MCP/workspace-authority behavior;
- root package/TypeScript/Turbo configuration, module-boundary maps, or governance
  allowlists;
- a public/internal serializable reservation carrier, field-correlation fallback, second
  Runtime route session, timer/event bus, filesystem/network/tool call, or positive
  workspace authority.

## Acceptance gate and RETURN conditions

B2 receives `PASS-CONTINUATION-TRANSFER` only after the complete acceptance-15 B2 matrix,
B0/B1 regression suites, full Chat Gateway test/typecheck/lint/build, governance fitness,
Prettier, `git diff --check`, cumulative diff review against `7c57ff3` and checkpoint diff
against `a335a96`, public-carrier scans, and exact test counts pass.

Return immediately if implementation evaluates Runtime at reserve time, consumes before or
without direct Runtime allow, creates a second binding for a reserved successor, moves the
registry without moving B1 local ownership, leaves old and successor epochs active, uses
candidate expiry after reservation/consume, lets reconnect/replay/mismatch burn or recover
authority, changes an effective/public outcome on private failure, or needs any excluded
file.

Subject to these constraints, P2-B2 implementation is authorized.
