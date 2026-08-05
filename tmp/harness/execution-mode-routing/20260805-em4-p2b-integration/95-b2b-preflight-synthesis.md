# EM4 P2-B2-B reserved-successor authority preflight synthesis

## Decision

`PASS-B2B-PREFLIGHT-SYNTHESIS`

Baseline: `60982ef` (`PASS-DORMANT-RESERVATION-SEAM`).

The three independent preflights establish that B2-B is implementable within the
Gateway-private application and composition graph. Independent review `98` accepted this
synthesis after `96` returned the first draft and `97` verified its remediation. B2-B must be
delivered as three ordered, separately reviewed internal slices. The final slice activates the
already-dormant B2-A reservation seam and the complete seed/candidate suppression lane atomically.

B2-B does not authorize transition authorization, binding `consume()`, successor attempt transfer,
or any public routing, mode, workspace-policy, DTO, trace, inspection, or React change.

## Inputs and conflict resolution

This synthesis resolves:

- `90-b2b-carrier-preflight.md`: `PASS-B2B-CARRIER-DESIGN`;
- `92-b2b-candidate-suppression-preflight.md`: `PASS-B2B-SUPPRESSION-DESIGN`;
- `94-b2b-cancellation-authority-preflight.md`: `PASS-B2B-CANCELLATION-DESIGN`.

The carrier and suppression analyses proposed different owners for
`prepareContinuation(command)`. The executable baseline already materializes the effective ready
request exactly once in `ChatPromptWorkflowService.resumeWithContextEvidence()`. That ownership is
retained. `PromptRunShadowModePreparedSuccessorOwner` must stop owning
`ContinuablePromptRequests`, accept the actual ready object, and only mint a private proof from
owner-validated canonical facts. No second continuation preparation is allowed.

The carrier and suppression storage proposals are combined as follows:

- a bounded strong map owns live opaque submission carriers and their short expiry;
- an exact-request `WeakMap`/`WeakSet` records suppression identity and one-shot/replay tombstones;
- neither structure is a value lookup, registry replacement, or public carrier;
- the weak suppression tombstone may outlive carrier eviction only while the exact request object
  remains reachable, preventing replay from falling into B1 without retaining the request strongly.

## Authoritative B2-B execution order

```text
existing negotiation resolution
  -> complete continuation command
  -> reserve exact command before old terminal                    [B2-A, activated atomically]
  -> existing old settlement and terminal
  -> resumeWithContextEvidence(client, same command)
  -> prepareContinuation(command) exactly once
  -> ready(exact request object)
  -> exact reservation identity classification/claim
  -> prepared-successor receipt issued from exact ready object
  -> bounded opaque reserved submission carrier
  -> reserved submission entry claims exact request before first await
  -> existing opening readiness with no-op opening-seed stager
  -> fresh continuation derivation from prepared receipt
  -> existing route collaboration
  -> existing route preparation persists successor
  -> existing cancellation-session registration and execution
```

The ordinary lane retains the current opening seed staging, candidate creation, attachment,
discard, routing, and execution behavior.

The reserved and suppression-only lanes always skip all three ordinary B1 binding edges:

1. `stageOpeningSeed()`;
2. `createCandidate()`;
3. `attach()` and the corresponding candidate `discard()`.

Selection of the reserved private entry—not later proof success—is the suppression authority.
Once selected, expiry, eviction, reconnect, mutation, replay, issuer/claimant failure, fresh
derivation failure, route failure, or cleanup failure must never switch that invocation back to
the ordinary B1 lane. Effective continuation remains available unbound.

## Private ownership model

### Lifetime reservation claim

Extend `PromptRunShadowModeBindingLifetimeOwner` with one synchronous, callback-scoped exact
reservation claim. It must:

- distinguish `ordinary_unreserved`, `reserved_denied`, and `reserved_claimed`;
- require the exact stored command object, immutable command correlation, current connection, and
  canonical request/task/team/user facts;
- expose only a frozen opaque claim and copied canonical facts, never handle, revision,
  reservation id, lease, seed, registry object, or public success boolean;
- reject equal clones, serialization, reconnect, mutation, expiry, re-entry, Promise-like
  callbacks, and replay;
- leave a foreign clone unable to burn the rightful exact command claim;
- mark a matched exact claim before callback invocation and never restore it on later failure.

A live reservation plus a denied exact transfer is suppression-only. Absence of an authoritative
reservation after expiry/eviction is ordinary only before an exact ready request has been bound to
the reserved lane.

### Continuation transfer coordinator

Add one application-private singleton
`PromptRunShadowModeContinuationTransferCoordinator`. It composes narrow roles over the lifetime
owner, prepared-successor owner/authority, and continuation readiness:

- the existing negotiation reservation collaborator;
- actual-ready `prepareReady({ command, request, connectionId })`;
- submission `claimForSubmission({ carrier, request, connectionId, accept })`.

The coordinator may return only an ordinary disposition or an opaque reserved submission carrier.
The carrier is a frozen, empty, branded object. A reserved-denied or private issuer-failed result
still receives a suppression carrier without reusable transition proof.

