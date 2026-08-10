# Shared Worktree Coordination Contract

## Purpose

This contract prevents parallel workers from turning one dirty checkout into an
implicit shared mutable database. It defines when a worktree may be shared,
when a source-writing assignment must move to an isolated child worktree, and
how a validated contribution returns to the integration branch.

The contract complements [Source Control Governance](../core/source-control-governance.md),
[Runtime Work Session Governance](../core/runtime-work-session-governance.md),
and [Slice Delivery Observability Governance](../core/slice-delivery-observability-governance.md).
It does not grant source, orchestration, commit, merge, or completion authority.

## Operating Invariant

One mutable checkout has one integration owner. A worker that changes source
uses an isolated child worktree unless the coordinator records a narrow
exception before dispatch. Read-only reviewers may inspect any authorized
worktree but must not repair the result they review.

Access to a worktree is not ownership. A worker completion event is not
acceptance. Passing tests are not sufficient when a declared contract gap
remains.

## Collaboration Modes

| Mode | Writers | Required conditions | Intended use |
| --- | ---: | --- | --- |
| `isolated_child_required` | one per child | dedicated branch and worktree, exact write set, bounded handoff | default for source changes |
| `shared_read_only` | zero | immutable baseline identity and no source mutation | investigation and independent review |
| `shared_single_writer` | one | explicit integration owner, exact staged paths, no unrelated mutation during the slice | small coordinator-owned repair |
| `shared_disjoint_writers` | at most two | clean baseline, non-overlapping exact write sets, short bounded tasks, one integration owner | exceptional mechanical work only |

`shared_disjoint_writers` is denied when path ownership is expressed only as a
broad directory or glob that can intersect another assignment.

## Mandatory Isolation Triggers

Select `isolated_child_required` when any of these conditions is true:

- the current checkout already contains unrelated dirty paths;
- another active writer can modify the same path, generated output, registry,
  boundary map, package manifest, schema, public contract, or shared plan;
- the assignment crosses module boundaries or needs a wide validation gate;
- the task is long-running, resumable, delegated, or expected to produce a
  commit;
- the baseline can change while the worker is running;
- ownership, coordinator identity, lifecycle consumer, or integration authority
  is unresolved.

Dirty integration branches may receive accepted commits, but they must not host
new parallel source-writing workers.

## Required Dispatch Record

Before a worker starts, persist:

- run, task, assignment, dispatch, coordinator, and integration-owner ids;
- parent and child worktree identity, branch, baseline commit, and dirty-state
  digest;
- exact write paths, read paths, excluded paths, and generated-output policy;
- expected output, acceptance criteria, validation commands, and commit policy;
- dependency edges, reviewer identity, retry budget, timeout, and stop
  conditions;
- the command capability boundary for coordinator-only and worker-only
  lifecycle operations.

The dispatch is invalid if any required value is unknown or if an active claim
intersects the proposed write set.

## Coordinator And Worker Boundary

There is exactly one canonical run consumer. The coordinator owns run binding,
dependency changes, acknowledgement, integration decisions, and worker release.

Workers may publish progress, questions, structured results, and one terminal
completion event through the capability assigned to their dispatch. They must
not rebind the coordinator run, acknowledge the coordinator inbox, alter the
task DAG, stage unrelated paths, or infer commit authority from filesystem
access. After a supervised worker starts, follow-up control uses the structured
dispatch channel rather than ad hoc terminal input.

## Contribution And Integration Protocol

1. Create the source-writing assignment in a new child worktree from the
   recorded parent commit.
2. The worker changes only claimed paths, runs targeted validation, and creates
   a bounded commit when its commit policy permits.
3. An independent reviewer validates the commit and declared contract against
   the recorded baseline. The reviewer remains read-only.
4. The integration owner verifies commit identity, changed paths, validation
   evidence, and current target drift.
5. Integrate the validated commit with an explicit cherry-pick or equivalent
   commit-preserving operation. Never copy an unreviewed dirty tree wholesale.
6. Run widened validation, record the integration commit, settle lifecycle
   events, release claims, and retire the child worktree through the managing
   runtime.

If the target branch is dirty, integration stops when the accepted commit
overlaps an existing dirty path. Unrelated dirty paths are not staged, reverted,
or reformatted.

## Retry And No-Progress Control

Every rejection has a normalized failure fingerprint consisting of the failed
invariant, affected contract field, relevant path set, and validation command.
Correction may be retried at most twice for the same fingerprint. A third
observation settles the assignment as `blocked` or `escalated`; it does not
automatically dispatch another correction worker.

Changing wording, worker identity, or timestamps does not create a new
fingerprint. A new attempt is allowed only when evidence, implementation, or
the governing decision materially changes.

The required dependency order is:

```text
correction -> independent revalidation -> scoped commit -> next phase
```

The next phase depends on the accepted revalidation and scoped integration
record, not directly on worker completion. If any declared rejection reason
remains, the gate stays closed without recursively recreating the same tasks.

## Backpressure

Parallelism is limited by review and integration capacity, not by available
worker slots. Do not dispatch a new writer when:

- an accepted contribution is waiting for integration;
- the independent reviewer queue has reached its declared capacity;
- the integration owner cannot review every active write lane;
- a lifecycle divergence or unacknowledged terminal event is unresolved.

This applies the review-rate backpressure and isolated-worktree guidance in
[The Orchestration Tax](https://addyosmani.com/blog/orchestration-tax/),
[Your parallel Agent limit](https://addyosmani.com/blog/cognitive-parallel-agents/),
and [The Code Agent Orchestra](https://addyosmani.com/blog/code-agent-orchestra/).
The persistent plan, progress, checkpoint, and independent-evaluation model is
also consistent with [Long-running Agents](https://addyosmani.com/blog/long-running-agents/).

## Recovery And Settlement

- Accepted terminal event: acknowledge, record outcome, release the worker.
- Rejected or capability-invalid terminal event: fence successor dispatch,
  reconcile canonical and external lifecycle evidence, then create a fresh
  dispatch capability if work remains.
- Missing worker with a preserved commit: validate the commit as an orphaned
  contribution; do not fabricate worker completion.
- Dirty shared checkout collision: freeze writers, snapshot status once, map
  each path to an owner, and move remaining writes to children.
- Unknown ownership: stop integration and request an explicit owner decision.

Recovery preserves existing user changes and immutable event history.

## Report-Only Promotion

Automated preflight begins report-only. Promotion to a hard dispatch gate
requires fixture coverage for clean, dirty, overlapping, stale-baseline,
consumer-conflict, and lifecycle-divergence cases; at least two successful real
runs; no known false-negative ownership collision; and an explicit governance
decision.
