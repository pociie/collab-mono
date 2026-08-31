# GitHub Work Item Governance

## Purpose

This document governs how durable GitHub issues and pull requests coordinate
with an active loop without replacing Orca runtime authority, Git facts, plan
contracts, or human approval.

Use it when a roadmap spans more than one bounded slice, accepted candidates
exist outside the integration target, or follow-up work must remain discoverable
after the current agent session ends.

## Sources Of Truth

Keep four independent state axes:

| Axis           | Canonical source                                        | Examples                                                |
| -------------- | ------------------------------------------------------- | ------------------------------------------------------- |
| durable intent | GitHub issue or pull request                            | purpose, scope, dependencies, review discussion         |
| live execution | Orca Run, Task, Dispatch, gate, and receipt             | active owner, worker state, pending HITL, retry attempt |
| contribution   | Git commit, tree, path manifest, and validation receipt | working, candidate accepted, fenced, integrated         |
| runtime effect | owning product or operational ledger                    | report-only, activated, rolled back, externally settled |

No axis may manufacture another axis. Opening, assigning, labelling, checking,
or closing an issue does not dispatch a worker, transfer a claim, integrate a
commit, approve a migration, or activate runtime behavior. A completed Orca
Task does not close an issue. An accepted commit is not integrated until it is
reachable from the declared integration target.

## Work Item Hierarchy

Use the smallest durable hierarchy that preserves reviewability:

1. an `epic` owns the product outcome and final definition of done;
2. a `delivery` issue owns a clean aggregate, cross-slice ordering, and GitHub
   delivery;
3. a `slice` issue owns one bounded implementation and validation result;
4. a `decision` issue owns one HITL promotion or external-effect decision;
5. a pull request owns review of an already published branch.

Do not use a single issue both as a multi-phase roadmap and as the current
writer assignment. The issue body may remain stable while progress comments
append immutable receipts and successor links.

## Domain, Category, And Role Dimensions

Keep durable ownership, lifecycle classification, and exact accountability
independent:

| Dimension           | Question                                                            | Durable projection                                       | Must not imply                                          |
| ------------------- | ------------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------- |
| primary domain team | Which bounded context or platform capability owns the outcome?      | visible GitHub team, Project `Domain Team`, CODEOWNERS   | work assignment or product authority                    |
| work category       | What dominant engineering lifecycle outcome is this item producing? | Project `Work Category` and issue contract               | workflow status or contributor skill                    |
| role assignment     | Who is accountable for this exact item?                             | assignee, author, reviewer, role fields and issue record | repository/runtime/effect access not separately granted |

Use these canonical work categories: `discover_and_frame`,
`model_and_decide`, `plan_and_coordinate`, `implement_and_migrate`,
`validate_and_review`, `integrate_and_deliver`, `operate_and_observe`, and
`recover_and_learn`. One item names one primary domain and category; affected
domains remain explicit. Split independently deliverable outcomes instead of
using co-primary ownership.

Organizational roles are Domain Steward, Delivery DRI, Contributor, Review
Partner, Integration Owner, Product Decision Owner, and conditional Effect
Owner. They supplement the execution `owners` fields; they do not replace Orca
coordinator/writer/validator claims or Git integration facts. The category and
role readiness policy belongs to the selected project's domain-team operating
model. At minimum:

- every executable v2 item names a Domain Steward, primary Delivery DRI, and
  contributor;
- model/implementation/validation/integration/operation/recovery categories
  name a non-author Review Partner;
- discovery/model decisions name a Product Decision Owner;
- source-control delivery names an Integration Owner;
- proposed or stronger non-source provider/runtime/schema/Gateway/public/external
  work names an Effect Owner, and approved/performed work retains the existing
  gate requirement;
- `exception` readiness names its approved, scoped, expiring exception.

GitHub team maintenance, issue assignment, PR authorship/review request,
repository permission, and Project access are projections only. In particular,
a review request does not prove a current non-author review and one person
holding several roles does not manufacture independence.

## Planning And Reference Handoff

Use the project
[GitHub issue planning loop](./github-issue-planning-governance-structure.md)
before new follow-up creation or backlog reclassification. It snapshots provider
facts, reconciles duplicates and stale predecessors, curates durable research,
classifies the work item, and builds an execution handoff for a fresh session.

Keep evidence explanation separate from executable intent. Apply
[Knowledge Governance](../../../knowledge/governance/knowledge-governance.md) and bind the selected catalog
and item digests through the
[Knowledge Context Contract](../../execution-preparation/context-resolution/knowledge-context/contract.md):

- a knowledge store owns reusable source revisions, concepts, system models,
  research conclusions, applicability, unknowns, and refresh triggers;
