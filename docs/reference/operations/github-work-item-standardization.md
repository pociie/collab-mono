# GitHub Work-Item Standardization

## Knowledge Identity

- Knowledge ID: `knowledge:operation:github-work-item-standardization`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `pociie/collab-mono` GitHub issues, pull requests, Project metadata,
  Orca execution handoff, and post-completion reconciliation
- Owners: GitHub work-item planning owner and project integration owner
- Tags: `github`, `issue-type`, `label`, `project-field`, `issue`, `pull-request`,
  `orca`, `worktree`, `reconciliation`
- Last reviewed: `2026-08-13`
- Review cadence: on work-item contract, GitHub metadata, Project field, or Orca
  lifecycle change
- Content revision: repository candidate in PR #75 based on
  `main@b7fe8c15aca1ebba58beede03af9fdfa1084f421`; provider snapshot observed
  2026-08-13
- Projection profile ref: `project-github-work-item-operation/v1`

## Summary

GitHub must expose one stable work category while keeping structured planning
and execution metadata in typed Fields. Issue and pull-request bodies retain
durable intent and evidence contracts. GitHub does not own live Task, Dispatch,
worker, contribution, integration, or runtime-effect truth.

The target category vocabulary is exactly `Feature`, `Task`, `Docs`, and `Bug`.
Each issue and pull request has one category label. Issues also use the matching
native Issue Type, including the provisioned organization `Docs` Type.
Priority, readiness, graph role, lane, contribution state, authority state,
promotion boundary, and reconciliation time move out of labels and into
Fields.

## Scope And Applicability

This page applies to new and existing work items in `pociie/collab-mono`. It
also defines the boundary from a ready issue to the repository's
`github-issue-planning` and `issue-worktree-orchestration` loops.

It does not authorize organization settings changes, Project mutations, label
deletion, issue or pull-request edits, Orca dispatch, Git delivery, merge,
deployment, schema mutation, or destructive resource cleanup.

## Composition Purpose

- Objective: provide one reconstructable classification and execution-handoff
  model for issues and pull requests.
- Intended consumers and use: maintainers, GitHub triage, planning agents,
  Orca coordinators, validators, and integration owners.
- Target refs and revisions: GitHub Work Item Governance, GitHub issue planning
  loop, Issue Worktree Orchestration, branch-operation governance, and the
  standardization roadmap linked below.
- Risk class and failure concerns: high; silent metadata migration can erase
  blockers, manufacture readiness, duplicate execution, or imply authority.
- Context budget: this page, the current issue/PR graph, the selected phase
  contract, exact provider limitations, and changed facts only.
- Work kind and phase: planning, provider migration, repository enforcement,
  and report-only shadow validation.
- Required consumer capabilities: GitHub provider read/write appropriate to the
  selected phase, Orca read capability, exact Git facts, and independent
  validation.

## Projection Binding

- Record kind: `knowledge-projection/v1` when instantiated for a work item.
- Projection identity and revision policy: bind this page revision, current
  provider snapshot, selected phase plan digest, and current Git base.
- Authority policy and governing scope: GitHub metadata is durable intent and
  planning projection only; Orca, Git, validation, and effect ledgers retain
  their existing authorities.
- Source snapshots: provider facts observed 2026-08-13 and repository base
  `b7fe8c15aca1ebba58beede03af9fdfa1084f421`.
- Phase view: baseline contract, provider foundation, repository/backlog
  migration, then shadow pilot and promotion.
- Integrity evidence: the instantiated packet must retain content and catalog
  digests; this reusable page does not embed mutable packet digests.

## Target Metadata Model

