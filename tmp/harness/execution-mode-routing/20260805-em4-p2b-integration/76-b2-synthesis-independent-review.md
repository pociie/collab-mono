# EM4 P2-B2 synthesis independent review

## Decision

`RETURN`

The selected reservation seam is sound, the Gateway-private scope is achievable, and the
three input decisions are represented accurately. The synthesis cannot yet authorize the
three slices as written, however. It leaves one unsafe activation gap and contains three
owner/order/gate contradictions that must be resolved before `B2-A` becomes the next
executable product slice.

This review changes no product source.

## Inputs reviewed

- `70-b2-reservation-seam-analysis.md` — `PASS-B2-RESERVATION-DESIGN`;
- `72-b2-successor-transfer-analysis.md` — `PASS-B2-TRANSFER-DESIGN`;
- `74-b2-independent-preflight-audit.md` — `PASS-B2-PREFLIGHT`;
- `75-b2-preflight-synthesis.md`;
- `docs/plan/harness-execution-mode-routing/README.md`;
- the EM4 binding-and-lifetime addendum in the active implementation plan;
- controlling acceptance `15-independent-acceptance.md`.

## Passing synthesis decisions

### Reservation seam

The synthesis correctly selects the narrower seam from input 70:

```text
concludeForExecution()
  -> validate the complete command and old run association
  -> reserve privately
  -> enter unchanged settlement
```

This is after command materialization and before any old-run terminal patch. It satisfies
acceptance 15 without adding a generic settlement callback, changing the settlement
projection, or exposing private material. It also resolves the wording difference with
input 72 safely: reserving before all settlement effects is at least as strict as reserving
inside settlement before `applyRunTransition()`.

### Private owner topology

The following selected responsibilities are correct:

- one existing lifetime-owner singleton keeps local handle/revision/expiry/allocation
  ownership;
- one bounded process-local coordinator binds exact command and ready-request object
  identities;
- one bounded cancellation authority owns exact old/sub-agent/successor checks;
- only the exact reserved successor suppresses ordinary B1 candidate creation;
- authorization and consume form one synchronous critical edge;
- successful consume moves the same record and never revives the predecessor;
- all effective/public behavior remains unchanged on private failure.

### Broad scope

The synthesis keeps Agent Runtime, Conversation, Gateway domain/public surfaces,
transports, React, effective routing, provider/model/tool/workspace policy, serializable
carriers, second Runtime sessions, and timer/event-bus cleanup outside the slice. Referring
to the exact allowlist in input 74 avoids opportunistic product expansion.

## Required corrections

### R76-01 — B2-A cannot activate reservation before candidate suppression exists

This is the blocking slice-dependency defect.

The synthesis makes `B2-A reservation before terminal` the next executable slice and gives
it a production wiring step. `B2-B` later introduces the private ready-request carrier and
suppresses ordinary B1 candidate creation. On base `a335a96`, however, a continued request
re-enters ordinary submission and creates/attaches a new B1 binding.

Therefore a B2-A-only production activation can execute:

```text
old binding -> reserved and preserved by old terminal
successor continuation -> ordinary B1 candidate -> second attached binding
```

That violates input 74's rule that a successfully reserved continuation must not create a
second binding while the old reservation is live, and it creates the exact copy window
that P2-B2 is intended to eliminate.

Resolve this in one of two bounded ways:

1. implement and independently review B2-A, but keep its production reserve call/provider
   dormant until B2-B has installed and passed exact reserved-successor candidate
   suppression; or
2. move the minimal exact-command/ready-request carrier and ordinary-candidate suppression
   into B2-A, leaving fresh derivation and cancellation proof work in B2-B.

The README and active plan must state the selected activation rule. Merely stopping
`consume` until B2-B is insufficient; `reserve` is the operation that creates this interim
duplicate-lifetime hazard.

### R76-02 — the selected reservation API cannot prove the promised reconnect check

The resolved diagram calls `lifetimeOwner.reserveForContinuation(command)`, while B2-A
requires reconnect parity. The complete command has no connection identity. A
command-only owner can compare stored request/task/principal with registry state, but it
cannot prove that the client currently resolving the continuation still has the original
server-observed `client.id`.

Input 72 supplies the missing fact as current connection identity, and input 74 explicitly
requires the reservation owner to verify the server-observed connection. This value is
correlation evidence, not caller-authored successful authority.

The private seam must pass the current server-observed connection identity to the owner,
for example as `{ command, connectionId }`. The lifetime owner compares it with the copied
principal stored from candidate creation. Team/user/task/handle/revision/expiry remain
owner-held and must not become caller inputs. Alternatively, reconnect checking must be
explicitly deferred to a still-dormant B2-B carrier gate, and B2-A must not claim or test
active reconnect rejection. The first option is the accepted safer shape.

