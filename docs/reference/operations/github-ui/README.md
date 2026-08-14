# GitHub UI Operating Projection

## Knowledge Identity

- Knowledge ID: `knowledge:operation:github-ui-operating-projection`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `pociie/collab-mono organization, repository, and Project UI`
- Owners: `platform engineering, domain stewards, organization owner`
- Last reviewed: `2026-08-14`
- Review cadence: `30 days or on team, repository, Project, workflow, GitHub plan, or API change`
- Content revision: `github-ui-operating-projection/v3`

## Summary

Use this index to locate the GitHub screen, owning document, desired-state
record, change procedure, and read-back evidence for organization operation.

## Scope And Applicability

Applies to the `pociie/collab-mono` organization, repository, and Project #1
surfaces named in the manifest. It does not cover product feature UI or infer
people, priority, acceptance, or effect authority.

## Purpose

This guide maps every managed GitHub collaboration surface to one stable UI
surface ID and one tracked desired-state record. It answers what a person should
see, where its meaning is owned, how it may be changed, and how live state is
reread. GitHub remains the hosted interaction surface; repository documents own
semantics and accepted provider receipts prove only observed convergence.

## Start By Question

| Question                                                         | UI                                   | Contract                                                                              |
| ---------------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------- |
| Which domain owns this boundary?                                 | Organization team and CODEOWNERS     | [Organization and repository](./organization-and-repository.md)                       |
| Which person stewards a team and where is its current knowledge? | Organization team and Project README | [Human resources](../../../human-resources/README.md)                                 |
| What kind of lifecycle outcome is this work?                     | Project `Work Category`              | [Project fields](./project-fields.md)                                                 |
| Who is accountable for this exact item?                          | Assignee and role fields             | [Project fields](./project-fields.md)                                                 |
| Which cross-domain meaning must be translated now?               | Issue/PR knowledge section           | [Team knowledge mediation](../../../project-management/team-knowledge-mediation.md)   |
| What is ready, active, blocked, or waiting for review?           | Saved views                          | [Views and workflows](./project-views-and-workflows.md)                               |
| Was routing explicit, and why can work start or not?             | Assignment/admission/capacity fields | [Task assignment](../../../project-management/task-assignment-and-local-execution.md) |
| Is the schedule credible for required execution lanes?           | Schedule view and health fields      | [Capacity and scheduling](../../../project-management/capacity-and-scheduling.md)     |
| How is the UI changed without drift?                             | Manifest, apply, read-back           | [Change procedure](./change-procedure.md)                                             |
| Which document maps to a GitHub screen?                          | Stable surface ID                    | [Surface map](./surface-map.md)                                                       |

## Authority Order

1. `config/project-structure/module-boundary-map.mjs` and architecture owner
   documents define boundaries and semantics.
2. `docs/human-resources/**` owns durable people/team responsibility and team
   knowledge homes.
3. `docs/project-management/**` owns mutable work operation and per-item
   translation/mediation.
4. `docs/architecture/domain-team-operating-model.md` defines team, category,
   role, readiness, and scheduling rules.
5. `config/github/project-ui.json` expresses provider desired state.
6. GitHub UI is the current operational projection.
7. A canonical read-back receipt records an observation; it does not accept the
   policy or a work item.

Manual UI changes are provisional until the manifest, this guide, and read-back
agree. Do not use screenshots, Project field values, team membership, or a green
check to infer product, review, integration, or effect authority.

## Current Baseline

- Project: `pociie` organization Project #1, `collab-mono Engineering Work`.
- Eight domain/platform ownership teams are linked to the Project.
- `judangs` is the bootstrap maintainer; this does not provide a non-author
  Review Partner.
- Active work is classified by Domain Team, Work Category, Role Readiness, and
  exact role fields.
- Explicit local assignment admission is projected through Assignment Mode,
  Admission Decision, Capacity State, Schedule Health, Missing Requirement,
  and Execution Ref. No Issue webhook or automatic Orca dispatch is installed.
- Project README start links route to Human Resources and Project Management;
  Issue/PR forms retain work-specific knowledge mediation and human confirmation.
- Ordinary source work targets `integration`; `main` remains promotion/hotfix
  authority.

## Knowledge Claims

| Claim ID                             | Statement                                                                          | Source                                                              |
| ------------------------------------ | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `claim:github-ui-runtime:projection` | Managed GitHub UI is a projection of repository-owned semantics and desired state. | `source:local:domain-team-model`, `source:local:github-ui-manifest` |
| `claim:github-ui-runtime:readback`   | A provider mutation is not complete evidence until exact live state is reread.     | `source:local:loop-governance`                                      |

## Sources And Provenance

- `source:local:domain-team-model`: accepted domain-team architecture model.
- `source:local:github-ui-manifest`: tracked Project UI desired state.
- `source:local:loop-governance`: worktree, effect, and reconciliation rules.

## Projection Boundary

The reconciliation adapter manages Project description, README, required field
existence, saved view name/layout/filter, and visible fields. Public GitHub
mutations observed on 2026-08-13 did not expose saved-view grouping/sorting/WIP
or workflow creation/update. Those settings remain explicit manual UI steps and
read-back limitations; the adapter never deletes resources or invents values.

## Relationships

- [Domain Team Operating Model](../../../architecture/domain-team-operating-model.md)
- [Human Resources](../../../human-resources/README.md)
- [Project Management](../../../project-management/README.md)
- [Domain Team Work Category Operation](../domain-team-work-category-operation.md)
- [GitHub Organization And Integration Flow](../github-organization-and-integration-flow.md)
- [Desired-state manifest](../../../../config/github/project-ui.json)
- [Reusable UI projection knowledge](../../../../artifacts/knowledge/operations/github-project-ui-projection.md)

## Retrieval Cues

`GitHub UI`, `Project screen`, `desired state`, `surface ID`, `organization
team`, `saved view`, `workflow`, `task assignment`, `capacity`, `schedule
health`, `reconciliation`.

## Unknowns And Conflicts

Some GitHub web settings have no public mutation. Auto-add and historical
backfill remain separate decisions. One organization member cannot provide
non-author review.

## Invalidation And Refresh

Refresh on team, repository permission, Project schema/view/workflow, GitHub
plan/API, module boundary, or operating-model change.

## Non-Authority Boundary

This guide does not run task assignment, add a member, assign a role, create an
Issue, dispatch a worker, approve review, set priority, schedule work, merge a
branch, authorize an effect, or accept a provider change.

## Change History

- 2026-08-13: Published the Project UI projection index and authority order.
- 2026-08-13: Added one-to-one routes from Project, Issue, PR, and team surfaces
  to Human Resources, Project Management, and per-work-item knowledge mediation.
- 2026-08-14: Added one-to-one routes for explicit assignment admission,
  staffing/capacity gaps, manual local execution, and schedule health.
