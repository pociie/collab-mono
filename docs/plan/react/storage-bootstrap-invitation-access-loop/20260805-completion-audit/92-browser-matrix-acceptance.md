# Browser Matrix Acceptance Revalidation

Date: 2026-08-06

Decision: **REJECT**

## Execution Provenance

```text
execution_mode: orca_orchestration_dispatched_worker
executor: independent browser matrix validator
run_ref: run_f01776ca46f6
task_ref: task_511d391e247f
dispatch_ref: ctx_df57d718d240
assignee_terminal: term_754e84fd-7f03-4cc4-ab7a-156fc5673e23
coordinator_terminal: term_33a7f401-c4f8-4130-8519-cfc7149171de
dispatch_created_at: 2026-08-05T15:23:32Z
started_at: 2026-08-05T15:23:32Z
completed_at: 2026-08-05T15:49:10Z
orca_runtime_id: 45db2b8c-028b-438e-ab6c-1a00a238b4e5
orca_app_version: 1.4.168
browser: Orca embedded browser
browser_page_id: 06300c8a-e926-47e7-9bec-cc77d7f091ca
fixture_exec_session: 18424
vite_exec_session: 6615
files_written:
  - docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-completion-audit/92-browser-matrix-acceptance.md
```

The active plan, report 88, correction report 89, fixture 75, manifest 76,
fixture notes 77, the Phase 5 design-readiness source, and the current React
implementation were inspected before execution. The manifest source of truth
was read directly from `.visualParity[]` and the corresponding
`.scenarioCatalog[scenario]` entries. Report 88's row verdicts were not used as
acceptance evidence; every row and variant below was independently exercised
on the new page ID above.

Only this report was written. No source, fixture, manifest, plan, existing
report, package file, or runtime configuration was edited. Input interactions
used only the manifest's deterministic synthetic values, including
`fixture-input-only`; no real token, credential, invitation, recovery value,
provider response, or user data was entered or captured.

## Runtime Ownership And Isolation

Read-only listener preflight found the isolated lane free and recorded the
pre-existing CI/CD owners without sending validation traffic to them:

| Surface                       | Preflight | Task ownership                          | Final state             |
| ----------------------------- | --------- | --------------------------------------- | ----------------------- |
| CI Web `127.0.0.1:5173`       | PID 2956  | not owned; never signalled or requested | same PID 2956 listening |
| CI Admin `*:3002`             | PID 3053  | not owned; never signalled or requested | same PID 3053 listening |
| Web `127.0.0.1:5174`          | free      | exec session 6615; Vite PID 5001        | free                    |
| Fixture `127.0.0.1:3399-3406` | all free  | exec session 18424; fixture PID 4962    | all free                |

The fixture used the required independent clocks:

```text
COLLAB_BROWSER_FIXTURE_PORTS=3399,3400,3401,3402,3403,3404,3405,3406
COLLAB_BROWSER_FIXTURE_WORKSPACE_PORT=3400
COLLAB_BROWSER_FIXTURE_DELAY_MS=10000
COLLAB_BROWSER_FIXTURE_RSC_DELAY_MS=0
```

Vite used `--host 127.0.0.1 --port 5174 --strictPort` and all documented
origins: Team HTTP 3399, Workspace HTTP 3400, Chat RSC 3401, Workspace RSC
3402, Team RSC 3403, Report RSC 3404, Report HTTP 3405, and Chat HTTP 3406.
No fallback or proxy target referenced 5173 or 3002.

The page was created at `about:blank`, warmed only to the task origin via
`http://127.0.0.1:5174/favicon.ico`, and then used with its explicit page ID.
Before every row, retry, or variant, the runner set the required viewport,
stored display preferences, applied motion emulation, and finally set the
literal HttpOnly `collab_fixture` cookie before navigation. Exact viewports
were reapplied after longer interactions because Orca can report the physical
pane size after navigation; pending evidence was captured only after the
required pre-navigation setup and, where needed, an immediate exact-viewport
reapplication.

