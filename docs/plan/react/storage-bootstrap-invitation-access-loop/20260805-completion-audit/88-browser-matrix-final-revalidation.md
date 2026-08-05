# Corrected Browser Matrix Final Revalidation

Date: 2026-08-05

Decision: **REJECT**

## Execution Provenance

```text
execution_mode: orca_orchestration
executor: independent corrected matrix validator
run_ref: run_f01776ca46f6
task_ref: task_d4a9cf3ea41c
dispatch_ref: ctx_1759af697e41
assignee_terminal: term_754e84fd-7f03-4cc4-ab7a-156fc5673e23
dispatch_created_at: 2026-08-05T14:32:12Z
completed_at: 2026-08-05T15:12:21Z
browser: Orca embedded browser
browser_page_ids:
  - 37f6ce00-573e-42be-81f9-5b9623bbd986
  - e78e8426-d093-4097-9ef7-1ef3c11f41a4
files_written:
  - docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-completion-audit/88-browser-matrix-final-revalidation.md
```

The active plan, reports 79 and 86, fixture 75, manifest 76, fixture notes 77,
and the current React source were inspected before acceptance was decided. The
manifest source of truth was read directly from `.visualParity[]` and the
corresponding `.scenarioCatalog[scenario]` entries. Report 86's representative
smoke was not used as acceptance evidence.

Only this report was written. No source, test, fixture, manifest, plan, existing
report, package file, or runtime configuration was edited. Only deterministic
nonsecret fixture values were entered. No real bootstrap token, credential,
invitation code, recovery code, provider response, or provider secret was used
or captured.

## Runtime Ownership And Isolation

Preflight found the isolated validation range free and preserved the existing
CI/CD listeners:

| Surface                       | Preflight | Task ownership                                                   | Final state             |
| ----------------------------- | --------- | ---------------------------------------------------------------- | ----------------------- |
| CI Web `127.0.0.1:5173`       | PID 2956  | not owned; never signalled                                       | same PID 2956 listening |
| CI Admin `*:3002`             | PID 3053  | not owned; never signalled                                       | same PID 3053 listening |
| Web `127.0.0.1:5174`          | free      | exec session 15153, Vite PID 85570                               | free                    |
| Fixture `127.0.0.1:3399-3406` | free      | exec sessions 87717, 74047, and 89695; initial fixture PID 85486 | all free                |

The fixture was first started with a bounded 1.2-second pending delay. That was
replaced by the documented four-second default, then by the documented bounded
10-second delay for the controlled VP-13/VP-14 loading retries. Each replacement
used the same task-owned listener range, followed the fixture's documented
`250..30000` millisecond limit, and was stopped through its original exec
session before the next replacement. Vite stayed on 5174 with `strictPort` and
all eight documented proxy-origin overrides:

```text
Team HTTP -> 127.0.0.1:3399
Workspace HTTP -> 127.0.0.1:3400
Chat RSC -> 127.0.0.1:3401
Workspace RSC -> 127.0.0.1:3402
Team RSC -> 127.0.0.1:3403
Report RSC -> 127.0.0.1:3404
Report HTTP -> 127.0.0.1:3405
Chat HTTP/socket -> 127.0.0.1:3406
```

The first task-created page became unresponsive during VP-03 and repeatedly
closed its Orca browser-control connection. Only that page was closed. A second
fresh page was created and used for VP-03 through VP-18. VP-01 and the required
VP-02 retry evidence from the first page were retained; no old page was reused
as acceptance evidence.

Before every row or explicit row variant, the runner set the literal HttpOnly
fixture cookie with the required command shape, for example:

```text
orca exec --page <page-id> --command "cookies set collab_fixture vp-03 --url http://127.0.0.1:5174 --httpOnly --sameSite Strict"
```

The matching display preferences, viewport, and reduced-motion emulation were
then applied explicitly. Local and session storage were cleared between rows.

## VP-01 Through VP-18 Evidence

