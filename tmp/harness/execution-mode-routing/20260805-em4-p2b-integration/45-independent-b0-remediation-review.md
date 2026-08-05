# EM4 P2-B0 independent remediation review

## Verdict

`PASS-DORMANT-OWNER-FACTS`

The B0 remediation closes both blockers in `30-independent-b0-review.md` and the three
owner/race gaps recorded in the pre-remediation `25-b0-security-race-audit.md`. Exact
successor correlation now survives through consume, ordinary observation and continuation
proofs share one derivation owner, and a fresh derivation can be created only by claiming
an opaque proof minted from the actual `prepareContinuation(...).ready` branch.

The remaining absence of a real old/sub-agent/successor run cancellation issuer is an
intentional **B2 activation blocker**, not a reason to reject dormant B0. The authorizer
requires that third opaque proof at its type boundary and has been removed from production
composition, so the incomplete owner cannot be bypassed by a current lifecycle caller.

Reviewed working tree: the B0 product/test diff plus the prepared-successor authority and
owner files present on 2026-08-06. Controlling inputs were `10-owner-fact-design.md`,
`15-independent-acceptance.md`, `20-owner-synthesis.md`, `25-b0-security-race-audit.md`,
`30-independent-b0-review.md`, and the active EM4 binding/lifetime addendum.

## Closure of the previous RETURN findings

### 1. Exact successor correlation now reaches consume

`IssuedTransitionReceipt` retains the copied continuation correlation and exact successor
orchestrator (`in-memory-prompt-run-shadow-mode-binding-registry.ts:62-69`). `issue()`
copies and validates the correlation before evaluation, then seals both values into the
opaque receipt (`:397-449`). `consume()` reconstructs the full correlation from its input
and exact-compares original request, successor request, optional task, principal,
coordination, original orchestrator, and sub-agent before transfer (`:478-529`). It also
requires the successor orchestrator supplied by the cancellation owner (`:531-539`).

The focused negative test authorizes for one successor and rejects request, task,
principal, and coordination substitutions while leaving the valid consume usable. The
old `req-two` proof / `req-three` consume path is closed.

### 2. Observation and continuation share one derivation owner

Both `PromptRunShadowModeReadiness.observe()` and
`PromptRunShadowModeContinuationReadiness.deriveForContinuation()` call the same private
`deriveShadowMode()` operation (`prompt-run-shadow-mode-readiness.ts:86-103`, `:206-227`,
`:255-313`). That operation owns the exact synchronous order:

```text
Conversation purpose
  -> trusted selection
  -> workstream
  -> capability
  -> zero-grant workspace projection
  -> posture
  -> Runtime execution-profile derivation
```

Observation-specific recording and seed issuance remain in `observe()`. Continuation-
specific fresh-receipt issuance occurs only after the common derivation returns. Existing
observation unavailable and recorder-failure containment remains intact, and the complete
Gateway suite passes.

### 3. Prepared-successor provenance and generation are enforced

`PromptRunShadowModePreparedSuccessorOwner.prepare()` invokes the existing
`ContinuablePromptRequests.prepareContinuation()` and mints only inside its actual `ready`
branch; the missing branch returns no receipt
(`prompt-run-shadow-mode-prepared-successor.ts:16-44`). The bounded authority deep-copies
the prepared request/correlation, validates request/task/team/user agreement, creates a
new frozen process-local generation object, and makes the receipt one-shot
(`in-memory-prompt-run-shadow-mode-prepared-successor-authority.ts:17-50`, `:53-92`).

Continuation readiness no longer accepts raw request content, workspace path, or
correlation. Its only input is the prepared-successor receipt, which it claims before
running the owners (`prompt-run-shadow-mode-readiness.ts:206-250`). The same opaque
generation is retained in the fresh-derivation authority and is later required by the
run-cancellation claimant.

The owner test proves missing-original denial, ready-only mint, copied continuation
content, opaque generation, one-shot claim, and team/user principal mismatch rejection.

### 4. Runtime reason and checks fail closed

The authorizer input is exactly `{ derivation, reservation, cancellation }`; no caller can
provide lifecycle state, prior mode, reason, workspace, successful booleans, evidence,
budget, decision, or seed material
(`prompt-run-shadow-mode-transition-authorizer.ts:12-16`, `:87-108`).

The authorizer constructs the five checks only inside nested owner claims. It requires
Runtime to return direct allow, active state, the exact owner-derived reason, all five
successful checks, and no stop reason before it returns material to the registry
(`:34-83`). Registry validation still exact-checks the complete direct Runtime result and
seed coherence before mint.

Tests reject block, inactive, stop, explicit-reason substitution, a false cancellation
check, Runtime throw, and caller surplus fields. Reason-owner tests cover accepted trusted
selection, confident communication, task, loop, workflow-control fallback,
low-confidence fallback, and rejected deep-loop selection. No Gateway allow table was
introduced; Agent Runtime remains the sole transition policy evaluator.

## Dormancy and composition boundary

The prepared-successor authority exposes only its claimant in current composition; the
prepared-successor owner and issuer are not production providers. Continuation readiness
is constructible but has no production consumer. Reservation and transition-receipt
issuer facades are constructible but have no production consumer.

Most importantly, there is no production provider for
`PromptRunShadowModeTransitionAuthorizer`, no run-cancellation claimant/challenge issuer,
and no provider injects the transition-receipt issuer
(`prompt-run-shadow.providers.ts:150-299`; provider negative assertion at
`prompt-run-shadow.providers.test.ts:114-138`). Repository scans find no non-test call to
prepared-successor `prepare`, continuation `deriveForContinuation`, reservation
`challenge`, transition `authorize`, or binding `consume`.

No receipt, challenge, generation, seed, untrusted workspace root, transition fact, or
mode carrier was added to public inbound DTOs, package barrels, domain/read models,
events, traces, fixtures, Socket/CLI/RSC, or React.

## B2 blocker judgment

The concrete run-cancellation authority is deliberately absent. Its future claimant must
own a one-shot challenge issued only after successor orchestrator creation and must
synchronously pre/post-check the exact old orchestrator, required sub-agent, and successor
orchestrator against cancellation. It must exact-match the prepared generation and full
continuation correlation supplied by the authorizer contract.

This may remain absent for dormant B0 because:

1. `PromptRunShadowModeRunCancellationClaimant` is a mandatory authorizer constructor
   dependency;
2. `PromptRunShadowModeRunCancellationChallenge` is a mandatory authorization input;
3. the authorizer is not registered in composition;
4. no production issuer can create that challenge; and
5. no lifecycle call site invokes any B0 transition edge.

Accordingly B0 can pass, and the accepted sequence may move to separately reviewed B1.
B2, continuation transfer, authorizer composition, and any successful consume remain
`STOP` until the real run owner and its race tests receive independent acceptance.

## Verification

- focused B0 suite: **5 files / 79 tests PASS**;
- full Chat Gateway suite: **279 files / 910 tests PASS**;
- Chat Gateway typecheck: **PASS**;
- touched production-file Prettier check: **PASS**;
- `git diff --check`: **PASS**;
- production-consumer and public-carrier scans: **no disallowed matches**.

The earlier `25-b0-security-race-audit.md` and `30-independent-b0-review.md` remain valid
history for the pre-remediation shape. Their prepared provenance, correlation retention,
shared derivation, malformed reason/check, and typed cancellation-blocker findings are
closed by the current diff, subject to the explicit B2 stop above.

## Final verdict

`PASS-DORMANT-OWNER-FACTS`
