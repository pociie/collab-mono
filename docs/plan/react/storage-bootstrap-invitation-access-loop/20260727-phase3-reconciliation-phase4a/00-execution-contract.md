# Phase 3 Reconciliation And Phase 4A Journal Parallel Contract

## Run Identity

- Run ID: `20260727-phase3-reconciliation-phase4a`
- Plan:
  `docs/plan/react/storage-bootstrap-invitation-access-loop-plan.md`
- Accepted predecessor:
  `../20260727-phase3-transport/80-fan-in-report.md`
- Phase 4 routing evidence:
  `../20260727-phase3-transport/30-phase4-readiness.md`
- Execution mode: two tracked Orca writers with disjoint package ownership,
  followed by serial coordinator fan-in
- Date: `2026-07-27`

## Lane Ownership

| Lane                                 | Active task         | Active dispatch    | Superseded task     | Package owner |
| ------------------------------------ | ------------------- | ------------------ | ------------------- | ------------- |
| Phase 3 Team Obsidian reconciliation | `task_f33bf17f0daf` | `ctx_c3e681f1d77f` | `task_761253abeadf` | Team          |
| Phase 4A Admin durable journal       | `task_bd5b1d5ee559` | `ctx_8ad543b242bf` | `task_9d9da74af01f` | Admin         |
| Phase 5 UI readiness review          | `task_6834b377be46` | `ctx_5304d0a75455` | `task_6405a7059bd7` | report only   |
| Fan-in, corrections, and gate        | coordinator         | n/a                | n/a                 | serial        |

The three superseded tasks were explicitly marked failed after an Orca runtime
restart invalidated their worker processes. The active tasks are parent-linked
retries against the same shared worktree and preserve any authorized partial
edits.

## Lane A: Team Obsidian Reconciliation

Sole write scope:

- `apps/components/core-domain/team-collaboration/adapters/outbound/obsidian/team-obsidian.adapter.ts`
- `apps/components/core-domain/team-collaboration/adapters/outbound/storage/team-contracts.ts`
- `apps/components/core-domain/team-collaboration/application/ports/outbound/team-directory.ts`
- `apps/components/core-domain/team-collaboration/test/team-obsidian-provisioning.test.ts`

Required behavior:

1. Use the accepted `ObsidianVaultTransport`; do not add a second revision or
   status mapping.
2. Strictly parse and validate every canonical envelope's `kind`, schema
   version, required fields, stable IDs, and duplicate IDs.
3. Stop on malformed content, unknown schema version, unsupported transport,
   missing revision, read-only state, or conflict.
4. Reconcile the complete canonical file set, including
   `agents.collab.yaml`, without overwriting valid existing records.
5. Upsert users, teams, memberships, projects, and an explicitly bounded
   work-area collaboration. Preserve the invitation directory contract without
   adding an eighth canonical envelope; durable invitation persistence remains
   a separately authorized security/storage slice.
6. Replace records by stable ID only. Exact existing immutable identity is
   idempotent success; divergent immutable identity is a structured conflict.
7. Carry the read revision into conditional root PATCH and never use the
   legacy shared-file PUT path.
8. Return bounded per-file/per-entity receipts that preserve succeeded,
   failed, conflict, and retryable state without provider response bodies.
9. A retry must resume the same requested stable IDs and avoid duplicate
   records.
10. Do not add Admin operation persistence, HTTP, composition, public exports,
    Workspace changes, runtime configuration, or a live Vault test.
11. A physically missing canonical file must return a bounded stopped/not-found
    receipt without PUT or PATCH. Do not assume precreated empty files. Record
    the lack of proven atomic create-if-absent as a model-change blocker for
    initial Obsidian provisioning.

Required fake tests cover empty compatible content, complete existing files,
physical 404 with zero mutation, malformed content, duplicate stable IDs,
unknown version, conditional conflict, read-only, mid-sequence failure, partial
receipt preservation, and retry/resume.

