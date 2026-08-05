# A4 Route-Session Lifetime And Carrier Final Review

## Verdict

**RETURN.** Packet `89` corrects the retained route-model client lifetime but
does not give an exact, complete authority path for carrying the session into
full preparation or disposing it at terminal submission completion.

The standing conditional `yes` does not apply. No writer may begin from
packet `89`.

## Exact packet

| Material    | SHA-256                                                            |
| ----------- | ------------------------------------------------------------------ |
| Packet `89` | `bd0041eeabbdb05e5b5d6ab2e701cd9975bd405e2674a0a0e848cb12f734a9e0` |
| Review `88` | `7693223fa19b4944bc4c1a5244a6d66a090f3bff1443f1b3d1b86ea761fd6bf5` |

This is a fresh, read-only independent review.

## Missing required production paths

The proposed generic carrier allowance cannot cover these required behavioral
changes in an exact bounded packet:

| Required behavior                                                                   | Actual production anchor absent from packet `89`                                                                             |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| submission-wide terminal lifetime and disposal on success/failure                   | `prompt-run/submission/prompt-run-submission-workflow.ts:48-102`                                                             |
| reconstruction of explicit `RuntimePreparationRequest` into the Agent Runtime input | `prompt-run/runtime/prompt-run-runtime-preparation.ts:62-92`                                                                 |
| route collaboration into route-execution handoff intermediate carrier               | `prompt-run/route/prompt-run-route-execution-readiness-context.ts:49-80` and `prompt-run-route-execution-readiness.ts:70-82` |
| model-reply handoff projection into its execution context                           | `model-reply/model-reply-response.ts:157-198`                                                                                |
| status-report handoff projection into its execution context                         | `status-report/status-report-response.ts:140-177`                                                                            |
| workspace-edit handoff/projection into its preparation                              | `workspace-edit/workspace-edit-approval-context.ts:119-148`                                                                  |

The phrase permitting “paired context/collaborator files” cannot implicitly
authorize the submission owner, runtime-preparation reconstruction, or branch
response projections. Without them, an implementer must either lose identity
before the full view is bound or add unapproved semantic changes. Both violate
the plan's bounded-authority rule.

## Finding retained

The per-submission ownership, retained zero-grant route-model view, distinct
full-execution view, no-transport-change posture, and session-local concurrency
requirements are directionally sound. The defect is exact carrier and cleanup
scope, not an approval for a reduced implementation.

## Next allowed move

A replacement packet must enumerate the complete issue -> carry -> bind ->
terminal dispose route, including all paths above, and state where success,
failure, cancellation, and pre-execution interruption release the private
session. It needs a new independent review before conditional approval.
