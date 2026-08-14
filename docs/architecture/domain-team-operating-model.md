# Domain Team Operating Model

**Primary semantic owner for Collab domain-team structure, work-category
classification, and work-item role assignment.** Selected 2026-08-13. This
model composes the current module boundary map and engineering operating model;
it does not replace either source.

## Purpose

Collab organizes durable ownership around bounded contexts and platform
capabilities. It classifies each bounded issue by one engineering lifecycle
category and assigns accountable roles for that issue. The organization does
not use standing contributor, reviewer, or maintainer pools as the primary team
model.

```text
context map / value flow
        │
        ▼
durable owning team ── owns language, boundary, service, and roadmap
        │
        ▼
bounded work item ──── has one dominant work category
        │
        ▼
role assignments ───── name accountable people/teams for this exact outcome
```

The reusable rationale is in
[Domain Team, Work Category, And Role Model](../../artifacts/knowledge/operations/domain-team-work-category-role-model.md).
The live GitHub procedure and observed provider state are in
[Domain Team Work Category Operation](../reference/operations/domain-team-work-category-operation.md).
Durable people/team responsibility is routed through
[Human Resources](../human-resources/README.md); work classification,
assignment, scheduling, and team-knowledge mediation are routed through
[Project Management](../project-management/README.md).

## Authority Boundaries

| Concern                      | Canonical owner                                                               | GitHub projection                        | Does not prove                           |
| ---------------------------- | ----------------------------------------------------------------------------- | ---------------------------------------- | ---------------------------------------- |
| module boundary              | `config/project-structure/module-boundary-map.mjs` and module operating model | CODEOWNERS route                         | staffed team, priority, or acceptance    |
| engineering tradeoff         | engineering operating model and authorized decider                            | issue decision record                    | runtime/effect authority                 |
| durable domain ownership     | this operating model and accepted context-map change                          | visible nested team and team maintainer  | current work assignment                  |
| durable work intent          | GitHub issue and native relationships                                         | issue/Project item                       | Orca execution or Git integration        |
| work category and schedule   | Project fields                                                                | single-select, iteration, date, estimate | readiness, acceptance, or productivity   |
| exact role assignment        | issue contract and Project role projection                                    | assignee, author, reviewer, role fields  | permission outside that role             |
| live work and worktree claim | Orca loop/worktree contracts                                                  | links and receipts only                  | issue status from terminal activity      |
| source contribution/delivery | Git commit/tree and branch-operation contract                                 | PR and check evidence                    | product acceptance or activation         |
| external/runtime effect      | owning effect ledger and approved gate                                        | issue effect receipt                     | authority inferred from repository admin |

GitHub provider roles (`read`, `triage`, `write`, `maintain`, `admin`) remain
access controls. Domain Steward, Delivery DRI, Contributor, Review Partner,
Integration Owner, Product Decision Owner, and Effect Owner remain work
accountabilities.

## Current Context And Team Map

The current source map identifies four core-domain components, generic
reporting/provenance/plugin services, supporting experience/tool components,
web applications, agent tools, configuration, shared engine, and infrastructure.
For organization operation, those surfaces are grouped into eight ownership
cells. A cell is a durable boundary and routing address; with only one current
member it is not evidence of an independently staffed team.

