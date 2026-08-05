# EM4 P2-B2 implementation preflight synthesis

## Decision

`PASS-B2-SYNTHESIS`

The reservation-seam, successor-transfer, and independent security reviews agree that
P2-B2 can be implemented without changing any public carrier or effective routing
behavior. The first synthesis received `RETURN` in
`76-b2-synthesis-independent-review.md`; this revision resolves its activation, reconnect,
ordering, ownership, and gate-name findings. The repeated independent review in
`79-b2-synthesis-final-review.md` issued `PASS-B2-SYNTHESIS`, authorizing only the dormant
B2-A implementation/review slice.

Baseline: `a335a96` (`PASS-LIFETIME-HOOKS`).

Input decisions:

- `70-b2-reservation-seam-analysis.md`: `PASS-B2-RESERVATION-DESIGN`;
- `72-b2-successor-transfer-analysis.md`: `PASS-B2-TRANSFER-DESIGN`;
- `74-b2-independent-preflight-audit.md`: `PASS-B2-PREFLIGHT`.

Later implementation notes `77-b2a-lifetime-owner-implementation-notes.md` and
`78-b2a-negotiation-wiring-notes.md` are advisory. This synthesis supersedes their two
conflicting recommendations: a command-only reserve API is insufficient without current
connection identity, and neither settlement-internal reservation nor a production-wired
B2-A provider is selected.

## Resolved seam decision

The reservation hook belongs after
`CoordinationResolution.concludeForExecution(...)` has materialized the complete
`ContextEvidenceContinuationCommand` and before
`settleCoordinationResolution(...)` starts. It does not belong in the settlement helper.

```text
concludeForExecution()
  -> validate complete command against the resolved old orchestrator/sub-agent/session
  -> lifetimeOwner.reserveForContinuation({ command, connectionId })
  -> existing settlement traces and run patches
  -> old orchestrator terminal notification preserves a successful reservation
  -> existing reply, publication, and continuation behavior
```

This resolves the wording difference between the seam analyses while preserving their
shared security requirement: reservation precedes the first old-run terminal patch. It
also avoids a generic callback or private policy branch in the settlement projection.

## Owner architecture

### Binding lifetime owner

The existing singleton remains the sole local owner of the registry handle, current
revision, expiry, creation-order allocation entry, and wrapped attempt capability. It is
extended to:

- preserve immutable request, optional task, and copied claimed principal facts from
  candidate creation through attachment;
- reserve from a complete command with owner-selected clock and bounded TTL;
- issue an owner-private reservation challenge;
- synchronously consume an authorized transition and move the same attached record from
  the old orchestrator key to the successor key;
- update revision, expiry, and the existing allocation-ledger record in place;
- provide one-shot successor registration rollback without reviving the predecessor.

The registry remains authoritative for binding state, revision transitions, reservation,
atomic consume, and attempt-epoch advance. The lifetime owner updates its local state from
the registry result; it must not add a parallel epoch counter or parallel handle/revision
store.

### Continuation transfer coordinator

A bounded, application-private coordinator owns two non-serializable identities:

- the exact complete command object associated with a successful reservation;
- the exact ready successor request object associated with the command and current
  connection.

It coordinates the prepared-successor proof, fresh derivation, persisted successor,
run-cancellation challenge, transition authorization, immediate consume, and successor
attempt registration. Ordinary/replayed/deserialized requests have no private carrier.

For an exact reserved successor it suppresses ordinary B1 candidate creation. A reserved
continuation may therefore transfer one existing binding or continue unbound, but it must
never create a second binding.

### Run cancellation authority

A bounded application-private authority issues the only accepted three-run cancellation
challenge after the successor orchestrator is persisted. It binds and rechecks:

- prepared-successor generation and complete continuation correlation;
- exact old orchestrator, required sub-agent, and successor orchestrator identities;
- run parent/request relationships and cancellation state before and after Runtime
  evaluation.

It rejects replay, re-entry, Promise-like evaluation, replacement, and cancellation during
evaluation. Callers cannot author `cancellationChecked` or a successful successor fact.

## Implementation slices and review gates

P2-B2 is implemented as three ordered slices. A slice may not activate the next slice
until its focused tests and independent review pass.

### B2-A — dormant reservation owner and seam

- retain canonical correlation in the B1 lifetime owner;
- add one-shot, bounded `reserveForContinuation` ownership;
- add the private negotiation seam and verify it with an explicitly injected test
  collaborator, but do not wire a production reserve consumer/provider yet;
