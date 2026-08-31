# Backend Runtime And Persistence Baseline

## Knowledge Identity

- Knowledge ID: `knowledge:system:backend-persistence-baseline`
- Knowledge type: `system`
- Status: `current`
- Scope: `Collab backend runtime, configuration, persistence, testing, and local infrastructure at the selected repository baseline`
- Owners: `backend platform and owning bounded-context maintainers`
- Tags: `NestJS, persistence, in-memory, Notion, Obsidian, SQLite, Redis, Prisma, PostgreSQL, Testcontainers, Docker`
- Last reviewed: `2026-08-12`
- Review cadence: `30 days or on backend dependency, storage composition, schema, or deployment change`
- Content revision: `repository baseline 1193bda9097692c5b634d93956dce20d5f813e15`

## Summary

Collab already uses NestJS in several executable backend packages. The gap is
not framework installation; it is a consistent application-platform contract
for configuration, relational persistence, database lifecycle, migrations,
integration tests, and deployment.

At this baseline, Prisma ORM, `@prisma/adapter-pg`, `pg`, `@nestjs/config`,
Testcontainers, and PGlite are absent from manifests and the lockfile. Vitest
is already the repository test runner. Runtime data is split across explicit
in-memory adapters, Notion and Obsidian external adapters, local `node:sqlite`
stores, Dapr-facing adapters, and Redis-compatible adapter code. Only the
Woodpecker configuration has a Docker Compose file; there is no application
PostgreSQL Compose service or application production Dockerfile in the
observed baseline.

The accepted first implementation slice is the Reporting service. It is
already a NestJS service, owns repository and event-journal ports, and currently
selects an in-memory composition. That makes it a smaller PostgreSQL pilot than
changing Team or Workspace, whose Notion and Obsidian adapters carry product
storage semantics and provisioning behavior. The project operator accepted
this sequencing and PostgreSQL authority on 2026-08-12; the exact boundary is
recorded in the
[Phase 0 decision summary](../../plan/backend-platform/phase-0-decision-summary.md).

## Scope And Applicability

This page is a dated source map for backend platform planning. It covers source
and package evidence visible at the named commit. It does not assert live
production usage, external data volumes, current database contents, deployment
topology, secrets, service-level objectives, or migration acceptance.

Use the reusable
[`knowledge:architecture:nestjs-prisma-postgresql-platform`](../../../artifacts/knowledge/architecture/nestjs-prisma-postgresql-application-platform.md)
profile for stack usage. Use this page to understand where that profile can be
applied in this repository and where existing storage semantics must be
preserved.

## Knowledge Claims