| Concern                    | Canonical GitHub surface                                      | Rule                                                                                        |
| -------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Work category              | label and matching Issue Type                                 | exactly one of `Feature`, `Task`, `Docs`, `Bug`; PRs use the label only                     |
| Work readiness             | `Status` Field                                                | never inferred from issue state, checkbox, assignee, or Orca terminal                       |
| Ordering                   | `Priority` Field                                              | `P0` through `P3`; recompute from impact, dependency, risk, freshness, and capacity         |
| Graph role                 | `Work Item` Field                                             | `Epic`, `Delivery`, `Slice`, or `Decision`                                                  |
| Parallel grouping          | `Lane` Field                                                  | advisory capacity grouping; exact path and semantic claims still control concurrency        |
| Source contribution        | `Contribution State` Field                                    | `None`, `Working`, `Candidate accepted`, `Integration ready`, `Integrated`, or `Superseded` |
| Effect authority           | `Authority State` Field                                       | `Bookkeeping only`, `Report only`, `HITL required`, `Bounded approval`, or `Activated`      |
| Promotion                  | `Promotion Boundary` Field                                    | `Tracking`, `Report only`, `Candidate accepted`, `Integrated`, or `Activated`               |
| Plan binding               | `Plan / Phase Ref` Field                                      | selected plan and phase identity; mutable phase state stays in Orca/runtime memory          |
| Freshness                  | `Last Reconciled` Field                                       | last completed GitHub-Orca-Git-effect comparison time                                       |
| Terminal disposition       | `Disposition` Field                                           | `Completed`, `Not planned`, `Duplicate`, `Superseded`, or `Rejected` when applicable        |
| Hierarchy and ordering     | native parent/sub-issue and blocked-by/blocking relationships | body prose may explain but must not replace native relationships                            |
| Durable execution contract | issue or PR body                                              | outcome, scope, next action, gates, validation, completion, effects, and promotion boundary |
| Changing evidence          | issue or PR comments                                          | append-only sanitized receipts and changed blockers                                         |

Project custom Fields are required for metadata that must also apply to pull
requests. Organization Issue Fields may be reused for issue-only metadata, but
their values are empty for pull requests and therefore cannot be the sole
cross-work-item projection.

## Category Semantics

| Category  | Use                                                                                                           | Do not use for                                              |
| --------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `Feature` | a new user, runtime, platform, or engineering capability                                                      | an observed contract violation or documentation-only update |
| `Task`    | bounded delivery, migration, policy, decision, cleanup, or coordination                                       | an unbounded roadmap posing as a writer assignment          |
| `Docs`    | documentation, knowledge, plan, or reference change whose accepted outcome is prose or contract documentation | a source/runtime change merely accompanied by docs          |
| `Bug`     | observed behavior contradicting an accepted contract                                                          | missing future capability or unspecific dissatisfaction     |

## Observed Provider Baseline

The 2026-08-12 snapshot contained 21 issues: 16 open and 5 closed. Native Issue
Types were `Feature` on 9, `Task` on 9, `Bug` on 1, and unset on #42 and #67.
The organization exposed `Task`, `Bug`, and `Feature`; `Docs` was absent.

The repository exposed 29 labels. Work category, status, priority, lane,
work-item kind, community triage, and disposition were mixed in one label
namespace. The 53 observed pull requests were all closed: 51 merged and 2
closed without merge. None had a category label. Project and Field values were
unavailable because the observing token lacked `read:project`; empty Project
data was not treated as proof of absence.

### Issue migration inventory

