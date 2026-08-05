# A4 Chat Gateway Implementation Final Review

## Verdict

**RETURN — focused lifecycle-validation correction required.** The production
implementation appears to preserve the approved private per-submission session
and the test-runtime correction now enters the Agent Runtime admission seam.
It must not be promoted to the A4/G2 fan-in yet: the required submission-owner
close-once proof is incomplete for the terminal paths specified by packets
`91`, `93`, and `95`.

This RETURN does not identify a capability activation or a required public
surface change. It permits only a serialized, in-scope test correction and a
fresh independent review. Do not activate a provider, credential, tool, MCP,
skill, hook, workspace write, external action, `development_open`, G2, or G3.

## Bound inputs

| Material                              | SHA-256 / result                                                                                 |
| ------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Packet `91`                           | `a135c961c164f0ce92cc094e698be3c860a8d470bfb7253d4c5a9d0b3b1f0fb3`                               |
| Packet `93`                           | `f91df687128afbd5b5079d48388ce750e94d5fc1d6fe205ab28bdebe850a164e`                               |
| Packet `95`                           | `0f3346b2d78ef0178e36f09942b20a6e44cc51107c97aec2fc4b07fc37008622`                               |
| Approval record `97`                  | `8405a0463161fb277aa79982031f4751fd3c3196ce55ff54f3c705e81df30510`                               |
| Test-fake audit `100`                 | `f47f17bd09246ba8e8098621faa74b35ec005a8971b46ecffa35b896cbcc4370`; corrected before this review |
| Agent Runtime review `99`             | `7e340339a2920e0802ea61901e2841b29a1cc72fc7da6c612a266c41b70a1d0c`; PASS                         |
| Agent Runtime post-audit review `101` | `a26b80661e54b6108b7f50733cc48a8a6d24f4101e46fd6270bd65f53a141fbb`; PASS                         |
| Reviewed Chat Gateway diff            | `a04bce44df9e8021901dcddd21b5a2936980380c8945eeed26fdbbc46204e797`                               |

## Verified implementation properties

- Route material is prepared before the opaque session is opened, and the
  session is supplied to model-client preparation before structured routing.
  The one `try/finally` closes every acquired, non-transferred session:
  `prompt-run-route-collaboration-readiness.ts:91-152`.
- The successful private snapshot carries the same identity through the route
  readiness/handoff, model-reply, status, workspace-edit, runtime-manifest,
  and runtime-text paths. Full preparation receives that same identity, while
  later driver creation receives it only from the prepared answer paths. The
  Agent Runtime PASS materials establish that full binding retains the route
  view and requires the separate full view for a driver.
- Submission captures the session before trace publication, wraps trace and
  all later preparation/execution in `try/catch/finally`, and closes in the
  finalizer: `prompt-run-submission-workflow.ts:64-107`. The trace-throw test
  proves that atomic transfer case.
- Audit `100` is corrected: the Gateway test fake is now an internal
  composition collaborator (`runtime-collaboration.providers.ts:45-97`), and
  `server-ai-clients.ts` delegates both route client and driver creation to the
  shared Agent Runtime adapter. Thus a fake cannot bypass the admission seam.
  `runtime-collaboration.providers.test.ts` proves missing/copied/disposed
  route sessions and missing/unbound/disposed full-driver sessions do not run
  a fake.
- No A4 session identifier is present in socket/CLI input-output code, trace
  payloads, persistence, or workflow-modification. The session-bearing files
  are private application/composition/model-adapter paths; workflow
  modification remains untouched and strict-unavailable. No activation or
  public carrier was found.

## Blocking validation gap

Packet `93` requires focused proof that successful transfer suppresses local
cleanup and that the submission finalizer closes exactly once for normal
model/status/workspace completion, caught execution failure, and
pre-execution interruption. Packet `95` adds the trace-throw proof.

Only the added test at
`prompt-run-submission-workflow.test.ts:181-209` attaches a real test session
and asserts `closeRuntimeRouteSession.close` once; it covers trace throw. The
existing successful structured-route test (`:288-359`) and caught execution
failure test (`:361+`) construct collaboration snapshots without
`runtimeRouteSession`, and the unavailable test has no acquired session.
Consequently none can observe the finalizer. There is also no session-bearing
test for a model completion, status completion, workspace-edit completion, or
a returned pre-execution interruption.

This is a validation omission rather than evidence that the finalizer code is
wrong, but the approval packets make these paths mandatory. Passing tests alone
cannot substitute for the missing close-once assertions.

## Required narrow correction and resubmission evidence

Add focused submission-workflow tests using one acquired snapshot identity and
a close spy for:

1. normal terminal completion for each model-reply, status-report, and
   workspace-edit route;
2. a caught execution failure and a returned pre-execution interruption; and
3. the existing trace-throw case retained as the atomic-transfer proof.

For every case, assert one close of the exact identity, no close before the
terminal route promise settles, and no session field in trace/client payloads.
Retain the existing route-local unavailable, synchronous-throw, and structured
route rejection checks. Re-run the focused tests and a fresh independent review
after this test-only correction.

## Checks run by this reviewer

- `npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- …`
  (route readiness, submission workflow, test-runtime composition, and
  test-runtime guard): **4 files / 12 tests passed**.
- `npm --prefix apps/components/generic-sub-domain/chat-gateway run test`:
  **261 files / 699 tests passed**.
- `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`:
  **passed**.
- `git diff --check`: **passed**.

The reviewer changed no production source or planning document.
