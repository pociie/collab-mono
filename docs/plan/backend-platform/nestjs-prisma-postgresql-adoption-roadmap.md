# NestJS, Prisma, And PostgreSQL Adoption Roadmap

- Plan ID: `nestjs-prisma-postgresql-adoption`
- Plan status: `active`
- Document role: `roadmap`
- Owner: `backend-platform-integration-owner`
- Candidate pilot: `service-reporting`
- Observed baseline: `1193bda9097692c5b634d93956dce20d5f813e15`
- Canonical state namespace: `.collab/memory/backend-platform-adoption/`

## Purpose

Introduce a consistent backend application platform around the NestJS runtime
already present in Collab, using Prisma ORM over `pg` for accepted PostgreSQL
data, Zod-validated Nest configuration, Prisma Migrate, Vitest,
Testcontainers-backed PostgreSQL integration tests, Docker Compose local
infrastructure, and production Docker delivery.

The roadmap preserves the repository's domain/application/adapters/composition
boundaries and avoids treating PostgreSQL as an automatic replacement for
Notion, Obsidian, local SQLite, Redis, Dapr, or in-memory test doubles. It first
establishes data authority and then proves the platform in one bounded service.

This roadmap records ordering only. Each linked phase file is an execution
contract. No phase is selected by publishing this draft; mutable phase state
must live under the canonical state namespace after readiness and phase
selection.

## Source Documents And Knowledge

- [Backend runtime and persistence baseline](../../reference/systems/backend-persistence-baseline.md)
- [NestJS, Prisma, and PostgreSQL application platform](../../../artifacts/knowledge/architecture/nestjs-prisma-postgresql-application-platform.md)
- [Project Structure](../../architecture/project-structure.md)
- [Module Operating Model](../../architecture/module-operating-model.md)
- [Engineering Operating Model](../../architecture/engineering-operating-model.md)
- [Agent Workflow](../../operations/agent-workflow.md)
- [Knowledge Context Contract](../../../artifacts/loop-architecture/package/knowledge-context-contract/README.md)
- [Harness Phase Contract](../../../artifacts/loop-architecture/package/harness-phase-contract/README.md)
- [Branch Operation Governance](../../../artifacts/loop-architecture/core/branch-operation-governance.md)

## Current Pressure

The backend has several NestJS applications but no common Nest configuration
contract, Prisma/PostgreSQL data-access standard, schema/migration ownership,
real PostgreSQL integration-test harness, application Compose stack, or
production container contract. Current persistence choices have different
meanings:

- Reporting and Conversation select process-local in-memory implementations.
- Team and Workspace select Notion or Obsidian external-provider adapters.
- Agent Runtime and Admin use local `node:sqlite` for distinct durability and
  security purposes.
- Conversation exposes Redis-compatible adapters without a selected concrete
  client binding in the observed Chat Gateway composition.

A package-only dependency installation would leave these authority and
lifecycle questions unresolved. A global Prisma schema would also conflict
with bounded-context ownership unless explicitly accepted.

## Target State

1. Every executable Nest service reads normalized, Zod-validated configuration
   through Nest DI at startup.
2. Every bounded context accepted for PostgreSQL owns its Prisma schema,
   generated client boundary, migrations, outbound repository adapters, and
   transaction rules.
3. `@prisma/adapter-pg` and `pg` are the single relational runtime path for
   those accepted PostgreSQL adapters.
4. Domain and application code import neither NestJS nor Prisma.
5. Unit tests use Vitest and port doubles; PostgreSQL adapter, migration, and
   restart behavior is proven against real PostgreSQL with Testcontainers.
6. Docker Compose supplies local PostgreSQL and optional Redis with health
   checks. Host Nest watch remains the simple default; Compose Watch is an
   explicitly selected full-container mode.
7. Production uses immutable Docker images, bounded pools, graceful shutdown,
   explicit `prisma migrate deploy`, readiness checks, and rollback evidence.
8. Notion, Obsidian, SQLite, Redis, Dapr, and in-memory implementations remain
   or migrate only according to an accepted per-data-class disposition.

## Architecture And Ownership Decisions

The default topology is service-owned persistence, not a monorepo-wide database
model package:

```text
domain/application ports
          ^
          |
service-owned PostgreSQL adapters
          ^
          |
Nest composition module -> Prisma Client -> PrismaPg -> pg pool -> PostgreSQL
```