### R76-03 — fresh derivation is ordered too late

The synthesis critical order currently says:

```text
successor opening and route collaboration
  -> fresh derivation
  -> persist successor
```

Inputs 72 and 74 place fresh continuation readiness immediately after the actual ready
snapshot/opening and before route collaboration/preparation. Acceptance 15 requires fresh
successor derivation and its one-shot owner proofs before successor creation/persistence.

Use one unambiguous order:

```text
actual continuation ready
  -> claim exact reservation/request carrier
  -> existing successor opening
  -> fresh derivation from the prepared-successor proof
  -> existing route collaboration and route preparation
  -> persist/return the exact successor orchestrator
  -> cancellation challenge
  -> reservation challenge
  -> authorize
  -> immediate consume
  -> register
  -> start
```

This also prevents an implementation from treating route collaboration as the source of
fresh transition facts.

### R76-04 — attempt epoch ownership is assigned to the wrong object

The synthesis says the lifetime owner is the sole owner of the active attempt epoch and
that it moves the epoch. On base `a335a96`, the binding registry owns `attemptEpoch` and
increments it inside atomic `consume()`. The lifetime owner owns the local handle,
revision/expiry/index, and wrapped attempt capability; it does not and must not introduce a
parallel epoch counter.

Correct the owner language:

- registry: authoritative binding state, revision transition, reservation, consume, and
  attempt-epoch advance;
- lifetime owner: sole local mapping/ledger owner and successor capability custodian,
  updated from the registry result in the same synchronous transfer section.

This distinction is required to preserve the no-parallel-state rule and make stale
predecessor proof meaningful.

### R76-05 — the B2-C slice gate and cumulative final gate are conflated

`B2-C` currently requires `PASS-CONTINUATION-TRANSFER`, while final acceptance later says
P2-B2 closes after all three slice decisions and an independent final review. Acceptance 15
reserves `PASS-CONTINUATION-TRANSFER` for the cumulative B2/P2-B result after the complete
matrix. Using it both as the B2-C slice decision and as a prerequisite to another final
review is ambiguous and self-referential.

Choose one model:

- give B2-C a bounded decision such as `PASS-IMMEDIATE-CONSUME`, then issue cumulative
  `PASS-CONTINUATION-TRANSFER` only after B0/B1/B2 focused suites, full parity/race/privacy
  matrix, wide validation, and final independent review; or
- state that the B2-C review is itself the cumulative final review and remove the additional
  later gate.

The first model better preserves the three-slice structure selected by the synthesis.

## Missing explicit stop conditions

Input 74 remains the detailed source, but the active plan's EM4 stop list was not updated
with the B2-specific hazards introduced by its new implementation authorization. The
synthesis/plan handoff must explicitly stop when any of these occurs:

- reserve is production-active before exact reserved-successor candidate suppression;
- a reserved successor calls ordinary `createCandidate`/`attach` or produces two live
  binding records/epochs;
- successful reserve does not replace local revision and candidate expiry with the exact
  reservation result;
- successful consume does not move the same local object and allocation-ledger entry to
  the successor id with successor expiry;
- capacity eviction fails to invalidate the exact reserved carrier/mapping for the evicted
  handle or reorders allocation creation order;
- current reconnect, copied/deserialized command, replay, mismatch, or stale proof can
  recover or burn rightful authority;
- Runtime evaluation is reserve-time, uses predecessor facts, follows consume, or has an
  await/publication/trace/event/throwable edge before consume;
- the implementation adds a local attempt-epoch counter beside the registry;
- run registry/store, central terminal, cancellation workflow, package exports, root
  configuration, boundary maps, or governance allowlists must change;
- private material appears in errors or logs in addition to the already listed request,
  command, run, event, trace, reply, read-model, inspection, and React values.

The active README should not identify B2-A as a production-executable activation until
R76-01 is resolved. It may identify B2-A as the next implementation/review slice while
stating that its reserve consumer remains dormant through the required suppression gate.

## Required document remediation

No product edit is needed to resolve this review. Update only:

- `75-b2-preflight-synthesis.md`;
- the P2-B2 status paragraph and EM4 stop conditions in the active implementation plan;
- the README current-position wording.

After remediation, rerun Prettier and `git diff --check`, then repeat this independent
synthesis review. If the unsafe B2-A activation gap, reconnect input, fresh-derivation
order, epoch ownership, and final decision naming are corrected consistently, the
synthesis can receive `PASS-B2-SYNTHESIS`.
