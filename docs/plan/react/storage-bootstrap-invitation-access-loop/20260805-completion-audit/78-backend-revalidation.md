# Backend Completion Revalidation

Date: 2026-08-05

Decision: **ACCEPT**

Completion criteria 4 and 10 are proven at the selected non-live boundary after
the backend correction. The restart scenario reconstructs provider-backed Team
and project state through fresh provider and Admin compositions, and the current
authorization sources fail closed with the status split now stated by the
active plan.

## Execution Provenance

```text
execution_mode: orca_orchestration
executor: Codex independent backend revalidation worker
task_or_agent_ref: task_5ad85857fe9e / ctx_97d273fdf89e
worker_terminal: term_94126861-a0c2-4d81-9082-521d290dad0b
repository_head: 6e86d98054b9519833d67aa66eeb4f639274bfb1
branch: judangs/develop-front-app
completed_at: 2026-08-05T20:49:18+09:00
files_written:
  - docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-completion-audit/78-backend-revalidation.md
```

The active plan, retained reports 10 and 40, the 546-line restart test, current
Admin and Board authorization sources, and the relevant tests were read in
full or in their complete relevant source sections. Retained reports were used
as finding pointers rather than substituted for current source or fresh command
evidence. No live Notion, Obsidian, Dapr, Provenance, production identity, or
production secret-manager operation ran. Product source, tests, plan, existing
reports, and configuration were not edited.

## Current Criterion Wording

The active plan currently requires:

- Criterion 4: `First administrator, team, project, storage permission, and
session survive service restart.`
- Criterion 10: `An authenticated non-storage administrator receives 403 from
every browser-facing /admin/storage* mutation even when bypassing the UI;
protected setup and internal-service storage routes separately reject
missing setup/service authority with 401 and dispatch no mutation.`

This wording resolves report 10's earlier contract conflict: setup and internal
service routes are no longer included in the browser-facing `403` clause.

## Criterion 4: PROVEN

### Empty state and real orchestration

`e2e/tests/hardening/bootstrap-restart-persistence.test.ts` constructs a new
temporary provider path for every run (`:138-145`). `FileBackedProvider`
materializes `emptyProviderState()` only when that path does not exist
(`:244-250,495-505`), and that state has empty resource, user, Team,
membership, project, work-area, and workspace collections.

The test does not write expected rows before bootstrap. It claims bootstrap,
tests and saves storage, provisions the directory, and completes bootstrap
through the real `AdminSecurityApplicationService` surface (`:39-85`). The
composition injects a forwarding `BootstrapProviderOperations` port into the
real Admin security-control composition, then attaches the production
`ServerBootstrapProviderOperations` implementation (`:148-197`). That
production fan-in checks the persisted storage configuration and routes the
three journal steps to Team storage, Workspace storage, and first-directory
provisioning (`server-bootstrap-provider-operations.ts:57-60,127-143,215-250`).
The real `BootstrapProviderOrchestrationService` owns the ordered
`team-storage`, `workspace-storage`, `first-directory` loop and records each
result before continuing (`bootstrap-provider-orchestration.service.ts:42-46,
127-142`).

The injected non-live provider mutates its file only from those production
fan-in calls: Workspace extracts only Team/project/work-area fields from the
request (`bootstrap-restart-persistence.test.ts:252-280`), Team storage writes
bindings (`:321-363`), and directory provisioning upserts the actual port input
for the user, Team, membership, project, and work areas (`:365-432`). The
`expectedProviderState()` function at `:507-545` is only an assertion oracle.
It is never returned by `teamSecurityDirectory()`, which rereads and projects
the current JSON provider state at `:295-318`; therefore the rejected static
expected-row fake from report 10 is not present.

### Restart reconstruction and credential safety

Before restart, the test asserts the complete provider projection and that the
raw provider credential is absent from the provider file (`:87-94`). It closes
the first Admin composition and calls the factory again over the same SQLite
and JSON paths (`:96-103`). The factory creates a new `FileBackedProvider`, a
new `ServerBootstrapProviderOperations`, and a new Admin security-control
composition each time (`:148-197`); the distinct provider instance assertion at
`:105` prevents an in-memory reuse interpretation.

The fresh composition then proves byte-model-equivalent provider state, the
same persisted normal-session row, `ready` bootstrap state,
`storage:manage`, the original authenticated session projection, and browser
authority reconstructed from the persisted first administrator, Team owner
membership, and project (`:99-128`). The provider file deliberately persists
no credential field, and the disk canary assertion rejects credential leakage.

Fresh execution passed the restart scenario: **1 file, 1 test**.

## Criterion 10: PROVEN

### Browser-facing `/admin/storage*` mutations

The complete current route inventory contains four mutations in Admin and four
in Board:

| Runtime | Mutations                                                                                         | Guard before validation or dispatch                                                                                                                                     |
| ------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Admin   | `POST /admin/storage`, `/admin/storage/configure`, `/admin/storage/test`, `/admin/storage/reload` | Each calls `requireStorageAdministrator(request, true)` before adapter validation or `commandBus.execute` (`admin.controller.ts:81-141`).                               |
| Board   | `POST /admin/storage`, `/admin/storage/configure`, `/admin/storage/test`, `/admin/storage/reload` | Each calls `mutationAuthority(request)` and `requireStorageManager(authority)` before adapter validation or `commandBus.execute` (`board/admin.controller.ts:138-198`). |

