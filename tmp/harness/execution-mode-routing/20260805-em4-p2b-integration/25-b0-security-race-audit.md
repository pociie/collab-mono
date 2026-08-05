# EM4 P2-B0 Security And Race Audit

## Verdict

`RETURN`

The ten-file B0 diff is correctly dormant and materially improves the P2-A boundary, but
it does not yet establish exact prepared-successor provenance. A caller holding the
composition-private readiness object can ask it to derive from caller-assembled content,
workspace, and correlation; no opaque proof ties those values to
`ContinuablePromptRequests.prepareContinuation().ready`. The resulting transition receipt
also drops `successorRequestRefId`, so a fresh derivation for one successor can be paired
with a consume request for another successor when the old binding correlations match.

These are activation-boundary defects, not documentation nits. B0 must add and test the
previously identified dormant `PreparedSuccessorReceipt` authority and carry its exact
successor correlation through transition-receipt mint and consume validation. B1 and B2
remain stopped.

Audit base: `7c57ff3` plus the current ten modified product/test files.

Controlling evidence:

- `10-owner-fact-design.md`;
- `15-independent-acceptance.md`;
- `20-owner-synthesis.md`;
- the active EM4 binding/lifetime addendum in
  `docs/plan/harness-execution-mode-routing/harness-execution-mode-routing-implementation-plan.md`.

No product source was changed by this audit.

## Blocking findings

### F1 — Prepared-successor provenance is advisory, not enforced

`PromptRunShadowModeContinuationReadiness.deriveForContinuation()` accepts a plain
`PromptRunShadowModeContinuationReadinessInput` containing caller-supplied `content`,
`candidateWorkspacePath`, legacy material, and a complete continuation correlation
(`prompt-run-shadow-mode-readiness.ts:213-224`). Its only correlation validation compares
the two caller-supplied request/task values with each other (`:290-296`). It never claims
an owner-issued result from `ContinuablePromptRequests.prepareContinuation()`.

The comment saying B2 may call the method only after preparation (`:213`) is not a
security boundary. The focused readiness test likewise constructs the content, workspace,
and correlation directly; it proves call order but not prepared-successor origin.

Consequences:

- `contextReevaluated: true` proves that Conversation inspected _some supplied content_,
  not the exact prepared continuation content;
- the zero-grant workspace root proves projection consistency, not that the root came from
  the prepared successor snapshot;
- request/task equality can be self-consistent and still belong to no prepared successor;
- a future B2 caller could accidentally or maliciously derive before preparation without
  violating the type contract.

Required remediation is a third opaque, process-local,
`PromptRunShadowModePreparedSuccessorReceipt`. Its sole private issuer must copy/freeze the
hidden request returned by `prepareContinuation().ready` together with exact command,
request, task, principal, coordination, old orchestrator, and required sub-agent
correlation. `deriveForContinuation()` must accept only that receipt, claim it one-shot,
run all named owners from the hidden request, and mint the fresh-derivation receipt inside
the claim callback. The concrete issuer may remain dormant and uninjected until B2, but
the B0 implementation and tests must establish the real provenance contract rather than
leave it as a comment.

### F2 — Successor request correlation is discarded before consume

The fresh material includes `successorRequestRefId`
(`prompt-run-shadow-mode-binding-registry.ts:116-124`), and the registry copies it
(`in-memory-prompt-run-shadow-mode-binding-registry.ts:1052-1076`). However,
`validateContinuationCorrelation()` compares only original request, task, principal,
coordination, old orchestrator, and sub-agent (`:1079-1092`). It does not compare the
successor request to any reservation/challenge-owned value.

After successful evaluation, `IssuedTransitionReceipt` stores binding, revision,
reservation, decision, and successor seed, but no continuation correlation
(`:435-441`). Later `consume()` therefore validates its caller-supplied
`successorRequestRefId` independently and cannot prove it is the successor from the fresh
derivation.

This permits a mix-and-match sequence:

```text
fresh receipt for successor A
  + reservation challenge for the same old binding
  -> valid transition receipt with A's seed but no A identity
  -> consume using successor B request/orchestrator correlation
```

One-shot receipt identity does not close this gap because the wrong successor can win the
single consume. The transition receipt must retain a copied opaque correlation/generation
from the prepared-successor/fresh-derivation proof, and `consume()` must exact-match the
successor request, task, principal, reservation, coordination, old run, sub-agent, and
successor orchestrator or a successor-opening proof before moving the binding.

### F3 — Cancellation proof covers binding state only, not the accepted run-owner check

The registry correctly prechecks and postchecks the same reserved binding, revision,
reservation, expiry, and active-evaluation marker (`in-memory-...registry.ts:381-426`). It
then emits `sessionState: 'active'` and `cancellationChecked: true` from that scope
(`:404-409`). This proves that binding cancellation/terminal/expiry did not win.

It does not prove the stronger accepted P2-B fact in `15-independent-acceptance.md`: the
named run/cancellation owner has checked the exact old orchestrator, required sub-agent,
and successor run. The challenge input carries old run/sub-agent identifiers, but the
registry only compares identifiers stored on the binding; it does not consult a run or
cancellation owner, and there is no successor run identity in the challenge.

For dormant B0 this absence must be an explicit B2 activation blocker in the type
contract, not an assumption at the future call site. The prepared-successor/successor-
opening proof or a separate opaque cancellation-owner proof must be required before the
authorizer can receive `cancellationChecked: true`. A caller promise to invoke the
challenge after checking runs is insufficient.

