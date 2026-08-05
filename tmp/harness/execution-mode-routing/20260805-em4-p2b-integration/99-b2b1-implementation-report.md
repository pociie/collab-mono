# EM4 P2-B2-B1 dormant exact-carrier foundation implementation report

## Status

`PASS-DORMANT-RESERVED-CARRIER-FOUNDATION`

Baseline: `ef0c9dd` (`PASS-B2B-PREFLIGHT-SYNTHESIS`).

This checkpoint implements only the dormant B2-B1 exact-carrier foundation. It does not add a
production coordinator provider or consumer, activate the B2-A reservation collaborator, issue a
run-cancellation challenge, construct/invoke the transition authorizer, call binding `consume()`,
or transfer an attempt capability.

## Implemented ownership

### Exact lifetime reservation claim

`PromptRunShadowModeBindingLifetimeOwner` now owns a synchronous
`claimReservedContinuation()` operation.

- It scans the existing bounded attached ownership map for the exact command object; there is no
  secondary reservation map or registry.
- It distinguishes ordinary unreserved work from reserved denial and reserved claim.
- An equal foreign clone is denied without consuming the rightful exact claim.
- An exact command attempt is burned before later validation/callback work; reconnect, mutation,
  busy ownership, expiry, replay, callback throw, thenable return, and re-entry cannot retry.
- Its callback receives only a frozen opaque claim, copied canonical principal, request/task refs,
  and reservation expiry. Handle, revision, reservation id, seed, lease, and registry state remain
  owner-private.

### Actual-ready prepared and fresh proofs

`PromptRunShadowModePreparedSuccessorOwner` no longer owns
`ContinuablePromptRequests` and cannot call `prepareContinuation()`.

- `issueFromReady()` accepts the already materialized exact `SubmittedPromptRequest`.
- It validates command, request/task optionality, team/user ownership, content/workspace material,
  and owner-supplied claimed principal.
- It returns a frozen private `{ receipt, correlation }`; the returned correlation is the same
  object supplied to the existing prepared issuer.
- Issuer failure remains contained as `undefined`.

`PromptRunShadowModeContinuationReadiness.deriveForContinuation()` now accepts the expected
owner-produced correlation.

- It claims the prepared proof once.
- It exact-validates all correlation keys and optional task-key presence before derivation.
- It issues the fresh receipt using the claimed material and returns only frozen
  `{ receipt, generation }`.
- Deep-loop rejection, mismatch, claimant/issuer failure, or malformed private material remains
  contained as `undefined`.

### Bounded continuation transfer coordinator

The new application-private `PromptRunShadowModeContinuationTransferCoordinator` composes only
the private lifetime-claim and prepared-ready roles.

- `prepareReady()` produces either the ordinary lane or a frozen empty reserved carrier.
- Only the capacity- and TTL-bounded strong carrier map owns live transfer authority.
- Capacity defaults to 256 and is limited to safe integers `1..4096`; carrier TTL is at most 60
  seconds and never later than owner expiry.
- The map is swept lazily and evicts its oldest live authority carrier first.
- Exact request identity, current connection, full immutable effective-request snapshot, proof,
  and expiry must all match for one successful claim.
- Foreign request identity does not burn the rightful carrier. An exact request reconnect,
  mutation, expiry, replay, callback throw, thenable, or re-entry burns/denies it.
- The weak request tombstone grants no proof and exists only to prevent an exact reserved request
  replay from falling into an ordinary lane.
- Reserved denial, issuer failure, replay, malformed private input, and TTL overflow return an
  untracked suppression-only carrier, so denial churn cannot evict valid authority carriers.

The request snapshot is not a lookup key or recovery mechanism. It is retained only inside the
bounded short-lived carrier record after exact request identity has already matched and covers all
effective fields that could change downstream execution. After independent review `100` returned
`R100-01`, the snapshot now also has explicit cumulative bounds: 20,000 nodes, depth 64, 262,144
string/key code units, and 2,097,152 serialized code units. Any overflow returns an untracked
suppression-only carrier and cannot consume or evict live authority capacity. Arrays are rejected
against the remaining node budget before own-key enumeration and are validated with canonical
indices without materializing an index-range `Set`, so a large sparse length cannot bypass the
allocation bound.

## Changed production files

- `application/use-cases/chat-prompt/prompt-run/lifetime/`
  `prompt-run-shadow-mode-binding-lifetime-owner.ts`
- `application/use-cases/chat-prompt/prompt-run/context/`
  `prompt-run-shadow-mode-prepared-successor.ts`
- `application/use-cases/chat-prompt/prompt-run/context/`
  `prompt-run-shadow-mode-continuation-transfer-coordinator.ts`
- `application/use-cases/chat-prompt/prompt-run/readiness/`
  `prompt-run-shadow-mode-readiness.ts`

Each file has an adjacent focused test. No other production file changed.

## Dormancy and boundary evidence

- No composition token/provider/factory consumes the new coordinator.
- `ChatPromptWorkflowService` and submission workflows remain unchanged.
- Production negotiation still receives no reservation collaborator.
- There is no new production cancellation challenge issuer/consumer.
- There is no production transition authorizer construction or `authorize()` call.
- There is no new binding `consume()` or attempt-transfer call.
- Agent Runtime, Conversation, Gateway domain/public inbound surfaces, transports, React,
  fixtures, package exports, root configuration, and boundary maps are unchanged.

## Validation evidence

- Focused cumulative suites: `4` files / `119` tests PASS.
- Full Chat Gateway suite: `282` files / `1,041` tests PASS.
- Chat Gateway typecheck: PASS.
- Chat Gateway lint: PASS.
- Chat Gateway build: PASS.
- Touched-file Prettier check: PASS.
- Central governance fitness: PASS.
- `git diff --check`: PASS.

The package-wide Prettier check remains non-green because the baseline reports 1,726 unrelated
pre-existing files. All eight B2-B1 files pass an explicit touched-file Prettier check.

## Review gate

Independent review `100` returned the unbounded snapshot-size defect, and final review `101`
accepted the bounded remediation with `PASS-DORMANT-RESERVED-CARRIER-FOUNDATION`. B2-B1 is
complete. B2-B2 may begin; B2-B3 and B2-C remain unauthorized by this implementation.