Admin resolves server-derived authority, enforces exact browser Origin, and
returns `403 auth.forbidden` when the authenticated browser authority lacks
`storage:manage` (`admin.controller.ts:144-165`). Board's mutation resolver
enforces exact Origin, and `requireStorageManager` accepts only browser
authority with `storage:manage`; its coarse denial is `403 auth.forbidden` for
an authenticated browser (`board-authorization.service.ts:35-52,89-93,
182-190`; `board-authorization.ts:57-59`). Because every method executes these
guards before any mutation command, an authenticated Team owner or other
non-storage administrator cannot dispatch a mutation. The focused tests also
confirm owner/storage-admin separation, safe `403` mapping, Origin enforcement,
and zero command/query dispatch on the exercised denials.

### Separate setup and internal-service `401` gates

`POST /bootstrap/storage/test` reads only the path-scoped setup cookie and maps
an expired/missing setup outcome to `401 bootstrap.setup-expired`
(`bootstrap.controller.ts:145-166`). The application returns `expired`
immediately when the setup token is absent, before normalization, provider
testing, or secret persistence (`admin-security-application.service.ts:320-348`).
The provider orchestration additionally checks the setup session before calling
its provider port (`bootstrap-provider-orchestration.service.ts:55-65`). Thus a
request with the required trusted Origin but missing setup authority dispatches
no provider or control mutation.

`POST /internal/workspace-storage/provision` compares the exact configured
service token before calling the provisioning port and returns
`401 internal-service.unauthorized` on failure
(`internal-workspace-provisioning.controller.ts:23-33`). Its focused test
explicitly proves both missing service configuration and missing/wrong/
non-exact/multi-valued authority return `401` while the provisioning mock is
never called (`internal-workspace-provisioning.controller.test.ts:10-31`).

The current unit tests exercise the common storage gates rather than duplicate
the same assertion once per thin controller method. The complete route-source
inventory above establishes that none of the eight methods bypasses that gate;
no contradictory route or mutation path was found.

## Fresh Command Evidence

All commands ran from the current dirty integration worktree without enabling
live-provider flags.

| Command                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Result                       |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| `npm --prefix e2e run test -- tests/hardening/bootstrap-restart-persistence.test.ts`                                                                                                                                                                                                                                                                                                                                                                                          | **PASS** — 1 file, 1 test    |
| `npx vitest run apps/components/generic-sub-domain/admin/adapters/inbound/http/admin.controller.test.ts apps/components/generic-sub-domain/admin/adapters/inbound/http/bootstrap.controller.test.ts apps/components/generic-sub-domain/admin/application/security-control/bootstrap-provider-orchestration.service.test.ts apps/components/generic-sub-domain/admin/adapters/outbound/bootstrap-provider/server-bootstrap-provider-operations.test.ts --exclude '**/dist/**'` | **PASS** — 4 files, 20 tests |
| `npx vitest run apps/components/generic-sub-domain/board/adapters/inbound/http/board-controllers.authorization.test.ts apps/components/generic-sub-domain/board/adapters/inbound/http/internal-workspace-provisioning.controller.test.ts apps/components/generic-sub-domain/board/adapters/inbound/http/security/board-authorization.service.test.ts --exclude '**/dist/**'`                                                                                                  | **PASS** — 3 files, 14 tests |
| `npm --prefix e2e run test -- tests/authorization/http-rsc-authorization.transport.test.ts`                                                                                                                                                                                                                                                                                                                                                                                   | **PASS** — 1 file, 11 tests  |
| `npm --prefix e2e run typecheck`                                                                                                                                                                                                                                                                                                                                                                                                                                              | **PASS** — no diagnostics    |
| `npm --prefix apps/components/generic-sub-domain/admin run typecheck`                                                                                                                                                                                                                                                                                                                                                                                                         | **PASS** — no diagnostics    |
| `npm --prefix apps/components/generic-sub-domain/board run typecheck`                                                                                                                                                                                                                                                                                                                                                                                                         | **PASS** — no diagnostics    |

## Final Classification

- Criterion 4: **PROVEN** at the selected non-live restart integration boundary.
- Criterion 10: **PROVEN** under the active plan's corrected browser/setup/
  service authority split.
- Overall assigned verdict: **ACCEPT**.

## Residual Boundary

This revalidation does not claim a live Notion or Obsidian stopped-process run.
The restart fixture intentionally supplies non-live provider transports while
retaining the production Admin application, orchestration, control/secret
composition, and server provider fan-in. Live external-provider availability
and operating-system process supervision remain operational evidence outside
this bounded task and do not contradict either corrected completion criterion.

## Coordinator Provenance Amendment — 2026-08-06

```text
execution_mode: orca_orchestration
executor: Codex independent backend revalidation worker
task_or_agent_ref: task_5ad85857fe9e / ctx_97d273fdf89e
started_at: 2026-08-05T11:45:08Z
completed_at: 2026-08-05T11:51:23.309Z
files_written: this report
provenance_check: valid successful worker report msg_ba835378301b matches the task, dispatch, terminal, and report
evidence_inspected: active criteria 4 and 10, reports 10, 30, and 40, restart test, authorization sources, and focused tests
accepted_findings: fresh composition persistence and exact eight-route 403 plus missing-authority 401 boundaries were proven
rejected_or_non_applicable_findings: live external-provider and operating-system restart claims were not applicable to this non-live role
unresolved_or_stop_findings: none inside the assigned criteria; operational live-provider evidence remains outside scope
validation_refs: focused restart and authorization tests; E2E, Admin, and Board typechecks
residual_risk: only the explicitly bounded external-provider and process-supervision evidence remains
```