Live carrier capacity defaults to 256, accepts only safe integers `1..4096`, and expires no later
than both its owned TTL and the B2-A reservation. Cleanup is lazy; no timer, queue, bus,
filesystem, or network storage is permitted. Claim deletes/burns the live record before its
callback. Wrong request/connection cannot gain authority; the reserved entry remains suppressed.

### Actual ready proof owner

Refactor `PromptRunShadowModePreparedSuccessorOwner` to expose an operation equivalent to
`issueFromReady({ command, request, claimedPrincipal })`. Its private frozen result contains the
opaque prepared receipt and the same complete immutable correlation supplied to the issuer. Only
the coordinator's successful lifetime-claim callback may call it. It must validate the exact ready
request against canonical request/task/team/user and command correlation before invoking the
existing issuer. The coordinator stores that owner-produced correlation with the carrier; it does
not reconstruct it later from public values.

The effective `ChatPromptWorkflowService` continues to call
`ContinuablePromptRequests.prepareContinuation(command)` exactly once. It passes the same ready
object to the coordinator and then to either ordinary or reserved submission. Missing-original
rejection remains unchanged and performs no carrier work.

### Reserved opening and submission lane

Add a private reserved submission entry without changing `SubmitPromptRequest` or
`SubmittedPromptRequest`. Its exact carrier/request/connection claim occurs synchronously before
the first `await`. The resulting local lane disposition cannot later be upgraded or downgraded to
ordinary.

Use the same effective `PromptRunOpeningReadiness` dependencies in both lanes. The reserved lane
selects the existing no-op `PromptRunShadowModeOpeningSeedStager`, while preserving workspace
resolution, write-access evidence, deterministic route calculation, workflow context, request
remembering, shadow observation, and public effects. Suppressing only `createCandidate()` is a
failure because an ordinary seed would remain claimable.

Fresh derivation occurs after opening and before route collaboration. Refactor its
application-private result to return a frozen pair containing only:

- the existing opaque derivation receipt; and
- the matching opaque prepared-successor generation observed inside the prepared claimant.

```ts
interface PromptRunShadowModeFreshContinuationDerivation {
  readonly receipt: PromptRunShadowModeFreshDerivationReceipt;
  readonly generation: PromptRunShadowModePreparedSuccessorGeneration;
}
```

The coordinator retains the complete immutable correlation returned by the prepared owner after
the owner constructed it from the exact lifetime claim and actual ready request. The readiness
result must not duplicate or reconstruct that correlation. Its private operation accepts that owner-held
correlation as an expected value, exact-compares every field and optional-field presence with the
material obtained from the prepared claimant, and returns only after issuing the fresh receipt
with that same material and exact generation. This gives the later cancellation issuer the exact
`generation + correlation` pair it must bind after successor persistence, before the authorizer
can claim the derivation receipt. Without the generation alongside the receipt, cancellation
challenge issuance and authorizer claim form a circular dependency.

B2-B does not issue a run-cancellation challenge on this live path and does not construct or invoke
the transition authorizer. It may compute and hold the frozen derivation pair only for the duration
of the existing successor submission; B2-C later consumes that local material after persistence.

The already-approved B2-C handoff is therefore executable without changing the hardened
authorizer input:

```text
submission-local { derivation receipt, generation }
  + coordinator-owned exact correlation
  + exact persisted successor
  -> cancellation authority issues generation/correlation-bound challenge
  -> lifetime owner issues current reservation/revision challenge
  -> authorizer receives all three opaque proofs
  -> derivation claimant reveals the same generation/correlation
  -> cancellation claimant exact-matches them
  -> immediate synchronous consume
```

### Dormant cancellation authority

Add a bounded application-private `PromptRunShadowModeRunCancellationAuthority` and
capability-reduced issuer/claimant facets over one singleton. It reads the existing run-store
singleton through a narrow read-only interface; it must not modify run store, run registry,
cancellation workflow, cancellation sessions, or run domain records.

Issuance and evaluation verify the exact old orchestrator, required sub-agent, and persisted
successor objects and their complete relationships. Verification runs at issuance and immediately
before and after the synchronous acceptance callback. Missing/replaced/cancelled objects,
relationship drift, generation/correlation mismatch, expiry, capacity eviction, re-entry,
Promise-like callbacks, or replay fail closed. A matched challenge is burned before evaluation.

The authority uses weak run-object identity witnesses, bounded `1..4096` live challenges, short
TTL, lazy cleanup, one issue per exact generation, and an active exact-run-set guard. It never
mutates cancellation state or retains run content strongly.

Both authority facets may be defined as dormant providers in B2-B, but no production consumer may
invoke `issue()` or `evaluate()`. B2-C must later activate issuer, claimant, authorizer, immediate
`consume()`, and attempt-transfer integration in one reviewed critical section.

## Ordered internal slices and commit gates

### B2-B1 — dormant exact carrier foundation

