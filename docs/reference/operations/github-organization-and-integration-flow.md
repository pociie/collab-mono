# GitHub Organization And Integration Flow

## Knowledge Identity

- Knowledge ID: `knowledge:operation:github-organization-integration-flow`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `pociie/collab-mono organization, team, repository, review, Git branch, Orca worktree, and Woodpecker operating model`
- Owners: `organization owner, repository administrator, integration owner, and deployment verifier`
- Tags: `GitHub, organization, team, role, integration, main, worktree, Woodpecker, promotion`
- Last reviewed: `2026-08-14`
- Review cadence: `30 days or on membership, plan, branch, CI/CD, repository permission, or workflow change`
- Content revision: `github-organization-integration-flow/v1`
- Projection profile ref: `projection-profile:collab-mono:github-organization-integration-flow/v1`

## Summary

`pociie/collab-mono` uses GitHub as hosted identity, organization, team,
repository, issue, pull-request, review, and commit-status owner; Git owns local
and remote source history; Orca owns managed worktree/runtime projections; and
Woodpecker owns CI/CD execution. The selected operating model uses short-lived
work branches targeting one long-lived `integration` branch, then promotes a
bounded batch from `integration` to production-authoritative `main`.

The model addresses the current cost of merging every accepted slice directly
to `main`: the observed main pipeline published ten sequential success statuses
over about seven minutes and twenty seconds, including local smoke/deployment.
It does not treat `integration` as production acceptance or use full Gitflow's
release-branch choreography.

## Scope And Applicability

Apply this page to organization and team administration, repository access,
work-branch creation, pull-request targets, review routing, CI event selection,
promotion, hotfix, and post-completion settlement for this repository. Re-read
live provider and Git state before every effect. This page does not replace
branch-operation governance, worktree settlement, delivery-target contracts,
GitHub issue planning, or a current human identity decision.

## Projection Binding

- Objective: `operate collaboration and source delivery with explicit provider, Git, worktree, CI, and acceptance boundaries`
- Target baseline: `main@95c0e126daa4ee0b33f963dd215676db9a0c30bb`, observed 2026-08-13 before implementation
- Reusable inputs:
  `knowledge:operation:github-organization-repository-collaboration`,
  `knowledge:operation:git-branching-promotion-strategies`,
  `knowledge:tool:github`, `knowledge:tool:git`, and
  `knowledge:tool:orca-cli`
- Owner inputs: branch/source-control/worktree governance, agent workflow,
  Woodpecker manifests and required-check policy
- Authority policy: owner sources and current provider/Git observations retain
  effect and acceptance authority; this Projection has `authorityEffect: none`

## Knowledge Claims

| Claim ID                                    | Origin      | Kind       | Statement                                                                                                                                                          | Confidence | Source/input refs                                                     |
| ------------------------------------------- | ----------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | --------------------------------------------------------------------- |
| `claim:collab-github:single-owner`          | observation | fact       | The organization had one active member and owner, `judangs`, with no outside collaborators and no member reported as 2FA-disabled at observation time.             | high       | `source:provider:organization-snapshot`                               |
| `claim:collab-github:plan-limit`            | observation | constraint | The private repository is on GitHub Free; both branch-protection and ruleset reads returned plan-related 403 responses.                                            | high       | `source:provider:repository-snapshot`, `source:github:protection`     |
| `claim:collab-github:team-gap`              | observation | risk       | One legacy `Collab` team existed, but durable maintainer, contributor, and independent-review responsibilities were not represented as separate teams.             | high       | `source:provider:team-snapshot`                                       |
| `claim:collab-github:no-independent-review` | observation | risk       | The latest 40 merged pull requests were authored by the same account and contained no recorded reviewer; current membership cannot produce a non-author approval.  | high       | `source:provider:pr-snapshot`                                         |
| `claim:collab-github:main-ci-cost`          | observation | fact       | The observed accepted main commit published ten sequential Woodpecker success statuses from 07:42:21Z through 07:49:41Z, including main-local-smoke.               | high       | `source:provider:main-status-snapshot`                                |
| `claim:collab-github:branch-retention`      | observation | risk       | The remote-tracking inventory contained 53 refs, with 49 reported merged to `origin/main` and four not merged; routine short-branch cleanup was not converging.    | high       | `source:git:branch-inventory`                                         |
| `claim:collab-github:orca-drift`            | observation | risk       | Orca reported 41 worktrees: 30 completed, 8 in progress, and 3 in review; all completed rows retained a live terminal and two merged-PR rows remained in progress. | high       | `source:orca:worktree-inventory`                                      |
| `claim:collab-github:selected-flow`         | derived     | decision   | A single `integration` promotion branch reduces per-slice production deployment while preserving short work branches and revalidation before `main`.               | high       | `claim:collab-github:main-ci-cost`, `source:knowledge:branching`      |
| `claim:collab-github:role-boundary`         | derived     | constraint | GitHub team permission, Git worktree ownership, Orca/Codex runtime role, review acceptance, integration, and deployment authority must be recorded independently.  | high       | `source:knowledge:organization`, `source:local:agent-role-governance` |