| Claim ID                         | Kind             | Statement                                                                                                                                                                                                                                             | Confidence | Source refs                                                                                                                                |
| -------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `claim:baseline:nest-existing`   | fact             | Admin, Board, Chat Gateway, Reporting, and both Plugin Catalog runtimes already declare NestJS dependencies; Admin, Board, Chat Gateway, and Reporting expose concrete Nest modules.                                                                  | high       | `source:repo:package-manifests`, `source:repo:nest-modules`                                                                                |
| `claim:baseline:stack-gap`       | observation      | Prisma, `@prisma/adapter-pg`, `pg`, `@nestjs/config`, Testcontainers, and PGlite are not present in the root lockfile or workspace manifests at the baseline.                                                                                         | high       | `source:repo:dependency-search`                                                                                                            |
| `claim:baseline:config-gap`      | fact             | Backend runtimes primarily use custom option resolvers and direct `process.env` reads; Zod exists in selected packages but is not wired through a shared Nest `ConfigModule` bootstrap contract.                                                      | high       | `source:repo:runtime-options`, `source:repo:dependency-search`                                                                             |
| `claim:baseline:notion-obsidian` | fact             | Team Collaboration and Workspace own concrete outbound Notion and Obsidian adapters; Admin and Board composition select these adapters through storage configuration and factories.                                                                   | high       | `source:repo:team-storage`, `source:repo:workspace-storage`                                                                                |
| `claim:baseline:sqlite`          | fact             | Agent Runtime uses `node:sqlite` for workspace-local session, model-cost, projection, and work-history records under `.collab/memory`; Admin uses `node:sqlite` for its local control/security store.                                                 | high       | `source:repo:agent-sqlite`, `source:repo:admin-sqlite`                                                                                     |
| `claim:baseline:memory-defaults` | fact             | Conversation composition and Reporting runtime select in-memory repositories or journals by default; additional in-memory adapters support Agent Runtime, Workspace workflow journals, Chat Gateway coordination, and tests.                          | high       | `source:repo:conversation-composition`, `source:repo:reporting-providers`, `source:repo:memory-search`                                     |
| `claim:baseline:redis-state`     | fact             | Conversation contains Redis-compatible channel, execution, and share-session adapters, but no concrete Redis client dependency or current Chat Gateway composition binding was observed; the active share-session provider selects in-memory storage. | high       | `source:repo:conversation-redis`, `source:repo:gateway-composition`, `source:repo:package-manifests`                                       |
| `claim:baseline:infra-gap`       | observation      | The repository has Dapr runtime profiles and a Woodpecker Docker Compose file, but no application PostgreSQL Compose service, Testcontainers setup, Prisma schema, or application production Dockerfile at the baseline.                              | high       | `source:repo:infra-inventory`, `source:repo:dependency-search`                                                                             |
| `claim:baseline:reporting-pilot` | decision-context | Reporting is the accepted first relational persistence pilot because it already exposes repository/event-journal ports, runs in NestJS, and currently loses data on process restart through its selected in-memory composition.                       | high       | `source:repo:reporting-readme`, `source:repo:reporting-providers`, `source:local:module-operating-model`, `source:local:phase-0-decisions` |
| `claim:baseline:no-big-bang`     | decision-context | PostgreSQL adoption should not perform a big-bang replacement of Notion, Obsidian, SQLite, Redis, or all in-memory adapters; every data class needs an explicit authority, durability, synchronization, and cutover decision.                         | high       | `source:local:engineering-operating-model`, `source:knowledge:platform-profile`                                                            |

## Sources And Provenance

