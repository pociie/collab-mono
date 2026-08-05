# A4 Final Fan-In And Plan Consistency Review

## Verdict

**RETURN — cancellation lifecycle is accepted, but the A4 fan-in closes one
unresolved RETURN row and overstates one validation count.**

Reports `106`-`109` validly close the non-settling cancellation defect. They do
not close review `104`'s separate requirement for a session-bearing, actual
pre-execution-interruption return through the submission owner. Current tests
also no longer use the Agent Runtime-issued session in the normal terminal
branch helper that review `104` had accepted. Therefore report `110` cannot yet
promote all of A4 to PASS, and the plan cannot yet advance the executable slice
to Gateway posture mapping.

This RETURN does not reopen the accepted Agent Runtime public-surface or fake
admission corrections, and it does not reject packet `106` cancellation work.
It authorizes only an A4 terminal-evidence correction, a fresh independent
review, and then a corrected fan-in/plan update. It authorizes no G2,
`development_open`, positive authority source, capability activation, or
Gateway posture-mapping implementation.

## Bound current materials

| Material                           | SHA-256 / disposition                                                                                                                                                                                        |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Packet `91`                        | `a135c961c164f0ce92cc094e698be3c860a8d470bfb7253d4c5a9d0b3b1f0fb3`                                                                                                                                           |
| Packet `93`                        | `f91df687128afbd5b5079d48388ce750e94d5fc1d6fe205ab28bdebe850a164e`                                                                                                                                           |
| Packet `95`                        | `0f3346b2d78ef0178e36f09942b20a6e44cc51107c97aec2fc4b07fc37008622`                                                                                                                                           |
| Approval `97`                      | `8405a0463161fb277aa79982031f4751fd3c3196ce55ff54f3c705e81df30510`                                                                                                                                           |
| Review `99`                        | `7e340339a2920e0802ea61901e2841b29a1cc72fc7da6c612a266c41b70a1d0c`; PASS, Agent Runtime public-surface correction only                                                                                       |
| Review `101`                       | `a26b80661e54b6108b7f50733cc48a8a6d24f4101e46fd6270bd65f53a141fbb`; PASS, fake-admission correction only                                                                                                     |
| Review `104`                       | `5590e5c45f2add2b21c6e0d0113428e35c3467cc0a3bc3b36b438928356aac8b`; RETURN with interruption and cancellation rows outstanding                                                                               |
| Packet/review/approval `106`-`108` | `07e0f9ca6d09e21ac892c46f76d94d999722049e201b8b1822154372f76b5f00` / `da7cbb26e19b25c87d71e6a4f128d0f540e7ee049c26e788395d284dc3a645a8` / `d22051a81e619afbb246b30f95aeb98fa93515354098e4d73ed677c8eaac1a61` |
| Review `109`                       | `30ab91a073534400c0097d33f64a134ca02378e50267333ca8232ee266d57d5a`; PASS limited to packet `106` cancellation/session lifecycle                                                                              |
| Fan-in `110`                       | `d4a8fec5835daa7c0fdfcf8510df8de13ca166603df07aaa7e5428f9d8c03aca`; reviewed RETURN                                                                                                                          |
| Active plan                        | `a6304c0792eb7ae101ffea2c9fcf180ff6ec05f29b7450743e9f6b41c3f99598`; reviewed RETURN                                                                                                                          |

All names and hashes quoted by report `110` for `91`, `93`, `95`, `97`, `99`,
`101`, and `106`-`109` match the files currently present. The defect is their
disposition and coverage composition, not a hash mismatch.

## Blocking finding 1: review `104` is only half closed

Review `104` accepted the realistic normal model/status/workspace terminal
rows but returned two distinct evidence gaps:

1. a real pre-execution interruption must return through the prepared
   execution and reach the submission finalizer; and
2. a real cancellation state must make a started non-settling execution return
   and reach that same finalizer.

Audit `105` and packet `106` intentionally selected the second item. Review
`109` is explicit that its PASS covers only that cancellation/session-lifecycle
implementation. Its integrated test now proves bounded cancel reply,
submission settlement, one close, zero registry record, and no late client
event. That is valid closure of item 2.

No later report or current session-bearing submission test closes item 1. The
current `prompt-run-submission-workflow.test.ts` contains normal branch,
trace-throw, unavailable, caught-failure, and non-settling cancellation tests,
but no pre-execution-interruption row. The separate
`prompt-run-prepared-execution-flow.test.ts` proves an interruption skips
prepared work, while separate interruption-response tests prove publication;
none carries an acquired A4 session through the outer submission owner and
asserts its exact final close. Review `104` expressly rejected substituting
those disconnected unit facts for the combined ownership evidence.

Report `110` therefore misstates the RETURN chain when it says reviews
`102`-`104` merely exposed the non-settling cancellation gap and that no
returned report is treated as passing evidence. Its opening claim that the
session is disposed exactly once on interruption and its requirement-matrix
terminal claim are not supported by a fresh PASS.

