# EM4 P2-B2-A lifetime owner final review

## Decision

`PASS-RESERVATION-OWNER`

The corrected lifetime-owner slice satisfies the owner portion of checklist 80. This decision is
limited to canonical lifetime ownership and dormant reservation state. It does not independently
authorize B2-B activation, consume, transition authorization, cancellation proof, successor
candidate suppression, or attempt transfer.

## Resolution of R84-01

`reserveForContinuation()` now validates the exact command and immediately creates one frozen
primitive `ContinuationCommandCorrelation` snapshot before lookup, attempt burn, or the registry
call. The same snapshot supplies:

- the attached-binding lookup and request comparison;
- the authoritative registry `coordinationId`, `orchestratorRunId`, and `subAgentRunId` input;
- the local reservation correlation installed after a strict successful result.

The exact command object is retained only as process-local identity alongside the immutable
snapshot. A synchronous adapter mutation can no longer make the registry and local reservation
record different correlation values. Focused tests prove both mutate-then-success and
mutate-then-throw behavior.

## Checklist result

- Canonical request, optional task, and claimed principal are validated and copied once at
  candidate creation. The copied principal is frozen and remains stable after caller mutation.
- The same immutable correlation object moves from candidate to the existing attached record; no
  lookup reconstruction, second handle/revision owner, or additional correlation map was added.
- Reservation caller input remains exactly `{ command, connectionId }`; task, team, user, handle,
  revision, reservation id, and expiry remain owner-held.
- Exact command shape, context source correlation, request/orchestrator ownership, stable
  coordination/sub-agent refs, and copied connection identity are checked before an attempt is
  burned.
- The current attached/retained revision is used. Expiry is owner-clock-derived with a fixed
  300,000 ms TTL and safe-integer/future checks.
- A successful result is strictly checked for exact shape, `reserved_for_continuation`, next
  revision, nonblank reservation id, and exact expiry. Revision and reservation expiry replace the
  candidate values on the same attached object before terminal delivery.
- Reserve does not delete/reinsert the allocation or change creation order. Updated-revision
  terminal preserves a live reservation; candidate and reservation expiry remain lazy and bounded.
- `reservationAttempted` is set immediately before registry invocation and is never reset.
  Duplicate and re-entrant calls have one registry winner; reject, throw, malformed, and
  mutate-then-throw paths install no local claimable reservation.
- Missing, expired, and capacity-evicted ownership is unavailable without invoking reserve.
- The result remains the private strict `LifetimeResult<undefined>` vocabulary. No reservation id,
  handle, revision, expiry, principal, seed, receipt, or failure was added to a public reply, event,
  trace, DTO, read model, package export, or neighboring module.

## Validation evidence

- Owner + registry + terminal integration:
  3 files passed, 80 tests passed.
- Lifetime-owner focused suite:
  1 file passed, 40 tests passed.
- Chat Gateway typecheck: passed.
- Prettier check for the owner source and test: passed.
- `git diff --check` for the owner source and test: passed.
- Source-negative scan: only the expected optional negotiation seam call and lifetime-owner internal
  registry `reserve()` call were found; no production `consume()`/`authorize()` call or production
  reserve collaborator wiring was found.
- Cumulative diff against `a335a96`: product changes remain confined to the two allowed B2-A
  production files and their focused/composition tests. Excluded public and neighboring-module
  paths have no diff.

## Handoff boundary

The reservation owner is approved for the dormant B2-A seam review. Production reservation must
remain unreachable until the full dormant-seam decision passes and B2-B atomically introduces the
exact reserved-successor candidate-suppression and transfer path.
