# EM4 P2-B2-A lifetime owner independent review

## Decision

`RETURN`

The owner-only B2-A slice is not ready for `PASS-RESERVATION-OWNER`. Canonical
request/task/principal copying, one-shot reservation, strict result validation, revision/expiry
replacement, retained revision use, terminal preservation, and bounded allocation ownership are
present. No public DTO, domain, neighboring module, package export, production provider, consume,
authorize, or cancellation-proof change was found in the reviewed diff.

## Blocking finding

### R84-01 — command correlation can change during the authoritative reserve call

`reserveForContinuation()` validates the caller-owned command and then reads its coordination and
run fields directly while constructing the registry input. After `registry.reserve()` returns, it
reads `command.coordinationId` and `command.subAgentRunId` again when installing the local
reservation (`prompt-run-shadow-mode-binding-lifetime-owner.ts:365-438`). The exact command object
is intentionally retained, but it is not frozen and its validated correlation values are not
snapshotted before the registry call.

A synchronous adapter/re-entrant collaborator holding the same command reference can therefore
mutate the command during `registry.reserve()`: the authoritative registry can reserve the
pre-mutation coordination/sub-agent values while the lifetime owner records the post-mutation
values and still returns `completed`. This violates the mutation-resistance and exact-correlation
requirements and creates inconsistent material for the later B2-B exact-command claim.

Required correction:

- snapshot the already validated command correlation into immutable local primitives before
  setting `reservationAttempted` and before invoking the registry;
- use those same values for both the registry input and the installed reservation;
- retain exact object identity separately, then require later claims to match the immutable
  snapshot as well as the object identity;
- add a focused adapter-callback mutation test proving that mutation cannot install divergent
  local reservation facts.

## Mandatory coverage gaps

The focused suite passes, but it does not cover all lifetime-owner cases required by checklist 80.
The added tests cover principal copying, optional task presence/absence, retained revision,
candidate-to-reservation expiry replacement, request/connection mismatch with rightful retry,
one-shot rejection, malformed results, re-entry, and capacity order. The following mandatory cases
remain unproved:

- full command-shape and old-orchestrator mismatch with rightful retry;
- owner-clock overflow/non-future behavior and the exact fixed TTL boundary;
- expiry before reserve and reservation expiry before terminal;
- reserve against a specifically missing/evicted binding;
- mutate-then-throw adapter behavior and absence of a local claimable reservation;
- strict-result rejection for extra/accessor keys and unsafe revision/expiry variants;
- caller mutation of the successful command after reservation with a later exact-identity and
  immutable-correlation check.

Because checklist 80 labels these as mandatory focused tests, a passing 29-test file is not enough
to issue the owner pass.

## Evidence and non-findings

- Focused command:
  `npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- application/use-cases/chat-prompt/prompt-run/lifetime/prompt-run-shadow-mode-binding-lifetime-owner.test.ts`
- Result: 1 file passed, 29 tests passed.
- Canonical candidate correlation is copied/frozen once and the same correlation object moves into
  the attached record (`prompt-run-shadow-mode-binding-lifetime-owner.ts:199-246,307-316`).
- The caller cannot provide task/team/user/handle/revision/reservation id/expiry; current connection
  is compared with the copied principal before the attempt is burned.
- `reservationAttempted` is set immediately before the registry call and is not reset on
  reject/throw/malformed result; re-entry is stopped by `busy`.
- A strict successful result must be `reserved_for_continuation`, next revision, exact owner expiry,
  and a nonblank reservation id. The same attached object receives the new revision and expiry
  before terminal delivery.
- The source scan found only the expected internal registry `reserve()` call and no production
  `reserveForContinuation()` consumer. Existing dormant registry `consume`/receipt vocabulary is
  unchanged and is not production activation.
- The cumulative product diff against `a335a96` is confined to the two allowed production files and
  their focused/composition tests; excluded public and neighboring-module paths have no diff.

## Re-review gate

Re-review after R84-01 is corrected and the missing mandatory lifetime-owner tests are added. This
owner-only decision does not assess or authorize B2-B production activation.
