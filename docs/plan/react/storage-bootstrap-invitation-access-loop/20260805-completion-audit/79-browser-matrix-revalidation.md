# Isolated Browser Matrix Revalidation

Date: 2026-08-05

Decision: **REJECT**

## Scope And Provenance

- `execution_mode`: `orca_orchestration`
- `run_ref`: `run_f01776ca46f6`
- `task_ref`: `task_3501b67c34c6`
- `dispatch_ref`: `ctx_7c77a60ef8fb`
- `executor`: isolated browser matrix revalidator
- `browser`: Orca embedded browser
- `browser_page_id`: `6f02e8a1-a990-4bb3-8581-190e8b6533f2`
- `page_origin`: `http://127.0.0.1:5174`
- `files_written`: this report only

The active plan, the accepted Phase 5 design-readiness matrix, completion-audit
reports 50, 70, and 84, and fixture artifacts 75, 76, and 77 were read before
execution. The source of truth for row selection was
`76-browser-matrix-manifest.json`; the accepted row descriptions and scoring
order came from `30-phase5-design-readiness.md`.

No React source, fixture, manifest, plan, configuration, existing report, or
browser capture was written. No live Notion or Obsidian provider was contacted.
Only the manifest's deterministic `fixture-input-only` canary and nonsecret
fixture identities were used. No real invitation, bootstrap, credential, or
recovery plaintext was entered or captured.

## Runtime Ownership And Isolation

Preflight found the isolated validation ports free and preserved the existing
CI/CD listeners:

|      Port | Preflight owner                    | Post-cleanup owner | Disposition                           |
| --------: | ---------------------------------- | ------------------ | ------------------------------------- |
|      5173 | PID 2956, Woodpecker checkout Vite | same PID 2956      | preserved; no validation request sent |
|      3002 | PID 3053, `node dist/main.js`      | same PID 3053      | preserved; no validation request sent |
|      5174 | free, then task Vite PID 45682     | free               | task-owned Web stopped                |
| 3399-3406 | free, then task fixture PID 45575  | all free           | task-owned fixture stopped            |

The task-owned Vite process exposed these exact environment mappings:

```text
COLLAB_TEAM_HTTP_ORIGIN=http://127.0.0.1:3399
COLLAB_WORKSPACE_HTTP_ORIGIN=http://127.0.0.1:3400
COLLAB_CHAT_RSC_ORIGIN=http://127.0.0.1:3401
COLLAB_WORKSPACE_RSC_ORIGIN=http://127.0.0.1:3402
COLLAB_TEAM_RSC_ORIGIN=http://127.0.0.1:3403
COLLAB_REPORT_RSC_ORIGIN=http://127.0.0.1:3404
COLLAB_REPORT_HTTP_ORIGIN=http://127.0.0.1:3405
COLLAB_CHAT_HTTP_ORIGIN=http://127.0.0.1:3406
```

The Orca browser network ledger recorded the Web origin as 5174 and recorded
the proxy probes at that origin. It contained zero URLs on ports 5173 or 3002.
The fixture runtime's bounded request metadata recorded the matching local
ports: bootstrap on 3399, workspace revision on 3400, Chat RSC on 3401,
Workspace RSC on 3402, Team RSC on 3403, Report RSC on 3404, Report HTTP on
3405, and the Chat/socket boundary on 3406. Health reads passed on all eight
fixture listeners. This proves the browser remained on 5174, each proxy target
was isolated to 3399-3406, and the preserved CI/CD ports received no validation
traffic.

## VP-By-VP Evidence

`PASS` below means the row's complete selector/state/interaction contract was
observed. `REJECT` means one controlled attempt and at most one retry did not
materialize the accepted component, state, slot, focus, or motion contract.

