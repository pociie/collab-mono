# Domain Team, Work Category, And Role Model

## Knowledge Identity

- Knowledge ID: `knowledge:operation:domain-team-work-category-role-model`
- Knowledge type: `decision-context`
- Status: `current`
- Scope: `DDD-aligned team boundaries, lifecycle work categories, accountable roles, GitHub projections, and scheduling controls`
- Owners: `organization design owner, domain stewards, and project operations owner`
- Tags: `DDD, bounded-context, Team Topologies, GitHub team, work-category, DRI, review, project planning`
- Last reviewed: `2026-08-13`
- Review cadence: `90 days or on context-map, team, membership, repository-permission, Project-field, or delivery-policy change`
- Content revision: `domain-team-work-category-role-model/v1`

## Summary

A durable team should own a coherent domain or platform capability, not a
temporary activity such as writing, reviewing, or maintaining. Work categories
describe where a bounded work item is in the engineering lifecycle. Roles name
who is accountable for that particular item. Keeping these three dimensions
separate lets an organization answer three different questions without
confusing access with accountability:

```text
domain team       = where durable model and service ownership lives
work category     = what kind of engineering change is happening now
role assignment   = who is accountable for this exact work item
```

GitHub can project this model through nested teams, repository permissions,
CODEOWNERS, issue assignees, PR authors/reviewers, Projects fields, iterations,
and dates. Those projections route work and access; they do not prove runtime
execution, independent acceptance, merge, deployment, or a product decision.

## Scope And Applicability

Use this model when designing organization teams, classifying an issue,
assigning a bounded delivery, routing review, planning an iteration, or auditing
whether a domain has a responsible steward. It does not prescribe a reporting
hierarchy, headcount, employment role, universal sprint cadence, or GitHub plan
purchase.

## Knowledge Claims

| Claim ID                                | Kind      | Statement                                                                                                                                                                                          | Confidence | Source refs                                                                          |
| --------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------ |
| `claim:domain-team:bounded-ownership`   | fact      | A bounded context defines where a model and language apply and commonly corresponds to a subsystem or a particular team's work.                                                                    | high       | `source:ddd:reference`                                                               |
| `claim:domain-team:context-map-first`   | procedure | Name the current bounded contexts and their contact points before reorganizing teams; use the context map as the realistic strategy baseline.                                                      | high       | `source:ddd:reference`                                                               |
| `claim:domain-team:flow-alignment`      | procedure | Stream-aligned teams should own outcomes along a business-domain flow, while platform, enabling, and complicated-subsystem teams reduce load with explicit interaction modes.                      | high       | `source:team-topologies:key-concepts`                                                |
| `claim:domain-team:stable-vs-temporary` | inference | Team boundaries should represent durable ownership; contributor, reviewer, DRI, and integration responsibilities should remain per-work-item roles so membership does not churn with every task.   | high       | `source:ddd:reference`, `source:team-topologies:key-concepts`, `source:github:teams` |
| `claim:domain-team:github-routing`      | fact      | GitHub teams group organization members for access, mentions, review requests, and CODEOWNERS routing; nested child teams inherit parent repository access.                                        | high       | `source:github:teams`                                                                |
| `claim:domain-team:individual-dri`      | fact      | GitHub assignees clarify who works on an issue or PR, but GitHub permits multiple assignees; a project policy must identify one primary Delivery DRI when single accountability is required.       | high       | `source:github:assignees`                                                            |
| `claim:domain-team:project-planning`    | fact      | Organization Projects can grant team-specific access, store typed fields, use iterations for recurring timeboxes, and use dates for roadmap scheduling.                                            | high       | `source:github:project-access`, `source:github:iterations`                           |
| `claim:domain-team:review-routing`      | fact      | A team review request can automatically route to individual members on supported plans, but a request is not an approval and the reviewer must still be independent of the exact candidate author. | high       | `source:github:team-review`, `source:local:github-collaboration`                     |

## Sources And Provenance