| GitHub team                 | Topology                   | Owned language/outcome                                                          | Current source responsibility                                                                   | Repository role |
| --------------------------- | -------------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | --------------- |
| `domain-agent-runtime`      | stream-aligned core domain | agent selection, execution, sessions, workflow and runtime policy               | `apps/components/core-domain/agent-runtime/`, agent-runtime observer                            | `write`         |
| `domain-conversation`       | stream-aligned core domain | conversation, instruction routing, coordination flow and sharing                | `apps/components/core-domain/conversation/`, chat gateway                                       | `write`         |
| `domain-team-collaboration` | stream-aligned core domain | team, membership, roles, collaboration policy and coordination                  | `apps/components/core-domain/team-collaboration/`                                               | `write`         |
| `domain-workspace`          | stream-aligned core domain | workspace, board, work-area and project-space behavior                          | `apps/components/core-domain/workspace/`, board                                                 | `write`         |
| `domain-evidence`           | complicated subsystem      | provenance, reporting, work history and trustworthy observation                 | reporting, provenance, metrix observer                                                          | `write`         |
| `platform-extensions`       | platform                   | plugin/tool contracts, catalogs, extension runtime and agent tool host          | plugin catalogs, tool runtime, agent MCP, design editor                                         | `write`         |
| `product-experience`        | stream-aligned experience  | coherent administration, web, display, preview and user interaction             | admin, web apps/shared, design preview/tooling, display system                                  | `write`         |
| `platform-engineering`      | platform                   | repository, CI/CD, configuration, shared engine, infrastructure and integration | `.github/`, `.woodpecker/`, `config/`, `governance/`, `shared/`, `apps/infra/`, loop operations | `maintain`      |

All eight are visible children of the `Collab` umbrella team. The parent has
only `read` on this repository so child inheritance cannot silently widen write
or maintain access. Domain teams receive `write`; only platform engineering
receives `maintain`. No team receives `admin` from this model.

### Boundary interpretation rules

1. `module-boundary-map.mjs` wins over a stale CODEOWNERS line.
2. One package belongs to one primary team even when other teams are consumers.
3. Cross-context contracts request the owning team and one affected consumer
   team for review.
4. Platform ownership is justified by a reusable internal service; it is not a
   destination for unclassified work.
5. Enabling work is a time-bounded facilitation mission attached to an issue,
   not a permanent component-owning team.
6. Split or combine teams only after context/contact-point and cognitive-load
   evidence; do not mirror every directory with a team.

### Knowledge-mediated interaction discovery

Collab does not freeze a global provider-consumer matrix or permanent
translation pattern for team pairs. Such a table would make today's observed
dependency graph an organization invariant and would bypass later language,
boundary, public-contract, and ownership evidence.

Every team curates a source-backed knowledge home under
`docs/human-resources/teams/**`. For each cross-team work item, the owner
selects the smallest current primary/candidate-affected team pages, module
responsibility documents, public contracts, and applicable reusable knowledge.
The selected sources are composed through the loop-architecture Knowledge
Context Contract. AI may propose primary/affected teams, contact points,
translation patterns, semantic loss, alternatives, and mediation owners, but
the proposal requires explicit human confirmation and independent review when
the category requires it.

Patterns such as Anti-Corruption Layer, Published Language, Read Model,
X-as-a-Service, Partnership, or Conformist mapping remain choices justified by
the current work context. No team pair receives one by default. Accepted
repeated interaction may propose a context-map decision; inference alone does
not change team structure, domain language, source, assignment, or provider
state. The complete procedure is
[Team Knowledge Mediation](../project-management/team-knowledge-mediation.md).

## Work Category Model

Every issue in `Ready`, `In progress`, or `In review` records exactly one
primary category from the engineering operating model:

1. `discover_and_frame`
2. `model_and_decide`
3. `plan_and_coordinate`
4. `implement_and_migrate`
5. `validate_and_review`
6. `integrate_and_deliver`
7. `operate_and_observe`
8. `recover_and_learn`

Choose by the declared terminal outcome:

```text
problem/boundary unknown?                  discover_and_frame
tradeoff/model/public contract selected?  model_and_decide
slice/dependency/schedule produced?        plan_and_coordinate
behavior/migration candidate produced?     implement_and_migrate
candidate judged independently?            validate_and_review
accepted candidate settled in target?      integrate_and_deliver
activated behavior observed/operated?       operate_and_observe
safe state restored/failure closed?         recover_and_learn
```

Frontend, backend, data, DevOps, docs, agent, and design are skills or execution
surfaces. They may inform contributor selection but are not canonical work
categories or durable teams.

## Role Assignment Contract

### Role mapping