| ID    | Applied contract                                                                               | Observed current evidence                                                                                                                                                                                                                                                                                            | Result     |
| ----- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| VP-01 | 1440x900, light/Midnight, Pretendard/default, normal; Welcome default and focus                | Exact viewport/preferences, `onboarding-welcome[idle]`, `welcome-primary-action`, no overflow, and heading focus were present. Both Orca Tab attempts left focus on the programmatically focused `h1` instead of advancing to the primary action.                                                                    | **REJECT** |
| VP-02 | 390x844, light/Ivory, System UI/comfortable, reduced; Welcome wrapping and pending branch      | Welcome idle and `welcome-primary-action` were followed by `onboarding-shell[pending]` with `route` and `status`; settled state reached storage choice. Exact viewport/preferences, reduced motion, 44px targets, and no overflow passed.                                                                            | **PASS**   |
| VP-03 | 834x1112, dark/Midnight, SUIT/default; unlock error and summary focus                          | Error and alert focus appeared, but current identity was `setup-unlock[retryable-error]`, not `setup-unlock-form`; slots were `bootstrap-token-field` rather than `token-field`, and `field-help` was absent.                                                                                                        | **REJECT** |
| VP-04 | 390x844, dark/Cobalt, Noto Sans KR/comfortable, reduced; provider selected/disabled            | Current `storage-provider-choice` and `credential-connection-form` remained `idle`, not the required `success`; `provider-details` was absent. The disabled Obsidian control existed, targets/overflow/motion passed.                                                                                                | **REJECT** |
| VP-05 | 1440x900, light/Sage, Pretendard/compact; credential test pending/success                      | Pending appeared on `credential-connection-form`, but success replaced it with `schema-review-panel[success]` instead of retaining the required credential success state. The manifest sensitive selector also expects a descendant input while current inputs carry `data-visual-sensitive` on the input itself.    | **REJECT** |
| VP-06 | 834x1112, dark/Aurora, System UI/default, reduced; compatible/missing/terminal schema conflict | Fixture payload contained a terminal schema conflict, but the UI rendered `schema-review-panel[success]`; resource rows were uniformly `review-required` and no `terminal-error` state materialized.                                                                                                                 | **REJECT** |
| VP-07 | 390x844, light/Rose, SUIT/comfortable, reduced; team/project validation error                  | The invalid submit reached `team-project-form[retryable-error]`, focused its alert, and passed target/overflow/motion checks. Accepted aggregate slots `administrator-fields`, `team-fields`, and `project-fields` were absent; only field-specific slots were present.                                              | **REJECT** |
| VP-08 | 1440x900, dark/Ember, Noto Sans KR/compact; invitation rows empty and populated                | Empty variant reached `invitation-member-list[empty]`. A deterministic populated row reached `invitation-member-list[idle]`, not required `success`; row values remained local and absent from storage.                                                                                                              | **REJECT** |
| VP-09 | 834x1112, light/Midnight, Pretendard/default; review and completion pending                    | Completion reached `setup-review[pending]` with live status, then bounded `retryable-error` and focused alert. Required `project-summary` was absent; project content is combined into `team-summary`.                                                                                                               | **REJECT** |
| VP-10 | 390x844, dark/Midnight, System UI/comfortable, reduced; public storage-error guidance          | Current route was `storage-error-state[terminal-error]`, not `setup-recovery-state[retryable-error]`; only `route`, `heading`, and `return-action` appeared. Protected action was absent as required.                                                                                                                | **REJECT** |
| VP-11 | 1440x900, dark/Cobalt, Pretendard/default, reduced; storage-admin protected recovery           | Current route again rendered `storage-error-state[terminal-error]`; neither `setup-recovery-state` nor `storage-management-panel` appeared. Independent read-only permission evidence later proved storage access for the storage-admin profile.                                                                     | **REJECT** |
| VP-12 | 834x1112, light/Ivory, Noto Sans KR/comfortable; generic invitation failure                    | Current component reached `invitation-code-entry[retryable-error]`, but the manifest's sensitive selector did not select the current input, so the required canary interaction produced the local required-field error and no redemption request after one retry. Generic server rejection was therefore not proven. | **REJECT** |
| VP-13 | 1440x900, light/Midnight, System UI/compact; project loading/empty/selection                   | Controlled retry captured `project-context[loading]` with `status`; other variants captured `empty` with `empty-state` and `success` with `project-list`/`primary-action`. Exact viewport, focus, targets, and overflow passed.                                                                                      | **PASS**   |
| VP-14 | 390x844, dark/Aurora, SUIT/default, reduced; ready transition and first shell frame            | The ready-frame mobile menu was present, but no `onboarding-shell[pending]`, `route`, or `status` selector appeared before or after settlement. Computed reduced-motion scan also found 21-23 animated/transitioning shell descendants.                                                                              | **REJECT** |
| VP-15 | 1440x900, light/Sage, Pretendard/default; owner without storage permission                     | Root route and settings-open retry exposed no `team-administration`, `member-administration`, or `invitation-administration` components. Read-only boundary checks were correct: team members/invitations 200, storage 403, and storage panel absent.                                                                | **REJECT** |
| VP-16 | 1440x900, dark/Ember, Pretendard/default; storage admin without owner                          | Root route and settings-open retry exposed no `storage-management-panel`. Read-only boundary checks were correct: storage 200, team members/invitations 403, and team administration absent.                                                                                                                         | **REJECT** |
| VP-17 | 834x1112, light/Rose, System UI/comfortable, reduced; direct protected route forbidden         | Root route and settings-open retry exposed no `forbidden-state`. Read-only requests to storage, team members, and invitations all returned 403, but the required visual forbidden component/slots did not materialize.                                                                                               | **REJECT** |
| VP-18 | 390x844, dark/Midnight, Noto Sans KR/compact, reduced; setup expiry and safe resume            | Current route was `setup-recovery-state[terminal-error]` only. Required retryable state, `setup-unlock-form`, severity/description/retry/correlation slots, and an empty sensitive selector were absent.                                                                                                             | **REJECT** |

