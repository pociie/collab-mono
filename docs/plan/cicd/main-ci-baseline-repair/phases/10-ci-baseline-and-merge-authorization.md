# Phase 10: CI Baseline And Merge Authorization

- Phase ID: `10-ci-baseline-and-merge-authorization`
- Plan status: `selected`
- Plan ref: `docs/plan/cicd/main-ci-baseline-repair/00-roadmap.md`
- Phase revision: `1`
- Owner: `judangs`
- Predecessor phase: `none`
- Successor: existing PR integration order `#80 -> #78 -> #75 -> #76`
- Canonical state ref: `.collab/memory/main-ci-baseline-repair/`
- Same-fingerprint retry limit: `2`

## Purpose

Repair only the objectively failing `main` validation surfaces and define the
smallest safe authorization fallback for a repository where independent
approval is structurally unavailable.

## Branch Operation Contract

- Base repository: `pociie/collab-mono`
- Base remote and URL: `origin` / `https://github.com/pociie/collab-mono.git`
- Base ref and frozen commit: `origin/main` / `b7fe8c15aca1ebba58beede03af9fdfa1084f421`
- Work branch: `judangs/main-ci-baseline-repair`
- Source-control mode: `new_worktree_from_remote_base`
- Worktree policy: dedicated Orca worktree selected after settlement and shared-worktree preflight both required isolation
- Branch scope: broken CI baseline plus the directly blocking merge-authorization contract
- Push remote and URL: `origin` / `https://github.com/pociie/collab-mono.git`
- Head repository and branch: `pociie/collab-mono` / `judangs/main-ci-baseline-repair`
- PR repository and base: `pociie/collab-mono` / `main`
- Existing PR lookup: `pociie:judangs/main-ci-baseline-repair -> pociie/collab-mono:main`
- Update policy: merge `origin/main` after publication; never rebase or force-push
- Commit policy: separate operating-policy evidence from mechanical CI repairs when review meaning benefits
- Required checks: affected package checks, root `typecheck`, `fitness`, test and coverage policy, Woodpecker PR statuses
- Merge policy: PR merge only; no direct push to `main`; no fabricated self-approval
- Post-merge: record merge commit, verify main smoke, then run worktree settlement

## Owned Scope

- `artifacts/loop-architecture/core/branch-operation-governance.md`
- `governance/catalog/governance-rule-catalog.json`
- Missing coverage configuration in the four packages named by pipeline 88
- Workspace/type resolution files and tests needed to repair the exact observed failures
- Runtime tests whose exact failures reproduce from the frozen base
- This plan and its runtime evidence

## Non-Scope

- Feature behavior unrelated to the failed CI fingerprints
- Weakening or skipping a failing required check
- Treating the author as an independent approver
- Direct pushes to `main`, rebases, force pushes, or deletion of preserved work
- Repository-plan upgrades, visibility changes, or adding GitHub users

## Authorization Contract

Prefer an approving review from a non-author user with `write`, `maintain`, or
`admin` permission. When no such user exists and GitHub cannot enforce a
ruleset on the repository's current plan, the named repository administrator
may use an operator merge bypass only after all required checks pass for the
exact head commit and the PR records the blocker, team permission, unresolved
conversation count, validations, and bypass identity. The bypass cannot turn a
failed, pending, stale, or ambiguous check into acceptance.

## Execution And Validation

1. Reproduce each pipeline 88 failure with the narrowest local command.
2. Correct the coverage policy, governance catalog, path resolution, and
   deterministic test behavior without lowering accepted thresholds.
3. Run package-scoped tests/typechecks first, then root `npm run typecheck`,
   `npm run fitness`, CI test and coverage commands.
4. Push and open one PR. Require Woodpecker success for the exact head.
5. Record provider permission/review facts and use the authorization contract.

## Stop Conditions

Stop on a failure unrelated to pipeline 88 that requires a new architecture
decision, an unresolved writer overlap, a changed `origin/main`, inability to
prove the exact CI head, or a conflict whose intended behavior cannot be
resolved from history and tests.

## Completion Contract

- Every pipeline 88 failure fingerprint is corrected or explicitly replaced
  by a stronger passing check.
- Root typecheck, fitness, test, and coverage policy pass for the candidate.
- Woodpecker statuses pass for the exact PR head.
- The PR contains the provider authorization evidence and is merged through
  GitHub without a false self-approval.
