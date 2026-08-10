# Checkpoint Recovery Hook

## Purpose

Use this hook when a worker or coordinator requests resume, rollback, recovery,
or a checkpoint-based fork. It applies the
[Work History, Checkpoint, And Recovery Contract](../package/work-history-checkpoint-recovery-contract.md)
and complements the [Session Checkpoint Hook](./session-checkpoint.md).

## Inspect And Plan

1. Pause new dispatch without relabeling active work as failed.
2. Select the explicit session and recovery anchor; never infer the newest
   checkpoint as the target.
3. Reconcile canonical event position, session revision, projection cursor,
   checkpoint digest, continuation ref, claims, and current workspace identity.
4. Capture the current worktree HEAD, tree, base, target, staged, unstaged,
   conflicted, and untracked manifests and compare them with the recovery anchor.
5. Calculate owned, unowned, conflicting, missing, added, changed, and deleted
   resource drift.
6. List external effects and compensator/authority refs.
7. Apply Worktree Settlement to decide resume in place, claim transfer,
   isolated checkpoint fork, orphaned-commit review, or preserved abandonment.
8. Select `resume`, `restore_owned_paths`, or `fork_from_checkpoint` for any
   accepted recovery mutation.
9. Emit a read-only plan with preserved resources, ordered operations,
   invalidated validation, approvals, stop reasons, and expiry.
10. Stop if the target, artifacts, ownership, effects, or authority cannot be
    proven.

## Execute

1. Recheck plan freshness immediately before mutation.
2. Create a safety checkpoint of current state.
3. Re-run Worktree Settlement and verify the selected execution surface. When
   forking, verify the child's actual full HEAD rather than trusting lineage.
4. Require the declared approval for source restore, commit revert, ownership
   transfer, external compensation, or readiness-sensitive resume.
5. Apply only accepted operations and append a receipt for each result.
6. Stop on the first uncontained failure and preserve the safety checkpoint.
7. Run the invalidated validation ladder.
8. Record the final recovery outcome, projection state, residual risk, and
   exact next action.
9. Increment the recovery epoch and re-audit heartbeat and ownership before
   resume.

## Report

Record session, target and safety checkpoints, selected mode, drift summary,
authority, applied and skipped operations, validation, final event offset,
projection freshness, recovery epoch, residual risk, and next action.
