# Backend Restart Persistence Correction

Date: 2026-08-05

Decision: **ACCEPT for completion criterion 4 at the selected non-live boundary**

## Execution Provenance

```text
execution_mode: orca_orchestration
executor: Codex backend restart correction worker
task_or_agent_ref: task_90de092a7f91 / ctx_5b1815b2ceb6
worker_terminal: term_ddda9158-93ea-463e-979e-666ab11eaf51
repository_head: 6e86d98054b9519833d67aa66eeb4f639274bfb1
branch: judangs/develop-front-app
files_written:
  - e2e/tests/hardening/bootstrap-restart-persistence.test.ts
  - docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-completion-audit/40-backend-restart-correction.md
```

No live Notion, Obsidian, Dapr, Provenance, production identity, or production
secret-manager call ran. No product source or root configuration was edited.

## Accepted Finding

The backend audit's criterion 4 gap is corrected by
`e2e/tests/hardening/bootstrap-restart-persistence.test.ts`. The new `[P0]`
scenario no longer supplies a directory fake that always returns the expected
Team. It starts with an empty JSON provider file, mutates that file only when
the bootstrap provider operations run, closes the first service composition,
constructs a new provider object and a new Admin security-control composition,
and reads the recovered Team projection from the persisted provider file.

The scenario exercises the current production collaboration chain where it is
practical for a non-live test:

- `AdminSecurityApplicationService` claims bootstrap, tests and saves storage,
  provisions the directory, and completes bootstrap;
- `BootstrapProviderOrchestrationService` executes `team-storage`,
  `workspace-storage`, and `first-directory` in journal order;
- `ServerBootstrapProviderOperations` remains the concrete Admin provider
  fan-in, including exact storage-configuration matching, Team binding reuse,
  workspace service-identity transport, and bounded receipts;
- the current `ProvisionTeamDirectory` and `TeamSecurityDirectory` ports carry
  the test-local persisted provider behavior;
- the production SQLite control store and encrypted local secret store persist
  bootstrap state, storage permission, normal session, binding metadata, and
  credential reference material.

## Restart Evidence

The first composition creates all of the following in the initially empty
provider file:

- five Team resource bindings;
- the first administrator user;
- the first Team;
- the first owner membership;
- the first project and its work area;
- the workspace Team/project binding.

Before restart, the test asserts the exact persisted provider snapshot and
checks that the provider credential is absent from the file. It records the
normal-session row and verifies `storage:manage` for the first administrator.

The test then explicitly closes the first Admin composition. A second call to
the composition factory opens the same SQLite and provider paths with a new
file-backed provider instance, a new `ServerBootstrapProviderOperations`, and
a new Admin security-control composition. The restarted boundary proves:

- the entire provider snapshot is byte-model equivalent to the pre-restart
  projection;
- the same normal session record remains available through the original opaque
  session token;
- bootstrap status remains `ready`;
- the first administrator still has `storage:manage`;
- `readSession` returns the original authenticated projection;
- browser authority is re-derived from the persisted Team/user/owner/project
  rows and contains the same Team, project, owner role, and storage permission.

This joins directory persistence to control persistence in one executed
restart scenario. The earlier `TeamSecurityDirectory` that unconditionally
returned fixed rows is not used.

## Validation Evidence

All commands ran from the current dirty integration worktree with live-provider
flags unused.

| Command                                                                                                                                                                                              | Result                                                   |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `npm --prefix e2e run test -- tests/hardening/bootstrap-restart-persistence.test.ts`                                                                                                                 | **PASS** — 1 file, 1 test                                |
| `npm --prefix e2e run typecheck`                                                                                                                                                                     | **PASS** — TypeScript completed with no diagnostics      |
| `npx prettier --check e2e/tests/hardening/bootstrap-restart-persistence.test.ts docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-completion-audit/40-backend-restart-correction.md` | **PASS** — both assigned files use the repository format |

During implementation, the first focused run exposed that the local workspace
transport fixture copied more request fields than its persistence model owned,
including the request-local credential. The fixture was corrected to persist
an explicit Team/project/work-area record only, a disk-level credential
absence assertion was added, and the final focused and typecheck commands above
passed. This was test-fixture correction; no product source changed.

## Classification Update

Completion criterion 4 can move from **INSUFFICIENT** to **PROVEN** for the
required non-live restart integration boundary: the first administrator, Team,
project, storage permission, and session are created through the bootstrap
flow and survive reconstruction of both service and provider compositions.

## Residual Risk

- This evidence uses an isolated file-backed provider and injected non-live
  transports. It does not claim a live Notion or Obsidian stopped-process run.
- Obsidian first-file creation remains intentionally unsupported by the active
  plan and is unaffected by this correction.
- The provider fixture proves process-independent persisted state within one
  Node integration scenario; operating-system process supervision and external
  provider availability remain operational evidence outside this slice.

## Coordinator Provenance Amendment — 2026-08-06

This append-only block transcribes the authoritative Orca ledger and valid
worker report `msg_f24b2fb0c6af`; it does not change the technical decision.

```text
execution_mode: orca_orchestration
executor: Codex backend restart correction worker
task_or_agent_ref: task_90de092a7f91 / ctx_5b1815b2ceb6
started_at: 2026-08-05T11:34:02Z
completed_at: 2026-08-05T11:43:52.954Z
files_written: e2e/tests/hardening/bootstrap-restart-persistence.test.ts; this report
provenance_check: valid successful worker report msg_f24b2fb0c6af matches the task, dispatch, terminal, and files
evidence_inspected: active plan, reports 10 and 30, Admin/provider composition, and restart-persistence test evidence described above
accepted_findings: persisted bootstrap, directory, session, and storage-manage state survive fresh provider and Admin composition
rejected_or_non_applicable_findings: no live Notion, live Obsidian, or operating-system restart claim was accepted
unresolved_or_stop_findings: live-provider and operating-system supervision remain outside this bounded non-live slice
validation_refs: focused restart test; E2E typecheck; targeted Prettier recorded above
residual_risk: external-provider availability and process-supervision evidence remain operational residuals
```