Shared platform code may own validated configuration shapes, health conventions,
or a narrow client factory after two service implementations prove genuine
reuse. It must not export generated clients or combine unrelated bounded-context
models. Public feature/service roots continue to expose domain and application
language only.

The accepted initial pilot is Reporting because its Nest runtime already binds
explicit repository/event-journal ports to an in-memory composition. Phase 0
accepted PostgreSQL as its production-like canonical store. The decision and
compatibility boundary are recorded in the
[Phase 0 decision summary](phase-0-decision-summary.md).

## Work Classification

| Category             | Owner boundary                                             | Deliverable                                                   | Explicit non-scope                        |
| -------------------- | ---------------------------------------------------------- | ------------------------------------------------------------- | ----------------------------------------- |
| data authority       | architecture plus owning domain                            | ADR and per-data-class disposition                            | automatic PostgreSQL promotion            |
| Nest platform        | selected executable service composition                    | ConfigModule/Zod and database lifecycle module                | decorators or DI in domain/application    |
| ORM and driver       | selected service outbound adapter                          | Prisma Client with `@prisma/adapter-pg` and bounded `pg` pool | raw Prisma types in public contracts      |
| schema/migration     | selected service persistence owner                         | schema and complete migration history                         | global cross-context schema without ADR   |
| unit testing         | owning package                                             | Vitest port-double coverage                                   | infrastructure in pure domain tests       |
| integration testing  | owning package plus test infrastructure                    | real PostgreSQL Testcontainers suite                          | PGlite as default parity gate             |
| local infrastructure | `apps/infra` and config owners                             | Compose PostgreSQL/Redis and developer commands               | production secrets or implicit data reset |
| production delivery  | CI/deploy owners                                           | Docker image, migration job, health, rollback                 | local `migrate dev` in production         |
| legacy coexistence   | Team, Workspace, Admin, Agent Runtime, Conversation owners | retain/migrate/sync decisions and follow-up plans             | big-bang adapter deletion                 |

## Phase Sequence

| Order | Phase                                             | Contract                                                                                                                | Draft status | Outcome                                                              |
| ----- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------ | -------------------------------------------------------------------- |
| 0     | data authority and platform decision              | [phase-0-data-authority-and-platform-decision.md](phases/phase-0-data-authority-and-platform-decision.md)               | completed    | accepted ADRs, pilot, ownership, compatibility matrix                |
| 1     | Reporting PostgreSQL pilot                        | [phase-1-reporting-postgresql-pilot.md](phases/phase-1-reporting-postgresql-pilot.md)                                   | selected     | one production-capable Prisma repository/event-journal adapter       |
| 2     | database test and local infrastructure            | [phase-2-database-test-and-local-infrastructure.md](phases/phase-2-database-test-and-local-infrastructure.md)           | planned      | Testcontainers parity gate and health-checked Compose stack          |
| 3     | production container and migration delivery       | [phase-3-production-container-and-migration-delivery.md](phases/phase-3-production-container-and-migration-delivery.md) | planned      | immutable image, migration job, readiness, operational rollback      |
| 4     | existing-store coexistence and adoption decisions | [phase-4-existing-store-coexistence-and-adoption.md](phases/phase-4-existing-store-coexistence-and-adoption.md)         | planned      | explicit per-store disposition and separately scoped follow-up plans |

## Phase Activation Rules

- Phase 0 is complete and Phase 1 revision 2 is the single selected phase.
- The accepted [readiness review](nestjs-prisma-postgresql-adoption-readiness.md)
  binds the decision packet and explicit stacked delivery order.
- Only one phase may be selected. Its runtime snapshot and transition records
  belong under `.collab/memory/backend-platform-adoption/`, not this file.
- A successor activates only from a digest-bound transition record after exact
  candidate validation, integration settlement, and worker/resource settlement.
- The same rejected fingerprint may be corrected once; two occurrences of the
  same rejected fingerprint or three total phase rejections require replan or
  human review rather than equivalent new tasks.
- An unchanged external blocker permits no equivalent redispatch. A changed
  blocker digest permits one reassessment.

## Context Budget

Each phase composes a bounded context packet instead of loading the full
repository or every plan:

- always include the roadmap, selected phase revision, current boundary map,
  owning module README, relevant architecture rules, and exact predecessor
  transition;
