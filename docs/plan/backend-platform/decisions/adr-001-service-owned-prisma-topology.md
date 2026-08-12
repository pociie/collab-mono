# ADR-001: Service-Owned Prisma Topology

## Status

`accepted`

Accepted on 2026-08-12 by the project operator and
`backend-platform-architecture-owner` for the PostgreSQL adoption roadmap.

## Context And Decision Drivers

- Product/domain value reference: preserve bounded-context ownership while
  adding durable relational storage.
- Stakeholders and decision owner: Reporting persistence owner, backend
  platform owner, and future database/deployment owners.
- Quality-attribute scenarios and measures: a Reporting migration changes only
  Reporting tables and generated code; domain/application packages compile
  without NestJS, Prisma, or `pg` imports; another service can adopt or reject
  PostgreSQL without importing Reporting's generated client.
- Constraints, assumptions, and unknowns: the repository has no accepted
  shared relational schema, and production database topology is not yet known.
- Related knowledge: `knowledge:architecture:nestjs-prisma-postgresql-platform`
  and `knowledge:system:backend-persistence-baseline`.

## Considered Options

| Option                                                | Strengthened characteristics                                           | Weakened characteristics                                             | Evidence                                                  | Reversibility                                        |
| ----------------------------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------- | --------------------------------------------------------- | ---------------------------------------------------- |
| service-owned schema, client, migrations, and adapter | bounded-context autonomy, reviewability, independent migration history | some repeated setup until reuse is proven                            | Reporting already owns repository and event-journal ports | high; another context can choose a different adapter |
| shared platform package with service-owned schemas    | central lifecycle/config conventions                                   | early abstraction and ambiguous generated-client ownership           | no second Prisma service exists yet                       | medium; extract after two implementations            |
| one global Prisma schema and generated client         | simple initial discovery                                               | cross-context coupling, coordinated migrations, broad public surface | conflicts with the module operating model                 | low once multiple services depend on it              |

## Decision

Each bounded context accepted for PostgreSQL owns its Prisma schema, generated
client output, migration history, outbound adapters, and transaction rules.
Reporting owns the first such boundary. Shared platform code may later provide
validated configuration or lifecycle helpers only after at least two services
prove the same contract; it must not combine generated models or migrations.

This decision does not select PostgreSQL for any other bounded context.

## Tradeoffs And Consequences

- Reporting can evolve and roll forward its schema without coordinating an
  unrelated service migration.
- Prisma-generated types remain private to Reporting adapters/composition.
- A small amount of configuration and lifecycle code may be duplicated during
  the pilot; that is intentional evidence for or against later extraction.
- Cross-service SQL joins are not an accepted application boundary.
- Database-server sharing, credentials, backup, and deployment topology remain
  infrastructure decisions; schema ownership does not answer them.

## Validation And Revisit

- Fitness checks: module-boundary fitness, public export inspection, Prisma
  output-path verification, and migration ownership checks.
- Review trigger: a second service adopts Prisma, a cross-context transaction
  is proposed, or a shared generated model is requested.
- Stop and rollback condition: Reporting requires another context's tables or
  Prisma types enter domain/application/public contracts.
- Evidence owner: `backend-platform-architecture-owner`.
