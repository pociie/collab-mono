# Git Branching And Promotion Strategies

## Knowledge Identity

- Knowledge ID: `knowledge:operation:git-branching-promotion-strategies`
- Knowledge type: `decision-context`
- Status: `current`
- Scope: `selection and operation of topic, trunk, integration, release, promotion, and hotfix branch workflows with Git and hosted pull requests`
- Owners: `source-control governance, integration owner, and release or deployment owner`
- Tags: `Git, branch, GitHub Flow, Gitflow, trunk-based, integration, promotion, hotfix, worktree, CI`
- Last reviewed: `2026-08-13`
- Review cadence: `90 days or on Git, CI/CD, release cadence, deployment topology, or branch-governance change`
- Content revision: `git-branching-promotion-strategies/v1`

## Summary

Git provides lightweight branches, commits, merges, refs, remotes, and linked
worktrees; it does not prescribe one workflow. Choose a branching strategy from
release shape, deployment cost, integration frequency, supported versions,
team/review capacity, and CI evidence. Prefer the fewest long-lived branches
that protect the required stability boundaries. Keep work branches short-lived,
freeze exact refs before mutation, and treat a merge, hosted pull request,
successful CI, deployment, and acceptance as distinct facts.

## Scope And Applicability

Use this page when selecting or revisiting a Git workflow and when defining
safe commands for branch creation, update, promotion, hotfix, and cleanup. It
applies to GitHub, GitLab, or another hosted provider but leaves provider rules,
permissions, CI status, and deployment evidence to their owners.

## Knowledge Claims

| Claim ID                                | Kind             | Statement                                                                                                                                                                                                              | Confidence | Source refs                                                      |
| --------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------- |
| `claim:git-flow:mechanism-policy-split` | fact             | Git branches are lightweight refs and Git supports both short topic branches and long-running progressive-stability branches; the repository must select the policy.                                                   | high       | `source:git:branching`, `source:git:branching-workflows`         |
| `claim:git-flow:github-flow`            | fact             | GitHub Flow uses a short-lived branch, pull request, review, merge, and deletion around one default branch and fits frequent independent delivery.                                                                     | high       | `source:github:github-flow`                                      |
| `claim:git-flow:gitflow-fit`            | fact             | Gitflow uses long-lived development and production branches plus release and hotfix branches; its author now recommends simpler flows for continuous delivery and retains Gitflow for versioned multi-release support. | high       | `source:nvie:gitflow`                                            |
| `claim:git-flow:trunk-fit`              | inference        | Trunk-based development minimizes branch drift when changes are small, integration is frequent, and CI plus feature-control practices can keep the trunk releasable.                                                   | medium     | `source:trunk:overview`, `source:git:branching-workflows`        |
| `claim:git-flow:promotion-fit`          | inference        | One long-lived integration branch can aggregate validated work before promotion to a production branch when production deployment is costly, but it adds drift and duplicate-validation risk.                          | high       | `source:git:branching-workflows`, `source:woodpecker:conditions` |
| `claim:git-flow:worktree-isolation`     | fact             | Linked worktrees share repository objects and refs while keeping per-worktree HEAD and index state; they isolate filesystem state but not semantic conflicts or shared branch refs.                                    | high       | `source:git:worktree`, `source:local:worktree-coordination`      |
| `claim:git-flow:published-update`       | decision-context | Published shared branches should preserve review history with a merge-based update unless project policy explicitly authorizes history rewrite; exact remotes and targets must be frozen.                              | high       | `source:local:branch-governance`, `source:local:source-control`  |
| `claim:git-flow:ci-event-separation`    | fact             | Woodpecker can distinguish pull-request validation from a push to one named branch, allowing PR checks on integration/promotion while reserving deployment work for production-branch pushes.                          | high       | `source:woodpecker:conditions`                                   |

## Sources And Provenance

