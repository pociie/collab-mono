# EM4 P2-B0 independent owner-fact review

## Verdict

`RETURN`

The dormant B0 implementation closes the original caller-authored fact surface, preserves
the existing `observe()` implementation, and has no production lifecycle consumer. It
must not receive `PASS-DORMANT-OWNER-FACTS` yet, however, because the transition receipt
does not retain the exact successor correlation proven by the fresh derivation. A receipt
minted for one successor request can consequently be consumed for another successor
request. The implementation also duplicates the ordinary readiness derivation rather
than using the required shared owner operation, leaving the two proof paths free to drift.

Reviewed working tree: the ten B0 source/test files present on 2026-08-06, against
`10-owner-fact-design.md`, `15-independent-acceptance.md`, `20-owner-synthesis.md`, and the
active EM4 binding-and-lifetime addendum.

## Blocking finding 1: successor correlation is checked and then discarded

The fresh material correctly contains `successorRequestRefId` as part of
`PromptRunShadowModeContinuationCorrelation`
(`prompt-run-shadow-mode-binding-registry.ts:116-131`). The authorizer forwards that
correlation to the registry, and `issue()` validates its original binding, task,
principal, coordination, orchestrator, and sub-agent fields
(`in-memory-prompt-run-shadow-mode-binding-registry.ts:395-396`, `:1079-1092`).

The validated correlation is not retained in `IssuedTransitionReceipt`. The minted entry
stores only binding id, revision, reservation id, decision, and successor seed
(`in-memory-prompt-run-shadow-mode-binding-registry.ts:431-441`). Later, `consume()`
validates the old reservation facts but accepts any syntactically valid
`successorRequestRefId` and writes it into the binding (`:493-515`). It never compares that
value with the successor request for which the fresh derivation receipt was issued.

Therefore this sequence is currently possible inside the dormant kernel:

```text
derive receipt for successor req-two
  -> authorize and mint transition receipt
  -> consume the same transition receipt as successor req-three
```

That violates the required one-request/one-successor proof binding, the correlation-drift
acceptance condition, and the B2 requirement that no fallback consume by request material
alone. Dormancy prevents a present production exploit, but it is exactly the activation
hazard B0 is required to remove.

Required remediation:

- retain a deep-copied exact successor correlation (or an equivalent opaque correlation
  digest) in the transition receipt authority;
- compare `successorRequestRefId`, optional successor task, principal, original request,
  coordination, original orchestrator, and sub-agent values again during `consume()`;
- add a focused negative test that authorizes for `req-two`, attempts consume for
  `req-three`, and proves no transfer; include foreign task/principal/coordination variants
  in the same correlation matrix.

## Blocking finding 2: the required shared derivation owner was not implemented

The accepted design requires one private derivation operation reused by ordinary
`observe()` and continuation proof production. Instead, the ordinary owner call chain
remains in `PromptRunShadowModeReadiness.observe()`
(`prompt-run-shadow-mode-readiness.ts:76-110`), while a second copy is implemented in
`PromptRunShadowModeContinuationReadiness.deriveForContinuation()` (`:213-283`). The
continuation dependency type even inherits ordinary-only `recorder` and `seedIssuer`
dependencies that it does not use (`:57-59`).

The duplicate currently follows the intended order, but it does not structurally preserve
parity. A later validator, evidence, workspace, reason, or Runtime input correction can be
applied to one path without the other. That falls short of the owner-fact design's
explicit shared-derivation requirement and weakens the claim that existing observation
and future continuation derive the same validated seed semantics.

Required remediation:

- extract a private synchronous derivation result/operation used by both public methods;
- keep observation recording and seed/fresh-receipt minting as separate terminal actions
  over that common result;
- retain the exact existing observation behavior, including unavailable recording and
  seed-issuer failure containment;
- test ordinary and continuation paths against the same owner-call order and validated
  derived material.

## Additional hardening required before re-review

The focused tests cover the positive loop reason, root provenance, caller-surplus
rejection, block/inactive/stop/throw, cancellation, expiry, replay, re-entry, async
evaluation, bounded receipts, and zero lifecycle consumers. They do not yet prove the
complete accepted negative matrix. In particular:

- add continuation-specific missing/throwing/malformed owner tests; current legacy
  observation failure tests do not prove the separate duplicated producer;
- add trusted-request, confident communication/task, workflow-control, low-confidence,
  and deep-loop fail-closed reason tests;
- reject a malformed Runtime output whose returned reason differs from the owner-derived
  reason (especially `explicit_user_request` or `deep_loop_required`) and prove no receipt
  is minted;
- prove malformed direct output and each successor-correlation drift cannot be consumed.

These are B0 tests and authority checks, not permission to add a production caller.

## Passing observations

- `AuthorizePromptRunShadowModeTransitionInput` now contains exactly the two opaque
  capabilities `derivation` and `reservation`; raw prior mode, reason, lifecycle,
  workspace, checks, evidence, decision, budget, and seed are absent.
- The fresh authority is process-local, opaque, bounded, one-shot, foreign-safe, and
  deterministic on replay. Workspace material supports only the zero-grant states and
  retains `present_untrusted.root`; no positive authority is introduced.
- The registry supplies prior mode, active evaluation state, and the cancellation check,
  with a synchronous evaluation nonce and pre/post reservation checks. Cancellation,
  expiry, replay, re-entry, and Promise-returning callbacks fail closed in the covered
  paths.
- The Gateway reason mapping is factual and contains no reason-to-mode, capability,
  budget, or workspace allow catalog. Agent Runtime remains the only transition policy
  evaluator.
- The existing `PromptRunShadowModeReadiness.observe()` body was not changed, and no
  Socket/CLI/RSC/React/public DTO/event/read-model/fixture surface contains the new
  receipts or workspace root.
- Repository search finds no production opening, submission, continuation, cancellation,
  terminal, approval, or settlement consumer of the continuation readiness, reservation
  challenge, or transition authorizer. The B0 code remains dormant.
- Focused verification passed: 4 files, 66 tests. `git diff --check` passed.

## Activation boundary

B1 and B2 remain stopped. Even after the two findings above are remediated and B0 passes,
B2 must add an owner-issued prepared-successor proof tied to an actual successful
`ContinuablePromptRequests.prepareContinuation(...).ready` result. The current comment
and raw continuation input do not prove that provenance, so none of the producer,
challenge, authorizer, or consume edges may be activated on the present shape.

## Final verdict

`RETURN`
