# GitHub Issue Planning And Handoff

This runbook defines how project requests and discovered follow-up work become
prioritized, executable GitHub work items. A GitHub issue is durable intent and
handoff context; it is not live dispatch, source ownership, contribution
acceptance, or runtime authority.

## Sources And Boundaries

Use these surfaces in order:

1. a provider-neutral `knowledge-context/v1` packet for the bounded knowledge
   selected from available stores;
2. `docs/reference/**` as this project's source-controlled knowledge-wiki
   adapter for reusable concepts, systems, decisions, procedures, source
   research, work-item research, and snapshots;
3. the GitHub issue for outcome, classification, relationships, next action,
   execution brief, boundaries, validation, and completion evidence;
4. `docs/plan/**` for a selected multi-phase execution contract;
5. Orca for live Run, Task, Dispatch, assignment, and gate state;
6. Git and validation receipts for contribution state;
7. issue comments for append-only progress evidence.

Do not paste raw prompts, private reasoning, credentials, unredacted tool
output, or mutable runtime identifiers into issues or references. An execution
brief must be sufficient for a fresh session while remaining sanitized and
provider-neutral.

## Classification Axes

Every issue and pull request has exactly one category label. No other concern
belongs in the label namespace.

| Category  | Use                                                                     |
| --------- | ----------------------------------------------------------------------- |
| `Feature` | a new user, runtime, platform, or engineering capability                |
| `Task`    | bounded delivery, migration, policy, decision, cleanup, or coordination |
| `Docs`    | documentation, knowledge, plan, or reference work                       |
| `Bug`     | observed behavior contradicting an accepted contract                    |

Issues also use the matching native Issue Type. The organization-level `Docs`
Type is provisioned, so all four category forms declare both the category label
and the matching native Issue Type.

### Fields

Use typed GitHub Project Fields for structured planning and reconciliation:

| Field                | Values or contract                                                                          |
| -------------------- | ------------------------------------------------------------------------------------------- |
| `Status`             | Inbox, Needs refinement, Needs reconciliation, Blocked, Ready, In progress, In review, Done |
| `Priority`           | P0, P1, P2, P3                                                                              |
| `Work Item`          | Epic, Delivery, Slice, Decision                                                             |
| `Lane`               | current bounded parallel grouping when applicable                                           |
| `Contribution State` | None, Working, Candidate accepted, Integration ready, Integrated, Superseded                |
| `Authority State`    | Bookkeeping only, Report only, HITL required, Bounded approval, Activated                   |
| `Promotion Boundary` | Tracking, Report only, Candidate accepted, Integrated, Activated                            |
| `Plan / Phase Ref`   | selected plan and phase identity, never mutable Run state                                   |
| `Last Reconciled`    | last completed GitHub-Orca-Git-effect comparison time                                       |
| `Disposition`        | Completed, Not planned, Duplicate, Superseded, Rejected                                     |

Recompute priority from impact, dependency unblocking, risk, freshness, and
review/integration capacity. Use native parent/sub-issue and dependency
relationships for graph truth. A Field value, label, issue state, or checkbox
never proves that an Orca Task is active or complete.

## Required Handoff Block

The issue body begins with one idempotently replaceable block delimited by:

```text
<!-- collab-handoff:start -->
...
<!-- collab-handoff:end -->
```

The block records:

- category, matching Issue Type, Project/phase binding, and Field read-back;
- parent, dependencies, blocked-by, blocks, related issues, and active PR;
- one outcome and one next bounded action;
- required local/reference sources and refresh conditions;
- execution environment and worktree rule;
- a sanitized execution brief for a fresh session;
- entry gate, stop conditions, validation, completion evidence, and promotion
  boundary.

Keep detailed reusable knowledge in the selected store—`docs/reference/**` for
the project wiki—and link the smallest current packet/page set. Keep durable
scope and definition of done in the issue. Update the block when
classification, relationships, selected knowledge revisions, or the executable
contract changes. Publish changing run/commit/validation facts as comments
unless they change durable scope.

## Planning And Reclassification Loop

Use
`artifacts/agent-loop/work/github-issue-planning/` whenever a project
request asks for follow-up work, issue creation, backlog reclassification, or a
handoff to a later session.

1. Snapshot open issues, Types, labels, parent/sub-issues, PRs, and known
   dependencies. Record unavailable provider fields explicitly.
2. Detect duplicates, superseded work, accepted but unintegrated candidates,
   and stale blockers before proposing new work.
3. Apply the knowledge-discovery hook to compose the smallest authoritative,
   current source set. Create or update a wiki page only when information is
   reusable beyond the issue body; use a knowledge change set and publication
   hook for shared updates.
4. Choose category and Issue Type, populate Fields, and create native
   relationships.
5. Write one outcome and one next action. Split roadmap-sized execution into
   child slices; a selected multi-phase roadmap still needs one plan per phase.
6. Complete the handoff block and validate authority, sensitive-content, and
   environment boundaries.
7. Create or update the issue idempotently. Do not duplicate an existing issue
   with the same outcome and dependency position.
8. Reconcile the issue graph with Orca, Git, PR, and external-effect evidence
   before dispatch or closure.

