# Active Work Change Impact Review Hook

## Trigger

Run this hook when a new or materially revised requirement arrives while any
repository writer, integration lane, review queue, accepted contribution or
untracked agent session is still active.

Reapply it before dispatch when the request digest, target HEAD, assignment set,
governing-contract digest or prior decision changed.

## Inputs

- normalized change request and digest;
- repository, target, HEAD and dirty-state baseline;
- active Orca Runs, Tasks, Dispatches, workers and worktrees;
- active terminals or agents without Task/Dispatch provenance;
- exact write paths, semantic conflict domains and governing contracts;
- current contribution, validation, readiness and successor refs;
- current owners, integration owner, review capacity and pending decisions;
- prior impact and human-decision refs when this is a resumed review.

## Procedure

1. Capture one immutable baseline and compute the assignment-set digest from
   assignments sorted by id with each assignment's paths and conflict domains
   sorted. Recompute and compare it before trusting the baseline.
2. Classify every active session as tracked or untracked and read-only or
   writer. Unknown write intent is unresolved ownership, not read-only.
3. Determine candidate affected assignments using exact paths, semantic
   domains, dependencies, contracts, validations and contribution lineage.
4. Send each affected owner the same bounded request/baseline capsule. Do not
   ask an owner to inspect unrelated history or approve the global plan.
5. Collect one current acknowledgement per affected assignment. Reject stale
   request or assignment-set digests.
6. Synthesize one impact packet. Parallel owner packets never become competing
   plan documents.
7. If the delta is successor-only, route to minimal phase entry.
8. If the delta is material, create one HITL decision gate over the synthesized
   packet. While it is pending, do not dispatch a new affected writer or mutate
   ownership and dependencies.
9. If safety blockers exist, stop independently of ordinary approval.
10. Reject `approve_as_successor` when any material active-slice flag is set;
    require a scope-appropriate HITL replan decision instead.
11. After a fresh approval, checkpoint affected lanes, preserve contributions,
    apply Worktree Settlement for current-versus-child and interruption
    dispositions, apply the accepted plan generation, run Work Objective Change
    Propagation, renew readiness and rerun shared worktree preflight before
    execution.

## Decisions

- `allow_successor`
- `allow_approved_replan`
- `hold_current_plan`
- `require_impact_acknowledgement`
- `require_ownership_resolution`
- `require_hitl_replan`
- `require_revalidation`
- `block_safety`

## Orca Coordination Rules

- Use `orca worktree ps --json` and Task/Dispatch inspection for discovery.
- Use `dispatch:<id>` structured messages for a supervised current owner; do
  not inject ad hoc terminal input into an active assignment.
- Do not bind or consume another coordinator's Run.
- A Task gate represents the human decision point. An agent question/reply is
  not a substitute for plan approval.
- A terminal count is not a writer count. Correlate agent state, Task/Dispatch,
  write claims and Git evidence.
- Do not stop an active worker merely because impact review is pending. Request
  a safe checkpoint unless an existing hard-safety rule requires a stop.

## Output

Record the canonical review packet, computed packet digest, primary decision,
reason codes, missing acknowledgements, unresolved owners, invalidated evidence,
human decision freshness and required next action.

The output is report-only. It does not mutate Git, Orca lifecycle state, the
plan, assignments, claims or gates.

## Relationship To Other Hooks

```text
new requirement
  -> Active Work Change Impact Review
  -> HITL decision when material
  -> Worktree Settlement
  -> Work Objective Change Propagation
  -> Plan Readiness Review
  -> Shared Worktree Preflight
  -> Session Checkpoint
  -> Slice Execution
```

Use checkpoint recovery instead when the request is to restore or fork from a
checkpoint without changing the accepted work outcome.
