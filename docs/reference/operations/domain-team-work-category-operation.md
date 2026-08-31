# Domain Team Work Category Operation

## Knowledge Identity

- Knowledge ID: `knowledge:operation:domain-team-work-category-runtime`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `pociie/collab-mono domain-team ownership, work classification, role assignment, Project scheduling, review, and integration operation`
- Owners: `organization owner, domain stewards, Project administrator, and platform integration owner`
- Tags: `GitHub, DDD, domain-team, work-category, role-readiness, Project, scheduling, CODEOWNERS`
- Last reviewed: `2026-08-13`
- Review cadence: `30 days during bootstrap, then quarterly or on team, member, context-map, Project, or delivery-policy change`
- Content revision: `domain-team-work-category-operation/v2`

## Summary

Collab replaces standing contributor/reviewer/maintainer pools as the primary
team model with eight durable domain/platform ownership cells. Each issue names
one primary Domain Team, one engineering lifecycle Work Category, and exact
accountable roles. GitHub Projects supplies classification and schedule
projections; Orca, Git, review, integration, product decisions, and effects
retain separate authorities.

## Scope And Applicability

Use this runbook for the `pociie/collab-mono` organization, repository, and
Project #1 when creating teams, classifying work, assigning the current member,
scheduling an iteration, routing review, or delivering an ordinary branch to
`integration`. It does not apply the same team names to another repository and
does not authorize new people, plan purchases, protected effects, merge, or
deployment by itself.

## Knowledge Claims

| Claim ID                               | Kind        | Statement                                                                                                                                   | Confidence | Source refs                                                                  |
| -------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------- |
| `claim:collab-team:domain-first`       | decision    | Eight current ownership cells group the module map into durable core-domain, specialist, platform, and product-experience responsibilities. | medium     | `source:local:module-map`, `source:local:domain-team-model`                  |
| `claim:collab-team:role-separation`    | decision    | Work roles are bound per issue and do not create standing role-pool teams; GitHub permission and runtime/effect authority remain separate.  | high       | `source:knowledge:domain-team-role`, `source:knowledge:github-collaboration` |
| `claim:collab-team:bootstrap-limit`    | observation | The organization currently has one member, so bootstrap stewardship can be assigned but independent non-author review cannot be satisfied.  | high       | `source:provider:baseline`                                                   |
| `claim:collab-team:schedule-readiness` | decision    | Only role-ready work enters an iteration; target dates and estimates do not alter readiness, priority, or acceptance.                       | high       | `source:local:domain-team-model`                                             |
| `claim:collab-team:integration-flow`   | decision    | Ordinary work continues from and to `integration`; domain-team changes do not broaden main, push, PR, review, or merge authority.           | high       | `source:knowledge:branching`, `source:local:integration-flow`                |
| `claim:collab-team:knowledge-mediated` | decision    | Cross-team translation is inferred per work item from current team knowledge; no fixed provider-consumer matrix owns the relationship.      | high       | `source:knowledge:team-knowledge-mediated-collaboration`                     |

## Purpose

This page is the project runbook for operating domain ownership, work
classification, role assignment, scheduling, review, and integration in
`pociie/collab-mono`. Reusable rationale belongs in
[Domain Team, Work Category, And Role Model](../../../artifacts/knowledge/operations/domain-team-work-category-role-model.md);
semantic policy belongs in the
[Domain Team Operating Model](../../architecture/domain-team-operating-model.md).
People and durable team responsibility belong in
[Human Resources](../../human-resources/README.md); mutable routing, schedule,
and mediation records belong in
[Project Management](../../project-management/README.md).

## Team Knowledge Context

Each team maintains a source-backed knowledge home under
`docs/human-resources/teams/**`. For a new or materially changed work item,
select the smallest current set of team knowledge, source responsibilities,
public contracts, and authority constraints. AI may propose primary and
affected teams, translation points, and mediation patterns, but the proposal
must expose alternatives, loss, unknowns, confidence, and a human confirmation
owner.

