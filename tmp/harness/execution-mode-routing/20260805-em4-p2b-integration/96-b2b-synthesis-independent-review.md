# EM4 P2-B2-B preflight synthesis independent review

## Decision

`RETURN-B2B-PREFLIGHT-SYNTHESIS`

The synthesis correctly resolves continuation-preparation ownership, combines a numerically
bounded live carrier with denial-only weak suppression tombstones, suppresses all three ordinary
B1 binding edges, preserves atomic reserve/suppression activation, and keeps the cancellation
authority, transition authorizer, and `consume()` production-dormant in B2-B.

It cannot yet receive `PASS-B2B-PREFLIGHT-SYNTHESIS`, however, because its latest fresh-derivation
boundary creates a circular dependency that makes the accepted generation-bound cancellation
challenge impossible to issue before the existing authorizer call. This is a design-level blocker
for the B2-C handoff, not a test wording issue.

No product source was changed by this review.

## Inputs reviewed

- baseline `60982ef` (`PASS-DORMANT-RESERVATION-SEAM`);
- carrier preflight `90` (`PASS-B2B-CARRIER-DESIGN`);
- candidate-suppression preflight `92` (`PASS-B2B-SUPPRESSION-DESIGN`);
- cancellation-authority preflight `94` (`PASS-B2B-CANCELLATION-DESIGN`);
- accepted B2 synthesis `75` and independent acceptance `79`;
- current synthesis `95`.

The executable contracts were also checked directly:

- `ChatPromptWorkflowService.resumeWithContextEvidence()` owns the effective
  `prepareContinuation(command)` call and passes its ready request by reference;
- the dormant `PromptRunShadowModeTransitionAuthorizer.authorize()` requires derivation,
  reservation, and cancellation challenges as inputs before it claims the fresh derivation;
- only inside that derivation claim does the authorizer obtain the exact generation and complete
  correlation used as the expected cancellation material.

## Blocking finding

### R96-01 — generation hidden behind the claimant makes cancellation issuance circular

The current synthesis states that fresh derivation leaves only the opaque derivation receipt on the
live path and keeps both generation and correlation behind the existing claimant (`95`, fresh
derivation section).

That cannot compose with the accepted cancellation design:

1. `PromptRunShadowModeRunCancellationAuthority.issue()` must bind the exact prepared-successor
   generation, complete correlation, and exact persisted successor.
2. The required critical order issues this cancellation challenge after successor persistence and
   before calling the transition authorizer.
3. The existing authorizer input already requires the opaque cancellation challenge:

   ```text
   authorize({ derivation, reservation, cancellation })
   ```

4. The authorizer does not claim `derivation` until after `authorize()` begins. Only then does it
   obtain `material.generation` and `material.correlation` for
   `cancellationClaimant.evaluate(...)`.

Therefore, if generation is available only behind that claimant, the coordinator cannot issue the
generation-bound cancellation challenge needed to call the authorizer that would reveal the
generation. The dependency is circular:

```text
need generation to issue cancellation challenge
  -> need cancellation challenge to call authorize
  -> authorize claims derivation to reveal generation
  -> too late to issue its input challenge
```

Issuing a cancellation challenge without generation and binding it only later is not an acceptable
shortcut. It would weaken the one-generation/one-run-set proof selected in `94` and the accepted
mix-and-match protection in `75/79`.

## Required correction

Use the already accepted narrow result from `72/75`: fresh continuation readiness must return one
private, frozen pair containing:

- the opaque `PromptRunShadowModeFreshDerivationReceipt`; and
- the exact matching opaque `PromptRunShadowModePreparedSuccessorGeneration`.

The coordinator already owns the complete copied continuation correlation from the exact
command/ready carrier. It need not expose a second raw correlation result from fresh readiness.
Before accepting the pair, the fresh owner must ensure that the returned generation is the same
generation sealed into the issued derivation material and that its internal correlation matches
the carrier's canonical correlation.

The corrected private sequence is:

```text
claim exact reserved submission lane
  -> fresh readiness claims prepared receipt
  -> issue derivation receipt from material generation/correlation
  -> return private { derivationReceipt, generation }
  -> keep pair plus coordinator-owned canonical correlation locally
  -> route collaboration/preparation persists exact successor
  -> cancellationAuthority.issue({ generation, correlation, persistedSuccessor })
  -> issue current reservation challenge
  -> authorizer.authorize({ derivationReceipt, reservation, cancellation })
  -> authorizer claimant exact-matches the same generation/correlation
```

This does not leak seed, mode, policy, workspace, reason, evidence, checks, budget, cancellation
boolean, or successor run id. The generation remains an opaque process-local identity and must not
enter a public request, command, run, event, trace, result, log, read model, fixture, or React
value.

The preferred correction is confined to the private continuation-readiness/coordinator result and
tests. Redesigning the authorizer to accept a cancellation issuer or persisted-run proof instead
would change the already hardened B0 contract and requires a new security preflight rather than an
incidental synthesis edit.

Add mandatory tests that prove:

- the fresh result's generation is exact-object-identical to the generation sealed in the fresh
  claimant material;
- prepared/fresh generation mismatch cannot issue a usable cancellation challenge;
- the coordinator passes the same generation and its already-copied full correlation to the
  cancellation issuer after exact successor persistence;
- B2-B drops/contains this private pair without issuing a production cancellation challenge;
- B2-C can later supply the challenge before authorizer invocation and the claimant observes the
  same generation/correlation;
