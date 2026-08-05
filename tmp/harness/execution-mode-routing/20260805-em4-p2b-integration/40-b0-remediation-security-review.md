# EM4 P2-B0 Remediation Security Review

## Verdict

`PASS-DORMANT-OWNER-FACTS`

The remediated B0 working tree closes all three findings from
`25-b0-security-race-audit.md` at the dormant-owner-fact boundary. Prepared successor
material now originates only from the actual continuation `ready` branch, carries a
one-shot opaque generation through fresh derivation, and is combined with separate
reservation and run-cancellation proofs. Exact continuation correlation and the
successor orchestrator are sealed in the transition receipt and revalidated at consume.

The pass is intentionally narrow. No production cancellation claimant exists and the
transition authorizer is not composed. Therefore this verdict authorizes only the B0
checkpoint; it does not authorize B1/B2 activation, continuation transfer, or effective
mode routing.

Reviewed base: `7c57ff3` plus the current B0 remediation working tree.

No product source was changed by this review.

## Prior RETURN findings

### F1 — Closed: prepared-successor provenance is enforced

`PromptRunShadowModePreparedSuccessorOwner.prepare()` calls the existing
`ContinuablePromptRequests.prepareContinuation(command)` itself and issues a receipt only
inside its `ready` handler
(`prompt-run-shadow-mode-prepared-successor.ts:16-44`). The missing-original branch
returns no receipt. The hidden request is copied from the actual ready result, including
its continuation-augmented content, task, claimed team/user, and workspace candidate.
Command-owned original request, coordination, old orchestrator, and required sub-agent
correlations are copied in the same issuance operation.

`InMemoryPromptRunShadowModePreparedSuccessorAuthority` exact-validates request and
correlation shapes, requires request/task/team/user equality, creates a fresh frozen empty
generation object, and retains the copied material in a bounded process-local one-shot
map (`in-memory-prompt-run-shadow-mode-prepared-successor-authority.ts:11-50`, `:53-92`).
Foreign/replayed receipts fail.

Continuation readiness no longer accepts caller-supplied content, workspace, or
correlation. Its sole argument is the opaque prepared receipt; it claims that receipt and
derives only from hidden material (`prompt-run-shadow-mode-readiness.ts:197-251`). The
resulting fresh receipt carries the same opaque generation and exact correlation
(`:240-247`).

The concrete prepared-successor issuer remains unavailable to production lifecycle code:
composition exposes the authority only to its claimant facade, does not register an
issuer token or the prepared owner, and no production call site invokes the owner. Tests
instantiate the authority/owner directly. This is the required dormant B2 activation
blocker, not a provenance gap.

### F2 — Closed: transition correlation and successor orchestrator are sealed

`IssuedTransitionReceipt` now stores the full copied continuation correlation and the
successor orchestrator in addition to binding/revision/reservation, decision, and seed
(`in-memory-prompt-run-shadow-mode-binding-registry.ts:61-69`). Registry issuance copies
and validates the correlation before evaluation, performs the existing reservation
pre/post checks, validates the successor orchestrator returned by the cancellation-owner
scope, and seals both into the receipt (`:374-450`).

`consume()` now reconstructs the complete supplied correlation and uses
`sameContinuationCorrelation()` to compare original request, successor request, optional
task, full claimed principal, coordination, old orchestrator, and required sub-agent. It
also exact-matches the sealed successor orchestrator before transfer (`:452-550`,
`:1132-1148`). A proof derived for successor A can no longer move successor B.

Focused tests vary successor request, task, principal, and coordination and prove the
receipt remains unconsumed until the exact input is supplied. The registry also preserves
the existing revision/reservation checks, replaces an older transition receipt, and keeps
wrong-binding attempts from burning the correct receipt.

### F3 — Closed for B0: run-cancellation proof is mandatory and deliberately unavailable

The authorizer now accepts exactly three opaque proofs:

```text
FreshDerivationReceipt
+ ReservationChallenge
+ RunCancellationChallenge
```

There is no raw boolean, reason, mode, session state, workspace, evidence, decision,
budget, seed, run ID, or correlation field in
`AuthorizePromptRunShadowModeTransitionInput`
(`prompt-run-shadow-mode-transition-authorizer.ts:12-16`, `:87-107`).

Inside authorization, the fresh generation/correlation are passed as the expected value
to `PromptRunShadowModeRunCancellationClaimant.evaluate()`. Only its callback can provide
`cancellationChecked: true` and the successor orchestrator
(`prompt-run-shadow-mode-transition-authorizer.ts:34-81`). This makes old orchestrator,
required sub-agent, successor run, and generation checks a typed proof obligation instead
of a future caller-order convention.

No implementation/provider/token for the cancellation claimant or challenge issuer
exists in B0, and `PromptRunShadowModeTransitionAuthorizer` has been removed from the
provider list. Consequently the authorizer cannot be constructed by the production
container. B2 must implement and independently review the real run/cancellation owner
before adding either provider. This satisfies dormant B0; it would be a blocker if any
activation were attempted now.

