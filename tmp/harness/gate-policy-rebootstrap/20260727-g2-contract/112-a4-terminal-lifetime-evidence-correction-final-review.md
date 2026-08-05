# A4 Terminal-Lifetime Evidence Correction Final Review

## Verdict

**PASS — the terminal-lifetime evidence correction closes review `104`'s
pre-execution-interruption row and review `111`'s current issued-session
regression.**

The new composition-edge integration test obtains its opaque route session
from the actual Agent Runtime composition exposed through
`createChatGatewayRuntimeExecutionPreparationUseCases()`. It proves exact
identity, deferred close, one terminal close, and disposed-session rejection
for the normal model, status, and workspace branches. Its interruption case
then drives a real low-confidence `preExecutionBlock` through the actual
`ModelReplyResponse`, its actual `PromptRunPreparedExecutionFlow`, and the
actual `PromptRunPreExecutionInterruptionResponse` using the default resolver.
The prepared answer is skipped, interruption publication completes before the
submission owner closes the exact issued session once, the cancellation
registry is empty, and neither the session nor its signal is projected into
outward material.

This PASS is deliberately limited to the terminal-evidence correction. Review
`109` remains the closure for the separate non-settling cancellation row.
Report `110` still requires the validation-count and full-suite wording
corrections identified by review `111`, followed by a corrected fan-in and
plan update. This review does not itself approve Gateway posture mapping, G2,
`development_open`, a positive authority source, provider/tool/MCP activation,
or any public-contract expansion.

## Bound materials and current fingerprints

| Material                             | SHA-256 / disposition                                                                                                                                                                                    |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Review `104`                         | `5590e5c45f2add2b21c6e0d0113428e35c3467cc0a3bc3b36b438928356aac8b`; interruption row now disposed by this review, cancellation row remains disposed by review `109`                                      |
| Review `111`                         | `563c9d561dea5ce783e5c36bd6b7d7ca226402cd4df9d7da71787f1f871520e9`; terminal-evidence findings 1 and 2 now disposed; reporting finding 3 is outside this narrow correction and remains for fan-in repair |
| New composition integration test     | `1fc00eaee3a9baf4baea740eee217559122c052c0931cdce624c5afd2cfbbc2a`                                                                                                                                       |
| Submission workflow unit test        | `5fbbfb19d6a633aa4c49f94c0a53ca1db469b8988b52b1fe32037866c2489932`                                                                                                                                       |
| Gateway runtime composition provider | `8d5d64921e74666e085734d76c500d203a8a4b64f428430e4ef4c2629b5e78e8`                                                                                                                                       |
| Submission workflow owner            | `76f859c4aa1fdf347517995e454258da52805179ee7cec2800785aab11ce644d`                                                                                                                                       |
| Model reply response                 | `105ffcee76eaf6cf649d6ecea82788b022c68ddbd28b8754388c14a92bac8bbc`                                                                                                                                       |
| Prepared execution flow              | `78a35f54f8caece4746d7eb6df535689d7961c5662fdd9ce035b57b8f27d46cd`                                                                                                                                       |
| Pre-execution interruption response  | `8c0353929912cc0499fcb5cbb28154e919a06faf5cf967fad09ce8aa7271576a`                                                                                                                                       |
| Cancellation-session registry        | `12da9c7ee00d3e556178c7fa8d491dd13058d23ef5b43a073e2757cfcd082524`                                                                                                                                       |
| Agent Runtime composition            | `49ca92d0ef2297f0d8db48e41bfbce2647611ebdbc07be8e6590042597c989b1`                                                                                                                                       |

## Verified normal terminal lifetime

For each model, status, and workspace case, the integration test:

1. creates the real Gateway-facing Agent Runtime composition and calls its
   `openRuntimeRouteSession.open()` port;
2. supplies that exact opaque identity to actual submission route readiness,
   route preparation, `PromptRunPreparedRouteExecution`, and
   `PromptRunRouteAnswering` branch selection;
3. holds the selected branch callback pending and verifies close remains zero;
4. resolves the callback, awaits the outer
   `PromptRunSubmissionWorkflow.send()` promise, and verifies one close with
   the exact issued identity; and
5. calls real `prepareRuntimeExecution.conduct()` with the disposed identity
   and verifies rejection.

This restores current-state composition-issued identity evidence independently
of the unit helper. The renamed `runtimeRouteSessionFixture()` remains a cast
object only in the submission workflow unit test and is accurately labelled
“Unit-only carrier fixture; composition-issued identity is covered at the
composition edge.” It is no longer presented as issued-session proof, and the
new integration test supplies that proof at the architecture-valid composition
boundary.

## Verified real interruption return

The interruption case is not a label applied to a normal callback:

- `PromptRunPreExecutionBlock.lowConfidenceStep()` creates a concrete block
  with score `0.2`, threshold `0.9`, decision `stop`, and action `stop`; the
  test fails immediately if that domain operation does not return a block.
- Actual `PromptRunPreparedRouteExecution` and `PromptRunRouteAnswering` select
  the model branch and carry the exact issued session plus the registry-created
  cancellation signal into actual `ModelReplyResponse.answer()`.
- `ModelReplyResponse` constructs and executes the actual
  `PromptRunPreparedExecutionFlow`. Its actual runtime readiness recognizes the
  returned `preExecutionBlock`, publishes the interruption, and returns without
  calling `answerGeneration.generate()`.
- `PromptRunPreExecutionInterruptionResponse.from()` is constructed without a
  `resolveInterruption` override. Its context therefore selects the production
  default `resolvePreExecutionInterruption`, which updates the sub-agent,
  emits the run trace, updates the orchestrator, publishes reply deltas, and
  publishes one completion.
- The completion publisher asserts close is still zero. Recorded order proves
  `reply_completed` precedes `close`, after which submission `finally` settles
  the cancellation record and invokes the real composition close through the
  spy exactly once.
- Registry count is zero after return; the signal is aborted during terminal
  settlement; real preparation rejects the disposed session.

The test uses narrow doubles for unrelated persistence and client ports, but it
does not replace the session authority, submission owner, branch selection,
prepared-execution state machine, interruption response, or default
interruption resolver whose behavior is under review.

## Nonprojection and production-change audit

The interruption test records trace, run-update, and reply-publication
arguments and recursively verifies that neither the opaque session identity nor
the `AbortSignal` appears in any of them. It also verifies the serialized
outward material contains neither `runtimeRouteSession` nor
`cancellationSignal`. The private carrier therefore remains absent from client,
trace, transport-facing, and persistence-facing material exercised by the
flow.

A scoped modification-time audit from review `111` to this correction found
only the new composition integration test and the renamed submission unit
helper under Agent Runtime and Chat Gateway source trees. The authoritative
production files fingerprinted above predate review `111`; no production
change was introduced for this evidence correction.

## Checks run by this reviewer

- New terminal-lifetime integration test plus submission workflow unit test:
  **2 files / 12 tests passed**.
- Chat Gateway package typecheck: **passed**.
- Root governance/documentation/plugin architecture fitness: **passed**; the
  Turbo phase had no package-local fitness tasks to execute.
- Prettier check for both corrected test files: **passed**.
- Scoped `git diff --check`: **passed**.
- Current source SHA-256 recomputation for the composition, lifecycle owner,
  actual interruption flow, registry, and tests: **recorded above**.

This reviewer changed no source, test, active plan, or prior report. Only this
independent review record was added.
