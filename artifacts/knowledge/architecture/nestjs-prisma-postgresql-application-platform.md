# NestJS, Prisma, And PostgreSQL Application Platform

## Knowledge Identity

- Knowledge ID: `knowledge:architecture:nestjs-prisma-postgresql-platform`
- Knowledge type: `system`
- Status: `current`
- Scope: `long-running TypeScript services that use NestJS with PostgreSQL through Prisma ORM`
- Owners: `application-platform architecture and persistence adapter reviewers`
- Tags: `NestJS, Prisma, PostgreSQL, pg, configuration, migration, Vitest, Testcontainers, Docker Compose, PGlite`
- Last reviewed: `2026-08-12`
- Review cadence: `90 days or on selected NestJS, Prisma, PostgreSQL, Testcontainers, or Compose major-version change`
- Content revision: `initial application-platform profile 2026-08-12`

## Summary

This profile explains how to combine NestJS, Prisma ORM, the `pg` driver,
PostgreSQL, Zod configuration validation, Vitest, Testcontainers, Docker
Compose, and production containers without moving domain or application
language into framework code. It is reusable decision support for a service
that has already chosen this stack; it does not choose which data a service
owns or authorize a migration.

The default operating model is:

| Concern                | Default                                                                                        |
| ---------------------- | ---------------------------------------------------------------------------------------------- |
| application runtime    | NestJS modules, dependency injection, startup, and shutdown lifecycle                          |
| configuration          | `@nestjs/config` with one synchronous Zod validation function at bootstrap                     |
| relational data access | Prisma Client instantiated with `@prisma/adapter-pg` over `pg`                                 |
| schema evolution       | committed Prisma schema and full Prisma Migrate history                                        |
| unit tests             | Vitest with application ports replaced by in-memory or deterministic doubles                   |
| integration tests      | Vitest against a real PostgreSQL container through Testcontainers                              |
| local infrastructure   | Docker Compose for PostgreSQL and other shared runtime dependencies                            |
| source hot reload      | Nest watch on the host; Compose Watch only for an explicitly containerized developer loop      |
| production             | immutable Docker image, explicit migration job, health/readiness checks, and graceful shutdown |

## Scope And Applicability

Apply this profile to Node.js services where PostgreSQL is an accepted internal
data authority and NestJS is the runtime composition boundary. It assumes a
hexagonal or ports-and-adapters design in which domain and application code do
not import NestJS, Prisma, `pg`, environment readers, containers, or migration
tools.

This profile does not require one global Prisma schema for a monorepo. A
bounded context or independently deployed service should normally own its
schema, generated client, migration history, repositories, and transaction
boundary. Shared infrastructure may own provider-neutral configuration and
connection conventions, but must not become a warehouse for generated models
from unrelated domains.

Exact package versions, PostgreSQL image digests, pool sizes, timeouts, schema
names, tenant isolation, migration windows, backup policy, and deployment
ordering must be selected by the consuming project. Examples in vendor
documentation change across major versions; re-check the selected-version
documentation before implementation.

## Knowledge Claims

| Claim ID                           | Kind             | Statement                                                                                                                                                                                                                                                                                               | Confidence | Source refs                                                                             |
| ---------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------- |
| `claim:platform:layer-placement`   | decision-context | NestJS modules and providers belong in composition or inbound runtime adapters; Prisma, `pg`, and database details belong in outbound adapters and composition; domain and application contracts remain framework-independent.                                                                          | high       | `source:local:module-operating-model`, `source:nest:custom-providers`                   |
| `claim:platform:config-validation` | procedure        | `ConfigModule.forRoot({ validate })` can run a synchronous Zod parser over the startup environment; throwing from validation prevents application bootstrap, so consumers should inject validated configuration rather than repeatedly reading `process.env`.                                           | high       | `source:nest:configuration`, `source:local:module-operating-model`                      |
| `claim:platform:driver-adapter`    | fact             | Prisma supports PostgreSQL through the JavaScript `pg` driver and `@prisma/adapter-pg`; the runtime connection string is supplied when constructing `PrismaPg`.                                                                                                                                         | high       | `source:prisma:database-drivers`, `source:prisma:postgresql`                            |
| `claim:platform:client-lifecycle`  | procedure        | A long-running service should reuse one Prisma Client per application process and bound pool, avoid per-request construction/disconnection, and integrate deliberate startup/readiness and shutdown behavior with the Nest lifecycle.                                                                   | high       | `source:prisma:connections`, `source:nest:lifecycle`                                    |
| `claim:platform:migration-history` | procedure        | The complete Prisma migration history is source-controlled with the schema; development creates migrations with `migrate dev`, while testing/staging/production apply committed migrations with `migrate deploy`.                                                                                       | high       | `source:prisma:migrate-workflows`, `source:prisma:migration-history`                    |
| `claim:platform:test-fidelity`     | decision-context | Repository integration and migration tests should use a real PostgreSQL server through Testcontainers when production uses PostgreSQL; unit tests may continue to replace outbound ports with in-memory implementations.                                                                                | high       | `source:testcontainers:postgresql`, `source:nest:testing`                               |
| `claim:platform:pglite-policy`     | decision-context | PGlite is not the default repository integration database because it is a WASM-embedded PostgreSQL distribution with different connection and runtime characteristics; it may be admitted only for an explicitly bounded test or embedded-use case that also retains real PostgreSQL contract coverage. | high       | `source:pglite:about`, `source:pglite:api`, `source:prisma:database-drivers`            |
| `claim:platform:local-compose`     | procedure        | Docker Compose should declare health checks for PostgreSQL and gate dependent services with `service_healthy`; application source hot reload can remain a host Nest watch process, while Compose Watch is an optional container-development mode.                                                       | high       | `source:docker:startup-order`, `source:docker:compose-watch`, `source:nest:cli-scripts` |
| `claim:platform:data-authority`    | decision-context | Choosing Prisma as the relational access standard does not make every external store, local SQLite database, cache, event journal, or in-memory test double PostgreSQL-owned; each data class needs an explicit authority, durability, and migration decision.                                          | high       | `source:local:engineering-operating-model`, `source:local:module-operating-model`       |

