# A4 Chat Gateway Terminal-Lifetime Evidence Final Review

## Verdict

**RETURN — the correction adds close assertions, but not the required terminal
path evidence.** No production code changed after review `102`, and the
submission finalizer remains structurally correct. The new tests are not yet
evidence of actual model/status/workspace, pre-execution-interruption, or
cancellation completion: all five cases use the same immediate-success mock
of `preparedRouteExecution.start()` and distinguish the alleged path only by a
test-case label or an unchecked `promptRoute` value.

This is a test-only, in-scope correction. No capability, public surface,
carrier, policy activation, `development_open`, G2, or G3 work is authorized
by this review.

## Bound materials

| Material                   | SHA-256 / result                                                                         |
| -------------------------- | ---------------------------------------------------------------------------------------- |
| Packet `91`                | `a135c961c164f0ce92cc094e698be3c860a8d470bfb7253d4c5a9d0b3b1f0fb3`                       |
| Packet `93`                | `f91df687128afbd5b5079d48388ce750e94d5fc1d6fe205ab28bdebe850a164e`                       |
| Packet `95`                | `0f3346b2d78ef0178e36f09942b20a6e44cc51107c97aec2fc4b07fc37008622`                       |
| Approval record `97`       | `8405a0463161fb277aa79982031f4751fd3c3196ce55ff54f3c705e81df30510`                       |
| Review `102`               | `03fd6d73e4eb949e9d3ae384009aa55a728c6100904f32fb2f9754aa6ff2fd5e`; test-evidence RETURN |
| Reviewed Chat Gateway diff | `3aca6534cb0e094c50ee8acdb8ff8b90bb12476eb3e5f2bf8ba1985e9b0ec65f`                       |

## What the correction proves

- The caught execution-error test now carries a session and proves the
  submission `finally` calls close once after `start()` throws
  (`prompt-run-submission-workflow.test.ts:438-489`).
- The retained trace-throw test proves atomic capture before trace publication
  and one close after that throw (`:258-286`).
- The generic immediate-success test proves that a session supplied in the
  route collaboration reaches route-execution preparation and is closed after
  the delegated `start()` promise resolves (`:221-236`).
- Review `102`'s source findings remain true: the session is captured before
  trace publication and closed in `finally`; route-local pre-snapshot cleanup,
  retained route view, full binding, test-fake admission, and private transport
  boundary are unchanged.

## Blocking evidence defects

1. The `model`, `status`, and `workspace` rows at `:221-236` vary only the
   `promptRoute` string. `terminalCollaborators()` returns it from a mocked
   route-execution preparation and the mocked `preparedRouteExecution.start()`
   ignores its input (`:188-217`). No real answer branch or branch-specific
   completion is exercised.
2. The `pre-execution interruption` and `cancellation` rows at `:238-256` are
   the same immediate-success mock. They do not create an interruption result,
   signal cancellation, or reach the existing cancellation/interruption code.
   Therefore they cannot establish the packet `93` condition that current
   cancellation returns through the submission finalizer.
3. Every new identity is `{}` cast to `RuntimeRouteSession` (`:226`, `:241`,
   `:259`, `:440`); no test obtains it from the route/session opening path.
   The test cannot prove the identity opened after material readiness is the
   identity later closed, nor can it establish the required no-close-before-
   terminal-settlement timing. The current immediate promise resolves before
   any intermediate assertion.

## Required resubmission evidence

Use a focused integration seam that opens one session through the real
composition-backed route readiness (or an explicit faithful open-port fake),
then reaches the actual model, status, and workspace terminal delegates.
For each path, hold the terminal promise pending and assert no close before it
settles; then resolve it and assert one close of the exact opened identity.

For pre-execution interruption and cancellation, invoke the existing concrete
interruption/cancellation result path rather than relabeling a successful
`start()` mock. Retain the caught-error and trace-throw proofs. The correction
must remain test-only and must not add a session registry or public transport
field.

## Checks run by this reviewer

- Focused submission workflow test: **1 file / 9 tests passed**.
- Gateway package typecheck: **passed**.
- `git diff --check`: **passed**.

The reviewer changed no production source or planning document.