| Role                   | Required record                               | GitHub expression                                         | Readiness rule                                                      |
| ---------------------- | --------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------- |
| Domain Steward         | person plus owning team                       | team maintainer and `Domain Steward` Project field        | required for every executable item                                  |
| Delivery DRI           | exactly one primary person                    | primary issue assignee                                    | required for every executable item                                  |
| Contributor            | one or more people/agents with bounded claims | issue/PR author and co-author evidence                    | required for every executable item producing an artifact            |
| Review Partner         | non-author person and team                    | requested PR reviewer/team                                | required by category matrix and exact-current-head review           |
| Integration Owner      | person in platform engineering                | `Integration Owner` Project field and delivery receipt    | required for integration and any integration-ready candidate        |
| Product Decision Owner | authorized person                             | `Product Decision Owner` field and issue decision section | required for framing/model decisions and material priority/tradeoff |
| Effect Owner           | authorized operational owner                  | issue gate/effect section and receipt                     | required for approved/performed effectful work                      |

GitHub's `Assignees` field may contain several people, but the issue contract
marks one as `primary Delivery DRI`; other assignees are contributors unless
the contract states another role.

### Category-to-role matrix

`R` is required before `Ready`; `C` is conditional; `O` is optional.

| Category              | Domain Steward | Delivery DRI | Contributor | Review Partner | Integration Owner        | Product Decision Owner | Effect Owner           |
| --------------------- | -------------- | ------------ | ----------- | -------------- | ------------------------ | ---------------------- | ---------------------- |
| discover and frame    | R              | R            | R           | O              | O                        | R                      | O                      |
| model and decide      | R              | R            | R           | R              | C: candidate             | R                      | C: effect decision     |
| plan and coordinate   | R              | R            | R           | O              | C: delivery plan         | C: priority/tradeoff   | C: effect plan         |
| implement and migrate | R              | R            | R           | R              | C: source delivery       | C: product tradeoff    | C: effectful migration |
| validate and review   | R              | R            | R           | R              | C: disposition           | O                      | C: effect evidence     |
| integrate and deliver | R              | R            | R           | R              | R                        | O                      | C: external delivery   |
| operate and observe   | R              | R            | R           | R              | C: source change         | C: threshold/priority  | R                      |
| recover and learn     | R              | R            | R           | R              | C: source reconciliation | C: scope/tradeoff      | C: effect recovery     |

### Role readiness

| Value        | Meaning                                                                  | Allowed workflow state                          |
| ------------ | ------------------------------------------------------------------------ | ----------------------------------------------- |
| `Unassigned` | no accountable DRI or steward is bound                                   | Inbox, Needs refinement, Blocked                |
| `Partial`    | some required category roles remain vacant                               | Needs refinement, Needs reconciliation, Blocked |
| `Ready`      | all required and conditional-present roles are bound                     | Ready, In progress, In review                   |
| `Exception`  | named owner approved a scoped, expiring separation or staffing exception | only the states and timebox in the exception    |
| `Settled`    | role obligations and terminal receipts are reconciled                    | Done or terminal disposition                    |

For the current one-member organization, `judangs` may temporarily hold Domain
Steward, Delivery DRI, Product Decision Owner, Integration Owner, and Effect
Owner separately. This does not satisfy Review Partner independence. Items that
require independent review remain `Partial`, `Blocked`, or use the documented
operator-review bypass after all required automated checks; that bypass is not
an approval.

### Command-scoped assignment admission

Automatic team routing is a bounded application operation, not a default
property of conversation or issue intake. It activates only for an exact
explicit `/task-assignment` or `$task-assignment` invocation. The operation
selects a requested team or one unambiguous cue-based candidate, applies this
category-role matrix, and checks worker, review, integration, and iteration
capacity.

Every other request stays in `requester_owned` mode: the requester remains the
Delivery DRI and holds applicable compatible roles inside the requester team.
This fallback does not satisfy independent review and does not create Orca
Tasks. Missing required staffing/capacity produces a local Issue draft;
`execute_now` produces a manually started local orchestration handoff. Neither
decision creates a provider effect, and GitHub webhook execution is absent.

## GitHub Project Contract

Project `collab-mono Engineering Work` remains the portfolio and scheduling
view. It adds these fields without replacing existing state/evidence fields:

| Field                    | Type          | Values/use                                                           |
| ------------------------ | ------------- | -------------------------------------------------------------------- |
| `Domain Team`            | single select | the eight owning teams                                               |
| `Work Category`          | single select | the eight lifecycle categories                                       |
| `Role Readiness`         | single select | Unassigned, Partial, Ready, Exception, Settled                       |
| `Domain Steward`         | text          | current accountable identity; team alone is insufficient when vacant |
| `Review Partner`         | text          | requested/accepted non-author identity or explicit vacancy           |
| `Integration Owner`      | text          | current person; normally a platform-engineering maintainer           |
| `Product Decision Owner` | text          | current product priority/tradeoff authority                          |
| `Effect Owner`           | text          | current bounded provider/runtime/data/deployment effect owner        |
| `Iteration`              | iteration     | two-week planning window; unscheduled backlog remains empty          |
| `Target Date`            | date          | forecast/external coordination date                                  |
| `Estimate`               | number        | relative size for capacity, not productivity                         |
| `Assignment Mode`        | single select | Automatic routing or Requester owned                                 |
| `Admission Decision`     | single select | Requester owned, Ask human, Create gap issue, Execute now            |
| `Capacity State`         | single select | Available or Gap across required execution lanes                     |
| `Schedule Health`        | single select | Unscheduled, Needs estimate, Over capacity, committed, or on track   |
| `Missing Requirement`    | text          | role/capacity reason that blocks admission                           |
| `Execution Ref`          | text          | local decision or actual Run/Task ref; never inferred from status    |

The existing `Status`, `Priority`, `Work Item`, `Contribution State`,
`Authority State`, `Promotion Boundary`, and `Disposition` keep their meanings.
The existing `Lane` remains readable history; new classification uses `Domain
Team` and `Work Category`, and a later migration may retire `Lane` only after a
separate data-preservation decision.

### Schedule rules

- Only `Role Readiness: Ready` or a current `Exception` enters an iteration.
- `Target Date` does not force status or priority.
- A two-week iteration is a default planning cadence, not a release cadence.
- Review capacity and integration capacity are planned explicitly; unfinished
  work rolls only after DRI reconciliation, never automatically.
- Domain Team × Work Category views expose whether a domain is overloaded in
  discovery, implementation, review, integration, or recovery.
- `Admission Decision: Execute now` does not schedule by itself. A manual local
  start must create and record the actual Run/Task/Dispatch refs.
- Staffing and capacity gaps are visible in a dedicated view; the Project does
  not create their Issues or execute their work through a webhook.

### GitHub UI projection contract

GitHub UI is a provider projection of this model, not its semantic owner. Every
managed organization, repository, Project field, saved view, and workflow
surface has a stable ID in
[GitHub UI Surface Map](../reference/operations/github-ui/surface-map.md). The
tracked provider intent is `config/github/project-ui.json`; the operator guide
owns change and read-back procedure.

Public provider mutations may manage the Project header, additive required
fields, and saved view name/layout/filter/visible fields. Grouping, sorting,
slicing, WIP, and workflow changes remain manual UI operations when the public
API does not expose a stable mutation. Unsupported automation never weakens the
role, readiness, review, integration, effect, or scheduling invariants above.

## Issue-To-Delivery Workflow

1. **Select admission mode.** Exact explicit `/task-assignment` or
   `$task-assignment` permits automatic routing. Otherwise keep the requester
   and requester team and do not distribute or dispatch automatically.
2. **Classify.** Compose the smallest current team knowledge context, then
   select one primary Domain Team, one Work Category, affected teams, outcome,
   and non-scope with source evidence.
3. **Bind roles.** Record Domain Steward and primary Delivery DRI. Apply the
   category matrix and effect/integration conditions. Set Role Readiness.
4. **Plan.** Link dependencies and parent, choose priority, then set Iteration,
   Target Date, and Estimate only when ready.
5. **Admit.** Check required people plus worker, review, integration, and
   iteration capacity. Produce `ask_human`, a local staffing-gap Issue draft,
   `requester_owned`, or `execute_now`.