## Lane B: Admin Durable Bootstrap Journal

Sole write scope:

- `apps/components/generic-sub-domain/admin/domain/security-control/security-control.ts`
- `apps/components/generic-sub-domain/admin/domain/security-control/index.ts`
- `apps/components/generic-sub-domain/admin/application/security-control/ports/control-store.ts`
- `apps/components/generic-sub-domain/admin/application/security-control/bootstrap-coordination.service.ts`
- `apps/components/generic-sub-domain/admin/application/security-control/bootstrap-coordination.service.test.ts`
- `apps/components/generic-sub-domain/admin/application/security-control/index.ts`
- `apps/components/generic-sub-domain/admin/adapters/outbound/control-store/sqlite-control-database.ts`
- `apps/components/generic-sub-domain/admin/adapters/outbound/control-store/sqlite-control-store.ts`
- `apps/components/generic-sub-domain/admin/adapters/outbound/control-store/sqlite-control-store.test.ts`

Required behavior:

1. Add a closed, bounded bootstrap-operation and step vocabulary with explicit
   `prepared`, `committed`, and `failed` states.
2. Persist normalized intent, stable IDs, idempotency-key digest, request
   fingerprint, revision, safe receipts, and retry/reconciliation status.
3. Never accept arbitrary metadata, provider response bodies, exception
   messages, credentials, bootstrap/setup/session tokens, recovery material, or
   plaintext idempotency keys.
4. Prepare once for the bootstrap singleton and bind the digest to one setup
   session and one canonical intent.
5. Same digest and same fingerprint returns the same operation. Different
   intent is a safe conflict.
6. Enforce revision CAS for step updates and restart-safe resume of only
   retryable failures using the same operation and stable IDs.
7. Commit only when every mandatory step has succeeded.
8. In one SQLite transaction, commit the operation, make bootstrap `ready`
   terminal, grant the prepared principal `storage:manage`, remove setup
   mutation authority, and append safe audits.
9. Add one explicit forward schema migration and strict schema integrity,
   table, and column validation.
10. Do not wire HTTP, call Team/Workspace/Board, persist secrets, issue
    sessions/recovery material, edit auth compatibility routes, or claim a
    distributed transaction.

Required tests cover restart, singleton/idempotency convergence, intent
conflict, CAS one-winner, partial success plus failure, same-operation resume,
non-retryable stop, premature commit rejection, atomic local commit,
failure-injection rollback, terminal state, schema upgrade/failure, and
plaintext/non-safe-data absence.

## Shared Invariants

- Team and Admin must not import one another for this run.
- Domain and application code contain no React, NestJS, SQLite, crypto,
  filesystem, HTTP, provider SDK, or environment types.
- Each lane runs its package tests, typecheck, lint, formatting, and focused
  architecture checks.
- Root workspaces, TypeScript references, dependencies, governance, CI,
  generated bundles, Web, Board, and Workspace are serial stop surfaces.

## Coordinator Fan-In

The coordinator must inspect all changed files and reject:

- a second distributed-operation journal outside Admin;
- unconditional shared-file writes or ambiguous status collapse;
- duplicated Team business policy inside Admin;
- arbitrary receipt/metadata shapes;
- a local commit assembled from separate transactions;
- public/composition/HTTP expansion;
- plaintext or raw provider data in persistence, tests, diagnostics, or audit.

After package validation, run component dependency/shape fitness, root
typecheck, root fitness, formatting, and `git diff --check`.

## Stop Conditions

- Team reconciliation cannot prove conditional writes or exact-existing versus
  divergent identity.
- Admin cannot make commit, bootstrap ready, permission grant, setup shutdown,
  and audit locally atomic.
- Either lane needs Workspace, Board, Web, HTTP, public exports, root
  configuration, or the other lane's unaccepted implementation.
- A retry allocates different stable IDs or loses accepted partial receipts.
- An unknown schema, conflict, read-only provider, or corruption is treated as
  success.
