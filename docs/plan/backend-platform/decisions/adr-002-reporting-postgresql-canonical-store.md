# ADR-002: Reporting PostgreSQL Canonical Store

## Status

`accepted`

The project operator explicitly approved Reporting as the first PostgreSQL
canonical store on 2026-08-12.

## Context And Decision Drivers

- Product/domain value reference: Report streams, evidence, review, and
  publication state must survive process restarts and support multi-process
  optimistic concurrency.
- Stakeholders and decision owner: project operator, Reporting owner, and
  Reporting persistence owner.
- Quality-attribute scenarios and measures: ordered replay after restart;
  exactly one successful append for the same stream revision under contention;
  no silent production fallback to process memory.
- Constraints, assumptions, and unknowns: the selected runtime currently uses
  an in-memory event journal, and no durable Reporting data source exists to
  backfill at the observed baseline.
- Related decisions: [ADR-001](adr-001-service-owned-prisma-topology.md).

## Considered Options

| Option                                            | Strengthened characteristics                            | Weakened characteristics                           | Evidence                                                         | Reversibility                                          |
| ------------------------------------------------- | ------------------------------------------------------- | -------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------ |
| Reporting as the first canonical PostgreSQL store | restart durability, bounded pilot, concurrency evidence | adds database/runtime configuration                | mature event-journal and repository ports already exist          | high before live rollout; adapter remains behind ports |
| Conversation as the first pilot                   | addresses another in-memory runtime                     | larger retention/privacy/Redis decision surface    | Redis-compatible adapters exist but no selected binding          | medium                                                 |
| Team or Workspace as the first pilot              | central relational querying                             | risks replacing Notion/Obsidian provider semantics | external edits, provisioning, and identity are visible behaviors | low without a separate migration/sync design           |
| keep Reporting in memory                          | no infrastructure work                                  | restart loss and single-process authority remain   | current implementation                                           | immediate but does not meet durability goal            |

## Decision

PostgreSQL is the canonical store for Reporting aggregate streams and event
journals in production-like profiles. The existing in-memory composition stays
available only for unit tests and explicitly selected ephemeral execution.
Missing or invalid PostgreSQL configuration must fail startup; it must never
silently select memory.

The Phase 1 event store must preserve the existing application ports and:

- persist restart-safe UUID event IDs while keeping the public type `string`;
- enforce one monotonically increasing sequence per report stream;
- reject an append whose expected revision is stale;
- atomically advance stream revision and append all events;
- replay by ascending sequence and retain actor, occurrence time,
  schema-version, and payload data;
- use service-owned `report_streams` and `report_events` tables with a unique
  `(stream_id, sequence)` constraint and a unique event ID.

## Tradeoffs And Consequences

- A production-like Reporting runtime now depends on PostgreSQL availability
  and validated secrets/configuration.
- The current process-local state has no durable source to migrate. Phase 1
  does not invent a backfill; any future live cutover must quiesce writers and
  explicitly accept starting from an empty durable store or provide a separate
  import plan.
- In-memory event IDs may remain deterministic in unit tests. Callers may rely
  on the documented string contract, not the `event-<n>` test shape.
- Notion, Obsidian, SQLite, Redis-compatible adapters, and other in-memory
  stores are unchanged by this decision.

## Validation And Revisit

- Fitness checks: focused event-journal contract tests against real
  PostgreSQL, restart replay, stale-revision contention, transaction rollback,
  public-surface comparison, and module-boundary fitness.
- Review trigger: live Reporting data appears, event retention changes, a
  second writer bypasses the journal port, or cross-context tables are needed.
- Stop and rollback condition: ordering/concurrency cannot be preserved without
  changing public application contracts, or a migration contains destructive
  SQL not separately approved.
- Evidence owner: `service-reporting-persistence-owner`.
