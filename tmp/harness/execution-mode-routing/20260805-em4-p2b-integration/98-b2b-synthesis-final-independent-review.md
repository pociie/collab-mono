# EM4 P2-B2-B preflight synthesis final independent review

## Decision

`PASS-B2B-PREFLIGHT-SYNTHESIS`

The revised `95-b2b-preflight-synthesis.md` closes `R96-01` without weakening the hardened
transition-authorizer contract or exposing a public proof carrier. The three B2-B preflights now
compose into an executable, acyclic design, and the remediation cross-review in
`97-b2b-synthesis-remediation-review.md` independently reaches the same conclusion.

This decision authorizes **B2-B1 only**: the dormant exact-carrier foundation. It does not
authorize B2-B2, B2-B3, B2-C, any production transition authorization, or any public routing,
mode, workspace-policy, DTO, trace, inspection, or React change.

Baseline: `60982ef` (`PASS-DORMANT-RESERVATION-SEAM`).

No product source was changed by this review.

## R96-01 closure

The former circular dependency is removed by the revised private fresh-readiness result:

```text
frozen { derivation receipt, exact opaque generation }
  + coordinator-owned complete canonical correlation
  + exact persisted successor
  -> issue generation/correlation-bound cancellation challenge
  -> issue current reservation/revision challenge
  -> call the unchanged authorizer with all three opaque proofs
  -> derivation claimant reveals the same generation/correlation
  -> cancellation claimant exact-matches them
  -> immediate synchronous consume                                  [B2-C only]
```

The prepared owner constructs the complete immutable correlation from the exact lifetime claim and
actual ready request. The coordinator retains that exact owner-produced copy. Fresh readiness
accepts it only as an expected value, claims the prepared receipt once, exact-compares every field
and optional-field presence against the claimant material, issues the derivation receipt from that
material, and returns the receipt with the exact same opaque generation.

Consequently, the later B2-C cancellation issuer can bind the generation and correlation after
successor persistence and before authorizer invocation. The unchanged authorizer can then claim
the derivation receipt and verify the same pair. Generation no longer has to be discovered by the
authorizer before the challenge required to call that authorizer can be issued.

The pair and correlation remain submission-local, Gateway-private values. B2-B does not issue or
evaluate a cancellation challenge and does not construct or invoke the transition authorizer.

## Final seven-point audit

### 1. Single continuation-preparation ownership — PASS

`ChatPromptWorkflowService.resumeWithContextEvidence()` remains the sole effective owner of
`prepareContinuation(command)`. The exact ready object crosses the coordinator and submission
seams by identity. The prepared-successor owner is refactored to issue proof from that object and
cannot prepare a second continuation.

### 2. Bounded, identity-based carrier and replay suppression — PASS

Only the capacity- and TTL-bounded strong carrier map owns live transfer authority. Exact-request
weak entries are denial-only suppression/replay tombstones: they cannot reconstruct an evicted
carrier, expose proof material, or grant transition authority. Equal clones, reconstruction,
reconnect, mutation, expiry, eviction, re-entry, and replay fail closed.

### 3. All ordinary B1 binding edges are suppressed together — PASS

The reserved or suppression-only lane is selected synchronously before the first `await` and never
downgrades to the ordinary lane after later failure. It invokes `stageOpeningSeed()`,
`createCandidate()`, `attach()`, and candidate `discard()` zero times. The ordinary initial and
unreserved-continuation paths retain their current behavior.

### 4. Reservation and suppression activate atomically — PASS

B2-B1 and B2-B2 remain production-dormant. B2-B3 is the sole activation slice and must inject the
same coordinator singleton into negotiation reservation, actual-ready binding, and submission
claim/suppression. No mergeable or deployable reserve-only provider graph is permitted.

### 5. Cancellation authority remains dormant in B2-B — PASS

B2-B2 may define the bounded read-only cancellation authority and its capability-reduced facets,
but B2-B has no production `issue()` or `evaluate()` consumer. Exact three-run relationship and
cancellation checks, one-shot generation binding, pre/post callback validation, bounded lifetime,
and replay/re-entry protections remain required for that independently reviewed slice.

### 6. B2-C boundary is executable and still closed — PASS

The revised receipt/generation handoff provides the minimal private material that B2-C needs after
successor persistence. It does not activate the cancellation issuer, reservation challenge,
authorizer, binding `consume()`, attempt transfer, or registration rollback in B2-B. Those effects
must still be introduced together in a separately planned and reviewed B2-C critical section.

### 7. Ordered internal slice gates are safe — PASS

The approved sequence remains:

```text
B2-B1 dormant exact-carrier foundation
  -> PASS-DORMANT-RESERVED-CARRIER-FOUNDATION
B2-B2 dormant cancellation authority
  -> PASS-DORMANT-CANCELLATION-AUTHORITY
B2-B3 atomic reservation + all-edge suppression activation
  -> PASS-RESERVED-SUCCESSOR-AUTHORITY
B2-C separately reviewed authorization + consume + transfer activation
```

Each slice requires its own acceptance matrix and independent decision. Passing this synthesis
does not pre-approve any later slice.

## Implementation guardrails carried forward

- The fresh pair's generation must be exact-object-identical to the generation sealed into its
  derivation material.
- Fresh readiness must reject any expected canonical-correlation mismatch, including optional
  field presence, before returning the pair.
- B2-B must contain and drop the private pair without production cancellation issuance,
  authorization, consumption, or attempt transfer.
- Carrier, receipt, generation, correlation, challenge, reservation, handle, revision, expiry,
  seed, and cancellation facts must remain absent from public contracts and observable surfaces.
- Agent Runtime, Conversation, Gateway domain/public inbound surfaces, transports, React,
  route/mode/provider/model/tool/MCP/workspace-policy behavior, root references, boundary maps,
  and governance allowlists remain outside B2-B.
- Any required change outside the selected Gateway-private application/composition boundary
  returns the active slice to design review.

## Authorization

`R96-01` is closed. Replace the pending synthesis state with
`PASS-B2B-PREFLIGHT-SYNTHESIS` and proceed with B2-B1 only. B2-B1 completion still requires its
focused identity, boundedness, replay, dormancy, no-leakage, package, governance, formatting, and
independent-review gates before B2-B2 may begin.