| Source ID                                  | Authority           | Locator                                                                                                                                                                        | Revision or observation                                                | Supports                                                                            | Limitations                                                         |
| ------------------------------------------ | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `source:repo:package-manifests`            | owner-document      | workspace `package.json` files and root `package.json`                                                                                                                         | commit `1193bda9097692c5b634d93956dce20d5f813e15`, observed 2026-08-12 | `claim:baseline:nest-existing`, `claim:baseline:redis-state`                        | Dependency declarations do not prove live deployment.               |
| `source:repo:nest-modules`                 | owner-document      | `apps/components/{generic-sub-domain,supporting-domain}/**/app.module.ts`                                                                                                      | same baseline                                                          | `claim:baseline:nest-existing`                                                      | Only inspected executable module entrypoints.                       |
| `source:repo:dependency-search`            | runtime-observation | search for selected package names in manifests and `package-lock.json`                                                                                                         | same baseline, observed 2026-08-12                                     | `claim:baseline:stack-gap`, `claim:baseline:config-gap`, `claim:baseline:infra-gap` | Absence can become stale after any lockfile or manifest change.     |
| `source:repo:runtime-options`              | owner-document      | Admin and Board `composition/runtime/*.options.ts` plus security option resolvers                                                                                              | same baseline                                                          | `claim:baseline:config-gap`                                                         | Does not enumerate every environment read in the repository.        |
| `source:repo:team-storage`                 | owner-document      | [Team storage composition](../../../apps/components/core-domain/team-collaboration/composition/team/team-storage-composition.ts) and Admin storage factory                     | same baseline                                                          | `claim:baseline:notion-obsidian`                                                    | External provider state was not queried.                            |
| `source:repo:workspace-storage`            | owner-document      | [Workspace storage composition](../../../apps/components/core-domain/workspace/composition/workspace/workspace-storage-composition.ts) and Board storage factory               | same baseline                                                          | `claim:baseline:notion-obsidian`                                                    | External provider state was not queried.                            |
| `source:repo:agent-sqlite`                 | owner-document      | `apps/components/core-domain/agent-runtime/adapters/outbound/{session-store,work-history-ledger}/`                                                                             | same baseline                                                          | `claim:baseline:sqlite`                                                             | Data volume and portability were not measured.                      |
| `source:repo:admin-sqlite`                 | owner-document      | [Admin SQLite control database](../../../apps/components/generic-sub-domain/admin/adapters/outbound/control-store/sqlite-control-database.ts) and security-control composition | same baseline                                                          | `claim:baseline:sqlite`                                                             | Live security-store configuration was intentionally not inspected.  |
| `source:repo:conversation-composition`     | owner-document      | [Conversation composition](../../../apps/components/core-domain/conversation/composition/conversation-module.ts)                                                               | same baseline                                                          | `claim:baseline:memory-defaults`                                                    | Does not prove all consumers use the same factory.                  |
| `source:repo:reporting-providers`          | owner-document      | [Reporting providers](../../../apps/components/generic-sub-domain/reporting/providers/report.providers.ts)                                                                     | same baseline                                                          | `claim:baseline:memory-defaults`, `claim:baseline:reporting-pilot`                  | Shows current runtime binding, not accepted migration priority.     |
| `source:repo:memory-search`                | runtime-observation | repository search for concrete in-memory construction outside tests                                                                                                            | same baseline, observed 2026-08-12                                     | `claim:baseline:memory-defaults`                                                    | Some adapters may be intentionally ephemeral.                       |
| `source:repo:conversation-redis`           | owner-document      | `apps/components/core-domain/conversation/adapters/outbound/redis/`                                                                                                            | same baseline                                                          | `claim:baseline:redis-state`                                                        | Duck-typed client compatibility is not a tested production binding. |
| `source:repo:gateway-composition`          | owner-document      | [Chat Gateway conversation providers](../../../apps/components/generic-sub-domain/chat-gateway/composition/conversation-module.providers.ts)                                   | same baseline                                                          | `claim:baseline:redis-state`                                                        | Only the selected composition at this revision.                     |
| `source:repo:infra-inventory`              | runtime-observation | inventory of Compose, Dockerfile, Prisma schema, and `apps/infra` paths                                                                                                        | same baseline, observed 2026-08-12                                     | `claim:baseline:infra-gap`                                                          | Generated and external deployment repositories were outside scope.  |
| `source:repo:reporting-readme`             | owner-document      | [Reporting module README](../../../apps/components/generic-sub-domain/reporting/README.md)                                                                                     | same baseline                                                          | `claim:baseline:reporting-pilot`                                                    | Responsibility document, not migration acceptance.                  |
| `source:local:module-operating-model`      | owner-document      | [Module Operating Model](../../architecture/module-operating-model.md)                                                                                                         | same baseline                                                          | `claim:baseline:reporting-pilot`                                                    | Architecture guidance only.                                         |
| `source:local:engineering-operating-model` | owner-document      | [Engineering Operating Model](../../architecture/engineering-operating-model.md)                                                                                               | same baseline                                                          | `claim:baseline:no-big-bang`                                                        | Decision support only.                                              |
| `source:knowledge:platform-profile`        | owner-document      | [NestJS, Prisma, and PostgreSQL application platform](../../../artifacts/knowledge/architecture/nestjs-prisma-postgresql-application-platform.md)                              | initial profile 2026-08-12                                             | `claim:baseline:no-big-bang`                                                        | Reusable guidance, not project-state evidence.                      |
| `source:local:phase-0-decisions`           | owner-decision      | [Phase 0 decision summary](../../plan/backend-platform/phase-0-decision-summary.md)                                                                                            | accepted 2026-08-12                                                    | `claim:baseline:reporting-pilot`                                                    | Authorizes Reporting only; no other store is promoted.              |

## Current Capability Map