| Source ID                             | Authority        | Locator                                                                                                                                                                      | Revision or observation                         | Supports                                                                      | Limitations                                                                         |
| ------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `source:ddd:reference`                | primary-external | [Domain-Driven Design Reference](https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf)                                                        | Eric Evans, 2015 reference; observed 2026-08-13 | bounded context, ubiquitous language, context map, continuous integration     | DDD does not define GitHub permissions or a staffing plan.                          |
| `source:team-topologies:key-concepts` | primary-external | [Team Topologies key concepts](https://teamtopologies.com/key-concepts)                                                                                                      | official site observed 2026-08-13               | four team types, three interaction modes, cognitive load, adaptive boundaries | An organization must still discover its own value streams and staffing constraints. |
| `source:github:teams`                 | primary-external | [About organization teams](https://docs.github.com/en/organizations/organizing-members-into-teams/about-teams)                                                               | official docs observed 2026-08-13               | team access, mentions, review requests, nesting and inheritance               | Provider state and plan capability remain mutable.                                  |
| `source:github:assignees`             | primary-external | [Assigning issues and pull requests](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/assigning-issues-and-pull-requests-to-other-github-users) | official docs observed 2026-08-13               | individual assignment and limits                                              | An assignee does not prove activity, authority, or acceptance.                      |
| `source:github:project-access`        | primary-external | [Managing access to Projects](https://docs.github.com/en/issues/planning-and-tracking-with-projects/managing-your-project/managing-access-to-your-projects)                  | official docs observed 2026-08-13               | project base and team access                                                  | Project access does not grant repository access.                                    |
| `source:github:iterations`            | primary-external | [About iteration fields](https://docs.github.com/en/issues/planning-and-tracking-with-projects/understanding-fields/about-iteration-fields)                                  | official docs observed 2026-08-13               | iteration scheduling and roadmap use                                          | A timebox does not change readiness or priority.                                    |
| `source:github:team-review`           | primary-external | [Managing code review settings for a team](https://docs.github.com/en/organizations/organizing-members-into-teams/managing-code-review-settings-for-your-team)               | official docs observed 2026-08-13               | review routing and notification control                                       | Availability depends on repository visibility and GitHub plan.                      |
| `source:local:github-collaboration`   | owner-document   | [GitHub organization and repository collaboration](./github-organization-and-repository-collaboration.md)                                                                    | `v1`, reviewed 2026-08-13                       | local access, review, and non-authority boundaries                            | Project-specific target state belongs in `docs/reference/**`.                       |

## Operating Model

### Three independent dimensions

| Dimension        | Stable unit                                                      | Change trigger                                                    | GitHub projection                                                | Anti-pattern                                                   |
| ---------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------- |
| domain ownership | bounded context, value stream, platform or specialist capability | context-map, public-contract, cognitive-load, or ownership change | visible team, team maintainer, repository permission, CODEOWNERS | teams named only `contributors`, `reviewers`, or `maintainers` |
| work category    | one lifecycle capability for a bounded issue                     | the outcome or dominant engineering activity changes              | Project `Work Category` field                                    | using labels such as frontend/backend as lifecycle state       |
| role assignment  | accountable identity or team for one work item                   | assignee, candidate, decision, effect, or integration changes     | assignee, author, reviewer, Project role fields                  | assuming team membership grants work-item authority            |

One issue has one primary domain team and one primary work category. It may list
affected domains and secondary teams, but cross-domain scope must not erase the
primary outcome owner. Split the issue when two domains can deliver and accept
their outcomes independently.

### Team topology interpretation

Use the four Team Topologies types as a small classification vocabulary, not
as extra GitHub permission levels:

| Type                  | Ownership test                                                                 | Typical interaction                                       |
| --------------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------- |
| stream-aligned        | owns a coherent user or business-domain flow end to end                        | temporary collaboration, then normal independent delivery |
| platform              | offers a reusable internal capability that reduces other teams' cognitive load | X-as-a-Service with explicit service contract             |
| complicated subsystem | owns a component needing concentrated specialist knowledge                     | X-as-a-Service; collaborate only for boundary discovery   |
| enabling              | temporarily helps another team acquire a missing capability and then exits     | facilitation with an explicit end condition               |

Do not create an enabling team as a permanent component owner. Do not describe
a collection of empty ownership slots as a staffed team-of-teams. A small
organization may use visible GitHub teams as future ownership cells while one
person temporarily maintains several cells; its staffing limitation must remain
explicit.

### Work categories

Use the engineering lifecycle capabilities as the canonical work-category
vocabulary:

| Work category           | Primary question                                                      | Terminal evidence                                    |
| ----------------------- | --------------------------------------------------------------------- | ---------------------------------------------------- |
| `discover_and_frame`    | What bounded problem, beneficiary, context, and stop condition exist? | framed problem and affected-domain evidence          |
| `model_and_decide`      | What model, boundary, option, or tradeoff is accepted?                | decision and context-map/public-contract impact      |
| `plan_and_coordinate`   | How is accepted work sliced, ordered, owned, scheduled, and settled?  | executable handoff and dependency/readiness evidence |
| `implement_and_migrate` | What smallest compatible behavior or migration is produced?           | candidate source/docs and rollback route             |
| `validate_and_review`   | Does independent evidence satisfy the accepted contract?              | current-candidate review and validation receipt      |
| `integrate_and_deliver` | Can the accepted candidate settle into its declared target?           | exact Git/provider integration evidence              |
| `operate_and_observe`   | Is an activated capability healthy and decision-useful?               | effect receipts and trustworthy operational evidence |
| `recover_and_learn`     | How is safe state restored and a repeated failure closed?             | recovery/reconciliation and improvement disposition  |

The category describes the dominant outcome, not every command executed. For
example, a planning issue may read code and run checks without becoming an
implementation issue.

### Role semantics

| Role                   | Accountability                                                                          | GitHub projection                                                          | Must not imply                                          |
| ---------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------- |
| Domain Steward         | language, boundary, roadmap, invariant, and public-contract stewardship                 | named maintainer of the owning domain team; Project role field when needed | repository admin or unilateral product authority        |
| Delivery DRI           | drives one issue to its declared terminal outcome and keeps dependencies/status current | primary issue assignee                                                     | sole implementer, reviewer, or approver                 |
| Contributor            | produces implementation, documentation, design, or evidence                             | issue/PR author and co-authors                                             | acceptance or merge authority                           |
| Review Partner         | non-author review of the exact current candidate from the owning or affected team       | requested individual/team reviewer                                         | approval merely because review was requested            |
| Integration Owner      | validates target/base/checks and settles accepted fan-in                                | named platform-engineering maintainer and PR integration record            | permission to bypass failed checks or unresolved review |
| Product Decision Owner | decides priority, beneficiary value, and material product tradeoffs                     | issue decision section plus Project role field                             | source correctness or technical acceptance              |
| Effect Owner           | owns an approved provider, runtime, schema, data, deployment, or external effect        | issue gate/effect record and applicable environment owner                  | authority outside the recorded effect boundary          |

`Effect Owner` is conditional. It preserves the existing loop-architecture
authority boundary for effectful work and does not create another standing team.

### Required roles by category

`R` means required before `Ready`; `C` means required when the stated condition
is present; `O` means optional. The Delivery DRI and Domain Steward are required
for every executable work item.

| Work category         | Steward | DRI | Contributor | Review Partner | Integration Owner          | Product Decision Owner | Effect Owner           |
| --------------------- | ------- | --- | ----------- | -------------- | -------------------------- | ---------------------- | ---------------------- |
| discover and frame    | R       | R   | R           | O              | O                          | R                      | O                      |
| model and decide      | R       | R   | R           | R              | C: deliverable candidate   | R                      | C: effect decision     |
| plan and coordinate   | R       | R   | R           | O              | C: delivery plan           | C: priority/tradeoff   | C: effect plan         |
| implement and migrate | R       | R   | R           | R              | C: source-control delivery | C: product tradeoff    | C: effectful migration |
| validate and review   | R       | R   | R           | R              | C: candidate disposition   | O                      | C: effect evidence     |
| integrate and deliver | R       | R   | R           | R              | R                          | O                      | C: external delivery   |
| operate and observe   | R       | R   | R           | R              | C: source change           | C: threshold/priority  | R                      |
| recover and learn     | R       | R   | R           | R              | C: source reconciliation   | C: scope/tradeoff      | C: effect recovery     |

At `Backlog` or `Blocked`, missing role assignments are visible gaps. At
`Ready`, `In progress`, or `In review`, all category-required roles must be
bound or an approved exception must name its scope and expiry. An integration
candidate always needs an Integration Owner. Approved or performed effects
always need an Effect Owner and current gate.

### Separation and combination rules

- The Review Partner must differ from every contributor to the exact candidate
  and from its PR author. A later author update makes earlier review stale.
- Domain Steward, Delivery DRI, Product Decision Owner, and Integration Owner
  may be held by one person in a small organization when their authorities are
  each recorded separately.
- The same-person combination does not satisfy independent review.
- A team maintainer identifies a durable stewardship candidate; every work item
  still records the active person or an explicit vacancy.
- GitHub repository permission, issue assignment, Project access, and Orca/Git
  execution claims remain separate grants.

### Scheduling policy

Use one Project as the portfolio view and retain these distinct meanings:

- `Status` is workflow readiness/progress, not category;
- `Domain Team` is durable primary ownership;
- `Work Category` is the dominant lifecycle capability;
- `Role Readiness` is `Unassigned`, `Partial`, `Ready`, `Exception`, or
  `Settled`;
- `Iteration` is a capacity/timebox commitment, not a deadline or acceptance;
- `Target Date` is a forecast or external coordination date;
- `Estimate` is relative work size, never person productivity;
- the issue assignee is the primary Delivery DRI.

Do not schedule an item into an iteration while `Role Readiness` is
`Unassigned`. Capacity is reviewed by domain team and work category so a queue
full of discovery or integration work remains visible.

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `organization design and repository-governance review`
- Method: `DDD and Team Topologies source synthesis, GitHub capability review, and current Collab operating-model comparison`
- Residual uncertainty: `actual staffing, product authority, team cognitive load, and GitHub plan capability require recurring observation`

## Relationships

- `knowledge:operation:github-organization-repository-collaboration`
- `knowledge:operation:git-branching-promotion-strategies`
- `knowledge:operation:agent-role-persona-dynamic-composition`
- [GitHub Work Item Governance](../../agent-loop/work/github-issue-planning/github-work-item-governance.md)
- [Engineering Operating Model](../../../docs/architecture/engineering-operating-model.md)

## Retrieval Cues

`domain team`, `bounded context ownership`, `Domain Steward`, `Delivery DRI`,
`Review Partner`, `Integration Owner`, `Product Decision Owner`, `Effect Owner`,
`Work Category`, `Role Readiness`, `GitHub Project iteration`, `team topology`.

## Unknowns And Conflicts

Repository structure is evidence for candidate boundaries, not proof that every
directory deserves a staffed team. A one-member organization cannot supply a
non-author Review Partner and must keep this limitation visible. GitHub Free on
a private repository may not provide desired enforcement or team review
automation. Product Decision Owner identities and scheduling commitments cannot
be inferred from commit authorship or team maintenance.

## Invalidation And Refresh

Refresh on module-boundary-map, context-map, public-contract, team hierarchy,
membership, repository permission, CODEOWNERS, Project schema, GitHub plan,
branch policy, role-separation, or repeated cross-domain dependency change.

## Non-Authority Boundary

This page does not create or modify teams, grant repository or Project access,
assign a person, select priority or iteration, request or accept review, approve
an effect, dispatch work, mutate Git, merge a pull request, or deploy.

## Change History

- 2026-08-13: Established the three-dimensional domain-team, work-category,
  and role-assignment model with GitHub projections, role readiness, scheduling,
  separation rules, and small-organization limitations.
