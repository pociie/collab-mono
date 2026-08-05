# A4 Chat Gateway Terminal-Lifetime Realistic Final Review

## Verdict

**RETURN — normal terminal evidence is now sufficient, but the required
pre-execution-interruption and cancellation evidence is still synthetic.**
The correction resolves the two defects in review `103` for the ordinary
route branches: it uses an Agent Runtime-issued opaque session, exercises the
actual `PromptRunPreparedRouteExecution` and `PromptRunRouteAnswering` route
selection, holds its delegate promise pending, and proves no early close then
one exact close after settlement. The caught-error and trace-throw paths also
use real opaque session identities.

The two remaining rows named `pre-execution interruption` and `cancellation`
still invoke the same normal model-reply callback and merely resolve it. They
neither cause an interruption projection nor invoke a cancellation state or
return path. Packets `91` and `93` require those concrete terminal outcomes,
so A4 remains unready for fan-in.

No production change, capability activation, public surface, policy
activation, `development_open`, G2, or G3 work is authorized by this review.
Only an in-scope test-evidence correction and a fresh review may follow.

## Bound materials

| Material                   | SHA-256 / result                                                           |
| -------------------------- | -------------------------------------------------------------------------- |
| Packet `91`                | `a135c961c164f0ce92cc094e698be3c860a8d470bfb7253d4c5a9d0b3b1f0fb3`         |
| Packet `93`                | `f91df687128afbd5b5079d48388ce750e94d5fc1d6fe205ab28bdebe850a164e`         |
| Packet `95`                | `0f3346b2d78ef0178e36f09942b20a6e44cc51107c97aec2fc4b07fc37008622`         |
| Approval record `97`       | `8405a0463161fb277aa79982031f4751fd3c3196ce55ff54f3c705e81df30510`         |
| Review `102`               | `03fd6d73e4eb949e9d3ae384009aa55a728c6100904f32fb2f9754aa6ff2fd5e`; RETURN |
| Review `103`               | `048a1c5bc3a86e56265229a7385de19211e38da171011eabd0c877fd78828193`; RETURN |
| Reviewed Chat Gateway diff | `d3e3270398e8f990c5200e933eeb4bce7ad542bfb110babee5b90566f2d3f5d2`         |

## Verified evidence

- The route-readiness test obtains a session from
  `runtimeExecutionPreparationUseCases().openRuntimeRouteSession.open()` and
  injects it through the actual route readiness port. It verifies the exact
  issued identity reaches model readiness and the returned private snapshot;
  source ordering awaits material before that open call. See
  `prompt-run-route-collaboration-readiness.ts:91-152` and its test
  `:144-166`, `:223-281`.
- `issuedRuntimeRouteSession()` uses the real composition open/close ports,
  not a cast object. The close spy delegates to the real close operation.
  See `prompt-run-submission-workflow.test.ts:197-203`.
- Each normal model, status, and workspace case reaches the corresponding
  `PromptRunRouteAnswering` callback through the actual
  `PromptRunPreparedRouteExecution.start()` call. A deferred callback proves
  close is zero while the actual selected branch is pending and exactly one
  with the same issued identity after settlement (`:223-333`).
- The caught execution failure and trace-publication throw both now hold a
  real opened session and assert one close (`:364-389`, `:544-591`).
- Review `102`'s other source facts are unchanged: pre-snapshot close in route
  readiness, same private carrier through full preparation/answer paths,
  shared Agent Runtime admission before test fakes, no workflow-modification
  carrier, and no socket/CLI/trace/persistence carrier.

## Remaining blocking gap

At `prompt-run-submission-workflow.test.ts:336-359`, both parameterized
labels call `promptRouteFor('model_reply')`, wait for `answerModel`, and
resolve the same normal deferred completion. The tested code neither receives
an interruption result nor observes cancellation. This does not prove that:

1. the real pre-execution interruption response returns from the selected
   model/status/workspace preparation flow to the submission `finally`; or
2. a real existing cancellation state makes the started route execution return
   and then reaches that same finalizer.

The production `finally` is sufficient to handle an actual returned promise,
but the required lifecycle premise remains untested. A non-settling cancellation
is still an explicit stop condition and must not be simulated with a registry
or transport addition.

## Required narrow resubmission

Replace the two label-only rows with focused tests that use the actual existing
pre-execution-interruption outcome and actual cancellation check of the
prepared route/answer flow. In each case, use the issued composition session,
assert no close while the relevant path is pending when applicable, then assert
one close after the real flow returns. Keep this test-only; no new cancellation
registry, persistence, endpoint, or public session field is permitted.

## Checks run by this reviewer

- Focused route-readiness plus submission-lifetime tests: **2 files / 12 tests
  passed**.
- Gateway package typecheck: **passed**.
- `git diff --check`: **passed**.

The reviewer changed no production source or planning document.
