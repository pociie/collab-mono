# Phase 0 Implementation Log

## Outcome

Phase 0 materialized the current-state evidence, locked the security and
persistence decisions needed by the implementation phases, and added a focused
authentication migration baseline. It did not change runtime behavior.

## Execution

- Run ID: `20260727-phase0-baseline`
- Date: `2026-07-27`
- Branch: `judangs/develop-front-app`
- Plan lifecycle after this run: `operating`
- Orchestration mode: tracked Orca `fan_out_fan_in`
- Product-source mutation: none
- Test-source mutation: one Admin controller test

## Materialized Artifacts

| Artifact                                   | Owner                    | Purpose                                                                     |
| ------------------------------------------ | ------------------------ | --------------------------------------------------------------------------- |
| `00-shared-evidence.md`                    | coordinator              | scope, source references, output contract, and stop conditions              |
| `10-auth-security-finding-packet.md`       | auth review worker       | auth/session/caller/authorization evidence                                  |
| `20-storage-persistence-finding-packet.md` | storage review worker    | durability, secret, provisioning, and adapter evidence                      |
| `30-web-display-design-finding-packet.md`  | Web/design review worker | startup, readiness, Display System, accessibility, and design-loop evidence |
| `80-fan-in-report.md`                      | coordinator              | accepted findings, decisions, parallel write scopes, and later gates        |
| `auth.controller.test.ts`                  | characterization writer  | eight migration-baseline tests for current dev-picker HTTP behavior         |
| `90-implementation-log.md`                 | coordinator              | this execution record                                                       |
| `99-validation-report.md`                  | coordinator              | commands, results, and residual validation drift                            |

## Orchestration Provenance

| Role                                     | Task                | Dispatch           | Result                                            |
| ---------------------------------------- | ------------------- | ------------------ | ------------------------------------------------- |
| Auth and security reviewer               | `task_831488d18e91` | `ctx_d44e78989580` | completed packet and tracked `worker_done`        |
| Storage and persistence reviewer         | `task_9c2ff855bb58` | `ctx_595b2c8af170` | completed packet and tracked `worker_done`        |
| Web, Display System, and design reviewer | `task_af2643e8f1b6` | `ctx_97538268485d` | completed packet and tracked `worker_done`        |
| Auth characterization writer             | `task_ae5e1d872446` | `ctx_a458dbce68ef` | completed one test file and tracked `worker_done` |

Every worker output was checked against its dispatch before fan-in. The three
reviewers were read-only outside their assigned finding packet. The
characterization writer owned exactly one test file.

## Characterization Baseline

`apps/components/generic-sub-domain/admin/adapters/inbound/http/auth.controller.test.ts`
is explicitly labeled as a migration baseline. It covers:

1. no-cookie unauthenticated session;
2. unknown-cookie unauthenticated session;
3. known-cookie current session DTO;
4. deduplicated users, active team IDs, and deterministic display-name order;
5. missing-user login rejection;
6. unknown-user login rejection;
7. current login response and `collab_user_id` cookie attributes;
8. logout cookie expiry.

The test preserves observable migration evidence without accepting a
caller-chosen user ID cookie as the target security model.

## Decisions Materialized

- Admin-owned strict `node:sqlite` control store at the default local artifact
  path, with explicit migrations, transactional claims, and fail-closed
  startup.
- Admin-owned encrypted local secret adapter with opaque references and
  external versioned root-key material.
- `COLLAB_AUTH_MODE=session` as the secure default and explicit
  `COLLAB_AUTH_MODE=dev-picker` only for local compatibility.
- Separate storage status, connection-read, write-sentinel, provision,
  projection-read, and durable coordination capabilities.
- Phase 1 and Phase 2 file ownership that permits non-overlapping parallel
  implementation.
- A required later migration for personal model credentials currently written
  to project storage.
- A Phase 5A Design Source gate before onboarding visual implementation.

## Environment Preparation

The initial worktree had no installed dependency tree, so the baseline
commands could not find `vitest` or `tsc`. `npm ci` installed the locked
dependencies before validation. No audit remediation or package upgrade was
performed.

The final coordinator shell reported:

```text
node v24.16.0
npm 11.13.0
```

The repository declares Node 22.x and npm 10.x. This engine drift is recorded
as validation environment risk; it is not resolved by this plan slice.

## Files Changed By Phase 0

- `apps/components/generic-sub-domain/admin/adapters/inbound/http/auth.controller.test.ts`
- `docs/plan/react/storage-bootstrap-invitation-access-loop-plan.md`
- `docs/plan/react/storage-bootstrap-invitation-access-loop/20260727-phase0-baseline/00-shared-evidence.md`
- `docs/plan/react/storage-bootstrap-invitation-access-loop/20260727-phase0-baseline/10-auth-security-finding-packet.md`
- `docs/plan/react/storage-bootstrap-invitation-access-loop/20260727-phase0-baseline/20-storage-persistence-finding-packet.md`
- `docs/plan/react/storage-bootstrap-invitation-access-loop/20260727-phase0-baseline/30-web-display-design-finding-packet.md`
- `docs/plan/react/storage-bootstrap-invitation-access-loop/20260727-phase0-baseline/80-fan-in-report.md`
- `docs/plan/react/storage-bootstrap-invitation-access-loop/20260727-phase0-baseline/90-implementation-log.md`
- `docs/plan/react/storage-bootstrap-invitation-access-loop/20260727-phase0-baseline/99-validation-report.md`

## Rollback And Containment

- Removing the new test file removes the only Phase 0 code-tree change.
- Finding packets and logs are planning evidence and can remain even if a
  later model-change proposal revises a decision.
- No current auth route, cookie behavior, storage adapter, React route, public
  package name, root workspace, TypeScript reference, or governance rule was
  changed.

## Next Execution

Start Phase 1 and Phase 2 concurrently with the exact write scopes in
`80-fan-in-report.md`. Keep root, Web, shared query, auth-controller, and
Display System ownership serial. Phase 3 may not start until Obsidian revision
and sentinel-cleanup capability is proven.