Summary: **2 PASS, 16 REJECT**. Every VP ID was executed and classified.

## Cross-Row Checks

### Display combinations, overflow, targets, and motion

The accepted light themes (Midnight, Ivory, Sage, Rose) and dark themes
(Midnight, Ivory, Sage, Aurora, Ember, Cobalt, Rose) were crossed with all four
fonts and all three type scales. The automated Welcome sweep executed 132
legal combinations at each of 390x844, 834x1112, and 1440x900: **396
combinations, zero document-overflow or sub-44px control failures**.

Every VP row additionally applied its manifest viewport, mode/theme, font,
scale, and motion preference before interaction. Onboarding/setup rows reported
no overflow and no sub-44px interactive target. Reduced-motion scans passed on
the onboarding/setup surfaces but failed on VP-14's authenticated shell as
recorded above.

### Permission separation

The same-origin read-only matrix produced:

| Profile                      | `/admin/storage` | team members | team invitations |
| ---------------------------- | ---------------: | -----------: | ---------------: |
| owner, no `storage:manage`   |              403 |          200 |              200 |
| member with `storage:manage` |              200 |          403 |              403 |
| observer                     |              403 |          403 |              403 |

The server-side fixture projection therefore kept owner and storage authority
independent even though the required VP-15 through VP-17 visual components did
not materialize.

### Sensitive values and persistence

The deterministic canary was present only in mounted input state. While
populated it was absent from local storage, session storage, and the URL. After
reload the invitation input was empty and the canary was absent from document
text, both browser-storage mechanisms, and the URL. Fixture reset requests were
sent for every scenario, and browser local storage, session storage, and
cookies were cleared before server shutdown.

The fixture deliberately never returns recovery or invitation plaintext for
completion. Dismissal of a real recovery handoff therefore cannot be claimed
from this fixture; reload clearing of the invitation plaintext boundary is the
authoritative executable proof available here.

### Console and allowed dynamic data

Dynamic fixture names, IDs, counts, timestamps, and the safe correlation ID
were treated as allowed data and not visual drift. No canary or secret appeared
in console output. Authenticated shell rows emitted repeated React RSC
`Connection closed` errors because the fixture intentionally returns empty
`text/x-component` responses; these affected sidebar navigation/current-user,
document-viewer, and deadline boundaries. They are fixture-bound first-frame
limitations, but they also prevent console-clean acceptance of the ready rows.