| Row   | Actual browser evidence                                                                                                                                                                                                                                                                                                                                                                                                                                         | Result     |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| VP-01 | 1440x900, light/Midnight, Pretendard/default, normal motion. `onboarding-welcome[idle]` and `welcome-primary-action` were present; no overflow or sub-44px targets. Focusing the heading and dispatching its native `Tab` event moved focus to the primary action.                                                                                                                                                                                              | **PASS**   |
| VP-02 | Required 390x844 light/Ivory/System UI/comfortable/reduced settings were applied. The first attempt and the required single explicit-cookie retry both mounted `onboarding-shell`, but it was `data-state="idle"`, not `pending`; `route` was present and `status` was absent. No overflow or sub-44px targets were found.                                                                                                                                      | **REJECT** |
| VP-03 | 834x1112 dark/Midnight/SUIT/default/normal. After the real welcome, token-entry, and expired-unlock flow, `setup-unlock-form[retryable-error]` exposed heading, token-field, field-help, error-summary, and primary-action. Focus landed on error-summary; the input cleared; the canary was absent from text and browser storage.                                                                                                                              | **PASS**   |
| VP-04 | 390x844 dark/Cobalt/Noto Sans KR/comfortable/reduced. The real unlock flow reached `storage-provider-choice[success]`; a disabled option and all five provider slots were present. No overflow or sub-44px targets were found.                                                                                                                                                                                                                                  | **PASS**   |
| VP-05 | 1440x900 light/Sage/Pretendard/compact/normal. The mounted credential form used literal `resource-id-field`, not required `endpoint-field`. After both sensitive fields received the canary and the real test action ran, the UI advanced to the team form before either required credential-form `pending` or `success` state could be captured; the form and its required slots were absent in the pending check. The canary was cleared and never persisted. | **REJECT** |
| VP-06 | 834x1112 dark/Aurora/System UI/default/reduced. `schema-review-panel[terminal-error]` contained compatible, missing, and conflict rows, three resource-state slots, status, and a disabled confirm action.                                                                                                                                                                                                                                                      | **PASS**   |
| VP-07 | 390x844 light/Rose/SUIT/comfortable/reduced. Empty submission produced only client validation; the one controlled retry supplied deterministic nonsecret identities and received the fixture's server validation failure. The form then exposed `retryable-error`, all grouped field slots, error-summary, and focus on the error summary.                                                                                                                      | **PASS**   |
| VP-08 | Both variants used explicit cookies. Empty showed `invitation-member-list[empty]`, empty-state, and add-action. Populated used the real local add-row action and deterministic identity fields, producing `success`, member-list/member-row/remove-action, and a `member` role. No invitation was issued.                                                                                                                                                       | **PASS**   |
| VP-09 | The real transition from prepared invitation rows to review exposed distinct storage, team, project, and invitation summaries. The one controlled retry captured `setup-review[pending]` within the same browser evaluation after completion was requested; status and complete-action were present.                                                                                                                                                            | **PASS**   |
| VP-10 | 390x844 dark/Midnight/System UI/comfortable/reduced. Anonymous storage failure rendered `setup-recovery-state[retryable-error]` with all five public recovery slots and no protected-action.                                                                                                                                                                                                                                                                    | **PASS**   |
| VP-11 | 1440x900 dark/Cobalt/Pretendard/default/reduced. Storage-admin recovery rendered both retryable recovery and the storage-management panel, including protected-action, diagnostics, recovery-action, and status. Team-administration success was absent.                                                                                                                                                                                                        | **PASS**   |
| VP-12 | 834x1112 light/Ivory/Noto Sans KR/comfortable/normal. The real rejected redemption produced `invitation-code-entry[retryable-error]`, all five slots, error-summary focus, and an empty input. Reload again produced an empty input; the canary was absent from DOM text, local storage, session storage, URL, and console.                                                                                                                                     | **PASS**   |
| VP-13 | Loading, empty, and selection variants each used their own explicit cookie. The first four-second loading capture missed the state; the single controlled 10-second retry captured `project-context[loading]` and status. Empty exposed empty-state/primary-action; selection exposed success/project-list/primary-action. The combined variant contract was complete.                                                                                          | **PASS**   |
| VP-14 | The pending shell and both route/status slots were observable only before the embedded page was resized, at the Orca pane's 2189x944 viewport. At the required 390x844 viewport, the controlled retry had already reached the ready frame: the mobile menu existed, overflow was absent, and reduced motion left zero animated elements, but the required exact-viewport pending shell and slots were not observable.                                           | **REJECT** |
| VP-15 | 1440x900 light/Sage/Pretendard/default/normal. Owner without `storage:manage` saw team, member, and invitation administration success with all four required slots. Storage management was absent.                                                                                                                                                                                                                                                              | **PASS**   |
| VP-16 | 1440x900 dark/Ember/Pretendard/default/normal. Member with `storage:manage` saw storage-management success plus diagnostics, configured-state, credential-form, recovery-action, and status. Team-administration success was absent.                                                                                                                                                                                                                            | **PASS**   |
| VP-17 | 834x1112 light/Rose/System UI/comfortable/reduced. The direct protected route rendered `forbidden-state[forbidden]`, heading, and return-action; neither team nor storage administration success leaked. The literal required `description` slot was absent.                                                                                                                                                                                                    | **REJECT** |
| VP-18 | 390x844 dark/Midnight/Noto Sans KR/compact/reduced. Expired setup rendered `setup-recovery-state[retryable-error]` with nested `setup-unlock-form`, all five recovery slots, an empty sensitive input, no overflow, and active reduced-motion emulation.                                                                                                                                                                                                        | **PASS**   |

Summary: **14 PASS, 4 REJECT**. Every VP row was executed from scratch. VP-08
and VP-13 included all accepted variants; VP-02 was retried exactly once as
directed; every later controlled retry stayed within the row's single-retry
limit.

## Cross-Row Browser And Security Evidence

