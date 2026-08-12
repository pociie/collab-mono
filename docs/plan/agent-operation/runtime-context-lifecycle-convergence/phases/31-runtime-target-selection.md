# Phase 3.1: Runtime Target Selection And Adoption Readiness

> Status: historical product-implementation track. The 2026-08-13 consumer
> scope clarification supersedes this phase with
> [External Tool Context Operation](../../external-tool-context-operation/00-roadmap.md).
> Select this contract again only when the objective explicitly changes to
> modifying, building, or deploying the Orca product.

## Outcome

Select the exact Orca product repository, runtime adapter boundary, provider
capabilities, owners, integration target and rollback boundary required to turn
`issue-execution-intake/v2` from a report-only contract into an enforced
pre-agent-start gate.

This phase is read-only with respect to product source and runtime resources.
Its accepted output is a digest-bound target-selection decision. Discovery of
an installed Orca runtime or a similarly named adapter does not select a source
target by itself.

## Entry Gate

- Phase 2 schema, semantic checker, example and adversarial fixtures are
  available at exact digests.
- The reporter may inspect repository catalogs, runtime capability descriptors,
  package boundaries and owner documents without mutating them.
- The observation window and runtime version are recorded.
- One decision owner is identified for product-target selection; investigators
  remain advisory.

## Questions This Phase Must Resolve

1. Which repository and exact commit contain the Orca worktree, Task,
   instruction-binding and completion-delivery runtime?
2. Which module owns create/select/verify/bind/start ordering?
3. Which API returns the observed worktree and worker-start receipt?
4. Which API proves the active instruction digest rather than transport input
   acceptance?
5. Which Dispatch capability accepts completion and which API returns a durable
   acknowledgement?
6. Where can a completion intent and idempotency key be durably stored?
7. Which canonical store owns the eight post-completion axes, and which UI
   projection consumes them?
8. Who owns runtime activation, telemetry, independent validation and rollback?
9. What exact Git delivery target receives the candidate?

An unanswered material question is an `unknown`, not an implicit selection.

## Inputs

- exact digests of intake v2 schema/checker/example;
- current Orca runtime version and capability catalog;
- Orca repository catalog and candidate package/module maps;
- source-control and worktree settlement evidence;
- product ownership and deployment/feature-activation documents;
- current completion and lifecycle telemetry definitions.

Raw session transcripts, private prompts and terminal handles are excluded.
Investigators may use them as restricted evidence sources only and publish a
sanitized claim with provenance.

## Required Target-Selection Record

The decision record must contain:

- `productRepositoryRef`, canonical remote identity and selected commit;
- `runtimeAdapterOwner` and exact source boundary;
- `worktreeProviderRef`, `instructionBindingProviderRef` and
  `completionDeliveryProviderRef`;
- supported capability revisions and known gaps;
- canonical stores for admission, receipts, outbox and lifecycle axes;
- telemetry owner, activation owner, rollback owner and independent validator;
- integration repository, base ref/full commit, push target, PR repository/base,
  required checks and merge policy;
- selected first pilot population and prohibited external effects;
- unresolved conflicts/unknowns with owner and disposition;
- decision: `ready`, `ready_with_limitations`, `ask_human` or `blocked`;
- invalidation conditions and evidence digest.

The record belongs under the selected run's `.collab/memory/**` boundary. A
sanitized, non-mutable summary may be published in the report solution ledger.

## Decision Rules

Return `ready` only when every required provider and owner is known, the product
source is writable in an isolated worktree, and one delivery target is frozen.
Use `ready_with_limitations` only for a limitation that cannot permit an unsafe
agent start or completion loss. Missing product source, completion acknowledgement,
rollback ownership or delivery target selects `blocked` or `ask_human`.

The following do not prove readiness:

- an installed Orca binary;
- `runtime.state=ready`;
- a live terminal;
- a report-only anti-corruption adapter;
- generic `orchestration.contract.v1` capability presence;
- a schema or fixture passing in `collab-mono`;
- Orca lineage without an independently frozen Git base.

## Owned Documentation

- this phase contract;
- `docs/report/runtime-context-and-lifecycle-convergence/phase-3-readiness.md`;
- the Phase 3 subphase relationship section in the selected roadmap and parent
  Phase 3 contract, after integration ownership is settled.

## Non-Scope

- product source changes;
- Task, terminal, worktree or provider mutation;
- feature activation;
- generation of synthetic runtime receipts;
- migration or cleanup of existing divergent workspaces.

## Validation

- re-read the selected repository and commit through Git and the provider;
- compare runtime capability descriptors with exact source interfaces;
- verify owner and delivery-target records are non-empty and internally
  consistent;
- run documentation format and link checks;
- independently review that no observation is promoted into authority.

## Completion Contract

This phase completes only with an accepted digest-bound target-selection record
whose decision is `ready` or `ready_with_limitations`, all material unknowns are
resolved, and the exact target remains unchanged on final re-read. A detailed
report alone is useful evidence but does not complete a blocked phase.

## Retry And Replan Policy

One focused re-read is allowed after the product repository, provider capability
or owner evidence digest changes. The same missing-target fingerprint on two
checkpoints stops equivalent discovery and requests the missing human decision.
Do not create additional worktrees or sessions merely to repeat the same catalog
query.

## Successor

[Phase 3.2](32-runtime-context-composition-and-persistence.md) begins only after
this phase selects a writable product target and exact adapter boundary.

## Rollback And Settlement

This read-only phase has no product rollback. Settle its evidence and isolated
documentation worktree explicitly. If the selected target changes before
successor activation, invalidate the decision and preserve the prior record;
never edit it to look as if the new target had been originally selected.
