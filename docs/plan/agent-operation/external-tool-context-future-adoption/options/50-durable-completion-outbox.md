# Option O5: Durable Completion Outbox

## Status And Selection Trigger

- Status: `not-selected; blocked-on-durability-requirement-and-O4`.
- Target level: L6.
- Select only when an owner-approved intent must survive process restart and
  loss is more harmful than the complexity and duplicate risk of durable retry.

## Outcome

Persist intent before delivery, apply it through an idempotent or
reconciliation-safe worker, retain acknowledgement, and recover pending or
unknown items after restart without duplicating an external effect.

## Entry Gate And Owners

- O4 receipt/reconciliation accepted for the exact effect family;
- durable store and migration/backup/recovery owners selected;
- stable request identity and idempotency or duplicate strategy proven;
- acknowledgement owner and terminal-state semantics defined;
- retry/backoff, poison-item, expiry, cancellation and operator procedures
  accepted;
- privacy, encryption, retention and deletion decisions complete.

## Implementation Slices

1. Define durable intent, attempt, acknowledgement, unknown and terminal
   records with immutable target/request bindings.
2. Commit intent atomically with the project state that requires delivery, or
   state the remaining loss window explicitly.
3. Implement leased workers with bounded retry and crash recovery.
4. Reconcile provider state before retry after ambiguous transport failure.
5. Handle poison, expired, superseded and manually resolved items without
   deleting history.
6. Expose operational metrics and a bounded administrative recovery path.

## Acceptance And Telemetry

- crash before/after persist, before/after provider effect, before/after ack;
- concurrent worker, lease expiry, duplicate request, delayed provider read,
  store outage, migration and poison-item tests;
- measure pending age, delivery latency, retry count, duplicate/unknown rate,
  lease contention, poison count and recovery SLO;
- independent storage, reliability and effect-owner acceptance.

## Rollback, Settlement And Replan

Stop accepting new intents, drain or explicitly transfer every pending/unknown
item, then disable workers. Never drop the queue or mark an unknown effect
complete during rollback. A repeated poison/unknown fingerprint triggers owner
replan instead of infinite retry.

## Non-Scope And Successor Decision

The outbox does not make target selection/start atomic and does not replace
provider acknowledgement. If the remaining risk is a race before dispatch,
evaluate O6/O7 against a precise property.
