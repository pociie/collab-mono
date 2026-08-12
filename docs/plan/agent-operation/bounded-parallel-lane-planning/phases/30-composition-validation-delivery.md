# Phase 3: Composition, Validation, And Delivery

## Outcome

Compose the lane-plan contract into the reusable coordinator workflow, publish
durable operating guidance and knowledge, validate the integrated candidate,
and update PR #68.

## Active Slice And Readiness

The active slice is repository composition and delivery of the accepted Phase
2 contract. Entry dependencies are stable focused tests, settled worker
resources, one integration owner, and an explicit Git delivery target.
Preflight baseline records branch status, target drift, and current PR facts.
Non-scope is PR merge, issue closure, runtime repair, and external activation.

Role-specific context capsules contain only the final diff, invariant map, and
validation receipts; the branch plus semantic reconciliation packet is the
canonical evidence ledger. Tool readiness covers Git, GitHub delivery, loop
checks, typecheck, and fitness. The validation ladder is changed artifacts,
loop/knowledge composition, root typecheck, fitness, then PR provider re-read.
Retry policy reruns the smallest invalidated layer and allows no equivalent
worker redispatch. Completion criteria are a clean pushed candidate, updated
PR, passing required checks, and recorded residual risks. Stop conditions keep
the existing PR candidate recoverable; rollback is a new bounded forward
commit, never destructive branch reset.

## Scope

- issue-worktree loop metadata and governance;
- coordinator profile and planning skill;
- `docs/operations/**`, `docs/reference/**`, and `artifacts/knowledge/**`;
- rationale traceability for the existing post-completion router;
- loop registry, focused checks, architecture fitness, semantic reconciliation,
  and PR delivery evidence.

## Acceptance Criteria

- dispatch is fenced until a validated lane plan exists;
- subagents receive exact context capsules and distinct output contracts;
- child worktrees require a concrete concurrent-writer or isolation reason;
- validator and integration lanes depend on accepted writer fan-in;
- worker completion capability is preflighted and repeated systemic failure
  routes to coordinator-only recovery or HITL;
- code comments are limited to non-obvious safety or compatibility decisions
  and reference stable invariants; detailed history remains in reconciliation
  evidence;
- focused tests, documentation checks, typecheck, and architecture fitness pass
  in proportion to the final diff.

## Delivery Boundary

One bounded integration owner commits and pushes the accepted candidate to the
existing PR branch. PR creation or update does not imply merge, issue closure,
resource settlement, or session completion.

## Stop Conditions

Stop for target drift without semantic reconciliation, an unresolved review
finding, unavailable required validation, overlapping ownership, or a human
gate covering product direction, public contracts, destructive effects, or
merge authority.