- no raw derivation material or private identity crosses a forbidden surface.

## Requested seven-point audit

### 1. `prepareContinuation()` single ownership — PASS

`95` explicitly resolves the conflict between `90` and `92` in favor of the executable owner:

- `ChatPromptWorkflowService.resumeWithContextEvidence()` calls
  `ContinuablePromptRequests.prepareContinuation(command)` exactly once;
- the exact ready object is passed to the coordinator and then to ordinary or reserved
  submission;
- `PromptRunShadowModePreparedSuccessorOwner` stops owning `ContinuablePromptRequests` and only
  validates/mints from that exact ready object;
- missing-original behavior remains unchanged and performs no carrier work.

This is the correct resolution. The wording in `92` that made the prepared-successor owner the
continuation-preparation owner is superseded explicitly and safely.

### 2. Weak suppression tombstone and bounded carrier — PASS

The synthesis gives only live transfer authority to the capacity/TTL-bounded strong carrier map.
The exact-request `WeakMap`/`WeakSet` is a denial-only suppression/replay tombstone:

- it cannot grant transition authority or reconstruct an evicted carrier;
- it does not retain the request strongly;
- it survives only while that exact request is reachable elsewhere;
- its survival after carrier eviction prevents the same object from falling into ordinary B1;
- carrier eviction/expiry still destroys all reusable proof.

This reconciles `90`'s requirement that the weak index not bypass bounded transfer authority with
`92`'s requirement that replay remain suppressed. Implementation review must return if the weak
entry can yield a claim, receipt, generation, canonical facts, or value-based lookup.

### 3. Opening seed, candidate creation, and attachment suppression — PASS

Lane selection is synchronous before the first `await`. The reserved and suppression-only lanes:

- use the same effective opening dependencies with the no-op seed stager;
- never call `stageOpeningSeed()`;
- skip `createCandidate()` unconditionally;
- therefore have no candidate to `attach()` or `discard()` after persistence.

The lane is not downgraded to ordinary after expiry, eviction, reconnect, mutation, issuer/claimant
failure, fresh-derivation failure, route failure, or cleanup failure. Effective execution may
continue unbound, but it cannot create a competing B1 binding.

### 4. Atomic reserve/suppression composition — PASS

B2-B1 and B2-B2 remain dormant. B2-B3 performs one provider-graph activation that injects the
same coordinator singleton into:

- negotiation reservation;
- actual-ready binding;
- submission claim/suppression and reserved opening selection.

The synthesis forbids a mergeable/deployable intermediate graph with reachable reserve but absent
seed/candidate suppression and requires static factory identity checks. There is no independently
enabled reserve-only flag or alias.

### 5. B2-B cancellation authority production dormancy — PASS

B2-B2 may define one singleton authority and capability-reduced issuer/claimant facets, but no
production consumer may call either facet. B2-B3 also explicitly requires zero production
cancellation `issue()`/`evaluate()` calls.

The authority does not mutate run store, registry, cancellation workflow, cancellation sessions,
or domain records. It remains a tested dormant proof owner until B2-C.

### 6. B2-C boundary — RETURN due to R96-01

The synthesis correctly keeps transition authorizer construction/invocation, reservation
challenge consumption, binding `consume()`, attempt transfer, and registration rollback out of
B2-B. It also correctly reserves their atomic activation for B2-C.

But the current fresh-result wording does not provide the opaque generation needed to issue the
cancellation challenge before entering that B2-C authorizer. The boundary is therefore
non-executable until the required correction above is applied.

### 7. Internal slice order — PASS except for the blocked handoff

The selected order is safe:

```text
B2-B1 dormant carrier foundation
  -> independent PASS-DORMANT-RESERVED-CARRIER-FOUNDATION
B2-B2 dormant cancellation authority
  -> independent PASS-DORMANT-CANCELLATION-AUTHORITY
B2-B3 atomic reserve + all-three-edge suppression activation
  -> independent PASS-RESERVED-SUCCESSOR-AUTHORITY
B2-C authorizer + immediate consume + transfer
```

B2-B1 has no production reservation consumer, B2-B2 has no proof consumer, and B2-B3 is the only
activation slice. This prevents unsafe intermediate production graphs. The ordering becomes fully
executable once the fresh receipt/generation handoff is corrected before B2-B1 implementation.

## Additional non-blocking confirmations

- The same coordinator instance owns reservation reachability and successor suppression.
- A reserved-denied or proof-issuer failure still creates suppression-only identity before later
  fallible work.
- Fresh derivation remains after opening and before route collaboration/preparation.
- The ordinary lane retains existing stage/create/attach/discard behavior and public effects.
- No public DTO/command/request field, public success boolean, value-based recovery map, timer,
  queue, filesystem/network carrier, second Runtime session, or local attempt epoch is introduced.
- Agent Runtime, Conversation, Gateway domain, inbound/public transports, status/inspection,
  React, root configuration, boundary maps, and governance allowlists remain excluded.

## Re-review gate

Revise `95` to expose the exact opaque generation alongside the derivation receipt in the private
fresh result, retain full correlation in the coordinator, and add the explicit persisted-
successor-to-challenge-to-authorizer sequence and tests described in R96-01. Do not implement
B2-B1 until a repeated independent review replaces this decision with
`PASS-B2B-PREFLIGHT-SYNTHESIS`.
