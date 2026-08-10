# Shared Worktree Preflight

## Trigger

Run this hook before starting or resuming a parallel assignment, before adding a
writer to an existing run, and before integrating a worker commit into a dirty
target branch.

## Inputs

- current branch, HEAD, worktree identity, and porcelain status;
- active run consumer, assignments, dispatches, and lifecycle state;
- proposed collaboration mode and exact write paths;
- integration owner, reviewer, dependency gate, retry budget, and commit policy;
- queued accepted contributions and unresolved lifecycle events.

## Procedure

1. Capture one immutable baseline. Reuse it throughout preflight instead of
   repeatedly rediscovering a changing dirty tree.
2. Reject a writer whose write set intersects dirty paths or another active
   writer.
3. Require an isolated child for every mandatory isolation trigger in the
   [Shared Worktree Coordination Contract](../package/shared-worktree-coordination-contract.md).
4. Verify there is one canonical coordinator consumer and that workers do not
   receive coordinator-only lifecycle commands.
5. Verify the reviewer is independent, the next phase depends on accepted
   revalidation and scoped integration, and the failure fingerprint has retry
   budget remaining.
6. Apply review-queue backpressure before opening another write lane.
7. Emit a report-only decision with reason codes and the baseline digest.

## Decisions

- `allow_read_only`: worktree inspection may proceed without writes.
- `allow_single_writer`: a bounded coordinator-owned write may proceed.
- `allow_isolated_writer`: the current checkout is the clean, claimed child
  worktree for this assignment.
- `require_isolated_child`: create a child worktree before dispatch.
- `deny_overlap`: write or dirty-path ownership intersects.
- `deny_lifecycle`: coordinator, capability, or settlement state is invalid.
- `deny_backpressure`: review or integration capacity is exhausted.
- `deny_retry`: the same failure fingerprint exhausted its bounded retry budget.

## Output

Record the decision, reason codes, baseline commit and dirty digest, write-set
claims, active consumer, reviewer, integration owner, and required next action.
Do not mutate Git, create a worktree, stop a worker, acknowledge an event, or
change a task from this report-only hook.

The reference implementation is
[`shared_worktree_preflight.py`](../../agent-loop/operation/shared-worktree-coordination/scripts/shared_worktree_preflight.py).
