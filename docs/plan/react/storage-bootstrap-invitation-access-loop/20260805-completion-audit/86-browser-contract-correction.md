# Browser Contract Correction

Date: 2026-08-05

Decision: **IMPLEMENTED; FULL MATRIX REVALIDATION DEFERRED**

Report 79 is the authoritative correction input for this slice. The rejected
browser contracts were corrected in the Web application, the bounded fixture,
and the browser manifest without changing product authorization semantics or
the Display System. Per the implementation-smoke timebox, browser execution
covered VP-05/VP-06, one recovery case, and one permission route; it does not
claim a fresh VP-01..VP-18 acceptance decision. The next independent worker is
expected to rerun the complete matrix.

## Execution Provenance

```text
execution_mode: orca_orchestration
executor: browser contract correction implementer
task_ref: task_4edebe8dc8dc
dispatch_ref: ctx_8493a7316ede
run_ref: run_f01776ca46f6
started_at: 2026-08-05
completed_at: 2026-08-05T14:28:55Z
files_written:
  - apps/web/react/src/App.tsx
  - apps/web/react/src/application/queries/use-bootstrap-query.ts
  - apps/web/react/src/features/layout/frame/AppFrame.tsx
  - apps/web/react/src/features/layout/frame/app-frame.module.css
  - apps/web/react/src/features/onboarding/StartupGate.tsx
  - apps/web/react/src/features/onboarding/startup-gate.module.css
  - apps/web/react/src/pages/preset/preset-slot-content.tsx
  - apps/web/react/src/pages/preset/panels/storage/StoragePanel.tsx
  - apps/web/react/src/pages/preset/panels/storage/storage-panel.module.css
  - docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-completion-audit/75-browser-fixture.mjs
  - docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-completion-audit/76-browser-matrix-manifest.json
  - docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-completion-audit/77-browser-fixture-notes.md
  - docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-completion-audit/86-browser-contract-correction.md
```

The active plan, reports 50, 70, 79, and 84, fixture source, manifest, fixture
notes, architecture guidance, and current React source were inspected before
the correction. The task was later settled by coordinator recovery because the
worker completion capability was unavailable; no successful `worker_done` is
claimed.

## Corrections By Rejected Report 79 Row

| Row   | Correction and rationale                                                                                                                                                                                                                                                                                               |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VP-01 | The welcome heading now has an explicit keyboard handoff to the primary action, preserving the requested first meaningful focus transition. A native dispatched `Tab` keyboard event exercised the handoff; the Orca `keypress Tab` helper itself did not advance focus and remains a tool-specific revalidation note. |
| VP-03 | Setup unlock now exposes the honest `setup-unlock-form` identity and the heading, token-field, field-help, error-summary, and primary-action slots. Expired-token retry remains a retryable state rather than being relabelled.                                                                                        |
| VP-04 | The selected provider remains visibly successful while credential entry is active, and provider details have their own slot. This represents completed provider selection rather than an idle choice.                                                                                                                  |
| VP-05 | A successful connection test remains on the credential form until the user explicitly continues to schema review. Pending and success therefore remain observable; secret visibility is represented, sensitive selectors target the input directly, and secret/resource input state is cleared after success.          |
| VP-06 | Schema state is projected from the setup response. A terminal conflict produces `terminal-error`, compatible/missing/conflict resource rows remain distinct, and confirmation is disabled for the terminal condition.                                                                                                  |
| VP-07 | Administrator, team, and project field groups now have separate slots while retaining the real validation error state.                                                                                                                                                                                                 |
| VP-08 | Valid populated invitation rows report success; an unpopulated draft remains idle and the no-row variant remains empty.                                                                                                                                                                                                |
| VP-09 | Project summary is distinct from team summary, so the review contract no longer aliases two concepts to one node.                                                                                                                                                                                                      |
| VP-10 | Anonymous storage failure uses the shared retryable setup-recovery surface and deliberately omits protected actions.                                                                                                                                                                                                   |
| VP-11 | An authenticated principal with `storage:manage` receives the same recovery context plus the real storage-management panel. The capability check is independent of owner status.                                                                                                                                       |
| VP-12 | The manifest now checks `input[data-visual-sensitive="true"]`, matching the actual sensitive input contract and allowing a real fill/clear assertion.                                                                                                                                                                  |
| VP-14 | The fixture delays personal settings as well as workspace data so the pending shell is observable. The app frame applies reduced motion to itself and descendants using existing semantic styling.                                                                                                                     |
| VP-15 | `settings=team` opens the real team administration category for an owner. The URL selects an existing product category; the fixture parameter still controls data only.                                                                                                                                                |
| VP-16 | `settings=storage` opens the real storage category for a storage administrator. The panel exposes credential, diagnostics, configured-state, recovery, and status slots without granting team administration.                                                                                                          |
| VP-17 | A denied settings category renders the generic forbidden-state identity with return action, while retaining the requested resource identity.                                                                                                                                                                           |
| VP-18 | Expired setup now renders a retryable setup-recovery state containing the real setup unlock form, correlation context, retry action, and an empty sensitive input.                                                                                                                                                     |

