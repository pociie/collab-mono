# EM4 P2-B2-B1 dormant exact-carrier foundation final independent review

## Decision

`PASS-DORMANT-RESERVED-CARRIER-FOUNDATION`

Baseline: `ef0c9dd` (`PASS-B2B-PREFLIGHT-SYNTHESIS`).

The remediation closes `R100-01`. The B2-B1 implementation now satisfies the controlling
identity, one-shot, boundedness, proof-continuity, private containment, dormancy, and architecture
boundary requirements. This decision completes B2-B1 and authorizes planning and implementation of
B2-B2 only. It does not authorize B2-B3, B2-C, production reservation/suppression activation,
cancellation challenge use, transition authorization, binding consumption, attempt transfer, or
any public routing/UI change.

No product source was changed by this review.

## R100-01 closure

The live request snapshot now has four cumulative bounds enforced before a carrier record is
installed:

- 20,000 snapshot nodes;
- depth 64;
- 262,144 code units across all string values and object keys;
- 2,097,152 serialized code units.

An oversized value throws inside the lifetime owner's already one-shot acceptance callback. The
coordinator receives no valid snapshot, returns only an untracked reserved suppression carrier,
and cannot insert into or evict from `liveCarriers`. The exact request tombstone was already
recorded, so retry remains suppression-only and never falls back to the ordinary B1 lane.

The array branch now checks length against the remaining node budget before iteration. It validates
only actual own keys as canonical indices instead of materializing the full numeric index range,
preventing a large sparse array length from causing an unbounded pre-budget map/spread allocation.

Focused tests establish:

- single-string overflow is denied;
- overflow does not evict a rightful carrier at capacity one;
- overflow replay remains denied through the tombstone;
- a snapshot at the exact cumulative text boundary succeeds;
- cumulative many-string overflow is denied.

The retained authority is therefore bounded by record count, record size, and lifetime. The
snapshot remains an exact-request mutation witness only; it is neither a lookup key nor an
authority-recovery mechanism.

## Final contract audit

### Exact command/request ownership — PASS

- Lifetime reservation claim requires the exact stored command object and unchanged full command
  snapshot.
- A foreign value-equal command cannot burn the rightful exact claim.
- A matched command is burned before reconnect, mutation, busy, expiry, callback, thenable, or
  re-entry validation.
- Submission claim requires the exact request and carrier identities. A foreign request cannot
  burn the rightful carrier; exact reconnect, mutation, expiry, replay, throw, thenable, and
  re-entry do burn it.

### Carrier, TTL, eviction, and tombstones — PASS

- Capacity is validated within `1..4096`; TTL is positive and no greater than 60 seconds.
- Carrier expiry is no later than both local TTL and owner reservation expiry, with arithmetic
  overflow contained.
- Oldest live authority eviction is deterministic.
- Denial-only `WeakSet` tombstones contain no proof, correlation, connection, expiry, or snapshot
  and cannot mint, recover, or claim authority.
- Denial/replay/oversize churn never occupies live carrier capacity.

### Actual-ready ownership and proof continuity — PASS

- The prepared-successor owner no longer owns `ContinuablePromptRequests` and cannot perform a
  second continuation preparation.
- The only non-test `prepareContinuation()` call remains in the effective continuation workflow.
- `issueFromReady()` receives the already materialized request, and the exact same frozen
  correlation object reaches both the issuer material and returned proof.
- Fresh readiness exact-compares all correlation fields and optional-key presence before issuance.
- Its frozen pair contains the receipt and the exact generation object sealed into fresh material.

### Callback and private failure safety — PASS

Exact claim attempts are one-shot across callback throw, Promise-like return, and synchronous
re-entry. Malformed inputs, issuer/claimant failures, clock/expiry overflow, snapshot overflow, and
proof mismatch remain contained. Once a reserved request selects suppression, no private failure
can convert it to the ordinary lane.

### Dormancy and boundary — PASS

The implementation changes exactly eight Gateway-private application files: four owner/collaborator
files and their adjacent tests. There is no production provider or consumer for the coordinator,
and production negotiation still has no reservation collaborator.

No new production path reaches cancellation challenge issue/evaluate, transition `authorize()`,
binding `consume()`, or attempt transfer. Agent Runtime, Conversation, Gateway domain/public inbound
surfaces, transports, React, fixtures, package exports, root references, boundary maps, governance
allowlists, routing, modes, provider/model/tool/MCP selection, and workspace policy are unchanged.

Opaque carrier, claim, receipt, generation, correlation, reservation, handle, revision, expiry, and
snapshot material remain absent from public requests, commands, runs, events, traces, replies,
errors, logs, read models, inspection, fixtures, and React data.

## Verification

- Controlling synthesis `95` and final independent approval `98`: reviewed in full.
- Initial independent review `100`: every return condition re-audited.
- Updated implementation report `99`: matched against the complete diff.
- Focused cumulative suites: `4` files / `119` tests PASS.
- Full Chat Gateway suite: `282` files / `1,041` tests PASS.
- Chat Gateway typecheck: PASS.
- Chat Gateway lint: PASS.
- Chat Gateway build: PASS.
- Central governance fitness and strict documentation/plugin checks: PASS.
- Touched-file Prettier: PASS.
- `git diff --check`: PASS.
- Eight-file boundary and production-reachability source scans: PASS.

## Authorization boundary

B2-B1 is complete with `PASS-DORMANT-RESERVED-CARRIER-FOUNDATION`. B2-B2 may now implement only
the separately specified dormant exact cancellation authority and must obtain
`PASS-DORMANT-CANCELLATION-AUTHORITY`. B2-B3 and B2-C remain stopped behind their independent gates.