6. **Prepare execution.** Freeze governing sources, exact base, paths, semantic
   domains, validation, stop conditions, and settlement route. GitHub does not
   dispatch Orca.
7. **Contribute.** Create a short-lived branch/worktree from exact
   `origin/integration`; the contributor owns only declared paths.
8. **Review.** Request the owning domain team and an affected non-author team or
   person when public/cross-context behavior changes. Attach the selected
   translation/mediation record and revalidate exact head.
9. **Integrate.** Platform engineering verifies target, checks, review,
   contribution, and settlement before PR fan-in to `integration`.
10. **Promote/operate.** Promotion to `main`, activation, and operational effects
    remain separate decisions and receipts.
11. **Reconcile.** Update issue/Project, role readiness, contribution/effect
    state, worktree resources, and terminal disposition independently.

## Pull Request Routing

- CODEOWNERS names the primary domain team for source paths and platform
  engineering for integration-sensitive root policy.
- A PR declares `Domain Team`, `Affected Domains`, `Work Category`, and the role
  assignments that apply.
- Public contract, shared schema, composition, or cross-context changes request
  the primary owner plus at least one affected consumer reviewer.
- Ordinary branches target `integration`. Only promotion or hotfix PRs target
  `main`, following branch-operation governance.
- A team review request routes attention; only a current non-author review and
  separately recorded merge authorization satisfy their respective gates.

## Team And Membership Lifecycle

### Onboarding

1. Identify the durable domain/platform responsibility and required repository
   actions.
2. Add the organization member to one primary team and, only when justified,
   secondary teams.
3. Assign team `member` by default; team `maintainer` requires stewardship and
   membership-lifecycle responsibility.
4. Record candidate Domain Steward coverage and Review Partner eligibility.
5. Verify inherited parent access, direct repository access, Project access,
   CODEOWNERS routing, and effective permission.

### Transfer or offboarding

Settle worktrees, branches, open issues/PRs, reviews, effects, secrets, and
owned resources; transfer Domain Steward/DRI/decision/effect roles; preserve
reachable contributions; then remove or reduce provider access and reread it.
Do not remove a member as a shortcut for settling unfinished work.

### Review cadence

Quarterly and after any context-map, member, team, plan, permission, or public
contract change, review boundary accuracy, steward backup, cognitive load,
cross-team dependencies, direct grants, inherited access, empty teams,
unassigned ready work, review independence, and schedule flow.

## Change Criteria

Create, split, combine, or retire a team only when an owner accepts evidence of
at least one of:

- a newly stable bounded context or value stream;
- repeated public-contract coordination across the same boundary;
- cognitive load preventing end-to-end ownership;
- a reusable platform service with actual consumers;
- a specialist subsystem whose expertise would otherwise be duplicated;
- an obsolete boundary after code, language, roadmap, and access settle.

Team membership count, directory count, one incident, or one temporary project
is insufficient by itself.

## Validation And Fitness

- CODEOWNERS team slugs exist, are visible, and have sufficient repository
  permission.
- Every current source module has one primary owner under this map.
- Ready/active/in-review work-item packets satisfy the work-category role
  checker.
- Review Partner differs from candidate contributors when review is required.
- Integration-ready items name an Integration Owner; approved/performed effects
  name an Effect Owner and gate.
- Project fields and options are reread after mutation.
- Provider state never overwrites the module map, Git facts, Orca execution, or
  effect ledger.

## Non-Goals

- No person or agent productivity ranking.
- No requirement to staff eight independent teams immediately.
- No new runtime role, module boundary, deployment owner, or product authority.
- No full Gitflow release/develop branch expansion.
- No claim that GitHub Free enforces review or branch policy unavailable to the
  current private repository.

## Change History

- 2026-08-13: Replaced function-pool-first team operation with eight
  domain/platform ownership cells, eight lifecycle work categories, explicit
  per-item role assignments, Project scheduling fields, and end-to-end issue,
  review, integration, and membership procedures.