## VP-01 Through VP-18 Evidence

| Row   | Independent browser evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Result   |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| VP-01 | At 1440x900 light/Midnight, Pretendard/default, normal motion, `onboarding-welcome[idle]` and `welcome-primary-action` were present. Native heading `Tab` handling moved focus to the primary action; horizontal overflow and sub-44px visible targets were both zero.                                                                                                                                                                                                       | **PASS** |
| VP-02 | Both the initial run and the explicitly required one controlled retry used the literal `vp-02` cookie at 390x844 light/Ivory, System UI/comfortable, reduced motion. Both captured `onboarding-shell[pending]` with `route` and `status`, no overflow, then transitioned to `onboarding-welcome[idle]` with `welcome-primary-action`.                                                                                                                                        | **PASS** |
| VP-03 | At 834x1112 dark/Midnight, SUIT/default, normal motion, the real welcome/unlock interaction produced `setup-unlock-form[retryable-error]`. All five required slots existed, focus moved to `error-summary`, the sensitive input cleared, and the canary was absent from document text and browser storage.                                                                                                                                                                   | **PASS** |
| VP-04 | At 390x844 dark/Cobalt, Noto Sans KR/comfortable, reduced motion, the real unlock transition reached `storage-provider-choice[success]`. The disabled option and all five provider slots were present; exact-viewport overflow was zero and the checked setup controls met the 44px minimum.                                                                                                                                                                                 | **PASS** |
| VP-05 | At 1440x900 light/Sage, Pretendard/compact, normal motion, two sensitive inputs were populated only with the canary and the real test action was used. `credential-connection-form[pending]` was captured with literal `endpoint-field`, secret, action, and status; without clicking the success action, the same form then reached `success`, both sensitive values became empty, all applicable success slots remained, and schema review was still absent.               | **PASS** |
| VP-06 | At 834x1112 dark/Aurora, System UI/default, reduced motion, `schema-review-panel[terminal-error]` exposed compatible, missing, and conflict rows, every required slot, and a disabled confirm action. Overflow was zero.                                                                                                                                                                                                                                                     | **PASS** |
| VP-07 | At 390x844 light/Rose, SUIT/comfortable, reduced motion, five deterministic nonsecret fields enabled the real server submission. The fixture validation failure produced `team-project-form[retryable-error]`, all grouped slots, `error-summary` focus, and zero overflow.                                                                                                                                                                                                  | **PASS** |
| VP-08 | The empty and populated variants each received their literal cookie and full pre-navigation display setup at 1440x900 dark/Ember, Noto Sans KR/compact, normal motion. Empty exposed `empty-state` and `add-action`; populated used the real add-row interaction, reached `success` with list/row/remove slots and role `member`, and issued no invitation.                                                                                                                  | **PASS** |
| VP-09 | At 834x1112 light/Midnight, Pretendard/default, normal motion, the real empty-invitation continuation reached review. The real completion action exposed `setup-review[pending]` with all six required slots, then the bounded fixture result became `retryable-error`, focused `error-summary`, and retained zero overflow.                                                                                                                                                 | **PASS** |
| VP-10 | At 390x844 dark/Midnight, System UI/comfortable, reduced motion, anonymous storage failure rendered `setup-recovery-state[retryable-error]` with the five public slots and no `protected-action`; overflow was zero.                                                                                                                                                                                                                                                         | **PASS** |
| VP-11 | At 1440x900 dark/Cobalt, Pretendard/default, reduced motion, the storage-administrator session rendered retryable recovery plus `storage-management-panel`, including protected action, diagnostics, recovery action, and status. Team-administration success was absent and overflow was zero.                                                                                                                                                                              | **PASS** |
| VP-12 | At 834x1112 light/Ivory, Noto Sans KR/comfortable, normal motion, rejected redemption produced `invitation-code-entry[retryable-error]`, all five slots, `error-summary` focus, and an empty input. Reload and re-entry again showed an empty input; the canary was absent from text, URL, local/session storage, and console.                                                                                                                                               | **PASS** |
| VP-13 | Loading, empty, and selection variants each received their own literal cookie and full pre-navigation display setup at 1440x900 light/Midnight, System UI/compact, normal motion. The first loading capture reported the physical Orca pane; its single controlled retry captured exact 1440x900 `project-context[loading]` plus status. Empty exposed empty-state/action, selection exposed success/list/action, and all exact captures had zero overflow.                  | **PASS** |
| VP-14 | At exact 390x844 dark/Aurora, SUIT/default, reduced motion, `onboarding-shell[pending]` with route/status transitioned to the required mobile-menu ready frame. The transition was console-clean, had zero overflow and zero animated elements, but the required `button[aria-label="메뉴 열기"]` target measured only 32x32px; seven additional visible first-frame controls also had a dimension below 44px. This contradicts the accepted narrow-control minimum of 44px. | **FAIL** |
| VP-15 | At 1440x900 light/Sage, Pretendard/default, normal motion, the owner session exposed team, member, and invitation administration success with all four required slots. Storage management was absent and overflow was zero.                                                                                                                                                                                                                                                  | **PASS** |
| VP-16 | At 1440x900 dark/Ember, Pretendard/default, normal motion, the independent storage administrator exposed `storage-management-panel[success]` with all five required slots. Team-administration success was absent and overflow was zero.                                                                                                                                                                                                                                     | **PASS** |
| VP-17 | At 834x1112 light/Rose, System UI/comfortable, reduced motion, the direct protected route exposed `forbidden-state[forbidden]` with heading, literal `description`, and return action. Focus landed on the heading; neither protected administration success surface leaked and overflow was zero.                                                                                                                                                                           | **PASS** |
| VP-18 | At 390x844 dark/Midnight, Noto Sans KR/compact, reduced motion, expired setup rendered `setup-recovery-state[retryable-error]` with nested `setup-unlock-form`, all five recovery slots, and an empty sensitive input. Overflow and sub-44px checked setup targets were both zero.                                                                                                                                                                                           | **PASS** |

