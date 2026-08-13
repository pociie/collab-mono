# Phase 2.5: Source-Control Reconciliation And Delivery

## Outcome

Preserve and deliver the accepted Phase 1-2 repository mitigation without
losing dirty work, mixing independent pull requests, or treating an
individually mergeable PR as proof that overlapping candidates can be merged in
any order. Finish with provider `main`, the local main checkout and retained
contribution evidence pointing to the same accepted result.

## Entry Gate

- the task-root dirty manifest is captured at
  `main@b7fe8c15aca1ebba58beede03af9fdfa1084f421`;
- checkpoint `e54ab287565d439ae5c33b69119ea5fc512eefdd` is retained at
  `refs/collab/checkpoints/runtime-context-intake-v2-initial`;
- worktree settlement returns `allow_current_writer` for the dedicated delivery
  child based on that checkpoint;
- the provider confirms `pociie/collab-mono:main` at the frozen base;
- draft PR #78 remains a separate published candidate at
  `bd1033af9f3ed33d17cb3bc16a41da04cafe14e2` until this phase settles;
- every dirty path has an explicit owner and disposition.

## Owned Scope

- the Phase 1-2 report, reference, roadmap and phase contracts;
- issue-execution-intake v2 schema, checker, example and regression tests;
- issue-worktree loop/workflow/pre-route composition for new v2 admission;
- this source-control delivery contract and its dated solution-ledger evidence;
- the dedicated branch `judangs/runtime-context-intake-v2-delivery` and its PR
  targeting `pociie/collab-mono:main`.

The dirty `issue63-author` worktree and PRs #75, #76 and #78 are not silently
absorbed. They retain independent ownership. Only shared-path conflict
resolution needed after this contribution reaches `main` is in scope.

## Frozen Delivery Target

| Field                         | Value                                                                |
| ----------------------------- | -------------------------------------------------------------------- |
| integration owner             | `assignment:runtime-context-pr-reconciliation`                       |
| base repository/ref           | `pociie/collab-mono` / `main`                                        |
| frozen base commit            | `b7fe8c15aca1ebba58beede03af9fdfa1084f421`                           |
| push repository/branch        | `pociie/collab-mono` / `judangs/runtime-context-intake-v2-delivery`  |
| PR repository/base            | `pociie/collab-mono` / `main`                                        |
| initial retained contribution | `e54ab287565d439ae5c33b69119ea5fc512eefdd`                           |
| update policy                 | merge current `origin/main`; no rebase or force-push                 |
| merge policy                  | reviewed PR using merge commit; no direct push to `main`             |
| cleanup gate                  | provider/main reachability, clean local main and worktree settlement |

The final candidate commit and PR URL are recorded in the provider PR and a
runtime transition record after publication. The solution ledger keeps the
bounded observation and non-recursive evidence refs. A changed base or head
digest invalidates the merge decision and requires a fresh record; it does not
silently rewrite this frozen observation.

## No-Omission Reconciliation

Before publication, project every observed path into exactly one disposition:

- `integrated`: present in the candidate commit and PR diff;
- `already_integrated`: semantically present in the selected base, with commit
  evidence;
- `deferred_with_owner`: intentionally excluded with an owner and follow-up;
- `independent_retained`: belongs to another worktree or PR and remains
  checkpointed;
- `generated_settled`: reproducible output handled by its recorded policy;
- `blocked_unknown`: unresolved ownership or effect; publication stops.

Final staging is not the completion criterion. The delivery worktree must be
clean and local HEAD, pushed branch HEAD and PR `headRefOid` must be identical.

## Execution Order

1. Run focused schema, semantic, fixture, link, format and architecture checks
   against the exact delivery candidate.
2. Commit the reviewed Phase 1-2 slice on the dedicated delivery branch and
   publish one draft PR to `main`.
3. Re-read provider head/base, checks, review and conversation state. Promote
   and merge only after the required review gate and visible validation settle.
4. Verify the merge commit and provider `main`, then fast-forward the local
   `main` checkout without reset, rebase or force.
5. Refresh PR #78 by merging the new `origin/main` into its published branch.
   Resolve `docs/operations/agent-workflow.md`, `docs/reference/index.md` and
   `docs/report/README.md` semantically and rerun PR #78's own validations.
6. Treat PR #78 review and merge as a separate gate. PR #75 and PR #76 are not
   reordered or merged by this phase.
7. Re-run worktree settlement. Remove branches or worktrees only when every
   contribution is reachable and no claim, terminal or generated effect is
   unsettled.

## Conflict Protocol

For each conflict, inspect the merge base, both candidate versions, path log,
owning plan/reference and relevant tests. Preserve both accepted invariants;
never resolve a shared document by choosing the whole `ours` or `theirs` side.
Published PR branches merge `main` and record a merge commit. Rebase,
force-push, `reset --hard`, broad clean and unreviewed path restoration are stop
conditions.

## Validation Ladder

Run the intake Python suite, bounded-lane/AJV schema suite, canonical v2 example
semantic check, loop architecture checks, strict local links, targeted
Prettier, `git diff --check`, `npm run fitness` and `npm run typecheck`. A known
unrelated environment failure is recorded with its exact command and evidence;
it is not converted into a pass.

Before merge, additionally prove:

- no unstaged or untracked candidate paths;
- candidate tree and full commit ID are recorded;
- remote branch and PR head equal the local candidate;
- PR base is the current provider `main`;
- checks are visible, review is approved and conversations are resolved;
- the PR body states compatibility, residual risk and post-merge verification.

## Retry, Replan And Stop Conditions

One correction is allowed after a changed candidate or base digest. Stop and
replan when the same validation/conflict fingerprint repeats, provider state is
unavailable, the target changes without a new record, any dirty owner is
unknown, a generated effect is unsettled, or the required review/check state is
not visible. An individually `CLEAN` PR is not permission to merge concurrent
overlapping drafts.

## Successor And Rollback

Phase 3 remains a separately selected product-runtime phase. Delivery rollback
preserves the checkpoint and published commits, closes or supersedes the
candidate through provider history, and leaves unrelated worktrees untouched.
Do not recover by deleting dirty paths, rewriting a published branch, or
resetting local `main`.