Implement and independently review:

- lifetime exact reservation claim;
- prepared owner `issueFromReady` refactor;
- bounded coordinator/carrier and exact-request suppression tombstone;
- dormant fresh-readiness result carrying the derivation receipt and matching opaque generation;
- focused identity, clone, reconnect, mutation, one-shot, expiry, capacity, re-entry, callback,
  and no-public-leakage tests.

Production reservation remains unreachable. Decision:
`PASS-DORMANT-RESERVED-CARRIER-FOUNDATION`.

### B2-B2 — dormant exact cancellation authority

Implement and independently review the read-only cancellation authority, private proof-port
issuer contract, singleton facets, and dormancy/source-negative tests. No live-path challenge is
issued. Decision: `PASS-DORMANT-CANCELLATION-AUTHORITY`.

### B2-B3 — atomic reserve and suppression activation

In one composition change:

- inject the same coordinator singleton as the negotiation reservation collaborator;
- inject its actual-ready role into `ChatPromptWorkflowService`;
- inject its exact claim role plus ordinary/reserved opening variants into submission workflows;
- activate fresh derivation for an authorized reserved lane and retain its receipt/generation pair
  only in the submission-local private flow;
- prove all three B1 edges are absent for every reserved/suppression-only outcome;
- keep cancellation issuance, authorizer, `consume()`, and attempt transfer dormant.

There must be no mergeable/deployable intermediate graph where reservation is reachable but seed
staging or candidate creation remains reachable for its exact successor. Decision:
`PASS-RESERVED-SUCCESSOR-AUTHORITY`.

Only that final independent decision completes B2-B and authorizes B2-C planning.

## Required acceptance matrix

Each slice needs focused tests for its owner. B2-B3 additionally requires integration and
composition tests proving:

- continuation preparation is called once and the same ready object crosses every private seam;
- fresh readiness returns the receipt and its exact generation from one prepared claim, while the
  coordinator-owned canonical correlation remains exact and immutable;
- fresh readiness rejects any expected/stored correlation mismatch before returning a pair, and
  the pair generation is exact-object-identical to the generation sealed in fresh material;
- exact command/request/current-connection wins once; clones, reconstruction, reconnect,
  mutation, replay, re-entry, throw, thenable, expiry, and capacity cannot gain authority;
- every reserved/suppression-only case calls `stageOpeningSeed`, `createCandidate`, `attach`, and
  `discard` zero times;
- ordinary initial submission and unreserved continuation retain baseline stage/create/attach/
  discard counts and order;
- opening, routing, persistence, publication, registration, failure, close, and execution effects
  remain deep-equal except for private shadow calls;
- the same coordinator singleton reaches reservation, ready binding, and submission suppression;
- no production `authorize()`, cancellation `issue()`/`evaluate()`, binding `consume()`, or attempt
  transfer exists;
- private claim/carrier/receipt/generation/reservation/handle/revision/expiry/seed values are absent
  from public requests, commands, runs, events, traces, replies, errors, logs, read models,
  inspection, fixtures, and React data.

Validation must include focused suites, the full Chat Gateway test/typecheck/lint/build gates,
governance fitness, Prettier, `git diff --check`, file-boundary diff checks against `60982ef`, and
source-negative scans against public/forbidden surfaces.

## File and architecture boundary

Allowed production work is confined to Gateway-private application files adjacent to:

- chat continuation workflow;
- prompt-run context/prepared-successor ownership;
- prompt-run lifetime ownership and the new cancellation authority;
- prompt-run readiness/opening/submission collaborators and workflows;
- private shadow proof ports only where the cancellation issuer contract is required;
- Gateway composition tokens/providers for singleton aliases and atomic activation.

Adjacent focused tests and private composition/integration tests are allowed.

Forbidden in B2-B:

- Agent Runtime, Conversation, Gateway domain records, public inbound contracts, Socket/CLI/RSC,
  React, public publishers/read models/status/inspection, fixtures, or package exports;
- route/mode/provider/model/tool/MCP/workspace-policy behavior;
- root workspace/TypeScript references, boundary maps, or governance allowlists;
- run store/registry/domain or cancellation mutation changes;
- transition authorizer production construction/invocation, binding `consume()`, or attempt
  transfer.

Any required change outside this boundary returns the slice to design review.

## Independent review request

The reviewer must return unless the synthesis proves all of the following together:

1. exactly one effective continuation preparation and exact ready-object ownership;
2. identity-based, bounded, one-shot carrier authority with replay tombstones;
3. pre-first-await lane selection and suppression of seed staging, candidate creation, and
   attachment as one invariant;
4. atomic production reservation/suppression activation;
5. exact three-run cancellation checks before and after synchronous evaluation;
6. continued B2-C dormancy and unchanged public/effective routing behavior.

Independent review `98` accepted these conditions with `PASS-B2B-PREFLIGHT-SYNTHESIS`. B2-B1 is
authorized; B2-B2, B2-B3, and B2-C remain stopped behind their own decisions.