Do not turn one accepted proposal into a permanent provider-consumer relation.
Only repeated accepted evidence and an owner-approved architecture decision may
change the durable context map. See
[Team Knowledge Mediation](../../project-management/team-knowledge-mediation.md).

## Observed Baseline

Provider and repository observations were refreshed on 2026-08-13 before the
change:

| Surface        | Observed state                                                                                                                                   | Gap                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| organization   | private GitHub Free, one member `judangs`, base repository permission `read`, member repository creation disabled, organization 2FA not required | plan cannot enforce desired private-repository branch policy; 2FA UI action remains pending    |
| umbrella team  | `Collab`, visible, `judangs` maintainer, repository `write`                                                                                      | permission too broad for a parent inherited by domain children                                 |
| function teams | `engineering-maintainers` (`maintain`, one member), `engineering-contributors` (`write`, empty), `engineering-reviewers` (`write`, empty)        | teams describe temporary work roles rather than durable domains; no review independence        |
| domain teams   | none                                                                                                                                             | bounded-context ownership and review routing are not represented                               |
| Project #1     | `collab-mono Engineering Work`, private, 77 items, 22 fields                                                                                     | no Domain Team, Work Category, Role Readiness, role-owner, iteration, date, or estimate fields |
| open backlog   | 18 open issues at observation; 11 unassigned; no milestone; #79 absent from Project                                                              | DRI, ownership, category, and schedule readiness are incomplete                                |
| source control | ordinary work targets `integration`; promotion/hotfix targets `main`                                                                             | team and role policy must align without changing branch authority                              |
| review         | no eligible non-author organization member                                                                                                       | required review cannot currently be satisfied by team creation                                 |

The module boundary map currently exposes four core-domain components and
supporting/generic/platform surfaces. Historical `Lane` values mix capability,
system, and coordination concepts; they remain readable but are not the new
classification authority.

## Target GitHub Team Topology

```text
Collab (read-only umbrella)
├── domain-agent-runtime           write
├── domain-conversation            write
├── domain-team-collaboration      write
├── domain-workspace               write
├── domain-evidence                write
├── platform-extensions            write
├── product-experience             write
└── platform-engineering           maintain
```

All child teams are visible (`closed`) and inherit only `read` from `Collab`.
`judangs` is the initial team maintainer in each cell because no other identity
exists. This is bootstrap stewardship, not proof of eight staffed teams and not
independent review.

| Slug                        | Description                                                                                        | Primary scope                                  |
| --------------------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `domain-agent-runtime`      | Owns agent runtime language, execution policy, workflow, session, and runtime contracts.           | agent runtime and observer                     |
| `domain-conversation`       | Owns conversation language, instruction routing, coordination flow, and chat contracts.            | conversation and chat gateway                  |
| `domain-team-collaboration` | Owns team, membership, role, collaboration, and coordination domain language.                      | team collaboration                             |
| `domain-workspace`          | Owns workspace, board, work-area, and project-space behavior.                                      | workspace and board                            |
| `domain-evidence`           | Owns provenance, reporting, work history, and trustworthy observation contracts.                   | reporting, provenance, metrics observer        |
| `platform-extensions`       | Owns plugin/tool catalogs, extension runtime, and agent/design tool integration contracts.         | plugin, tool runtime, agent MCP, design editor |
| `product-experience`        | Owns web/admin/display/design-preview experience and cross-screen coherence.                       | web, admin, display/design surfaces            |
| `platform-engineering`      | Owns repository, configuration, shared engine, infrastructure, CI/CD, governance, and integration. | root engineering/platform surfaces             |

The three `engineering-*` function teams are retained temporarily for audit and
recovery but lose repository access after the domain teams are verified. They
must not appear in new CODEOWNERS or role assignment. Delete or repurpose them
only through a later membership/access review.

## Provider Change Manifest

Apply in this order so access never depends on an unverified child team:

1. Resolve organization, repository, `Collab` team ID, current member, Project
   ID, plan, and effective admin permission.
2. Create or update each domain/platform child team idempotently with visible
   privacy, exact description, and `Collab` parent.
