# Runtime Session And Worker Ownership

## Purpose

Use this reference when a readiness review will activate execution through
`.collab/memory`, resume prior work, or dispatch more than one agent or work
session in a workspace.

It specializes the common
[Runtime Work Session Governance](../../../../../work/session-handoff-resume/runtime-work-session-governance.md)
for plan readiness. It defines the contract to freeze before execution; it does
not store live runtime state inside the plan review.

## Session Binding

The readiness artifact must record:

- canonical root `.collab/memory`;
- `create` or `resume` mode and the selected session ref when resuming;
- plan, readiness artifact, and active-slice refs;
- workspace or worktree boundary;
- canonical ledger and current projection refs;
- checkpoint and recovery policy;
- legacy-path discovery and conflict policy when migration is relevant.

An active session is a client selection, not a workspace singleton. A
workspace may have several active sessions, but each command after selection
must carry one explicit session id.

## Assignment Packet

Freeze one structured assignment per agent lane before dispatch:

- assignment id and optional parent assignment or run ref;
- role, worker ref strategy, objective, and output contract;
- bounded read evidence and context capsule refs;
- source write claims and mutable-resource claims;
- worker-private output root and published output ref;
- validation, heartbeat, budget, handoff, and stop conditions.

Role names do not grant access. Assignment and claim records are the execution
authority boundary.

## Ownership Matrix

The readiness review should include a matrix like this:

| Assignment | Read refs | Exclusive write claims | Mutable resources | Output ref | Transfer owner |
| ---------- | --------- | ---------------------- | ----------------- | ---------- | -------------- |

Check the matrix against assignments in the selected session and claims in all
other active sessions for the same workspace or mutable resource namespace.

- read/read overlap is allowed;
- write/write overlap blocks readiness;
- peer outputs remain read-only;
- a modification of peer-owned work requires a handoff, accepted digest,
  coordinator transfer, old lease release, and new lease acquisition;
- an expired heartbeat or lease never grants automatic ownership.

Prefer isolated worktrees for long-running source-writing lanes. If agents
share a worktree, keep review and research lanes read-only unless disjoint write
claims can be enforced.

## Review Capacity And Backpressure

Parallelism is ready only when review and integration capacity can absorb the
planned output.

Record advisory boundaries for:

- maximum concurrent assignments;
- maximum unreviewed outputs;
- oldest unreviewed output age;
- pending human or coordinator decisions;
- fan-in or integration wait;
- maximum revision cycles and repeated failure fingerprint.

The fallback for review backlog is to pause new dispatch and drain the queue,
not to mark workers failed or silently add reviewers.

## Independent Review

For higher-risk source changes, the builder should not be the only acceptance
authority. Name an independent validation or review assignment, its evidence
requirements, and the coordinator or human who owns the final integration
decision.

## Activation Gate

Execution may start only when:

1. readiness is `ready` or `ready_with_warnings`;
2. the work session was created or explicitly resumed;
3. assignment output contracts and stop conditions are frozen;
4. workspace-wide ownership claims are conflict-free;
5. worker output isolation and peer read-only policy are defined;
6. the canonical ledger and session checkpoint are writable;
7. review backpressure and recovery fallbacks are named.

When any of these conditions fails, return `rescope` for an execution-shape
problem or `blocked` for a missing authority, runtime, ownership, or storage
capability.

## Runtime Versus Review Data

The readiness artifact stores the proposed binding and policy. Live
heartbeats, claim renewals, event offsets, metrics, tool results, and lifecycle
transitions belong to `.collab/memory`. The plan and review reference those
facts by stable id; they do not duplicate the live session ledger.

