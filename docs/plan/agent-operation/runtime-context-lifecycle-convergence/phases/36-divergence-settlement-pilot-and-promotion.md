# Phase 3.6: Divergence Settlement, Pilot And Promotion

> Status: inactive product-implementation track. No runtime enforcement or
> product promotion is authorized by the external-tool consumer plan.

## Outcome

Re-read and classify existing divergent workspaces without broad cleanup, run
one bounded non-production pilot through the complete v2 path, exercise rollback
and independently decide whether runtime enforcement may be promoted.

## Entry Gate

- Phases 3.2 through 3.5 are accepted at exact candidate digests;
- current Orca runtime/provider state is readable;
- pilot population, feature boundary, owners and rollback window are frozen;
- settlement mutation authority is explicit per resource;
- independent validator and telemetry join are ready;
- no unresolved high-risk security/privacy finding remains.

## Existing-Divergence Inventory

Re-read, for each selected workspace/worktree:

- workspace/card status and revision;
- active/terminal agent and terminal liveness;
- dirty paths, claims, leases and ownership;
- Dispatch terminal state;
- completion intent/delivery/ack/application state;
- candidate/integration and PR/target state;
- knowledge and work-item reconciliation;
- resource settlement and close transition.

Historical report counts select the audit population only; they are never used
as current mutation facts.

## Classification And Disposition

- settled canonical state with stale UI -> reproject after accepted decision;
- missing recoverable completion -> route through outbox/reconciliation;
- live owned resource -> retain or release through owner gate;
- dirty or unknown-owner worktree -> quarantine;
- merged without target verification -> verify before downstream close;
- unresolved/unknown provider state -> block with resume condition.

Terminating or deleting a terminal/worktree, changing an issue/PR, or retiring a
resource requires specific authority. This plan does not infer it.

## Pilot Sequence

1. Run shadow composition and compare v2 decisions without authorizing a writer.
2. Resolve every shadow mismatch and freeze the pilot candidate.
3. Activate enforcement for one reversible, single-writer, non-destructive
   population.
4. Inject placement, instruction and completion failures before success.
5. Run one successful execution through acknowledgement and all eight axes.
6. Exercise feature disablement, outbox settlement and quarantine rollback.
7. Independently review receipts, telemetry join and resource state.
8. Publish `promote`, `revise`, `rollback` or `blocked` decision.

Shadow validity is adoption telemetry only. It cannot authorize a material
writer before enforcement is explicitly activated.

## Required Metrics

- v2 adoption and legacy-new-dispatch violation ratio;
- admission rejection by stable reason;
- raw transcript and portable-locator rejection;
- placement/HEAD/instruction mismatch;
- completion smoke failure and acknowledgement latency;
- duplicate apply suppression and quarantine;
- repeated no-progress fingerprint;
- eight-axis convergence coverage and resource-release latency;
- unknown counts distinct from zero.

High-cardinality identities remain in evidence refs, not metric labels. Metrics
support review and never decide promotion alone.

## Promotion Contract

Promotion requires zero unsafe agent starts, zero lost completion intents, one
application per idempotency key, complete receipt joins, accepted resource
settlement, successful rollback rehearsal and independent acceptance of the
exact runtime candidate. Known limitations must have owners and cannot weaken a
hard-safety gate.

## Retry And Replan Policy

One failed-only pilot retry is allowed after candidate/environment digest
changes. The same placement, instruction, completion or lifecycle fingerprint
at two checkpoints stops promotion. Provider unavailability is a resumable
blocker, not a reason to spawn another equivalent pilot.

## Rollback And Final Settlement

Disable new enforcement at the declared feature boundary, preserve every
admission/outbox/axis receipt, stop new pilot creation, allow acknowledged
intents to settle and quarantine uncertain resources. Do not delete worktrees,
terminals or completion records. Final phase completion requires a digest-bound
promotion/rollback transition and settled pilot resources.
