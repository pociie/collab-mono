# EM4 P2-B2-A dormant reservation seam independent final review

## Decision

`PASS-DORMANT-RESERVATION-SEAM`

The corrected B2-A implementation satisfies the complete controlling checklist in
`80-b2a-review-checklist.md`. It adds canonical correlation ownership and a bounded one-shot
reservation operation to the existing lifetime owner, and adds the exact post-command / pre-
settlement negotiation seam. Production composition still supplies no reservation collaborator,
so no production request can reach the new reserve operation.

This decision closes only the dormant B2-A checkpoint. It does **not** authorize production
reservation activation, reserved-successor candidate suppression, cancellation proof,
transition authorization, `consume()`, successor persistence, or attempt transfer. Those remain
behind the ordered B2-B and B2-C gates.

## Review basis and remediation closure

- documentation authorization revision: `6650c98`;
- cumulative product baseline: `a335a96` (`PASS-LIFETIME-HOOKS`);
- controlling acceptance and synthesis: `15`, `74`, `75`, `79`, and checklist `80`;
- negotiation first review `82`: `RETURN`, closed by `83` with
  `PASS-NEGOTIATION-SEAM`;
- lifetime-owner first review `84`: `RETURN`, closed by `86` with
  `PASS-RESERVATION-OWNER`.

The blocking R84-01 mutation race is closed. `reserveForContinuation()` now snapshots the
validated request/orchestrator/coordination/sub-agent correlation into one frozen primitive
object before lookup, attempt burn, and the registry call. The same snapshot drives the
authoritative reserve input and the locally installed reservation. A synchronous adapter can
mutate the retained command object but can no longer make authoritative and local correlation
facts diverge. Success-mutation and mutate-then-throw tests cover both outcomes.

The evidence omissions found in `82` and `84` are also closed by focused tests for non-context
paths, missing/mismatched runs, invalid connection identity, contained/unavailable parity,
settlement exception propagation, strict command/result shapes, owner-clock overflow and TTL,
candidate/reservation expiry, capacity eviction, re-entry, one-shot failure, and mutation.

## Exact implementation scope

The checkpoint and cumulative diffs contain exactly these five Gateway files:

- `application/use-cases/chat-prompt/prompt-run/lifetime/prompt-run-shadow-mode-binding-lifetime-owner.ts`;
- its adjacent test;
- `application/use-cases/negotiation/resolution/negotiation-resolution-workflow.service.ts`;
- its adjacent test;
- `composition/prompt-run-shadow.providers.test.ts`.

The two production files are exactly the B2-A allowlist. No production composition provider,
settlement helper, registry port/adapter, run registry/store, central terminal, cancellation
workflow, public DTO/port, inbound adapter, status/read model, transport, package export, React,
Agent Runtime, Conversation, root configuration, boundary map, or governance allowlist changed.

## Lifetime-owner checklist

### Canonical correlation and private input

- Candidate creation exact-validates request ref, optional task ref, and claimed principal.
- The principal is copied and frozen once; later caller mutation cannot change connection,
  team, or user facts.
- The same immutable correlation object moves from the local candidate to the attached record.
- Reservation input is exactly `{ command, connectionId }`. Task, team, user, handle, revision,
  reservation id, and expiry remain owner-held.
- Command kind/status/evidence, exact object shape, request and old orchestrator, stable
  coordination/sub-agent refs, loaded-context source, and current connection correlation are
  validated before the rightful attempt is burned.
- No request-ref lookup, reconstructed task/principal authority, public carrier, or second
  handle/revision/correlation map was added.

### Revision, expiry, allocation, and terminal

- Reserve uses the current attached or retained revision only.
- Expiry is derived from the owner clock with the fixed 300,000 ms TTL; unsafe overflow and
  non-future results are contained and the caller cannot select a horizon.
- Success exact-validates `reserved_for_continuation`, the next revision, nonblank reservation
  id, and exact returned expiry.
- The existing attached object receives the new revision and reservation expiry before the old
  terminal path runs. Candidate expiry is not reused.
- The handle, old-orchestrator mapping, and allocation entry remain in place; reserve does not
  delete, reinsert, or reorder them.
- Old terminal delivery on the updated revision preserves a live reservation. Candidate expiry,
  reservation expiry, and capacity eviction remove the exact local ownership lazily and remain
  bounded without timers, event buses, filesystem state, or network cleanup.

### One-shot and failure containment

