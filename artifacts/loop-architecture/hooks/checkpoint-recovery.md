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
4. Calculate owned, unowned, conflicting, missing, added, changed, and deleted
   resource drift.
5. List external effects and compensator/authority refs.
6. Select `resume`, `restore_owned_paths`, or `fork_from_checkpoint`.
7. Emit a read-only plan with preserved resources, ordered operations,
   invalidated validation, approvals, stop reasons, and expiry.
8. Stop if the target, artifacts, ownership, effects, or authority cannot be
   proven.

## Execute

1. Recheck plan freshness immediately before mutation.
2. Create a safety checkpoint of current state.
3. Require the declared approval for source restore, commit revert, ownership
   transfer, external compensation, or readiness-sensitive resume.
4. Apply only accepted operations and append a receipt for each result.
5. Stop on the first uncontained failure and preserve the safety checkpoint.
6. Run the invalidated validation ladder.
7. Record the final recovery outcome, projection state, residual risk, and
   exact next action.
8. Increment the recovery epoch and re-audit heartbeat and ownership before
   resume.

## Report

Record session, target and safety checkpoints, selected mode, drift summary,
authority, applied and skipped operations, validation, final event offset,
projection freshness, recovery epoch, residual risk, and next action.
