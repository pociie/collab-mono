# Domain Team, Work Category, And Role Operations Roadmap

- Plan ID: `domain-team-work-category-role-operations`
- Plan status: `active`
- Selected phase: `phase-2-work-item-contract-and-repository-projection`
- Selected by: `user request on 2026-08-13`
- Selected base: `origin/integration@698fea2e918fa3ddbab0a1cfc813f4e5a4d53ef9`
- Integration predecessor: `GitHub PR #88 at initial selection`
- Owner: `organization-and-domain-operations-owner`
- Canonical mutable state: `.collab/memory/domain-work-category-role-operations/`

## Objective

Replace function-pool-first GitHub collaboration with a DDD-aligned ownership
model in which durable teams own bounded domains/platform capabilities, each
work item has one lifecycle work category, and exact roles name its accountable
people. Project classification and scheduling, CODEOWNERS, issue/PR contracts,
Git/worktree delivery, and provider team access must express the same model
without conflating access, live execution, contribution, review, or effects.

## Objective Change: GitHub UI Projection

The user extended the selected outcome on 2026-08-13 after the original Phase 4
candidate entered review. The prior candidate
`16265c09aa9467b2f570d52a1cd7296a937fe8b5` remains the immutable checkpoint;
completed phases are not reopened or rewritten. The successor
[GitHub UI Operating Projection Roadmap](../github-ui-operating-projection/00-roadmap.md)
owns UI-to-document mapping, desired state, reconciliation fitness, bounded
provider projection, and renewed delivery evidence in the same draft PR.

This roadmap supplies ordering only. Every executable phase has its own
contract below. Phase state, attempts, provider receipts, validation receipts,
and digest-bound transitions remain outside `docs/plan/**`.

## Objective Change: Human Resources And Knowledge-Mediated Operation

The user further refined the information architecture on 2026-08-13. Durable
people/team responsibility now belongs under `docs/human-resources/**`, mutable
portfolio operation belongs under `docs/project-management/**`, and a static
team-pair interaction map is no longer accepted as organization policy. The
[Human Resources And Project Management Roadmap](../human-resources-project-management/00-roadmap.md)
owns that successor scope, its digest-bound phase records, GitHub form
projection, fitness, and renewed delivery evidence. Completed work in this
roadmap remains historical evidence rather than being rewritten.

## Phase Sequence

| Order | Phase                                           | Contract                                                                                                                    |
| ----- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| 0     | baseline, context map, and requirements         | [phase-0-baseline-context-and-requirements.md](./phases/phase-0-baseline-context-and-requirements.md)                       |
| 1     | reusable knowledge and domain-team model        | [phase-1-knowledge-and-operating-model.md](./phases/phase-1-knowledge-and-operating-model.md)                               |
| 2     | work-item contract and repository projection    | [phase-2-work-item-contract-and-repository-projection.md](./phases/phase-2-work-item-contract-and-repository-projection.md) |
| 3     | GitHub teams, Project fields, and backlog pilot | [phase-3-github-teams-project-and-pilot.md](./phases/phase-3-github-teams-project-and-pilot.md)                             |
| 4     | validation, delivery, and settlement            | [phase-4-validation-delivery-and-settlement.md](./phases/phase-4-validation-delivery-and-settlement.md)                     |

## Target Shape

```text
bounded context / platform capability
            │ durable ownership
            ▼
       GitHub domain team
            │
            ├── CODEOWNERS and repository permission
            └── Project Domain Team
                       │
             bounded issue outcome
                       │
             Work Category + exact roles
                       │
       Orca claim → Git candidate → PR review → integration
```

## Plan-Wide Invariants

- Team, work category, role, GitHub access, Orca assignment, Git contribution,
  review, integration, product decision, and effect authority remain separate.
- One item has one primary Domain Team and one primary Work Category.
- The Domain Steward and primary Delivery DRI are bound before executable work.
- Category-required roles and effect/integration conditions determine Role
  Readiness; missing people remain explicit rather than invented.
- A Review Partner is not a contributor to the exact candidate.
- The one-member bootstrap does not claim independent review or eight staffed
  teams.
- Domain child teams inherit only read from the `Collab` parent; domain teams
  receive write and platform engineering maintain; no modeled team gets admin.
- Project scheduling never promotes an unassigned item into committed work.
- Ordinary source work remains based on and targets `integration`; main is only
  promotion/hotfix authority.
- A delegated child does not push or operate an external PR. Exact source and
  provider delivery occurs after bottom-up settlement through the Integration
  Owner.
- No deletion of users, branches, worktrees, or legacy teams is implicit.

## Owned Scope

- one reusable knowledge page;
- one architecture operating model and one project runbook;
- this roadmap and all executable phase contracts;
- GitHub work-item governance and v2 role/category contract/checker/example;
- CODEOWNERS, issue templates, and pull-request template;
- eight nested GitHub ownership teams, memberships, repository permissions,
  Project fields, scheduling controls, and one bounded backlog pilot;
- contribution, PR, CI, provider reread, and settlement evidence.

## Non-Scope

- application behavior or source-module refactoring;
- module-boundary-map changes;
- inventing or inviting people;
- changing organization reporting hierarchy or compensation roles;
- GitHub plan purchase, repository visibility, default branch, deployment
  commands, or full Gitflow;
- claiming protected-branch enforcement unavailable on private Free;
- deleting legacy teams or bulk-retiring historical branches/worktrees.

## Completion Contract

- Knowledge and project documents define the same team/category/role language,
  staffing limitation, schedule rules, and authority boundaries.
- Work-item v2 validation detects missing category-required roles,
  non-independent review, missing integration/effect ownership, and preserves
  v1 readability.
- All referenced GitHub team slugs exist with verified hierarchy, membership,
  and effective repository permission.
- Project fields/options and scheduling controls are created and reread; one
  current open-work pilot is classified without invented roles.
- Legacy function teams no longer carry repository access but remain
  recoverable/auditable.
- Repository templates and CODEOWNERS route new work through the model.
- Local checks and GitHub CI pass on the exact candidate; the source change is
  delivered to `integration` and provider/Orca axes are reconciled.

## Stop, Retry, And Rollback

Stop on target/base/plan/membership drift, unsupported provider capability,
ambiguous team or Project identifier, dirty ownership, overlapping semantic
claim, missing independent evidence, failed required check, or uncertain
external effect. Fingerprint provider attempts by resource ID, desired state,
request class, and post-effect read. Never retry an uncertain mutation before
rereading it.

Repository policy rolls back through a reviewed revert. Provider permissions
roll back through explicit inverse operations only after effective access is
rechecked. Team deletion, user removal, worktree cleanup, branch deletion,
force push, and Project field deletion are not rollback actions for this plan.

## Validation Ladder

1. plan/worktree settlement and preflight receipts;
2. JSON schema parse, checker unit tests, strict v1/v2 examples;
3. Markdown format, link, knowledge/reference, and loop fitness;
4. CODEOWNERS/team and GitHub template validation;
5. repository `npm run fitness` and `npm run typecheck` for cross-boundary
   governance impact;
6. provider team, permission, membership, Project field/item, PR, status, and
   integration-target rereads;
7. exact candidate/tree and resource settlement.