- `docs/reference/**` is this project's tracked wiki adapter, not part of the
  provider-neutral work-item contract;
- the issue owns outcome, native relationships, category and Type binding,
  first action, environment, scope, gates, validation, completion, and
  promotion; typed Project Fields own structured planning metadata;
- issue comments append changing execution evidence;
- Orca, Git, and effect ledgers retain their existing live authorities.

An issue should contain a sanitized execution brief, not a raw prompt or chat
transcript. It must be sufficient for a fresh session to select the right local
sources and knowledge revisions and evaluate readiness without embedding credentials, private
reasoning, unredacted tool output, personal data, or replayable authority.

## Required Work Item Contract

Before a slice becomes executable, its issue or linked packet records:

- parent and dependency issue references;
- one primary domain team, affected domains, and one work category;
- role readiness plus Domain Steward, primary Delivery DRI, contributors,
  Review Partner, Integration Owner, Product Decision Owner, conditional Effect
  Owner, and any exception reference;
- exact purpose, scope, non-scope, and definition of done;
- immutable base commit/tree or a typed reason why no base exists yet;
- coordinator, writer, independent validator, and integration owner roles;
- exact path claims and semantic conflict domains;
- entry gate, stop conditions, rollback or preservation route;
- validation ladder and expected completion evidence;
- explicit promotion boundary such as `candidate_accepted`, `integrated`,
  `report_only`, or `activated`;
- external effects that remain prohibited or require a fresh decision.
- one next bounded action and the work environment/settlement rule for the
  receiving session.

An issue may be created with `Status: Blocked` before these Fields are settled.
It must not become `Ready` or `In progress` while a required domain, category,
role, predecessor, governing-contract digest, or HITL receipt is missing. A
Project iteration or target date does not override readiness.

## Reconciliation

Run reconciliation:

- when a new requirement changes an active roadmap;
- before dispatching a GitHub-backed slice;
- after an independent validation result;
- after a commit is published, fenced, integrated, or superseded;
- when Orca and GitHub appear to disagree;
- before issue closure, PR creation, or activation review.

Reconciliation is read-only until an owner chooses explicit updates. It
compares the GitHub graph with current Orca gates and Tasks, immutable Git
facts, accepted evidence, and current runtime effects. It returns one of:

- `consistent`;
- `update_github`;
- `update_execution_tracking`;
- `fence_stale_candidate`;
- `require_owner_resolution`;
- `require_hitl`;
- `block_safety`.

When a new requirement changes active ownership, scope, dependencies,
acceptance, governing contracts, or contribution validity, run the
[Active Work Change Impact Review](../active-work-change-impact/active-work-change-impact-governance-structure.md)
before editing the Task DAG.

## Progress Publication

Prefer append-only issue comments for changing execution evidence. A progress
comment names:

- observed time and exact GitHub issue;
- Orca Run, Task, Dispatch, and gate references when applicable;
- base and result commit/tree;
- validation or rejection receipt;
- contribution disposition;
- changed blockers and the next bounded action;
- confirmation that no broader authority was inferred.

Update the issue body only when its durable scope, dependency graph, or
definition of done changes. Never paste raw prompts, private reasoning,
credentials, unredacted tool output, or replayable authority into GitHub.

## Parallel Operation

GitHub dependencies describe durable ordering; Orca owns the live executable
DAG. Before parallel dispatch:

1. reconcile issue dependencies with current Task dependencies;
2. run shared-worktree preflight;
3. name one writer per file and one integration owner per target;
4. compare path claims, semantic conflict domains, schemas, registries, public
   surfaces, and governing-contract digests;
5. dispatch only independent ready slices;
6. keep downstream issues blocked until accepted revalidation and scoped
   integration, not merely worker completion.

## Closure

Close a slice issue only when its declared terminal outcome is durable:

- `completed`: accepted evidence and required integration are present;
- `not_planned`: a named decision records why work will not execute;
- `duplicate`: the canonical successor is linked;
- `superseded`: the preserved contribution and replacement issue are linked;
- `rejected`: rejection evidence and residual disposition are recorded.

An epic remains open while required child delivery, activation, rollback, or
GitHub review evidence is unresolved. A local candidate, plan document, or
closed Orca terminal is insufficient closure evidence.

## Report-Only Checker

The [GitHub Issue Work Item Contract](./contract.md)
defines a provider-neutral graph packet and checker. The checker detects
missing edges, cycles, state contradictions, unresolved blockers on active
items, absent ownership, and effectful work without an approved gate. It does
not call GitHub, mutate Orca, resolve a gate, or edit the repository.