## Current Requirements

| ID         | Requirement                                                                                        | Evidence/rationale                                       | Acceptance signal                                    |
| ---------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------- |
| `ORG-1`    | Require organization 2FA after confirming no impacted member or outside collaborator.              | security baseline currently disabled                     | provider reread reports 2FA required                 |
| `ORG-2`    | Restrict non-owner repository creation; keep base permission at read.                              | repository sprawl and accidental visibility risk         | provider organization settings match                 |
| `TEAM-1`   | Create maintainers, contributors, and reviewers as distinct responsibility teams.                  | legacy team does not represent separation                | exact team slugs and repo permissions reread         |
| `TEAM-2`   | Add the current owner only to maintainers; leave other role teams empty until identities exist.    | do not invent collaborators or false review independence | membership reread matches                            |
| `REPO-1`   | Enable automatic deletion of merged short-lived branches and update-branch support.                | 49 merged remote refs remain                             | repository settings reread                           |
| `REVIEW-1` | Route ownership through CODEOWNERS and require exact evidence; do not call self-merge an approval. | no eligible non-author exists                            | PR template/CODEOWNERS and limitation are visible    |
| `BR-1`     | Use `integration` for ordinary work and reserve `main` for promotion or hotfix.                    | main push incurs production smoke/deploy                 | branch policy, CI matrix, and remote refs agree      |
| `BR-2`     | Validate PR targets and protected-branch merge provenance through Woodpecker policy-as-code.       | private Free cannot enforce provider branch rules        | branch-policy status and deterministic tests pass    |
| `CI-1`     | Run category CI for PRs to `integration` or `main`, main pushes, and explicit manual validation.   | avoid category duplication on integration push           | workflow lint and repository validator pass          |
| `CI-2`     | Run main-local-smoke only for `main` push or explicit main manual execution.                       | deployment authority remains main                        | event/branch conditions and live post-merge evidence |
| `LIFE-1`   | Settle branch, worktree, terminal, provider effect, and contribution axes separately.              | Orca/GitHub projection drift observed                    | post-completion receipts, not a card status alone    |

## Role And Permission Model

| GitHub team/role           | Repository role    | Project responsibility                                  | Git/worktree/runtime boundary                                              |
| -------------------------- | ------------------ | ------------------------------------------------------- | -------------------------------------------------------------------------- |
| organization owner         | admin by ownership | membership, security, plan, emergency administration    | not the default source writer or independent reviewer                      |
| `engineering-maintainers`  | maintain           | repository operation, integration coordination          | one named integration owner still required per delivery                    |
| `engineering-contributors` | write              | bounded implementation branches and PRs                 | one branch/worktree claim; no merge or review authority by role name       |
| `engineering-reviewers`    | write              | non-author code and evidence review                     | read-only candidate inspection; must not repair the reviewed candidate     |
| triage-only collaborator   | triage             | issue/PR classification and coordination                | no source push                                                             |
| repository administrator   | admin              | settings, apps, access, exceptional merge authorization | protected effects remain exact, logged, and separate from approving review |
| Orca/Codex assignment role | none implied       | runtime-bounded output                                  | no GitHub permission or provider effect unless separately bound            |

