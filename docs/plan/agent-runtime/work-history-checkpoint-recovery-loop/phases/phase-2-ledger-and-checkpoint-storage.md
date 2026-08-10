# Phase 2 — Ledger And Checkpoint Storage

## Outcome

Implement the accepted schema-4 append-only ledger subset, immutable checkpoint
records, content-addressed safe artifacts, operation receipts, and atomic
projection generations without changing effective Gateway behavior.

## Guarded Entry

This phase changes the canonical schema. It cannot start from plan existence
alone. Readiness must accept exact domain/port contracts, v3 fixtures, v4 DDL,
migration failpoints, SQLite capability, independent storage validation, and a
v4-aware activation-off rollback binary.

## Required Slices

1. Read-only schema inspection before any DDL.
2. Virgin v4 bootstrap and exact populated-v3 migration.
3. Session-local ordered history and durable idempotent receipts.
4. Immutable checkpoint metadata and classified artifact refs.
5. Projection cursor plus staging-generation rebuild and atomic publication.
6. Schema-3-compatible read projection with all v4 writers disabled.

Each slice receives focused tests before the next begins.

## Non-Scope

- actual source rollback;
- Gateway session control;
- public package changes;
- destructive schema downgrade;
- raw tool output or secret retention.

## Validation

Use the complete verification matrix in the memory-ledger-v4 design, then run:

```sh
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime test
npm run typecheck
npm run fitness
```

## Rollback And Stop

Disable v4 writers and rebuild schema-3-compatible read models from preserved
facts. Never run an old schema-3 binary against a v4 store and never downgrade
the database destructively. Stop on unsupported schema, ambiguous migration,
unattributable data, failed digest verification, or hidden no-op persistence.