## Harness Hook Binding

The planning loop applies its existing report-only protocols through the
[GitHub work-item hook set](../../artifacts/agent-loop/work/github-issue-planning/hooks/github-work-item-hook-set.json).
Before context composition, provider mutation, execution activation, and
integration, run the matching `PreHook` contract. After durable knowledge
publication, provider mutation, integration, and phase validation, run the
matching `PostHook` contract. Preserve explicit order and pair identity rather
than inferring provider-specific middleware order.

Every invocation records `harness-hook-receipt/v1`: hook-set and binding
revision, boundary, timing, trigger input digest, outcome, evidence refs,
elapsed/timeout status, side effects, limitations, and observed time. A
report-only binding has `sideEffectPolicy: none`; it can hold or recommend but
cannot perform the provider write, dispatch, integration, merge, or promotion.
A post hook can reconcile a write or fence the next transition, but it cannot
retroactively prevent or rewrite the completed effect.

The project has not selected a runtime adapter. Do not create or enable Codex,
Claude, GitHub Actions, or local command-hook configuration from this manifest
without an independently reviewed adapter mapping, trust decision, bounded
capabilities, failure tests, rollback, and explicit promotion authority. See
[Harness PreHook/PostHook management](../reference/operations/harness-pre-post-hook-management.md)
for the source-backed project composition.

### Shadow pilot operation

Use the
[GitHub Work-Item Shadow Pilot Protocol](../../artifacts/agent-loop/work/github-issue-planning/references/github-shadow-pilot-protocol.md)
and `github-shadow-pilot-record/v1` for one bounded Phase 40 evaluation. A valid
`pre_entry` record is expected before PR #75 review/merge and Phase 30
settlement; it must project `pilotExecutable: false`, contain no Phase 40 hook
invocations, retain one blocker fingerprint, and leave the payload unselected.

After an accepted predecessor transition and default-branch verification,
select one low-risk meaningful payload, require `execute_now`, and record the
canonical eight-hook sequence. Terminal evidence also requires six
side-effect-free failure scenarios, all declared measures, separate GitHub,
Orca, Git, PR, and effect settlement, exact resource settlement, and an owner
disposition. Checker acceptance never grants merge, dispatch, adapter, or
promotion authority.

## Execution Environment Selection

| Situation                                     | Environment                                                                |
| --------------------------------------------- | -------------------------------------------------------------------------- |
| research/reference capture only               | read-only current context                                                  |
| one bounded writer on a selected branch       | task-root worktree with one scoped claim                                   |
| known disjoint parallel source work           | same task-root or children after scoped-claim preflight and capacity check |
| dirty or unknown ownership                    | read-only review until ownership settlement                                |
| different accepted base or required isolation | governed delegated child worktree                                          |
| PR delivery                                   | clean task-root/integration branch under a frozen delivery target contract |
| external/destructive/runtime effect           | explicit current HITL/policy gate before action                            |

Issue creation grants none of these authorities. The receiving session must run
worktree settlement and refresh the immutable base before mutation.

## Existing Backlog Baseline

The initial classification and dependency rationale are preserved in
[`open-issue-triage-2026-08-11.md`](../reference/work-items/open-issue-triage-2026-08-11.md).
GitHub labels, Types, bodies, comments, and PR state are the current projection.

## Standardization Transition

The accepted target and provider baseline are recorded in
[GitHub work-item standardization](../reference/operations/github-work-item-standardization.md),
and execution is ordered by its
[phase roadmap](../plan/github-work-item-standardization/github-work-item-standardization-roadmap.md).
The target makes labels category-only (`Feature`, `Task`, `Docs`, or `Bug`) and
moves every other classification axis into typed Fields. New intake uses four
category-specific forms. The provider migration read back every mapped value
before retiring the legacy label vocabulary; the repository now exposes only
the four category labels. Do not recreate a legacy planning label or bulk
rewrite an issue or pull request without a fresh item-level migration receipt.

## Validation

For changes to this operating model, run:

```sh
node governance/documentation/github-issue-operations-fitness.mjs
node governance/documentation/reference-knowledge-fitness.mjs
python3 artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/scripts/check_phase_plan_documents.py \
  docs/plan/github-work-item-standardization
python3 artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context/scripts/test_check_knowledge_contract.py
python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_check_harness_hook_set.py
python3 artifacts/loop-architecture/components/harness-engineering/scripts/check_harness_hook_set.py \
  artifacts/agent-loop/work/github-issue-planning/hooks/github-work-item-hook-set.json --strict
python3 artifacts/agent-loop/work/github-issue-planning/scripts/test_check_shadow_pilot_record.py
python3 artifacts/agent-loop/work/github-issue-planning/scripts/check_shadow_pilot_record.py \
  artifacts/agent-loop/work/github-issue-planning/examples/github-shadow-pilot-pre-entry.example.json \
  --strict
python3 artifacts/agent-loop/spec/scripts/check_loop_package.py \
  artifacts/agent-loop/work/github-issue-planning
python3 artifacts/agent-loop/document/documentation-surface/scripts/check_loop_links.py \
  artifacts/agent-loop/work/github-issue-planning
git diff --check
```
