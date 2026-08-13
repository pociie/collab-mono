# GitHub Collaboration And Integration Flow Roadmap

- Plan ID: `github-collaboration-and-integration-flow`
- Plan status: `active`
- Owner: `repository-and-organization-administrator`
- Selected base: `95c0e126daa4ee0b33f963dd215676db9a0c30bb`
- Selected phase: `phase-4-main-acceptance-and-integration-activation`
- Canonical state namespace:
  `.collab/memory/github-collaboration-operations/`

## Objective

Establish a GitHub organization, team, repository, review, and branch operating
model that maps cleanly to Git and Orca worktree responsibilities. Reduce
per-change `main` deployment cost by validating short-lived work through a
long-lived `integration` branch and promoting bounded batches to `main`, while
keeping `main` the production authority.

This roadmap orders work only. Each phase document is the executable contract.
Mutable attempts, provider observations, transition decisions, and effect
receipts remain under the canonical state namespace.

## Phase Sequence

| Order | Phase                                     | Contract                                                                                                                |
| ----- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| 0     | baseline and requirements                 | [phase-0-baseline-and-requirements.md](./phases/phase-0-baseline-and-requirements.md)                                   |
| 1     | reusable knowledge and operating model    | [phase-1-knowledge-and-operating-model.md](./phases/phase-1-knowledge-and-operating-model.md)                           |
| 2     | repository controls and CI trigger policy | [phase-2-repository-controls-and-ci.md](./phases/phase-2-repository-controls-and-ci.md)                                 |
| 3     | GitHub organization and team application  | [phase-3-github-organization-and-teams.md](./phases/phase-3-github-organization-and-teams.md)                           |
| 4     | main acceptance and branch activation     | [phase-4-main-acceptance-and-integration-activation.md](./phases/phase-4-main-acceptance-and-integration-activation.md) |

## Selected Operating Shape

```text
short-lived work branch
        │ PR + Woodpecker PR checks
        ▼
integration
        │ bounded promotion PR + repeated PR checks
        ▼
main
        │ main push checks + local smoke/deploy
        ▼
production evidence
```

This is a lightweight environment-promotion flow, not full Gitflow. It keeps
one long-lived integration branch and does not introduce permanent release,
staging, or production branches. A hotfix starts from `main`, targets `main`,
and is reconciled into `integration` immediately after target verification.

## Plan-wide Invariants

- GitHub organization, repository, team, Git branch, Orca worktree, runtime
  role, review acceptance, and CI status remain separate authorities.
- `main` is the production and default-branch authority; `integration` is an
  aggregation and validation surface, not production acceptance.
- Ordinary feature, fix, documentation, infrastructure, and agent work starts
  from the exact accepted `integration` commit after activation.
- Work branches remain short-lived and own one bounded slice.
- Only promotion and hotfix pull requests target `main`.
- No direct push, force push, destructive history rewrite, or inferred remote
  target is authorized by this plan.
- Private GitHub Free cannot enforce branch protection for this repository;
  documented policy, least-privilege teams, CODEOWNERS, CI receipts, and audit
  are compensating controls until a plan upgrade enables enforcement.
- The initial remote `integration` branch must be created from the verified
  remote `main` commit that contains Phases 0–3.

## Validation Ladder

1. Markdown format, local links, knowledge and reference fitness.
2. Woodpecker workflow validation and provider CLI lint when installed.
3. Loop architecture and targeted documentation fitness.
4. `npm run fitness` and `npm run typecheck` for the cross-boundary change.
5. Provider reread of organization, teams, repository settings, PR, checks,
   accepted `main`, and the created `integration` branch.

## Completion Contract

- Reusable GitHub organization/collaboration and Git branching knowledge is
  published and indexed.
- A project reference records observed state, requirements, selected roles,
  commands, branch topology, limitations, and refresh policy.
- Repository policy files and CI triggers implement the selected flow.
- Organization security settings, teams, and repository permissions match the
  declared target to the extent supported by GitHub Free.
- The policy change is merged and verified on remote `main`.
- Remote `integration` is created from that verified commit and reread.

## Stop, Retry, And Rollback

Stop on changed base, dirty ownership, unsupported provider capability,
ambiguous permission, failed required check, unreviewed sensitive effect, or a
different `main` commit than the accepted policy candidate. Retry an external
effect only after rereading the target and proving the prior attempt did not
apply. Roll back CI policy through a reviewed revert and delete no team,
branch, worktree, or user access as implicit cleanup.

## Non-Scope

- Purchasing or changing the GitHub plan.
- Inviting new people or assigning a person to a role without an explicit
  identity decision.
- Reclassifying the existing backlog or retiring historical worktrees and
  branches in bulk.
- Changing deployment implementation, required check commands, or application
  architecture.
