# EM4 P2-B2-B1 dormant exact-carrier foundation independent implementation review

## Decision

`RETURN-DORMANT-RESERVED-CARRIER-FOUNDATION`

Baseline: `ef0c9dd` (`PASS-B2B-PREFLIGHT-SYNTHESIS`).

The implementation satisfies the identity, one-shot, proof-continuity, dormancy, and file-boundary
requirements, but one boundedness defect remains in the new authority carrier. B2-B1 must not be
committed or used as the prerequisite for B2-B2 until `R100-01` is remediated and independently
re-reviewed.

No product source was changed by this review.

## Blocking finding

### R100-01 — the retained full-request snapshot has no byte/character bound

Severity: blocking for the B2-B1 bounded-authority contract.

The coordinator correctly bounds **record count** to `1..4096`, TTL to at most 60 seconds, tree
node count to 20,000, and depth to 64. Those limits do not bound the size of a live carrier record:

- `snapshotRequest()` serializes the entire snapshot and retains the resulting string in the live
  carrier record;
- `snapshotValue()` returns every string unchanged;
- the node budget increments once for a string regardless of whether it contains one character or
  hundreds of megabytes;
- no cumulative string/key/serialized-size budget is enforced before the record enters the strong
  `liveCarriers` map.

Therefore a request containing one very large `content`, history, context, attachment, workspace,
or reference string passes the 20,000-node/depth guards and creates an arbitrarily large retained
snapshot. Up to the configured carrier capacity can remain strongly reachable for the TTL. This
does not meet the controlling requirement that the full snapshot be bounded and private, and it
makes the implementation report's “capacity- and TTL-bounded” authority claim incomplete.

Required remediation:

1. Add a deterministic cumulative snapshot-size budget that accounts for string values and object
   keys before a live carrier is installed. The limit must be a validated finite/safe construction
   constant or bounded option, not caller-provided request authority.
2. On overflow, preserve the current fail-closed behavior: burn the exact reserved claim and return
   only an untracked suppression carrier. Do not fall back to `ordinary` and do not retain a partial
   snapshot.
3. Add focused tests for a single oversized string, cumulative many-string overflow, exact-limit
   success, post-overflow suppression/replay, and proof-carrier capacity isolation.
4. Update `99-b2b1-implementation-report.md` with the concrete size bound and rerun the focused,
   package, fitness, formatting, and diff gates.

Relevant implementation locations:

- coordinator record-capacity/TTL bounds: lines 90–123;
- retained snapshot creation: lines 412–417;
- node/depth-only budget and unchanged string retention: lines 437–448.

## Passed contract audit

### Exact command and request authority — PASS

- The lifetime owner locates the exact retained command by object identity before any value-based
  classification.
- A value-equal foreign command is denial-only and cannot consume the exact command claim.
- A matched exact command sets `continuationClaimAttempted` before connection, mutation, busy,
  expiry, or callback validation. Exact reconnect, mutation, replay, throw, thenable return, and
  re-entry are therefore burned and cannot retry.
- The coordinator requires the exact request object before deleting a carrier. A foreign request
  clone cannot burn the rightful carrier; exact reconnect, mutation, expiry, callback failure,
  thenable return, and re-entry do burn it.
- Frozen empty carrier and claim objects are only identity tokens backed by private owner maps.
  Reconstruction or serialization cannot recover authority.

### Denial-only tombstones — PASS

The exact-request `WeakSet` stores no receipt, correlation, reservation claim, snapshot, connection,
or expiry. Encountering a tombstone returns a newly untracked empty carrier that is absent from the
live map. It can suppress ordinary B1 binding for the exact request but cannot authorize a claim or
reconstruct evicted authority. Denial/replay churn does not consume live carrier capacity.

### Actual-ready and proof continuity — PASS

- `PromptRunShadowModePreparedSuccessorOwner` no longer owns `ContinuablePromptRequests`; the only
  non-test `prepareContinuation()` call remains in
  `ChatPromptWorkflowService.resumeWithContextEvidence()`.
- `issueFromReady()` accepts the already materialized submitted request and passes one frozen
  correlation object to the prepared issuer and returned private proof.
- Fresh readiness exact-validates every correlation field and optional task-key presence against
  the owner-held expected correlation before issuance.
- The fresh result is frozen `{ receipt, generation }`; its generation is the exact object supplied
  by the prepared claimant and sealed into fresh derivation material.

### Private failure containment — PASS

Issuer/claimant failures, malformed private values, time overflow, throw, Promise-like results,
and synchronous re-entry are caught and denied. A private reserved-path failure never produces an
ordinary disposition for an exact request already recorded as suppression-only.

### Dormancy and architecture boundary — PASS

The source diff from `ef0c9dd` contains only eight Gateway-private application files: four owners or
collaborators and four adjacent tests. There is no composition provider or production consumer for
the new coordinator. Source scans found:

- no second effective `prepareContinuation()` call;
- no production reservation activation added by this slice;
- no new cancellation challenge issue/evaluate path;
- no new transition-authorizer invocation;
- no new binding `consume()` or attempt transfer;
- no Agent Runtime, Conversation, React, Gateway domain/public inbound, transport, package export,
  root configuration, boundary-map, or governance-allowlist change.

The carrier, reservation claim, prepared receipt, correlation, and generation remain private
application types and are absent from public request, command, run, event, trace, reply, error,
read-model, inspection, fixture, and React surfaces in this diff.

## Verification performed

- Controlling synthesis `95` and final independent approval `98`: reviewed in full.
- Implementation report `99`: compared against the complete product diff.
- Focused cumulative suites: `4` files / `115` tests PASS.
- Chat Gateway typecheck: PASS.
- Central governance fitness and strict documentation/plugin contract checks: PASS.
- `git diff --check`: PASS.
- File-boundary and production-reachability source scans: PASS.

The passing gates do not exercise or disprove `R100-01`; the current focused suite covers count,
TTL, arithmetic overflow, and eviction but contains no retained-snapshot size-limit case.

## Re-review gate

After `R100-01` is fixed, an independent reviewer must verify both the new cumulative size limit and
all previously passing exact-identity, burn, replay, proof-continuity, dormancy, and boundary
properties. B2-B2 and B2-B3 remain stopped.