| Issue | Current native Type               | Target category | Required reconciliation                                                                                      |
| ----- | --------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------ |
| #42   | unset                             | `Feature`       | historical closed issue; recover category and preserve final integration evidence                            |
| #45   | `Task`                            | `Task`          | move priority, tracking status, epic role, and coordination lane to Fields                                   |
| #46   | `Feature`                         | `Feature`       | move planning axes to Fields; preserve native dependencies                                                   |
| #47   | `Task`                            | `Task`          | preserve blocked-by #46 and move blocked state to Field                                                      |
| #48   | `Bug`                             | `Bug`           | reconcile body `needs-refinement/harness` against provider `in-review/runtime-coordination` before migration |
| #49   | `Task`                            | `Task`          | closed decision; map terminal status/disposition without retaining state labels                              |
| #50   | `Task`                            | `Task`          | preserve #46-#49 dependencies and blocked decision gate                                                      |
| #51   | `Task`                            | `Task`          | closed delivery; retain integration evidence and move graph role to Field                                    |
| #52   | `Feature`                         | `Feature`       | closed slice; reconcile candidate and integration receipts                                                   |
| #53   | `Feature`                         | `Feature`       | reconcile body P3/blocked against provider P1/needs-reconciliation                                           |
| #54   | `Task`                            | `Task`          | reconcile body P3 against provider P1; preserve HITL blocker                                                 |
| #55   | `Task`                            | `Task`          | reconcile body P3 against provider P2 before field write                                                     |
| #56   | `Feature`                         | `Feature`       | preserve sensitive-evidence blocker and work-history relationships                                           |
| #58   | `Feature`                         | `Feature`       | preserve shared #46/#49 blockers                                                                             |
| #59   | `Feature`                         | `Feature`       | preserve shared #46/#49 blockers                                                                             |
| #60   | `Feature`                         | `Feature`       | reconcile body P2 against provider P1 before field write                                                     |
| #61   | `Task`                            | `Task`          | refresh merged predecessor and current reconciliation state                                                  |
| #62   | `Feature`                         | `Feature`       | keep epic tracking separate from an executable child phase                                                   |
| #63   | `Task` plus `documentation` label | `Docs`          | closed issue; remove stale in-review projection and bind PR #64 evidence                                     |
| #67   | unset, body says `Feature`        | `Feature`       | set native Type and migrate ready/slice/lane/priority to Fields                                              |
| #73   | `Feature`                         | `Feature`       | normalize its nonstandard managed block after Project Fields become readable                                 |

Historical pull requests are not silently rewritten during the foundation
phase. Phase 30 must produce a dry-run disposition for all 53: category
backfill, preserve-as-history, or explicit exception. New and active pull
requests have no exception from the exactly-one-category rule.

## Adoption Progress And Receipts

On 2026-08-12 the repository provider accepted and read back the four category
labels. Existing default labels were normalized without losing attachments:
`enhancement` became `Feature`, `documentation` became `Docs`, `bug` became
`Bug`, and `Task` was added.

All 21 baseline issues now have exactly one category label: 11 `Feature`, 8
`Task`, 1 `Docs`, and 1 `Bug`. Missing native Types on #42 and #67 were updated
to `Feature`; the organization `Docs` Type was provisioned and #63 was changed
from native `Task` to native `Docs`. Category and native Type now agree on all
baseline issues.

All 53 baseline pull requests now have exactly one category label: 24
`Feature`, 14 `Task`, 11 `Bug`, and 4 `Docs`. Current PR #75 is `Task` and PR
#76 is `Feature`. This is an explicit historical backfill decision from the
project owner request, not an inference from merge state.

