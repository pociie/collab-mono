# Phase 6: Pull Request Delivery

## Objective

Publish the validated cleanup and workspace-memory policy change as one
reviewable draft pull request targeting `integration`.

## Work

1. Reconfirm branch, remote, target HEAD, worktree ownership, and GitHub
   authentication.
2. Stage only the accepted cleanup and policy files.
3. Commit with a bounded project-structure description.
4. Push the task branch and create a draft pull request targeting
   `integration`.
5. Record the commit, PR, validation, and Orca review-ready status.

## Completion Criteria

- The branch is reachable from `origin`.
- The draft PR targets `integration`.
- The PR body records deletion, migration, memory-publication policy, and
  validation evidence.
- No runtime-private memory file is committed.
