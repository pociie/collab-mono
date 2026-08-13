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

Use a lightweight integration-promotion flow:

```text
accepted main
  -> long-lived integration
  -> short-lived work branch
  -> pull request to integration
  -> Woodpecker PR checks and review
  -> merge to integration
  -> bounded promotion pull request
  -> merge to main
  -> main push checks and local smoke/deploy verification
```

This is a progressive-stability supplement to short-lived topic branches, not
full Gitflow. Keep one long-lived `integration` branch and do not add permanent
`develop`, `release`, `staging`, or `production` branches. `main` remains the
default and production authority; `integration` is an aggregation surface.

Ordinary work starts from the exact accepted remote `integration` commit and
targets `integration`. Only a bounded promotion or urgent hotfix starts from or
targets `main`. After a hotfix or promotion, reconcile `integration` to the
accepted `main` head before admitting dependent work.

The names `origin` and `upstream` are examples, not authority-bearing roles.
For same-repository delivery, the base and push remote may be the same. For a
fork or another external repository, the base remote, writable push remote,
head repository, and pull-request repository may all differ. Resolve them from
an explicit delivery target contract before integration or push.

## Branch Naming Strategy

| Branch pattern       | Role                                                       | PR target     |
| -------------------- | ---------------------------------------------------------- | ------------- |
| `agent/<task-slug>`  | Implementation, planning, refactor, or agent-assisted work | `integration` |
| `docs/<task-slug>`   | Documentation-only updates                                 | `integration` |
| `infra/<task-slug>`  | CI, deploy, config, Woodpecker, Vercel, or Docker work     | `integration` |
| `fix/<task-slug>`    | Ordinary bug fixes                                         | `integration` |
| `hotfix/<task-slug>` | Urgent repair for a broken mainline or deployed state      | `main`        |
| `integration`        | Accepted work aggregation and promotion head               | `main`        |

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

