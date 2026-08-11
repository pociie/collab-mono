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

Every open executable issue has one GitHub Type and one label from each
applicable axis. Labels are durable triage projections, not execution authority.

### GitHub Type

| Type      | Use                                                                  |
| --------- | -------------------------------------------------------------------- |
| `Bug`     | observed behavior contradicts an accepted contract                   |
| `Feature` | adds a user, runtime, or engineering capability                      |
| `Task`    | bounded delivery, migration, documentation, policy, or decision work |

### Priority

| Label         | Meaning                                                                                |
| ------------- | -------------------------------------------------------------------------------------- |
| `priority:p0` | active safety, data-loss, security, or mainline outage response                        |
| `priority:p1` | next work: unblocks several items, settles accepted work, or repairs high-impact drift |
| `priority:p2` | planned bounded work with no immediate blocker impact                                  |
| `priority:p3` | later work gated by predecessors, evidence, or a promotion decision                    |

Recompute priority from user impact, dependency unblocking, risk, evidence
freshness, and review/integration capacity. Age or issue number alone never
sets priority.

### Status

| Label                         | Meaning and allowed next action                                                                |
| ----------------------------- | ---------------------------------------------------------------------------------------------- |
| `status:needs-refinement`     | missing a bounded outcome, owner/base/path, validation, or first action; run the planning loop |
| `status:needs-reconciliation` | a predecessor, base, contribution, or external fact changed; refresh before readiness          |
| `status:blocked`              | a named dependency, authority, or external condition is unresolved                             |
| `status:ready`                | handoff contract is complete and entry gates can be evaluated now                              |
| `status:in-review`            | a named PR/candidate exists; review and settlement are next                                    |
| `status:tracking`             | roadmap/epic coordinates children and is not a writer assignment                               |

Do not use a GitHub label as proof that an Orca Task is active or complete.

### Work-Item Kind

| Label                | Meaning                                                  |
| -------------------- | -------------------------------------------------------- |
| `work-item:epic`     | durable outcome and child ordering                       |
| `work-item:delivery` | clean aggregate, fan-in, and delivery gate               |
| `work-item:slice`    | one bounded implementation/validation result             |
| `work-item:decision` | one HITL, policy, promotion, or external-effect decision |

### Parallel Lane

Use exactly one `lane:*` label when concurrency matters:

- `lane:coordination`
- `lane:engineering-governance`
- `lane:harness`
- `lane:runtime-coordination`
- `lane:runtime-devex`
- `lane:runtime-observability`
- `lane:work-history`

Lane labels expose likely parallelism. Actual concurrency still requires exact
path and semantic claims, worktree preflight, validator capacity, and one
integration owner.

## Required Handoff Block

The issue body begins with one idempotently replaceable block delimited by:

```text
<!-- collab-handoff:start -->
...
<!-- collab-handoff:end -->
```

The block records:

- Type, priority, status, work-item kind, and lane;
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
`artifacts/agent-loop/operation/github-issue-planning/` whenever a project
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
4. Choose work-item kind, Type, priority, status, lane, and relationships.
5. Write one outcome and one next action. Split roadmap-sized execution into
   child slices; a selected multi-phase roadmap still needs one plan per phase.
6. Complete the handoff block and validate authority, sensitive-content, and
   environment boundaries.
7. Create or update the issue idempotently. Do not duplicate an existing issue
   with the same outcome and dependency position.
8. Reconcile the issue graph with Orca, Git, PR, and external-effect evidence
   before dispatch or closure.

## Execution Environment Selection

| Situation                                     | Environment                                                                |
| --------------------------------------------- | -------------------------------------------------------------------------- |
| research/reference capture only               | read-only current context                                                  |
| one bounded writer on a clean selected branch | task-root worktree with one serialized writer                              |
| known disjoint parallel source work           | bounded assignments after shared-worktree preflight                        |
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

## Validation

For changes to this operating model, run:

```sh
node governance/documentation/github-issue-operations-fitness.mjs
node governance/documentation/reference-knowledge-fitness.mjs
python3 artifacts/loop-architecture/package/knowledge-context-contract/scripts/test_check_knowledge_contract.py
python3 artifacts/loop-architecture/scripts/loop_fitness.py \
  artifacts/agent-loop/operation/github-issue-planning
python3 artifacts/loop-architecture/scripts/check_loop_links.py \
  artifacts/agent-loop/operation/github-issue-planning
git diff --check
```
