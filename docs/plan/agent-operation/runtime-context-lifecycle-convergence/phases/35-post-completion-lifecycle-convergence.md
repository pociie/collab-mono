# Phase 3.5: Post-Completion Lifecycle Convergence

> Status: inactive product-implementation track. Consumer operation continues
> to reconcile owner systems separately without claiming a new canonical Orca
> lifecycle store.

## Outcome

Run post-completion reconciliation after completion or delivery events, retain
eight independent completion axes, and project canonical state into workspace/UI
without allowing worker completion or PR merge to imply full close.

## Entry Gate

- Phase 3.4 emits durable completion, acknowledgement and application evidence;
- canonical providers for Dispatch, candidate, PR/target, knowledge, work item,
  resources and workspace lifecycle are selected;
- each mutation lane has a distinct owner and provider reread policy;
- the UI projection has an explicit source-of-truth boundary;
- close and resource-release authority is known.

## Canonical Axes

1. Dispatch terminal settlement.
2. Candidate result and acceptance.
3. Delivery and acknowledgement.
4. Post-merge target verification.
5. Knowledge publication.
6. Work-item reconciliation.
7. Resource settlement.
8. Lifecycle/session close.

Each axis has `state`, evidence refs, owner, observed revision/time and unknown
reason. No axis automatically advances another.

## Trigger Contract

At minimum route `worker_done`, `phase_accepted`, `pr_opened`, `pr_updated`,
`pr_merged`, `post_merge_observed` and `close_requested`. Triggers schedule a
fresh snapshot and decision; they are not decisions themselves. Provider state
is reread immediately before every external mutation.

## Follow-Up And Fan-In

Knowledge publication, work-item reconciliation and resource settlement may run
in bounded parallel only with distinct owners and disjoint mutable resources.
Final session close is serialized after all required axes are terminal and no
unknown resource remains. A blocked axis retains its owner and resume condition.

## Workspace/UI Projection

Expose at least result complete, delivery pending, post-merge verification
pending, resource settlement pending, close blocked and fully settled. Terminal
activity remains liveness-only. UI/card status is a projection and cannot mutate
canonical completion without an accepted transition.

## Validation Ladder

- reducer/state-machine tests for all axis combinations;
- provider snapshot/decision contract tests;
- integration tests from worker completion through final close;
- delayed/failing knowledge, work-item and resource lane fixtures;
- PR merge without target verification fixture;
- UI projection versus canonical-state comparison;
- independent validation of close evidence and resource settlement.

## Completion Contract

- integration fixtures prove all eight axes remain distinct;
- PR merge and worker completion alone leave close fenced;
- every resource has a terminal disposition or visible blocker;
- provider rereads prevent stale mutation;
- UI projection converges with canonical lifecycle state;
- final close has one accepted digest-bound transition;
- acknowledgement and resource evidence survive restart.

## Retry, Rollback And Settlement

Retry only the failed owner lane after its input/provider digest changes. Do not
rerun settled lanes or create equivalent Tasks for an unchanged blocker.
Rollback disables new routing/projection activation, preserves canonical axis
events and quarantines uncertain resources. Never roll back through broad
terminal/worktree deletion.

## Successor

[Phase 3.6](36-divergence-settlement-pilot-and-promotion.md) validates adoption
against bounded existing divergence and one controlled pilot population.
