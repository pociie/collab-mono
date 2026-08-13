# Main CI Baseline Repair And Merge Authorization Roadmap

- Plan status: `selected`
- Selected phase: `10-ci-baseline-and-merge-authorization`
- Canonical mutable state: `.collab/memory/main-ci-baseline-repair/state.json`
- Frozen base: `origin/main@b7fe8c15aca1ebba58beede03af9fdfa1084f421`
- Owner and integration operator: `judangs`

## Purpose

Restore the failing `main` CI baseline that currently blocks every open pull
request, and make the repository's merge authorization rule executable for the
actual GitHub organization plan and team membership. The repair is a bounded
predecessor for the existing PR integration order `#80 -> #78 -> #75 -> #76`.

## Observed Baseline

- `pociie/Collab` has repository `push` permission, so a future non-author team
  member can submit an approval that counts as a write-level review.
- The team currently contains only PR author `judangs`; GitHub does not allow a
  pull-request author to approve their own pull request.
- The private repository belongs to a GitHub Free organization. Branch
  protection and ruleset endpoints reject configuration for this repository,
  so the review/check policy must be enforced by the operator and recorded in
  PR evidence until the repository plan or visibility changes.
- Woodpecker pipeline 88 exposed failures in coverage policy, governance rule
  catalog registration, workspace/type resolution, and runtime tests.

## Ordered Execution

1. Execute [Phase 10](phases/10-ci-baseline-and-merge-authorization.md).
2. Merge its repair PR only after the repaired CI surfaces pass for the exact
   head commit.
3. Update each existing published branch by merging the latest `origin/main`;
   never rebase or force-push it.
4. Resolve conflicts from commit history and selected plan ownership, rerun
   affected and root checks, then merge in the frozen order.
5. Verify the final `main` head and synchronize the preserved local integration
   checkout without discarding its staged work.

## Completion

This roadmap completes when the baseline repair and all four existing PRs are
merged, provider CI evidence is recorded, temporary effects settle, and the
local integration checkout is reconciled to the latest remote `main` without
losing the preserved runtime-context slice.
