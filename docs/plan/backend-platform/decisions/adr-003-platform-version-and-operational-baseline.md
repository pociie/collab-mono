# ADR-003: Platform Version And Operational Baseline

## Status

`accepted`

Accepted on 2026-08-12 for the Reporting pilot. The project operator delegated
the Node baseline decision and authorized stacked implementation without first
merging the planning PR.

## Context And Decision Drivers

- Product/domain value reference: use one reproducible NestJS/Prisma/PostgreSQL
  path from local validation through production delivery.
- Stakeholders and decision owner: backend platform owner, Reporting owner,
  test-infrastructure owner, and deployment owner.
- Quality-attribute scenarios and measures: clean installation on the declared
  Node line, deterministic Prisma generation/migration, a bounded connection
  pool, real PostgreSQL tests, and explicit migration ownership.
- Constraints, assumptions, and unknowns: the repository uses NestJS 10,
  TypeScript 6, Vitest 4, and Node 22; production replica count, connection
  budget, backup system, registry, and deployment target are not present in the
  selected source baseline.
- Related knowledge: `knowledge:architecture:nestjs-prisma-postgresql-platform`.

## Considered Options

| Option                                                                    | Strengthened characteristics                                              | Weakened characteristics                     | Evidence                                                           | Reversibility                      |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------ | ---------------------------------- |
| retain NestJS 10 and adopt current compatible persistence/config packages | bounded blast radius, no framework migration mixed into persistence       | defers NestJS 11 benefits                    | `@nestjs/config` 4 supports Nest 10/11; current service is Nest 10 | high                               |
| upgrade NestJS while adding persistence                                   | newest framework line                                                     | much larger compatibility and review surface | not required by Prisma or ConfigModule                             | medium                             |
| Node `>=22.22 <23`                                                        | satisfies Prisma 7 and Testcontainers 12 on the repository's Node 22 line | excludes earlier Node 22 patches and Node 24 | Prisma 7 requires Node 22.12+; Testcontainers 12 requires 22.22+   | high through a later toolchain ADR |

## Decision

Use this baseline for the adoption stack:

| Surface                 | Selected baseline                                        |
| ----------------------- | -------------------------------------------------------- |
| Node                    | `>=22.22 <23`; local pin `22.22.0`                       |
| npm                     | `10.x`                                                   |
| NestJS                  | retain the Reporting service's `10.4.x` major/minor line |
| `@nestjs/config`        | `4.0.4`                                                  |
| Zod                     | `4.1.12`                                                 |
| Prisma CLI and Client   | `7.9.1`                                                  |
| `@prisma/adapter-pg`    | `7.9.1`                                                  |
| `pg`                    | `8.23.0`                                                 |
| Vitest                  | retain repository `4.1.8`                                |
| Testcontainers packages | `12.1.0`                                                 |
| PostgreSQL              | major 17; local/test image `postgres:17.10-alpine3.23`   |
| PGlite                  | not an accepted parity or fallback runtime               |

Reporting owns its schema and migrations. The application never runs schema
migrations implicitly during bootstrap. Phase 1 owns the schema, initial
migration, adapter, configuration, and a bounded real-PostgreSQL proof. Phase 2
owns reusable Testcontainers utilities and Docker Compose. Phase 3 owns the
production image, `prisma migrate deploy` execution identity, backup/restore
evidence, secret injection, deployment readiness, and rollback runbook.

The Reporting runtime configuration contract is:

- `REPORTING_PERSISTENCE_DRIVER=postgresql|memory` is explicit;
- `DATABASE_URL` is required for `postgresql`;
- `REPORTING_DATABASE_POOL_MAX` is required for `postgresql`; Phase 1 examples
  use `5`, but production must derive its value from an accepted total
  connection budget and replica count;
- connection and idle timeouts are validated bounded integers;
- `memory` is forbidden for production-like profiles and remains an explicit
  ephemeral/test mode.

## Tradeoffs And Consequences

- Root Node declarations must narrow from broad `22.x`/`22` to the accepted
  floor. Root workspace membership, root scripts, and TypeScript references
  remain unchanged.
- Version pins are pilot evidence, not a repository-wide automatic upgrade
  policy.
- PostgreSQL 17 receives current minor updates; changing the major or image
  variant requires compatibility revalidation.
- Phase 1 can implement a local/test pool without pretending to know the
  production budget. Phase 3 is blocked until deployment, database, secret,
  backup, and connection-budget owners provide concrete values and access.

## Validation And Revisit

- Fitness checks: Node/npm engine validation, clean lockfile install, Prisma
  validate/format/generate, focused build/test/typecheck, real PostgreSQL
  adapter evidence, and repository fitness.
- Review trigger: any selected major changes, NestJS 11 is proposed, PostgreSQL
  17 support ends, or production topology becomes known.
- Stop and rollback condition: the selected packages cannot install/build on
  Node 22.22, migration generation is non-deterministic, or production pool and
  migration authority are inferred rather than supplied.
- Evidence owner: `backend-platform-integration-owner`.