## Sources And Provenance

| Source ID                                  | Authority        | Locator                                                                                                                                     | Revision or observation                    | Supports                                                                                              | Limitations                                                                              |
| ------------------------------------------ | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `source:local:module-operating-model`      | owner-document   | [Module Operating Model](../../../docs/architecture/module-operating-model.md)                                                              | repository baseline observed 2026-08-12    | `claim:platform:layer-placement`, `claim:platform:config-validation`, `claim:platform:data-authority` | Project architecture rule, not vendor API documentation.                                 |
| `source:local:engineering-operating-model` | owner-document   | [Engineering Operating Model](../../../docs/architecture/engineering-operating-model.md)                                                    | repository baseline observed 2026-08-12    | `claim:platform:data-authority`                                                                       | Decision support only; does not accept a storage choice.                                 |
| `source:nest:custom-providers`             | primary-external | [NestJS custom providers](https://docs.nestjs.com/fundamentals/custom-providers)                                                            | official documentation observed 2026-08-12 | `claim:platform:layer-placement`                                                                      | Shows DI mechanisms, not this repository's layer ownership.                              |
| `source:nest:configuration`                | primary-external | [NestJS configuration](https://docs.nestjs.com/techniques/configuration)                                                                    | official documentation observed 2026-08-12 | `claim:platform:config-validation`                                                                    | Official examples use Joi or class validation; Zod is the local custom validator choice. |
| `source:nest:lifecycle`                    | primary-external | [NestJS lifecycle events](https://docs.nestjs.com/fundamentals/lifecycle-events)                                                            | official documentation observed 2026-08-12 | `claim:platform:client-lifecycle`                                                                     | Shutdown hooks still require correct application bootstrap and signal handling.          |
| `source:nest:testing`                      | primary-external | [NestJS testing](https://docs.nestjs.com/fundamentals/testing)                                                                              | official documentation observed 2026-08-12 | `claim:platform:test-fidelity`                                                                        | Examples use Jest; Nest testing utilities can be driven by Vitest in this profile.       |
| `source:nest:cli-scripts`                  | primary-external | [NestJS CLI scripts](https://docs.nestjs.com/cli/scripts)                                                                                   | official documentation observed 2026-08-12 | `claim:platform:local-compose`                                                                        | Does not require the Nest CLI when a project deliberately retains another compiler loop. |
| `source:prisma:database-drivers`           | primary-external | [Prisma database drivers](https://www.prisma.io/docs/orm/core-concepts/supported-databases/database-drivers)                                | official documentation observed 2026-08-12 | `claim:platform:driver-adapter`, `claim:platform:pglite-policy`                                       | Adapter construction and defaults vary by Prisma major version.                          |
| `source:prisma:postgresql`                 | primary-external | [Prisma PostgreSQL connector](https://www.prisma.io/docs/orm/core-concepts/supported-databases/postgresql)                                  | official documentation observed 2026-08-12 | `claim:platform:driver-adapter`                                                                       | Hosted and self-managed PostgreSQL choices remain project decisions.                     |
| `source:prisma:connections`                | primary-external | [Prisma database connections](https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/databases-connections)                   | official documentation observed 2026-08-12 | `claim:platform:client-lifecycle`                                                                     | Pool settings must be recalculated for the selected driver and deployment replica count. |
| `source:prisma:migrate-workflows`          | primary-external | [Prisma development and production migration workflows](https://www.prisma.io/docs/orm/prisma-migrate/workflows/development-and-production) | official documentation observed 2026-08-12 | `claim:platform:migration-history`                                                                    | Does not define this project's release approval or rollback policy.                      |
| `source:prisma:migration-history`          | primary-external | [Prisma migration histories](https://www.prisma.io/docs/orm/prisma-migrate/understanding-prisma-migrate/migration-histories)                | official documentation observed 2026-08-12 | `claim:platform:migration-history`                                                                    | Existing databases may require a separate baseline procedure.                            |
| `source:testcontainers:postgresql`         | primary-external | [Testcontainers for Node.js PostgreSQL module](https://node.testcontainers.org/modules/postgresql/)                                         | official documentation observed 2026-08-12 | `claim:platform:test-fidelity`                                                                        | Docker-compatible runtime availability remains an environment prerequisite.              |
| `source:pglite:about`                      | primary-external | [What is PGlite](https://pglite.dev/docs/about)                                                                                             | official documentation observed 2026-08-12 | `claim:platform:pglite-policy`                                                                        | PGlite is useful for other bounded embedded and unit-test cases.                         |
| `source:pglite:api`                        | primary-external | [PGlite API](https://pglite.dev/docs/api)                                                                                                   | official documentation observed 2026-08-12 | `claim:platform:pglite-policy`                                                                        | API support does not prove parity with the selected production PostgreSQL image.         |
| `source:docker:startup-order`              | primary-external | [Docker Compose startup order](https://docs.docker.com/compose/how-tos/startup-order/)                                                      | official documentation observed 2026-08-12 | `claim:platform:local-compose`                                                                        | Readiness of application-level migrations still needs its own check.                     |
| `source:docker:compose-watch`              | primary-external | [Docker Compose Watch](https://docs.docker.com/compose/how-tos/file-watch/)                                                                 | official documentation observed 2026-08-12 | `claim:platform:local-compose`                                                                        | Optional developer workflow, not a production runtime mechanism.                         |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `application-platform knowledge reviewer`
- Method: `official vendor documentation comparison, local layer-rule review, and production-parity counterexample review`
- Residual uncertainty: `exact dependency majors, pool budget, deployment topology, schema ownership, tenant model, and data migration order remain project decisions`

## Recommended Application Shape

```text
<owning-service>/
  domain/                         # no NestJS, Prisma, pg, or environment imports
  application/
    ports/outbound/               # repository and unit-of-work capabilities
    use-cases/
  adapters/outbound/postgresql/   # Prisma-backed repository implementations
  composition/database/           # Nest module, tokens, client lifecycle, health
  prisma/
    schema.prisma                 # this service's persistence model
    migrations/                   # complete immutable migration history
  test/
    unit/                         # Vitest plus port doubles
    integration/                  # Vitest plus Testcontainers PostgreSQL
```

Do not export the generated Prisma client or Prisma input/output types from a
feature root. Map persistence records to domain values or application read
models inside the outbound adapter. A transaction that spans repositories
should be exposed through an application-owned unit-of-work capability only
when the use case owns that atomic boundary.

## Runtime And Configuration Procedure

1. Select compatible dependency majors and pin them in the owning package and
   lockfile. Do not combine the first persistence slice with an unrelated
   NestJS major upgrade.
2. Define one Zod environment schema for the service runtime. Pass a custom
   synchronous validator to `ConfigModule.forRoot`; return normalized values
   and fail before network listeners start.
3. Keep migration configuration and runtime configuration explicit. A
   production pooler URL may differ from the direct URL used by migration
   tooling.
4. Construct one `PrismaPg` adapter and one Prisma Client for the Nest
   application scope. Configure `pg` pool limits and timeouts from validated
   configuration rather than accepting unreviewed defaults.
5. Make database readiness observable. If the service requires eager
   connectivity, establish it during module/application initialization and
   fail startup clearly; close owned resources during application shutdown.
6. Call `enableShutdownHooks()` in executable Nest entrypoints that rely on
   signal-triggered cleanup. Tests must close the Nest application and
   container even when assertions fail.
7. Inject application repository ports, not Prisma Client, into use cases.
   Unit tests replace those ports. Integration tests instantiate the real
   PostgreSQL adapter and apply the committed migration history.

## Migration Procedure

- Development schema work: create a named migration with `prisma migrate dev`,
  inspect generated SQL, run integration tests, and commit the schema plus the
  complete migration directory.
- CI/test environments: create a clean PostgreSQL database and run
  `prisma migrate deploy` before repository or application integration tests.
- Staging/production: run `migrate deploy` as an explicit, observable release
  step before starting code that requires the new schema. Do not run
  `migrate dev`, `migrate reset`, or an implicit `db push` against production.
- Expand/contract changes: introduce backward-compatible schema first, deploy
  compatible readers/writers, backfill with resumable evidence, switch reads,
  and remove the old shape only in a later migration.
- Existing stores: define source authority, identity mapping, idempotency,
  conflict policy, checkpointing, verification, and rollback before copying
  data. A Prisma migration changes PostgreSQL schema; it is not by itself a
  Notion, Obsidian, SQLite, or in-memory data migration.

## Test And Infrastructure Procedure

- Unit tests remain fast and infrastructure-free. They verify domain rules,
  use cases, mappings, and error translation through ports.
- PostgreSQL adapter tests use Testcontainers with a pinned PostgreSQL image,
  apply the same committed migrations used in delivery, and assert constraints,
  transactions, concurrency behavior, and mappings.
- Reuse a container only at a deliberate test-suite boundary. Isolate tests by
  database, schema, or deterministic cleanup; do not hide order dependence.
- Docker Compose owns developer PostgreSQL and optional Redis services, named
  volumes, health checks, ports, and non-secret defaults. It must not become
  the source for production credentials.
- Prefer host `nest start --watch` (or the repository's accepted equivalent)
  with only infrastructure in Compose. Add Compose Watch only when the team
  selects full container development and validates file synchronization,
  dependency rebuild, signal handling, and generated Prisma artifacts.
- PGlite may support a separately named fast test profile, but it cannot
  replace the real PostgreSQL integration and migration gate without explicit
  parity evidence and an accepted decision.

## Failure And Recovery Boundaries

- Invalid environment: fail startup before listeners and redact secret values
  from errors.
- Database unavailable: expose a failed readiness state; do not silently swap
  to in-memory persistence in a production profile.
- Pool exhaustion: bound pools per replica, add acquisition timeouts and
  metrics, and calculate total connections across all service instances.
- Migration failure: stop rollout, preserve migration and database evidence,
  and use the accepted repair/roll-forward procedure. Never edit an applied
  migration silently.
- External-store drift: stop import/synchronization when identities or source
  revisions are ambiguous; do not resolve conflicts with last-write-wins unless
  that policy was explicitly accepted.
- Test runtime unavailable: report the Docker/Testcontainers prerequisite as a
  skipped or blocked integration gate; do not substitute PGlite and claim
  production parity.

## Relationships

- `knowledge:architecture:characteristics-tradeoffs`
- `knowledge:architecture:decision-records`
- `knowledge:governance:repository-policy`
- [Project Structure](../../../docs/architecture/project-structure.md)
- [Module Operating Model](../../../docs/architecture/module-operating-model.md)
- [Knowledge Context Contract](../../agent-loop/execution-preparation/context-resolution/knowledge-context/contract.md)

## Retrieval Cues

`NestJS Prisma`, `Prisma PostgreSQL`, `@prisma/adapter-pg`, `pg pool`,
`ConfigModule Zod`, `PrismaService`, `OnModuleInit`, `OnModuleDestroy`,
`Prisma Migrate`, `migrate deploy`, `Vitest PostgreSQL`, `Testcontainers`,
`PGlite`, `Docker Compose`, `Compose Watch`, `Nest watch`, `repository adapter`,
`database module`, `production Docker`, `Notion migration`, `Obsidian migration`,
`SQLite migration`, `in-memory repository`.

## Unknowns And Conflicts

- A universal single Prisma schema can simplify tooling but couples unrelated
  bounded contexts and migrations. This profile defaults to service ownership;
  a project may choose another topology only through an explicit decision.
- Eager connection during Nest startup gives early failure but increases
  startup dependency coupling. Lazy connection is supported by Prisma. The
  selected readiness contract decides which behavior is required.
- A repository may already use another compiler/watch loop. Nest watch is the
  default target, not permission to rewrite working build tooling in the same
  persistence slice.
- PostgreSQL can become the internal source of truth while Notion or Obsidian
  remains an authored external source. Direction, conflict resolution, and
  offline behavior are domain decisions, not ORM defaults.

## Invalidation And Refresh

Refresh this page when the selected NestJS or Prisma major changes, Prisma
driver-adapter construction or migration guidance changes, Testcontainers or
Compose lifecycle semantics change, PGlite becomes an accepted production
runtime, or the local module operating model changes. A stale page may guide
discovery but must not select versions or authorize migration commands.

## Non-Authority Boundary

This profile does not choose a bounded context, accept PostgreSQL as a data
authority, approve a schema, set credentials or pool limits, mutate a database,
run a migration, change a deployment, or authorize a release. A selected plan,
owning module, delivery contract, validation evidence, and appropriate human or
system authority remain required.

## Change History

- 2026-08-12: Added the initial NestJS, Prisma, PostgreSQL application-platform
  profile with configuration, lifecycle, migration, test, infrastructure, and
  external-store coexistence guidance.
