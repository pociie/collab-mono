# Phase 3.2: Runtime Context Composition And Persistence

> Status: inactive product-implementation track. For external-tool consumer
> operation, use the
> [External Tool Context Operation roadmap](../../external-tool-context-operation/00-roadmap.md).

## Outcome

Implement the selected Orca runtime adapter that composes and durably persists
one portable Knowledge Projection, one consumer Execution Context and one
runtime-only Local Execution Envelope from bounded, revision-pinned sources.
Produce an auditable context-admission candidate without starting an agent.

## Entry Gate

- Phase 3.1 has an accepted target-selection record at an exact digest.
- The selected product source and integration target are writable and settled.
- The intake v2 schema/checker revision is frozen.
- Knowledge, plan, runtime locator and persistence providers are known.
- Privacy, retention, telemetry and rollback owners have accepted the slice.
- A separate writer owns the exact product paths selected for this phase.

## Owned Product Responsibilities

The activated phase document must replace the following responsibility labels
with exact source paths before writing:

- context source reader/composer;
- Projection and Execution Context canonicalizer/digester;
- Local Execution Envelope factory;
- admission-record repository/outbox boundary;
- composition root wiring;
- package-scoped tests and fixtures.

If those paths cannot be named, Phase 3.1 is not complete.

## Input Contract

- selected phase id/revision/document digest;
- task/request identity and bounded objective;
- knowledge catalog digest, selected/excluded claim IDs and source snapshots;
- protected claim and authority policy;
- consumer capability and context budget;
- conflict and unknown inventory;
- exact runtime locator inputs from the selected provider;
- observed time and retention policy.

Historical plans and raw transcripts may be discovery evidence but are not
direct execution inputs.

## Output Contract

### Knowledge Projection

- portable reference and `sha256:` digest;
- monotonic revision;
- selected claims, source snapshots, omissions and transformations;
- risk class and assurance decision;
- conflicts and unknowns;
- authority effect `none`;
- no local paths, terminal handles, capability secrets or raw transcripts.

### Execution Context

- portable reference and digest bound to the Projection digest;
- consumer/task/phase identity;
- selected and omitted claim counts;
- token and byte budget/use;
- conflict reserve budget/use;
- assurance and sufficiency decisions;
- disclosed levels and evidence refs;
- authority effect `none` and zero raw transcript refs.

### Local Execution Envelope

- runtime-only reference and digest;
- exact provider/worktree/capability locator material permitted by policy;
- `portable=false`, retention scope and owner;
- no promotion into reusable knowledge, issue text or portable context.

### Persistence Receipt

- idempotency key;
- canonical record digest and storage ref;
- outcome `stored` or `idempotent_replay`;
- observed revision and retention/expiry boundary;
- no source-write or dispatch authority effect.

## Composition Procedure

1. Freeze task, phase, catalog and owner-source revisions.
2. Publish only the safety header and descriptor inventory.
3. Select the minimum claim bodies required for the next decision.
4. Preserve protected claims and separately budget conflicts.
5. Classify every conflict and unknown with an owner/disposition.
6. Canonicalize and digest the portable Projection.
7. Build the consumer Execution Context against that exact digest.
8. Build the Local Execution Envelope from provider facts in the runtime-only
   store.
9. Validate portability, privacy, budget, sufficiency and cross-field counts.
10. Persist atomically and return an idempotent receipt.
11. Emit an admission candidate for Phase 3.3; do not start an agent.

## Failure Semantics

Reject or recompose for digest drift, stale source, budget overflow, protected
claim omission, raw transcript refs, portable runtime locators, unresolved
material conflict, blocking unknown, insufficient context or persistence
conflict. Storage unavailability records a resumable blocker. It never falls
back to an unpersisted context for material execution.

## Validation Ladder

1. Domain tests for canonicalization, budgets, conflict/unknown dispositions and
   authority ceiling.
2. Property/adversarial tests for order-independent digesting, duplicate IDs,
   path/terminal leakage and raw transcript rejection.
3. Repository contract tests for atomic write, idempotent replay, conflicting
   duplicate and crash/restart recovery.
4. Adapter tests with fake-safe provider locators.
5. Package typecheck/test/build.
6. Independent privacy and contract review against exact candidate tree.

## Completion Contract

- identical input persists one identical digest and idempotent replay receipt;
- changed material cannot reuse the same identity silently;
- portable outputs contain no prohibited locator/transcript material;
- all budget, binding and sufficiency failures fail closed;
- runtime-only material is retention-scoped and separately addressable;
- the persisted record is readable after process restart;
- no test or implementation path starts an agent.

## Retry, Rollback And Settlement

One failed-only retry is allowed after the source/provider/storage digest
changes. On rollback, disable the new composer binding, preserve records and
expiry metadata, and quarantine partial writes. Do not delete evidence to make
tests pass. Settle generated fixtures and worktrees before successor activation.

## Successor

[Phase 3.3](33-atomic-placement-instruction-and-dispatch.md) consumes only an
accepted, persisted context-admission candidate at an exact digest.