- pass only the complete command and current server-observed connection id; compare the
  latter to the stored copied principal while task/team/user/handle/revision/expiry remain
  owner-held;
- prove command materialization -> reserve -> old terminal ordering;
- prove missing/mismatch/reconnect/replay/reject/throw parity;
- prove successful reserve updates local revision and expiry and survives old terminal.

Decision required: `PASS-DORMANT-RESERVATION-SEAM`.

This slice must not make `reserve()` production-active. Production activation before
exact reserved-successor candidate suppression is `RETURN-DUPLICATE-BINDING`.

### B2-B — reserved successor and cancellation proof

- make the actual ready continuation branch the prepared-successor proof source;
- bind the exact command and ready request privately;
- suppress ordinary candidate creation only for that claimed reserved successor;
- after suppression tests pass, wire the B2-A reservation seam and the carrier/suppression
  owner atomically in composition; there must be no deployable intermediate graph with
  active reserve and absent suppression;
- derive fresh successor facts and persist the successor before authorization;
- add the exact old/sub-agent/successor cancellation authority and focused race tests.

Decision required: `PASS-RESERVED-SUCCESSOR-AUTHORITY`.

### B2-C — immediate consume and attempt transfer

- compose the hardened transition authorizer only in the private coordinator;
- call authorize and consume synchronously with no intervening await/callback/event;
- move the same binding, allocation entry, revision, expiry, and epoch to the successor;
- register the returned successor attempt in the existing cancellation session;
- cancel the successor epoch once on registration failure and never restore the old epoch;
- prove move-not-copy, stale predecessor, capacity/expiry, replay, and race behavior.

Decision required: `PASS-IMMEDIATE-CONSUME`.

## Required critical ordering

```text
actual continuation ready
  -> claim exact private reservation/request carrier
  -> existing successor opening
  -> fresh derivation from the one-shot prepared-successor proof
  -> existing route collaboration and route preparation
  -> persist/return exact successor orchestrator
  -> exact three-run cancellation precheck
  -> current reservation/revision challenge
  -> Runtime transition authorization
  -> exact three-run cancellation postcheck
  -> immediate synchronous consume
  -> move the existing local owner record to successor
  -> register successor attempt capability
  -> start existing prepared execution
```

Any `await`, publication, trace, event, or throwable collaborator between successful
authorization and consume is `RETURN-ORDERING`.

## Failure contract

Every new private failure is fail-closed for binding reuse and contained for effective
execution:

- reservation failure leaves existing settlement and continuation unchanged;
- private carrier, fresh proof, cancellation proof, Runtime, or consume failure lets the
  existing successor continue unbound;
- a successfully reserved successor must not fall back to creating a competing ordinary
  binding while the old reservation is live;
- post-consume registration failure cancels/final-closes only the successor epoch;
- predecessor reservation or attempt authority is never recreated;
- transient authoritative cleanup rejection preserves a bounded terminal-retry owner.

No private material may appear in requests, commands, runs, events, traces, replies, read
models, inspection, logs, or React values.

Stop immediately if reserve becomes production-active before exact reserved-successor
candidate suppression; a reserved successor invokes ordinary candidate create/attach; a
successful reserve/consume fails to update the same local revision, expiry, mapping, and
allocation entry; eviction leaves a private carrier alive; reconnect/copy/replay/mismatch
recovers authority; Runtime uses reserve-time/predecessor facts; an await or other edge is
inserted between authorize and consume; or a local attempt-epoch counter is introduced.

## Scope boundary

Allowed production changes are limited to the Gateway-private application/composition
slices named by `74-b2-independent-preflight-audit.md`. Adjacent focused and integration
tests may be added.

The following remain excluded:

- Agent Runtime and Conversation source;
- Gateway domain and public inbound/outbound contracts;
- Socket, CLI, RSC, React, publishers, read models, inspection, and fixtures;
- effective mode, route, provider, model, tool, MCP, or workspace-policy behavior;
- a serializable reservation carrier, second Runtime session, timer/event bus, or
  correlation-by-value fallback.

## Final acceptance

P2-B2 closes only after `PASS-DORMANT-RESERVATION-SEAM`,
`PASS-RESERVED-SUCCESSOR-AUTHORITY`, and `PASS-IMMEDIATE-CONSUME`, followed by the full
Gateway suite, typecheck, lint, build, governance fitness, Prettier, `git diff --check`,
cumulative/checkpoint diff review, public-carrier scans, and an independent cumulative
`PASS-CONTINUATION-TRANSFER`. Until then the product must not be described as having
active continuation transfer.