Summary: **17 PASS, 1 FAIL**. Every accepted VP row was executed from scratch;
VP-08 and VP-13 included every manifest variant. VP-02 used its required single
retry, VP-13 loading used one controlled exact-viewport retry, and no other row
used a controlled retry.

## Page-Scoped Console, Network, And Sensitive Evidence

The explicit page's Orca network ledger contained 7,205 requests. Its only
authorities were `http://127.0.0.1:5174`, jsDelivr, Google Fonts, and Google
font assets. It contained zero requests to either loopback or localhost on
5173/3002 and zero URLs containing the canary. Same-origin API requests were
proxied only by the task-owned Vite runtime to the isolated fixture listeners.

The page console ledger contained 72 entries: 48 debug and 24 info. Excluding
ordinary debug/info, the actionable console count was zero; there were no
warnings or errors, no RemoteSlot timeout residual, and no canary occurrence.
The network's expected bounded non-2xx responses were consumed by the tested
failure/permission routes without producing console errors.

Fixture stdout recorded task traffic on local ports 3399, 3400, 3402, and 3403;
all eight fixture ports were owned and available for the configured proxy map.
Pre-existing non-task browser tabs already pointed at 5174 also began polling
the newly started task runtime (principally the old `vp-16` page). Those tabs
were not closed or used as evidence. The explicit page-scoped Orca ledger,
literal cookies, selected DOM state, and fresh page ID isolate this matrix's
acceptance evidence from that unrelated polling.

The canary was present only transiently in mounted form state. VP-03, VP-05,
and VP-12 cleared it after submission; VP-12 also proved reload clearing. No
canary entered URLs, console output, local/session storage, or post-submit
document text. No screenshot was persisted while a sensitive field or dynamic
invitation row was populated.

## Commands And Results

The principal command families were:

```text
lsof -nP -iTCP:<port> -sTCP:LISTEN
COLLAB_BROWSER_FIXTURE_PORTS=3399,...,3406 COLLAB_BROWSER_FIXTURE_WORKSPACE_PORT=3400 COLLAB_BROWSER_FIXTURE_DELAY_MS=10000 COLLAB_BROWSER_FIXTURE_RSC_DELAY_MS=0 node .../75-browser-fixture.mjs
COLLAB_TEAM_HTTP_ORIGIN=http://127.0.0.1:3399 ... COLLAB_CHAT_HTTP_ORIGIN=http://127.0.0.1:3406 npm --prefix apps/web/react run dev -- --host 127.0.0.1 --port 5174 --strictPort
orca tab create --url about:blank --json
orca exec --page <id> --command "set viewport <width> <height>" --json
orca eval --page <id> --expression '<display preference/storage operation>' --json
orca exec --page <id> --command "set media reduced-motion|no-preference" --json
orca exec --page <id> --command "cookies set collab_fixture <scenario> --url http://127.0.0.1:5174 --httpOnly --sameSite Strict" --json
orca goto|reload|wait|eval --page <id> --json
orca network|console --page <id> --json
POST http://127.0.0.1:3399/__fixture/reset?fixture=<scenario>
```

All isolated listeners started successfully. One warm-up `favicon.ico` request
returned 404 as expected. The explicit VP-02 retry reproduced the corrected
pending-to-Welcome transition; the VP-13 retry corrected only Orca's reported
capture viewport and did not change product state. No fetch query or fixture
query parameter was used as a selector substitute.

## Cleanup

- Reset all 31 keys in `.scenarioCatalog` via the fixture reset endpoint; all
  returned HTTP 204.
- Cleared local storage and session storage and verified both lengths were zero.
- Cleared page cookies and verified the page cookie list was empty.
- Closed only task-created page `06300c8a-e926-47e7-9bec-cc77d7f091ca`; eight
  pre-existing tabs remained open.
- Stopped only task exec sessions 6615 and 18424.
- Verified 5174 and every fixture port 3399-3406 were free afterward.
- Verified PID 2956 still owned 5173 and PID 3053 still owned 3002.

## Residual And Final Finding

The four corrections named by report 89 now pass independently: VP-02 exposes
exact-viewport pending route/status, VP-05 retains credential pending and
success with literal `endpoint-field`, VP-14 exposes its exact-viewport
pending-to-ready transition without RSC console noise, and VP-17 exposes the
literal `description` slot.

The matrix nevertheless fails one accepted accessibility constraint. The
required VP-14 ready-frame menu control is explicitly styled and measured at
32x32px under the narrow 390x844 viewport, below the design-readiness
contract's 44px minimum. Because this contradiction is in the independently
executed accepted row rather than in fixture timing or selector translation,
browser acceptance remains withheld pending a bounded target-size correction
and fresh complete-matrix revalidation.

## Coordinator Provenance Amendment — 2026-08-06

```text
execution_mode: orca_orchestration_dispatched_worker
executor: independent browser matrix validator
task_or_agent_ref: task_511d391e247f / ctx_df57d718d240
started_at: 2026-08-05T15:19:44Z
completed_at: 2026-08-05T15:49:45.411Z
files_written: this report
provenance_check: valid successful worker report msg_79f748c22a9d matches the task, dispatch, terminal, report, and preserved REJECT outcome
evidence_inspected: active plan, reports 88 and 89, fixture, manifest, notes, current source, complete matrix, console/network, port, and cleanup evidence
accepted_findings: seventeen VP rows and all recorded variants passed independently
rejected_or_non_applicable_findings: VP-14 rejected the 32x32 mobile menu target; no live-provider claim applied
unresolved_or_stop_findings: bounded narrow target-size correction and fresh complete-matrix revalidation were required
validation_refs: explicit VP table, page-scoped console/network proof, sensitive clearing, CI isolation, and cleanup evidence in this report
residual_risk: report remains immutable rejection input even after later source correction
```