## Passing findings

### Opaque and one-shot storage

- Fresh-derivation receipts are frozen empty objects and material is kept in a bounded
  process-local map (`in-memory-...registry.ts:127-164`). Claims delete before callback,
  so foreign, replay, and reentrant claims fail closed.
- Reservation challenges and transition receipts are frozen empty objects backed by
  `WeakMap`s (`:173-182`, `:365-371`, `:431-443`). A claimed challenge is deleted before
  state evaluation (`:381-384`).
- The authorizer application input now accepts only `derivation` and `reservation`
  (`prompt-run-shadow-mode-transition-authorizer.ts:10-13`, `:68-88`). Raw prior mode,
  reason, session, workspace, checks, evidence, budget, decision, and seed are no longer
  caller fields.

These properties pass for the identities they actually bind; they do not cure F1/F2.

### Reservation race, re-entry, async, replay, and expiry

- `challenge()` performs the first sweep and exact old-record correlation before mint
  (`in-memory-...registry.ts:337-371`).
- `issue()` performs a second sweep, exact state/revision/reservation validation, and an
  `activeEvaluation` exclusion check before invoking Runtime (`:374-410`).
- Promise-like callback results are rejected (`:411-413`).
- The clock is checked again after evaluation, and record identity, state, revision,
  reservation, and evaluation nonce are rechecked before mint (`:414-426`).
- Reentrant cancel/terminal/expiry clears or changes the record and fails the postcheck.
  A nested issue fails while `activeEvaluation` is held. Individual challenges and fresh
  receipts cannot replay.
- Direct Runtime block, inactive, stop-reason, and throw paths return no transition
  receipt through the authorizer checks.

The focused tests exercise cancellation during evaluation, expiry during evaluation,
nested evaluation, async evaluation, foreign receipt, eviction, and replay. This race
kernel is acceptable once exact successor and cancellation-owner provenance are added.

### Zero-grant workspace and reason ownership

- Fresh workspace accepts only `not_requested`, `unavailable`, or
  `present_untrusted` with a nonblank root; positive authority states and surplus keys are
  rejected (`in-memory-...registry.ts:1035-1049`).
- Workspace status must equal the Runtime-derived successor seed status (`:1010-1018`).
- Transition reasons are closed to trusted-session, automatic-unprivileged, loop-required,
  and degraded-fallback; explicit/deep-loop reasons are unavailable in B0
  (`prompt-run-shadow-mode-binding-registry.ts:105-109`).
- The Gateway reason function describes the selection cause and does not reproduce Runtime
  allow, capability, or budget policy (`prompt-run-shadow-mode-readiness.ts:299-316`).

The data remains zero-grant and policy ownership remains in Runtime. F1 still prevents the
workspace root and cause from being attributed to the exact prepared successor.

### Dormancy and surface containment

Production source scan finds definitions/composition only:

- no non-test invocation of `deriveForContinuation()`, `challenge()`, or `authorize()`;
- no new registry operation called by opening, submission, continuation, cancellation,
  terminal, approval, negotiation, or coordination code;
- the continuation readiness and authorizer are composed but not injected into a
  production lifecycle consumer;
- no matching receipt/challenge type appears in Gateway public inbound/domain/read-model
  surfaces or `apps/web/react`.

Therefore the current defects are not exploitable through a production request on this
checkpoint. That justifies keeping the work as a dormant remediation candidate; it does
not justify a B0 PASS because the hardened contract is the gate B2 would rely upon.

## Validation performed

Focused B0 suite:

```text
4 test files / 66 tests PASS
```

Gateway typecheck: `PASS`.

`git diff --check`: `PASS`.

Source-negative scans:

- production authorizer/challenge/continuation-derivation calls: none;
- public inbound/domain/read-model/React receipt or challenge carriers: none;
- successful-check literals exist only inside the dormant authorizer and registry owner
  callback, not in a production consumer.

The passing suite does not contain a prepared-successor authority test, a foreign/
mix-and-match successor-request test, a transition-receipt-to-consume successor binding
test, or a named old/sub-agent/successor cancellation-owner test. Those omissions align
with F1-F3.

## Required bounded remediation

Keep all production consumers dormant and revise only B0-private contracts, authorities,
authorizer/registry logic, composition, and focused tests:

1. add the opaque one-shot `PreparedSuccessorReceipt` authority described in F1;
2. make fresh readiness claim that receipt rather than accept raw continuation input;
3. bind one derivation generation and exact prepared successor correlation into the fresh
   receipt, reservation evaluation, transition receipt, and eventual consume validation;
4. prevent A/B receipt mixing with tests that vary successor request, content, workspace,
   task, principal, coordination, old run, sub-agent, and derivation generation one field
   at a time;
5. add a typed B2 blocker for the named old/sub-agent/successor cancellation check; do not
   let a future caller hand-author or merely order-assert that check;
6. retain the existing synchronous pre/post registry scope, zero-grant workspace
   validation, direct Runtime decision validation, one-shot behavior, bounded storage,
   and no-consumer composition tests.

After remediation, rerun the focused suite, Gateway typecheck/test/build, governance
fitness, public-carrier scans, and an independent diff review. Until then, do not begin
P2-B1 or P2-B2 and do not activate the dormant authorizer.