The legacy `Collab` team remains untouched until a separate membership and
retirement decision proves it is redundant. Team creation is additive and does
not silently revoke current access.

## Branch And Pull-request Model

```text
origin/main (production authority)
    ├── hotfix/<slug> ──────────────── PR → main
    │                                      │
    │                                      └── verify, then reconcile to integration
    └── origin/integration (aggregation)
           ├── agent/<slug> ────────── PR → integration
           ├── docs/<slug> ─────────── PR → integration
           ├── infra/<slug> ────────── PR → integration
           └── fix/<slug> ──────────── PR → integration

origin/integration ───────── promotion PR ──────────→ main
```

| Branch pattern  | Base after activation | PR target     | Lifetime/authority                                         |
| --------------- | --------------------- | ------------- | ---------------------------------------------------------- |
| `agent/<slug>`  | `integration`         | `integration` | one bounded implementation/agent slice, delete after merge |
| `docs/<slug>`   | `integration`         | `integration` | documentation/knowledge slice, delete after merge          |
| `infra/<slug>`  | `integration`         | `integration` | CI/config/deployment mechanics, delete after merge         |
| `fix/<slug>`    | `integration`         | `integration` | ordinary bug fix, delete after merge                       |
| `hotfix/<slug>` | `main`                | `main`        | urgent production repair, then reconcile to integration    |
| `integration`   | accepted `main`       | `main`        | long-lived aggregation; not production acceptance          |
| `main`          | provider default      | none directly | production/default authority; promotion or hotfix PR only  |

Promotion cadence is bounded by either one coherent release slice or a named
time window. Do not wait for a roadmap-sized batch. A failed promotion keeps
`main` unchanged and routes correction back through `integration`.

Every PR category workflow must check out Woodpecker's target-merged candidate
(`merge-pull-request: true`). Merge commits and squash merges are supported
because GitHub records the accepted commit as the PR's exact
`merge_commit_sha`. Rebase merge is not selected because it does not preserve
that exact provenance contract.

## CI Event Matrix

| Event                            | Category validation | Branch-policy validation | Main local smoke/deploy               | Purpose                                    |
| -------------------------------- | ------------------- | ------------------------ | ------------------------------------- | ------------------------------------------ |
| PR to `integration`              | run                 | run                      | do not run                            | validate one bounded work contribution     |
| merge/push to `integration`      | do not duplicate    | run                      | do not run                            | verify accepted aggregation provenance     |
| promotion or hotfix PR to `main` | run                 | run                      | do not run                            | validate exact future production candidate |
| merge/push to `main`             | run                 | run                      | run after required PR statuses pass   | verify provenance, target, and deployment  |
| explicit manual validation       | run                 | not applicable           | only when explicitly scoped to `main` | recovery or operator verification          |

Category validation observes the exact merge candidate and promotion PR
revalidation remains mandatory. Integration pushes run only the lightweight
branch-policy check, not the category suite. If merge concurrency grows or the
forge changes candidate semantics, add a supported merge queue or re-enable
post-integration category validation.

## Git And Worktree Operation

### New ordinary slice

1. Freeze the delivery contract's base repository, remote URL, `integration`
   ref, and full commit.
2. Run worktree settlement and shared-worktree preflight.
3. Create the task worktree from the exact accepted remote integration ref:

```sh
git fetch <base-remote> integration
git worktree add <task-path> -b <prefix>/<slug> <base-remote>/integration
git -C <task-path> rev-parse HEAD
git -C <task-path> status --short --branch
```