On 2026-08-13 the organization Project
[collab-mono Engineering Work](https://github.com/orgs/pociie/projects/1)
(Project #1) was created and linked to the repository. Read-back found 22
Fields including the nine custom contract Fields and six enabled built-in
workflows. The 21 baseline issues, 53 baseline pull requests, and current PRs
#75/#76 were added and reconciled item by item. After the mapped Field values
were read back, all 27 non-category labels were removed; only `Feature`,
`Task`, `Docs`, and `Bug` remain.

The report-only shadow pilot #77 was then created with category/native Type
`Task`, added as the seventy-seventh Project item, populated with all applicable
typed Fields, bound to the isolated Orca worktree, and linked by PR #75 through
`Closes #77`. Its Project status is `In progress`, contribution is `Working`,
authority and promotion remain `Report only`, and PR review/merge remains an
explicit HITL boundary. The repository contract candidate uses four
category-specific issue forms and a PR template that separates category,
relationship, Git/contribution, effect, and settlement evidence.

## Observed Cross-System Drift And Failure Patterns

The repository and Orca evidence showed why GitHub metadata cannot be treated
as live execution truth:

- body classification and provider labels disagreed on #48, #53, #54, #55,
  and #60;
- #63 was closed while retaining an in-review label, and #67 declared a body
  Type without the native Type;
- issue bodies accumulated historical plans, current contracts, research, and
  receipts, forcing prose warnings against redispatching stale checklists;
- only a small subset of pull requests used a closing relationship, while
  stacked pull requests required a distinct integration relationship;
- an Orca child was previously created from the wrong Git base and correctly
  write-fenced before a replacement child was created;
- worker input acceptance did not always prove active instruction placement,
  and completion delivery could fail independently from worker work;
- terminal presence, retained worker metadata, worktree card status, candidate
  acceptance, Git integration, and external effect settlement diverged;
- generated Prisma output survived a ref change as unattributed filesystem
  state until generated-output provenance was added;
- during this standardization preflight, an existing main writer changed the
  dirty manifest from four to five and then seven paths while the Orca card
  comment still described main as clean. Because ownership and scope were
  unresolved in that historical snapshot, shared-worktree preflight required
  isolation; dirty state alone is no longer a child-worktree trigger.

These are not reasons to copy more runtime values into Fields. They require a
reconciliation protocol that preserves independent state axes and records
`unknown` or a typed blocker when a canonical source cannot be read.

## Issue And Pull-Request Contracts

An issue body owns one outcome, one next bounded action, native relationships,
scope/non-scope, required context, environment, entry and stop gates,
validation, completion evidence, and promotion boundary. Mutable priority,
status, kind, and lane values must not be hand-maintained in the body after
Fields become authoritative.

A pull request additionally records:

- category and owning issue relationship: `Closes`, `Part of`, `Relates to`,
  or `Supersedes`;
- exact base, head, tree, selected contribution, and target;
- validation and independent review evidence;
- current contribution and promotion state;
- allowed and prohibited source-control, schema, runtime, provider, and
  external effects;
- worktree, generated output, temporary resource, and post-merge settlement.

Closing keywords are used only when merge to the default branch satisfies the
owning slice's closure contract. A stacked pull request that targets another
feature branch cannot rely on a closing keyword for final completion.

## Execution And Reconciliation Flow

1. Snapshot Issue Types, labels, Projects/Fields, relationships, issues, pull
   requests, and unavailable provider capabilities without mutation.
2. Reconcile duplicates, supersession, merged predecessors, accepted but
   unintegrated candidates, and stale body/metadata values.
3. Compose the smallest source-backed knowledge context and select one phase
   contract for multi-phase work.
4. Write or refresh the durable issue contract and typed Fields. This creates
   no Task or source claim.
5. Run `issue-execution-intake/v1` with exact Git base, settlement, tool,
   knowledge, validation, and supervision evidence.
6. Only `execute_now` may enter Orca dispatch. `ask_human` and `blocked` retain
   one resume condition and create no equivalent Task.
7. Bind actual worktree HEAD, exact paths and semantic domains, writer,
   independent validator, integration owner, and completion capability.
8. Reconcile candidate commit/tree, validation, target reachability, PR,
   resources, knowledge, and effects independently after work completes.
9. Update Fields and append a sanitized receipt only after the canonical axis
   proves the transition.

## Knowledge Claims

| Claim ID                             | Origin                | Epistemic kind   | Project roles                      | Source authority                      | Normativity      | Lifecycle/freshness           | Overrideability                 | Statement                                                                                                                            | Confidence | Source/input refs                                 |
| ------------------------------------ | --------------------- | ---------------- | ---------------------------------- | ------------------------------------- | ---------------- | ----------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------- | ------------------------------------------------- |
| `github.category.only`               | project decision      | decision-context | planning owner, maintainer         | user requirement plus owner documents | normative target | current as of 2026-08-13      | owner-only                      | labels express only one of four work categories                                                                                      | high       | user requirement, GitHub Work Item Governance     |
| `github.fields.structured`           | derived               | procedure        | triage, coordinator                | GitHub Fields and project governance  | normative target | current; read back 2026-08-13 | owner-only                      | structured planning axes belong in Fields, not labels or duplicated body prose                                                       | high       | GitHub Fields documentation, Project #1 snapshot  |
| `github.axes.independent`            | owner document        | procedure        | coordinator, validator, integrator | Loop Architecture                     | normative        | current                       | prohibited                      | GitHub intent, Orca execution, Git contribution, and runtime effects cannot manufacture one another                                  | high       | GitHub Work Item Governance                       |
| `github.provider.project.foundation` | provider observation  | observation      | planning owner                     | GitHub API read-back                  | informative      | observed 2026-08-13           | allowed after fresh observation | Project #1 exposes the accepted Fields, workflows, repository link, and migrated item values                                         | high       | provider object and item read-back receipts       |
| `github.worktree.isolation`          | execution observation | observation      | worktree owner                     | Git and Orca snapshot                 | informative      | observed 2026-08-12           | allowed after settlement        | unresolved changing dirty state required isolation in this snapshot; current policy first evaluates scoped collision and attribution | high       | settlement and shared-worktree preflight receipts |

## Sources And Provenance

- [GitHub Work Item Governance](../../../artifacts/agent-loop/work/github-issue-planning/github-work-item-governance.md)
- [GitHub Issue Work Item Contract](../../../artifacts/agent-loop/work/github-issue-planning/contract.md)
- [GitHub Issue Planning](../../../artifacts/agent-loop/work/github-issue-planning/github-issue-planning-governance-structure.md)
- [Harness PreHook/PostHook management](harness-pre-post-hook-management.md)
- [Harness-hook implementation report](../../report/github-work-item-standardization-harness-hooks.md)
- [GitHub shadow pilot protocol](../../../artifacts/agent-loop/work/github-issue-planning/references/github-shadow-pilot-protocol.md)
- [Shadow pilot pre-entry report](../../report/github-work-item-shadow-pilot-pre-entry.md)
- [Issue Worktree Orchestration](../../../artifacts/agent-loop/work/issue-worktree-orchestration/issue-worktree-orchestration-governance-structure.md)
- [Agent Workflow](../../operations/agent-workflow.md)
- [GitHub Issue Types](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/managing-issue-types-in-an-organization), observed 2026-08-12.
- [GitHub Issue Fields](https://docs.github.com/en/issues/planning-and-tracking-with-projects/understanding-fields/about-issue-fields), observed 2026-08-12.
- [GitHub Issue Forms](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-issue-forms), observed 2026-08-12.
- [GitHub Issue Dependencies](https://docs.github.com/en/enterprise-cloud@latest/issues/tracking-your-work-with-issues/using-issues/creating-issue-dependencies), observed 2026-08-12.
- [GitHub PR-Issue Linking](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue), observed 2026-08-12.

Provider counts, item classifications, Project #1 schema, workflows, item
membership, and mapped values were read from the authorized GitHub repository
and organization APIs. Orca and Git observations were read from the isolated
worktree; provider writes were verified by fresh read-back.

## Reusable Knowledge Inputs

- `knowledge:operation:issue-execution-pre-route-lane`
- `knowledge:operation:bounded-parallel-lane-planning`
- `knowledge:operation:event-driven-orchestration-runtime`
- `knowledge:operation:post-completion-reconciliation-runtime`

General GitHub documentation was selected only for provider feature behavior.
It does not override repository authority, settlement, or acceptance rules.

## Selection And Transformation

The provider snapshot was normalized into stable category, Field, relationship,
body, execution, contribution, and effect axes. Raw prompts, terminal output,
credentials, private reasoning, absolute local paths, runtime identifiers, and
replayable authority were excluded. Counts are time-bounded observations;
target vocabulary and state-axis separation are durable decisions.

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: GitHub work-item planning owner through provider/API read-back;
  independent PR review remains required before repository integration.
- Method: provider/API before-and-after inventory, item-level Field comparison,
  repository owner-document review, Git/Orca comparison, and target contract
  validation.
- Residual uncertainty: PR #75 is still a draft candidate, so mainline form
  behavior and the final Phase 40 promotion decision remain unproven.

## Evaluation And Feedback

Phase 40 evaluates new-item classification completeness, body/Field drift,
dependency reconstruction, wrong-base prevention, duplicate-dispatch
suppression, completion convergence, and resource settlement. Promotion needs
representative shadow evidence and an explicit owner decision; activity counts
or one successful pilot are insufficient.

The current promotion decision is `narrowed`: the provider vocabulary, Project
projection, migrated backlog, and #77 report-only trace are accepted for use;
hard repository enforcement and terminal Phase 40 adoption remain deferred
until PR #75 is independently reviewed, merged, and validated on the default
branch. This decision authorizes no automatic merge, dispatch, or runtime
effect.

## Execution-context Boundary

A receiving coordinator may derive `execution-context/v1` only from a fresh
Projection of this page, the selected issue and phase, current provider facts,
worktree settlement, and tool capability evidence. Runtime Task, Dispatch,
terminal, and receipt details remain in Orca or `.collab/memory/**` and must not
be persisted here.

## Relationships

- Plan: [GitHub work-item standardization roadmap](../../plan/github-work-item-standardization/github-work-item-standardization-roadmap.md)
- Parent governance: [GitHub Work Item Governance](../../../artifacts/agent-loop/work/github-issue-planning/github-work-item-governance.md)
- Execution successor: [Issue execution pre-route lane](issue-execution-pre-route-lane.md)

## Retrieval Cues

`GitHub label cleanup`, `Feature Task Docs Bug`, `Project Fields`, `issue type`,
`PR template`, `issue migration`, `status label drift`, `Orca handoff`, `wrong
worktree`, `dirty main`, `post-completion reconciliation`, `read:project`.

## Unknowns And Conflicts

- PR #75 review, merge, and post-merge form behavior remain outside this
  report-only migration receipt and require the repository integration owner.
- Body-versus-provider conflicts on #48, #53, #54, #55, and #60 remain
  preserved in historical prose. Current Fields retain the provider mapping;
  #48 is explicitly `Needs reconciliation` rather than silently selecting one
  body snapshot.
- Existing dirty main work belongs to another active assignment and is outside
  this plan's write scope.
- The current shadow-pilot record is valid pre-entry evidence but is not
  executable while PR #75 remains an unreviewed, unmerged draft. No payload or
  Phase 40 hook invocation is selected before mainline verification.

## Invalidation And Refresh

Refresh after any Issue Type, label, Project/Field, issue/PR relationship,
template, work-item contract, Orca lifecycle, or branch-operation change.
Before any further provider migration, re-read Project #1, Issue Types, labels,
workflows, and every affected item. Before Phase 40 promotion, validate the
exact integrated PR tree and post-merge intake behavior.

## Non-Authority Boundary

Reading or updating this page cannot create or edit GitHub metadata, dispatch
an Orca Task, transfer a claim, accept or integrate a contribution, publish or
merge a branch, activate runtime behavior, or authorize an external effect.

## Change History

- 2026-08-12: published the initial provider, repository, and Orca baseline;
  target category/Field model; 21-issue migration inventory; failure patterns;
  and phased adoption boundary.
- 2026-08-12: provisioned and verified four category labels, classified all 21
  baseline issues and 53 baseline pull requests, repaired #42/#67 native Types,
  and retained explicit Project/Docs-Type blockers without deleting legacy
  metadata.
- 2026-08-13: provisioned the native `Docs` Type, changed #63 to `Docs`, created
  and linked Project #1 with 22 Fields and six workflows, migrated and read back
  76 issue/PR items, removed all 27 non-category labels, and created report-only
  shadow pilot #77 as the seventy-seventh Project item linked to PR #75.
- 2026-08-13: added the fail-closed shadow-pilot schema, checker, failure
  fixtures, protocol, and pre-entry report; preserved the draft PR
  review/merge/transition blocker without advancing Phase 40.
