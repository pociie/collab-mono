# EM4 P2-B2-C implementation fan-in

## Selected architecture

`generator-validator` with three disjoint implementation workstreams and one coordinator fan-in:

1. binding lifetime custody, atomic consume, and attempt ownership transfer;
2. cancellation-proof/transition-authorizer coordination and singleton composition;
3. persisted-successor submission insertion and failure-parity handling.

The workstreams shared only private API shapes. File ownership did not overlap, and the
coordinator accepted the fan-in only after the combined typecheck and focused test set passed.

## Integrated critical section

```text
exact persisted successor
  -> issue exact run-cancellation challenge
  -> validate and burn exact reserved-continuation claim
  -> issue revision-bound reservation challenge
  -> claim fresh derivation and exact cancellation authority
  -> conduct Runtime transition evaluation
  -> mint transition receipt
  -> immediately consume the reservation
  -> move the same attached record and allocation to the successor
  -> return the successor attempt capability
  -> register the existing cancellation session
```

There is no `await`, Promise chaining, timer, publisher, trace, persistence, or session operation
between transition authorization and registry consume. The workflow awaits successor persistence
before the section and starts execution only after cancellation-session registration.

## Failure ownership

- A foreign claim does not burn the exact claim.
- Once the exact claim is matched, replay, re-entry, thenable, expiry, authorization, and consume
  failures are terminal for that claim.
- Every pre-consume failure best-effort abandons and cancels the reserved predecessor without
  creating an ordinary candidate or attaching a second binding.
- A post-consume validation or registration failure never revives the predecessor. It cancels the
  successor attempt through the existing cancellation capability exactly once.
- Cleanup failure remains bounded in the lifetime owner for terminal retry; it does not change the
  effective successor submission outcome.

## Fan-in corrections

The package-wide test suite found one stale integration fixture that instantiated the real
coordinator without its newly active private cancellation and authorization roles. The fixture was
updated with inert test doubles. No production behavior or public contract changed.

The first independent review then returned because the proof was still split across mocked unit
seams. Remediation added three scenarios to the existing terminal-lifetime integration suite. They
compose the real registry, cancellation authority, transition authorizer, lifetime owner,
coordinator, submission workflow, and cancellation-session registry for success, representative
pre-consume rejection, and post-consume registration rollback. No production file changed during
this remediation.

## Validation at fan-in

- real-path terminal-lifetime integration: PASS, 1 file / 8 tests;
- focused B2-C remediation matrix: PASS, 7 files / 189 tests;
- Chat Gateway typecheck: PASS;
- Chat Gateway lint: PASS;
- Chat Gateway build: PASS;
- full Chat Gateway suite after integration remediation: PASS, 284 files / 1,140 tests;
- central governance fitness: PASS;
- `git diff --check`: PASS.

The final independent re-review returned `PASS-IMMEDIATE-CONSUME`.