4. Push only the work branch to the declared writable remote and open one PR to
   `integration` after duplicate lookup.

### Published work branch update

```sh
git fetch <base-remote> integration
git merge --no-ff <base-remote>/integration
git push <push-remote> <prefix>/<slug>:<prefix>/<slug>
```

Rebase or force push requires a new explicit decision.

### Promotion

Freeze `integration` and `main`, open or update one PR from integration to
main, require the same category statuses, merge only the exact accepted head,
verify main push statuses and local smoke, then reconcile integration to the
accepted main head before starting the next batch.

### Hotfix

Create from exact main, target main, verify production, then merge or
fast-forward the accepted main change into integration. Fence dependent work
until reconciliation passes.

## Organization And Repository Target State

| Surface                         | Target state                               | Enforcement/limitation                                   |
| ------------------------------- | ------------------------------------------ | -------------------------------------------------------- |
| organization base permission    | `read`                                     | currently supported                                      |
| member repository creation      | disabled                                   | owners retain creation capability                        |
| organization 2FA                | required                                   | preflight confirms no impacted identities                |
| maintainer team                 | maintain; current owner is team maintainer | repository operations, not review independence           |
| contributor team                | write; no initial members                  | add identities only by explicit decision                 |
| reviewer team                   | write; no initial members                  | CODEOWNERS-ready but cannot review until populated       |
| merged branch deletion          | enabled                                    | applies to short-lived PR branches                       |
| branch update support           | enabled                                    | convenience only; does not grant merge authority         |
| `main`/`integration` protection | provider-unavailable on private Free       | Woodpecker policy status, narrow write access, and audit |
| merge queue                     | not selected                               | private availability and current concurrency do not fit  |

## Applied Provider State

The 2026-08-13 provider operation applied and reread these results:

- non-owner repository creation is disabled while organization base permission
  remains `read`;
- `engineering-maintainers` has `maintain` and contains only `judangs` as team
  maintainer;
- `engineering-contributors` and `engineering-reviewers` each have `write` and
  no members; GitHub's automatic creator memberships were explicitly removed
  after discovery;
- automatic merged-branch deletion and update-branch support are enabled;
- the legacy `Collab` team and repository default branch `main` are unchanged.

Organization 2FA remains pending. GitHub's organization REST update endpoint
does not accept a 2FA-requirement input, and the available Orca browser profile
had no authenticated GitHub session. Apply it through Organization Settings →
Authentication security, then reread `two_factor_requirement_enabled`. This
UI-session limitation does not grant a source, review, merge, or branch effect
and does not prevent the independently validated integration-flow activation.

