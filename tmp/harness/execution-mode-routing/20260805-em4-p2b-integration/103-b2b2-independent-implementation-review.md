# EM4 P2-B2-B2 independent implementation review

## Decision

`RETURN-MANDATORY-CANCELLATION-AUTHORITY-TESTS-INCOMPLETE`

The production graph is correctly dormant and the authority implementation has no identified
semantic or boundary blocker. The initial implementation evidence is returned because the focused
test suite does not yet demonstrate every mandatory preflight case symmetrically.

## Findings

### P1 — relationship and active-guard evidence is incomplete

The initial test suite covers membership drift before evaluation and parent/task drift during
evaluation, but it does not cover request drift or every relationship field in both the pre-check
and post-check positions. Active-guard cleanup is demonstrated after callback throw, but not after
the other failure classes that occur after guard installation.

Required remediation:

- test old request, old membership, sub-agent parent, successor request, and successor task drift
  both before and during evaluation;
- demonstrate guard cleanup after thenable rejection, cancellation, same-id replacement,
  relationship drift, expiry, re-entry, and competing evaluation.

### P2 — strict-input and side-effect evidence is incomplete

The initial strict-input tests cover the outer issue envelope and optional `undefined`, but not the
nested correlation/principal shapes. They also omit a successful optional-task-absent case, a live
cross-challenge mismatch that preserves both rightful challenges, and explicit no-mutation/logging
evidence.

Required remediation:

- reject malformed nested correlation and principal objects, including surplus, symbol, accessor,
  non-plain, blank, padded, and invalid references;
- accept the exact no-task correlation when the successor has no task;
- show a cross-challenge mismatch burns neither rightful challenge;
- assert run records are unchanged and no logging collaborator is used.

## Dormancy verdict

PASS. The new tokens are consumed only by their two frozen facet providers. No production
transition-authorizer provider exists, and non-test source scans find no shadow `authorize()` or
binding `consume()` call.

## Validation observed

- required focused test command: PASS (initial 6 files / 63 tests);
- typecheck: PASS;
- lint: PASS;
- touched-file Prettier: PASS;
- `git diff --check`: PASS.

The reviewer modified no files. Its first Orca `worker_done` lifecycle mutation was rejected
because the worker-start launch lost its dispatch capability; the review body was nevertheless
delivered to the bound run and is recorded here without treating that rejected mutation as a PASS.