- include only the knowledge claims and source files needed for the phase's
  owned data classes and changed paths;
- exclude other phase contracts, provider bodies, generated output, and stale
  plans unless a named dependency or conflict requires them;
- record selected/excluded knowledge IDs, source digests, unknowns, and the
  packet digest under the canonical phase state;
- before delegated work, give each dispatch an exact path/semantic scope,
  output contract, validation command, and context cap. No delegation is
  required merely because a phase crosses several concerns.

If the packet cannot represent an ownership, migration, or security decision
without broad unbounded context, stop and split the phase or decision.

## Evidence Strategy

The canonical evidence ledger is the selected phase namespace under
`.collab/memory/backend-platform-adoption/`. It binds plan/phase digests,
attempt fingerprints, tool preflight, exact candidate commit/tree, validation,
independent acceptance, settlement, and transition records. Git commits,
provider CI/PR state, database migration receipts, and approved artifact-store
objects remain their own authorities and are referenced by immutable IDs or
digests.

Plan prose, terminal output, cards, comments, and generated summaries are views,
not the canonical ledger. Sanitized reusable conclusions may be published to
`artifacts/knowledge/**` or `docs/reference/**` only through the knowledge
publication contract after source and ownership settlement.

## Tool Readiness

Before a phase dispatches implementation, smoke-test only the tools it needs:

- Node/npm versions and clean lockfile installation for dependency work;
- selected Prisma CLI/client generation and `@prisma/adapter-pg` compatibility;
- Docker engine/Compose and Testcontainers container start/stop capability;
- PostgreSQL image availability, health probe, migration command, and client
  connection;
- Nest build/watch/start and shutdown-hook behavior for runtime phases;
- CI, image registry, secret, backup/restore, and deployment access for Phase 3;
- Git/GitHub delivery identity and existing-PR lookup before publication.

Record unavailable capabilities as typed external blockers. A fallback tool
may be used only when the phase contract accepts its evidence class; PGlite or
an in-memory adapter cannot stand in for the required real PostgreSQL gate.

## Cross-Phase Invariants

- Preserve package names, public domain/application exports, inbound ports,
  read models, and composition surfaces unless Phase 0 explicitly approves a
  compatibility change.
- Keep Prisma-generated code and Prisma-specific types private to the owning
  persistence adapter/composition.
- One service owns one migration history. Do not run cross-service migrations
  from an application bootstrap hook.
- Never fall back to in-memory storage when a production profile requires
  PostgreSQL.
- Do not infer migration success from application startup. Migration delivery,
  application readiness, adapter tests, and data reconciliation are separate
  evidence.
- Do not query or copy live Notion, Obsidian, or SQLite data until a selected
  phase defines credentials, source authority, sensitive-data boundaries,
  identity mapping, checkpointing, rollback, and acceptance.
- Pin PostgreSQL container images and selected dependency majors. Review pool
  defaults and compatibility instead of inheriting them silently.
- Root workspace, root scripts, TypeScript references, CI, and deployment files
  are changed only in the phase that explicitly owns that slice.

## Validation Ladder

Each implementation phase begins with the smallest affected package checks and
then expands according to blast radius:

```sh
npm --prefix apps/components/generic-sub-domain/reporting run typecheck
npm --prefix apps/components/generic-sub-domain/reporting run test
npm --prefix apps/components/generic-sub-domain/reporting run build
node governance/documentation/artifact-knowledge-fitness.mjs
node governance/documentation/reference-knowledge-fitness.mjs
npm run typecheck
npm run fitness
```

Database phases add deterministic migration checks, Testcontainers PostgreSQL
integration tests, Compose config validation, container build/smoke tests, and
CI workflow validation as named in their contracts. Failed-only reruns are
allowed after a bounded correction, followed by the full phase gate before
acceptance.

## Stop Conditions

Stop and replan when:

- an owning module or canonical data authority cannot be named;
- the pilot requires public contract changes not accepted in Phase 0;
- a schema would combine unrelated bounded contexts without an ADR;
- Notion/Obsidian external-edit or conflict semantics would be lost;
- local SQLite security/session semantics cannot be preserved;
- a migration cannot be made backward-compatible or recoverable;
- Testcontainers cannot run in required CI and no equivalent real PostgreSQL
  gate is accepted;