| Source ID                            | Authority        | Locator                                                                                                           | Revision or observation           | Supports                                                                                            | Limitations                                                                |
| ------------------------------------ | ---------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `source:git:branching`               | primary-external | [Git branches in a nutshell](https://git-scm.com/book/en/v2/Git-Branching-Branches-in-a-Nutshell)                 | official book observed 2026-08-13 | `claim:git-flow:mechanism-policy-split`                                                             | Explains mechanisms, not project workflow.                                 |
| `source:git:branching-workflows`     | primary-external | [Git branching workflows](https://git-scm.com/book/en/v2/Git-Branching-Branching-Workflows)                       | official book observed 2026-08-13 | `claim:git-flow:mechanism-policy-split`, `claim:git-flow:trunk-fit`, `claim:git-flow:promotion-fit` | Progressive-stability examples require local release/deployment decisions. |
| `source:github:github-flow`          | primary-external | [GitHub Flow](https://docs.github.com/en/get-started/using-github/github-flow)                                    | official docs observed 2026-08-13 | `claim:git-flow:github-flow`                                                                        | Provider workflow guidance, not universal acceptance authority.            |
| `source:nvie:gitflow`                | primary-external | [A successful Git branching model](https://nvie.com/posts/a-successful-git-branching-model/)                      | author page observed 2026-08-13   | `claim:git-flow:gitflow-fit`                                                                        | A workflow proposal; the author explicitly limits continuous-delivery fit. |
| `source:trunk:overview`              | primary-external | [Trunk Based Development](https://trunkbaseddevelopment.com/)                                                     | author site observed 2026-08-13   | `claim:git-flow:trunk-fit`                                                                          | Practice guidance; team and CI capability remain contextual.               |
| `source:git:worktree`                | primary-external | [`git-worktree` documentation](https://git-scm.com/docs/git-worktree)                                             | official docs observed 2026-08-13 | `claim:git-flow:worktree-isolation`                                                                 | Installed Git version may expose a smaller option set.                     |
| `source:woodpecker:conditions`       | primary-external | [Woodpecker workflow syntax](https://woodpecker-ci.org/docs/usage/workflow-syntax#when---conditional-execution)   | official docs observed 2026-08-13 | `claim:git-flow:promotion-fit`, `claim:git-flow:ci-event-separation`                                | Actual forge webhook and pipeline configuration require live validation.   |
| `source:local:worktree-coordination` | owner-document   | [Shared Worktree Coordination Contract](../../agent-loop/work/shared-worktree-coordination/contract.md) | current branch revision           | `claim:git-flow:worktree-isolation`                                                                 | Project ownership policy, not Git behavior.                                |
| `source:local:branch-governance`     | owner-document   | [Branch Operation Governance](../../agent-loop/work/shared-worktree-coordination/branch-operation-governance.md)                        | current branch revision           | `claim:git-flow:published-update`                                                                   | Project-specific delivery policy.                                          |
| `source:local:source-control`        | owner-document   | [Source Control Governance](../../agent-loop/work/shared-worktree-coordination/source-control-governance.md)                            | current branch revision           | `claim:git-flow:published-update`                                                                   | Does not prove provider state.                                             |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `source-control and CI workflow review`
- Method: `official Git/GitHub/Woodpecker documentation, original workflow-author comparison, and local governance reconciliation`
- Residual uncertainty: `the best strategy changes with deployment frequency, branch lifetime, release support, CI duration, protection capability, and team size`

## Strategy Selection

| Strategy                     | Long-lived branches               | Strengths                                                         | Costs and failure modes                                    | Prefer when                                                       |
| ---------------------------- | --------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------- |
| GitHub Flow                  | default branch only               | simple, frequent integration, low drift                           | every merge can trigger production/CD cost                 | each accepted change can safely reach production                  |
| trunk-based with short PRs   | trunk only                        | lowest drift and rapid feedback                                   | needs strong CI, small slices, and incomplete-work control | integration and deployment are cheap and frequent                 |
| Gitflow                      | production + develop + release(s) | explicit releases, hotfixes, multiple versions                    | branch drift, merge choreography, delayed feedback         | versioned products support multiple releases in parallel          |
| progressive integration flow | production + one integration      | batches expensive production promotion, provides soak/aggregation | integration drift, larger promotion risk, duplicate CI     | production merge/deploy is materially costlier than PR validation |
| environment branches         | one branch per environment        | explicit environment state                                        | Git history and deployment state can diverge               | deployment platform requires branch-bound environments            |

No strategy compensates for unbounded work, stale branches, missing tests,
unclear authority, or absent rollback. If one integration branch is selected,
cap its promotion batch by time and risk, keep feature branches short, and
regularly return integration to the accepted production head.

## Git Operating Procedure

### Freeze before mutation

Record repository identity, working-tree status, full HEAD and tree, actual
base ref and commit, worktree inventory, remote names and URLs, push refspec,
pull-request head/base identity, required checks, and rollback/settlement.
Resolve refs explicitly with `git rev-parse` and observe remote refs with
`git ls-remote` or a provider reread.

### Start a bounded branch and worktree

```sh
git fetch <base-remote> <base-branch>
git worktree add <task-path> -b <work-branch> <base-remote>/<base-branch>
git -C <task-path> rev-parse HEAD
git -C <task-path> status --short --branch
```

Use values from an accepted delivery contract. Do not substitute `origin`,
`main`, or `integration` merely by convention.

### Update a published branch

```sh
git fetch <base-remote> <base-branch>
git merge --no-ff <base-remote>/<base-branch>
git push <push-remote> <work-branch>:<work-branch>
```

Revalidate after conflict resolution. Rebase and force push remain separate
history-rewrite decisions.

### Promote an integration branch

1. Freeze integration head, production head, commit set, CI evidence, and one
   integration owner.
2. Open or update one promotion pull request from integration to production.
3. Re-run required PR checks against the exact promotion head and target.
4. Merge only through the provider's accepted policy.
5. Verify the production ref and post-merge deployment/smoke evidence.
6. Reconcile integration to the accepted production head before the next
   batch, using a fast-forward when possible and an explicit sync PR otherwise.

### Hotfix

Branch from the exact production commit, validate, and target production.
After merge and target verification, reconcile the accepted hotfix into the
integration line before admitting dependent work.

### Cleanup

Delete a short-lived remote branch only after the contribution is reachable
from a retained ref and PR, worktree/terminal/resources are settled, and no
successor still depends on it. Long-lived production or integration branches
are never deleted as routine cleanup.

## Relationships

- `knowledge:tool:git`
- `knowledge:tool:github`
- `knowledge:operation:github-organization-repository-collaboration`
- `knowledge:operation:post-completion-reconciliation`
- [Worktree Lifecycle Governance](../../agent-loop/work/shared-worktree-coordination/worktree-lifecycle-governance.md)

## Retrieval Cues

`Gitflow`, `GitHub Flow`, `trunk based`, `develop branch`, `integration
branch`, `promotion PR`, `release branch`, `hotfix`, `CI duplicate`, `main
deploy cost`, `git worktree`, `merge vs rebase`, `branch cleanup`.

## Unknowns And Conflicts

Git does not know PR review, branch protection, required status, deployment,
business acceptance, or work ownership. A long-lived integration branch can
reduce production deployments while increasing change batch size and drift.
Skipping integration-branch push CI is safe only when the exact merge result
was already validated or the promotion PR revalidates it; repositories with
high concurrent merge volume may need merge queues or post-integration checks.

## Invalidation And Refresh

Refresh on Git or CI upgrade; release/deployment topology or cost change;
branch lifetime, merge volume, failure rate, or rollback change; provider
protection/queue capability change; or evidence that the selected flow delays
feedback or increases production risk.

## Non-Authority Boundary

This page does not authorize branch creation, checkout, commit, rebase, merge,
push, force update, worktree creation/removal, PR creation, review, protection,
deployment, cleanup, or selection of a repository's workflow.

## Change History

- 2026-08-13: Compared GitHub Flow, trunk-based, Gitflow, progressive
  integration, and environment-branch strategies and defined safe Git
  operation, promotion, hotfix, and cleanup boundaries.