The page-scoped browser request ledger contained 6,980 entries across the full
run. Its only local authority was `127.0.0.1:5174`; the other authorities were
the application's expected font CDNs. The ledger contained zero requests to
`127.0.0.1:5173`, `localhost:5173`, `127.0.0.1:3002`, or `localhost:3002`.
API requests stayed same-origin at 5174 and were proxied by the task-owned Vite
process to the explicitly configured fixture listeners. Fixture request logs
recorded the selected deterministic scenario and only local ports 3399-3406.
No Notion, Obsidian, Dapr, production identity, or provider endpoint appeared.

The console ledger contained 109 messages: 46 debug, 23 info, and 40 errors.
It contained zero canary matches. The errors were bounded RemoteSlot timeout and
abort messages during authenticated-shell rows while the task deliberately used
the 10-second fixture delay to capture VP-13/VP-14 pending states. That delay
also applies to fixture RSC responses and exceeds the Web RemoteSlot timeout, so
these are harness-delay residuals rather than additional selector findings.
They nevertheless mean this run is not console-clean and must not be presented
as an all-green browser acceptance.

All checked row viewports had no horizontal document overflow. Every checked
onboarding/setup surface had no visible interactive target below 44px. Reduced
motion was verified through `matchMedia`; VP-14's ready shell had zero elements
with a computed animation or transition duration above 0.01 seconds.

The deterministic canary was used only in mounted input state. It was cleared
after VP-03 and VP-12 failures and after VP-05 submission, and it never appeared
in browser storage, URL, document text after submission, or console output. The
fixture never returned invitation or recovery plaintext.

## Commands And Results

The command families used were:

```text
lsof -nP -iTCP:<port> -sTCP:LISTEN
COLLAB_BROWSER_FIXTURE_PORTS=3399,...,3406 COLLAB_BROWSER_FIXTURE_WORKSPACE_PORT=3400 node .../75-browser-fixture.mjs
COLLAB_*_ORIGIN=http://127.0.0.1:<isolated-port> npm --prefix apps/web/react run dev -- --host 127.0.0.1 --port 5174 --strictPort
orca tab create|close --json
orca exec --page <id> --command "cookies set collab_fixture <scenario> --url http://127.0.0.1:5174 --httpOnly --sameSite Strict" --json
orca goto|reload|eval|network|console --page <id> --json
orca exec --page <id> --command "set viewport <width> <height>" --json
orca exec --page <id> --command "set media reduced-motion|no-preference" --json
POST http://127.0.0.1:3399/__fixture/reset?fixture=<scenario>
```

Every isolated listener started successfully. The browser page replacement and
all row rejections are recorded above rather than hidden as harness success.

## Cleanup

- Reset every key in `.scenarioCatalog` through `POST /__fixture/reset`.
- Cleared local storage and session storage and verified both lengths were zero.
- Cleared the task page's cookies, including `collab_fixture`.
- Closed both task-created Orca browser pages; no previous CI browser tab was closed.
- Stopped only exec sessions 87717, 74047, 89695, and 15153, all created by this task.
- Verified 5174 and every fixture port 3399-3406 are free.
- Verified PID 2956 still owns 5173 and PID 3053 still owns 3002.

## Residuals And Verdict

The corrected matrix is not accepted. Required correction remains in four
places:

1. VP-02 must retain `onboarding-shell[pending]` with both route and status at
   390x844 under the explicit `vp-02` cookie.
2. VP-05 must expose literal `endpoint-field` and keep credential-form pending
   and success observable without advancing early.
3. VP-14 must make the pending-to-ready transition observable at the required
   390x844 viewport, not only at the embedded pane's pre-resize viewport.
4. VP-17 must add the accepted literal `description` slot without weakening the
   generic forbidden boundary.

A fresh independent run must re-execute all VP rows after those corrections.
The elevated-delay RSC timeout residual should also be removed by separating
targeted pending delays from the bounded null Flight responses before claiming
console-clean acceptance.

**REJECT.** Four accepted rows are contradicted by the current actual DOM or
exact-viewport transition evidence, and this run's console ledger is not clean.

## Coordinator Recovery Provenance Amendment — 2026-08-06

```text
execution_mode: orca_orchestration_coordinator_recovery
executor: independent corrected matrix validator; lifecycle settled by root coordinator
task_or_agent_ref: task_d4a9cf3ea41c / ctx_1759af697e41
started_at: 2026-08-05T14:32:12Z
completed_at: 2026-08-05T15:15:52.818Z
files_written: this report
provenance_check: Task result records coordinator settlement after completion capability was unavailable; no valid worker report is inferred
evidence_inspected: active plan, reports 79 and 86, fixture, manifest, notes, current source, full actual-DOM matrix, console/network, port, and cleanup ledgers
accepted_findings: fourteen accepted VP rows passed in the isolated run
rejected_or_non_applicable_findings: VP-02, VP-05, VP-14, and VP-17 plus console cleanliness were rejected
unresolved_or_stop_findings: bounded corrections and another fresh independent complete matrix were required
validation_refs: row table, console/network ledger, isolated-port ownership, and cleanup evidence in this report
residual_risk: coordinator-recovered lifecycle and the immutable REJECT decision remain historical inputs
```