- Base repository: `<owner>/<repository>`
- Base remote and URL: `<remote>` / `<url>`
- Base ref and frozen commit: `<remote>/<branch>` / `<full-commit-id>`
- Work branch: `<prefix>/<task-slug>`
- Source-control mode: `new_worktree_from_remote_base` | `continue_current_branch`
- Worktree policy: use a dedicated worktree for parallel or long-running work
- Branch scope: one bounded slice only
- Push remote and URL: `<remote>` / `<url>`
- Head repository and branch: `<owner>/<repository>` / `<prefix>/<task-slug>`
- PR repository and base: `<owner>/<repository>` / `integration` for ordinary work; `main` for promotion or hotfix
- Existing PR lookup: `<head-repository>:<head-branch> -> <pr-repository>:<pr-base>`
- Update policy: merge the selected base ref into a published branch; do not rebase without explicit approval
- Commit policy: split by reviewable meaning
- Required checks: Woodpecker PR checks, loop validation, affected package checks
- PR evidence: plan refs, changed artifacts, validation commands, compatibility status, residual risk
- Merge policy: PR merge only; no direct push to `main` or `integration`
- Post-merge: verify the actual target; run smoke/deploy only for `main`; settle worktrees, then clean temporary resources
```

## Delivery Target Contract

Before cross-worktree integration, branch push, or pull-request creation, freeze
one delivery target contract for the accepted delivery slice. It must record:

- delivery slice and one integration owner;
- accepted contribution branches and full commit ids;
- clean integration worktree and integration branch;
- base repository, remote name, remote URL, base ref, and full base commit;
- writable push remote name and URL;
- head repository and branch;
- pull-request repository and base branch;
- existing pull-request lookup key;
- contribution integration order and merge, cherry-pick, or squash policy;
- required local validation, provider CI statuses, and merge policy;
- delivery evidence ref and post-merge cleanup gate.

Orca lineage, a workspace display name, a local upstream, or a remote named
`origin` does not supply any omitted field. Freeze the base commit before
integration and revalidate when the observed base or governing contract changes.

### Same-Repository Delivery

The base repository, push repository, and pull-request repository are the same.
The base and push remote may therefore be the same, but record both roles and
their URLs explicitly.

### Fork Or External-Repository Delivery

The base remote reads the target repository while the push remote writes the
head repository or fork. Create the pull request in the target repository with
the explicit head repository/branch and base branch. Stop if the target
repository, writable head repository, provider permission, or exact base cannot
be proven.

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

The task root is the default execution and delivery surface. A delegated child
may not push or open/update a PR; it vertically integrates only into its direct
parent after subtree acceptance. Only the task root performs horizontal fan-in
or external delivery, and it must use the explicit delivery target contract
rather than Orca lineage, local upstream, or a remote name.

Prefer a dedicated worktree when:

- work may run in parallel with another branch;
- the current checkout has unrelated dirty changes;
- the branch is long-running;
- the slice starts from the latest remote base while the current checkout must
  remain active.

Recommended ordinary-work shape:

```sh
git fetch <base-remote> integration
git worktree add ../<repo>-<task-slug> -b agent/<task-slug> <base-remote>/integration
```

Treat this as a same-repository example. Substitute only values frozen in the
delivery target contract. Cross-worktree fan-in uses a separate clean
integration worktree; worker and validator worktrees do not become the delivery
checkout merely because their commits were accepted.

Use the current checkout only when the user explicitly continues that branch
and the existing changes belong to the same slice.

## Update And Merge Policy

### Published Branches

Once a branch has been pushed or has an open pull request:

- merge the delivery contract's selected base ref into the branch to update it;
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

- the delivery target contract identifies the exact head and target repositories
  and branches;
- ordinary work targets `integration`; only promotion or hotfix targets `main`;
- the observed base commit matches the frozen base commit;
- branch name follows the selected branch pattern;
- branch owns one bounded slice;
- every accepted contribution is identified by a full commit id and integration
  order;
- unrelated dirty files are not included;
- commits are split by reviewable meaning;
- Woodpecker PR statuses are visible;
- loop and package validation has passed or limitations are recorded;
- fitness failures are fixed or documented as blockers;
- public contract compatibility is stated;
- residual risk is stated;
- the provider was queried for an existing open pull request with the same
  head/target identity, and a duplicate was not created;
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

A Git-only readiness report does not prove provider permission, existing pull
request state, review state, or CI visibility. Record those facts through the
repository provider before claiming delivery or merge readiness.

## CI And Deployment Linkage

Woodpecker owns CI/CD execution. GitHub owns source hosting, pull request
review, branch protection, and status display.

```text
work branch -> PR to integration -> Woodpecker PR checks -> integration
integration -> promotion PR to main -> Woodpecker PR checks -> main
main push -> Woodpecker main checks and main-local-smoke -> deployment evidence
```

Required GitHub status checks should point to Woodpecker statuses, not GitHub
Actions jobs, unless a later approved plan changes CI ownership.

## Repository Rules

Target repository behavior:

- no direct push to `main` or `integration`;
- pull request required before merge;
- approving review from a non-author with `write`, `maintain`, or `admin`
  permission required when an eligible reviewer exists;
- required status checks come from Woodpecker;
- force push disabled on protected branches;
- branch deletion disabled for protected branches;
- conversation resolution required before merge when available;
- short-lived work branches are deleted after merge;
- `integration` is retained and reconciled to every accepted `main` promotion
  or hotfix.

The current private GitHub Free repository cannot enforce protected branches
or rulesets. Until a plan or visibility change enables enforcement, treat these
rules as mandatory project policy, use least-privilege teams and CODEOWNERS,
record every administrator exception, and never claim provider enforcement.

When the repository plan cannot enforce a rule automatically, workers must
still treat it as policy and record the limitation in the PR or loop report.

### Independent Review Unavailable

GitHub does not allow a pull-request author to approve their own pull request.
Prefer a non-author member of an authorized repository team and grant the team
the least permission that makes its review count (`push`/write or above).

When the current repository membership contains no eligible non-author and the
repository's GitHub plan cannot enforce branch protection or a ruleset, a named
repository administrator may use an `operator_review_bypass`. This is an
explicit exceptional merge authorization, not an approving review. Before the
merge, the pull request must record:

- the exact base and head commit ids;
- the repository plan limitation and current authorized team permission;
- the absence of an eligible non-author reviewer;
- every required status as successful for the exact head;
- zero unresolved review conversations;
- local validation evidence and the bypassing administrator identity.

An operator bypass must not override a failed, pending, missing, stale, or
ambiguous required check. Add a qualified non-author reviewer or enforce the
policy with branch protection/rulesets as soon as repository capability makes
that possible.

## Post-Merge Cleanup

After merge:

1. Record the pull-request URL, merge commit, target repository, and target base
   revision.
2. Confirm the target-specific verification path ran. Require smoke/deployment
   evidence for `main`; record that it is intentionally inapplicable to an
   `integration` merge.
3. Apply Worktree Settlement and prove accepted contribution reachability,
   claim release or transfer, settled external effects, and zero hidden
   successors.
4. Stop temporary services, tunnels, terminals, or local agents started for the
   slice.
5. Delete the short-lived branch and remove its worktree only when the hosting
   provider allows it and settlement returns retirement readiness.
6. Record follow-up work for failed smoke checks or deferred cleanup.

## Stop Conditions

Stop before implementation or delivery when:

- no base branch or PR target can be identified;
- the delivery target contract omits a repository, remote URL, full base commit,
  head identity, target identity, integration owner, or accepted commit set;
- the observed base ref does not match the frozen base commit;
- a cross-repository pull request has no proven writable head repository or
  target-repository permission;
- the current checkout has unrelated dirty changes and no isolated worktree is
  selected;
- the requested branch is already checked out in another worktree;
- the branch would need a destructive operation without approval;
- branch scope would mix unrelated bounded slices;
- required Woodpecker status visibility cannot be proven for a merge-readiness
  claim;
- provider state was not checked for an existing pull request with the same
  head and target identity;
- post-merge deployment verification is required but no target or limitation is
  recorded.