## Additional security findings

### Shared derivation and freshness facts

Ordinary observation and continuation derivation now call the same private synchronous
`deriveShadowMode()` operation (`prompt-run-shadow-mode-readiness.ts:90`, `:211-225`,
`:255-317`). That operation owns the exact order:

```text
Conversation purpose
  -> trusted selection
  -> workstream evidence
  -> capability evidence
  -> zero-grant workspace projection
  -> posture
  -> Runtime execution-profile derivation
  -> validated owner material
```

Observation recording/seed issuance and continuation fresh-receipt issuance remain
separate terminal actions over this common result. This closes the earlier semantic-drift
risk without changing the effective opening consumer.

The authorizer emits `contextReevaluated`, `capabilityReevaluated`,
`budgetReevaluated`, and `freshWorkerCostBudget` only after claiming the fresh receipt;
`cancellationChecked` comes only from the third proof. The future caller cannot author any
of these values.

### Reason and Runtime-output validation

The transition reason is derived from trusted-selection/purpose facts in the shared
readiness owner. The vocabulary excludes explicit-user and deep-loop escalation; B0 does
not infer them from prompt text or requested mode. Tests cover trusted, confident
communication, task, workflow-control fallback, low-confidence fallback, and rejected
deep-loop inputs.

After Runtime evaluates, the authorizer requires direct `allow`, active session, no own
`stopReason`, exact owner-derived reason, and all five successful checks
(`prompt-run-shadow-mode-transition-authorizer.ts:62-74`). The registry then exact-
validates the decision shape and coherence of prior/requested/effective modes, policy
version, capability decision, budget, evidence, and successor seed. Gateway does not
reimplement Runtime's reason-to-mode allow rules, capability catalog, or budget ceilings.

### Reservation race and one-shot behavior

The previously accepted race kernel remains intact:

- challenge claim is one-shot and revision/reservation bound;
- state/revision/reservation are checked before evaluation;
- `activeEvaluation` rejects nested/reentrant issue;
- Promise-like evaluation is rejected;
- clock/expiry and the exact record/state/revision/reservation/evaluation nonce are
  checked after evaluation and before mint;
- cancellation, terminal, expiry, eviction/replacement, stale/foreign proof, and replay
  fail closed;
- consume is one-shot and advances the attempt epoch only after all sealed material
  matches.

No old Runtime route session is stored, reopened, or used as logical continuation state.

### Zero-grant workspace and private surfaces

Workspace material remains limited to `not_requested`, `unavailable`, or
`present_untrusted` with a nonblank private root. Its status must equal the fresh
Runtime-derived seed; positive workspace authority and surplus fields are rejected.

Source scans found no prepared/fresh/reservation/cancellation/transition receipt in
Gateway public inbound, domain/read-model, inbound adapters, package entries, or
`apps/web/react`. No event, trace, status, inspection, error, fixture, or public request
carrier was added.

## Dormancy audit

Production source contains definitions and private providers only:

- no invocation of `PromptRunShadowModePreparedSuccessorOwner.prepare()`;
- no invocation of `deriveForContinuation()`;
- no invocation of `PromptRunShadowModeTransitionAuthorizer.authorize()`;
- no production challenge/consume integration added to opening, submission,
  continuation, settlement, approval, cancellation, terminal, negotiation, or
  coordination;
- no prepared-successor issuer facade/provider;
- no run-cancellation claimant/challenge provider;
- no transition-authorizer provider or downstream injection.

The composed continuation-readiness object cannot mint a fresh proof because only the
prepared claimant is composed and no production owner can mint a prepared receipt. The
registry's private challenge/receipt facades likewise have no lifecycle consumer.

## Validation

Independent reruns on the reviewed working tree:

```text
focused B0: 5 files / 80 tests PASS
full Chat Gateway: 279 files / 910 tests PASS
Chat Gateway typecheck: PASS
git diff --check: PASS
```

The focused suite covers actual ready/missing prepared ownership, claimed-principal
mismatch, opaque generation and replay, shared owner call order, reason variants,
malformed/throwing derivation, three-proof authorizer shape, Runtime reason/check drift,
correlation drift, successor-orchestrator sealing, cancellation/expiry/reentry/async
races, foreign/stale/replayed receipts, bounded storage, and provider dormancy.

## Activation boundary

This review accepts the B0 owner-fact kernel only. Before B2 may compose the authorizer,
it must independently implement and prove:

1. the prepared owner at the actual continuation ready seam without suppressing existing
   continuation on private failure;
2. a run-cancellation challenge owner that binds the exact prepared generation,
   correlation, old orchestrator, required sub-agent, and persisted successor
   orchestrator and performs synchronous pre/post cancellation checks;
3. reservation-before-old-terminal ordering and transition-immediately-before-consume;
4. unchanged effective/public behavior for every private failure and race.

B1/B2 and effective mode activation remain stopped pending their own gates.
