# Slice Execution Hook

## Purpose

Use this hook before making a loop change.
It keeps execution scoped and prevents broad redesign from being mixed with validation, document cleanup, and skill work.

## Checkpoint

1. State the selected slice.
2. Name the evidence that supports it.
3. Confirm the slice changes one kind of thing:
   - one decision;
   - one document role;
   - one validation rule;
   - one package structure issue;
   - one skill improvement;
   - one script or hook behavior.
4. Identify the validation command or report limitation.
5. If the slice is role-based, confirm:
   - resolved agent composition and assignment binding refs;
   - responsibility, authority, delegation, validator and commit boundaries;
   - coordinator mode does not exceed the selected binding authority;
   - selected execution surface;
   - dispatch wave plan;
   - shared evidence packet for the first wave;
   - role output artifact paths;
   - explicit work session and assignment refs;
   - workspace-wide write-scope and mutable-resource claim separation for
     parallel workers and other active sessions;
   - peer outputs are read-only until handoff and ownership transfer;
   - fan-in report path and execution matrix contract.
6. When the slice will be delivered through Git, confirm the current branch
   still owns one bounded slice from
   [Branch Operation Governance](../core/branch-operation-governance.md).
7. Stop if the slice requires a model or boundary change not covered by current
   documents.
8. After `execute_now`, make the first productive source, test, or requested
   document change. Additional preparation requires a material-invalidation,
   stale-capsule, or failed-preflight ref.
9. After dispatch, apply the
   [Session Execution Supervision Hook](./session-execution-supervision.md) and
   keep meaningful progress separate from liveness until every worker has a
   terminal disposition.

## Guardrails

- Do not combine package restructure, skill redesign, and behavior changes in one slice.
- Do not add current task status to a loop package.
- Do not make scripts decide architecture direction.
- Do not promote report-only checks to hard gates during ordinary execution.
- Do not broaden a branch with unrelated cleanup just because the worktree is
  already available.
- Do not start implementation for a role-based surface before required role
  outputs are materialized and synthesized by fan-in.
- Do not claim parallel or subagent execution when the slice was completed by
  coordinator-only work; record it as `coordinator_executed`.
- Do not let worker completion, heartbeat expiry, or peer artifact access imply
  ownership release or transfer. Apply the
  [Session Checkpoint Hook](./session-checkpoint.md).
- Do not use agent turn duration, terminal presence, spinner output, or repeated
  status reads as progress evidence. Do not replace event waits with sleep/poll
  loops when the execution surface provides a bounded blocking wait.
- In `coordination_only` mode, do not let the orchestrator reimplement a
  delegated output, substitute for its validator, or create the integration
  commit.
- Do not dispatch a context curator more than once for a phase or when an
  accepted capsule remains fresh.
- Do not replace missing user intent with an audit or research task; request the
  decision and resume the same phase after acceptance.
