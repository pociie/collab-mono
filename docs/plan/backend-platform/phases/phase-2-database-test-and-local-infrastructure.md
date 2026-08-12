# Phase 2: Database Test And Local Infrastructure

- Phase ID: `phase-2-database-test-and-local-infrastructure`
- Plan status: `planned`
- Plan ref: `docs/plan/backend-platform/nestjs-prisma-postgresql-adoption-roadmap.md`
- Phase revision: `1`
- Owner: `backend-test-and-local-infrastructure-owner`
- Predecessor phase: `phase-1-reporting-postgresql-pilot`
- Successor phase: `phase-3-production-container-and-migration-delivery`
- Canonical state ref: `.collab/memory/backend-platform-adoption/phase-2/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Make the Reporting pilot reproducible for developers and CI by adding a real
PostgreSQL Testcontainers integration gate and health-checked local Docker
Compose infrastructure. Preserve host Nest watch as the simplest source loop
and document Compose Watch only as an optional full-container mode.

## Entry Gate

- Phase 1 completed and the selected integration target contains its accepted
  schema, migration history, adapter, and config/database composition.
- A Docker-compatible runtime is available in the selected developer and CI
  environments, or a named environment owner accepts a blocked result.
- E2E instructions are read before touching `e2e/**`.
- Root script, lockfile, `apps/infra`, config, and test-path ownership is
  settled with no overlapping writer.

## Inputs And Evidence

Use the exact Phase 1 schema/migration digest, adapter behavior, current Vitest
configuration, E2E rules, `apps/infra` Dapr profiles, root scripts, existing
Woodpecker Compose/CI validation, and official Testcontainers and Docker
Compose lifecycle guidance.

## Owned Scope

- Testcontainers PostgreSQL dependencies and reusable test lifecycle inside an
  accepted owning test/package boundary.
- Reporting integration tests for migrations, repository/event journal,
  transactions, constraints, restart persistence, and concurrent conflict.
- Application local Compose file for PostgreSQL and optional Redis, using
  pinned images, named volumes, health checks, and documented non-secret
  defaults.
- Bounded developer commands for infrastructure start, health, logs, stop, and
  explicit disposable-volume reset.
- Host Nest watch documentation and, only if selected, a separate Compose Watch
  profile with synchronization/rebuild rules.
- CI prerequisites and focused database-test command integration.

## Non-Scope

- Production Docker image or migration release job.
- Live provider or production database access.
- PGlite as the default integration database.
- Replacing all existing Dapr profiles or Woodpecker infrastructure.
- Redis promotion to canonical persistence.
- Migrating Team, Workspace, Admin, Agent Runtime, or Conversation data.
- Broad root workspace or Turbo restructuring.

## Allowed Task Kinds

Allow implementation, environment capability preflight, independent validation,
one bounded correction per distinct test/infrastructure fingerprint, and
transition-only work after acceptance. Destructive volume removal requires an
explicitly named disposable target and user/operator approval when material.

## Execution Contract

1. Pin a PostgreSQL image compatible with the accepted production target.
2. Start one Testcontainers PostgreSQL instance at the accepted suite boundary,
   apply committed migrations with the production-like deploy command, and
   isolate tests deterministically.
3. Close Nest applications, Prisma clients/pools, and containers in failure and
   success paths. Detect leaked handles and order-dependent tests.
4. Test schema constraints, transaction rollback, event order, optimistic
   conflicts/idempotency, restart persistence, and migration from an empty
   database.
5. Add a local application Compose stack with `pg_isready` health checks and
   `depends_on: condition: service_healthy` where application containers are
   included. Keep credentials local and non-production.
6. Default to infrastructure in Compose and source processes on the host with
   the selected Nest watch command. Add Compose Watch only behind a separately
   named profile after sync, dependency rebuild, generated Prisma artifacts,
   and signal handling pass smoke tests.
7. Document explicit reset semantics; ordinary stop must preserve named data.

## Observation

Observe Docker/Testcontainers versions, image digest, startup time, migration
time, test isolation, open handles, flake/retry rate, Compose config expansion,
health transitions, port collisions, volume behavior, CI duration, and exact
candidate commit/tree.

## Completion Contract

- A clean environment can run the Reporting PostgreSQL integration suite from
  committed migrations without manual database setup.
- Tests prove migration, persistence across process/client restart, constraints,
  transactions, concurrency behavior, and mapping against real PostgreSQL.
- Local Compose PostgreSQL becomes healthy deterministically and documented
  start/stop commands preserve data unless reset is explicitly requested.
- Host watch is the default and works with Compose infrastructure. Optional
  Compose Watch, if present, passes its own smoke test.
- PGlite remains absent from the default gate or is explicitly named as a
  non-authoritative optional profile with retained PostgreSQL coverage.
- Focused tests, Compose validation, CI config validation, typecheck, and
  fitness pass against the exact candidate.

## Stop Conditions

Stop on unavailable Docker capability in required CI, unpinned database image,
test data leakage, nondeterministic cleanup, migration drift, health-check race,
implicit volume deletion, port collision without configuration, Compose/Dapr
ownership conflict, or a proposal to replace the real PostgreSQL gate with
PGlite.

## HITL Conditions

Require owner approval for CI runner changes, new registry credentials,
destructive volume reset, exposed ports beyond loopback defaults, Compose/Dapr
topology changes, optional PGlite admission, or a database image differing from
the production compatibility target.

## Worker Settlement

One integration owner controls the lockfile, root scripts, Compose, and shared
test configuration claims. Tests must terminate all containers and handles.
Before transition, no phase container, temporary database, dirty worktree, or
unresolved infrastructure process remains unless explicitly retained with
owner and cleanup evidence.

## Validation

Run the focused Testcontainers suite, migration-from-empty and restart tests,
Compose config validation and health smoke, then applicable package checks:

```sh
npm --prefix apps/components/generic-sub-domain/reporting run typecheck
npm --prefix apps/components/generic-sub-domain/reporting run test
npm --prefix e2e run test
npm --prefix apps/infra run typecheck
npm --prefix apps/infra run test
npm run ci:validate
npm run typecheck
npm run fitness
```

Use the exact focused E2E command selected by `e2e/AGENTS.md`; the broad command
above is a blast-radius placeholder, not permission to ignore that routing.

## Retry And Replan

Fingerprint by test, image digest, migration digest, Docker environment,
Compose config digest, and candidate tree. Retry a failed container startup
only after classifying environment versus source failure. Two identical
rejections or three total phase rejections require replan.

## Blocked External Policy

If Docker/Testcontainers or CI capability is unavailable, record the exact
environment, owner, capability check, blocker digest, and wake condition. Do
not silently run PGlite or skip the suite while marking the phase complete.

## Transition And Successor

Phase 3 may be selected only after independent validation replays the database
tests and Compose smoke against the accepted Phase 1 schema/migrations and
exact Phase 2 candidate. The completion transition binds image, migration,
test, and Compose digests and proves resource cleanup.

## Rollback

Disable new developer/CI entry commands and preserve the test and Compose
candidate for diagnosis. Stop named containers without deleting persistent
volumes. Any volume removal follows explicit disposable-target validation and
approval; do not use broad cleanup commands.

## Evidence

Retain tool capability preflight, image digest, migration execution receipt,
test timing/result summary, isolation and handle-cleanup evidence, Compose
config/health receipt, CI validation, exact commit/tree, independent acceptance,
settlement, and transition record.

## Outputs

Produce the real PostgreSQL integration suite, local Compose stack, bounded
developer commands, optional separately gated Compose Watch profile, CI
prerequisite contract, validation evidence, and completion or typed
blocked/replan transition.