## Commands And Results

The validation used these command families with the explicit browser page ID:

```text
orca status --json
orca orchestration task-list --run run_f01776ca46f6 --json
orca orchestration dispatch-show --task task_3501b67c34c6 --json
lsof -nP -iTCP:<port> -sTCP:LISTEN
COLLAB_BROWSER_FIXTURE_PORTS=3399,...,3406 COLLAB_BROWSER_FIXTURE_WORKSPACE_PORT=3400 node .../75-browser-fixture.mjs
COLLAB_*_ORIGIN=http://127.0.0.1:<isolated-port> npm --prefix apps/web/react run dev -- --host 127.0.0.1 --port 5174 --strictPort
orca goto|snapshot|click|fill|keypress|eval|network|console --page 6f02e8a1-a990-4bb3-8581-190e8b6533f2 ... --json
curl http://127.0.0.1:<3399-3406>/__fixture/health
POST /__fixture/reset?fixture=<scenario>
```

All isolated listener health checks and browser proxy probes completed. The
Chat/socket boundary intentionally returned 404 for its HTTP polling probe;
the other explicit proxy probes returned 200 or the fixture's intentional RSC 204. The browser ledger contained no CI/CD-port request.

## Cleanup

- Reset every scenario in the fixture catalog.
- Cleared Orca browser cookies, local storage, and session storage.
- Stopped only task-owned Vite PID 45682 and fixture PID 45575 through their
  original bounded sessions.
- Verified 5174 and 3399-3406 are free.
- Verified preserved PIDs 2956 and 3053 still own 5173 and 3002 respectively.

## Residual Risks And Required Correction

Criterion 19 is not proven. The immediate blockers are current selector/state
drift in VP-03 through VP-12 and VP-18, missing authenticated visual routes for
VP-14 through VP-17, VP-01 keyboard progression, and console-noisy empty RSC
responses. The fixture/manifest sensitive selector for invitation input also
does not match current DOM placement.

The fixture selector cookie was set to the explicit manifest scenario before
each navigation because repeated same-origin routes can retain an earlier
scenario cookie. This uses only the documented nonsecret fixture selector and
is recorded rather than hidden as a harness detail.

The next correction should reconcile current source and manifest selectors,
make every accepted route reachable without test-only DOM synthesis, represent
schema conflict/expiry/recovery states honestly, and provide bounded RSC
payloads or a capture mode that is console-clean. A new independent browser
run must then re-execute all VP rows; this report does not permit a partial
acceptance claim.

## Verdict

**REJECT.** Port isolation, permission separation, deterministic preference
application, the 396-combination overflow/target sweep, and invitation reload
clearing are proven. The accepted VP-01 through VP-18 visual matrix is not:
sixteen rows failed their complete current component/state/slot or interaction
contract.

## Coordinator Recovery Provenance Amendment — 2026-08-06

This task was manually settled after its worker completion capability was
unavailable. The amendment records coordinator recovery and does not claim a
valid `worker_done`.

```text
execution_mode: orca_orchestration_coordinator_recovery
executor: independent isolated browser validator; lifecycle settled by root coordinator
task_or_agent_ref: task_3501b67c34c6 / ctx_7c77a60ef8fb
started_at: 2026-08-05T13:28:52Z
completed_at: 2026-08-05T14:00:09.741Z
files_written: this report
provenance_check: Task and Dispatch were coordinator-settled after report and cleanup inspection; no valid worker report exists and none is inferred
evidence_inspected: active plan, reports 70 and 77, fixture 75, manifest 76, current source, actual-DOM browser execution, and isolated-port ledgers
accepted_findings: port isolation, permission separation, deterministic preferences, sweep coverage, and invitation reload clearing
rejected_or_non_applicable_findings: sixteen VP rows rejected their full selector or interaction contract; no live-provider claim applied
unresolved_or_stop_findings: bounded source correction and a fresh independent full matrix were required
validation_refs: row evidence, browser console/network ledger, port ownership, and cleanup evidence in this report
residual_risk: manually settled lifecycle and rejected matrix remain immutable historical inputs
```