| Surface              | Current implementation                                       | Current role                                         | PostgreSQL adoption implication                                                                                            |
| -------------------- | ------------------------------------------------------------ | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Admin runtime        | NestJS 10, CQRS, custom option resolvers                     | team/control HTTP runtime and local security control | adopt validated Nest config; decide separately whether local control SQLite remains local or becomes shared PostgreSQL     |
| Board runtime        | NestJS 10, CQRS, custom option resolvers                     | workspace HTTP/subscription runtime                  | adopt validated Nest config; preserve Workspace storage ports                                                              |
| Chat Gateway         | NestJS 10, CQRS, WebSocket, Dapr                             | conversation ingress and prompt orchestration        | in-memory conversation state is a later persistence candidate; Redis remains an optional short-lived state/cache adapter   |
| Reporting            | NestJS 10, CQRS, in-memory report composition                | report streams, evidence, review, and publication    | recommended first Prisma/PostgreSQL repository and event-journal pilot                                                     |
| Team Collaboration   | framework-independent core with Notion/Obsidian adapters     | teams, membership, projects, settings                | do not inject Prisma into domain/application; decide whether PostgreSQL is canonical, mirror, or index before adapter work |
| Workspace            | framework-independent core with Notion/Obsidian adapters     | documents, missions, goals, workflows                | preserve provider semantics and conflict behavior; treat relational adoption as a separate migration project               |
| Agent Runtime        | framework-independent core plus local `node:sqlite` adapters | sessions, cost, projections, work history            | keep workspace-local SQLite by default until a multi-process or centralized-authority requirement is accepted              |
| Conversation core    | in-memory default plus Dapr/Redis-compatible adapters        | channels, messages, execution, memory, threads       | add PostgreSQL adapters only through existing ports; unit compositions may remain in-memory                                |
| Local infrastructure | Dapr profiles; Woodpecker Compose only                       | local service orchestration and CI gateway           | add application Compose for PostgreSQL and optional Redis in a bounded infrastructure phase                                |
| Tests                | Vitest; provider-specific and hardening suites               | unit, component, and selected live-provider evidence | add real PostgreSQL Testcontainers tests; do not make PGlite the default parity gate                                       |

## Data Authority Classification Before Migration

| Data class                                            | Baseline authority                          | Default planning disposition                                         | Required decision before change                                                           |
| ----------------------------------------------------- | ------------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| report aggregate streams and report journals          | process-local in-memory runtime             | PostgreSQL pilot candidate                                           | event ordering, optimistic concurrency, transaction boundary, rebuild/read-model contract |
| conversation channels, messages, threads, execution   | process-local in-memory runtime             | later PostgreSQL candidate                                           | retention, ordering, multi-instance behavior, Redis relationship, privacy                 |
| transient prompt-run gates, registries, and observers | process-local in-memory runtime             | keep in-memory unless recovery requirements prove otherwise          | restart behavior and evidence retention                                                   |
| team/workspace authored content                       | selected Notion or Obsidian adapter         | preserve external adapter during pilot                               | canonical writer, sync direction, offline edits, conflict resolution, identity mapping    |
| Admin control/security records                        | local `node:sqlite`                         | retain for single-host mode; assess PostgreSQL for shared deployment | secret handling, encryption, invitation/session cutover, rollback                         |
| Agent Runtime session and work-history records        | workspace-local `.collab/memory/session.db` | retain SQLite by default                                             | whether local workspace state must become shared, remote, or multi-writer                 |
| Redis-compatible conversation records                 | adapter code, not selected client binding   | classify as cache/coordination unless explicitly promoted            | TTL, write durability, cache rebuild, failure semantics                                   |
| test doubles                                          | in-memory                                   | retain for unit tests                                                | ensure production profiles cannot silently select them                                    |

## Proposed Work Classification

| Work category                   | Primary owner                                                | First bounded outcome                                                | Cross-cutting risk                                              |
| ------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------- | --------------------------------------------------------------- |
| architecture and data authority | each owning bounded context plus architecture decision owner | accepted authority matrix and ADRs                                   | accidental global database model or hidden provider replacement |
| application platform            | one selected Nest runtime, initially Reporting               | validated configuration and one lifecycle-managed Prisma client      | framework leakage into domain/application                       |
| relational adapter              | Reporting outbound adapters                                  | Prisma-backed repository/event journal with domain mapping           | ORM types becoming public contracts                             |
| schema and migration            | Reporting persistence owner                                  | one committed schema and migration history                           | unsafe migration edits or global schema ownership               |
| test platform                   | Reporting plus E2E/infrastructure owners                     | Vitest integration suite using Testcontainers PostgreSQL             | slow/flaky CI or PGlite substitution                            |
| local infrastructure            | `apps/infra` and configuration owners                        | Compose PostgreSQL with health check and explicit developer commands | root workspace/script churn and port/volume ambiguity           |
| production delivery             | deployment/CI owners                                         | Docker image, migration job, readiness, rollback evidence            | app startup racing migrations or unbounded pools                |
| legacy coexistence              | Team, Workspace, Admin, Agent Runtime, Conversation owners   | per-store retain/migrate/synchronize decisions                       | data loss, dual-write divergence, secret exposure               |