- A validated exact owner marks `reservationAttempted` immediately before registry invocation.
- Duplicate and re-entrant attempts have one registry winner.
- Reject, throw, malformed result, and mutate-then-throw clear the busy guard but never restore
  reserve eligibility or install a claimable local reservation.
- Failed reserve preserves ordinary terminal ownership; successful reserve preserves reservation
  ownership.
- Private outcomes use only contained/unavailable vocabulary and do not enter public errors,
  logs, traces, events, replies, commands, or results.

## Negotiation seam checklist

The seam order is exact:

```text
CoordinationResolution.concludeForExecution()
  -> validate complete request_context command against current session and loaded runs
  -> optional private reserve({ same command object, connectionId: client.id })
  -> settleCoordinationResolution(ctx, same conclusion)
```

- The hook is after complete command materialization and before the first settlement/old-terminal
  mutation; `coordination-resolution-settlement.ts` remains unchanged.
- It passes the exact command object without cloning or adding fields and passes current
  server-observed `client.id` without treating it as policy authority.
- Session request/orchestrator/coordination, loaded old-orchestrator request, selected primary
  sub-agent identity, parent relation, session membership, and loaded-context source are exact-
  matched.
- No-command, every non-context action, missing old/primary run, mismatched request/parent, and
  invalid current connection invoke no private reserve.
- Only the private call is caught. Its throw, contained, or unavailable outcome does not alter
  settlement result, command, patches, traces, reply, or public payload. Existing settlement
  exceptions still propagate unchanged.
- No reservation handle/id/revision/expiry/principal/seed/receipt was inserted into the existing
  command, conclusion, run output, trace, reply, event, error, or result.

## Mandatory production dormancy

Production remains fully dormant:

- `COORDINATION_PROVIDERS` still injects only `CHAT_PROMPT_CLIENT_PUBLISHER` into
  `NegotiationResolutionWorkflowService`; the factory inject list and arity are both one.
- No lifetime owner, registry, reservation challenge, transition receipt, continuation readiness,
  transition authorizer, or cancellation authority is supplied to that factory.
- No production provider supplies `PromptRunShadowModeTransitionAuthorizer`.
- Reservation-challenge, transition-receipt, and continuation-readiness providers have no
  production consumer.
- The binding registry's sole shadow-provider consumer remains the existing singleton
  `PromptRunShadowModeBindingLifetimeOwner`.
- No production provider can reach `reserveForContinuation()`; the only new negotiation call is
  behind the absent optional collaborator.
- No binding `consume()` or transition `authorize()` production call and no run-cancellation
  challenge provider were added.

Therefore B2-A cannot create the forbidden active-reservation / absent-candidate-suppression
deployment graph. B2-B must introduce the exact carrier, reserved-successor recognition,
ordinary-candidate suppression, and production reservation wiring atomically.

## Source and boundary scans

- `git diff --exit-code 6650c98` over Agent Runtime, Conversation, Gateway domain, inbound
  adapters/ports, RSC composition, React, and the boundary map: exit `0`.
- Checkpoint and cumulative name scans both report only the five allowed Gateway files above.
- Production lifecycle scan reports only:
  - the dormant optional negotiation `.reserve(...)` call;
  - the lifetime-owner `reserveForContinuation()` definition;
  - the owner's existing registry `.reserve(...)` boundary.
- Production binding `consume()` and transition `authorize()` calls: none.
- Production transition-authorizer or run-cancellation-challenge composition: none.
- Added private binding/reservation vocabulary in excluded public/neighboring-module paths: none.
- Manual review found no private material in serialized errors, logs, events, traces, replies, or
  public results.

## Validation

- B2-A integrated focused suites: `3` files / `67` tests PASS.
- Lifetime owner focused suite: `1` file / `40` tests PASS.
- Owner + registry + terminal integration: `3` files / `80` tests PASS.
- Negotiation + composition dormancy review: `2` files / `27` tests PASS.
- Full Chat Gateway suite: `281` files / `995` tests PASS.
- Chat Gateway typecheck: PASS.
- Chat Gateway lint: PASS.
- Chat Gateway build: PASS.
- Touched-file Prettier check: PASS.
- `git diff --check`: PASS.
- `node governance/governance-fitness.mjs`: PASS. The first sandboxed attempt could not write
  Python bytecode to the host cache; the required escalated rerun completed successfully.

## Handoff

B2-A may now hand off to B2-B under `PASS-DORMANT-RESERVATION-SEAM`. The production graph must
remain dormant until B2-B passes its own exact reserved-successor authority and candidate-
suppression review. This decision must not be interpreted as permission to compose reserve alone
or to begin B2-C authorization/consume work.
