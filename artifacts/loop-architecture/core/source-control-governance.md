# Source Control Governance

## Purpose

This document defines common source-control and delivery governance for loop
work. It helps a worker continue a plan from a clean, reviewable Git state,
execute one bounded slice, and deliver the result as meaningful commits and a
pull request.

These rules are common loop mechanics. Context packages and plan documents may
specialize branch names, validation commands, or pull request templates, but
they should not weaken the isolation and reviewability rules here.

Use [Branch Operation Governance](./branch-operation-governance.md) for
repository branch naming, published-branch update policy, pull request
readiness, Woodpecker status expectations, and post-merge delivery evidence.

## Core Rules

- Start implementation work from the latest remote base branch unless the active
  plan explicitly names a different base.
- Prefer a dedicated Git worktree for each parallel branch or long-running loop
  slice.
- Do not switch branches in a dirty checkout when unrelated local changes would
  be mixed into the slice.
- Do not stash, reset, clean, rebase, or discard user changes without explicit
  operator approval.
- Keep each branch owned by one working tree at a time.
- Execute one bounded slice before grouping delivery commits.
- Commit by reviewable meaning: plan/document update, product behavior slice,
  validation/tooling support, or follow-up cleanup.
- Bind role-based commit creation to the selected architecture's aggregation
  and delivery authority; worker completion alone never grants commit authority.
- Publish an agent-owned draft into a shared tracked document only through
  [Shared Document Publication Governance](shared-document-publication-governance.md):
  accepted handoff, exact target claim, expected-base check,
  copy-to-temporary-sibling, atomic rename, validation, and explicit staging.
- Push the branch after validation evidence is recorded.
- Open a pull request when the slice is ready for review, and include plan
  references, changed artifacts, validation evidence, and remaining risk.

## Worktree Policy

Use worktrees when a loop may run in parallel with other work, when the current
checkout has unrelated changes, or when a branch should remain active while a
new plan slice begins from the remote base.

Recommended shape:

```sh
git fetch origin main
git worktree add ../<repo>-<task-slug> -b agent/<task-slug> origin/main
```

The base branch is normally `origin/main`. A context package may name another
remote base when its repository workflow requires it.

Git allows a branch to be checked out in only one worktree at a time. If the
intended branch is already checked out elsewhere, create a new branch or move
the work through an explicit handoff.

## Dirty Checkout Policy

Before editing source, inspect the current checkout:

```sh
git status --short --branch
git worktree list
```

If unrelated local changes exist, keep them out of the new slice. Prefer a new
worktree from the remote base. If the active request explicitly targets the
dirty checkout, record the dirty files as source evidence and avoid modifying
unrelated paths.

## Delivery Policy

After a slice passes its validation ladder:

1. Apply the
   [Slice Delivery Checkpoint](../hooks/slice-delivery-checkpoint.md) to resolve
   pattern aggregation, delivery ownership, session claims, and explicit stage
   paths.
2. Reconcile any shared-document publication intent, accepted draft digest,
   atomic replacement, and post-publication validation.
3. Review the diff and separate unrelated changes.
4. Create one or more commits with clear, bounded messages.
5. Record the commit set and slice summary in the work session.
6. Push the branch to the remote.
7. Open a pull request against the selected base branch.
8. Record the pull request link or creation blocker in the loop report.

Pull request text should include:

- loop package or plan references;
- selected slice and changed artifacts;
- validation commands and results;
- public contract or compatibility status;
- remaining risks, deferred work, or skipped validation.

## Stop Conditions

Stop before implementation or delivery when:

- no Git repository or remote base can be identified;
- the checkout has unrelated local changes and no isolated worktree is selected;
- the requested branch is already checked out in another worktree;
- the slice would require destructive Git operations;
- validation has not run and the operator did not accept the risk;
- the branch cannot be pushed or a pull request cannot be created.

When stopped, report the blocker and the smallest safe next action.