## Accepted Pilot Boundary

Reporting is the accepted pilot under the Phase 0 decision and readiness
review:

1. Keep report domain, application ports, commands, readers, and public exports
   unchanged.
2. Add a PostgreSQL outbound adapter and a Nest composition module inside the
   Reporting package; do not expose Prisma-generated types.
3. Add service-scoped Prisma schema and migrations under the Reporting owner
   unless an accepted ADR selects another schema topology.
4. Keep `createInMemoryReportComposition()` for unit tests and explicitly named
   ephemeral compositions.
5. Bind production-like runtime profiles to PostgreSQL and fail closed when
   required configuration or connectivity is unavailable.
6. Prove behavior with the existing Vitest suite plus Testcontainers-backed
   repository, migration, restart, and concurrency tests.

Team and Workspace should not be the pilot because their current providers are
not merely implementation details: provisioning, schema discovery, external
edits, and provider identity are visible behaviors. Admin security SQLite and
Agent Runtime session SQLite also have distinct local durability and sensitive
data concerns that require separate decisions.

## Relationships

- [`knowledge:architecture:nestjs-prisma-postgresql-platform`](../../../artifacts/knowledge/architecture/nestjs-prisma-postgresql-application-platform.md)
- [Backend platform adoption roadmap](../../plan/backend-platform/nestjs-prisma-postgresql-adoption-roadmap.md)
- [Project Structure](../../architecture/project-structure.md)
- [Module Operating Model](../../architecture/module-operating-model.md)
- [Engineering Operating Model](../../architecture/engineering-operating-model.md)
- [Knowledge Context Contract](../../../artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context/contract.md)

## Retrieval Cues

`current persistence`, `backend storage`, `NestJS already installed`,
`Prisma missing`, `PostgreSQL adoption`, `in-memory repository`, `Notion
adapter`, `Obsidian adapter`, `node:sqlite`, `.collab/memory/session.db`,
`Redis adapter`, `Reporting persistence`, `Testcontainers`, `PGlite`, `Docker
Compose`, `database migration plan`, `storage source of truth`.

## Unknowns And Conflicts

- PostgreSQL is accepted as canonical only for Reporting production-like
  aggregate streams and journals; no other listed data class is promoted.
- The intended production deployment topology and replica count were not found
  in the inspected source; pool budgets cannot yet be selected.
- Existing Notion/Obsidian production data volume, external-edit frequency,
  and conflict expectations are unknown.
- It is unknown whether Admin control data must remain per-workspace/per-host or
  become shared across instances.
- Redis adapter code exists without a selected client or runtime composition;
  its intended production status needs an explicit decision.
- The repository pins Node 22/npm 10 and TypeScript 6, while current Nest
  packages are 10.x. Dependency compatibility must be proven in the pilot; a
  Nest major upgrade is intentionally outside the first persistence slice.

## Invalidation And Refresh

Refresh after any backend manifest or lockfile change involving NestJS,
Prisma, PostgreSQL, configuration, test containers, SQLite, Redis, or provider
SDKs; after a storage composition binding changes; after a schema, migration,
Compose file, or Dockerfile is added; or before selecting an implementation
phase. If the baseline commit no longer contains the cited paths, treat this
page as stale and recompute the inventory.

## Non-Authority Boundary

This source map does not select a phase, approve Reporting as the pilot, assign
schema ownership, authorize dependency installation, connect to provider data,
copy or delete records, run a migration, change CI/deployment, or accept a pull
request. Those actions require a selected phase contract, exact current-base
review, owner approval, and validation evidence.

## Change History

- 2026-08-12: Recorded the accepted Reporting pilot and linked the Phase 0
  authority decision without changing other store dispositions.
- 2026-08-12: Recorded the initial backend runtime and persistence baseline and
  proposed Reporting as the first bounded PostgreSQL pilot.