VP-02 and VP-13 were already accepted by report 79 and were not redefined in
this correction. The RSC fixture endpoint now returns a bounded valid null
Flight model instead of an empty 204 response, removing the fixture-induced
client console parse error.

## Representative Browser Smoke

The smoke used Web port 5174 and fixture ports 3399-3406. Existing listeners
on CI ports 5173 and 3002 were recorded before the run, left untouched, and
still had the same PIDs after cleanup.

| Cluster               | Result                                                                                                                                                                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| VP-05 credential test | The browser reached the delayed `POST /bootstrap/storage/test` path and the corrected form stayed mounted. The timeboxed smoke did not independently capture both terminal DOM snapshots, so pending-to-success remains an explicit full-matrix revalidation item. |
| VP-06 schema conflict | **PASS** — terminal-error was visible; compatible, missing, and conflict resource states were distinct; required slots were present.                                                                                                                               |
| Recovery: VP-18       | **PASS** — retryable setup recovery, nested unlock form, recovery slots, and an empty sensitive input were present.                                                                                                                                                |
| Permission: VP-16     | **PASS** — the storage-management success route and all required slots were present, team administration success was absent, and the console was clean.                                                                                                            |

VP-01 received a bounded keyboard check in addition to the requested clusters:
a native page keyboard event moved focus from the welcome heading to its
primary action. Orca's synthetic `keypress Tab` left focus on the heading, so
the independent matrix runner should recheck this using its normal focus
driver rather than treating the helper discrepancy as acceptance evidence.

All task-owned Web and fixture processes were stopped. A final listener check
confirmed ports 5174 and 3399-3406 were free; CI ports 5173 and 3002 remained
untouched.

## Package Gates

| Command or check                                                                                         | Result                                                                                                                                                        |
| -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm --prefix apps/web/react run typecheck`                                                              | **PASS** — both Web TypeScript configurations completed with `--noEmit`.                                                                                      |
| `npm --prefix apps/web/react run lint`                                                                   | **PASS** — 0 errors and 3 retained unrelated warnings: two hook warnings in `ToolsPanel.tsx` and one Fast Refresh warning in `PresetToolRuntimeProvider.tsx`. |
| `npm --prefix apps/web/react run build`                                                                  | **PASS** — all five Vite stages completed; the existing client-chunk size advisory remained informational.                                                    |
| Focused Vitest run over HTTP client, session query, team-member resource, and team-member use case tests | **PASS** — 4 files, 8 tests.                                                                                                                                  |
| `node --check` on fixture 75 and `jq empty` on manifest 76                                               | **PASS**.                                                                                                                                                     |
| Targeted Prettier over the touched source, fixture, manifest, notes, and this report                     | **PASS**.                                                                                                                                                     |
| `git diff --check`                                                                                       | **PASS**.                                                                                                                                                     |

## Residuals And Disposition

The correction intentionally does not replace the independent visual-parity
decision required after a complete VP-01..VP-18 rerun. In particular, VP-05's
pending and success snapshots and VP-01's focus transition should be captured
again by the matrix worker. No task-owned runtime remains active, no CI-owned
listener was stopped, and no root workspace manifest, plan document, report
79, report 80, report 90, or report 99 was edited.

**IMPLEMENTED.** The source and deterministic browser contract now address the
rejections recorded in report 79. Acceptance of the complete browser matrix is
reserved for the next independent revalidation report.

## Coordinator Recovery Provenance Amendment — 2026-08-06

```text
execution_mode: orca_orchestration_coordinator_recovery
executor: browser contract correction implementer; lifecycle settled by root coordinator
task_or_agent_ref: task_4edebe8dc8dc / ctx_8493a7316ede
started_at: 2026-08-05T14:00:52Z
completed_at: 2026-08-05T14:31:41.056Z
files_written: the source, fixture, manifest, notes, and report file set enumerated in the original Execution Provenance block
provenance_check: Task result records coordinator settlement after worker completion capability was unavailable; the earlier contrary sentence is superseded above
evidence_inspected: active plan, reports 50, 70, 79, and 84, fixture and manifest, architecture guidance, current React source, package gates, smoke, and cleanup evidence
accepted_findings: bounded VP contract corrections and representative isolated smoke were implemented
rejected_or_non_applicable_findings: no complete-matrix acceptance or valid worker completion was claimed
unresolved_or_stop_findings: fresh independent complete-matrix validation remained required
validation_refs: targeted typecheck, lint, build, tests, Prettier, diff check, isolated smoke, and cleanup recorded above
residual_risk: coordinator-recovered lifecycle remains distinguishable from a worker report
```
