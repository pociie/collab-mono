# Phase 1: Reporting PostgreSQL Pilot

- Phase ID: `phase-1-reporting-postgresql-pilot`
- Plan status: `selected`
- Plan ref: `docs/plan/backend-platform/nestjs-prisma-postgresql-adoption-roadmap.md`
- Phase revision: `2`
- Owner: `service-reporting-persistence-owner`
- Predecessor phase: `phase-0-data-authority-and-platform-decision`
- Successor phase: `phase-2-database-test-and-local-infrastructure`
- Canonical state ref: `.collab/memory/backend-platform-adoption/phase-1/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Prove the accepted application-platform contract in one bounded NestJS service
by adding a Prisma/`pg` PostgreSQL implementation of Reporting's existing
repository and event-journal capabilities while preserving its domain,
application, public surfaces, and in-memory unit-test composition.

## Entry Gate

- Phase 0 completed with Reporting accepted as the pilot, or this contract was
  revised and revalidated for the accepted replacement.
- The selected dependency/image baseline, service-owned schema topology,
  configuration contract, pool budget, migration owner, and rollback contract
  are accepted.
- The work starts in a clean dedicated worktree from the frozen remote base
  with no overlapping Reporting or root manifest/lockfile writer.
- Existing Reporting tests and package checks pass at baseline or failures are
  classified before mutation.

## Inputs And Evidence

Use the Phase 0 ADRs and transition, current Reporting README, repository and
event-journal ports, report aggregate/replay behavior, in-memory composition,
Nest providers, public exports, package manifest, root lockfile, and focused
test baseline.

## Owned Scope

- Reporting package dependencies required for Nest config, Prisma Client,
  `@prisma/adapter-pg`, `pg`, and generated client code.
- Reporting-owned Prisma schema, configuration, and initial migration history.
- Reporting outbound PostgreSQL repository and event-journal adapters.
- Nest database/config composition, DI tokens, lifecycle, health/readiness, and
  selected runtime binding.
- Domain-to-persistence mapping and error translation.
- Unit and focused adapter tests that do not require the Phase 2 shared test
  harness.
- Root lockfile changes caused by the explicitly selected dependencies.
- The Reporting entry in the central module boundary map, limited to the
  service-owned Prisma config, schema, migration, and private generated paths.
- Root Node runtime declarations limited to `.nvmrc` and the root
  `package.json` engine field, enforcing `>=22.22 <23` without changing
  workspaces, scripts, or TypeScript references.

## Non-Scope

- Team, Workspace, Admin, Agent Runtime, Conversation, or provider adapter
  migration.
- Root workspace membership, root script, unrelated boundary-map entries, or
  unrelated TypeScript reference changes.
- Global generated-model package or public Prisma exports.
- Docker Compose, shared Testcontainers utilities, production Docker, CI
  migration delivery, data backfill, or live deployment.
- Unrelated NestJS major upgrade or Reporting domain refactor.

## Allowed Task Kinds

Allow one implementation attempt, independent validation, one bounded
correction per distinct failure fingerprint, and transition-only work after
acceptance. Generated-client refresh is permitted only through the pinned
Prisma command and exact owned output path.

## Execution Contract

1. Add validated service configuration through `@nestjs/config` and Zod in
   composition. Apply the exact keys, fail-closed selection, and local/test
   pool boundary accepted in the
   [Phase 0 decision summary](../phase-0-decision-summary.md).
2. Place the Prisma schema and migration history under Reporting ownership.
   Use PostgreSQL as the provider and generate the client to a private,
   deterministic path.
3. Construct one `PrismaPg`/Prisma Client per Nest application scope using the
   accepted `pg` pool options. Bind startup/readiness and shutdown through Nest
   lifecycle without per-request clients.
4. Implement existing application repository/event-journal ports in outbound
   adapters. Map domain values explicitly; do not leak generated model types.
5. Preserve aggregate replay, event ordering, idempotency, expected-version or
   concurrency semantics, and transaction boundaries accepted in Phase 0.
6. Keep the in-memory composition available for unit tests and explicit
   ephemeral use. A production profile that requires PostgreSQL fails closed.
7. Add focused tests for mapping, transactions, duplicate/conflict handling,
   lifecycle, invalid configuration, and adapter selection.
8. Narrow the root Node declaration to the accepted `>=22.22 <23` line and
   exact local pin without changing root workspace or command surfaces.

## Observation

Observe package and lockfile diff, generated-file ownership, migration SQL,
schema constraints and indexes, pool/client instance count, startup/shutdown
events, public export diff, domain/application dependency graph, focused test
results, and exact candidate commit/tree.

## Completion Contract

- Reporting domain and application layers have no NestJS, Prisma, `pg`, or
  direct environment imports.
- Public exports remain compatible and contain no generated Prisma types.
- One service-owned schema and complete initial migration history exist and are
  reproducible.
- Runtime composition can select the PostgreSQL adapter through validated
  config and cannot silently downgrade to in-memory in the required profile.
- Focused unit/adapter tests, Reporting typecheck/test/build/lint, generated
  client verification, root typecheck, and architecture fitness pass.
- An independent reviewer accepts the exact candidate commit/tree and migration
  diff.

## Stop Conditions

Stop if port semantics cannot represent required transactions or concurrency,
the schema requires another bounded context's tables, public contracts must
expose Prisma, existing behavior cannot be preserved, generated paths escape
the owner package, selected versions fail compatibility, migration SQL risks
unaccepted loss, or an overlapping root lockfile/schema writer appears.

## HITL Conditions

Require owner approval for public contract changes, schema topology changes,
destructive SQL, altered report retention/order semantics, new production
configuration requirements, secret handling, dependency-major deviation, or a
decision to remove the in-memory composition.

## Worker Settlement

One writer owns Reporting persistence paths and the exact lockfile claim.
Independent validation is read-only. Before transition, generated outputs are
deterministic, the candidate is committed, the integration worktree is clean,
and all phase-owned resources are terminal and released or explicitly blocking.

## Validation

Run the selected Prisma validate/format/generate and migration-diff checks,
focused Reporting adapter tests, then:

```sh
npm --prefix apps/components/generic-sub-domain/reporting run typecheck
npm --prefix apps/components/generic-sub-domain/reporting run test
npm --prefix apps/components/generic-sub-domain/reporting run build
npm --prefix apps/components/generic-sub-domain/reporting run lint
npm run typecheck
npm run fitness
```

Phase 2 owns the reusable Testcontainers suite, but Phase 1 must still prove the
adapter against a bounded real PostgreSQL instance or remain incomplete.

## Retry And Replan

Fingerprint failures by command/test, schema or migration digest, adapter
operation, and selected candidate tree. Rerun only invalidated focused checks
after correction, then the full phase gate. Two identical rejections or three
total rejections require replan.

## Blocked External Policy

If package compatibility, registry access, PostgreSQL runtime, independent
review, or root lockfile ownership is unavailable, record the owner, blocker
digest, affected validations, and wake condition. Do not replace PostgreSQL
with PGlite or in-memory and claim completion.

## Transition And Successor

Phase 2 becomes selectable only after the exact PostgreSQL pilot candidate is
accepted, merged into the selected integration target, and all phase resources
settle. The transition binds the schema/migration digest and adapter test
evidence so Phase 2 cannot validate a different persistence revision.

## Rollback

Before live rollout, rollback is source-level: disable the new runtime binding
through the accepted profile, preserve migrations and candidate commits, and
restore the previous in-memory binding only in environments where data loss is
explicitly acceptable. Never edit an applied migration; use a new corrective
migration or supersede the phase before deployment.

## Evidence

Retain dependency/version decision refs, schema and migration digests,
generated-client digest, package and architecture validation receipts,
PostgreSQL adapter evidence, public-surface comparison, exact commit/tree,
independent acceptance, settlement, and transition record.

## Outputs

Produce the Reporting-owned Prisma schema/migrations, private generated client,
PostgreSQL repository/event-journal adapters, Nest config/database composition,
focused tests, compatibility report, exact candidate, and completion or typed
blocked/replan transition.