The integration flow was activated through PR
[#86](https://github.com/pociie/collab-mono/pull/86). GitHub merged the exact
candidate as `main@58168ba0b45ec100a6b75a4ab09ec75670a6de54`; all ten
Woodpecker main-push statuses, including `main-local-smoke`, succeeded. Remote
`integration` was then created at that same commit, and Orca's future-worktree
base ref was changed to `origin/integration`. GitHub's default branch remains
`main`.

## GitHub Free Enforcement Boundary

The private Free plan cannot enforce branch protection or repository rulesets.
The repository therefore uses `.woodpecker/ci-branch-policy.yml` as a
fail-closed compensating control:

- PRs to `integration` accept only `agent/`, `docs/`, `infra/`, or `fix/`
  lowercase kebab-case sources, plus `main` reconciliation;
- PRs to `main` accept only `integration` promotion or `hotfix/` sources;
- pushes to `main` and `integration` query GitHub's commit-to-PR association and
  require an exact merged PR whose source and target match the policy;
- exact `main` to `integration` reconciliation is accepted when both refs point
  to the same commit;
- the GitHub token is read from the Woodpecker `github_token` repository secret
  and is never printed; missing or ambiguous provider evidence fails closed;
- provider observation is retried for a bounded interval to tolerate the delay
  between a merge webhook and commit-to-PR API visibility.

This is detective enforcement after a protected-branch push, not a server-side
push rejection. An unauthorized direct push remains in Git history until a new
revert PR is accepted. The failed branch-policy status makes the violation
visible, and `main-local-smoke` waits for the declared PR merge status group, so
the repository-owned deployment path does not proceed. Keep write access narrow
and do not connect another deployment path that ignores this status contract.

The required status manifest includes branch-policy, loop architecture,
quality, fitness, typecheck, test, coverage, build, and governance policy.
Turborepo remote-cache verification remains advisory because it depends on
external provider availability; its workflow still runs and reports status.

## Review And Merge Boundary

- Every material PR requires exact candidate/tree evidence, local validation,
  Woodpecker status reread, unresolved-conversation check, and a named merge
  authorization.
- After a non-author joins `engineering-reviewers`, request that team and treat
  an approval as eligible only when it targets the current head.
- Until then, an administrator may execute the existing
  `operator_review_bypass` only with all required checks successful, no
  unresolved conversations, explicit self-review limitation, exact base/head,
  and recorded local validation. This is not an approval.
- Failed, missing, pending, stale, or ambiguous checks are never bypassed.
- On GitHub Free, the PR must explicitly record that server-side branch rules
  are unavailable and cite the successful branch-policy status. An operator
  bypass remains an execution record, not independent approval.

## Execution-context Boundary

A task execution context selects only the relevant role, branch path, GitHub
resource, Git ref, worktree selector, checks, and stop conditions. Current API
resource ids, URLs, commit ids, auth observations, and mutable Orca selectors
remain in the local execution envelope. This page contains no credential,
approval token, or reusable external-effect authority.

## Sources And Provenance

| Source ID                               | Authority           | Locator                                                                                                                                               | Revision/observation                          | Supports                                 | Limitations                                                        |
| --------------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------ |
| `source:knowledge:organization`         | reusable            | [GitHub organization collaboration](../../../artifacts/knowledge/operations/github-organization-and-repository-collaboration.md)                      | `v1`, reviewed 2026-08-13                     | role, team, review, security model       | Live target requires provider reread.                              |
| `source:knowledge:branching`            | reusable            | [Git branching and promotion strategies](../../../artifacts/knowledge/operations/git-branching-and-promotion-strategies.md)                           | `v1`, reviewed 2026-08-13                     | workflow selection and Git procedure     | Project acceptance remains here and in owner governance.           |
| `source:local:agent-role-governance`    | owner-document      | [Agent Knowledge-role Governance](../../../artifacts/agents/spec/agent-knowledge-role-governance.md)                                       | current branch revision                       | runtime/provider role separation         | Does not grant provider permission.                                |
| `source:local:branch-governance`        | owner-document      | [Branch Operation Governance](../../../artifacts/agent-loop/work/shared-worktree-coordination/branch-operation-governance.md)                                               | current branch revision                       | branch and delivery authority            | Updated only through accepted source change.                       |
| `source:provider:organization-snapshot` | runtime-observation | GitHub organization/member/outside-collaborator API reads                                                                                             | observed 2026-08-13                           | membership, owner, 2FA impact            | Time-sensitive and intentionally excludes credentials.             |
| `source:provider:repository-snapshot`   | runtime-observation | GitHub repository and permission API reads                                                                                                            | observed 2026-08-13                           | private Free repository and admin access | Provider state can change.                                         |
| `source:provider:team-snapshot`         | runtime-observation | GitHub organization team and repository-access API reads                                                                                              | observed 2026-08-13                           | legacy team baseline                     | Team membership and access are mutable.                            |
| `source:provider:pr-snapshot`           | runtime-observation | GitHub CLI merged PR query, latest 40                                                                                                                 | observed 2026-08-13; median 31.6m, p90 773.7m | review and throughput baseline           | Created-to-merged time is not active work time.                    |
| `source:provider:main-status-snapshot`  | runtime-observation | GitHub commit status API for `95c0e126daa4ee0b33f963dd215676db9a0c30bb`                                                                               | observed 2026-08-13                           | ten sequential Woodpecker statuses       | One pipeline is not a long-term latency distribution.              |
| `source:git:branch-inventory`           | runtime-observation | `git branch -r --merged/--no-merged origin/main`                                                                                                      | observed 2026-08-13                           | branch retention baseline                | Remote-tracking refs depend on fetch freshness.                    |
| `source:orca:worktree-inventory`        | runtime-observation | version-matched `orca worktree ps --json`                                                                                                             | observed 2026-08-13                           | worktree status and terminal drift       | Snapshot does not prove liveness, productivity, or task ownership. |
| `source:github:protection`              | primary-external    | [Managing protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches) | official docs observed 2026-08-13             | plan availability                        | Plan/visibility may change.                                        |

## Verification Record

- Decision: `revise`
- Verified by: `author migration pre-review; independent GitHub operation, privacy, and architecture review pending`
- Method: `owner/source correlation, mutable-provider-state limitation review, execution-context privacy review, and structural publication fitness`
- Residual uncertainty: `provider observations are dated and must be reread before effects; this migration records no current provider acceptance or permission`

## Relationships

- `knowledge:operation:github-organization-repository-collaboration`
- `knowledge:operation:git-branching-promotion-strategies`
- `knowledge:operation:external-tool-context-runtime`
- `knowledge:operation:post-completion-reconciliation-runtime`
- [Agent Workflow](../../operations/agent-workflow.md)
- [Selected roadmap](../../plan/source-control/github-collaboration-and-integration-flow/github-collaboration-and-integration-flow-roadmap.md)

## Retrieval Cues

`pociie`, `collab-mono`, `GitHub team`, `engineering maintainers`, `reviewer`,
`integration branch`, `main promotion`, `main CI slow`, `Woodpecker event`,
`branch policy`, `GitHub Free`, `branch cleanup`, `Orca worktree drift`,
`hotfix sync`, `operator review bypass`.

## Unknowns And Conflicts

There is no eligible non-author reviewer today. Private GitHub Free does not
enforce the desired branch rules; Woodpecker detects policy violations only
after GitHub accepts a push. Organization 2FA still requires an
authenticated Settings UI operation. The observed seven-minute main pipeline
is one current sample, and batching may increase promotion blast radius if the
window grows. Orca terminal/card rows are projections and cannot be bulk
retired without individual settlement. The legacy team and old branches are
not removed by this plan.

## Invalidation And Refresh

Refresh on GitHub plan, visibility, owner/member/outside-collaborator, team,
permission, protection, ruleset, merge setting, CODEOWNERS, branch, CI event,
required status, deployment, Orca worktree, or branch-governance change. Replan
if promotion batches exceed the declared window, integration drift produces
repeated conflicts, main failure rate rises, or merge concurrency requires a
queue/post-integration check.

## Non-Authority Boundary

This page does not authorize organization or repository setting changes, team
creation or membership, user invitation/removal, Git mutation, worktree claims,
CI execution, review, approval, merge, branch creation/deletion, deployment,
paid-plan purchase, or runtime settlement.

## Change History

- 2026-08-13: Published the current organization, team, PR, branch, CI, and
  Orca baseline; selected the lightweight integration-promotion flow; and
  defined roles, target settings, command boundaries, limitations, and refresh
  signals.
- 2026-08-13: Applied organization repository-creation, role-team, team
  permission/membership, and repository merge settings; recorded the
  authenticated-UI requirement that left organization 2FA pending.
- 2026-08-13: Merged PR #86 after nine successful PR checks, verified ten
  successful `main` push checks including local smoke, created `integration`
  at the accepted main commit, and set Orca's future base ref to
  `origin/integration`.
- 2026-08-14: Added the selected GitHub Free policy-as-code boundary, exact
  merge-candidate checkout, protected-branch provenance checks, required status
  reconciliation, and explicit detective-enforcement limitation.