- pool, secret, backup, deployment, or rollback ownership is missing;
- a root structure change is proposed outside the selected phase;
- the selected base, owner, or governing contract drifts without reconciliation.

## Rollback And Recovery

Source rollback preserves commits, migration files, test evidence, and data
reconciliation receipts. Do not rewrite applied migrations or destructively
reset a shared database. Use expand/contract schema evolution, stop new writes,
restore the prior compatible application image, and execute an accepted
roll-forward or database restore procedure. A dual-write or backfill phase must
define its own checkpoint and reversal semantics before activation.

## Plan Generation And Execution Readiness

- Plan status: `active`
- Document role: `roadmap`
- Generation evidence refs: `knowledge:system:backend-persistence-baseline`, `knowledge:architecture:nestjs-prisma-postgresql-platform`
- Document-validation refs: `artifact-knowledge-fitness`, `reference-knowledge-fitness`, repository format check
- Readiness analyzer ref: `artifacts/loop-architecture/scripts/review_plan_readiness.py`
- Review path: `full`
- Revision cycle: `1`
- Prior readiness review ref: `none`
- Latest readiness review ref: `docs/plan/backend-platform/nestjs-prisma-postgresql-adoption-readiness.md`
- Accepted active slice: `phase-1-reporting-postgresql-pilot`, revision `2`
- Warning owners and containment: `production topology, connection budget, migration identity, backup/restore, secrets, registry, and deployment access are owned Phase 3 entry blockers and do not alter Phase 1 design`
- Blocker or re-review trigger: `roadmap/source digest change, dependency-major change, storage composition change, or architecture owner decision`

## Branch Operation Contract

This contract governs the documentation baseline PR only. Every executable
phase creates its own updated delivery contract after selection.

- Delivery slice: `backend platform knowledge, current-state reference, and adoption plan documents`
- Integration owner: `backend-platform-documentation-owner`
- Accepted contribution commits: `none before this branch commit`
- Integration order: `single documentation candidate`
- Base repository: `pociie/collab-mono`
- Base remote and URL: `origin` / `https://github.com/pociie/collab-mono.git`
- Base ref and frozen commit: `origin/main` / `1193bda9097692c5b634d93956dce20d5f813e15`
- Work branch: `docs/nestjs-prisma-postgresql-adoption`
- Source-control mode: `new_worktree_from_remote_base`
- Worktree policy: `dedicated clean worktree; do not absorb the six unrelated local main commits`
- Branch scope: `documentation and planning only; no dependency, source, schema, runtime, or infrastructure implementation`
- Push remote and URL: `origin` / `https://github.com/pociie/collab-mono.git`
- Head repository and branch: `pociie/collab-mono` / `docs/nestjs-prisma-postgresql-adoption`
- PR repository and base: `pociie/collab-mono` / `main`
- Existing PR lookup: `pociie/collab-mono:docs/nestjs-prisma-postgresql-adoption -> pociie/collab-mono:main`
- Update policy: `merge the selected origin/main into a published branch; do not rebase without explicit approval`
- Commit policy: `one phase-atomic documentation commit after validation`
- Required checks: `knowledge fitness, reference fitness, phase-plan shape review, plan readiness analyzer, format check, loop link/architecture checks`
- PR evidence: `knowledge IDs, baseline commit, changed document paths, validation commands, compatibility statement, residual unknowns`
- Merge policy: `PR merge only; no direct push to main`
- Post-merge: `record merge commit, re-run knowledge discovery before Phase 0 selection, and settle the documentation worktree`

## Compatibility Impact

This documentation PR changes no runtime, public package surface, schema,
configuration key, developer command, infrastructure, or deployment. Future
phases must preserve existing APIs and storage behavior until their own
compatibility contract is accepted.

## Completion Criteria

The roadmap is complete only when:

1. every phase has an accepted completion transition or is explicitly
   superseded;
2. no phase remains selected and all phase-owned resources are settled;
3. at least one Nest service operates on the accepted PostgreSQL platform with
   real PostgreSQL integration evidence and production delivery evidence;
4. each existing storage class has an accepted retain, migrate, synchronize,
   or retire disposition;
5. durable knowledge, owner docs, validation commands, and follow-up work items
   reflect the accepted result;
6. no public contract or source-of-truth claim remains implicit.

Writing or merging this roadmap does not satisfy those criteria.
