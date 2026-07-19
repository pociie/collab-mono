# Branch Operation Governance

## Purpose

This document defines repository branch, pull request, and post-merge delivery
governance for loop work.

[Source Control Governance](./source-control-governance.md) owns common Git
safety rules such as clean worktrees, bounded slices, reviewable commits, and
non-destructive operation. This document specializes those rules into branch
lifecycle, pull request readiness, CI status, and deployment verification
expectations.

Context packages and plan documents may specialize validation commands or
deployment targets, but they should not weaken the branch isolation, PR review,
or dangerous-operation approval rules here.

## Selected Workflow

Use GitHub Flow as the default repository workflow:

```text
origin/main
  -> short-lived work branch
  -> pull request
  -> Woodpecker PR checks
  -> review
  -> merge to main
```

Use GitLab Flow's environment-promotion idea only as a deployment supplement.
At the current repository stage, merging to `main` triggers the post-merge smoke
or deployment verification path. Do not create long-lived `develop`, `staging`,
or `production` branches unless a later plan introduces protected deployment
targets that need them.

## Branch Naming Strategy

| Branch pattern | Role | PR target |
| --- | --- | --- |
| `agent/<task-slug>` | Implementation, planning, refactor, or agent-assisted work | `main` |
| `docs/<task-slug>` | Documentation-only updates | `main` |
| `infra/<task-slug>` | CI, deploy, config, Woodpecker, Vercel, or Docker work | `main` |
| `fix/<task-slug>` | Ordinary bug fixes | `main` |
| `hotfix/<task-slug>` | Urgent repair for a broken mainline or deployed state | `main` |

Branch names should describe the bounded slice, not the entire roadmap. Use
lowercase kebab-case after the prefix.

Examples:

```text
agent/branch-operation-governance
docs/source-control-plan-template
infra/woodpecker-status-check-audit
fix/design-editor-theme-sync
hotfix/main-local-smoke-port-conflict
```

## Branch Operation Contract

Every plan that edits files or delivers a pull request should include a branch
operation contract before implementation begins.

Recommended shape:

```markdown
## Branch Operation Contract

- Base branch: `origin/main`
- Work branch: `<prefix>/<task-slug>`
- Source-control mode: `new_worktree_from_remote_base` | `continue_current_branch`
- Worktree policy: use a dedicated worktree for parallel or long-running work
- Branch scope: one bounded slice only
- PR target: `main`
- Update policy: merge `origin/main` into a published branch; do not rebase without explicit approval
- Commit policy: split by reviewable meaning
- Required checks: Woodpecker PR checks, loop validation, affected package checks
- PR evidence: plan refs, changed artifacts, validation commands, compatibility status, residual risk
- Merge policy: PR merge only; no direct push to `main`
- Post-merge: verify main smoke/deploy status and clean temporary resources
```

## Branch Scope

One branch should own one bounded slice.

Allowed branch scope:

- one decision;
- one document role;
- one validation rule;
- one package structure issue;
- one skill improvement;
- one script or hook behavior;
- one product behavior slice with focused validation.

Do not broaden a branch with unrelated cleanup merely because the worktree is
available. Split roadmap-sized work into multiple branches.

## Worktree Policy

Prefer a dedicated worktree when:

- work may run in parallel with another branch;
- the current checkout has unrelated dirty changes;
- the branch is long-running;
- the slice starts from the latest remote base while the current checkout must
  remain active.

Recommended shape:

```sh
git fetch origin main
git worktree add ../<repo>-<task-slug> -b agent/<task-slug> origin/main
```

Use the current checkout only when the user explicitly continues that branch
and the existing changes belong to the same slice.

## Update And Merge Policy

### Published Branches

Once a branch has been pushed or has an open pull request:

- merge `origin/main` into the branch to update it;
- do not rebase without explicit operator approval;
- do not force push without explicit operator approval;
- resolve conflicts in the branch, commit the merge, and push.

This keeps review history, Woodpecker status history, and handoff context
stable.

### Local Unpublished Branches

For a branch that has not been pushed:

- rebase may be proposed when it simplifies local history;
- still require explicit approval before destructive history rewrite;
- never rewrite when unrelated dirty changes would be affected.

### Dangerous Operations

The following operations, or equivalent destructive actions, require explicit
operator approval:

```sh
git reset --hard
git clean -fd
git rebase
git push --force
git checkout -- <path>
git restore <path>
```

Never discard user changes just to satisfy a plan.

## Pull Request Readiness

A pull request is ready for review only when these facts are visible:

- PR targets `main`;
- branch name follows the selected branch pattern;
- branch owns one bounded slice;
- unrelated dirty files are not included;
- commits are split by reviewable meaning;
- Woodpecker PR statuses are visible;
- loop and package validation has passed or limitations are recorded;
- fitness failures are fixed or documented as blockers;
- public contract compatibility is stated;
- residual risk is stated;
- review conversations are resolved before merge.

Pull request evidence should include:

- plan or loop package references;
- branch operation contract reference or summary;
- selected slice and changed artifacts;
- validation commands and results;
- Woodpecker status and fitness status;
- compatibility or public contract status;
- residual risk;
- post-merge smoke/deploy expectation.

## CI And Deployment Linkage

Woodpecker owns CI/CD execution. GitHub owns source hosting, pull request
review, branch protection, and status display.

```text
work branch push
  -> Woodpecker branch or PR checks
  -> GitHub commit status
  -> PR review and merge decision
  -> main push
  -> Woodpecker main-local-smoke or deployment verification
  -> deployment evidence
```

Required GitHub status checks should point to Woodpecker statuses, not GitHub
Actions jobs, unless a later approved plan changes CI ownership.

## Repository Rules

Target repository behavior:

- no direct push to `main`;
- pull request required before merge;
- approving review required;
- required status checks come from Woodpecker;
- force push disabled on protected branches;
- branch deletion disabled for protected branches;
- conversation resolution required before merge when available;
- short-lived work branches are deleted after merge.

When the repository plan cannot enforce a rule automatically, workers must
still treat it as policy and record the limitation in the PR or loop report.

## Post-Merge Cleanup

After merge:

1. Confirm the `main` smoke or deployment verification path ran or record why
   it could not run.
2. Stop temporary services, tunnels, or local agents started for the slice.
3. Delete the short-lived branch when the hosting provider allows it.
4. Record follow-up work for failed smoke checks or deferred cleanup.

## Stop Conditions

Stop before implementation or delivery when:

- no base branch or PR target can be identified;
- the current checkout has unrelated dirty changes and no isolated worktree is
  selected;
- the requested branch is already checked out in another worktree;
- the branch would need a destructive operation without approval;
- branch scope would mix unrelated bounded slices;
- required Woodpecker status visibility cannot be proven for a merge-readiness
  claim;
- post-merge deployment verification is required but no target or limitation is
  recorded.

