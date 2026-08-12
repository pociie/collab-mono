# Phase 3.4: Durable Completion Outbox

> Status: inactive product-implementation track. This remains a valid future
> contract only when a product or project-owned durable delivery adapter is
> explicitly selected.

## Outcome

Persist completion intent once, deliver it at least once until acknowledged,
and apply it exactly once through an idempotency key. Make process restart,
delivery retry and duplicate receipt safe without collapsing worker completion
into phase or workspace completion.

## Entry Gate

- Phase 3.3 establishes the exact Dispatch and capability receipt;
- canonical stores and owners for intent, delivery, acknowledgement and apply
  state are selected;
- retention, replay, poison-message and quarantine policies are approved;
- coordinator consumer identity and idempotency namespace are frozen;
- non-production failure injection is available.

## Aggregate And State Contract

One completion intent includes Dispatch/Task/phase revision, result/candidate
refs, validation summary, residual risks, occurred time and idempotency key.
Suggested observable states are:

```text
pending
  -> delivery_attempted
  -> delivered
  -> acknowledged
  -> applied

any uncertain or policy-rejected state -> quarantined
```

`delivered`, `acknowledged` and `applied` are separate facts. The original
intent remains immutable; attempts and acknowledgements are append-only events.

## Producer Contract

- derive a deterministic idempotency key from the exact Dispatch/Task/phase
  revision and completion kind;
- atomically persist the intent before reporting producer success;
- an identical duplicate returns `idempotent_replay`;
- different material under the same key is a conflict and is quarantined;
- producing intent does not accept candidate output or advance a phase.

## Delivery Contract

- retain and retry unacknowledged intent with bounded backoff;
- use the exact Phase 3.3 capability/adapter;
- record each attempt and provider receipt;
- distinguish provider unavailable, capability invalid, payload rejected,
  acknowledgement lost and unknown;
- stop equivalent redispatch on a repeated stable failure fingerprint.

## Consumer/Application Contract

- persist idempotency claim before or atomically with application;
- duplicate delivery returns the prior application receipt;
- application records supporting evidence only and triggers reconciliation;
- it never implies phase acceptance, PR merge, issue close or resource release;
- unknown partial application is quarantined for owner review.

## Required Failure Injection

- first delivery fails and the next succeeds;
- delivery succeeds but acknowledgement is lost;
- the same intent is delivered twice;
- producer restarts immediately after persisting intent;
- consumer restarts after apply but before reply;
- capability becomes invalid during delivery;
- conflicting material reuses an idempotency key;
- poison intent reaches its bounded attempt limit.

## Observability

Record pending age, delivery attempts, acknowledgement latency, duplicate apply
suppression, quarantine count and repeated fingerprint count. Keep Dispatch and
intent IDs outside metric labels. `unknown` remains separate from zero and
metrics do not decide completion.

## Completion Contract

- no injected failure loses a persisted intent;
- all unacknowledged recoverable intents retry after restart;
- duplicate delivery causes exactly one application;
- conflicting duplicates and poison intents quarantine visibly;
- application emits the event required by post-completion reconciliation;
- recovery and rollback are demonstrated on a non-production store.

## Retry, Rollback And Settlement

Delivery retries are part of the contract; implementation retries follow the
phase fingerprint rule. Rollback stops new producers and deliveries, preserves
outbox/ack/application evidence and lets acknowledged intents settle according
to policy. Never delete completion rows as rollback.

## Successor

[Phase 3.5](35-post-completion-lifecycle-convergence.md) consumes structured,
acknowledged completion evidence without treating it as total completion.