3. Ensure `judangs` is `maintainer` in every child and reread memberships.
4. Grant seven domain/experience/extension/evidence teams `push` (`write`) and
   platform engineering `maintain` on `pociie/collab-mono`.
5. Reduce `Collab` repository permission to `pull` and reread inherited/effective
   access.
6. Remove repository access from the three legacy `engineering-*` teams only
   after the new grants are verified.
7. Create Project fields and reread exact options and IDs.
8. Add missing open issues to Project and classify only from current issue,
   code, plan, and owner evidence. Unknown role assignments remain
   `Unassigned` or `Partial`; do not invent people.
9. Commit CODEOWNERS/templates only after every referenced team slug exists and
   has sufficient repository access.

Stop on changed organization/repository, lost admin, unexpected member,
ambiguous slug, plan change, uncertain write result, or a post-effect read that
does not match the target. Retry only after proving whether the previous
provider operation applied.

## Project Field Contract

Project URL: `https://github.com/orgs/pociie/projects/1`

| Field                    | Type          | Options/default                                                                                                                                                      |
| ------------------------ | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Domain Team`            | single select | Agent Runtime; Conversation; Team Collaboration; Workspace; Evidence; Extensions; Product Experience; Platform Engineering                                           |
| `Work Category`          | single select | Discover and frame; Model and decide; Plan and coordinate; Implement and migrate; Validate and review; Integrate and deliver; Operate and observe; Recover and learn |
| `Role Readiness`         | single select | Unassigned; Partial; Ready; Exception; Settled                                                                                                                       |
| `Domain Steward`         | text          | blank until a current identity is recorded                                                                                                                           |
| `Review Partner`         | text          | blank or explicit `vacant`/identity; never infer from team request                                                                                                   |
| `Integration Owner`      | text          | blank until exact delivery owner is recorded                                                                                                                         |
| `Product Decision Owner` | text          | blank until decision authority is recorded                                                                                                                           |
| `Iteration`              | iteration     | two-week iterations starting 2026-08-17                                                                                                                              |
| `Target Date`            | date          | no default                                                                                                                                                           |
| `Estimate`               | number        | no default; relative size only                                                                                                                                       |

Project base access remains private/read for organization members. Each active
domain team receives `write`; platform engineering receives `admin` for
field/view maintenance. These grants were applied through the Project
collaborator mutation and must be reread separately from repository access.

### Status and role readiness

| Status               | Required role readiness    | Scheduling rule                               |
| -------------------- | -------------------------- | --------------------------------------------- |
| Inbox                | Unassigned or Partial      | no iteration                                  |
| Needs refinement     | Unassigned or Partial      | no iteration                                  |
| Needs reconciliation | Partial or Exception       | no new commitment until reconciled            |
| Blocked              | any, with explicit blocker | retain or remove iteration by DRI decision    |
| Ready                | Ready or current Exception | may enter iteration                           |
| In progress          | Ready or current Exception | primary DRI required                          |
| In review            | Ready or current Exception | Review Partner required when matrix says R    |
| Done                 | Settled                    | clear unresolved role/effect/integration gaps |

### Classification procedure

For every new or materially changed issue:

1. Read the outcome, affected source/contract, parent/dependencies, and current
   module map.
2. Choose the team owning the terminal outcome. Record other domains as
   affected, not co-primary.
3. Choose the work category by terminal evidence, not by skill or commands.
4. Apply the category-role matrix and effect/integration conditions.
5. Set one primary Delivery DRI through the issue assignee and copy exact role
   identities into the issue contract/Project fields.
6. Set Role Readiness. A missing independent reviewer stays visible.
7. Set Priority only through Product Decision Owner authority.
8. Set Iteration, Target Date, and Estimate only after readiness.
9. Reread the Project item and append a `Last Reconciled` timestamp.

## Issue Contract

Every executable issue includes:

```text
Primary Domain Team:
Affected Domains:
Work Category:
Role Readiness:

Domain Steward:
Primary Delivery DRI:
Contributors:
Review Partner:
Integration Owner:
Product Decision Owner:
Effect Owner:
Role exception / expiry:

Selected team knowledge homes and revisions:
Terms/invariants needing translation:
Candidate patterns/contact points:
Preferred mapping and semantic loss:
Alternatives/unknowns/confidence:
Human confirmation / unresolved decision:
Refresh and invalidation triggers:
```

The remainder follows the bounded work-item contract: outcome, relationships,
knowledge/context revision, exact environment/base, paths/domains, entry/stop
gates, validation, completion evidence, promotion boundary, effects, and
settlement.

## Pull Request Contract

Every PR declares:

- primary and affected domain teams;
- work category and linked issue;
- Domain Steward, Delivery DRI, contributors, Review Partner, Integration
  Owner, Product Decision Owner when applicable, and Effect Owner when needed;
- exact base/head/tree, contribution state, validation, check state, effect
  boundary, and settlement evidence.
- selected team knowledge revisions, inferred translation/mediation proposal,
  semantic loss, unknowns, human confirmation, and invalidation triggers when
  more than one bounded context is involved.

Review routing:

| Change                                         | Required request                                           |
| ---------------------------------------------- | ---------------------------------------------------------- |
| one domain, internal implementation            | primary domain team                                        |
| public/inbound/read-model/composition contract | primary domain team plus one affected consumer team/person |
| repository/CI/governance/integration           | platform engineering plus affected domain                  |
| cross-domain shared schema or migration        | each affected domain plus platform integration owner       |
| effectful provider/runtime/data/deployment     | affected domain plus Effect Owner and current gate         |

With only `judangs`, GitHub cannot provide a non-author Review Partner. Use the
existing `operator_review_bypass` only after all required checks succeed, exact
head/tree is locally validated, conversations are settled, and the limitation
is recorded. The bypass is merge authorization, not approval.

## Git And Worktree Procedure

Ordinary bounded work remains on the accepted integration flow:

```sh
git fetch origin integration
git worktree add <task-path> -b <prefix>/<slug> origin/integration
git -C <task-path> rev-parse HEAD
git -C <task-path> status --short --branch
```

Before writing, run worktree settlement and shared-worktree preflight with exact
path and semantic-domain claims. Contributors commit in their accepted task
surface. A delegated child does not push or operate a PR; the task-root
Integration Owner settles the contribution and performs external delivery.

For a published ordinary branch:

```sh
git fetch origin integration
git merge --no-ff origin/integration
git push origin <prefix>/<slug>:<prefix>/<slug>
```

No rebase, force push, direct `main` push, inferred remote, or target change is
authorized. Promotion/hotfix continues to follow
[GitHub Organization And Integration Flow](./github-organization-and-integration-flow.md).

## Team Member Assignment

When another person joins:

1. Verify organization membership and 2FA/security prerequisites.
2. Select one primary domain team from durable responsibility; do not use a
   role-pool team as the primary home.
3. Grant team `member`; grant `maintainer` only when the person accepts Domain
   Steward and membership-management duties.
4. Grant secondary team membership only for durable cross-domain ownership.
5. Add the person as Delivery DRI only to bounded issues they accept.
6. Prefer a non-author from another affected domain as Review Partner.
7. Reread effective repository and Project access and record the date.

The current bootstrap assigns `judangs` as maintainer of all eight ownership
cells. As membership grows, distribute stewardship and require at least one
backup steward for core domains and platform engineering before removing the
bootstrap owner.

## Schedule Operation

Use two-week iterations for planning capacity. At iteration preparation:

1. Filter by `Status: Ready` and `Role Readiness: Ready`.
2. Group by Domain Team, then Work Category.
3. Reserve review and integration capacity; do not fill only implementation.
4. Confirm Product Decision Owner for P0/P1 or material tradeoffs.
5. Set Estimate and Iteration; set Target Date only for a meaningful forecast or
   external dependency.
6. At iteration end, the DRI records completed, re-scheduled, blocked, split, or
   not-planned. Bulk rollover is not automatic acceptance.

Use a roadmap view grouped by Domain Team with Iteration and Target Date. Use a
delivery view filtered to `implement_and_migrate`, `validate_and_review`, and
`integrate_and_deliver`. Use an operational-risk view for
`operate_and_observe` and `recover_and_learn`.

## Applied Provider State

This section is updated only from post-effect provider rereads. The initial
document candidate defines the target; live receipts remain under
`.collab/memory/domain-work-category-role-operations/` until settlement.

- Baseline: four non-domain teams; only `Collab` and
  `engineering-maintainers` contain `judangs`; Project has 22 fields.
- Applied teams, observed 2026-08-13: eight visible `Collab` children exist;
  seven have repository `write`, `platform-engineering` has `maintain`, and
  `judangs` is the bootstrap maintainer of each. `Collab` now supplies inherited
  `read` only. The three legacy `engineering-*` teams remain recoverable but no
  longer have repository access.
- Applied Project, observed 2026-08-13: all ten target fields exist, bringing
  the Project field count from 22 to 32. `Iteration` has 14-day windows starting
  2026-08-17. Seven domain teams were submitted as Project `write`
  collaborators and `platform-engineering` as `admin`; the mutation returned
  all eight teams.
- Pilot, observed 2026-08-13: issue #79 is now in Project #1 as
  `Extensions` / `Model and decide` / `Unassigned`, remains `Inbox`, has no
  invented assignee or schedule, and was reconciled on 2026-08-13.
- Runtime receipt: ignored local state at
  `.collab/memory/domain-work-category-role-operations/github-provider-receipt.json`.
- Repository policy projection: pending accepted source contribution.

## Validation And Audit

After every provider batch:

- list all teams with parent, privacy, description, maintainers, and members;
- list effective team repository permissions;
- confirm no direct collaborator or legacy inherited grant widened access;
- list Project fields/options and team access;
- read back every changed Project item field;
- validate CODEOWNERS team visibility and permission;
- run the work-item graph checker on a v2 snapshot;
- reconcile GitHub issue/Project state with Orca, Git contribution, and effects.

Quarterly, review unowned domains, single-person stewardship risk, empty/stale
teams, direct grants, cross-domain review load, role exceptions, unassigned
ready items, iteration rollover, stale target dates, and legacy team retirement.

## Sources And Provenance

| Source ID                                                | Authority           | Locator                                                                                                                                         | Revision/observation          | Supports                                               | Limitations                                                             |
| -------------------------------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------- |
| `source:knowledge:domain-team-role`                      | reusable            | [Domain Team, Work Category, And Role Model](../../../artifacts/knowledge/operations/domain-team-work-category-role-model.md)                   | `v1`, reviewed 2026-08-13     | domain/category/role/schedule rationale                | Provider target state belongs here.                                     |
| `source:local:domain-team-model`                         | owner-document      | [Domain Team Operating Model](../../architecture/domain-team-operating-model.md)                                                                | selected 2026-08-13           | current semantic team/category/role policy             | Does not perform provider effects.                                      |
| `source:local:module-map`                                | owner-document      | [`module-boundary-map.mjs`](../../../config/project-structure/module-boundary-map.mjs)                                                          | selected integration revision | current package/module surfaces                        | Does not prove staffing or value streams.                               |
| `source:knowledge:github-collaboration`                  | reusable            | [GitHub Organization And Repository Collaboration](../../../artifacts/knowledge/operations/github-organization-and-repository-collaboration.md) | `v1`, reviewed 2026-08-13     | access, team, review, security boundaries              | Live state requires reread.                                             |
| `source:knowledge:branching`                             | reusable            | [Git Branching And Promotion Strategies](../../../artifacts/knowledge/operations/git-branching-and-promotion-strategies.md)                     | `v1`, reviewed 2026-08-13     | branch and promotion choices                           | Project policy selects the actual workflow.                             |
| `source:knowledge:team-knowledge-mediated-collaboration` | reusable            | [Team Knowledge-Mediated Collaboration](../../../artifacts/knowledge/operations/team-knowledge-mediated-collaboration.md)                       | `v1`, reviewed 2026-08-13     | per-work-item team knowledge selection and mediation   | AI inference remains a proposal and requires human confirmation.        |
| `source:local:integration-flow`                          | owner-document      | [GitHub Organization And Integration Flow](./github-organization-and-integration-flow.md)                                                       | current integration revision  | repository target, CI, review and Git procedure        | Provider facts change over time.                                        |
| `source:provider:baseline`                               | runtime-observation | GitHub organization, team, repository, Project, issue, and PR API rereads                                                                       | observed 2026-08-13           | one-member and four-team baseline, Project field count | Time-sensitive; contains no credential or reusable mutation authority.  |
| `source:provider:applied`                                | runtime-observation | GitHub team, repository, Project field/collaborator, and Project item API rereads                                                               | observed 2026-08-13           | applied eight-team and scheduling control state        | Runtime receipt is ignored; refresh after provider or membership drift. |

## Relationships

- [Domain Team Operating Model](../../architecture/domain-team-operating-model.md)
- [Domain Team, Work Category, And Role Model](../../../artifacts/knowledge/operations/domain-team-work-category-role-model.md)
- [GitHub Organization And Repository Collaboration](../../../artifacts/knowledge/operations/github-organization-and-repository-collaboration.md)
- [Git Branching And Promotion Strategies](../../../artifacts/knowledge/operations/git-branching-and-promotion-strategies.md)
- [Team Knowledge-Mediated Collaboration](../../../artifacts/knowledge/operations/team-knowledge-mediated-collaboration.md)
- [Human Resources](../../human-resources/README.md)
- [Project Management](../../project-management/README.md)
- [GitHub Work Item Governance](../../../artifacts/agent-loop/work/github-issue-planning/github-work-item-governance.md)
- [Selected roadmap](../../plan/organization/domain-team-work-category-roles/00-roadmap.md)

## Retrieval Cues

`pociie`, `collab-mono`, `domain team`, `Domain Steward`, `Delivery DRI`,
`Review Partner`, `Work Category`, `Role Readiness`, `Project iteration`,
`CODEOWNERS`, `platform-engineering`, `integration branch`, `one member`.

## Unknowns And Conflicts

- No eligible non-author reviewer exists.
- The organization has only one member, so team staffing and cognitive load
  cannot yet be validated from flow evidence.
- Private GitHub Free limits enforceable branch protection and team review
  automation.
- Organization 2FA still requires an authenticated Settings UI action.
- The Project collaborator mutation returned all eight requested teams, but
  every team currently contains only organization owner `judangs`; owner-level
  effective access masks a non-owner verification of `write` versus `admin`.
  Repeat that verification when the first non-owner member is onboarded.
- Backlog classification is an evidence-based projection and must remain
  `Partial` or `Unassigned` where roles/authority are absent.

## Invalidation And Refresh

Refresh on module-boundary-map, domain operating model, team hierarchy,
membership, maintainer, repository permission, Project field/access, backlog,
CODEOWNERS, GitHub plan, integration/main, required status, reviewer capacity,
or organization security change. Replan after repeated cross-domain ownership
conflicts, persistent unassigned ready work, or a team whose cognitive load can
no longer support end-to-end ownership.

## Non-Authority Boundary

This page records procedures and observed/target state. It does not itself
grant organization, repository, Project, Git, Orca, review, merge, product,
effect, deployment, or acceptance authority.

## Change History

- 2026-08-13: Recorded the current provider/backlog gap, target eight-team
  topology, Project field/schedule contract, role assignment, provider ordering,
  issue/PR/Git workflows, onboarding, audit, and explicit limitations.
- 2026-08-13: Applied and reread the eight-team hierarchy, least-privilege
  repository grants, ten Project fields, Project team collaborator grants, and
  the evidence-based #79 pilot classification.
- 2026-08-13: Split durable people/team responsibility into Human Resources and
  mutable work operation into Project Management; replaced a fixed team-pair
  interaction map with per-work-item, source-backed knowledge mediation.