## Blocking finding 2: accepted issued-session evidence regressed

Review `104` recorded that `issuedRuntimeRouteSession()` obtained its identity
from the real Agent Runtime composition open port and that the close spy
delegated to the real close operation. In the current authoritative test file,
that helper instead returns `Object.freeze({}) as RuntimeRouteSession` with a
standalone close spy. The route-readiness helper likewise fabricates a frozen
cast identity.

The current normal model/status/workspace rows still prove delayed-close timing
and same-object use within their doubles, but they no longer prove that an
Agent Runtime-issued opaque identity is the one crossing the Gateway carrier
and being closed. Review `109` fingerprints the current test file but limits
its verdict to packet `106`; it does not re-accept the packet `91`/`93` terminal
identity evidence after this regression. Report `110` cannot rely on the older
review `104` description of different test content without a fresh review.

## Blocking finding 3: validation matrix overstates selected tests

Report `110` says the Agent Runtime cancellation/final-edge check passed `62
selected tests`. Review `109` records **3 files / 6 selected tests**. The
corresponding Vitest run reports `6 passed | 56 skipped (62)`: `62` is the
selected files' total inventory, not the count executed by the name filter.

The correction must say `6 selected tests` or cite and bind a separate command
that actually executed all 62. This is a reporting defect, not evidence that
the six focused cancellation tests failed.

The full Agent Runtime suite caveat should also be written unambiguously: the
suite was **not green in this sandbox**; `100` files / `1001` tests passed and
`13` rows in one loopback/proxy file failed with `listen EPERM 127.0.0.1` or
derivative timeouts. Those failures are environmental and outside the A4
cancellation proof, but the phrase “the full suite passed” must not describe
the aggregate command.

## Plan consistency result

The plan is correct on the following boundaries:

- G2 remains `deferred`.
- `development_open`, positive/reference-bearing authority, provider/tool/MCP
  activation, Track B, and P1-P4 remain unstarted or unselected.
- Current public-surface wording is accurate: only approved additive
  TypeScript contracts, the opaque session/open-close surface, and the optional
  execution-local `AbortSignal` exist; Socket/CLI payloads and export-map
  topology remain unchanged.
- The described future Gateway slice is properly limited to local/test
  campaign scope/expiry mapping, owner-result pass-through, private
  original/effective evidence, strict omission/default, public-contract
  preservation, and rollback. It does not itself activate
  `development_open`.
- No stale statement says A4 has not started. The contradiction is the reverse:
  the active/current/Next Action sections prematurely mark A4 passed and make
  Gateway mapping executable while the terminal-evidence RETURN remains.

Until the correction below passes, the plan's current position should be A1,
A2, and A3 passed; A4 implementation present but final terminal-evidence
fan-in returned; G2 deferred. The current executable slice must remain the
bounded A4 evidence correction, not Gateway posture mapping.

## Required minimal correction

1. Add one focused session-bearing integration row that obtains an opaque
   session through the real Agent Runtime composition open port, drives an
   actual model or status `PromptRunPreparedExecutionFlow` into a real
   pre-execution-interruption result, and reaches
   `PromptRunSubmissionWorkflow.finally`.
2. Assert that prepared answer execution is skipped, interruption publication
   occurs, close is zero before the interruption path returns when a pending
   seam is available, close becomes exactly one for the exact issued identity,
   and no session/signal appears in client, trace, transport, or persistence
   material.
3. Restore the normal model/status/workspace lifetime rows to an Agent
   Runtime-issued session, or add an equivalent current-state binding test that
   re-establishes the exact open-carrier-close identity accepted by review
   `104`.
4. Run the focused Gateway tests and a fresh independent review explicitly
   disposing both the review-`104` interruption row and the issued-session
   regression. No production change is required unless that evidence exposes
   a real source defect.
5. Correct report `110` to `6 selected tests` (unless a new unfiltered run is
   bound) and describe the Agent Runtime aggregate suite as partially passing
   with sandbox-only loopback failures.
6. Only after the fresh PASS, issue a corrected A4 fan-in and update the plan to
   A4 passed / Gateway posture mapping next. The already bounded Gateway slice
   description may then be retained unchanged.

## Review checks

- Exact SHA-256 recomputation for packets/reports `91`, `93`, `95`, `97`, `99`,
  `101`, `102`-`104`, and `106`-`110`: **matched current files**.
- Current source/test search for session-bearing pre-execution interruption:
  **missing at the submission-owner boundary**.
- Current public entry/import and Socket/CLI/trace/persistence wording review:
  **consistent and non-activating**.
- Report `110` and active-plan scope/status comparison: **RETURN for premature
  A4 closure and next-slice advancement**.

This review changed no source or active plan.
