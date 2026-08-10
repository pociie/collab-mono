# Phase 4 — Recovery Execution

## Outcome

Execute an accepted recovery plan over explicitly owned paths or create a
checkpoint-based fork, validate the result, append the recovery outcome, and
resume through a new run and recovery epoch.

## Execution Order

1. Pause dispatch and freeze new writes.
2. Recheck plan freshness, base digests, claims, and authority.
3. Create a safety checkpoint of the current state.
4. Prefer a new worktree/branch at an accepted checkpoint revision.
5. For current-branch recovery, prefer additive `git revert` for published
   commits and explicit owned-path restoration for uncommitted material.
6. Run the invalidated validation ladder.
7. Append per-operation and final recovery receipts.
8. Increment the recovery epoch, create a fresh run, and re-audit claims before
   resume.

## Approval Required

- changing tracked or untracked source state;
- applying a reverse patch to the current worktree;
- reverting shared commits;
- invoking an external compensator;
- overwriting a current path whose digest differs from the accepted plan.

## Forbidden

- `git reset --hard`, `git clean`, force push, implicit history rewrite;
- modifying paths outside accepted claims;
- deleting prior history or relabeling failed work as successful;
- inferring success from worker exit or projection freshness alone.

## Validation

Use disposable Git/workspace fixtures for every path strategy and failpoint.
Run package checks and repository fitness before enabling non-test composition.

## Rollback And Stop

If recovery fails, stop with the safety checkpoint intact and append the exact
failed operation. Do not attempt a different strategy without a new plan and
authority decision.
